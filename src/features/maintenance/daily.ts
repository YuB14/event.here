import "server-only";
import { expireEvents } from "@/features/events/cache";
import { refreshSamples } from "@/features/events/sample-service";
import { DAY } from "@/features/events/time";
import { removeOrders } from "@/features/orders/removal";
import { SAMPLE_BUYER_EMAIL } from "@/features/orders/sample-attendees";
import { settleOverdue } from "@/features/payments/service";
import { getDb } from "@/lib/db";

const BATCH = 100;

/**
 * Akun customer demo dihapus setelah 24 jam beserta pesanannya, dan kuotanya kembali.
 * Admin demo, pemilik pesanan rekaan, dan akun biasa tidak pernah ikut.
 */
export async function removeOldDemoUsers(now = new Date()) {
  const before = new Date(now.getTime() - DAY);
  let removed = 0;
  for (let batch = 0; batch < 20; batch++) {
    const count = await getDb().$transaction(
      async (tx) => {
        // Dikunci, agar pesanan baru tidak masuk di tengah penghapusan.
        const users = await tx.$queryRaw<{ id: string }[]>`
          SELECT id FROM users WHERE is_demo AND role = 'CUSTOMER' AND created_at < ${before}
            AND email <> ${SAMPLE_BUYER_EMAIL}
          ORDER BY id LIMIT ${BATCH} FOR UPDATE`;
        const ids = users.map(({ id }) => id);
        if (ids.length === 0) return 0;
        await removeOrders(tx, { userIds: ids });
        return (await tx.user.deleteMany({ where: { id: { in: ids } } })).count;
      },
      { timeout: 20_000 },
    );
    removed += count;
    if (count < BATCH) break;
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
    unpaid: () => settleOverdue({ limit: 100 }),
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
