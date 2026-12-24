import type { Metadata } from "next";
import { PageTitle } from "@/components/dashboard/page-title";
import { listCategories } from "@/features/events/admin-queries";
import { CategoryDialog } from "@/features/events/category-dialogs";
import { requirePageAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Kategori", robots: { index: false } };

export default async function CategoriesPage() {
  const admin = await requirePageAdmin();
  const categories = await listCategories();
  return (
    <>
      <PageTitle title="Kategori">
        <CategoryDialog disabled={admin.isDemo} />
      </PageTitle>
      {categories.length === 0 ? (
        <p>Belum ada kategori. Tambahkan satu sebelum membuat event.</p>
      ) : (
        <ul className="stagger divide-y divide-line border-y border-line">
          {categories.map(({ id, name, _count }) => (
            <li key={id} className="flex items-center justify-between gap-4 py-3">
              <h2 className="min-w-0 text-xl wrap-anywhere">{name}</h2>
              <p className="ml-auto flex-none text-muted">{_count.events} event</p>
              <CategoryDialog category={{ id, name, isUsed: _count.events > 0 }} disabled={admin.isDemo} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
