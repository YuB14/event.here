import "server-only";
import type { Prisma } from "@/generated/prisma/client";

/** Semua tindakan yang dicatat, beserta kalimatnya di halaman riwayat. */
export const auditActions = {
  "event.create": "membuat event",
  "event.update": "mengubah event",
  "event.publish": "menerbitkan event",
  "event.unpublish": "menarik event ke draf",
  "event.cancel": "membatalkan event",
  "event.delete": "menghapus event",
  "ticket.create": "menambah tiket di",
  "ticket.update": "mengubah tiket di",
  "ticket.delete": "menghapus tiket di",
  "check-in.undo": "membatalkan check-in di",
  "attendee.export": "mengunduh daftar peserta",
  "category.create": "menambah kategori",
  "category.update": "mengubah kategori",
  "category.delete": "menghapus kategori",
  "user.create": "menambah pengguna",
  "user.update": "mengubah pengguna menjadi",
  "user.delete": "menghapus pengguna",
} as const;

export type AuditAction = keyof typeof auditActions;

/**
 * `label` tampil di riwayat dan terlihat admin demo, jadi jangan isi dengan data pribadi.
 * `reason` ditulis bebas oleh admin, jadi tidak pernah dikirim ke admin demo.
 */
type Entry = { actorId: string; action: AuditAction; entityId: string; label: string; reason?: string };

/** Panggil di dalam transaksi yang sama dengan perubahannya. */
export function writeAudit(tx: Prisma.TransactionClient, { actorId, action, entityId, label, reason }: Entry) {
  return tx.auditLog.create({
    data: { actorId, action, entityType: action.split(".")[0], entityId, metadata: { label, ...(reason && { reason }) } },
  });
}
