"use client";

import {
  createContext,
  useContext,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

const MotionContext = createContext({ paused: false, toggle: () => {} });

export const useMotionControl = () => useContext(MotionContext);

/** Satu tombol jeda untuk semua gerakan berulang: 3D, sorot lampu, pita, dan deretan event. */
export function MotionControl({ children }: { children: ReactNode }) {
  const [paused, setPaused] = useState(false);
  return (
    <MotionContext value={{ paused, toggle: () => setPaused((value) => !value) }}>
      <div data-paused={paused}>{children}</div>
    </MotionContext>
  );
}

/** Setiap bagian yang bergerak sendiri menyediakan tombol ini. */
export function PauseButton({ className = "" }: { className?: string }) {
  const { paused, toggle } = useMotionControl();
  const reduced = useReducedMotionPreference();
  if (reduced) return null;
  return (
    <button type="button" className={`chip ${className}`} onClick={toggle}>
      {paused ? "Lanjutkan gerakan" : "Jeda gerakan"}
    </button>
  );
}

const query = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

/** Di server dianggap `true`, sehingga gerakan baru aktif setelah browser siap. */
export function useReducedMotionPreference() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => true,
  );
}
