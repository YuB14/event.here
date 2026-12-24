"use client";

import type { MouseEvent } from "react";

export function SkipLink() {
  // Next.js menyimpan halaman sebelumnya dalam keadaan tersembunyi, jadi bisa
  // ada dua #konten sekaligus. Pilih yang sedang terlihat.
  function focusVisibleContent(event: MouseEvent) {
    const main = [...document.querySelectorAll("main")].find((element) =>
      element.checkVisibility(),
    );
    if (!main) return;
    event.preventDefault();
    main.tabIndex = -1;
    main.focus();
  }

  return (
    <a
      href="#konten"
      onClick={focusVisibleContent}
      className="sr-only z-50 rounded-control bg-stage px-4 py-3 font-semibold text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
    >
      Langsung ke isi
    </a>
  );
}
