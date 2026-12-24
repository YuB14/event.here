/** Hanya path di situs ini yang boleh jadi tujuan setelah login, bukan situs lain. */
export function safePath(value: unknown, fallback: string) {
  if (typeof value !== "string" || !value.startsWith("/")) return fallback;
  const base = "http://internal.invalid";
  if (!URL.canParse(value, base)) return fallback;
  const url = new URL(value, base);
  return url.origin === base ? `${url.pathname}${url.search}` : fallback;
}
