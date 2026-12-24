# event-project

Next.js 16 (App Router) + React 19 + TypeScript (strict) + Tailwind CSS 4. Use npm; the lockfile is `package-lock.json`.

Only the landing page is built. It shows sample events from `src/features/events/sample-events.ts`, and `/login` and `/register` are placeholders. There is no database, auth, or test runner yet. Don't assume one exists, and ask before adding a dependency. The plan is in `docs/`; `design/` is a static prototype, not app code.

## Commands

| Task | Command |
| --- | --- |
| Dev server (http://localhost:3000) | `npm run dev` |
| Lint | `npm run lint` |
| Type check | `npx next typegen && npx tsc --noEmit` |
| Production build | `npm run build` |

Before calling a code change done, run lint and the type check. Also run the build when you change routing, caching, or config. Report any failure with its output.

## Where things go

- `src/app/`: routes, layouts, and route handlers. There is no root-level `app/` folder, even though `README.md` mentions one.
- `src/app/globals.css`: Tailwind import and theme tokens.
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
- Dark mode follows `prefers-color-scheme`. Check new UI in both themes.

## Boundaries

- Never commit `.env*` files or secrets. Only variables prefixed `NEXT_PUBLIC_` reach the browser, so never put a secret in one.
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
