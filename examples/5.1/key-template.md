@@generated@@
## 5.1.16 Summary, cheat sheet, further reading and answer key

Express is a request listener (5.1.2) whose `req` and `res` add helpers (5.1.3). A
request walks a list of layers steered by `next` (5.1.4); routers match in registration
order (5.1.5) under Express 5 path syntax (5.1.6). Parsers are layers (5.1.7). A
rejected promise reaches `next(err)`; a late error cannot become a 500 (5.1.8). Express
5 ended silent Express 4 behaviour (5.1.9); `listRoutes()` prints the table (5.1.10).
Lab A (5.1.11) put the Part 04 API behind a router and one shared suite; Lab B (5.1.12)
made a server that Part 04's drain stops.

The through-line: a listener, a list, a contract. 5.2 adds validation and error
middleware from Lab A's differences table; 5.3 hosts Nest through the same seam; 5.10
compares Nest's hooks with the coordinator; 9.7 shows what a dashboard sees; Part 08
owns `trust proxy` and `NODE_ENV`.

```text
Listener   app(req, res, next); app.listen returns the http.Server; app.close: undefined
Settings   x-powered-by on, etag "weak", query parser "simple", trust proxy false
next       next() | next("route") | next("router") | next(err) | no call: hangs
Hang       a layer that neither answers nor calls next: 0 bytes after 1500 ms
Mount      use("/m") strips the prefix (req.url /x, baseUrl /m); get matches whole
Order      gate or parser last: 401 becomes 200, bodyType object becomes undefined
Routes     /orders/:ref before /orders/export answers byRef; HEAD rides on GET
Path       /files/*splat -> {"splat":["a","b"]}; /orders{/:ref}; no *, ?, (\d+)
Body       none: undefined; wrong type: undefined (4: {}); empty JSON: {}; strict: 400
Async      5: rejected promise -> next(err) -> 500; 4.22.3: no answer in 1000 ms
Late       error after res.json: ERR_HTTP_HEADERS_SENT, client keeps its 200
4 to 5     send(201, "x") 200 (4: 201); status("201") throws; query "simple" (4: extended)
Table      listRoutes(): one row per path, GET,*,HEAD; depend on it, not on Layer
Env        NODE_ENV production hides message and stack; unset leaks both
Stop       withProbes + drainServer on http.createServer(app): 201, exit 0
Tests      Lab A: 569 to 596; Lab B: 620; Part 04 server and Express, one suite
```

### Checklist

- Register gates and parsers before the routes that need them.
- Answer or call `next` in every handler.
- Write Express 5 paths: `*splat`, `{/:ref}`; `status(201)` first.
- Read `req.body` as `unknown`; mount the matching parser.
- Print `listRoutes()`, never `Layer`; stop the `http.Server` with the Part 04 drain.

### Further reading

Fetched on 2026-12-29 (status 200): the Node.js
[http](https://nodejs.org/api/http.html) page, Express's
[History.md](https://raw.githubusercontent.com/expressjs/express/master/History.md),
and the READMEs of
[router](https://raw.githubusercontent.com/pillarjs/router/master/README.md) and
[body-parser](https://raw.githubusercontent.com/expressjs/body-parser/master/README.md)
(the chapter read the shipped copies, 2.3.0 and 2.4.0). Recalled, verify at the
official docs: the Express guides on routing, using middleware, error handling and
migrating to 5; the Nest documentation.

### What we did not verify

The end of the declared-length wait by `requestTimeout`; `diagnostics_channel`
tracing; a throw in a callback API; Express 4's support window; real proxies.

### Quiz answers

The quiz output, saved twice, identical (`quiz.mts`, 5.1.15):

@@text examples/5.1/quiz/quiz-output.txt@@

**1.** `a /m/x | b /x | c /m/x`: `use("/m")` strips the mount path (5.1.4).

**2.** `/files/*rest` and `/ref{/:id}`; a bare `*` and a `?` throw (5.1.6).

**3.** An array of segments (Express 4 gave one string: recalled, verify at the
Express migration guide) (5.1.6).

**4.** Status 200, body `201`; Express 4 sent 201 (5.1.9).

**5.** `undefined`; 4 gave `{}` (5.1.7).

**6.** `next route`: `next("route")` leaves this route's handlers (5.1.4).

**7.** One row per path, `HEAD` added after the declared methods, in order (5.1.10).

**8.** `HEAD 200`, 0 body bytes (5.1.5).

**9.** `next(err)` skipped `m2`; `e1` answered 500 (5.1.4, 5.1.8).

@@evidence@@
examples/5.1/paths-output.txt :: ^throws|files/a/b
examples/5.1/v4v5-compare-output.txt :: ^(res.send\(201|json, text/plain)
examples/5.1/middleware-trail-output.txt :: B2 next|C answers
examples/5.1/route-table-output.txt :: ^GET
examples/5.1/methods-output.txt :: ^HEAD /only-get
@@end@@

### Exercise solutions

`bash examples/5.1/exercises/run-all.sh` printed these lines for the solutions (saved
twice, identical; mutants: 193 run, 132 killed, 17 hung, 44 survived, 5.1.14):

**1. `trail`** (5.1.4).

@@code ts examples/5.1/solutions/ex-trail/trail.mts@@

@@slice examples/5.1/exercises-output.txt trail@@

**2. `requireJson`** (5.1.7).

@@code ts examples/5.1/solutions/ex-json/require-json.mts@@

@@slice examples/5.1/exercises-output.txt json@@

**3. `filesRouter`** (5.1.6, 5.1.9).

@@code ts examples/5.1/solutions/ex-port/files-router.mts@@

@@slice examples/5.1/exercises-output.txt port@@

**4. `routeTable`** (5.1.10).

@@code ts examples/5.1/solutions/ex-table/route-table.mts@@

@@slice examples/5.1/exercises-output.txt table@@

**5. `timing`** (5.1.8).

@@code ts examples/5.1/solutions/ex-timing/timing.mts@@

@@slice examples/5.1/exercises-output.txt timing@@

**6. `provesDrain`** (5.1.12).

@@code ts examples/5.1/solutions/ex-drain/drain-test.mts@@

@@slice examples/5.1/exercises-output.txt drain@@

### Interview notes

**1. What is Express?** A function `app(req, res, next)` that is also a Node.js request
listener: it passes `req` and `res` through a list of layers (5.1.2). The run printed
`typeof app` `function`, `app.length` 3 and one request listener on the server.
Follow-up, what `listen` returns: the `http.Server`, so timeouts and `close` belong to
it; `app.close` is `undefined`. Trade-off: a thin layer leaves parsing, validation and
structure to you, which 5.2 adds. Failure mode: calling `app.close()` to stop the
server, a `TypeError`, when the server from `listen` is what closes. That server is a
plain `http.Server`, so Part 04's drain fits it (5.1.12).

**2. What does `next` do?** It hands the request to the next layer (5.1.4).
`next("route")` skips the rest of this route's handlers, `next("router")` leaves the
router, `next(err)` jumps to the error handlers. Follow-up: the run printed
`B2 next('route')`, then `C answers`; in the `/m/y` run `R-get next('router')` left the
router and the fallback `M` answered. `next(err)` skips every ordinary layer (quiz 9).
Trade-off: explicit control flow, easy to get wrong. Failure mode: a handler that
neither answers nor calls `next` hangs: the client timed out at 300 ms, and a server run
showed 0 bytes after 1500 ms (5.1.8, 5.1.13).

**3. Why does order matter?** Layers run in registration order (5.1.4). A gate last let
`GET /admin` through with 200, first gave 401; a parser last left `bodyType`
`undefined`, first `object`: the same layers, registered in the other order, changed
both answers. Follow-up, a gate after the route: it never runs for it. Routes too:
`/orders/:ref` before `/orders/export` answered `byRef` for both; with the literal route
first, `exportAll` answered (5.1.5, 5.1.13). Trade-off: order is simple but implicit, so
print the route table (5.1.10). Failure mode: a `use` handler that answers hides every
route after it, and no error is raised.

**4. A rejected promise, Express 4 against 5.** Express 5 calls `next(error)`: `/async`
answered 500 (5.1.8). Express 4.22.3 logged `unhandledRejection` and the client got no
answer in 1000 ms (5.1.9). Follow-up, a sync throw: 500 in both; a rejection with no
value printed `unhandledRejection: undefined` in 4 and a 500 in 5, `Rejected promise`.
Trade-off: 5 removes the wrapper, but an error after `res.json` cannot become a 500: the
run threw `ERR_HTTP_HEADERS_SENT`, and a late error closed the socket under the client.
Failure mode: keeping the Express 4 wrapper around every handler, which Express 5 no
longer needs; exercise 3 removes it.

**5. Why did `/files/*` start throwing?** Express 5 moved to a new path syntax: a bare
`*` and a `?` suffix throw at registration, `Missing parameter name at index 8` (5.1.6,
5.1.9). The `?` suffix printed `Unexpected ? at index 12`. Express 4.22.3 registered
both strings without complaint (5.1.9), so the error comes at start-up, not per request.
Fix: `/files/*splat`, an array in `req.params`; `/files{/*splat}` when `/files` must
match too; `/orders{/:ref}` for an optional part. Follow-up: a regex group such as
`(\d+)` throws too. Trade-off: failing at start-up beats a silent wrong match. Failure
mode: upgrading and keeping the old string, found only when the server boots.

**6. Why is `req.body` `undefined`?** No parser ran, or its type did not match: with
none, and with `text/plain` under `express.json()`, the run printed `undefined`; Express
4 gave `{}` (5.1.7). Follow-up, which parser: `express.json()` for JSON, `urlencoded`,
`text` or `raw`, registered before the route. Trade-off: `strict` (default true)
rejected a top-level string with 400; `strict: false` accepted it. An empty body of a
matching type printed `{}`, so test for `undefined` first, and `urlencoded` kept `b[c]`
as a flat key by default; `text` gave a string, `raw` a `Buffer`. Failure mode: trusting
`req.body` as typed; read it as `unknown` and check it (5.2).

**7. `app.use` against `app.get`.** `use(path, fn)` matches a prefix and any method, and
strips the mount path: the layer saw `/x` where the route saw `/m/x` (5.1.4, quiz 1).
`get` matches the whole path and one method, plus `HEAD`. Follow-up: `req.url` is
relative to the mount, `req.originalUrl` whole, `req.baseUrl` the prefix. With no path,
`use` ran for every request (layer `a`, quiz 1). Run: `GET /m/y?q=1` reached the
`use("/m")` fallback as `/y?q=1`, with `base=/m`. Trade-off: a mounted router works
under any prefix, but its routes cannot see that prefix in `req.url`. Failure mode: a
`use` that answers early hides its routes (5.1.5).

**8. What do `trust proxy` and `NODE_ENV` change?** `trust proxy` (default `false`)
decides whether `req.ip` believes `X-Forwarded-For`; once enabled, the run's `ip` became
`9.9.9.9` (5.1.2). `NODE_ENV` sets `env`: `production` hid the message and the stack of
a 500, unset showed both (5.1.13). Two more defaults moved in the run: `x-powered-by`
and `etag`; `query parser` is `"simple"`, so `b[c]` stayed flat. Follow-up, why security
settings: they change what the app trusts and discloses (Part 08). Neither is a feature
flag; both are trust decisions. Trade-off: convenience in development against exposure.
Failure mode: `trust proxy: true` facing the internet, or `NODE_ENV` unset in
production.

**9. How do you stop an Express server gracefully?** Express has no hook; the
`http.Server` that `listen` returns does (5.1.12). Reuse Part 04: `withProbes` and
`drainServer` on `http.createServer(app)`: not ready, drain, stop: the code Part 04
shipped. A slow upload in flight answered 201, the log read `drained` with `forced`
false and 0 sockets open at the deadline, and the exit code was 0. Follow-up, who
drains: the server wrapper, which closes idle sockets and waits. Trade-off: a grace
period against a stuck request, so force at a deadline (4.11.3). Failure mode:
`process.exit` in the signal handler, which cuts the upload.

**10. How do you read a route table?** `router.listRoutes()`, documented in the `router`
README, gave `{ path, methods, router }` per path, not per method; nested mounts printed
as `mount` rows and a route with an `.all` as `GET,*,HEAD` (5.1.10). Follow-up, what not
to depend on: `Layer` and `stack`; the README calls them internal, and the typings still
declare Express 4's `regexp`, `undefined` at run time. Trade-off: a printed table is a
quick check, not a contract. In the clinic run the table listed `/orders/:ref` before
`/orders/export`: the cause of the wrong answer. Failure mode: reading the table out of
order (5.1.13).
