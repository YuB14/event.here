import Image from "next/image";
import { ViewTransition, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import type { EventDetail } from "@/features/events/queries";
import styles from "./events.module.css";

const phaseLabel = { UPCOMING: "Akan datang", LIVE: "Sedang berlangsung", ENDED: "Sudah selesai" };

/** Dipakai halaman publik dan pratinjau admin. `children` adalah tombol di bawah daftar tiket. */
export function EventDetailView({ event, children }: { event: EventDetail; children?: ReactNode }) {
  const isOnline = event.city === "Online";
  return (
    <article>
      <ViewTransition name={`cover-${event.slug}`} share="morph" default="none">
        <div className="relative aspect-[4/3] max-h-[460px] w-full overflow-clip rounded-cover sm:aspect-[21/9]">
          <Image src={event.image} alt={event.imageAlt} fill preload className={`${styles.cover} object-cover`} />
        </div>
      </ViewTransition>

      <div className="mt-8 grid items-start gap-x-14 gap-y-10 lg:grid-cols-[1fr_380px]">
        <div className="stagger">
          <p className="font-semibold text-accent">{event.isCancelled ? "Dibatalkan" : phaseLabel[event.phase]}</p>
          <h1 className="mt-2 text-[clamp(2.200rem,5.500vw,4rem)] font-black wrap-anywhere">{event.title}</h1>
          {event.isCancelled && (
            <p className="mt-5 max-w-[60ch] rounded-card border-2 border-danger p-4">
              <strong>Event ini dibatalkan.</strong> {event.cancelReason}
            </p>
          )}
          {event.summary && <p className="mt-4 max-w-[50ch] text-xl">{event.summary}</p>}
          <dl className="mt-8 grid gap-5 sm:grid-cols-2">
            <Fact icon="calendar" label="Jadwal">
              {event.startFull}
              <span className="block text-muted">sampai {event.endFull}</span>
            </Fact>
            <Fact icon="pin" label="Tempat">
              {isOnline ? "Online" : event.venue}
              <span className="block text-muted">
                {isOnline ? event.venue : [event.address, event.city].filter(Boolean).join(", ")}
              </span>
            </Fact>
          </dl>
          {event.description && (
            <div className="mt-8 max-w-[65ch] text-lg leading-relaxed whitespace-pre-line">{event.description}</div>
          )}
          {event.isSample && <p className="mt-8 text-muted">Event contoh untuk demo portofolio. Jangan datang ke lokasi.</p>}
        </div>

        {!event.isCancelled && (
          <section data-brand aria-labelledby="ticket-title" className={`${styles.pass} bg-yellow text-stage lg:sticky lg:top-24`}>
            <h2 id="ticket-title" className="px-6 pt-6 pb-4 text-2xl">
              Tiket
            </h2>
            {event.tickets.length === 0 ? (
              <p className="px-6">Belum ada tiket.</p>
            ) : (
              <ul className="px-6">
                {event.tickets.map((ticket) => (
                  <li key={ticket.id} className="flex items-baseline justify-between gap-4 border-t border-stage/20 py-3.5">
                    <div>
                      <p className="font-semibold">{ticket.name}</p>
                      {ticket.description && <p className="text-sm">{ticket.description}</p>}
                      <p className="text-sm">
                        {ticket.state === "AVAILABLE"
                          ? ticket.isComingSoon
                            ? "Segera hadir"
                            : ticket.remaining < 10
                              ? `Tinggal ${ticket.remaining}`
                              : `Tersisa ${ticket.remaining}`
                          : { SOLD_OUT: "Habis", NOT_OPEN: `Dibuka ${ticket.opensLabel}`, CLOSED: "Penjualan ditutup" }[ticket.state]}
                      </p>
                    </div>
                    <p className={`flex-none font-semibold ${ticket.state === "AVAILABLE" ? "" : "line-through opacity-70"}`}>
                      {ticket.priceLabel}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            <div className={`${styles.tear} mt-4 px-6 pt-6 pb-7`}>{children}</div>
          </section>
        )}
      </div>
    </article>
  );
}

function Fact({ icon, label, children }: { icon: "calendar" | "pin"; label: string; children: ReactNode }) {
  return (
    <div className="flex gap-3">
      <Icon name={icon} className="mt-0.5 size-6 text-accent" />
      <div>
        <dt className="sr-only">{label}</dt>
        <dd>{children}</dd>
      </div>
    </div>
  );
}
