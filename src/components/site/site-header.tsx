import Link from "next/link";
import { ButtonLink } from "@/components/ui/button-link";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-bg">
      <div className="shell flex items-center gap-1 py-2">
        <Link
          href="/"
          className="mr-auto py-2.5 font-display text-[15px] whitespace-nowrap font-black [font-stretch:120%] sm:text-lg"
        >
          Event Platform
        </Link>
        <Link
          href="/#akan-datang"
          className="hidden min-h-11 items-center rounded-lg px-3 hover:bg-sunken sm:flex"
        >
          Event
        </Link>
        <Link
          href="/login"
          className="flex min-h-11 items-center rounded-lg px-3 hover:bg-sunken"
        >
          Masuk
        </Link>
        <ButtonLink href="/register" size="small">
          Daftar
        </ButtonLink>
      </div>
    </header>
  );
}
