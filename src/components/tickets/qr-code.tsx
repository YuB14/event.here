import { qrPath } from "@/features/tickets/qr-matrix";

/** Selalu hitam di atas putih, juga di mode gelap. Tepi kosong 4 kotak dibutuhkan pemindai. */
export function QrCode({ payload, label }: { payload: string; label: string }) {
  const { path, size } = qrPath(payload, 4);
  return (
    <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} shapeRendering="crispEdges" className="block w-full min-w-60 max-w-80">
      <rect width={size} height={size} fill="#fff" />
      <path d={path} fill="#000" />
    </svg>
  );
}
