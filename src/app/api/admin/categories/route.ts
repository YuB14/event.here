import { listCategories } from "@/features/events/admin-queries";
import { categorySchema } from "@/features/events/schema";
import { createCategory } from "@/features/events/service";
import { readBody, route } from "@/lib/api";
import { requireAdmin, requireAdminWrite } from "@/lib/session";

export const GET = route(async (request) => {
  await requireAdmin(request.headers);
  return listCategories();
});

export const POST = route(async (request) => {
  const admin = await requireAdminWrite(request.headers);
  return createCategory(admin, (await readBody(request, categorySchema)).name);
}, 201);
