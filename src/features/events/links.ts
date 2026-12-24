/** Mengambil tiket perlu login. Setelah masuk, pengguna kembali ke event ini. */
export function ticketLoginHref(slug: string) {
  return `/login?next=${encodeURIComponent(`/events/${slug}`)}`;
}
