/** Batang terisi. Angkanya selalu tertulis di sebelahnya, jadi warna bukan satu-satunya penanda. */
export function Meter({ value, max, label }: { value: number; max: number; label: string }) {
  const percent = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuetext={`${value} dari ${max}, ${percent}%`}
      className="h-2 overflow-clip rounded-full bg-[color-mix(in_srgb,var(--accent)_18%,var(--surface))]"
    >
      <div className="fill-in h-full rounded-full bg-accent" style={{ width: `${percent}%` }} />
    </div>
  );
}
