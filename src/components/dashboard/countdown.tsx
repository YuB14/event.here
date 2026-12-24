"use client";

import { useEffect, useState } from "react";
import { DAY, HOUR } from "@/features/events/time";

const MINUTE = 60_000;

function parts(milliseconds: number) {
  const left = Math.max(0, milliseconds);
  return [
    { value: Math.floor(left / DAY), label: "hari" },
    { value: Math.floor((left % DAY) / HOUR), label: "jam" },
    { value: Math.floor((left % HOUR) / MINUTE), label: "menit" },
  ];
}

/** `now` datang dari server supaya tampilan pertama sama di server dan browser. */
export function Countdown({ target, now }: { target: number; now: number }) {
  const [current, setCurrent] = useState(now);

  useEffect(() => {
    const timer = setInterval(() => setCurrent(Date.now()), 10_000);
    return () => clearInterval(timer);
  }, []);

  return (
    <p className="flex gap-5">
      {parts(target - current).map(({ value, label }) => (
        <span key={label}>
          <span
            key={value}
            className="block font-display text-[clamp(2rem,4vw,3rem)] leading-none font-black tabular-nums motion-safe:animate-[rise-in_.4s_cubic-bezier(.2,.8,.2,1)]"
          >
            {value}
          </span>
          <span className="text-sm">{label}</span>
        </span>
      ))}
    </p>
  );
}
