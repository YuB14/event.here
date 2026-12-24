import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/dashboard/page-title";
import { Pager } from "@/components/dashboard/pager";
import { AttendanceBadge } from "@/components/dashboard/status-badge";
import { ButtonLink, buttonClass } from "@/components/ui/button-link";
import { SelectBox } from "@/components/ui/select-box";
import { getAttendance, listAttendees } from "@/features/check-in/queries";
import { attendeeFilterSchema } from "@/features/check-in/schema";
import { UndoCheckIn } from "@/features/check-in/undo-check-in";
import { orNotFound } from "@/lib/or-not-found";
import { requirePageAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Peserta", robots: { index: false } };

const input = "min-h-11 rounded-control border border-control bg-surface px-3 text-base";

export default async function AttendeesPage({ params, searchParams }: PageProps<"/admin/events/[id]/attendees">) {
  const admin = await requirePageAdmin();
  const { id } = await params;
  const filter = attendeeFilterSchema.parse(await searchParams);
  const event = await getAttendance(id).catch(orNotFound);
  const { items, total, page, pageCount } = await listAttendees(admin, event, filter);
  const active = { ...(filter.q && { q: filter.q }), ...(filter.attendance && { attendance: filter.attendance }) };
  const exportUrl = `/api/admin/events/${event.id}/attendees/export?${new URLSearchParams(active)}`;

  return (
    <>
      <Link href={`/admin/events/${event.id}`} className="mb-2 inline-flex min-h-11 items-center underline underline-offset-4">
        {event.title}
      </Link>
      <PageTitle title="Peserta">
        <div className="flex flex-wrap gap-3">
          {admin.isDemo ? (
            <button type="button" disabled className={buttonClass({ variant: "outline", size: "small" })}>
              Unduh CSV
            </button>
          ) : (
            <a href={exportUrl} download className={buttonClass({ variant: "outline", size: "small" })}>
              Unduh CSV
            </a>
          )}
          <ButtonLink href={`/admin/events/${event.id}/check-in`} size="small">
            Check-in
          </ButtonLink>
        </div>
      </PageTitle>

      <form className="flex flex-wrap items-end gap-3">
        {!admin.isDemo && (
          <label className="grid grow gap-1.5 sm:max-w-xs">
            <span className="font-semibold">Cari nama, email, atau kode tiket</span>
            <input type="search" name="q" defaultValue={filter.q} maxLength={100} className={input} />
          </label>
        )}
        <label className="grid gap-1.5">
          <span className="font-semibold">Kehadiran</span>
          <SelectBox name="attendance" defaultValue={filter.attendance ?? ""} className={input}>
            <option value="">Semua tiket aktif</option>
            <option value="in">Hadir</option>
            <option value="out">Belum hadir</option>
            <option value="void">Tiket batal</option>
          </SelectBox>
        </label>
        <button type="submit" className={buttonClass({ variant: "outline", size: "small" })}>
          Terapkan
        </button>
      </form>

      <p className="mt-6 mb-3 text-muted">
        {total} tiket cocok. {event.present} dari {event.active} tiket aktif sudah hadir.
      </p>
      {items.length === 0 ? (
        <p>{filter.q || filter.attendance ? "Tidak ada peserta yang cocok. Ubah pencarian atau kehadirannya." : "Belum ada peserta."}</p>
      ) : (
        <ul key={JSON.stringify(filter)} className="stagger divide-y divide-line border-y border-line">
          {items.map((ticket) => (
            <li key={ticket.id} className="grid items-center gap-x-6 gap-y-1 py-3 md:min-h-17 md:grid-cols-[1.600fr_1fr_1.400fr_8.500rem]">
              <div className="min-w-0">
                <p className="font-semibold wrap-anywhere">{ticket.name}</p>
                <p className="text-sm wrap-anywhere text-muted">{ticket.email}</p>
              </div>
              <div className="min-w-0">
                <p className="wrap-anywhere">{ticket.ticketName}</p>
                {ticket.code && <p className="font-mono text-sm text-muted">{ticket.code}</p>}
              </div>
              <div>
                <AttendanceBadge status={ticket.status} present={ticket.checkedInLabel !== null} />
                {ticket.checkedInLabel && <p className="text-sm text-muted">{ticket.checkedInLabel}</p>}
              </div>
              {ticket.checkedInLabel && <UndoCheckIn ticketId={ticket.id} name={ticket.name} disabled={admin.isDemo} />}
            </li>
          ))}
        </ul>
      )}
      <Pager page={page} pageCount={pageCount} path={`/admin/events/${event.id}/attendees`} params={active} />
    </>
  );
}
