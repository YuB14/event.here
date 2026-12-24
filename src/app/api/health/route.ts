import { connection } from "next/server";
import { getDb } from "@/lib/db";

/** Dipakai untuk memantau aplikasi. Jawabannya sengaja tanpa detail sistem. */
export async function GET() {
  await connection();
  try {
    await getDb().$queryRaw`SELECT 1`;
    return Response.json({ data: { status: "ok" } });
  } catch (error) {
    console.error("Pemeriksaan database gagal:", error instanceof Error ? error.message : error);
    return Response.json(
      { error: { code: "SERVICE_UNAVAILABLE", message: "Layanan sedang bermasalah." } },
      { status: 503 },
    );
  }
}
