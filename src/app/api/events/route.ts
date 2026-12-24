import { searchEvents } from "@/features/events/queries";
import { publicFilterSchema } from "@/features/events/schema";
import { route } from "@/lib/api";

export const GET = route((request) =>
  searchEvents(publicFilterSchema.parse(Object.fromEntries(new URL(request.url).searchParams))),
);
