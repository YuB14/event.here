import "server-only";
import type { BetterAuthPlugin } from "better-auth";
import {
  APIError,
  createAuthEndpoint,
  createAuthMiddleware,
  formCsrfMiddleware,
  getSessionFromCtx,
} from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import { randomUUID } from "node:crypto";
import { giveSampleTicket } from "@/features/orders/sample-ticket";
import { DEMO_DOMAIN, profileSchema } from "@/features/users/schema";

const options = { method: "POST" as const, use: [formCsrfMiddleware] };
const source = { method: "demo" };
const ADMIN_EMAIL = `admin${DEMO_DOMAIN}`;

/**
 * Masuk satu klik untuk mencoba situs. Akun demo tidak punya password, jadi
 * hanya bisa dimasuki lewat endpoint ini.
 */
export const demoPlugin = {
  id: "demo",
  hooks: {
    before: [
      {
        matcher: (context) => context.path === "/sign-up/email",
        handler: createAuthMiddleware(async (ctx) => {
          if (String(ctx.body?.email).trim().toLowerCase().endsWith(DEMO_DOMAIN)) {
            throw new APIError("BAD_REQUEST", { code: "INVALID_EMAIL", message: "Invalid email" });
          }
          const profile = profileSchema.safeParse(ctx.body);
          if (!profile.success) {
            throw new APIError("BAD_REQUEST", { code: "INVALID_NAME", message: "Invalid name" });
          }
          return { context: { body: { ...ctx.body, name: profile.data.name } } };
        }),
      },
    ],
  },
  endpoints: {
    /** Setiap pengunjung mendapat akun customer sendiri. */
    startCustomerDemo: createAuthEndpoint("/demo/customer", options, async (ctx) => {
      const current = await getSessionFromCtx(ctx);
      if (current?.user.isDemo && current.user.role === "CUSTOMER") return ctx.json({ ok: true });

      const { internalAdapter } = ctx.context;
      const user = await internalAdapter.createUser({
        name: "Customer Demo",
        email: `customer-${randomUUID()}${DEMO_DOMAIN}`,
        emailVerified: true,
        role: "CUSTOMER",
        isDemo: true,
      }, source);
      await giveSampleTicket(user);
      await setSessionCookie(ctx, { session: await internalAdapter.createSession(user.id), user });
      return ctx.json({ ok: true });
    }),

    /** Satu akun admin dipakai bersama dan hanya bisa melihat. */
    startAdminDemo: createAuthEndpoint("/demo/admin", options, async (ctx) => {
      const { internalAdapter } = ctx.context;
      const find = async () => (await internalAdapter.findUserByEmail(ADMIN_EMAIL))?.user;
      const user =
        (await find()) ??
        (await internalAdapter
          .createUser({
            name: "Admin Demo",
            email: ADMIN_EMAIL,
            emailVerified: true,
            role: "ADMIN",
            isDemo: true,
          }, source)
          // Dua pengunjung pertama bisa membuatnya bersamaan.
          .catch(find));
      if (!user || !("isDemo" in user) || !user.isDemo) {
        throw new APIError("INTERNAL_SERVER_ERROR", { message: "Akun admin demo tidak tersedia" });
      }
      await setSessionCookie(ctx, { session: await internalAdapter.createSession(user.id), user });
      return ctx.json({ ok: true });
    }),
  },
  rateLimit: [
    { pathMatcher: (path) => path.startsWith("/demo/"), window: 60 * 60, max: 10 },
  ],
} satisfies BetterAuthPlugin;
