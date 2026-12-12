# Chapter 3.10 — Performance & Core Web Vitals

Status: approved (automatic, 2026-12-12)

Part: 03. Prerequisites: 3.9 (`next/image` `preload` and `sizes`, `next/font`, the hero
`<ProductImage>`; 3.9.6, 3.9.8, 3.9.11), 3.5 and 3.6 (Cache Components in `web-next`,
static shell, `"use cache"`; 3.5.7, 3.6.10), 3.4 (static shell, dynamic hole,
`<Suspense>`; 3.4.5, 3.4.7), 3.3 (streaming, fallbacks; 3.3.4), 3.2 (Server and Client
Components, serialization; 3.2.3), 3.8.6 (prefetch). Outside Part 03: 1.8.4 (dynamic
`import()`), 2.1.5 (hydration), 2.7 (transitions), 2.10 (Profiler, memo, React Compiler,
the rule "measure, then fix what measured"; 2.10.1, 2.10.2, 2.10.5).

## Scope

What "fast" means for a page and how a number is obtained: the Core Web Vitals (LCP,
INP, CLS, plus TTFB and FCP as supporting metrics), their thresholds, field data versus
lab data (RUM versus synthetic monitoring), reporting them from the browser with
`useReportWebVitals` (`next/web-vitals`) in one tiny Client Component, attribution (what
element, which request, which shift), Lighthouse as the lab tool (simulated versus
applied throttling, the score, noise), and the performance budget. Then the four things
the lab can change: what the first load ships (server HTML, hydration, the client
JavaScript floor, `next analyze`), the LCP request chain (`preload`, `fetchPriority`),
layout shift (reserve the space), interaction cost (the main thread, yielding,
`next/script` strategies), and shipping less JavaScript (a Client Component's imports,
`next/dynamic`, prefetch). The chapter measures what 3.3 to 3.9 built; it adds almost no
features. Deployment and security headers are Chapter 3.11; CDN caching and
edge delivery are Chapter 9.3; performance budgets in CI, RUM storage and dashboards,
and tracing are Chapters 9.7 and 9.9 (one forward sentence each); React Compiler is
Chapter 2.10 (named, not run here); `reactCompiler`, `optimizePackageImports`,
`inlineCss`, `staleTimes`, `instrumentation-client` and `webVitalsAttribution` are named
from the shipped docs, not run (see fact 6 for why attribution is shown another way).
`next dev` behaviour and Pages Router custom metrics (`Next.js-hydration`) are out of
scope. Real-world search ranking is never claimed.

## Verified facts already in hand

Every item below was run on 2026-12-12 against scratch copies of `acme-orders/web-next`
at the state after 3.9 (Next.js 16.4.6 with Turbopack, Node.js 26.14.0,
`cacheComponents` and `partialPrefetching` true, `proxy.ts` present, `next build` then
`next start`, curl 8.5.0, Chrome for Testing 158.0.8127.36 driven by Playwright 1.63.0
from `/opt/node-tools`, Lighthouse 13.8.0). Scratch copies (all outside the repo, real
copies of the sources with the `node_modules` hard-linked): `wn` (unchanged),
`v-nopreload` (hero without `hero`/`preload`), `v-fp` (`fetchPriority="high"`,
`loading="eager"`, no `preload`), `v-dyn` (no `cacheComponents`, `getCatalog` without
`"use cache"`, no `<Suspense>` on the product details), `v-zod` (the Zod split),
`v-wv` (the reporter), `v-attr` (reporter plus the attribution flag), `v-script` (three
`<Script>` strategies), `v-dynimp` (eager and lazy heavy Client Component), `v-count` and
`v-guard` (render counter, with and without a single-flight guard), `v-cls` (a fallback
that reserves a second line), `v-inp-block` and `v-inp-yield` (a 300 ms handler, without
and with a yield). The section writers re-run each item into a saved file and replace any
number that differs; every timing below is a machine-dependent observation, not a
promise. None of this is book text yet. nextjs.org, web.dev, developer.chrome.com and
github.com were unreachable (the proxy answered 403); the npm registry was reachable.
Docs facts come from `acme-orders/web-next/node_modules/next/dist/docs/01-app/`.

1. Baseline and build report. After 3.9 `next build` prints `▲ Next.js 16.4.6
   (Turbopack)`, compiles in about 4 s (8 s for the whole command) and prints a route
   table with a `Revalidate` and `Expire` column and **no First Load JS column**:
   `◐ /`, `◐ /catalog 1m 1h`, `/catalog/[sku]` as `◐` with a parent line, `ƒ
   /catalog/[sku]/opengraph-image-14t1q6`, `○ /robots.txt`, `ƒ /sitemap.xml`, `○
   /api/products 1m 1h`, `ƒ Proxy (Middleware)`. Sizes therefore come from
   `.next/static/chunks`: 15 files, 726,866 bytes of chunk files in total (the largest
   `229,082`, `137,003`, `112,594`, `112,083`). `cd acme-orders && npm test` is `tests
   293` (the 3.9 total).
2. The first HTML, by curl, `next start`. `/catalog/tea-01`: `200`, headers
   `x-nextjs-prerender: 1`, `x-nextjs-postponed: 1`, `x-nextjs-stale-time: 300`,
   `Cache-Control: private, no-cache, no-store, max-age=0, must-revalidate` and the
   font preload `link: </_next/static/media/Inter_latin-s.p.420__ss3dhcn3.woff2>;
   rel=preload; as="font"`. The body (24,723 bytes) holds `<h1>Green tea</h1>`, the hero
   `<img>`, `<link rel="preload" as="image" imageSrcSet=... imageSizes="(max-width:
   768px) 100vw, 480px"/>` in `<head>` (no `fetchPriority` on it) and the Suspense
   fallback `data-availability="loading"`; the `ready` state and `In stock` arrive later
   in the same response (curl `time_starttransfer` 0.0096 s, `time_total` 0.62 s, because
   `getAvailability` waits 600 ms). `/catalog`: `<h1>Catalog</h1>`, `Cart: ...`
   (fallback) then `Cart: 0`, 19,257 bytes, 6,998 bytes with `Accept-Encoding: gzip`
   (`next start` compresses); `priceCents` occurs 12 times in that HTML (props of two
   Client Components appear in the serialized payload; the writer counts again and says
   only what the run shows). The `no-store` header is the reason Lighthouse reports the
   back/forward cache as blocked (fact 13).
3. The JavaScript floor and per-route bytes. Scripts named in each page's HTML, summed
   from `.next/static` (raw / gzip -c): `/` 580,634 / 179,285; `/cart` 581,026 /
   179,587; `/catalog/tea-01` 595,985 / 185,227; `/catalog` 695,619 / 212,512. A route
   with no Client Component of its own still ships about 580 KB raw (React, react-dom,
   the Next.js client router, the Client Components of the root layout such as
   `TenantBadge`); say what the run shows and not what each byte is.
4. A Client Component's imports are shipped (Chrome, curl, a grep of the chunks). The
   112,083-byte chunk `0hnoxtdczagsk.js` contains `ZodError`; it is on `/catalog`
   because `AddToCartForm.tsx` (`"use client"`) imports the **value**
   `initialAddToCartState` from `src/shop/schema.ts`, which imports Zod. Moving that
   constant to a new `src/shop/state.ts` (the type stays an `import type`) gives
   `/catalog` 583,662 raw / 180,803 gzip (-111,957 / -31,709), `/catalog/tea-01`
   unchanged. Zod then survives in one chunk used only by `/backoffice/publish`
   (`PublishForm.tsx` imports `initialPublishState` from `publishSchema`, the same
   pattern; an exercise). Lighthouse (fact 16) on the product page: total byte weight
   253,437 before and 221,041 after, because the header `<Link href="/catalog">` makes
   the browser prefetch the `/catalog` chunks while it sits on the product page
   (Lighthouse lists the Zod chunk at 99.9 % unused there).
5. `next/web-vitals`. The shipped `use-report-web-vitals.md` documents
   `useReportWebVitals` from `next/web-vitals`; `next/web-vitals.d.ts` re-exports
   `dist/client/web-vitals`, which imports `Metric` from `next/dist/compiled/web-vitals`
   (a copy of Philip Walton's `web-vitals`, Apache-2.0; its `package.json` carries no
   version). No dependency is needed. A reporter in the root layout (`"use client"`, a
   module-level stable callback that `console.info`s one JSON line of `name`, `value`,
   `rating`, `navigationType`) type-checks and builds. In headless Chrome on `/catalog`
   it printed `FCP 200`, `TTFB 63.7` at load, `LCP 200` after the first click, and `INP
   16`, `CLS 0` when the page became hidden (all `"good"`, `"navigate"`). The reporter
   adds 10,232 raw / 3,470 gzip bytes to every route (`/cart` 581,026 to 591,258;
   `/catalog/tea-01` 595,985 to 606,217). The shipped doc names the metric fields (`id`,
   `name`, `delta`, `entries`, `navigationType`, `rating`, `value`, `navigationId`,
   `navigationURL`, `navigationStartTime`, `navigationInteractionId`) and says a changing
   callback reference reports duplicates.
6. Attribution. With `experimental: { webVitalsAttribution: ["LCP", "CLS", "INP"] }` in
   `next.config.ts` the build passes, but the reporter's `metric.attribution` was
   `null` in the run on 16.4.6 (the shipped page is marked `version: experimental`): do
   not teach the flag as working; say what was seen. The real attribution is shown with
   `web-vitals@6.2.3` fetched by `npm pack` into a temporary directory (not installed
   anywhere): its README names `onLCP`, `onINP`, `onCLS` and the `web-vitals/attribution`
   entry; `dist/web-vitals.attribution.iife.js` injected by Playwright before the page
   printed, for `/catalog/tea-01`, LCP `64` with `timeToFirstByte 6.1`,
   `resourceLoadDelay 25.5`, `resourceLoadDuration 6.1`, `elementRenderDelay 26.3`,
   `target html.W5Tdgq_className>body>div.shop>main>div>img`, `url
   /_next/image?url=%2Fproducts%2Ftea-01.jpg&w=640&q=75`; CLS `0.0021` with
   `largestShiftTarget ...>div.shop>footer`, previous `y 474.375`, current `y 510.375`.
   Thresholds (`[good, poor]` upper bounds, from `package/src/on*.ts` of that tarball):
   LCP 2500 / 4000 ms, INP 200 / 500 ms, CLS 0.1 / 0.25, FCP 1800 / 3000 ms, TTFB
   800 / 1800 ms. The 75th-percentile rule and the metric definitions are web.dev
   guidance and were not fetched: state them as such with the page to verify.
7. LCP before and after the 3.9 `preload`, Playwright 412 x 823 viewport, headless
   Chrome 158, `PerformanceObserver` for `largest-contentful-paint`. The LCP element of
   `/catalog/tea-01` is the hero `IMG` (`/_next/image?...w=640&q=75`); of `/` and
   `/catalog` it is the `H1`. Unthrottled, 3 to 4 runs: with preload LCP 60 to 156 ms,
   without 108 to 168 ms. Throttled through CDP (latency 150 ms, 1.6 Mbit/s down, CPU
   x4), TTFB 151 to 157 ms: with `preload` LCP 464, 476, 476, 484, 488 ms (5 runs);
   without (`v-nopreload`: no `<link rel="preload" as="image">`, the `<img>` has
   `loading="lazy"`) 940, 948, 952, 984 ms (4 runs). Lighthouse (fact 16) with applied
   throttling: LCP 1.3 s three times (score 0.96 to 0.97) against 2.6 s three times
   (0.91 to 0.93) without the preload. `fetchPriority="high"` with `loading="eager"` and
   no `preload` (`v-fp`) gave 1.3, 1.3, 1.4 s; its HTML still contained one `<link
   rel="preload" as="image">` (the writer re-runs it and reports what Next.js emitted;
   the shipped `image.md` says `preload` should not be combined with `fetchPriority`).
   Lighthouse's `lcp-discovery-insight` on the shipped page: `requestDiscoverable true`,
   `eagerlyLoaded true`, `priorityHinted false` ("fetchpriority=high should be applied
   to the image preload request").
8. The static shell against a dynamic page (`v-dyn`: `cacheComponents` and
   `partialPrefetching` off, no `"use cache"`, no `<Suspense>`). Every route in the table
   is `ƒ` (the root layout reads `cookies()`). curl: `time_starttransfer` 0.12 s,
   `time_total` 0.67 s against 0.0036 s and 0.61 s for the shipped page. Playwright
   throttled LCP 760 to 772 ms (4 runs) against 464 to 488 ms; Lighthouse applied
   throttling 1.4 s (3 runs) against 1.3 s; Lighthouse default simulated throttling
   1.8 s for both, 1.4 to 1.9 s for the shipped page across 4 runs, 1.7 to 1.8 s without
   the preload (three runs). So: the static shell's effect is real but small in this
   app (one image, one route) and the simulated mode did not separate the two states.
   Do not promise the chapter's "2.8 s to 1.2 s" target: the ledger records what the
   runs give. A state with both levers off (`v-dyn` plus `v-nopreload`) was **not run**.
9. Layout shift, `PerformanceObserver` type `layout-shift` and `sources`. The product page
   has one shift: `0.0021` at about 620 ms, source `FOOTER` (y 474.4 to 510.4), when the
   one-line fallback `Checking...` is replaced by two paragraphs after the 600 ms
   `getAvailability`. `/catalog` and `/` have CLS 0. Reported CLS varies with the tool
   and the run: Playwright 0.0021 (all 11 runs of the shipped page), 0.0251 on `v-dyn`;
   Lighthouse simulated 0.025 (4 of 4 runs of the shipped page; 2 of 3 without the
   preload, 0.002 in the third), applied throttling 0. A fallback that reserves the
   second line (`v-cls`) gave 0 twice and `0.0251` once (not explained: say so and run it
   at least 10 times). Do not derive the shift value by hand: the rects in fact 6 gave
   0.0030 by the web.dev formula against 0.0021 observed, so print no worked formula.
   The `next/font` fallback face of 3.9.8 is cross-referenced for font shifts, not
   re-measured except where a run is cheap (`adjustFontFallback: false` is an
   optional variant).
10. Interaction cost. In headless Chrome (event timing, `durationThreshold` 16) the real
    handlers are fast: clicking "Refresh prices" and submitting "Add to cart" gave event
    durations 16 to 24 ms with CPU x4 (INP "good", under 200 ms). A deliberate 300 ms busy
    loop in the click handler (`v-inp-block`) gave a `click` entry of duration 312 ms
    (`processingStart` to `processingEnd` 301.6 ms): "needs improvement" (over 200 ms). The
    same loop after `await new Promise((r) => requestAnimationFrame(() =>
    setTimeout(r)))` (`v-inp-yield`) left the interaction at 16 ms but the 300 ms task
    still ran after the paint, so it blocks the next input (Total Blocking Time in
    Lighthouse is the lab proxy; INP needs a real interaction and is a field metric).
    The reporter's `INP` value in fact 5 was 16.
11. `next/script` strategies (`v-script`, three files in `public/`, each pushing
    `[name, performance.now(), document.readyState]` to `window.__order`).
    `beforeInteractive` and `afterInteractive` get `<link rel="preload" href=... as="script"/>`
    in `<head>`; `beforeInteractive` is also queued through `self.__next_s`. Execution
    order in Chrome on loopback: `before` at 61 ms with `readyState "interactive"`,
    `after` at 101 ms and `lazy` at 133 ms, both `"complete"`; `loadEventEnd` 95 ms. The
    order is the fact, the milliseconds are not. The shipped `script.md` defines the four
    strategies (`worker` experimental and not stable with the App Router; not run).
    `beforeInteractive` in the root layout built here (the doc says it must be in a root
    layout).
12. Lazy loading (`v-dynimp`: a Client Component importing a 12,000-string array, 154,955
    bytes as a chunk). Imported statically by a Client Component: the route's scripts are
    735,964 bytes and the chunk loads with the page. Through `next/dynamic(() =>
    import("./Heavy"))` inside a Client Component: 585,818 bytes and the chunk is
    requested only after the click (Playwright lists the script responses: before click
    false, after true). The shipped `lazy-loading.md` says a Server Component that
    dynamically imports a Client Component gets no automatic code splitting (so the
    fixture uses a Client wrapper) and that `ssr: false` is not allowed in Server
    Components.
13. Prefetch and the cache header. Chrome on `/catalog` issued 23 requests: the document,
    the CSS, 10 scripts, the font, the favicon and 7 `fetch` requests with `?_rsc=`
    (`/`, `/cart`, `/catalog/tea-01`, `/catalog/tea-02` with `x-nextjs-prerender`, then
    `/`, `/cart`, `/catalog/tea-01` again without it). `/catalog/cup-02` was not requested
    in that viewport. Why a route is requested twice is **not** explained by a run: cite
    the shipped `optimizing-prefetching.md` (navigation stages) as the likely reason and
    say so, or leave it as an observation. Prefetch is production only (shipped `link.md`).
    Lighthouse's `bf-cache` audit failed (score 0) with
    `MainResourceHasCacheControlNoStore` ("Not actionable"), which is fact 2's header.
14. Re-fetch and re-render counts (`v-count`, `v-guard`; a module-level counter bumped in
    `LiveCatalog`'s render, Playwright, `button.click()` called 1, 2 and 3 times in one
    tick, a fresh page for each count): unguarded, `fetch` requests to `/api/products`
    1, 2, 3 and renders going from 1 on load to 3, then 3 or 4 (two runs of the probe
    disagreed), 4; with a `useRef` in-flight guard, `fetch` requests 1, 1, 1 and renders
    3, 3, 3. Playwright also reported requests of type
    `other` to the same URL after double clicks (3 `/api/` requests for 2 clicks); the
    probe counts `resourceType() === "fetch"` and says it did not identify the `other`
    ones. The unguarded handler is the real shipped `LiveCatalog.tsx`; one click costs 2
    renders ("Loading..." then the result), which are not waste. Measured result: no
    wasted re-render exists in the shipped Client Components apart from the repeated
    click (the 2.10 rule: measure, then fix what measured).
15. `next analyze` (`--output`) works offline on 16.4.6 and Turbopack only: `npx next
    analyze --output` took 3.6 s and wrote `.next/diagnostics/analyze` (7.0 MB: `.html`,
    `.txt`, `_next`); `--snapshot before` then `next analyze export --snapshot before`
    streamed 14,379 JSON Lines (4,511,396 bytes, first line `{"type":"meta",
    "schema_version":1,...,"route_count":18}`; 368 lines mention `zod`). The command
    rejects `--experimental-next-config-strip-types` (`error: unknown option`) yet read
    `next.config.ts` ("Running next.config.ts took 38ms"). The shipped
    `package-bundling.md` says analyze is available from 16.1 and `export` from 16.4;
    the interactive UI was not opened.
16. Lighthouse runs here. `npm view lighthouse version` is `13.8.0` (engines node
    `>=22.19`); `npm install lighthouse@13.8.0` in an empty temporary directory took 4 s,
    0 vulnerabilities. `CHROME_PATH=/usr/bin/google-chrome npx lighthouse
    http://localhost:PORT/catalog/tea-01 --chrome-flags="--headless=new --no-sandbox"
    --only-categories=performance --output=json --output-path=FILE` ran in about 6 s
    against `next start` on loopback (no other host is needed). Default profile: mobile
    emulation, `simulate` throttling (rtt 150 ms, 1,638 kbps, CPU x4), `benchmarkIndex`
    2364. Shipped page, product route, simulate: score 0.99, 0.97, 0.99, 1.00; LCP 1.9,
    1.8, 1.9, 1.4 s; TBT 90, 160, 100, 80 ms; CLS 0.025 (4 runs); FCP 0.8 s. With
    `--throttling-method=devtools`: score 0.96 to 0.97, FCP and LCP 1.3 s, TBT 200 to
    230 ms, CLS 0. Failing audits on the product page: `unused-javascript` (0.5, "Est
    savings of 60 KiB"), `render-blocking-insight` (130 ms, the 858-byte CSS file),
    `legacy-javascript-insight` (14 KiB, framework), `lcp-discovery-insight`,
    `network-dependency-tree-insight`, `bf-cache`, `max-potential-fid` (0.54); no error,
    `runWarnings` empty. `/catalog` before and after the Zod split (applied throttling, 3
    runs each): total byte weight 245,252 to 212,648; `unused-javascript` 52 to 28 KiB;
    score 0.92 to 0.96 before and 0.95 to 0.96 after, LCP 1.3 to 1.4 s before, 1.2 to
    1.3 s after; the product page byte weight 253,437 to 221,041 with scores 0.94 to
    0.97 either way. Conclusion to print: bytes move, the score does not (noise of
    about 0.02 and TBT 210 to 330 ms is larger than the effect).

Not verified (do not teach as fact without a run): `next dev` behaviour; real-device or
real-network numbers (everything here is loopback, headless, one machine); throttled
numbers on another machine; the interactive `next analyze` UI; `reactCompiler: true` in
`web-next` (needs `babel-plugin-react-compiler`, a new dependency, so it is named and
cross-referenced to 2.10.5); `optimizePackageImports`, `inlineCss`, `staleTimes`,
`instrumentation-client` (named from the shipped docs); the `worker` strategy;
`navigator.sendBeacon` to a real endpoint (the shipped doc's snippet, cited only);
the 75th-percentile rule and the web.dev definitions; field data of any kind (no real
users); INP in a real browser session beyond the Playwright clicks; the "2.8 s to 1.2 s"
ledger as a number (a target, not a result); the state with both LCP levers off;
Lighthouse on `next dev`; Lighthouse accessibility, SEO and best-practices categories
(only `--only-categories=performance` was run); other Lighthouse versions.

## Sections (15)

| # | Section | File | Anatomy item | Words |
| --- | --- | --- | --- | --- |
| 1 | Why this matters, objectives, prerequisites | 3.10.01-why-this-matters.md | 1, 2 | 280 |
| 2 | Core Web Vitals, field data and lab data | 3.10.02-core-web-vitals.md | 3 | 480 |
| 3 | Field data: `useReportWebVitals` and `web-vitals` | 3.10.03-field-data.md | 3 | 480 |
| 4 | Lab data: Lighthouse, throttling, noise and budgets | 3.10.04-lab-lighthouse.md | 3 | 500 |
| 5 | What the first load ships: HTML, hydration, chunks | 3.10.05-first-load.md | 3 | 460 |
| 6 | LCP: the hero request | 3.10.06-lcp.md | 3 | 460 |
| 7 | CLS: reserve the space | 3.10.07-cls.md | 3 | 410 |
| 8 | INP: the main thread, yielding and `next/script` | 3.10.08-inp-main-thread.md | 3 | 450 |
| 9 | Shipping less JavaScript: islands, `next/dynamic`, prefetch | 3.10.09-less-javascript.md | 3 | 480 |
| 10 | Guided lab A: the reporter and the baseline ledger | 3.10.10-lab-reporter-baseline.md | 4 | 430 |
| 11 | Guided lab B: two reductions and the LCP flow | 3.10.11-lab-reductions-lcp.md | 4 | 460 |
| 12 | Clinic: bundles that grew, scores that lie | 3.10.12-common-mistakes.md | 5 | 290 |
| 13 | Exercises (6) | 3.10.13-exercises.md | 6 | 200 |
| 14 | Interview (12) and quiz (9) | 3.10.14-interview-quiz.md | 7, 8 | 480 |
| 15 | Summary, cheat sheet, answer key | 3.10.15-summary-answer-key.md | 9, 10 | 700 |

Total 6,560 prose words (headings count). Section ceilings are +10% of the target, but the
chapter hard cap is 7,000 (course/brief.md) and Chapters 3.8 and 3.9 ended at 6,998 and
6,985 after trimming: writers land on target, not on the ceiling, and say in the progress
log when they are above it; the orchestrator trims or moves budget before the chapter
passes 7,000. Part plan budget is 6,400; 6,560 is +2.5%, inside the 10% rule (recorded in
decisions.md). The shape follows 3.9: eight core sections (one per mechanism: vocabulary,
field, lab, first load, LCP, CLS, INP, JavaScript), two labs because the work splits into
"measure and record" and "change and re-measure" and each has its own probe, then clinic,
exercises, interview with quiz (questions only) and one answers file (as 3.9.14 and
3.9.15 do).

### Section detail

Each core section follows the nine teaching steps of course/style-guide.md section 2; a
step that does not apply gets one sentence. Examples live in `examples/3.10/` unless a
`web-next` path is named. Fixtures: `examples/3.10/perf-app/` (a copy of the `web-next`
sources at the 3.9 state, no `node_modules` committed, `node_modules` hard-linked from
`acme-orders/web-next` as in 3.6 to 3.9, with the `npm install` sentence as in 3.7.2;
`variants/<name>/` files swapped in by explicit `cp` lines the book prints, never an
environment switch and never `sed`: the variants are `nopreload`, `fetchpriority`,
`dynamic` (a second `next.config.ts` and three small file replacements), `zod`, `reporter`,
`script-order`, `dynamic-import`, `render-count`, `guard`, `cls-fallback`, `inp-block`,
`inp-yield`), the Playwright drivers `vitals.mjs` (LCP, CLS, FCP, TTFB per run, `--slow`
for the CDP throttle, run count argument), `inp.mjs`, `reqs.mjs` (requests of one page
load), `clicks.mjs` (fetch count and render counter) and `attr.mjs` (the injected
`web-vitals` attribution build), all taking `PLAYWRIGHT_DIR` and `CHROME_PATH` as 3.6 to
3.8 do (`/opt/node-tools/node_modules/playwright`, `/usr/bin/google-chrome`), and
`lighthouse-run.sh` (installs `lighthouse@13.8.0` into `mktemp -d`, runs N times, prints
one summary line per run with a small `node` reader of the JSON: score, FCP, LCP, TBT,
CLS, total byte weight, the failing audit ids; it never writes the 275 KB report into the
repo). All probes build first and bound every wait at 90 s through a copy of
`examples/3.9/probe-lib.sh`-style helpers (`wait_for`, `build_quiet`, `need_install`,
`start_next` with its own process group; copy it, do not reach across chapters). Ports:
3481 and up (3.9 used 3381 and up; this plan's scratch used 3401 to 3414 and 3481,
3482, nothing is left running). Every probe is saved with its output file, run twice and
diffed; the varying parts (hash-named chunks, timings) are listed in the progress log.
A timing is printed as the run printed it, with the run count and the median, and the
section says the machine, the date, and that numbers will differ for the reader.

1. Why this matters, objectives, prerequisites (280). Scenario: a catalog page that "feels
   slow" after a sprint of well-meant changes; two engineers argue (one wants `memo`
   everywhere, the other wants a CDN) and nobody has a number. The 2.10 rule returns:
   measure, then fix what measured. Six objectives (read the three metrics and their
   thresholds; report them from the browser; run and read Lighthouse and know its noise;
   read what a page ships; change the LCP, CLS and INP causes; keep a ledger that says
   what each change bought). Prerequisites as above. Chapter heading and `::: version`
   box (Node.js 26.14.0, Next.js 16.4.6, React 19.3.1, TypeScript 6.0.3, Chrome for
   Testing 158.0.8127.36, Playwright 1.63.0, Lighthouse 13.8.0, `web-vitals` 6.2.3 as
   named-not-installed, curl 8.5.0), and the network sentence (fact 16 and the 403s). No
   terms, no example.

2. Core Web Vitals, field data and lab data (480). Motivation: "slow" is not a number and
   "fast on my laptop" is not users. Intuition: a restaurant: how long until you are
   seated (TTFB), until the first dish (FCP), until the main dish (LCP), whether plates
   move while you eat (CLS), and how fast the waiter reacts when you call (INP).
   Defines **Core Web Vitals** (LCP, INP, CLS, with TTFB and FCP as supporting metrics;
   what each measures, in one sentence from the shipped doc's list and the web-vitals
   README), **layout shift** (an element that moves between two frames without a user
   action; the browser records it as a `layout-shift` entry; defined here, measured in
   3.10.7; cross-referenced from 3.3.4, 3.4.5, 3.9.6), **field data** and **lab data**
   with **RUM** (real user monitoring) against **synthetic monitoring** (one row each in
   the glossary under `RUM vs synthetic`). Thresholds as a small table (fact 6, source
   the `web-vitals` tarball; the 75th-percentile guidance named as web.dev, not
   fetched). Smallest example: a ten-line `node` script that classifies a number with the
   thresholds (`rate(name, value)`), run; realistic: the same function on the values of
   fact 7 and 9 (e.g. LCP 476 ms good, 2,600 ms needs improvement). What-ifs: the same
   page, loopback and throttled (fact 7) gives two numbers, both true; a metric
   reported once per page load versus INP (the worst interaction). Common mistake:
   optimising the lab number while the field number is the product (cross-reference
   9.7); treating a Lighthouse score as a Core Web Vital (it is not one: say so).
   Trade-off: field data is truth with delay and noise, lab data is reproducible and
   wrong in ways you can name. Testing: the threshold function has a unit test (lab A,
   `formatMetric`). Terms: Core Web Vitals, layout shift, field data, lab data, RUM,
   synthetic monitoring.

3. Field data: `useReportWebVitals` and `web-vitals` (480). Motivation: you cannot ask a
   user's browser for a number you did not ask it to record. Intuition: a flight
   recorder fitted on every page. Defines **`useReportWebVitals`** (the hook from
   `next/web-vitals`; a Client Component; the callback must have a stable reference),
   **the metric object** (fields from the shipped doc, with what the run showed), and
   **Web Vitals attribution** with **`onLCP`, `onINP`, `onCLS`** (the `web-vitals`
   functions; the attribution build adds the cause). Smallest example: the reporter that
   prints one JSON line (fact 5; the file is the lab's), mounted in the root layout and
   run in Chrome: the printed lines, in the order and at the moments they arrive (FCP and
   TTFB at load, LCP at the first input, INP and CLS when the page is hidden). Realistic
   example: where the numbers would go (`navigator.sendBeacon` and `fetch` with
   `keepalive`, the shipped snippet, cited and not run; the endpoint is Chapter 9.7's).
   What-ifs: a callback created inline (duplicate reports, the shipped warning; run
   it once if cheap), the attribution flag giving `null` (fact 6), the injected
   attribution build giving the LCP parts and the CLS culprit (fact 6, `attr.mjs` output
   saved), page cost of the reporter (+10,232 raw / +3,470 gzip, fact 5). Common mistakes
   with a debugging walkthrough: "metric never arrives" (LCP waits for an input or the page
   being hidden: show it with the click; the walkthrough ends with a Playwright
   `visibilitychange`), a reporter in a Server Component (`useReportWebVitals` needs
   a Client Component: cross-reference 3.2.3; run the build error if cheap, else cite).
   Trade-offs: the built-in hook is a thin wrapper and costs bytes on every route;
   `instrumentation-client` and a vendor are alternatives (named). Security and privacy:
   what the beacon contains (URL, no user id), consent is a policy question and is
   named, not solved. Terms: `useReportWebVitals`, Web Vitals attribution, `onLCP`,
   `onINP`, `onCLS` (glossary rows `useReportWebVitals` and `Web Vitals attribution`).

4. Lab data: Lighthouse, throttling, noise and budgets (500). Motivation: before release
   there are no users to report; a repeatable run is needed. Intuition: a dyno test bench:
   same car, same road, a stated engine temperature, and still two runs differ.
   Defines **Lighthouse** (the Chrome-based auditor; the performance category reports
   metrics, an overall score and audits), **simulated throttling** and **applied
   throttling** (Lighthouse's `simulate` default estimates a slow network and CPU from an
   unthrottled trace; `--throttling-method=devtools` really slows the browser), the
   **performance score** (a weighted summary of metric scores, 0 to 1, not a Core Web
   Vital) and **performance budget** (a stated limit, for example "client JavaScript on
   `/catalog` stays under N bytes", checked on every change; its enforcement in CI is
   Chapter 9.9). Runs (fact 16): install into a temporary directory, the command, one
   summary line per run for 4 runs of the product page in `simulate`, then 3 runs in
   `devtools`: the table of score, LCP, TBT, CLS with the spread; the failing audits
   listed with their ids; the lcp-discovery checklist. Say clearly: loopback, headless,
   one machine, `benchmarkIndex` 2364, nothing here is a user. What-ifs: simulate versus
   applied throttling gives LCP 1.4 to 1.9 s versus 1.3 s on the same page (fact 7 and 8:
   simulate did not separate the preload states, applied did); a second tool (Playwright
   CDP, fact 7) agrees on the direction. Common mistakes: comparing two single runs
   (the 0.92 to 0.97 spread of fact 16 is larger than most fixes), running Lighthouse
   on `next dev` (not run; the shipped production checklist says build and `next start`
   first: cite), running it with extensions or a busy machine, chasing 100. Trade-offs:
   Lighthouse versus Playwright traces versus DevTools Performance panel (described, not
   run). Testing: a budget is a test: a three-line script that fails when the summed
   chunk bytes of `/catalog` exceed a limit (run once green and once red with the `zod`
   variant). Terms: Lighthouse, simulated throttling, applied throttling, performance
   score, performance budget.

5. What the first load ships: HTML, hydration, chunks (460). Motivation: before tuning,
   know what travels. Intuition: a delivery van: the boxes (HTML), the instructions to
   assemble (JavaScript), and the time the van waits at each door. Defines (no new
   words for hydration; 2.1.5 and 3.2.3 are cross-referenced) **JavaScript payload** (the
   bytes of script a route needs before it is interactive; raw versus gzip) and
   **`next analyze`** (the Turbopack bundle analyzer; `--output`, `--snapshot`,
   `export`). Runs: curl of the first HTML (fact 2: the `<h1>`, the hero, the fallback,
   the later `In stock`; what a visitor sees with JavaScript off, and the `x-nextjs-*`
   headers read once), the build route table with no size column (fact 1), the chunk
   sizes per route (fact 3, a short table), the Playwright request list of one load
   (`reqs.mjs`: document, CSS, scripts, font, the `_rsc` prefetches; fact 13) and a
   paragraph describing the DevTools Network panel view of hydration (described, not
   pasted, per the Part plan row: Network shows the script requests after the document;
   the Performance panel shows the hydration task). `next analyze --output` and
   `export` (fact 15). What-ifs: gzip on and off (fact 2); one more Client Component in
   the root layout (the reporter's +10 KB on every route, forward to 3.10.3). Mistakes:
   reading a Server Component as free (it is free in JavaScript, not in render time), a
   Client Component boundary placed high (cross-reference 3.2.3 and 3.2.6), expecting
   the build to print First Load JS (it does not in 16.4.6: show the table). Trade-offs:
   raw versus gzip, per-route versus shared. Performance and testing: the budget test of
   3.10.4. Terms: JavaScript payload, `next analyze`.

6. LCP: the hero request (460). Motivation: the largest thing on screen decides the
   perceived load. Intuition: the headline photo of a newspaper: the page is "ready"
   when it prints. Defines **LCP element** (the largest image or text block in the
   viewport; read from the `largest-contentful-paint` entry) and **LCP breakdown**
   (four parts: time to first byte, resource load delay, resource load duration, element
   render delay; from the `web-vitals` attribution fields). Runs: the LCP element per
   route (fact 7), the breakdown (fact 6, 64 ms total split 6.1, 25.5, 6.1, 26.3), then
   the lever table of 3.9: no `preload` (940 to 984 ms throttled; Lighthouse 2.6 s),
   `preload` (464 to 488 ms; 1.3 s), `fetchPriority` instead (1.3 to 1.4 s; what Next.js
   emitted), `sizes` (cross-reference 3.9.6, not re-run). The static shell versus the
   dynamic page (fact 8): small here, and why (one image, no data on the critical path).
   What-ifs: unthrottled versus throttled (fact 7: the effect appears only when the
   network matters); a text LCP (`/catalog`'s `H1`). Mistakes: preloading an image that is
   not the LCP (the shipped `image.md` "when not to use it"), lazy-loading the hero (the
   no-preload variant shows `loading="lazy"`), blaming the server when the breakdown says
   render delay. Trade-offs: `preload` versus `fetchPriority` (the shipped doc prefers
   `loading="eager"` or `fetchPriority="high"` in most cases; report both runs). Terms:
   LCP element, LCP breakdown.

7. CLS: reserve the space (410). Motivation: a button moves under the thumb. Intuition:
   a seat saved with a coat. Defines nothing new beyond **layout shift** (3.10.2) except
   the working idea **reserve the space** (give every late-arriving thing a box of its
   final size; a rule, not an API). Runs: the single shift of the product page (fact 9:
   the footer moves from y 474.4 to 510.4 at about 620 ms when the one-line fallback is
   replaced), the `attr.mjs` culprit (fact 6), the three tools' different CLS values
   (Playwright 0.0021, Lighthouse simulate 0.025, applied 0), the fallback that reserves
   a second line (`v-cls`, 10 runs, the distribution, the one run that was not 0 and
   the honest "not explained"). Cross-references: the fallback sizing rule of 3.3.4 and
   3.4.5, `<Image>` with `fill` inside a sized parent (3.9.6), the generated fallback
   face of `next/font` (3.9.8; `size-adjust` observed there; no re-run). What-ifs: a
   fallback twice as tall as the content (shifts the other way); `adjustFontFallback:
   false` (optional run; skip if it costs budget). Mistakes: reading "0.0021" as a
   problem (it is under 0.1: say what a threshold means), fixing a shift with a fixed
   pixel height that breaks at another width (use a `min-height` in `em` or the same
   markup). Trade-offs: reserved space versus a skeleton (3.3.5's `Skeleton`). Testing:
   a test cannot measure a layout shift in `node:test`; the probe does. Terms: none new
   (reserve the space is taught as a rule, no glossary row beyond a note under `layout
   shift`).

8. INP: the main thread, yielding and `next/script` (450). Motivation: a tap that takes
   300 ms to show anything feels broken even when the page loaded in a second.
   Intuition: one cashier: a long transaction blocks everyone behind. Defines **INP in
   detail** (the worst interaction's input delay plus processing plus presentation delay,
   from event timing entries: the run prints `processingStart`, `processingEnd`, `duration`),
   **long task** (a task that keeps the main thread busy for 50 ms or more: state the
   50 ms as web-platform guidance to verify at MDN, not run) and **yielding** (letting the browser paint or
   handle input between pieces of work), and **`next/script` strategy** (`beforeInteractive`,
   `afterInteractive`, `lazyOnload`; `worker` named). Runs: the shipped handlers' event
   durations (fact 10, 16 to 24 ms), the 300 ms block (312 ms) and the yielded variant (16
   ms, and the 300 ms task still runs), the `next/script` order and placement (fact 11:
   the three scripts, preload links, execution order and `readyState`). Cross-references:
   transitions and `useTransition` as the React-level tool (2.7.2: one sentence; not
   re-taught), Profiler and the Compiler (2.10.2, 2.10.5: named; `reactCompiler`
   needs `babel-plugin-react-compiler`, not installed in `web-next`, so not run), third-party
   cost (named). What-ifs: CPU x4 (fact 10), the same handler with the work moved to the
   server (a Server Action: 3.6, one sentence). Mistakes: yielding that only moves
   the cost (fact 10's last point), using `beforeInteractive` for a script that is not
   needed before hydration, putting heavy work in `useEffect` after every render. Trade-offs:
   yield, move to a worker (named, Chapter 4.2 is for Node; the Web Worker is not
   taught), remove the work. Terms: INP (extended row), long task, yielding, `next/script`
   strategy.

9. Shipping less JavaScript: islands, `next/dynamic`, prefetch (480). Motivation: every
   byte a visitor does not need is a byte that competes with the ones they do. Intuition:
   a packing list: carry what the trip needs, post the rest. Defines **client island**
   (a Client Component, with everything it imports, inside a server-rendered tree: the
   unit that costs JavaScript; stated as a working word, the glossary row `Client Component
   (Next.js sense)` of 3.2.3 is cross-referenced) and **`next/dynamic`** (the shipped
   lazy-loading API: `dynamic(() => import(...))` for Client Components, with `ssr`
   and `loading` options; `React.lazy` as the underlying tool; the dynamic `import()` of
   1.8.4 is cross-referenced). Runs: the Zod chunk found with `grep -l ZodError` and
   `next analyze` (fact 4 and 15), the one-line fix (`state.ts`), the before and after
   chunk table (fact 4), `next/dynamic` eager versus lazy (fact 12: 735,964 against
   585,818 and the click that loads the chunk), the prefetch effect (fact 13 and fact 4's
   product-page bytes, the `Link prefetch={false}` option named, run only if a run is
   cheap). What-ifs: `ssr: false` in a Server Component (the shipped doc says it is an
   error; run once if cheap, else cite). Mistakes: a Client Component importing a value
   from a file that imports a heavy library (the Zod case), a barrel file (named;
   `optimizePackageImports` named from the shipped doc), `dynamic` in a Server
   Component expecting code splitting (the shipped note). Trade-offs: lazy loading adds a
   request at click time and a loading state; prefetch spends bytes now for speed later.
   Testing: the budget script of 3.10.4. Terms: client island, `next/dynamic`,
   `prefetch` is not redefined (3.8.6).

10. Guided lab A: the reporter and the baseline ledger (430). `web-next` after the lab:
    `src/perf/WebVitalsReporter.tsx` (fact 5, `"use client"`, the stable callback),
    `src/perf/formatMetric.ts` (pure: the one-line JSON and the rating by the
    thresholds of 3.10.2), the reporter mounted in `app/layout.tsx` inside `<body>`,
    `scripts/perf-notes.md` created with the baseline table (state, date, Next.js
    version, machine line, tool, runs, median, spread). The steps: copy the files,
    mount, `npm run typecheck`, `npm test` (the new `perf` tests), `npm run
    build:web-next`, then `probe-lab-a.sh`: `curl` the first HTML (fact 2), the chunk
    bytes per route (fact 3, plus the reporter's cost), 5 Playwright runs of LCP and CLS
    unthrottled and throttled on the product page, 3 Lighthouse runs each way, and the
    reporter's console lines; every number goes into the ledger by hand, as the Part
    plan says (a ledger, not a framework). Output pasted from the saved file. The DevTools
    Network description of hydration lives in 3.10.5, not here.

11. Guided lab B: two reductions and the LCP flow (460). Changes: (1) the re-fetch
    reduction: `src/perf/singleFlight.ts` (pure: `singleFlight(fn)` returns a function
    that shares one in-flight promise among concurrent callers and runs again after it
    settles, also after a rejection), used by `LiveCatalog.tsx`'s refresh (fact 14:
    fetches 2 to 1 on two clicks, renders 3 or 4 to 3); (2) the payload reduction: the Zod split
    (`src/shop/state.ts`; `schema.ts` and `AddToCartForm.tsx` change; fact 4);
    (3) the Lighthouse-driven CLS change: the product page's fallback reserves the
    second line (fact 9), run at least 10 times. The re-render half of the Part plan's "two
    re-render / re-fetch reductions" finds nothing to fix (fact 14: a render counter
    shows one render on load and two per click, no wasted render apart from repeated
    clicks), and the section says so, citing 2.10's rule: you fix what you measured.
    Then the LCP flow: the ledger gets one row per state, each re-measured with the same
    tool and run count: (a) the shipped state; (b) without the `preload` (3.9.6); (c)
    without Cache Components (3.5, 3.6); (d) the shipped state again, as the control for
    noise. The target 2.8 s to 1.2 s is quoted from the Part plan as a target and the
    measured rows are printed whatever they say (fact 7 and 8 predict 2.6 s to 1.3 s in
    applied-throttling Lighthouse for the preload alone). `probe-lab-b.sh` and the gates:
    `npm test` (293 plus the new tests; the writer records the exact total),
    `npm run typecheck`, `npm run build:web-next`, then the chunk table after (fact 4),
    the `/catalog` Lighthouse runs (fact 16, bytes down, score within noise) and the
    ledger rows. Files `web-next/scripts/perf-notes.md` completed.

12. Clinic: bundles that grew, scores that lie (290). Four short cases, each with broken
    state, symptom, diagnosis, fix and a saved run: (1) "the catalog got 110 KB heavier"
    (a Client Component imports a value from a Zod file: `grep -l ZodError` on the
    chunks, `next analyze`; fix: move the constant); (2) "Lighthouse says 0.97 today and
    0.92 tomorrow" (noise: 3 runs, the spread, applied versus simulate, do not compare
    single runs); (3) "the reporter prints no LCP" (LCP is reported after an input or
    when the page is hidden: the Playwright click); (4) "the double click sends two
    requests" (fact 14). Each case names where the earlier chapter's mechanism lives.

13. Exercises (200). Six, three tiers: guided (the same Zod split for `PublishForm`; 
    classify five numbers with the threshold function), independent (add a `perf` budget
    test for the `/cart` chunk bytes; make `Link prefetch={false}` on the header Cart link
    and measure the requests of `/catalog`), challenge (reproduce the LCP breakdown with
    `attr.mjs` on `/catalog/tea-02` and explain which of the four parts moved; move the
    `getAvailability` 600 ms out of the shift path by a fallback of the same shape and show
    CLS 0 in 10 runs). Starters under `examples/3.10/exercises/`, solutions under
    `examples/3.10/solutions/` (same file names), `run-all.sh` and a saved output, as 3.9.13
    did.

14. Interview (12) and quiz (9) (480), questions only; the intended answers are written in
    this plan's decision entry for the 3.10.15 writer, as 3.9.14 did. Interview topics:
    what the three Core Web Vitals measure and their thresholds; field versus lab; why a
    Lighthouse score is not a Core Web Vital; simulated versus applied throttling; what
    LCP waits for and the four breakdown parts; `preload` versus `fetchPriority`; why a
    layout shift happens and the reserve-the-space rule; what INP measures and how to
    lower it; why a route ships 580 KB with no Client Component of its own (hedge:
    what the run showed); what a Client Component's imports cost and the Zod example;
    when to use `next/dynamic`; how to keep a performance regression out (a budget).
    Quiz: nine short questions on the facts printed in 3.10.2 to 3.10.11.

15. Summary, cheat sheet, answer key (700). Summary; a one-page cheat sheet as a `text`
    block (thresholds, commands, the order "measure, change one thing, measure again");
    caveats listing exactly the items the version boxes and text state as not run (fact
    list "Not verified"); further reading as shipped doc paths (nextjs.org, web.dev not
    fetched); six exercise solutions (short inline, long by key lines; verified files),
    12 interview and 9 quiz answers, each checked against the cited section's saved run.

## Terms

Owns (matches course/plans/part-03.md section 3): Core Web Vitals (LCP, INP, CLS, TTFB);
Web Vitals attribution and `onLCP`, `onINP`, `onCLS` (`web-vitals`); RUM vs synthetic;
performance budget.

Term amendments to the Part plan table (taught here and nowhere else in Part 03; record
in decisions.md): layout shift, field data, lab data (3.10.2); `useReportWebVitals`
(3.10.3); Lighthouse, simulated throttling, applied throttling, performance score
(3.10.4); JavaScript payload, `next analyze` (3.10.5); LCP element, LCP breakdown
(3.10.6); long task, yielding, `next/script` strategy, INP in detail (3.10.8); client
island, `next/dynamic` (3.10.9). The Part plan's "RUM vs Synthetics" is taught as the two
rows `RUM` and `synthetic monitoring` in 3.10.2 with the comparison in the text.
"Core Web Vitals" has no glossary row today; `hydration` (2.1.5), `prefetch (Next.js)`
(3.8.6), `static shell` (3.4.7), `streaming` (3.3.4), `dynamic import()` (1.8.4),
`code splitting` (2.7.6), `bundle` and `chunk` (1.8.7), `Profiler API` (2.10.2) exist and
are cross-referenced, not redefined. Before writing, each section writer re-checks
`course/glossary.md` for `main thread` and `percentile` (neither found on 2026-12-12) and
defines the word in one sentence where it is used.

Cross-references (defined elsewhere, not redefined): `<Image>` `preload`, `sizes`, `fill`
3.9.6; `next/font` and its fallback face 3.9.8; Suspense fallbacks and streaming 3.3.4,
3.3.5; static shell and dynamic hole 3.4.7; blocking prerender and Cache Components
3.5.7 and 3.6.10; Client Component boundary and serialization 3.2.3 to 3.2.6; `prefetch`
and `Link` 3.8.6; Proxy matcher 3.8.3 (the proxy also runs for every page this chapter
requests; a probe that shows the `x-tenant-id` header on a static file would say so);
Server Actions 3.6; dynamic `import()` 1.8.4; hydration 2.1.5; `useTransition` 2.7.2;
Profiler, memo, React Compiler and the rule "measure, then fix what measured" 2.10.1,
2.10.2, 2.10.5. Forward references only (one plain sentence, no teaching): CDN and edge
caching 9.3; observability, RUM storage and tracing 9.7; budgets in CI 9.9;
self-hosting and security headers 3.11; Web Workers (not taught in the book at this
point). Use "Chapter 9.9" (not "Section") for Parts 07 and later.

Glossary rows to add (one per owned term, sorted, in the section that defines it): `Core
Web Vitals`, `layout shift`, `field data`, `lab data`, `RUM`, `synthetic monitoring`
(3.10.2), `useReportWebVitals`, `Web Vitals attribution` (with `onLCP`, `onINP`,
`onCLS`) (3.10.3), `Lighthouse`, `simulated throttling`, `applied throttling`,
`performance score`, `performance budget` (3.10.4), `JavaScript payload`, `next analyze`
(3.10.5), `LCP element`, `LCP breakdown` (3.10.6), `INP` (extended), `long task`,
`yielding`, `next/script` strategy (3.10.8), `client island`, `next/dynamic` (3.10.9).
Existing rows touched: `streaming` (3.3.4) and `lazy loading (images)` (3.9.6) get no
edits; the 3.10.2 writer adds the row for `layout shift` and does not edit closed
chapters (3.3.4, 3.9.6, 3.9.11 already point forward in one sentence).

## Lab

Part plan row 3.10 is followed, with the recorded deviations below. `web-next` after
3.10 (no new dependency; `acme-orders/package.json` and `web-next/package.json`
unchanged):

Lab A (3.10.10):

- creates `src/perf/WebVitalsReporter.tsx` (`"use client"`, `useReportWebVitals` with a
  module-level callback), `src/perf/formatMetric.ts` (pure: rating by the thresholds and
  the one-line JSON), `scripts/perf-notes.md` (ledger only, hand-written numbers);
- changes `app/layout.tsx` (mounts `<WebVitalsReporter />` inside `<body>`, before the
  tenant `<Suspense>`);
- tests in `test/perf.test.mts` (rating at the boundaries 2500 and 4000, `CLS` 0.1 and
  0.25, the JSON line; about 3 tests).

Lab B (3.10.11):

- creates `src/perf/singleFlight.ts` (pure), `src/shop/state.ts` (the
  `initialAddToCartState` constant, `import type` for `AddToCartState`);
- changes `src/ui/LiveCatalog.tsx` (refresh wrapped in `singleFlight`),
  `src/shop/schema.ts` (the constant moves out), `app/(shop)/catalog/_components/
  AddToCartForm.tsx` (imports from `state.ts`), `app/(shop)/catalog/[sku]/page.tsx` (the
  fallback reserves the second line); `scripts/perf-notes.md` completed;
- tests in `test/perf.test.mts` (`singleFlight` shares one promise among concurrent
  callers, runs again after it settles, runs again after a rejection; about 3 tests);
- gates after both labs: `npm test` is 293 plus the new tests (about 299; the 3.10.11
  writer records the exact total), `npm run typecheck` clean, `npm run build:web-next`
  passes, the `.next/static` chunk table printed before and after.

Must already exist (all true after 3.9): `cacheComponents` and `partialPrefetching` true,
`app/layout.tsx` with `localFont` and the tenant read in `<Suspense>`,
`app/(shop)/catalog/[sku]/page.tsx` with `<ProductImage ... hero />` (`fill`, `sizes`,
`preload`) and the `<Suspense>` around `Details`, `src/ui/LiveCatalog.tsx`,
`src/shop/schema.ts` exporting `initialAddToCartState`, `public/products/*.jpg`.

Examples: `examples/3.10/perf-app/` (fixture and variants, 3.10.2 to 3.10.9),
`examples/3.10/broken/`, `examples/3.10/clinic/`, `examples/3.10/lab/` (probe-lab-a.sh,
probe-lab-b.sh, gates.sh), `examples/3.10/exercises/`, `examples/3.10/solutions/`,
`examples/3.10/quiz/`, with their saved `*-output.txt` files.

### Deviations from the Part plan row 3.10 (record in decisions.md)

1. "`web-vitals` reporting in a tiny `WebVitalsReporter.tsx`": the file uses
   `useReportWebVitals` from `next/web-vitals`, which ships in Next.js 16.4.6 and wraps a
   compiled copy of `web-vitals` (fact 5). The npm package `web-vitals` (6.2.3) is **not**
   installed in `acme-orders` or `web-next` (the Part plan: no new dependencies); its
   attribution build is used once through `npm pack` into a temporary directory and a
   Playwright injected script (fact 6), because the Next.js attribution flag returned
   `null` on 16.4.6.
2. "client-side hydration visible in DevTools Network (described, not pasted)": followed;
   the section describes the DevTools view and pastes the real Playwright request list,
   which the Part plan did not forbid.
3. "Lighthouse-driven changes ... (manual score from a recorded run)": Lighthouse 13.8.0
   did run here (fact 16), so the scores come from saved runs rather than being recorded
   by hand; the ledger still holds hand-copied medians. Lighthouse is installed into a
   temporary directory by the probe, never into the repo.
4. "two re-render / re-fetch reductions": one re-fetch reduction (`singleFlight`, fact
   14) and one payload reduction (the Zod split, fact 4), plus one Lighthouse-driven CLS
   change; no re-render reduction because the render counter found none to fix (fact 14).
   The lab adds the files `src/perf/formatMetric.ts`, `src/perf/singleFlight.ts` and
   `src/shop/state.ts`, which the Part plan's creates column does not list; they are
   one small file each and keep the logic testable.
5. "a flow that goes from LCP 2.8s to LCP 1.2s through the changes documented in 3.5,
   3.6, 3.9": a target, not a promise. The ledger records the measured rows (fact 7, 8,
   for example 2.6 s to 1.3 s under Lighthouse applied throttling for the `preload` alone)
   and says the target was or was not reached. Changes 3.5 and 3.6 contribute a
   measurable but small difference in this app (fact 8); the section says so.
6. Chapter budget 6,560 against the Part plan's 6,400 (+2.5%), two lab sections as in 3.9.

## Decisions taken in this plan (also in course/decisions.md)

- Lighthouse runs: yes, 13.8.0 installed per run in `mktemp -d`, never a dependency; the
  default (`simulate`) and `--throttling-method=devtools` are both reported, with the
  spread, because the two modes disagreed on the preload effect (fact 7, 8, 16).
- `useReportWebVitals` from `next/web-vitals` is the reporter; `web-vitals` is named
  (`onLCP`, `onINP`, `onCLS`, `web-vitals/attribution`) and run from a tarball, not
  installed (deviation 1).
- The "2.8 s to 1.2 s" flow is a recorded ledger, not a promise (deviation 5).
- React Compiler, `optimizePackageImports`, `inlineCss`, `staleTimes`,
  `instrumentation-client`, the `worker` strategy and the interactive analyzer are named,
  not run.
- Playwright figures are loopback, headless, one machine and say so; no claim about real
  users, real networks or search ranking.
- Ports for 3.10 probes start at 3481. Scratch runs left no server running.

## Versions

Rows of course/versions.md the `::: version` box uses: Node.js 26.14.0; Next.js 16.4.6;
React / react-dom 19.3.1; TypeScript 6.0.3; Chrome for Testing 158.0.8127.36 and
Playwright 1.63.0 (rows added in 3.6); curl 8.5.0 (named where it matters). Not in
versions.md yet and to add by the 3.10.1 writer with the command that printed each value
(3.6 review lesson): Lighthouse 13.8.0 (`npm view lighthouse version`, engines node
`>=22.19`, installed per run in a temporary directory, not a dependency); `web-vitals`
6.2.3 (`npm view web-vitals version`, `npm pack` tarball read in a temporary
directory, Apache-2.0, not installed; Next.js bundles its own compiled copy whose
`package.json` has no version, so the book does not claim one).

Version-sensitive facts to flag with `::: version` in the text: `next build` prints no
First Load JS column in 16.4.6 (observed); `next analyze` (16.1) and `analyze export`
(16.4) from the shipped `package-bundling.md`; `useReportWebVitals` in `next/web-vitals`
(shipped doc; Next.js 16.4.6 observed) and the attribution flag returning `null`
(observed, flag marked experimental in the shipped doc); `preload` prop and the
deprecation of `priority` in 16.0.0 (shipped `image.md`, already flagged in 3.9.6, one
clause); the `fetchPriority` advice of the shipped `image.md`; the `x-nextjs-*` and
`Cache-Control: private, no-cache, no-store` headers on the PPR page (observed); the
`next/script` `worker` strategy status (shipped); Lighthouse 13.8.0 audit ids and
defaults (observed, they change between majors); Chrome 158 event timing and
`layout-shift` behaviour (observed).

## Docs

Installed with Next.js 16.4.6 (nextjs.org unreachable on 2026-12-12; read from
`acme-orders/web-next/node_modules/next/dist/docs/`):

- `01-app/03-api-reference/04-functions/use-report-web-vitals.md` and
  `01-app/02-guides/analytics.md` (the hook, the metric fields, sending results);
  `01-app/03-api-reference/05-config/01-next-config-js/webVitalsAttribution.md`
  (experimental)
- `01-app/02-guides/production-checklist.md` (Lighthouse and `useReportWebVitals` under
  "Before going to production", the analyzer)
- `01-app/02-guides/package-bundling.md` (`next analyze`, `--output`, `--snapshot`,
  `export`), `01-app/02-guides/lazy-loading.md` (`next/dynamic`, `ssr`, the Server
  Component note), `01-app/02-guides/scripts.md` and
  `01-app/03-api-reference/02-components/script.md` (strategies)
- `01-app/03-api-reference/02-components/image.md` (`preload`, `fetchPriority`),
  `01-app/03-api-reference/02-components/font.md` (`adjustFontFallback`), `link.md`
  (`prefetch`), `01-app/02-guides/prefetching.md`, `optimizing-prefetching.md`,
  `01-app/03-api-reference/05-config/01-next-config-js/` `reactCompiler.md`,
  `optimizePackageImports.md`, `inlineCss.md`, `staleTimes.md`, and
  `01-app/03-api-reference/03-file-conventions/instrumentation-client.md` (named)

Outside the installed docs: the `web-vitals` 6.2.3 README and `src/on*.ts` thresholds (npm
tarball, 2026-12-12); the Lighthouse 13.8.0 report JSON of the runs. Public URLs for
Further reading are taken from the links the installed docs contain (for example
`app/api-reference/functions/use-report-web-vitals`, `app/guides/production`,
`app/guides/lazy-loading`, `app/guides/scripts`) plus `https://web.dev/articles/vitals`,
`https://github.com/GoogleChrome/web-vitals` and `https://developer.chrome.com/docs/
lighthouse/overview`, all stated as not fetched (403 here), as in 3.6.15 to 3.9.15.

## Notes for section writers

Lessons carried over from reviews/chapter-3.6.md to 3.9.md (all apply), plus the
measurement rules of this chapter:

- Every probe builds itself first and bounds every wait; copy the 3.9 helper functions.
  Run probes as `bash script.sh` (a probe's `setsid ... &` server pid is only usable from
  a script). Start the server in its own process group, kill it by that pid (`kill --
  -"$server"`), never `pkill -f`. This container has no `ss`: check the port with a `curl`
  before every start. A stale `next-server` answers on its port with the old build: check
  the port is free first, kill only the pid you started. Re-run each probe twice and
  diff.
- Timings: print the run count, every run (or the median and the min to max), the
  machine line (`nproc`, Node.js, Chrome version) and the date. A single number is never
  a result. Say "loopback, headless Chrome 158, one machine". Do not generalise to users,
  networks, devices or other Next.js versions. Lighthouse numbers carry the mode
  (`simulate` or `devtools`) and the run count.
- Do not promise a number the runs do not give; if the ledger misses the Part plan's
  2.8 s to 1.2 s target, say so plainly (deviation 5). Do not tune the fixture until a
  number looks good; the control row (state `a` measured twice) shows the noise.
- Do not derive a layout-shift value by hand (fact 9), do not teach the attribution flag
  as working (fact 6), do not claim why a route is prefetched twice (fact 13), and do
  not claim what the `other`-typed requests were (fact 14).
- The Lighthouse probe never writes into `acme-orders`, never installs a dependency
  there, prints only the summary line per run, and says what a reader without Chrome
  should expect (the probe stops with one line if `CHROME_PATH` is not executable).
  GUIDE.md gets one short paragraph on running it (the 3.9 review added the same for
  its probes).
- Qualify claims: `next build` then `next start`, Node.js 26.14.0, Next.js 16.4.6.
  Where a run contradicts the shipped docs, report the observation and say the docs
  differ. The shipped docs say `preload` should not be combined with `fetchPriority`; the
  `v-fp` run is a replacement, not a combination.
- Hash-named files (`0hnoxtdczagsk.js`, `Inter_latin-s.p.420__ss3dhcn3.woff2`,
  `opengraph-image-14t1q6`, the `_0D_...` and `W5Tdgq_className` classes) differ between the
  fixture and the lab and between machines: print what the run printed, run twice, and
  list what varies in the progress log. Chunk byte counts depend on the build and will
  differ.
- Probe edits are explicit `cp variants/...` lines; no cumulative `sed` chains printed as
  if cumulative; the book prints the script's lines. The render counter of fact 14 is a
  variant file, never committed to `web-next`.
- The 3.8 proxy runs for every route measured here except where its matcher excludes
  (`_next/static`, `_next/image`, `favicon.ico`); if a probe shows the proxy interfering,
  say so and cross-reference 3.8.3.
- Word counts include headings; ceilings are +10% of the section target and the chapter
  hard cap is 7,000. Wrap prose at 88 columns. Tables only for comparisons (thresholds,
  chunk bytes, the lever table, the ledger); at most 25% bullets and tables per teaching
  section; the 3.10.15 cheat sheet is a code block or a short table, not a list of
  bullets.
- Unsafe-looking items are fixtures: the injected `web-vitals` build and the 300 ms busy
  loop live in `examples/3.10/perf-app/variants/` only. Fonts and images already in
  `web-next/public` and `src/fonts` are reused; no binary file is added by this chapter.
