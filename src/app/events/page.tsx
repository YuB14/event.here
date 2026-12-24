import type { Metadata } from "next";
import { Suspense } from "react";
import { EventResults } from "@/components/events/event-results";
import { DemoBar } from "@/components/site/demo-bar";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";

export const metadata: Metadata = {
  title: "Semua event",
  description: "Cari event berdasarkan nama, kategori, kota, tanggal, dan harga.",
};

export default function EventsPage({ searchParams }: PageProps<"/events">) {
  return (
    <>
      <DemoBar />
      <SiteHeader />
      <main id="konten" className="flex-1 pb-20">
        <Suspense fallback={<Loading />}>
          <EventResults base="/events" searchParams={searchParams} />
        </Suspense>
      </main>
      <SiteFooter />
    </>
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
