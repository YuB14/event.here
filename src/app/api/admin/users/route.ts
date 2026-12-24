import { listUsers } from "@/features/users/queries";
import { createUserSchema, userFilterSchema } from "@/features/users/schema";
import { createUser } from "@/features/users/service";
import { readBody, route } from "@/lib/api";
import { requireAdmin, requireAdminWrite } from "@/lib/session";

export const GET = route(async (request) => {
  const admin = await requireAdmin(request.headers);
  const params = Object.fromEntries(new URL(request.url).searchParams);
  return listUsers(admin, userFilterSchema.parse(params));
});

export const POST = route(async (request) => {
  const admin = await requireAdminWrite(request.headers);
  return createUser(admin, await readBody(request, createUserSchema));
}, 201);
