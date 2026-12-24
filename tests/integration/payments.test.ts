import { createHash, randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import * as orderRoute from "@/app/api/orders/[orderNumber]/route";
import * as ordersRoute from "@/app/api/orders/route";
import * as webhookRoute from "@/app/api/webhooks/midtrans/route";
import { getPublicEvent } from "@/features/events/queries";
import { DAY, HOUR } from "@/features/events/time";
import { removeOldDemoUsers, runDailyTasks } from "@/features/maintenance/daily";
import { getMyOrder, getOrderForm } from "@/features/orders/queries";
import { cancelOrder, createOrder, placeOrder } from "@/features/orders/service";
import { checkOrder, getPaymentUrl, settleOverdue, syncOrder } from "@/features/payments/service";
import { getDb } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { clearData, register, Visitor } from "./client";

const db = getDb();
const PRICE = 50_000;
const PAGE = "https://app.sandbox.midtrans.com/snap/v4/redirection/";
let categoryId: string;

// ---------- Midtrans tiruan ----------

type Transaction = { transaction_status: string; gross_amount: string; fraud_status?: string };
const midtrans = {
  down: false,
  snapFails: false,
  requests: [] as { url: string; headers: Headers; body: Record<string, never> }[],
  transactions: new Map<string, Transaction>(),
};

vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => {
  const body = init.body ? JSON.parse(String(init.body)) : {};
  midtrans.requests.push({ url, headers: new Headers(init.headers), body });
  if (midtrans.down) throw new TypeError("fetch failed");
  if (url.endsWith("/snap/v1/transactions")) {
    if (midtrans.snapFails) return Response.json({ error_messages: ["gagal"] }, { status: 500 });
    return Response.json({ token: "t", redirect_url: `${PAGE}${body.transaction_details.order_id}` }, { status: 201 });
  }
  const id = /\/v2\/([^/]+)\/status$/.exec(url)?.[1] ?? "";
  const transaction = midtrans.transactions.get(id);
  // Midtrans menulis kode 404 di dalam isi jawaban.
  if (!transaction) return Response.json({ status_code: "404", status_message: "Transaction doesn't exist." });
  return Response.json({ status_code: "200", order_id: id, transaction_id: randomUUID(), payment_type: "qris", ...transaction });
});

const setStatus = (id: string, transaction_status = "settlement", change: Partial<Transaction> = {}) =>
  midtrans.transactions.set(id, { transaction_status, gross_amount: `${PRICE}.00`, ...change });

/** Webhook seperti yang dikirim Midtrans: tanpa cookie dan tanpa header Origin. */
async function notify(id: string, transaction_status = "settlement", change: object = {}) {
  const signed = { order_id: id, status_code: "200", gross_amount: `${PRICE}.00` };
  const signature_key = createHash("sha512")
    .update(signed.order_id + signed.status_code + signed.gross_amount + process.env.MIDTRANS_SIGNATURE_SECRET_KEY)
    .digest("hex");
  const body = { ...signed, signature_key, transaction_status, payment_type: "qris", masked_card: "4811-1114", ...change };
  const response = await new Visitor().call(webhookRoute.POST, "POST", { body, origin: null });
  return { status: response.status, ...(await response.json()) };
}

// ---------- Data ----------

async function newEvent({ quota = 10, reservedCount = 0, maxPerUser = 5 } = {}) {
  const now = Date.now();
  const event = await db.event.create({
    data: {
      categoryId,
      slug: `bayar-${randomUUID()}`,
      title: "Event Berbayar",
      startsAt: new Date(now + 2 * DAY),
      endsAt: new Date(now + 3 * DAY),
      status: "PUBLISHED",
      publishedAt: new Date(now),
      ticketTypes: {
        create: { name: "Reguler", price: PRICE, quota, reservedCount, maxPerUser, salesStartAt: new Date(now - DAY), salesEndAt: new Date(now + DAY) },
      },
    },
    include: { ticketTypes: true },
  });
  return { ...event, ticketId: event.ticketTypes[0].id };
}
type Event = Awaited<ReturnType<typeof newEvent>>;

async function newUser(change = {}) {
  const id = randomUUID();
  await db.user.create({ data: { id, name: "Tes", email: `${id}@example.org`, ...change } });
  return { id };
}

const orderInput = (event: Event, count = 1) => ({
  eventId: event.id,
  idempotencyKey: randomUUID(),
  items: [{ ticketTypeId: event.ticketId, attendees: Array.from({ length: count }, (_, i) => ({ name: `Peserta ${i}`, email: `p${i}@example.org` })) }],
});

/** Pesanan yang halaman bayarnya sudah dibuka. */
async function newOrder(event?: Event) {
  const target = event ?? (await newEvent());
  const user = await newUser();
  const { orderNumber } = await placeOrder(user.id, orderInput(target));
  await getPaymentUrl(user, orderNumber);
  const { id } = await db.order.findUniqueOrThrow({ where: { orderNumber } });
  return { id, user, event: target, orderNumber, paymentId: `${orderNumber}-1` };
}

/** Memundurkan waktu, seolah batas bayarnya sudah lewat. */
const makeLate = (id: string, minutes = 30) =>
  db.order.update({ where: { id }, data: { expiresAt: new Date(Date.now() - minutes * 60_000) } });

const reserved = async (event: Event) => (await db.ticketType.findUniqueOrThrow({ where: { id: event.ticketId } })).reservedCount;
const statusOf = async (id: string) => (await db.order.findUniqueOrThrow({ where: { id } })).status;
const ticketsOf = (orderId: string) => db.ticket.count({ where: { status: "ACTIVE", orderItem: { orderId } } });
const refundsOf = (orderId: string) => db.refund.findMany({ where: { payment: { orderId } } });
const codeOf = (run: Promise<unknown>) => run.then(() => "OK", (error) => (error instanceof AppError ? error.code : String(error)));

beforeAll(async () => {
  await clearData();
  categoryId = (await db.category.create({ data: { name: "Bayar", slug: "bayar" } })).id;
});
beforeEach(() => {
  Object.assign(midtrans, { down: false, snapFails: false, requests: [], transactions: new Map() });
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await db.$disconnect();
});

describe("membayar", () => {
  it("pesanan berbayar menahan kuota, lalu tiketnya terbit setelah webhook", async () => {
    const event = await newEvent();
    const { visitor, id: userId } = await register("Pembayar");
    const created = await visitor.call(ordersRoute.POST, "POST", { body: orderInput(event, 2) });
    const { data } = await created.json();
    expect([created.status, data.status]).toEqual([201, "PENDING_PAYMENT"]);
    expect(await reserved(event)).toBe(2);
    const { orderNumber } = data;
    const row = await db.order.findUniqueOrThrow({ where: { orderNumber } });
    expect(row.totalAmount).toBe(2 * PRICE);
    expect(row.expiresAt!.getTime() - row.createdAt.getTime()).toBe(HOUR);
    expect(await ticketsOf(row.id)).toBe(0);

    const send = async (action: string) => {
      const response = await visitor.call(orderRoute.PATCH, "PATCH", { params: { orderNumber }, body: { action } });
      return { status: response.status, ...(await response.json()) };
    };
    expect(await send("pay")).toEqual({ status: 200, data: { paymentUrl: `${PAGE}${orderNumber}-1` } });
    // Halaman bayar yang sama dipakai lagi.
    expect((await send("pay")).data.paymentUrl).toBe(`${PAGE}${orderNumber}-1`);
    expect(await send("sync")).toEqual({ status: 200, data: { status: "PENDING_PAYMENT" } });

    const amount = { gross_amount: `${2 * PRICE}.00` };
    setStatus(`${orderNumber}-1`, "settlement", amount);
    const signature_key = createHash("sha512")
      .update(`${orderNumber}-1200${amount.gross_amount}${process.env.MIDTRANS_SIGNATURE_SECRET_KEY}`)
      .digest("hex");
    expect(await notify(`${orderNumber}-1`, "settlement", { ...amount, signature_key })).toEqual({ status: 200, data: { result: "OK" } });
    const paid = await getMyOrder(userId, orderNumber);
    expect(paid).toMatchObject({ status: "CONFIRMED", unpaid: null, total: "Rp100.000" });
    expect(paid.tickets.map(({ attendeeName }) => attendeeName)).toEqual(["Peserta 0", "Peserta 1"]);
    expect((await db.orderItem.findFirstOrThrow({ where: { orderId: row.id } })).attendees).toEqual([]);
    expect(await reserved(event)).toBe(2);
    expect((await send("pay")).error.code).toBe("INVALID_STATE");
    expect((await send("cancel")).error.code).toBe("INVALID_STATE");
  });

  it("T-23: semua panggilan hanya ke sandbox, tanpa data pribadi, dan dengan batas waktu yang benar", async () => {
    const { id, orderNumber } = await newOrder();
    await checkOrder(id);
    expect(midtrans.requests.map(({ url }) => url)).toEqual([
      "https://app.sandbox.midtrans.com/snap/v1/transactions",
      `https://api.sandbox.midtrans.com/v2/${orderNumber}-1/status`,
    ]);
    const [{ headers, body }] = midtrans.requests;
    expect(headers.get("authorization")).toBe(`Basic ${Buffer.from(`${process.env.MIDTRANS_SERVER_KEY}:`).toString("base64")}`);
    const { createdAt } = await db.order.findUniqueOrThrow({ where: { id } });
    const started = new Date(createdAt.getTime() + 7 * HOUR).toISOString().slice(0, 19).replace("T", " ");
    expect(body).toMatchObject({
      transaction_details: { order_id: `${orderNumber}-1`, gross_amount: PRICE },
      expiry: { start_time: `${started} +0700`, unit: "minutes", duration: 60 },
      callbacks: { finish: `http://localhost:3000/dashboard/orders/${orderNumber}` },
    });
    expect(JSON.stringify(body)).not.toMatch(/Peserta|example\.org/);
  });

  it("gagal mendapat halaman bayar: pesanan tetap ada dan percobaan berikutnya memakai nomor baru", async () => {
    const event = await newEvent();
    const user = await newUser();
    const { orderNumber } = await placeOrder(user.id, orderInput(event));
    midtrans.snapFails = true;
    expect(await codeOf(getPaymentUrl(user, orderNumber))).toBe("PAYMENT_UNAVAILABLE");
    midtrans.snapFails = false;
    expect(await getPaymentUrl(user, orderNumber)).toEqual({ paymentUrl: `${PAGE}${orderNumber}-2` });
    // Pesanan orang lain dijawab tidak ditemukan.
    const stranger = await newUser();
    expect(await codeOf(getPaymentUrl(stranger, orderNumber))).toBe("NOT_FOUND");
    expect(await codeOf(syncOrder(stranger, orderNumber))).toBe("NOT_FOUND");
  });

  it("dua klik bersamaan tidak membuat dua halaman bayar", async () => {
    const event = await newEvent();
    const user = await newUser();
    const { orderNumber } = await placeOrder(user.id, orderInput(event));
    const results = await Promise.all([1, 2, 3].map(() => codeOf(getPaymentUrl(user, orderNumber))));
    expect(results).toContain("OK");
    expect(await db.payment.count({ where: { order: { orderNumber } } })).toBe(1);
  });
});

describe("webhook", () => {
  it("T-10: tanda tangan salah ditolak dan data tidak berubah", async () => {
    const { id, paymentId } = await newOrder();
    setStatus(paymentId);
    for (const change of [{ signature_key: "a".repeat(128) }, { signature_key: "" }, { gross_amount: "1.00" }, { status_code: "201" }]) {
      expect((await notify(paymentId, "settlement", change)).status).toBe(401);
    }
    expect((await notify(paymentId, "settlement", { signature_key: 5 })).status).toBe(400);
    expect(await statusOf(id)).toBe("PENDING_PAYMENT");
    expect(await db.paymentNotification.count({ where: { payment: { orderId: id } } })).toBe(0);
  });

  it("T-11: settlement yang sama lima kali bersamaan menerbitkan tiket sekali", async () => {
    const { id, paymentId, event } = await newOrder();
    setStatus(paymentId);
    const results = await Promise.all(Array.from({ length: 5 }, () => notify(paymentId)));
    expect(results.map(({ status }) => status)).toEqual(Array(5).fill(200));
    expect([await statusOf(id), await ticketsOf(id), await reserved(event)]).toEqual(["CONFIRMED", 1, 1]);
    expect(await refundsOf(id)).toEqual([]);
    const saved = await db.paymentNotification.findMany({ where: { payment: { orderId: id } } });
    expect(saved).toHaveLength(5);
    expect(saved.every(({ processedAt, error }) => processedAt && !error)).toBe(true);
    expect(JSON.stringify(saved)).not.toMatch(/signature_key|masked_card/);
  });

  it("T-12: pending yang datang setelah settlement tidak mengubah apa pun", async () => {
    const { id, paymentId } = await newOrder();
    setStatus(paymentId);
    await notify(paymentId);
    for (const late of ["pending", "expire", "deny"]) {
      setStatus(paymentId, late);
      expect((await notify(paymentId, late)).status).toBe(200);
    }
    expect([await statusOf(id), await ticketsOf(id)]).toEqual(["CONFIRMED", 1]);
  });

  it("isi notifikasi tidak dipercaya: yang berlaku adalah jawaban Midtrans", async () => {
    const { id, paymentId } = await newOrder();
    setStatus(paymentId, "pending");
    expect((await notify(paymentId, "settlement")).status).toBe(200);
    expect(await statusOf(id)).toBe("PENDING_PAYMENT");
  });

  it.each([
    ["T-13: nominal tidak sesuai", { gross_amount: "1.00" }],
    ["T-21: fraud selain accept", { transaction_status: "capture", fraud_status: "challenge" }],
    ["status yang tidak dikenal", { transaction_status: "partial_refund" }],
  ])("%s tidak dikonfirmasi dan tercatat untuk diperiksa", async (_, change) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { id, paymentId } = await newOrder();
    setStatus(paymentId, "settlement", change);
    expect((await notify(paymentId)).data).toEqual({ result: "NEEDS_REVIEW" });
    expect([await statusOf(id), await ticketsOf(id)]).toEqual(["PENDING_PAYMENT", 0]);
    expect((await db.paymentNotification.findFirstOrThrow({ where: { payment: { orderId: id } } })).error).toBeTruthy();
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });

  it("ditolak lalu berhasil dengan metode lain", async () => {
    const { id, paymentId } = await newOrder();
    for (const [status, expected] of [["deny", "PENDING_PAYMENT"], ["pending", "PENDING_PAYMENT"], ["settlement", "CONFIRMED"]]) {
      setStatus(paymentId, status);
      await notify(paymentId, status);
      expect(await statusOf(id)).toBe(expected);
    }
  });

  it("pesanan tak dikenal diabaikan, dan Midtrans yang mati dijawab 503 agar dikirim ulang", async () => {
    expect(await notify("EVT-TIDAKADA-1")).toEqual({ status: 200, data: { result: "IGNORED" } });
    const { id, paymentId } = await newOrder();
    midtrans.down = true;
    expect((await notify(paymentId)).status).toBe(503);
    expect(await statusOf(id)).toBe("PENDING_PAYMENT");
  });

  it("refund dari Midtrans membatalkan tiket dan mengembalikan kuota", async () => {
    const { id, paymentId, event } = await newOrder();
    setStatus(paymentId);
    await notify(paymentId);
    setStatus(paymentId, "refund");
    await notify(paymentId, "refund");
    await notify(paymentId, "refund");
    expect([await statusOf(id), await ticketsOf(id), await reserved(event)]).toEqual(["REFUNDED", 0, 0]);
    expect(await refundsOf(id)).toMatchObject([{ status: "COMPLETED", amount: PRICE }]);
  });
});

describe("terlambat dan ganda", () => {
  it("T-14 dan T-15: bayar terlambat menerbitkan tiket hanya jika kuota masih ada", async () => {
    for (const isFull of [false, true]) {
      const { id, paymentId, event } = await newOrder(await newEvent({ quota: 1 }));
      await makeLate(id);
      await checkOrder(id);
      expect([await statusOf(id), await reserved(event)]).toEqual(["EXPIRED", 0]);
      if (isFull) await placeOrder((await newUser()).id, orderInput(event));
      setStatus(paymentId);
      await notify(paymentId);
      expect(await statusOf(id)).toBe(isFull ? "REFUND_PENDING" : "CONFIRMED");
      expect(await ticketsOf(id)).toBe(isFull ? 0 : 1);
      expect(await reserved(event)).toBe(1);
      expect(await refundsOf(id)).toHaveLength(isFull ? 1 : 0);
    }
  });

  it("T-16: webhook hilang, pesanan terkonfirmasi saat halamannya dibuka", async () => {
    const { user, id, orderNumber, paymentId } = await newOrder();
    setStatus(paymentId);
    expect(await syncOrder(user, orderNumber)).toEqual({ status: "CONFIRMED" });
    expect(await ticketsOf(id)).toBe(1);
  });

  it("T-17: Midtrans mati, pesanan terlambat tidak dibuat kedaluwarsa", async () => {
    const { id, event } = await newOrder();
    await makeLate(id);
    midtrans.down = true;
    expect(await codeOf(checkOrder(id))).toBe("PAYMENT_UNAVAILABLE");
    expect(await settleOverdue({ eventId: event.id })).toBe(0);
    expect([await statusOf(id), await reserved(event)]).toEqual(["PENDING_PAYMENT", 1]);
  });

  it("T-18: diperiksa dari dua tempat bersamaan, kuota kembali sekali", async () => {
    const { id, event } = await newOrder(await newEvent({ reservedCount: 3 }));
    await makeLate(id);
    await Promise.all([checkOrder(id), checkOrder(id), settleOverdue({ eventId: event.id })]);
    expect([await statusOf(id), await reserved(event)]).toEqual(["EXPIRED", 3]);
  });

  it("belum lewat toleransi 5 menit: pesanan masih ditunggu, tetapi tidak bisa mulai dibayar", async () => {
    const { id, user, orderNumber } = await newOrder();
    await makeLate(id, 2);
    await checkOrder(id);
    expect(await statusOf(id)).toBe("PENDING_PAYMENT");
    expect(await codeOf(getPaymentUrl(user, orderNumber))).toBe("INVALID_STATE");
  });

  it("T-19: dua percobaan sama-sama lunas, yang kedua masuk refund tanpa mengubah pesanan", async () => {
    const { id, orderNumber, event } = await newOrder();
    await db.payment.create({ data: { orderId: id, midtransOrderId: `${orderNumber}-2`, amount: PRICE } });
    setStatus(`${orderNumber}-1`);
    setStatus(`${orderNumber}-2`);
    await Promise.all([notify(`${orderNumber}-1`), notify(`${orderNumber}-2`)]);
    expect([await statusOf(id), await ticketsOf(id), await reserved(event)]).toEqual(["CONFIRMED", 1, 1]);
    const refunds = await refundsOf(id);
    expect(refunds).toMatchObject([{ status: "PENDING", reason: "Pembayaran ganda" }]);

    // Refund untuk yang ganda selesai: tiketnya tetap berlaku.
    const { midtransOrderId } = await db.payment.findUniqueOrThrow({ where: { id: refunds[0].paymentId } });
    setStatus(midtransOrderId, "refund");
    await notify(midtransOrderId, "refund");
    expect([await statusOf(id), await ticketsOf(id)]).toEqual(["CONFIRMED", 1]);
  });

  it("T-22: penuh oleh pesanan terlambat, tiket tidak tampil habis dan pemesan baru berhasil", async () => {
    const event = await newEvent({ quota: 1 });
    const { id } = await newOrder(event);
    const buyer = await newUser();
    expect((await getPublicEvent(event.slug))!.tickets[0].state).toBe("SOLD_OUT");
    expect(await codeOf(createOrder(buyer, orderInput(event)))).toBe("SOLD_OUT");
    await makeLate(id);
    expect((await getPublicEvent(event.slug))!.tickets[0]).toMatchObject({ state: "AVAILABLE", remaining: 1 });
    expect((await getOrderForm(buyer.id, event.slug))!.tickets[0].max).toBe(1);
    expect(await codeOf(createOrder(buyer, orderInput(event)))).toBe("OK");
    expect([await statusOf(id), await reserved(event)]).toEqual(["EXPIRED", 1]);
  });

  it("tugas harian menyelesaikan sisanya", async () => {
    const { id } = await newOrder();
    await makeLate(id);
    expect((await runDailyTasks()).unpaid).toBeGreaterThan(0);
    expect(await statusOf(id)).toBe("EXPIRED");
  });
});

describe("batal dan hapus", () => {
  it("pesanan belum dibayar bisa dibatalkan, dan pembayaran yang menyusul masuk refund", async () => {
    const { id, user, orderNumber, paymentId, event } = await newOrder();
    expect(await cancelOrder(user, orderNumber)).toEqual({ orderNumber, status: "CANCELLED" });
    expect([await statusOf(id), await reserved(event)]).toEqual(["CANCELLED", 0]);
    setStatus(paymentId);
    await notify(paymentId);
    expect([await statusOf(id), await ticketsOf(id), await reserved(event)]).toEqual(["REFUND_PENDING", 0, 0]);
  });

  it("yang ternyata sudah dibayar tidak bisa dibatalkan", async () => {
    const { id, user, orderNumber, paymentId } = await newOrder();
    setStatus(paymentId);
    expect(await codeOf(cancelOrder(user, orderNumber))).toBe("INVALID_STATE");
    expect(await statusOf(id)).toBe("CONFIRMED");
  });

  it("event yang dibatalkan tidak menerbitkan tiket", async () => {
    const { id, paymentId, event } = await newOrder();
    await db.event.update({ where: { id: event.id }, data: { status: "CANCELLED", cancelledAt: new Date(), cancelReason: "Hujan" } });
    setStatus(paymentId);
    await notify(paymentId);
    expect([await statusOf(id), await ticketsOf(id), await reserved(event)]).toEqual(["REFUND_PENDING", 0, 0]);
  });

  it("akun demo lama terhapus beserta pembayaran, notifikasi, dan refund-nya", async () => {
    const { id, user, paymentId } = await newOrder();
    setStatus(paymentId);
    await notify(paymentId);
    await db.payment.updateMany({ where: { orderId: id }, data: { status: "PAID" } });
    await db.refund.create({ data: { payment: { connect: { midtransOrderId: paymentId } }, amount: PRICE, reason: "Uji" } });
    await db.user.update({ where: { id: user.id }, data: { isDemo: true, createdAt: new Date(Date.now() - 2 * DAY) } });
    expect(await removeOldDemoUsers()).toBeGreaterThan(0);
    expect(await db.payment.count({ where: { midtransOrderId: paymentId } })).toBe(0);
    expect((await notify(paymentId)).data).toEqual({ result: "IGNORED" });
  });
});
