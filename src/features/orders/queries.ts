import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { eventPhase, formatPrice, ticketState } from "@/features/events/summary";
import { formatDate, formatFull, formatTime } from "@/features/events/time";
import { withoutOverdue } from "@/features/payments/overdue";
import { overdueBefore } from "@/features/payments/rules";
import { qrPayload } from "@/features/tickets/qr-payload";
import { getDb } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { paymentsReady } from "@/lib/midtrans";
import { MAX_PER_ORDER } from "./schema";
import { cancelProblem } from "./service";

// Semua query di sini menyertakan `userId` dari sesi. Data milik orang lain dijawab "tidak ditemukan".

const PAGE_SIZE = 12;

const eventColumns = {
  slug: true,
  title: true,
  coverImageUrl: true,
  coverImageAlt: true,
  venueType: true,
  venueName: true,
  address: true,
  city: true,
  startsAt: true,
  endsAt: true,
  timezone: true,
  status: true,
  cancelReason: true,
} satisfies Prisma.EventSelect;
type EventRow = Prisma.EventGetPayload<{ select: typeof eventColumns }>;

function describe(event: EventRow, now: Date) {
  const isOnline = event.venueType === "ONLINE";
  const { startsAt, endsAt, timezone } = event;
  return {
    slug: event.slug,
    title: event.title,
    image: event.coverImageUrl ?? "/events/kota.svg",
    imageAlt: event.coverImageAlt ?? "",
    dayLabel: formatDate(startsAt, timezone, { weekday: "short", day: "numeric", month: "short" }),
    timeLabel: formatTime(startsAt, timezone),
    startFull: formatFull(startsAt, timezone),
    endFull: formatFull(endsAt, timezone),
    place: isOnline ? "Online" : [event.venueName, event.city].filter(Boolean).join(", "),
    address: isOnline ? null : event.address,
    phase: eventPhase(event, now),
    isCancelled: event.status === "CANCELLED",
    cancelReason: event.cancelReason,
  };
}
export type OrderEvent = ReturnType<typeof describe>;

export type TicketStatus = "VALID" | "USED" | "ENDED" | "EVENT_CANCELLED" | "VOID";

function statusOf(ticket: { status: "ACTIVE" | "VOID"; checkedInAt: Date | null }, event: OrderEvent): TicketStatus {
  if (event.isCancelled) return "EVENT_CANCELLED";
  if (ticket.status === "VOID") return "VOID";
  if (ticket.checkedInAt) return "USED";
  return event.phase === "ENDED" ? "ENDED" : "VALID";
}

/** Tiket untuk halaman Tiketku: yang masih berlaku dan yang sudah lewat atau batal. */
export async function listMyTickets(userId: string) {
  const now = new Date();
  const rows = await getDb().ticket.findMany({
    where: { orderItem: { order: { userId } } },
    select: {
      code: true,
      attendeeName: true,
      status: true,
      checkedInAt: true,
      orderItem: { select: { ticketName: true } },
      event: { select: eventColumns },
    },
    orderBy: [{ event: { startsAt: "asc" } }, { id: "asc" }],
    take: 200,
  });
  const tickets = rows.map((row) => {
    const event = describe(row.event, now);
    return {
      code: row.code,
      attendeeName: row.attendeeName,
      ticketName: row.orderItem.ticketName,
      event,
      status: statusOf(row, event),
    };
  });
  const isCurrent = ({ status, event }: (typeof tickets)[number]) =>
    event.phase !== "ENDED" && (status === "VALID" || status === "USED");
  return { current: tickets.filter(isCurrent), past: tickets.filter((ticket) => !isCurrent(ticket)).reverse() };
}
export type MyTicket = Awaited<ReturnType<typeof listMyTickets>>["current"][number];

/** Satu tiket. QR dan tautan online hanya ada selama tiketnya masih berlaku. */
export async function getMyTicket(userId: string, code: string) {
  const row = await getDb().ticket.findFirst({
    where: { code, orderItem: { order: { userId } } },
    select: {
      id: true,
      code: true,
      qrVersion: true,
      attendeeName: true,
      status: true,
      checkedInAt: true,
      orderItem: { select: { ticketName: true, order: { select: { orderNumber: true } } } },
      event: { select: { ...eventColumns, onlineUrl: true } },
    },
  });
  if (!row) throw new AppError("NOT_FOUND", "Tiket tidak ditemukan.");
  const event = describe(row.event, new Date());
  const status = statusOf(row, event);
  const isUsable = status === "VALID" || status === "USED";
  return {
    code: row.code,
    attendeeName: row.attendeeName,
    ticketName: row.orderItem.ticketName,
    orderNumber: row.orderItem.order.orderNumber,
    event,
    status,
    usedLabel: row.checkedInAt && formatFull(row.checkedInAt, row.event.timezone),
    qr: isUsable ? qrPayload(row) : null,
    onlineUrl: isUsable && row.event.venueType === "ONLINE" ? row.event.onlineUrl : null,
  };
}

export async function listMyOrders(userId: string, page: number) {
  const where = { userId };
  const db = getDb();
  const now = new Date();
  const [rows, total] = await Promise.all([
    db.order.findMany({
      where,
      select: {
        orderNumber: true,
        status: true,
        totalAmount: true,
        createdAt: true,
        event: { select: eventColumns },
        items: { select: { quantity: true } },
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    db.order.count({ where }),
  ]);
  return {
    items: rows.map(({ createdAt, totalAmount, items, event, ...order }) => ({
      ...order,
      event: describe(event, now),
      total: formatPrice(totalAmount),
      quantity: items.reduce((sum, item) => sum + item.quantity, 0),
      createdLabel: formatDate(createdAt, event.timezone, { day: "numeric", month: "long", year: "numeric" }),
    })),
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

export async function getMyOrder(userId: string, orderNumber: string) {
  const row = await getDb().order.findFirst({
    where: { orderNumber, userId },
    select: {
      orderNumber: true,
      status: true,
      totalAmount: true,
      createdAt: true,
      expiresAt: true,
      payments: { select: { refund: { select: { reason: true, status: true } } } },
      event: { select: eventColumns },
      items: {
        select: {
          id: true,
          ticketName: true,
          unitPrice: true,
          quantity: true,
          tickets: {
            select: { code: true, attendeeName: true, status: true, checkedInAt: true },
            orderBy: { sequence: "asc" },
          },
        },
        orderBy: [{ unitPrice: "asc" }, { id: "asc" }],
      },
    },
  });
  if (!row) throw new AppError("NOT_FOUND", "Pesanan tidak ditemukan.");
  const now = new Date();
  const event = describe(row.event, now);
  const tickets = row.items.flatMap((item) => item.tickets.map((ticket) => ({ ...ticket, ticketName: item.ticketName })));
  return {
    orderNumber: row.orderNumber,
    status: row.status,
    total: formatPrice(row.totalAmount),
    createdLabel: formatFull(row.createdAt, row.event.timezone),
    /** Hanya saat menunggu pembayaran. */
    unpaid:
      row.status === "PENDING_PAYMENT" && row.expiresAt
        ? { deadline: row.expiresAt.getTime(), deadlineLabel: formatTime(row.expiresAt, row.event.timezone), now: now.getTime() }
        : null,
    refundReason: row.payments.find(({ refund }) => refund)?.refund?.reason ?? null,
    event,
    items: row.items.map(({ id, ticketName, unitPrice, quantity }) => ({
      id,
      ticketName,
      quantity,
      subtotal: formatPrice(unitPrice * quantity),
    })),
    tickets: tickets.map((ticket) => ({
      code: ticket.code,
      attendeeName: ticket.attendeeName,
      ticketName: ticket.ticketName,
      event,
      status: statusOf(ticket, event),
    })) satisfies MyTicket[],
    cancelProblem: cancelProblem({ ...row, hasCheckedIn: tickets.some((ticket) => ticket.checkedInAt) }, now),
  };
}

/** Isi formulir pendaftaran. Tidak lewat cache, agar sisa tiketnya terbaru. */
export async function getOrderForm(userId: string, slug: string) {
  const now = new Date();
  const found = await getDb().event.findFirst({
    where: { slug, status: "PUBLISHED" },
    select: {
      ...eventColumns,
      id: true,
      ticketTypes: { where: { isActive: true }, orderBy: [{ price: "asc" }, { id: "asc" }] },
    },
  });
  if (!found) return null;
  const [event] = await withoutOverdue([found], now);
  const owned = await getDb().orderItem.groupBy({
    by: ["ticketTypeId"],
    where: {
      order: {
        userId,
        eventId: event.id,
        OR: [{ status: "CONFIRMED" }, { status: "PENDING_PAYMENT", expiresAt: { gte: overdueBefore(now) } }],
      },
    },
    _sum: { quantity: true },
  });
  const tickets = event.ticketTypes.map((ticket) => {
    const left = ticket.quota - ticket.reservedCount;
    const allowance = ticket.maxPerUser - (owned.find((item) => item.ticketTypeId === ticket.id)?._sum.quantity ?? 0);
    const state = ticketState(ticket, now);
    const problem =
      state === "SOLD_OUT"
        ? "Habis"
        : state === "NOT_OPEN"
          ? `Dibuka ${formatFull(ticket.salesStartAt, event.timezone)}`
          : state === "CLOSED"
            ? "Penjualan ditutup"
            : ticket.price > 0 && !paymentsReady()
              ? "Segera hadir"
              : allowance <= 0
                ? `Kamu sudah mencapai batas ${ticket.maxPerUser} tiket`
                : null;
    return {
      id: ticket.id,
      name: ticket.name,
      description: ticket.description,
      price: ticket.price,
      priceLabel: formatPrice(ticket.price),
      note: problem ?? `Tersisa ${left}. Maksimal ${Math.min(allowance, MAX_PER_ORDER)} untukmu.`,
      max: problem || event.endsAt <= now ? 0 : Math.min(left, allowance, MAX_PER_ORDER),
    };
  });
  return { eventId: event.id, event: describe(event, now), tickets };
}
