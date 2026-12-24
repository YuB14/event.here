/** Event punya dua tempat: halaman publik, dan di dalam dashboard untuk yang sudah login. */
export type EventsPath = "/events" | "/dashboard/events";

export const eventHref = (slug: string, base: EventsPath = "/events") => `${base}/${slug}`;

/** Mengambil tiket perlu login. Setelah masuk, event ini terbuka di dashboard. */
export const ticketLoginHref = (slug: string) => `/login?next=${encodeURIComponent(eventHref(slug, "/dashboard/events"))}`;
