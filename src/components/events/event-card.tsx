import Image from "next/image";
import Link from "next/link";
import { ViewTransition } from "react";
import { eventHref, type EventsPath } from "@/features/events/links";
import type { EventSummary } from "@/features/events/summary";

export function EventCard({ event, base }: { event: EventSummary; base?: EventsPath }) {
  return (
    <article className="group relative flex h-full flex-col transition-transform duration-150 motion-safe:hover:-translate-y-1">
      <ViewTransition name={`cover-${event.slug}`} share="morph" default="none">
      <div className="relative aspect-video overflow-clip rounded-card">
        <Image
          src={event.image}
          alt={event.imageAlt}
          fill
          className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-106"
        />
        <p
          aria-hidden="true"
          className="absolute bottom-3 left-3 rounded-lg bg-cream px-2.5 py-1.5 text-center text-stage"
        >
          <span className="block font-display text-[1.35rem] leading-none font-extrabold">
            {event.startDay}
          </span>
          <span className="block text-[13px] leading-tight font-semibold">{event.startMonth}</span>
        </p>
        {event.isLive && (
          <p className="absolute top-3 left-3 rounded-full bg-stage px-3 py-1 text-sm font-semibold text-yellow">
            Berlangsung
          </p>
        )}
      </div>
      </ViewTransition>
      <h3 className="mt-3.5 mb-1 text-lg leading-tight">
        <Link
          href={eventHref(event.slug, base)}
          className="after:absolute after:inset-0 after:rounded-card"
        >
          {event.title}
        </Link>
      </h3>
      <p className="text-sm text-muted">
        {event.startLabel}. {event.city}
      </p>
      <p className="mt-auto flex items-baseline justify-between gap-3 pt-2.5 font-semibold">
        <span>{event.priceLabel}</span>
        {event.isComingSoon ? (
          <span className="text-sm">Segera hadir</span>
        ) : event.remaining > 0 && event.remaining < 10 ? (
          <span className="text-sm text-danger">Sisa {event.remaining}</span>
        ) : (
          <span className="text-sm font-normal text-muted">{event.category}</span>
        )}
      </p>
    </article>
  );
}
