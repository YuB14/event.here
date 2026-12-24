import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import type { CurrentUser } from "@/lib/session";
import { DemoButton } from "./demo-button";
import { SignOutButton } from "./sign-out-button";

const adminLinks = [
  { href: "/admin", label: "Ringkasan" },
  { href: "/admin/users", label: "Pengguna" },
];

type AccountShellProps = { getUser: () => Promise<CurrentUser>; children: ReactNode };

/** Kerangka halaman setelah login. Setiap halaman tetap memeriksa aksesnya sendiri. */
export function AccountShell({ getUser, children }: AccountShellProps) {
  return (
    <>
      <header className="border-b border-line">
        <div className="shell flex flex-wrap items-center gap-x-1 py-2">
          <Link href="/" className="mr-auto py-2.5 font-display font-black [font-stretch:120%]">
            Event Platform
          </Link>
          <Suspense>
            <AccountNav getUser={getUser} />
          </Suspense>
        </div>
      </header>
      <main id="konten" className="shell flex-1 py-10 md:py-14">
        <Suspense fallback={<p role="status">Memuat…</p>}>{children}</Suspense>
      </main>
    </>
  );
}

async function AccountNav({ getUser }: Pick<AccountShellProps, "getUser">) {
  const user = await getUser();
  const isAdmin = user.role === "ADMIN";
  const links = [...(isAdmin ? adminLinks : []), { href: "/dashboard", label: "Akun saya" }];
  return (
    <>
      <nav aria-label="Dashboard" className="-ml-2 flex flex-wrap items-center sm:ml-0">
        {links.map(({ href, label }) => (
          <Link key={href} href={href} className="flex min-h-11 items-center rounded-lg px-2 sm:px-3 hover:bg-sunken">
            {label}
          </Link>
        ))}
        <SignOutButton />
      </nav>
      {user.isDemo && (
        <div className="mt-2 mb-1 flex w-full flex-wrap items-center gap-x-4 gap-y-2 rounded-control bg-sunken px-4 py-3">
          <p className="mr-auto">
            {isAdmin
              ? "Kamu memakai admin demo: semua bisa dilihat, data pribadi disamarkan, dan tidak ada yang bisa diubah."
              : "Kamu memakai akun customer demo."}
          </p>
          <DemoButton role={isAdmin ? "customer" : "admin"} size="small" />
        </div>
      )}
    </>
  );
}
