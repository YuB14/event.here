"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import {
  BackSide,
  Color,
  FrontSide,
  MathUtils,
  Object3D,
  Vector2,
  type Group,
  type InstancedMesh,
  type PerspectiveCamera,
  type Texture,
} from "three";
import { canvasResize } from "./scene-support";
import { Prepare, renderer, Studio } from "./studio";
import { grainMap, Paper } from "./surfaces";
import {
  BODY_WIDTH,
  createPiece,
  createTextures,
  DEPTH,
  palette,
  STUB_WIDTH,
} from "./ticket-geometry";

type SceneProps = {
  heroRef: RefObject<HTMLElement | null>;
  stageRef: RefObject<HTMLElement | null>;
  paused: boolean;
  torn: boolean;
  onReady: () => void;
};

type Textures = ReturnType<typeof createTextures>;
type Piece = ReturnType<typeof createPiece>;

/** Font harus selesai dimuat sebelum digambar ke tekstur. */
async function loadTextures() {
  const root = getComputedStyle(document.documentElement);
  const display = root.getPropertyValue("--font-anybody") || "sans-serif";
  const body = root.getPropertyValue("--font-geist-sans") || "sans-serif";
  await Promise.allSettled([
    document.fonts.load(`900 90px ${display}`),
    document.fonts.load(`600 30px ${body}`),
  ]);
  return createTextures(display, body);
}

function createConfetti(small: boolean) {
  const colors = [small ? palette.cream : palette.stage, palette.yellow, palette.pink, palette.cream];
  return Array.from({ length: small ? 26 : 80 }, (_, index) => ({
    color: new Color(colors[index % colors.length]),
    // Di desktop, serpihan dijauhkan dari teks di sisi kiri.
    x: small ? MathUtils.randFloatSpread(7) : MathUtils.randFloat(-1, 10),
    y: MathUtils.randFloatSpread(12),
    z: MathUtils.randFloat(-7, -1),
    scale: MathUtils.randFloat(0.5, 1.5),
    angle: MathUtils.randFloat(0, 6),
    speed: MathUtils.randFloat(0.15, 0.5),
    burstX: 0,
    burstY: 0,
  }));
}

const fiber = new Vector2(0.4, 0.4);

function TicketPiece({ piece, front, back }: { piece: Piece; front: Texture; back: Texture }) {
  return (
    <>
      <mesh geometry={piece.paper} castShadow receiveShadow>
        <Paper color={palette.cream} />
      </mesh>
      <mesh geometry={piece.front} position-z={DEPTH + 0.024} receiveShadow>
        <meshStandardMaterial map={front} roughness={0.72} normalMap={grainMap("paper", 4, 3)} normalScale={fiber} side={FrontSide} />
      </mesh>
      <mesh geometry={piece.back} position-z={-0.024}>
        <meshStandardMaterial map={back} roughness={0.72} normalMap={grainMap("paper", 4, 3)} normalScale={fiber} side={BackSide} />
      </mesh>
    </>
  );
}

function Ticket({ textures, heroRef, stageRef, paused, torn }: Omit<SceneProps, "onReady"> & { textures: Textures }) {
  const [small] = useState(() => window.innerWidth < 860);
  const [pieces] = useState(() => ({
    body: createPiece(BODY_WIDTH, "right"),
    stub: createPiece(STUB_WIDTH, "left"),
  }));
  const [confetti] = useState(() => createConfetti(small));
  const ticketRef = useRef<Group>(null);
  const stubRef = useRef<Group>(null);
  const confettiRef = useRef<InstancedMesh>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const motion = useRef({ time: 0, tear: 0, spin: 0, tiltX: 0, tiltY: 0, torn: false });
  const particles = useRef(confetti);
  const helper = useRef(new Object3D());

  useEffect(() => {
    const track = (event: PointerEvent) => {
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (event.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", track, { passive: true });
    return () => window.removeEventListener("pointermove", track);
  }, []);

  useLayoutEffect(() => {
    confetti.forEach((bit, index) => confettiRef.current?.setColorAt(index, bit.color));
  }, [confetti]);

  useFrame(({ camera }, rawDelta) => {
    const hero = heroRef.current?.getBoundingClientRect();
    const stage = stageRef.current?.getBoundingClientRect();
    const ticket = ticketRef.current;
    const stub = stubRef.current;
    const mesh = confettiRef.current;
    if (!hero?.height || !stage || !ticket || !stub || !mesh) return;

    const delta = Math.min(rawDelta, 0.05);
    const m = motion.current;
    if (!paused) m.time += delta;
    const { time } = m;

    // Tempatkan tiket tepat di atas elemen panggung pada tata letak HTML.
    const { fov, position } = camera as PerspectiveCamera;
    const unit = (2 * position.z * Math.tan(MathUtils.degToRad(fov / 2))) / hero.height;
    const homeX = (stage.left + stage.width / 2 - hero.left - hero.width / 2) * unit;
    const homeY = -(stage.top + stage.height / 2 - hero.top - hero.height / 2) * unit;
    const scale = Math.min((stage.width * unit) / 6.3, (stage.height * unit) / 4.4);

    if (torn !== m.torn) {
      m.torn = torn;
      if (torn) {
        m.spin = Math.PI * 2;
        particles.current.forEach((bit) => {
          bit.burstX = (homeX - bit.x) * -0.5 + MathUtils.randFloatSpread(5);
          bit.burstY = MathUtils.randFloat(0, 5);
        });
      }
    }

    const scroll = MathUtils.clamp(-hero.top / (hero.height * 0.7), 0, 1);
    m.tear = MathUtils.damp(m.tear, Math.max(torn ? 1 : 0, scroll), 6, delta);
    m.spin = MathUtils.damp(m.spin, 0, 2.2, delta);
    m.tiltX = MathUtils.damp(m.tiltX, pointer.current.y * 0.22, 6, delta);
    m.tiltY = MathUtils.damp(m.tiltY, pointer.current.x * 0.42, 6, delta);

    // Saat disobek, tiket bergeser dan mengecil sedikit agar potongannya tetap di layar.
    ticket.position.set(homeX - m.tear * 0.6 * scale, homeY + Math.sin(time * 1.1) * 0.13 + scroll * 1.4, 0);
    ticket.scale.setScalar(scale * (1 - m.tear * 0.1));
    ticket.rotation.set(
      m.tiltX + 0.1 + Math.sin(time * 0.7) * 0.05,
      m.tiltY - 0.3 + m.spin,
      0.14 + Math.sin(time * 0.9) * 0.035,
    );
    stub.position.set(1.35 + m.tear * 0.75, -m.tear * 0.5, m.tear * 0.55);
    stub.rotation.set(m.tear * 0.25, -m.tear * 0.5, -m.tear * 0.42);

    const object = helper.current;
    particles.current.forEach((bit, index) => {
      bit.burstX = MathUtils.damp(bit.burstX, 0, 1.3, delta);
      bit.burstY = MathUtils.damp(bit.burstY, 0, 1.3, delta);
      const y = MathUtils.euclideanModulo(bit.y - time * bit.speed + 6, 12) - 6;
      object.position.set(
        bit.x + Math.sin(time * 0.5 + bit.angle) * 0.35 + bit.burstX,
        y + bit.burstY,
        bit.z,
      );
      object.rotation.set(time * bit.speed * 2 + bit.angle, time * bit.speed * 1.4, bit.angle);
      object.scale.setScalar(bit.scale);
      object.updateMatrix();
      mesh.setMatrixAt(index, object.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      {/* Dinding tak terlihat yang hanya menampilkan bayangan tiket. */}
      <mesh position-z={-1.3} receiveShadow>
        <planeGeometry args={[40, 20]} />
        <shadowMaterial color="#5a1206" opacity={0.3} />
      </mesh>
      <group ref={ticketRef}>
        <group position-x={1.35 - BODY_WIDTH}>
          <TicketPiece piece={pieces.body} front={textures.bodyFront} back={textures.bodyBack} />
          {/* Stiker hologram: warnanya berubah mengikuti sudut pandang. */}
          <mesh position={[1.62, -0.92, DEPTH + 0.026]}>
            <circleGeometry args={[0.19, 40]} />
            <meshPhysicalMaterial
              map={textures.hologram}
              metalness={0.45}
              roughness={0.2}
              iridescence={1}
              iridescenceIOR={1.6}
              clearcoat={1}
            />
          </mesh>
        </group>
        <group ref={stubRef}>
          <TicketPiece piece={pieces.stub} front={textures.stubFront} back={textures.stubBack} />
        </group>
      </group>
      <instancedMesh
        ref={confettiRef}
        args={[undefined, undefined, confetti.length]}
        frustumCulled={false}
      >
        <boxGeometry args={[0.2, 0.12, 0.015]} />
        <meshStandardMaterial roughness={0.45} />
      </instancedMesh>
    </>
  );
}

export default function HeroScene({ onReady, ...props }: SceneProps) {
  const { heroRef } = props;
  const [textures, setTextures] = useState<Textures | null>(null);
  const [visible, setVisible] = useState(true);
  const [prepared, setPrepared] = useState(false);
  const handleReady = useCallback(() => {
    setPrepared(true);
    onReady();
  }, [onReady]);

  useEffect(() => {
    let active = true;
    let loaded: Textures | undefined;
    loadTextures().then((result) => {
      loaded = result;
      if (!active) return Object.values(result).forEach((texture) => texture.dispose());
      setTextures(result);
    }, () => {}); // Gagal: tiket datar tetap tampil.
    return () => {
      active = false;
      if (loaded) Object.values(loaded).forEach((texture) => texture.dispose());
    };
  }, []);

  // Berhenti merender saat hero tidak terlihat.
  useEffect(() => {
    if (!heroRef.current) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(heroRef.current);
    return () => observer.disconnect();
  }, [heroRef]);

  if (!textures) return null;

  return (
    <Canvas
      gl={renderer}
      shadows="soft"
      resize={canvasResize}
      dpr={[1, window.innerWidth < 860 ? 1.5 : 2]}
      camera={{ fov: 32, position: [0, 0, 14], near: 0.1, far: 60 }}
      frameloop={visible && prepared ? "always" : "never"}
    >
      <Studio shadowArea={[9, 6]} environment={0.85} light={1.3} />
      <Ticket textures={textures} {...props} />
      <Prepare onReady={handleReady} />
    </Canvas>
  );
}
