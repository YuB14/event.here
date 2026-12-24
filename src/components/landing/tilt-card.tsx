"use client";

import { motion, useSpring } from "motion/react";
import type { PointerEvent, ReactNode } from "react";
import { useReducedMotionPreference } from "./motion-control";

const spring = { stiffness: 260, damping: 24 };

/** Kartu miring tipis mengikuti mouse. Sentuhan jari diabaikan. */
export function TiltCard({ children, className }: { children: ReactNode; className?: string }) {
  const reduced = useReducedMotionPreference();
  const rotateX = useSpring(0, spring);
  const rotateY = useSpring(0, spring);

  function tilt(event: PointerEvent<HTMLDivElement>) {
    if (reduced || event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    rotateX.set(-((event.clientY - box.top) / box.height - 0.5) * 7);
    rotateY.set(((event.clientX - box.left) / box.width - 0.5) * 7);
  }

  function reset() {
    rotateX.set(0);
    rotateY.set(0);
  }

  return (
    <motion.div
      className={className}
      style={{ rotateX, rotateY, transformPerspective: 900 }}
      onPointerMove={tilt}
      onPointerLeave={reset}
    >
      {children}
    </motion.div>
  );
}
