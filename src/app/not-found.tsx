import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { ButtonLink } from "@/components/ui/button-link";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="konten" className="shell flex-1 py-16 md:py-28">
        <h1 className="text-[clamp(2.200rem,6vw,4.500rem)] font-black">Halaman ini tidak ada</h1>
        <p className="mt-4 mb-8 max-w-[50ch] text-lg">Tautannya mungkin salah ketik, atau event-nya sudah ditarik.</p>
        <ButtonLink href="/events">Lihat semua event</ButtonLink>
      </main>
      <SiteFooter />
    </>
  );
}
