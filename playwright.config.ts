import { defineConfig, devices } from "@playwright/test";
import { testEnv } from "./tests/test-env";

const port = 3100;
const baseURL = `http://localhost:${port}`;
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/setup.ts",
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  workers: 2,
  // Saat komputer sibuk, halaman bisa butuh lebih dari 5 detik untuk memuat data baru.
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: isCI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    // Adegan 3D dilewati agar tes stabil di mesin tanpa kartu grafis.
    contextOptions: { reducedMotion: "reduce" },
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "ponsel", use: { ...devices["iPhone 15"] } },
  ],
  // Menguji hasil build, jadi jalankan `npm run build` lebih dulu.
  webServer: {
    command: `npm run start -- -p ${port}`,
    url: baseURL,
    env: { ...testEnv(), BETTER_AUTH_URL: baseURL },
    reuseExistingServer: false,
  },
});
