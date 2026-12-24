import { Suspense, type ReactNode } from "react";
import { DemoButton } from "@/components/account/demo-button";
import { requirePageUser } from "@/lib/session";
import { Sidebar } from "./nav";
import { Topbar } from "./topbar";

/** Kerangka halaman setelah login. Setiap halaman tetap memeriksa aksesnya sendiri. */
export function DashboardShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1">
      <Suspense fallback={<div className="hidden w-64 flex-none bg-plum lg:block" />}>
        <Navigation part="sidebar" />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col">
        <Suspense fallback={<div className="h-16 bg-yellow" />}>
          <Navigation part="topbar" />
        </Suspense>
        <Suspense>
          <DemoNotice />
        </Suspense>
        <main id="konten" className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-8 md:px-8 md:py-10">
          {children}
        </main>
      </div>
    </div>
  );
}

async function Navigation({ part }: { part: "sidebar" | "topbar" }) {
  const user = await requirePageUser();
  const isAdmin = user.role === "ADMIN";
  return part === "sidebar" ? <Sidebar isAdmin={isAdmin} /> : <Topbar user={{ name: user.name, email: user.email, isAdmin }} />;
}

async function DemoNotice() {
  const user = await requirePageUser();
  if (!user.isDemo) return null;
  const isAdmin = user.role === "ADMIN";
  return (
    <div data-brand className="flex flex-wrap items-center gap-x-5 gap-y-2 bg-pink px-4 py-3 text-stage md:px-8">
      <p className="mr-auto max-w-[70ch]">
        {isAdmin ? (
          <>
            <strong>Hanya lihat.</strong> Admin demo tidak bisa mengubah data, dan nama serta email pengguna disamarkan.
          </>
        ) : (
          <>
            <strong>Akun customer demo.</strong> Akun ini dihapus otomatis setelah 24 jam.
          </>
        )}
      </p>
      <DemoButton role={isAdmin ? "customer" : "admin"} size="small" />
    </div>
  );
}
