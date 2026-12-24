import { ButtonLink } from "@/components/ui/button-link";

/** Tampil di dalam halaman event, jadi header dan footer sudah ada. */
export default function EventNotFound() {
  return (
    <div className="py-10 md:py-16">
      <h1 className="text-[clamp(2.200rem,6vw,4rem)] font-black">Event ini tidak ada</h1>
      <p className="mt-4 mb-8 max-w-[50ch] text-lg">Tautannya mungkin salah ketik, atau event-nya sudah ditarik.</p>
      <ButtonLink href="/events">Lihat semua event</ButtonLink>
    </div>
  );
}
