import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// Prisma tidak membaca .env.local seperti Next.js, jadi dimuat di sini.
config({ path: [".env.local", ".env"], quiet: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: {
    // Migrasi memakai koneksi langsung, bukan yang pooled. Boleh kosong saat
    // hanya menjalankan `prisma generate`.
    url: process.env.DIRECT_DATABASE_URL ?? "",
  },
});
