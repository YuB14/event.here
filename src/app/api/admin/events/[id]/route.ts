import { getAdminEvent } from "@/features/events/admin-queries";
import { eventActionSchema, eventSchema } from "@/features/events/schema";
import { deleteEvent, runEventAction, updateEvent } from "@/features/events/service";
import { readBody, route } from "@/lib/api";
import { requireAdmin, requireAdminWrite } from "@/lib/session";

type Params = { id: string };

export const GET = route<Params>(async (request, { id }) => {
  await requireAdmin(request.headers);
  return getAdminEvent(id);
});

/** Mengganti seluruh isi event. */
export const PUT = route<Params>(async (request, { id }) => {
  const admin = await requireAdminWrite(request.headers);
  return updateEvent(admin, id, await readBody(request, eventSchema));
});

/** Mengubah status: `publish`, `unpublish`, atau `cancel`. */
export const PATCH = route<Params>(async (request, { id }) => {
  const admin = await requireAdminWrite(request.headers);
  return runEventAction(admin, id, await readBody(request, eventActionSchema));
});

export const DELETE = route<Params>(async (request, { id }) => {
  await deleteEvent(await requireAdminWrite(request.headers), id);
});
