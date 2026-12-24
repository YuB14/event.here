import { createOrderSchema } from "@/features/orders/schema";
import { createOrder } from "@/features/orders/service";
import { readBody, route } from "@/lib/api";
import { requireUserWrite } from "@/lib/session";

/** Kiriman ulang dengan `idempotencyKey` yang sama menjawab pesanan yang sama. */
export const POST = route(async (request) => {
  const user = await requireUserWrite(request.headers);
  return createOrder(user, await readBody(request, createOrderSchema));
}, 201);
