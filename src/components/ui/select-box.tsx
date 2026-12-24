import type { ComponentProps } from "react";
import { Icon } from "./icon";

/** `<select>` bawaan browser dengan tanda panah sendiri, yang berputar saat daftarnya terbuka. */
export function SelectBox({ className = "", ...props }: ComponentProps<"select">) {
  return (
    <span className="relative grid min-w-0">
      <select {...props} className={`${className} peer cursor-pointer appearance-none truncate pr-12 disabled:cursor-not-allowed`} />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-2.5 grid size-7 -translate-y-1/2 place-items-center rounded-lg bg-current/10 transition-[rotate] duration-200 peer-open:rotate-180 peer-disabled:opacity-50 motion-reduce:transition-none"
      >
        <Icon name="chevron" className="size-4.5" />
      </span>
    </span>
  );
}
