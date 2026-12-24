import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button-link";
import { DeleteAccount, ProfileForm } from "@/features/users/profile-form";
import { ticketEvent } from "@/features/events/queries";
import { requirePageUser } from "@/lib/session";

export const metadata: Metadata = { title: "Akun saya", robots: { index: false } };

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const user = await requirePageUser();
  const { event: slug } = await searchParams;
  const event = await ticketEvent(`/events/${slug}`);

  return (
    <>
      <h1 className="text-[clamp(2rem,4.6vw,3.25rem)] wrap-anywhere">Halo, {user.name}</h1>
      <div className="mt-10 grid items-start gap-12 md:grid-cols-[1.4fr_1fr]">
        <section aria-labelledby="tickets-title">
          <h2 id="tickets-title" className="text-2xl">
            Tiketmu
          </h2>
          {event && (
            <p className="mt-3 text-lg">
              Event pilihanmu: <strong>{event.title}</strong>, {event.startLabel}.
            </p>
          )}
          <p className="mt-3 mb-6 max-w-[60ch] text-muted">
            Belum ada tiket. Pemesanan masih dibangun; setelah siap, tiket dan QR-nya tampil di sini.
          </p>
          <ButtonLink href="/#akan-datang" variant="outline">
            Lihat event
          </ButtonLink>
        </section>
        <section aria-labelledby="profile-title">
          <h2 id="profile-title" className="mb-5 text-2xl">
            Profil
          </h2>
          <ProfileForm name={user.name} email={user.email} readOnly={user.isDemo} />
          {!user.isDemo && user.role === "CUSTOMER" && <DeleteAccount />}
        </section>
      </div>
    </>
  );
}
