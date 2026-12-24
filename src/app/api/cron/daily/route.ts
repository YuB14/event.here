import { createHash, timingSafeEqual } from "node:crypto";
import { runDailyTasks } from "@/features/maintenance/daily";
import { route } from "@/lib/api";
import { getEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";

const digest = (value: string) => createHash("sha256").update(value).digest();

/** Dipanggil Vercel Cron sekali sehari, lihat `vercel.json`. */
export const GET = route(async (request) => {
  const { CRON_SECRET } = getEnv();
  const header = request.headers.get("authorization") ?? "";
  if (!CRON_SECRET || !timingSafeEqual(digest(header), digest(`Bearer ${CRON_SECRET}`))) {
    throw new AppError("UNAUTHENTICATED", "Tidak diizinkan.");
  }
  const data = await runDailyTasks();
  const failed = Object.values(data).includes("gagal");
  return Response.json({ data }, { status: failed ? 500 : 200 });
});
