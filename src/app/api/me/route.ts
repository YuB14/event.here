import { deleteAccountSchema, profileSchema } from "@/features/users/schema";
import { deleteOwnAccount, updateOwnName } from "@/features/users/service";
import { readBody, route } from "@/lib/api";
import { requireUser } from "@/lib/session";

export const GET = route(async (request) => {
  const { id, name, email, role, isDemo, createdAt } = await requireUser(request.headers);
  return { id, name, email, role, isDemo, createdAt };
});

export const PATCH = route(async (request) => {
  const user = await requireUser(request.headers);
  const { name } = await readBody(request, profileSchema);
  return updateOwnName(user, name);
});

export const DELETE = route(async (request) => {
  const user = await requireUser(request.headers);
  const { password } = await readBody(request, deleteAccountSchema);
  await deleteOwnAccount(user, password, request.headers);
});
