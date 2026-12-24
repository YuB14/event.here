import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageTitle } from "@/components/dashboard/page-title";
import { ButtonLink } from "@/components/ui/button-link";
import { eventHref } from "@/features/events/links";
import { suggestPeople } from "@/features/orders/demo-people";
import { OrderForm } from "@/features/orders/order-form";
import { getOrderForm } from "@/features/orders/queries";
import { requirePageUser } from "@/lib/session";

export const metadata: Metadata = { title: "Ambil tiket", robots: { index: false } };

export default async function RegisterEventPage({ params }: PageProps<"/dashboard/events/[slug]/register">) {
  const user = await requirePageUser();
  const { slug } = await params;
  const form = await getOrderForm(user.id, slug);
  if (!form) notFound();
  const { event, eventId, tickets } = form;
  const isSharedDemo = user.isDemo && user.role === "ADMIN";

  return (
    <>
      <Link href={eventHref(slug, "/dashboard/events")} className="mb-3 inline-flex min-h-11 items-center underline underline-offset-4">
        Kembali ke event
      </Link>
      <PageTitle title={event.title} />
      <p className="-mt-5 mb-9 text-lg">
        {event.startFull}
        <span className="block text-muted">{event.place}</span>
      </p>
      {isSharedDemo ? (
        <p className="max-w-[60ch]">Admin demo tidak bisa memesan tiket. Coba sebagai customer lewat menu akun di kanan atas.</p>
      ) : tickets.some((ticket) => ticket.max > 0) ? (
        <OrderForm eventId={eventId} tickets={tickets} people={suggestPeople(user)} />
      ) : (
        <>
          <h2 className="text-2xl">Tidak ada tiket yang bisa kamu ambil</h2>
          <ul className="mt-3 mb-6 grid gap-1">
            {tickets.map((ticket) => (
              <li key={ticket.id}>
                {ticket.name}: {ticket.note}
              </li>
            ))}
          </ul>
          <ButtonLink href="/dashboard/events">Cari event lain</ButtonLink>
        </>
      )}
    </>
  );
}
