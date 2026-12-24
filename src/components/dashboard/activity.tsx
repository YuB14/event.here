import type { listAudit } from "@/features/audit/queries";
import { relativeTime } from "@/lib/relative-time";

type Item = Awaited<ReturnType<typeof listAudit>>["items"][number];

export function Activity({ items, now }: { items: Item[]; now: Date }) {
  return (
    <ol className="stagger">
      {items.map((item) => (
        <li key={item.id} className="relative pb-6 pl-6 last:pb-0">
          <span aria-hidden="true" className="absolute top-2 bottom-[-8px] left-[4px] w-0.5 bg-line [li:last-child>&]:hidden" />
          <span aria-hidden="true" className="absolute top-[7px] left-0 size-2.5 rounded-full bg-accent" />
          <p className="wrap-anywhere">
            <strong>{item.actor}</strong> {item.text} {item.label && <strong>{item.label}</strong>}
          </p>
          {item.reason && <p className="wrap-anywhere">Alasan: {item.reason}</p>}
          <p className="text-sm text-muted">{relativeTime(item.createdAt, now)}</p>
        </li>
      ))}
    </ol>
  );
}
