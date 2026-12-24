import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { getEnv } from "./env";
import { AppError } from "./errors";

// Hanya sandbox. Sengaja tidak ada pengaturan untuk menggantinya ke produksi.
const SNAP_URL = "https://app.sandbox.midtrans.com";
const API_URL = "https://api.sandbox.midtrans.com";
const TIMEOUT = 10_000;

/** Tanpa kunci, tiket berbayar tampil "Segera hadir". */
export const paymentsReady = () => Boolean(getEnv().MIDTRANS_SERVER_KEY);

export const paymentUnavailable = (message = "Layanan pembayaran sedang tidak bisa dihubungi. Coba lagi sebentar.") =>
  new AppError("PAYMENT_UNAVAILABLE", message);

const statusSchema = z.object({
  order_id: z.string(),
  transaction_id: z.string().optional(),
  transaction_status: z.string(),
  gross_amount: z.string(),
  payment_type: z.string().optional(),
  fraud_status: z.string().optional(),
});
export type MidtransStatus = z.infer<typeof statusSchema>;

const transactionSchema = z.object({ redirect_url: z.url().startsWith(`${SNAP_URL}/`) });

async function call(url: string, init: RequestInit = {}) {
  const key = getEnv().MIDTRANS_SERVER_KEY;
  if (!key) throw paymentUnavailable("Pembayaran belum tersedia.");
  try {
    const response = await fetch(url, {
      ...init,
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT),
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Basic ${Buffer.from(`${key}:`).toString("base64")}`,
        ...init.headers,
      },
    });
    return { http: response.status, body: (await response.json()) as unknown };
  } catch (error) {
    console.error("Midtrans tidak menjawab:", error instanceof Error ? error.name : "tidak dikenal");
    throw paymentUnavailable();
  }
}

type NewTransaction = {
  id: string;
  amount: number;
  items: { id: string; name: string; price: number; quantity: number }[];
  startedAt: Date;
  minutes: number;
  /** Halaman kita yang dibuka setelah membayar. */
  returnPath: string;
};

/** Format yang diminta Midtrans, contoh "2026-12-24 19:00:00 +0700". */
const jakartaTime = (date: Date) =>
  `${new Date(date.getTime() + 7 * 3_600_000).toISOString().slice(0, 19).replace("T", " ")} +0700`;

/** Meminta halaman bayar. Nama dan email customer sengaja tidak dikirim. */
export async function createTransaction({ id, amount, items, startedAt, minutes, returnPath }: NewTransaction) {
  const site = getEnv().BETTER_AUTH_URL;
  const { http, body } = await call(`${SNAP_URL}/snap/v1/transactions`, {
    method: "POST",
    // Alamat webhook ikut dikirim, jadi tidak bergantung pada pengaturan dashboard. Laptop tidak bisa dijangkau Midtrans.
    headers: site.startsWith("https://") ? { "X-Override-Notification": new URL("/api/webhooks/midtrans", site).href } : {},
    body: JSON.stringify({
      transaction_details: { order_id: id, gross_amount: amount },
      item_details: items.map((item) => ({ ...item, name: item.name.replaceAll("|", " ").slice(0, 50) })),
      credit_card: { secure: true },
      // Tanpa `start_time`, waktunya baru dihitung setelah customer memilih metode.
      expiry: { start_time: jakartaTime(startedAt), unit: "minutes", duration: minutes },
      callbacks: { finish: new URL(returnPath, site).href },
    }),
  });
  const result = transactionSchema.safeParse(body);
  if (result.success) return result.data.redirect_url;
  console.error("Midtrans menolak transaksi, HTTP", http);
  throw paymentUnavailable();
}

/** Status terbaru, atau `null` jika customer belum memilih metode pembayaran. */
export async function getStatus(id: string): Promise<MidtransStatus | null> {
  const { http, body } = await call(`${API_URL}/v2/${encodeURIComponent(id)}/status`);
  const result = statusSchema.safeParse(body);
  if (result.success && result.data.order_id === id) return result.data;
  // Midtrans menulis kode sebenarnya di dalam isi jawaban.
  const { status_code: code } = z.object({ status_code: z.coerce.string().optional() }).catch({}).parse(body);
  if ((code ?? String(http)) === "404") return null;
  console.error("Midtrans menolak pertanyaan status, kode", code ?? http);
  throw paymentUnavailable();
}

type Signed = { order_id: string; status_code: string; gross_amount: string; signature_key: string };

/** Memakai teks asli: `gross_amount` tidak boleh diubah menjadi angka lebih dulu. */
export function hasValidSignature({ order_id, status_code, gross_amount, signature_key }: Signed) {
  const key = getEnv().MIDTRANS_SIGNATURE_SECRET_KEY;
  if (!key) throw paymentUnavailable("Webhook belum diatur.");
  const expected = createHash("sha512").update(order_id + status_code + gross_amount + key).digest();
  const received = Buffer.from(signature_key, "hex");
  return received.length === expected.length && timingSafeEqual(received, expected);
}
