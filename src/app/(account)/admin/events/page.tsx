import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Meter } from "@/components/dashboard/meter";
import { PageTitle } from "@/components/dashboard/page-title";
import { Pager } from "@/components/dashboard/pager";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { ButtonLink, buttonClass } from "@/components/ui/button-link";
import { listAdminEvents } from "@/features/events/admin-queries";
import { adminFilterSchema } from "@/features/events/schema";
import { formatDate, formatTime } from "@/features/events/time";
import { requirePageAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Kelola event", robots: { index: false } };

const tabs = [
  { status: undefined, label: "Semua" },
  { status: "PUBLISHED", label: "Terbit" },
  { status: "DRAFT", label: "Draf" },
  { status: "CANCELLED", label: "Dibatalkan" },
] as const;

export default async function AdminEventsPage({ searchParams }: PageProps<"/admin/events">) {
  const admin = await requirePageAdmin();
  const filter = adminFilterSchema.parse(await searchParams);
  const { items, total, page, pageCount } = await listAdminEvents(filter);
  const now = new Date();

  return (
    <>
      <PageTitle title="Event">{!admin.isDemo && <ButtonLink href="/admin/events/new" size="small">Buat event</ButtonLink>}</PageTitle>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <nav aria-label="Status event" className="flex flex-wrap gap-2">
          {tabs.map(({ status, label }) => (
            <Link
              key={label}
              href={`/admin/events?${new URLSearchParams({ ...(filter.q && { q: filter.q }), ...(status && { status }) })}`}
              aria-current={filter.status === status ? "page" : undefined}
              className="flex min-h-11 items-center rounded-full border-[1.5px] border-control px-4 transition-colors aria-[current]:border-ink aria-[current]:bg-ink aria-[current]:text-bg"
            >
              {label}
            </Link>
          ))}
        </nav>
        <form className="flex w-full gap-2 sm:w-auto">
          {filter.status && <input type="hidden" name="status" value={filter.status} />}
          <input
            type="search"
            name="q"
            aria-label="Cari judul, tempat, atau kota"
            placeholder="Judul, tempat, atau kota"
            defaultValue={filter.q}
            maxLength={100}
            className="min-h-11 w-full rounded-control border border-control bg-surface px-3 text-base sm:w-64"
          />
          <button type="submit" className={buttonClass({ variant: "outline", size: "small" })}>
            Cari
          </button>
        </form>
      </div>
      <p className="mt-6 mb-2 text-muted">{total} event</p>
      {items.length === 0 ? (
        <p>{filter.q || filter.status ? "Tidak ada event yang cocok. Ubah pencarian atau statusnya." : "Belum ada event. Buat yang pertama."}</p>
      ) : (
        <ul key={JSON.stringify(filter)} className="stagger divide-y divide-line border-y border-line">
          {items.map((event) => (
            <li
              key={event.id}
              className="group relative grid grid-cols-[112px_1fr] items-center gap-x-4 gap-y-3 py-3.5 transition-colors hover:bg-sunken md:grid-cols-[112px_1.500fr_1.100fr_7.500rem_9rem] md:gap-x-6"
            >
              <div className="relative aspect-video overflow-clip rounded-lg bg-sunken">
                {event.coverImageUrl && (
                  <Image
                    src={event.coverImageUrl}
                    alt=""
                    fill
                    className="object-cover transition-transform duration-300 motion-safe:group-hover:scale-108"
                  />
                )}
              </div>
              <div className="min-w-0">
                <Link href={`/admin/events/${event.id}`} className="font-semibold wrap-anywhere after:absolute after:inset-0">
                  {event.title}
                </Link>
                <p className="text-sm text-muted">
                  {event.category.name}
                  {event.isSample && ", contoh"}
                </p>
              </div>
              <p className="text-sm max-md:col-span-2">
                {formatDate(event.startsAt, event.timezone, { day: "numeric", month: "short", year: "numeric" })},{" "}
                {formatTime(event.startsAt, event.timezone)}
                <span className="block text-muted max-md:inline max-md:before:content-['_·_']">
                  {event.venueType === "ONLINE" ? "Online" : (event.city ?? "Kota belum diisi")}
                </span>
              </p>
              <StatusBadge event={event} now={now} />
              <div className="text-sm">
                {event.quota > 0 ? (
                  <>
                    <p className="mb-1.5 tabular-nums">
                      {event.reserved}/{event.quota}
                    </p>
                    <Meter value={event.reserved} max={event.quota} label={`Tiket ${event.title} terpesan`} />
                  </>
                ) : (
                  <p className="text-muted">Belum ada tiket</p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      <Pager page={page} pageCount={pageCount} path="/admin/events" params={{ q: filter.q, status: filter.status }} />
    </>
  );
}
