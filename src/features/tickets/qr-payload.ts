import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { getEnv } from "@/lib/env";

/**
 * Isi QR: `EVT1.<ticketId>.<qrVersion>.<tanda tangan>`. Tanda tangannya HMAC-SHA256: hanya bisa
 * dibuat dengan kunci rahasia server, sehingga QR tidak bisa dipalsukan. Tidak memuat nama atau email.
 */
export function qrPayload({ id, qrVersion }: { id: string; qrVersion: number }) {
  const body = `EVT1.${id}.${qrVersion}`;
  return `${body}.${sign(body)}`;
}

const sign = (body: string) => createHmac("sha256", getEnv().TICKET_QR_SECRET).update(body).digest("base64url");

const PAYLOAD = /^(EVT1\.([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})\.(\d{1,9}))\.([\w-]{43})$/;

/** Isi QR yang tanda tangannya cocok, atau null jika diubah, palsu, atau bukan QR tiket. */
export function readQrPayload(payload: string) {
  const [, body, id, qrVersion, signature] = PAYLOAD.exec(payload) ?? [];
  // Waktu pembandingan selalu sama, sehingga tanda tangan tidak bisa ditebak huruf demi huruf.
  if (!body || !timingSafeEqual(Buffer.from(sign(body)), Buffer.from(signature))) return null;
  return { id, qrVersion: Number(qrVersion) };
}
