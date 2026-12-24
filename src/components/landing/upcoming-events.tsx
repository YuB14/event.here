"use client";

import { AnimatePresence, motion, MotionConfig, preloadFeatures } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ticketLoginHref } from "@/features/events/links";
import type { EventSummary } from "@/features/events/sample-events";
import { Reveal } from "./reveal";
import { TiltCard } from "./tilt-card";

const ALL = "Semua";
const ease = [0.2, 0.8, 0.2, 1] as const;

export function UpcomingEvents({ events }: { events: EventSummary[] }) {
  const [category, setCategory] = useState(ALL);
  // Tanpa ini, perpindahan kartu pada klik filter pertama tidak teranimasi.
  useEffect(() => {
    preloadFeatures().catch(() => {});
  }, []);

  const categories = [ALL, ...new Set(events.map((event) => event.category))];
  const shown = events.filter((event) => category === ALL || event.category === category);

  return (
    <section id="akan-datang" className="py-14 md:py-24" aria-labelledby="upcoming-title">
      <div className="shell">
        <h2 id="upcoming-title" className="text-[clamp(1.6rem,3.2vw,2.4rem)]">
          Akan datang
        </h2>
        <p className="mt-2 text-muted">Pilih event untuk mengambil tiket. Kamu perlu masuk dulu.</p>
        {events.length === 0 ? (
          <p className="mt-6">Belum ada event baru. Coba lagi besok.</p>
        ) : (
          <MotionConfig reducedMotion="user">
            <div
              role="group"
              aria-label="Kategori event"
              className="-mx-1 my-5 flex gap-2 overflow-x-auto px-1 py-1.5"
            >
              {categories.map((name) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={name === category}
                  onClick={() => setCategory(name)}
                  className="min-h-11 flex-none cursor-pointer rounded-full border-[1.5px] border-control px-4 transition-colors duration-150 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-bg"
                >
                  {name}
                </button>
              ))}
            </div>
            <p role="status" className="sr-only">
              {shown.length} event ditampilkan
            </p>
            <ul className="relative grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              <AnimatePresence initial={false} mode="popLayout">
                {shown.map((event, index) => (
                  <motion.li
                    key={event.slug}
                    layout
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.94 }}
                    transition={{ duration: 0.3, ease }}
                  >
                    <Reveal delay={(index % 3) * 0.06} className="h-full">
                      <TiltCard className="h-full">
                        <EventCard event={event} />
                      </TiltCard>
                    </Reveal>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </MotionConfig>
        )}
      </div>
    </section>
  );
}

function EventCard({ event }: { event: EventSummary }) {
  return (
    <article className="group relative flex h-full flex-col transition-transform duration-150 motion-safe:hover:-translate-y-1">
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
      </div>
      <h3 className="mt-3.5 mb-1 text-lg leading-tight">
        <Link
          href={ticketLoginHref(event.slug)}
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
        {event.remaining < 10 ? (
          <span className="text-sm text-danger">Sisa {event.remaining}</span>
        ) : (
          <span className="text-sm font-normal text-muted">{event.category}</span>
        )}
      </p>
    </article>
  );
}
