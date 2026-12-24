import { getPublicEvent } from "@/features/events/queries";
import { route } from "@/lib/api";
import { AppError } from "@/lib/errors";

export const GET = route<{ slug: string }>(async (_request, { slug }) => {
  const event = await getPublicEvent(slug);
  if (!event) throw new AppError("NOT_FOUND", "Event tidak ditemukan.");
  return event;
});
