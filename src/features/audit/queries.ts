import "server-only";
import { z } from "zod";
import { getDb } from "@/lib/db";
import type { CurrentUser } from "@/lib/session";
import { maskName } from "@/features/users/mask";
import { auditActions, type AuditAction } from "./log";

const PAGE_SIZE = 25;
const metadataSchema = z.object({ label: z.string(), reason: z.string().optional() }).catch({ label: "" });

export async function listAudit(viewer: Pick<CurrentUser, "id" | "isDemo">, page = 1, take = PAGE_SIZE) {
  const db = getDb();
  const [logs, total] = await Promise.all([
    db.auditLog.findMany({ orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: (page - 1) * take, take }),
    db.auditLog.count(),
  ]);
  const actors = await db.user.findMany({
    where: { id: { in: logs.map((log) => log.actorId) } },
    select: { id: true, name: true },
  });
  const names = new Map(actors.map(({ id, name }) => [id, viewer.isDemo && id !== viewer.id ? maskName(name) : name]));
  return {
    items: logs.map((log) => {
      const { label, reason } = metadataSchema.parse(log.metadata);
      return {
        id: log.id,
        actor: names.get(log.actorId) ?? "Akun terhapus",
        action: log.action,
        text: auditActions[log.action as AuditAction] ?? log.action,
        label,
        reason: viewer.isDemo ? undefined : reason,
        createdAt: log.createdAt,
      };
    }),
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / take)),
  };
}
