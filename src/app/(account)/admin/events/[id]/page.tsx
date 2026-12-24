import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/dashboard/page-title";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { ButtonLink } from "@/components/ui/button-link";
import { Icon } from "@/components/ui/icon";
import { getAdminEvent, listCategories } from "@/features/events/admin-queries";
import { EventForm } from "@/features/events/event-form";
import { EventStatusActions } from "@/features/events/event-status-actions";
import { publishProblems } from "@/features/events/schema";
import { TicketTypes } from "@/features/events/ticket-types";
import { toLocalInput } from "@/features/events/time";
import { orNotFound } from "@/lib/or-not-found";
import { requirePageAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Ubah event", robots: { index: false } };

const checks = [
  { fields: ["cover"], label: "Gambar" },
  { fields: ["venueName", "city", "onlineUrl"], label: "Lokasi atau tautan" },
  { fields: ["endsAt"], label: "Jadwal belum lewat" },
  { fields: ["tickets"], label: "Minimal satu jenis tiket aktif" },
];

export default async function EditEventPage({ params }: PageProps<"/admin/events/[id]">) {
  const admin = await requirePageAdmin();
  const { id } = await params;
  const [event, categories] = await Promise.all([
    getAdminEvent(id).catch(orNotFound),
    listCategories(),
  ]);
  const now = new Date();
  const local = (date: Date) => toLocalInput(date, event.timezone);
  const locked = admin.isDemo || event.status === "CANCELLED";
  const problems = publishProblems(event, event.ticketTypes.filter((ticket) => ticket.isActive).length, now);

  return (
    <>
      <Link href="/admin/events" className="mb-2 inline-flex min-h-11 items-center underline underline-offset-4">
        Semua event
      </Link>
      <PageTitle title={event.title}>
        <StatusBadge event={event} now={now} />
      </PageTitle>

      {event.status !== "DRAFT" && (
        <div className="mb-8 flex flex-wrap gap-3">
          {event.status === "PUBLISHED" && (
            <ButtonLink href={`/admin/events/${event.id}/check-in`} size="small">
              Check-in
            </ButtonLink>
          )}
          <ButtonLink href={`/admin/events/${event.id}/attendees`} variant="outline" size="small">
            Peserta
          </ButtonLink>
        </div>
      )}

      <section aria-label="Status" className="mb-12 flex flex-wrap items-center justify-between gap-6 rounded-card bg-sunken p-5">
        {event.status === "DRAFT" ? (
          <div>
            <h2 className="mb-3 text-lg">Syarat terbit</h2>
            <ul className="flex flex-wrap gap-x-6 gap-y-2">
              {checks.map(({ fields, label }) => {
                const done = !fields.some((field) => field in problems);
                return (
                  <li key={label} className={`flex items-center gap-2 ${done ? "text-success" : "text-muted"}`}>
                    <Icon name={done ? "check" : "close"} className="size-4.5" />
                    <span className="sr-only">{done ? "Siap:" : "Belum:"}</span>
                    {label}
                  </li>
                );
              })}
            </ul>
          </div>
        ) : event.status === "CANCELLED" ? (
          <p className="max-w-[60ch]">
            <strong>Alasan pembatalan:</strong> {event.cancelReason}
          </p>
        ) : (
          <p>
            Tampil di{" "}
            <Link href={`/events/${event.slug}`} className="font-semibold underline underline-offset-4">
              /events/{event.slug}
            </Link>
          </p>
        )}
        <EventStatusActions
          event={{ id: event.id, title: event.title, status: event.status, hasReserved: event.reserved > 0, hasOrders: event._count.orders > 0 }}
          ready={Object.keys(problems).length === 0}
          disabled={admin.isDemo}
        />
      </section>

      <TicketTypes
        eventId={event.id}
        locked={locked}
        defaults={{ salesStartAt: local(now), salesEndAt: local(event.startsAt > now ? event.startsAt : event.endsAt) }}
        tickets={event.ticketTypes.map((ticket) => ({
          id: ticket.id,
          name: ticket.name,
          description: ticket.description,
          price: ticket.price,
          quota: ticket.quota,
          reserved: ticket.reservedCount,
          hasOrders: ticket._count.orderItems > 0,
          maxPerUser: ticket.maxPerUser,
          salesStartAt: local(ticket.salesStartAt),
          salesEndAt: local(ticket.salesEndAt),
          isActive: ticket.isActive,
        }))}
      />

      <section aria-labelledby="detail-title" className="mt-14">
        <h2 id="detail-title" className="mb-6 text-2xl">
          Detail event
        </h2>
        {event.reserved > 0 && !locked && (
          <p className="mb-6 max-w-[70ch] font-medium text-warning">
            Sudah ada {event.reserved} tiket terpesan. Mengubah jadwal atau lokasi memengaruhi pemegang tiket.
          </p>
        )}
        <EventForm
          eventId={event.id}
          locked={locked}
          categories={categories.map(({ id, name }) => ({ id, name }))}
          now={now.getTime()}
          initial={{
            title: event.title,
            summary: event.summary,
            description: event.description,
            categoryId: event.categoryId,
            cover: event.coverImageUrl ?? "",
            venueType: event.venueType,
            venueName: event.venueName ?? "",
            address: event.address ?? "",
            city: event.city ?? "",
            onlineUrl: event.onlineUrl ?? "",
            startsAt: local(event.startsAt),
            endsAt: local(event.endsAt),
            timezone: event.timezone,
          }}
        />
      </section>
    </>
  );
}
