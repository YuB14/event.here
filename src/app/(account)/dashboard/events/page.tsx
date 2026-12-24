import type { Metadata } from "next";
import { EventResults } from "@/components/events/event-results";
import { requirePageUser } from "@/lib/session";

export const metadata: Metadata = { title: "Jelajahi event", robots: { index: false } };

export default async function ExplorePage({ searchParams }: PageProps<"/dashboard/events">) {
  await requirePageUser();
  return <EventResults base="/dashboard/events" searchParams={searchParams} />;
}
