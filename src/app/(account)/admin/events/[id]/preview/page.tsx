import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EventDetailView } from "@/components/events/event-detail";
import { getEventPreview } from "@/features/events/queries";
import { AppError } from "@/lib/errors";
import { parseId } from "@/lib/ids";
import { requirePageAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Pratinjau event", robots: { index: false } };

export default async function PreviewPage({ params }: PageProps<"/admin/events/[id]/preview">) {
  await requirePageAdmin();
  const { id } = await params;
  const event = await Promise.resolve()
    .then(() => getEventPreview(parseId(id)))
    .catch((error: unknown) => {
      if (error instanceof AppError) return null;
      throw error;
    });
  if (!event) notFound();
  return (
    <>
      <p className="mb-6 flex flex-wrap items-center gap-x-4 rounded-card bg-sunken px-5 py-3">
        <strong>Pratinjau.</strong> Begini tampilannya bagi pengunjung.
        <Link href={`/admin/events/${id}`} className="ml-auto flex min-h-11 items-center font-semibold underline underline-offset-4">
          Kembali mengubah
        </Link>
      </p>
      <EventDetailView event={event} />
    </>
  );
}
