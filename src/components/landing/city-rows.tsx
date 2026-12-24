"use client";

import { motion, useScroll, useTransform } from "motion/react";
import Image from "next/image";
import { useRef } from "react";
import type { EventSummary } from "@/features/events/sample-events";
import { useReducedMotionPreference } from "./motion-control";

/** Dua baris nama kota yang bergeser berlawanan arah mengikuti gulir halaman. */
export function CityRows({ events }: { events: EventSummary[] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const reduced = useReducedMotionPreference();
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });
  const left = useTransform(scrollYProgress, [0, 1], ["0%", "-30%"]);
  const right = useTransform(scrollYProgress, [0, 1], ["-30%", "0%"]);

  const cities = events.filter(
    (event, index) =>
      event.city !== "Online" && events.findIndex(({ city }) => city === event.city) === index,
  );
  const half = Math.ceil(cities.length / 2);
  const rows = [
    { x: left, items: cities.slice(0, half) },
    { x: right, items: cities.slice(half) },
  ];

  return (
    <section
      ref={sectionRef}
      aria-labelledby="city-title"
      className="overflow-clip bg-yellow py-14 text-stage md:py-20"
    >
      <h2 id="city-title" className="shell text-[clamp(1.6rem,3.2vw,2.4rem)]">
        Ada di {cities.length} kota, dan bisa juga online
      </h2>
      <p className="sr-only">{cities.map((event) => event.city).join(", ")}</p>
      <div aria-hidden="true" className="mt-8 grid gap-4 md:gap-6">
        {rows.map(({ x, items }, row) => (
          <motion.div
            key={row}
            style={reduced ? undefined : { x }}
            className="flex w-max items-center font-display text-[clamp(2.8rem,9vw,8rem)] leading-none font-black [font-stretch:125%]"
          >
            {[...items, ...items, ...items].map((event, index) => (
              <span key={index} className="flex items-center whitespace-nowrap">
                {event.city}
                <span className="relative mx-[.25em] h-[.8em] w-[1.5em] overflow-clip rounded-full">
                  <Image src={event.image} alt="" fill className="object-cover" />
                </span>
              </span>
            ))}
          </motion.div>
        ))}
      </div>
    </section>
  );
}
