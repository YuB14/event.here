import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { getEnv } from "./env";

const store = globalThis as typeof globalThis & { prisma?: PrismaClient };

/**
 * Satu klien untuk seluruh aplikasi. Disimpan di globalThis agar muat ulang
 * saat pengembangan tidak terus membuka koneksi baru.
 */
export function getDb() {
  store.prisma ??= new PrismaClient({
    adapter: new PrismaPg({
      connectionString: getEnv().DATABASE_URL,
      connectionTimeoutMillis: 5000,
    }),
  });
  return store.prisma;
}
