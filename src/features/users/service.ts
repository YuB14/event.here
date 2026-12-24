import "server-only";
import { isAPIError } from "better-auth/api";
import { randomUUID } from "node:crypto";
import type { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/features/audit/log";
import { removeOrders } from "@/features/orders/removal";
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
  await getDb().$transaction((tx) => removeUser(tx, user.id)).catch(explain);
}

/** Pesanan dan tiketnya ikut terhapus, dan kuotanya kembali. */
async function removeUser(tx: Prisma.TransactionClient, id: string) {
  await tx.$queryRaw`SELECT 1 FROM users WHERE id = ${id} FOR UPDATE`;
  await removeOrders(tx, { userIds: [id] });
  return tx.user.delete({ where: { id }, select: { role: true } });
}

export async function createUser(admin: CurrentUser, input: z.infer<typeof createUserSchema>) {
  const { password: hasher } = await getAuth().$context;
  const { password, ...profile } = input;
  const id = randomUUID();
  const account = {
    id: randomUUID(),
    accountId: id,
    providerId: "credential",
    password: await hasher.hash(password),
  };
  return getDb()
    .$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { id, ...profile, accounts: { create: account } },
        select: columns,
      });
      await writeAudit(tx, { actorId: admin.id, action: "user.create", entityId: id, label: roleLabel(user.role) });
      return user;
    })
    .catch(explain);
}

const roleLabel = (role: string) => (role === "ADMIN" ? "Admin" : "Customer");

/** Admin tidak bisa mengunci dirinya sendiri, sehingga selalu ada admin yang tersisa. */
function rejectSelf(admin: CurrentUser, id: string) {
  if (admin.id === id) throw new AppError("INVALID_STATE", "Akunmu sendiri tidak bisa diubah dari sini.");
}

export async function updateUser(admin: CurrentUser, id: string, input: z.infer<typeof updateUserSchema>) {
  rejectSelf(admin, id);
  return getDb().$transaction(async (tx) => {
    const { count } = await tx.user.updateMany({ where: { id, isDemo: false }, data: input });
    if (count === 0) {
      const exists = await tx.user.count({ where: { id } });
      if (exists) throw new AppError("INVALID_STATE", "Akun demo tidak bisa diubah.");
      throw new AppError("NOT_FOUND", "Pengguna tidak ditemukan.");
    }
    await writeAudit(tx, { actorId: admin.id, action: "user.update", entityId: id, label: roleLabel(input.role) });
    return tx.user.findUniqueOrThrow({ where: { id }, select: columns });
  });
}

export async function deleteUser(admin: CurrentUser, id: string) {
  rejectSelf(admin, id);
  await getDb()
    .$transaction(async (tx) => {
      const { role } = await removeUser(tx, id);
      await writeAudit(tx, { actorId: admin.id, action: "user.delete", entityId: id, label: roleLabel(role) });
    })
    .catch(explain);
}
