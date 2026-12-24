/**
 * Pembuat QR untuk tiket. Isi tiket selalu sekitar 87 karakter, jadi satu ukuran cukup:
 * versi 6 (41 x 41 kotak) dengan koreksi kesalahan tingkat M, yaitu tetap terbaca
 * walau sekitar 15% gambarnya rusak. Acuan: ISO/IEC 18004.
 */
const SIZE = 41;
const BLOCKS = 4;
const DATA_PER_BLOCK = 27;
const CHECK_PER_BLOCK = 16;
const CAPACITY = BLOCKS * DATA_PER_BLOCK;
/** Dikurangi 4 bit penanda jenis isi dan 8 bit panjang isi. */
export const MAX_BYTES = CAPACITY - 2;

type Grid = boolean[][];

/** Perkalian di GF(256), aritmetika khusus yang dipakai kode Reed-Solomon. */
function multiply(a: number, b: number) {
  let result = 0;
  for (let bit = 7; bit >= 0; bit--) {
    result = (result << 1) ^ ((result >>> 7) * 0x11d);
    result ^= ((b >>> bit) & 1) * a;
  }
  return result;
}

/** Pembagi Reed-Solomon: (x - 1)(x - 2)(x - 4)... tanpa koefisien pertamanya, yang selalu 1. */
const divisor = (() => {
  const result = [...Array<number>(CHECK_PER_BLOCK - 1).fill(0), 1];
  let root = 1;
  for (let i = 0; i < CHECK_PER_BLOCK; i++) {
    for (let j = 0; j < CHECK_PER_BLOCK; j++) result[j] = multiply(result[j], root) ^ (result[j + 1] ?? 0);
    root = multiply(root, 2);
  }
  return result;
})();

function checkBytes(block: number[]) {
  const rest = Array<number>(CHECK_PER_BLOCK).fill(0);
  for (const byte of block) {
    const factor = byte ^ rest.shift()!;
    rest.push(0);
    divisor.forEach((value, index) => (rest[index] ^= multiply(value, factor)));
  }
  return rest;
}

/** Isi ditambah koreksi kesalahan, dengan byte dari tiap blok diselang-seling. */
function codewords(text: string) {
  const bytes = [...new TextEncoder().encode(text)];
  if (bytes.length > MAX_BYTES) throw new Error("Isi QR terlalu panjang.");
  // 0100 (isi berupa byte), panjang isi, isi, lalu 0000 (penutup). Semuanya bergeser 4 bit.
  const nibbles = [4, bytes.length >> 4, bytes.length & 15, ...bytes.flatMap((byte) => [byte >> 4, byte & 15]), 0];
  const data = Array.from({ length: nibbles.length / 2 }, (_, i) => (nibbles[i * 2] << 4) | nibbles[i * 2 + 1]);
  for (let pad = 0xec; data.length < CAPACITY; pad ^= 0xec ^ 0x11) data.push(pad);

  const blocks = Array.from({ length: BLOCKS }, (_, i) => data.slice(i * DATA_PER_BLOCK, (i + 1) * DATA_PER_BLOCK));
  const interleave = (parts: number[][]) => parts[0].flatMap((_, index) => parts.map((part) => part[index]));
  return [...interleave(blocks), ...interleave(blocks.map(checkBytes))];
}

const emptyGrid = (): Grid => Array.from({ length: SIZE }, () => Array<boolean>(SIZE).fill(false));

/** Pola tetap: tiga kotak sudut, kotak penyelaras, dan garis putus-putus. `fixed` menandai tempatnya. */
function drawPatterns(grid: Grid, fixed: Grid) {
  const set = (x: number, y: number, dark: boolean) => {
    if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return;
    grid[y][x] = dark;
    fixed[y][x] = true;
  };
  for (let i = 0; i < SIZE; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  const rings = (cx: number, cy: number, radius: number, light: number[]) => {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        set(cx + dx, cy + dy, !light.includes(Math.max(Math.abs(dx), Math.abs(dy))));
      }
    }
  };
  for (const [x, y] of [[3, 3], [SIZE - 4, 3], [3, SIZE - 4]]) rings(x, y, 4, [2, 4]);
  rings(SIZE - 7, SIZE - 7, 2, [1]);
}

/** Dua salinan nomor pola (mask) dan tingkat koreksi, dengan koreksi kesalahannya sendiri. */
function drawFormat(grid: Grid, fixed: Grid, mask: number) {
  // Tingkat M bernilai 00, jadi datanya sama dengan nomor pola.
  let rest = mask;
  for (let i = 0; i < 10; i++) rest = (rest << 1) ^ ((rest >>> 9) * 0x537);
  const bits = ((mask << 10) | rest) ^ 0x5412;
  const set = (x: number, y: number, index: number) => {
    grid[y][x] = ((bits >>> index) & 1) === 1;
    fixed[y][x] = true;
  };
  for (let i = 0; i <= 5; i++) set(8, i, i);
  set(8, 7, 6);
  set(8, 8, 7);
  set(7, 8, 8);
  for (let i = 9; i < 15; i++) set(14 - i, 8, i);
  for (let i = 0; i < 8; i++) set(SIZE - 1 - i, 8, i);
  for (let i = 8; i < 15; i++) set(8, SIZE - 15 + i, i);
  grid[SIZE - 8][8] = true;
  fixed[SIZE - 8][8] = true;
}

/** Bit diisi berkelok dari kanan bawah, dua kolom sekaligus. */
function drawData(grid: Grid, fixed: Grid, bytes: number[]) {
  let index = 0;
  for (let right = SIZE - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < SIZE; step++) {
      const upward = ((right + 1) & 2) === 0;
      const y = upward ? SIZE - 1 - step : step;
      for (const x of [right, right - 1]) {
        if (fixed[y][x]) continue;
        // Sisa tempat di akhir dibiarkan kosong.
        grid[y][x] = (((bytes[index >>> 3] ?? 0) >>> (7 - (index & 7))) & 1) === 1;
        index++;
      }
    }
  }
}

const masks: ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (_, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

/** Makin kecil makin mudah dipindai: menghindari bidang rata dan pola mirip kotak sudut. */
function penalty(grid: Grid) {
  let score = 0;
  const columns = grid.map((_, x) => grid.map((row) => row[x]));
  for (const line of [...grid, ...columns]) {
    const text = line.map((dark) => (dark ? "1" : "0")).join("");
    for (const run of text.match(/0{5,}|1{5,}/g) ?? []) score += run.length - 2;
    score += 40 * (text.match(/(?=10111010000)|(?=00001011101)/g) ?? []).length;
  }
  let dark = 0;
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const color = grid[y][x];
      if (color) dark++;
      if (x + 1 < SIZE && y + 1 < SIZE && color === grid[y][x + 1] && color === grid[y + 1][x] && color === grid[y + 1][x + 1]) score += 3;
    }
  }
  return score + 10 * Math.floor(Math.abs((dark * 100) / (SIZE * SIZE) - 50) / 5);
}

/** Kotak QR: `true` berarti hitam. Tepi kosong di sekelilingnya ditambahkan saat digambar. */
export function qrMatrix(text: string): Grid {
  const bytes = codewords(text);
  const options = masks.map((isMasked, mask) => {
    const grid = emptyGrid();
    const fixed = emptyGrid();
    drawPatterns(grid, fixed);
    drawFormat(grid, fixed, mask);
    drawData(grid, fixed, bytes);
    const masked = grid.map((row, y) => row.map((dark, x) => dark !== (!fixed[y][x] && isMasked(x, y))));
    return { masked, score: penalty(masked) };
  });
  return options.reduce((best, option) => (option.score < best.score ? option : best)).masked;
}

/** Satu bentuk SVG untuk semua kotak hitam, digambar per baris. */
export function qrPath(text: string, margin: number) {
  const grid = qrMatrix(text);
  const path = grid
    .flatMap((row, y) =>
      row.flatMap((dark, x) => {
        if (!dark || row[x - 1]) return [];
        let length = 1;
        while (row[x + length]) length++;
        return `M${x + margin} ${y + margin}h${length}v1h-${length}z`;
      }),
    )
    .join("");
  return { path, size: SIZE + margin * 2 };
}
