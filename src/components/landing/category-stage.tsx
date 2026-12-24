"use client";

import { useInView } from "motion/react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ticketLoginHref } from "@/features/events/links";
import type { EventSummary } from "@/features/events/sample-events";
import { PauseButton, useMotionControl } from "./motion-control";
import { SceneBoundary, use3d } from "./scene-support";

const CategoryScene = dynamic(() => import("./category-scene"), { ssr: false });

/** Kategori berganti sendiri sampai pengunjung memilih salah satu. */
export function CategoryStage({ events }: { events: EventSummary[] }) {
  const categories = [...new Set(events.map((event) => event.category))];
  const [active, setActive] = useState(0);
  const [chosen, setChosen] = useState(false);
  const [ready, setReady] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const { paused } = useMotionControl();
  const show3d = use3d();
  const near = useInView(sectionRef, { margin: "900px 0px", once: true });
  const visible = useInView(sectionRef);
  const handleReady = useCallback(() => setReady(true), []);
  const cycling = show3d && visible && !paused && !chosen;
  const count = categories.length;

  useEffect(() => {
    if (!cycling) return;
    const timer = setInterval(() => setActive((value) => (value + 1) % count), 3200);
    return () => clearInterval(timer);
  }, [cycling, count]);

  const category = categories[active];
  const matching = events.filter((event) => event.category === category);
  if (!category) return null;

  return (
    <section
      ref={sectionRef}
      data-brand
      aria-labelledby="category-title"
      className="overflow-clip bg-plum py-14 text-cream md:py-20"
    >
      <div className="shell grid items-center gap-x-10 gap-y-4 md:grid-cols-2">
        <div className="relative h-[320px] md:order-2 md:h-[560px]">
          <div
            className={`absolute inset-0 grid place-items-center transition-opacity duration-300 ${show3d && ready ? "opacity-0" : ""}`}
          >
            <div className="relative aspect-video w-full max-w-[460px] rotate-3 overflow-clip rounded-cover">
              <Image src={matching[0].image} alt="" fill className="object-cover" />
            </div>
          </div>
          {show3d && near && (
            <div aria-hidden="true" className="absolute inset-0">
              <SceneBoundary onError={() => setReady(false)}>
                <CategoryScene
                  category={category}
                  paused={paused}
                  visible={visible}
                  onReady={handleReady}
                />
              </SceneBoundary>
            </div>
          )}
          {show3d && <PauseButton className="absolute right-0 bottom-0" />}
        </div>
        <div>
          <h2 id="category-title" className="text-[clamp(1.6rem,3.2vw,2.4rem)]">
            Lagi ingin apa?
          </h2>
          <div role="group" aria-label="Pilih kategori" className="mt-4 flex flex-wrap gap-x-6 md:flex-col md:items-start">
            {categories.map((name, index) => (
              <button
                key={name}
                type="button"
                aria-pressed={index === active}
                onClick={() => {
                  setActive(index);
                  setChosen(true);
                }}
                className="min-h-11 origin-left cursor-pointer font-display text-[clamp(1.35rem,3.4vw,2.7rem)] leading-tight font-black transition duration-300 [font-stretch:120%] hover:text-pink aria-pressed:text-yellow md:aria-pressed:translate-x-4"
              >
                {name}
              </button>
            ))}
          </div>
          <ul className="mt-5 min-h-[112px]">
            {matching.slice(0, 2).map((event) => (
              <li key={event.slug}>
                <Link
                  href={ticketLoginHref(event.slug)}
                  className="flex min-h-12 items-center justify-between gap-4 border-b border-cream/30 py-2 hover:text-yellow"
                >
                  <span className="font-semibold">{event.title}</span>
                  <span className="text-right text-sm">
                    {event.isLive ? "Berlangsung" : `${event.startDay} ${event.startMonth}`}, {event.city}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
