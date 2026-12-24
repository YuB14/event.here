// Menjadikan akun yang sudah terdaftar sebagai admin:
//   npm run admin:grant -- nama@email.com
import { PrismaPg } from "@prisma/adapter-pg";
import { config } from "dotenv";
import { withStrictSsl } from "../src/lib/connection-string.ts";

config({ path: [".env.local", ".env"], quiet: true });

const email = process.argv[2]?.trim().toLowerCase();
const connectionString = process.env.DIRECT_DATABASE_URL;
if (!email || !connectionString) {
  console.error(email ? "DIRECT_DATABASE_URL belum diisi." : "Tulis emailnya: npm run admin:grant -- nama@email.com");
  process.exit(1);
}

const db = await new PrismaPg({ connectionString: withStrictSsl(connectionString) }).connect();
try {
  const count = await db.executeRaw({
    sql: "UPDATE users SET role = 'ADMIN', updated_at = now() WHERE email = $1 AND NOT is_demo",
    args: [email],
    argTypes: [{ scalarType: "string", arity: "scalar" }],
  });
  console.log(count ? "Berhasil. Akun itu sekarang admin." : "Akun tidak ditemukan. Daftar dulu di /register.");
  process.exitCode = count ? 0 : 1;
} finally {
  await db.dispose();
}
