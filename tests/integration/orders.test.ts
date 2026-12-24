import { createHmac, randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as adminEventRoute from "@/app/api/admin/events/[id]/route";
import * as adminTicketRoute from "@/app/api/admin/ticket-types/[id]/route";
import * as adminUserRoute from "@/app/api/admin/users/[id]/route";
import * as meRoute from "@/app/api/me/route";
import * as orderRoute from "@/app/api/orders/[orderNumber]/route";
import * as ordersRoute from "@/app/api/orders/route";
import { getPublicEvent } from "@/features/events/queries";
import { refreshSamples } from "@/features/events/sample-service";
import { samples } from "@/features/events/samples";
import { DAY, HOUR } from "@/features/events/time";
import { removeOldDemoUsers } from "@/features/maintenance/daily";
import { getMyOrder, getMyTicket, getOrderForm, listMyOrders, listMyTickets } from "@/features/orders/queries";
import { cancelOrder, placeOrder } from "@/features/orders/service";
import { getDb } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { clearData, demo, PASSWORD, register, type Visitor } from "./client";

const db = getDb();
let categoryId: string;
let buyer: Awaited<ReturnType<typeof register>>;
let admin: Awaited<ReturnType<typeof register>>;

type TicketChange = { name?: string; price?: number; quota?: number; maxPerUser?: number; reservedCount?: number };

async function newEvent(tickets: TicketChange[] = [{}], change = {}) {
  const now = Date.now();
  const event = await db.event.create({
    data: {
      categoryId,
      slug: `uji-${randomUUID()}`,
      title: "Event Uji",
      startsAt: new Date(now + 2 * DAY),
      endsAt: new Date(now + 3 * DAY),
      status: "PUBLISHED",
      publishedAt: new Date(now),
      ...change,
    },
  });
  const ids: string[] = [];
  for (const [index, ticket] of tickets.entries()) {
    const sales = { salesStartAt: new Date(now - DAY), salesEndAt: new Date(now + 2 * DAY) };
    const data = { eventId: event.id, name: `Jenis ${index}`, price: 0, quota: 50, ...sales, ...ticket };
    ids.push((await db.ticketType.create({ data })).id);
  }
  return { ...event, ticketIds: ids };
}

/** Pengguna tanpa sesi, untuk memanggil service secara langsung dalam jumlah banyak. */
async function newUsers(count: number, change = {}) {
  const ids = Array.from({ length: count }, () => randomUUID());
  await db.user.createMany({ data: ids.map((id) => ({ id, name: "Tes", email: `${id}@example.org`, ...change })) });
  return ids;
}

const people = (count: number) => Array.from({ length: count }, (_, i) => ({ name: `Peserta ${i + 1}`, email: `p${i + 1}@example.org` }));
const order = (eventId: string, items: [ticketTypeId: string, count: number][], idempotencyKey: string = randomUUID()) => ({
  eventId,
  idempotencyKey,
  items: items.map(([ticketTypeId, count]) => ({ ticketTypeId, attendees: people(count) })),
});
const reserved = async (id: string) => (await db.ticketType.findUniqueOrThrow({ where: { id } })).reservedCount;
const codeOf = (error: unknown) => (error instanceof AppError ? error.code : String(error));

/** Menjalankan semuanya bersamaan, lalu mengembalikan `OK` atau kode kesalahannya. */
const outcomes = (runs: Promise<unknown>[]) => Promise.all(runs.map((run) => run.then(() => "OK", codeOf)));

async function post(visitor: Visitor, body: unknown) {
  const response = await visitor.call(ordersRoute.POST, "POST", { body });
  return { status: response.status, ...(await response.json()) };
}
async function cancel(visitor: Visitor, orderNumber: string) {
  const response = await visitor.call(orderRoute.PATCH, "PATCH", { params: { orderNumber }, body: { action: "cancel" } });
  return { status: response.status, ...(await response.json()) };
}

beforeAll(async () => {
  await clearData();
  categoryId = (await db.category.create({ data: { name: "Uji", slug: "uji" } })).id;
  [buyer, admin] = await Promise.all([register("Pemesan"), register("Admin Pesanan")]);
  await db.user.update({ where: { id: admin.id }, data: { role: "ADMIN" } });
});
afterAll(() => db.$disconnect());

describe("kuota", () => {
  it("T-01: 100 permintaan bersamaan untuk 10 kursi menghasilkan tepat 10 tiket", async () => {
    const event = await newEvent([{ quota: 10 }]);
    const [ticketId] = event.ticketIds;
    const users = await newUsers(100);
    const results = await outcomes(users.map((id) => placeOrder(id, order(event.id, [[ticketId, 1]]))));
    expect(results.filter((result) => result === "OK")).toHaveLength(10);
    expect(results.filter((result) => result === "SOLD_OUT")).toHaveLength(90);
    expect(await reserved(ticketId)).toBe(10);
    expect(await db.ticket.count({ where: { eventId: event.id } })).toBe(10);
  }, 60_000);

  it("T-02: kiriman ganda dengan kunci yang sama menjadi satu pesanan", async () => {
    const event = await newEvent([{ maxPerUser: 1 }]);
    const body = order(event.id, [[event.ticketIds[0], 1]]);
    const results = await Promise.all([post(buyer.visitor, body), post(buyer.visitor, body), post(buyer.visitor, body)]);
    expect(results.map(({ status }) => status)).toEqual([201, 201, 201]);
    expect(new Set(results.map(({ data }) => data.orderNumber)).size).toBe(1);
    expect(await reserved(event.ticketIds[0])).toBe(1);
  });

  it("T-03: batas per orang berlaku untuk semua pesanan aktif, termasuk yang bersamaan", async () => {
    const event = await newEvent([{ maxPerUser: 2 }]);
    const [ticketId] = event.ticketIds;
    const [userId] = await newUsers(1);
    const results = await outcomes(Array.from({ length: 6 }, () => placeOrder(userId, order(event.id, [[ticketId, 1]]))));
    expect(results.sort()).toEqual([...Array(4).fill("LIMIT_EXCEEDED"), "OK", "OK"]);
    expect(await reserved(ticketId)).toBe(2);

    // Yang sudah batal tidak dihitung lagi.
    const { orderNumber } = await db.order.findFirstOrThrow({ where: { userId } });
    await cancelOrder({ id: userId }, orderNumber);
    await placeOrder(userId, order(event.id, [[ticketId, 1]]));
    expect(await reserved(ticketId)).toBe(2);
  });

  it("T-04: jika salah satu jenis habis, tidak ada kuota yang tertahan", async () => {
    const event = await newEvent([{}, { quota: 1, reservedCount: 1 }]);
    const [free, full] = event.ticketIds;
    const [userId] = await newUsers(1);
    expect(await outcomes([placeOrder(userId, order(event.id, [[free, 2], [full, 1]]))])).toEqual(["SOLD_OUT"]);
    expect([await reserved(free), await reserved(full)]).toEqual([0, 1]);
    expect(await db.order.count({ where: { userId } })).toBe(0);
  });

  it("T-05: urutan jenis tiket yang terbalik tidak membuat deadlock", async () => {
    const event = await newEvent([{}, {}]);
    const [a, b] = event.ticketIds;
    const users = await newUsers(20);
    const results = await outcomes(
      users.map((id, index) => placeOrder(id, order(event.id, index % 2 ? [[a, 1], [b, 1]] : [[b, 1], [a, 1]]))),
    );
    expect(results).toEqual(Array(20).fill("OK"));
    expect([await reserved(a), await reserved(b)]).toEqual([20, 20]);
  }, 30_000);
});

describe("harga", () => {
  it("T-06: harga dari browser diabaikan", async () => {
    const event = await newEvent([{ name: "VIP", price: 50_000 }, {}]);
    const [paid, free] = event.ticketIds;
    const tamper = (id: string, price: number) => {
      const body = order(event.id, [[id, 1]]);
      return { ...body, totalAmount: price, items: body.items.map((item) => ({ ...item, price, unitPrice: price })) };
    };
    const unpaid = await post(buyer.visitor, tamper(paid, 0));
    expect(unpaid).toMatchObject({ status: 201, data: { status: "PENDING_PAYMENT" } });
    expect(await db.order.findUnique({ where: { orderNumber: unpaid.data.orderNumber } })).toMatchObject({ totalAmount: 50_000 });
    const { data } = await post(buyer.visitor, tamper(free, 99));
    expect(await db.order.findUnique({ where: { orderNumber: data.orderNumber } })).toMatchObject({ totalAmount: 0 });
  });

  it("T-07: pesanan lama tetap memakai nama dan harga saat dipesan", async () => {
    const event = await newEvent([{ name: "Umum" }]);
    const [userId] = await newUsers(1);
    const { orderNumber } = await placeOrder(userId, order(event.id, [[event.ticketIds[0], 2]]));
    await db.ticketType.update({ where: { id: event.ticketIds[0] }, data: { price: 75_000, name: "Diganti" } });
    expect(await getMyOrder(userId, orderNumber)).toMatchObject({
      total: "Gratis",
      items: [{ ticketName: "Umum", quantity: 2, subtotal: "Gratis" }],
    });
  });
});

describe("pesanan yang ditolak", () => {
  it.each([
    ["draf", { status: "DRAFT" }, "SALES_CLOSED"],
    ["batal", { status: "CANCELLED", cancelReason: "Hujan" }, "SALES_CLOSED"],
    ["selesai", { startsAt: new Date(Date.now() - 2 * HOUR), endsAt: new Date(Date.now() - HOUR) }, "SALES_CLOSED"],
  ])("event %s", async (_, change, code) => {
    const event = await newEvent([{}], change);
    expect(await post(buyer.visitor, order(event.id, [[event.ticketIds[0], 1]]))).toMatchObject({ status: 409, error: { code } });
    expect(await reserved(event.ticketIds[0])).toBe(0);
  });

  it("jenis tiket milik event lain, atau yang tidak aktif", async () => {
    const [one, two] = [await newEvent(), await newEvent()];
    const [userId] = await newUsers(1);
    await db.ticketType.update({ where: { id: two.ticketIds[0] }, data: { isActive: false } });
    const results = await outcomes([
      placeOrder(userId, order(one.id, [[two.ticketIds[0], 1]])),
      placeOrder(userId, order(two.id, [[two.ticketIds[0], 1]])),
    ]);
    expect(results).toEqual(["NOT_FOUND", "SALES_CLOSED"]);
  });

  it("dari pengunjung, admin demo, dan lebih dari 5 tiket", async () => {
    const event = await newEvent();
    const body = order(event.id, [[event.ticketIds[0], 1]]);
    const { visitor } = await register();
    expect(await post(await demo("admin"), body)).toMatchObject({ status: 403, error: { code: "DEMO_READ_ONLY" } });
    expect((await post(visitor, order(event.id, [[event.ticketIds[0], 6]]))).status).toBe(400);
    visitor.cookie = "";
    expect((await post(visitor, body)).status).toBe(401);
    expect(await reserved(event.ticketIds[0])).toBe(0);
  });

  it("setelah 10 percobaan dalam satu menit", async () => {
    const event = await newEvent();
    const { visitor } = await register();
    const body = order(event.id, [[event.ticketIds[0], 1]]);
    const statuses = [];
    for (let i = 0; i < 11; i++) statuses.push((await post(visitor, body)).status);
    expect(statuses).toEqual([...Array(10).fill(201), 429]);
  });
});

describe("tiket", () => {
  it("T-67: tanpa email pun tiket terbit di dashboard, dengan QR berbeda untuk setiap peserta", async () => {
    expect(process.env.EMAIL_ENABLED).toBeUndefined();
    const event = await newEvent();
    const { data } = await post(buyer.visitor, order(event.id, [[event.ticketIds[0], 3]]));
    expect(data).toMatchObject({ orderNumber: expect.stringMatching(/^EVT-[2-9A-Y]{8}$/), status: "CONFIRMED" });

    const mine = (await listMyTickets(buyer.id)).current.filter((ticket) => ticket.event.slug === event.slug);
    expect(mine.map((ticket) => ticket.attendeeName)).toEqual(["Peserta 1", "Peserta 2", "Peserta 3"]);
    const tickets = await Promise.all(mine.map(({ code }) => getMyTicket(buyer.id, code)));
    expect(new Set(tickets.map(({ qr }) => qr)).size).toBe(3);

    const { id } = await db.ticket.findUniqueOrThrow({ where: { code: tickets[0].code } });
    const signature = createHmac("sha256", process.env.TICKET_QR_SECRET!).update(`EVT1.${id}.1`).digest("base64url");
    expect(tickets[0].qr).toBe(`EVT1.${id}.1.${signature}`);
  });

  it("T-40: pesanan dan tiket orang lain dijawab tidak ditemukan", async () => {
    const event = await newEvent();
    const [owner, stranger] = await newUsers(2);
    const { orderNumber } = await placeOrder(owner, order(event.id, [[event.ticketIds[0], 1]]));
    const { code } = await db.ticket.findFirstOrThrow({ where: { eventId: event.id } });
    expect((await getMyTicket(owner, code)).code).toBe(code);
    expect(await outcomes([getMyTicket(stranger, code), getMyOrder(stranger, orderNumber)])).toEqual(["NOT_FOUND", "NOT_FOUND"]);
    expect((await listMyOrders(stranger, 1)).total).toBe(0);
    expect((await listMyTickets(stranger)).current).toEqual([]);
    expect((await cancel(buyer.visitor, orderNumber)).status).toBe(404);
    expect(await reserved(event.ticketIds[0])).toBe(1);
  });

  it("T-45: tautan online hanya untuk pemilik tiket yang masih berlaku", async () => {
    const onlineUrl = "https://meet.example/rahasia";
    const event = await newEvent([{}], { venueType: "ONLINE", onlineUrl });
    const [userId] = await newUsers(1);
    const open = JSON.stringify([await getPublicEvent(event.slug), await getOrderForm(userId, event.slug)]);
    expect(open).toContain(event.slug);
    expect(open).not.toContain("rahasia");

    const { orderNumber } = await placeOrder(userId, order(event.id, [[event.ticketIds[0], 1]]));
    const { code } = await db.ticket.findFirstOrThrow({ where: { eventId: event.id } });
    expect((await getMyTicket(userId, code)).onlineUrl).toBe(onlineUrl);
    await cancelOrder({ id: userId }, orderNumber);
    expect(await getMyTicket(userId, code)).toMatchObject({ status: "VOID", qr: null, onlineUrl: null });
  });

  it("tiket event yang dibatalkan tidak menampilkan QR", async () => {
    const event = await newEvent();
    const [userId] = await newUsers(1);
    await placeOrder(userId, order(event.id, [[event.ticketIds[0], 1]]));
    await db.event.update({ where: { id: event.id }, data: { status: "CANCELLED", cancelReason: "Hujan" } });
    const { current, past } = await listMyTickets(userId);
    expect(current).toEqual([]);
    expect(await getMyTicket(userId, past[0].code)).toMatchObject({ status: "EVENT_CANCELLED", qr: null });
  });
});

describe("US-08: pembatalan", () => {
  it("dua pembatalan bersamaan mengembalikan kuota sekali", async () => {
    const event = await newEvent();
    const { data } = await post(buyer.visitor, order(event.id, [[event.ticketIds[0], 2]]));
    expect(await reserved(event.ticketIds[0])).toBe(2);
    const results = await Promise.all([cancel(buyer.visitor, data.orderNumber), cancel(buyer.visitor, data.orderNumber)]);
    expect(results.map(({ status }) => status).sort()).toEqual([200, 409]);
    expect(await reserved(event.ticketIds[0])).toBe(0);
    expect(await db.ticket.count({ where: { eventId: event.id, status: "ACTIVE" } })).toBe(0);
  });

  it("ditolak setelah event dimulai atau ada tiket yang sudah dipakai", async () => {
    const [started, used] = [await newEvent(), await newEvent()];
    const [userId] = await newUsers(1);
    const first = await placeOrder(userId, order(started.id, [[started.ticketIds[0], 1]]));
    const second = await placeOrder(userId, order(used.id, [[used.ticketIds[0], 2]]));
    await db.event.update({ where: { id: started.id }, data: { startsAt: new Date(Date.now() - HOUR) } });
    const ticket = await db.ticket.findFirstOrThrow({ where: { eventId: used.id } });
    await db.ticket.update({ where: { id: ticket.id }, data: { checkedInAt: new Date() } });

    const runs = [first, second].map(({ orderNumber }) => cancelOrder({ id: userId }, orderNumber));
    expect(await outcomes(runs)).toEqual(["INVALID_STATE", "INVALID_STATE"]);
    expect(await db.ticket.count({ where: { eventId: { in: [started.id, used.id] }, status: "ACTIVE" } })).toBe(3);
    expect([await reserved(started.ticketIds[0]), await reserved(used.ticketIds[0])]).toEqual([1, 2]);
  });

  it("event dan jenis tiket yang pernah dipesan tidak bisa dihapus walau pesanannya batal", async () => {
    const event = await newEvent([{}, {}]);
    const [userId] = await newUsers(1);
    const { orderNumber } = await placeOrder(userId, order(event.id, [[event.ticketIds[0], 1]]));
    await cancelOrder({ id: userId }, orderNumber);
    const remove = async (handler: unknown, id: string) => (await admin.visitor.call(handler, "DELETE", { params: { id } })).status;
    expect(await remove(adminEventRoute.DELETE, event.id)).toBe(409);
    expect(await remove(adminTicketRoute.DELETE, event.ticketIds[0])).toBe(409);
    expect(await remove(adminTicketRoute.DELETE, event.ticketIds[1])).toBe(204);
  });
});

describe("penghapusan data", () => {
  it("akun yang dihapus sendiri atau oleh admin mengembalikan kuotanya", async () => {
    const event = await newEvent();
    const [self, other] = await Promise.all([register(), register()]);
    for (const { visitor } of [self, other]) await post(visitor, order(event.id, [[event.ticketIds[0], 1]]));
    expect(await reserved(event.ticketIds[0])).toBe(2);
    expect((await self.visitor.call(meRoute.DELETE, "DELETE", { body: { password: PASSWORD } })).status).toBe(204);
    expect((await admin.visitor.call(adminUserRoute.DELETE, "DELETE", { params: { id: other.id } })).status).toBe(204);
    expect(await reserved(event.ticketIds[0])).toBe(0);
    expect(await db.order.count({ where: { eventId: event.id } })).toBe(0);
  });

  it("T-65: pembersihan demo hanya menyentuh akun demo lama, dan kuotanya tepat", async () => {
    await removeOldDemoUsers();
    const event = await newEvent([{ reservedCount: 5 }]);
    const [ticketId] = event.ticketIds;
    const createdAt = new Date(Date.now() - 2 * DAY);
    const old = await newUsers(3, { isDemo: true, createdAt });
    const [fresh] = await newUsers(1, { isDemo: true });
    const [regular] = await newUsers(1, { createdAt });
    const [demoAdmin] = await newUsers(1, { isDemo: true, role: "ADMIN", createdAt });
    for (const id of [...old, fresh, regular]) await placeOrder(id, order(event.id, [[ticketId, 2]]));
    // Pesanan yang sudah batal tidak boleh mengembalikan kuota untuk kedua kalinya.
    const { orderNumber } = await db.order.findFirstOrThrow({ where: { userId: old[0] } });
    await cancelOrder({ id: old[0] }, orderNumber);
    expect(await reserved(ticketId)).toBe(5 + 8);

    expect(await removeOldDemoUsers()).toBe(3);
    expect(await removeOldDemoUsers()).toBe(0);
    expect(await reserved(ticketId)).toBe(5 + 4);
    const left = await db.user.findMany({ where: { id: { in: [...old, fresh, regular, demoAdmin] } }, select: { id: true } });
    expect(left.map(({ id }) => id).sort()).toEqual([fresh, regular, demoAdmin].sort());
    expect(await db.order.count({ where: { eventId: event.id } })).toBe(2);
    expect(await db.event.count({ where: { id: event.id } })).toBe(1);
  });
});

describe("event contoh", () => {
  it("US-17: customer demo langsung punya satu tiket, dan BR-14 menghapusnya saat event dijadwalkan ulang", async () => {
    // Dua event: yang lebih dekat hampir penuh, jadi tiket contoh diambil dari yang berikutnya.
    const [sample, almostFull] = samples;
    const target = await newEvent([{ quota: 100, reservedCount: 40 }], { slug: sample.slug, isSample: true });
    await newEvent([{ quota: 10, reservedCount: 5 }], { slug: almostFull.slug, isSample: true, startsAt: new Date(Date.now() + DAY) });
    const visitor = await demo("customer");
    const { data: me } = await (await visitor.call(meRoute.GET, "GET")).json();
    const { current } = await listMyTickets(me.id);
    expect(current.map((ticket) => ticket.event.slug)).toEqual([sample.slug]);
    expect(await reserved(target.ticketIds[0])).toBe(41);

    expect(await refreshSamples(db, new Date(Date.now() + 10 * DAY))).toBe(2);
    expect(await reserved(target.ticketIds[0])).toBe(40);
    expect((await listMyTickets(me.id)).current).toEqual([]);
  });
});
