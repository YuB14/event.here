import Link from "next/link";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Brand } from "./brand";

export function SiteFooter() {
  return (
    <footer
      data-brand
      className="mt-auto border-t border-white/20 bg-stage text-[#d9c9d5]"
    >
      <div className="shell flex flex-wrap items-center gap-x-7 gap-y-1 py-6 text-[15px]">
        <span className="mr-auto flex min-h-11 items-center text-white">
          <Brand />
        </span>
        <Link href="/events" className="py-3 text-white underline">
          Event
        </Link>
        <Link href="/#cara-kerja" className="py-3 text-white underline">
          Cara kerja
        </Link>
        <Link href="/login" className="py-3 text-white underline">
          Masuk
        </Link>
        <Link href="/privasi" className="py-3 text-white underline">
          Privasi
        </Link>
        <ThemeToggle className="text-white hover:bg-white/10" />
      </div>
    </footer>
  );
}
