import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/dashboard/page-title";
import { OrderBadge } from "@/components/dashboard/status-badge";
import { TicketList } from "@/components/tickets/ticket-card";
import { eventHref } from "@/features/events/links";
import { CancelOrder } from "@/features/orders/cancel-order";
import { getMyOrder } from "@/features/orders/queries";
import { PayOrder } from "@/features/payments/pay-order";
import { orNotFound } from "@/lib/or-not-found";
import { requirePageUser } from "@/lib/session";

export const metadata: Metadata = { title: "Detail pesanan", robots: { index: false } };

export default async function OrderPage({ params, searchParams }: PageProps<"/dashboard/orders/[orderNumber]">) {
  const user = await requirePageUser();
  const { orderNumber } = await params;
  const order = await getMyOrder(user.id, orderNumber).catch(orNotFound);
  // Ditambahkan Midtrans saat mengembalikan customer. Hanya mengubah kalimat, tidak dipercaya sebagai bukti bayar.
  const isBack = "transaction_status" in (await searchParams);
  const { event, tickets, unpaid } = order;
  const quantity = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const isConfirmed = order.status === "CONFIRMED";

  return (
    <>
      <Link href="/dashboard/orders" className="mb-2 inline-flex min-h-11 items-center underline underline-offset-4">
        Semua pesanan
      </Link>
      <PageTitle title={event.title}>
        <OrderBadge status={order.status} eventCancelled={event.isCancelled} />
      </PageTitle>

      {event.isCancelled && (
        <p className="mb-8 max-w-[60ch] rounded-card border-2 border-danger p-4">
          <strong>Event ini dibatalkan.</strong> {event.cancelReason}
        </p>
      )}

      {unpaid && !event.isCancelled && (
        <PayOrder key={order.orderNumber} orderNumber={order.orderNumber} total={order.total} isBack={isBack} {...unpaid} />
      )}
      {order.status === "EXPIRED" && (
        <p className="max-w-[60ch] text-lg">
          Waktu membayar sudah habis, jadi tiketnya dilepas. Kalau masih mau datang, buat pesanan baru dari halaman event.
        </p>
      )}
      {(order.status === "REFUND_PENDING" || order.status === "REFUNDED") && (
        <p className="max-w-[60ch] text-lg">
          {order.status === "REFUNDED" ? "Pembayaranmu sudah dikembalikan." : "Pembayaranmu masuk, tetapi tiketnya tidak bisa terbit dan akan dikembalikan."}{" "}
          {order.refundReason && `Alasannya: ${order.refundReason}.`} Ini simulasi, jadi tidak ada uang yang berpindah.
        </p>
      )}

      {tickets.length > 0 && (
        <section aria-labelledby="tickets-title">
          <h2 id="tickets-title" className="mb-5 text-2xl">
            {isConfirmed && !event.isCancelled ? `${tickets.length} tiketmu sudah terbit` : "Tiket"}
          </h2>
          <TicketList tickets={tickets} unfold={isConfirmed} />
        </section>
      )}

      <section aria-labelledby="detail-title" className="mt-12 grid items-start gap-x-12 gap-y-6 md:grid-cols-2">
        <div>
          <h2 id="detail-title" className="mb-4 text-2xl">
            Rincian
          </h2>
          <dl className="divide-y divide-line border-y border-line [&>div]:flex [&>div]:justify-between [&>div]:gap-4 [&>div]:py-3">
            <div>
              <dt className="text-muted">Nomor pesanan</dt>
              <dd className="font-semibold">{order.orderNumber}</dd>
            </div>
            <div>
              <dt className="text-muted">Dipesan</dt>
              <dd className="text-right">{order.createdLabel}</dd>
            </div>
            {order.items.map((item) => (
              <div key={item.id}>
                <dt className="text-muted">
                  {item.quantity} × {item.ticketName}
                </dt>
                <dd>{item.subtotal}</dd>
              </div>
            ))}
            <div>
              <dt className="font-semibold">Total</dt>
              <dd className="font-semibold">{order.total}</dd>
            </div>
          </dl>
        </div>
        <div>
          <h2 className="mb-4 text-2xl">Jadwal</h2>
          <p>{event.startFull}</p>
          <p className="text-muted">sampai {event.endFull}</p>
          <p className="mt-3">{event.place}</p>
          <Link href={eventHref(event.slug, "/dashboard/events")} className="mt-2 inline-flex min-h-11 items-center underline underline-offset-4">
            Lihat event
          </Link>
        </div>
      </section>

      {(isConfirmed || unpaid) && (
        <section aria-label="Pembatalan" className="mt-10 border-t border-line pt-6">
          {order.cancelProblem ? (
            <p className="text-muted">{order.cancelProblem}</p>
          ) : (
            <CancelOrder orderNumber={order.orderNumber} quantity={quantity} isUnpaid={Boolean(unpaid)} />
          )}
        </section>
      )}
    </>
  );
}
