import "server-only";
import { randomUUID } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import { paymentDeadline } from "@/features/payments/rules";
import { checkOrder, closeUnpaid, settleOverdue } from "@/features/payments/service";
import { getDb } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { paymentsReady } from "@/lib/midtrans";
import { randomCode } from "@/lib/random-code";
import { limitRate } from "@/lib/rate-limit";
import type { CurrentUser } from "@/lib/session";
import { issueTickets } from "./issue";
import { holdsQuota, releaseQuota } from "./removal";
import type { CreateOrderInput } from "./schema";

type Tx = Prisma.TransactionClient;
type Buyer = Pick<CurrentUser, "id">;

/** Saat banyak orang berebut, transaksi mengantre. Beri waktu lebih dari bawaan Prisma (2 dan 5 detik). */
const QUEUE = { maxWait: 10_000, timeout: 15_000 };
const receipt = { orderNumber: true, status: true } as const;

export async function createOrder(buyer: Buyer, input: CreateOrderInput) {
  await limitRate(`create-order|${buyer.id}`, 10, 60);
  try {
    return await placeOrder(buyer.id, input);
  } catch (error) {
    const isFull = error instanceof AppError && (error.code === "SOLD_OUT" || error.code === "LIMIT_EXCEEDED");
    // Kursinya mungkin ditahan pesanan yang sudah lewat batas waktu. Bebaskan, lalu coba sekali lagi.
    if (!isFull || (await settleOverdue({ eventId: input.eventId })) === 0) throw error;
    return placeOrder(buyer.id, input);
  }
}

/**
 * Menahan kuota dan menyimpan pesanan dalam satu transaksi. Tiket gratis langsung terbit;
 * yang berbayar terbit setelah Midtrans memastikan pembayarannya.
 * Urutan kunci: pengguna, event, lalu jenis tiket menurut ID.
 */
export function placeOrder(userId: string, input: CreateOrderInput) {
  return getDb().$transaction(async (tx) => {
    // Pesanan dari satu orang diproses bergiliran, sehingga kiriman ulang dan batas per orang aman.
    const [owner] = await tx.$queryRaw<unknown[]>`SELECT 1 FROM users WHERE id = ${userId} FOR NO KEY UPDATE`;
    if (!owner) throw new AppError("UNAUTHENTICATED", "Masuk dulu untuk melanjutkan.");

    const { idempotencyKey, eventId } = input;
    const existing = await tx.order.findUnique({
      where: { userId_idempotencyKey: { userId, idempotencyKey } },
      select: receipt,
    });
    if (existing) return existing;

    const read = () => readOffers(tx, userId, eventId);
    // Diperiksa sebelum mengunci jenis tiket, agar antrean pendek saat banyak orang berebut.
    const items = [...input.items].sort((a, b) => (a.ticketTypeId < b.ticketTypeId ? -1 : 1));
    const offers = await read();
    for (const item of items) checkOffer(offers, item.ticketTypeId, item.attendees.length);

    const lines = [];
    for (const item of items) {
      const ticket = await holdQuota(tx, item.ticketTypeId, item.attendees.length);
      if (!ticket) {
        // Berubah sejak diperiksa: baca lagi untuk menjelaskan alasannya.
        checkOffer(await read(), item.ticketTypeId, item.attendees.length);
        throw new AppError("SOLD_OUT", "Tiket ini baru saja habis. Coba lagi.");
      }
      // Dibaca dari database, jadi harga kiriman browser tidak pernah berpengaruh.
      if (ticket.price > 0 && !paymentsReady()) {
        throw new AppError("INVALID_STATE", `Tiket ${ticket.name} berbayar, dan pembayaran belum tersedia. Pilih tiket gratis.`);
      }
      lines.push({ id: randomUUID(), ticket, item });
    }

    const totalAmount = lines.reduce((sum, { ticket, item }) => sum + ticket.price * item.attendees.length, 0);
    const isFree = totalAmount === 0;
    const now = new Date();
    const order = await tx.order.create({
      data: {
        orderNumber: `EVT-${randomCode(8)}`,
        userId,
        eventId,
        idempotencyKey,
        totalAmount,
        createdAt: now,
        ...(isFree ? { status: "CONFIRMED", confirmedAt: now } : { status: "PENDING_PAYMENT", expiresAt: paymentDeadline(now) }),
      },
      select: { id: true, ...receipt },
    });
    await tx.orderItem.createMany({
      data: lines.map(({ id, ticket, item }) => ({
        id,
        orderId: order.id,
        ticketTypeId: item.ticketTypeId,
        ticketName: ticket.name,
        unitPrice: ticket.price,
        quantity: item.attendees.length,
        attendees: isFree ? [] : item.attendees,
      })),
    });
    if (isFree) await issueTickets(tx, eventId, lines.map(({ id, item }) => ({ id, attendees: item.attendees })));
    return { orderNumber: order.orderNumber, status: order.status };
  }, QUEUE);
}

type Offer = {
  event_open: boolean;
  id: string | null;
  name: string;
  on_sale: boolean;
  left: number;
  max_per_user: number;
  owned: number;
};

/**
 * Keadaan event, sisa tiket, dan jumlah yang sudah dimiliki pengguna, dalam satu perintah.
 * Event dikunci bersama: pemesan lain tetap bisa masuk, tetapi admin tidak bisa menarik atau
 * membatalkannya di tengah pesanan.
 */
function readOffers(tx: Tx, userId: string, eventId: string) {
  return tx.$queryRaw<Offer[]>`
    SELECT e.status = 'PUBLISHED' AND e.ends_at > now() AS event_open,
      t.id, t.name, t.max_per_user, t.quota - t.reserved_count AS left,
      t.is_active AND t.sales_start_at <= now() AND t.sales_end_at > now() AS on_sale,
      (SELECT COALESCE(SUM(i.quantity), 0)::int FROM order_items i JOIN orders o ON o.id = i.order_id
        WHERE i.ticket_type_id = t.id AND o.user_id = ${userId}
          AND o.status::text = ANY(${holdsQuota.in})) AS owned
    FROM events e LEFT JOIN ticket_types t ON t.event_id = e.id
    WHERE e.id = ${eventId}::uuid
    FOR SHARE OF e`;
}

function checkOffer(offers: Offer[], ticketTypeId: string, quantity: number) {
  if (offers.length === 0) throw new AppError("NOT_FOUND", "Event tidak ditemukan.");
  if (!offers[0].event_open) throw new AppError("SALES_CLOSED", "Pendaftaran event ini sudah ditutup.");
  const offer = offers.find(({ id }) => id === ticketTypeId);
  if (!offer) throw new AppError("NOT_FOUND", "Jenis tiket tidak ditemukan.");
  const { name, left, max_per_user: limit } = offer;
  if (!offer.on_sale) throw new AppError("SALES_CLOSED", `Tiket ${name} sedang tidak dijual.`);
  const allowance = limit - offer.owned;
  if (quantity > allowance) {
    throw new AppError(
      "LIMIT_EXCEEDED",
      allowance > 0
        ? `Kamu hanya bisa mengambil ${allowance} tiket ${name} lagi.`
        : `Kamu sudah mencapai batas ${limit} tiket ${name} per orang.`,
    );
  }
  if (quantity > left) {
    throw new AppError(
      "SOLD_OUT",
      left > 0 ? `Tiket ${name} tinggal ${left}. Kurangi jumlahnya.` : `Tiket ${name} sudah habis. Pilih jenis tiket lain.`,
    );
  }
}

/** Satu perintah bersyarat: tidak mungkin melebihi kuota walau banyak permintaan bersamaan. */
async function holdQuota(tx: Tx, ticketTypeId: string, quantity: number) {
  const [ticket] = await tx.$queryRaw<{ name: string; price: number }[]>`
    UPDATE ticket_types
    SET reserved_count = reserved_count + ${quantity}::int, updated_at = now()
    WHERE id = ${ticketTypeId}::uuid AND is_active
      AND sales_start_at <= now() AND sales_end_at > now()
      AND reserved_count + ${quantity}::int <= quota
    RETURNING name, price`;
  return ticket;
}

/** Aturan US-08. Dipakai server untuk memutuskan dan halaman untuk menampilkan tombol. */
export function cancelProblem(
  order: { status: string; totalAmount: number; event: { startsAt: Date }; hasCheckedIn: boolean },
  now: Date,
) {
  if (order.status === "PENDING_PAYMENT") return null;
  if (order.status !== "CONFIRMED") return "Pesanan ini sudah tidak aktif.";
  if (order.totalAmount > 0) return "Pesanan berbayar tidak bisa dibatalkan sendiri.";
  if (order.hasCheckedIn) return "Tiketnya sudah dipakai untuk masuk.";
  if (order.event.startsAt <= now) return "Event sudah dimulai, jadi pendaftaran tidak bisa dibatalkan.";
  return null;
}

export async function cancelOrder(buyer: Buyer, orderNumber: string) {
  const unpaid = await getDb().order.findFirst({
    where: { orderNumber, userId: buyer.id, status: "PENDING_PAYMENT" },
    select: { id: true },
  });
  // Mungkin baru saja dibayar. Jika Midtrans tidak menjawab, pembayaran yang menyusul masuk antrean refund.
  if (unpaid) await checkOrder(unpaid.id).catch(() => {});
  return getDb().$transaction(async (tx) => {
    // Baris dikunci, jadi dua pembatalan bersamaan mengembalikan kuota sekali saja.
    await tx.$queryRaw`SELECT 1 FROM orders WHERE order_number = ${orderNumber} AND user_id = ${buyer.id} FOR UPDATE`;
    const order = await tx.order.findFirst({
      where: { orderNumber, userId: buyer.id },
      select: { id: true, status: true, totalAmount: true, event: { select: { startsAt: true } } },
    });
    if (!order) throw new AppError("NOT_FOUND", "Pesanan tidak ditemukan.");

    // Tiket dibatalkan lebih dulu: barisnya terkunci, sehingga check-in tidak bisa menyelip setelah diperiksa.
    const ofOrder = { orderItem: { orderId: order.id } };
    await tx.ticket.updateMany({ where: { ...ofOrder, status: "ACTIVE", checkedInAt: null }, data: { status: "VOID" } });
    const hasCheckedIn = (await tx.ticket.count({ where: { ...ofOrder, checkedInAt: { not: null } } })) > 0;
    const now = new Date();
    const problem = cancelProblem({ ...order, hasCheckedIn }, now);
    if (problem) throw new AppError("INVALID_STATE", problem);

    if (order.status === "PENDING_PAYMENT") {
      await closeUnpaid(tx, order.id, "CANCELLED");
      return { orderNumber, status: "CANCELLED" as const };
    }
    await releaseQuota(tx, [order.id]);
    return tx.order.update({ where: { id: order.id }, data: { status: "CANCELLED", cancelledAt: now }, select: receipt });
  });
}
