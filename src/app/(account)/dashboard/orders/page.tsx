import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/dashboard/page-title";
import { Pager } from "@/components/dashboard/pager";
import { OrderBadge } from "@/components/dashboard/status-badge";
import { ButtonLink } from "@/components/ui/button-link";
import { pageSchema } from "@/features/events/schema";
import { listMyOrders } from "@/features/orders/queries";
import { requirePageUser } from "@/lib/session";

export const metadata: Metadata = { title: "Pesanan", robots: { index: false } };

export default async function OrdersPage({ searchParams }: PageProps<"/dashboard/orders">) {
  const user = await requirePageUser();
  const { items, page, pageCount } = await listMyOrders(user.id, pageSchema.parse(await searchParams).page);

  return (
    <>
      <PageTitle title="Pesanan" />
      {items.length === 0 ? (
        <>
          <p className="mb-6 text-lg">Belum ada pesanan.</p>
          <ButtonLink href="/dashboard/events">Cari event</ButtonLink>
        </>
      ) : (
        <ul className="stagger divide-y divide-line border-y border-line">
          {items.map((order) => (
            <li key={order.orderNumber} className="relative flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-5 transition-colors hover:bg-sunken">
              <div className="min-w-0 basis-72">
                <h2 className="text-lg wrap-anywhere">
                  <Link href={`/dashboard/orders/${order.orderNumber}`} className="after:absolute after:inset-0">
                    {order.event.title}
                  </Link>
                </h2>
                <p className="text-sm text-muted">
                  {order.orderNumber}, {order.createdLabel}
                </p>
              </div>
              <p>
                {order.quantity} tiket, {order.total}
              </p>
              <OrderBadge status={order.status} eventCancelled={order.event.isCancelled} />
            </li>
          ))}
        </ul>
      )}
      <Pager page={page} pageCount={pageCount} path="/dashboard/orders" />
    </>
  );
}
