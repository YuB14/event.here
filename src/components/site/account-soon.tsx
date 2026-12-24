import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { ButtonLink } from "@/components/ui/button-link";
import type { ReactNode } from "react";

/** Halaman sementara sampai login dan pendaftaran akun dibuat di M1. */
export function AccountSoon({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main id="konten" className="shell flex-1 py-14 md:py-24">
        <h1 className="text-[clamp(2rem,4.6vw,3.25rem)]">{title}</h1>
        <p className="mt-4 max-w-[60ch] text-lg">
          Fitur akun sedang dibangun, jadi tiket belum bisa diambil.
        </p>
        {children}
        <ButtonLink href="/#akan-datang" className="mt-8">
          Lihat event lain
        </ButtonLink>
      </main>
      <SiteFooter />
    </>
  );
}
