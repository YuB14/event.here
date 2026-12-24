import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { FlatTicket } from "@/components/landing/flat-ticket";
import landing from "@/components/landing/landing.module.css";
import { TiltCard } from "@/components/landing/tilt-card";
import { DemoBar } from "@/components/site/demo-bar";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { getPublicEvent } from "@/features/events/queries";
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
      <DemoBar />
      <SiteHeader />
      <div className="grid flex-1 lg:grid-cols-2">
        <div
          data-brand
          aria-hidden="true"
          className="relative isolate hidden place-items-center overflow-clip bg-coral p-12 text-stage lg:grid"
        >
          <div>
            <div className={landing.beam} />
            <div className={landing.beam} />
          </div>
          <div className="w-full max-w-[460px]">
            <p className="mb-12 font-display text-[clamp(2.600rem,4.200vw,4rem)] leading-none font-black [font-stretch:118%]">
              Satu tiket, langsung masuk.
            </p>
            <div className="-rotate-6">
              <div className="floaty">
                <TiltCard>
                  <FlatTicket />
                </TiltCard>
              </div>
            </div>
          </div>
        </div>
        <main id="konten" className="shell py-12 md:py-16">
          <div className="mx-auto max-w-[440px]">
            <h1 className="text-[clamp(2rem,4.600vw,3.250rem)]">{copy[mode].title}</h1>
            <Suspense fallback={<div className="min-h-[560px]" />}>
              <AuthContent mode={mode} searchParams={searchParams} />
            </Suspense>
          </div>
        </main>
      </div>
      <SiteFooter />
    </>
  );
}

async function AuthContent({ mode, searchParams }: AuthPageProps) {
  const [{ next }, user] = await Promise.all([searchParams, getPageUser()]);
  const path = safePath(next, "/");
  const target = /^\/(dashboard|admin|events)(\/|\?|$)/.test(path) ? path : undefined;
  if (user) redirect(target ?? (user.role === "ADMIN" ? "/admin" : "/dashboard"));

  const slug = /^(?:\/dashboard)?\/events\/([^/?]+)$/.exec(path)?.[1];
  const event = slug && (await getPublicEvent(slug));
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
      {mode === "register" && (
        <p className="mt-4 text-sm text-muted">
          Nama dan email rekaan juga boleh. Baca{" "}
          <Link href="/privasi" className="underline underline-offset-4">
            catatan privasi
          </Link>
          .
        </p>
      )}
      {mode === "login" && (
        <p className="mt-4 text-sm text-muted">Lupa password? Reset lewat email tidak tersedia di situs demo ini.</p>
      )}
      <p className="mt-6">
        {other}{" "}
        <Link
          href={target ? `${href}?next=${encodeURIComponent(target)}` : href}
          className="font-semibold underline underline-offset-4"
        >
          {link}
        </Link>
      </p>
      <section aria-labelledby="demo-title" className="mt-10 border-t border-line pt-8">
        <h2 id="demo-title" className="text-xl">
          Coba tanpa mendaftar
        </h2>
        <p className="mt-2 mb-5 text-muted">Sekali klik langsung masuk. Admin demo hanya bisa melihat data.</p>
        <div className="grid gap-3">
          <DemoButton role="customer" next={event ? target : undefined} />
          <DemoButton role="admin" />
        </div>
      </section>
    </>
  );
}
