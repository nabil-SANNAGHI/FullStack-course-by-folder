# Chapter 3.8 — Proxy (Middleware), Authentication & Multi-Tenant Routing

Status: approved (automatic, 2026-12-11)

Part: 03. Prerequisites: 3.7 (`NextRequest`, `NextResponse`, Route Handler, the
`Idempotency-Key` header, the 401 stub), 3.6 (Server Actions, authorisation inside the
action, `data access layer`, `redirect()`), 3.5 (Cache Components, blocking prerender,
cache key), 3.3 (streaming), 3.2 (request-time APIs), 3.1.5 (route groups). Outside Part
03: 1.3.7 (the JavaScript `Proxy`, a different thing), 2.5 (tenant context).

## Scope

The `proxy.ts` file convention (renamed from `middleware.ts` in Next.js 16): what it is,
the matcher, `NextResponse.next/rewrite/redirect` and answering directly, forwarding request
headers and setting cookies, ordering against `next.config` redirects and rewrites, what
it does and does not run for, an optimistic (cookie-only) authentication check with a
redirect to `/sign-in`, why Proxy is not the authorisation boundary, and tenant
resolution (cookie, path prefix, subdomain) that ends in one `x-tenant-id` header. Real
sessions, password storage and tokens are Chapters 8.6, 8.7 and 8.8; authorisation models
are Chapter 8.10; CSRF and CORS are Chapter 8.4; HTTP status codes and verbs are Chapter
7.1; data isolation per tenant (schemas, row-level security) is Chapter 6.8 and tenant
context in NestJS is Chapter 5.6; security headers and the Docker build are Chapter 3.11;
reverse proxies and CDNs are Chapter 9.3. `cacheHandlers`, `i18n` locale matching and
`next dev` behaviour are out of scope.

## Verified facts already in hand

Every item below was run on 2026-12-11 against a scratch copy of `acme-orders/web-next`
at the state after 3.7 (Next.js 16.4.6, Node.js 26.14.0, `cacheComponents` and
`partialPrefetching` true, `next build` then `next start`, curl 8.5.0, one real Chrome
158 run with Playwright 1.63.0). The scratch copy had a throwaway fixture (a `/who` page
that prints `headers()` and `cookies()` behind `<Suspense>`, a `/api/echo` handler, a
`/api/hit` counter, an unsafe action) and a proxy that logged each invocation to a file.
The section writers re-run each one into a saved file; none of this is book text yet.
The scratch fixtures are not committed. nextjs.org was unreachable: docs facts come from
`acme-orders/web-next/node_modules/next/dist/docs/01-app/`.

1. File name and shape. `proxy.ts` at the project root exporting `function proxy`, or a
   default export of any name, builds and the route table gains one line,
   `ƒ Proxy (Middleware)` (the label did not change with the rename).
   `export const proxy: NextProxy = ...` (type from `next/server`) type-checks.
   `middleware.ts` with `export function middleware` still builds, with
   `⚠ The "middleware" file convention is deprecated. Please use "proxy" instead.` plus
   `npx @next/codemod@canary middleware-to-proxy .`. Both files: build fails
   `Both middleware file "./middleware.ts" and proxy file "./proxy.ts" are detected. Please
   use "./proxy.ts" only.` `proxy.ts` that exports `middleware()` or an unrelated name:
   `Error: Proxy is missing expected function export name` (the message lists "either a
   default or "proxy" function export"). Surprise: `src/proxy.ts` while `app/` is at the
   project root builds with no error and no `Proxy` line in the table; the file is
   silently ignored (the shipped doc says "same level as `app`").
2. Runtime. `export const config = { runtime: "edge" }` fails the build: `Proxy does not
   support Edge runtime.` `runtime: "nodejs"` fails too: `Route segment config is not
   allowed in Proxy file at "./proxy.ts". Proxy always runs on Node.js runtime.` Node
   modules work (`node:fs` `appendFileSync` in the fixture). The proxy did not run during
   `next build` (the log file did not exist afterwards).
3. Matcher, observed by logging each invocation. No `matcher`: ran for `/`, `/catalog`,
   `/api/health`, `/favicon.ico`, a `/_next/static/chunks/*.js` file, `/_next/image?...`,
   unknown paths (404) and a `POST` to a `GET`-only route; one image request logged
   `/favicon.ico` twice (the image optimizer fetches the source image through the server,
   which ran the proxy again). `"/((?!_next/static|_next/image|favicon.ico).*)"`: skipped
   `_next/static` and `_next/image`, ran for everything else including 404 paths. Surprise
   (docs differ): `matcher: "/backoffice"` ran for `/backoffice` and `/backoffice?a=1`
   but NOT for `/backoffice/publish` (the shipped `proxy.md` source-pattern rule 5 says
   `/about` matches `/about/team`; observed otherwise). `"/backoffice/:path*"` ran for
   `/backoffice` and `/backoffice/publish`, not for `/backoffice2`, `/BACKOFFICE` (also
   404) or `/staff/orders`. `/backoffice/` answered `308` and the proxy did not run (the
   trailing-slash redirect comes first). `/backoffice.json` ran the proxy (404 after).
   Object form `{ source: "/api/echo", missing: [{ type: "header", key:
   "idempotency-key" }] }` ran the proxy only when the header was absent (lower and mixed
   case header names behaved the same).
4. Responses. `NextResponse.redirect(url)` answered `307 Temporary Redirect`;
   `NextResponse.redirect(url, 302)` answered `302 Found`; a `POST` with the default got
   `307`. The `Location` header printed was the relative `/sign-in`. `NextResponse.rewrite(new
   URL("/catalog", request.url))` for `/old-products`: `200`, no `Location`, body `<h1>
   Catalog</h1>`; in Chrome 158 a `Link` click to `/old-products` kept the address
   `/old-products` and showed the catalog. Returning `NextResponse.json(error, { status:
   400 })` from the proxy answered with that body and the handler never ran (`POST
   /api/echo`: `400` without the key, `200` with it).
5. Passing data to the app. `NextResponse.next({ request: { headers } })` with
   `x-tenant-id` set from the `tenant` cookie: `(await headers()).get("x-tenant-id")` in a
   Server Component behind `<Suspense>` returned `acme` (cookie `tenant=acme`) or `public`
   (no cookie); the route stays `◐` in the table. A client-sent `x-tenant-id: globex` was
   overwritten (`acme` / `public`), in the page and in a Route Handler. The same
   `headers()` read outside `<Suspense>` fails the build with the 3.5.7 error: `Route
   "/nosusp": Next.js encountered uncached or runtime data during prerendering.`
   Surprise (docs differ): the form the docs forbid, `NextResponse.next({ headers })`,
   put `x-tenant-id` on the client response AND the page read it (`headers()` returned
   it); reading `next/dist/server/lib/router-utils/resolve-routes.js` shows response
   headers are copied to both `resHeaders` and `req.headers` (the book reports the
   observation and the shipped `next-response.md` warning, and teaches `request:
   { headers }`). Surprise (header lost): `NextResponse.rewrite(url)` without the
   `request` option: the page behind the rewrite saw `none`; with `{ request: { headers
   } }` it saw `acme`. Where the proxy does not run (matcher miss), a client-sent
   `x-tenant-id: globex` reached the handler unchanged (`{"tenant":"globex"}`).
6. Cookies set in a proxy: `res.cookies.set("seen", "1", { httpOnly: true })` gave
   `Set-Cookie: seen=1; Path=/; HttpOnly` and, on that same first request, the page's
   `cookies().get("seen")` already returned `1`.
7. Order. A `next.config` `redirects()` entry `/go` -> `/catalog` answered `307` and the
   proxy ran zero times. `rewrites()` `beforeFiles` (`/b4` -> `/who`) and `afterFiles`
   (`/af` -> `/who`): the proxy ran once each and saw the original pathname (`/b4`,
   `/af`); the page behind them rendered with the forwarded header. Matches the shipped
   `proxy.md` "Execution order" (redirects, then Proxy, then `beforeFiles`).
8. Prefetch and RSC. In Chrome 158 the `Link`s on `/` caused background requests for
   `/catalog`, `/backoffice` and `/old-products`; the proxy ran for each, so an
   unauthenticated prefetch of `/backoffice` was redirected and a click landed on
   `/sign-in`. Inside the proxy `request.headers.get("rsc")` and
   `get("next-router-prefetch")` were `null` and `nextUrl.search` had no `_rsc`: the proxy
   cannot tell a prefetch from a navigation (the shipped doc says Flight headers are
   stripped; observed for these two headers and the query).
9. Server Actions. The proxy ran for the action `POST` (`POST /backoffice/danger`). An
   unauthenticated action `POST` to a guarded path got `302 /sign-in` from the proxy and
   never reached the action; with `session=tok-ana` the action ran. Server Action IDs
   come from `.next/server/server-reference-manifest.json`; each action is registered for
   the pages that import it (the manifest `workers` list), and a `POST` with a valid ID to
   a path whose page does not import it (`/`, `/who`) answered `200 {}` without running
   it.
10. The real bypass. A no-check action `wipeAction` was protected only by a proxy guard
    on the prefix `/backoffice`. A second page, `/staff/orders`, lives in the same route
    group `(backoffice)` (that page exists in `web-next` since 3.1) and imported the
    action: a `POST /staff/orders` with that action's ID and no cookie answered `200`
    and the server log showed `WIPE-ACTION-RAN`, while the same `POST` to
    `/backoffice/danger` got `302 /sign-in`. The layout gate (fact 11) did not stop it.
    The 3.6.10 `addToCartAction` posted to `/catalog` with no cookie answered `{"status":
    "refused","reason":"Sign in first."}`: its own check held (3.6.7).
11. Layout-only gate under Cache Components (a `Gate` async component in `<Suspense>`
    inside `app/(backoffice)/layout.tsx` that reads `cookies()` and calls
    `redirect("/sign-in")`). Unauthenticated `GET /backoffice`: `200 OK`, no `Location`;
    the stream carries `<meta http-equiv="refresh" content="1;url=/sign-in"/>` and
    `NEXT_REDIRECT;replace;/sign-in;307;`. `/staff/orders` (a page whose async component
    logged `ORDERS-PAGE-RAN` and printed `secret-total 4242`): the server log shows the
    page ran for the unauthenticated request and `secret-total 4242` was in the response
    body (serialized `self.__next_f.push` data), not as visible HTML. So a layout check
    redirects the browser but neither stops the page from running nor keeps its output
    from the client. With the proxy redirect in front, `curl -i` shows `302` and no body
    content from the page (fact 4, 9).
12. Sign-in loop. A guard that redirects every unauthenticated request to `/sign-in`,
    including `/sign-in` itself, made `curl -sL --max-redirs 6` stop with `302`, 6
    redirects, exit code 47 ("Maximum (6) redirects followed"). Not run: the Chrome
    message (do not quote one).
13. What Proxy "does not run". The proxy imported a `"use cache"` function (counter in the
    module) and a `"use server"` module and called each twice per request: the counters
    read `cached-call-1/2` then `3/4` and `server-call-1/2` then `3/4` (no caching, no
    Action ID, no build warning or error). `fetch(url, { cache: "force-cache" })` and
    `fetch(url, { next: { revalidate: 60 } })` to a counting route returned hits `1` then
    `2`, and `3`, `4` on the next request: not cached. The shipped `16-proxy.md` says
    the directives "have no effect in Proxy, because Proxy does not apply directive
    transforms". The reading is "no effect": the code runs as plain code, each time.
14. Cost. With `await sleep(150)` in the proxy the prerendered `/api/products` (`○ 1m 1h`,
    `x-nextjs-cache: HIT`, `s-maxage=60`) took 0.155 s instead of 0.004 s (`time_total`,
    three runs each); the cache headers were unchanged. Every matched request pays the
    proxy, cached or not.
15. Tenant resolution. `request.nextUrl.hostname` was `localhost` even when the request
    came to `acme.localhost:PORT`; `request.headers.get("host")` gave
    `acme.localhost:PORT` (curl 8.5.0 resolves `*.localhost` to loopback without
    `/etc/hosts`). With the tenant read from the `Host` header, `acme.localhost` gave
    `acme`, and a `globex.localhost` host beat a `tenant=acme` cookie (precedence is the
    code's, not Next's). A path prefix `/t/globex/who` rewritten to `/who` with the header
    set gave `globex`, status `200`, URL unchanged. Not run: `x-forwarded-host` behind a
    reverse proxy.
16. The lab shape runs. With `src/auth/session.ts` (pure `sessionFromToken`),
    `src/shop/session.ts` re-using it and `getTenant()` reading `x-tenant-id`, three
    Chrome contexts on `/catalog` pressed "Add to cart": cookies `tenant=acme` +
    `session=tok-ana` -> `Added 1 x tea-01.`; `tenant=globex` + `tok-ana` -> `This session
    belongs to another tenant.`; no cookies -> `Sign in first.`; the badge read `Tenant:
    acme`, `Tenant: globex`, `Tenant: public`. `POST /api/orders` with a key: `201`, wrong
    tenant `403` (`wrong_tenant`), no cookie `401`. `tsc --noEmit` clean. A test can call
    the exported `proxy(new NextRequest(url))` under `tsx --test`: the redirect result had
    status `302` and an absolute `location` (`http://localhost:3000/sign-in`); the
    forwarded header showed up only as internal `x-middleware-request-x-tenant-id`,
    `x-middleware-override-headers` and `x-middleware-next` response headers (internal
    names: tests must not assert them). `import "../proxy.ts"` with the extension fails
    `tsc` with TS5097 inside `web-next`; import `../proxy`.

Not verified (do not teach as fact without a run): `next dev` behaviour of anything
above; the Chrome error page for a redirect loop; `x-forwarded-host`; deployment of a
proxy to a CDN or serverless platform (the shipped doc says "in optimized cases");
`matcher.locale`; `NextFetchEvent.waitUntil`; request body buffering and the experimental
`proxyClientMaxBodySize` (shipped doc: default 10 MB, buffered in memory); the shipped
claim that `next({ headers })` can break Server Actions through `Content-Type`; CORS in
Proxy (Chapter 8.4); `skipProxyUrlNormalize` and `skipTrailingSlashRedirect`.

## Sections (15)

| # | Section | File | Anatomy item | Words |
| --- | --- | --- | --- | --- |
| 1 | Why this matters, objectives, prerequisites | 3.8.01-why-this-matters.md | 1, 2 | 330 |
| 2 | What Proxy is: file, function, runtime | 3.8.02-what-is-proxy.md | 3 | 450 |
| 3 | The matcher: which requests run Proxy | 3.8.03-matcher.md | 3 | 450 |
| 4 | Answering: `next`, rewrite, redirect, respond | 3.8.04-rewrite-redirect-respond.md | 3 | 470 |
| 5 | Passing data on: request headers and cookies | 3.8.05-headers-cookies.md | 3 | 450 |
| 6 | Order, prefetch, Server Actions and cost | 3.8.06-order-prefetch-cost.md | 3 | 420 |
| 7 | What Proxy deliberately does not run | 3.8.07-what-proxy-does-not-run.md | 3 | 400 |
| 8 | Authentication and the optimistic check | 3.8.08-authentication-optimistic.md | 3 | 470 |
| 9 | Proxy is not the authorisation boundary | 3.8.09-not-the-boundary.md | 3 | 450 |
| 10 | Multi-tenant routing | 3.8.10-multi-tenant-routing.md | 3 | 450 |
| 11 | Guided lab: Proxy, session stub and backoffice | 3.8.11-lab-proxy-backoffice.md | 4 | 640 |
| 12 | Clinic: gaps, loops, lost headers | 3.8.12-common-mistakes.md | 5 | 330 |
| 13 | Exercises (6) | 3.8.13-exercises.md | 6 | 200 |
| 14 | Interview (12) and quiz (9) | 3.8.14-interview-quiz.md | 7, 8 | 540 |
| 15 | Summary, cheat sheet, answer key | 3.8.15-summary-answer-key.md | 9, 10 | 840 |

Total 6,890 prose words (headings count). Section ceilings are +10% of the target, but
the chapter hard cap is 7,000 (course/brief.md): a section writer who lands above target
must say so in the progress log, and the orchestrator trims or raises another section's
budget before the chapter passes 7,000. Part plan budget for 3.8 is 6,400; 6,890 is
+7.7%, inside the 10% rule (recorded in decisions.md). The shape follows 3.7: one lab
instead of two, because the lab is one file plus one stub, and the saved words go to the
core sections (nine) that the nine verified surprises need. 3.8.14 holds questions only
and 3.8.15 holds all answers, as 3.7.14 and 3.7.15 do after their review.

### Section detail

Each core section follows the nine teaching steps of course/style-guide.md section 2; a
step that does not apply gets one sentence. Examples live in `examples/3.8/` unless a
`web-next` path is named. The fixture `examples/3.8/proxy-app/` is a small Next.js app
(`cacheComponents` and `partialPrefetching` true, own `node_modules` hard-linked from
`acme-orders/web-next` as 3.6 and 3.7 did, `npm install` sentence as in 3.7.2) with a
`/who` page (behind `<Suspense>`), an `/api/echo` handler, an `/api/hit` counter and a
`/sign-in` stub; every probe swaps in one variant of `proxy.ts` by an explicit `cp
variants/<name>.ts proxy.ts` line that the book prints (never an environment switch read
inside the proxy, never `sed`). All runs use `next build` and `next start` on a free
port, with a probe that builds first and bounds every wait at 90 s through a copy of
`examples/3.7/probe-lib.sh` (`wait_for`, `build_quiet`). Every probe is saved with its
output file, run twice and diffed.

1. Why this matters, objectives, prerequisites (330). Scenario from fact 11: the team
   "protected" `/backoffice` with a check in the layout; a tester runs `curl -i` without a
   cookie and gets `200`, a meta refresh and, in the stream, the page's own data. Six
   objectives. Prerequisites list 3.7.3 (`NextResponse`), 3.7.9 (`Idempotency-Key`),
   3.6.7 (authorisation inside the action), 3.5.7 (blocking prerender), 3.2.5
   (request-time APIs), 3.1.5 (route groups). Chapter heading, `::: version` box (Node.js
   26.14.0, Next.js 16.4.6, React 19.3.1, TypeScript 6.0.3, Chrome for Testing
   158.0.8127.36 and Playwright 1.63.0, curl 8.5.0) and the sentence that nextjs.org was
   unreachable, so facts come from the installed docs and runs. No terms, no example.

2. What Proxy is: file, function, runtime (450). Motivation: some decisions must be made
   before any page, handler or action runs (redirect a legacy URL, turn away an anonymous
   visitor, stamp the tenant) and writing them in each place leaves gaps. Intuition: the
   doorman in front of the building; he sees every visitor but may not stay inside. Defines
   **Proxy** (Next.js: the `proxy.ts` file; function `proxy(request)`; runs on the server
   before a matched request is routed; Node.js runtime only; "Proxy" here is neither the
   JavaScript `Proxy` of 1.3.7 nor a reverse proxy, 9.3, one plain sentence each) and
   `proxy.ts`. Smallest example `examples/3.8/proxy-app/variants/log.ts` that logs method
   and path and returns `NextResponse.next()`; run with the build table line `ƒ Proxy
   (Middleware)` (fact 1). What-if runs, each saved: `middleware.ts` (works, warning),
   both files (error), exporting `middleware` (error), a default export (works),
   `src/proxy.ts` beside a root `app/` (silently ignored: the mistake), `config.runtime`
   (both errors, fact 2; the edge runtime named once here, as the Part plan allows), and
   that it does not run at build (empty log after `next build`). Trade-off: use it for
   decisions that need only the request and no data; the shipped doc's migration note says
   the rename is meant to discourage overuse (cite, do not quote). Terms: Proxy
   (Next.js), `proxy.ts`.

3. The matcher: which requests run Proxy (450). Motivation: without limits the proxy sees
   `_next/static` chunks and images, and costs time on each (fact 3, 14 forward). Intuition:
   a guest list at the door. Defines **matcher** (`config.matcher`: string, array, regular
   expression with a negative lookahead, or objects with `source`, `has`, `missing`;
   constants only, analysed at build). Runs from fact 3 as one saved probe table: no
   matcher, then the negative lookahead, then `"/backoffice"` versus `"/backoffice/:path*"`
   over eleven URLs, each line `URL -> status, proxy ran N time(s)`. Says plainly that the
   shipped `proxy.md` says an exact pattern matches sub-paths and 16.4.6 did not (report
   the observation, do not pick a side, as in 3.7). `has`/`missing` run (fact 3). The image
   optimizer's second `/favicon.ico` call. Mistakes: expecting `/backoffice` to cover
   sub-paths (the gap becomes the bypass of 3.8.9), the trailing-slash `308` before the
   proxy, a lookahead that excludes `api` also excluding `/api-docs` (not run, do not
   include). Performance: a matcher is the first filter; the proxy body should also return
   early. Testing: the matcher is configuration, so a probe is the test. Term: matcher.

4. Answering: `next`, rewrite, redirect, respond (470). Motivation: four things a proxy can
   do with a request. Defines **rewrite** (`NextResponse.rewrite`: serve another route's
   content under the same URL, status `200`, address bar unchanged) and **redirect**
   (`NextResponse.redirect`: tell the client to go to another URL; `307` default, `302`
   chosen on purpose, no method change semantics taught here, Chapter 7.1) as a pair,
   with `NextResponse.next()` (carry on) and a direct response (`NextResponse.json` with
   a status). Runs (facts 4): `/old-products` rewritten to `/catalog` (curl `200`, no
   `Location`; Chrome 158 address bar stays), a redirect with the default and with `302`,
   a `POST` redirect (`307`), a direct `400` for a write without `Idempotency-Key` (the
   handler never ran). What-if: rewrite versus redirect for SEO and bookmarks in one
   paragraph (reasoning, no claim about search engines; Chapter 3.9 owns SEO). Trade-off
   against `next.config` `redirects` (3.8.6 order; use config for static tables, the shipped
   `16-proxy.md` says to try it first). Security: a redirect target built from user input
   is an open redirect (named, not run; Chapter 8.4). Terms: rewrite, redirect (Proxy).

5. Passing data on: request headers and cookies (450). Motivation: the proxy knows the
   tenant; the page and handler need it without parsing the cookie again. Intuition: the
   doorman writes a name on a sticker. Defines **forwarded request header**
   (`NextResponse.next({ request: { headers } })`; read with `headers()`, 3.2.5). Runs
   (facts 5, 6): `x-tenant-id` read in a Server Component behind `<Suspense>` (route stays
   `◐`) and in a Route Handler; `headers()` outside `<Suspense>` fails with the 3.5.7 error
   (quote); the wrong form `next({ headers })` (header on the client and in the app, docs
   say avoid); a rewrite that loses the header unless `request` is passed again; a
   cookie set in the proxy visible in the same request. Security: always `set` the header
   (overwrites a client copy, run) and always match the paths that read it: where the proxy
   does not run, a client-sent `x-tenant-id` is trusted (run); never authorise from the
   header alone. Performance: keep headers small (the shipped doc names `431`, cite). Terms:
   forwarded request header.

6. Order, prefetch, Server Actions and cost (420). Motivation: where in the request does
   Proxy sit, and who else triggers it. Walk through the shipped execution order
   (config `headers`, config `redirects`, Proxy, `beforeFiles`, filesystem, `afterFiles`,
   dynamic routes, `fallback`) and two runs (fact 7): a config redirect never reaches the
   proxy; config rewrites see the pathname the proxy saw. Prefetch (fact 8): Chrome 158
   prefetches linked routes, the proxy runs for them, and cannot tell them apart, so keep
   it cheap and side-effect free. Server Actions (fact 9): an action is a `POST` to its
   page, so the matcher covers the action's page, not the action; the proxy ran for the
   `POST` and redirected an anonymous one. Cost (fact 14): the 150 ms probe on a cached
   route: a prerendered response still pays the proxy. Trade-off: proxy in front of
   prerendered pages is how paywalls and redirects work with static pages (the shipped
   authentication guide says so); every matched request pays. No new term.

7. What Proxy deliberately does not run (400). The section the lab row requires.
   Motivation: code in a proxy looks like app code, so people use
   `"use cache"` or a Server Action helper there and expect the same effect. Intuition:
   the doorman is outside the building; the building's machinery (cache, action registry)
   is not wired to him. Precise statement from the shipped `16-proxy.md`: `use cache` and
   `use server` have no effect in Proxy because Proxy does not apply directive transforms;
   `fetch` options `cache`, `next.revalidate`, `next.tags` do not cache either. Runs (fact
   13): the counters 1,2 then 3,4 for both directives and the `fetch` hits 1,2,3,4. Reading
   in plain words: the function still runs, every time, as ordinary code; nothing is
   registered, cached or made callable. What to do instead: keep slow or cached work in a
   Server Component, handler or action (3.5, 3.6, 3.7), or an external store (the shipped
   redirects guide, named). Also here: Node.js only, the shipped warning not to rely on
   shared modules or globals between proxy and app (docs only, say so), proxy not run at
   build (fact 2). Mistake: a `"use cache"` helper for session lookup in the proxy. Trade-off
   and testing: unit-test pure helpers instead. No new term.

8. Authentication and the optimistic check (470). Motivation: an anonymous visitor should
   never see the backoffice shell. Intuition: a wristband check at the door versus the
   locked cash drawer. Defines **authentication** (who is calling) and **authorisation**
   (may they do this), one sentence each, depth in Chapters 8.6, 8.8 and 8.10;
   **session** (a record the server keeps, found by an id the browser sends in a cookie)
   and the **session stub** (`src/auth/session.ts`: the two fixture tokens `tok-ana`,
   `tok-bo` from 3.6.7; never a real credential); **optimistic check** (a cookie-only look
   that decides where to send the user, no database) versus **secure check** (done where
   the data is read or written, 3.6.7 data access layer). Runs: unauthenticated `curl -i
   /backoffice` through the proxy (`302 /sign-in`), with `tok-ana` (`200`), a forged
   token (`302`); the layout-only variant (fact 11: `200`, meta refresh, page ran, secret
   in the stream) saved as the reason a proxy redirect comes first and a layout check is
   only a second layer; cross-reference the shipped authentication guide's warning about
   layouts. The redirect loop (fact 12: curl, no Chrome claim) and its fix: never guard
   the sign-in route. Security: the stub is not authentication; the open-redirect risk of a
   `next` parameter is why the lab leaves it out. Trade-off: cookie parsing in the proxy
   is cheap, a database call is not (shipped doc). Terms: authentication, authorisation,
   session, session stub, optimistic check, secure check.

9. Proxy is not the authorisation boundary (450). Motivation: a green proxy test and a
   hole. Intuition: a door with no walls. Runs from fact 10 as one saved probe: the unsafe
   `wipeAction` guarded by prefix; the guarded path redirects; a second page in the same
   route group runs it with no cookie; the page's layout gate does not stop it. Then the
   fixes, each run: the action checks the session itself (`addToCartAction` refusal,
   3.6.7), the data access layer, and a Route Handler that checks (3.7.11's `401`); and the
   matcher fix (`/staff/:path*` added, a guard function that tests prefixes). Four reasons
   a gap appears: matcher change, a moved or shared action (docs: "a matcher change or a
   refactor that moves a Server Function ... can silently remove Proxy coverage"), a new
   route outside the prefix, a client header trusted. Cross-reference 3.6.7 and 3.7.11;
   forward Chapter 8.10 (authorisation models) and 8.4 (CSRF). Clarify the earlier
   one-line pointers in 3.1.5 and 3.1.10 ("authentication and authorization belong in the
   request path"): the optimistic check belongs in the proxy, the secure one next to the
   data. Testing: a test that posts an action ID to every page that imports it (named, not
   written; exercise 5). Term: none new (`data access layer` is 3.6.7's).

10. Multi-tenant routing (450). Motivation: Acme Orders serves many companies from one
    deployment; every request must know which. Intuition: the building directory that
    sends a visitor to the right floor. Defines **tenant** (one customer organisation
    whose data and settings are kept apart from the others'), **multi-tenancy** (one
    running application serving several tenants; data strategies are Chapter 6.8, NestJS
    request context 5.6) and **tenant resolution** (turning a request into one tenant id).
    Three resolvers, each run (fact 15, 16): cookie (the stub of 3.6), path prefix `/t/:tenant`
    (a rewrite with the header; URL unchanged), subdomain (`host` header, since
    `nextUrl.hostname` showed the server's host); precedence is your code (run: subdomain
    beats cookie). Trade-offs table (comparison allowed): cookie, path, subdomain by
    cache-friendliness, SEO, local testing, cookie scope. Where it ends: routing finds the
    tenant; it does not isolate data. The action and handler still compare `session.tenant`
    with the resolved tenant (3.6.7, 3.7.11; the three-context Chrome run of fact 16).
    A tenant-dependent `"use cache"` read must take the tenant as an argument so it is part
    of the cache key (cross-reference 3.5.3, one sentence, not run). Terms: tenant,
    multi-tenancy, tenant resolution (the Part plan's "multi-tenant routing" is this
    section's title).

11. Guided lab: Proxy, session stub and backoffice (640). Guided, steps with the real output
    after each: (1) `src/auth/session.ts` (pure `sessionFromToken`) and `src/shop/session.ts`
    re-using it, `getTenant()` now reading `x-tenant-id` (signatures unchanged, so actions
    and handlers do not change; `npm test` still 275, `npm run typecheck` clean); (2)
    `src/auth/rules.ts` (pure: `isProtected(pathname)` for the prefixes `/backoffice` and
    `/staff`, `resolveTenant(cookieValue)`, `rejectsWrite(method, pathname, hasKey)`) with
    unit tests; (3) `proxy.ts` (thin: rewrite `/old-products` -> `/catalog` keeping the
    forwarded header, `302` to `/sign-in` for protected paths without a session, `400`
    `{ error: { code: "missing_key", ... } }` for `POST`/`PUT`/`PATCH`/`DELETE` to
    `/api/orders` without `Idempotency-Key` (same body shape as 3.7.9), tenant cookie ->
    `x-tenant-id`; matcher excludes `_next/static`, `_next/image`, `favicon.ico`); (4)
    `app/sign-in/page.tsx` (static text, no form, no `next` parameter) and
    `app/(backoffice)/layout.tsx` with a `Gate` in `<Suspense>` calling `redirect("/sign-in")`
    (the second layer, fact 11); (5) `web-next/test/proxy.test.mts` (rules, plus one test
    that calls `proxy(new NextRequest(...))` and asserts only `status` and `location`);
    (6) `probe-lab.sh`: build (table shows `ƒ Proxy (Middleware)` and the same `◐`
    routes), the curl matrix (old-products, backoffice with and without cookie, orders
    write with and without key, `Tenant:` badge for three cookie sets) and
    `browser-lab.mjs` in Chrome 158 (anonymous `/backoffice` ends on `/sign-in`; staff
    publishes through the 3.6.11 form; `/old-products` keeps its address). Ends with the
    final test count and a pointer to 3.8.9. Matches the Part plan row, with the recorded
    deviations below.

12. Clinic: gaps, loops, lost headers (330). Debugging walkthroughs, each with broken code
    under `examples/3.8/broken/` or the fixture, a symptom, a diagnosis step and a fix,
    all run: (1) the prefix gap (`/staff/orders` unguarded, fact 10; diagnosis: log the
    pathname or a `curl -i` per route, then add the prefix); (2) the redirect loop (fact
    12); (3) the rewrite that loses `x-tenant-id` (fact 5); (4) `src/proxy.ts` ignored (fact
    1; diagnosis: no `Proxy` line in the route table); (5) `headers()` outside `<Suspense>`
    (fact 5, the build error); (6) a client-sent `x-tenant-id` trusted where the matcher
    misses (fact 5); (7) `/backoffice` matcher not covering sub-paths (fact 3). Sub-items
    already taught are one paragraph each with a pointer.

13. Exercises (200). Six, two guided, two independent, two challenge, each with a starter
    under `examples/3.8/exercises/` and a test beside it that also runs on the solution
    (`SOLUTION=1`, as 3.7.13): (a) guided: a second rewrite `/legacy/:sku` -> `/catalog/:sku`
    with a test over the pure rule; (b) guided: a `has`/`missing` matcher for `/api/orders`
    that skips requests carrying the key; (c) independent: `resolveTenant` for the
    subdomain with host parsing (`acme.localhost:3000`); (d) independent: extend
    `rejectsWrite` to `DELETE` and an `OPTIONS` carve-out; (e) challenge: find and close a
    matcher gap by posting every action ID to every importing page; (f) challenge:
    path-prefix tenancy `/t/:tenant/...` with a rewrite that keeps the header and a test
    that asserts a client-sent header is overwritten. Real starter and solution runs saved
    to `examples/3.8/exercises-output.txt`.

14. Interview (12) and quiz (9) (540). Questions only; answers go to 3.8.15 (copied from a
    draft file deleted afterwards, the 3.6.14 method, each answer re-checked against a
    saved output). Interview topics: why `middleware` became `proxy`; why Node.js only;
    matcher pitfalls; rewrite versus redirect; forwarding a header safely; optimistic
    versus secure checks; why Proxy is not the authorisation boundary (Server Actions);
    layout checks and Partial Rendering; `use cache` in Proxy; tenant resolution options;
    order against `next.config`; cost on cached pages. Quiz: nine, three code questions
    (matcher result table, the lost-header rewrite, a bypass `POST`) answered from saved
    outputs, no answers in the file.

15. Summary, cheat sheet, further reading and Answer Key (840). Summary; a one-page
    cheat-sheet table (house precedent 3.5.14, 3.6.15, 3.7.15; keep bullets and tables
    under the 25% cap the 3.6 review flagged, summary links exempt); caveats (not run:
    `next dev`, the Chrome loop page, `x-forwarded-host`, CDN or serverless deployment,
    `matcher.locale`, `waitUntil`, body buffering); further reading: shipped docs paths
    named, nextjs.org URLs copied from the installed docs' own links and marked "not
    fetched" (3.6 and 3.7 precedent); solutions for the six exercises (re-run with
    `SOLUTION=1`), the 12 interview and 9 quiz answers.

## Terms

Owns (matches course/plans/part-03.md section 3): Proxy (Next.js; formerly Middleware),
`proxy.ts`; matcher; `NextResponse.redirect` and `NextResponse.rewrite` (rewrite versus
redirect); optimistic check; multi-tenant routing (taught as tenant, multi-tenancy,
tenant resolution). The glossary already has a row `Proxy | 1.3.7` for the JavaScript
object; the new row is named `Proxy (Next.js)` and says so, the old row stays.

Term amendments to the Part plan table, recorded in decisions.md on 2026-12-11 (taught
here and nowhere else in Part 03): `forwarded request header` (3.8.5), `authentication`
and `authorisation` (3.8.8: one plain sentence each; 3.6.7 used both in a parenthesis
with Chapters 8.6 and 8.10 as the depth owners, and no glossary row exists), `session`
and `session stub` (3.8.8), `secure check` (3.8.8, the other half of `optimistic check`),
`tenant`, `multi-tenancy` and `tenant resolution` (3.8.10; no glossary row exists, the
Part plan's "multi-tenant routing" is the section title).

Cross-references (defined elsewhere, not redefined): route groups 3.1.5; request-time
APIs, `cookies()`, `headers()` 3.2.5; streaming and `<Suspense>` 3.3; static shell and
dynamic hole 3.4.7; `"use cache"` 3.5.3 and cache key 3.5.3; blocking prerender 3.5.7;
Server Action and Action ID 3.6.2; authorisation inside the action, `bound argument`,
`data access layer` 3.6.7; `redirect()` 3.6.9; Route Handler 3.7.2; `NextRequest`,
`NextResponse` 3.7.3; `Idempotency-Key` header 3.7.9; the `401` stub 3.7.11; JavaScript
`Proxy` 1.3.7. Forward references only (one plain sentence, no teaching): HTTP verbs and
status codes 7.1; CSRF, CORS, open redirects 8.4; sessions and password storage 8.6;
tokens and JWT 8.7; OAuth 2 and OpenID Connect 8.8; authorisation models (RBAC) 8.10;
tenancy strategies and row-level security 6.8; NestJS request context 5.6; reverse proxies
and CDNs 9.3; security headers through Proxy and the Docker build 3.11; secrets 8.11.
Use "Chapter 8.6" (not "Section") for Parts 07 and later.

Glossary rows to add (one per owned term, sorted, in the section that defines it):
`Proxy (Next.js)` and `proxy.ts` (3.8.2), `matcher` (3.8.3), `NextResponse.redirect` and
`NextResponse.rewrite` (3.8.4, two rows), `forwarded request header` (3.8.5),
`authentication`, `authorisation`, `session`, `session stub`, `optimistic check`,
`secure check` (3.8.8), `tenant`, `multi-tenancy`, `tenant resolution` (3.8.10).

## Lab

Part plan row 3.8 is followed, with the recorded deviations below. `web-next` after 3.8:

- creates `proxy.ts` (project root, beside `app/`), `src/auth/session.ts` (cookie-only
  stub: `Session` type, the two fixture tokens moved from `src/shop/session.ts`, pure
  `sessionFromToken(token)`), `src/auth/rules.ts` (pure helpers the proxy and tests
  share), `app/sign-in/page.tsx` (stub text);
- changes `app/(backoffice)/layout.tsx` (a `Gate` inside `<Suspense>` that calls
  `redirect("/sign-in")` when `getSession()` is `null`) and `src/shop/session.ts`
  (`getSession` uses `sessionFromToken`; `getTenant()` reads the `x-tenant-id` header
  instead of the cookie; `canPublish` and all signatures unchanged, so `actions.ts`,
  `route.ts` files and the 275 tests do not change);
- tests `web-next/test/proxy.test.mts` (picked up by the existing root `npm test` glob);
  expected total 275 plus the new tests, recorded exactly by the 3.8.11 writer;
- no new dependency; `acme-orders/package.json` unchanged.

Must already exist (all true after 3.7): `cacheComponents` and `partialPrefetching` true,
`src/shop/session.ts` with `tok-ana` (staff, `acme`) and `tok-bo` (shopper, `globex`),
`app/(backoffice)/{layout.tsx,backoffice/page.tsx,backoffice/publish/page.tsx,
staff/orders/page.tsx}`, `app/api/orders/route.ts` and `src/api/orders.ts`
(`placeOrder` still checks the key itself: the proxy check is a fail-fast copy, and for an
unauthenticated write without a key the proxy's `400` now comes before the handler's
`401`; say so in the lab).

Examples: `examples/3.8/proxy-app/` (fixture for 3.8.2 to 3.8.10 with `variants/`),
`examples/3.8/broken/`, `examples/3.8/clinic/`, `examples/3.8/lab/` (probes and the
Chrome script), `examples/3.8/exercises/`, `examples/3.8/solutions/`,
`examples/3.8/quiz/`.

### Deviations from the Part plan row 3.8 (record in decisions.md)

1. "matcher for `/_shop/:path*` and `/api/orders/:path*`": there is no `/_shop` URL (a
   route group is not part of the URL, 3.1.5), and the tenant header and the guard need
   to cover pages. The lab uses the negative-lookahead matcher that excludes only
   `_next/static`, `_next/image` and `favicon.ico`; the proxy branches by pathname.
   3.8.3 teaches the narrow forms (`/backoffice/:path*`, `/api/orders/:path*`) on the
   fixture.
2. "`x-idempotency-key`" is `Idempotency-Key` (decisions.md 2026-12-11, header name fixed
   across Part 03).
3. `src/auth/session.ts` holds the pure token lookup only; `getSession()` and
   `getTenant()` stay in `src/shop/session.ts` because they call `cookies()` and
   `headers()` and every action and handler already imports them from there. The Part
   plan's file list is met; two helper files (`rules.ts`, `sign-in/page.tsx`) are added.
4. `getTenant()` changes source (cookie to the proxy's header). This is a behaviour change
   to a 3.6 file and must be said in 3.8.11; the three-context run (fact 16) shows the
   same three outcomes as before. Probes in `examples/3.6/lab-publish` (the stranger
   browses `/backoffice/publish`) and any earlier probe that visits `/backoffice` or
   writes to `/api/orders` without a key are re-run at HEAD by the 3.8.11 writer; changed
   output gets a one-line pointer in the old section (3.6.11, as the 3.7 review did for
   3.6), the saved old output files are not rewritten.
5. The sign-in route is a static stub page (no form, no `next` parameter): real sign-in
   belongs to Chapters 8.6 and 8.8; cookies are set by hand (`curl -b`, Playwright
   `addCookies`) as in 3.6 and 3.7.
6. Chapter budget 6,890 instead of the Part plan's 6,400 (+7.7%, inside the 10% rule).
7. One lab section instead of two (labs 3.6 and 3.7 had two), the saved words go to
   the core sections.

## Versions

Rows of course/versions.md the `::: version` box uses: Node.js 26.14.0; Next.js 16.4.6;
React / react-dom 19.3.1; TypeScript 6.0.3; Chrome for Testing 158.0.8127.36 and
Playwright 1.63.0 (quoted in 3.8.4, 3.8.6 and 3.8.11); curl 8.5.0 (named where a curl
version matters, as in 3.7). Zod is not used by new code, so it is not listed. No new
package is expected; if a section adds one, the same session adds its versions.md row
with the command that printed the version (3.6 review lesson).

Version-sensitive facts to flag with `::: version` in the text: the rename
(`middleware` deprecated and `proxy` added in 16.0.0, Node.js runtime default in 16 and
stable for Middleware in 15.5.0, per the shipped version history; `middleware.ts` still
accepted in 16.4.6 with a warning, fact 1); Node.js only and `config.runtime` rejected
(fact 2); the matcher exact-path observation that differs from the shipped doc (fact 3);
`NextResponse.next({ headers })` observation (fact 5); `NextProxy` type; `headers()`
outside `<Suspense>` under Cache Components (fact 5).

## Docs

Installed with Next.js 16.4.6 (nextjs.org was unreachable on 2026-12-11; read from
`acme-orders/web-next/node_modules/next/dist/docs/`):

- `01-app/01-getting-started/16-proxy.md`
- `01-app/03-api-reference/03-file-conventions/proxy.md` (matcher, params, execution
  order, runtime, examples, migration, version history)
- `01-app/03-api-reference/03-file-conventions/middleware.md` (the deprecation stub)
- `01-app/03-api-reference/04-functions/next-response.md` (`next`, `rewrite`, `redirect`,
  the `next({ headers })` warning) and `next-request.md`
- `01-app/02-guides/authentication.md` (optimistic checks with Proxy; "Layouts and auth
  checks"), `01-app/02-guides/authentication-with-cache-components.md`
- `01-app/02-guides/redirecting.md` (config redirects run before Proxy),
  `01-app/02-guides/data-security.md`
- `01-app/02-guides/multi-tenant.md` (one paragraph with an external link to a starter kit;
  no teaching content, cite as such)
- `01-app/03-api-reference/05-config/01-next-config-js/` `redirects.md`, `rewrites.md`,
  `proxyClientMaxBodySize.md` (named, experimental), `skipProxyUrlNormalize.md` (named)

Public URLs for Further reading are taken from the links the installed docs themselves
contain (for example `app/api-reference/file-conventions/proxy`,
`app/getting-started/proxy`, `app/guides/authentication`) and stated as not fetched, as
in 3.6.15 and 3.7.15.

## Notes for section writers

Lessons carried over from reviews/chapter-3.6.md and reviews/chapter-3.7.md (all apply):

- Every probe builds itself first and bounds every wait; start from
  `examples/3.7/probe-lib.sh` (`wait_for`, 90 s cap, `build_quiet`, `need_install`). Run
  probes as `bash script.sh` (a probe's `setsid ... &` server pid is only usable from a
  script: from an interactive shell `setsid` forks and `$!` is the dead parent). Start
  the server in its own process group, kill it by that pid (`kill -- -"$server"`), never
  `pkill -f`. This container has no `ss`: check the port with a `curl` before every
  start, and use a port no other probe uses (the plan scratch runs used 3191 to 3201;
  3.7 used 3181; pick 3281 and up). Re-run each probe twice and diff.
- No cumulative `sed` chains printed as if cumulative, and no environment switches read
  inside `proxy.ts` (the scratch runs used `process.env` to avoid rebuilds; the book
  prints a `cp variants/<name>.ts proxy.ts` line and rebuilds). A probe edit is a line in
  the probe script and the book prints the script's lines.
- Qualify browser and no-JavaScript claims (Chrome 158 through Playwright, `next start`,
  not `next dev`). Do not quote a Chrome redirect-loop error page: fact 12 is curl only.
- Every claim is a run or a named shipped-doc page. "Not verified" items must be run in
  the section or left out. Where a run contradicts the docs (the exact matcher, the
  `next({ headers })` form) report the observation and say the docs differ; do not pick a
  side and do not generalise past 16.4.6. Do not write "every claim comes from a run".
- Any new tool or package gets its `course/versions.md` row in the same session.
- Print the short fixture files an output depends on (`variants/*.ts`, the `/who` page,
  the unsafe action, `sessionFromToken`); cite long ones by folder (3.7 review, M-4).
- Handlers and the proxy stay thin: `proxy.ts` builds the response, `src/auth/rules.ts`
  holds the decisions with plain arguments, tests call those. A test may call
  `proxy(new NextRequest("http://localhost:3000/backoffice"))` and assert `status` and
  `location`, never the internal `x-middleware-*` headers (fact 16). Import `../proxy`
  without an extension (TS5097 otherwise).
- Never show a secret or a real session as if secret: `tok-ana` and `tok-bo` are fixtures
  (3.6.7). The unsafe action in 3.8.9 is a fixture, clearly marked unsafe, not a pattern.
- Part 07 and later forward references are one sentence and say "Chapter 8.6" (not
  "Section"); status-code and verb theory is Chapter 7.1 (the lab uses `302`, `307`,
  `400`, `401`, `403`, and says teams differ).
- Chapter 3.7 closed the question of `Idempotency-Key` ownership: 3.8 only enforces its
  presence in the proxy and cross-references 3.7.9; it defines nothing about keys.
- Word counts include headings; ceilings are +10% of the section target and the chapter
  hard cap is 7,000. Wrap prose at 88 columns (3.6 review L-10). Tables only for
  comparisons (matcher forms, the three tenant resolvers); at most 25% bullets and tables
  per teaching section; the 3.8.15 cheat sheet is a code block or a short table, not a
  list of bullets (3.6 review L-13).
- Earlier sentences to reconcile, not edit silently: 3.1.5 and 3.1.10 say authentication
  and authorisation "belong in the request path (Chapter 3.8)". 3.8.9 states the nuance
  (optimistic check in Proxy, secure check next to the data); the chapter reviewer decides
  whether a one-line pointer in 3.1.10 is needed (the 3.7 review edited closed chapters
  the same way). 3.7.11 says the `401` design is "Chapter 3.8": 3.8.8 and 3.8.11 pick it
  up (the handler keeps its own `401`).
- Say where the plan's scratch app differs from the lab: the scratch proxy logged to
  `/tmp` and read `process.env`; none of that is book code. Facts 1 to 16 were observed
  on one machine in one session; the writers re-run them and replace any number that
  differs (route-table spacing, `time_total`, cookie ids).
- Unsafe-looking items are fixtures: the `wipeAction` example prints to the server log
  and changes nothing; do not add real destructive code.
