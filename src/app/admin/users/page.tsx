import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button-link";
import { listUsers } from "@/features/users/queries";
import { userFilterSchema, type UserFilter } from "@/features/users/schema";
import { CreateUser, ManageUser } from "@/features/users/user-dialogs";
import { requirePageAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Pengguna", robots: { index: false } };

const dateFormat = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "Asia/Jakarta" });
const input = "min-h-11 rounded-control border border-control bg-surface px-3 text-base";

function pageHref({ q, role }: UserFilter, page: number) {
  const params = new URLSearchParams({ ...(q && { q }), ...(role && { role }), page: String(page) });
  return `/admin/users?${params}`;
}

export default async function UsersPage({ searchParams }: PageProps<"/admin/users">) {
  const admin = await requirePageAdmin();
  const filter = userFilterSchema.parse(await searchParams);
  const { items, total, page, pageCount } = await listUsers(admin, filter);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[clamp(2rem,4.6vw,3.25rem)]">Pengguna</h1>
        <CreateUser disabled={admin.isDemo} />
      </div>

      <form className="mt-8 flex flex-wrap items-end gap-3">
        {!admin.isDemo && (
          <label className="grid grow gap-1.5 sm:max-w-xs">
            <span className="font-semibold">Cari nama atau email</span>
            <input type="search" name="q" defaultValue={filter.q} maxLength={100} className={input} />
          </label>
        )}
        <label className="grid gap-1.5">
          <span className="font-semibold">Peran</span>
          <select name="role" defaultValue={filter.role ?? ""} className={input}>
            <option value="">Semua</option>
            <option value="CUSTOMER">Customer</option>
            <option value="ADMIN">Admin</option>
          </select>
        </label>
        <button type="submit" className={buttonClass({ variant: "outline", size: "small" })}>
          Terapkan
        </button>
      </form>

      <p className="mt-6 mb-3 text-muted">{total} pengguna</p>
      {items.length === 0 ? (
        <p>Tidak ada pengguna yang cocok. Ubah pencarian atau perannya.</p>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {items.map((user) => (
            <li key={user.id} className="grid items-center gap-x-6 gap-y-1 py-3 md:grid-cols-[1.2fr_1.6fr_9rem_7rem_auto]">
              <p className="font-semibold wrap-anywhere">
                {user.name}
                {user.id === admin.id && " (kamu)"}
              </p>
              <p className="wrap-anywhere text-muted">{user.email}</p>
              <p>
                {user.role === "ADMIN" ? "Admin" : "Customer"}
                {user.isDemo && ", demo"}
              </p>
              <p className="text-muted">{dateFormat.format(user.createdAt)}</p>
              <ManageUser
                user={{ id: user.id, name: user.name, role: user.role, isDemo: user.isDemo }}
                disabled={admin.isDemo || user.id === admin.id}
              />
            </li>
          ))}
        </ul>
      )}

      {pageCount > 1 && (
        <nav aria-label="Halaman" className="mt-6 flex items-center gap-4">
          {page > 1 && <Link className="py-2 underline" href={pageHref(filter, page - 1)}>Sebelumnya</Link>}
          <span>
            Halaman {page} dari {pageCount}
          </span>
          {page < pageCount && <Link className="py-2 underline" href={pageHref(filter, page + 1)}>Berikutnya</Link>}
        </nav>
      )}
    </>
  );
}
