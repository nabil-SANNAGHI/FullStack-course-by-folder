# Chapter 3.7 — Route Handlers & Backend-for-Frontend Patterns

Status: approved (automatic, 2026-12-11)

Part: 03. Prerequisites: 3.6 (Server Actions, `idempotent action`), 3.5 (Cache Components,
`"use cache"`, blocking prerender), 3.3 (streaming), 3.2 (request-time APIs, boundary),
3.1.2 (`route.ts` named). Outside Part 03: 1.7.5 (`AbortSignal`), 2.8.6 (Standard Schema).

## Scope

`route.ts` files; the Web `Request` and `Response` plus `NextRequest` and `NextResponse`;
async `params`; reading bodies and answering errors; how a `GET` handler is prerendered or
run per request under Cache Components; Web Streams for chunked responses; draft mode;
`after()`; the Backend-for-Frontend pattern and where a Route Handler is the wrong tool;
an idempotency-key-aware `POST`. HTTP semantics, REST design and idempotency in depth stay
in Part 07 (7.1, 7.2, 7.3; locking and idempotency at the database in 6.7); CORS in 8.4;
sessions in 8.6; `proxy.ts` in 3.8. Node.js streams are Chapter 4.4: only the Web Streams
subset the handler needs is taught here.

## Verified facts already in hand

Every item below was run on 2026-12-11 against a scratch copy of `acme-orders/web-next`
(Next.js 16.4.6, Node.js 26.14.0, `cacheComponents` and `partialPrefetching` true,
`next build` then `next start`, curl, one real Chrome 158 run with Playwright for the
action calls). The section writers re-run each one into a saved file; none of this is
book text yet. The scratch fixtures are not committed.

1. A `GET` handler with no request-time API is prerendered at build: route table `○`,
   `cache-control: s-maxage=31536000`, `x-nextjs-cache: HIT`; two curls return the same
   body. Reading `Math.random()`, `request.nextUrl.searchParams`, `cookies()` or
   `await connection()` makes it `ƒ` (two curls differ). A `GET` that calls a
   `"use cache"` helper with `cacheLife("minutes")` is `○` with `Revalidate 1m, Expire 1h`
   and `cache-control: s-maxage=60, stale-while-revalidate=3540`.
2. Surprise (frozen read): an `app/api/products/route.ts` that returns an in-memory
   `listProducts()` and touches no request-time API is `○` and serves the build-time array
   for ever, so a product published at run time never appears. The same file reading
   `getCatalog()` (the tagged `"use cache"` read from 3.6) is `○ 1m / 1h` and showed the
   product published through the 3.6 action on the very next request (the action's
   `updateTag("products")` invalidated the route's entry).
3. Surprise (separate module instances): in a production build the route-handler bundle and
   the page/action bundle each get their own copy of a module. A `POST /api/bump` handler
   that called `addLine("acme", "ana", ...)` twice made `/api/count` (route) report 2 while
   the catalog page (same cookie) kept showing 0; the 3.6 `addToCartAction` write showed on
   the page but not in the route handler. Moving the `Map`/array into a
   `globalThis.__acme...` singleton (`??=`) fixed both directions (route 1 after one action
   write, page 2 after one more route write, products published by the action listed by the
   route). Not run: `next dev`, several server instances (a singleton does not help there:
   a database does, Part 06).
4. `route.ts` beside `page.tsx` in one folder fails the build: `Conflicting route and page at
   /conflict: route at /conflict/route and page at /conflict/page`. `export const dynamic =
   "force-static"` in a route file fails the build: `Route segment config "dynamic" is not
   compatible with nextConfig.cacheComponents. Please remove it.` (the docs' caching page
   still shows `force-static`; with Cache Components on it is wrong).
5. Surprise (throw at build): a `GET` handler with no request-time API that throws fails
   `next build` (`Error occurred prerendering page "/api/boom"`, exit 1) because the build
   runs it. With `await connection()` first, the build passes, the route is `ƒ`, the client
   gets `500` with an empty body and the real `Error: secret detail` appears only in the
   server log.
6. `after()` in a prerendered `GET` ran twice at build time (two builds' worth of log) and
   never at request time; in a `ƒ` handler the log showed `HANDLER-RETURNING r1` then
   `AFTER-RAN r1` about 500 ms later, after the response had been sent. The shipped
   `after.md` says the same ("calling it does not cause a route to become dynamic").
7. Params and typing: `RouteContext<"/api/items/[id]">` compiles only after types are
   generated: with no `.next` folder `tsc` fails `TS2304: Cannot find name 'RouteContext'`;
   `next typegen` fixes it (`next build` also generates them). `ctx.params` is a `Promise`;
   `await ctx.params` gives `{ id: "7" }`. An explicit `{ params: Promise<{ id: string }> }`
   needs no generated file, which is why the lab uses it (a fresh clone must pass
   `npm run typecheck` without a build).
8. `request.cookies.get("tenant")` and `(await cookies()).get("tenant")` both returned
   `acme`; `NextResponse.json(...)` plus `res.cookies.set("seen", "1", { httpOnly: true })`
   gave `set-cookie: seen=1; Path=/; HttpOnly`. `NextResponse.json({ error }, { status:
   404 })` gave `404` and the JSON body.
9. Methods: exporting `GET` and `POST` answers `OPTIONS` with `204` and `allow: GET, HEAD,
   OPTIONS, POST` and `PUT` with `405`; a file exporting only `GET` answered `POST` with
   `405` and `Allow: GET` (and `OPTIONS` with `405`, not the automatic `204` the shipped
   `route.md` promises for a handler without `OPTIONS`; cause not investigated, so the
   chapter claims only the observed `204` for the two-method file and the observed `405`).
10. Streaming: a `ReadableStream` with three `enqueue` calls 300 ms apart reached `curl -N`
    as three lines at 300 ms spacing (the timestamps in the output), with `content-type:
    application/x-ndjson` and `Transfer-Encoding: chunked`; also with `Accept-Encoding:
    gzip`. A never-ending stream under `curl --max-time 1` logged `SIGNAL-ABORTED` and
    `STREAM-CANCELLED` (the underlying source's `cancel()` ran and `request.signal`
    fired), which is how a handler stops its timer when the client leaves.
11. Draft mode: `(await draftMode()).enable()` set `__prerender_bypass=<32 hex>; Path=/;
    Secure; HttpOnly; SameSite=none`; sending that cookie value back made a second handler
    report `isEnabled: true`; no cookie or `abc` reported `false`; `disable()` answered
    with the same cookie emptied and expired. The shipped `draft-mode.md` says a new value
    is generated by each `next build`; the same value appeared in three builds in the
    scratch copy, so the chapter does not claim either way until two clean builds are
    compared (Section 3.7.7 writer: run it and report). Over plain HTTP the `Secure` flag
    means a browser may drop the cookie (docs: allow third-party cookies for local HTTP).
12. Self-fetch: a Server Component that does `fetch("http://localhost:PORT/api/products")`
    outside Suspense fails `next build` with the 3.5.7 blocking-prerender error (not a
    connection error); inside `<Suspense>` with the origin taken from `await headers()`
    (`host`) it builds (`◐`) and works at request time. The shipped BFF and Route Handlers
    guides advise calling the shared function directly from a Server Component, and this
    chapter agrees (see the lab deviation below).
13. Testing: `GET`/`POST` exports are plain functions. Under the root `tsx --test` runner a
    test can call `item(new NextRequest("http://t/api/items/0"), { params:
    Promise.resolve({ id: "0" }) })` and assert `404` and the JSON body (3 tests ran in
    about 2 s). A handler that calls `cookies()` rejects outside a request (the test
    asserted the rejection) and a handler that reaches `cacheTag()` throws `` `cacheTag()` is
    only available with the `cacheComponents` config `` outside Next.js; the test-friendly
    shape is a thin `route.ts` over a core function that takes plain arguments, the same
    split the 3.6 tests used.

Not verified (do not teach as fact without a run): `next dev` behaviour of any of the
above; streaming through a CDN or proxy; `NextResponse.redirect`/`rewrite`/`next()` (3.8);
`maxDuration`; `export const runtime`; CORS preflight beyond the automatic `OPTIONS`;
request-body size limits; `request.formData()`; webhooks.

## Sections (15)

| # | Section | File | Anatomy item | Words |
| --- | --- | --- | --- | --- |
| 1 | Why this matters, objectives, prerequisites | 3.7.01-why-this-matters.md | 1, 2 | 320 |
| 2 | What a Route Handler is | 3.7.02-what-is-a-route-handler.md | 3 | 430 |
| 3 | `NextRequest`, `NextResponse` and `params` | 3.7.03-next-request-response.md | 3 | 460 |
| 4 | Bodies, validation and error responses | 3.7.04-bodies-errors.md | 3 | 440 |
| 5 | `GET` handlers: prerendered or per request | 3.7.05-get-caching.md | 3 | 480 |
| 6 | Web Streams and streaming responses | 3.7.06-web-streams.md | 3 | 450 |
| 7 | Draft mode and `after()` | 3.7.07-draft-mode-after.md | 3 | 420 |
| 8 | Backend-for-Frontend: use it, and when not to | 3.7.08-bff.md | 3 | 460 |
| 9 | An idempotent `POST` | 3.7.09-idempotent-post.md | 3 | 400 |
| 10 | Lab A: products and health routes | 3.7.10-lab-products-health.md | 4 | 430 |
| 11 | Lab B: orders, 401 and a live catalog | 3.7.11-lab-orders.md | 4 | 430 |
| 12 | Clinic: frozen reads, split stores, build-time throws | 3.7.12-common-mistakes.md | 5 | 350 |
| 13 | Exercises (6) | 3.7.13-exercises.md | 6 | 210 |
| 14 | Interview (12) and quiz (9) | 3.7.14-interview-quiz.md | 7, 8 | 560 (was 960 with answers; answers moved to 3.7.15; ceiling 616, decisions.md 2026-12-11 review) |
| 15 | Summary, cheat sheet, answer key | 3.7.15-summary-answer-key.md | 9, 10 | 850 (was 700; ceiling 935, decisions.md 2026-12-11 review) |

Total 6,940 prose words. Section ceilings are +10% of the target, but the chapter hard cap
is 7,000 (course/brief.md): a section writer who lands above target must say so in the
progress log, and the orchestrator trims or raises another section's budget before the
chapter passes 7,000. Part plan budget for 3.7 is 6,400; 6,940 is +8.4%, inside the
10% rule, and equals the 3.6 allowance (recorded in decisions.md).

### Section detail

Each core section follows the nine teaching steps of course/style-guide.md section 2;
a step that does not apply gets one sentence. Examples live in `examples/3.7/` unless a
`web-next` path is named. All runs use `next build` and `next start` on a free port, with
a probe script that builds first and bounds every wait at 90 s through a copy of
`examples/3.6/probe-lib.sh` conventions (`wait_for`, `build_quiet`), and every probe is
saved with its output file (lesson from reviews/chapter-3.6.md, M-3). No `sed` chains:
any file edit a probe makes is a script line the book prints.

1. Why this matters, objectives, prerequisites (320). Scenario: the Acme mobile partner
   needs `GET /api/products` as JSON, and the team's first answer is "call the Server
   Action": the action URL is a `POST` to the page with a build-specific Action ID and a
   multipart body (3.6.2), not an API. Six objectives; prerequisites list 3.6.2,
   3.6.12, 3.5.3, 3.5.7, 3.2.5, 3.3.4. Chapter heading, `::: version` box (Node.js
   26.14.0, Next.js 16.4.6, React 19.3.1, TypeScript 6.0.3, Zod 4.6.7, Chrome 158 and
   Playwright 1.63.0 only if a browser run is quoted) and the sentence that nextjs.org was
   unreachable so facts come from the installed docs and runs. No terms, no example.

2. What a Route Handler is (430). Motivation: a URL that answers with bytes, not a page.
   Intuition: `route.ts` is `page.tsx` with the UI taken out; the HTTP verb is the function
   name. Defines **Route Handler** (`route.ts`; exports named `GET`, `POST`, `PUT`, `PATCH`,
   `DELETE`, `HEAD`, `OPTIONS`; receives a `Request`, returns a `Response`; no layout, no
   client navigation; public by construction, anyone with the URL can call it). Smallest
   example `examples/3.7/handlers-app/app/api/hello/route.ts` with curl output; what-if:
   `route.ts` next to `page.tsx` (build error, Verified fact 4, saved under
   `examples/3.7/broken/`), `PUT` against a `GET`-only file (`405` with `Allow`, fact 9),
   `HEAD`. Trade-off table of Route Handler versus Server Action versus Server Component
   read (comparison table allowed), pointing at 3.6.2's one-line rule. Terms: Route Handler.
   Examples: handlers-app (`cacheComponents: true` fixture reused by 3.7.3 to 3.7.7).

3. `NextRequest`, `NextResponse` and `params` (460). Motivation: the plain `Request` makes
   you parse cookies and query strings by hand. Defines **NextRequest** (`Request` plus
   `cookies`, `nextUrl` with `searchParams`, `pathname`) and **NextResponse** (`Response`
   plus `json()`, `cookies`; `redirect`, `rewrite` and `next` only named and sent to 3.8,
   Proxy). Runs: `nextUrl.searchParams`, `request.cookies.get` against `cookies()` (fact
   8), `NextResponse.json(body, { status })` for the `404`, `res.cookies.set` with
   `httpOnly`. Dynamic segment: `context.params` is a `Promise` (cross-ref 3.1.4), the
   explicit type, then `RouteContext<"/api/items/[id]">` and its `TS2304` before `next
   typegen` (fact 7; broken file and tsc command saved). Mistake: forgetting `await
   ctx.params` (TS error, run it). Trade-off: `Response.json` versus `NextResponse.json`
   (use `NextResponse` only when you need its cookie API). Terms: NextRequest,
   NextResponse, `RouteContext` helper (new, see Term amendments).

4. Bodies, validation and error responses (440). Motivation: input from outside is
   untrusted and `request.json()` throws on malformed JSON. Walk through a `POST` that
   parses, validates with a Zod schema (cross-ref 3.6.5 and 2.8.6, schema reuse by
   import, not redefinition), and answers `400` with field errors (one convention, stated as
   such; other teams choose `422`; HTTP semantics in depth forward to Section 7.1, error
   envelopes to 7.3), `404`, `500`. Runs: malformed body, valid body, missing key. The
   unhandled throw: client sees `500` with an empty body, the message only in the server
   log (fact 5, second half), so never put secrets in a thrown message and never rely on
   it for client feedback; a `try`/`catch` that returns a generic `500` body. Security: a
   Route Handler has no CSRF protection of its own and no automatic origin check (a Server
   Action has one, 3.6.2): forward to Section 8.4. Testing: call the exported function with
   a `Request` (fact 13). Term: none new.

5. `GET` handlers: prerendered or per request (480). Motivation: the same file may run once
   at build or on every request, and the route table is where you read which. Cross-refs
   3.4.7 (static, dynamic rendering), 3.5.2 to 3.5.4 (`"use cache"`, `cacheLife`), 3.5.7.
   Walk through facts 1 and 2 with one fixture route per case and the build route table
   and curl pairs in one saved output: static `○`, `Math.random` `ƒ`, `nextUrl`
   `searchParams` `ƒ`, `cookies()` `ƒ`, `connection()` `ƒ`, `"use cache"` helper `○ 1m
   1h`. Defines **`connection()`** (waits for an incoming request, opting the route into
   request time without reading data; replaces the old habit of reading a header you do
   not need). The frozen-read mistake (fact 2) with the fix by `connection()` and the fix
   by a tagged `"use cache"` read, both run; `force-static` fails the build (fact 4,
   quote the error). Non-`GET` methods are never prerendered. Performance: `○` answers
   come from the cache with `s-maxage`, which a CDN may keep (forward to 9.3). Version
   note box: the shipped `route.md` still shows `force-static` and `revalidate` examples;
   with `cacheComponents` they fail. Term: `connection()` (new).

6. Web Streams and streaming responses (450). Motivation: a long export or a live feed
   should start arriving before it ends. Intuition: a hose, not a bucket. Defines **Web
   Streams** (the WHATWG `ReadableStream` with `enqueue`, `close`, `cancel`; also
   `TextEncoder`; global in Node.js and the same API as the browser; Node's own
   `stream` module is a different API, Chapter 4.4) and distinguishes byte streaming
   here from UI streaming (3.3.4). Example `/api/orders/export` style: NDJSON, three
   lines 300 ms apart with `curl -N` timestamps (fact 10); content type
   `application/x-ndjson`. What-if: build the whole array first (one chunk, same data,
   timestamps collapse); client leaves (`cancel()` and `request.signal`, cross-ref 1.7.5;
   output `STREAM-CANCELLED`, `SIGNAL-ABORTED`). Mistake: a `setInterval` never cleared
   in `cancel()`: run it with `--max-time` and show the leak by the interval still logging
   (a probe that prints a counter after the client has gone, bounded). Trade-off: SSE
   and WebSockets belong to 7.7; a proxy or CDN may buffer (not run, say so). Terms: Web
   Streams.

7. Draft mode and `after()` (420). Two small response-lifecycle tools. Draft mode: the
   Route Handler that sets and clears the bypass cookie (the owner of the term; 3.2.5
   points here). Defines **draft mode** (`draftMode().enable()` and `.disable()` in a
   Route Handler set or delete the `__prerender_bypass` cookie; `isEnabled` reads it; while
   on, `"use cache"` scopes re-execute and are not saved; enabling inside a caching scope
   throws, per the shipped doc, not run). Run: enable, send the cookie to a second route,
   `isEnabled` true/false/forged value (fact 11), including the cookie attributes and the
   Secure-over-HTTP warning; run two clean builds and compare the value (fact 11) before
   writing any sentence about it. Security: the enable route must be protected (a secret
   check or a signed-in staff session), or anyone can read unpublished drafts: show the
   guard against `canPublish` from 3.6.7. `after()`: defines **`after()`** (a callback run
   after the response finishes; runs in `ƒ` handlers; in a prerendered handler it runs at
   build time, fact 6, log shown). Use: audit log, analytics ping; not for work the
   response depends on. Terms: draft mode, `after()` (new).

8. Backend-for-Frontend: use it, and when not to (460). Motivation: the browser should not
   call five services with five credentials. Intuition: a maître d' who takes the
   table's order and talks to the kitchen. Defines **BFF (Backend-for-Frontend)**: a server
   layer owned by the front-end team that shapes backend data for one UI (aggregate, trim,
   rename, hide secrets, set cookies), here Route Handlers plus Server Components and
   Actions in one Next.js app. Decision rules, each with a run: (a) the page's own Server
   Component should call the shared function (`getCatalog`) directly, not `fetch` its own
   route: the self-fetch fails at build outside Suspense and adds a hop inside (fact 12,
   both runs saved, the failing one under `examples/3.7/broken/`); (b) a route handler is
   for clients that are not your React tree (mobile app, partner, webhook, `curl`, a
   Client Component's `fetch`); (c) a Server Action is for your own forms (3.6). The
   **separate module instance** finding (fact 3) as the reason shared state goes through
   one `globalThis` singleton in the lab and through a database later (Part 06);
   saved two-probe output (before: route 2 / page 0; after: both 1 and 2). Authentication:
   a Route Handler is public; an empty `401` shows the check belongs in the handler,
   with the real session design forward to Section 3.8 and 8.6 (the 3.6.7 cookie stub is
   reused). Trade-off: a BFF is one more thing to deploy and version; alternatives (call
   backend from the browser with CORS: 8.4; GraphQL: 7.5; tRPC: 7.6). Terms: BFF.

9. An idempotent `POST` (400). Motivation: a client times out and retries `POST /api/orders`;
   without a guard the order is created twice (3.6.12 showed the double submit for an
   action). Cross-reference the glossary row `idempotent action` (3.6.12): the same claim
   rule, now on an HTTP header. Teaches only the mechanics: read the `Idempotency-Key` header,
   `400` when missing, claim it before the first `await`, first call `201` with the new
   order, replay `200` with the stored order and an `idempotent-replayed: true` header,
   same key with a different body `409`; semantics of `POST`, `PUT` and safe retries are
   Section 7.1, key lifetime, storage and error design are Section 7.3, a database unique
   constraint is Section 6.7: say so once and stop. Runs: curl twice with one key (one
   order), with a new key (two orders), missing key, same key other body. Two concurrent
   curls (the claim is synchronous in one process, so one order; across processes it is
   not, say so). Mistake: key claimed after an `await` (run the broken variant,
   two orders). Security and testing: keys are per tenant and user; the in-memory store
   resets on restart. No new term (idempotency key is defined in 7.3; the plain sentence
   here cross-references it and `idempotent action` in 3.6.12).

10. Lab A: products and health routes (430). Guided. web-next changes, step by step with
    the real output after each: (1) `src/shop/store.ts`: a `globalThis` singleton helper
    `shared<T>(name, make)` and `listProducts.ts`, `cartStore.ts` moved onto it (the fix
    for fact 3; existing 261 tests keep passing); (2) `src/api/products.ts` (core: returns
    the catalog DTO with `priceCents`, `sku`, `name`) and `app/api/products/route.ts` (thin
    `GET` calling `getCatalog()`, so `○ 1m/1h` and publish shows up after `updateTag`);
    (3) `src/api/health.ts` and `app/api/health/route.ts` (`await connection()`, returns
    `{ status: "ok", uptimeSeconds, at }`, `ƒ`; for the 3.11 probe; no secrets); (4) a
    `404` route `app/api/products/[sku]/route.ts` using `NextResponse.json` and the
    explicit `params` type; (5) `web-next/test/api.test.mts` (core functions and the
    handlers called with `NextRequest`); (6) `probe-lab.sh`: build, start, curl the three
    routes, publish through the 3.6 action in Chrome (Playwright), curl again.

11. Lab B: orders, 401 and a live catalog (430). Guided. (1) `src/orders/orderStore.ts`
    (singleton; `claim(tenant, user, key)` synchronous check-and-set) and
    `src/api/orders.ts` core (validation with a new Zod `orderSchema` imported where 3.6's
    `addToCartSchema` is reused; the cart total from `getCatalog` prices); (2)
    `app/api/orders/route.ts` `POST`: session from the 3.6 cookie stub, empty `401` with
    no cookie, `403` for a tenant mismatch, `400` missing key or bad JSON, `201` then
    `200` on replay, `409` on a conflicting body; `GET /api/orders` for the caller's own
    orders only; (3) `src/ui/LiveCatalog.tsx` Client Component with a "Refresh prices"
    button that `fetch("/api/products")` (the BFF consumer; replaces the Part plan's
    "switch the catalog calls to `fetch`", see deviations) mounted on `/catalog`; (4)
    tests for `orders` (replay, conflict, tenant isolation); (5) `probe-orders.sh` curl
    run plus `browser-live.mjs`. Ends with the empty-`401` example and a pointer to 3.8.

12. Clinic: frozen reads, split stores, build-time throws (350). Debugging walkthroughs,
    each with broken code under `examples/3.7/broken/` or `examples/3.7/clinic-app`, a
    symptom, a diagnosis step and a fix, all run: (1) frozen `○` read (fact 2; diagnosis:
    route table marker and `x-nextjs-cache: HIT`); (2) route and page see different
    counters (fact 3; diagnosis: write in one, read in the other, then a single
    `console.log` of a module-level id in each); (3) handler throws and `next build`
    fails (fact 5); (4) `after()` callback never runs per request (fact 6); (5)
    `force-static` fails build (fact 4); (6) `RouteContext` `TS2304` (fact 7). The seventh
    item, `cookies()` in a test, is in 3.7.13.

13. Exercises (210). Six, two guided, two independent, two challenge, each with a starter
    under `examples/3.7/exercises/` and a test beside it that also runs on the solution
    (`SOLUTION=1`, as 3.6.13): (a) add a `HEAD`-safe `GET /api/products?category=`; (b)
    make a frozen route dynamic two ways; (c) NDJSON export with cancellation; (d)
    idempotency with a `409`; (e) draft-mode enable route with a guard; (f) challenge: an
    `after()` audit entry that must not delay the response, measured. Real starter and
    solution runs saved to `examples/3.7/exercises-output.txt`.

14. Interview (12) and quiz (9) (960). Questions only here; answers go to 3.7.15 (copied
    from a draft file that is deleted afterwards, the 3.6.14 method, each answer re-checked
    against a saved output). Interview topics: Route Handler versus Server Action; why
    not fetch your own route from a Server Component; why a `GET` was frozen; module
    instances across bundles; draft mode security; idempotent `POST` and its limits;
    streaming and cancellation; `after()`; where authentication lives; CORS ownership;
    testing a handler; BFF trade-offs. Quiz: nine, three code questions answered from saved
    outputs, no answers in the file.

15. Summary, cheat sheet, further reading and Answer Key (700). Summary; a one-page
    cheat-sheet table (house precedent 3.5.14, 3.6.15); caveats (not run: `next dev`,
    several instances, CDN buffering, `OPTIONS` automatic handling on a `GET`-only file,
    draft cookie across builds unless 3.7.7 resolved it); further reading: shipped docs
    paths named, nextjs.org URLs copied from the installed docs' own links and marked "not
    fetched" (3.6 precedent), react.dev/MDN/WHATWG streams spec only if cited and marked
    the same way; solutions for the six exercises (re-run with `SOLUTION=1`), 12 interview
    and 9 quiz answers.

## Terms

Owns (matches course/plans/part-03.md section 3): Route Handler (`route.ts`); BFF
(Backend-for-Frontend); `NextRequest`; `NextResponse`; Web Streams; draft mode
(`draftMode().enable()` / `disable()` in a Route Handler).

Term amendments to the Part plan table, recorded in decisions.md on 2026-12-11 (they are
taught here and nowhere else in Part 03): `connection()` (3.7.5), `after()` (3.7.7), the
`RouteContext` helper (3.7.3), and the finding "module instance per bundle" (taught in
3.7.8 as part of BFF, no separate glossary term; the glossary row is `shared singleton
(globalThis)` if the writer of 3.7.8 decides it needs one, otherwise none).

Cross-references (defined elsewhere, not redefined): `route.ts` file convention 3.1.2;
`params` async 3.1.4; request-time API, `cookies()`, `headers()`, `draftMode()` named 3.2.5;
streaming (UI) 3.3.4; static and dynamic rendering 3.4.7; Cache Components 3.5.2,
`"use cache"` 3.5.3, `cacheLife` 3.5.4, `cacheTag`, `updateTag`, `revalidateTag` 3.5.5,
blocking prerender 3.5.7; Server Action 3.6.2, `useActionState` and Zod schema 3.6.5,
authorisation inside the action 3.6.7, `idempotent action`, `double submit` 3.6.12;
`AbortSignal` and cancellation 1.7.5; Standard Schema 2.8.6. Forward references only (one
plain sentence, no teaching): Proxy, `NextResponse.redirect/rewrite`, optimistic check
3.8; HTTP semantics 7.1; REST 7.2; error envelopes and idempotency keys 7.3; locking and
idempotency at the database 6.7; SSE and WebSockets 7.7; GraphQL 7.5, tRPC 7.6; CORS and
CSRF 8.4; sessions 8.6; Node.js streams 4.4; CDN caching 9.3; the 3.11 health probe.

Glossary rows to add (one per owned term, sorted, in the section that defines it):
Route Handler (3.7.2), NextRequest and NextResponse (3.7.3, two rows), `RouteContext`
(3.7.3), `connection()` (3.7.5), Web Streams (3.7.6), draft mode and `after()` (3.7.7),
BFF (3.7.8).

## Lab

Part plan row 3.7 is followed, with one recorded deviation (see below). `web-next` after
3.7:

- creates `src/shop/store.ts` (`globalThis` singleton helper), `src/api/products.ts`,
  `src/api/health.ts`, `src/api/orders.ts`, `src/orders/orderStore.ts`,
  `src/ui/LiveCatalog.tsx`;
- creates `app/api/products/route.ts`, `app/api/products/[sku]/route.ts`,
  `app/api/health/route.ts`, `app/api/orders/route.ts` (matching the Part plan's three
  files plus the `[sku]` route that carries the `404` example);
- changes `src/products/listProducts.ts` and `src/shop/cartStore.ts` to keep their state
  in the singleton (no signature change), and `app/(shop)/catalog/page.tsx` to mount
  `LiveCatalog`;
- tests `web-next/test/api.test.mts` (the Part plan says `.test.mjs`; the repository's
  web-next tests are `.mts`, see cart.test.mts and publish.test.mts, so `.mts`), picked up
  by the existing root `npm test` glob (`web-next/test`); expected total about 261 plus
  the new tests, recorded exactly by the 3.7.10 and 3.7.11 writers;
- no new dependency (Zod 4.6.7 is already installed in web-next); `acme-orders/package.json`
  is unchanged.

Must already exist (all true after 3.6): `cacheComponents` and `partialPrefetching` true,
`src/shop/getCatalog.ts` (tagged `products`), `session.ts` (cookie stub: `tok-ana` staff in
`acme`, `tok-bo` shopper in `globex`), `schema.ts`, `actions.ts` (`publishProductAction`
calls `updateTag("products")`).

Examples: `examples/3.7/handlers-app/` (fixture for 3.7.2 to 3.7.7 with its own
`node_modules` hard-linked from `examples/3.6/actions-app` or `acme-orders/web-next`, as
3.6 did), `examples/3.7/broken/`, `examples/3.7/clinic-app/`, `examples/3.7/lab-*`
(probes), `examples/3.7/exercises/`, `examples/3.7/solutions/`, `examples/3.7/quiz/`.

### Deviations from the Part plan row 3.7 (record in decisions.md)

1. "switches the catalog and cart hydration calls to use plain `fetch` against those
   routes" is NOT done for Server Components: verified facts 3 and 12 show it fails at
   build outside Suspense, adds a network hop inside it, and the shipped guides advise a
   direct call. `/catalog` keeps calling `getCatalog()`. The route handlers are consumed
   instead by a Client Component (`LiveCatalog`, a real `fetch("/api/products")` from the
   browser), which is the legitimate BFF consumer.
2. Test file extension `.mts` (existing convention) instead of `.mjs`.
3. Shared in-memory state moves to a `globalThis` singleton (fact 3). This touches two
   files from 3.6 and must be said in 3.7.10 and in the glossary of the 3.6 stores. The
   3.6 probes never mixed route and page layers, but the review (2026-12-11) found the
   printed 3.6 route tables, test counts and two code blocks older than the app, so
   3.6.10 to 3.6.12 gained one-line pointers to 3.7.8, 3.7.10 and 3.7.11.
4. Chapter budget 6,940 instead of the Part plan's 6,400 (within the 10% rule).
5. Added by the review (2026-12-11): the Part plan row says "one Route Handler uses Web
   Streams for a chunked response" in `web-next`. No `web-next` route streams: Web Streams
   are taught in 3.7.6 on the `handlers-app` fixture only (a streaming export route would
   cost lab words the chapter does not have). Recorded as the fifth deviation; no route
   was added.

## Versions

Rows of course/versions.md the `::: version` box uses: Node.js 26.14.0; Next.js 16.4.6;
React / react-dom 19.3.1; TypeScript 6.0.3; Zod 4.6.7; Chrome for Testing 158.0.8127.36
and Playwright 1.63.0 (added in the 3.6 review) only when a browser run is quoted
(quoted in 3.7.5, 3.7.8, 3.7.10 and 3.7.11, so the 3.7.1 box lists them). curl 8.5.0 got a
row in the review (2026-12-11) because 3.7.6 names its version; if a section adds any new
package, the same session adds its versions.md row with the command that printed the
version (3.6 review lesson).

Version-sensitive facts to flag with `::: version` in the text: `params` is a `Promise`
(since 15; the shipped `route.md` marks it `v15.0.0-RC`); `GET` handlers dynamic by
default since 15 (shipped Version History) and, under Cache Components in 16.4.6,
prerendered when nothing request-time is read; segment configs `dynamic`, `revalidate`,
`fetchCache`, `runtime` rejected with `cacheComponents` (fact 4; observed for `dynamic`,
the others were observed in 3.5.2); `RouteContext` needs generated types; `after()` and
draft-mode behaviour under Cache Components.

## Docs

Installed with Next.js 16.4.6 (nextjs.org was unreachable on 2026-12-11; read from
`acme-orders/web-next/node_modules/next/dist/docs/`):

- `01-app/01-getting-started/15-route-handlers.md`
- `01-app/03-api-reference/03-file-conventions/route.md`
- `01-app/02-guides/backend-for-frontend.md`
- `01-app/03-api-reference/04-functions/next-request.md`
- `01-app/03-api-reference/04-functions/next-response.md`
- `01-app/03-api-reference/04-functions/cookies.md`
- `01-app/03-api-reference/04-functions/draft-mode.md` and `01-app/02-guides/draft-mode.md`
- `01-app/03-api-reference/04-functions/after.md`

Public URLs for Further reading are taken from the links the installed docs themselves
contain (for example `app/api-reference/file-conventions/route`,
`app/guides/backend-for-frontend`) and stated as not fetched, as in 3.6.15.

## Notes for section writers

Lessons carried over from reviews/chapter-3.6.md (all apply):

- Every probe builds itself first and bounds every wait; start from
  `examples/3.6/probe-lib.sh` (`wait_for`, 90 s cap; `build_quiet`). Kill only processes
  you started, by pid: `pkill -f "next start"` did not match the `next-server` process
  in this session and a stale server answered the first scratch run (nothing was wrong
  with the code; check the port with `ss -ltnp` before every start, and run a probe
  against a port no other probe uses). Re-run each probe twice and diff.
- No cumulative `sed` chains printed as if cumulative. If a probe edits a file, the edit
  is a line in the probe script and the book prints the script's lines.
- Qualify no-JavaScript and browser claims: say which browser (Chrome 158 through
  Playwright), JavaScript on or off, `next start` not `next dev`; do not generalise.
- Every claim is a run or a named shipped-doc page. Claims the facts list marks "not
  verified" must be run in the section or left out. Where a run contradicts the docs
  (fact 9, fact 11), report the observation and say the docs differ; do not pick a side.
- Any new tool or package gets its `course/versions.md` row in the same session.
- Part 07 forward references are one sentence: HTTP verbs, status-code tables, REST
  naming and idempotency theory are not taught here. Pick one status code for a failed
  validation (the lab uses `400`) and say that other teams choose `422`.
- Never show a secret, a real session token or a draft-mode cookie value as if secret;
  the stub tokens `tok-ana` and `tok-bo` are fixtures (3.6.7).
- Handlers stay thin: `route.ts` parses the request and builds the response; a core
  function in `src/api/` takes plain arguments and is what the tests call. A handler that
  calls `cookies()` or reaches `cacheTag()` cannot run outside Next (fact 13).
- The 3.6 chapter says `/cart` stays a placeholder; 3.7 does not change that.
- Do not claim `route.ts` handlers are "not cached by default" without the qualifier:
  with Cache Components a `GET` that reads nothing at request time is prerendered (fact 1).
- Keep tables for comparisons only (route versus action versus component read in 3.7.2
  and 3.7.8); 25% bullets/tables cap per teaching section.
- Page conflicts: the shipped `route.md` says a handler for an unsupported method answers
  `405` and the `OPTIONS` automatic implementation exists; only the observed behaviour
  (fact 9) goes in the book.
