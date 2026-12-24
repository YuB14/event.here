import { listAdminEvents } from "@/features/events/admin-queries";
import { adminFilterSchema, eventSchema } from "@/features/events/schema";
import { createEvent } from "@/features/events/service";
import { readBody, route } from "@/lib/api";
import { requireAdmin, requireAdminWrite } from "@/lib/session";

export const GET = route(async (request) => {
  await requireAdmin(request.headers);
  return listAdminEvents(adminFilterSchema.parse(Object.fromEntries(new URL(request.url).searchParams)));
});

/** Event baru selalu berstatus draf. */
export const POST = route(async (request) => {
  const admin = await requireAdminWrite(request.headers);
  return createEvent(admin, await readBody(request, eventSchema));
}, 201);
