import { execSync } from "node:child_process";
import migrate from "../migrate";
import { testEnv } from "../test-env";

/** Mengisi database tes dengan event contoh baru, lalu mengosongkan cache server. */
export default async function setup() {
  migrate();
  const env = { ...process.env, ...testEnv() };
  execSync("npx --no-install prisma db execute --stdin", {
    env,
    input: "DELETE FROM refunds; DELETE FROM payment_notifications; DELETE FROM payments; DELETE FROM tickets; DELETE FROM order_items; DELETE FROM orders; DELETE FROM events; DELETE FROM categories; DELETE FROM audit_logs;",
    stdio: "pipe",
  });
  execSync("node scripts/demo.mjs seed", { env, stdio: "pipe" });
  const response = await fetch("http://localhost:3100/api/cron/daily", {
    headers: { authorization: `Bearer ${env.CRON_SECRET}` },
  });
  if (!response.ok) throw new Error(`Tugas harian menjawab ${response.status}`);
}
