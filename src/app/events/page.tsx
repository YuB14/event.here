import type { Metadata } from "next";
import { Suspense } from "react";
import { Pager } from "@/components/dashboard/pager";
import { EventCard } from "@/components/events/event-card";
import { EventFilters } from "@/components/events/event-filters";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { ButtonLink } from "@/components/ui/button-link";
import { getFilterOptions, searchEvents } from "@/features/events/queries";
import { publicFilterSchema } from "@/features/events/schema";

export const metadata: Metadata = {
  title: "Semua event",
  description: "Cari event berdasarkan nama, kategori, kota, tanggal, dan harga.",
};

export default function EventsPage({ searchParams }: PageProps<"/events">) {
  return (
    <>
      <SiteHeader />
      <main id="konten" className="flex-1 pb-20">
        <Suspense fallback={<Loading />}>
          <Results searchParams={searchParams} />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}

async function Results({ searchParams }: Pick<PageProps<"/events">, "searchParams">) {
  const filter = publicFilterSchema.parse(await searchParams);
  const [{ items, total, page, pageCount }, options] = await Promise.all([searchEvents(filter), getFilterOptions()]);

  return (
    <EventFilters filter={filter} options={options}>
      <p role="status" className="mb-5 text-muted">
        {total} event
      </p>
      {items.length === 0 ? (
        <div className="py-8">
          <h2 className="text-2xl">Tidak ada event yang cocok</h2>
          <p className="mt-2 mb-6">Coba kata lain, atau hapus semua filter.</p>
          <ButtonLink href="/events">Hapus filter</ButtonLink>
        </div>
      ) : (
        <ul key={JSON.stringify(filter)} className="stagger grid gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((event) => (
            <li key={event.slug}>
              <EventCard event={event} />
            </li>
          ))}
        </ul>
      )}
      <Pager page={page} pageCount={pageCount} path="/events" params={{ ...filter, page: undefined }} />
    </EventFilters>
  );
}

function Loading() {
  return (
    <div role="status">
      <span className="sr-only">Memuat event…</span>
      <div className="h-72 bg-pink" />
      <div className="shell mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((key) => (
          <div key={key} className="skeleton aspect-video" />
        ))}
      </div>
    </div>
  );
}
