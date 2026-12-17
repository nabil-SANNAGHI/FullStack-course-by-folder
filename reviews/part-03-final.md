# Part 03 Review (FINAL, chapters 3.1-3.11) - Next.js

Date: 2026-12-16. Scope: book/03-nextjs (11 chapters, 162 section files), acme-orders/web-next,
examples/3.1-3.11, course/glossary.md, against course/plans/part-03.md, the chapter plans and
reviews 3.1-3.11, and the interim review reviews/part-03.md. Node.js 26.14.0, Next.js 16.4.6.
Reviewer edited no book, code, plan or course file and made no commit; the only changes are this
file (new) and one pointer line at the top of reviews/part-03.md. Every run was done in a scratch
copy of acme-orders outside the repository (the 2.6 re-run in a scratch copy of the root
`node_modules`); no server was left running; no `pkill`; no Docker daemon was used. nextjs.org was
not fetched: no claim below was checked against the official site.

## Summary

- Gates, all run now: `node scripts/check-book.mjs` (475 files, no problems);
  `node scripts/check-refs.mjs` (2,984 references, 0 broken, 131 forward);
  `npm run typecheck:examples` (both tsconfigs ok); `cd site && npm test` (14 pass); in a scratch
  copy of acme-orders: `npm run typecheck` (tsc, web, web-next clean), `npm test` (306 tests,
  306 pass, 0 fail), `npm run build:web-next` (builds; route table identical to the one printed
  in 3.9.10, 3.9.11, 3.10.10 and 3.11.11).
- Findings: 1 High, 8 Medium, 13 Low. Nothing is a build, test or reference failure. The High is a
  Part-level promise (lab arc and term plan) that 3.6 did not deliver and nobody recorded.
- Per-chapter resolved findings were not repeated (3.6-3.11 resolution tables checked: all closed).
  Words: no chapter is over 7,000 (3.6 6,998, 3.8 6,997, 3.10 6,987, 3.7 6,986, 3.9 6,985,
  3.11 6,976 are the closest).
- Part 02 "calls: 1 vs 2" confirmed (M-7); the working tree has a doubled
  `node_modules/node_modules` that breaks every Part 02 React example (M-8).

## 1. Terms

Method: the plan's term table (section 3) matched against the glossary (script over the 238
glossary rows whose section is 3.x), bold definitions in all 162 files (script: same bold term in
two chapters), and a first-appearance scan of every Part 03 glossary term in earlier sections
(script, 41 hits, each read).

- Every term of the plan table has exactly one glossary row at its owner chapter, apart from the
  rows in L-1. No duplicate glossary term in 663 rows. Bold definitions are unique across
  chapters except `Server Action` (3.6.2 and 3.8.6:132, L-3).
- Moved owners agree with the table and the text: intercepting route 3.3.7, `template.tsx` 3.1.3,
  `cacheHandlers` / `cacheMaxMemorySize` 3.11.8 (3.5.3:127, 3.5.3:189, 3.5.8:43 and 3.5.15:47
  point at Chapter 3.11, and 3.11.8 teaches both), `refresh()` 3.6.8, draft mode 3.7.7
  (3.2.5:37 and 3.4.7:13 cite the 3.7.7 run), `connection()`, `after()`, `RouteContext` 3.7.
- Use before definition: all 41 early hits are the everyday sense, a plain pointer, or the
  same chapter's opening (for example "CDN" in 3.10.1:15 before 3.11.2; "self-hosting" in
  3.10.5:71 before 3.11.2; `generateMetadata` in 3.1.4:22 with "Chapter 3.9 covers it"). None
  teaches the term. "tenant" (3.2.5, 3.2.8) and "session" (3.6.7) are used with an in-line gloss
  and a pointer to 2.5 / 8.6 but no pointer to their 3.8 owner sections (Low, folded into L-1).
- L-1 (Low). Rows missing or pointing at the wrong section: (a) "prerender; build-time render"
  (plan: 3.4) has no row and no bold definition (3.1.1:18 and 3.1.2:69-72 use it in plain words,
  3.4.7:33-57 explains it in passing); (b) "session lookup at the edge" (plan: 3.8) has no row
  (3.8.15:5 uses "a session lookup"); (c) `Permissions-Policy` has its row at 3.11.13, an exercise
  that introduces the header, while 3.11.6:107-108 only lists it under "Not run"; (d) `readEnv`
  has its row at 3.11.11 but 3.11.5:73 prints and teaches it first (3.11.11:75 prints it again).
  Fix (word-neutral): re-point rows (c) and (d) to 3.11.6 / 3.11.5 or add one clause there; add
  rows (a) and (b) with section pointers only.
- L-3 (Low). 3.8.6:132 re-bolds **Server Action** ("(Section 3.6.2)" follows). Fix: unbold.
- L-4 (Low). Glossary order: the header says alphabetical; Part 03 rows out of order: "LCP
  element" before "LCP breakdown", "layer cache" before "layer (image)", "`loading.tsx` boundary"
  before "`loading.tsx` (file convention)", "next/script strategy" before "next analyze",
  "`default.tsx`" among "default ..." rows. check-book does not enforce it.

## 2. Cross-references

`check-refs`: 0 broken. Forward references out of Part 03 resolve to outline entries
(checked each target against course/outline.md): 4.4 streams and backpressure (3.7.6:9), 4.11
containers and health (3.11.3:10, 3.11.15:13), 6.7 (3.7.9:12), 6.8 (3.8.10:6), 7.1-7.7 (3.7.8,
3.7.9, 3.7.6:314), 8.3 CSP (3.11.7:78), 8.4 CSRF and CORS (3.7.4:311, 3.7.8:41, 3.8.4:190), 8.5
SSRF (3.9.7:10, 3.9.7:155), 8.6, 8.8, 8.10 (3.6.7:12, 3.8.8:5, 3.8.9:145), 8.11 secrets
(3.11.5:13, 3.11.11:113), 9.3 CDN and reverse proxy (3.8.10:146, 3.11.9:13), 9.7 observability
(3.10.2:114, 3.10.3:143, 3.10.3:190), 9.9 budgets (3.10.4). All 19 targets exist; their outline
titles fit the claim.

Spot checks of earlier chapters pointing into 3.6-3.11, all true:
- 3.5.3:127-128, 3.5.3:189-190, 3.5.8:43-44, 3.5.15:47: `cacheHandlers` and a shared handler are
  Chapter 3.11; 3.11.8 runs `cacheMaxMemorySize` 0, 1024 and default and a file handler.
- 3.5.5:131, 3.5.5:139: `refresh()` is Chapter 3.6 (3.6.8 owns it, with the same caveat).
- 3.2.5:37 and 3.4.7:13: `draftMode()` did not change the marker, Section 3.7.7 (3.7.7:108 and
  3.7.7:167 say so).
- 3.4.7:65-78: PPR is what `cacheComponents` turns on, "web-next cannot show it yet": time-bound
  and true; 3.5.2 prints `◐` and 3.6.10 turns it on in the lab. 3.10.6:13 and 3.10.11:167 ("b
  without Cache Components") are consistent with 3.4.7 and 3.5.2.
- 3.3.9:23 and 3.2.8:56 "every route stays dynamic" are time-bound; 3.5.7:34, 3.5.9:32 and
  3.6.10:15 explain that the same root-layout cookie read fails the build once Cache Components
  is on (3.6.10:33 prints the error). Consistent.
- 3.6.11:344 and 3.8.11:55 agree on the `getTenant()` change (cookie, then `x-tenant-id`); the
  code in 3.8.11:41 equals `src/shop/session.ts`.

## 3. Recurring facts across chapters

- web-next route table: 3.9.10:283, 3.9.11:306 print the same 17 routes as the build run now
  (`◐ /`, `/_not-found`, `/backoffice`, `/backoffice/publish`, `/cart`, `/catalog` 1m/1h,
  `/catalog/[sku]`, `/sign-in`, `/staff/orders`; `○ /api/products`, `/robots.txt`; `ƒ
  /api/health`, `/api/orders`, `/api/products/[sku]`, `/catalog/[sku]/opengraph-image-14t1q6`,
  `/sitemap.xml`; `ƒ Proxy (Middleware)`). 3.10.10:129 and 3.11.11:332 say "equals Section
  3.9.11" and print the Next line and the Proxy line. Earlier tables (3.6.10:256, 3.7.10:160,
  3.8.11:283) differ only by routes added later; 3.6.11:342-345 says so.
- Test counts: 253 (Part 01) -> 256 -> 261 (3.6.10, 3.6.11: "256 before ... added 5") -> 275
  (3.7.11:473) -> 281 (3.8.11:259) -> 288 and 293 (3.9.10:75, 3.9.11:289) -> 296, 299
  (3.10.10:122, 3.10.11:76) -> 306 (3.11.11:329). Arithmetic closes; the run now gives 306.
  Only 3.2.7 still pastes the real "pass 192" of its time (accepted in the interim review).
- Versions: every `::: version` box and every inline version names Next.js 16.4.6 (98), React
  19.3.1, Node.js 26.14.0 (40), TypeScript 6.0.3, Chrome 158.0.8127.36, Playwright 1.63.0,
  Docker 29.9.3, nginx 1.30.9, Lighthouse 13.8.0, web-vitals 6.2.3, curl 8.5.0, matching
  course/versions.md and `web-next/package.json`. Other numbers are historical ("Next.js 13.2.0",
  "15.2.0", 3.9.2:170, 3.9.3:189) or a scaffold quote (3.1.6:27, "React 19.3.0"). No stale
  26.13.1 left in Part 03 (one historical mention in 2.1.7:421). `jq` (3.8.9:24, 3.8.9:32) has no
  versions.md row and no install note (L-9).
- `getTenant` / `x-tenant-id` / Proxy matcher: the lab `proxy.ts`, 3.8.11:136 and 3.8.15 agree
  on the matcher `/((?!_next/static|_next/image|favicon.ico).*)`; the other matchers in 3.8.3-3.8.7
  and the exercise in 3.8.15:121 are fixtures. `x-tenant-id` is set, not appended, in
  `proxy.ts` and 3.8.5. 3.8.10:37 gives host, path prefix, cookie, "public" as precedence for the
  fixture; the lab's `resolveTenant` is cookie only (the text calls it "this code's choice").
- CSP: 3.8 has none; 3.9.6:149-176 prints the optimizer's own `script-src 'none'` policy for
  images; 3.11.7 and 3.11.11:244 teach the page policy (Report-Only `script-src 'self'`, then
  `'unsafe-inline'`). No contradiction. The Part plan row 3.11 says the headers come "via
  `proxy.ts`"; the lab uses `headers()` in `next.config.ts` (3.11.6 shows both and runs the
  Proxy misses). Recorded in chapter-3.11.md deviation 2, not in the Part plan (M-1).
- Dockerfile and standalone: `web-next/Dockerfile` equals the block printed in 3.11.10:25 (script
  check, 0 lines differ); `output: "standalone"` is in `web-next/next.config.ts`;
  `examples/3.10/perf-app` has no `output` and no Dockerfile and 3.10 never claims either; its
  `next.config.ts` otherwise equals the lab's (Cache Components, `partialPrefetching`, local image
  pattern), so the 3.10 numbers were taken before `standalone` and `headers()` existed in the lab,
  which does not affect them.
- "Prerendered value frozen": see M-2.
- Statements checked and not contradicted: 3.2.5 (`cookies()` forces `ƒ`) versus 3.5.7; 3.1.7
  (`dynamicParams`) versus 3.5.2:158 only conditionally (L-6); 3.4.7 `force-dynamic` the same;
  3.7.5:218-220 mentions `export const revalidate` as "not run" while 3.5.2:158 says segment
  configs fail the build under Cache Components (consistent: 3.7.5 does not claim it works).

## 4. Lab arc (acme-orders/web-next after 3.11)

`web-next` has 9 test files, `Dockerfile`, `.dockerignore`, `instrumentation.ts`, `proxy.ts`,
17 routes, `src/` modules for products, shop, auth, api, orders, seo, i18n, fonts, perf, security
and config; `npm test` at the acme-orders root runs `{src,web,web-next/test}` (306), `typecheck`
runs `tsc && tsc -p web && tsc -p web-next`. Each chapter's lab text matches the tree for the
files I compared (Dockerfile, `proxy.ts`, `session.ts`; all other labs were reviewed in their
chapter reviews). Against the Part plan section 6:

- **H-1 (High). The 3.6 lab row of the Part plan was not delivered and the deviation was never
  recorded.** Plan row 3.6 (course/plans/part-03.md:219) promises `addToCart` with a bound
  `productId`, `updateQuantity`, `checkoutOrder` with the Acme Zod Standard Schema re-imported
  from `web/src/checkout/schema.ts`, `redirect('/cart/thanks')`, `CheckoutForm.tsx`,
  `src/checkout/checkoutAction.ts`, a `useOptimistic` "Adding..." pill, `revalidatePath` after a
  price change and `web-next/test/forms.test.mjs`. Delivered: `addToCartAction` and
  `publishProductAction` (`src/shop/actions.ts`), `src/shop/schema.ts` and `publishSchema.ts`
  with Zod used directly, `test/cart.test.mts` and `publish.test.mts`. The chapter plan
  (course/plans/chapter-3.6.md:46-50) states the new lab without calling it a deviation and
  decisions.md has no entry about checkout, `updateQuantity`, `useOptimistic` or the shared
  domain. Consequences, all checkable:
  - `useOptimistic` appears nowhere in Part 03 (`grep -c useOptimistic book/03-nextjs` is 0); the
    plan says "only 3.6, building on 2.8" and the quiz and interview in 3.6 have no question on
    it, so the Next.js side of the optimistic-update pattern is untaught.
  - `/cart` is still `<h1>Cart</h1>` (`app/(shop)/cart/page.tsx`); 3.6.10:350 says it "stays a
    placeholder until a later chapter" and no later chapter replaces it. There is no checkout
    flow in the running project, and no use of `redirect()` in a form flow beyond the 3.6.9
    fixture.
  - `web-next` imports nothing from `acme-orders/web`: `grep "web/src"` over `src app test
    next.config.ts proxy.ts tsconfig.json` is empty. The plan's closing sentence of section 6
    ("two apps that share `web/src/domain/`") and its note of 2026-12-10 ("the reuse ... is
    decided in the 3.6 lab, by a relative import or by the `acme-shared/` re-export file") are
    unfulfilled and not closed by any decision. The Part 02 checkout schema, taught as the
    Standard Schema example in 2.8, is never reused.
  Fix (no new prose needed): record the deviation in decisions.md and amend plan row 3.6 and the
  section 6 closing sentence; decide whether a 3.6 or 3.7 follow-up (exercise, not chapter text)
  should add `useOptimistic` and the cart page. If the author wants the content, it needs
  roughly 300 words in 3.6 (6,998) or a replacement of existing prose: not word-neutral.
- Plan rows 3.8-3.11 and the budget table were not amended (M-1). Delivered labs follow the
  chapter plans, which list their deviations.
- Everything the plan promises for 3.1-3.5 and 3.7 is delivered or amended (interim review).
- Leftover file: `app/(backoffice)/page.tsx` still exists (see M-3).
- `acme-orders/README.md` still describes only `src/` and `web/` (L-8).

## 5. Words (node scripts/word-count.mjs)

| Chapter | Prose words | Part plan budget | Difference | Cap room |
| --- | --- | --- | --- | --- |
| 3.1 | 6,957 | 6,400 | +8.7% | 43 |
| 3.2 | 5,994 | 6,800 | -11.9% | 1,006 |
| 3.3 | 5,940 | 6,400 | -7.2% | 1,060 |
| 3.4 | 5,737 | 6,800 | -15.6% | 1,263 |
| 3.5 | 6,973 | 6,800 | +2.5% | 27 |
| 3.6 | 6,998 | 6,800 | +2.9% | 2 |
| 3.7 | 6,986 | 6,940 | +0.7% | 14 |
| 3.8 | 6,997 | 6,890 | +1.6% | 3 |
| 3.9 | 6,985 | 6,400 | +9.1% | 15 |
| 3.10 | 6,987 | 6,400 | +9.2% | 13 |
| 3.11 | 6,976 | 6,400 | +9.0% | 24 |
| Part | 73,530 | 73,000 | +0.7% | |

- No chapter is over 7,000; all are inside 5,500-7,000. Within 10% of the budget: all except 3.2
  and 3.4 (accepted by interim decision 4: no padding). 3.9 to 3.11 sit 9.0-9.2% above a Part
  plan budget of 6,400 that was never raised (the chapter plans say 6,660, 6,560 and 6,510): inside
  the rule, but a chapter plan that exceeds its Part budget by this much has not been logged as a
  deviation (M-1, L-10).
- Eight chapters are within 45 words of the cap (3.1 43, 3.5 27, 3.6 2, 3.7 14, 3.8 3, 3.9 15,
  3.10 13, 3.11 24): every fix below that touches prose in them must be word-neutral.

## 6. Open items and "not run" claims

### 6.1 Earlier open items

- Part 02 "calls: 1 vs 2": CONFIRMED (M-7). Run twice on a clean copy of the root
  `node_modules` (`node --import tsx examples/2.6/clinic-test-retries.tsx`), Node.js 26.14.0:
  `retry: false: error after 0 s (calls: 1)`, `default retry: after 1 s still pending (calls:
  1)`, `default retry: error after 7 s (calls: 4)`. Section 2.6.8:160 prints `(calls: 2)` on
  the second line. Not fixed (out of scope). Cause not investigated.
- Part 01 open items (reviews/part-01.md "Needs author decision"): items 1 (Part 02 "add Section
  1.11.x at first use" list), 2 (2.4.1, 2.5.1, 2.6.1 prerequisite lists still say "Chapter
  1.11": confirmed 2.4.1:48, 2.5.1:48, 2.6.1:46), 3 (type guard two sections) and 4 (about 290
  chapter-level citations) remain open and undecided; item 5 (Part 02 boxes on 26.13.1) is
  resolved: all Part 02 boxes now say 26.14.0.
- Interim review items: all RESOLVED; 3.2.7 "pass 192" remains by decision.
- Chapter reviews 3.6-3.11: every finding marked fixed or decided; the 3.10 and 3.11 resolution
  tables were checked against the files (3.10.2 "68 and 476 ms", 3.11.4:120-129 "do not rely on a
  prerendered read being frozen", glossary rows `ARG`, BuildKit, CDN, SRI present).

### 6.2 Consolidated "not run", "untested" and "cause unknown" claims

Collected from the `::: version` boxes (144 "not run/tested" lines) and decisions.md. Grouped by
what was not run; section numbers are where the book says so.

| Chapter / section | Not run, untested or unexplained |
| --- | --- |
| 3.5.2 | Browser-side effect of `partialPrefetching: true` (only the build line and the unset warning were observed). |
| 3.5.5, 3.5.6 (via 3.6.8) | `updateTag` in a Server Action: the POST answers `2`, the next ordinary request recomputes once more (`3`); decisions.md says "left unexplained". |
| 3.6.3, 3.6.4, 3.6.5, 3.6.6, 3.6.9, 3.6.10-3.6.12 | Other browsers than Chrome 158; `next dev`; `permalink` argument; `unstable_rethrow`; the queueing of a Client Component form's submissions; a real action in `next start` for the exercises (3.6.13). |
| 3.6.8, 3.6.10 | `refresh()` outside an action; the cart stayed at 0 on the `partialPrefetching: true` catalog (cause unknown). |
| 3.6.9, 3.6.11 | With JavaScript off, `notFound()` in an action serves the default 404, not the segment file (cause unknown); the no-JS `POST` on a Cache Components route answers only the streamed holes (cause unknown, 3.6.10:322, 3.6.11:320). |
| 3.7.5, 3.7.8, 3.7.10, 3.7.12, 3.7.15 | Route and page get separate copies of one plain module, fixed with a `globalThis` singleton (cause not investigated); `draftMode` under cache: `x-nextjs-cache` says `HIT` while the page re-ran (cause not investigated, 3.7.7); `export const revalidate` on a handler (3.7.5:220); `next dev`; several instances; key expiry; CDN. |
| 3.7.6 | gzip on `application/x-ndjson` came back uncompressed (cause not investigated); backpressure only observed as "ran ahead, then stalled". |
| 3.8.2-3.8.13 | `next dev`; `src/proxy.ts` beside `src/app`; other versions; `308`; `x-forwarded-host`; a browser form post; a Route Handler fix; JavaScript off; deployment to a CDN or serverless host; the blocking-prerender error names `/_not-found` or `/cart` unpredictably (3.8.11, 3.6.10: not investigated). |
| 3.9.4-3.9.13 | A real crawler, X or Open Graph consumers; which `srcset` candidate a browser picks (no browser ran); `hostname: "**"` and redirects in image allow-lists; `twitter` tags on a real card; `next dev`. |
| 3.10.2, 3.10.3, 3.10.7, 3.10.10, 3.10.15 | The early CLS 0.0251 shift (unexplained, 3.10.7:199); a CLS of 0.0251 in four of 20 loads (cause unknown, 3.10.3:130-131); Lighthouse simulated LCP spread 0.9-1.9 s (cause not investigated); the 580 KB base chunk (not isolated, 3.10.5:78); duplicate reports, `keepalive` fallback, `instrumentation-client`, hover prefetch with `prefetch={false}`, barrel files, `optimizePackageImports`, Cache Components off with `<Suspense>` kept, DevTools panels, real devices, `next analyze` interface; the web.dev and Lighthouse docs were not fetched. |
| 3.11.2-3.11.4 | `outputFileTracingIncludes`; Alpine; the one-stage image is 1,158 MB against the plan's 1.22 GB, difference not investigated (3.11.3); BuildKit secret mounts. |
| 3.11.4 | Why the RSC payload and Chrome show the run value of a prerendered `process.env` read (React error #418 observed, cause not traced). |
| 3.11.6-3.11.9, 3.11.11 | `Permissions-Policy`, `has` and `preload` header options, HSTS behaviour (by specification, not run); cross-origin CSP blocking; a nonce on dynamic pages only; Redis or any real shared cache store; `refreshTags`; two real orchestrator instances; `next dev` for the `isDev` branch (unit test only); `serverEnv()` under a client import. |
| All of 3.1-3.11 | Every nextjs.org, web.dev and react.dev page: not fetched in 3.6-3.11 (named as "installed docs" under `web-next/node_modules/next/dist/docs`); 3.1.12:36 alone claims "all fetched on 2026-12-04". |
| 3.11.3, 3.11.9, 3.11.10, 3.11.12 | All Docker and nginx outputs were produced by the author; no reviewer re-ran them (chapter review 3.11: "not re-run", checked line by line against saved files; this review ran no Docker either). |

Chapters 3.1-3.4 carry no explicit "not run" ledger in their version boxes (the convention starts
at 3.5/3.6); the interim review recorded that nothing in 3.1-3.5 was checked against nextjs.org.

## 7. Learning arc

- Delivered as promised: App Router, segments, groups and slots (3.1, 3.3); the Server/Client
  boundary and serialization (3.2); streaming, loading, error and not-found UI (3.3); fetching,
  waterfalls and rendering modes (3.4); `"use cache"`, `cacheLife`, tags, `updateTag` and the
  blocking-prerender rule (3.5); Server Actions, authorisation inside actions, invalidation,
  errors and redirects (3.6); Route Handlers, BFF, idempotency (3.7); Proxy, optimistic check,
  tenants (3.8); metadata, SEO, images, fonts, i18n (3.9); CWV with real attribution and
  ledger (3.10); standalone, container, secrets, headers, CSP, multi-instance cache (3.11).
- Gaps against the plan or an interview-level expectation:
  - `useOptimistic` in Next.js (H-1). The plan row 3.6 and the allowed-before-taught table.
  - Server Action origin protection and CSRF (M-5).
  - Client navigation: `useRouter`, `usePathname`, `useSearchParams` (with its Suspense rule),
    `router.refresh()` and the client Router Cache are absent (zero hits for the three hooks in
    162 sections); `<Link>` prefetch is only observed in 3.8.6 and 3.10.9 (M-6).
  - Plan items never taught: the TanStack Query comparison named in 3.4 (plan section 8), the
    single mention of `next build --webpack` (plan section 5), `generateViewport` / `viewport`
    export (3.9 metadata chapter), the empty `proxy.ts` forward reference in 3.1 (harmless). Low
    (L-7).
  - The plan's 3.10 "LCP 2.8 s to 1.2 s" flow was replaced by measured ledger rows (decided in
    3.10 review, Author 1); the plan row still says it (M-1).
- Shape: every chapter has Why this matters, objectives, core sections, one or two guided labs (one in 3.1, two in every
  later chapter), clinic, exercises (6, three tiers), interview (10-12), quiz (9),
  summary with cheat sheet and further reading, and an answer key. Chapters 3.1-3.5 keep the
  interview, quiz, summary and answer key as four files; 3.6-3.11 merge them into two
  (interview-quiz; summary-answer-key) by the 3.7 plan decision, so the section counts are 13,
  14, 15, 15, 15, then 15 for all later chapters with different numbering of the same anatomy
  (L-11). Exercises are `::: exercise` callouts in 3.1, 3.2 and 3.6-3.11 and plain numbered
  items in 3.3-3.5. The quizzes show no answers; interview counts are 10, 10, 10, 11, 12, then
  12 each (inside 8-12). No chapter lacks a clinic, exercises or a summary.
- Cheat sheets and further reading: 3.1.12:36 says the links were fetched; 3.2-3.5 list nextjs.org
  URLs with no statement; 3.6-3.11 say "not fetched, shipped docs" (M-4).

## 8. Findings

### High

**H-1. 3.6 lab arc and shared-domain promise undelivered and unrecorded** (details in section 4).
Files: course/plans/part-03.md:197-206 (domain note), :219 (row 3.6), course/plans/chapter-3.6.md:
46-50, book/03-nextjs/3.6.10-lab-cart-action.md:350, `acme-orders/web-next/app/(shop)/cart/
page.tsx`. Suggested fix: decisions.md entry plus plan amendment (no word cost); the author
decides whether to add `useOptimistic` and a cart/checkout exercise (cost: words in 3.6 at 6,998,
or a swap of existing prose).

### Medium

**M-1. Plan rows and tables not amended for 3.8-3.11.** Part plan rows 3.8 (matcher
`/_shop/:path*`, `(backoffice)/layout.tsx` redirect), 3.9 (`next-intl` install line, `messages/*.json`),
3.10 ("LCP 2.8 s to 1.2 s", "no new dependencies"), 3.11 ("security headers via `proxy.ts`",
`.dockerignore`, `scripts/probe.sh`, "smoke test on port 3001") and the budget table (3.9-3.11 at
6,400, actual 6,985, 6,987, 6,976) describe a lab other than the delivered one; the chapter plans
record the deviations (chapter-3.8.md:509, -3.9.md:663, -3.10.md:673, -3.11.md:757) but the Part
plan, which says it is binding, does not, and the term table was not amended for terms taught
only in 3.9-3.11 (message catalogue, localization, `Accept-Language`, ledger, TBT, nonce,
`'strict-dynamic'`, SRI, CDN, `ARG`, BuildKit). Fix: amend plan rows 3.6, 3.8-3.11, the budget
rows and the term table with one "amended 2026-12-xx" note each (plan files only, not prose).

**M-2. "Frozen at build" wording versus 3.11.4.** 3.4.10:14-16 ("the HTML and the fetch result
were frozen at build time"), 3.4.15:30 ("the fetch result is frozen at build"), 3.4.7:5 and
3.7.15:21 say a prerendered read is frozen; 3.11.4:120-129 and 3.11.15:24, :79 show that for a
prerendered `process.env` read only the HTML markup keeps the build value while the RSC payload
and Chrome after hydration show the run value (React error #418). The 3.4 sentences are true for a
`fetch` result and for the markup, and 3.11.4 says "do not rely on a prerendered read being
frozen", so the Part now has two unreconciled rules of thumb. Fix (word-neutral): in 3.4.10:15
change "the HTML and the fetch result were frozen" to "the HTML and the fetch result were fixed"
plus `(Section 3.11.4: the HTML only)`; same in 3.4.15:30. 3.4 chapter is 1,263 words under the cap,
so a pointer costs nothing.

**M-3. Leftover `app/(backoffice)/page.tsx` shadows nothing but still resolves to `/`.**
`acme-orders/web-next/app/(backoffice)/page.tsx` (`Backoffice home`) is tracked and sits beside
`app/page.tsx`; 3.3.9:49-56 says the staff home "moved to `/backoffice`" but the file stayed. The
build passes silently (observed 3.3.9:51; re-run now), while 3.1.10:66-74 and 3.1.7:98-110 teach
that two pages for one URL fail the build. I tested the 3.1.10 case in a scratch copy: two
groups each with `about/page.tsx` fail with `You cannot have two parallel pages that resolve to
the same path` (the message names `/(ga)/about` and `/(gb)`), so the rule holds for the group
case, but the root-versus-group `/` case builds, and the dead file remains in the lab tree that
readers copy. Fix: delete the file, or say in 3.3.9 that the file remains and is unused (the
latter costs about 20 words in 3.3, which has 1,060).

**M-4. Source-of-truth statements differ by chapter.** 3.1.12:36 "all fetched on 2026-12-04";
3.2.13:41, 3.3.14:25, 3.4.14:23, 3.5.14:25 list nextjs.org and react.dev URLs with no statement
(the interim review recorded nextjs.org as unreachable and no claim checked); 3.6.15:30-31,
3.7.15:34, 3.8.15:27, 3.9.15:35, 3.10.15:31 and 3.11.15:44 say none was fetched and name the
shipped docs. A reader cannot tell which Part 03 claims were checked against which source.
Fix: one sentence in 3.2.13, 3.3.14, 3.4.14 and 3.5.14 ("Not fetched; the pages are the ones the
installed docs link") and a date qualifier in 3.1.12; ~15 words each, in chapters with room except
3.5 (27 words of room; one sentence fits).

**M-5. Server Actions: origin protection and CSRF are not taught or run.** 3.6.7 covers
authorisation and forged inputs; nothing in 3.6 says that Next.js compares `Origin` with the host
for actions, what `serverActions.allowedOrigins` and `bodySizeLimit` do (zero hits in 162
sections), or that a cookie-authenticated action is a CSRF target. The only mentions are "CSRF,
not run" in 3.7.15:31 and 3.7.15:320 and the pointer to Chapter 8.4 at 3.7.4:311, 3.8.4:190. An
interview-level topic for "Server Actions are public `POST` endpoints" (the 3.6.15:3 summary
sentence). Fix: one run of an action with a foreign `Origin` header in a later revision (not
word-neutral), or a caveat line in 3.6.7 naming the check as "not run, Chapter 8.4".

**M-6. Client navigation hooks and the Router Cache are absent.** `useRouter`, `usePathname`,
`useSearchParams` (and the Suspense rule that goes with it), `router.refresh()` and the
client-side Router Cache have no hit in Part 03, although 3.8.6, 3.10.9 and 3.11 touch prefetch
and `_rsc` requests and `refresh()` (3.6.8) is only the server function. Not in the plan, so not
a deviation, but the Part claims interview readiness. Fix: decide whether to cover it as an
exercise or a small section in 3.2 (5,994) or 3.4 (5,737), which have the room; the five other
chapters cannot take words.

**M-7. Part 02 "calls: 1 vs 2" confirmed** (section 6.1). examples/2.6/clinic-test-retries.tsx
prints `calls: 1`; book/02-react/2.6.08-debugging-clinic.md:160 prints `calls: 2`. The next
line of the book output (`error after 7 s (calls: 4)`) matches. Fix owner: Part 02; either
re-paste the real output or explain the change.

**M-8. A doubled `node_modules/node_modules` in the working tree breaks the React examples.**
`/home/user/FullStack-course-by-folder/node_modules/node_modules` (dated 2026-12-12, git-ignored,
holds `@tanstack`, `@happy-dom`, a second `react`) makes `node --import tsx examples/2.6/*.tsx`
fail with "Invalid hook call" in the repository (`first-query.tsx` too); the same command in a
clean copy runs. The 3.11 reviewer noted its own probe tree had to avoid this. Fix: delete the
nested directory (not done here: it is the author's tree and outside the review files).

### Low

- **L-1.** Missing or mis-pointed glossary rows (section 1).
- **L-2.** 3.2.7 still pastes the real "pass 192" of its time (accepted earlier; left).
- **L-3.** `Server Action` re-bolded at 3.8.6:132.
- **L-4.** Glossary order (section 1, list).
- **L-5.** Outline filenames: course/outline.md lists `3.1.10-interview.md`, `3.1.12-summary.md`
  and `3.10.08-inp-main-thread.md`; the files are `3.1.10-interview-questions.md`,
  `3.1.12-summary-and-cheat-sheet.md`, `3.10.08-inp.md` (162 outline lines, 3 mismatched).
- **L-6.** `dynamicParams` and `force-dynamic` advice (3.1.7:78-88, 3.1.13:53-55, 3.4.12:44,
  3.1.12:32) carries no pointer to 3.5.2:158 (segment configs fail the build with Cache
  Components), the state of the final lab; only 3.4.7:65 says "while `cacheComponents` is off".
  A clause per section is word-cheap in 3.1 (43 words of room) but not free.
- **L-7.** Plan items not taught: TanStack Query comparison (plan section 8), `next build --webpack`
  once (section 5), `viewport` / `generateViewport` (3.9), empty `proxy.ts` forward reference
  (3.1). Decide to drop them in the plan or accept.
- **L-8.** `acme-orders/README.md` says the project is "a health check (src/) and a Vite + React
  web app (web/)", `npm test` runs "`src/` and `web/` tests" and `typecheck` runs `tsc` and `tsc -p
  web`; it omits web-next, `dev:web-next`, `build:web-next`, `web-next/test` and the third
  `tsc -p web-next`. GUIDE.md:15, :165 is correct.
- **L-9.** `jq` (3.8.9:24, :32, :101) is used with no versions.md row and no install note.
- **L-10.** 3.9, 3.10 and 3.11 end 9.0-9.2% over their Part plan budget (inside the 10% rule) and
  7.2% (3.11), 6.5% (3.10), 4.9% (3.9) over their own chapter plans without a logged deviation.
- **L-11.** Shape differs between 3.1-3.5 and 3.6-3.11 (interview and quiz in one file, summary
  and answer key in one file; exercises as callouts vs numbered items). Documented by decision
  (3.7 plan); the book is internally consistent per chapter. Optionally record it in the style
  guide.
- **L-12.** 3.3.9:49 says "The chapter plan put the staff home at ..." (a plan leak into reader
  text of the kind removed from 3.10 in its review M-5): replace by "The first plan for the lab".
  Word-neutral edit.
- **L-13.** 3.10.2:114, 3.10.3:143 and :190 send beacon validation and storage to Chapter 9.7;
  the 9.7 outline entry (logs, metrics, traces, SLOs) does not name RUM or web vitals. The
  pointer is valid; the owner chapter should list it when written.

## 9. Recommended fixes

Plan, decision and documentation edits (no book words):

1. H-1: add a decisions.md entry that lists the 3.6 lab row items not delivered and amend plan row
   3.6 and the section 6 closing sentence; decide on `useOptimistic` / cart.
2. M-1: amend plan rows 3.8-3.11, the budget table and the term table.
3. M-8: delete `/home/user/FullStack-course-by-folder/node_modules/node_modules`.
4. L-5: fix the three outline filenames. L-8: update acme-orders/README.md. L-9: add `jq` to
   versions.md. L-4: reorder the five glossary rows. L-1: re-point `Permissions-Policy` and
   `readEnv`, add two rows.
5. M-3: delete `acme-orders/web-next/app/(backoffice)/page.tsx` and re-run gates (306 expected,
   route table unchanged), or keep it and say so.

Prose edits, word-neutral or tiny, in order of value (rooms: 3.6 2, 3.8 3, 3.7 14, 3.10 13, 3.9
15, 3.11 24, 3.5 27, 3.1 43; 3.2, 3.3, 3.4 have 1,000+):

6. M-2: 3.4.10:15 and 3.4.15:30, one pointer to Section 3.11.4 each (3.4 has room).
7. M-4: one "not fetched" sentence in 3.2.13, 3.3.14, 3.4.14, and 3.5.14; qualify 3.1.12:36.
8. L-12: 3.3.9:49 wording. L-3: 3.8.6:132 unbold (3.8 has 3 words of room: unbolding costs 0).
   L-6: one clause in 3.1.7:78-88 (swap, not add, words) and 3.4.12:44.
9. M-5 and M-6: either add short content to 3.2/3.4 (M-6) and to 3.7 or 3.6 through a swap of
   existing prose (M-5), or record both as accepted gaps in the Part plan section 10 and in
   decisions.md.

Part 02 (out of scope here): M-7, and the Part 01 items 1-4 in reviews/part-01.md.

## Needs author decision

1. H-1: record the 3.6 deviations, or deliver `updateQuantity` / `checkoutOrder` / `useOptimistic`
   and the shared-domain reuse (needs words in 3.6 or a swap).
2. M-5 and M-6: teach (where, at what word cost) or accept as gaps.
3. M-3: delete the dead `(backoffice)/page.tsx` or document it.
4. M-4: source statement convention for further reading across the Part.
5. L-7: drop the unmet plan items (TanStack mention, `--webpack`, viewport) or teach them.
6. Whether Part 03 may be marked complete in progress.md: no gate failed, so yes once H-1 is
   recorded; the "Next:" line should then name Part 04.

## Checks run for this review

`node scripts/check-book.mjs`, `check-refs.mjs`, `word-count.mjs`, `npm run typecheck:examples`,
`cd site && npm test` (14 pass); scratch copy of acme-orders: `npm run typecheck`, `npm test` (306
pass), `npm run build:web-next` (twice, table as printed in the book; plus one build with two
duplicate `about/page.tsx` pages in different groups, which failed as 3.1.10 says); scripts over
the glossary and book (term ownership, first appearance, duplicate bold terms, route table
lines, version strings, test counts, Dockerfile and `session.ts` block equality). `git status`
after the work shows only `reviews/part-03-final.md` (new) and `reviews/part-03.md` (one line
added).

## Delivered versus planned (3.6, added 2026-12-16)

Plan row 3.6 promised one Server Action per flow including `updateQuantity`, `checkoutOrder`
(Part 02 checkout schema, `redirect('/cart/thanks')`, `CheckoutForm.tsx`), a `useOptimistic`
"Adding..." pill and `test/forms.test.mjs`, and a `web-next` that shares `web/src/domain/`.
Delivered: `addToCartAction` and `publishProductAction`, Zod used directly (`src/shop/schema.ts`,
`publishSchema.ts`), `useActionState` and `useFormStatus` forms, `test/cart.test.mts` and
`publish.test.mts`; `/cart` stays a placeholder and `web-next` imports nothing from
`acme-orders/web`. Chapter 3.6 is at 6,998 of 7,000 words, so no content was added. The Part
plan row 3.6 and the section 6 domain sentences were amended, the deviation is in decisions.md
(2026-12-16), and `useOptimistic` in Next.js is an accepted gap (no outline chapter fits;
Part plan section 11).

## Resolution (2026-12-16)

Status: fixed (changed), accepted (recorded, no change), decided (author-delegated decision,
decisions.md 2026-12-16).

| Id | Status | What was done |
| --- | --- | --- |
| H-1 | decided | Deviation recorded; plan row 3.6 and section 6 amended; `useOptimistic` an accepted gap; no prose added. |
| M-1 | fixed | Part plan rows 3.6, 3.8-3.11, budget table (actual words) and term table amended. |
| M-2 | fixed | Pointer to Section 3.11.4 ("HTML markup") in 3.4.7, 3.4.10, 3.4.15, 3.7.15; 3.7 is 6,985. |
| M-3 | decided | `(backoffice)/page.tsx` kept; documented in decisions.md; 3.1.10 answer 6 points to 3.3.9. |
| M-4 | fixed | "Not fetched" sentence in 3.2.13, 3.3.14, 3.4.14, 3.5.14; date qualifier in 3.1.12. |
| M-5 | accepted | Gap listed in Part plan section 11 (Chapter 8.4 could teach it). |
| M-6 | accepted | Gap listed in Part plan section 11 (no outline chapter owns it). |
| M-7 | decided | Part 02 not changed; kept open in decisions.md for a Part 02 pass. |
| M-8 | decided | `node_modules/node_modules` not deleted; author command in decisions.md and the report. |
| L-1 | fixed | `readEnv` re-pointed to 3.11.5; rows added for prerender and session lookup. `Permissions-Policy` stays at 3.11.13 (the exercise that defines it; 3.11.6 lists it as "not run" only). |
| L-2 | accepted | "pass 192" in 3.2.7 stays by earlier decision. |
| L-3 | fixed | `Server Action` unbolded in 3.8.6. |
| L-4 | fixed | Five glossary rows reordered. |
| L-5 | fixed | Three outline filenames corrected. |
| L-6 | accepted | No pointer added to 3.5.2:158 (no word room in 3.1/3.4 prose beyond M-2); recorded. |
| L-7 | accepted | TanStack comparison, `--webpack`, `viewport` dropped from the plan (section 11). |
| L-8 | fixed | acme-orders/README.md describes `web-next` and the three typecheck targets. |
| L-9 | fixed | `jq` 1.7 row in course/versions.md. |
| L-10 | accepted | 3.9-3.11 over the Part budget; plan amended. |
| L-11 | accepted | Shape difference between 3.1-3.5 and 3.6-3.11 documented by the 3.7 plan decision. |
| L-12 | fixed | 3.3.9 "The first plan for the lab". |
| L-13 | accepted | Chapter 9.7 should list RUM when written; pointer valid. |
