const units = [
  ["day", 86_400_000],
  ["hour", 3_600_000],
  ["minute", 60_000],
] as const;
const format = new Intl.RelativeTimeFormat("id-ID", { numeric: "auto" });

export function relativeTime(date: Date, now: Date) {
  const difference = date.getTime() - now.getTime();
  for (const [unit, size] of units) {
    if (Math.abs(difference) >= size) return format.format(Math.round(difference / size), unit);
  }
  return "baru saja";
}
