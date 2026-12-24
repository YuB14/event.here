import { orderActionSchema } from "@/features/orders/schema";
import { cancelOrder } from "@/features/orders/service";
import { getPaymentUrl, syncOrder } from "@/features/payments/service";
import { readBody, route } from "@/lib/api";
import { requireUserWrite } from "@/lib/session";

/** `cancel` membatalkan, `pay` meminta halaman bayar, `sync` mencocokkan status dengan Midtrans. */
const actions = { cancel: cancelOrder, pay: getPaymentUrl, sync: syncOrder };

export const PATCH = route<{ orderNumber: string }>(async (request, { orderNumber }) => {
  const user = await requireUserWrite(request.headers);
  const { action } = await readBody(request, orderActionSchema);
  return actions[action](user, orderNumber);
});
