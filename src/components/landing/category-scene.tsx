"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useCallback, useEffect, useRef, useState } from "react";
import { MathUtils, Vector2, type Group } from "three";
import { categoryModels, Part, type Clock } from "./category-models";
import { canvasResize } from "./scene-support";
import { isSmallScreen, Prepare, renderer, Studio } from "./studio";
import { Lacquer, Metal, Paper } from "./surfaces";
import { palette } from "./ticket-geometry";

type SceneProps = {
  category: string;
  paused: boolean;
  visible: boolean;
  onReady: () => void;
};

/** Objek yang dipilih membesar sambil berputar, sisanya mengecil sampai hilang. */
function Model({ name, active, clock }: { name: string; active: boolean; clock: Clock }) {
  const group = useRef<Group>(null);
  const size = useRef(0);
  const { Model: Shape } = categoryModels[name];
  useFrame((_, delta) => {
    if (!group.current) return;
    size.current = MathUtils.damp(size.current, active ? 1 : 0, active ? 5 : 12, Math.min(delta, 0.05));
    group.current.visible = size.current > 0.02;
    group.current.scale.setScalar(Math.max(size.current, 0.001));
    group.current.rotation.y = (1 - size.current) * 5 + Math.sin(clock.current * 0.7) * 0.25;
  });
  return (
    <group ref={group}>
      <Shape clock={clock} />
    </group>
  );
}

const podium = [[0, -0.16], [1.92, -0.16], [1.92, 0.1], [1.9, 0.15], [1.85, 0.175], [1.78, 0.18], [0, 0.18]].map(
  ([x, y]) => new Vector2(x, y),
);

const colors = [palette.yellow, palette.pink, palette.coral, palette.cream];
const orbiters = Array.from({ length: 16 }, (_, index) => ({
  angle: index * 2.4,
  radius: 2.4 + (index % 4) * 0.35,
  y: ((index * 7) % 16) / 4 - 1.4,
  color: colors[index % colors.length],
}));

/** Kertas besar dekat kamera, supaya adegan punya lapisan depan. */
const foreground = [
  { x: -1.75, y: 1.35, color: palette.pink },
  { x: 1.8, y: 1.05, color: palette.yellow },
  { x: -1.7, y: -1.15, color: palette.coral },
];

function World({ category, paused }: Pick<SceneProps, "category" | "paused">) {
  const clock = useRef(0);
  const orbit = useRef<Group>(null);
  const front = useRef<Group>(null);
  const backdrop = useRef<Group>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const view = useRef({ ...categoryModels.Musik.view });

  useEffect(() => {
    const track = (event: PointerEvent) => {
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (event.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", track, { passive: true });
    return () => window.removeEventListener("pointermove", track);
  }, []);

  useFrame(({ camera }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    if (!paused) clock.current += delta;

    const goal = (categoryModels[category] ?? categoryModels.Musik).view;
    const v = view.current;
    v.side = MathUtils.damp(v.side, goal.side - pointer.current.x * 0.22, 3, delta);
    v.height = MathUtils.damp(v.height, goal.height + pointer.current.y * 0.1, 3, delta);
    v.distance = MathUtils.damp(v.distance, goal.distance, 3, delta);
    camera.position.set(
      Math.sin(v.side) * Math.cos(v.height) * v.distance,
      Math.sin(v.height) * v.distance,
      Math.cos(v.side) * Math.cos(v.height) * v.distance,
    );
    camera.lookAt(0, -0.2, 0);

    if (orbit.current) {
      orbit.current.rotation.y = clock.current * 0.35;
      orbit.current.children.forEach((child, index) => {
        child.rotation.x = clock.current * (0.6 + (index % 3) * 0.4);
        child.position.y = orbiters[index].y + Math.sin(clock.current + index) * 0.25;
      });
    }
    backdrop.current?.quaternion.copy(camera.quaternion);
    front.current?.quaternion.copy(camera.quaternion);
    front.current?.children.forEach((child, index) => {
      child.rotation.set(clock.current * 0.4 + index, clock.current * 0.3, index);
      child.position.y = foreground[index].y + Math.sin(clock.current * 0.6 + index * 2) * 0.15;
    });
  });

  return (
    <group>
      {/* Latar selalu menghadap kamera agar tidak pernah terpotong tepi kanvas. */}
      <group ref={backdrop}>
        <mesh position={[0, 0.35, -3.6]} receiveShadow>
          <circleGeometry args={[2.9, 80]} />
          <Paper color="#8a3a78" repeat={[8, 8]} />
        </mesh>
      </group>
      <group position-y={0.02}>
        {Object.keys(categoryModels).map((name) => (
          <Model key={name} name={name} active={name === category} clock={clock} />
        ))}
      </group>
      <Part position-y={-1.66}>
        <latheGeometry args={[podium, 80]} />
        <Lacquer color={palette.pink} />
      </Part>
      <Part position-y={-1.86}>
        <cylinderGeometry args={[2.02, 2.02, 0.08, 80]} />
        <Metal color="#f2b632" repeat={[6, 1]} />
      </Part>
      <Part position-y={-2.02}>
        <cylinderGeometry args={[2.25, 2.25, 0.26, 80]} />
        <Lacquer color="#6d2a5e" />
      </Part>
      <group ref={orbit}>
        {orbiters.map(({ angle, radius, y, color }, index) => (
          <mesh key={index} castShadow position={[Math.cos(angle) * radius, y, Math.sin(angle) * radius]}>
            <boxGeometry args={[0.2, 0.12, 0.012]} />
            <Paper color={color} />
          </mesh>
        ))}
      </group>
      <group ref={front}>
        {foreground.map(({ x, y, color }) => (
          <mesh key={color} position={[x, y, 3.6]}>
            <boxGeometry args={[0.3, 0.18, 0.012]} />
            <Paper color={color} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

export default function CategoryScene({ visible, onReady, ...props }: SceneProps) {
  const [prepared, setPrepared] = useState(false);
  const handleReady = useCallback(() => {
    setPrepared(true);
    onReady();
  }, [onReady]);

  return (
    <Canvas
      gl={renderer}
      shadows="soft"
      resize={canvasResize}
      dpr={[1, isSmallScreen() ? 1.5 : 2]}
      camera={{ fov: 32, position: [0, 0, 10.4], near: 0.1, far: 40 }}
      frameloop={visible && prepared ? "always" : "never"}
      style={{ touchAction: "pan-y" }}
    >
      <Studio shadowArea={[4.2, 4.2]} environment={0.65} light={1.1} />
      <World {...props} />
      <Prepare onReady={handleReady} />
    </Canvas>
  );
}
