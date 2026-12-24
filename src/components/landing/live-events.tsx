"use client";

import { useInView } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ticketLoginHref } from "@/features/events/links";
import type { EventSummary } from "@/features/events/sample-events";
import styles from "./landing.module.css";
import { PauseButton, useMotionControl, useReducedMotionPreference } from "./motion-control";
import { TiltCard } from "./tilt-card";

const PIXELS_PER_SECOND = 55;

/**
 * Deretan event yang bergulir sendiri. Memakai gulir bawaan browser, sehingga
 * tetap bisa digeser dengan jari. Daftarnya digandakan agar putarannya mulus.
 */
export function LiveEvents({ events }: { events: EventSummary[] }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const holdUntil = useRef(0);
  const [copies, setCopies] = useState(2);
  const { paused } = useMotionControl();
  const reduced = useReducedMotionPreference();
  const visible = useInView(scrollerRef);

  // Layar sangat lebar butuh lebih banyak salinan agar tidak ada celah kosong.
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const observer = new ResizeObserver(() => {
      const width = scroller.querySelector("ul")?.offsetWidth;
      if (width) setCopies(Math.ceil(scroller.clientWidth / width) + 1);
    });
    observer.observe(scroller);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller || paused || reduced || !visible) return;
    let frame = 0;
    let last = performance.now();
    let position = scroller.scrollLeft;

    const step = (now: number) => {
      const delta = Math.min(now - last, 50) / 1000;
      last = now;
      const held =
        now < holdUntil.current || scroller.matches(":hover, :has(:focus-visible)");
      // Ikuti posisi baru jika pengunjung menggeser sendiri, misalnya lewat keyboard.
      const moved = Math.abs(scroller.scrollLeft - position) > 2;
      if (held || moved) {
        position = scroller.scrollLeft;
      } else {
        const width = scroller.querySelector("ul")?.offsetWidth ?? 0;
        position += PIXELS_PER_SECOND * delta;
        if (width && position >= width) position -= width;
        scroller.scrollLeft = position;
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [paused, reduced, visible]);

  function hold(milliseconds: number) {
    holdUntil.current = performance.now() + milliseconds;
  }

  function move(direction: 1 | -1) {
    const scroller = scrollerRef.current;
    const list = scroller?.querySelector("ul");
    if (!scroller || !list) return;
    hold(1500);
    const card = list.offsetWidth / events.length;
    // Lompat satu putaran penuh dulu supaya ujung deretan tidak terasa.
    if (!reduced) {
      if (direction < 0 && scroller.scrollLeft < card) scroller.scrollLeft += list.offsetWidth;
      if (direction > 0 && scroller.scrollLeft >= list.offsetWidth) scroller.scrollLeft -= list.offsetWidth;
    }
    scroller.scrollBy({ left: card * direction, behavior: reduced ? "auto" : "smooth" });
  }

  return (
    <section className="overflow-clip py-14 md:py-20" aria-labelledby="live-title">
      <div className="shell flex flex-wrap items-center gap-x-6 gap-y-3">
        <h2 id="live-title" className="mr-auto text-[clamp(1.6rem,3.2vw,2.4rem)]">
          Sedang berlangsung
        </h2>
        <div className="flex gap-2">
          <PauseButton className="bg-ink text-bg" />
          <button type="button" className="chip bg-ink text-bg" aria-label="Event sebelumnya" onClick={() => move(-1)}>
            <Arrow className="rotate-180" />
          </button>
          <button type="button" className="chip bg-ink text-bg" aria-label="Event berikutnya" onClick={() => move(1)}>
            <Arrow />
          </button>
        </div>
      </div>
      <div
        ref={scrollerRef}
        className="mt-3 flex overflow-x-auto py-4 [scrollbar-width:none]"
        onTouchStart={() => hold(60_000)}
        onTouchEnd={() => hold(2500)}
        onTouchCancel={() => hold(2500)}
        onWheel={() => hold(1500)}
      >
        {Array.from({ length: reduced ? 1 : copies }, (_, copy) => (
          <ul key={copy} aria-hidden={copy > 0 || undefined} className="flex flex-none">
            {events.map((event) => (
              <li key={event.slug} className="w-[min(82vw,400px)] flex-none pl-4 md:pl-6">
                <LiveCard event={event} duplicate={copy > 0} />
              </li>
            ))}
          </ul>
        ))}
      </div>
    </section>
  );
}

function Arrow({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" className={className}>
      <path d="M3 10h13M11 5l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function LiveCard({ event, duplicate }: { event: EventSummary; duplicate: boolean }) {
  return (
    <TiltCard>
      <article data-brand className="group relative overflow-clip rounded-cover bg-stage text-white dark:ring-1 dark:ring-line">
        <div className="relative aspect-video overflow-clip">
          <Image
            src={event.image}
            alt={event.imageAlt}
            fill
            className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-106"
          />
        </div>
        <div className="p-5">
          <p className="flex items-center gap-2.5 text-sm font-semibold text-yellow">
            <span aria-hidden="true" className={`${styles.pulse} size-2.5 rounded-full bg-coral`} />
            Sampai {event.endLabel}
          </p>
          <h3 className="mt-1.5 truncate text-xl leading-snug">
            <Link
              href={ticketLoginHref(event.slug)}
              tabIndex={duplicate ? -1 : undefined}
              className="after:absolute after:inset-0"
            >
              {event.title}
            </Link>
          </h3>
          <p className="mt-1 truncate text-sm">
            {event.venue}, {event.city}
          </p>
          <p className="mt-3 flex justify-between gap-4 font-semibold">
            <span>{event.priceLabel}</span>
            <span aria-hidden="true" className="text-yellow">
              Ambil tiket
            </span>
          </p>
        </div>
      </article>
    </TiltCard>
  );
}
