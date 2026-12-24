"use client";

import { useMotionValueEvent, useScroll } from "motion/react";
import { useRef, useState } from "react";
import { FlatTicket } from "./flat-ticket";
import styles from "./landing.module.css";

const steps = [
  ["Pilih event", "Cari menurut kategori. Harga dan tanggal terlihat sejak awal."],
  ["Dapatkan QR", "Masuk ke akunmu, isi nama peserta, lalu tiket dengan QR terbit."],
  ["Tunjukkan di pintu", "Satu pindaian, satu orang masuk. Tiket yang sudah dipakai langsung dikenali."],
];

export function HowItWorks() {
  const listRef = useRef<HTMLOListElement>(null);
  const [step, setStep] = useState(0);
  const { scrollYProgress } = useScroll({
    target: listRef,
    offset: ["start 60%", "end 60%"],
  });

  useMotionValueEvent(scrollYProgress, "change", (progress) => {
    setStep(Math.min(steps.length - 1, Math.floor(progress * steps.length)));
  });

  return (
    <section
      id="cara-kerja"
      aria-label="Cara kerja"
      className="overflow-clip bg-pink py-10 text-stage"
    >
      <div className="shell grid md:grid-cols-2 md:gap-12">
        <div
          data-step={step}
          className={`${styles.demo} sticky top-[72px] z-1 grid h-[250px] place-items-center bg-pink md:order-2 md:top-[18vh] md:h-[62vh]`}
        >
          <div className="w-[calc(100%-80px)] max-w-[470px]">
            <FlatTicket />
          </div>
          <p
            aria-hidden="true"
            className={`${styles.stamp} rounded-[14px] border-6 border-current bg-pink px-4 py-1 font-display text-[clamp(2rem,5vw,3.6rem)] leading-tight font-black [font-stretch:130%]`}
          >
            Masuk!
          </p>
        </div>
        <ol ref={listRef}>
          {steps.map(([title, text]) => (
            <li key={title} className="flex min-h-[52vh] flex-col justify-center gap-3 md:min-h-[62vh]">
              <h2 className="text-[clamp(1.8rem,3.8vw,3rem)]">{title}</h2>
              <p className="max-w-[44ch] text-lg">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
