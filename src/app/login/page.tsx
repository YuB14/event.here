import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountSoon } from "@/components/site/account-soon";
import { getPublicEvents } from "@/features/events/queries";

export const metadata: Metadata = {
  title: "Masuk",
  robots: { index: false },
};

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <AccountSoon title="Halaman masuk belum tersedia">
      <Suspense>
        <ChosenEvent searchParams={searchParams} />
      </Suspense>
    </AccountSoon>
  );
}

async function ChosenEvent({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { next } = await searchParams;
  const { live, upcoming } = await getPublicEvents();
  // Hanya cocokkan dengan event yang dikenal; isi `next` tidak pernah ditampilkan.
  const event = [...live, ...upcoming].find(({ slug }) => next === `/events/${slug}`);
  if (!event) return null;

  return (
    <p className="mt-2 max-w-[60ch] text-lg">
      Event pilihanmu: <strong>{event.title}</strong>, {event.startLabel}.
    </p>
  );
}
