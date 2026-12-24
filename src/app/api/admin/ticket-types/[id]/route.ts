import { ticketTypeSchema } from "@/features/events/schema";
import { deleteTicketType, updateTicketType } from "@/features/events/service";
import { readBody, route } from "@/lib/api";
import { requireAdminWrite } from "@/lib/session";

type Params = { id: string };

export const PUT = route<Params>(async (request, { id }) => {
  const admin = await requireAdminWrite(request.headers);
  return updateTicketType(admin, id, await readBody(request, ticketTypeSchema));
});

export const DELETE = route<Params>(async (request, { id }) => {
  await deleteTicketType(await requireAdminWrite(request.headers), id);
});
