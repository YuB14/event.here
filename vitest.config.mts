import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": path("./src"),
      // Penjaga ini hanya bermakna di dalam Next.js.
      "server-only": path("./node_modules/next/dist/compiled/server-only/empty.js"),
    },
  },
  test: {
    projects: [
      {
        extends: true,
        test: { name: "unit", include: ["src/**/*.test.ts"] },
      },
      {
        extends: true,
        test: {
          name: "integration",
          include: ["tests/integration/**/*.test.ts"],
          globalSetup: ["tests/migrate.ts"],
          setupFiles: ["tests/integration/setup.ts"],
          // Semua berkas memakai satu database.
          fileParallelism: false,
          // Database tes bisa berada jauh, sehingga puluhan perintah berurutan butuh beberapa detik.
          testTimeout: 20_000,
        },
      },
    ],
  },
});
