"use client";

import { useSyncExternalStore } from "react";
import { chosenTheme, isDark, setTheme, subscribeTheme, type Theme } from "@/lib/theme";

/** Matahari dan bulan ditukar lewat CSS, jadi ikonnya sudah benar sebelum JavaScript siap. */
export function ThemeToggle({ className = "hover:bg-sunken" }: { className?: string }) {
  return (
    <button
      type="button"
      aria-label="Ganti mode terang atau gelap"
      onClick={(event) => setTheme(isDark() ? "light" : "dark", event.currentTarget)}
      className={`grid size-11 flex-none cursor-pointer place-items-center rounded-lg ${className}`}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5.5 overflow-visible">
        <g
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          className="origin-center transition-[rotate,scale,opacity] duration-500 dark:scale-0 dark:rotate-90 dark:opacity-0"
        >
          <circle cx="12" cy="12" r="4" fill="currentColor" />
          <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M18.400 5.600 17 7M7 17l-1.400 1.400" />
        </g>
        <path
          d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z"
          fill="currentColor"
          className="origin-center scale-0 -rotate-90 opacity-0 transition-[rotate,scale,opacity] duration-500 dark:scale-100 dark:rotate-0 dark:opacity-100"
        />
      </svg>
    </button>
  );
}

const options: { value: Theme; label: string }[] = [
  { value: "system", label: "Ikuti perangkat" },
  { value: "light", label: "Terang" },
  { value: "dark", label: "Gelap" },
];

export function ThemeChoice() {
  const theme = useSyncExternalStore(subscribeTheme, chosenTheme, () => "system" as const);
  return (
    <div role="group" aria-label="Tampilan" className="flex flex-wrap gap-2">
      {options.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          aria-pressed={theme === value}
          onClick={(event) => setTheme(value, event.currentTarget)}
          className="min-h-11 cursor-pointer rounded-full border-[1.5px] border-control px-4 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-bg"
        >
          {label}
        </button>
      ))}
    </div>
  );
}
