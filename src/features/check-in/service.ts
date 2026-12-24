import "server-only";
import { writeAudit } from "@/features/audit/log";
import { readQrPayload } from "@/features/tickets/qr-payload";
import { Prisma } from "@/generated/prisma/client";
import { getDb } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { parseId } from "@/lib/ids";
import { limitRate } from "@/lib/rate-limit";
import type { CurrentUser } from "@/lib/session";
import type { CheckInInput } from "./schema";

type Actor = Pick<CurrentUser, "id">;

export type CheckInResult = {
  result: "SUCCESS" | "ALREADY_CHECKED_IN" | "WRONG_EVENT" | "VOID" | "INVALID";
  ticket: { code: string; attendeeName: string; ticketType: string; eventTitle: string } | null;
  checkedInAt: Date | null;
};

const INVALID: CheckInResult = { result: "INVALID", ticket: null, checkedInAt: null };

/** Tiket yang ditolak bukan kesalahan: jawabannya menjelaskan alasannya. */
export async function checkIn(admin: Actor, { eventId, qr, code }: CheckInInput): Promise<CheckInResult> {
  await limitRate(`check-in|${admin.id}`, 120, 60);
  const scanned = qr === undefined ? null : readQrPayload(qr);
  if (qr !== undefined && !scanned) return INVALID;

  // Semua syarat ada di dalam satu UPDATE, sehingga hanya satu perangkat yang bisa berhasil.
  const target = scanned
    ? Prisma.sql`id = ${scanned.id}::uuid AND qr_version = ${scanned.qrVersion}`
    : Prisma.sql`code = ${code}`;
  const db = getDb();
  const updated = await db.$executeRaw`
    UPDATE tickets SET checked_in_at = now(), checked_in_by = ${admin.id}, updated_at = now()
    WHERE ${target} AND event_id = ${eventId}::uuid AND status = 'ACTIVE' AND checked_in_at IS NULL
      AND EXISTS (SELECT 1 FROM events WHERE id = ${eventId}::uuid AND status = 'PUBLISHED')`;

  const row = await db.ticket.findUnique({
    where: scanned ? { id: scanned.id } : { code },
    select: {
      code: true,
      attendeeName: true,
      eventId: true,
      status: true,
      qrVersion: true,
      checkedInAt: true,
      orderItem: { select: { ticketName: true } },
      event: { select: { title: true, status: true } },
    },
  });
  if (!row || (scanned && scanned.qrVersion !== row.qrVersion)) return INVALID;

  const ticket = {
    code: row.code,
    attendeeName: row.attendeeName,
    ticketType: row.orderItem.ticketName,
    eventTitle: row.event.title,
  };
  const answer = (result: CheckInResult["result"]) => ({ result, ticket, checkedInAt: row.checkedInAt });
  if (updated > 0) return answer("SUCCESS");
  if (row.eventId !== eventId) return answer("WRONG_EVENT");
  if (row.status === "VOID" || row.event.status !== "PUBLISHED") return answer("VOID");
  if (row.checkedInAt) return answer("ALREADY_CHECKED_IN");
  // Check-in-nya baru saja dibatalkan perangkat lain, tepat di antara kedua perintah di atas.
  throw new AppError("INVALID_STATE", "Tiket ini baru saja berubah. Coba lagi.");
}

/** Untuk check-in yang keliru (BR-08). Alasannya masuk ke riwayat. */
export function undoCheckIn(admin: Actor, id: string, reason: string) {
  return getDb().$transaction(async (tx) => {
    const { count } = await tx.ticket.updateMany({
      where: { id: parseId(id), checkedInAt: { not: null } },
      data: { checkedInAt: null, checkedInBy: null },
    });
    const ticket = await tx.ticket.findUnique({ where: { id }, select: { code: true, event: { select: { title: true } } } });
    if (!ticket) throw new AppError("NOT_FOUND", "Tiket tidak ditemukan.");
    if (count === 0) throw new AppError("INVALID_STATE", "Tiket ini belum check-in.");
    await writeAudit(tx, { actorId: admin.id, action: "check-in.undo", entityId: id, label: ticket.event.title, reason });
    return { code: ticket.code };
  });
}
