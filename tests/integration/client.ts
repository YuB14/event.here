import { randomInt, randomUUID } from "node:crypto";
import { getAuth } from "@/lib/auth";
import { getDb } from "@/lib/db";

const ORIGIN = "http://localhost:3000";
export const PASSWORD = "kata-sandi-panjang-1";

type Handler = (request: Request, context: { params: Promise<never> }) => Promise<Response>;
type Options = { body?: unknown; params?: object; origin?: string | null; path?: string };

/** Pesanan menahan penghapusan event dan pengguna, jadi dikosongkan lebih dulu. */
export async function clearData() {
  const db = getDb();
  await db.refund.deleteMany();
  await db.paymentNotification.deleteMany();
  await db.payment.deleteMany();
  await db.ticket.deleteMany();
  await db.orderItem.deleteMany();
  await db.order.deleteMany();
  await db.event.deleteMany();
  await db.category.deleteMany();
  await db.auditLog.deleteMany();
  await db.rateLimit.deleteMany();
}

export const newEmail = () => `tes-${randomUUID()}@example.org`;

/** Satu pengunjung: punya alamat IP dan cookie sendiri. */
export class Visitor {
  cookie = "";
  readonly ip = `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`;

  private request(method: string, path: string, { body, origin = ORIGIN }: Options) {
    return new Request(`${ORIGIN}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": this.ip,
        cookie: this.cookie,
        ...(origin && { origin }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  async auth(path: string, body: unknown = {}, options: Options = {}) {
    const response = await getAuth().handler(this.request("POST", `/api/auth${path}`, { ...options, body }));
    const cookies = response.headers.getSetCookie();
    if (cookies.length) this.cookie = cookies.map((value) => value.split(";")[0]).join("; ");
    return response;
  }

  call(handler: unknown, method: string, options: Options = {}) {
    const context = { params: Promise.resolve(options.params ?? {}) as Promise<never> };
    return (handler as Handler)(this.request(method, options.path ?? "/api/tes", options), context);
  }
}

export async function register(name = "Tes") {
  const visitor = new Visitor();
  const email = newEmail();
  const response = await visitor.auth("/sign-up/email", { name, email, password: PASSWORD });
  const { user } = await response.json();
  return { visitor, email, id: user.id as string };
}

export async function demo(role: "customer" | "admin") {
  const visitor = new Visitor();
  await visitor.auth(`/demo/${role}`);
  return visitor;
}
