"use client";

import { animate } from "motion/react";
import { useEffect, useRef } from "react";

const format = (value: number) => Math.round(value).toLocaleString("id-ID");

/** Angka menghitung naik saat pertama tampil. Tanpa JavaScript, angkanya langsung benar. */
export function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const from = useRef(0);

  useEffect(() => {
    const element = ref.current;
    if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const controls = animate(from.current, value, {
      duration: 0.9,
      ease: [0.2, 0.8, 0.2, 1],
      onUpdate: (current) => (element.textContent = format(current)),
    });
    from.current = value;
    return () => {
      controls.stop();
      element.textContent = format(value);
    };
  }, [value]);

  return (
    <span ref={ref} className="tabular-nums">
      {format(value)}
    </span>
  );
}
