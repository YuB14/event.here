"use client";

import dynamic from "next/dynamic";
import { useCallback, useRef, useState } from "react";
import { ButtonLink } from "@/components/ui/button-link";
import { FlatTicket } from "./flat-ticket";
import styles from "./landing.module.css";
import { PauseButton, useMotionControl } from "./motion-control";
import { SceneBoundary, use3d } from "./scene-support";

const HeroScene = dynamic(() => import("./hero-scene"), { ssr: false });

const title = ["Ada acara", "apa di", "kotamu?"];

export function Hero() {
  const heroRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const { paused } = useMotionControl();
  const show3d = use3d();
  const [sceneReady, setSceneReady] = useState(false);
  const [torn, setTorn] = useState(false);
  const ready = show3d && sceneReady;
  const handleReady = useCallback(() => setSceneReady(true), []);

  return (
    <section
      ref={heroRef}
      data-brand
      className="relative isolate overflow-clip bg-coral text-stage"
    >
      <div aria-hidden="true">
        <div className={styles.beam} />
        <div className={styles.beam} />
      </div>
      {show3d && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 -z-1 transition-opacity duration-500 ${ready ? "opacity-100" : "opacity-0"}`}
        >
          <SceneBoundary onError={() => setSceneReady(false)}>
            <HeroScene
              heroRef={heroRef}
              stageRef={stageRef}
              paused={paused}
              torn={torn}
              onReady={handleReady}
            />
          </SceneBoundary>
        </div>
      )}
      <div className="shell grid items-center gap-6 pt-10 pb-6 md:min-h-[min(760px,calc(100svh-110px))] md:grid-cols-[1fr_1.05fr] md:py-14 [@media(max-height:520px)]:min-h-0">
        <div>
          <h1 className="text-[clamp(2.6rem,5.2vw,4.8rem)] leading-[.98] font-black whitespace-nowrap [font-stretch:118%]">
            {title.map((line) => (
              <span key={line} className={styles.line}>
                <span>{line} </span>
              </span>
            ))}
          </h1>
          <p className="mt-5 mb-7 max-w-[42ch] text-lg font-medium">
            Temukan event, ambil tiketmu, lalu tunjukkan QR di pintu masuk.
          </p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="#akan-datang" variant="dark">
              Jelajahi event
            </ButtonLink>
            <ButtonLink href="/register" variant="outline">
              Buat akun
            </ButtonLink>
          </div>
        </div>
        <div
          ref={stageRef}
          className="relative grid h-[340px] place-items-center md:h-[clamp(300px,44vw,560px)]"
        >
          <div
            className={`w-[88%] max-w-[500px] -rotate-7 transition-opacity duration-300 ${ready ? "opacity-0" : ""}`}
          >
            <FlatTicket />
          </div>
          <div className="absolute right-0 bottom-0 flex flex-wrap justify-end gap-2">
            {ready && (
              <button type="button" className="chip" onClick={() => setTorn(!torn)}>
                {torn ? "Satukan lagi" : "Sobek tiketnya"}
              </button>
            )}
            <PauseButton />
          </div>
        </div>
      </div>
    </section>
  );
}
