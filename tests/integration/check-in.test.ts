import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as checkInRoute from "@/app/api/admin/check-ins/route";
import * as exportRoute from "@/app/api/admin/events/[id]/attendees/export/route";
import * as ticketRoute from "@/app/api/admin/tickets/[id]/route";
import { listAudit } from "@/features/audit/queries";
import { getAttendance, listAttendees } from "@/features/check-in/queries";
import { attendeeFilterSchema } from "@/features/check-in/schema";
import { DAY } from "@/features/events/time";
import { cancelOrder, placeOrder } from "@/features/orders/service";
import { qrPayload } from "@/features/tickets/qr-payload";
import { getDb } from "@/lib/db";
import { clearData, demo, register } from "./client";

const db = getDb();
let categoryId: string;
let buyer: Awaited<ReturnType<typeof register>>;
let admin: Awaited<ReturnType<typeof register>>;

/** Event terbit dengan satu tiket untuk setiap nama. */
async function newEvent(names = ["Sari"]) {
  const now = Date.now();
  const event = await db.event.create({
    data: {
      categoryId,
      slug: `uji-${randomUUID()}`,
      title: "Event Uji",
      startsAt: new Date(now + DAY),
      endsAt: new Date(now + 2 * DAY),
      status: "PUBLISHED",
      publishedAt: new Date(now),
      ticketTypes: {
        create: { name: "Umum", price: 0, quota: 50, maxPerUser: 10, salesStartAt: new Date(now - DAY), salesEndAt: new Date(now + DAY) },
      },
    },
    include: { ticketTypes: true },
  });
  const attendees = names.map((name, index) => ({ name, email: `p${index}@example.org` }));
  const { orderNumber } = await placeOrder(buyer.id, {
    eventId: event.id,
    idempotencyKey: randomUUID(),
    items: [{ ticketTypeId: event.ticketTypes[0].id, attendees }],
  });
  const tickets = await db.ticket.findMany({ where: { eventId: event.id }, orderBy: { sequence: "asc" } });
  return { id: event.id, timezone: event.timezone, orderNumber, tickets };
}

async function scan(eventId: string, input: { qr?: string; code?: string }, visitor = admin.visitor) {
  const response = await visitor.call(checkInRoute.POST, "POST", { body: { eventId, ...input } });
  return { status: response.status, ...(await response.json()) };
}
async function undo(id: string, reason = "Salah pindai") {
  const response = await admin.visitor.call(ticketRoute.PATCH, "PATCH", { params: { id }, body: { action: "undo-check-in", reason } });
  return { status: response.status, ...(await response.json()) };
}
const download = (id: string, search = "", visitor = admin.visitor) =>
  visitor.call(exportRoute.GET, "GET", { params: { id }, path: `/api/admin/events/${id}/attendees/export${search}` });
const filter = (values = {}) => attendeeFilterSchema.parse(values);
const real = () => ({ id: admin.id, isDemo: false });

beforeAll(async () => {
  await clearData();
  categoryId = (await db.category.create({ data: { name: "Uji", slug: "uji" } })).id;
  [buyer, admin] = await Promise.all([register("Pemesan"), register("Admin Pintu")]);
  await db.user.update({ where: { id: admin.id }, data: { role: "ADMIN" } });
});
afterAll(() => db.$disconnect());

describe("check-in", () => {
  it("T-30: sepuluh pindaian bersamaan menghasilkan tepat satu keberhasilan", async () => {
    const { id, tickets } = await newEvent();
    const qr = qrPayload(tickets[0]);
    const answers = await Promise.all(Array.from({ length: 10 }, () => scan(id, { qr })));
    const results = answers.map(({ data }) => data.result).sort();
    expect(results).toEqual([...Array(9).fill("ALREADY_CHECKED_IN"), "SUCCESS"]);
    // Semua perangkat melihat waktu masuk yang sama.
    expect(new Set(answers.map(({ data }) => data.checkedInAt)).size).toBe(1);
    expect(await db.ticket.findUniqueOrThrow({ where: { id: tickets[0].id } })).toMatchObject({ checkedInBy: admin.id });
  });

  it("kode boleh diketik dengan huruf kecil, spasi, dan tanda hubung", async () => {
    const { id, tickets } = await newEvent();
    const { code } = tickets[0];
    const typed = ` ${code.slice(0, 5).toLowerCase()}-${code.slice(5)} `;
    const { data } = await scan(id, { code: typed });
    expect(data).toMatchObject({ result: "SUCCESS", ticket: { code, attendeeName: "Sari", ticketType: "Umum" } });
  });

  it("T-31: QR yang diubah atau bukan tiket ditolak", async () => {
    const { id, tickets } = await newEvent(["A", "B"]);
    const qr = qrPayload(tickets[0]);
    const signature = qr.slice(qr.lastIndexOf("."));
    const flipped = qr.slice(0, -2) + (qr.at(-2) === "A" ? "B" : "A") + qr.at(-1);
    const stolen = `EVT1.${tickets[1].id}.1${signature}`;
    const bumped = `EVT1.${tickets[0].id}.2${signature}`;
    for (const payload of [flipped, stolen, bumped, "https://example.org", `${qr}x`]) {
      expect((await scan(id, { qr: payload })).data).toEqual({ result: "INVALID", ticket: null, checkedInAt: null });
    }
    expect((await scan(id, { code: "TIDAKADA22" })).data.result).toBe("INVALID");
    expect((await getAttendance(id)).present).toBe(0);
  });

  it("T-32: tiket event lain", async () => {
    const [here, there] = await Promise.all([newEvent(), newEvent()]);
    for (const input of [{ qr: qrPayload(there.tickets[0]) }, { code: there.tickets[0].code }]) {
      expect((await scan(here.id, input)).data).toMatchObject({ result: "WRONG_EVENT", checkedInAt: null });
    }
    expect((await getAttendance(there.id)).present).toBe(0);
  });

  it("T-33: tiket batal, atau event-nya dibatalkan", async () => {
    const [ordered, event] = await Promise.all([newEvent(), newEvent()]);
    await cancelOrder({ id: buyer.id }, ordered.orderNumber);
    expect((await scan(ordered.id, { qr: qrPayload(ordered.tickets[0]) })).data.result).toBe("VOID");
    await db.event.update({ where: { id: event.id }, data: { status: "CANCELLED", cancelledAt: new Date(), cancelReason: "Uji" } });
    expect((await scan(event.id, { qr: qrPayload(event.tickets[0]) })).data.result).toBe("VOID");
    expect((await getAttendance(event.id)).present).toBe(0);
  });

  it("T-34: QR lama setelah versinya naik", async () => {
    const { id, tickets } = await newEvent();
    const ticket = await db.ticket.update({ where: { id: tickets[0].id }, data: { qrVersion: 2 } });
    expect((await scan(id, { qr: qrPayload(tickets[0]) })).data.result).toBe("INVALID");
    expect((await scan(id, { qr: qrPayload(ticket) })).data.result).toBe("SUCCESS");
  });

  it("check-in dan pembatalan pesanan bersamaan: hanya salah satu yang berhasil", async () => {
    const { id, tickets, orderNumber } = await newEvent();
    const [entry, cancelled] = await Promise.all([
      scan(id, { qr: qrPayload(tickets[0]) }),
      cancelOrder({ id: buyer.id }, orderNumber).then(() => true, () => false),
    ]);
    expect(entry.data.result).toBe(cancelled ? "VOID" : "SUCCESS");
  });

  it("isian yang salah dijawab 400", async () => {
    const { id } = await newEvent();
    expect((await scan(id, {})).status).toBe(400);
    expect((await scan(id, { qr: "a", code: "b" })).status).toBe(400);
    expect((await scan(id, { code: " - " })).status).toBe(400);
    expect((await scan("bukan-id", { code: "A" })).status).toBe(400);
  });
});

describe("pembatalan check-in", () => {
  it("BR-08: tiket bisa dipakai lagi, dan alasannya tercatat", async () => {
    const { id, tickets } = await newEvent();
    const [ticket] = tickets;
    expect(await undo(ticket.id)).toMatchObject({ status: 409, error: { code: "INVALID_STATE" } });
    await scan(id, { code: ticket.code });
    expect((await undo(ticket.id, "  ")).status).toBe(400);
    expect((await undo(ticket.id, "Anak pemilik tiket")).status).toBe(200);
    expect(await db.ticket.findUniqueOrThrow({ where: { id: ticket.id } })).toMatchObject({ checkedInAt: null, checkedInBy: null });

    const logs = await db.auditLog.findMany({ where: { entityId: ticket.id } });
    expect(logs).toMatchObject([{ action: "check-in.undo", actorId: admin.id, metadata: { reason: "Anak pemilik tiket" } }]);
    // Alasan ditulis bebas dan bisa memuat nama, jadi tidak dikirim ke admin demo.
    expect(JSON.stringify(await listAudit(real()))).toContain("Anak pemilik tiket");
    expect(JSON.stringify(await listAudit({ id: "demo", isDemo: true }))).not.toContain("Anak pemilik tiket");

    expect((await scan(id, { code: ticket.code })).data.result).toBe("SUCCESS");
    expect((await undo(randomUUID())).status).toBe(404);
  });
});

describe("peserta", () => {
  it("dicari menurut nama, email, atau kode, dan difilter menurut kehadiran", async () => {
    const { id, timezone, tickets } = await newEvent(["Ani", "Budi", "Candra 100%"]);
    await scan(id, { code: tickets[1].code });
    const find = async (values: object) => (await listAttendees(real(), { id, timezone }, filter(values))).items.map(({ name }) => name);
    expect(await find({})).toEqual(["Ani", "Budi", "Candra 100%"]);
    expect(await find({ q: "bud" })).toEqual(["Budi"]);
    expect(await find({ q: "P0@EXAMPLE" })).toEqual(["Ani"]);
    expect(await find({ q: tickets[2].code.toLowerCase() })).toEqual(["Candra 100%"]);
    expect(await find({ q: "%" })).toEqual(["Candra 100%"]);
    expect(await find({ attendance: "in" })).toEqual(["Budi"]);
    expect(await find({ attendance: "out" })).toEqual(["Ani", "Candra 100%"]);
    expect(await find({ attendance: "void" })).toEqual([]);
    expect(await getAttendance(id)).toMatchObject({ active: 3, present: 1 });
  });

  it("T-44: ekspor CSV mengikuti filter, aman dari rumus, dan tercatat", async () => {
    const { id, tickets, orderNumber } = await newEvent(["=1+1", "Budi"]);
    await scan(id, { code: tickets[0].code });
    const response = await download(id, "?attendance=in");
    expect(response.headers.get("content-type")).toContain("text/csv");
    expect(response.headers.get("content-disposition")).toMatch(/^attachment; filename="peserta-uji-/);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    const lines = (await response.text()).trimEnd().split("\r\n");
    expect(lines).toHaveLength(2);
    expect(lines[1]).toMatch(`"'=1+1";"p0@example.org";"Umum";"${tickets[0].code}";"${orderNumber}";"Hadir";`);
    expect(await db.auditLog.count({ where: { entityId: id, action: "attendee.export" } })).toBe(1);
    expect((await download(randomUUID())).status).toBe(404);
  });

  it("T-60, T-61: admin demo melihat data tersamar dan tidak bisa mengunduh", async () => {
    const { id, timezone, tickets } = await newEvent(["Sari Rahasia", "Tono Rahasia"]);
    const list = await listAttendees({ id: "demo", isDemo: true }, { id, timezone }, filter({ q: "Sari" }));
    // Pencarian diabaikan, karena hasilnya bisa mengungkap nama yang disamarkan.
    expect(list.total).toBe(2);
    expect(list.items[0]).toMatchObject({ name: "S***", email: "p***@***", code: null });
    const sent = JSON.stringify(list);
    for (const secret of ["Rahasia", "example.org", ...tickets.map(({ code }) => code)]) expect(sent).not.toContain(secret);

    const visitor = await demo("admin");
    const exported = await download(id, "", visitor);
    expect((await exported.json()).error.code).toBe("DEMO_READ_ONLY");
    expect((await scan(id, { code: tickets[0].code }, visitor)).error.code).toBe("DEMO_READ_ONLY");
    expect(await db.auditLog.count({ where: { entityId: id } })).toBe(0);
    expect((await getAttendance(id)).present).toBe(0);
  });
});
