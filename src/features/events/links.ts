export const eventHref = (slug: string) => `/events/${slug}`;

/** Mengambil tiket perlu login. Setelah masuk, pengguna kembali ke event ini. */
export const ticketLoginHref = (slug: string) => `/login?next=${encodeURIComponent(eventHref(slug))}`;
