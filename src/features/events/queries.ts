import "server-only";
import { cacheLife, cacheTag, io } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import { withoutOverdue } from "@/features/payments/overdue";
import { getDb } from "@/lib/db";
import { paymentsReady } from "@/lib/midtrans";
import { containsText } from "@/lib/search";
import { EVENTS_TAG } from "./cache";
import type { PublicFilter } from "./schema";
import { eventPhase, formatPrice, summarizeEvent, ticketState } from "./summary";
import { formatFull, fromLocalInput } from "./time";

const PAGE_SIZE = 12;

const cardColumns = {
  slug: true,
  title: true,
  coverImageUrl: true,
  coverImageAlt: true,
  city: true,
  venueName: true,
  venueType: true,
  startsAt: true,
  endsAt: true,
  timezone: true,
  category: { select: { name: true } },
  ticketTypes: true,
} satisfies Prisma.EventSelect;

const visible = (now: Date) => ({ status: "PUBLISHED", endsAt: { gt: now } }) satisfies Prisma.EventWhereInput;

/** Event yang sedang berlangsung dan akan datang, terdekat lebih dulu. */
export async function getPublicEvents() {
  "use cache";
  cacheLife("minutes");
  cacheTag(EVENTS_TAG);

  const now = new Date();
  const rows = await getDb().event.findMany({
    where: visible(now),
    select: cardColumns,
    orderBy: [{ startsAt: "asc" }, { slug: "asc" }],
    take: 48,
  });
  const events = (await withoutOverdue(rows, now)).map((row) => summarizeEvent(row, now, paymentsReady()));
  return {
    live: events.filter((event) => event.isLive),
    upcoming: events.filter((event) => !event.isLive),
  };
}

export async function searchEvents({ q, category, city, from, to, price, page }: PublicFilter) {
  await io();
  const now = new Date();
  const contains = containsText(q);
  const ticket: Prisma.TicketTypeWhereInput = { isActive: true, price: price === "free" ? 0 : { gt: 0 } };
  const where: Prisma.EventWhereInput = {
    AND: [
      visible(now),
      q ? { OR: [{ title: contains }, { venueName: contains }, { city: contains }] } : {},
      category ? { category: { slug: category } } : {},
      city === "online" ? { venueType: "ONLINE" } : city ? { venueType: "OFFLINE", city } : {},
      // Event yang jadwalnya bersinggungan dengan rentang tanggal, menurut WIB.
      from ? { endsAt: { gt: fromLocalInput(`${from}T00:00`, "Asia/Jakarta") } } : {},
      to ? { startsAt: { lte: fromLocalInput(`${to}T23:59`, "Asia/Jakarta") } } : {},
      price ? { ticketTypes: { some: ticket } } : {},
    ],
  };
  const db = getDb();
  const [rows, total] = await Promise.all([
    db.event.findMany({
      where,
      select: cardColumns,
      orderBy: [{ startsAt: "asc" }, { slug: "asc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    db.event.count({ where }),
  ]);
  return {
    items: (await withoutOverdue(rows, now)).map((row) => summarizeEvent(row, now, paymentsReady())),
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

/** Pilihan filter yang benar-benar punya event. */
export async function getFilterOptions() {
  "use cache";
  cacheLife("minutes");
  cacheTag(EVENTS_TAG);

  const where = visible(new Date());
  const db = getDb();
  const [categories, cities] = await Promise.all([
    db.category.findMany({ where: { events: { some: where } }, select: { name: true, slug: true }, orderBy: { name: "asc" } }),
    db.event.findMany({
      where: { ...where, venueType: "OFFLINE", city: { not: null } },
      select: { city: true },
      distinct: ["city"],
      orderBy: { city: "asc" },
    }),
  ]);
  return { categories, cities: cities.flatMap(({ city }) => city ?? []) };
}

const detailColumns = {
  ...cardColumns,
  summary: true,
  description: true,
  address: true,
  status: true,
  cancelReason: true,
  isSample: true,
} satisfies Prisma.EventSelect;

type DetailRow = Prisma.EventGetPayload<{ select: typeof detailColumns }>;

/** Bentuk data halaman detail. `onlineUrl` sengaja tidak ada: hanya untuk pemilik tiket. */
async function describeEvent(row: DetailRow) {
  const now = new Date();
  const [event] = await withoutOverdue([row], now);
  const canPay = paymentsReady();
  const tickets = event.ticketTypes
    .filter((ticket) => ticket.isActive)
    .sort((a, b) => a.price - b.price)
    .map((ticket) => ({
      id: ticket.id,
      name: ticket.name,
      description: ticket.description,
      isPaid: ticket.price > 0,
      isComingSoon: ticket.price > 0 && !canPay,
      priceLabel: formatPrice(ticket.price),
      state: ticketState(ticket, now),
      remaining: ticket.quota - ticket.reservedCount,
      opensLabel: formatFull(ticket.salesStartAt, event.timezone),
    }));
  return {
    ...summarizeEvent(event, now, canPay),
    summary: event.summary,
    description: event.description,
    address: event.address,
    startFull: formatFull(event.startsAt, event.timezone),
    endFull: formatFull(event.endsAt, event.timezone),
    phase: eventPhase(event, now),
    isCancelled: event.status === "CANCELLED",
    cancelReason: event.cancelReason,
    isSample: event.isSample,
    tickets,
  };
}
export type EventDetail = Awaited<ReturnType<typeof describeEvent>>;

/** Draf tidak pernah tampil. Event batal tetap bisa dibuka jika pernah terbit. */
export async function getPublicEvent(slug: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(EVENTS_TAG);

  const event = await getDb().event.findFirst({
    where: { slug, OR: [{ status: "PUBLISHED" }, { status: "CANCELLED", publishedAt: { not: null } }] },
    select: detailColumns,
  });
  return event && describeEvent(event);
}

/** Pratinjau untuk admin: draf ikut tampil dan tidak disimpan di cache. */
export async function getEventPreview(id: string) {
  const event = await getDb().event.findUnique({ where: { id }, select: detailColumns });
  return event && describeEvent(event);
}
