"use client";

import { AnimatePresence, motion, MotionConfig, preloadFeatures } from "motion/react";
import Link from "next/link";
import { memo, useDeferredValue, useEffect, useState } from "react";
import { EventCard } from "@/components/events/event-card";
import type { EventSummary } from "@/features/events/summary";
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
  // Tombol berubah lebih dulu, daftar kartu yang lebih berat menyusul.
  const listed = useDeferredValue(category);

  return (
    <section id="akan-datang" className="py-14 md:py-24" aria-labelledby="upcoming-title">
      <div className="shell">
        <h2 id="upcoming-title" className="text-[clamp(1.6rem,3.2vw,2.4rem)]">
          Akan datang
        </h2>
        <p className="mt-2 text-muted">Pilih event untuk melihat detail dan tiketnya.</p>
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
            <EventGrid events={events} category={listed} />
            <Link href="/events" className="mt-10 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
              Cari di semua event
            </Link>
          </MotionConfig>
        )}
      </div>
    </section>
  );
}

const EventGrid = memo(function EventGrid({ events, category }: { events: EventSummary[]; category: string }) {
  const shown = events.filter((event) => category === ALL || event.category === category);
  return (
    <>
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
    </>
  );
});
