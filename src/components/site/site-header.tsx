import Link from "next/link";
import { Suspense } from "react";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { ButtonLink } from "@/components/ui/button-link";
import { getPageUser } from "@/lib/session";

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
          href="/events"
          className="hidden min-h-11 items-center rounded-lg px-3 hover:bg-sunken sm:flex"
        >
          Event
        </Link>
        <ThemeToggle className="max-sm:hidden" />
        <Suspense fallback={<GuestLinks />}>
          <AccountLinks />
        </Suspense>
      </div>
    </header>
  );
}

async function AccountLinks() {
  const user = await getPageUser();
  if (!user) return <GuestLinks />;
  return (
    <ButtonLink href={user.role === "ADMIN" ? "/admin" : "/dashboard"} size="small">
      Dashboard
    </ButtonLink>
  );
}

function GuestLinks() {
  return (
    <>
      <Link href="/login" className="flex min-h-11 items-center rounded-lg px-3 hover:bg-sunken">
        Masuk
      </Link>
      <ButtonLink href="/register" size="small">
        Daftar
      </ButtonLink>
    </>
  );
}
