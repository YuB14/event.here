import type { Metadata } from "next";
import Link from "next/link";
import { countUsers } from "@/features/users/queries";
import { requirePageAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Ringkasan admin", robots: { index: false } };

export default async function AdminPage() {
  await requirePageAdmin();
  const { customers, admins, demo } = await countUsers();
  const stats = [
    { label: "Customer", value: customers },
    { label: "Admin", value: admins },
    { label: "Akun demo", value: demo },
  ];

  return (
    <>
      <h1 className="text-[clamp(2rem,4.6vw,3.25rem)]">Ringkasan</h1>
      <dl className="mt-8 grid gap-x-10 gap-y-6 sm:grid-cols-3">
        {stats.map(({ label, value }) => (
          <div key={label} className="flex flex-col-reverse justify-end border-t-2 border-ink pt-3">
            <dt className="text-muted">{label}</dt>
            <dd className="font-display text-5xl font-black tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-10 max-w-[60ch]">
        <Link href="/admin/users" className="font-semibold underline underline-offset-4">
          Kelola pengguna
        </Link>
        . Pengelolaan event dan tiket menyusul di tahap berikutnya.
      </p>
    </>
  );
}
