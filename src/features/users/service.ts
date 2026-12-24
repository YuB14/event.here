import "server-only";
import { isAPIError } from "better-auth/api";
import { randomUUID } from "node:crypto";
import type { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { getAuth } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { limitRate } from "@/lib/rate-limit";
import type { CurrentUser } from "@/lib/session";
import type { createUserSchema, updateUserSchema } from "./schema";

const columns = { id: true, name: true, email: true, role: true, isDemo: true, createdAt: true } as const;

/** Mengubah kesalahan database yang bisa diduga menjadi pesan yang jelas. */
function explain(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      throw new AppError("EMAIL_TAKEN", "Email ini sudah terdaftar.", { email: ["Email ini sudah terdaftar."] });
    }
    if (error.code === "P2025") throw new AppError("NOT_FOUND", "Pengguna tidak ditemukan.");
  }
  throw error;
}

function rejectDemo(user: CurrentUser) {
  if (user.isDemo) throw new AppError("DEMO_READ_ONLY", "Profil akun demo tidak bisa diubah.");
}

export async function updateOwnName(user: CurrentUser, name: string) {
  rejectDemo(user);
  return getDb().user.update({ where: { id: user.id }, data: { name }, select: columns }).catch(explain);
}

export async function deleteOwnAccount(user: CurrentUser, password: string, headers: Headers) {
  rejectDemo(user);
  if (user.role === "ADMIN") {
    throw new AppError("INVALID_STATE", "Akun admin tidak bisa dihapus dari sini.");
  }
  await limitRate(`delete-account|${user.id}`, 5, 15 * 60);
  try {
    await getAuth().api.verifyPassword({ body: { password }, headers });
  } catch (error) {
    if (!isAPIError(error)) throw error;
    throw new AppError("VALIDATION_ERROR", "Password salah.", { password: ["Password salah."] });
  }
  await getDb().user.delete({ where: { id: user.id } }).catch(explain);
}

export async function createUser(input: z.infer<typeof createUserSchema>) {
  const { password: hasher } = await getAuth().$context;
  const { password, ...profile } = input;
  const id = randomUUID();
  return getDb()
    .user.create({
      data: {
        id,
        ...profile,
        accounts: {
          create: {
            id: randomUUID(),
            accountId: id,
            providerId: "credential",
            password: await hasher.hash(password),
          },
        },
      },
      select: columns,
    })
    .catch(explain);
}

/** Admin tidak bisa mengunci dirinya sendiri, sehingga selalu ada admin yang tersisa. */
function rejectSelf(admin: CurrentUser, id: string) {
  if (admin.id === id) throw new AppError("INVALID_STATE", "Akunmu sendiri tidak bisa diubah dari sini.");
}

export async function updateUser(admin: CurrentUser, id: string, input: z.infer<typeof updateUserSchema>) {
  rejectSelf(admin, id);
  const { count } = await getDb().user.updateMany({ where: { id, isDemo: false }, data: input });
  if (count === 0) {
    const exists = await getDb().user.count({ where: { id } });
    if (exists) throw new AppError("INVALID_STATE", "Akun demo tidak bisa diubah.");
    throw new AppError("NOT_FOUND", "Pengguna tidak ditemukan.");
  }
  return getDb().user.findUniqueOrThrow({ where: { id }, select: columns }).catch(explain);
}

export async function deleteUser(admin: CurrentUser, id: string) {
  rejectSelf(admin, id);
  await getDb().user.delete({ where: { id } }).catch(explain);
}
