import { Suspense, type ReactNode } from "react";
import { DemoButton } from "@/components/account/demo-button";
import { requirePageUser } from "@/lib/session";
import { DashboardNav } from "./nav";

/** Kerangka halaman setelah login. Setiap halaman tetap memeriksa aksesnya sendiri. */
export function DashboardShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      <Suspense fallback={<div className="h-15 bg-stage lg:h-auto lg:w-62" />}>
        <Navigation />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col">
        <Suspense>
          <DemoNotice />
        </Suspense>
        <main id="konten" className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-8 md:px-8 md:py-10">
          <Suspense fallback={<LoadingPage />}>{children}</Suspense>
        </main>
      </div>
    </div>
  );
}

function LoadingPage() {
  return (
    <div role="status">
      <span className="sr-only">Memuat…</span>
      <div className="skeleton h-12 w-60" />
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        <div className="skeleton h-56" />
        <div className="skeleton h-56" />
      </div>
      <div className="skeleton mt-5 h-72" />
    </div>
  );
}

async function Navigation() {
  const user = await requirePageUser();
  return <DashboardNav user={{ name: user.name, isAdmin: user.role === "ADMIN" }} />;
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
