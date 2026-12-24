import { formatDate, formatTime } from "./time";

type TicketFacts = {
  price: number;
  quota: number;
  reservedCount: number;
  salesStartAt: Date;
  salesEndAt: Date;
  isActive: boolean;
};

export type TicketState = "AVAILABLE" | "SOLD_OUT" | "NOT_OPEN" | "CLOSED";

export function ticketState(ticket: TicketFacts, now: Date): TicketState {
  if (!ticket.isActive || ticket.salesEndAt <= now) return "CLOSED";
  if (ticket.salesStartAt > now) return "NOT_OPEN";
  return ticket.reservedCount >= ticket.quota ? "SOLD_OUT" : "AVAILABLE";
}

export const formatPrice = (price: number) =>
  price === 0 ? "Gratis" : `Rp${price.toLocaleString("id-ID")}`;

function priceLabel(tickets: TicketFacts[], now: Date) {
  const states = tickets.map((ticket) => ticketState(ticket, now));
  // Jenis tiket yang tidak bisa diambil tidak ikut menentukan harga terendah.
  const prices = tickets.filter((_, index) => states[index] === "AVAILABLE").map((ticket) => ticket.price);
  if (prices.length) {
    const lowest = Math.min(...prices);
    return lowest === 0 ? "Gratis" : `Mulai ${formatPrice(lowest)}`;
  }
  if (states.includes("NOT_OPEN")) return "Segera dibuka";
  return states.includes("SOLD_OUT") ? "Habis" : "Ditutup";
}

export type EventPhase = "UPCOMING" | "LIVE" | "ENDED";

export function eventPhase({ startsAt, endsAt }: { startsAt: Date; endsAt: Date }, now: Date): EventPhase {
  if (now < startsAt) return "UPCOMING";
  return now < endsAt ? "LIVE" : "ENDED";
}

type EventFacts = {
  slug: string;
  title: string;
  coverImageUrl: string | null;
  coverImageAlt: string | null;
  category: { name: string };
  city: string | null;
  venueName: string | null;
  venueType: "OFFLINE" | "ONLINE";
  startsAt: Date;
  endsAt: Date;
  timezone: string;
  ticketTypes: TicketFacts[];
};

/**
 * Data kartu event. Semua teks waktu diformat di server agar sama di setiap perangkat.
 * `canPay`: pembayaran sudah diatur, jadi tiket berbayar bisa dibeli.
 */
export function summarizeEvent(event: EventFacts, now: Date, canPay: boolean) {
  const { startsAt, endsAt, timezone, ticketTypes } = event;
  const isOnline = event.venueType === "ONLINE";
  const day = { weekday: "short", day: "numeric", month: "short" } as const;
  const available = ticketTypes.filter((ticket) => ticketState(ticket, now) === "AVAILABLE");
  return {
    slug: event.slug,
    title: event.title,
    image: event.coverImageUrl ?? "/events/kota.svg",
    imageAlt: event.coverImageAlt ?? "",
    category: event.category.name,
    city: isOnline ? "Online" : (event.city ?? ""),
    venue: isOnline ? "Tautan untuk pemilik tiket" : (event.venueName ?? ""),
    isLive: eventPhase(event, now) === "LIVE",
    startsAt: startsAt.toISOString(),
    startDay: formatDate(startsAt, timezone, { day: "numeric" }),
    startMonth: formatDate(startsAt, timezone, { month: "short" }),
    startLabel: `${formatDate(startsAt, timezone, day)}, ${formatTime(startsAt, timezone)}`,
    endLabel: formatDate(endsAt, timezone, day),
    priceLabel: priceLabel(ticketTypes, now),
    remaining: available.reduce((sum, ticket) => sum + ticket.quota - ticket.reservedCount, 0),
    /** Hanya ada tiket berbayar, dan pembayaran belum diatur. */
    isComingSoon: !canPay && available.length > 0 && available.every((ticket) => ticket.price > 0),
  };
}

export type EventSummary = ReturnType<typeof summarizeEvent>;
