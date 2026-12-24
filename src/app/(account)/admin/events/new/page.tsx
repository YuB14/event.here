import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageTitle } from "@/components/dashboard/page-title";
import { listCategories } from "@/features/events/admin-queries";
import { EventForm } from "@/features/events/event-form";
import { DAY, daysFromToday, toLocalInput } from "@/features/events/time";
import { requirePageAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Buat event", robots: { index: false } };

export default async function NewEventPage() {
  const admin = await requirePageAdmin();
  if (admin.isDemo) redirect("/admin/events");
  const categories = await listCategories();
  const now = new Date();
  const timezone = "Asia/Jakarta";
  const startsAt = daysFromToday(now, 14, 19, timezone);

  return (
    <>
      <PageTitle title="Buat event" />
      <EventForm
        categories={categories.map(({ id, name }) => ({ id, name }))}
        now={now.getTime()}
        initial={{
          title: "",
          summary: "",
          description: "",
          categoryId: categories[0]?.id ?? "",
          cover: "",
          venueType: "OFFLINE",
          venueName: "",
          address: "",
          city: "",
          onlineUrl: "",
          startsAt: toLocalInput(startsAt, timezone),
          endsAt: toLocalInput(new Date(startsAt.getTime() + DAY / 8), timezone),
          timezone,
        }}
      />
    </>
  );
}
