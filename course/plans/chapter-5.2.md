# Chapter 5.2 — Express Error Handling, Validation & Project Structure

Status: approved (automatic, 2026-12-29)

Part: 05 (second chapter). Binding: course/plans/part-05.md (term ownership section 3,
allowed-before-taught section 4, lab arc section 6, decisions D1-D17 in
course/decisions.md) and the Chapter 5.1 outcome (course/plans/chapter-5.1.md,
reviews/chapter-5.1.md, D18-D45). Written 2026-12-29 on Node.js 26.14.0 with `express`
5.3.0, `@types/express` 5.0.6 and `zod` 4.6.7 as installed in the repository root, against
the tree at the end of Chapter 5.1 (`npm test` 620). Standing author delegation: approved
automatically; every open decision below took the planner's recommendation and is logged in
course/decisions.md as D46 to D59.

Prerequisites (cross-referenced, never re-taught): 1.7.2-1.7.4 (`Error`, `cause`, error
classes), 1.7.3 (a boundary that logs and reports: the promise this chapter pays), 1.12.7
and 1.12.8 (trust boundary, Zod `safeParse`, issues), 2.8.6 (Standard Schema, named only),
4.3.10 (`cursor.mts`, an opaque cursor), 4.4.7 (`pipeline`), 4.7.4 (body caps, `readBody`),
4.8.4 (operational error), 4.8.8 (`mapError`, `handleError`, `STATUS_BY_CODE`), 4.8.10
(process-level failure), 5.1.4 (error-handling middleware named), 5.1.6 (default final
handler defined), 5.1.7 (the body-parser error object and the declared-length wait), 5.1.8
(async handlers, `res.headersSent`, a late error destroys the socket), 5.1.11 and 5.1.12
(the Lab A and B files this chapter changes). Forward (one plain sentence each, "Chapter"):
5.3 (dependency injection: "a framework resolves these for you"), 5.4 (validation by
declaration: DTOs and the Standard Schema pipe), 5.5 (exception filters, the pipeline,
cross-cutting concerns), 5.7 (the repository as a port with adapters), 7.2 and 7.3
(pagination design, API versioning policy), 7.1 and 8.4 (error format, `helmet`: named
once), 8.11 (a signed cursor), 10.4 (`supertest`: named).

## Scope

One idea carries the chapter: **an error is a value that travels through the same list as a
request, and the only honest places to stop it are one error-handling layer at the end of
the list and one schema check at the start**. Everything else is structure that keeps those
two places small. Order: **the error-handling layer first** (arity decides, position
decides, `throw` against `next(err)` in Express 5, a catch-all 404, the Part 04 mapping
reused as one function), **then the paths that skip it** (the default final handler,
headers already sent, a client that left, a throw in a callback, the declared-length wait),
**then the query string** (parser choice, arrays, nesting, coercion traps), **then
validation middleware and typed requests** (a schema per place, the four `Request`
generics, why generics are claims and not checks), **then structure by hand** (layers,
feature folders, the composition root `createApp(deps)`), **then prefixes and versioned
mounts**, **then testing with and without a server**, **then where Express stops helping**
(the problem Chapter 5.3 solves). It ends in two labs on `acme-orders/`: **Lab A** the
error layer, the validation middleware, the declared-length guard and
`GET /orders?limit&cursor`, with the shared suite growing so the Part 04 server and the
Express app agree on errors; **Lab B** the same API restructured into
`orders/{router,controller,service,repository,schemas}.mts` under a `createApp(deps)`
composition root with a `/v1` mount and a hand-written fake repository, the suite green
before and after.

Out of scope (named in one sentence, with the owner): dependency injection and a container
(5.3); DTO classes, `class-validator`, the Standard Schema pipe (5.4); exception filters,
guards, interceptors and pipes (5.5); the repository as a port with several adapters, a
unit of work, SQL (5.7 and Part 06); authentication and CORS (Parts 07 and 08);
`helmet`, rate limiting (Chapters 7.11 and 8.4); API versioning policy, deprecation,
OpenAPI, pagination design beyond the one cursor query (7.2, 7.3, 7.4); a signed cursor
(8.11); error-format standards such as problem details (7.1, named once, **not claimed**);
Express's `res.format`, `res.sendFile`, views; HTTP/2; `supertest` (named: 10.4);
sub-apps (`app.mountpath`); `app.param` beyond what 5.1.5 taught; a database; per-tenant
data (5.6); `multer` uploads; `express-validator` and `joi` (named once as alternatives,
**not installed, not run**).

## Sources and what could not be fetched

`expressjs.com` answers 403 through the proxy (Part plan section 5), so **no Express guide
page was read**. Every fact below comes from (1) a run on the pinned versions
(`examples/5.2/plan-probes/`, listed in "Facts to re-run"), (2) files shipped in the
installed packages (`express/lib/utils.js`, `router/lib/layer.js`, `body-parser/lib/read.js`,
`raw-body/index.js`, `finalhandler/index.js`, `qs/README.md`, the `@types/express`,
`@types/express-serve-static-core` and `zod` typings), and (3) Express's `History.md` from
`raw.githubusercontent.com/expressjs/express/master/` where a section needs a release
fact. A statement that would need a guide page is written "recalled, verify at
`https://expressjs.com/`" and names the page (`/en/guide/error-handling`,
`/en/guide/using-middleware`, `/en/guide/routing`, `/en/api`). Zod facts come from runs and
typings; `zod.dev` was read for Chapter 1.12 and is re-read only if a section states a fact
the run cannot show. The writer of each section re-fetches nothing it cannot reach and
quotes no page it did not read.

## Versions

Rows of course/versions.md the chapter's `::: version` box uses: Node.js 26.14.0,
TypeScript 6.0.3, `@types/node` 26.6.6, Express 5.3.0, `@types/express` 5.0.6, Zod 4.6.7,
and the row "Express 5.3.0 resolved dependencies" (`router` 2.3.0, `body-parser` 2.4.0,
`finalhandler` 2.1.1, `qs` 6.17.2, `@types/express-serve-static-core` 5.1.5). Also
resolved in the repository root on 2026-12-29 (probe): `raw-body` is what `body-parser`
2.4.0 uses for the byte limit (read in `node_modules/raw-body/index.js`; the version is
printed by 5.2.3's writer, **not a new pin**). **No pin changes** and no row added by this
plan: course/versions.md is untouched; no 5.2 writer edits it unless a probe shows a
version moved. `npm view` was not re-run: nothing in this chapter needs a newer Express or
Zod.

## Verified facts already in hand (plan probes; leads, not facts)

Saved under `examples/5.2/plan-probes/` (`NN-name.mjs` and `NN-name-output.txt`; `.mjs` and
`.txt` only so `typecheck:examples` ignores them; the folder's README.txt says these are
scratch probes, not book examples). **A number or an output here is one run; each section
writer re-runs into `examples/5.2/` and prints its own saved run.**

| # | Probe | What it showed (Node.js 26.14.0, express 5.3.0, zod 4.6.7) |
| --- | --- | --- |
| P1 | 01-arity | An error-handling middleware is a function with **`fn.length === 4`**: `(err, _req, res, _next)` handled `throw`, `next(err)`, `throw "a string"` and a status-carrying error (all answered by the handler, status as the handler chose). A **three-parameter** `(err, req, res)` is an ordinary middleware: it never receives the error and the default final handler answers (HTML; `err.status` 410 honoured, the rest 500). A four-parameter function whose **fourth has a default value** has `length` 3 and is skipped the same way; a **rest-parameter** handler has `length` 0 and is skipped. A handler mounted **before** the routes is never reached. |
| P2 | 02-final-handler | `NODE_ENV` unset (`app.get("env")` "development"): the final handler's HTML contains the **stack** (`Error: secret detail\|    at file:///...`); `NODE_ENV=production`: "Internal Server Error". It honours `err.status` and `err.statusCode` when an integer 4xx/5xx (404, 418, 503 kept); `status: 200` becomes 500; `expose: false` hides the message only in production text (the body is the status text); a thrown string is 500 ("a string" in development); **`throw null` is answered 404 "Cannot GET /null"** (a falsy error is "no error"); an error thrown **inside** an error handler reaches the final handler with the new error (500). Every page carries `x-content-type-options: nosniff` and a CSP header (finalhandler 2.1.1). Stderr gets the logged error (5.3.0 logs the whole object). |
| P3 | 03-headers-sent | After `res.write` or after a pipeline wrote the first chunk, a later failure: no handler (**default final handler**) destroys the socket (client "other side closed"; for `/late` the client had already read status 200); a handler that checks `res.headersSent` and calls **`next(err)`** gives the same result; a handler that answers JSON without checking throws `ERR_HTTP_HEADERS_SENT` **inside the handler**, and **if it catches that and does nothing, the client hangs** (no end of body within 1.5 s). `pipeline(source, res)` with a source that errors after one chunk **rejects**, Express 5 forwards the rejection to the handler. |
| P4 | 04-zod4 | `z.coerce.number()` on the query values: `""` coerces to 0 (so `min(1)` fails with "Too small"), `"abc"` is "expected number, received NaN", **`"0x10"` is 16, `"1e2"` is 100, `" 7 "` is 7**, `["1","2"]` is NaN, `"10.5"` fails `int` ("expected int, received number"). `z.object` strips unknown keys (`extra` ignored); `z.strictObject` reports `unrecognized_keys`. Issue shape `{ code, path, message }` (plus `keys`, `input` by code); `z.flattenError(err)` gives `{ formErrors, fieldErrors }`, `z.treeifyError` a tree, `z.prettifyError` text; **`err.flatten()` and `err.format()` exist but are marked `@deprecated` in the typings** (use `z.treeifyError`); `ZodError` is an `Error` whose `message` is a JSON string. A `transform((input, ctx) => { ctx.issues.push({ code: "custom", message, input }); return z.NEVER; })` produces a normal issue with `path` `[]` (or the field's path when nested). An async `refine` inside `safeParse` throws `$ZodAsyncError`: use `parseAsync` (named only). |
| P5 | 05-query | Default `query parser` is **simple** (`node:querystring`): `?a=1&a=2&b[c]=3&d[]=4&e=&f` gives `{"a":["1","2"],"b[c]":"3","d[]":"4","e":"","f":""}`; `extended` (`qs`, which Express calls with **`allowPrototypes: true`**, `express/lib/utils.js`) gives `b` an object and `d` an array; a function `(str) => ...` replaces the parser; `false` leaves none. Limits (both parsers): 1,000 keys kept (`parameterLimit`); under `extended`, **thirty `a[]` values arrive as an object, not an array** (`arrayLimit` 20; `qs` README). **`req.query = x` throws `TypeError: Cannot set property query ... which has only a getter`**; `Object.defineProperty(req, "query", { value, configurable: true, enumerable: true })` works and later reads see the replacement; `req.params = {...}` and `req.body = ...` are plain assignments. |
| P6 | 06-body-errors | `express.json({ limit: 20 })` errors: `PayloadTooLargeError` (`status` 413, `type` "entity.too.large", `expose` true), `SyntaxError` (`status` 400, `type` "entity.parse.failed", **`err.body` holds the raw text**: a log that serializes the whole error would copy a request body; the Part 04 logger copies only name, message, code, stack), a bad charset (`SyntaxError`, 400), and `Decompression failed` (a plain `Error`, status 400, **no `type`**). **A declared `Content-Length` over the limit with no body sent gets no status line within 1.5 s even with a custom error handler**: `body-parser/lib/read.js` calls `dump(req, ...)` (lines 156 and 244-251: `onFinished(req, callback); req.resume()`) before `next(err)`, so the wait is in the parser, not only in `finalhandler`. **5.1.7 pointed at `finalhandler`; the cause is earlier (see D54).** |
| P7 | 07-declared-guard | A layer before `express.json()` that compares `Content-Length` with the limit and calls `next(error)` answers **413 at once** (status line within 300 ms) through the error handler. A **chunked** body over the limit with no terminating chunk still gets no status line in 1.5 s (the parser waits for the end of the request): an accepted, disclosed gap (Part 04's `readBody` answered at once; Part 08 owns slow-client limits). |
| P8 | 08-head-options | Part 04 server, `HEAD /orders/PO-1`, `/health`, `/orders/export`: **405** `Allow` GET; Express (5.1 state): **200**, empty body, no `Allow`; `HEAD /orders/export` runs the GET handler (content-type `application/x-ndjson`); `HEAD /orders` is 405 `Allow: POST` on both today; **`OPTIONS` is 405 with the same `Allow` on both** (`/orders/PO-1` GET, `/orders` POST), `OPTIONS /nowhere` 404 JSON on both; `PUT /orders` and `DELETE /orders/PO-1` 405 on both. The content-type gains `; charset=utf-8` on Express. |
| P9 | 09-prefix | `app.use("/v1", router)` with a strict, case-sensitive router: `/v1/orders/A` 200 with `req.baseUrl` "/v1", `req.url` "/orders/A", `req.originalUrl` "/v1/orders/A", **`req.route.path` "/orders/:ref" (no prefix)**; `/orders` 404; `/v10/orders`, `/v1orders` 404; **`/V1/orders` is 200 unless `app.enable("case sensitive routing")`** (the app-level setting governs `app.use` mounts; with it, 404); `/v1/orders/` 404 (strict router); `%2F` in a param decodes ("A/B"); two mounts `/v1` and `/v2` coexist; `app.router.listRoutes()` lists the mounts. |
| P10 | 10-types | Under the repository's options a `validate<const S extends Schemas>(schemas): RequestHandler<P<S>, unknown, B<S>, Q<S>>` makes `req.query.limit` a `number` (not `string \| ParsedQs \| ...`), `req.query.nope` a type error, and an explicitly typed `Request<Record<string, string>, unknown, unknown, Output>` handler accepted after it; without `validate` the default query value is the union. `tsc` exit 0 with every `@ts-expect-error` held. **`Request` has five type parameters in `@types/express-serve-static-core` 5.1.5: `P, ResBody, ReqBody, ReqQuery, LocalsObj`** (the Part plan says four; the chapter says "four, and a fifth for `res.locals`"). |
| P11 | 11-abort-and-nosocket | A client that leaves during `await pipeline(slow, res)`: the handler's `pipeline` **rejects with `ERR_STREAM_PREMATURE_CLOSE`** and the error handler still runs with `res.headersSent` true, `res.destroyed` true (`mapError` already maps this code to `clientGone`: Part 04's rule holds unchanged). `app(req, res)` with a hand-built `http.IncomingMessage` over a `PassThrough` and a `ServerResponse` with `assignSocket` answers 200 and the JSON body with **no port**: it works but leans on `assignSocket`, so it is **shown once and not used in the lab**. |
| P12 | 12-prototype | A throwaway prototype of the Lab A design against the real `handleError`, `HttpError`, `decodeCursor`, `pageAt`, `parseSupplierOrder` and a temp store: five orders, an update of `PO-2`, `GET /orders?limit=2` pages `[PO-1, PO-2]`, `[PO-3, PO-4]`, `[PO-5]` (the update keeps `PO-2`'s place; page 2 shows the new currency); bad queries answer 400 `INVALID_QUERY` with `path: message` (`limit=0`, `abc`, `0x10`, `1e2`, `101`, `limit=1&limit=2`, `cursor=%%%`, `cursor=AAAA`); `limit=3&extra=1` and no query are 200; a bad JSON body is 400 `BAD_JSON`, an over-limit body 413 `BODY_TOO_LARGE`, a bad order 400 `INVALID_ORDER` with the same text as Part 04 (`supplier row is invalid: ...`), `GET /boom` (a rejection) 500 `{"error":{"code":"INTERNAL"}}`; every rejection logged `request rejected` (warn) and the 500 `request failed` (error). |
| P13 | 13-callback-throw | A `setTimeout` callback that throws after the answer left, and a forgotten rejected promise, both end the process through the Part 04 handlers: `process failing origin=uncaughtException` / `origin=unhandledRejection`, exit code 1; the client of `/cb` had its 200. |
| P14 | 14-empty-prefix | `app.use("", router)` and `app.use("/", router)` are the same as no prefix; `"/v1"` and `"/v1/"` both mount at `/v1`; **`"v1"` (no leading slash) matches nothing and raises no error**: every route answers 404 (a clinic case and a `createApp` start-up check). |
| P15 | baseline | `cd acme-orders && npm test`: 620 tests, 620 pass (28 s); `node --test server/test/` 281 pass; `node --test api-express/test/` 33 pass (contract 15, router 5, express-server 4, access-log 3, request-context 3, serve-express 3); `server/test/contract.test.mts` 15. |

Facts from shipped sources that no probe ran (the writer runs or labels them): the
`router` and `Layer.handleRequest` lines for `fn.length > 3` (read in 5.1.10, quoted again
only if a section needs them); `finalhandler` lines for `err.status`, `err.statusCode`,
`expose` and the production message table (the P2 run shows the effect; the section quotes
the source line it reads, with file name and version); `qs` README `arrayLimit`,
`parameterLimit`, `depth` defaults (20, 1000, 5) and the "since v6.14.1" array-limit note;
`express/lib/utils.js` `compileQueryParser`; `body-parser/lib/read.js` lines 134-160
(error branch) and 244-251 (`dump`).

## Sections (16)

Sixteen files, the anatomy of 5.1 (one why, nine core, two labs, clinic, exercises, one
questions file, one answers file): `5.2.01` to `5.2.16`, written to
`book/05-express-nestjs/`.

| # | Section | File | Anatomy item | Words | Ceiling |
| --- | --- | --- | --- | --- | --- |
| 1 | Why this matters, objectives, prerequisites | 5.2.01-why-this-matters.md | 1, 2 | 190 | 205 |
| 2 | Error-handling middleware and the catch-all 404 | 5.2.02-error-middleware.md | 3 | 350 | 378 |
| 3 | The paths that skip the handler: final handler, headers sent, a client that left | 5.2.03-failure-paths.md | 3 | 370 | 400 |
| 4 | The query string: parsers, arrays and coercion | 5.2.04-query-string.md | 3 | 310 | 335 |
| 5 | Validation middleware and typed requests | 5.2.05-validation-middleware.md | 3 | 370 | 400 |
| 6 | Structure by hand: layers and feature folders | 5.2.06-layers-feature-folders.md | 3 | 330 | 356 |
| 7 | The composition root: `createApp(deps)` | 5.2.07-composition-root.md | 3 | 300 | 324 |
| 8 | Prefixes and versioned mounts | 5.2.08-prefix-versioned-mount.md | 3 | 260 | 281 |
| 9 | Testing Express without a server and with one | 5.2.09-testing-express.md | 3 | 310 | 335 |
| 10 | Where Express stops helping | 5.2.10-where-express-stops.md | 3 | 270 | 292 |
| 11 | Guided lab A: errors, validation and the list | 5.2.11-lab-errors-validation.md | 4 | 380 | 410 |
| 12 | Guided lab B: feature folders and the composition root | 5.2.12-lab-structure-root.md | 4 | 380 | 410 |
| 13 | Common mistakes and debugging clinic | 5.2.13-common-mistakes.md | 5 | 230 | 248 |
| 14 | Exercises (6) | 5.2.14-exercises.md | 6 | 130 | 140 |
| 15 | Interview (10) and quiz (9) | 5.2.15-interview-quiz.md | 7, 8 | 270 | 292 |
| 16 | Summary, cheat sheet, further reading, answer key | 5.2.16-summary-answer-key.md | 9, 10 | 1,400 | 1,450 (hard stop) |

Total **5,850** prose words (headings count), **550 under the Part plan's 6,400 on
purpose**. Lessons from 5.1 that this plan applies: the 5.1 sections came in at **90 to 95%
of target** (5.1.9 301 of 330, 5.1.8 357 of 390, 5.1.7 344 of 370), the key came in **290
words over** its 1,150 (1,440), and the fix pass added **about 900 words** (5,916 to 6,817).
So: the **non-key sections total 4,450 words** and are expected to land at about 4,150 to
4,300; the **key is budgeted at 1,400, not 1,150**, because ten interview notes of 100 to
107 words by the D44 count are already about 1,014 words and the rest of the key (summary,
nine quiz answers, six solutions' prose, further reading, obligations paid) takes about 390.
**The key's hard stop is 1,450 words of prose: if the key's prose would pass 1,450, its
writer reports before writing more** (5.1.16 landed at 1,442 under the same stop). Expected
draft **5,550 to 5,850**; the chapter must land **at or below 5,900 before review and at or
below 6,950 after it**, leaving about **1,050 words for the fix pass** under the 7,000 cap.
Ceilings are +8% of the target (sum 6,256 with the key's stop); writers land on target, not
on ceiling. Deviation from the Part plan's budget table (6,400) is recorded as D46. The
Part total stays below 70,000: 5.1 ended at 6,817 (317 over its 6,500); the final report
tracks the running total.

**Trim order** if the chapter lands over 6,800 after the writers return (never merge a
core section away; each teaches one idea): (1) 5.2.9's no-socket run to a sentence (keep
the stub and server runs); (2) 5.2.4's `extended` array-limit run (keep the
simple-versus-extended table); (3) 5.2.8's `/v2` second mount to a sentence (keep `/v1`);
(4) 5.2.3's chunked-body gap run (keep the declared-length run); (5) 5.2.10's measured
wiring count to a sentence.

All sixteen files are **generated** from committed templates as 5.1 did (D18, D47): the
writer of 5.2.01 copies `examples/5.1/build-section.mjs`, `build-key.mjs`,
`check-blocks.mjs` and `samples.mjs` into `examples/5.2/` (chapter number and names list
changed), puts templates in `examples/5.2/templates/`, and starts every generated file with
`[//]: # (Generated by build-section.mjs from templates/...; edit it.)`. CLAUDE.md and
course/style-guide.md already say "4.7-5.x"; **no edit to either**.

### Section detail

Each core section follows the nine teaching steps of course/style-guide.md section 2, with
the two lessons of the 5.1 review (reviews/chapter-5.1.md F-4): **step 1 states what breaks
(a symptom the reader would see), not only an analogy, and step 7 is a real broken-code
walkthrough with a saved run in every core section** (a "Common mistake" line with no code
and no output is not step 7). Examples live in `examples/5.2/` (run with `node file.mts`
from the repository root, type-checked by `npm run typecheck:examples`; examples do not
import `acme-orders`: a cut copy such as `examples/5.2/handle-error-cut.mts` stands in
where a section needs `handleError`, `mapError`, `HttpError` or a cursor). Each example has
a saved `*-output.txt` (and `-output-run1.txt` where a number varies), a pasted block equal
to the saved file line for line (`check-blocks.mjs` maps every block to a file), and one
`probe-*.sh` per section that runs its examples twice. **Print no port, pid, `Date`,
absolute path or stack frame** (a stack is cut to its first line in the script before
saving). Every example that opens a server uses port 0, closes everything in `finally`, and
runs under `timeout`; no example may hang or leave a child behind (each probe ends with
`pgrep -f '^[^ ]*node .*examples/5.2/'` printing nothing). Express is imported as
`import express from "express"`. **Every API a section's example or an exercise solution
uses is taught in Chapter 5.1 or earlier in this chapter** (5.1 review F-12: `req.is` and
`writableFinished` were not); the writer greps the book for each new call before using it.

1. **Why this matters, objectives, prerequisites** (190). Scenario with symptoms, not a
   hypothetical engineer: the Express app of 5.1 answers HTML error pages with a stack in
   development, makes a client wait on a declared body, has no `GET /orders`, and its
   handlers grow into one file. Seven questions, each answered later: what makes a function
   an error handler and where it goes (5.2.2); what still skips it (5.2.3); what a query
   string really holds (5.2.4); where a schema belongs and what a type argument does not
   do (5.2.5); how to split a feature without a framework (5.2.6, 5.2.7); how to mount a
   version (5.2.8); how to test it (5.2.9); and when this stops being enough (5.2.10).
   Four objectives (put one error layer at the end of the list and predict what reaches it;
   validate a request at the edge and type it; structure a feature in layers wired by one
   function; test it with and without a server). `::: version` box (see Versions).
   Prerequisites as links.
2. **Error-handling middleware and the catch-all 404** (350). Step 1: a thrown error
   answers HTML with the stack, and the JSON contract of 4.7 is broken in one line of
   `curl`. Intuition: a second corridor beside the first; `next(err)` moves the request to
   it and only four-armed doors open there. Defines **error-handling middleware (Express
   sense)** (revises the 5.1.4 row: four parameters, `fn.length === 4`, mounted after the
   layers it covers), **`next(err)` versus `throw` in Express 5** (both reach the handler;
   a rejected promise too; **`next(null)` and `throw null` are "no error"**), **catch-all
   404** (an ordinary middleware after the routes and before the error handler; not an
   error path). Runs `error-arity.mts` (P1: five handlers by shape: four parameters,
   three, a default on the fourth, a rest list, and one mounted before the routes; a table of
   which one answered), `throw-or-next.mts` (P1, P2: sync throw, `next(err)`, async throw,
   rejection, `throw "text"`, `throw null` answered 404 by the final handler), and
   `handle-error-cut.mts` (a cut copy of `handleError` and `mapError` from 4.8.8, **named as
   a copy**; the real file is Lab A's, reused unchanged). Says: **the 4.8 strategy is not
   re-taught**: the layer is eight lines that call the Part 04 function; the mapping table
   `HttpError`/`AppError`/`URIError`/anything else is 4.8.8's; the body-parser error object
   (`status`, `type`, `expose`: 5.1.7, P6) is **not an `HttpError`**, so a small adapter
   (`toKnownError`) turns `entity.too.large` into `HttpError(413, "BODY_TOO_LARGE")`,
   `entity.parse.failed` into `HttpError(400, "BAD_JSON")`, any other 4xx with a string
   `type` into `HttpError(status, "BAD_REQUEST")`, and **passes everything else through**
   (D48); the adapter's table is shown with the real `PayloadTooLargeError` produced by
   `express.json`. Step 7: a handler declared with three parameters, "works" on the happy
   path and answers HTML on the first failure (the P1 run). Trade-off: one global layer
   against per-router layers (a router may have its own handler before the global one;
   named, not run). Not run: an `async` error handler (a rejection in it reaches the final
   handler, **said, with the P2 "inside" run**).
3. **The paths that skip the handler** (370). Step 1: a client hangs, a socket closes with
   a half answer, a process exits, and no log line says why. Intuition: the error layer
   writes a letter, and three situations have no envelope to write on. Defines **default
   final handler** (extends the 5.1.6 row: honours `status` and `statusCode`, hides the
   stack only when `NODE_ENV=production`, `throw null` becomes a 404, every page carries
   `nosniff` and a CSP header), **headers already sent (failure path)** (after the first
   byte the status is final; the only honest end is `res.destroy()`; the two idioms:
   `if (res.headersSent) return next(err)` delegating to the final handler, and the Part 04
   `handleError` that logs then destroys). Runs `final-handler.mts` (P2: the table of
   thrown values with `NODE_ENV` unset and `production`, side by side; stack frames cut),
   `headers-sent.mts` (P3: no handler, delegate, answer-and-swallow: **the client hangs**),
   `client-left.mts` (P11: the export, `ERR_STREAM_PREMATURE_CLOSE`, `clientGone`, one
   `client left` log line), `callback-throw.mts` (P13: a child process; a throw inside a
   timer is outside Express and ends in the Part 04 process handlers, exit 1; Express 5 does
   not make a callback safe: 5.1.8), and `declared-length.mts` (P6, P7: **the wait is in
   body-parser's `dump`** (source lines quoted with file and version); the guard answers
   413 at once; a chunked body still waits: **limit stated**; **one sentence corrects 5.1.7:
   it pointed at `finalhandler`, and a run with our own handler shows the wait is earlier**).
   Says: development mode leaks the stack (the 5.1.13 line, now with the JSON handler that
   never does: **our handler does not read `NODE_ENV`**); logging belongs in the error layer
   because the final handler's stderr line has no request id. Step 7: the swallowed
   `ERR_HTTP_HEADERS_SENT` (a hang, the P3 run) and the fix. Trade-off: delegating to the
   final handler against owning the destroy (ours logs first). Not run: `res.on("close")`
   cleanup of the source stream beyond what `pipeline` does (4.4, 4.7.5).
4. **The query string** (310). Step 1: `?limit=5` arrives as `"5"`, `?limit=1&limit=2` as an
   array, `?limit=0x10` passes `z.coerce.number()` as 16, and `?a[]=...` thirty times
   arrives as an object. Intuition: the query string is a bag of text; the parser decides
   how the bag is unpacked. Defines **`query parser` (simple versus extended)** (`node:
   querystring` against `qs`; `app.set("query parser", ...)`, a function, `false`; Express
   5's default is simple; Express's `qs` call sets `allowPrototypes: true`, **read in
   `express/lib/utils.js`**), **query-string array** (`?a=1&a=2` is `string[]`, one value is
   `string`: the type is a union and a reader must handle both), **`req.query` coercion
   traps**. Runs `query-parser.mts` (P5: the same string under simple, extended, a function;
   the 1,000-key cap; thirty `a[]` values under extended), `query-coerce.mts` (P4: the table
   of `""`, `abc`, `0x10`, `1e2`, ` 7 `, arrays under `z.coerce.number()`) and
   `query-schema.mts` (the replacement: `z.string().regex(/^\d{1,3}$/)` then `transform(Number)`
   then `pipe(z.int().min(1).max(100))` with `.default(20)`; every row of the table now
   rejected or accepted on purpose; unknown keys stripped by `z.object`, rejected by
   `z.strictObject`: the lab **strips**, D51). Says: keep the simple parser (a flat bag of
   text is the safest to validate; enable `extended` only for nested filters that Part 07
   designs); a limit exists on both parsers; **the `qs` advisory history is not repeated
   here** (5.1.9 named it; Part 08 audits). Step 7: `+req.query.limit` is NaN for an array
   and the handler returns 200 with an empty page (run). Trade-off: a regex plus `transform`
   against `z.coerce` (more code, no surprises). Not run: `qs` `depth`, `strictDepth`
   (named from the README), `throwOnLimitExceeded` (named).
5. **Validation middleware and typed requests** (370). Step 1: a route typed
   `Request<{}, unknown, { n: number }>` receives a string and the compiler is happy.
   Intuition: types are the label on the parcel; validation is opening it. Defines
   **validation middleware** (one function per route that checks `params`, `query` and
   `body` with a schema, answers 400 through the error layer, and passes the **parsed**
   values on), **typed request** (`Request<Params, ResBody, ReqBody, Query>` plus a fifth
   `Locals`; **a type argument is a claim the compiler cannot check at the HTTP edge**: the
   `validate` function is what makes the claim true). Runs `validate-basic.mts` (a cut
   copy of `validate`: P4 and P12 shapes; each failure's `path: message` text; params,
   query, body), `typed-request.mts` (P10: `validate` returns `RequestHandler<P, unknown,
   B, Q>`; `req.query.limit` is `number`; `@ts-expect-error` held; saved `tsc` output; the
   file also runs under `node`), `generics-lie.mts` (the same handler with the generics and
   **no `validate`**: it receives a string and prints it: the lie, run) and
   `replace-query.mts` (P5: `req.query = x` throws a `TypeError`, `Object.defineProperty`
   works, **why the middleware replaces `query` this way and `params`/`body` by
   assignment**). Says: **a parse failure is an operational error mapped to 400** (4.8.4);
   the message is the issues as `path: message` joined by `; ` (the format of
   `parseSupplierOrder`, so the 5.1 bytes of `INVALID_ORDER` do not change: D49); an
   `issues` array in the body is an error-format decision (Chapter 7.1: named); codes by
   place: `INVALID_PARAMS`, `INVALID_QUERY`, and the body's code chosen by the route
   (`INVALID_ORDER`); `z.flattenError` against `treeifyError`, `.flatten()` deprecated in
   the typings (P4); **the body schema is an adapter over `parseSupplierOrder`** because
   `supplierOrderSchema` is not exported by `acme-orders` (D50). Step 7: the `generics-lie`
   run, then the fix. Trade-off: a middleware per route (explicit, easy to forget:
   5.2.10 runs the forgotten case) against a router-wide `router.use(validate(...))`.
   Not run: Standard Schema (5.4 owns it; one sentence says Zod 4 implements it, 2.8.6),
   `express-validator` and `joi` (named once), async refinements (`parseAsync`, named).
6. **Structure by hand: layers and feature folders** (330). Step 1: a 40-line handler that
   parses, decides, stores and formats, and a test that needs a server to check a rule.
   Intuition: a restaurant has a counter, a kitchen and a pantry; each talks only to the
   next. Defines **layered structure**, **route** (the router file: paths and middleware
   order only), **controller (plain function sense)** (the only code that touches `req` and
   `res`: reads validated input, calls the service, writes the status), **service (layer
   sense)** (the rule, in plain functions over plain values, no Express types), **repository
   (layer sense)** (reads and writes the data; the port-and-adapter pattern is 5.7),
   **feature folder** (everything for `orders/` together) versus **layer folder**
   (`controllers/`, `services/`). Runs `fat-handler.mts` (the before, printed), `layers/`
   (route, controller, service, repository, schemas: five small files, each under 25
   lines, a `find` listing saved), `layers-check.mts` (a script that proves the rule:
   `service.mts` and `repository.mts` import nothing from `express`: **`grep -c`
   prints 0**; the controller is the only file with `Request` and `Response`) and
   `grow.mts` (a listing of the two folder styles after adding `invoices`, from `find`, no
   claim beyond the listing). Says: dependencies point inward; **the service throws
   `AppError("INVALID_INPUT")`, never an `HttpError`** (the status is the edge's decision:
   4.8.8); layers are a cost when a feature has one function (the chapter's own list route is
   the borderline case: **said**). Step 7: a service that reads `req.query` (run:
   the test now needs a fake request) and the fix. Trade-off: folders by feature (change
   together, stay together) against folders by layer (find all controllers). Not run:
   `domain/` folders, hexagonal vocabulary (5.7 names ports and adapters).
7. **The composition root: `createApp(deps)`** (300). Step 1: a module that imports a
   concrete store at the top cannot be started twice with different stores, and a test
   rewrites an import to run. Intuition: one fitting room where every part is put together
   once. Defines **composition root** (the one place that creates the parts and connects
   them), **passing dependencies as parameters (by hand)** (the phrase of 1.2.5; **not**
   "dependency injection"). Runs `compose.mts` (a cut `createApp(deps)`: build the service
   from the repository, the controller from the service, the router from the controller,
   mount; two apps in one process over two fake repositories, each answering with its own
   data: **proof of no module state**), and `root-levels.mts` (a printed outline of the two
   roots: the **process** root is `startApp` and `bin/serve-express.mts` (4.11.12), the **app**
   root is `createApp(deps)`; what is created where, from the lab files by `sed -n`). Says:
   **a framework resolves these for you (Chapter 5.3)**, once; `createApp` validates its own
   input at start (the `prefix` rule of 5.2.8: fail fast, 3.11.4); defaults live in the
   root, not in the layers; `createExpressApp(options)` of 5.1 stays as the adapter from
   `OrderServerOptions` (D55), so `createExpressServer`, `serve-express.mts` and the seam do
   not change. Step 7: a module-level `const store = openStore()` that a second test
   cannot replace (run: the second app answers the first one's data) and the fix. Trade-off:
   an explicit root grows one line per part; the cost is the argument of 5.2.10. Not run:
   a service locator, a factory registry (named as the rejected shortcuts).
8. **Prefixes and versioned mounts** (260). Step 1: `app.use("v1", router)` answers 404 for
   every route and raises no error; `/V1/orders` answers 200 and the contract says case
   matters. Intuition: a prefix is a street name painted on one door. Defines **API prefix**
   and **versioned mount** (`app.use("/v1", router)`: a version is a second mount of a router
   built from the same service; **mechanism only, policy is Section 7.3**). Runs `prefix.mts`
   (P9, P14: `req.baseUrl`, `req.url`, `req.originalUrl`, `req.route.path`; `/V1/orders`
   without and with `app.enable("case sensitive routing")`; `"v1"` matches nothing;
   `""` and `"/"` equal no prefix) and `two-versions.mts` (`/v1` and `/v2`, one service,
   two controllers with different list shapes; `listRoutes()` shows both mounts). Says: the
   health route and the probes stay **outside** the prefix (a probe must not change with an
   API version: `/livez`, `/readyz` are `withProbes`; `/health` is its own small router
   in Lab B, D55); the error layer, the catch-all 404 and the access log stay outside, so a
   wrong prefix gets the JSON 404; the access log's route label is `baseUrl` plus
   `route.path` (low cardinality: both come from patterns). Step 7: the `"v1"` run.
   Trade-off: a path prefix against a header or media-type version (7.3 owns the choice).
   Not run: sub-apps, `app.mountpath`, a hostname-based version.
9. **Testing Express without a server and with one** (310). Step 1: a suite that needs 24
   servers to check three rules is slow, and a suite that never opens a socket does not know
   the router is wired. Intuition: test the engine on a bench first and on the road once.
   Defines no term (uses **fake**, 3.7.13). Runs `test-stubs.mts` (**no server**: `validate`
   and the error layer called with a stub `req`, a `res` that records `status`, `json`,
   `writeHead`, `end` and `destroy`, and a `next` spy; the 4-parameter rule asserted with
   `handler.length`), `fake-repository.mts` (a service tested over a by-hand fake, **no
   Express at all**), `with-server.mts` (the app on port 0 with `fetch`, a `withApp(t, app)`
   helper that closes in `t.after`, as 5.1; the rules from Part plan section 5: no fixed
   port, no network) and `no-socket.mts` (P11: `app(req, res)` on a hand-built message:
   **it works, depends on `assignSocket`, is shown once and not used**; `supertest` is
   named, "Chapter 10.4", not installed, D17). Says: what each level proves (a stub proves
   the function, a fake proves the rule, a server proves the wiring and the bytes) and what
   it cannot (a stub's `res` may allow what a real `res` throws: **`ERR_HTTP_HEADERS_SENT`
   is the run**); the shared suite is the level above all (5.1.11); tests print no
   durations. Step 7: a stub `res` whose `json` can be called twice passes a handler that
   fails on a real response (run: the same handler against both) and the fix (the stub
   throws on a second answer). Trade-off: stubs are fast and can lie; servers are truthful
   and slower. Not run: `supertest` (named, Chapter 10.4).
10. **Where Express stops helping** (270). Step 1: a route added without `validate` compiles,
    runs and accepts anything, and nothing in the repository says so. Intuition: Express
    hands you a toolbox and leaves the building plan to you. Defines no term. Runs
    `forgot-validate.mts` (a route with the right generics and **no** `validate`: accepts a
    wrong body; the compiler is silent), `wiring-size.mts` (`createApp`'s dependency list and
    its lines printed from the lab: **a count of what is wired by hand today**, no
    extrapolation) and `order-of-layers.mts` (the error handler mounted before the router:
    the P1 "D" run repeated on the lab shape: nothing in the types warns). Says what a
    reader will keep re-doing by hand as the service grows, each with its owner: wiring
    (**a framework resolves these for you (Chapter 5.3)**), a rule per route that is easy
    to omit (validation by declaration: Chapter 5.4), stages that must run in a fixed order
    for every route (a pipeline: Chapter 5.5), resources that open and close with the
    process (lifecycle hooks: 5.3; the coordinator of 4.11 does it today). **Express is not
    wrong here: for a service of this size the by-hand version is the better trade**; 5.10
    returns to the choice with measurements. Step 7: the forgotten `validate` and the fix
    (a test that walks the table and posts garbage to every route). Trade-off: freedom
    against enforced structure. Not run: a decorator, a container, a guard.
11. **Guided lab A: errors, validation and the list** (380). Steps (each with its saved run):
    1. `errors/known-errors.mts` and `errors/error-handler.mts`; the 5.1 router test's two
    HTML assertions become JSON; 2. `validation/validate.mts`, `orders/schemas.mts`
    (`listQuery`, `orderBody`, `refParams` is exercise 2's); 3. `middleware/declared-length.mts`
    before `express.json`; 4. `GET /orders?limit&cursor`, flat in `orders/router.mts`
    (`readPage` over `exportLines()`); 5. `app.mts` gains the error layer last; 6. the suite
    grows: `StartApi` takes a **scenario** (`"normal"`, `"small-limit"`, `"failing-put"`,
    `"failing-export"`) that `openTempStore` knows how to build (the fixture owns how to break
    things; D53), `describeOrderApi(name, start, features)` with `features.list`; six new
    cases on **both** servers (bad JSON, oversize, declared length answered at once, bad `%`,
    store failure is 500 `INTERNAL` with no message, export failure ends the body and the
    server lives) and three list cases on Express; both pass; 7. **the differences table
    again** (same script, new output): what closed (BAD_JSON, BODY_TOO_LARGE, BAD_URL,
    `charset` excepted) and what remains (HEAD, empty body, `text/plain`, `Allow` on
    `/orders`: the list route's methods). Run output: both runner summaries (`npm test` 620
    to 656; `node --test server/test/` 281 to 287). **Kills the 5.1 survivor "no test makes
    the export stream fail"**: the writer re-runs that one mutant. Limits: the chunked-body
    wait, `HEAD`.
12. **Guided lab B: feature folders and the composition root** (380). Steps: 1. extract
    `orders/repository.mts` (`OrderRepository`, `storeRepository(store, exportLines)`: `get`,
    `put`, `list(afterPosition, limit)`, `exportLines`), `orders/service.mts`
    (`createOrderService(repository)`: `place`, `find`, `list` with cursor encode and decode
    and the id-matches-position check as `AppError("INVALID_INPUT")`, `exportLines`),
    `orders/controller.mts` (`createOrdersController(service)`), `orders/router.mts` (routes
    and middleware only); 2. `health/router.mts` out of the orders router; 3. `create-app.mts`
    (`createApp(deps)`: `repository`, `logger`, `bodyLimit`, `prefix`; validates `prefix`;
    `app.enable("case sensitive routing")` and `"strict routing"`; layers: context, access log,
    health, `prefix` mount, catch-all 404, error layer); `app.mts` shrinks to
    `createExpressApp(options)` = `createApp` over `storeRepository(options.store,
    options.exportLines)`; 4. `test/fake-repository.mts` (by hand: a `Map`, a counter of calls,
    optional failures); the 5.1 router test is rewritten onto the fake (five tests, same
    names where the claim holds); 5. **the suite from Lab A runs unchanged and green: this is
    the safety net**; 6. new tests (13) and a demo `lab-b-demo.mts`: `createApp` with the fake
    and `prefix: "/v1"` answering through `fetch`, `/orders` 404 JSON, `/V1/orders` 404.
    Run output: both runner summaries (656 to 669; 287 unchanged), `find` listing, `git diff
    --stat`. Says in one sentence: **dependencies are passed in as parameters; a framework
    resolves them for you (Chapter 5.3)**. Limits: one feature (the structure earns its keep
    from the second), a repository over the log is `O(n)` per page (Part 06 indexes).
13. **Common mistakes and debugging clinic** (230). A symptom table with four runs: (a) the
    error handler never runs (three parameters, or mounted before the router: `handler.length`
    and a trail print; P1); (b) the client hangs after a failure (swallowed
    `ERR_HTTP_HEADERS_SENT`: P3; the fix is `next(err)` or `res.destroy()`); (c)
    `req.query.limit` is an array and the page is empty (`?limit=1&limit=2`; the schema
    rejects it; P4, P5); (d) every route 404s after adding a prefix (`"v1"`; P14). Two
    one-line warnings without runs: `throw null` is a 404 (P2: **one run, printed**) and
    `res.send` an error object leaks fields (named). Debugging: print `handler.length` of
    every layer in `app.router.stack` by the same internal peek of 5.1.10 (**flagged
    internal**), a trail middleware, `app.router.listRoutes()` (the route table does **not**
    list error handlers: said, with the run), `curl -i` against the JSON contract.
14. **Exercises (6)** (130). Tier 1 guided: (1) predict then run: a stack with three- and
    four-parameter handlers and one before the routes: which answers, then fix (answer: the
    run); (2) add `refParams` (`z.string().min(1).max(64)`) to `GET /orders/:ref` through
    `validate({ params })` and a 400 `INVALID_PARAMS` test. Tier 2 independent: (3) type
    `POST /orders` with the `validate` generics so the handler's `req.body` is a
    `SupplierOrder`, prove a wrong access fails with `@ts-expect-error`, then show the
    generic lie with `validate` removed; (4) mount `/v2` beside `/v1` with the list shaped
    `{ data, next }`, one service, tests on both. Tier 3 challenge: (5) make `validate` collect
    the issues of **all three places** before failing, in a stable order, keeping the codes;
    (6) write the test that proves a failure after the first byte of the export is logged once
    with the request id and `code: "INTERNAL"`, destroys the socket, and attempts no second
    answer. Every solution is full in the key and run; every API a solution uses is taught
    (checked by grep); exercise mutants below.
15. **Interview (10) and quiz (9)** (270). Interview: how Express recognises an error
    handler and what breaks it; `throw` against `next(err)` in 5 and what about 4; where the
    error handler goes and why; what happens when an error follows a first byte; how not to
    leak a stack; where validation belongs and what a `Request` generic does not do; the
    simple against the extended query parser and a query-string array; feature folders
    against layers and what a composition root is; how to test an Express app without a
    server; where Express stops helping and what Nest adds. Model answers and follow-ups in
    the key. Quiz: nine snippets run as one program `examples/5.2/quiz/quiz.mts` (one-line
    outputs, as D42): which handler answers; the final handler's status for `{ status: 200 }`;
    what `throw null` gives; what `?a=1&a=2` is; `z.coerce.number()` of `"0x10"`; the type of
    `req.query.limit` after `validate`; `/V1/orders` with and without the setting; an app
    prefix without a slash; whether a stub `res` catches a double answer. Answers only in the
    key.
16. **Summary, cheat sheet, further reading, answer key** (1,400), generated by
    `build-key.mjs`. Summary names the through-line (an error is a value on the same list; one
    layer to end it, one check to start). The cheat sheet is a code block (the error layer's
    four parameters and position, the `next(err)` and `throw` equivalence and the `null`
    trap, what skips the handler, the query-parser table, the validate recipe and its codes,
    the layer rules, the root, the prefix rules, the test levels). Further reading: Node.js
    `http` docs (fetched: nodejs.org reachable), the shipped READMEs of `body-parser`, `qs`
    and `finalhandler` (named by package and version), Zod's docs `zod.dev` (named by page;
    read in 1.12; **re-fetched only if a fact needs it**), Express's `History.md`, and
    `https://expressjs.com/` pages **named as not fetched** (error-handling, using-middleware,
    routing). Answer key: quiz answers with explanations, six full solutions (each run,
    saved), ten interview notes of 100 or more words each (D44 count). **Obligations paid**
    list. The key's prose is capped at **1,450 words (hard stop)**.

## Terms

**Owned by this chapter** (Part plan section 3.1; each is added to course/glossary.md by the
section named, sorted, with "(Express sense)" or "(layer sense)" where the general idea
belongs to an earlier Part):

| Term | Section |
| --- | --- |
| error-handling middleware (Express sense) (the 5.1.4 row is revised, not duplicated); `next(err)` versus `throw` in Express 5; catch-all 404 | 5.2.2 |
| default final handler (the 5.1.6 row is extended: `status`, `statusCode`, `NODE_ENV`, `throw null`); headers already sent (failure path) | 5.2.3 |
| `query parser` (simple versus extended); query-string array | 5.2.4 |
| validation middleware; typed request (the `Request` generics) | 5.2.5 |
| layered structure; route (router file) / controller (plain function sense) / service (layer sense) / repository (layer sense); feature folder (versus layer folder) | 5.2.6 |
| composition root; passing dependencies as parameters (by hand) | 5.2.7 |
| API prefix; versioned mount | 5.2.8 |
| scenario (contract suite) | 5.2.11 |

Not owned, **named only** with the owner's section: dependency injection and a container
(5.3: "a framework resolves these for you (Chapter 5.3)", once in 5.2.7 and once in 5.2.12
at most, per Part plan section 4), DTO and validation pipes (5.4), exception filters and
cross-cutting concerns (5.5), repository as port and adapter (5.7), API versioning policy
(7.3), pagination design (7.2), error-format standards (7.1), `helmet` (8.4), a signed
cursor (8.11), `supertest` (10.4).

**Used from earlier sections (cross-referenced, not re-defined)**: operational error
(4.8.4), error-to-response mapping (4.8.8), process-level failure and `uncaughtException`
(4.8.10), `AppError` and `ErrorCode` (1.7.2), `ValidationError` (1.7.2, 1.12.8), trust
boundary (1.12.7), schema and issue (1.12.8, 2.8.6), `safeParse` (1.12.8), opaque cursor
(4.3.10), `pipeline` (4.4.7), request body cap (4.7.4), `res.headersSent` (5.1.8), async
handlers in Express 5 (5.1.8), middleware (Express sense) and `next` (5.1.4), router and
route (5.1.5), mount path (5.1.4), built-in middleware (5.1.7), route table (5.1.10), fake
(3.7.13), shared behaviour suite (5.1.11), `createServer` seam (5.1.12), liveness and
readiness (4.11.6). **Terms avoided before their owner** (Part plan section 4): no
decorator, no `@Injectable`, no container (5.3); no guard, interceptor, pipe or filter
(5.5); no `ConfigService` (5.6); no port-and-adapter teaching, no second adapter (5.7); no
`supertest` install; no JWT, CORS or helmet code. "Dependency injection" appears only as
"a framework resolves these for you (Chapter 5.3)".

## Obligations (forward references to Chapter 5.2 in closed chapters and in 5.1)

From `grep -rnE "Chapters? 5\.2|5\.2\)|Chapter 5\.2" book/` on 2026-12-29, the Part plan
section 3.3, `reviews/chapter-5.1.md` and the 5.1 Resolution. Closed files are **not
edited** (the one correction below is made in 5.2.3's text, not in 5.1.7).

| # | Where | What it promises | Paid in |
| --- | --- | --- | --- |
| O1 | 1.7.3:332 | "a request handler (Chapters 5.2 and 5.5)" is the boundary that logs and reports | 5.2.2 and 5.2.3: the error layer logs through the Part 04 logger with the request id and answers; the final handler's stderr line has no id; 5.5 owns filters |
| O2 | 5.1.4 (error-handling middleware at first use, "four parameters, Chapter 5.2"); glossary row | the four-parameter rule named, `next(err)` named and not run | 5.2.2 runs both; the glossary row is revised |
| O3 | 5.1.6 (default final handler); 5.1.13 (`NODE_ENV` leaks the stack, one run) | the page and its stack; the clinic line | 5.2.3 (the table, our JSON handler never reads `NODE_ENV`) |
| O4 | 5.1.7:221 ("JSON mapping: Chapter 5.2") and the declared-length wait of 5.1.7 | an oversize or unparsable body mapped to the Part 04 JSON; the wait | 5.2.2 (the adapter), 5.2.3 (the guard, and the **correction** of the cause), Lab A |
| O5 | 5.1.8:93, :130, :383 (error middleware printed only; "boundary: Chapter 5.2") | the real error layer; the late-error run | 5.2.3 (headers sent), Lab A |
| O6 | 5.1.3:85 ("parser choice is Chapter 5.2's") | `req.query` parser design | 5.2.4 |
| O7 | 5.1.9:135, 5.1.16:435 ("read `req.body` as `unknown` and check it (Chapter 5.2)"), 5.1.16:12 ("5.2 adds validation and error...") | validation | 5.2.5, Lab A |
| O8 | 5.1.5:253 ("Chapter 5.2 restructures"), 5.1.16:388 ("structure to you, which 5.2 adds") | feature folders, layers | 5.2.6, 5.2.7, Lab B |
| O9 | 5.1.11:81, :424, :535, :649 (the HTML page and "Chapter 5.2 replaces this"); 5.1.11 differences table | errors as JSON; the table's rows | Lab A step 1 (the router test's HTML assertion becomes JSON), step 7 (the table again) |
| O10 | 5.1.11 mutant survivor: "no test makes the export stream fail" (`await pipeline` removed); 5.1.12 limits | a failing export under test | Lab A suite case "export failure ends the body"; the one mutant is re-run |
| O11 | 5.1 plan "Consequences: for 5.2" | the differences table is the work list: 413 and bad JSON as JSON, `BAD_URL`, 500 `INTERNAL` with no message, the declared-length wait, headers already sent; the suite grows by those cases | Lab A (all six listed) |
| O12 | 5.1.12 (`createServer` seam, `createExpressServer(options)`, D24) | unchanged by 5.2 | Lab B keeps `createExpressApp(options)` and `createExpressServer` (D55) |
| O13 | 4.8.8 (`mapError`, `handleError`, `STATUS_BY_CODE`); 4.8.10 (process handlers); Part plan section 2 ("the lab reuses `mapError` and `STATUS_BY_CODE` in both frameworks") | reuse, not a copy | Lab A: `handleError` called unchanged; `serve-express.mts` already installs the handlers (5.2.3 `callback-throw.mts` shows the exit) |
| O14 | 4.3.10 glossary "a forged well-formed cursor still decodes: structure is not a signature (Chapter 8.11)" | the list's cursor | 5.2.4 or Lab B: the service checks that the cursor's id is the ref at that position (**a consistency check, not a signature**, said) |
| O15 | Part plan 3.3: "Part 04 plan section 10: Chapters 5.1-5.2 own routing, middleware and the request lifecycle; the router replaces the path switch, the contract stays" | the contract kept through a restructure | Lab B step 5 (the suite unchanged and green) |
| O16 | Part plan section 4: "5.1 and 5.2 may say 'a framework resolves these for you (Chapter 5.3)' once each" | once in this chapter (in 5.2.7); 5.2.10 forwards to 5.3 by name | 5.2.7, 5.2.10 |

## Lab

Part plan section 6 row 5.2 is followed, with the deviations below. State before the
chapter (inspected 2026-12-29): `acme-orders/` has Express 5.3.0, `api-express/` with
`src/{app,http-server}.mts`, `src/middleware/{request-context,access-log,not-found}.mts`,
`src/orders/router.mts`, `bin/serve-express.mts`, six test files (33 tests),
`api-contract/{order-api.suite,store-fixture}.mts`; `server/test/contract.test.mts` (15);
`npm test` 620 pass; `node --test server/test/` 281 pass; `npm run typecheck` exits 0.
**No lab file of 5.2 exists yet; every count below is a target, not a result**: the writers
write every file afresh, wrap lines to 90 characters, run, and **report the real count** (a
count that cannot be reached is reported, not padded). Target **+49 tests (about 669)**,
replacing the Part plan's +34 (about 635), which was computed from the pre-5.1 baseline
(D56). `acme-orders/package.json` **does not change** (`zod` is already a dependency).
`src/`, `web/`, `web-next/` and every `server/src` file **do not change** (D2, D50);
`server/test/contract.test.mts` changes (the `start` signature, Lab A) and `server/` gains no
source.

### Lab A (5.2.11) creates or changes

- `acme-orders/api-express/src/errors/known-errors.mts` — `toKnownError(error: unknown):
  unknown`: an `HttpError` passes; an object with an integer `status` 400-499 and a string
  `type`: `entity.too.large` → `new HttpError(413, "BODY_TOO_LARGE", "body over the limit")`,
  `entity.parse.failed` → `new HttpError(400, "BAD_JSON", "the body is not JSON")`, any other
  → `new HttpError(status, "BAD_REQUEST", "the request cannot be read")` (message text equal
  to Part 04's where one exists: the writer copies from `body.mts` and the suite compares);
  everything else is returned as is (D48). **Never reads `err.body`** (P6).
- `acme-orders/api-express/src/errors/error-handler.mts` — `errorHandler(logger: Logger):
  ErrorRequestHandler` with **four named parameters**: `(error, _req, res, _next) =>
  handleError(res, toKnownError(error), logger.child({ tenantId }))` where `tenantId` comes
  from `getContext()` (fallback `"unknown"`); no `NODE_ENV` read; no second place that
  answers. **6 tests** (`error-handler.test.mts`, **no server**: stub `res`): the function's
  `length` is 4; an `HttpError` is answered with its status and code; a body-parser error
  object (built from a real `express.json` rejection in one test, from a literal in the
  others) maps to 413 and 400; an unknown error is 500 `INTERNAL` with no message and one
  `request failed` log row; a `res` with `headersSent` true is destroyed and nothing written;
  a client-gone code writes nothing and logs `client left`.
- `acme-orders/api-express/src/validation/validate.mts` — `validate<const S extends
  Schemas>(schemas: S, codes?: Partial<Record<Where, string>>): RequestHandler<P<S>, unknown,
  B<S>, Q<S>>` over Zod 4: checks `params`, then `query`, then `body`; on the first failing
  place calls `next(new RequestValidationError(where, code, issues))`; on success replaces
  `req.params` and `req.body` by assignment and `req.query` by `Object.defineProperty`
  (comment: "`req.query` is a getter; Section 5.2.4"); default codes `INVALID_PARAMS`,
  `INVALID_QUERY`, `INVALID_BODY`. `RequestValidationError extends HttpError` (status 400)
  with `where`; its message is the issues as `path: message` joined by `"; "` (a helper
  `formatIssues` in `validation/issues.mts`, the same rule as `parseSupplierOrder`). **8
  tests** (`validate.test.mts`, **no server**: stub `req`/`next`): each place passes and
  fails; the codes; the order params, query, body; a query replacement is what a later read
  sees; the message format with a nested path; `next` is called once and with nothing on
  success; unknown keys are stripped.
- `acme-orders/api-express/src/orders/schemas.mts` — `listQuery` (`limit` by regex then
  `transform(Number)` then `pipe(z.int().min(1).max(100))` `.default(20)`; `cursor` a string
  `transform`ed by `decodeCursor`, a `CursorError` becoming an issue; unknown keys stripped,
  D51) and `orderBody` (`z.unknown().transform(...)` over `parseSupplierOrder`: the adapter,
  D50). **4 tests** (`schemas.test.mts`): the limit table (`""`, `abc`, `0x10`, `1e2`, `0`,
  `101`, `100`, an array, none → 20); a cursor error is an issue on `cursor`; a good cursor
  decodes; `orderBody` returns the parsed order or the core's message.
- `acme-orders/api-express/src/middleware/declared-length.mts` — `declaredLength(limit:
  number): RequestHandler`: a `Content-Length` over `limit` is `next(new HttpError(413,
  "BODY_TOO_LARGE", ...))` **before** the parser reads (P7); absent or not a number is
  passed on. **3 tests** (`declared-length.test.mts`, stub `req`): over, equal, absent or
  garbage.
- `acme-orders/api-express/src/orders/router.mts` (changed, **flat**) — `POST /orders` gets
  `declaredLength(bodyLimit)`, `express.json({ limit })`, `validate({ body: orderBody }, {
  body: "INVALID_ORDER" })`; `GET /orders` is `GET` with `validate({ query: listQuery })` and
  `readPage(exportLines, { after, limit })` in the same file (reads the log lines with
  `readline`, last line of a ref wins, **position = first appearance**, cursor's
  `createdAtMs` carries the **position** and `id` the ref: the store has no clock, a comment
  says so; `pageAt` from `src/lib/paginate.mts` takes the page; `next` is `encodeCursor`
  of the last item when more remain, D52); the route's `.all(notAllowed("GET, POST"))` for
  `/orders`; the `/orders/:ref` handler is unchanged; the export keeps `await pipeline`.
- `acme-orders/api-express/src/app.mts` (changed) — `app.use(errorHandler(logger))` **last**,
  after `notFound`; order printed in the section: `requestContext`, `accessLog`, the
  router, `notFound`, `errorHandler`.
- `acme-orders/api-express/test/orders-router.test.mts` (changed, still **5 tests**) — the
  helper mounts `errorHandler(silentLogger)` after the router; test 2 asserts 413
  `BODY_TOO_LARGE` JSON (was "the default HTML page"), test 4 asserts 500 `INTERNAL` JSON.
- `acme-orders/api-contract/store-fixture.mts` (changed) — `openTempStore(scenario =
  "normal")`: `"small-limit"` sets `bodyLimit: 64`; `"failing-put"` wraps the store so `put`
  rejects `Error("disk full")`; `"failing-export"` makes `exportLines()` a `Readable` that
  yields one NDJSON line then errors. **No test of its own** (every suite run exercises it).
- `acme-orders/api-contract/order-api.suite.mts` (changed) — `type Scenario`, `type StartApi =
  (scenario?: Scenario) => Promise<RunningApi>`, `interface ApiFeatures { readonly list?:
  boolean }`, `describeOrderApi(name, start, features = {})`. **Six new cases on both
  servers**: malformed JSON → 400 `BAD_JSON`; oversize (`small-limit`) → 413
  `BODY_TOO_LARGE`; **a declared `Content-Length` over the limit with no body sent is
  answered with a status line within 5 s** (a raw socket; the tolerance is stated in the
  test, no assertion on a shorter time); `GET /orders/%E0%A4%A` → 400 `BAD_URL`;
  `failing-put` → 500 with the body exactly `{"error":{"code":"INTERNAL"}}` (no message);
  `failing-export` → the client reads the first line and then the body fails, and
  `GET /health` on the same server still answers 200. **Three list cases when
  `features.list`**: five orders in two pages of `limit=2` then `limit=2&cursor=`, refs in
  order, an updated ref keeps its place; `limit` and `cursor` errors are 400 `INVALID_QUERY`;
  a default page has at most 20. The **405 table** is per feature: without `list`, `GET
  /orders` is 405 `Allow: POST` (Part 04); with it, `DELETE /orders` is 405 `Allow: GET,
  POST`.
- `acme-orders/server/test/contract.test.mts` and `acme-orders/api-express/test/contract.test.mts`
  (changed) — `start(scenario)` passes it to `openTempStore`; Express passes `{ list: true }`.

Lab A test count: suite 6 (Part 04) + 9 (Express) + error-handler 6 + validate 8 + schemas
4 + declared-length 3 = **36**. `npm test` 620 + 36 = **656**; `node --test server/test/`
281 + 6 = **287**. Needs from earlier: `handleError`, `mapError`, `HttpError`,
`decodeCursor`, `encodeCursor`, `pageAt`, `parseSupplierOrder`, `createLogger`,
`silentLogger`, `getContext`, the 5.1 files above.

### Lab B (5.2.12) creates or changes

- `api-express/src/orders/repository.mts` — `interface OrderRepository` (`get`, `put`,
  `list(afterPosition: number, limit: number): Promise<RepoPage>`, `exportLines`),
  `storeRepository(store: OrderStore, exportLines: () => Readable): OrderRepository`
  (**the flat `readPage` of Lab A moves here, unchanged in behaviour**). **4 tests**
  (`repository.test.mts`): a page and its `more`; an update keeps its position; `after`
  skips; an empty log is an empty page.
- `api-express/src/orders/service.mts` — `createOrderService(repository)`: `place(order)`,
  `find(ref)`, `list({ cursor, limit })` (decodes and encodes the cursor, **throws
  `AppError("INVALID_INPUT", "cursor does not match")`** when the cursor's id is not the ref
  at that position: a consistency check, **not a signature**, O14), `exportLines()`. **3
  tests** (`service.test.mts`, over the fake, **no Express**): list pages through; a
  mismatched cursor is an `AppError` with code `INVALID_INPUT`; `find` of an unknown ref is
  `undefined`.
- `api-express/src/orders/controller.mts` — `createOrdersController(service)`: `create`,
  `get`, `list`, `export`; the only file with `Request` and `Response` types for orders;
  handlers typed with the `validate` generics; answers exactly the Lab A bytes.
- `api-express/src/orders/router.mts` (changed) — `ordersRouter(controller, { bodyLimit })`:
  paths, method tables and middleware order only, **no handler bodies**.
- `api-express/src/health/router.mts` — `healthRouter()`: `GET /health` and its 405,
  moved out of the orders router (D55).
- `api-express/src/create-app.mts` — `createApp(deps: AppDeps): Express` (`AppDeps`:
  `repository`, `logger`, `bodyLimit?`, `prefix?`, default `""`): rejects a `prefix` that is
  not `""` or `/` plus segments (**a thrown `RangeError` at start**: P14), enables `case
  sensitive routing` and `strict routing`, layers in order: `requestContext`, `accessLog`,
  `healthRouter`, `app.use(prefix, ordersRouter(...))`, `notFound`, `errorHandler`.
  **6 tests** (`create-app.test.mts`, port 0, over the fake repository, no file store): the
  prefix mount (`/v1/orders` 200, `/orders` 404 JSON, `/V1/orders` 404); `/health` stays
  outside the prefix; a bad prefix throws; two apps with two fakes answer their own data;
  `HEAD /orders/PO-1` is 200 with no body and `OPTIONS /orders/PO-1` is 405 with `Allow: GET`
  (**the documented differences, pinned**); `GET /orders?limit=1` through the fake.
- `api-express/src/app.mts` (changed) — `createExpressApp(options)` = `createApp({
  repository: storeRepository(options.store, options.exportLines), logger: options.logger
  ?? silentLogger, bodyLimit: options.bodyLimit })` (the 5.1 adapter; `createExpressServer`,
  `serve-express.mts` and the seam **do not change**).
- `api-express/test/fake-repository.mts` — `createFakeRepository(seed?, failures?)`: a `Map`,
  insertion positions, the same `list` rule, call counters, optional failing `put` or
  `exportLines`; **not a `*.test.mts`** (the runner glob ignores it; `tsc -p api-express`
  checks it).
- `api-express/test/orders-router.test.mts` (changed again, **5 tests**) — built through
  `createApp` over the fake instead of a stub store: the names stay where the claim holds
  (`/orders/export` not captured; wrong content type; a failing `put`; `HEAD`), the oversize
  test uses `bodyLimit: 10`.
- `acme-orders/README.md` — one bullet each for `api-express/src/{errors,validation,orders,
  health}` and the composition root; no other doc changes. `GUIDE.md` is not touched.

Lab B test count: repository 4 + service 3 + create-app 6 = **13**. Lab total **49**;
`npm test` **669**; `node --test server/test/` **287**; `node --test api-express/test/`
33 + 9 + 6 + 8 + 4 + 3 + 13 = **76**. **Ports**: no demo needs a fixed port (the
`lab-b-demo.mts` demo and every test use port 0); 3701 stays the `serve-express.mts` demo
port of 5.1.

### Deviations from the Part plan (recorded in decisions.md)

- **D56** (test target): +49 (about 669) instead of +34 (about 635): the Part plan's
  baseline was 569, the real one is 620; the suite runs on two servers; two structural labs
  carry thirteen tests of their own. Downstream chapters' targets move by the difference;
  each chapter records the real numbers.
- **D50** (files): `src/` is untouched: the body schema is an adapter over
  `parseSupplierOrder`; `supplierOrderSchema` is not exported from `acme-orders` and
  exporting it would change the export-name contract test of 1.8.8 (closed).
- **D53**: `server/test/contract.test.mts` and `api-contract/*` change shape (`start`
  takes a scenario); both are 5.1 files.
- **D55**: `/health` is its own router outside the prefix; `createExpressApp(options)` stays
  the 5.1 adapter.

## Mutant-probe plans

The 4.10, 4.11 and 5.1 lessons are binding (mutants generated by operator class from the
source, every candidate run or listed as skipped with a reason, every survivor listed with
file, line, operator and a one-line reason, no "expected few" before the run, each mutant
runs only its module's test files serially under `timeout 60`, a hang is counted
separately, scripts run twice in a scratch copy with identical verdicts, end with the `git
diff` check and a leftover listing; **a script that reads the live tree says so in its
header** (5.1 F-3) or reads a chapter-state copy). **Plan: about 105 mutants across the two
labs (90 to 130) and about 50 for the exercises**; "mutant" is cross-referenced to 4.2.15.

- **Lab A** (`examples/5.2/probe-lab-a-mutants.sh`, about **60**): `known-errors.mts` (the
  status bounds 400/499 ±1, each `type` string, the passthrough, the `BAD_REQUEST` fallback,
  each message), `error-handler.mts` (the fourth parameter removed: **must die**, `getContext`
  fallback, `child` dropped, `handleError` argument order), `validate.mts` (each `where`'s
  check removed, the order of the three places, `defineProperty` replaced by nothing, the
  code defaults, `next()` missing on success, the joiner `"; "`), `schemas.mts` (regex
  bounds `1,3` ±1, `min`/`max` ±1, `default(20)` ±1, `transform(Number)` removed, cursor
  error not converted), `declared-length.mts` (`>` to `>=`, absent header, NaN), `router.mts`
  (the `declaredLength` or `validate` layer removed, the `Allow` text, `readPage` position
  `+1`, `>` to `>=` after the cursor, the `more` test, last-line-wins), the suite's own
  checks (each new assertion detected by mutating the **baseline** copy in `server/src` in a
  scratch copy). **Forecast survivor classes (not a claim)**: message wording, the logger
  child fields if no test reads `tenantId`, `x-powered-by`. **Re-run the 5.1 survivor**
  (`await pipeline` removed in the export): it must now die.
- **Lab B** (`examples/5.2/probe-lab-b-mutants.sh`, about **45**): `repository.mts` (position
  start 0 or 1, `>` to `>=`, `more`, first-appearance versus last-appearance), `service.mts`
  (the id-matches-position check removed or inverted, limit forwarding, the code of the
  error), `controller.mts` (each status and header), `create-app.mts` (the layer order:
  `errorHandler` moved before `notFound` or before the router, `notFound` removed, the
  `case sensitive routing` and `strict routing` lines, the `prefix` check regex, `healthRouter`
  mounted under the prefix), `app.mts` (adapter arguments), `health/router.mts`.
- **Exercises** (`probe-exercise-mutants.sh`, about **50**): the six solutions mutated;
  target **at least 85% killed, the real figure reported** (5.1's exercises landed at 77% and
  said so: D45); survivors listed.
- Every script runs in a copy and ends with `git diff --stat` empty and a leftover listing.

## Notes for section writers

Lessons from reviews/chapter-4.1.md to 4.11.md and 5.1 apply, plus:

- **Re-run before you print.** The plan's probe outputs are leads: run each example into
  `examples/5.2/`, print what the run printed, and if a fact does not reproduce record the
  run and say so in decisions.md. A claim the plan does not list in "Verified facts" is
  probed first, and the claim follows the run.
- **State a cause as fact only when a saved run or a quoted source line shows it.** The
  declared-length wait is the example: 5.1.7 inferred `finalhandler`; the run with a custom
  handler and the quoted `dump` lines in `body-parser/lib/read.js` show the parser. Say "the
  source shows `onFinished(req, callback); req.resume()` before `next(err)`", with file and
  version, not "because".
- **No unmeasured claims**: no "Express is fast", no "layers are cheap"; 5.10 measures.
- **No guide page quoted.** A claim that rests on an Express guide page is "recalled, verify
  at `https://expressjs.com/en/guide/...`".
- Express handlers are `async` functions with typed parameters from `@types/express`; no
  `any`; the typed request comes from `validate`'s generics, and the chapter says in one
  sentence that a generic written by hand without `validate` is the lie of 5.2.5.
- Lab code imports the core only through `"acme-orders"` (`parseSupplierOrder`,
  `AppError`, `SupplierOrder`); imports from `server/` are relative; tests import
  `../src/...`.
- Every code block carries a `// file:` line and is byte-identical to the file; every
  `$ command` block equals its saved output; `check-blocks.mjs` passes; tests print no
  durations.
- **Glossary**: update course/glossary.md in each section's session, sorted; revise (do not
  duplicate) the rows "error-handling middleware (Express sense)" (5.1.4) and "default final
  handler (`finalhandler`)" (5.1.6) by editing the row text and keeping the section column
  as the first definition with "extended in 5.2.x" in the text.
- **Section numbers**: write exact cross-references (5.1 review F-5 and F-17: a wrong
  "Section 4.7.7" and "Section 4.11.16" were found); `check-refs` passes and the writer
  opens each cited section's heading. The sections this chapter cites most: 1.7.3, 4.3.10,
  4.4.7, 4.7.4, 4.8.4, 4.8.8, 4.8.10, 4.11.3, 4.11.6, 4.11.12, 5.1.4, 5.1.6, 5.1.7, 5.1.8,
  5.1.11, 5.1.12.
- **Expect to repeat Lab A's differences script** at the Lab A state and say so in the text
  (5.1.11's lesson: a script that reads the live tree cannot reproduce at a later commit; the
  Lab B state changes `/health`'s router): the writer of 5.2.11 saves the output with the
  commit and the script's header says what it reads.
- Wrap prose at 88 columns; code lines at most 90 characters; at most 25% bullets and tables
  per teaching section; the cheat sheet is a code block.
- Word counts include headings; ceilings are +8%; the chapter hard cap is 7,000; **the key
  stops at 1,450**.
- The site (`site/`): the Part 05 folder already renders (5.1); after 5.2.01 the writer runs
  `cd site && npm test` once; a failure is reported, not fixed here.
- Probe folder `examples/5.2/plan-probes/` stays as written; section writers do not move or
  delete it (a README.txt says what it is).

## Facts to re-run (leads, not facts)

| # | Lead | Section | How to re-run |
| --- | --- | --- | --- |
| R1 | P1 arity: four parameters, three, a default on the fourth, a rest list, before the routes | 5.2.2 | `error-arity.mts` prints which answered |
| R2 | P2 final handler with and without `NODE_ENV`; `status`/`statusCode`/`expose`; `throw null`; an error inside a handler | 5.2.2, 5.2.3 | `final-handler.mts`, `throw-or-next.mts`; stack frames cut |
| R3 | P3 headers sent: no handler, delegate, swallow (hang) | 5.2.3 | `headers-sent.mts` with a client timeout |
| R4 | P6, P7 body-parser errors, the `dump` wait, the guard, the chunked gap | 5.2.3, Lab A | `declared-length.mts` (raw socket, bounded); quote `read.js` lines |
| R5 | P5 query parsers, `allowPrototypes`, the 1,000 and `a[]` limits, `req.query` getter | 5.2.4, 5.2.5 | `query-parser.mts`, `replace-query.mts`; quote `utils.js` |
| R6 | P4 Zod 4 coercion table, issue shape, `flattenError`, deprecated `.flatten()` | 5.2.4, 5.2.5 | `query-coerce.mts`, `validate-basic.mts`; typings line cited |
| R7 | P10 typed requests, five generics | 5.2.5 | `typed-request.mts`, saved `tsc` output; typings line cited |
| R8 | P9, P14 prefix rules, `case sensitive routing`, `""`, `"v1"` | 5.2.8 | `prefix.mts`, `two-versions.mts` |
| R9 | P8 HEAD and OPTIONS differences, `HEAD /orders/export` runs the handler (**add a counter to prove it**) | Lab A, Lab B | the differences script; `create-app.test.mts` |
| R10 | P11 client abort and the no-socket run | 5.2.3, 5.2.9 | `client-left.mts`, `no-socket.mts` |
| R11 | P12 list pages, update keeps its place, error texts | Lab A, Lab B | the lab's suite and `lab-a-differences.mts` |
| R12 | P13 callback throw exits 1 through the Part 04 handlers | 5.2.3 | `callback-throw.mts` (child; exit code printed) |
| R13 | P15 baseline 620 / 281 / 33 and the lab counts 656 / 669 / 287 / 76 | Lab A, Lab B | `npm test`, `node --test server/test/`, `node --test api-express/test/` |

## Risks

- **A closed section's attribution.** 5.1.7 says the `finalhandler` source "shows" the
  declared-length wait; the run with a custom handler proves the parser waits first. The
  plan does **not** edit 5.1.7 (closed); 5.2.3 states the correction in one sentence.
  **Needs the author if they want 5.1.7's template edited** (D54, report).
- **Zod coercion surprise in a lab test.** A test that expects `limit=0x10` to be rejected
  must run on the regex schema, not `z.coerce`; the table in 5.2.4 keeps both rows.
- **The list reads the whole log per page.** `readPage` is `O(n)` per request over a file
  that grows; said once in Lab B's limits (Part 06 owns indexes); no test measures it.
- **`req.query` replacement is a workaround.** `Object.defineProperty` on `req` works in 5.3.0;
  a later Express could make it non-configurable. Mitigation: the `replace-query` run is a
  test in `validate.test.mts` (it fails loudly), and the section says "verified on 5.3.0".
- **The suite signature change touches the Part 04 contract test.** Both contract tests are
  5.1 files; the Part 04 server's behaviour and source do not change; if a scenario cannot
  be built the same way for both servers (a failing store is an option of `OrderServerOptions`
  for both), the writer reports and the scenario is dropped, not faked.
- **HEAD on `/orders/export`** streams the log to nowhere (P8). Not fixed (Express answers
  HEAD from GET by design); disclosed in 5.2.3's list of what the layer does not cover and
  in Lab B's limits; Chapter 7.1 owns HTTP semantics.
- **Test time.** The suite grows by 15 cases that each start a server; the Lab A writer
  re-runs `npm test` and reports the duration (baseline 28 s); no test depends on timing
  tighter than the 5 s tolerance stated in the declared-length case.
- **Word budget.** Nine core sections at 260-370 words each carry a table or a run; the 5.x
  fix pass adds about 900; the key's hard stop is 1,450 and the trim order is above.

## Decisions taken in this plan (also in course/decisions.md)

- **D46** 16 files, 5,850 planned prose words (Part plan budget 6,400; 550 under on purpose
  to leave about 1,050 words for the fix pass under the 7,000 cap); the key is budgeted at
  1,400 with a hard stop at 1,450; non-key sections expected at 90 to 95% of target.
- **D47** Generated sections continue (D18): the writer of 5.2.01 copies the builders from
  `examples/5.1/` into `examples/5.2/`; no change to CLAUDE.md or the style guide.
- **D48** The error layer reuses `handleError`, `mapError` and `HttpError` from
  `server/src/http/` unchanged; a small `toKnownError` adapter turns the body-parser (and
  `http-errors`) shape (`status`, `type`) into `HttpError`; one function answers; the layer
  never reads `NODE_ENV` and never copies `err.body`.
- **D49** Validation is Zod 4 in a `validate({ params, query, body }, codes?)` middleware
  typed by its schemas; failures are a `RequestValidationError` (an `HttpError`, 400) whose
  message is the issues as `path: message` joined by `; ` (the core's format, so
  `INVALID_ORDER` bytes do not change); no `issues` array in the body (error-format
  policy: Chapter 7.1); `req.query` is replaced by `Object.defineProperty` (a getter),
  `req.params` and `req.body` by assignment.
- **D50** The body schema is an adapter over `parseSupplierOrder`; `supplierOrderSchema`
  stays unexported and `src/` unchanged (the 1.8.8 export-name contract test would
  otherwise change).
- **D51** Query numbers use a regex, `transform(Number)` and `pipe(z.int()...)`, not
  `z.coerce.number()` (P4: `0x10`, `1e2`, ` 7 ` pass coercion); unknown query keys are
  **stripped**; the `query parser` stays `simple`.
- **D52** `GET /orders?limit&cursor` pages over the log lines: position (first appearance)
  rides in the cursor's `createdAtMs` field, `id` is the ref; `pageAt` takes the page; the
  service checks the cursor's id is the ref at that position (`AppError("INVALID_INPUT")`:
  a consistency check, not a signature, Chapter 8.11). Default limit 20, maximum 100.
- **D53** The shared suite takes a **scenario** (`normal`, `small-limit`, `failing-put`,
  `failing-export`) and `features.list`; six new cases run on both servers and three list
  cases on Express; the 405 table is per feature; both contract tests and the fixture change.
- **D54** The declared-length wait is closed by a `declaredLength(limit)` layer before the
  parser (the Part 04 `readBody` rule); a chunked body over the limit still waits (disclosed,
  Part 08); 5.2.3 corrects 5.1.7's attribution (the wait is body-parser's `dump`) **without
  editing 5.1.7**; the author may order an edit of 5.1.7's template.
- **D55** Structure: `orders/{router,controller,service,repository,schemas}.mts` under
  `createApp(deps)` (`repository`, `logger`, `bodyLimit`, `prefix`); `createExpressApp(
  options)` stays as the adapter; `/health` is a small router outside the prefix; `prefix`
  must be `""` or `/segment...` (a `RangeError` at start, P14); the app enables `case
  sensitive routing` and `strict routing` (P9); the error layer is mounted last.
- **D56** Test target +49 (about 669); Lab A +36 (656), Lab B +13 (669); `node --test
  server/test/` 287; `node --test api-express/test/` 76.
- **D57** Testing: stubs for middleware (no server), a hand-written fake repository for the
  service, port 0 with `fetch` for the app; the hand-built `IncomingMessage` run is shown once
  and not used; `supertest` is named (Chapter 10.4), not installed (D17).
- **D58** `Request` has **five** type parameters (the fifth is `Locals`); the chapter says
  "four, and a fifth for `res.locals`", not "four", as the Part plan wrote.
- **D59** `HEAD` stays a documented difference (Express answers from `GET`; Part 04 answers
  405) and is pinned by a test in Lab B, not made the same; `OPTIONS` is already equal and is
  not added to the suite.

## Consequences

- **For 5.3 and 5.4**: Nest receives the same contract; the error layer, the query schema and
  the body adapter are the by-hand versions of the exception filter and the validation pipe;
  5.4 reuses `listQuery` and `orderBody` **as the schemas** (the adapter is the shape a Zod
  DTO replaces) and the same six error cases and three list cases of the shared suite
  (`features.list: true`); 5.3 wraps the file store in a provider (the repository of Lab B is
  the by-hand version of that boundary, and 5.7 turns it into a port).
- **For 5.5**: `toKnownError` and `errorHandler` become `AppExceptionFilter` over the same
  `mapError`; the declared-length guard becomes a Nest middleware or a body-parser option of
  the adapter (5.5 decides and measures).
- **For 5.6 and 5.7**: the repository's `list` and the cursor's position are what a tenant
  prefix and a SQL `ORDER BY` replace; the service's cursor check stays.
- **For Part 07**: pagination design, the cursor format and error-format policy start from
  the `limit`/`cursor` query and the `{ error: { code, message } }` body of this chapter.
- **For Part 08**: the declared-length guard, the chunked-body gap, `query parser:
  extended` with `allowPrototypes` and `trust proxy` are the named security settings.
- **For the test counts of 5.3 to 5.10**: every Part plan target after 5.2 moves up by 35
  (669 against 635 for 5.2's end); each chapter records its real numbers.
