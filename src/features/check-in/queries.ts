import "server-only";
import { writeAudit } from "@/features/audit/log";
import { formatFull } from "@/features/events/time";
import { maskEmail, maskName } from "@/features/users/mask";
import type { Prisma } from "@/generated/prisma/client";
import { getDb } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { parseId } from "@/lib/ids";
import { containsText } from "@/lib/search";
import type { CurrentUser } from "@/lib/session";
import { toCsv } from "./csv";
import { normalizeCode, type AttendeeFilter } from "./schema";

const PAGE_SIZE = 25;
type Viewer = Pick<CurrentUser, "id" | "isDemo">;

const columns = {
  id: true,
  code: true,
  attendeeName: true,
  attendeeEmail: true,
  status: true,
  checkedInAt: true,
  orderItem: { select: { ticketName: true, order: { select: { orderNumber: true } } } },
} satisfies Prisma.TicketSelect;
const orderBy: Prisma.TicketOrderByWithRelationInput[] = [{ attendeeName: "asc" }, { id: "asc" }];

function toWhere(eventId: string, { q, attendance }: Pick<AttendeeFilter, "q" | "attendance">): Prisma.TicketWhereInput {
  const code = normalizeCode(q);
  return {
    eventId,
    status: attendance === "void" ? "VOID" : "ACTIVE",
    ...(attendance === "in" && { checkedInAt: { not: null } }),
    ...(attendance === "out" && { checkedInAt: null }),
    ...(q && {
      OR: [
        { attendeeName: containsText(q) },
        { attendeeEmail: containsText(q) },
        // `startsWith` membaca % dan _ sebagai "huruf apa saja", jadi hanya huruf dan angka yang dicari.
        ...(/^[0-9A-Z]+$/.test(code) ? [{ code: { startsWith: code } }] : []),
      ],
    }),
  };
}

/** Judul event dan jumlah kehadiran, untuk halaman peserta dan check-in. */
export async function getAttendance(eventId: string) {
  const id = parseId(eventId);
  const db = getDb();
  const [event, active, present] = await Promise.all([
    db.event.findUnique({ where: { id }, select: { id: true, slug: true, title: true, status: true, startsAt: true, endsAt: true, timezone: true } }),
    db.ticket.count({ where: { eventId: id, status: "ACTIVE" } }),
    db.ticket.count({ where: { eventId: id, status: "ACTIVE", checkedInAt: { not: null } } }),
  ]);
  if (!event) throw new AppError("NOT_FOUND", "Event tidak ditemukan.");
  return { ...event, active, present };
}

/** Untuk admin demo: nama dan email disamarkan, kode dan nomor pesanan tidak dikirim, pencarian dimatikan. */
export async function listAttendees(viewer: Viewer, event: { id: string; timezone: string }, filter: AttendeeFilter) {
  const where = toWhere(parseId(event.id), viewer.isDemo ? { ...filter, q: "" } : filter);
  const db = getDb();
  const [rows, total] = await Promise.all([
    db.ticket.findMany({ where, select: columns, orderBy, skip: (filter.page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    db.ticket.count({ where }),
  ]);
  return {
    items: rows.map((row) => ({
      id: row.id,
      name: viewer.isDemo ? maskName(row.attendeeName) : row.attendeeName,
      email: viewer.isDemo ? maskEmail(row.attendeeEmail) : row.attendeeEmail,
      code: viewer.isDemo ? null : row.code,
      ticketName: row.orderItem.ticketName,
      status: row.status,
      checkedInLabel: row.checkedInAt && formatFull(row.checkedInAt, event.timezone),
    })),
    total,
    page: filter.page,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

/** Berkas CSV sesuai filter. Setiap unduhan tercatat, karena isinya data pribadi. */
export async function exportAttendees(admin: Viewer, eventId: string, filter: AttendeeFilter) {
  const id = parseId(eventId);
  return getDb().$transaction(async (tx) => {
    const event = await tx.event.findUnique({ where: { id }, select: { slug: true, title: true, timezone: true } });
    if (!event) throw new AppError("NOT_FOUND", "Event tidak ditemukan.");
    const rows = await tx.ticket.findMany({ where: toWhere(id, filter), select: columns, orderBy });
    await writeAudit(tx, { actorId: admin.id, action: "attendee.export", entityId: id, label: event.title });
    const header = ["Nama", "Email", "Jenis tiket", "Kode tiket", "Nomor pesanan", "Kehadiran", "Waktu check-in"];
    const lines = rows.map((row) => [
      row.attendeeName,
      row.attendeeEmail,
      row.orderItem.ticketName,
      row.code,
      row.orderItem.order.orderNumber,
      row.status === "VOID" ? "Batal" : row.checkedInAt ? "Hadir" : "Belum hadir",
      row.checkedInAt ? formatFull(row.checkedInAt, event.timezone) : "",
    ]);
    return { fileName: `peserta-${event.slug}.csv`, csv: toCsv([header, ...lines]) };
  });
}
