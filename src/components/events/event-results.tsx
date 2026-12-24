import { Pager } from "@/components/dashboard/pager";
import { ButtonLink } from "@/components/ui/button-link";
import type { EventsPath } from "@/features/events/links";
import { getFilterOptions, searchEvents } from "@/features/events/queries";
import { publicFilterSchema } from "@/features/events/schema";
import { EventCard } from "./event-card";
import { EventFilters } from "./event-filters";

type EventResultsProps = { base: EventsPath; searchParams: Promise<Record<string, string | string[] | undefined>> };

/** Pencarian, filter, dan daftar event untuk halaman publik dan dashboard. */
export async function EventResults({ base, searchParams }: EventResultsProps) {
  const filter = publicFilterSchema.parse(await searchParams);
  const [{ items, total, page, pageCount }, options] = await Promise.all([searchEvents(filter), getFilterOptions()]);

  return (
    <EventFilters base={base} filter={filter} options={options}>
      <p role="status" className="mb-5 text-muted">
        {total} event
      </p>
      {items.length === 0 ? (
        <div className="py-8">
          <h2 className="text-2xl">Tidak ada event yang cocok</h2>
          <p className="mt-2 mb-6">Coba kata lain, atau hapus semua filter.</p>
          <ButtonLink href={base}>Hapus filter</ButtonLink>
        </div>
      ) : (
        <ul key={JSON.stringify(filter)} className="stagger grid gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((event) => (
            <li key={event.slug}>
              <EventCard event={event} base={base} />
            </li>
          ))}
        </ul>
      )}
      <Pager page={page} pageCount={pageCount} path={base} params={{ ...filter, page: undefined }} />
    </EventFilters>
  );
}
