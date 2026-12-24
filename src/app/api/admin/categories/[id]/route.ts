import { categorySchema } from "@/features/events/schema";
import { deleteCategory, updateCategory } from "@/features/events/service";
import { readBody, route } from "@/lib/api";
import { requireAdminWrite } from "@/lib/session";

type Params = { id: string };

export const PUT = route<Params>(async (request, { id }) => {
  const admin = await requireAdminWrite(request.headers);
  return updateCategory(admin, id, (await readBody(request, categorySchema)).name);
});

export const DELETE = route<Params>(async (request, { id }) => {
  await deleteCategory(await requireAdminWrite(request.headers), id);
});
