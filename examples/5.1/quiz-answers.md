<!-- file: examples/5.1/quiz-answers.md
Notes for the writer of 5.1.16 (not in the book). Quiz answers are lines of the saved
file examples/5.1/quiz/quiz-output.txt (run twice, identical); build the key from saved
files only, no new run. Section 5.1.15 prints the questions and quiz.mts only. Quiz
numbers match the `N` prefix of each output line. -->

## Quiz answers (sections in brackets)

1. Output line `1`: `a /m/x | b /x | c /m/x`. Three layers run, in registration
   order. `app.use("/m", ...)` strips the mount path, so `b` sees `/x`; `app.get`
   matches the full path, so `c` sees `/m/x`; `a` has no mount path. (5.1.4)
2. Line `2`: `/files/*` no, `/files/*rest` yes, `/ref/:id?` no, `/ref{/:id}` yes. Express 5
   throws at registration for a bare `*` and a `?` suffix; a wildcard needs a name and an
   optional part goes in braces. paths-output.txt gives the messages. (5.1.6)
3. Line `3`: `{"splat":["a","b"]}`. A named wildcard is an array of segments, not the
   string `a/b` that Express 4 gave. paths-output.txt (`/files/a/b`). (5.1.6)
4. Line `4`: `200 201`. Express 5 reads `201` as the body and sends status 200; Express 4
   sent 201 with body `x` (v4v5-compare-output.txt). Fix: `res.status(201).send("x")`.
   (5.1.9)
5. Line `5`: `{"body":"undefined"}`. A body whose type the parser does not match is not
   read, so `req.body` is `undefined` in 5 (4 gave `{}`; body-output.txt rows
   `json, text/plain`, v4v5-compare-output.txt). (5.1.7)
6. Line `6`: `next route`. `next("route")` leaves the rest of this route's handlers
   and continues with the next matching route (middleware-trail-output.txt: `B2
   next('route')` then `C answers`). `next("router")` leaves the whole router instead.
   (5.1.4)
7. Line `7`: `GET,POST,HEAD /a | GET,HEAD /b`. One row per path; `HEAD` is added with
   `GET`; method order as printed (not alphabetical). Uses `listRoutes()` from `router`
   2.3.0 (route-table-output.txt). (5.1.10)
8. Line `8`: `HEAD 200, body bytes 0`. Express answers `HEAD` on a `get` route and drops
   the body (methods-output.txt: `HEAD /only-get -> 200`; lab-a-differences-output.txt
   shows the Part 04 server answered 405). (5.1.5)
9. Line `9`: `500 a /e | m1 | e1 boom`. `next(err)` skips `m2` and every ordinary layer; the
   first four-argument handler runs (`e1`) and answers 500. The leading `a /e` is the
   note layer, which ran before the route. (5.1.4, 5.1.8)

## Interview questions (each note: 100-120 words, follow-up, trade-off, failure mode)

1. Express is a function `(req, res, next)` that is also a request listener: it
   hands the Node.js `req`/`res` to a list of layers. `typeof app` function, `app.length`
   3; `app.listen` returns the `http.Server` (listener-output.txt, 5.1.2). Follow-up:
   `listen` returns the server, so timeouts and `close` belong to it, not to `app`
   (`app.close` undefined). Trade-off: a thin layer, you choose parsing, validation,
   structure. Failure: calling `app.close()`.
2. `next()` hands the request to the next layer; `next("route")` skips the rest of this
   route's handlers; `next("router")` leaves the router; `next(err)` skips to the error
   handlers (middleware-trail-output.txt, 5.1.4). Trade-off: explicit control flow
   against easy mistakes. Failure: a handler that neither answers nor calls `next`
   hangs (clinic-stack-output.txt `forgot`, TimeoutError after 300 ms; hang-output.txt
   for the server timeout, 5.1.13, 5.1.8).
3. Layers run in registration order, so a gate or parser must come first
   (order-matters-output.txt: gate last gives 200 `{"secret":"totals"}`, first gives
   401; `bodyType` `undefined` against `object`). Follow-up: a gate after the route
   never runs for it. Route order also matters: `/orders/:ref` before `/orders/export`
   answers `byRef` (route-order-output.txt, 5.1.5). Trade-off: order is simple but
   implicit; verify with the route table (5.1.10).
4. Express 5 calls `next(error)` when the handler's promise rejects (async-handlers-
   output.txt: 500 for `async boom`); Express 4 left the client waiting and logged an
   `unhandledRejection` (async-handlers-v4-output.txt: `no answer in 1000 ms`).
   Follow-up: a sync throw is caught in both (500). Trade-off: 5 removes the wrapper but
   an error after `res.json` cannot become a 500 (headers-sent-output.txt:
   `ERR_HTTP_HEADERS_SENT`, client sees the socket close). Failure: keeping a 4 wrapper.
   (5.1.8, 5.1.9)
5. Express 5 moved to a new path syntax: a bare `*` and a `?` suffix throw at
   registration (paths-output.txt: `Missing parameter name at index 8`; v4v5-compare-
   output.txt). Fix: `/files/*splat` (an array in `req.params`) and `/files{/*splat}`
   when `/files` itself must match; `/orders{/:ref}` for an optional parameter.
   Follow-up: the regex group `(\d+)` also throws. Trade-off: loud at start-up beats
   a silent wrong match. Failure: upgrading and keeping the old string (5.1.6, 5.1.9).
6. No parser ran for the body, or the content type did not match: `req.body` is
   `undefined` in 5 (body-output.txt: `no parser` and `json, text/plain` give
   `undefined`; Express 4 gave `{}`). Follow-up: `express.json()` for JSON,
   `urlencoded` for forms, `text`, `raw`; register it before the route
   (order-matters-output.txt). Trade-off: strict top-level parsing (`strict: false`
   allows a bare string) against leniency. Failure: trusting `req.body` types; read it as
   `unknown` and check (5.1.7, Chapter 5.2).
7. `app.use(path, fn)` matches a prefix, any method, strips the mount path from
   `req.url` (`b /x`, `req.baseUrl` keeps it); `app.get` matches the whole path and one
   method (and HEAD) (middleware-trail-output.txt, quiz line 1). Follow-up: `req.url`
   is relative, `req.originalUrl` is whole. Trade-off: mounting a router reuses it under
   any prefix. Failure: a `use` handler that answers hides the routes after it
   (5.1.4, 5.1.5).
8. `trust proxy` (default `false`, settings-output.txt) decides whether `req.ip` and
   `req.protocol` believe `X-Forwarded-*`; `true` lets a client forge them. `NODE_ENV`
   sets `env`: `production` hides the message and stack in the default error page
   (clinic-env-output.txt). Follow-up: they change what the app trusts and discloses.
   Trade-off: convenience in development against exposure. Failure: `trust proxy: true`
   facing the internet; NODE_ENV unset in production (5.1.2, 5.1.13, Part 08).
9. Express has no shutdown hook; the `http.Server` from `listen` does. Reuse Part 04's
   `withProbes` and `drainServer` on `http.createServer(app)`: not ready, drain, stop;
   a slow upload in flight answers 201 and the exit code is 0 (lab-b-demo-output.txt).
   Follow-up: the drain closes idle sockets and waits; force after a deadline.
   Trade-off: a grace period against a stuck request. Failure: calling
   `process.exit` in the handler (5.1.12, 4.11.3).
10. `router.listRoutes()` (documented in the `router` README, 2.3.0) lists `{ path,
    methods, router }` and `walk` recurses mounts (route-table-output.txt: `GET,*,HEAD
    /v1/orders/export`). Follow-up: do not depend on `Layer` or `stack`; the README
    calls it internal and the typings still declare Express 4 fields (layer-peek-
    output.txt: `regexp undefined`). Trade-off: a printed table is a quick check, not a
    contract. Failure: a table read out of order (clinic-stack-output.txt). (5.1.10)
