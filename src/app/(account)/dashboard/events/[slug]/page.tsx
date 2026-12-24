import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EventDetailView } from "@/components/events/event-detail";
import { TicketAction } from "@/components/events/ticket-action";
import { getPublicEvent } from "@/features/events/queries";
import { requirePageUser } from "@/lib/session";

export const metadata: Metadata = { title: "Detail event", robots: { index: false } };

export default async function ExploreEventPage({ params }: PageProps<"/dashboard/events/[slug]">) {
  await requirePageUser();
  const event = await getPublicEvent((await params).slug);
  if (!event) notFound();
  return (
    <>
      <Link href="/dashboard/events" className="mb-3 inline-flex min-h-11 items-center underline underline-offset-4">
        Semua event
      </Link>
      <EventDetailView event={event}>
        <TicketAction event={event} />
      </EventDetailView>
    </>
  );
}
