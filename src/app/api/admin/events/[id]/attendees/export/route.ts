import { exportAttendees } from "@/features/check-in/queries";
import { attendeeFilterSchema } from "@/features/check-in/schema";
import { route } from "@/lib/api";
import { requireAdminWrite } from "@/lib/session";

/** Mengunduh CSV sesuai filter. Memakai izin menulis karena isinya data pribadi utuh. */
export const GET = route<{ id: string }>(async (request, { id }) => {
  const admin = await requireAdminWrite(request.headers);
  const filter = attendeeFilterSchema.parse(Object.fromEntries(new URL(request.url).searchParams));
  const { fileName, csv } = await exportAttendees(admin, id, filter);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "private, no-store",
    },
  });
});
