import "server-only";
import { randomUUID } from "node:crypto";
import { getDb } from "@/lib/db";
import { placeOrder } from "./service";

/** Kursi yang disisakan, agar masuk sebagai demo saja tidak menghabiskan sebuah event. */
const SPARE_SEATS = 10;

/** Satu tiket agar dashboard customer demo langsung berisi. Gagal di sini tidak menggagalkan proses masuk. */
export async function giveSampleTicket(user: { id: string; name: string; email: string }) {
  try {
    const now = new Date();
    const tickets = await getDb().ticketType.findMany({
      where: {
        price: 0,
        isActive: true,
        salesStartAt: { lte: now },
        salesEndAt: { gt: now },
        event: { isSample: true, status: "PUBLISHED", endsAt: { gt: now } },
      },
      select: { id: true, eventId: true, quota: true, reservedCount: true, event: { select: { startsAt: true } } },
      orderBy: { event: { startsAt: "asc" } },
    });
    const free = tickets.filter((ticket) => ticket.quota - ticket.reservedCount > SPARE_SEATS);
    // Yang belum mulai didahulukan, karena pendaftarannya masih bisa dicoba dibatalkan.
    const ticket = free.find(({ event }) => event.startsAt > now) ?? free[0];
    if (!ticket) return;
    await placeOrder(user.id, {
      eventId: ticket.eventId,
      idempotencyKey: randomUUID(),
      items: [{ ticketTypeId: ticket.id, attendees: [{ name: user.name, email: user.email }] }],
    });
  } catch (error) {
    console.error("Tiket contoh:", error instanceof Error ? error.name : "gagal");
  }
}
