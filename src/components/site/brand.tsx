/** Lambang: tiket berlubang di kedua sisi yang ujungnya menjadi pin peta. Sama dengan `src/app/icon.svg`. */
export function BrandMark({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={`flex-none ${className}`}>
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M9 1.500h14a4 4 0 0 1 4 4v4a2.750 2.750 0 0 0 0 5.500v3.200a4 4 0 0 1-1 2.650l-7.750 8.750a3 3 0 0 1-4.500 0L6 20.850a4 4 0 0 1-1-2.650V15a2.750 2.750 0 0 0 0-5.500v-4a4 4 0 0 1 4-4zM16 7.750a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9z"
      />
    </svg>
  );
}

export function Brand({ markClass = "text-coral" }: { markClass?: string }) {
  return (
    <span className="inline-flex items-center gap-2 font-display leading-none font-black whitespace-nowrap [font-stretch:120%]">
      <BrandMark className={`size-7 ${markClass}`} />
      Event Here
    </span>
  );
}
