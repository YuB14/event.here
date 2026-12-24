import { getUser } from "@/features/users/queries";
import { updateUserSchema } from "@/features/users/schema";
import { deleteUser, updateUser } from "@/features/users/service";
import { readBody, route } from "@/lib/api";
import { requireAdmin, requireAdminWrite } from "@/lib/session";

type Params = { id: string };

export const GET = route<Params>(async (request, { id }) =>
  getUser(await requireAdmin(request.headers), id),
);

/** Mengganti seluruh data yang bisa diubah: nama dan role. */
export const PUT = route<Params>(async (request, { id }) => {
  const admin = await requireAdminWrite(request.headers);
  return updateUser(admin, id, await readBody(request, updateUserSchema));
});

export const DELETE = route<Params>(async (request, { id }) => {
  await deleteUser(await requireAdminWrite(request.headers), id);
});
