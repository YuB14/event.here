import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { Activity } from "@/components/dashboard/activity";
import { Countdown } from "@/components/dashboard/countdown";
import styles from "@/components/dashboard/dashboard.module.css";
import { Meter } from "@/components/dashboard/meter";
import { PageTitle } from "@/components/dashboard/page-title";
import { ButtonLink } from "@/components/ui/button-link";
import { CountUp } from "@/components/ui/count-up";
import { listAudit } from "@/features/audit/queries";
import { getOverview } from "@/features/events/admin-queries";
import { formatFull } from "@/features/events/time";
import { countUsers } from "@/features/users/queries";
import { requirePageAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Ringkasan admin", robots: { index: false } };

type OverviewEvent = Awaited<ReturnType<typeof getOverview>>["live"][number];

export default async function AdminPage() {
  const admin = await requirePageAdmin();
  const [overview, users, audit] = await Promise.all([getOverview(), countUsers(), listAudit(admin, 1, 6)]);
  const now = new Date();
  const [next] = overview.upcoming;
  const stats = [
    { label: "Event akan datang", value: overview.upcoming.length },
    { label: "Draf", value: overview.drafts },
    { label: "Tiket terpesan", value: overview.reserved },
    { label: "Customer", value: users.customers },
  ];

  return (
    <>
      <PageTitle title="Ringkasan">
        <ButtonLink href="/admin/events" size="small">
          Kelola event
        </ButtonLink>
      </PageTitle>

      <div className="stagger grid gap-5 md:grid-cols-[1.35fr_1fr]">
        <LivePanel events={overview.live} />
        <section data-brand aria-labelledby="next-title" className="flex flex-col rounded-cover bg-plum p-6 text-cream">
          <h2 id="next-title" className="text-xl">
            Berikutnya
          </h2>
          {next ? (
            <>
              <p className="mt-3 text-lg leading-snug font-semibold">
                <Link href={`/admin/events/${next.id}`} className="underline-offset-4 hover:underline">
                  {next.title}
                </Link>
              </p>
              <p className="mt-1 mb-6 text-sm">
                {formatFull(next.startsAt, next.timezone)}, {next.venueType === "ONLINE" ? "Online" : next.city}
              </p>
              <div className="mt-auto text-yellow">
                <Countdown target={next.startsAt.getTime()} now={now.getTime()} />
              </div>
            </>
          ) : (
            <p className="mt-3">Belum ada event yang akan datang.</p>
          )}
        </section>
      </div>

      <dl className="stagger mt-10 grid grid-cols-2 gap-x-8 gap-y-7 md:grid-cols-4">
        {stats.map(({ label, value }) => (
          <div key={label} className="flex flex-col-reverse justify-end">
            <dt className="mt-1 text-muted">{label}</dt>
            <dd className="font-display text-[clamp(2.200rem,4.500vw,3.300rem)] leading-none font-black">
              <CountUp value={value} />
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-12 grid gap-x-14 gap-y-12 md:grid-cols-[1.35fr_1fr]">
        <section aria-labelledby="fill-title">
          <SectionTitle id="fill-title" title="Paling cepat terisi">
            {overview.quota > 0 && `Total ${Math.round((overview.reserved / overview.quota) * 100)}% kuota terpesan`}
          </SectionTitle>
          {overview.fullest.length === 0 ? (
            <p className="text-muted">Tampil setelah ada event terbit dengan tiket.</p>
          ) : (
            <ul className="stagger grid gap-5">
              {overview.fullest.map((event) => (
                <li key={event.id}>
                  <p className="mb-2 flex justify-between gap-4">
                    <Link href={`/admin/events/${event.id}`} className="truncate font-semibold underline-offset-4 hover:underline">
                      {event.title}
                    </Link>
                    <span className="flex-none text-muted tabular-nums">
                      {event.reserved}/{event.quota}
                    </span>
                  </p>
                  <Meter value={event.reserved} max={event.quota} label={`Tiket ${event.title} terpesan`} />
                </li>
              ))}
            </ul>
          )}
        </section>
        <section aria-labelledby="activity-title">
          <SectionTitle id="activity-title" title="Terbaru">
            <Link href="/admin/audit" className="underline underline-offset-4">
              Semua riwayat
            </Link>
          </SectionTitle>
          {audit.items.length === 0 ? (
            <p className="text-muted">Perubahan yang dilakukan admin akan tercatat di sini.</p>
          ) : (
            <Activity items={audit.items} now={now} />
          )}
        </section>
      </div>
    </>
  );
}

function SectionTitle({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-4">
      <h2 id={id} className="text-xl">
        {title}
      </h2>
      <p className="text-sm text-muted">{children}</p>
    </div>
  );
}

function LivePanel({ events }: { events: OverviewEvent[] }) {
  const covers = events.flatMap((event) => event.coverImageUrl ?? []).slice(0, 3);
  return (
    <section
      data-brand
      aria-labelledby="live-title"
      className={`${styles.panel} grid items-center gap-6 overflow-clip rounded-cover bg-coral p-6 text-stage sm:grid-cols-[1fr_1.100fr]`}
    >
      <div>
        <p className="font-display text-[clamp(4rem,9vw,6.500rem)] leading-[.85] font-black">
          <CountUp value={events.length} />
        </p>
        <h2 id="live-title" className="mt-3 text-xl">
          {events.length > 0 ? "event sedang berlangsung" : "event berlangsung saat ini"}
        </h2>
      </div>
      {covers.length > 0 && (
        <div aria-hidden="true" className={`${styles.fan} grid h-44 place-items-center`}>
          {covers.map((cover, index) => (
            <div
              key={cover}
              style={{ "--n": index - (covers.length - 1) / 2 } as CSSProperties}
              className="relative col-start-1 row-start-1 aspect-[4/5] h-40 overflow-clip rounded-xl shadow-[0_10px_24px_rgb(27_16_32/.35)]"
            >
              <Image src={cover} alt="" fill className="object-cover" />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
