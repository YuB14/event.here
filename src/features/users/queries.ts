import "server-only";
import { getDb } from "@/lib/db";
import { AppError } from "@/lib/errors";
import type { CurrentUser } from "@/lib/session";
import { maskEmail, maskName } from "./mask";
import type { UserFilter } from "./schema";

const PAGE_SIZE = 25;
const columns = { id: true, name: true, email: true, role: true, isDemo: true, createdAt: true } as const;

type Viewer = Pick<CurrentUser, "id" | "isDemo">;
type Row = { id: string; name: string; email: string };

function forViewer<T extends Row>(viewer: Viewer, row: T): T {
  if (!viewer.isDemo || row.id === viewer.id) return row;
  return { ...row, name: maskName(row.name), email: maskEmail(row.email) };
}

export async function listUsers(viewer: Viewer, { q, role, page }: UserFilter) {
  // Hasil pencarian bisa mengungkap data yang disamarkan, jadi dimatikan untuk demo.
  const search = viewer.isDemo ? "" : q;
  const where = {
    role,
    ...(search && {
      OR: [
        { name: { contains: search, mode: "insensitive" as const } },
        { email: { contains: search, mode: "insensitive" as const } },
      ],
    }),
  };
  const db = getDb();
  const [items, total] = await Promise.all([
    db.user.findMany({
      where,
      select: columns,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    db.user.count({ where }),
  ]);
  return {
    items: items.map((item) => forViewer(viewer, item)),
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

export async function getUser(viewer: Viewer, id: string) {
  const user = await getDb().user.findUnique({ where: { id }, select: columns });
  if (!user) throw new AppError("NOT_FOUND", "Pengguna tidak ditemukan.");
  return forViewer(viewer, user);
}

export async function countUsers() {
  const groups = await getDb().user.groupBy({ by: ["role", "isDemo"], _count: true });
  const count = (match: (group: (typeof groups)[number]) => boolean) =>
    groups.filter(match).reduce((sum, group) => sum + group._count, 0);
  return {
    customers: count((group) => group.role === "CUSTOMER" && !group.isDemo),
    admins: count((group) => group.role === "ADMIN" && !group.isDemo),
    demo: count((group) => group.isDemo),
  };
}
