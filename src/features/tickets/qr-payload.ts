import "server-only";
import { createHmac } from "node:crypto";
import { getEnv } from "@/lib/env";

/**
 * Isi QR: `EVT1.<ticketId>.<qrVersion>.<tanda tangan>`. Tanda tangannya HMAC-SHA256: hanya bisa
 * dibuat dengan kunci rahasia server, sehingga QR tidak bisa dipalsukan. Tidak memuat nama atau email.
 */
export function qrPayload({ id, qrVersion }: { id: string; qrVersion: number }) {
  const body = `EVT1.${id}.${qrVersion}`;
  return `${body}.${createHmac("sha256", getEnv().TICKET_QR_SECRET).update(body).digest("base64url")}`;
}
