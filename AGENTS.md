# event-project

Next.js 16 (App Router) + React 19 + TypeScript (strict) + Tailwind CSS 4. Use npm; the lockfile is `package-lock.json`.

Built: landing page, accounts (Better Auth, one-click demo), events with ticket types, categories and audit log (`/events`, `/admin`), free orders with QR tickets (`/dashboard`), attendee lists and QR check-in (`/admin/events/[id]`), paid orders through the Midtrans **sandbox**, and the daily task. Without `MIDTRANS_SERVER_KEY`, paid tickets show "Segera hadir" and cannot be ordered. Admin refunds do not exist yet. PostgreSQL runs through Prisma 7. Ask before adding a dependency. Stay on Prisma 7: Better Auth doesn't support 8. The plan is in `docs/`; `design/` is a static prototype, not app code.

## Commands

| Task | Command |
| --- | --- |
| Dev server (http://localhost:3000) | `npm run dev` |
| Lint | `npm run lint` |
| Type check | `npm run typecheck` |
| Unit tests | `npm test` |
| Integration tests (needs `TEST_DATABASE_URL`) | `npm run test:integration` |
| Browser tests (needs `TEST_DATABASE_URL`; run the build first) | `npm run test:e2e` |
| Create and apply a migration | `npm run db:migrate` |
| Make a registered account an admin | `npm run admin:grant -- <email>` |
| Create the sample events | `npm run db:seed` |
| Reschedule finished sample events | `npm run demo:refresh` |
| Production build (needs a migrated `DATABASE_URL`) | `npm run build` |

Before calling a code change done, run lint, the type check, and the unit tests. Also run the build when you change routing, caching, or config. Report any failure with its output.

## Where things go

- `src/app/`: routes, layouts, and route handlers. There is no root-level `app/` folder.
- `src/app/globals.css`: Tailwind import and theme tokens.
- `src/lib/`: `db.ts` (`getDb()`), `env.ts` (`getEnv()`). Never read a secret from `process.env` elsewhere.
- `src/lib/session.ts`: `requireUser()`, `requireAdmin()` (read), `requireAdminWrite()` (change; rejects the demo admin), `requireUserWrite()` (a user changing their own data; rejects the shared demo admin), and `requirePage*()` for pages. `proxy.ts` only redirects early; it is not a security check.
- `src/lib/api.ts`: wrap every route handler of ours in `route()` and parse bodies with `readBody()`. `fromOutside` is only for webhooks that check a signature.
- `src/app/(account)/`: every page behind login; the shell is `src/components/dashboard/shell.tsx`. Every folder with a `page.tsx` needs its own `loading.tsx`; one in a parent folder does not cover it.
- `src/features/<name>/`: `service.ts` (rules and writes), `queries.ts` (reads), `schema.ts` (Zod). Changes go through `/api` route handlers, not Server Actions. Record admin changes with `src/features/audit/log.ts` in the same transaction, and call `expireEvents()` after changing events.
- `src/features/orders/`: delete orders only through `removeOrders()` in `removal.ts`, which gives the quota back. Lock rows in this order: user, event, order, ticket types by ID. Customer queries always filter by the session's user ID.
- `src/features/payments/`: a paid order becomes confirmed only in `applyStatus()` in `service.ts`, from a status we fetched from Midtrans ourselves, never from a URL or a webhook body. Close unpaid orders only through `closeUnpaid()`. When you show remaining seats, pass the events through `withoutOverdue()`.
- `src/lib/midtrans.ts`: the only place that calls Midtrans. The sandbox addresses are fixed on purpose; don't make them configurable, and don't send names or emails.
- `src/features/check-in/`: scanning, undo, the attendee list and its CSV export. Check in only through the single conditional `UPDATE` in `service.ts`, so one ticket never succeeds twice. The only exception is `src/features/orders/sample-attendees.ts`, which gives sample events fictional attendees and arrivals.
- `next.config.ts`: security headers. A new external script, image, or API domain is blocked until its Content-Security-Policy allows it.
- `src/app/privasi/`: the privacy notice. Update it when the app stores new personal data.
- `prisma/`: schema and migrations. The client is generated into `src/generated/` on install; don't edit or commit it.
- `tests/`: integration and browser tests. Unit tests sit next to the code as `*.test.ts`.
- `public/`: static files, served from `/`.
- `@/*` resolves to `src/*`. Use it instead of long relative imports.

## Conventions

- Components are Server Components by default. Add `"use client"` only for state, effects, event handlers, or browser APIs, on the smallest component that needs it.
- `params`, `searchParams`, `cookies()`, `headers()`, and `draftMode()` are async: always `await` them.
- Type routes with the generated global helpers, such as `LayoutProps<"/">` in `src/app/layout.tsx`, rather than hand-written prop types.
- Name request interception `proxy.ts`; `middleware.ts` is deprecated.
- Cache Components is on: cache with `"use cache"` and `cacheLife`, and wrap request-time data in `<Suspense>`.
- `revalidateTag` needs a second argument, e.g. `revalidateTag("events", "max")`. In a Server Action that must show its own write immediately, use `updateTag`.
- Validate input and check authorization inside every Server Action and route handler. They are publicly reachable endpoints.
- Use `next/image` and `next/link` for images and internal links.

## Styling

- Tailwind 4 is configured in CSS: add tokens under `@theme` in `globals.css`. There is no `tailwind.config.*`.
- Tailwind runs through the `@tailwindcss/turbopack` loader in `next.config.ts`, not PostCSS. Keep that rule, and don't add a PostCSS config.
- Color tokens use `light-dark()`. The theme follows the device unless the user picks one (`data-theme` on `<html>`). Check new UI in both themes.
- Every animation must respect `prefers-reduced-motion`.

## Boundaries

- Never commit `.env*` files or secrets, except `.env.example`, which lists names only. Only variables prefixed `NEXT_PUBLIC_` reach the browser, so never put a secret in one.
- Don't edit generated files: `.next/`, `next-env.d.ts`, or the marked Next.js blocks below, which `next dev` rewrites. Put project rules above them.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
