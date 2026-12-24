import { eventPhase } from "@/features/events/summary";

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
  return (
    <span className={`inline-flex items-center gap-2 font-semibold whitespace-nowrap ${style}`}>
      <span aria-hidden="true" className="size-2 rounded-full bg-current" />
      {label}
    </span>
  );
}
