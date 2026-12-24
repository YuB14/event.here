import { ticketActionSchema } from "@/features/check-in/schema";
import { undoCheckIn } from "@/features/check-in/service";
import { readBody, route } from "@/lib/api";
import { requireAdminWrite } from "@/lib/session";

/** Membatalkan check-in yang keliru: `{ "action": "undo-check-in", "reason": "..." }`. */
export const PATCH = route<{ id: string }>(async (request, { id }) => {
  const admin = await requireAdminWrite(request.headers);
  const { reason } = await readBody(request, ticketActionSchema);
  return undoCheckIn(admin, id, reason);
});
