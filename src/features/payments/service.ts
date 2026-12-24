import "server-only";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { issueTickets } from "@/features/orders/issue";
import { releaseQuota } from "@/features/orders/removal";
import { getDb } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { createTransaction, getStatus, hasValidSignature, paymentUnavailable, type MidtransStatus } from "@/lib/midtrans";
import { limitRate } from "@/lib/rate-limit";
import { overdueBefore, PAYMENT_MINUTES, readStatus } from "./rules";
import type { MidtransNotification } from "./schema";

type Tx = Prisma.TransactionClient;
type Buyer = { id: string };

/** Notifikasi yang sama bisa datang bersamaan dan mengantre di baris pesanan. */
const QUEUE = { maxWait: 10_000, timeout: 15_000 };

/** Percobaan yang masih bisa berubah menjadi lunas. */
const open = { in: ["CREATED", "PENDING", "FAILED"] satisfies ("CREATED" | "PENDING" | "FAILED")[] };
const attendeesSchema = z.array(z.object({ name: z.string(), email: z.string() }));

// ---------- Membayar ----------

/**
 * Alamat halaman bayar di Midtrans. Midtrans dipanggil di luar transaksi, agar database
 * tidak terkunci selama menunggu jaringan.
 */
export async function getPaymentUrl(buyer: Buyer, orderNumber: string) {
  await limitRate(`pay-order|${buyer.id}`, 10, 60);
  const db = getDb();
  const attempt = await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT 1 FROM orders WHERE order_number = ${orderNumber} AND user_id = ${buyer.id} FOR UPDATE`;
    const order = await tx.order.findFirst({
      where: { orderNumber, userId: buyer.id },
      include: { items: true, payments: true, event: { select: { status: true } } },
    });
    if (!order) throw new AppError("NOT_FOUND", "Pesanan tidak ditemukan.");
    if (order.status !== "PENDING_PAYMENT") throw new AppError("INVALID_STATE", "Pesanan ini tidak sedang menunggu pembayaran.");
    if (order.event.status !== "PUBLISHED") throw new AppError("INVALID_STATE", "Event ini sudah tidak menerima pembayaran.");
    const now = Date.now();
    if (order.expiresAt! <= new Date(now)) throw new AppError("INVALID_STATE", "Waktu membayar pesanan ini sudah habis.");

    const ready = order.payments.find(({ redirectUrl, status }) => redirectUrl && open.in.some((value) => value === status));
    if (ready) return { url: ready.redirectUrl! };
    // Klik kedua saat klik pertama masih menunggu Midtrans.
    if (order.payments.some(({ status, createdAt }) => status === "CREATED" && createdAt.getTime() > now - 15_000)) {
      throw paymentUnavailable("Halaman pembayaran sedang disiapkan. Coba lagi sebentar.");
    }
    const payment = await tx.payment.create({
      data: { orderId: order.id, midtransOrderId: `${orderNumber}-${order.payments.length + 1}`, amount: order.totalAmount },
    });
    return { order, payment };
  });
  if ("url" in attempt) return { paymentUrl: attempt.url };

  const { order, payment } = attempt;
  const save = (data: Prisma.PaymentUpdateManyMutationInput) => db.payment.updateMany({ where: { id: payment.id }, data });
  try {
    const paymentUrl = await createTransaction({
      id: payment.midtransOrderId,
      amount: payment.amount,
      items: order.items.map((item) => ({ id: item.id, name: `Tiket ${item.ticketName}`, price: item.unitPrice, quantity: item.quantity })),
      startedAt: order.createdAt,
      minutes: PAYMENT_MINUTES,
      returnPath: `/dashboard/orders/${orderNumber}`,
    });
    await save({ redirectUrl: paymentUrl });
    return { paymentUrl };
  } catch (error) {
    // Klik berikutnya langsung membuat percobaan baru, tanpa menunggu.
    await db.payment.updateMany({ where: { id: payment.id, status: "CREATED" }, data: { status: "FAILED" } });
    throw error;
  }
}

// ---------- Menerapkan status dari Midtrans ----------

/**
 * Satu-satunya tempat pesanan berbayar menjadi lunas. Aman diulang dan aman bersamaan: pesanannya
 * dikunci dulu, lalu statusnya dibaca. Mengembalikan alasan jika statusnya tidak diterapkan.
 */
async function applyStatus(paymentId: string, status: MidtransStatus): Promise<string | null> {
  const problem = await getDb().$transaction(async (tx) => {
    const found = await tx.payment.findUnique({
      where: { id: paymentId },
      select: { orderId: true, order: { select: { eventId: true } } },
    });
    if (!found) return null;
    // Urutan kunci: event, pesanan, lalu jenis tiket. Event dikunci agar tidak dibatalkan di tengah proses.
    await tx.$queryRaw`SELECT 1 FROM events WHERE id = ${found.order.eventId}::uuid FOR SHARE`;
    await tx.$queryRaw`SELECT 1 FROM orders WHERE id = ${found.orderId}::uuid FOR UPDATE`;
    const payment = await tx.payment.findUnique({
      where: { id: paymentId },
      include: { refund: true, order: { include: { items: true, event: { select: { status: true, endsAt: true } } } } },
    });
    if (!payment) return null;

    if (Number(status.gross_amount) !== payment.amount) return "Nominal dari Midtrans tidak sesuai dengan pesanan.";
    const outcome = readStatus(status);
    if (!outcome) return `Status ${status.transaction_status} dengan fraud ${status.fraud_status ?? "kosong"} perlu diperiksa manual.`;

    const isSettled = payment.status === "PAID" || payment.status === "REFUNDED";
    // Notifikasi bisa datang tidak berurutan. Yang sudah lunas hanya bisa berubah menjadi refund.
    if (outcome === payment.status || (isSettled && outcome !== "REFUNDED")) return null;

    await tx.payment.update({
      where: { id: paymentId },
      data: {
        status: outcome,
        transactionId: status.transaction_id,
        paymentType: status.payment_type,
        ...(outcome === "PAID" && { paidAt: new Date() }),
      },
    });
    if (outcome === "PAID") await acceptPayment(tx, payment);
    if (outcome === "REFUNDED") await acceptRefund(tx, payment);
    if (outcome === "EXPIRED" && payment.order.status === "PENDING_PAYMENT") {
      const others = await tx.payment.count({ where: { orderId: payment.orderId, status: open } });
      if (others === 0) await closeUnpaid(tx, payment.orderId, "EXPIRED");
    }
    return null;
  }, QUEUE);
  if (problem) console.warn("Pembayaran perlu diperiksa:", paymentId, problem);
  return problem;
}

type PaidPayment = Prisma.PaymentGetPayload<{
  include: { refund: true; order: { include: { items: true; event: { select: { status: true; endsAt: true } } } } };
}>;

async function acceptPayment(tx: Tx, { id, amount, order }: PaidPayment) {
  const refund = (reason: string) => tx.refund.create({ data: { paymentId: id, amount, reason } });
  const isWaiting = order.status === "PENDING_PAYMENT";
  if (!isWaiting && order.status !== "EXPIRED" && order.status !== "CANCELLED") {
    // Pesanannya sudah lunas lewat percobaan lain, jadi pesanan tidak ikut berubah.
    await refund("Pembayaran ganda");
    return;
  }

  const eventClosed = order.event.status !== "PUBLISHED" || order.event.endsAt <= new Date();
  const problem = eventClosed
    ? "Event sudah tidak berjalan"
    : order.status === "CANCELLED"
      ? "Pesanan sudah dibatalkan"
      : // BR-06: kuotanya sudah dilepas saat kedaluwarsa, jadi harus didapat lagi.
        isWaiting || (await takeQuota(tx, order.items))
        ? null
        : "Pembayaran terlambat dan tiket sudah habis";
  if (problem) {
    if (isWaiting) await releaseQuota(tx, [order.id]);
    await refund(problem);
    await tx.order.update({ where: { id: order.id }, data: { status: "REFUND_PENDING" } });
    return;
  }

  await issueTickets(
    tx,
    order.eventId,
    order.items.map((item) => ({ id: item.id, attendees: attendeesSchema.parse(item.attendees) })),
  );
  await tx.orderItem.updateMany({ where: { orderId: order.id }, data: { attendees: [] } });
  await tx.order.update({ where: { id: order.id }, data: { status: "CONFIRMED", confirmedAt: new Date() } });
}

/** Semua atau tidak sama sekali. */
async function takeQuota(tx: Tx, items: { ticketTypeId: string; quantity: number }[]) {
  const ids = items.map(({ ticketTypeId }) => ticketTypeId);
  const rows = await tx.$queryRaw<{ id: string; left: number }[]>`
    SELECT id, quota - reserved_count AS left FROM ticket_types WHERE id = ANY(${ids}::uuid[]) ORDER BY id FOR UPDATE`;
  const left = new Map(rows.map((row) => [row.id, row.left]));
  if (items.some(({ ticketTypeId, quantity }) => (left.get(ticketTypeId) ?? 0) < quantity)) return false;
  for (const { ticketTypeId, quantity } of items) {
    await tx.ticketType.update({ where: { id: ticketTypeId }, data: { reservedCount: { increment: quantity } } });
  }
  return true;
}

/** Refund yang dilakukan dari dashboard Midtrans. */
async function acceptRefund(tx: Tx, { id, amount, status, refund, order }: PaidPayment) {
  const completed = { status: "COMPLETED", completedAt: new Date() } as const;
  await tx.refund.upsert({
    where: { paymentId: id },
    create: { paymentId: id, amount, reason: "Direfund dari Midtrans", ...completed },
    update: completed,
  });
  // Pembayaran ganda dikembalikan tanpa mengubah pesanan yang sudah lunas lewat percobaan lain.
  if (order.status === "CONFIRMED" && (refund || status !== "PAID")) return;
  await releaseQuota(tx, [order.id]);
  await tx.ticket.updateMany({ where: { orderItem: { orderId: order.id } }, data: { status: "VOID" } });
  await tx.order.update({ where: { id: order.id }, data: { status: "REFUNDED" } });
}

/** Menutup pesanan yang belum dibayar dan mengembalikan kuotanya. Panggil saat baris pesanannya terkunci. */
export async function closeUnpaid(tx: Tx, orderId: string, status: "EXPIRED" | "CANCELLED") {
  await releaseQuota(tx, [orderId]);
  await tx.payment.updateMany({ where: { orderId, status: open }, data: { status: "EXPIRED" } });
  await tx.order.update({ where: { id: orderId }, data: { status, ...(status === "CANCELLED" && { cancelledAt: new Date() }) } });
}

// ---------- Memeriksa ke Midtrans ----------

/**
 * Mencocokkan satu pesanan dengan Midtrans, lalu menutupnya jika sudah lewat batas waktu.
 * Jika Midtrans tidak menjawab, kesalahannya diteruskan dan pesanannya tidak berubah.
 */
export async function checkOrder(orderId: string) {
  const db = getDb();
  const payments = await db.payment.findMany({ where: { orderId, status: open }, orderBy: { createdAt: "asc" } });
  for (const { id, midtransOrderId } of payments) {
    const status = await getStatus(midtransOrderId);
    if (status) await applyStatus(id, status);
  }
  await db.$transaction(async (tx) => {
    const [overdue] = await tx.$queryRaw<unknown[]>`
      SELECT 1 FROM orders WHERE id = ${orderId}::uuid AND status = 'PENDING_PAYMENT'
        AND expires_at < ${overdueBefore(new Date())} FOR UPDATE`;
    if (overdue) await closeUnpaid(tx, orderId, "EXPIRED");
  });
}

/** Dipanggil halaman pesanan, sehingga webhook yang hilang tetap tertangani. */
export async function syncOrder(buyer: Buyer, orderNumber: string) {
  await limitRate(`sync-order|${buyer.id}`, 40, 60);
  const read = () =>
    getDb().order.findFirst({ where: { orderNumber, userId: buyer.id }, select: { id: true, status: true } });
  const order = await read();
  if (!order) throw new AppError("NOT_FOUND", "Pesanan tidak ditemukan.");
  if (order.status !== "PENDING_PAYMENT") return { status: order.status };
  await checkOrder(order.id);
  return { status: (await read())?.status ?? order.status };
}

/** Menyelesaikan pesanan yang lewat batas waktu. Mengembalikan jumlah yang berhasil diselesaikan. */
export async function settleOverdue({ eventId, limit = 10 }: { eventId?: string; limit?: number } = {}) {
  const orders = await getDb().order.findMany({
    where: { eventId, status: "PENDING_PAYMENT", expiresAt: { lt: overdueBefore(new Date()) } },
    select: { id: true },
    orderBy: { expiresAt: "asc" },
    take: limit,
  });
  let settled = 0;
  for (let start = 0; start < orders.length; start += 5) {
    const results = await Promise.allSettled(orders.slice(start, start + 5).map(({ id }) => checkOrder(id)));
    const done = results.filter(({ status }) => status === "fulfilled").length;
    // Midtrans sedang mati: jangan menunggu batas waktu untuk setiap pesanan.
    if (done === 0) break;
    settled += done;
  }
  return settled;
}

// ---------- Webhook ----------

/** Isi notifikasi hanya menjadi tanda untuk bertanya. Yang diterapkan adalah jawaban langsung dari Midtrans. */
export async function receiveNotification(notification: MidtransNotification) {
  if (!hasValidSignature(notification)) throw new AppError("UNAUTHENTICATED", "Tanda tangan tidak cocok.");
  const db = getDb();
  const payment = await db.payment.findUnique({ where: { midtransOrderId: notification.order_id }, select: { id: true } });
  // Pesanan demo yang sudah dihapus, atau tombol uji di dashboard. Dijawab berhasil agar tidak diulang.
  if (!payment) return { result: "IGNORED" };

  const { id } = await db.paymentNotification.create({
    data: { paymentId: payment.id, transactionStatus: notification.transaction_status, payload: { ...notification, signature_key: undefined } },
  });
  const status = await getStatus(notification.order_id);
  if (!status) throw paymentUnavailable("Status transaksi belum tersedia di Midtrans.");
  const error = await applyStatus(payment.id, status);
  await db.paymentNotification.updateMany({ where: { id }, data: { processedAt: new Date(), error } });
  return { result: error ? "NEEDS_REVIEW" : "OK" };
}
