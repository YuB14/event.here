import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { MAX_BYTES, qrMatrix, qrPath } from "./qr-matrix";

const text = `EVT1.0b0e6a0e-6f0e-4a53-9d6b-0f3f4f1f7a11.1.${"a".repeat(43)}`;

describe("qrMatrix", () => {
  it("menghasilkan gambar yang sudah dicocokkan dengan pustaka QR lain", () => {
    const grid = qrMatrix(text);
    expect(grid).toHaveLength(41);
    const bits = grid.flat().map(Number).join("");
    expect(createHash("sha256").update(bits).digest("hex")).toMatchInlineSnapshot(`"b8c9dabed4273f05de1404e749235277ca921abe161014678ba54bb7cb3bac5e"`);
  });

  it("menolak isi yang tidak muat", () => {
    expect(() => qrMatrix("x".repeat(MAX_BYTES))).not.toThrow();
    expect(() => qrMatrix("x".repeat(MAX_BYTES + 1))).toThrow("terlalu panjang");
  });

  it("menyisakan tepi kosong di sekeliling gambar", () => {
    const { path, size } = qrPath(text, 4);
    expect(size).toBe(49);
    const starts = [...path.matchAll(/M(\d+) (\d+)h(\d+)/g)].map(([, x, y, length]) => [+x, +y, +x + +length]);
    expect(Math.min(...starts.map(([x, y]) => Math.min(x, y)))).toBe(4);
    expect(Math.max(...starts.map(([, y, end]) => Math.max(y + 1, end)))).toBe(45);
  });
});
