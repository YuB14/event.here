import "server-only";
import { expireEvents } from "@/features/events/cache";
import { refreshSamples } from "@/features/events/sample-service";
import { DAY } from "@/features/events/time";
import { getDb } from "@/lib/db";

const BATCH = 100;

/** Akun customer demo dihapus setelah 24 jam. Admin demo dan akun biasa tidak pernah ikut. */
export async function removeOldDemoUsers(now = new Date()) {
  const db = getDb();
  let removed = 0;
  for (let batch = 0; batch < 20; batch++) {
    const users = await db.user.findMany({
      where: { isDemo: true, role: "CUSTOMER", createdAt: { lt: new Date(now.getTime() - DAY) } },
      select: { id: true },
      take: BATCH,
    });
    if (users.length === 0) break;
    removed += (await db.user.deleteMany({ where: { id: { in: users.map(({ id }) => id) } } })).count;
  }
  return removed;
}

async function removeExpired(now = new Date()) {
  const db = getDb();
  const [sessions, limits] = await Promise.all([
    db.session.deleteMany({ where: { expiresAt: { lt: now } } }),
    db.rateLimit.deleteMany({ where: { lastRequest: { lt: BigInt(now.getTime() - DAY) } } }),
  ]);
  return sessions.count + limits.count;
}

/** Tiap langkah berdiri sendiri: satu gagal, yang lain tetap berjalan. Aman diulang. */
export async function runDailyTasks() {
  const steps = {
    samples: () => refreshSamples(getDb()),
    demoUsers: () => removeOldDemoUsers(),
    expired: () => removeExpired(),
  };
  const results: Record<string, number | "gagal"> = {};
  for (const [name, run] of Object.entries(steps)) {
    try {
      results[name] = await run();
    } catch (error) {
      console.error(`Tugas harian ${name}:`, error instanceof Error ? error.name : "gagal");
      results[name] = "gagal";
    }
  }
  expireEvents();
  return results;
}
