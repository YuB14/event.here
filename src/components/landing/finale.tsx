"use client";

import { useInView } from "motion/react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useCallback, useRef, useState } from "react";
import { ButtonLink } from "@/components/ui/button-link";
import type { EventSummary } from "@/features/events/sample-events";
import { PauseButton, useMotionControl } from "./motion-control";
import { SceneBoundary, use3d } from "./scene-support";

const PosterScene = dynamic(() => import("./poster-scene"), { ssr: false });

export function Finale({ events }: { events: EventSummary[] }) {
  const areaRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [images] = useState(() => events.map((event) => event.image));
  const { paused } = useMotionControl();
  const show3d = use3d();
  const near = useInView(areaRef, { margin: "900px 0px", once: true });
  const visible = useInView(areaRef);
  const handleReady = useCallback(() => setReady(true), []);
  const live = show3d && ready;

  return (
    <section data-brand aria-labelledby="finale-title" className="overflow-clip bg-stage py-14 text-[#f8eff3] md:py-20">
      <div className="shell text-center">
        <h2 id="finale-title" className="text-[clamp(2.2rem,6.4vw,5.6rem)] leading-[1.08] font-black text-yellow [font-stretch:122%]">
          Sampai ketemu di sana!
        </h2>
      </div>
      <div
        ref={areaRef}
        className={`relative mt-4 h-[320px] touch-pan-y select-none md:h-[480px] ${live ? "cursor-grab active:cursor-grabbing" : ""}`}
      >
        <div
          aria-hidden="true"
          className={`absolute inset-0 flex items-center justify-center transition-opacity duration-300 ${live ? "opacity-0" : ""}`}
        >
          {images.slice(0, 3).map((image, index) => (
            <div
              key={image}
              className="relative -mx-4 aspect-video w-[38%] max-w-[380px] overflow-clip rounded-card"
              style={{ rotate: `${(index - 1) * 7}deg`, zIndex: index === 1 ? 1 : 0 }}
            >
              <Image src={image} alt="" fill className="object-cover" />
            </div>
          ))}
        </div>
        {show3d && near && (
          <div
            aria-hidden="true"
            className="absolute inset-0 [mask-image:linear-gradient(#000_78%,transparent)]"
          >
            <SceneBoundary onError={() => setReady(false)}>
              <PosterScene
                images={images}
                areaRef={areaRef}
                paused={paused}
                visible={visible}
                onReady={handleReady}
              />
            </SceneBoundary>
          </div>
        )}
      </div>
      <div className="shell grid justify-items-center gap-6 text-center">
        {live && (
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            <p className="text-sm">Geser untuk memutar poster.</p>
            <PauseButton className="border border-white/40" />
          </div>
        )}
        <p className="max-w-[62ch]">
          Ini proyek portofolio, jadi semua event di sini fiktif. Login,
          pendaftaran, dan tiket QR sedang dibangun.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <ButtonLink href="/register" variant="yellow">
            Buat akun
          </ButtonLink>
          <ButtonLink href="/login" variant="outline">
            Masuk
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
