# Part 02 Plan — React

Status: draft (awaiting approval)

Written 2026-11-18. Binding for every chapter plan in Part 02 once approved. A chapter
plan that needs to deviate stops for the author.

## 1. Writing order and Part 01

Part 02 is written before Part 01, but readers read Part 01 first. So:

- Part 02 may rely on Part 01 topics as taught, citing them at chapter level
  ("see Chapter 1.6"); section-level references to Part 01 are added during the Part 01
  review, once its sections exist.
- Where a Part 01 concept is load-bearing (closures for stale state, Object.is for
  bail-outs), the section gives a one-paragraph refresher plus the reference, so the
  text is correct even before Part 01 is written.
- Part 02 labs must not depend on code from Part 01 labs, because it does not exist yet.
  Everything the React app needs lives under acme-orders/web/ (see section 5).
  Constraint for the Part 01 plan: it must not create files under acme-orders/web/, and
  if it introduces shared domain modules (money, orders) in acme-orders/src/, the Part 01
  review adds a refactor note pointing web/src/domain/ at them.

## 2. Chapter order and dependencies

The outline order works; no changes.

| Chapter | Relies on (this Part) | Relies on (other Parts) |
| --- | --- | --- |
| 2.1 Mental model: components, JSX, rendering | none | 1.1 closures, 1.8 ESM, 1.10 TS basics |
| 2.2 Reconciliation, keys, identity | 2.1 | 1.5 arrays, Map |
| 2.3 State: useState, useReducer | 2.1, 2.2 (identity resets state) | 1.1 closures, 1.3 immutability, 1.4 Object.is |
| 2.4 Effects, refs, external systems | 2.3 | 1.6 event loop, 1.7 AbortController, 1.9 leaks |
| 2.5 Context, composition, patterns | 2.3, 2.4 (custom hooks) | 1.11 generics (generic components) |
| 2.6 Server state and data fetching | 2.4 (why not effects), 2.5 (provider) | 1.6 promises, 1.7 errors, 1.12 validation |
| 2.7 Suspense, transitions, concurrency | 2.6 (data to suspend on) | 1.6 promises |
| 2.8 Forms and actions | 2.3 (controlled inputs), 2.7 (transitions) | 1.12 runtime validation |
| 2.9 Client state at scale | 2.3, 2.5 (context limits), 2.6 | 1.3 proxies (Immer mention) |
| 2.10 Performance | all of 2.1-2.9 | 1.4 Object.is, 1.9 memory |
| 2.11 Accessibility, styling, design systems | 2.4 (refs/focus), 2.5 (compound comps) | none |

## 3. Term ownership

Each term is defined in exactly one chapter. "Earlier mentions" may name the term with a
forward reference ("see Chapter 2.7") and at most one plain-language sentence; they may
not teach it.

| Term | Owner | Earlier mentions allowed in |
| --- | --- | --- |
| component (function component) | 2.1 | none |
| JSX, JSX transform | 2.1 | none |
| React element | 2.1 | none |
| props, children prop | 2.1 | none |
| rendering; render phase vs commit phase | 2.1 | none |
| root (createRoot), hydration (term only) | 2.1 | none |
| pure rendering (idempotent components) | 2.1 | none |
| Strict Mode | 2.1 | none (2.4 extends: double-invoked effects) |
| Vite (dev server, build) | 2.1 | none |
| JSX escaping of text | 2.1 | none (XSS itself: Chapter 8.3) |
| reconciliation | 2.2 | 2.1 |
| virtual DOM (as a term, and why it misleads) | 2.2 | 2.1 |
| key; component identity; state reset by key | 2.2 | 2.1 |
| Fragment | 2.2 | 2.1 |
| state, useState, updater function | 2.3 | 2.1, 2.2 |
| hook; Rules of Hooks | 2.3 | 2.1, 2.2 |
| batching | 2.3 | 2.2 |
| useReducer, reducer, action (reducer sense) | 2.3 | none |
| immutable update | 2.3 | none |
| derived state; lifting state up | 2.3 | none |
| controlled vs uncontrolled input | 2.3 | none (2.8 extends) |
| effect, useEffect, dependency array, cleanup | 2.4 | 2.1, 2.3 |
| useLayoutEffect | 2.4 | none |
| ref, useRef, ref as a prop, ref callback | 2.4 | 2.2 |
| useImperativeHandle | 2.4 | none |
| useEffectEvent | 2.4 | none |
| Fragment refs (FragmentInstance) | 2.4 | none |
| custom hook | 2.4 | 2.3 |
| race condition in effects (stale response) | 2.4 | none |
| context, createContext, `<Context>` provider, use(context) | 2.5 | 2.3 (prop drilling) |
| prop drilling | 2.5 | 2.3 |
| composition; render props; compound components; HOC | 2.5 | none |
| server state vs client state | 2.6 | 2.4, 2.5 |
| TanStack Query; query key; staleTime; gcTime | 2.6 | 2.4 |
| cache invalidation (client cache) | 2.6 | none (server caching: Chapter 6.11) |
| mutation; optimistic update (concept) | 2.6 | none (2.8 owns useOptimistic) |
| request waterfall; prefetching; deduplication | 2.6 | 2.4 |
| Suspense, fallback, suspending | 2.7 | 2.6 |
| use(promise) | 2.7 | 2.5 (use(context) only) |
| error boundary | 2.7 | 2.6 |
| transition, startTransition, useTransition | 2.7 | 2.6 |
| useDeferredValue | 2.7 | none |
| concurrent rendering; tearing (term) | 2.7 | none (2.9 shows tearing in stores) |
| lazy (code-split components) | 2.7 | none (2.10 measures it) |
| Activity | 2.7 | none |
| ViewTransition, addTransitionType | 2.7 | none |
| Action (React sense); form action prop | 2.8 | 2.7 |
| useActionState, useFormStatus, useOptimistic | 2.8 | 2.6 (optimistic concept) |
| progressive enhancement | 2.8 | none (Server Actions: Chapter 3.6) |
| schema validation in forms (Standard Schema) | 2.8 | 2.6 (parsing responses) |
| external store; useSyncExternalStore; selector | 2.9 | 2.4, 2.7 |
| Zustand; Redux Toolkit; Immer | 2.9 | none |
| state colocation; URL as state | 2.9 | 2.3 |
| React Compiler | 2.10 | 2.3, 2.5 (one sentence each) |
| memo, useMemo, useCallback | 2.10 | 2.5 |
| Profiler API (onRender), React DevTools Profiler | 2.10 | none |
| virtualization (windowing) | 2.10 | none |
| accessible name; ARIA roles; semantic HTML | 2.11 | 2.8 (labels only) |
| focus management; keyboard navigation | 2.11 | 2.4 (focus() via ref only) |
| CSS Modules; design tokens; design system | 2.11 | none |

Owned outside Part 02 and only used here: closures (1.1), this (1.2), immutability and
proxies (1.3), Object.is (1.4), Map/Set (1.5), event loop, promises, microtasks (1.6),
AbortController (1.7), ESM and bundling (1.8), memory leaks (1.9), TypeScript (1.10-1.12,
including runtime validation with Zod in 1.12), Server Components (3.2), Server Actions
(3.6), Core Web Vitals (3.10), XSS (8.3), Vitest and Testing Library (10.5),
Playwright (10.6), design systems at scale (9.10).

## 4. Allowed before taught

TypeScript: readers have finished Part 01, so Part 02 uses TypeScript freely, including
generics (Chapter 1.11) for generic components and hooks. Nothing to avoid.

Within Part 02:

| Concept | May be used before its owner | Must be avoided before its owner |
| --- | --- | --- |
| useState | 2.1 lab may not; 2.2 may use it with one line ("state that survives renders; Chapter 2.3") to show identity | useReducer before 2.3 |
| useEffect | none | everywhere before 2.4, including "fetch in an effect" demos |
| useRef | 2.2 may show an input keeping focus only via the DOM, without refs | refs before 2.4 |
| context | none | before 2.5 (pass props instead) |
| TanStack Query | none | before 2.6 |
| Suspense | 2.6 may say "query can suspend; Chapter 2.7" | suspense mode before 2.7 |
| transitions | none | startTransition before 2.7 |
| useOptimistic, useActionState | none | before 2.8 |
| memo, useMemo, useCallback | 2.5 may mention memoizing a context value with a forward reference | any memoization advice before 2.10 |
| React Compiler | none (the lab enables it in 2.10, not before) | before 2.10 |
| Server Components, "use server" | one-sentence forward reference to Part 03 | any code using them |

## 5. Toolchain and example conventions (needs approval)

Node.js type stripping cannot run .tsx or JSX ("`.tsx` files are unsupported",
https://nodejs.org/api/typescript.html). Proposed, tested in a prototype on 2026-11-18:

- Examples: `examples/2.X/*.tsx`, run headlessly with
  `node --import tsx examples/2.1/greeting.tsx` (tsx 4.23.15). Server rendering uses
  react-dom/server; client rendering uses react-dom/client inside a happy-dom window
  (@happy-dom/global-registrator 21.0.4) with `act`. The pasted output is the console
  output, for example `<p class="greeting">Hello, <!-- -->Acme</p>`.
- Behavior only visible in a browser (animation, layout, DevTools) gets no pasted
  output; the text says how to see it in the Vite dev server. No invented screenshots.
- Type checking: a second config `examples/tsconfig.react.json` (jsx "react-jsx", lib
  adds "dom" and "dom.iterable") for examples/2.*; npm run typecheck:examples runs both.
- Tests: still node:test, run as `node --import tsx --test`; DOM via happy-dom.
  Vitest and Testing Library stay in Part 10 (Chapter 10.5 rewrites a few of these tests
  as its motivation).
- Supersedes for Part 02 the decision ".mts run directly with Node type stripping"
  (React files only; non-React code stays .mts).

## 6. Lab arc (acme-orders/web/)

One Vite + React single-page app for Acme Orders staff and customers, inside the
existing acme-orders package (no workspaces yet). Domain code it needs lives in
web/src/domain/. Every chapter ends with `npm test` and `npm run typecheck` passing in
acme-orders/.

| Chapter | Lab adds | Creates / changes | Needs from earlier |
| --- | --- | --- | --- |
| 2.1 | App shell and static product catalog | creates web/index.html, web/vite.config.ts, web/tsconfig.json, web/src/main.tsx, web/src/App.tsx, web/src/domain/money.ts (format integer minor units), web/src/catalog/ProductCard.tsx, ProductList.tsx, web/test/render.tsx (happy-dom + act helper); changes package.json (deps, scripts dev:web, build:web, test, typecheck) | health.mts only |
| 2.2 | Cart line list with stable keys; bug-fix of an index-key bug | creates web/src/cart/CartLines.tsx + test | 2.1 |
| 2.3 | Cart logic with useReducer; totals with a named rounding policy | creates web/src/cart/cartReducer.ts + test, web/src/cart/Cart.tsx; changes App.tsx | 2.2 |
| 2.4 | Cart persisted per tenant in localStorage; focus after add-to-cart | creates web/src/hooks/useLocalStorageState.ts + test; changes Cart.tsx | 2.3 |
| 2.5 | Tenant context (tenant id, currency, locale); compound OrderTable | creates web/src/tenant/TenantContext.tsx, web/src/orders/OrderTable.tsx + tests; changes money.ts callers to read currency from context | 2.4 |
| 2.6 | In-process fake API with latency and failures; product and order queries, place-order mutation | creates web/src/api/fake-server.ts, web/src/api/client.ts, web/src/api/queries.ts + tests; changes ProductList.tsx, OrderTable.tsx | 2.5 |
| 2.7 | Order history with Suspense boundaries, error boundary, deferred search, lazy order details | creates web/src/orders/OrderHistory.tsx, web/src/ui/ErrorBoundary.tsx + tests; changes App.tsx | 2.6 |
| 2.8 | Checkout form: useActionState, useOptimistic, Zod (Standard Schema) validation | creates web/src/checkout/CheckoutForm.tsx, web/src/checkout/schema.ts + tests | 2.6, 2.7 |
| 2.9 | Move cart and UI preferences to a Zustand store; compare with a hand-written useSyncExternalStore store | creates web/src/store/cartStore.ts + test; changes Cart.tsx, CartLines.tsx; removes cart reducer wiring (reducer stays as the store's pure core) | 2.3, 2.4 |
| 2.10 | 5,000-row orders table: measure with Profiler, virtualize, enable React Compiler | creates web/src/orders/VirtualOrderTable.tsx + test, web/src/perf/measure.tsx; changes vite.config.ts | 2.5-2.9 |
| 2.11 | Design-system primitives (Button, Field, Dialog) with CSS Modules and tokens; refactor pages; accessibility tests on roles and names | creates web/src/ui/{Button,Field,Dialog}.tsx, web/src/ui/tokens.css, *.module.css + tests; changes catalog, cart, checkout components | all |

Part 03 (Next.js) is expected to build its own app and reuse web/src/ui and web/src/domain
components; that is Part 03's decision.

## 7. Word budget (prose words)

| Chapter | Budget |
| --- | --- |
| 2.1 | 6,000 |
| 2.2 | 5,800 |
| 2.3 | 6,500 |
| 2.4 | 7,000 |
| 2.5 | 6,000 |
| 2.6 | 6,800 |
| 2.7 | 6,800 |
| 2.8 | 6,500 |
| 2.9 | 6,200 |
| 2.10 | 6,500 |
| 2.11 | 6,500 |
| Total | 70,600 |

Each chapter must land within 5,500-7,000 and within 10% of its budget.

## 8. Versions

From course/versions.md (verified 2026-11-17, under 30 days old, so not re-verified):
Node.js 26.13.1, TypeScript 6.0.3, @types/node 26.6.6, React and react-dom 19.3.1.

Added for Part 02, verified on 2026-11-18 from the npm registry (rows added to
course/versions.md): @types/react 19.3.0, @types/react-dom 19.3.0, Vite 8.3.8,
@vitejs/plugin-react 6.3.0, tsx 4.23.15, @happy-dom/global-registrator 21.0.4,
@tanstack/react-query 5.108.0, Zustand 5.1.0, Redux Toolkit 2.14.0 and react-redux 9.3.1
(comparison only), Zod 4.6.7, babel-plugin-react-compiler 1.0.0.

To verify at chapter time (not confirmed today):
- How React Compiler plugs into @vitejs/plugin-react 6 (its peer list names
  @rolldown/plugin-babel); verify on react.dev and the plugin README before 2.10.
- Stability of Activity and useEffectEvent (the 19.3 post lists bug fixes for both but
  does not say when they became stable); verify on react.dev before 2.4 and 2.7.
- Whether Zod 4.6 implements Standard Schema 1.1; verify before 2.8.
