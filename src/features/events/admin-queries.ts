import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { getDb } from "@/lib/db";
import { containsText } from "@/lib/search";
import { AppError } from "@/lib/errors";
import { parseId } from "@/lib/ids";
import type { AdminFilter } from "./schema";

const PAGE_SIZE = 25;

function fill(tickets: { quota: number; reservedCount: number }[]) {
  return {
    reserved: tickets.reduce((sum, ticket) => sum + ticket.reservedCount, 0),
    quota: tickets.reduce((sum, ticket) => sum + ticket.quota, 0),
  };
}

export async function listAdminEvents({ q, status, page }: AdminFilter) {
  const contains = containsText(q);
  const where: Prisma.EventWhereInput = {
    status,
    ...(q && { OR: [{ title: contains }, { city: contains }, { venueName: contains }] }),
  };
  const db = getDb();
  const [rows, total] = await Promise.all([
    db.event.findMany({
      where,
      select: {
        id: true,
        slug: true,
        title: true,
        status: true,
        coverImageUrl: true,
        venueType: true,
        city: true,
        startsAt: true,
        endsAt: true,
        timezone: true,
        isSample: true,
        category: { select: { name: true } },
        ticketTypes: { select: { quota: true, reservedCount: true } },
      },
      orderBy: [{ startsAt: "asc" }, { id: "asc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    db.event.count({ where }),
  ]);
  return {
    items: rows.map(({ ticketTypes, ...event }) => ({ ...event, ...fill(ticketTypes) })),
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

export async function getAdminEvent(id: string) {
  const event = await getDb().event.findUnique({
    where: { id: parseId(id) },
    include: {
      category: { select: { id: true, name: true } },
      ticketTypes: { orderBy: [{ price: "asc" }, { id: "asc" }], include: { _count: { select: { orderItems: true } } } },
      _count: { select: { orders: true } },
    },
  });
  if (!event) throw new AppError("NOT_FOUND", "Event tidak ditemukan.");
  return { ...event, ...fill(event.ticketTypes) };
}

export function listCategories() {
  return getDb().category.findMany({
    select: { id: true, name: true, slug: true, _count: { select: { events: true } } },
    orderBy: { name: "asc" },
  });
}

/** Angka dan daftar untuk halaman ringkasan admin. */
export async function getOverview() {
  const now = new Date();
  const db = getDb();
  const [active, drafts] = await Promise.all([
    db.event.findMany({
      where: { status: "PUBLISHED", endsAt: { gt: now } },
      select: {
        id: true,
        title: true,
        coverImageUrl: true,
        city: true,
        venueType: true,
        startsAt: true,
        endsAt: true,
        timezone: true,
        ticketTypes: { select: { quota: true, reservedCount: true, price: true } },
      },
      orderBy: [{ startsAt: "asc" }, { id: "asc" }],
    }),
    db.event.count({ where: { status: "DRAFT" } }),
  ]);
  const events = active.map(({ ticketTypes, ...event }) => ({ ...event, ...fill(ticketTypes) }));
  return {
    live: events.filter((event) => event.startsAt <= now),
    upcoming: events.filter((event) => event.startsAt > now),
    fullest: events
      .filter((event) => event.quota > 0)
      .sort((a, b) => b.reserved / b.quota - a.reserved / a.quota)
      .slice(0, 6),
    ...fill(active.flatMap((event) => event.ticketTypes)),
    drafts,
  };
}
