"use client";

import { animate, inView } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";

/**
 * Memunculkan isi saat digulir. Isi baru disembunyikan setelah JavaScript siap
 * dan hanya jika masih di bawah layar, sehingga tidak pernah hilang jika skrip gagal.
 */
export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (element.getBoundingClientRect().top < window.innerHeight) return;

    element.style.opacity = "0";
    const stop = inView(
      element,
      () => {
        animate(element, { opacity: [0, 1], y: [16, 0] }, { duration: 0.3, delay, ease: [0.2, 0.8, 0.2, 1] });
      },
      // Batas atas dibuat besar agar isi yang terlewati lompatan gulir ikut muncul.
      { margin: "100000px 0px -8% 0px" },
    );
    return () => {
      stop();
      element.style.opacity = "";
    };
  }, [delay]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
