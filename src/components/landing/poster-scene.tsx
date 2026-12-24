"use client";

import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { Suspense, useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { ExtrudeGeometry, MathUtils, Shape, ShapeGeometry, TextureLoader, type Group, type Texture } from "three";
import { canvasResize } from "./scene-support";
import { Prepare, renderer, Studio } from "./studio";
import { Paper } from "./surfaces";
import { palette } from "./ticket-geometry";

type SceneProps = {
  images: string[];
  areaRef: RefObject<HTMLElement | null>;
  paused: boolean;
  visible: boolean;
  onReady: () => void;
};

const WIDTH = 1.92;
const HEIGHT = 1.08;
const DEPTH = 0.05;
const FLOOR = -0.86;
const IDLE_SPEED = 0.16;

function createPoster() {
  const r = 0.1;
  const x = WIDTH / 2;
  const y = HEIGHT / 2;
  const shape = new Shape();
  shape.moveTo(-x + r, -y);
  shape.lineTo(x - r, -y);
  shape.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  shape.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  shape.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  shape.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  const geometry = new ShapeGeometry(shape, 8);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, position.getX(i) / WIDTH + 0.5, position.getY(i) / HEIGHT + 0.5);
  }
  const board = new ExtrudeGeometry(shape, {
    depth: DEPTH,
    bevelSize: 0.015,
    bevelThickness: 0.015,
    bevelSegments: 3,
    curveSegments: 8,
  });
  return { face: geometry, board };
}

type Poster = ReturnType<typeof createPoster>;

function Posters({ textures, poster, radius }: { textures: Texture[]; poster: Poster; radius: number }) {
  return textures.map((texture, index) => {
    const angle = (index / textures.length) * Math.PI * 2;
    const position = [Math.sin(angle) * radius, 0, Math.cos(angle) * radius] as const;
    return (
      <group key={index} position={position} rotation-y={angle}>
        <mesh geometry={poster.board} position-z={-DEPTH / 2}>
          <Paper color={palette.cream} />
        </mesh>
        {[0, Math.PI].map((turn) => (
          <group key={turn} rotation-y={turn}>
            <mesh geometry={poster.face} position-z={DEPTH / 2 + 0.018}>
              <meshPhysicalMaterial map={texture} roughness={0.5} clearcoat={0.7} clearcoatRoughness={0.12} />
            </mesh>
          </group>
        ))}
      </group>
    );
  });
}

function Ring({ images, areaRef, paused, onReady }: Omit<SceneProps, "visible">) {
  const textures = useLoader(TextureLoader, images);
  const [poster] = useState(createPoster);
  const ring = useRef<Group>(null);
  const reflection = useRef<Group>(null);
  const motion = useRef({ time: 0, speed: IDLE_SPEED, scroll: 0, dragging: false });
  const radius = (images.length * (WIDTH + 0.22)) / (Math.PI * 2);

  useEffect(() => {
    const area = areaRef.current;
    const m = motion.current;
    m.scroll = window.scrollY;
    let lastX = 0;
    const start = (event: PointerEvent) => {
      m.dragging = true;
      lastX = event.clientX;
    };
    const drag = (event: PointerEvent) => {
      if (!m.dragging) return;
      const angle = (event.clientX - lastX) * 0.006;
      lastX = event.clientX;
      if (ring.current) ring.current.rotation.y += angle;
      m.speed = MathUtils.clamp(angle * 40, -6, 6);
    };
    const stop = () => {
      m.dragging = false;
    };
    area?.addEventListener("pointerdown", start);
    window.addEventListener("pointermove", drag);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    return () => {
      area?.removeEventListener("pointerdown", start);
      window.removeEventListener("pointermove", drag);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
    };
  }, [areaRef]);

  useFrame((_, rawDelta) => {
    const group = ring.current;
    if (!group) return;
    const m = motion.current;
    const delta = Math.min(rawDelta, 0.05);
    const scrolled = window.scrollY - m.scroll;
    m.scroll = window.scrollY;
    if (!paused) {
      m.time += delta;
      // Menggulir halaman ikut mendorong putaran.
      m.speed = MathUtils.clamp(m.speed + scrolled * 0.004, -6, 6);
    }
    if (!m.dragging) {
      m.speed = MathUtils.damp(m.speed, paused ? 0 : IDLE_SPEED, 2, delta);
      group.rotation.y += m.speed * delta;
    }
    group.children.forEach((child, index) => {
      child.position.y = Math.sin(m.time * 1.2 + index * 1.7) * 0.12;
    });
    // Pantulan di lantai meniru gerakan lingkaran aslinya.
    const mirror = reflection.current;
    if (mirror) {
      mirror.rotation.y = group.rotation.y;
      mirror.children.forEach((child, index) => {
        child.position.y = group.children[index].position.y;
      });
    }
  });

  return (
    <group position-y={0.42}>
      <group ref={ring}>
        <Posters textures={textures} poster={poster} radius={radius} />
      </group>
      {/* Lantai mengilap: salinan terbalik di bawah lantai yang agak tembus pandang. */}
      <group position-y={FLOOR * 2} scale-y={-1}>
        <group ref={reflection}>
          <Posters textures={textures} poster={poster} radius={radius} />
        </group>
      </group>
      <Prepare onReady={onReady} />
      <mesh position-y={FLOOR} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[30, 64]} />
        <meshBasicMaterial color={palette.stage} transparent opacity={0.8} toneMapped={false} />
      </mesh>
    </group>
  );
}

export default function PosterScene({ visible, onReady, ...props }: SceneProps) {
  const [prepared, setPrepared] = useState(false);
  const handleReady = useCallback(() => {
    setPrepared(true);
    onReady();
  }, [onReady]);

  return (
    <Canvas
      gl={renderer}
      resize={canvasResize}
      dpr={[1, 1.5]}
      camera={{ fov: 32, position: [0, 1.7, 8.9], near: 0.1, far: 40 }}
      frameloop={visible && prepared ? "always" : "never"}
      style={{ touchAction: "pan-y" }}
    >
      {/* Kabut membuat poster di belakang tampak lebih jauh. */}
      <fog attach="fog" args={[palette.stage, 5, 15.5]} />
      <Studio environment={0.8} light={1.15} />
      <Suspense fallback={null}>
        <Ring {...props} onReady={handleReady} />
      </Suspense>
    </Canvas>
  );
}
