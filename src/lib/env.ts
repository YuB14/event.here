import "server-only";
import { z } from "zod";

type Source = Record<string, string | undefined>;

const required = z
  .string({ error: "belum diisi" })
  .min(1, { error: "belum diisi", abort: true });

/** Tambahkan variabel di sini, di .env.example, dan di docs/11 pada tahap yang memakainya. */
const envSchema = z.object({
  DATABASE_URL: required.regex(/^postgres(ql)?:\/\/\S+$/, "harus diawali postgresql://"),
  BETTER_AUTH_SECRET: required.min(32, "minimal 32 karakter"),
  /** Menandatangani QR tiket. Jika diganti, semua QR lama tidak berlaku. */
  TICKET_QR_SECRET: required.min(32, "minimal 32 karakter"),
  /** Boleh kosong: tanpa ini, tugas harian menolak semua permintaan. */
  CRON_SECRET: z.string().min(16, "minimal 16 karakter").optional(),
  /** Kunci sandbox. Boleh kosong: tanpa ini tiket berbayar tampil "Segera hadir". */
  MIDTRANS_SERVER_KEY: z.string().min(16, "minimal 16 karakter").optional(),
  /** Memeriksa tanda tangan webhook. Berbeda dari Server Key sejak 28 Oktober 2026. */
  MIDTRANS_SIGNATURE_SECRET_KEY: z.string().min(16, "minimal 16 karakter").optional(),
  BETTER_AUTH_URL: z.url({ protocol: /^https?$/, error: "harus berupa alamat http(s)" }),
});

type Env = z.infer<typeof envSchema>;

/** Vercel sudah memberi tahu alamatnya sendiri, jadi BETTER_AUTH_URL boleh kosong di sana. */
function defaultUrl(source: Source) {
  const host =
    source.VERCEL_ENV === "production"
      ? source.VERCEL_PROJECT_PRODUCTION_URL
      : (source.VERCEL_BRANCH_URL ?? source.VERCEL_URL);
  return host ? `https://${host}` : "http://localhost:3000";
}

/** Pesan hanya memuat nama variabel, tidak pernah nilainya. */
export function parseEnv(source: Source): Env {
  const result = envSchema.safeParse({
    ...source,
    CRON_SECRET: source.CRON_SECRET || undefined,
    MIDTRANS_SERVER_KEY: source.MIDTRANS_SERVER_KEY || undefined,
    MIDTRANS_SIGNATURE_SECRET_KEY: source.MIDTRANS_SIGNATURE_SECRET_KEY || undefined,
    BETTER_AUTH_URL: source.BETTER_AUTH_URL || defaultUrl(source),
  });
  if (result.success) return result.data;
  const problems = result.error.issues.map((issue) => `- ${issue.path.join(".")} ${issue.message}`);
  throw new Error(`Environment variables bermasalah:\n${problems.join("\n")}\nLihat .env.example.`);
}

let cached: Env | undefined;

/** Diperiksa saat pertama dipakai, sehingga build tetap bisa berjalan tanpa rahasia. */
export function getEnv() {
  cached ??= parseEnv(process.env);
  return cached;
}
