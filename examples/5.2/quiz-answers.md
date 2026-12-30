<!-- file: examples/5.2/quiz-answers.md
Notes for the writer of 5.2.16 (not in the book). Quiz answers are lines of the saved
file examples/5.2/quiz/quiz-output.txt (run twice, identical, quiz-output-run1.txt);
build the key from saved files only, no new run. Section 5.2.15 prints the questions and
quiz.mts only. Quiz numbers match the `N` prefix of each output line. Key template: print
`@@text examples/5.2/quiz/quiz-output.txt@@` (as 5.1.16 does) after the heading "Quiz
answers", then the nine explanations below in your own words; write the ten interview
notes under "Interview notes". Do not claim that strict routing at app level reaches a
mounted router (D68, D72), and do not claim that a second res.json after the answer raises
at the error handler (D69): only res.set after the answer did. -->

## Quiz answers (sections in brackets)

1. Output `1 four boom`. Express calls a handler as an error handler only when
   `fn.length === 4` (router 2.3.0 `lib/layer.js`); the three-parameter one is skipped
   on the error path. error-arity-output.txt rows `three parameters, last` (HTML with
   a stack) and `four parameters, last` (JSON). (5.2.2)
2. `2 500`. The final handler keeps `err.status` or `err.statusCode` only from 400 to
   599 (`finalhandler` 2.1.1 `index.js`, lines 181-193); 200 becomes 500
   (final-handler-output.txt: `status200 500`). (5.2.3)
3. `3 404`. A falsy error means "no error": `router/index.js` line 353 tests
   `if (layerError)`, so `throw null` falls through to the final handler's 404
   (throw-or-next-output.txt `/null 404`, final-handler-output.txt `null 404 Cannot GET`).
   (5.2.2, 5.2.3)
4. `4 ["1","2"]`. A repeated key is `string[]`, one value is `string`; the type is a
   union, so a handler must handle both (query-parser-output.txt, row `a`). Fix:
   a schema (broken-limit-output.txt: `+["1","2"]` is `NaN`, an empty page). (5.2.4)
5. `5 16`. `z.coerce.number()` calls `Number("0x10")`; it also accepts `1e2` and `" 7 "`
   (query-coerce-output.txt). The regex-transform-pipe schema rejects all three. (5.2.4)
6. `6 number`. `validate` puts the parsed value on the request (`Object.defineProperty`,
   since `req.query` is a getter in 5.3.0), so the handler sees a number, not `"5"`
   (validate-basic-output.txt: `"kind":"number"`). (5.2.5)
7. `7 without 200, with 404`. Default routing ignores case, so `/V1/orders` reaches the
   `/v1` mount; `case sensitive routing` set on the app reached the mounted router in
   the run (prefix-output.txt row `case sensitive routing`: `/V1/orders/A-1` 404). Say
   nothing about `strict routing` (D68, D72). (5.2.8)
8. `8 404`. `use("v1", router)` matches nothing and raises no error
   (bad-prefix-output.txt: three 404s). Fix: the root refuses a prefix without a leading
   slash at start (compose-output.txt `RangeError`). (5.2.7, 5.2.8)
9. `9 loose 404,200; strict ERR_HTTP_HEADERS_SENT`. The loose stub accepted both
   answers (404 then 200), so a handler that forgot `return` passed; the strict stub
   throws on the second answer. Real Express: `res.set` after the answer raised
   `ERR_HTTP_HEADERS_SENT` (stub-lies-output.txt); a strict stub catches the bug the
   loose one hides. (5.2.9)

## Interview questions (each note: 100-120 words, follow-up, trade-off, failure mode)

1. Express treats a layer as an error handler only if `fn.length` is 4 (router 2.3.0
   `lib/layer.js`, lines 107-113); otherwise it calls `next(error)` and moves on.
   Mounted last, four parameters: JSON 500 (error-arity-output.txt). Follow-up: what
   breaks it: three parameters, a default on the fourth (`length` 3), a rest list
   (`length` 0), or mounting first: each fell to the final handler, HTML plus stack.
   Trade-off: an implicit arity rule against a special registration call. Failure:
   HTML where JSON was promised; test `handler.length` (5.2.2, 5.2.9).
2. In Express 5, `throw`, `next(err)` and a rejected promise all reach the error
   handler (throw-or-next-output.txt: five 500s); `throw null` and `next(null)` mean
   no error and end as a 404 (`router/index.js` line 353). Follow-up: Express 4 caught
   the sync throw but left a rejected promise unanswered (5.1.8, 5.1.9). Trade-off:
   `throw` is shorter, `next(err)` works where Express cannot see: a timer's throw
   skipped it and ended the process (callback-throw-output.txt, exit 1). Failure:
   throwing a non-Error value (5.2.2, 5.2.3).
3. After the routes, the catch-all 404, then the four-parameter handler last: the 404 is
   an ordinary layer (no error), the handler only sees errors from layers before it
   (error-layer-output.txt: `/nowhere` 404 JSON, `/boom` 500). Follow-up: the 404 goes
   after the routes and before the error layer; an error layer mounted first never
   sees the route's error (error-arity-output.txt, `four parameters, first`).
   Trade-off: one global layer is simple; a router may carry its own. Failure: a handler
   added above the router. (5.2.2)
4. Once the status line is out the answer is final: the layer logs, then calls
   `res.destroy()` (`handleError`, 4.8.8). Follow-up: the error layer (or the final
   handler through `next(err)`) ends the socket. A handler that answers anyway throws
   `ERR_HTTP_HEADERS_SENT`; swallowing that left the client waiting (headers-swallowed-
   output.txt: no end of body in 1500 ms) while `if (res.headersSent) return next(err)`
   closed it (`other side closed`). Trade-off: the client sees a cut, not a lie.
   Failure: a catch that hides the error. Test how the request ended (5.2.3).
5. Send a code and no message for a 5xx and log the cause under the request id
   (error-layer-output.txt: `INTERNAL`, no text). The default final handler prints the
   stack unless `NODE_ENV` is `production` (final-handler-output.txt: `Error: secret
   detail` against `Internal Server Error`; line 160). Follow-up: `NODE_ENV` also keeps
   `err.statusCode` but only the page changes; our JSON layer never reads it.
   Trade-off: detail for developers against disclosure. Failure: `NODE_ENV` unset in
   production (5.2.2, 5.2.3, 5.1.13, Part 08).
6. Validation belongs at the edge: one `validate` per route checks `params`, `query`,
   `body` in that order, sends the first failure to the error layer as a 400 and puts
   parsed values on the request (validate-basic-output.txt). Follow-up: a `Request`
   generic is a claim, not a check: `/v1/returns` had the type and no `validate`, took
   `"2"` and answered `"21"` with 201 (forgot-validate-output.txt). Trade-off: a schema
   per route against trust. Failure: a forgotten `validate`; a sweep over `listRoutes()`
   is a net (unvalidated-routes-output.txt) (5.2.5, 5.2.10).
7. `simple` (the default, `node:querystring`) gives a flat bag; `extended` (`qs`)
   nests: `b[c]=3` is an object, thirty `a[]` values an object past `arrayLimit` 20
   (query-parser-output.txt). Follow-up: `?a=1&a=2` is `string[]` under both and a
   single value is `string`, so `req.query.a` is a union. Both kept 1,000 of 1,100 keys.
   Trade-off: `simple` is easy to check; `extended` meets nested filters (Part 07) and
   runs `qs` with `allowPrototypes: true` (utils.js). Failure: `+req.query.limit` gave
   `NaN` and an empty 200 (broken-limit-output.txt) (5.2.4).
8. Layers: route, controller (the only code touching `req` and `res`), service
   (rules over plain values), repository (data); dependencies point inward. A feature
   folder keeps `orders/` together; a layer folder keeps controllers together
   (grow-output.txt). Follow-up: a composition root is the one place that creates the
   parts and connects them: `createApp(deps)`; without it two apps shared a store
   (shared-store-output.txt: 200 where 404 was expected). Trade-off: files against
   testability. Failure: a service that reads `req` (service-reads-req-output.txt)
   (5.2.6, 5.2.7).
9. Two levels. On the bench: stub `req`, `res` and `next` call `validate`, the error
   layer and the service over a fake, no socket (no-server-output.txt, five tests).
   On the road: one server on port 0 per test over its own fake proves the wiring
   (`BAD_JSON` shows `express.json` ran; with-server-output.txt). Follow-up: a stub can
   hide a double answer: the loose stub passed a handler without `return`, a strict
   stub and a server failed it (stub-lies-output.txt). Trade-off: fast and loose
   against truthful and slower. Failure: only stubs (5.2.9).
10. Express gives a toolbox and no plan: nothing flags a route without `validate`, so
    `/v1/returns` accepted anything (forgot-validate-output.txt). By hand you keep wiring
    in dependency order, a rule on each route, stages in a fixed order and resources
    closed with the process. Follow-up: Nest resolves those for you (Chapter 5.3), with
    pipes (5.4) and filters (5.5). Trade-off: for this size the by-hand version is the
    better trade: freedom against enforced structure. Failure: a sweep sees only
    routes that exist and posts one body: a net, not a guarantee (5.2.10).
