import Link from "next/link";
import { ticketStatusLabel } from "@/components/dashboard/status-badge";
import { Icon } from "@/components/ui/icon";
import type { MyTicket } from "@/features/orders/queries";
import styles from "./tickets.module.css";

/** Satu tiket di daftar. Yang tidak berlaku tampil redup dengan statusnya. */
export function TicketCard({ ticket }: { ticket: MyTicket }) {
  const { event, status } = ticket;
  const isLive = status === "VALID" || status === "USED";
  return (
    <article
      data-brand={isLive || undefined}
      className={`${styles.card} relative flex h-full transition-transform duration-150 motion-safe:hover:-translate-y-1 ${isLive ? "bg-yellow text-stage" : "bg-sunken text-muted"}`}
    >
      <div className="min-w-0 flex-1 p-5 pr-6">
        <h3 className="text-lg wrap-anywhere">
          <Link
            href={`/dashboard/tickets/${ticket.code}`}
            className="after:absolute after:inset-0 after:rounded-card focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:-outline-offset-5 focus-visible:after:outline-current"
          >
            {event.title}
          </Link>
        </h3>
        <p className="mt-2 text-sm font-semibold">
          {event.dayLabel}, {event.timeLabel}
        </p>
        <p className="text-sm">{event.place}</p>
        <p className="mt-4 text-sm wrap-anywhere">
          {ticket.attendeeName}, tiket {ticket.ticketName}
        </p>
        {status !== "VALID" && <p className="mt-1 text-sm font-semibold">{ticketStatusLabel[status]}</p>}
      </div>
      <div className={`${styles.stub} grid flex-none place-content-center justify-items-center gap-1 text-sm font-semibold ${isLive ? "bg-cream" : ""}`}>
        <Icon name="ticket" className="size-7" />
        {isLive ? "Lihat QR" : "Detail"}
      </div>
    </article>
  );
}

export function TicketList({ tickets, unfold = false }: { tickets: MyTicket[]; unfold?: boolean }) {
  return (
    <ul className={`${unfold ? styles.unfold : "stagger"} grid gap-4 md:grid-cols-2 2xl:grid-cols-3`}>
      {tickets.map((ticket) => (
        <li key={ticket.code}>
          <TicketCard ticket={ticket} />
        </li>
      ))}
    </ul>
  );
}
