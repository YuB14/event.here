import type { EventSummary } from "@/features/events/sample-events";
import styles from "./landing.module.css";

/** Hiasan: semua event yang sama tersedia sebagai kartu di bawahnya. */
export function EventTape({ events }: { events: EventSummary[] }) {
  return (
    <div
      aria-hidden="true"
      className="overflow-clip bg-stage py-4 font-display text-[clamp(1.1rem,2.2vw,1.6rem)] leading-normal font-extrabold text-yellow [font-stretch:125%]"
    >
      <div className={styles.tape}>
        {[...events, ...events].map((event, index) => (
          <span key={index} className="pr-11 whitespace-nowrap">
            {event.title}{" "}
            <span className="pl-9 text-pink">
              {event.isLive ? "Berlangsung" : `${event.startDay} ${event.startMonth}`}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}
