import "server-only";
import { getSessionCookie } from "better-auth/cookies";
import { io } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getAuth } from "./auth";
import { AppError } from "./errors";

/** Dibaca dari database setiap kali, sehingga perubahan role langsung berlaku. */
export async function findUser(requestHeaders: Headers) {
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  return session?.user ?? null;
}

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof findUser>>>;

// ---------- Untuk route handler: melempar AppError ----------

export async function requireUser(requestHeaders: Headers) {
  const user = await findUser(requestHeaders);
  if (!user) throw new AppError("UNAUTHENTICATED", "Masuk dulu untuk melanjutkan.");
  return user;
}

/** Untuk mengubah data milik sendiri. Admin demo ditolak karena akunnya dipakai bersama. */
export async function requireUserWrite(requestHeaders: Headers) {
  const user = await requireUser(requestHeaders);
  if (user.isDemo && user.role === "ADMIN") {
    throw new AppError("DEMO_READ_ONLY", "Admin demo tidak bisa memesan tiket. Coba sebagai customer.");
  }
  return user;
}

/** Untuk membaca. Admin demo boleh, tetapi data pribadinya wajib disamarkan. */
export async function requireAdmin(requestHeaders: Headers) {
  const user = await requireUser(requestHeaders);
  if (user.role !== "ADMIN") throw new AppError("FORBIDDEN", "Halaman ini khusus admin.");
  return user;
}

/** Untuk mengubah data. Admin demo ditolak. */
export async function requireAdminWrite(requestHeaders: Headers) {
  const user = await requireAdmin(requestHeaders);
  if (user.isDemo) throw new AppError("DEMO_READ_ONLY", "Admin demo hanya bisa melihat data.");
  return user;
}

// ---------- Untuk halaman: mengalihkan ----------

export const getPageUser = cache(async () => {
  const requestHeaders = await headers();
  // Sesi dan halaman akun membaca jam, jadi tunggu permintaan sungguhan, bukan prefetch.
  await io();
  // Pengunjung tanpa cookie tidak perlu menyentuh database.
  return getSessionCookie(requestHeaders) ? findUser(requestHeaders) : null;
});

export async function requirePageUser() {
  return (await getPageUser()) ?? redirect("/login");
}

export async function requirePageAdmin() {
  const user = await requirePageUser();
  return user.role === "ADMIN" ? user : redirect("/dashboard");
}
