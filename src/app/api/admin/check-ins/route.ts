import { checkInSchema } from "@/features/check-in/schema";
import { checkIn } from "@/features/check-in/service";
import { readBody, route } from "@/lib/api";
import { requireAdminWrite } from "@/lib/session";

/** Berisi `qr` atau `code`. Tiket yang ditolak tetap dijawab 200 beserta alasannya. */
export const POST = route(async (request) => {
  const admin = await requireAdminWrite(request.headers);
  return checkIn(admin, await readBody(request, checkInSchema));
});
