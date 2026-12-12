# Part 03 Plan — Next.js

Status: approved (2026-12-04)
Automatic mode (no other stop than the workflow stop rules): approved by the author
on 2026-12-04 ("approve chapter plans automatically").

Written 2026-12-04. Binding for every chapter plan in Part 03 once approved. A chapter
plan that needs to deviate stops for the author.

## 1. Writing order and Parts 01-02

Part 03 is written after Part 02 (React, complete 2026-11-26) and before Part 01
(JavaScript & TypeScript) only because Parts 01 and 02 supply the reader's prerequisites;
Part 01 is written later but readers need it to understand Part 03. Therefore:

- Part 03 may rely on Part 02 chapters 2.1-2.11 as taught (React Server Components need
  components, pages and rendering; Server Actions need Actions and useActionState;
  useOptimistic, Suspense and Error Boundaries are used directly in Next.js). Citations
  at chapter or section level are added, not in bulk.
- Part 03 does not assume Part 01 topics beyond what Part 02 readers have: every example
  that uses a Part 01 concept (closures for stale state, Object.is for bail-outs,
  AbortController for cancellation) gives one clause of explanation.
- Lab: Part 03 builds a fresh Next.js app inside the existing `acme-orders` package at
  `acme-orders/web-next/`. It shares `web/src/domain/` (money, Product, Cart) with the
  Vite app from Part 02, so the labs stay small and the course has one running project.
  A small amount of refactoring is allowed to make `web/src/domain/` import-safe from
  both roots (see section 6).
- Term ownership: every Next.js concept gets one owner chapter in Part 03; the React
  terms it depends on (component, JSX, Action, useOptimistic, suspense, error boundary,
  persistence, schema validation, virtualization, etc.) belong to Part 02 and are
  cross-referenced, not redefined.

## 2. Chapter order and dependencies

The outline order works. Each chapter depends on Part 02 (React) and on the chapters
above it in Part 03.

| Chapter | Relies on (this Part) | Relies on (other Parts) |
| --- | --- | --- |
| 3.1 App Router architecture and routing | none | 2.1 components, JSX, roots |
| 3.2 Server Components, Client Components and boundaries | 3.1 | 2.1 components, 2.5 context, 2.7 Suspense + Error Boundaries |
| 3.3 Layouts, loading, error and not-found UI | 3.1, 3.2 | 2.7 Suspense, useFormStatus, portals |
| 3.4 Data fetching and rendering strategies | 3.1, 3.2 | 2.6 server-state mental model, 2.7 use(promise), Transitions |
| 3.5 Caching: Cache Components, "use cache" and revalidation | 3.2, 3.4 | 2.6 keys, TanStack Query for comparison only; 1.6 promises |
| 3.6 Server Actions and mutations | 3.2, 3.3, 3.4 | 2.8 Actions, useActionState, useOptimistic, Zod, Standard Schema |
| 3.7 Route Handlers and Backend-for-Frontend patterns | 3.2, 3.3, 3.6 | 7.1 HTTP semantics (Part 07), 7.2 REST, 7.3 errors and idempotency |
| 3.8 Proxy (renamed from Middleware), authentication and multi-tenant routing | 3.2, 3.3 | 8.6 sessions, 8.7 tokens, 8.8 OAuth/OIDC, 8.10 RBAC |
| 3.9 Metadata, SEO, internationalization, images and fonts | 3.1, 3.2 | 2.11 accessibility (alt text, labels); 8.3 CSP |
| 3.10 Performance and Core Web Vitals | 3.2, 3.4, 3.5, 3.9 | 2.10 Profiling and virtualization; 9.3 caching at the edge; 9.9 budgets |
| 3.11 Deployment, self-hosting and production security | 3.5, 3.6, 3.8 | 1.10 env vars; 8.11 secrets; 8.12 supply chain; 9.7 observability |

The order 3.1-3.6 is a progressive story: routing, then rendering boundary, then UI
slots, then data, then caching, then mutations. 3.7 (Route Handlers) and 3.8 (Proxy +
auth) sit between mutations and the production chapters because they are where the
server-side capabilities become outward-facing. 3.9 (SEO + i18n + media) is its own
chapter because the topics only appear together in a tour and not in a single feature.
3.10 and 3.11 close the Part on measurement and shipping.

## 3. Term ownership

Each term is defined in exactly one chapter. "Earlier mentions" may name the term with a
forward reference ("see Chapter 3.6") and at most one plain-language sentence; they may
not teach it.

| Term | Owner | Earlier mentions allowed in |
| --- | --- | --- |
| App Router (Next.js sense) | 3.1 | none |
| route segment; route group; private folder (`_folder`) | 3.1 | none |
| `template.tsx` | 3.1 (3.1.3; amended 2026-12-10) | none |
| parallel route (slot, `default.tsx`); intercepting route | 3.3 (3.3.7; moved from 3.1 on 2026-12-10) | 3.1 (parallel route named only) |
| `layout.tsx`, `page.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`, `default.tsx` | 3.1, 3.3 | 3.1 |
| Server Component (Next.js sense) | 3.2 | 3.1 (one sentence: "a component that runs on the server") |
| Client Component (Next.js sense); `"use client"` directive | 3.2 | 3.1 (term only) |
| Server / Client Component boundary | 3.2 | 3.1 |
| serialization in RSC; React Server Function | 3.2 | 2.8 (Action as a Server Function: 3.2 explains once) |
| request-time API: `cookies()`, `headers()`, `draftMode()`, `params`, `searchParams` | 3.2 | 3.1 (params / searchParams named as input only) |
| streaming; progressive HTML | 3.3 | 3.2 |
| Suspense boundary (file-system) | 3.3 | 2.7 |
| error boundary (file-system) | 3.3 | 2.7 |
| static rendering; dynamic rendering | 3.4 | 3.1 (one sentence) |
| prerender; build-time render | 3.4 | 3.3 |
| Partial Prerendering (PPR); static shell; dynamic hole | 3.4 (3.4.7, concept; the `◐` build marker is shown in 3.5.2) | 3.5 |
| Cache Components (Next.js sense) | 3.5 | 3.4 ("some caches; Chapter 3.5") |
| `"use cache"` directive; `"use cache: private"`; `"use cache: remote"` | 3.5 | none |
| `cacheLife` profile; `cacheTag`; `partialPrefetching` (option) | 3.5 | none |
| `cacheHandlers`; `cacheMaxMemorySize` | 3.11 (moved from 3.5 on 2026-12-10; 3.5.3 names them) | 3.5 |
| in-memory cache; cache key (Next.js sense: hash of inputs) | 3.5 | 3.4 (cache key: 2.6 review for client cache) |
| cache invalidation in Next.js (`revalidateTag`, `updateTag`) | 3.5 | none |
| `refresh()` | 3.6 (moved from 3.5 on 2026-12-10; 3.5.5 names it) | 3.5 |
| SWR (stale-while-revalidate); read-your-writes ("publish-your-writes" is not used) | 3.5 | 3.4 |
| Server Action (React sense, Next.js context) | 3.6 | 2.8 (Form Actions only) |
| `<form action>` in Server Components | 3.6 | 2.8 |
| Action ID; bound argument; progressive enhancement for forms (Next.js sense) | 3.6 | none |
| `redirect()`, `notFound()` | 3.6 | 3.3 (`notFound()` named) |
| `revalidatePath()` (the call; 3.5.6 owns the glossary row and the tag-versus-path comparison) | 3.5 (3.5.6); 3.6 uses it for write paths | none |
| draft mode (`draftMode().enable()` / `disable()` in a Route Handler) | 3.7 (added 2026-12-10; 3.2.5 names `draftMode()` and points here) | 3.2 |
| Route Handler (`route.ts`); BFF (Backend-for-Frontend) | 3.7 | none |
| `connection()`; `after()`; `RouteContext` helper | 3.7 (added 2026-12-11; 3.7.3, 3.7.5, 3.7.7) | none |
| `NextRequest`, `NextResponse`, Web Streams | 3.7 | 3.8 |
| Proxy (formerly Middleware); `proxy.ts`; matcher; `NextResponse.redirect/rewrite` | 3.8 | none (until 3.8 the reader will not see the file name change) |
| optimistic check; session lookup at the edge | 3.8 | 3.6 |
| multi-tenant routing (subdomain or path) | 3.8 | 2.5 tenant context (cross-reference only) |
| `forwarded request header`; `authentication`, `authorisation`, `session`, `session stub`, `secure check`; `tenant`, `multi-tenancy`, `tenant resolution` | 3.8 (added 2026-12-11; 3.8.5, 3.8.8, 3.8.10; glossary row for the object is `Proxy (Next.js)`, 1.3.7 keeps `Proxy`) | none |
| metadata API (`metadata`, `generateMetadata`, `openGraph`, `twitter`) | 3.9 | none |
| sitemap; `robots.txt`; `sitemap.ts`; `robots.ts` | 3.9 | none |
| `next/image` (incl. `remotePatterns`, `localPatterns`, `sizes`) | 3.9 | none |
| `next/font`; font subsetting; `font-display` | 3.9 | none |
| internationalization (`next-intl` named only; `locale`, `messages`) | 3.9 | none |
| Core Web Vitals (LCP, INP, CLS, TTFB) | 3.10 | none |
| Web Vitals attribution; `onLCP`, `onINP`, `onCLS` (`web-vitals`) | 3.10 | none |
| RUM vs Synthetics; performance budget | 3.10 | 9.9 (budget forward reference) |
| self-hosting (`next start`, output tracing, `standalone` output) | 3.11 | none |
| container build for Next.js; multi-stage Dockerfile | 3.11 | none |
| security headers via Proxy and `headers()` | 3.11 | 3.8 |
| secrets (Next.js, server-only) | 3.11 | 8.11 |

Owned outside Part 03 and used here: rendering, reconciliation, Suspense, error
boundary, useOptimistic, useActionState, useFormStatus, schema validation with Standard
Schema, accessibility, virtualization, time-based `fetch` revalidation reminders, HTTP
semantics, REST design, idempotency keys, sessions and cookies, OAuth/OIDC, RBAC, CSP,
observability, supply chain. All live in the indicated Part.

Server / Client Component boundary, Server Actions, Cache Components and Proxy each
apply the term ownership rule once. A "Server Action" in Part 03 (3.6) is the same object
the Part 02 chapter 2.8 calls "Action" in the React sense, and 3.6 says so once and
cross-references 2.8.2. The Next.js-specific aspects (Action ID, bound argument,
`redirect()`, `revalidatePath()`) belong to 3.6.

## 4. Allowed before taught

Within Part 03:

| Concept | May be used before its owner | Must be avoided before its owner |
| --- | --- | --- |
| React Client Component (`"use client"`) | 3.1 may name the marker for an InteractiveMap placeholder, with one-sentence forward reference to 3.2 | until 3.2, no Client Component code |
| Server Component | 3.1 may use a page that fetches and renders JSX, with a brief "server-rendered component; Chapter 3.2" | until 3.2, no exports, no async-from-cached-revisit semantics, no `cookies()` etc. |
| `await params`, `await searchParams` | 3.1 may pass typed Props without async semantics; the wait happens in 3.1's first server-rendered page | anywhere before 3.1 |
| Suspense | 3.1 may show a static `<Suspense fallback="...">` once | until 3.3, no nested boundaries, no `use(promise)` |
| Action (React sense, Part 02) | 3.4 may use a Server Action returned from a Server Component; that was 2.8.2 | useActionState, useOptimistic inside Actions only from 3.6 |
| `useOptimistic` | only 3.6, building on 2.8 | before 3.6 |
| `cacheLife`, `cacheTag` | 3.5 only | before 3.5 (3.4 may say "no caching; chapter 3.5") |
| `"use cache"` | 3.5 only | before 3.5 |
| Proxy | 3.1 may show `proxy.ts` empty with a forward reference | matchmaking, auth, multi-tenant routing before 3.8 |
| `redirect()`, `notFound()` | `notFound()` can be used to render the boundary from 3.3; `redirect()` taught in 3.6 | `redirect` before 3.6 |
| `revalidateTag` (any form), `updateTag` | only 3.5; 3.6 calls `revalidatePath` for write paths and `refresh()` | before 3.5 |
| Edge runtime | named once in 3.8 limit paragraph; no use | full use of edge handlers before 3.11 |
| Custom cache handler (`cacheHandlers`) | named, not installed, in 3.5.3; taught in 3.11 | custom handler implementations before 3.11 |

React Compiler, Suspense and `use(promise)` come from Part 02. They may appear in any
chapter of Part 03 because they were taught before this Part, with chapter-level
cross-references only.

## 5. Toolchain and example conventions (needs approval)

The Part 02 toolchain (tsx 4.23.15, @happy-dom/global-registrator 21.0.4) extends
naturally. Verdicts for Part 03 (probed and verified 2026-12-04):

- Next.js 16.4.6 (course/versions.md). The version date on the npm registry is the
  source; cacheComponents is the new caching model, proxy.ts is the new name for the
  matched-request interceptor. No codemod is used in the book.
- React 19.3.1 and @types/react 19.3.0 stay. The `next` install resolves a matching
  `react` peer; no `react@canary` install for a tutorial app, even though Canaries are
  what Next.js 16 ships against internally (the App Router gets canary features, but
  examples use stable).
- TypeScript 6.0.3 stays. `next.config.ts` requires the optional
  `--experimental-next-config-strip-types` flag (Next.js 16 release notes, 2025-10-21).
  Run with `next dev --experimental-next-config-strip-types` and
  `next build --experimental-next-config-strip-types` (or use `next.config.mjs` for
  pure-JS configs in some examples); state the flag in the lab setups.
- Node.js 26.14.0 stays (course/versions.md pin; updated from 26.13.1 on 2026-12-10). Next.js 16 requires Node.js 20.9+; 26 is well above that.
- examples/3.X/ run as scripts inside the running web-next app or as standalone Next.js
  commands (`next dev`, `next build`, `next start`); a few short snippets run via
  `node --import tsx` when the example only demonstrates the API (for example loading
  `next/cache`'s `cacheTag` keys through a probe). Headless rendering uses Next.js's
  built-in features (`next build --debug`, `next start` + `curl`, then capture output);
  happy-dom is not used to simulate the framework.
- `npm run typecheck` in `acme-orders/` becomes `tsc && tsc -p web-next`; the
  Next.js-specific types come with the install.
- Tests for Next.js code: `node --test` (built-in) for Server-only examples (mocked
  with `vi`-style fakes; do not install Vitest here; `Port 10` introduces it). React
  component tests stay on happy-dom and `node --import tsx --test` exactly as in
  Part 02, in `acme-orders/web-next/test/`. The lab's `npm test` in `acme-orders/` runs
  both `web/` and `web-next/` suites.
- `turbopack` is the default bundler in 16. Labs use it without the flag. Mention
  `next build --webpack` once for readers who must stay on it (e.g. dropping back to
  Webpack 5 for compatibility).
- `package.json` and `package-lock.json` are added under `acme-orders/web-next/`. The
  root `package.json` is updated to add `npm --prefix acme-orders/web-next run ...`
  scripts if needed; decided during the first lab, not here.

## 6. Lab arc (acme-orders/web-next/)

Goal: a real, runnable Next.js 16 application that extends Acme Orders across three
deliveries: a customer storefront, an internal back-office staff app and a small
multi-tenant bridge. Each lab adds one of those and clears `npm test` and `npm run
typecheck` in `acme-orders/`.

Constraint: `acme-orders/web/src/domain/` is the shared domain layer (Money,
Product, Cart, Order, Money formatter, currency / locale types, mock tenant list).
The web-next app reuses it through a relative import. This requires only that
`web/src/domain/` has no Node-only dependencies; no extra package is added at the root
to share types. If a name or path changes, the Part 03 plan keeps the rename to a
`web-next/src/acme-shared/` re-export file inside one lab, never scattered refactors.

Note (decision 2026-12-10): chapters 3.1-3.5 do not reuse `web/src/domain/`. `web-next` has
its own small `src/products` catalog, because the lab only needs a product list and a cart
count, and a shared import would have forced a tsconfig and bundling decision before the
chapter that needs it. The reuse (Money, the checkout schema from
`web/src/checkout/schema.ts`) is decided in the 3.6 lab, by a relative import or by the
`web-next/src/acme-shared/` re-export file; no new file is added under `acme-orders/web`.

| Chapter | Lab adds | Creates / changes | Needs from earlier |
| --- | --- | --- | --- |
| 3.1 | Next.js scaffolding: `create-next-app` (manual flag list, no Tailwind), `app/` with one route group `(shop)`, `not-found.tsx`, two placeholder `page.tsx` and the first `layout.tsx`. | creates `web-next/package.json`, `web-next/next.config.ts`, `web-next/tsconfig.json`, `web-next/app/layout.tsx`, `web-next/app/page.tsx`, `web-next/app/(shop)/catalog/page.tsx`, `web-next/app/(shop)/catalog/_components/ProductGrid.tsx` (placeholder Server Component), `web-next/app/not-found.tsx`; changes `acme-orders/package.json` (`scripts.dev:web-next`, `build:web-next`, `typecheck.globs`) | acme-orders `web/src/domain/money.ts` and the Vite app (read-only) |
| 3.2 | Real Server Components: catalog page reads products from a Server Component; ProductCard is a Server Component that calls `getProduct(id)`; one Client Component `AddToCartButton` with `"use client"`; root layout reads `cookies()` to set a tenant header; first boundary and a boundary fix walk-through. | creates `web-next/app/(shop)/catalog/[sku]/page.tsx`, `web-next/app/(shop)/cart/page.tsx`, `web-next/src/products/getProduct.ts` (Server Component), `web-next/src/products/listProducts.ts`, `web-next/src/ui/AddToCartButton.tsx`; changes layout, catalog page | 3.1 |
| 3.3 | Layouts: nested `app/(shop)/layout.tsx` for the storefront chrome (header, footer); `app/(backoffice)/layout.tsx` for staff; `app/(shop)/loading.tsx` with a `<Skeleton />` only; `app/(shop)/error.tsx` (must be a Client Component); `not-found.tsx` from layout placement; `default.tsx` for one parallel slot. | creates `web-next/app/(backoffice)/page.tsx` placeholder, `web-next/app/(shop)/error.tsx`, `web-next/app/(shop)/loading.tsx`, `web-next/app/(backoffice)/staff/orders/page.tsx`, `web-next/src/ui/Skeleton.tsx`; changes shop layout | 3.1, 3.2 |
| 3.4 | Data fetching and rendering: a route that reads `searchParams` for a category filter and is statically rendered by default; a forced-dynamic route with `cookies()` that opts out of static rendering; a mixed page that prerenders a static shell and reads recent orders in a `<Suspense>` boundary; a request-time "Last viewed" tick (re-reads on every request without leaking the data into the prerender). | creates `web-next/app/(shop)/catalog/page.tsx` (with typed `searchParams`), `web-next/app/(backoffice)/staff/orders/[orderId]/page.tsx`, `web-next/src/orders/getOrder.ts`, `web-next/src/orders/recentOrders.ts`; new `web-next/src/render/static-or-dynamic.md` short reference | 3.1-3.3 |
| 3.5 | Amended 2026-12-10 to match the delivered chapter and decisions.md (2026-12-04): Cache Components is taught in the fixtures `examples/3.5/cache-app` and `examples/3.5/config-app` (`cacheComponents: true`, `"use cache"` with `cacheTag`, `revalidateTag` profiles, `revalidatePath`, a Server Action that calls `updateTag`, the `◐` shell, the cache key, the in-memory cache restart, `"use cache: private"` and `"use cache: remote"`, and the segment-config probes), each with a `probe*.sh` script. `web-next` is not changed in 3.5: its root layout reads the tenant cookie, which hits the blocking-prerender rule, so the adoption moves to 3.6. `cacheHandlers` and `cacheMaxMemorySize` move to 3.11. | creates `examples/3.5/cache-app/*` and `examples/3.5/config-app/*` (no files under `web-next/` in 3.5) | 3.4 |
| 3.6 | One Server Action per flow: `addToCart` (bound `productId`); `updateQuantity`; `checkoutOrder` with the Acme Zod `Standard Schema` (re-imported from `web/src/checkout/schema.ts`); `redirect('/cart/thanks')`; `updateTag('cart:tenant:<id>')` after write; one form is plain HTML (`<form action={addToCart}>`); one form uses `useActionState` for inline errors; one uses `useOptimistic` for the "Adding..." pill in the catalog; `revalidatePath('/shop/catalog')` after a price change. Adds a 3-step e2e walkthrough: bind -> submit -> invalidation. Also adopts Cache Components in `web-next` (moved from 3.5): `cacheComponents` and `partialPrefetching` in `next.config.ts`, the root-layout tenant cookie read wrapped in `<Suspense>`, `"use cache"` with `cacheLife` and `cacheTag` on the product reads (`web-next/src/cache/*`), the `updateTag` action, and `refresh()` (owned here). | creates `web-next/app/actions.ts`, `web-next/app/(shop)/catalog/_components/CatalogForm.tsx`, `web-next/app/(shop)/cart/_components/CheckoutForm.tsx`, `web-next/src/checkout/checkoutAction.ts`; deletes the preview Action added in 3.5; tests in `web-next/test/forms.test.mjs` | 3.2, 3.3, 3.5 |
| 3.7 | A `route.ts` to back the storefront: `GET /api/products` (JSON), `POST /api/orders` (idempotency-key aware), `GET /api/health` for the 3.11 probe; one Route Handler uses Web Streams for a chunked response; one returns a 404 with `NextResponse.json`; one uses a request-time `cookies()` to read the tenant; an empty 401 example explains why a Route Handler is not the place for end-user authentication (links to 3.8). | creates `web-next/app/api/products/route.ts`, `web-next/app/api/orders/route.ts`, `web-next/app/api/health/route.ts`; switches the catalog and cart hydration calls to use plain `fetch` against those routes for the in-process backend; tests in `web-next/test/api.test.mjs` (amended 2026-12-11: `api.test.mts`; the catalog and cart Server Components keep calling shared functions, a Client Component consumes the routes; shared in-memory state moves to a `globalThis` singleton; no `web-next` route uses Web Streams (fifth deviation, review 2026-12-11); see course/plans/chapter-3.7.md) | 3.4, 3.6 |
| 3.8 | `proxy.ts` at the project root: matcher for `/_shop/:path*` and `/api/orders/:path*`; reads the cookie, rejects writes without `Idempotency-Key`, sets `x-tenant-id` header for the App Router; rewrites `/old-products` to `/catalog` for one path; a 302 redirect for unauthenticated `/backoffice` requests to `/sign-in`; one section explains "deliberately does not run 'use cache' and 'use server'" with reference to Next.js docs. Sign-in route is a stub (real session authentication belongs to 8.6 and 8.8). | creates `web-next/proxy.ts`, `web-next/src/auth/session.ts` (cookie-only stub); changes `app/(backoffice)/layout.tsx` to call `redirect('/sign-in')` if unauthenticated | 3.3, 3.7 |
| 3.9 | Metadata API: `metadata`, `generateMetadata` per product, OpenGraph image, `robots.ts` and `sitemap.ts`; `next/image` for the product hero with `sizes` and `<Image fill>`; one `dangerouslyAllowLocalIP` example showing why it is off by default; `next/font` for one Google font with `display: 'swap'` and a `font-display: swap` CSS check; i18n via `next-intl` (named only, one install line, two `messages/en.json` / `messages/ja.json` files, no full i18n tour). | creates `web-next/app/(shop)/catalog/[sku]/opengraph-image.tsx`, `web-next/app/robots.ts`, `web-next/app/sitemap.ts`, `web-next/src/i18n/en.json`, `web-next/src/i18n/ja.json`, `web-next/src/ui/ProductImage.tsx`; changes layout to use `next/font` | 3.2, 3.3 |
| 3.10 | Performance tour: server-rendered HTML on first load (curl), client-side hydration visible in DevTools Network (described, not pasted); `web-vitals` reporting in a tiny `WebVitalsReporter.tsx` Client Component; Lighthouse-driven changes scoped to this chapter (manual score from a recorded run); two re-render / re-fetch reductions, citing the rule from Chapter 2.10 ("measure, then fix what measured"); a flow that goes from LCP 2.8s to LCP 1.2s through the changes documented in 3.5, 3.6, 3.9. | creates `web-next/src/perf/WebVitalsReporter.tsx`, `web-next/scripts/perf-notes.md` (ledger only); no new dependencies installed in acme-orders | 3.5, 3.6, 3.9 |
| 3.11 | Production deploy: `npm run build:web-next`; output trace (`next build --experimental-next-config-strip-types --debug`); `standalone` output; a tiny Dockerfile for `node:26-bookworm-slim`; smoke test (`curl` against `next start --port 3001`); security headers via `proxy.ts` (`Strict-Transport-Security`, `Content-Security-Policy`, `Referrer-Policy`); secrets in `.env.local` (probed `next build` failure when the secret leaks into a Client Component bundle). | creates `acme-orders/web-next/Dockerfile`, `acme-orders/web-next/.dockerignore`, `acme-orders/web-next/scripts/probe.sh`; changes `proxy.ts` to set the security headers; one follow-up: bad header named via the official `next start` docs | 3.5, 3.6, 3.8 |

After every chapter, `npm test` and `npm run typecheck` in `acme-orders/` pass. The
running project now has two apps that share `web/src/domain/`: the Vite/React staff app
from Part 02 and the Next.js storefront from Part 03.

## 7. Word budget (prose words)

Target roughly 6,400 prose words per chapter. Each chapter lands within 5,500-7,000 and
within 10% of its budget.

| Chapter | Budget |
| --- | --- |
| 3.1 | 6,400 |
| 3.2 | 6,800 |
| 3.3 | 6,400 |
| 3.4 | 6,800 |
| 3.5 | 6,800 |
| 3.6 | 6,800 |
| 3.7 | 6,940 (raised from 6,400 on 2026-12-11, see decisions.md) |
| 3.8 | 6,400 (raised to 6,890 on 2026-12-11, see course/plans/chapter-3.8.md) |
| 3.9 | 6,400 |
| 3.10 | 6,400 |
| 3.11 | 6,400 |
| Total | 73,000 |

Part 03 is 11 chapters (the same as Part 02); the difference is mostly 3.5 (Cache
Components) and 3.6 (Server Actions), which are new since Part 02 was started. Review
findings get their budget from the headroom inside the cap, not from per-section
over-budget allowance.

## 8. Versions (verified 2026-12-04)

Pinned versions for Part 03, added to `course/versions.md`:

| Tool | Pinned | Status on 2026-12-04 | Source |
| --- | --- | --- | --- |
| Next.js | 16.4.6 | Latest 16.x. Cache Components is the new caching model (`cacheComponents: true`), `proxy.ts` is now the matched-request interceptor; the React Compiler option is `reactCompiler`, off by default. | https://nextjs.org/blog/next-16, https://www.npmjs.com/package/next |
| @next/codemod (used only in upgrade chapter, not requested here) | latest | Used only when upgrading from a 14-15 codebase; the book does not run any codemod. | https://nextjs.org/docs/app/guides/upgrading/version-16 |

Reused without change (already installed for the running project or the root
`package.json`):

| Tool | Pinned | Notes for Part 03 |
| --- | --- | --- |
| React / react-dom | 19.3.1 | Next.js 16 uses the React canary internally; the book uses stable as in Part 02 and lets Next.js patch. |
| @types/react / @types/react-dom | 19.3.0 | Match React 19.3. |
| TypeScript | 6.0.3 | `next.config.ts` requires `--experimental-next-config-strip-types`. |
| Node.js | 26.14.0 | Above Next.js 16 minimum (20.9+). |
| tanstack/react-query | 5.108.0 | Named in 3.4 only for comparison with the route-level cache. |
| zod | 4.6.7 | Re-imported from `acme-orders/web/src/checkout/schema.ts` for the 3.6 Server Action. |
| @tanstack/react-virtual | 3.14.28 | Not used in Part 03 (web tables are server-rendered); named once and superseded by server-side pagination in 3.4. |

To verify at chapter time (Decisions, logged by each chapter's writer):

- Whether next-intl is installed in the lab (3.9) or only named. Decision deferred to
  the 3.9 plan; the install line is in section 6 above as a placeholder.
- Whether `next dev --turbopackFileSystemCacheForDev` is enabled in the lab. The flag
  is beta; we will leave it off unless the writer can reproduce a save. Section 6
  leaves it out by default.
- Whether `next.config.ts` is used or `next.config.mjs`. TypeScript native config is
  ours to choose as long as examples run. Decision deferred to the 3.1 plan.
- Whether Cache Components is the default for the lab or opt-in (it is opt-in in
  Next.js 16; 3.5 makes it opt-in too and explains why).
- Whether `output: 'standalone'` is left out of `next.config.ts` or set there. Section
  6 leaves it for 3.11 only.

## 9. Guarantees

- Every example that produces output is saved under `examples/3.X/` or in
  `acme-orders/web-next/`, actually run against `next dev`, `next build` or
  `next start` (or a probe via `node --import tsx`), and its real output pasted. No
  hand-typed output. Probes are kept in `scripts/` under `web-next/` when they are run
  more than once.
- Every quoted error and every pasted command either comes from a saved file or is a
  documented limitation we mark clearly. The `Examples must not import acme-orders
  code` rule from `course/decisions.md` (2026-11-19) applies to `examples/3.X/`; the
  lab code in `web-next/` is allowed to read `../web/src/domain/`.
- `npm test` and `npm run typecheck` in `acme-orders/` pass at the end of every lab.
  The Part 03 review records the final state.
- Term ownership and cross-references match the table in section 3 and the
  cross-references script (`node scripts/check-refs.mjs`) reports no broken
  references.

## 10. Risks and open questions (flag now, decide in the chapter plan)

- **Cache Components is opt-in and was new in 16.0.0.** The 3.5 plan will measure the
  prerender output and the build timeout at 54 seconds; if a behavior differs from the
  docs on the pinned version, the section writes the actual behavior and cites the
  version page that differs.
- **`proxy.ts` is the new name.** Old `middleware.ts` still works but is deprecated;
  3.8 names Proxy only and says the old name is deprecated.
- **`output: 'standalone'` + Turbopack + React Compiler.** `next build` output size and
  cold time are sensitive to all three. 3.11 measures each in isolation and at the end
  of the lab; the prose leans on the measurements.
- **`next.config.ts` and TypeScript native.** The `--experimental-next-config-strip-types`
  flag is documented. The 3.1 lab will probe both options and pick one before the lab
  commits.
- **next-intl and i18n.** A small lab install is enough for 3.9; if the install size or
  runtime changes between the writer's session and the part review, the section notes
  it. No full i18n framework tour.
- **Sharing `web/src/domain/` between the Vite and Next.js apps.** Section 6 keeps
  the import via a relative path. If the writer finds a typecheck collision between
  the two tsconfigs, a single `web-next/src/acme-shared/` re-export shell can
  reroute the imports without touching Part 02.
