# Chapter 5.1 — Express Internals: Middleware, Routing & the Request Lifecycle

Status: approved (automatic, 2026-12-29)

Part: 05 (first chapter). Binding: course/plans/part-05.md (term ownership section 3,
allowed-before-taught section 4, lab arc section 6, decisions D1-D17 in
course/decisions.md). Written 2026-12-29 on Node.js 26.14.0 with `express` 5.3.0 and
`@types/express` 5.0.6 installed in a scratch folder. Standing author delegation:
approved automatically; every open decision below took the planner's recommendation and
is logged in course/decisions.md as D18 to D27.

Prerequisites (cross-referenced, never re-taught): 1.3.3 (prototype chain), 1.6.2-1.6.4
(event loop, promise, unhandled rejection), 1.7.3 (a boundary that logs and reports),
4.6.7 and 4.6.11 (`AsyncLocalStorage`, `withContext`), 4.7.3 (`http.createServer`,
`IncomingMessage`, `ServerResponse`), 4.7.4 (body caps), 4.7.6 (server timeouts), 4.7.7
(keep-alive), 4.7.10 and 4.7.11 (context across an HTTP server, the request id), 4.8.8
(`mapError`: named only), 4.11.3 (draining), 4.11.6 (liveness and readiness), 4.11.11
and 4.11.12 (coordinator, `withProbes`, `startApp`). Forward (one plain sentence each,
"Chapter"): 5.2 (error middleware, validation, structure), 5.3 (dependency injection:
"a framework resolves these for you"), 5.5 (Nest middleware), 5.10 (framework choice,
Nest shutdown hooks), 7.11 and 8.4 (rate limiting, CORS, helmet as middleware: named
once), Part 08 (`trust proxy` is a security setting), 9.7 (`diagnostics_channel`
tracing of the router: named once).

## Scope

One idea carries the chapter: **Express is a function `(req, res)` that walks a list**.
The function is a request listener for `node:http` (so everything Part 04 built around
an `http.Server` still works); the list is a stack of layers, each either a middleware
or a route; every Express feature is a rule about how that list is walked, what is added
to `req` and `res`, and what happens when a layer throws, rejects or forgets to answer.
Order: **the listener first** (what `express()` returns; `app.listen` against
`http.createServer(app)`; settings), **then what is added to `req` and `res`**, **then
the contract of one layer** (`next`), **then routers and routes** (order, methods,
parameters), **then the path syntax of Express 5**, **then the built-in body parsers**,
**then the lifecycle and async handlers** (where Express 4 and 5 differ most), **then
Express 4 against 5 as a migration table**, **then the `router` package read from
outside** (`listRoutes()`, `Layer`, `Route`, and what is internal). It ends in two labs on
`acme-orders/`: **Lab A** the order API as an Express router that passes a shared
behaviour suite run against the Part 04 server too; **Lab B** the middleware stack, the
server built with `http.createServer(options, app)`, the one-field `createServer` seam in
`startApp`, and `bin/serve-express.mts`.

Out of scope (named in one sentence, with the owner): the error-handling middleware
(four arguments), the default final handler beyond showing what it prints, validation,
typed `Request<...>` generics, `req.query` parser design, feature folders, API prefix
(all 5.2); dependency injection (5.3); Nest middleware (5.5); sessions, cookies, CORS,
helmet, rate limiting, `multer` uploads, `cookie-parser` (named once as examples of
third-party middleware, Parts 07 and 08); template engines (`res.render`, `app.engine`,
`views`): Express has them, this service is JSON, said once and **not run**; `res.sendFile`
and `res.download` (named); `express.static` (one short run: it is the built-in that
serves files, and a CDN or reverse proxy is the better home, 3.11.9); sub-apps
(`app.use("/admin", otherApp)`, `app.mountpath`, `mount` event: named once, a `Router` is
the course's tool); `app.param`; clustering and shutdown of the server (Part 04 owns them;
5.1 only mounts them); HTTP/2 (`node:http2` with Express is not supported by Express 5.3.0
as far as the shipped sources show: **not claimed**); Express 3 and earlier; the
`express.query` middleware removed in 5.0.0-alpha.1 (one table row).

## Sources and what could not be fetched

`expressjs.com` answers 403 through the proxy (Part plan section 5), so **no Express
guide page was read**. Every fact below comes from (1) a run on the pinned versions
(`examples/5.1/plan-probes/`, listed in "Facts to re-run"), (2) files shipped in the
installed packages (`express/lib/*.js`, `router/lib/layer.js`, `router/HISTORY.md` and
`README.md`, `body-parser/README.md`, `finalhandler/index.js`, the `@types/express` 5.0.6
declarations), and (3) Express's `History.md` from
`raw.githubusercontent.com/expressjs/express/master/` (answered 200 on 2026-12-29). A
statement that would need a guide page is written "recalled, verify at
`https://expressjs.com/`" and names the page (`/en/guide/migrating-5`, `/en/guide/routing`,
`/en/guide/using-middleware`, `/en/guide/error-handling`, `/en/api`, `/en/advanced/best-practice-performance`).
The writer of each section re-fetches nothing it cannot reach and quotes no page it did
not read; a quote from a shipped README or `HISTORY.md` names the file and the version.

## Versions

Rows of course/versions.md the chapter's `::: version` box uses: Node.js 26.14.0,
TypeScript 6.0.3, `@types/node` 26.6.6, Express 5.3.0 (`latest`, published 2026-10-09;
`engines.node >= 18`), `@types/express` 5.0.6, Zod is not used. **Resolved, not pinned,
by `npm install` on 2026-12-29** (probe): `router` 2.3.0, `path-to-regexp` 8.4.2,
`body-parser` 2.4.0, `finalhandler` 2.1.1, `qs` 6.17.2, `send` 1.2.1, `serve-static`
2.2.1, `@types/express-serve-static-core` 5.1.5. Express 5.3.0 requires only `router
^2.2.0`, and **`router.listRoutes()` and the `express.router.request` tracing channel
arrived in `router` 2.3.0** (`router/HISTORY.md`): the version box says so and 5.1.10
checks `typeof app.router.listRoutes` before using it. Lockfiles are git-ignored in this
repository (`.gitignore`), so the box names `router` 2.3.0 as "the version the book ran".
**Comparison only**: Express 4.22.3 (`latest-4`), run in a temporary folder by 5.1.9.
**No pin changes** (course/versions.md is untouched by this plan); the writer of 5.1.01
adds **two rows** to course/versions.md ("Express 5.3.0 resolved dependencies" and
"Express 4.22.3, comparison only") and is the only section writer to edit it.
`npm view express dist-tags` on 2026-12-29: `latest` 5.3.0, `latest-4` 4.22.3. Node.js
26.15.1 exists; the pin stays (Part plan section 8).

## Verified facts already in hand (plan probes; leads, not facts)

Saved under `examples/5.1/plan-probes/` (`NN-name.mjs` and `NN-name-output.txt`; the
folder's README.txt says these are scratch probes, not book examples). **A number or an
output here is one run; each section writer re-runs into `examples/5.1/` and prints its
own saved run.**

| # | Probe | What it showed (Node.js 26.14.0, express 5.3.0 unless stated) |
| --- | --- | --- |
| F1 | 01-listener | `typeof app` is `function`, `app.length` is 3; `http.createServer({ keepAliveTimeout: 1234 }, app)` gives `listenerCount("request")` 1 and keeps the option; `app.listen(0)` returns an `http.Server`. Defaults of `app.settings`: `x-powered-by` true, `etag` "weak", `query parser` "simple", `trust proxy` false, `env` "development", `subdomain offset` 2, `jsonp callback name` "callback", `views` a path. A fresh `res.send("hi")` answers `content-type: text/html; charset=utf-8`, a weak `etag` and `x-powered-by: Express`. |
| F2 | 02-stack | `app.router` is a function (a `Router`); `app.router.stack` holds one `Layer` per `app.use` and per `app.get` (a route layer has `layer.route`, whose `stack` holds one layer per handler with `method`); a mounted router is a layer named `router`; a `.route()` layer's name is `handle`; **there is no `query` or `expressInit` layer** (Express 4 had both). `.all()` registers `methods._all`. |
| F3 | 03-order | `next()` goes to the next layer; `next("route")` skips the rest of this route's handlers and tries the next route (the second `/x` handler answered); `next("router")` leaves a router and the next layer of the parent runs (the `/m` fallback answered with `req.url` "/y?q=1"); inside a mount at `/m`, `req.url` is "/y?q=1", `req.baseUrl` "/m", `req.originalUrl` "/m/y?q=1"; `next(err)` skips every layer except four-argument ones. |
| F4 | 04-async (5 and 4) | Express 5: `async` throw, rejection, and `Promise.reject(undefined)` each reach the error middleware (500; the last message is "Rejected promise"). Express 4.22.3: the sync throw is handled; the async throw gives **no answer** (client timeout) and an `unhandledRejection`. `router/lib/layer.js` `handleRequest`: `ret.then(noop, (error) => next(error || new Error('Rejected promise')))`; `if (fn.length > 3) return next()` skips error handlers on the normal path. |
| F5 | 05-paths | Express 5 **throws at registration**: `/files/*` ("Missing parameter name at index 8"), `/orders/:ref?` ("Unexpected ? at index 12"), `/orders/:ref(\d+)` ("Unexpected ( at index 12"). Works: `/files/*splat` (`req.params.splat` is `["a","b"]` for `/files/a/b`, and `{}` for `/files`), `/orders{/:ref}`, `/files{/*splat}`, `/{*splat}`, `/a/:x-:y` (`{"x":"1","y":"2"}`), `/orders/:ref.json` (`ref` "42.json" for `/orders/42.json`: the dot is part of the name's value here, so the writer prints it), `/o\{x`. `PO%2F1` decodes to `PO/1`. A bad escape `/orders/%E0%A4%A`: `URIError: Failed to decode param`, status 400 (router 2.3.0 sets `err.statusCode` 400), answered as HTML by the final handler. |
| F6 | 06-body | No parser: `req.body` is `undefined`. `express.json()`: wrong or missing content-type gives `req.body` `undefined` (Express 4: `{}`); a matching type with an **empty** body gives `{}`; over `limit` gives `PayloadTooLargeError` (`status` 413, `type` "entity.too.large", `expose` true); bad syntax `SyntaxError` (`status` 400, `type` "entity.parse.failed"); `strict` (default true) rejects a top-level `"hi"` and `strict: false` accepts it; `urlencoded()` defaults to `extended: false` (`b[c]` stays a flat key; repeated `a` becomes an array); `text()` and `raw()` (a `Buffer`). Default `limit` is `'100kb'` (README). |
| F7 | 07-reqres | `req.query` is a **getter**: two reads return different objects (`same: false`); the default `simple` parser gives `{"a":["1","2"],"b[c]":"3","d[]":"4"}`, `extended` gives `{"a":["1","2"],"b":{"c":"3"},"d":["4"]}`; `res.status(201).send({n:1})` is JSON with a weak etag; `res.send("hello")` is `text/html`; `res.send(Buffer)` is `application/octet-stream`; **`res.send(404)` sends the number as JSON with status 200**; `res.status(99.5)` throws `TypeError: Invalid status code: 99.5. Status code must be an integer.`; `app.route("/orders").post(...).all(405 handler)` gives 405 with `Allow` for any other method; for a GET-only route: HEAD is answered 200 and `OPTIONS` answers 200 with `Allow: GET, HEAD`, a `POST` is 404 `Cannot POST /only-get` as HTML. `req.get("X-Demo")` and `req.header` agree; `req.ip` "127.0.0.1", `req.protocol` "http". |
| F8 | 08-lifecycle, 13-lifecycle2 | Events on a normal answer: `res` `finish`, `res` `close`, `req` `close` (order varied between runs: the writer prints one saved run and says the order is not a contract). A late error after `res.write("partial")`: the final handler **destroys the socket** (client "other side closed"), `res` `close` fires with **no `finish`**. A second `res.json` throws `ERR_HTTP_HEADERS_SENT`; the client already has the first answer. A client abort during an `async` handler: `res` `close` and `req` `close` fire; the handler resumes with `res.destroyed` true and `writableEnded` false. `mergeParams: true` makes `/orders/:ref` visible in `/lines/:n` (`{"ref":"PO-1","n":"2"}`); without it only `n`. `router.param("ref", fn)` runs before the route. `trust proxy` false: `req.ip` ignores `X-Forwarded-For`; `true`: it believes `9.9.9.9` (**a security setting: Part 08**). `express.static`: 200 with a weak etag, 304 on `If-None-Match` (run with `node:http`: `fetch` hid the 304), `..%2f` traversal answered 404. |
| F9 | 09-context, 09b-slowbody | `withContext(..., next)` as the first middleware: `getContext()` **is still set after `express.json()`**, in an `async` handler after an `await`, and when the body arrives in two packets 100 ms apart. Probe 19 (`19-abort-context`): a `res.on("close")` listener
registered inside `als.run` **sees the context on a normal answer** (the close comes from
`res.end()` in the same scope) **and loses it after a client abort** (`LOST`), while
`AsyncLocalStorage.bind(listener)` sees it in both cases: the 4.6.8 rule, now on Express.) |
| F10 | 10-seam | `http.createServer({ keepAliveTimeout: 777, headersTimeout: 5000 }, app)` followed by the real `withProbes(server, health)` and `drainServer(server, ...)` from `server/src/http/`: `/livez` and `/readyz` answered before the app, an Express route answered with `x-request-id` echoed, `drainServer` waited for a 300 ms in-flight Express handler and resolved `{"forced":false,"openAtDeadline":0}`. **Neither `probes.mts` nor `drain.mts` needs a change.** |
| F11 | 11-v4v5 (5 and 4) | Side by side, Express 5.3.0 against 4.22.3: `/files/*`, `/orders/:ref?`, `/orders/:ref(\d+)` register in 4 and throw in 5; `app.del` a function in 4, undefined in 5; `app.router` a function in 5, **throws "'app.router' is deprecated!"** in 4; `app.param(fn)` accepted in 4, throws "argument name must be a string" in 5; `req.param` a function in 4, undefined in 5; `query parser` "extended" in 4, "simple" in 5; `express.json()` wrong content-type `{}` in 4, `undefined` in 5; `urlencoded()` `a[b]=1` nested in 4 (with a deprecation warning for the missing `extended`), flat in 5; `res.send(201, "x")` answers 201 "x" in 4 (deprecation) and **status 200 with body `201` in 5**; `res.json(obj, 201)` 201 in 4, **status 200 in 5**; `res.status("201")` works in 4 (deprecated), throws in 5. |
| F12 | 12-contract | A router with `strict: true, caseSensitive: true` answers 404 where the default router answers 200 or 405: `GET /orders/` (default 405), `GET /ORDERS/PO-1`, `GET /orders/export/`, `GET /orders/PO-1/`. `HEAD /orders/PO-1` is 200 under both (**the baseline path switch answers 405**: a documented difference). `GET /orders/a/b` is 404 under both. |
| F13 | 14-finalhandler | **`NODE_ENV` unset: `app.get("env")` is "development" and the default final handler sends the error's stack to the client** (HTML `<pre>Error: secret detail<br>&nbsp; &nbsp;at file:///...`); with `NODE_ENV=production` the body is only "Internal Server Error". The handler also logs the error to stderr (5.3.0 logs the whole error object, `History.md` 5.3.0). |
| F14 | 15-listroutes | `app.router.listRoutes()` (router 2.3.0, documented in its README) returns `{ path, methods, router }` per entry: `/v1` (a mounted router, `methods` undefined, `router` set), `/health` `["GET","HEAD"]`; recursion through `entry.router.listRoutes()` printed `/v1`, `/orders`, `/export GET,*,HEAD`, `/:ref GET,HEAD`. A hand-written walk over `app.router.stack` found the same routes via `layer.rawPath` (`/v1`) and `layer.route.path`, but the README says `Layer` "is an internal implementation detail and its shape may change". Public exports of `express`: `Route, Router, application, json, raw, request, response, static, text, urlencoded`. |
| F15 | 16-types (as `.txt`) | Under the repository's strict options, `req.params.ref` is `string` for `"/orders/:ref"`, `req.params.splat` is `string[]` for `"/files/*splat"`, `req.params.nope` is a type error (`@ts-expect-error` held), `req.body` is `any`, `req.query["limit"]` is `string | ParsedQs | (string | ParsedQs)[] | undefined`; the file passes `tsc` and **runs under `node file.mts`** (type stripping). |
| F16 | 17-declared | `express.json({ limit: 10 })` with `Content-Length: 1000` and no body: body-parser raises 413 at once, but **the client gets no answer**: `finalhandler` does `req.unpipe(); onFinished(req, write); req.resume()` (index.js lines 287-292) and so **waits for the request to finish** (inference from the source, shown by the run: no bytes until the socket is cut). Part 04's `readBody` answered 413 at once (4.7.4). A handler that never calls `next` or answers: no response until `requestTimeout` (the run cut the socket at 3 s with `requestTimeout` 400 ms and `connectionsCheckingInterval` 100: **re-run; it printed no status line**). |
| F17 | 18-methods | With `.get(...).all(405)`: `HEAD` 200 (the GET handler), `OPTIONS` 405, `POST` 405. With only `.get(...)`: `HEAD` 200, `OPTIONS` 200 `Allow: GET, HEAD`, `POST` 404. |
| F18 | baseline | `cd acme-orders && npm test`: 569 tests, 569 pass, 0 fail (21 s); `npm run typecheck` exits 0; the server suite is 263 of them. Lockfiles are ignored by git. |

Facts from shipped sources that no probe ran (the writer runs or labels them): the
`router` HISTORY lines on path syntax (`:name?` becomes `{:name}`, `:name*` becomes
`*name` and is now an array, strings as regular expressions removed); `Express`
`History.md` 5.0.0 breaking list (`res.status` integers only, `res.redirect("back")`
removed, `res.clearCookie` ignores `maxAge`), 5.0.0-beta.1 (query parser default
"simple", `req.body` no longer always `{}`, `urlencoded` `extended` default false),
5.0.0-alpha.1 to alpha.6 removals (`app.del`, `req.acceptsCharset`, `res.sendfile`,
`res.json(obj, status)`, `res.send(status)`, `res.send(body, status)`, `express.query`,
`req.param()`, `app.param(fn)`); 5.1.0 (`Uint8Array` in `res.send`), 5.2.0 and 5.2.1
(an extended-query-parser security change **released and reverted**: say so as a
history fact, not as advice), 5.3.0 (default error handler logs the whole error;
dependency CVE bumps: **mention that `qs`, `body-parser` and `proxy-addr` have had
advisories fixed in point releases and that the course pins by lockfile and `npm audit`
(Part 08), without naming a CVE number the writer did not read in `History.md`**).

## Sections (16)

Sixteen files, the anatomy of 4.7 to 4.11 (one why, nine core, two labs, clinic,
exercises, one questions file, one answers file): `5.1.01` to `5.1.16`, written to
`book/05-express-nestjs/`.

| # | Section | File | Anatomy item | Words | Ceiling |
| --- | --- | --- | --- | --- | --- |
| 1 | Why this matters, objectives, prerequisites | 5.1.01-why-this-matters.md | 1, 2 | 150 | 162 |
| 2 | Express is a request listener: `express()`, `listen` and settings | 5.1.02-request-listener.md | 3 | 360 | 389 |
| 3 | `req` and `res`: what Express adds to the Node.js objects | 5.1.03-req-res.md | 3 | 370 | 400 |
| 4 | The middleware contract: `next`, order and mounting | 5.1.04-middleware-contract.md | 3 | 400 | 432 |
| 5 | Routers and routes: order, methods and parameters | 5.1.05-routers-routes.md | 3 | 390 | 421 |
| 6 | Path syntax in Express 5 | 5.1.06-path-syntax.md | 3 | 320 | 346 |
| 7 | Built-in middleware and body parsing | 5.1.07-body-parsing.md | 3 | 370 | 400 |
| 8 | The request lifecycle and async handlers | 5.1.08-lifecycle-async.md | 3 | 390 | 421 |
| 9 | Express 4 versus Express 5 | 5.1.09-express-4-vs-5.md | 3 | 330 | 356 |
| 10 | Reading the `router` package: the stack, `Layer` and `Route` | 5.1.10-router-internals.md | 3 | 320 | 346 |
| 11 | Guided lab A: the order API as an Express router | 5.1.11-lab-router.md | 4 | 350 | 378 |
| 12 | Guided lab B: the middleware stack, the server and the seam | 5.1.12-lab-stack-seam.md | 4 | 370 | 400 |
| 13 | Common mistakes and debugging clinic | 5.1.13-common-mistakes.md | 5 | 240 | 259 |
| 14 | Exercises (6) | 5.1.14-exercises.md | 6 | 130 | 140 |
| 15 | Interview (10) and quiz (9) | 5.1.15-interview-quiz.md | 7, 8 | 280 | 302 |
| 16 | Summary, cheat sheet, further reading, answer key | 5.1.16-summary-answer-key.md | 9, 10 | 1,150 | 1,242 |

Total **5,920** prose words (headings count), **580 under the Part plan's 6,500 on
purpose** (the same reason Part 04's chapters were planned low: the 4.x chapters ended at
6,649 to 7,000 after a fix pass of 600 to 900 words). **The plan leaves 1,080 words for
the fix pass under the 7,000 cap.** Targets: the chapter lands **at or below 6,000 before
review and at or below 6,950 after it**; **if the key's prose would pass 1,450, its
writer reports before writing more** (the 4.9 key was planned at 1,050 and ran 1,494).
Ceilings are +8% of the target (sum 6,394); writers land on target, not on ceiling.
Deviation from the Part plan's budget table (6,500) is recorded as D19.

**Trim order** if the chapter lands over 6,800 after the writers return (never merge a
core section away; each teaches one idea): (1) 5.1.10's `Layer.handleRequest` excerpt to
a sentence (keep `listRoutes()`); (2) 5.1.09's History.md alpha-release rows (keep the
table of runs); (3) 5.1.07's `express.static` run (keep the sentence); (4) 5.1.08's
client-abort run (keep the late-error run); (5) 5.1.03's `res.locals` run.

All sixteen files are **generated** from committed templates as 4.9 to 4.11 did (D18):
the writer of 5.1.01 copies `examples/4.11/build-section.mjs`, `build-key.mjs`,
`check-blocks.mjs` and `samples.mjs` into `examples/5.1/` (chapter number and names list
changed; `samples.mjs` tests `process.argv[1]` against its own path), puts templates in
`examples/5.1/templates/`, and starts every generated file with `[//]: # (Generated by
build-section.mjs from templates/...; edit it.)`. CLAUDE.md's file map says "Chapters
4.7-4.11" for this rule: **5.1.01's writer extends that sentence to "4.7-5.x"** (one
edit, the only change to CLAUDE.md and to course/style-guide.md section 6).

### Section detail

Each core section follows the nine teaching steps of course/style-guide.md section 2; a
step that does not apply gets one sentence. Examples live in `examples/5.1/` (run with
`node file.mts` from the repository root, type-checked by `npm run typecheck:examples`
**after 5.1.02's writer adds `express` and `@types/express` to the root `package.json`
devDependencies and installs them** (decision of 2026-11-19: examples do not import
`acme-orders`; a cut copy such as `examples/5.1/context-cut.mts` or `body-cut.mts`
stands in where a section needs `withContext` or `readBody`)). Each example has a saved
`*-output.txt` (and `-output-run1.txt` where a number varies), a pasted block equal to the
saved file line for line (`check-blocks.mjs` maps every block to a file), and one
`probe-*.sh` per section that runs its examples twice. **Print no port, pid, `Date` or
absolute path** (replace in the script before saving). Every example that opens a server
uses port 0, closes everything in `finally` and runs under `timeout`; no example may hang
or leave a child behind (each probe ends with `pgrep -f '^[^ ]*node .*examples/5.1/'`
printing nothing). Express is imported as `import express from "express"` (a default
export works under `node` and `tsc` with the repository options: F15).

1. **Why this matters, objectives, prerequisites** (150). Scenario: Acme Orders has a
   Node.js server that works (`http-server.mts`, a 117-line path switch); the team will add 40 routes,
   an auth check and an upload. A new engineer opens an old Express service: a handler
   `async`-throws and the process dies, `/files/*` crashes the upgrade, `req.body` is
   `undefined`. Seven questions, each answered later: what is an Express app (5.1.2);
   what do `req` and `res` add (5.1.3); what does `next` do (5.1.4); how are routes
   matched (5.1.5, 5.1.6); how is a body read (5.1.7); what happens when a handler
   throws, rejects or forgets (5.1.8); what changed from 4 to 5 (5.1.9). Six objectives
   (explain an app as a listener; predict a request's path through a stack; write a
   router with the right order and methods; read a body safely; state what an async
   handler guarantees in 5; mount an Express app under the Part 04 probes and drain).
   `::: version` box (see Versions). Prerequisites as links.
2. **Express is a request listener** (360). Intuition: Express is a receptionist standing
   in front of your handlers; Node.js still owns the building. Defines **Express**,
   **request listener** (an app is `(req, res)`), **settings** (`app.set`/`app.get`,
   `app.enable`/`disable`). Runs `listener.mts` (F1: `typeof`, `length`,
   `http.createServer(options, app)` keeps the timeouts, `app.listen` returns the same
   kind of server; **the lab needs the first form: the options of 4.7.6 go to
   `createServer`**) and `settings.mts` (the table `x-powered-by`, `etag`, `query
   parser`, `trust proxy`, `env`: default, what it does, and one line on each one's risk;
   `trust proxy` forward to Part 08; `NODE_ENV` and the final handler forward to 5.1.13).
   Says: Express has **no lifecycle hooks**, no `close`, no shutdown; Part 04's drain
   works unchanged (F10, shown in 5.1.12); `app.listen(port, cb)` is `http.createServer(app)`
   plus `listen` (read in `express/lib/application.js`; the writer prints the lines).
   Common mistake: relying on `app.listen` and then having no handle for timeouts.
   Trade-off: a framework hides nothing here; the cost is a list walked per request (not
   measured: 5.10 measures). Not run: HTTPS, `app.listen` with a callback error.
3. **`req` and `res`** (370). Intuition: the same envelope with a handy stamp set. Defines
   **`req` and `res` (Express sense)** (prototypes swapped in by `app.handle`:
   `Object.setPrototypeOf(req, this.request)` shown from `application.js:169-170`, a
   1.3.3 prototype chain; `req instanceof http.IncomingMessage` stays true),
   **`res.locals`** and **`app.locals`**. Runs `req-res.mts` (F7: `res.json`,
   `res.status`, `res.send` by argument type, `res.set`, `req.get`, `req.params`,
   `req.query` **as a getter that parses each read**, `req.ip`, `req.protocol`,
   `res.locals` visible to a later layer, `app.locals`), `send-types.mts` (**`res.send(404)`
   is status 200 with body `404`**; `res.status(99.5)` throws; the weak `etag` and the
   `x-powered-by` header; `res.json` against `res.send({})`). Says: `res.send` guesses a
   `content-type` from the argument (string `text/html`: a trap for a JSON API, so use
   `res.json`); `res.status` only sets the code; **the response is not sent until a method
   that ends it is called**; `req.query` parsing is 5.2's. Common mistake: forgetting that
   `res.status(404)` alone sends nothing. Trade-off: convenience methods against the exact
   bytes of Part 04's `send(res, status, body)`. Not run: `res.redirect`, `res.format`,
   `res.sendFile`, `res.cookie` (named).
4. **The middleware contract** (400). Intuition: a corridor of doors, each door's person
   either answers or waves you on. Defines **middleware (Express sense)** (a function
   `(req, res, next)`), **middleware stack**, **`next()`**, **`next(err)`**,
   **`next("route")`**, **`next("router")`**, **mount path** (`app.use("/m", fn)`; what
   it does to `req.url`, `req.baseUrl`, `req.originalUrl`), **order**. Runs
   `middleware-trail.mts` (F3: a trail array shows A, B1, B2 `next("route")`, C; a router
   `next("router")` falling through; `next(err)` reaching a four-argument handler **only
   named, written in 5.2**; the prints show the trail, not the code the reader cannot see)
   and `order-matters.mts` (an `express.json()` placed after the route that needs it:
   `req.body` undefined; an auth-style gate placed after the route: the route answers
   first). Says: a layer must do **exactly one** of three things (answer, call `next`,
   or leave the request hanging until `requestTimeout`, 4.7.6: the writer prints F16's
   hang, bounded); `next()` after answering is the double-response bug (5.1.8);
   third-party middleware (`cors`, `helmet`, `cookie-parser`, `express-rate-limit`,
   `multer`) is **named once** with "Chapters 7.11 and 8.4, Part 08" and not installed; a
   framework resolves what a function needs by itself: "(Chapter 5.3)", once. Common
   mistake: a middleware that neither answers nor calls `next` (hang). Trade-off: global
   middleware costs every request; scope it with a mount path or a route-level argument.
   Not run: `app.use` with an array of paths or a regular expression (named).
5. **Routers and routes** (390). Intuition: a router is a sub-stack with its own door
   labels. Defines **router** (`express.Router`), **route** (`router.route(path)`:
   one path, several methods, a handler list), **route parameter** (`:ref`, `req.params`),
   **`router.param`**, **`app.route`**, **route order**, router options **`strict`,
   `caseSensitive`, `mergeParams`**. Runs `router-routes.mts` (F2, F8: `mergeParams` true
   and false; `router.param("ref", fn)` before the route), `route-order.mts` (**`/orders/:ref`
   registered before `/orders/export` swallows `export`; the lab's order**), `methods.mts`
   (F7, F17: `.get(...).all(405)`; automatic `HEAD` answered by the GET handler; automatic
   `OPTIONS` with `Allow` when no `.all`), and `strictness.mts` (F12: the default router
   answers `GET /orders/` with 405 and `/ORDERS/PO-1` with 200; `strict` and
   `caseSensitive` give the 404s of the Part 04 path switch). Says: **Express does not
   answer 405 by itself**: an unmatched method on a matched path falls through to 404 (F7
   `POST /only-get` was 404 `Cannot POST`); the `.all` after the methods is the idiom;
   the HEAD difference with the baseline is recorded for 5.1.11. Common mistake: route
   order; a parameter route before a literal one. Trade-off: one big router against
   routers per resource (5.2 restructures). Not run: sub-apps; regular-expression paths
   beyond one sentence.
6. **Path syntax in Express 5** (320). Intuition: the route string is a tiny language and
   Express 5 made it stricter so a typo fails at start, not at 3 a.m. Defines **path
   syntax (Express 5)** (`path-to-regexp` 8: `:name`, `*splat`, `{/:opt}`, a literal
   escape with `\`), **splat parameter** (an array). Runs `paths.mts` (F5: the table of
   what registers and what throws, with the exact error texts; `req.params` for `/files/a/b`
   and `/files`; `PO%2F1` decoded; **the bad `%` escape answered 400 as HTML by the final
   handler**; a `/orders/:ref.json` print) and `params-types.mts` (F15: `req.params.ref` is
   `string`, `req.params.splat` is `string[]`, a wrong name is a type error; shown by
   `tsc` output, and the file runs under `node`). Says: the old forms and their new
   spellings (`:name?` to `{/:name}`, `/*` to `/*splat`, `:name(\\d+)` gone: validate in
   the handler or with Zod, 5.2; **recalled, verify**: the page `expressjs.com/en/guide/migrating-5`;
   the source is `router/HISTORY.md` 2.0.0, quoted from the installed file); a parameter
   is decoded by the router (`decodeURIComponent`), so the handler must not decode again
   (Part 04's `decodeURIComponent(...)` in `http-server.mts` is the path switch's job).
   Common mistake: copying an Express 4 route string. Trade-off: strictness breaks old
   code on upgrade and catches typos at start. Not run: regular-expression paths (named).
7. **Built-in middleware and body parsing** (370). Intuition: the body is a stream that
   somebody must read once, with a cap. Defines **built-in middleware** (`express.json`,
   `urlencoded`, `text`, `raw`, `static`; options `limit`, `type`, `strict`;
   **`req.body` absent without a parser**). Runs `body.mts` (F6: the parser table, wrong
   content-type gives `undefined`, empty JSON body gives `{}`, `strict`, urlencoded flat
   keys), `body-limit.mts` (F6, F16: the 413 error object `{ type: "entity.too.large",
   status: 413 }`; **the same limit through `body-cut.mts`, a cut copy of 4.7.4's
   `readBody`, side by side**; the declared-length case: body-parser refuses at once and
   `finalhandler` **waits for the request to finish** (source lines quoted from the
   installed file) so a client that declared a length and sent nothing gets no answer
   until the server's timeouts end it; Part 04 answered at once), `static.mts` (F8: one
   file, a 304, a traversal attempt answered 404; **one run**). Says: a limit exists
   (`'100kb'` default) and is the first defence (Part 08); mount the parser **per route**
   (`router.post("/orders", express.json({ limit }), ...)`) so a route that takes no
   body does not parse one; the parser's errors have `status`, `type` and `expose` and
   are mapped in 5.2 (the lab shows the default HTML and says so); a `type` that does not
   match leaves `req.body` `undefined`, which the handler must treat as a bad request.
   Common mistake: reading `req.body.field` with no parser or the wrong `Content-Type`.
   Trade-off: Express's parser against `readJsonBody` (one dependency, a tested cap and
   error types; against the loss of Part 04's immediate 413 when the length is declared).
   Not run: `multer`, a `verify` hook, compressed bodies (`inflate`, named).
8. **The request lifecycle and async handlers** (390). Intuition: a request is a baton
   passed from the socket, through the parser, into the app and out through `res`; every
   exit must end the baton. Defines **the Express request lifecycle** (socket, `http`
   parser, `app.handle`, router, layers, `res.end`, `finish` then `close`),
   **`res.headersSent`**, **async handlers in Express 5** (a returned promise that
   rejects reaches `next(err)`; **a rejection with no value becomes `Error("Rejected
   promise")`**). Runs `lifecycle.mts` (F8: the events and `headersSent` at each step; one
   saved run, the order named as not a contract), `async-handlers.mts` (F4: Express 5 only:
   sync throw, async throw, rejection with `undefined`, each reaching an error middleware
   **that is only printed, written in 5.2**), `async-handlers-v4.sh` (the same file against
   Express 4.22.3 in a temp folder: no answer and `unhandledRejection`; **shared with 5.1.9:
   written once, cited there**), `headers-sent.mts` (F8: a second `res.json` throws
   `ERR_HTTP_HEADERS_SENT` and the client has the first answer; a late error after
   `res.write` **destroys the socket**), `abort.mts` (F8: a client abort leaves `close`
   without `finish`, `res.destroyed` true when the handler resumes), and
   `context-chain.mts` (F9: `withContext` as the **first** middleware, read after
   `express.json()` and after an `await`; the abort run of probe 19: an unbound
   `close` listener prints `LOST`, a bound one the id: 4.6.8). Says:
   Express 5 does not make `await` safe for a **callback-style** API (the handler must
   `await` or return the promise: a `setTimeout` callback that throws is still an
   uncaught exception); `return` after answering; the default final handler is 5.2's.
   Common mistake: `res.json(...)` without `return` before `next`. Trade-off: the
   automatic rejection hides a missing `catch`: log in the boundary (5.2). Not run:
   streaming errors mid-response beyond the one late-error run.
9. **Express 4 versus Express 5** (330). Intuition: a migration table is a list of
   things that stopped being forgiven. Defines **Express 4 versus 5 (what a reader meets
   in old code)**. Runs `v4v5-compare.mts` against both versions (`probe-v4v5.sh`
   installs `express@4.22.3` into a `mktemp -d` and runs the same file there; the saved
   outputs of F11 are pasted side by side: path syntax, `app.del`, `app.router`,
   `app.param(fn)`, `req.param`, `query parser`, `req.body` default, `urlencoded`
   `extended`, `res.send(status, body)`, `res.json(obj, status)`, `res.status("201")`, async
   rejection). Says: the table (from runs; the rest from `History.md` 5.0.0 and betas,
   **read, not run**, labelled), the **silent** changes first (`res.send(201, "x")`
   sends `201` with status 200; `res.json(obj, 201)` loses the status; `req.body` is
   `undefined`; `query parser` simple) because a throw is a better migration than a
   change of meaning; Node.js floor (`engines >= 18`); Express 4 still receives
   maintenance (`latest-4` 4.22.3; **the support window is from the Express release
   policy page: recalled, verify**). One paragraph on the 5.2.0 security change that 5.2.1
   reverted (`History.md`): a library's own history shows a change can be released and
   withdrawn. Common mistake: upgrading and keeping the Express 4 `/files/*`. Trade-off:
   upgrade early (a throw at boot) against staying on 4 (no async help). Not run: the
   whole of 5.0.0's removed APIs (named from History.md).
10. **Reading the `router` package** (320). Intuition: the stack you drew in 5.1.4 is a
    real array you can print. Defines **`Layer`/`Route` internals of the `router` package**
    (`app.router.stack`; a layer has `name`, `route`, `rawPath`, `handle`; a route holds its
    own stack by method; `fn.length > 3` skips error handlers on the normal path),
    **route table** (the output of `listRoutes()`). Runs `route-table.mts` (F14: the
    recursive walk over `app.router.listRoutes()`; guarded by `typeof` for router below
    2.3.0), `layer-peek.mts` (F2, F14: the layer names printed, **flagged internal by the
    README** and used only for reading), and `layer-excerpt-output.txt` (`sed -n` of the
    installed `layer.js` lines 154-178, the promise handling of F4, quoted with the
    licence file name; trim-order item 1). Says: `listRoutes()` is documented, `Layer` is
    not; a route table is the quickest check that a mount path and an order are what you
    meant (the clinic uses it); `diagnostics_channel` `express.router.request` (a
    `TracingChannel`, router 2.3.0) is how an APM hooks in: **named, not run, Section 9.7**.
    Common mistake: depending on `layer.regexp` (Express 4's shape; gone). Trade-off:
    read internals to understand, depend only on the documented surface. Not run: the
    tracing channel; `Route` methods beyond the print.
11. **Guided lab A: the order API as an Express router** (350). The lab of section "Lab".
    Steps: install (`npm install express@5.3.0 @types/express@5.0.6` in `acme-orders/`);
    write `api-contract/order-api.suite.mts` and `store-fixture.mts`; run it against the
    Part 04 server (`server/test/contract.test.mts`: 11 pass, no server code changed);
    write `api-express/src/orders/router.mts` and `src/app.mts`; run the same suite
    against Express; the shown **differences table** (HEAD, content-type charset, the
    default final handler's HTML for oversize and bad JSON, the declared-length wait,
    `BAD_URL`): **what 5.2 closes**. Run output: both runner summaries.
12. **Guided lab B: the middleware stack, the server and the seam** (370). Steps:
    `request-context.mts`, `access-log.mts`, `not-found.mts`; `createExpressServer`
    (`http.createServer(options, app)` with the four timeouts, defaults equal to
    `createOrderServer`'s); the `createServer` seam in `start-app.mts` (the 4-line diff
    printed: the field, the import type, the `await`); `bin/serve-express.mts`; the
    suite grows by four cases and both implementations pass; **a demo**: start
    `serve-express.mts` on a free port (3701), `curl` the routes, `/livez` and `/readyz`
    through `withProbes`, send SIGTERM, read the `drained` log line and exit code 0.
    Says in one sentence: **dependencies are passed in as parameters (the phrase of
    1.2.5); a framework resolves them for you (Chapter 5.3)**. Run output: both runner
    summaries and the spawn demo.
13. **Common mistakes and debugging clinic** (240). A symptom table with four runs: (a)
    startup throws `Missing parameter name at index 8` (copy of `/files/*`); (b)
    `req.body` is `undefined` (parser missing, wrong order, wrong content-type: print
    `Content-Type`); (c) `/orders/export` answers 404 (route order; fix by `listRoutes()`
    print); (d) the request hangs (a layer that neither answers nor calls `next`; the
    timeout of 4.7.6 ends it; a trace line per layer finds it). Two one-line warnings
    without runs: `NODE_ENV` unset leaks the stack (F13: **one run, printed**) and
    `trust proxy: true` trusts any client (Part 08). Debugging: `app.router.listRoutes()`,
    a `trail` middleware, `DEBUG=router*,express*` (probe 2026-12-29: `debug` is a dependency of
    `router` and `express`; the run printed `router:layer`, `router:route` and
    `express:application` lines, 26 `router:` lines for the probe-03 app; the writer saves
    one trimmed run and prints it, and says the namespaces are read from a run, not a page).
14. **Exercises (6)** (130). Tier 1 guided: (1) predict then run a trail with `next`,
    `next("route")` and a mount (answer: the trail); (2) write `requireJson` (a middleware
    answering 415 when `Content-Type` is not JSON, else `next()`). Tier 2 independent: (3)
    port an Express 4 router file to 5 (`/files/*`, `:ref?`, `res.send(201, ...)`, an
    async wrapper to remove); (4) print a route table from `listRoutes()` including nested
    routers. Tier 3 challenge: (5) a timing middleware that logs the duration on `finish`
    or on `close` after an abort (both paths, one log line each); (6) write the test that
    proves an in-flight Express request finishes while draining and a later request on a
    kept-alive socket gets `Connection: close` (uses `withProbes` and `drainServer`
    on `http.createServer(app)`). Every solution is full in the key and run; exercise
    mutants below.
15. **Interview (10) and quiz (9)** (280). Interview: what is Express; what does `next`
    do and what are `"route"` and `"router"`; why does order matter (example: gate
    after route); how does Express 5 treat a rejected promise and how did 4; why did
    `/files/*` start throwing; why is `req.body` `undefined`; difference between
    `app.use` and `app.get`; what does `app.listen` do; how do you stop an Express server
    gracefully (Part 04's drain; Express has no hook); what do `trust proxy` and
    `NODE_ENV` change and why they are security settings. Model answers and follow-ups
    in the key. Quiz: nine snippets (predict the trail; which path registers; what
    `req.params` holds; what status `res.send(201, "x")` gives in 5; `req.body` of a
    mismatched type; `next("route")` target; a route table; HEAD on a GET route;
    which layer runs after `next(err)`); answers only in the key.
16. **Summary, cheat sheet, further reading, answer key** (1,150), generated by
    `build-key.mjs`. Summary names the through-line (a listener, a list, a contract). The
    cheat sheet is a code block (the one-page contract: the five `next` forms, the
    three-things rule, router options, path syntax, parser table, the 4-to-5 silent
    changes). Further reading: Node.js `http` docs page (fetched: nodejs.org is
    reachable), the shipped READMEs of `router` and `body-parser` (named by package and
    version), Express's `History.md` (GitHub), and `https://expressjs.com/` pages **named
    as not fetched** (migrating-5, routing, using-middleware, error-handling). Answer
    key: quiz answers with explanations, six full solutions (each run, saved), interview
    notes. **Obligations paid** list (below). The key's prose is capped at 1,450 words.

## Terms

**Owned by this chapter** (Part plan section 3.1; each is added to course/glossary.md
by the section named, sorted, with "(Express sense)" where the general idea belongs to
an earlier Part):

| Term | Section |
| --- | --- |
| Express; `express()` application | 5.1.2 |
| request listener (an app is `(req, res)`); `app.listen` versus `http.createServer(app)` | 5.1.2 |
| settings (`app.set`, `app.get`, `app.enable`, `app.disable`): `trust proxy`, `etag`, `x-powered-by`, `query parser`, `env` | 5.1.2 |
| `req` and `res` (Express sense); `res.json`, `res.status`, `res.send`, `req.params`, `req.query`, `req.get` | 5.1.3 |
| `res.locals`; `app.locals` | 5.1.3 |
| middleware (Express sense); middleware stack; `next()`, `next(err)`, `next("route")`, `next("router")`; mount path; order | 5.1.4 |
| router (`express.Router`); route; route parameter; `router.param`; `app.route`; route order; router options `strict`, `caseSensitive`, `mergeParams` | 5.1.5 |
| path syntax (Express 5); splat parameter | 5.1.6 |
| built-in middleware (`express.json`, `urlencoded`, `text`, `raw`, `static`; `limit`, `type`, `strict`); `req.body` absent without a parser | 5.1.7 |
| the Express request lifecycle; `res.headersSent`; async handlers in Express 5 | 5.1.8 |
| Express 4 versus 5 | 5.1.9 |
| `Layer`/`Route` internals of the `router` package; route table (`listRoutes()`) | 5.1.10 |
| shared behaviour suite (`describeOrderApi`) | 5.1.11 |
| `createServer` seam | 5.1.12 |

Not owned, **named only** with the owner's section: the default final handler and
error-handling middleware (Chapter 5.2: shown as "Express's default error page"),
`req.query` parser design (5.2: one sentence in 5.1.3), dependency injection (5.3),
Nest middleware (5.5), `trust proxy` as a security setting (Part 08), rate limiting,
CORS and helmet (Chapters 7.11 and 8.4: the only place they appear is one sentence in
5.1.4), `diagnostics_channel` tracing (Section 9.7).

**Used from earlier sections (cross-referenced, not re-defined)**: prototype chain
(1.3.3), callback (1.2.2), promise and unhandled rejection (1.6.3, 1.6.4),
`node:http` server and `IncomingMessage`/`ServerResponse` (4.7.3), request body cap
(4.7.4), server timeouts (4.7.6), keep-alive (4.7.7), `AsyncLocalStorage` (4.6.7),
`withContext` and `bindContext` (4.6.11, 4.7.10), request id at the edge (4.7.11),
NDJSON (3.7.6), `pipeline` (4.4.7), draining (4.11.3), liveness and readiness (4.11.6),
`withProbes` and `drainServer` (4.11.11), `startApp` (4.11.12), health route (3.7.10),
mutant (4.2.15). **Terms avoided before their owner** (Part plan section 4): no
decorator, no `@Injectable`, no container (5.3), no guard or interceptor (5.5), no
`ConfigService` (5.6), no repository pattern (5.7), no `supertest` (named in 5.1.15
at most, "Chapter 10.4"), no CORS or helmet code, no JWT.

## Obligations (forward references to Chapter 5.1 in closed chapters)

From `grep -rnE "Chapters? 5\.[12]|Chapters 5\.1|Part 05|Express" book/01-* book/02-*
book/03-* book/04-*` on 2026-12-29 (5 hits that name Express or 5.1), plus the Part plan
section 3.3. Closed files are **not edited**.

| # | Where | What it promises | Paid in |
| --- | --- | --- | --- |
| O1 | 4.7.03:159 | "a framework (Chapter 5.1) for routing and validation" | 5.1.4 to 5.1.6 (routing), 5.1.11 (router replaces the path switch); validation is **5.2** (the key says so) |
| O2 | 4.7.04:203 | "A framework's body parser (Chapter 5.1) does this for you; not run" | 5.1.7: run: `express.json({ limit })` against the cut copy of `readBody`, the 413 object, the declared-length wait (F16) |
| O3 | 4.7.16:61 | "Chapter 5.1: a router" | 5.1.5 and Lab A |
| O4 | 4.11.16:14 | "Chapters 5.1 and 5.10 put these hooks in a framework" | 5.1.2 (Express has no hooks), 5.1.12 (`http.createServer(options, app)` under `withProbes`, `drainServer`, the coordinator; F10), exercise 6; **5.10 owns Nest's hooks** |
| O5 | 1.7.3:332 | "a request handler (Chapters 5.2 and 5.5)" is the boundary that logs and reports | 5.1.8 names the boundary and forwards to 5.2; 5.1 builds none |
| O6 | Part plan 3.3, Part 04 plan section 10 | "5.1-5.2 own routing, middleware and the request lifecycle; the router replaces the path switch, the contract stays" | Lab A: the shared suite on both; the differences table |
| O7 | 4.6.8, 4.7.10 (context) | a listener runs in its emitter's context: `bindContext` | 5.1.8 `context-chain.mts` (F9 and the abort case), Lab B's access log |
| O8 | 4.7.6 (timeouts), 4.7.7 (keep-alive) | server options belong on the `http.Server` | 5.1.2 and Lab B: `createServer(options, app)` carries the four options |
| O9 | glossary `request id at the edge` (4.7.11) | the id regex and echo | Lab B `request-context.mts` (the regex duplicated: **named**) |
| O10 | Part plan section 1 | the `createServer` seam is the chapter's | Lab B: `start-app.mts` (D2) |

## Lab

Part plan section 6 row 5.1 is followed, with the deviations below. State before the
chapter (inspected 2026-12-29): `acme-orders/` has no HTTP framework; `server/` has 263
tests; `npm test` 569 pass; `npm run typecheck` exits 0. **No lab file exists yet; every
count below is a target, not a result**: the writers write every file afresh, wrap lines
to 90 characters, run, and **report the real count** (a count that cannot be reached is
reported, not padded). Target **+49 tests (about 618)**: 11 + 11 in Lab A for the suite
and 5 router tests; 4 + 4 suite cases and 14 more in Lab B (D22).

The contract kept by every implementation (Part plan section 6): `GET /health` (200
`{"status":"ok"}`); `POST /orders` (201 with `Location`, `{ ref }`; 400 `INVALID_ORDER`);
`GET /orders/:ref` (200, or 404 `NOT_FOUND`); `GET /orders/export` (NDJSON, content-type
`application/x-ndjson`); 405 `METHOD_NOT_ALLOWED` with `Allow`; 404 `NOT_FOUND`;
`x-request-id` echoed if it matches `^[\w.-]{1,64}$`, else generated; `x-tenant-id` read
into the context. Content-type is asserted with `startsWith("application/json")` (Express
adds `; charset=utf-8`).

### Lab A (5.1.11) creates

- `acme-orders/api-contract/store-fixture.mts` (**new, a deviation from the Part plan,
  D26**) — `openTempStore()` returns `{ options: OrderServerOptions, dispose() }`: a
  temp directory, the real file store (`openOrderStore`), `exportLines` over its log with
  `createReadStream`, and `dispose` that closes the store and removes the directory. One
  place for the two implementations' fixture. No test of its own (it is exercised by every
  suite run).
- `acme-orders/api-contract/order-api.suite.mts` — `describeOrderApi(name, start)` with
  `type StartApi = () => Promise<RunningApi>` and `interface RunningApi { url: string;
  close(): Promise<void> }`; each case starts its own instance and closes it in
  `t.after`. Lab A registers **11 cases**: health; `POST` 201 with `Location` and
  `{ ref }`; round trip `POST` then `GET`; 400 `INVALID_ORDER`; 404 `NOT_FOUND` for an
  unknown ref; a ref with `%2F` round-trips; export is NDJSON with every stored order;
  and 405 with the right `Allow` for four requests (`GET /orders` → `POST`, `POST
  /health`, `POST /orders/PO-1`, `POST /orders/export` → `GET`). **Left out of the suite
  and recorded (D21)**: oversize body, bad JSON, empty body, bad `%` escape, a handler
  that throws (all map to the default final handler's HTML under Express until 5.2),
  `HEAD` and `OPTIONS`.
- `acme-orders/server/test/contract.test.mts` — runs the suite against
  `createOrderServer` through `openTempStore` and `listen`: **11 tests**. No `server/src`
  file changes in Lab A.
- `acme-orders/api-express/tsconfig.json` — extends `../tsconfig.json`, `types: ["node"]`,
  `include`: `src/**/*.mts`, `test/**/*.mts`, `bin/**/*.mts`, `../api-contract/**/*.mts`.
- `acme-orders/api-express/src/orders/router.mts` — `ordersRouter(options:
  OrderServerOptions): Router`, built with `express.Router({ strict: true,
  caseSensitive: true })` (D20), **in this order**: `/health`, `/orders/export`,
  `/orders/:ref`, `/orders`; each as `router.route(path).get/post(...).all(notAllowed(
  "GET"))`; `express.json({ limit: bodyLimit })` mounted **on the POST handler only**;
  handlers are plain `async` functions over `OrderStore` that answer directly with
  `res.status(...).json(...)` (400 `INVALID_ORDER` built from `parseSupplierOrder`,
  the 404 `NOT_FOUND`, `res.set("location", ...)` with `encodeURIComponent(ref)`); the
  export is `pipeline(exportLines(), res)` after `res.status(200).type("application/
  x-ndjson")`; **no `try`/`catch`**: Express 5 passes a rejection to `next(err)`.
  `notAllowed(allow)` sets `Allow` and answers 405 `METHOD_NOT_ALLOWED`.
- `acme-orders/api-express/src/app.mts` — `createExpressApp(options): Express`:
  `app.disable("x-powered-by")`, `app.set("etag", false)` (D20: byte-equal headers),
  `app.use(ordersRouter(options))`. Lab B extends it.
- `acme-orders/api-express/test/contract.test.mts` — runs the suite against
  `createExpressApp` on `http.createServer(app)` + `listen`: **11 tests**.
- `acme-orders/api-express/test/orders-router.test.mts` — **5 tests**, the router alone on
  an `express()` with a stub store and a real server on port 0: `/orders/export` is not
  captured by `:ref`; the body over `bodyLimit` is 413 with the default **HTML** error page
  (asserts `content-type` `text/html`: the documented gap, with a comment "Chapter 5.2
  replaces this"); a wrong content-type leaves `req.body` undefined and the route answers
  400 `INVALID_ORDER`; a rejecting `store.put` gives 500 with no wrapper (Express 5);
  `HEAD /orders/PO-1` is 200 (the documented difference).
- Changes `acme-orders/package.json`: `dependencies.express` 5.3.0, `devDependencies.@types/
  express` 5.0.6, `typecheck` gains `&& tsc -p api-express`, the `test` glob becomes
  `{src,web,web-next/test,server,api-express,api-contract}/**/*.test.*`, script
  `dev:express`. `package-lock.json` is ignored by git (said once). `web/` and `web-next/`
  do not change.

Lab A test count: 11 + 11 + 5 = **27**. Needs from earlier: `OrderStore`,
`openOrderStore`, `createOrderServer`, `listen`, `parseSupplierOrder`.

### Lab B (5.1.12) creates or changes

- `api-express/src/middleware/request-context.mts` — `requestContext()`: the same rule as
  `createOrderServer` (`^[\w.-]{1,64}$` copied with a comment naming the duplication,
  `randomUUID()` otherwise; `x-tenant-id` the same way, `"unknown"` default), sets
  `x-request-id` on the response and calls `withContext({ requestId, tenantId }, next)`
  as the **first** layer. **3 tests** (`request-context.test.mts`): the context is visible
  in a later `async` handler after an `await`; and after `express.json()` on a two-packet
  body (F9); an unsafe tenant header becomes `"unknown"`.
- `api-express/src/middleware/access-log.mts` — `accessLog(logger)`: one `info` line
  `access` per request on `res` `close` through `bindContext`, fields `method`, `status`
  (as the baseline) plus `route` (`req.route?.path`, a low-cardinality label), the
  logger child carrying `tenantId`. **3 tests** (`access-log.test.mts`): a line per
  request with the request id from the context; a 404 line; an aborted request still logs
  once (status as Node set it).
- `api-express/src/middleware/not-found.mts` — `notFound`: 404 `NOT_FOUND` JSON; covered
  by suite cases.
- `api-express/src/app.mts` (extended) — order: `requestContext()`, `accessLog(logger)`,
  `ordersRouter(options)`, `notFound`.
- `api-express/src/http-server.mts` — `createExpressServer(options: OrderServerOptions):
  Server` = `http.createServer({ headersTimeout, requestTimeout, keepAliveTimeout,
  connectionsCheckingInterval }, createExpressApp(options))` with the defaults of
  `createOrderServer` (60,000; 300,000; 5,000; 30,000). **3 tests**
  (`express-server.test.mts`): the four options are on the server; `withProbes` answers
  `/livez` and `/readyz` in front of the Express app; an in-flight handler finishes
  during `drainServer` (resolves `forced: false`).
- `server/src/app/start-app.mts` (**the only `server/` source change in Part 05, D2**) —
  `StartOptions` gains `readonly createServer?: (options: OrderServerOptions) => Server |
  Promise<Server>;` (comment: "default createOrderServer; Part 05 passes an Express or
  Nest server"), `import type { OrderServerOptions }` from `../http/http-server.mts`, and
  `const server = await (options.createServer ?? createOrderServer)({...})` (the options
  object is unchanged). **The diff is printed in the section and `git diff --stat` is
  saved.**
- `server/test/start-app-create-server.test.mts` (**new file, D26: the closed
  `start-app.test.mts` stays untouched**) — **3 tests**: the factory receives
  `bodyLimit`, the four timeouts, a `logger`, `store` and `exportLines` taken from the
  configuration; the server it returns is the one `startApp` returns, answers `/livez`
  (probes wrap it) and is drained at shutdown (the `drained` log line); an `async`
  factory is awaited, and a rejecting one makes `startApp` reject (the store stays open:
  said once, as for a `listen` failure today).
- `api-express/bin/serve-express.mts` — `parseArgs` for `--dir` and `--port` (as
  `serve.mts`), `startApp(env, { signals: true, createServer: createExpressServer })`
  with `refuse` for `ConfigError` (exit 2); one process; **`WORKERS` is not read** (named:
  a cluster over Express is 4.9 as taught; D23). **2 tests** (`serve-express.test.mts`,
  spawn pattern of `serve-prod.test.mts`, port from a `freePort()`): the child answers
  `POST` then `GET` on the Express routes and `/livez`; SIGTERM ends it with exit 0 after
  the `drained` line.
- The suite (`order-api.suite.mts`) **grows by four cases**: unknown path 404 `NOT_FOUND`
  JSON; strictness (`GET /orders/`, `GET /ORDERS/PO-1`, `GET /orders/export/` are 404);
  a safe `x-request-id` is echoed; an unsafe or missing one is replaced by a UUID.
  Both implementations run them: **+4 and +4**.
- `acme-orders/README.md` gets one bullet for `api-express/` and `api-contract/`; no other
  doc changes. `GUIDE.md` is not touched.

Lab B test count: 8 (suite) + 3 + 3 + 3 + 3 + 2 = **22**. Lab total **49**. **Ports**:
the demo uses 3701 (the Express server); 3702 and 3703 are reserved (checked with `curl`
on 2026-12-29: `000`); every test uses port 0.

### Deviations from the Part plan (recorded in decisions.md)

- **D22** (test target): +49 (about 618) instead of +32 (about 601): the suite runs
  against two implementations and the seam has its own test file.
- **D26** (files): `api-contract/store-fixture.mts` and
  `server/test/start-app-create-server.test.mts` are new; the Part plan named the suite
  and `contract.test.mts` only and allowed "`start-app.test.mts` or a new test".
- **D20/D21**: router options `strict`/`caseSensitive`, `x-powered-by` and `etag` off,
  the suite's exclusions.
- **D23**: `serve-express.mts` runs one process.

## Mutant-probe plans

The 4.10 and 4.11 lessons are binding (4.11: mutants generated by operator class from the
source, every candidate run or listed as skipped with a reason, every survivor listed with
file, line, operator and a one-line reason, no "expected few" before the run, each mutant
runs only its module's test files serially under `timeout 60`, a hang is counted
separately, scripts run twice in a scratch copy with identical verdicts and end with the
`git diff` check and a leftover listing). **Plan: about 110 mutants across the two labs
(90 to 130) and about 50 for the exercises**; "mutant" is cross-referenced to 4.2.15.

- **Lab A** (`examples/5.1/probe-lab-a-mutants.sh`, about **55**): `router.mts` (the route
  order swapped so `:ref` precedes `export`; `strict` or `caseSensitive` flipped; each
  status 201/400/404/405 ±; each `Allow` value; `.all` removed on one route; `location`
  header name or encoding dropped; `express.json` mounted globally or with the `limit`
  dropped; `return` removed after an answer; the content-type of the export), `app.mts`
  (the router not mounted; `x-powered-by` left on; `etag` left on), the suite's own checks
  (each assertion detected by mutating the **baseline** copy in `server/src` in a scratch
  copy: 405 `Allow` values, `Location`, the 201 status), `store-fixture.mts` (dispose
  skipped). Forecast survivor classes (not a claim): the `x-powered-by` and `etag`
  switches if no test reads those headers (**then add an assertion**), message wording.
- **Lab B** (`examples/5.1/probe-lab-b-mutants.sh`, about **55**): `request-context.mts`
  (regex bounds ±1, the default id, the `"unknown"` tenant, `withContext` replaced by
  calling `next` directly, the response header name), `access-log.mts` (the listener not
  bound, the field names, the level), `not-found.mts`, `http-server.mts` (each of the four
  defaults ±, an option not passed, `createServer` called without the app), `start-app.mts`
  (the `createServer` default swapped, the `await` removed, the options not forwarded),
  `serve-express.mts` (exit codes, `signals` false). A spawn mutant runs only
  `serve-express.test.mts`.
- **Exercises** (`probe-exercise-mutants.sh`, about **50**): the six solutions mutated;
  **at least 90% killed**, survivors listed.
- Every script runs in a copy and ends with `git diff --stat` empty and a leftover listing.

## Notes for section writers

Lessons from reviews/chapter-4.1.md to 4.11.md apply, plus:

- **Re-run before you print.** The plan's probe outputs are leads: run each example into
  `examples/5.1/`, print what the run printed, and if a fact does not reproduce record the
  run and say so in decisions.md. A claim the plan does not list in
  "Verified facts" is probed first, and the claim follows the run.
- **State a cause as fact only when a saved run or a quoted source line shows it.** The
  finalhandler wait (F16) is an inference **from source lines plus a run**: say "the
  source shows `onFinished(req, write)`", not "because"; "Express 5 reads
  `ret.then(...)`" is a quoted line.
- **No unmeasured claims**: no "Express is fast" or "middleware is cheap"; 5.10 measures.
- **No guide page quoted.** Every claim that rests on an Express guide page is "recalled,
  verify at `https://expressjs.com/en/guide/...`", never presented as read.
- Express handlers are `async` functions with typed parameters from `@types/express`
  (`import type { Request, Response, NextFunction } from "express"`); no `any`; `req.body`
  is read as `unknown` and parsed (Section 1.12.7).
- Lab code imports the core only through `"acme-orders"` (`parseSupplierOrder`,
  `SupplierOrder`); imports from `server/` are relative; tests import `../src/...`.
- Every code block carries a `// file:` line and is byte-identical to the file; every
  `$ command` block equals its saved output; `check-blocks.mjs` passes; tests print no
  durations; Linux-only `/proc` reads are not needed in this chapter.
- Express 4.22.3 is installed only in a `mktemp -d` and removed; no example imports it
  from the repository's `node_modules`.
- Glossary: update course/glossary.md in each section's session, sorted; "(Express
  sense)" on `middleware`, `router`, `req and res`. The first section writer adds the two
  versions.md rows; no other writer edits versions.md.
- `check-refs`: forward references to Chapters 5.2, 5.3, 5.5, 5.10, 7.11, 8.4 and
  Sections 9.7 are expected ("Chapter"/"Section"); 5.1.1 to 5.1.16 resolve; the closed
  chapters' pointers in the obligations table are paid by the sections named.
- Wrap prose at 88 columns; code lines at most 90 characters; at most 25% bullets and
  tables per teaching section; the cheat sheet is a code block.
- Word counts include headings; ceilings are +8%; the chapter hard cap is 7,000.
- The site (`site/`): after 5.1.01 (the first file under `book/05-express-nestjs/`) the
  writer runs `site`'s `npm test` once to confirm the Part 05 folder renders (the folder
  holds only `.gitkeep` today); a failure is reported, not fixed here.

## Facts to re-run (leads, not facts)

| # | Lead | Section | How to re-run |
| --- | --- | --- | --- |
| R1 | F1 settings table | 5.1.2 | `settings.mts` prints `app.get(name)` for each; the table in the section equals the saved output |
| R2 | F1, F10 `createServer(options, app)` keeps options; `withProbes` and `drainServer` need no change | 5.1.2, 5.1.12 | `listener.mts`; Lab B's `express-server.test.mts` |
| R3 | F7 `res.send(404)` is status 200 with body `404`; `req.query` getter | 5.1.3 | `send-types.mts`, `req-res.mts` |
| R4 | F3 `next("route")`, `next("router")`, mount `req.url` and `baseUrl` | 5.1.4 | `middleware-trail.mts` |
| R5 | F2, F7, F8, F12, F17 router behaviour, `strict`/`caseSensitive`, HEAD/OPTIONS | 5.1.5 | `router-routes.mts`, `route-order.mts`, `methods.mts`, `strictness.mts` |
| R6 | F5 the register/throw table and exact error texts | 5.1.6 | `paths.mts` |
| R7 | F6, F16 parser table; oversize; declared-length wait | 5.1.7 | `body.mts`, `body-limit.mts` (raw socket; bounded); the quoted `finalhandler` lines |
| R8 | F4, F8, F9 async, events, abort context | 5.1.8 | `async-handlers.mts`, `lifecycle.mts`, `abort.mts`, `context-chain.mts` |
| R9 | F11 Express 4 against 5 | 5.1.9 | `probe-v4v5.sh` (temp install of 4.22.3, `npm` reachable; "not run" if not) |
| R10 | F14 `listRoutes()`, layer names | 5.1.10 | `route-table.mts`, `layer-peek.mts` |
| R11 | F13 `NODE_ENV` and the stack in the page | 5.1.13 | one run each with and without `NODE_ENV=production` |
| R12 | F15 types | 5.1.6 | `tsc` output saved; the file runs with `node` |
| R13 | F18 baseline 569/263 and the lab counts | 5.1.11, 5.1.12 | `npm test`; `node --test server/test/` |

## Risks

- **Version floor of `router`** (`listRoutes`, tracing channel): `express` 5.3.0 allows
  `router ^2.2.0` and lockfiles are ignored. Mitigation: the `typeof` guard, the version
  box, the clinic line "if `listRoutes` is undefined, update".
- **The suite hides differences.** The suite is the contract; anything it does not assert
  (HEAD, OPTIONS, charset, bodies of bad input) is listed in the Lab A differences table so
  the reader sees what "alike" means. 5.2 extends the suite when the error middleware
  exists.
- **Express 4 install needs the registry.** If `npm` cannot reach it, 5.1.9 says "not run"
  for the 4 column and cites the saved plan-probe output (kept in `examples/5.1/` as
  `v4v5-express4-output.txt` by the writer from a real run, or omitted if none).
- **Timing.** The hang demo and the declared-length demo wait for a timeout: bounded by
  small `requestTimeout` and `connectionsCheckingInterval` values set on the example's
  own server; no assertion on wall-clock beyond "no status line before the socket is cut".
- **The seam test and `startApp`.** `startApp` has no cleanup if a later step fails (a
  rejecting factory leaves the store open). Said once; not fixed here (Part 04 closed).
- **Types.** `@types/express` 5.0.6 types `req.body` as `any` and `req.query` as a union;
  the chapter reads both as `unknown` and says why; typed generics are 5.2.
- **Word budget.** Nine core sections at 320-400 words each each carry a table or a run;
  the 4.x chapters ran over: the key's hard stop is 1,450 and the trim order is above.

## Decisions taken in this plan (also in course/decisions.md)

- **D18** Generated sections (templates, `build-section.mjs`, `build-key.mjs`,
  `check-blocks.mjs`, `samples.mjs`) continue for all of Part 05 unless a chapter plan
  says otherwise; 5.1.01's writer copies them from `examples/4.11/` and extends the
  CLAUDE.md and style-guide sentence from "4.7-4.11" to "4.7-5.x".
- **D19** 16 files, 5,920 planned prose words (Part plan budget 6,500; 580 under on
  purpose to leave 1,080 for the fix pass under the 7,000 cap).
- **D20** The lab router uses `strict: true, caseSensitive: true`; the app disables
  `x-powered-by` and `etag`; the suite asserts `content-type` with `startsWith`.
- **D21** The suite excludes oversize, bad JSON, empty body, bad `%` escape, a throwing
  handler, `HEAD` and `OPTIONS` until 5.2's error middleware; Lab A prints the differences
  table.
- **D22** Test target +49 (about 618).
- **D23** `serve-express.mts` is a one-process entry (no `WORKERS`).
- **D24** Names: `createExpressApp(options)` returns the app, `createExpressServer(options)`
  returns the `http.Server` and is the seam's value.
- **D25** `express` 5.3.0 and `@types/express` 5.0.6 go into the root `package.json`
  devDependencies at 5.1.02 (examples) and into `acme-orders/package.json` at Lab A.
- **D26** New files beyond the Part plan: `api-contract/store-fixture.mts`,
  `server/test/start-app-create-server.test.mts`.
- **D27** `router.listRoutes()` (documented) is the taught way to print a route table;
  `Layer` internals are read, flagged internal, and never depended on. The
  `diagnostics_channel` tracing is named once and forwarded to Section 9.7.

## Consequences

- **For 5.2**: the app has no error middleware; Lab A's differences table is its work
  list (413 and bad JSON as JSON, `BAD_URL`, 500 `INTERNAL` with no message, the
  declared-length wait, headers already sent), and the suite grows by those cases; 5.2
  reuses `mapError` and `STATUS_BY_CODE` from `server/src/http/error-handler.mts`.
- **For 5.3 and 5.10**: Nest is hosted through the same `createServer` seam; 5.10 compares
  `app.close()` with the coordinator that this chapter showed working under Express
  unchanged.
- **For Part 06 and 07**: `ordersRouter(options)` takes an `OrderStore`; 5.2's
  restructuring and 5.7's repository port replace it without changing the suite.
- **For Part 08**: `trust proxy`, `NODE_ENV` and a body `limit` are named as security
  settings and handed over.
