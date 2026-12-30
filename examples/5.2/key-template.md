@@generated@@
## 5.2.16 Summary, cheat sheet, further reading and answer key

An error layer has four parameters and goes last (5.2.2). Five paths skip it: the final
handler, a late answer, a throw in a callback, a body that never arrives, a client that
left (5.2.3). The query string is text, and a repeated key an array (5.2.4); a schema at
the edge checks it, a type argument does not (5.2.5). Layers and one `createApp(deps)`
(5.2.6, 5.2.7) mount under `/v1` (5.2.8), are tested with and without a server (5.2.9),
and leave one rule to you: validate every route (5.2.10). Lab A (5.2.11) took `npm test`
from 620 to 656; Lab B (5.2.12) to 669.

The through-line: every failure has a path, every input a schema, every part one owner.
5.3 hosts this app in Nest; 7.3 owns versioning policy; Part 08 audits `qs` and
`NODE_ENV`.

```text
Handler  (err, req, res, next): fn.length 4, mounted after the routes and the 404
Throw    5: throw, next(err), rejection reach it; throw null, next(null): 404
Final    finalhandler keeps err.status 400-599 only (200 -> 500); stack unless production
Sent     status line out: log, res.destroy(); answering again: ERR_HTTP_HEADERS_SENT
Callback throw in a timer: client 200, then uncaughtException, exit 1
Wait     declared length over the limit: a layer answers 413 at once; chunked still waits
Query    simple (default) flat; extended nests; ?a=1&a=2 is string[]; false: {}
Number   z.coerce.number(): 0x10 16, 1e2 100; regex, transform, pipe: digits only
Validate params, query, body in order; first failure 400; parsed values on req
Types    Request<P, Res, Body, Query> is a claim: "2" became "21"; only validate checks
Assign   req.query is a getter: assignment throws; Object.defineProperty replaces it
Layers   route, controller, service, repository; only the controller names req and res
Root     createApp(deps) builds the parts; two apps, two stores; "v1" raises RangeError
Mount    use("v1") 404, no error; case sensitive routing reached it; strict did not
Tests    stubs for validate, error layer, service; one port-0 server proves the wiring
Net      sweep listRoutes(), post garbage: flags the route without validate
Labs     A: 620 to 656 tests, 217 mutants, 20 alive; B: to 669, 166 mutants, 6 alive
```

### Checklist

- Four parameters, mounted last; the 404 before it; a 5xx answers a code, no message.
- `headersSent`: `next(err)`, never a second answer.
- Parse the query with a schema; no `+req.query.x`.
- One `validate` per route; run the sweep in the suite.
- Pass the store in; mount at `"/v1"`; add a stub and a server test.

### Further reading

Fetched on 2026-12-30 (status 200, `examples/5.2/probe-reading.sh`): the Node.js
[http](https://nodejs.org/api/http.html) and
[test runner](https://nodejs.org/api/test.html) pages, Express's
[History.md](https://raw.githubusercontent.com/expressjs/express/master/History.md), the
READMEs of
[router](https://raw.githubusercontent.com/pillarjs/router/master/README.md),
[finalhandler](https://raw.githubusercontent.com/pillarjs/finalhandler/master/README.md)
and [qs](https://raw.githubusercontent.com/ljharb/qs/main/README.md), and
[zod.dev](https://zod.dev/). Recalled, verify at expressjs.com: the error-handling
guide; at docs.nestjs.com: the documentation.

### What we did not verify

`supertest`; sub-apps; a chunked body over the limit; a per-router error layer.

### Quiz answers

The quiz output, saved twice, identical (`quiz.mts`, 5.2.15):

@@text examples/5.2/quiz/quiz-output.txt@@

**1.** Only `fn.length` 4 is an error handler (5.2.2).

**2.** The final handler keeps a status only from 400 to 599 (5.2.3).

**3.** A falsy error means no error: a 404 (5.2.2).

**4.** A repeated key is `string[]`, one value a `string` (5.2.4).

**5.** `z.coerce.number()` accepts `0x10` (5.2.4).

**6.** `validate` puts the parsed value on the request (5.2.5).

**7.** `case sensitive routing` reached the mount: 404 (5.2.8).

**8.** `"v1"` matches nothing and raises no error (5.2.8).

**9.** The loose stub allowed two answers; the strict one throws (5.2.9).

@@evidence@@
examples/5.2/error-arity-output.txt :: ^(three|four) parameters, last
examples/5.2/final-handler-output.txt :: ^status200
examples/5.2/throw-or-next-output.txt :: ^/null
examples/5.2/broken-limit-output.txt :: limit=1&limit=2
examples/5.2/query-coerce-output.txt :: ^(0x10|1e2)
examples/5.2/validate-basic-output.txt :: kind":"number
examples/5.2/prefix-output.txt :: ^(columns|defaults|case sensitive routing {2})
examples/5.2/bad-prefix-output.txt :: ^GET
examples/5.2/compose-output.txt :: ^RangeError
examples/5.2/stub-lies-output.txt :: ^✔ loose|header after|ERR_HTTP
@@end@@

### Exercise solutions

`bash examples/5.2/exercises/run-all.sh` printed these lines for the solutions (saved
twice, identical; mutants: 138 run, 122 killed or hung, 16 survived, 88.4%, 5.2.14):

**1. `stack`** (5.2.2).

@@code ts examples/5.2/solutions/ex-stack/stack.mts@@

@@slice examples/5.2/exercises-output.txt stack@@

**2. `refParams`** (5.2.5).

@@code ts examples/5.2/solutions/ex-params/params.mts@@

@@slice examples/5.2/exercises-output.txt params@@

**3. `typedApp`** (5.2.10).

@@code ts examples/5.2/solutions/ex-typed/typed.mts@@

@@slice examples/5.2/exercises-output.txt typed@@

**4. `/v2`** (5.2.8).

@@code ts examples/5.2/solutions/ex-v2/versions.mts@@

@@slice examples/5.2/exercises-output.txt v2@@

**5. `validateAll`** (5.2.11).

@@code ts examples/5.2/solutions/ex-collect/collect-validate.mts@@

@@slice examples/5.2/exercises-output.txt collect@@

**6. `provesMidstream`** (5.2.3).

@@code ts examples/5.2/solutions/ex-midstream/midstream-test.mts@@

@@slice examples/5.2/exercises-output.txt midstream@@

### Interview notes

**1. How does Express recognise an error handler?** By `fn.length`: router 2.3.0 calls a
layer as an error handler only when it is 4 (5.2.2). Mounted last, it answered JSON 500.
Follow-up, what breaks it: three parameters, a default on the fourth (`length` 3), a
rest list (`length` 0) or mounting it first; each fell to the final handler, `text/html`
with a stack (`error-arity-output.txt`). Trade-off: an implicit arity rule, not a
registration call, so a refactor changes behaviour silently. Failure mode: HTML where
JSON was promised, seen by a client, not the compiler. Assert `handler.length` and the
content type (5.2.9).

**2. `throw` against `next(err)`?** In Express 5 a sync throw, `next(err)`, an async
throw and a rejected promise all reached the handler: five 500s
(`throw-or-next-output.txt`). `throw null` and `next(null)` mean no error and ended as a
404 (5.2.2). Follow-up, Express 4: it caught the sync throw but left a rejected promise
unanswered (5.1.9). Trade-off: `throw` is shorter, yet only code Express calls is
covered: a throw in a timer sent the client 200, then ended the process with exit 1
(`callback-throw-output.txt`). Failure mode: throwing in a callback, or a value that is
not an `Error`; use `next(err)` there (5.2.3, 5.1.8).

**3. Where do the error handler and the 404 go?** After the routes: first the catch-all
404, an ordinary layer, then the four-parameter handler last, which sees only errors
from layers before it (5.2.2). The run answered `/nowhere` 404 JSON and `/boom` 500
(`error-layer-output.txt`). Follow-up: the 404 sits after the routes and before the
error layer; the handler mounted first never saw the route's error (`four parameters,
first`). Trade-off: one global layer is simple, and a router may carry its own before
it. Failure mode: an error handler added above the router. Assert status, content type
and code for each path.

**4. What happens when an error follows the first byte?** The status line is out and
final (5.2.3). The honest end is to log, then `res.destroy()`, as Part 04's
`handleError` does. Follow-up, who ends the socket: the error layer, or the final
handler through `next(err)`. A handler that answers anyway throws
`ERR_HTTP_HEADERS_SENT`; swallowing it left the client with no end of body in 1500 ms,
while `headersSent` then `next(err)` closed the socket (`headers-swallowed-output.txt`).
Trade-off: the client sees a cut, not a lie. Failure mode: a `catch` that hides the
error; assert how the request ended, not only the log (5.2.13).

**5. How do you avoid leaking a stack?** Answer a code and no message for a 5xx and log
the cause (`error-layer-output.txt`: `INTERNAL`). The final handler printed `Error:
secret detail` with `NODE_ENV` unset and `Internal Server Error` under `production`
(`final-handler-output.txt`, 5.2.3). Follow-up, what `NODE_ENV` changes: only that page;
our JSON layer never reads it. Trade-off: detail for developers against disclosure.
Failure mode: `NODE_ENV` unset in production, or an error layer that sends
`err.message`; detail belongs in the log only (5.1.13, Part 08). A 503 kept its status
and `status: 200` became 500 (`final-handler-output.txt`); every page carried `nosniff`.

**6. Where does validation belong?** At the edge: one `validate` per route checks
`params`, `query`, `body` in that order, sends the first failure to the error layer as a
400 and puts the parsed values on the request (`validate-basic-output.txt`, 5.2.5):
`limit=0x10` was 400 `INVALID_QUERY`, a bad ref 400 `INVALID_PARAMS`. Follow-up, what a
`Request` generic does not do: nothing at run time; `/v1/returns` had the type and no
`validate`, took `"2"` and answered `"21"` with 201 (`forgot-validate-output.txt`).
Trade-off: a schema per route against trust in the input. Failure mode: a forgotten
`validate`; a sweep over `listRoutes()`, run in the suite, flagged it
(`unvalidated-routes-output.txt`, 5.2.10).

**7. `simple` against `extended` query parser?** `simple`, the default, is a flat bag:
`b[c]=3` stays a key. `extended` (`qs`) nests it, and thirty `a[]` values became an
object past `arrayLimit` (`query-parser-output.txt`, 5.2.4). Follow-up, `?a=1&a=2`:
`string[]` under both, a single value `string`, so `req.query.a` is a union. Trade-off:
`simple` is easy to check; `extended` serves nested filters (Part 07) and runs `qs` with
`allowPrototypes: true`. Failure mode: `+req.query.limit` gave `NaN` (`null` in JSON)
and an empty 200 for a repeated key (`broken-limit-output.txt`); the schema answers 400,
and its digits-only rule refused `0x10`, `1e2` and `" 7 "`, which `z.coerce.number()`
took (`query-coerce-output.txt`).

**8. Feature folders against layers?** Layers: route, controller, service, repository;
dependencies point inward, and only the controller names `req` and `res` (5.2.6). A
feature folder keeps `orders/` together; a layer folder keeps controllers together
(`grow-output.txt`). Follow-up, a composition root: the one place that builds the parts,
`createApp(deps)`. Without it two apps shared a store and the second answered the
first's order (`shared-store-output.txt`, 5.2.7). Trade-off: more files against a
service that tests with no server. Six requests gave equal answers from the one-file and
the layered app (`same-answers-output.txt`): proof for those requests only. Failure
mode: a service that reads `req` (`service-reads-req-output.txt`: a `TypeError` given
`{}`).

**9. How do you test Express without a server?** Stub `req`, `res` and `next`, call
`validate`, the error layer and the service over a fake: five tests, no socket
(`no-server-output.txt`, 5.2.9). Then one server on port 0 per test proves the wiring:
`BAD_JSON` appeared only there (`with-server-output.txt`). Follow-up, what a stub can
hide: a loose stub passed a handler that forgot `return`; a strict stub and a server
failed it (`stub-lies-output.txt`). Trade-off: fast and loose against truthful and
slower. Failure mode: stubs only, so a wrong mount or a missing parser ships. `withApp`
closes each server in `t.after`, also on failure.

**10. Where does Express stop helping?** It gives a toolbox and no plan: nothing flags a
route without `validate`, so `/v1/returns` accepted anything (5.2.10). By hand you keep
wiring parts in dependency order, a rule on each route, stages in a fixed order, and
resources closed with the process. Follow-up, what Nest adds: it resolves those for you
(Chapter 5.3). Trade-off: at this size the by-hand version is the better trade, freedom
against enforced structure. Failure mode: the sweep sees only routes that exist and
posts one body: a net, not a guarantee. It found one route taking garbage,
`/v1/returns`, and none after `validate` was added.