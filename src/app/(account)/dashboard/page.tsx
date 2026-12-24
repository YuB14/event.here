import type { Metadata } from "next";
import { PageTitle } from "@/components/dashboard/page-title";
import { EventCard } from "@/components/events/event-card";
import { FlatTicket } from "@/components/landing/flat-ticket";
import { TiltCard } from "@/components/landing/tilt-card";
import { ButtonLink } from "@/components/ui/button-link";
import { getPublicEvents } from "@/features/events/queries";
import { requirePageUser } from "@/lib/session";

export const metadata: Metadata = { title: "Tiketku", robots: { index: false } };

export default async function DashboardPage() {
  const user = await requirePageUser();
  const { upcoming } = await getPublicEvents();

  return (
    <>
      <PageTitle title={`Halo, ${user.name}`} />
      <section
        data-brand
        aria-labelledby="tickets-title"
        className="grid items-center gap-8 overflow-clip rounded-cover bg-plum p-6 text-cream md:grid-cols-2 md:p-10"
      >
        <div>
          <h2 id="tickets-title" className="text-[clamp(1.600rem,3vw,2.200rem)]">
            Belum ada tiket
          </h2>
          <p className="mt-3 mb-6 max-w-[46ch]">
            Pemesanan masih dibangun. Setelah siap, tiketmu beserta QR untuk masuk tampil di sini.
          </p>
          <ButtonLink href="/dashboard/events" variant="yellow">
            Cari event
          </ButtonLink>
        </div>
        <div className="floaty mx-auto w-full max-w-[400px]">
          <TiltCard>
            <FlatTicket />
          </TiltCard>
        </div>
      </section>

      {upcoming.length > 0 && (
        <section aria-labelledby="next-title" className="mt-12">
          <h2 id="next-title" className="mb-5 text-2xl">
            Sebentar lagi
          </h2>
          <ul className="stagger grid gap-x-5 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
            {upcoming.slice(0, 3).map((event) => (
              <li key={event.slug}>
                <EventCard event={event} base="/dashboard/events" />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
