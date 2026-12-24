import "server-only";
import { randomUUID } from "node:crypto";
import { getDb } from "./db";
import { AppError } from "./errors";

/**
 * Pembatas untuk endpoint di luar Better Auth, memakai tabel yang sama.
 * Satu perintah SQL, jadi tetap tepat walau permintaan datang bersamaan.
 */
export async function limitRate(key: string, max: number, windowSeconds: number) {
  const now = Date.now();
  const windowStart = now - windowSeconds * 1000;
  const [row] = await getDb().$queryRaw<{ count: number }[]>`
    INSERT INTO rate_limits (id, key, count, last_request)
    VALUES (${randomUUID()}, ${key}, 1, ${now})
    ON CONFLICT (key) DO UPDATE SET
      count = CASE WHEN rate_limits.last_request <= ${windowStart} THEN 1 ELSE rate_limits.count + 1 END,
      last_request = ${now}
    RETURNING count`;
  if (row.count > max) {
    throw new AppError("RATE_LIMITED", "Terlalu banyak percobaan. Coba lagi beberapa menit lagi.");
  }
}
