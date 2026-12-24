import type { Metadata } from "next";
import { Activity } from "@/components/dashboard/activity";
import { PageTitle } from "@/components/dashboard/page-title";
import { Pager } from "@/components/dashboard/pager";
import { listAudit } from "@/features/audit/queries";
import { pageSchema } from "@/features/events/schema";
import { requirePageAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Riwayat", robots: { index: false } };

export default async function AuditPage({ searchParams }: PageProps<"/admin/audit">) {
  const admin = await requirePageAdmin();
  const { items, page, pageCount } = await listAudit(admin, pageSchema.parse(await searchParams).page);
  return (
    <>
      <PageTitle title="Riwayat" />
      <p className="mb-8 max-w-[65ch] text-muted">Semua perubahan yang dilakukan admin. Catatan ini tidak bisa diubah atau dihapus dari aplikasi.</p>
      {items.length === 0 ? <p>Belum ada perubahan yang tercatat.</p> : <Activity items={items} now={new Date()} />}
      <Pager page={page} pageCount={pageCount} path="/admin/audit" />
    </>
  );
}
