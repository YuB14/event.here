import type { ReactNode } from "react";
import { eventPhase } from "@/features/events/summary";
import type { TicketStatus } from "@/features/orders/queries";
import type { OrderStatus } from "@/generated/prisma/enums";

type BadgeProps = {
  event: { status: "DRAFT" | "PUBLISHED" | "CANCELLED"; startsAt: Date; endsAt: Date };
  now: Date;
};

export function StatusBadge({ event, now }: BadgeProps) {
  const phase = eventPhase(event, now);
  const [label, style] =
    event.status === "DRAFT"
      ? ["Draf", "text-warning"]
      : event.status === "CANCELLED"
        ? ["Dibatalkan", "text-danger"]
        : phase === "LIVE"
          ? ["Berlangsung", "text-success"]
          : phase === "UPCOMING"
            ? ["Terbit", "text-ink"]
            : ["Selesai", "text-muted"];
  return <Badge tone={style}>{label}</Badge>;
}

const orderBadges: Record<OrderStatus, [string, string]> = {
  PENDING_PAYMENT: ["Menunggu pembayaran", "text-warning"],
  CONFIRMED: ["Terkonfirmasi", "text-success"],
  EXPIRED: ["Kedaluwarsa", "text-muted"],
  CANCELLED: ["Dibatalkan", "text-danger"],
  REFUND_PENDING: ["Menunggu refund", "text-warning"],
  REFUNDED: ["Sudah direfund", "text-muted"],
};

/** Event yang dibatalkan lebih penting daripada status pesanannya sendiri. */
export function OrderBadge({ status, eventCancelled }: { status: OrderStatus; eventCancelled: boolean }) {
  const [label, tone] = eventCancelled && status === "CONFIRMED" ? ["Event dibatalkan", "text-danger"] : orderBadges[status];
  return <Badge tone={tone}>{label}</Badge>;
}

export const ticketStatusLabel: Record<TicketStatus, string> = {
  VALID: "Berlaku",
  USED: "Sudah dipakai",
  ENDED: "Event selesai",
  EVENT_CANCELLED: "Event dibatalkan",
  VOID: "Dibatalkan",
};

export function AttendanceBadge({ status, present }: { status: "ACTIVE" | "VOID"; present: boolean }) {
  const [label, tone] = status === "VOID" ? ["Tiket batal", "text-danger"] : present ? ["Hadir", "text-success"] : ["Belum hadir", "text-muted"];
  return <Badge tone={tone}>{label}</Badge>;
}

/** Titik berwarna dan teks: warna tidak pernah menjadi satu-satunya penanda. */
function Badge({ tone, children }: { tone: string; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-2 font-semibold whitespace-nowrap ${tone}`}>
      <span aria-hidden="true" className="size-2 rounded-full bg-current" />
      {children}
    </span>
  );
}
