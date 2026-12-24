import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EventDetailView } from "@/components/events/event-detail";
import { TicketAction } from "@/components/events/ticket-action";
import { DemoBar } from "@/components/site/demo-bar";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { getPublicEvent } from "@/features/events/queries";

type Props = PageProps<"/events/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = await getPublicEvent((await params).slug);
  if (!event) return { title: "Event tidak ditemukan", robots: { index: false } };
  return {
    title: event.title,
    description: event.summary,
    // Event contoh tidak boleh muncul di mesin pencari sebagai event asli.
    robots: event.isSample ? { index: false } : undefined,
  };
}

export default function EventPage({ params }: Props) {
  return (
    <>
      <DemoBar />
      <SiteHeader />
      <main id="konten" className="shell flex-1 py-6 pb-20 md:py-8">
        <Suspense fallback={<Loading />}>
          <Content params={params} />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}

async function Content({ params }: Pick<Props, "params">) {
  const event = await getPublicEvent((await params).slug);
  if (!event) notFound();
  return (
    <EventDetailView event={event}>
      <Suspense fallback={<div className="h-12" />}>
        <TicketAction event={event} />
      </Suspense>
    </EventDetailView>
  );
}

function Loading() {
  return (
    <div role="status">
      <span className="sr-only">Memuat event…</span>
      <div className="skeleton aspect-[4/3] max-h-[460px] w-full sm:aspect-[21/9]" />
      <div className="skeleton mt-8 h-14 max-w-lg" />
      <div className="skeleton mt-5 h-40 max-w-2xl" />
    </div>
  );
}
