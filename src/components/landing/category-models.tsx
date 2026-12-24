"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useRef, useState, type ComponentProps, type ComponentType, type ReactNode, type RefObject } from "react";
import {
  CatmullRomCurve3,
  ExtrudeGeometry,
  Object3D,
  Path,
  Shape,
  SplineCurve,
  TubeGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
  type Group,
  type InstancedMesh,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Ceramic, Fabric, Lacquer, Metal, Paper, Rubber, Wet, Wood } from "./surfaces";
import { drawTexture, palette } from "./ticket-geometry";

/** Waktu adegan: berhenti saat gerakan dijeda. */
export type Clock = RefObject<number>;
type ModelProps = { clock: Clock };
type Vec3 = [number, number, number];

const steel = "#d9d4dc";
const gold = "#f2b632";

/** Bagian benda yang memberi dan menerima bayangan. */
export function Part(props: ComponentProps<"mesh">) {
  return <mesh castShadow receiveShadow {...props} />;
}

const boxes = new Map<string, BufferGeometry>();

function roundedBox([width, height, depth]: Vec3, radius: number) {
  const key = [width, height, depth, radius].join();
  let geometry = boxes.get(key);
  if (!geometry) {
    geometry = new RoundedBoxGeometry(width, height, depth, 4, radius);
    boxes.set(key, geometry);
  }
  return geometry;
}

function Box({ size, at, radius = 0.05, children }: { size: Vec3; at: Vec3; radius?: number; children: ReactNode }) {
  return (
    <Part position={at} geometry={roundedBox(size, radius)}>
      {children}
    </Part>
  );
}

function smooth(points: [number, number][], segments: number) {
  return new SplineCurve(points.map(([x, y]) => new Vector2(x, y))).getPoints(segments);
}

/** Pengeras suara yang berdenyut. */
function Speaker({ clock }: ModelProps) {
  const cones = useRef<Group>(null);
  useFrame(() => {
    const beat = Math.pow(Math.abs(Math.sin(clock.current * 3.4)), 6);
    cones.current?.children.forEach((cone) => {
      cone.children[1].position.z = beat * 0.1;
    });
  });
  return (
    <group position-y={0.08}>
      <Box size={[2, 3, 1.4]} at={[0, 0, 0]} radius={0.14}>
        <Lacquer color={palette.coral} />
      </Box>
      <Box size={[1.76, 2.76, 0.1]} at={[0, 0, 0.68]} radius={0.05}>
        <Fabric color="#33213a" repeat={[4, 6]} />
      </Box>
      <group ref={cones} position-z={0.74}>
        {[{ y: -0.45, r: 0.66 }, { y: 0.83, r: 0.36 }].map(({ y, r }) => (
          <group key={y} position-y={y}>
            <Part>
              <torusGeometry args={[r, 0.055, 16, 56]} />
              <Metal color={gold} />
            </Part>
            <group>
              <Part>
                <torusGeometry args={[r * 0.84, r * 0.12, 16, 56]} />
                <Rubber color={palette.stage} />
              </Part>
              <Part rotation-x={Math.PI / 2} position-z={-0.04}>
                <cylinderGeometry args={[r * 0.78, r * 0.3, 0.2, 48, 1, true]} />
                <Paper color={palette.pink} repeat={[4, 1]} />
              </Part>
              <Part position-z={-0.02} scale-z={0.75}>
                <sphereGeometry args={[r * 0.36, 32, 20]} />
                <Metal color={gold} />
              </Part>
            </group>
            {[0.6, 2.2, 3.8, 5.4].map((angle) => (
              <Part key={angle} position={[Math.cos(angle) * r * 1.16, Math.sin(angle) * r * 1.16, 0]}>
                <sphereGeometry args={[0.035, 12, 8]} />
                <Metal color={steel} />
              </Part>
            ))}
          </group>
        ))}
      </group>
      {[-0.7, 0.7].flatMap((x) =>
        [-0.45, 0.45].map((z) => (
          <Part key={`${x}${z}`} position={[x, -1.56, z]}>
            <cylinderGeometry args={[0.14, 0.1, 0.16, 24]} />
            <Metal color={steel} />
          </Part>
        )),
      )}
    </group>
  );
}

function drawSlate(c: CanvasRenderingContext2D, w: number, h: number) {
  const font = getComputedStyle(document.documentElement).getPropertyValue("--font-anybody") || "sans-serif";
  c.fillStyle = palette.stage;
  c.fillRect(0, 0, w, h);
  c.strokeStyle = palette.cream;
  c.lineWidth = 6;
  c.strokeRect(18, 18, w - 36, h - 36);
  c.beginPath();
  c.moveTo(18, h * 0.52);
  c.lineTo(w - 18, h * 0.52);
  for (const x of [1 / 3, 2 / 3]) {
    c.moveTo(w * x, h * 0.52);
    c.lineTo(w * x, h - 18);
  }
  c.stroke();
  c.fillStyle = palette.yellow;
  c.font = `900 92px ${font}`;
  c.fillText("LAYAR", 46, h * 0.38);
  c.fillStyle = palette.cream;
  ["ADEGAN", "TAKE", "ROL"].forEach((label, index) => {
    const x = 18 + (index * (w - 36)) / 3 + 22;
    c.font = `700 24px ${font}`;
    c.fillText(label, x, h * 0.64);
    c.font = `900 74px ${font}`;
    c.fillText(["7", "3", "12"][index], x, h * 0.87);
  });
}

/** Papan klep film yang mengetuk. */
function Clapper({ clock }: ModelProps) {
  const arm = useRef<Group>(null);
  const [slate] = useState(() => drawTexture(2.8, 1.75, drawSlate));
  useFrame(() => {
    if (arm.current) arm.current.rotation.z = Math.max(0, Math.sin(clock.current * 2.2)) * 0.55;
  });
  const stripes = Array.from({ length: 6 }, (_, index) => index);
  return (
    <group position-y={-0.12}>
      <Box size={[3, 1.95, 0.2]} at={[0, -0.38, 0]} radius={0.07}>
        <Wood repeat={[1, 1]} />
      </Box>
      <mesh position={[0, -0.38, 0.105]} receiveShadow>
        <planeGeometry args={[2.8, 1.75]} />
        <meshStandardMaterial map={slate} roughness={0.7} />
      </mesh>
      <Bar stripes={stripes} at={[-1.5, 0.75, 0]} />
      <group ref={arm} position={[-1.42, 0.92, 0.02]}>
        <Bar stripes={stripes} at={[-0.08, 0.17, 0]} />
      </group>
      <Part position={[-1.42, 0.92, 0.15]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.1, 0.1, 0.08, 28]} />
        <Metal color={gold} />
      </Part>
    </group>
  );
}

function Bar({ stripes, at }: { stripes: number[]; at: Vec3 }) {
  return (
    <group position={at}>
      {stripes.map((index) => (
        <Box key={index} size={[0.5, 0.3, 0.22]} at={[0.25 + index * 0.5, 0, 0]} radius={0.025}>
          <Lacquer color={index % 2 ? palette.stage : palette.yellow} />
        </Box>
      ))}
    </group>
  );
}

const bowlProfile = smooth(
  [[0, -0.92], [0.62, -0.92], [0.62, -0.74], [1.12, -0.48], [1.46, 0], [1.62, 0.52], [1.56, 0.58], [1.48, 0.5], [1.3, 0], [0.9, -0.4], [0, -0.55]],
  70,
);

/** Mi: beberapa untai bergelombang yang saling tumpang. */
function createNoodles() {
  return Array.from({ length: 9 }, (_, strand) => {
    const radius = 0.35 + (strand % 5) * 0.2;
    const points = Array.from({ length: 14 }, (_, index) => {
      const angle = (index / 14) * Math.PI * 2;
      const wobble = 1 + Math.sin(angle * 3 + strand * 2) * 0.13;
      return new Vector3(
        Math.cos(angle) * radius * wobble,
        Math.sin(angle * 2 + strand * 1.7) * 0.07 + (strand % 3) * 0.05,
        Math.sin(angle) * radius * wobble,
      );
    });
    return new TubeGeometry(new CatmullRomCurve3(points, true), 72, 0.062, 8, true);
  });
}

const onions = Array.from({ length: 11 }, (_, index) => ({
  x: Math.cos(index * 2.4) * (0.3 + (index % 4) * 0.24),
  z: Math.sin(index * 2.4) * (0.3 + (index % 4) * 0.24),
}));

function Bowl({ clock }: ModelProps) {
  const sticks = useRef<Group>(null);
  const [noodles] = useState(createNoodles);
  useFrame(() => {
    if (sticks.current) sticks.current.position.y = Math.abs(Math.sin(clock.current * 1.8)) * 0.3;
  });
  return (
    <group position-y={-0.44}>
      <Part>
        <latheGeometry args={[bowlProfile, 72]} />
        <Ceramic color={palette.coral} repeat={[3, 1]} />
      </Part>
      {[0.3, 0.42].map((y, index) => (
        <mesh key={y} position-y={y} rotation-x={Math.PI / 2}>
          <torusGeometry args={[1.555 + index * 0.035, 0.018, 8, 80]} />
          <Ceramic color={palette.cream} />
        </mesh>
      ))}
      <mesh position-y={0.24} rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[1.39, 56]} />
        <Wet color="#c9651f" />
      </mesh>
      <group position-y={0.28}>
        {noodles.map((geometry, index) => (
          <Part key={index} geometry={geometry}>
            <Wet color="#f6c952" />
          </Part>
        ))}
      </group>
      <group position={[-0.62, 0.48, 0.5]} rotation={[0.25, 0, 0.2]}>
        <Part scale={[1, 0.55, 0.8]}>
          <sphereGeometry args={[0.4, 36, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
          <Wet color="#fffaf2" />
        </Part>
        <mesh rotation-x={-Math.PI / 2} scale={[1, 0.8, 1]} receiveShadow>
          <circleGeometry args={[0.4, 36]} />
          <Wet color="#fffaf2" />
        </mesh>
        <Part position-y={0.01} scale={[1, 0.4, 1]}>
          <sphereGeometry args={[0.19, 28, 16]} />
          <Wet color="#ff9a2e" />
        </Part>
      </group>
      <Box size={[0.8, 0.85, 0.03]} at={[-0.5, 0.75, -0.85]} radius={0.012}>
        <Paper color="#1f3a2c" repeat={[2, 2]} />
      </Box>
      {onions.map(({ x, z }, index) => (
        <Part key={index} position={[x, 0.5, z]} rotation-x={Math.PI / 2 + Math.sin(index) * 0.5}>
          <torusGeometry args={[0.065, 0.025, 8, 18]} />
          <Wet color="#6fae45" />
        </Part>
      ))}
      <group ref={sticks}>
        {[0, 0.2].map((offset) => (
          <Part key={offset} position={[0.78 + offset, 1.2, -0.1 - offset]} rotation={[0.1, 0, -0.6]}>
            <cylinderGeometry args={[0.055, 0.03, 2.5, 16]} />
            <Wood repeat={[1, 2]} />
          </Part>
        ))}
      </group>
    </group>
  );
}

const codeLines = [
  { x: 0, width: 0.9, color: palette.pink },
  { x: 0.3, width: 1.1, color: palette.yellow },
  { x: 0.5, width: 1.4, color: palette.cream },
  { x: 0.3, width: 0.8, color: palette.coral },
  { x: 0, width: 0.7, color: palette.pink },
];

const KEY_COLUMNS = 13;
const KEY_ROWS = 4;

function Keys() {
  const keys = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const key = new Object3D();
    for (let index = 0; index < KEY_COLUMNS * KEY_ROWS; index++) {
      key.position.set(-1.29 + (index % KEY_COLUMNS) * 0.215, 0, Math.floor(index / KEY_COLUMNS) * 0.215);
      key.updateMatrix();
      keys.current?.setMatrixAt(index, key.matrix);
    }
    if (keys.current) keys.current.instanceMatrix.needsUpdate = true;
  }, []);
  return (
    <instancedMesh
      ref={keys}
      args={[roundedBox([0.18, 0.06, 0.18], 0.025), undefined, KEY_COLUMNS * KEY_ROWS]}
      position={[0, 0.11, -0.4]}
      receiveShadow
      frustumCulled={false}
    >
      <meshStandardMaterial color="#3a2942" roughness={0.6} />
    </instancedMesh>
  );
}

/** Laptop dengan baris kode yang mengetik. */
function Laptop({ clock }: ModelProps) {
  const lines = useRef<Group>(null);
  useFrame(() => {
    lines.current?.children.forEach((line, index) => {
      const progress = (clock.current * 1.3) % (codeLines.length + 2);
      line.scale.x = Math.min(1, Math.max(0.02, progress - index));
    });
  });
  return (
    <group position-y={-1.28}>
      <Box size={[3.3, 0.17, 2.1]} at={[0, 0, 0.3]} radius={0.08}>
        <Metal color="#e6dfe6" />
      </Box>
      <Box size={[2.96, 0.03, 0.98]} at={[0, 0.082, -0.08]} radius={0.012}>
        <Rubber color={palette.stage} />
      </Box>
      <Keys />
      <Box size={[0.95, 0.02, 0.56]} at={[0, 0.086, 0.92]} radius={0.009}>
        <Metal color="#cfc6d0" />
      </Box>
      <Part position={[0, 0.09, -0.72]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.07, 0.07, 2.5, 24]} />
        <Metal color="#a79dab" />
      </Part>
      <group position={[0, 0.09, -0.74]} rotation-x={-0.24}>
        <Box size={[3.3, 2.2, 0.11]} at={[0, 1.13, 0]} radius={0.05}>
          <Metal color="#e6dfe6" />
        </Box>
        <mesh position={[0, 1.13, 0.058]}>
          <planeGeometry args={[3.12, 2.02]} />
          <meshPhysicalMaterial color="#120a16" roughness={0.12} clearcoat={1} clearcoatRoughness={0.02} />
        </mesh>
        <mesh position={[0, 2.08, 0.062]}>
          <circleGeometry args={[0.025, 16]} />
          <meshBasicMaterial color="#5a4a62" />
        </mesh>
        {[palette.coral, palette.yellow, palette.pink].map((color, index) => (
          <mesh key={color} position={[-1.38 + index * 0.15, 1.93, 0.062]}>
            <circleGeometry args={[0.045, 20]} />
            <meshBasicMaterial color={color} />
          </mesh>
        ))}
        <group ref={lines}>
          {codeLines.map((line, index) => (
            <group key={index} position={[-1.38 + line.x, 1.66 - index * 0.28, 0.064]}>
              <mesh position-x={line.width / 2}>
                <planeGeometry args={[line.width, 0.1]} />
                <meshBasicMaterial color={line.color} />
              </mesh>
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}

const vaseProfile = smooth(
  [[0, -1.36], [0.6, -1.36], [0.94, -0.85], [1.1, -0.25], [0.95, 0.35], [0.56, 0.8], [0.43, 1.05], [0.66, 1.4], [0.61, 1.43], [0.36, 1.05], [0.46, 0.75]],
  80,
);

/** Guci di meja putar. */
function Vase({ clock }: ModelProps) {
  const wheel = useRef<Group>(null);
  useFrame(() => {
    if (wheel.current) wheel.current.rotation.y = clock.current * 1.4;
  });
  return (
    <group ref={wheel}>
      <Part position-y={-1.42}>
        <cylinderGeometry args={[1.15, 1.15, 0.1, 64]} />
        <Metal color={steel} repeat={[4, 1]} />
      </Part>
      <Part>
        <latheGeometry args={[vaseProfile, 80]} />
        <Ceramic color="#d9502f" repeat={[2, 3]} />
      </Part>
      {[{ y: -0.25, r: 1.09 }, { y: 0.35, r: 0.94 }].map(({ y, r }) => (
        <Part key={y} position-y={y} rotation-x={Math.PI / 2}>
          <torusGeometry args={[r, 0.035, 12, 72]} />
          <Metal color={gold} />
        </Part>
      ))}
      {Array.from({ length: 12 }, (_, index) => {
        const angle = (index / 12) * Math.PI * 2;
        return (
          <Part key={index} position={[Math.cos(angle) * 1.05, 0.05, Math.sin(angle) * 1.05]}>
            <sphereGeometry args={[0.09, 20, 14]} />
            <Ceramic color={index % 2 ? palette.yellow : palette.cream} />
          </Part>
        );
      })}
    </group>
  );
}

const seams: Vec3[] = [[0, 0, 0], [Math.PI / 2, 0, 0], [0, Math.PI / 4, 0], [0, -Math.PI / 4, 0]];

/** Bola basket yang memantul. */
function Ball({ clock }: ModelProps) {
  const ball = useRef<Group>(null);
  const spin = useRef<Group>(null);
  useFrame(() => {
    if (!ball.current || !spin.current) return;
    const height = Math.abs(Math.sin(clock.current * 2.6));
    const squash = height < 0.15 ? 1 - (0.15 - height) : 1;
    ball.current.position.y = -0.36 + height * 1.1;
    ball.current.scale.set(2 - squash, squash, 2 - squash);
    spin.current.rotation.set(0.5, clock.current * 0.5, -clock.current * 0.8);
  });
  return (
    <group ref={ball}>
      <group ref={spin}>
        <Part>
          <sphereGeometry args={[1.15, 64, 44]} />
          <Rubber color="#ef5a2a" repeat={[7, 4]} />
        </Part>
        {seams.map((rotation, index) => (
          <mesh key={index} rotation={rotation}>
            <torusGeometry args={[1.145, 0.024, 10, 96]} />
            <meshStandardMaterial color={palette.stage} roughness={0.9} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function createPaintBoard() {
  const outline = new Shape();
  outline.moveTo(-1.75, 0.1);
  outline.bezierCurveTo(-1.75, 1.05, -0.8, 1.4, 0.2, 1.32);
  outline.bezierCurveTo(1.3, 1.25, 1.85, 0.65, 1.75, 0.05);
  outline.bezierCurveTo(1.68, -0.4, 1.25, -0.25, 1.12, -0.6);
  outline.bezierCurveTo(1, -0.95, 0.9, -1.25, 0.1, -1.3);
  outline.bezierCurveTo(-0.95, -1.35, -1.75, -0.8, -1.75, 0.1);
  const hole = new Path();
  hole.absellipse(0.5, -0.72, 0.26, 0.2, 0, Math.PI * 2);
  outline.holes.push(hole);
  return new ExtrudeGeometry(outline, { depth: 0.1, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 5, curveSegments: 32 });
}

const blobs = [
  { x: -1.15, y: -0.25, color: palette.coral },
  { x: -0.95, y: 0.5, color: palette.yellow },
  { x: -0.2, y: 0.88, color: palette.pink },
  { x: 0.6, y: 0.8, color: "#7d2b6b" },
  { x: 1.2, y: 0.35, color: palette.cream },
];

/** Palet kayu dan kuas yang menyapu. */
function PaintBoard({ clock }: ModelProps) {
  const [board] = useState(createPaintBoard);
  const brush = useRef<Group>(null);
  useFrame(() => {
    if (brush.current) brush.current.rotation.z = -0.55 + Math.sin(clock.current * 2) * 0.2;
  });
  return (
    <group rotation-x={-0.35}>
      <Part geometry={board}>
        <Wood repeat={[0.45, 0.45]} />
      </Part>
      {blobs.map(({ x, y, color }, index) => (
        <group key={color} position={[x, y, 0.16]} rotation-z={index}>
          <Part scale={[1, 0.8, 0.42]}>
            <sphereGeometry args={[0.27, 32, 20]} />
            <Wet color={color} />
          </Part>
          <Part position={[0.12, 0.09, 0.07]} scale={[1, 0.75, 0.55]}>
            <sphereGeometry args={[0.13, 24, 16]} />
            <Wet color={color} />
          </Part>
        </group>
      ))}
      <group ref={brush} position={[-0.1, -0.2, 0.5]}>
        <Part position-y={1.3}>
          <cylinderGeometry args={[0.05, 0.085, 1.7, 24]} />
          <Lacquer color={palette.yellow} />
        </Part>
        <Part position-y={0.32}>
          <cylinderGeometry args={[0.09, 0.1, 0.34, 24]} />
          <Metal color={steel} />
        </Part>
        <Part rotation-x={Math.PI} position-y={-0.06}>
          <coneGeometry args={[0.1, 0.46, 24]} />
          <Wet color={palette.coral} />
        </Part>
      </group>
    </group>
  );
}

type CategoryModel = {
  Model: ComponentType<ModelProps>;
  /** Sudut kamera: putaran samping, ketinggian (radian), dan jarak. */
  view: { side: number; height: number; distance: number };
};

export const categoryModels: Record<string, CategoryModel> = {
  Musik: { Model: Speaker, view: { side: 0.38, height: 0.1, distance: 10.6 } },
  Film: { Model: Clapper, view: { side: -0.3, height: 0.14, distance: 10.4 } },
  Kuliner: { Model: Bowl, view: { side: 0.12, height: 0.42, distance: 11 } },
  Teknologi: { Model: Laptop, view: { side: -0.34, height: 0.27, distance: 10.2 } },
  Workshop: { Model: Vase, view: { side: 0.1, height: 0.16, distance: 10.4 } },
  Olahraga: { Model: Ball, view: { side: -0.15, height: 0.08, distance: 10.8 } },
  Seni: { Model: PaintBoard, view: { side: 0.28, height: 0.12, distance: 10.2 } },
};
