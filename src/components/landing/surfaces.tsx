"use client";

import { CanvasTexture, DoubleSide, RepeatWrapping, SRGBColorSpace, Vector2 } from "three";

/**
 * Permukaan benda. Teksturnya dihitung lewat kode, jadi tidak ada berkas gambar
 * yang diunduh. Normal map memberi kesan timbul tanpa menambah bentuk.
 */

const SIZE = 128;

/** Angka acak yang selalu sama untuk masukan yang sama, dan berulang mulus di tepi. */
function noise(x: number, y: number, period = SIZE) {
  const wrap = (value: number) => ((value % period) + period) % period;
  const value = Math.sin(wrap(x) * 127.1 + wrap(y) * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

const TURN = (Math.PI * 2) / SIZE;

const heights = {
  /** Serat kertas: bintik halus ditambah serat pendek mendatar. */
  paper: (x: number, y: number) =>
    noise(x, y) * 0.5 + noise(Math.floor(x / 9), y) * 0.35 + noise(x, Math.floor(y / 7)) * 0.25,
  /** Bintik karet bola basket. */
  pebble: (x: number, y: number) => {
    const cell = 8;
    const cells = SIZE / cell;
    let height = 0;
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        const cx = Math.floor(x / cell) + i;
        const cy = Math.floor(y / cell) + j;
        const px = (cx + 0.3 + noise(cx, cy, cells) * 0.4) * cell;
        const py = (cy + 0.3 + noise(cy, cx + 5, cells) * 0.4) * cell;
        height = Math.max(height, 1 - Math.hypot(x - px, y - py) / 4.6);
      }
    }
    return Math.sqrt(Math.max(0, height)) * 3;
  },
  /** Anyaman kain: benang tegak dan mendatar bergantian di atas. */
  weave: (x: number, y: number) => {
    const over = (Math.floor(x / 8) + Math.floor(y / 8)) % 2 === 0;
    const across = Math.sin(((over ? y : x) % 8) * (Math.PI / 8));
    const along = Math.sin(((over ? x : y) % 8) * (Math.PI / 8));
    return across * (0.5 + along * 0.5) * 3;
  },
  /** Goresan searah pada logam. */
  brushed: (x: number, y: number) =>
    noise(Math.floor(x / 32), y) * 0.6 + noise(Math.floor(x / 64), y + 40) * 0.4,
  /** Glasir keramik yang sedikit bergelombang. */
  glaze: (x: number, y: number) =>
    Math.sin(y * TURN * 8 + Math.sin(x * TURN * 2) * 0.7) * 1.1 + Math.sin(x * TURN * 3 + y * TURN * 2) * 0.8,
};

export type Grain = keyof typeof heights;

const cache = new Map<string, CanvasTexture>();

function toTexture(paint: (data: Uint8ClampedArray, index: number, x: number, y: number) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D tidak tersedia");
  const image = context.createImageData(SIZE, SIZE);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) paint(image.data, (y * SIZE + x) * 4, x, y);
  }
  context.putImageData(image, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

/** Tiap jenis permukaan dihitung sekali, lalu dipakai ulang dengan pengulangan berbeda. */
function bakeNormals(grain: Grain) {
  let texture = cache.get(grain);
  if (!texture) {
    const height = new Float32Array(SIZE * SIZE);
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) height[y * SIZE + x] = heights[grain](x, y);
    }
    const at = (x: number, y: number) => height[((y + SIZE) % SIZE) * SIZE + ((x + SIZE) % SIZE)];
    texture = toTexture((data, index, x, y) => {
      const dx = at(x - 1, y) - at(x + 1, y);
      const dy = at(x, y + 1) - at(x, y - 1);
      const length = Math.hypot(dx, dy, 1.6);
      data[index] = (dx / length) * 127 + 128;
      data[index + 1] = (dy / length) * 127 + 128;
      data[index + 2] = (1.6 / length) * 127 + 128;
      data[index + 3] = 255;
    });
    cache.set(grain, texture);
  }
  return texture;
}

/** Normal map: arah kemiringan tiap titik disimpan sebagai warna. */
export function grainMap(grain: Grain, repeatX: number, repeatY = repeatX) {
  const key = `${grain}:${repeatX}:${repeatY}`;
  let texture = cache.get(key);
  if (!texture) {
    texture = bakeNormals(grain).clone();
    texture.repeat.set(repeatX, repeatY);
    cache.set(key, texture);
  }
  return texture;
}

/** Warna serat kayu. */
export function woodMap(repeatX: number, repeatY: number) {
  const key = `wood:${repeatX}:${repeatY}`;
  let texture = cache.get(key);
  if (!texture) {
    texture = toTexture((data, index, x, y) => {
      const bend = Math.sin(x * TURN) * 4 + Math.sin(x * TURN * 2) * 2;
      const rings = Math.sin((y + bend) * TURN * 9) * 0.5 + 0.5;
      const shade = 0.8 + rings * 0.16 + noise(Math.floor(x / 16), y) * 0.08;
      data[index] = 226 * shade;
      data[index + 1] = 170 * shade;
      data[index + 2] = 112 * shade;
      data[index + 3] = 255;
    });
    texture.colorSpace = SRGBColorSpace;
    texture.repeat.set(repeatX, repeatY);
    cache.set(key, texture);
  }
  return texture;
}

const soft = new Vector2(0.35, 0.35);
const medium = new Vector2(0.7, 0.7);

type SurfaceProps = { color: string; repeat?: [number, number] };

/** Cat halus mengilap. */
export function Lacquer({ color }: SurfaceProps) {
  return <meshPhysicalMaterial color={color} roughness={0.42} clearcoat={0.8} clearcoatRoughness={0.16} />;
}

export function Ceramic({ color, repeat = [2, 2] }: SurfaceProps) {
  return (
    <meshPhysicalMaterial
      color={color}
      roughness={0.35}
      clearcoat={1}
      clearcoatRoughness={0.06}
      normalMap={grainMap("glaze", ...repeat)}
      normalScale={soft}
      side={DoubleSide}
    />
  );
}

export function Metal({ color, repeat = [1, 1] }: SurfaceProps) {
  return (
    <meshStandardMaterial
      color={color}
      metalness={1}
      roughness={0.27}
      normalMap={grainMap("brushed", ...repeat)}
      normalScale={soft}
    />
  );
}

export function Rubber({ color, repeat = [2, 2] }: SurfaceProps) {
  return (
    <meshStandardMaterial color={color} roughness={0.78} normalMap={grainMap("pebble", ...repeat)} normalScale={medium} />
  );
}

export function Fabric({ color, repeat = [3, 4] }: SurfaceProps) {
  return (
    <meshStandardMaterial color={color} roughness={0.95} normalMap={grainMap("weave", ...repeat)} normalScale={medium} />
  );
}

export function Paper({ color, repeat = [1, 1] }: SurfaceProps) {
  return (
    <meshStandardMaterial
      color={color}
      roughness={0.85}
      normalMap={grainMap("paper", ...repeat)}
      normalScale={soft}
      side={DoubleSide}
    />
  );
}

export function Wood({ repeat = [1, 1] }: Omit<SurfaceProps, "color">) {
  return (
    <meshPhysicalMaterial map={woodMap(...repeat)} roughness={0.55} clearcoat={0.35} clearcoatRoughness={0.3} />
  );
}

/** Basah: kuah, cat, dan kuning telur. */
export function Wet({ color }: SurfaceProps) {
  return <meshPhysicalMaterial color={color} roughness={0.25} clearcoat={1} clearcoatRoughness={0.03} />;
}
