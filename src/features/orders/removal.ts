import type { Prisma } from "@/generated/prisma/client";

// Dipakai aplikasi dan `scripts/demo.mjs`, jadi tidak memakai `server-only`.

type Tx = Prisma.TransactionClient;

/** Status yang masih menempati kuota. */
const HOLDING = ["PENDING_PAYMENT", "CONFIRMED"] as const;
export const holdsQuota = { in: [...HOLDING] };

/**
 * Mengembalikan kuota pesanan yang masih aktif. Panggil saat baris pesanannya sudah dikunci,
 * sebelum statusnya diubah, agar kuota tidak kembali dua kali.
 */
export async function releaseQuota(tx: Tx, orderIds: string[]) {
  const held = await tx.orderItem.groupBy({
    by: ["ticketTypeId"],
    where: { orderId: { in: orderIds }, order: { status: holdsQuota } },
    _sum: { quantity: true },
    // Urutan kunci selalu sama, sehingga dua transaksi tidak saling menunggu.
    orderBy: { ticketTypeId: "asc" },
  });
  for (const { ticketTypeId, _sum } of held) {
    await tx.ticketType.update({
      where: { id: ticketTypeId },
      data: { reservedCount: { decrement: _sum.quantity ?? 0 } },
    });
  }
}

/** Menghapus pesanan beserta pembayaran dan tiketnya, dari tabel anak ke induk. */
export async function removeOrders(tx: Tx, owner: { userIds: string[] } | { eventId: string }) {
  const locked =
    "eventId" in owner
      ? await tx.$queryRaw<{ id: string }[]>`
          SELECT id FROM orders WHERE event_id = ${owner.eventId}::uuid ORDER BY id FOR UPDATE`
      : await tx.$queryRaw<{ id: string }[]>`
          SELECT id FROM orders WHERE user_id = ANY(${owner.userIds}) ORDER BY id FOR UPDATE`;
  if (locked.length === 0) return 0;
  const ids = locked.map(({ id }) => id);
  await releaseQuota(tx, ids);
  const ofOrders = { order: { id: { in: ids } } };
  await tx.refund.deleteMany({ where: { payment: ofOrders } });
  await tx.paymentNotification.deleteMany({ where: { payment: ofOrders } });
  await tx.payment.deleteMany({ where: ofOrders });
  await tx.ticket.deleteMany({ where: { orderItem: { orderId: { in: ids } } } });
  await tx.orderItem.deleteMany({ where: { orderId: { in: ids } } });
  await tx.order.deleteMany({ where: { id: { in: ids } } });
  return ids.length;
}
