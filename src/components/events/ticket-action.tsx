import { ButtonLink } from "@/components/ui/button-link";
import { eventHref, ticketLoginHref } from "@/features/events/links";
import type { EventDetail } from "@/features/events/queries";
import { getPageUser } from "@/lib/session";

/** Isi bagian bawah panel tiket, sesuai status login. */
export async function TicketAction({ event }: { event: EventDetail }) {
  const available = event.tickets.filter((ticket) => ticket.state === "AVAILABLE");
  if (available.length === 0) return <p className="font-semibold">Tidak ada tiket yang bisa diambil saat ini.</p>;
  if (event.isComingSoon) {
    return <p className="font-semibold">Segera hadir. Tiket berbayar belum bisa dibeli.</p>;
  }
  const isLoggedIn = await getPageUser();
  const action = available.every((ticket) => ticket.isPaid) ? "pesan tiket" : "ambil tiket";
  return (
    <ButtonLink
      href={isLoggedIn ? `${eventHref(event.slug, "/dashboard/events")}/register` : ticketLoginHref(event.slug)}
      variant="dark"
      className="w-full"
    >
      {isLoggedIn ? action.replace(/^./, (first) => first.toUpperCase()) : `Masuk untuk ${action}`}
    </ButtonLink>
  );
}
