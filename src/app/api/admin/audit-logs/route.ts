import { listAudit } from "@/features/audit/queries";
import { pageSchema } from "@/features/events/schema";
import { route } from "@/lib/api";
import { requireAdmin } from "@/lib/session";

export const GET = route(async (request) => {
  const admin = await requireAdmin(request.headers);
  const { page } = pageSchema.parse(Object.fromEntries(new URL(request.url).searchParams));
  return listAudit(admin, page);
});
