/** Zona waktu Indonesia. Tidak ada yang memakai waktu musim panas, jadi selisihnya tetap. */
export const zones = {
  "Asia/Jakarta": { label: "WIB", offset: 7 },
  "Asia/Makassar": { label: "WITA", offset: 8 },
  "Asia/Jayapura": { label: "WIT", offset: 9 },
} as const;

export type Zone = keyof typeof zones;
export const zoneNames = Object.keys(zones) as [Zone, ...Zone[]];

export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;

const zoneOf = (timezone: string) => zones[timezone as Zone] ?? zones["Asia/Jakarta"];

/** Isi `<input type="datetime-local">` menurut zona event menjadi waktu UTC. */
export function fromLocalInput(value: string, timezone: string) {
  return new Date(Date.parse(`${value}:00Z`) - zoneOf(timezone).offset * HOUR);
}

export function toLocalInput(date: Date, timezone: string) {
  return new Date(date.getTime() + zoneOf(timezone).offset * HOUR).toISOString().slice(0, 16);
}

/** Pukul `hour` menurut zona event, `days` hari dari hari ini di zona itu. */
export function daysFromToday(now: Date, days: number, hour: number, timezone: string) {
  const { offset } = zoneOf(timezone);
  const local = new Date(now.getTime() + offset * HOUR);
  return new Date(
    Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + days, hour - offset),
  );
}

export function formatDate(date: Date, timezone: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("id-ID", { timeZone: timezone, ...options }).format(date);
}

export function formatTime(date: Date, timezone: string) {
  return `${formatDate(date, timezone, { hour: "2-digit", minute: "2-digit" })} ${zoneOf(timezone).label}`;
}

/** Contoh: "Sabtu, 14 Maret 2027, 19.00 WIB". */
export function formatFull(date: Date, timezone: string) {
  const day = formatDate(date, timezone, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  return `${day}, ${formatTime(date, timezone)}`;
}
