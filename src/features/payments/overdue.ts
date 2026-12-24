import "server-only";
import { getDb } from "@/lib/db";
import { overdueBefore } from "./rules";

type WithTickets = { ticketTypes: { id: string; reservedCount: number }[] };

/**
 * Kursi yang ditahan pesanan terlambat dihitung sebagai kursi kosong. Tanpa ini tiket tampil habis,
 * dan tidak ada orang yang memesan sehingga kuotanya tidak pernah dibebaskan.
 */
export async function withoutOverdue<T extends WithTickets>(events: T[], now: Date): Promise<T[]> {
  const ids = events.flatMap(({ ticketTypes }) => ticketTypes.map(({ id }) => id));
  if (ids.length === 0) return events;
  const held = await getDb().orderItem.groupBy({
    by: ["ticketTypeId"],
    where: { ticketTypeId: { in: ids }, order: { status: "PENDING_PAYMENT", expiresAt: { lt: overdueBefore(now) } } },
    _sum: { quantity: true },
  });
  if (held.length === 0) return events;
  const seats = new Map(held.map(({ ticketTypeId, _sum }) => [ticketTypeId, _sum.quantity ?? 0]));
  return events.map((event) => ({
    ...event,
    ticketTypes: event.ticketTypes.map((ticket) => ({
      ...ticket,
      reservedCount: ticket.reservedCount - (seats.get(ticket.id) ?? 0),
    })),
  }));
}
