import { orderActionSchema } from "@/features/orders/schema";
import { cancelOrder } from "@/features/orders/service";
import { readBody, route } from "@/lib/api";
import { requireUserWrite } from "@/lib/session";

/** Membatalkan pendaftaran gratis: `{ "action": "cancel" }`. */
export const PATCH = route<{ orderNumber: string }>(async (request, { orderNumber }) => {
  const user = await requireUserWrite(request.headers);
  await readBody(request, orderActionSchema);
  return cancelOrder(user, orderNumber);
});
