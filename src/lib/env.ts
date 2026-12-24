import "server-only";
import { z } from "zod";

const postgresUrl = z
  .string({ error: "belum diisi" })
  .min(1, { error: "belum diisi", abort: true })
  .regex(/^postgres(ql)?:\/\/\S+$/, "harus diawali postgresql://");

/** Tambahkan variabel di sini, di .env.example, dan di docs/11 pada tahap yang memakainya. */
const envSchema = z.object({
  DATABASE_URL: postgresUrl,
});

type Env = z.infer<typeof envSchema>;

/** Pesan hanya memuat nama variabel, tidak pernah nilainya. */
export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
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
