"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect } from "react";
import {
  BackSide,
  BoxGeometry,
  Color,
  Mesh,
  MeshBasicMaterial,
  NeutralToneMapping,
  PMREMGenerator,
  Scene,
} from "three";

/** Tone mapping ini menjaga warna merek tetap cerah pada cahaya terang. */
export const renderer = { toneMapping: NeutralToneMapping };

export const isSmallScreen = () => window.innerWidth < 860;

/**
 * Menyiapkan semua bahan di latar sebelum adegan digambar, supaya halaman tidak
 * tersendat. Taruh paling akhir di dalam adegan, dan jangan menggambar sebelum selesai.
 */
export function Prepare({ onReady }: { onReady: () => void }) {
  const get = useThree((state) => state.get);
  useEffect(() => {
    let active = true;
    const done = () => {
      if (active) onReady();
    };
    const { gl, scene, camera } = get();
    gl.compileAsync(scene, camera).then(done, done);
    return () => {
      active = false;
    };
  }, [get, onReady]);
  return null;
}

type Panel = { color: string; power: number; at: [number, number, number]; size: [number, number, number] };

/** Panel lampu studio. Bentuk inilah yang terlihat memantul di benda mengilap. */
const panels: Panel[] = [
  { color: "#ffffff", power: 9, at: [0, 5.6, 1], size: [6, 0.1, 4] },
  { color: "#fff4ea", power: 7, at: [-6, 1.5, 3], size: [0.1, 5, 2.4] },
  { color: "#ffc7dc", power: 5, at: [6, 1, 1], size: [0.1, 5, 1.6] },
  { color: "#ffd23f", power: 4, at: [3, 2.5, -6], size: [3, 3, 0.1] },
  { color: "#ffffff", power: 2, at: [0, 0.5, 7], size: [7, 3, 0.1] },
];

function createStudio() {
  const studio = new Scene();
  const box = new BoxGeometry();
  const room = new Mesh(box, new MeshBasicMaterial({ color: "#8f7a8c", side: BackSide }));
  room.scale.set(16, 13, 16);
  studio.add(room);
  for (const { color, power, at, size } of panels) {
    const panel = new Mesh(
      box,
      new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power) }),
    );
    panel.position.set(...at);
    panel.scale.set(...size);
    studio.add(panel);
  }
  return studio;
}

type StudioProps = {
  /** Setengah lebar dan tinggi area yang bisa terkena bayangan. */
  shadowArea?: [number, number];
  environment?: number;
  light?: number;
};

/** Pantulan studio dan tiga lampu: utama, pengisi, dan tepi. */
export function Studio({ shadowArea, environment = 0.55, light = 1 }: StudioProps) {
  const get = useThree((state) => state.get);

  useLayoutEffect(() => {
    const { gl, scene } = get();
    // Menunggu laporan galat tiap bahan membuat halaman tersendat.
    gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
    const studio = createStudio();
    const generator = new PMREMGenerator(gl);
    const target = generator.fromScene(studio, 0.03);
    generator.dispose();
    studio.traverse((object) => {
      if (object instanceof Mesh) {
        object.geometry.dispose();
        object.material.dispose();
      }
    });
    scene.environment = target.texture;
    scene.environmentIntensity = environment;
    return () => {
      scene.environment = null;
      target.dispose();
    };
  }, [get, environment]);

  const [width, height] = shadowArea ?? [1, 1];
  const detail = isSmallScreen() ? 512 : 1024;

  return (
    <>
      <directionalLight
        position={[-4, 7, 8]}
        intensity={2.1 * light}
        color="#fff6ea"
        castShadow={Boolean(shadowArea)}
        shadow-mapSize={[detail, detail]}
        shadow-radius={5}
        shadow-bias={-0.0006}
        shadow-normalBias={0.03}
      >
        <orthographicCamera attach="shadow-camera" args={[-width, width, height, -height, 0.5, 30]} />
      </directionalLight>
      <directionalLight position={[7, 1, 6]} intensity={0.55 * light} color="#ffc7dc" />
      <directionalLight position={[3, 5, -7]} intensity={2.4 * light} color="#ffe39a" />
    </>
  );
}
