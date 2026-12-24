import { ticketTypeSchema } from "@/features/events/schema";
import { createTicketType } from "@/features/events/service";
import { readBody, route } from "@/lib/api";
import { requireAdminWrite } from "@/lib/session";

export const POST = route<{ id: string }>(async (request, { id }) => {
  const admin = await requireAdminWrite(request.headers);
  return createTicketType(admin, id, await readBody(request, ticketTypeSchema));
}, 201);
