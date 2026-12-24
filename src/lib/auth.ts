import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { demoPlugin } from "./auth-demo";
import { getDb } from "./db";
import { getEnv } from "./env";
import { PASSWORD_MAX, PASSWORD_MIN } from "@/features/users/schema";

function createAuth() {
  const env = getEnv();
  return betterAuth({
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    database: prismaAdapter(getDb(), { provider: "postgresql" }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: PASSWORD_MIN,
      maxPasswordLength: PASSWORD_MAX,
    },
    user: {
      additionalFields: {
        // `input: false`: tidak bisa diisi dari formulir atau API pendaftaran.
        role: { type: ["CUSTOMER", "ADMIN"], input: false, defaultValue: "CUSTOMER" },
        isDemo: { type: "boolean", input: false, defaultValue: false },
      },
    },
    // Profil diubah lewat /api/me, yang menolak akun demo. Daftar dan pencabutan
    // sesi ditutup karena akun admin demo dipakai bersama banyak pengunjung.
    disabledPaths: [
      "/update-user",
      "/update-session",
      "/change-email",
      "/change-password",
      "/delete-user",
      "/list-sessions",
      "/revoke-session",
      "/revoke-sessions",
      "/revoke-other-sessions",
    ],
    rateLimit: {
      enabled: true,
      // Vercel menjalankan banyak instance, jadi hitungannya disimpan di database.
      storage: "database",
      window: 60,
      max: 100,
      customRules: {
        "/sign-in/email": { window: 60, max: 5 },
        "/sign-up/email": { window: 60 * 60, max: 5 },
        "/get-session": false,
      },
    },
    plugins: [demoPlugin],
    // Ditulis jelas karena Better Auth mematikannya sendiri saat tes.
    advanced: { disableOriginCheck: false },
    telemetry: { enabled: false },
  });
}

let auth: ReturnType<typeof createAuth> | undefined;

/** Dibuat saat pertama dipakai agar build tidak membutuhkan rahasia. */
export function getAuth() {
  auth ??= createAuth();
  return auth;
}
