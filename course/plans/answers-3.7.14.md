# Answers draft for 3.7.14 (for the 3.7.15 writer; delete after copying)

Status: draft. Every answer below was checked against the saved file named in
brackets (all under `examples/3.7/`) or against the section text. "Not tested" marks a
claim that rests on reasoning or on the book's text only; say so when copying.
No new run was needed: every quiz item is answered by an existing saved output, so
`examples/3.7/quiz/` was not created. All runs: `next build` then `next start`, curl
8.5.0, Next.js 16.4.6, Node.js 26.14.0; never `next dev`.

## Interview answers

1. A `GET` that reads nothing at request time (no `cookies()`, `nextUrl`, clock, random,
   `connection()`) is run by `next build` and served as a saved copy: route table `○`,
   `cache-control: s-maxage=31536000`, `x-nextjs-cache: HIT` [get-probe-output.txt,
   clinic-probe-output.txt]. The in-memory-array route (`frozen`) kept two products
   after `mug-03` was published. Fix A: `await connection()` first (`live`, `ƒ`, listed
   three). Fix B: a tagged `"use cache"` read (`tagged`, `○ 1m 1h`) that the action's
   `updateTag("products")` expired (listed three) [get-probe-output.txt, Section 3.7.5].
   The probe clicks the button in Chrome 158 because `updateTag` is callable only from
   an action. Choose `connection()` when every call must reach the data, the tagged read
   when many read and few write. Not tested: `next dev`, a CDN. (Section 3.7.12 says the
   tagged fix was "not re-run here"; 3.7.5 did run it.)
2. A handler is a public URL; any HTTP client can call it, and nothing in the file
   convention checks identity, so each handler checks. Observed in the orders route:
   no session cookie gives an empty `401`; `tok-ana` with a `tenant` cookie of `globex`
   gives `403` `wrong_tenant` [lab-orders-probe-output.txt]. Order in the bodies route:
   `401` before the body is read, then bad JSON `400`, schema `400`, `403`, `404`
   [Section 3.7.4 tests]. A BFF route without a session answered `401 0 bytes`
   [bff-probe-output.txt]. Follow-up: a Route Handler has no CSRF protection or origin
   check of its own, unlike a Server Action (Section 3.7.4; Chapter 8.4). Not tested:
   any CSRF attack or origin header. Real sessions are Chapter 3.8 and Section 8.6.
3. A BFF is a server layer owned by the front-end team that aggregates calls, trims and
   renames fields, keeps secrets and sets cookies. Server Component of your own app:
   call the shared function directly. Your own form or button: a Server Action. Mobile
   app, partner, webhook, `curl` or a Client Component's `fetch`: a Route Handler
   [Section 3.7.8 table]. Evidence: the `overview` route returned three trimmed fields per
   product, ran three reads together, and the key appeared 0 times in the body
   (`grep -c` printed 0) [bff-probe-output.txt]. Cost (text of 3.7.8, not run): one more
   layer to deploy and version; a real public API with outside clients deserves its own
   service (Chapters 7.2, 7.3). A Client Component calls it same-origin, so no CORS
   (stated in 3.7.8, not run).
4. Outside `<Suspense>` the self-fetching page fails the build with the blocking-prerender
   error ("Next.js encountered uncached or runtime data during prerendering", exit 1)
   [bff-probe-output.txt, clinic-probe-output.txt]. Inside `<Suspense>`, with the origin
   read from `headers()`, it worked and answered 2 products, but the route ran
   (`ROUTE-RAN` count 1) while `/direct` answered the same 2 with count 0 [bff-probe-
   output.txt]: an extra request hop for the same data. Fix: call `getCatalog()` or
   `listProducts()` directly. Also (reasoning, not run): `Host` is sent by the client.
5. The route handler bundle and the page/action bundle each loaded their own copy of a
   plain module-level `Map`: `POST /api/bump` twice made `/api/count` 2 while `/cart`
   read 0; the page's action write (1) was not seen by the route (still 2)
   [bff-probe-output.txt]. The clinic logged two module-load lines with different copy
   ids (`6b64`, `f4ff`) for the plain store, one id twice for the shared store
   [clinic-probe-output.txt]. Fix: keep the state on `globalThis` with `??=` (the
   `shared` helper of 3.7.10): route 2 and page 2, then 3 and 3 after an action click.
   Not known: why Next.js splits the copies; `next dev`. Follow-up: a singleton helps
   only inside one process; several instances need a database (Part 06; not run).
6. First call `201`; replay with the same key and body `200` with
   `idempotent-replayed: true` and the stored order; same key, different body `409`; no
   key `400` [idempotent-probe-output.txt]. The claim (`{ fingerprint, reply: Promise }`
   under tenant, user and key) is stored synchronously after the check, with no `await`
   between, so an overlapping request finds it and waits for the first's promise: two
   overlapping posts gave `201` and `200`, one order. `placeOrderLate` records after
   `await create(...)`: both got `201`, orders `o-5` and `o-6` [idempotent-probe-output
   .txt]. The `200` for a replay is this book's choice; other APIs repeat `201`.
   Follow-up: after a stop and `next start` the same key made a new order (`o-1`
   again); several instances each have their own map (not run); keys never expire.
7. Clear the timer and stop producing in the source's `cancel()`; `request.signal`
   also aborts (Section 1.7.5). With `curl --max-time 1` on `watch` the log shows ticks
   1 to 3, `SIGNAL-ABORTED`, `STREAM-CANCELLED`. `leak` (no `cancel`) kept ticking
   (ticks 4 to 8 in the saved run) and each later `enqueue` logged `uncaughtException:
   TypeError: Invalid state: Controller is already closed`; the server stayed up
   [stream-probe-output.txt; the clinic run counted five]. Follow-up: a throw after the
   first chunk: the client saw `200`, two lines, then a broken connection (curl exit code
   18); the message only in the log ("failed to pipe response", cause `secret detail`);
   a final marker line lets clients tell a cut stream (the marker is a recommendation,
   not a run).
8. Backpressure: a slow consumer slows the producer. `pressure` enqueues 1,000 chunks of
   64 KiB from `pull`; with `curl --limit-rate 1m --max-time 2`, the last `pull` logged
   was 200 (it varies, 150 to 200 in scratch runs); an unlimited curl got all 1,000 and
   65536000 bytes [stream-probe-output.txt]. Follow-up (the text of 3.7.6): buffers in
   between fill first, so `pull` runs ahead of the reader but not unboundedly. Not
   tested: proxies or CDNs, which may buffer.
9. Guard the enable route: the secret check answered `401` for a wrong or missing
   secret and set `__prerender_bypass` only for the right one; the staff variant gave
   `401`, `403` (`tok-bo`), `200` (`tok-ana`) [draft-probe-output.txt]. Without a guard
   anyone could read drafts (not run: an unguarded route). Cookie value: the same
   across build A and build B with `.next` kept, a new value after `rm -rf .next`
   (installed source keeps it in `.next/cache/.previewinfo`); the shipped doc says each
   build makes a new one, so the book reports both and picks no side. Cookie attributes:
   `Path=/; Secure; HttpOnly; SameSite=none`; over plain HTTP a browser may drop it (no
   browser run). Follow-up: with the cookie the `"use cache"` helper re-ran on each
   request (`run` 1, 2) and the next plain request still got the build's copy (`run` 1);
   the response carried `Cache-Control: private, no-cache, no-store` [draft-probe-
   output.txt]. Not tested: `enable()` inside a cache scope.
10. `after()` (from `next/server`) registers a callback that runs once the response has
    been sent: in the `ƒ` handler `HANDLER-RETURNING +3 ms`, `AFTER-STARTED +4 ms`,
    `AFTER-DONE +505 ms`, the client waited about 11 ms [draft-probe-output.txt]. In a
    handler that reads nothing at request time the callback ran twice during the build
    (`STATIC-AFTER-RAN` twice in `build.log`) and never per request (server log empty of
    `STATIC`); with `connection()` first it ran per request (`LIVE-AFTER-RAN`)
    [clinic-probe-output.txt]. Not for work the response needs: await that in the
    handler. Not tested: `after()` limits, work after a crash.
11. A handler is a plain function: build `new NextRequest(url, init)`, call `POST`,
    assert status and body; 7 tests for `lines`, 9 for `orders`, no server
    [bodies-probe-output.txt, idempotent-probe-output.txt]. Better: keep decisions in a
    core function over plain arguments and keep `route.ts` thin. Outside Next.js
    `cookies()` rejects with "`cookies` was called outside a request scope." and
    `cacheTag()` throws "`cacheTag()` is only available with the `cacheComponents`
    config." (both asserted by a test [bodies-probe-output.txt]); so a handler that
    reaches either runs only in the probe (the lab's `[sku]` and health routes).
12. An unhandled throw in a per-request `GET`: `500` with an empty body
    (`bytes:0`), the message only in the server log [get-probe-output.txt]; bad JSON
    behaves the same in the naive route [bodies-probe-output.txt]. Return a generic
    body in the book's fixed shape `{ error: { code, message } }` with status `500`
    after `console.error` of the real error (`boom-fixed`) [clinic-probe-output.txt].
    Never put a secret in a thrown message. Follow-up: a `GET` that reads nothing at
    request time is run by the build, so a throw fails `next build`
    (`Error occurred prerendering page "/api/boom"`, exit 1). `400` for validation is a
    convention; `422` is the other common choice (Chapters 7.1, 7.3).

## Quiz answers

1. `○` (Static); `cache-control: s-maxage=31536000` (also `x-nextjs-cache: HIT`); both
   curls return `{"route":"static","greeting":"hello"}` [get-probe-output.txt; the
   hello route in handler-probe-output.txt has the same header]. Section 3.7.5.
2. `405 Method Not Allowed`; two lines `Allow: GET` and `Allow: HEAD`; body `Method Not
   Allowed` [handler-probe-output.txt]. Section 3.7.2.
3. `500` and 0 bytes (`500 bytes:0`); the message `⨯ Error: secret detail` appears only
   in the server log [get-probe-output.txt]. Section 3.7.5. (Without `connection()` the
   build fails with exit 1.)
4. `TS2339`: Property 'id' does not exist on type 'Promise<{ id: string; }>'
   [request-probe-output.txt]. Section 3.7.3.
5. `201` and `201` (two orders: `o-5` and `o-6` appear for `tok-bo`, with the earlier
   `o-3`); the guarded `orders` route gave `201` and `200` and one order
   [idempotent-probe-output.txt]. Section 3.7.9. Which line prints first varies.
6. `SIGNAL-ABORTED` then `STREAM-CANCELLED`. For `leak` the log holds more ticks, each
   later one followed by `uncaughtException: TypeError: Invalid state: Controller is
   already closed` [stream-probe-output.txt]. Section 3.7.6.
7. `{"isEnabled":false}`; `401` [draft-probe-output.txt]. Section 3.7.7.
8. Twice during the build (`STATIC-AFTER-RAN` twice in the build log), never per
   request (no `STATIC` line in the server log) [clinic-probe-output.txt,
   draft-probe-output.txt]. Section 3.7.7 and Section 3.7.12 mistake 6.
9. Plain store: `/api/count` reads 2, the `/cart` page 0 (after a Chrome 158 click the
   page read 1 and the route still 2). Singleton: 2 and 2 (then 3 and 3 after a click)
   [bff-probe-output.txt]. Section 3.7.8.
