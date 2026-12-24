// Event contoh untuk situs demo. Aman dijalankan berulang.
//   npm run db:seed        membuat event contoh yang belum ada
//   npm run demo:refresh   menjadwalkan ulang event contoh yang sudah selesai
import { PrismaPg } from "@prisma/adapter-pg";
import { config } from "dotenv";
import { refreshSamples, seedSamples } from "../src/features/events/sample-service.ts";
import { PrismaClient } from "../src/generated/prisma/client.ts";
import { withStrictSsl } from "../src/lib/connection-string.ts";

config({ path: [".env.local", ".env"], quiet: true });

const connectionString = process.env.DIRECT_DATABASE_URL;
const tasks = { seed: seedSamples, refresh: refreshSamples };
const run = tasks[process.argv[2]];
if (!run || !connectionString) {
  console.error(run ? "DIRECT_DATABASE_URL belum diisi." : "Pilih: seed atau refresh.");
  process.exit(1);
}

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: withStrictSsl(connectionString) }) });
try {
  console.log(`${await run(db)} event contoh ${process.argv[2] === "seed" ? "dibuat" : "dijadwalkan ulang"}.`);
} finally {
  await db.$disconnect();
}
