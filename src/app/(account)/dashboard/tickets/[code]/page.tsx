import type { Metadata } from "next";
import Link from "next/link";
import { ticketStatusLabel } from "@/components/dashboard/status-badge";
import { QrCode } from "@/components/tickets/qr-code";
import styles from "@/components/tickets/tickets.module.css";
import { ButtonLink } from "@/components/ui/button-link";
import { getMyTicket } from "@/features/orders/queries";
import { orNotFound } from "@/lib/or-not-found";
import { requirePageUser } from "@/lib/session";

export const metadata: Metadata = { title: "Tiket", robots: { index: false } };

export default async function TicketPage({ params }: PageProps<"/dashboard/tickets/[code]">) {
  const user = await requirePageUser();
  const { code } = await params;
  const ticket = await getMyTicket(user.id, code).catch(orNotFound);
  const { event, qr, status } = ticket;

  return (
    <>
      <Link href="/dashboard" className="mb-3 inline-flex min-h-11 items-center underline underline-offset-4">
        Semua tiket
      </Link>
      <div className="mx-auto max-w-[440px]">
        <article data-brand className="text-stage">
          <div className={`${styles.half} ${styles.top} p-6 pb-7 ${qr ? "bg-yellow" : "bg-cream"}`}>
            <h1 className="text-[clamp(1.6rem,6vw,2.2rem)] wrap-anywhere">{event.title}</h1>
            <p className="mt-3 font-semibold">{event.startFull}</p>
            <p>{event.place}</p>
            {event.address && <p className="text-sm">{event.address}</p>}
            <dl className="mt-5 grid grid-cols-2 gap-4">
              <div>
                <dt className="text-sm">Peserta</dt>
                <dd className="font-semibold wrap-anywhere">{ticket.attendeeName}</dd>
              </div>
              <div>
                <dt className="text-sm">Tiket</dt>
                <dd className="font-semibold wrap-anywhere">{ticket.ticketName}</dd>
              </div>
            </dl>
          </div>
          <div className={`${styles.half} ${styles.bottom} grid justify-items-center bg-white px-5 pt-6 pb-7 text-center`}>
            {qr ? (
              <>
                <p className="font-semibold">TIKET DEMO</p>
                <QrCode payload={qr} label={`QR tiket ${ticket.code}`} />
              </>
            ) : (
              <p className="py-6 text-xl font-semibold">{ticketStatusLabel[status]}</p>
            )}
            <p className="text-sm">Kode tiket</p>
            <p className="font-mono text-xl font-semibold tracking-widest">{ticket.code}</p>
          </div>
        </article>

        <div className="mt-6 grid gap-4">
          {ticket.usedLabel && <p>Dipakai untuk masuk pada {ticket.usedLabel}.</p>}
          {status === "EVENT_CANCELLED" && <p>Event ini dibatalkan. {event.cancelReason}</p>}
          {status === "VOID" && <p>Pendaftaran ini sudah dibatalkan, jadi tiketnya tidak bisa dipakai untuk masuk.</p>}
          {ticket.onlineUrl && (
            <a
              href={ticket.onlineUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 items-center justify-center rounded-control bg-accent px-5 py-2 font-semibold text-on-accent"
            >
              Buka ruang online
            </a>
          )}
          {qr && <p className="text-muted">Tunjukkan QR ini di pintu masuk. Jangan membagikannya: siapa pun yang punya gambarnya bisa masuk lebih dulu.</p>}
          <ButtonLink href={`/dashboard/orders/${ticket.orderNumber}`} variant="outline">
            Lihat pesanan
          </ButtonLink>
        </div>
      </div>
    </>
  );
}
