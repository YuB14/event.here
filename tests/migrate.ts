import { execSync } from "node:child_process";
import { testEnv } from "./test-env";

/** Menyiapkan tabel di database tes sebelum tes dimulai. */
export default function migrate() {
  const env = { ...process.env, ...testEnv() };
  execSync("npx --no-install prisma migrate deploy", { env, stdio: "pipe" });
  // Hitungan percobaan dari tes sebelumnya bisa membuat tes berikutnya ditolak.
  execSync("npx --no-install prisma db execute --stdin", { env, input: "DELETE FROM rate_limits;", stdio: "pipe" });
}
