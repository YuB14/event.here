import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as auditRoute from "@/app/api/admin/audit-logs/route";
import * as categoryRoute from "@/app/api/admin/categories/[id]/route";
import * as categoriesRoute from "@/app/api/admin/categories/route";
import * as eventRoute from "@/app/api/admin/events/[id]/route";
import * as eventTicketsRoute from "@/app/api/admin/events/[id]/ticket-types/route";
import * as eventsRoute from "@/app/api/admin/events/route";
import * as ticketRoute from "@/app/api/admin/ticket-types/[id]/route";
import * as cronRoute from "@/app/api/cron/daily/route";
import * as publicEventRoute from "@/app/api/events/[slug]/route";
import * as publicEventsRoute from "@/app/api/events/route";
import { refreshSamples, seedSamples } from "@/features/events/sample-service";
import { samples } from "@/features/events/samples";
import { removeOldDemoUsers } from "@/features/maintenance/daily";
import { SAMPLE_BUYER_EMAIL } from "@/features/orders/sample-attendees";
import { DAY } from "@/features/events/time";
import { getDb } from "@/lib/db";
import { clearData, demo, register, Visitor } from "./client";

let admin: Awaited<ReturnType<typeof register>>;
let categoryId: string;

const db = getDb();
const json = async (response: Response) => ({ status: response.status, ...(await response.json()) });
const call = async (handler: unknown, method: string, options = {}) => json(await admin.visitor.call(handler, method, options));

const input = () => ({
  title: "Konser Uji",
  summary: "",
  description: "",
  categoryId,
  cover: "/events/senja.svg",
  venueType: "OFFLINE",
  venueName: "Balai",
  address: "",
  city: "Bogor",
  onlineUrl: "",
  startsAt: "2030-03-14T19:00",
  endsAt: "2030-03-14T22:00",
  timezone: "Asia/Makassar",
});
const ticketInput = {
  name: "Reguler",
  price: "50000",
  quota: "10",
  maxPerUser: 2,
  salesStartAt: "2026-01-01T00:00",
  salesEndAt: "2030-03-14T19:00",
};

async function newEvent(change = {}) {
  const { data } = await call(eventsRoute.POST, "POST", { body: { ...input(), ...change } });
  return data as { id: string; slug: string };
}
const addTicket = (id: string, change = {}) =>
  call(eventTicketsRoute.POST, "POST", { params: { id }, body: { ...ticketInput, ...change } });
const act = (id: string, body: object) => call(eventRoute.PATCH, "PATCH", { params: { id }, body });
const publicStatus = async (slug: string) =>
  (await new Visitor().call(publicEventRoute.GET, "GET", { params: { slug } })).status;

async function publishedEvent(change = {}) {
  const event = await newEvent(change);
  const ticket = (await addTicket(event.id)).data as { id: string };
  expect((await act(event.id, { action: "publish" })).status).toBe(200);
  return { ...event, ticketId: ticket.id };
}

beforeAll(async () => {
  await clearData();
  admin = await register("Admin Event");
  await db.user.update({ where: { id: admin.id }, data: { role: "ADMIN" } });
  categoryId = (await call(categoriesRoute.POST, "POST", { body: { name: "Uji Coba" } })).data.id;
});
afterAll(() => db.$disconnect());

describe("event", () => {
  it("dibuat sebagai draf, lalu diubah, terbit, dan dihapus", async () => {
    const created = await call(eventsRoute.POST, "POST", { body: { ...input(), status: "PUBLISHED" } });
    expect(created).toMatchObject({ status: 201, data: { status: "DRAFT", slug: "konser-uji", startsAt: "2030-03-14T11:00:00.000Z" } });
    const { id, slug } = created.data;
    expect(await publicStatus(slug)).toBe(404); // T-50

    const updated = await call(eventRoute.PUT, "PUT", { params: { id }, body: { ...input(), title: "Judul Baru" } });
    expect(updated.data).toMatchObject({ title: "Judul Baru", slug });

    const early = await act(id, { action: "publish" });
    expect(early).toMatchObject({ status: 409, error: { fieldErrors: { tickets: expect.anything() } } });
    await addTicket(id);
    expect((await act(id, { action: "publish" })).data.status).toBe("PUBLISHED");
    expect(await publicStatus(slug)).toBe(200);

    expect((await act(id, { action: "unpublish" })).data.status).toBe("DRAFT");
    expect(await publicStatus(slug)).toBe(404);
    expect((await admin.visitor.call(eventRoute.DELETE, "DELETE", { params: { id } })).status).toBe(204);
    expect((await call(eventRoute.GET, "GET", { params: { id } })).status).toBe(404);
  });

  it("judul sama mendapat alamat berbeda", async () => {
    const [first, second] = [await newEvent({ title: "Kembar" }), await newEvent({ title: "Kembar" })];
    expect(first.slug).toBe("kembar");
    expect(second.slug).toMatch(/^kembar-[0-9a-f]{6}$/);
  });

  it.each([
    ["title", { title: " " }],
    ["endsAt", { endsAt: "2030-03-14T19:00" }],
    ["cover", { cover: "https://jahat.example/a.png" }],
    ["onlineUrl", { onlineUrl: "javascript:alert(1)" }],
    ["timezone", { timezone: "Mars/Kota" }],
    ["categoryId", { categoryId: "0b0e6a0e-6f0e-4a53-9d6b-0f3f4f1f7a11" }],
  ])("menolak %s yang salah", async (field, change) => {
    const result = await call(eventsRoute.POST, "POST", { body: { ...input(), ...change } });
    expect(result).toMatchObject({ status: 400, error: { fieldErrors: { [field]: expect.anything() } } });
  });

  it("event terbit tidak bisa dibuat tidak lengkap", async () => {
    const { id } = await publishedEvent();
    expect((await call(eventRoute.PUT, "PUT", { params: { id }, body: { ...input(), city: "" } })).status).toBe(409);
  });

  it("yang sudah dipesan hanya bisa dibatalkan, dengan alasan dan judul yang cocok", async () => {
    const { id, slug, ticketId } = await publishedEvent({ title: "Sudah Dipesan" });
    await db.ticketType.update({ where: { id: ticketId }, data: { reservedCount: 1 } });
    expect((await call(eventRoute.DELETE, "DELETE", { params: { id } })).status).toBe(409);
    expect((await act(id, { action: "unpublish" })).status).toBe(409);
    expect((await act(id, { action: "cancel", reason: "", confirmTitle: "Sudah Dipesan" })).status).toBe(400);
    expect((await act(id, { action: "cancel", reason: "Hujan", confirmTitle: "Salah" })).status).toBe(400);
    expect((await act(id, { action: "cancel", reason: "Hujan", confirmTitle: "Sudah Dipesan" })).status).toBe(200);

    const page = await json(await new Visitor().call(publicEventRoute.GET, "GET", { params: { slug } }));
    expect(page.data).toMatchObject({ isCancelled: true, cancelReason: "Hujan" });
    expect((await call(eventRoute.PUT, "PUT", { params: { id }, body: input() })).status).toBe(409);
    expect((await addTicket(id)).status).toBe(409);
  });

  it("tautan event online tidak pernah keluar di API publik", async () => {
    const url = "https://meet.example/rahasia";
    const { slug } = await publishedEvent({ title: "Daring", venueType: "ONLINE", onlineUrl: url });
    const one = await (await new Visitor().call(publicEventRoute.GET, "GET", { params: { slug } })).text();
    const list = await (await new Visitor().call(publicEventsRoute.GET, "GET", { path: "/api/events?q=Daring" })).text();
    expect(one).toContain("Daring");
    expect(list).toContain("Daring");
    expect(one + list).not.toContain("rahasia");
  });

  it("ID yang rusak dijawab 404", async () => {
    expect((await call(eventRoute.GET, "GET", { params: { id: "abc" } })).status).toBe(404);
    expect((await call(eventRoute.DELETE, "DELETE", { params: { id: "abc" } })).status).toBe(404);
  });
});

describe("jenis tiket", () => {
  it("kuota tidak bisa di bawah yang terpesan", async () => {
    const { ticketId: id } = await publishedEvent();
    await db.ticketType.update({ where: { id }, data: { reservedCount: 6 } });
    const put = (change: object) => call(ticketRoute.PUT, "PUT", { params: { id }, body: { ...ticketInput, ...change } });
    expect((await put({ quota: 5 })).error.fieldErrors).toHaveProperty("quota");
    expect((await put({ quota: 6 })).data).toMatchObject({ quota: 6, reservedCount: 6, price: 50_000 });
    expect((await put({ price: "12.5" })).status).toBe(400);
    expect((await put({ price: -1 })).status).toBe(400);
  });

  it("tiket aktif terakhir di event terbit tidak bisa dihapus atau dinonaktifkan", async () => {
    const { id, ticketId } = await publishedEvent();
    const params = { id: ticketId };
    expect((await call(ticketRoute.DELETE, "DELETE", { params })).status).toBe(409);
    expect((await call(ticketRoute.PUT, "PUT", { params, body: { ...ticketInput, isActive: false } })).status).toBe(409);
    await addTicket(id, { name: "VIP" });
    expect((await admin.visitor.call(ticketRoute.DELETE, "DELETE", { params })).status).toBe(204);
  });

  it("dua penghapusan bersamaan tetap menyisakan satu tiket", async () => {
    const { id, ticketId } = await publishedEvent();
    const second = (await addTicket(id, { name: "VIP" })).data.id as string;
    const results = await Promise.all(
      [ticketId, second].map((ticket) => admin.visitor.call(ticketRoute.DELETE, "DELETE", { params: { id: ticket } })),
    );
    expect(results.map(({ status }) => status).sort()).toEqual([204, 409]);
  });
});

describe("kategori", () => {
  it("bisa dibuat, diubah, dan dihapus jika tidak dipakai", async () => {
    const { data } = await call(categoriesRoute.POST, "POST", { body: { name: "Sementara" } });
    const params = { id: data.id };
    expect((await call(categoriesRoute.POST, "POST", { body: { name: "Sementara" } })).status).toBe(409);
    expect((await call(categoryRoute.PUT, "PUT", { params, body: { name: "Diganti" } })).data).toMatchObject({ name: "Diganti", slug: "sementara" });
    expect((await admin.visitor.call(categoryRoute.DELETE, "DELETE", { params })).status).toBe(204);
    expect((await call(categoryRoute.DELETE, "DELETE", { params: { id: categoryId } })).status).toBe(409);
  });
});

describe("pencarian publik", () => {
  it("menggabungkan filter dan mengabaikan parameter yang salah", async () => {
    await publishedEvent({ title: "Cari Aku", city: "Ambon" });
    const search = async (query: string) =>
      (await json(await new Visitor().call(publicEventsRoute.GET, "GET", { path: `/api/events?${query}` }))).data;
    expect((await search("q=cari&city=Ambon&category=uji-coba&price=paid&from=2030-03-14&to=2030-03-14")).total).toBe(1);
    expect((await search("q=cari&price=free")).total).toBe(0);
    expect((await search("q=cari&from=2030-03-15")).total).toBe(0);
    expect((await search("q=cari&page=abc&from=besok&price=murah")).total).toBe(1);
    expect((await search("q=%25")).total).toBe(0);
  });
});

describe("riwayat", () => {
  it("US-15: mencatat pelaku, tindakan, dan objek; nama disamarkan untuk admin demo", async () => {
    const { id } = await publishedEvent({ title: "Tercatat" });
    const logs = await db.auditLog.findMany({ where: { entityId: id }, orderBy: { id: "asc" } });
    expect(logs.map(({ action }) => action)).toEqual(["event.create", "ticket.create", "event.publish"]);
    expect(logs.every(({ actorId }) => actorId === admin.id)).toBe(true);

    expect((await call(auditRoute.GET, "GET")).data.items[0]).toMatchObject({ actor: "Admin Event", label: "Tercatat" });
    const masked = await (await (await demo("admin")).call(auditRoute.GET, "GET")).text();
    expect(masked).not.toContain("Admin Event");
  });
});

describe("tugas harian", () => {
  const cron = (authorization?: string) =>
    cronRoute.GET(new Request("http://localhost/api/cron/daily", { headers: authorization ? { authorization } : {} }), {
      params: Promise.resolve({}),
    });

  it("T-43: menolak tanpa rahasia yang benar", async () => {
    expect((await cron()).status).toBe(401);
    expect((await cron("Bearer salah")).status).toBe(401);
    expect((await cron("Bearer undefined")).status).toBe(401);
  });

  it("T-63: aman diulang, dan event milik admin tidak berubah", async () => {
    const own = await publishedEvent({ title: "Milik Admin" });
    expect(await seedSamples(db)).toBe(samples.length);
    expect(await seedSamples(db)).toBe(0);

    const later = new Date(Date.now() + 40 * DAY);
    const before = await db.event.findUnique({ where: { id: own.id } });
    expect(await refreshSamples(db, later)).toBe(samples.length);
    expect(await refreshSamples(db, later)).toBe(0);
    expect(await db.event.count({ where: { isSample: true } })).toBe(samples.length);
    expect(await db.event.findUnique({ where: { id: own.id } })).toEqual(before);
    // Menjadwalkan ulang 12 event sekaligus butuh ratusan perintah ke database yang jauh.
  }, 60_000);

  it("T-68: setiap kursi contoh punya peserta rekaan, dan sebagian sudah hadir", async () => {
    const people = async () => {
      const events = await db.event.findMany({
        where: { isSample: true },
        select: { slug: true, startsAt: true, ticketTypes: true, tickets: { include: { orderItem: true } } },
      });
      for (const { slug, ticketTypes, tickets } of events) {
        for (const type of ticketTypes) {
          const issued = tickets.filter(({ status, orderItem }) => status === "ACTIVE" && orderItem.ticketTypeId === type.id);
          expect(issued.length, `${slug}: ${type.name}`).toBe(type.reservedCount);
        }
      }
      return events;
    };
    // Tes sebelumnya menggeser jadwal, jadi mulai dari event baru.
    await clearData();
    const now = new Date();
    await seedSamples(db, now);
    const first = await people();
    const reserved = samples.flatMap(({ tickets }) => tickets).reduce((sum, ticket) => sum + ticket.reserved, 0);
    expect(first.flatMap(({ tickets }) => tickets)).toHaveLength(reserved);
    for (const { startsAt, tickets } of first) {
      const arrivals = tickets.flatMap(({ checkedInAt }) => checkedInAt ?? []);
      if (startsAt > now) expect(arrivals).toEqual([]);
      else expect(arrivals.every((time) => time >= startsAt && time <= now)).toBe(true);
    }
    const present = first.flatMap(({ tickets }) => tickets).filter(({ checkedInAt }) => checkedInAt).length;
    expect(present).toBeGreaterThan(0);

    // Diulang: tidak ada peserta baru, dan tidak ada yang datang dua kali.
    await seedSamples(db, now);
    expect(await db.ticket.count()).toBe(reserved);
    expect(await db.ticket.count({ where: { checkedInAt: { not: null } } })).toBe(present);

    // Pemilik pesanannya tidak ikut terhapus bersama akun demo lama.
    await db.user.update({ where: { email: SAMPLE_BUYER_EMAIL }, data: { createdAt: new Date(now.getTime() - 9 * DAY) } });
    await removeOldDemoUsers();
    expect(await db.ticket.count()).toBe(reserved);

    // Setelah dijadwalkan ulang, pesertanya baru semua dan jumlahnya tetap.
    await refreshSamples(db, new Date(now.getTime() + 40 * DAY));
    const old = new Set(first.flatMap(({ tickets }) => tickets.map(({ id }) => id)));
    const renewed = (await people()).flatMap(({ tickets }) => tickets);
    expect(renewed).toHaveLength(reserved);
    expect(renewed.some(({ id }) => old.has(id))).toBe(false);
  }, 60_000);

  it("menghapus customer demo lama saja", async () => {
    const [oldDemo, newDemo] = [await demo("customer"), await demo("customer")];
    const idOf = async (visitor: Visitor) => {
      const session = await db.session.findFirstOrThrow({ where: { ipAddress: visitor.ip } });
      return session.userId;
    };
    const [oldId, newId] = [await idOf(oldDemo), await idOf(newDemo)];
    const longAgo = new Date(Date.now() - 2 * DAY);
    await demo("admin");
    await db.user.updateMany({ where: { OR: [{ id: oldId }, { id: admin.id }, { isDemo: true, role: "ADMIN" }] }, data: { createdAt: longAgo } });

    const response = await cron("Bearer kunci-tugas-khusus-tes");
    expect(response.status).toBe(200);
    expect((await response.json()).data).toMatchObject({ samples: 0, demoUsers: 1 });
    const left = await db.user.findMany({ select: { id: true, isDemo: true, role: true } });
    const ids = left.map(({ id }) => id);
    expect(ids).not.toContain(oldId);
    expect(ids).toEqual(expect.arrayContaining([newId, admin.id]));
    expect(left.some(({ isDemo, role }) => isDemo && role === "ADMIN")).toBe(true);
  });
});
