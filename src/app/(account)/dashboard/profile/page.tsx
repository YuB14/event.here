import type { Metadata } from "next";
import { PageTitle } from "@/components/dashboard/page-title";
import { ThemeChoice } from "@/components/ui/theme-toggle";
import { DeleteAccount, ProfileForm } from "@/features/users/profile-form";
import { requirePageUser } from "@/lib/session";

export const metadata: Metadata = { title: "Profil", robots: { index: false } };

export default async function ProfilePage() {
  const user = await requirePageUser();
  return (
    <>
      <PageTitle title="Profil" />
      <div className="stagger grid items-start gap-x-16 gap-y-12 md:grid-cols-2">
        <section aria-labelledby="identity-title">
          <h2 id="identity-title" className="mb-5 text-2xl">
            Data diri
          </h2>
          <ProfileForm name={user.name} email={user.email} readOnly={user.isDemo} />
          {!user.isDemo && user.role === "CUSTOMER" && <DeleteAccount />}
        </section>
        <section aria-labelledby="theme-title">
          <h2 id="theme-title" className="mb-2 text-2xl">
            Tampilan
          </h2>
          <p className="mb-5 text-muted">Tersimpan di browser ini.</p>
          <ThemeChoice />
        </section>
      </div>
    </>
  );
}
