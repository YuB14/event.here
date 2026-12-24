import { ButtonLink } from "@/components/ui/button-link";
import { ticketLoginHref } from "@/features/events/links";
import type { EventDetail } from "@/features/events/queries";
import { getPageUser } from "@/lib/session";

/** Isi bagian bawah panel tiket, sesuai status login. */
export async function TicketAction({ event }: { event: EventDetail }) {
  if (!event.tickets.some((ticket) => ticket.state === "AVAILABLE")) {
    return <p className="font-semibold">Tidak ada tiket yang bisa diambil saat ini.</p>;
  }
  if (await getPageUser()) {
    return <p className="font-semibold">Pemesanan tiket masih dibangun. Tiket belum bisa diambil.</p>;
  }
  return (
    <ButtonLink href={ticketLoginHref(event.slug)} variant="dark" className="w-full">
      Masuk untuk ambil tiket
    </ButtonLink>
  );
}
