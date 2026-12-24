import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { randomCode } from "@/lib/random-code";

type Line = { id: string; attendees: { name: string; email: string }[] };

/** Satu tiket untuk setiap peserta. Panggil di transaksi yang mengonfirmasi pesanannya. */
export async function issueTickets(tx: Prisma.TransactionClient, eventId: string, lines: Line[]) {
  await tx.ticket.createMany({
    data: lines.flatMap(({ id, attendees }) =>
      attendees.map(({ name, email }, index) => ({
        code: randomCode(10),
        orderItemId: id,
        eventId,
        sequence: index + 1,
        attendeeName: name,
        attendeeEmail: email,
      })),
    ),
  });
}
