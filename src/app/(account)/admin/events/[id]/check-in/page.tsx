import type { Metadata } from "next";
import Link from "next/link";
import { Meter } from "@/components/dashboard/meter";
import { PageTitle } from "@/components/dashboard/page-title";
import { ButtonLink } from "@/components/ui/button-link";
import { getAttendance } from "@/features/check-in/queries";
import { Scanner } from "@/features/check-in/scanner";
import { formatFull } from "@/features/events/time";
import { orNotFound } from "@/lib/or-not-found";
import { requirePageAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Check-in", robots: { index: false } };

export default async function CheckInPage({ params }: PageProps<"/admin/events/[id]/check-in">) {
  const admin = await requirePageAdmin();
  const event = await getAttendance((await params).id).catch(orNotFound);

  return (
    <>
      <Link href={`/admin/events/${event.id}`} className="mb-2 inline-flex min-h-11 items-center underline underline-offset-4">
        Kembali ke event
      </Link>
      <PageTitle title="Check-in">
        <ButtonLink href={`/admin/events/${event.id}/attendees`} variant="outline" size="small">
          Daftar peserta
        </ButtonLink>
      </PageTitle>
      <div className="mb-8 max-w-xl">
        <p className="text-lg font-semibold wrap-anywhere">{event.title}</p>
        <p className="text-muted">{formatFull(event.startsAt, event.timezone)}</p>
        <p className="mt-4 mb-2 tabular-nums">
          {event.present} dari {event.active} tiket sudah hadir
        </p>
        <Meter value={event.present} max={event.active} label="Tiket yang sudah hadir" />
      </div>
      {event.status === "PUBLISHED" ? (
        <Scanner eventId={event.id} timezone={event.timezone} disabled={admin.isDemo} />
      ) : (
        <p>Check-in hanya bisa dilakukan untuk event yang terbit.</p>
      )}
    </>
  );
}
