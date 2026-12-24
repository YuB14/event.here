import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { ticketEvent } from "@/features/events/queries";
import { safePath } from "@/lib/safe-path";
import { getPageUser } from "@/lib/session";
import { AuthForm } from "./auth-form";
import { DemoButton } from "./demo-button";

type AuthPageProps = {
  mode: "login" | "register";
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const copy = {
  login: { title: "Masuk", other: "Belum punya akun?", link: "Buat akun", href: "/register" },
  register: { title: "Buat akun", other: "Sudah punya akun?", link: "Masuk", href: "/login" },
};

export function AuthPage({ mode, searchParams }: AuthPageProps) {
  return (
    <>
      <SiteHeader />
      <main id="konten" className="shell flex-1 py-12 md:py-20">
        <div className="mx-auto max-w-[440px]">
          <h1 className="text-[clamp(2rem,4.6vw,3.25rem)]">{copy[mode].title}</h1>
          <Suspense fallback={<div className="min-h-[560px]" />}>
            <AuthContent mode={mode} searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

async function AuthContent({ mode, searchParams }: AuthPageProps) {
  const [{ next }, user] = await Promise.all([searchParams, getPageUser()]);
  const event = await ticketEvent(next);
  const path = safePath(next, "/");
  const target = event
    ? `/dashboard?event=${event.slug}`
    : /^\/(dashboard|admin)(\/|\?|$)/.test(path)
      ? path
      : undefined;
  if (user) redirect(target ?? (user.role === "ADMIN" ? "/admin" : "/dashboard"));

  const { other, link, href } = copy[mode];
  return (
    <>
      {event && (
        <p className="mt-3 text-lg">
          Event pilihanmu: <strong>{event.title}</strong>, {event.startLabel}.
        </p>
      )}
      <div className="mt-8">
        <AuthForm mode={mode} next={target ?? "/dashboard"} />
      </div>
      {mode === "login" && (
        <p className="mt-4 text-sm text-muted">
          Lupa password? Reset lewat email tidak tersedia di situs demo ini.
        </p>
      )}
      <p className="mt-6">
        {other}{" "}
        <Link
          href={typeof next === "string" ? `${href}?next=${encodeURIComponent(next)}` : href}
          className="font-semibold underline underline-offset-4"
        >
          {link}
        </Link>
      </p>
      <section aria-labelledby="demo-title" className="mt-10 border-t border-line pt-8">
        <h2 id="demo-title" className="text-xl">
          Coba tanpa mendaftar
        </h2>
        <p className="mt-2 mb-5 text-muted">
          Sekali klik langsung masuk. Admin demo hanya bisa melihat data.
        </p>
        <div className="grid gap-3">
          <DemoButton role="customer" next={event && target} />
          <DemoButton role="admin" />
        </div>
      </section>
    </>
  );
}
