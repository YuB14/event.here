import {
  CanvasTexture,
  ExtrudeGeometry,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
} from "three";

export const palette = {
  stage: "#1b1020",
  coral: "#ff5a3c",
  pink: "#ffc7dc",
  yellow: "#ffd23f",
  plum: "#5b1f4e",
  cream: "#fff4ea",
};

export const BODY_WIDTH = 4.2;
export const STUB_WIDTH = 1.5;
export const DEPTH = 0.09;
const HEIGHT = 2.6;
const CORNER = 0.2;
const NOTCH = 0.22;
const PIXELS = 256;

/** Sudut membulat di sisi luar, takik setengah lingkaran di garis sobek. */
function outline(width: number, notch: "left" | "right") {
  const shape = new Shape();
  const h = HEIGHT / 2;
  if (notch === "right") {
    shape.moveTo(CORNER, -h);
    shape.lineTo(width - NOTCH, -h);
    shape.absarc(width, -h, NOTCH, Math.PI, Math.PI / 2, true);
    shape.lineTo(width, h - NOTCH);
    shape.absarc(width, h, NOTCH, -Math.PI / 2, -Math.PI, true);
    shape.lineTo(CORNER, h);
    shape.absarc(CORNER, h - CORNER, CORNER, Math.PI / 2, Math.PI, false);
    shape.lineTo(0, -h + CORNER);
    shape.absarc(CORNER, -h + CORNER, CORNER, Math.PI, Math.PI * 1.5, false);
  } else {
    shape.moveTo(NOTCH, -h);
    shape.lineTo(width - CORNER, -h);
    shape.absarc(width - CORNER, -h + CORNER, CORNER, -Math.PI / 2, 0, false);
    shape.lineTo(width, h - CORNER);
    shape.absarc(width - CORNER, h - CORNER, CORNER, 0, Math.PI / 2, false);
    shape.lineTo(NOTCH, h);
    shape.absarc(0, h, NOTCH, 0, -Math.PI / 2, true);
    shape.lineTo(0, -h + NOTCH);
    shape.absarc(0, -h, NOTCH, Math.PI / 2, 0, true);
  }
  return shape;
}

function face(shape: Shape, width: number, mirrored: boolean) {
  const geometry = new ShapeGeometry(shape, 20);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i) / width;
    uv.setXY(i, mirrored ? 1 - u : u, position.getY(i) / HEIGHT + 0.5);
  }
  return geometry;
}

export function createPiece(width: number, notch: "left" | "right") {
  const shape = outline(width, notch);
  return {
    paper: new ExtrudeGeometry(shape, {
      depth: DEPTH,
      bevelSize: 0.02,
      bevelThickness: 0.02,
      bevelSegments: 4,
      curveSegments: 20,
    }),
    front: face(shape, width, false),
    back: face(shape, width, true),
  };
}

type Draw = (context: CanvasRenderingContext2D, width: number, height: number) => void;

/** Ukuran dalam satuan adegan, digambar 256 piksel per satuan. */
export function drawTexture(width: number, height: number, draw: Draw) {
  const canvas = document.createElement("canvas");
  canvas.width = width * PIXELS;
  canvas.height = height * PIXELS;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D tidak tersedia");
  draw(context, canvas.width, canvas.height);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

const createTexture = (width: number, draw: Draw) => drawTexture(width, HEIGHT, draw);

function circle(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}

function pattern(background: string, dots: string): Draw {
  return (c, w, h) => {
    c.fillStyle = background;
    c.fillRect(0, 0, w, h);
    for (let row = 0; row < 9; row++) {
      for (let column = 0; column < w / 80; column++) {
        circle(c, 40 + column * 80 + (row % 2) * 40, 40 + row * 76, 11, dots);
      }
    }
  };
}

export function createTextures(display: string, body: string) {
  const bodyFront = createTexture(BODY_WIDTH, (c, w, h) => {
    c.fillStyle = palette.yellow;
    c.fillRect(0, 0, w, h);
    circle(c, w * 0.78, h * 0.72, h * 0.52, palette.pink);
    circle(c, w * 0.78, h * 0.72, h * 0.33, palette.coral);
    c.fillStyle = palette.stage;
    for (let i = 0; i < 11; i++) {
      const bar = 30 + Math.abs(Math.sin(i * 0.9 + 1)) * 190;
      c.beginPath();
      c.roundRect(w * 0.56 + i * 40, h * 0.72 - bar / 2, 20, bar, 10);
      c.fill();
    }
    c.font = `900 150px ${display}`;
    c.fillText("SENJA", 60, 190);
    c.font = `900 112px ${display}`;
    c.fillText("BERSUARA", 60, 318);
    c.font = `600 38px ${body}`;
    c.fillText("Amfiteater Bukit Utara", 64, 420);
    c.fillText("Mulai 16.00 WIB", 64, 474);
    c.fillRect(60, h - 124, 250, 68);
    c.fillStyle = palette.yellow;
    c.font = `700 32px ${body}`;
    c.fillText("TIKET MASUK", 84, h - 77);
  });

  // Pola mirip QR, sengaja tidak bisa dipindai.
  const stubFront = createTexture(STUB_WIDTH, (c, w, h) => {
    c.fillStyle = palette.cream;
    c.fillRect(0, 0, w, h);
    c.fillStyle = palette.stage;
    const count = 13;
    const size = 20;
    const left = (w - count * size) / 2;
    const corners = [[0, 0], [count - 5, 0], [0, count - 5]];
    for (let row = 0; row < count; row++) {
      for (let column = 0; column < count; column++) {
        const corner = corners.find(
          ([x, y]) => column >= x && column < x + 5 && row >= y && row < y + 5,
        );
        const filled = corner
          ? Math.max(Math.abs(column - corner[0] - 2), Math.abs(row - corner[1] - 2)) !== 1
          : (row * 7 + column * 11 + row * column) % 5 < 2;
        if (filled) c.fillRect(left + column * size, 84 + row * size, size, size);
      }
    }
    c.textAlign = "center";
    c.font = `900 72px ${display}`;
    c.fillText("MASUK", w / 2, 442);
    c.font = `600 34px ${body}`;
    c.fillText("Satu orang", w / 2, 500);
    c.font = `600 30px ${body}`;
    c.fillText("Bukan tiket asli", w / 2, h - 70);
  });

  const hologram = drawTexture(0.5, 0.5, (c, w, h) => {
    const rainbow = c.createConicGradient(0, w / 2, h / 2);
    ["#ffc7dc", "#ffe9a8", "#c9f5d9", "#c4e3ff", "#e2ccff", "#ffc7dc"].forEach((color, index) =>
      rainbow.addColorStop(index / 5, color),
    );
    c.fillStyle = rainbow;
    c.fillRect(0, 0, w, h);
  });

  return {
    hologram,
    bodyFront,
    stubFront,
    bodyBack: createTexture(BODY_WIDTH, pattern(palette.plum, palette.pink)),
    stubBack: createTexture(STUB_WIDTH, pattern(palette.pink, palette.plum)),
  };
}
