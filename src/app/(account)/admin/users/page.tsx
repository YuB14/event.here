import type { Metadata } from "next";
import { PageTitle } from "@/components/dashboard/page-title";
import { Pager } from "@/components/dashboard/pager";
import { buttonClass } from "@/components/ui/button-link";
import { SelectBox } from "@/components/ui/select-box";
import { listUsers } from "@/features/users/queries";
import { userFilterSchema } from "@/features/users/schema";
import { CreateUser, ManageUser } from "@/features/users/user-dialogs";
import { requirePageAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Pengguna", robots: { index: false } };

const dateFormat = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "Asia/Jakarta" });
const input = "min-h-11 rounded-control border border-control bg-surface px-3 text-base";

export default async function UsersPage({ searchParams }: PageProps<"/admin/users">) {
  const admin = await requirePageAdmin();
  const filter = userFilterSchema.parse(await searchParams);
  const { items, total, page, pageCount } = await listUsers(admin, filter);

  return (
    <>
      <PageTitle title="Pengguna">
        <CreateUser disabled={admin.isDemo} />
      </PageTitle>

      <form className="flex flex-wrap items-end gap-3">
        {!admin.isDemo && (
          <label className="grid grow gap-1.5 sm:max-w-xs">
            <span className="font-semibold">Cari nama atau email</span>
            <input type="search" name="q" defaultValue={filter.q} maxLength={100} className={input} />
          </label>
        )}
        <label className="grid gap-1.5">
          <span className="font-semibold">Peran</span>
          <SelectBox name="role" defaultValue={filter.role ?? ""} className={input}>
            <option value="">Semua</option>
            <option value="CUSTOMER">Customer</option>
            <option value="ADMIN">Admin</option>
          </SelectBox>
        </label>
        <button type="submit" className={buttonClass({ variant: "outline", size: "small" })}>
          Terapkan
        </button>
      </form>

      <p className="mt-6 mb-3 text-muted">{total} pengguna</p>
      {items.length === 0 ? (
        <p>Tidak ada pengguna yang cocok. Ubah pencarian atau perannya.</p>
      ) : (
        <ul key={JSON.stringify(filter)} className="stagger divide-y divide-line border-y border-line">
          {items.map((user) => (
            <li key={user.id} className="grid items-center gap-x-6 gap-y-1 py-3 md:grid-cols-[1.2fr_1.6fr_9rem_7rem_auto]">
              <p className="flex items-center gap-3 font-semibold wrap-anywhere">
                <span
                  aria-hidden="true"
                  className={`grid size-9 flex-none place-items-center rounded-full font-display text-stage uppercase ${user.role === "ADMIN" ? "bg-yellow" : "bg-pink"}`}
                >
                  {[...user.name][0]}
                </span>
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

      <Pager page={page} pageCount={pageCount} path="/admin/users" params={{ q: filter.q, role: filter.role }} />
    </>
  );
}
