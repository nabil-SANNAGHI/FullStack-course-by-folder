# Chapter 5.5 — The Request Pipeline: Middleware, Guards, Interceptors, Pipes & Filters

Status: approved (automatic, 2026-12-30)

Part: 05 (fifth chapter). Binding: course/plans/part-05.md (term ownership section 3,
allowed-before-taught section 4, lab arc section 6, decisions D1-D17), the Chapter 5.1 to 5.4
outcomes (course/plans/chapter-5.1.md to chapter-5.4.md, reviews/chapter-5.1.md to
chapter-5.4.md, D18-D165) and course/plans/section-brief-part-05.md. Written 2026-12-30 on
Node.js 26.14.0 against the tree at the end of Chapter 5.4 (`cd acme-orders && npm test` 669 of
669 then `npm run test:nest` 64 passed and 13 skipped, `node --test server/test/` 287, `node
--test api-express/test/` 76: the baseline of the 5.4 review, not re-run in this planning pass
because no `acme-orders` file changed; the prototype below ran the Nest, server and Express
contract suites on a **copy**). Standing author delegation: approved automatically; every open
decision took the planner's recommendation and is logged in course/decisions.md as D166 to D184.

Prerequisites (cross-referenced, never re-taught): 1.2.5 (a handler is a thin edge), 1.7.3 and
1.7.4 (try/catch and failures as values), 1.12.7 (trust boundary), 3.8.8 (the session stub and
the optimistic check), 3.8.9 (the proxy is not the authorisation boundary), 4.6.7
(`AsyncLocalStorage`), 4.7.4 (body caps), 4.8.8 (the error-to-response mapping, `mapError`),
5.1.4 (the middleware contract), 5.1.7 (body parsing), 5.1.11 (`describeOrderApi`), 5.2.2 to
5.2.5 (error middleware, the paths that skip the handler, validation middleware), 5.3.3 (decorators
and metadata), 5.3.5 to 5.3.6 (custom providers, modules), 5.3.10 (the testing module), 5.4.2 to
5.4.10 (controllers, parameters, `@Res`, `StreamableFile`, the schema pipe, the Parse pipes, the
serializer interceptor). Forward (one plain sentence each, "Chapter"): 5.6 (`@nestjs/config`,
request context and tenant resolution from the token), 5.7 (the repository port), 5.9
(`ExecutionContext` for RPC and WebSocket, microservice pipes), 5.10 (Fastify, `Logger`, `helmet`
and CORS wiring), Part 08 (real authentication, sessions, CSRF), 10.4 (`supertest`).

## Scope

One idea carries the chapter: **a Nest request is not one function call but a fixed chain of
declared steps, each with one job and one place to bind it; the chain's order is the
chapter's contract, and a guard, a pipe or a filter that is not bound where the request passes
does nothing, silently**. The order follows what the reader needs at each step. **First the
map** (the six elements and the order a request passes them, proved with a recording run).
**Then the steps in order of arrival**: middleware (the Express code the reader already knows,
mounted by Nest), guards (who may pass; `ExecutionContext`; 401 against 403; fail closed), the
metadata and custom decorators that guards read (`Reflector`, `@Public()`, `@Roles()`,
`createParamDecorator`, `applyDecorators`), **the minimum of Observable and RxJS** that an
interceptor needs, interceptors (around the handler: log, time out, map, short circuit),
**custom pipes** (`PipeTransform`, `ArgumentMetadata`, one pipe for every parameter), and
**exception filters** (`@Catch`, `ArgumentsHost`, the catch-all that turns every failure into
the contract's shape). **Last the binding** (`APP_*` tokens against `app.useGlobal*`, dependency
injection into global providers, and testing a global guard). It ends in two labs on
`acme-orders/api-nest/`: **Lab A** the guard, the two interceptors, the contract pipe and the
exception filter, each with its tests, and a `PipelineModule` that binds them globally; **Lab
B** the functional middleware, the 405 fallbacks, the route-scoped body parser, the order
recording test and the **shared suite with all 24 cases, no skips (plus 5 auth cases of its
own)**, closing the 13 skipped cases of 5.4.12.

The chapter pays the carry-overs of 5.4: custom pipes beyond the built-ins (5.5.8), guards and
global pipes (5.5.4, 5.5.8, 5.5.10), the 13 skipped suite cases and the 10 DIFF rows of the Lab B
table (Lab B), `mapError` and exception filters (5.5.9, Lab A), interceptors with the
serializer's neighbours and `@Res` (5.5.7), `ExecutionContext` (5.5.4) and the minimum of
Observable (5.5.6).

**Out of scope, named with the owning chapter**: real authentication, sessions, JWT, password
hashing, CSRF (Part 08: the guard reads **stub tokens only**, the Part plan's auth rule D5);
`@nestjs/config` and tenant resolution (5.6); the repository port (5.7); microservice and
WebSocket pipelines (5.9, `ExecutionContext` is shown for them in a sentence); Fastify, `Logger`
and `helmet` (5.10; Nest 12.8.0's typings also export `SecurityHeadersOptions`,
`CsrfProtectionOptions`, `CookiesOptions` and `return503OnClosing`, named only); rate limiting
and caching (`CacheInterceptor` is named, not run); a metadata-driven route table.

## Sources and what could not be fetched

`docs.nestjs.com` is unreachable through the proxy (Part plan section 5), so **no Nest guide
page was read**. Every fact below comes from (1) a run on the pinned versions
(`examples/5.5/plan-probes/`, table "Verified facts"), (2) files shipped in the installed
packages (`@nestjs/core/helpers/execution-context-host.js`, `@nestjs/common` typings for
`ArgumentMetadata`, `ArgumentsHost`, `ExecutionContext`, `NestInterceptor`, `PipeTransform`,
`ExceptionFilter`, `NestApplicationOptions`; `@nestjs/core` `Reflector`, `APP_*` constants) and
(3) the registry. A statement that would need a guide page is written "recalled, verify at
`https://docs.nestjs.com/<page>`" and names the page: `/middleware`, `/guards`,
`/interceptors`, `/pipes`, `/exception-filters`, `/custom-decorators`, `/fundamentals/execution-
context`, `/faq/request-lifecycle`. RxJS operators are verified against the installed 7.8.2
(typings and runs), `https://rxjs.dev/api` is "recalled, verify". Nest's own error text is
real output.

## Versions

Rows of course/versions.md the chapter's `::: version` boxes use: Node.js 26.14.0, TypeScript
6.0.3, `@types/node` 26.6.6, `@types/express` 5.0.6, Express 5.3.0, Zod 4.6.7, NestJS
(`@nestjs/common`, `core`, `platform-express`, `testing`) 12.8.0, `reflect-metadata` 0.2.2,
RxJS 7.8.2. **No version changes and no new dependency**: the probe install printed
`v26.14.0 tsc 6.0.3 nest 12.8.0 rxjs 7.8.2 express 5.3.0 zod 4.6.7` (`00-versions-output.txt`);
RxJS is already a dependency of `@nestjs/core`. The `::: version` boxes of this chapter carry
the 12.8.0-specific facts: the `schema` key of `ArgumentMetadata`, `Reflector.createDecorator`,
`routeResolutionStrategy` and `routeConflictPolicy`, and the order of `APP_*` against
`useGlobal*`.

## Verified facts already in hand (plan probes; leads, not facts)

Saved under `examples/5.5/plan-probes/` (`README.txt` says how: `run-probes.sh` installs the
pinned set in a `mktemp -d` folder removed on exit, touches no `package.json`, compiles the
`*.mts.txt` sources with `tsc` (the repository's strict options plus the two decorator flags,
exit 0) and writes `NN-name-output.txt`; **run twice with identical output**; every server
listens on port 0; the last line of each run is a `pgrep` that printed nothing). The lab
prototype runs through `lab-prototype/apply-and-run.sh` on a **copy** of `acme-orders` (the live
tree is untouched; run twice, identical). **A number or an output here is one run; each section
writer re-runs into `examples/5.5/` and prints its own saved run.**

| # | Probe (saved output) | What it showed (Node.js 26.14.0, Nest 12.8.0, TypeScript 6.0.3) |
| --- | --- | --- |
| P1 | 01-order | **Order of a request**: `app.use` middleware, then consumer middleware, then guards (`APP_GUARD` providers, then `useGlobalGuards`, then controller, then method), then interceptors before (same sequence), then pipes (`APP_PIPE`, `useGlobalPipes`, controller, method, parameter; each pipe runs once per piped argument), then the handler, then interceptors after in **reverse**, then the exception filter. An interceptor sees the error path (`catchError`) **before** the filter. A method-level filter beats a global one. |
| P2 | 02-middleware | `forRoutes('*')`, `'{*splat}'` and `{ path: '*splat', method: ALL }` all work (no warning printed) and **run on a 404 and on a wrong-method request**. `forRoutes(Controller)` does **not** run on a 404 or a wrong method. `forRoutes("orders/:ref")` runs for every method of the path, including a `DELETE` that has no route. `forRoutes({ path, method })` is method-specific. `exclude("health")` works. A class middleware with constructor injection works. |
| P3 | 03-context-errors | A context started by a middleware (`AsyncLocalStorage`, 4.6.7) reaches the guard, the interceptor before and after, the handler after an `await`, the pipe and the filter. **An error thrown or passed to `next` by a consumer or `app.use` middleware (sync throw, `next(err)`, `next(new HttpException)`, async reject, `throw "string"`) never reaches a guard and arrives at a global `@Catch()` filter as the raw value.** With no filter: 500 `{"statusCode":500,"message":"Internal server error"}`, but an `HttpException` keeps its status (418). With `bodyParser: false`: an `app.use` before `useBodyParser` sees no body, one after sees the parsed body, consumer middleware sees the parsed body. |
| P4 | 04-guards | A default-deny `APP_GUARD` with `@Public()` and `@Roles()` works. `return false` answers **403** `{"message":"Forbidden resource","error":"Forbidden","statusCode":403}`; a bare `UnauthorizedException()` answers **401** `{"message":"Unauthorized","statusCode":401}`; an object body is sent verbatim. **An unknown path with no token is 404 (guards do not run when no route matches).** With a bad JSON body and no token the answer is **400** (the body parser runs before the guard). **`@UseGuards` on one controller leaves a second controller open (opt-in fails open).** `Reflector.get` reads one target; `getAllAndOverride` returns the first defined value of `[handler, class]`; `getAllAndMerge` concatenates arrays (`["method","class-a","class-b"]`) and gives `[2,1]` for scalars. `Reflector.createDecorator<T>()`, `createParamDecorator` with data and `applyDecorators` work. |
| P5 | 05-interceptors | `timeout(60)` with no `catchError` reaches the filter as a raw `TimeoutError`; **the handler keeps running after the timeout answer** (`finishedLate: true`). A mapped `ServiceUnavailableException` reaches the filter. `retry(2)` calls the handler 3 times. A short circuit (`of(x)`) means the handler does not run. A handler returning `of(1,2,3)` answers `3` (the last value); `from([[1,2,3]])` answers `[1,2,3]`. An async `intercept` works. **A pipe's `BadRequestException` is seen by the interceptor's error path** (pipes run inside `next.handle()`). `StreamableFile`: the `tap` runs when the handler returns, before the stream is read. A never-completing Observable is torn down on client abort. **A guard refusal and an unknown path are not seen by an `APP_INTERCEPTOR`.** |
| P6 | 06-pipes | Of six decorated parameters a pipe saw **four**: `@Body`, `@Query`, `@Param` and the custom decorator; **`@Headers` and `@Req` are not piped**. The metadata keys are `metatype, type, data, schema` (`schema` is new in 12.8.0). A global `APP_PIPE` `StandardSchemaValidationPipe` with only the `schema` option validates (strips `extra`; a bad body is a 400 list). A pipe that throws a plain `Error` gives 500; one that throws `BadRequestException` gives 400. |
| P7 | 07-filters | A catch-all filter sees: a handler's `NotFoundException({ error: { code } })` (response verbatim), a plain `Error` and a string (raw), **the router's 404 as `NotFoundException` with `{ message: "Cannot GET /nowhere" }`**, a wrong method with no fallback as 404 `Cannot DELETE /u`, **bad JSON as `BadRequestException` whose `cause` is the body parser's `SyntaxError`** (`status 400`, `type entity.parse.failed`), **a body over the limit as `HttpException` 413 (`"request entity too large"`) with `cause` `PayloadTooLargeError`** (`entity.too.large`), a bad `%` as `BadRequestException` with `cause` `URIError`. **Stream failures (before the first byte: 400 text; after the first chunk: a client `TypeError`) never reach the filter.** An `@All(":ref")` fallback that throws `MethodNotAllowedException` answers 405 and a header set before the throw persists. **Registration order: the last registered matching filter is checked first**: `[catch-all, HttpException]` sends an `HttpException` to the specific one; `[HttpException, catch-all]` is shadowed by the catch-all (the same with `APP_FILTER`). **`useGlobalFilters` beats `APP_FILTER`.** A method-level `@Catch(NotFoundException)` handles only that. `HttpAdapterHost` (`reply`, `setHeader`, `getRequestUrl`) works; `BaseExceptionFilter` delegation gives the built-in 500 for a plain `Error`. |
| P8 | 08-binding-testing | An `APP_GUARD` declared in a module with no controller applies to a controller in another module (403). `app.useGlobalGuards(new G(app.get(Reflector)))` works, but a hand-built instance gets **no injection** unless passed by hand. **In a testing module an `APP_GUARD` provider survives while `useGlobalGuards` set in `main.ts` does not.** **`overrideGuard(Class)` does not replace a guard bound with `{ provide: APP_GUARD, useClass: G }`** (still 403); `{ provide: APP_GUARD, useExisting: G }` with `providers: [G]` plus `overrideProvider(G)` works (200). |
| P9 | 09-execution-context | HTTP: `getType()` is `"http"`, `getClass().name`, `getHandler().name`, `getArgs().length` is 3, `getArgByIndex(0)` is the request, `switchToHttp().getResponse()` and `getNext()` work. `ExecutionContextHost` is importable from `@nestjs/core/helpers/execution-context-host.js`; RPC and WebSocket contexts were built by hand: `switchToRpc().getData()` and `getContext()`; `switchToWs().getClient()`, `getData()` and `getPattern()`. `ContextType` is `'http' \| 'ws' \| 'rpc'`. |
| P10 | 10-route-options | In the 12.8.0 typings: `routeResolutionStrategy: 'specificity'` makes `:ref` declared before `export` answer `export`; `routeConflictPolicy: { shadow: 'error' }` fails the boot (`Conflicting HTTP routes detected`); `duplicate: 'error'` did not fail for an `@Get` and `@All` pair. **Both are off by default**, so route order still decides (5.4.2). |
| P11 | 11-multiple | Several providers under one `APP_*` token run in provider order inside a module and in module import order: guards A, B, C; **the first registered interceptor is the outermost**. |
| P12 | 12-rxjs-minimum | Observables are **cold**: not subscribed means not run, and each `firstValueFrom` re-runs. `firstValueFrom(of(1,2,3))` is 1, `lastValueFrom` 3; `firstValueFrom(EMPTY)` rejects with `EmptyError` (`{ defaultValue }` avoids it). `catchError` with `throwError` maps; `catchError` returning `of("fallback")` recovers. `retry(2)` succeeds after 3 attempts; `timeout(20)` gives `TimeoutError`; `from(promise)` works. |
| P13 | 13-unhandled-log | An unhandled `Error` gives the built-in 500 and logs `ERROR [ExceptionsHandler] Error: secret detail` plus the stack through Nest's `Logger`; with `logger: false` nothing is logged and the 500 is silent. An `HttpException` keeps its status and body. |
| P14 | 14-lab-prototype (copy of `acme-orders`) | **The shared suite on Nest with the pipeline gate removed, `auth: true` and the header `Bearer tok-ana`: 29 registered, 29 pass, 0 skipped** (24 contract cases, so all 13 skipped cases close, plus 5 auth cases). `tsc -p api-nest` clean. Server contract 21, Express contract 24 (unchanged). All Nest tests: 83 registered, 83 pass, 0 skipped **after 12 existing 5.4 tests were edited** (list below). Filter rows carry `requestId`; a 401 and a 404 carry `x-request-id`; a slow `put` with a 30 ms deadline answers 503 `{"error":{"code":"TIMEOUT"}}` **and the order is stored after the answer** (`stored after the answer: true`). |

**P14 detail.** The 13 skipped cases that now pass: 405 with `Allow` x4 (`DELETE /orders` is
`GET, POST`; `POST /health`, `POST /orders/PO-1`, `POST /orders/export`), BAD_JSON, the 413
`BODY_TOO_LARGE` shape, the declared-length answer at once, BAD_URL, the failing store's 500
`INTERNAL` with no message, the unknown path 404, the trailing slash and case 404s, the request
id echoed, the request id becomes a UUID. The 5 auth cases: no or unknown token is 401
`UNAUTHENTICATED`; `/health` is public; a shopper (`tok-bo`) is 403 `FORBIDDEN` on `export` and a
staff member (`tok-ana`) 200; a refused `POST` stores nothing; an unknown path is 404 with no
token. **The 12 existing tests that must change** (measured: 11 failed before the edits, 1 more
after the error body gained `message`): `host-settings.test.mts` x5 (401 without the token),
`nest-host.test.mts` x1 (the log rows now include `handled`), `orders-controller.test.mts` x5
(the test module has no `PipelineModule`, so there is **no global pipe and a bad body answers
201**; and the unknown-ref body now carries `"message":"Not Found"`), `binding.test.mts` x1 (its
rule "every schema has a pipe on the parameter" must accept an `APP_PIPE`: it asserts that
`PipelineModule` provides one). The fixes were small (a `bearer` header constant, an import of
`PipelineModule`); the **Lab A writer repeats them and prints the diff**.

`proto-diff` (the 5.4.12 table's probes against the prototype, with `Bearer tok-ana` where the
route is guarded): `HEAD /health` 200 (Express answers `HEAD` from `GET`), `OPTIONS /health` 405
`Allow GET`, `POST /health` 405 `Allow GET`, `/health/`, `/HEALTH`, `/nope` and `/orders/` 404
`NOT_FOUND`, `GET /orders` 200 (a route the Part 04 server does not have), `DELETE /orders` 405
`Allow GET, POST`, `POST /orders/PO-1` and `/orders/export` 405 `Allow GET`; **with no token
`DELETE /orders` and `POST /orders/PO-1` are 401** (the fallback routes are guarded).

### Plan facts that the probes contradict or extend (the Part plan, a closed section or a first belief said otherwise)

1. **`useGlobal*` does not run before `APP_*`**: the Part plan and the usual recall put the
   `app.useGlobal*` bindings first. In 12.8.0 the `APP_GUARD`, `APP_INTERCEPTOR` and `APP_PIPE`
   providers run **first** and `useGlobal*` second; for filters `useGlobalFilters` **beats**
   `APP_FILTER` because the last registered is checked first: P1, P7, D168. The book states
   what the run shows and never "the documented order".
2. **5.4's D126 body parsing is replaced.** 5.4.12 sets `bodyParser: false` and a global
   `useBodyParser("json", { limit })`. A global parser reads the body of a `POST /health` before
   routing, so `POST /health` with bad JSON answers 400 `BAD_JSON`, not the 405 the contract
   wants (3 contract cases failed in the prototype). The lab instead keeps `bodyParser: false`
   and mounts **`express.json({ limit })` as consumer middleware for `{ path: "orders", method:
   POST }`**, after `declaredLength(limit)`; the 413 body is then the contract's own, not Nest's
   `"request entity too large"`: P7, P14, D169. 5.4.12 is closed and not edited; its
   chapter-state copy keeps the old `nest-host.mts`.
3. **A global body parser also hides the request id and every pipeline step**: with Nest's
   default `bodyParser: true` in a testing module the id middleware's `x-request-id` is missing
   from a 400 and `POST /health` with `{` answers 400: testing apps must pass `bodyParser:
   false` (the `proto-check` run; Lab A's helper does).
4. **Guards do not run on a path that no route matches**, and an unknown path is 404 whatever
   the token: P4. "Default deny" is a rule over **routes**, not over the URL space.
5. **Middleware bound to a controller does not run on its 404 or 405**; bound to `"{*splat}"` it
   runs for every request, which the request-id and the context need: P2, D170.
6. **`overrideGuard` cannot replace a guard bound with `APP_GUARD useClass`** (still 403); the
   binding in the lab is `useExisting` plus `overrideProvider` so a test can replace it: P8,
   D173. 5.3.10 names `overrideGuard` ("Chapter 5.5"); the section says what it does and what it
   does not.
7. **The Part plan's budget for 5.5 (6,600 prose words, ten core sections, 17 files) is
   replaced** by the author's brief: 16 files, nine core sections, at most 6,200 words (D166).
8. **The Part plan's "D4 (auth)" is D5** (D4 is validation); the stub-token rule that binds
   this chapter is D5 (D167).
9. **5.4.12's Lab B table has 10 DIFF rows, not 13**; the 13 is the number of skipped suite
   cases. After the prototype's changes **3 rows still read DIFF and are correct**: `HEAD
   /health` (Express answers `HEAD` itself), `GET /orders` (a route the Part 04 server lacks)
   and `DELETE /orders` (`Allow GET, POST` against `POST`): D177.
10. **5.4.2's "order decides which route wins" has two 12.8.0 options that change it**
    (`routeResolutionStrategy`, `routeConflictPolicy`), both off by default: P10. This is an
    **erratum candidate for 5.4.2** (closed, not edited); 5.5.2's version box states it, and the
    review of 5.5 may decide whether to add one sentence to 5.4.2 (D183).
11. **`StandardSchemaValidationPipe` needs no custom pipe at the global level** (P6): a global
    `APP_PIPE` of it with only the `schema` option validates. The lab still writes a custom
    `ContractPipe`, because the contract needs three codes (`INVALID_ORDER`, `INVALID_QUERY`,
    `INVALID_PARAM`) chosen by `metadata.type`: a **reason**, not a need for custom pipes: D171.
12. **Stream failures never reach a filter** (P7) and **the timeout does not cancel the
    handler** (P5): two limits the book states before the lab relies on the filter and the
    interceptor.
13. **The tenant in the stub token is not wired**: the logging rows' `tenantId` is `unknown`
    even with `tok-ana` (the access middleware reads `x-tenant-id`); matching the token's
    tenant to the header is 5.6's tenant resolution: D175.

## Sections (16)

Sixteen files, the anatomy of 5.1 to 5.4 (one why, **nine** core, two labs, clinic, exercises,
one questions file, one answers file): `5.5.01` to `5.5.16`, written to
`book/05-express-nestjs/`. **The Part plan's ten core sections and 17 files are reduced to nine
and 16 (D166)**: `ExecutionContext` is taught inside the guard section (5.5.4, with one sentence
on RPC and WebSocket for 5.9), and the "pipeline order" section is the chapter's map and also
holds the binding-level vocabulary; the `APP_*` tokens get their own section (5.5.10).

| # | Section | File | Anatomy item | Words | Ceiling |
| --- | --- | --- | --- | --- | --- |
| 1 | Why this matters, objectives, prerequisites | 5.5.01-why-this-matters.md | 1, 2 | 190 | 205 |
| 2 | The request pipeline: six elements and their order | 5.5.02-pipeline-order.md | 3 | 380 | 410 |
| 3 | Middleware in Nest | 5.5.03-middleware.md | 3 | 360 | 389 |
| 4 | Guards and the execution context | 5.5.04-guards-execution-context.md | 3 | 370 | 400 |
| 5 | Metadata, `Reflector` and custom decorators | 5.5.05-metadata-decorators.md | 3 | 350 | 378 |
| 6 | The minimum of Observable and RxJS | 5.5.06-observable-minimum.md | 3 | 300 | 324 |
| 7 | Interceptors | 5.5.07-interceptors.md | 3 | 370 | 400 |
| 8 | Custom pipes | 5.5.08-custom-pipes.md | 3 | 340 | 367 |
| 9 | Exception filters | 5.5.09-exception-filters.md | 3 | 400 | 432 |
| 10 | Global binding, injection and testing | 5.5.10-global-binding-testing.md | 3 | 340 | 367 |
| 11 | Guided lab A: guard, interceptors, pipe and filter | 5.5.11-lab-guard-filter.md | 4 | 400 | 432 |
| 12 | Guided lab B: middleware, 405, order and the full suite | 5.5.12-lab-middleware-suite.md | 4 | 390 | 421 |
| 13 | Common mistakes and debugging clinic | 5.5.13-common-mistakes.md | 5 | 230 | 248 |
| 14 | Exercises (6) | 5.5.14-exercises.md | 6 | 130 | 140 |
| 15 | Interview (10) and quiz (9) | 5.5.15-interview-quiz.md | 7, 8 | 250 | 270 |
| 16 | Summary, cheat sheet, further reading, answer key | 5.5.16-summary-answer-key.md | 9, 10 | 1,400 | 1,450 (hard stop) |

Total **6,200** prose words (headings count), **at the author's cap of 6,200 (D166) and below
the Part plan's 6,600**. Lessons from 5.1 to 5.4 applied: sections land at **90 to 95% of
target**, the key needs **about 1,400** (ten interview notes of 100 or more words by the D44
count are about 1,014 words and the rest of the key about 390; 5.4's key landed at 1,443), and the
review's fix pass added **200 to 1,100** words (5.1 about 900, 5.2 about 385, 5.3 about 209, 5.4
about 290 net after the key was trimmed). So the **non-key sections total 4,800** and are
expected to land at about 4,350 to 4,570; the key at 1,400 to 1,450; **expected draft 5,750 to
6,020; the chapter must land at or below 6,300 before review and at or below 6,950 after it**,
leaving about **650 words for the fix pass under the 7,000 cap**. **The key's hard stop is 1,450
words of prose: if its prose would pass 1,450, its writer reports before writing more.**
Ceilings are +8% of the target; writers land on target, not on ceiling.

**Trim order** if the chapter lands over 6,300 after the writers return (never merge a core
section away; each teaches one idea): (1) 5.5.9's `BaseExceptionFilter` and `HttpAdapterHost`
runs to one sentence each (keep the catch-all and the registration-order run); (2) 5.5.5's
`getAllAndMerge` run to a sentence (keep `getAllAndOverride` and `createParamDecorator`); (3)
5.5.4's RPC and WebSocket `ExecutionContext` sentence deleted; (4) 5.5.3's class-middleware run
to a sentence (keep the functional form and `forRoutes`); (5) 5.5.7's `retry` and
`StreamableFile` neighbour rows to a sentence (keep timeout, logging, the short circuit and the
`@Res` neighbour).

All sixteen files are **generated** from committed templates as 5.1 to 5.4 did (D18, D47, D83):
the writer of 5.5.01 copies `examples/5.4/build-section.mjs`, `build-key.mjs`,
`check-blocks.mjs` and `samples.mjs` into `examples/5.5/` (chapter number and names list
changed; `check-blocks.mjs` reads `examples/5.5`, `acme-orders`, `course` and the chapter-state
folders of 5.1 to 5.5), puts templates in `examples/5.5/templates/`, and starts every generated
file with `[//]: # (Generated by build-section.mjs from templates/...; edit it.)`. CLAUDE.md and
course/style-guide.md already say "4.7-5.x": **no edit to either for the builders**.

### Running the Nest examples (D135, reused; written by the writer of 5.5.2, the first section
that runs a 5.5 example)

The runner is reused: `node scripts/run-nest-example.mjs examples/5.5/<file>.mts`. The writer
adds `"5.5/**"` to the `exclude` of `examples/tsconfig.json`, extends
`examples/tsconfig.nest.json`'s `include` and `examples/tsconfig.nest.build.json` to cover
`5.5/**/*.mts`, and changes the Nest `pattern` of `scripts/typecheck-examples.mjs` to
`examples/{5.3,5.4,5.5}/**/*.mts` (`node scripts/typecheck-examples.mjs` must print three `ok`
lines). The plan-probes folder is all `.txt`, `.sh` and `.json`: ignored by every config (`git
status` and the typecheck confirm). **No example installs anything**; RxJS 7.8.2 resolves from
the root `node_modules`. The runner compiles with decorators; a plain `.mts` example (no
decorators) runs with `node`.

### Section detail

Each core section follows the nine teaching steps of course/style-guide.md section 2, with the
lessons of the 5.1 to 5.4 reviews: **step 1 states what breaks (a symptom the reader would
see)**, **step 7 is a real broken-code walkthrough with a saved run in every core section**, **a
`::: version` box in every core section**, every term defined or cross-referenced before use
(the "Terms" table fixes where), **no cause stated as fact without a saved run or a quoted
source line**, and **every API an example or an exercise uses is taught earlier in this chapter
or in a closed one** (the writer greps the book). Examples live in `examples/5.5/` and print no
port, pid, `Date`, absolute path, `+Nms` log suffix, duration or stack frame; each Nest example
creates its app with `{ logger: false, abortOnError: false, bodyParser: false }` where the body
matters (P14: the default body parser changes what the pipeline sees), closes it in `finally`,
uses port 0, calls with `fetch` under `AbortSignal.timeout`, and runs under `timeout`; each probe
script ends with `pgrep -f '^[^ ]*node .*examples/(5.5|dist/5.5)/'` printing nothing. Each
example has a saved `*-output.txt` (and `-output-run1.txt` where a number varies), a pasted
block equal to the saved file line for line (`check-blocks.mjs`), and one `probe-*.sh` per
section that runs its examples twice. Examples do not import `acme-orders`: a cut copy
(`examples/5.5/order-cut.mts`: a controller, a stub token table `tok-ana` (staff) and `tok-bo`
(shopper), an in-memory list) stands in where a section needs one; the labs use the real files.
**A recording helper** (`examples/5.5/record.mts`: `trace(name)` pushes to an array, one line per
call, printed in the order they happen) is written in 5.5.2 and reused.

1. **Why this matters, objectives, prerequisites** (190). Scenario with symptoms: the Nest app of
   5.4 answers `POST /health` with 404 and Nest's default error body, a bad JSON body with
   Nest's text, and a handler error with `Internal server error`; 13 cases of the shared suite
   are skipped; and every route is open to anyone. Eight questions, each answered later: in what
   order a request meets the elements (5.5.2); what middleware can and cannot see (5.5.3); how a
   guard decides and what it answers (5.5.4); how a route says "public" or "staff" and a
   handler asks for the caller (5.5.5); what an Observable is, as much as an interceptor needs
   (5.5.6); what wraps a handler (5.5.7); how one pipe serves every parameter (5.5.8); where
   every failure ends and in which shape (5.5.9). Four objectives (state the order and prove it
   with a recording; write a default-deny guard and the metadata it reads; write an
   interceptor, a pipe and a filter and bind them globally; run the full shared suite on
   Nest). `::: version` box (Versions).
2. **The request pipeline: six elements and their order** (380). Step 1: a team adds a guard, a
   pipe and an interceptor, and a log line appears before the 401: which one ran first? Intuition:
   an airport: check-in (middleware), the gate (guard), the bag scan on the way in (interceptor
   before), the customs form check (pipe), the destination (handler), the scan on the way out
   (interceptor after), and the help desk for whoever was stopped (filter). Defines **request
   pipeline**, the **six elements** in order, **binding level** (global, controller, method,
   parameter) and what each element can see (P1). One recording run prints the order for a
   request with every element bound at every level (`order.mts` with `trace`): middleware,
   guards (global, controller, method), interceptors in, pipes, handler, interceptors out
   (reverse), and the error path to the filter (P1). **A request with no matching route never
   meets a guard, an interceptor or a pipe** (P4, P5: 404 comes from the router and reaches the
   filter). Step 7: a guard declared after a pipe in the reader's head: the run shows guards
   first. Step 8: which element for which job (a decision table: identify the caller, allow,
   reshape the input, wrap the call, shape the failure). Step 9: **a "global" element runs on
   every request; a per-route one runs only where bound**. `::: version` box: **`APP_*`
   providers ran before `useGlobal*` in 12.8.0** (P1) and `routeResolutionStrategy` and
   `routeConflictPolicy` (P10, both off). Terms: request pipeline; the six elements; binding
   level (controller, method, global). No custom element is written here.
3. **Middleware in Nest** (360). Step 1: a request-id or logging concern added in a guard
   cannot see the requests the router rejects (P4: a 404 never meets a guard). Intuition: the
   door of the building: it sees everyone who knocks. Defines **middleware (Nest sense)** (the
   Express middleware of 5.1.4, mounted by Nest; it runs before guards and knows nothing about
   the handler), **functional middleware** (a function `(req, res, next)`), **class middleware**
   (`NestMiddleware`, injectable), **`MiddlewareConsumer`**, `forRoutes` (a path with
   `{*splat}`, a controller, `{ path, method }`) and `exclude`. Runs (P2): `forRoutes("{*splat}")`
   runs on a 404 and a 405, `forRoutes(Controller)` does not; `{ path, method }` is
   method-specific; a class with constructor injection works. The functional form is chosen
   for the lab (D170: no dependency injection needed; the reused `requestContext()` and
   `declaredLength()` are Express functions from 5.2). **What middleware cannot do**: it cannot
   tell which handler will run (no `ExecutionContext`), and **an error it throws never reaches a
   guard and arrives at a catch-all filter as the raw value** (P3). Context started in a
   middleware reaches the guard, the interceptor, the handler after an `await`, the pipe and the
   filter (P3; 4.6.7). Body parsing: with `bodyParser: false` a middleware before the parser
   sees no body (P3). Step 7: a middleware bound to a controller that "never runs" on a typo'd
   path (P2). Step 8: middleware vs guard vs interceptor for logging, authentication and
   timing (steps: before routing, before the handler, around it). Step 9: **middleware is not
   the authorisation boundary** (3.8.9 restated for Nest); a `forRoutes` list is a list of
   things you can forget. `::: version` box: `'*'` and `'{*splat}'` both worked and printed no
   warning in 12.8.0 (P2), Express 5 path syntax (5.1.6). Terms: middleware (Nest sense),
   functional middleware, class middleware, `MiddlewareConsumer`, `forRoutes`, `exclude`.
4. **Guards and the execution context** (370). Step 1: every route is open: the lab's export and
   list answer anyone (P14 before the lab). Intuition: the gate agent checks the ticket, not the
   bags. Defines **guard** (a class with `canActivate(context)` returning a boolean or a
   promise; runs after middleware and before everything else), **`CanActivate`**,
   **`ExecutionContext`** (`getClass`, `getHandler`, `getType`, `switchToHttp().getRequest()`;
   P9), **`UnauthorizedException`** (401, "who are you") against **`ForbiddenException`**
   (403, "you may not"), and **fail closed** (default deny: every route needs a token unless
   it says `@Public()`). Runs (P4): `return false` answers 403 with Nest's body; a bare
   `UnauthorizedException` answers 401; an unknown path is 404 (no route, no guard); bad JSON
   with no token is 400 (the parser runs first). The stub token (3.8.8's session stub; D5):
   `Authorization: Bearer tok-ana` is staff and `tok-bo` is shopper, **never a credential**; the
   guard sets `request.principal`. **`@UseGuards` on one controller leaves another open** (P4:
   opt-in fails open), so the rule is a global guard with `@Public()` as the exception.
   `ExecutionContext` for RPC and WebSocket named in one sentence (`getType()` is `"http" | "ws"
   | "rpc"`, `switchToRpc()`, `switchToWs()`; P9; Chapter 5.9). Step 7: a guard returning
   `false` for a route that needed 401 (the client cannot tell expired from forbidden). Step 8:
   a guard vs middleware for authentication (the guard knows the handler; the middleware sees
   every URL). Step 9: **a guard is not input validation**; the answer must not say which
   part failed (no token vs bad token: one code `UNAUTHENTICATED`). `::: version` box: no
   change in 12.8.0; `ExecutionContext` is the same interface as 11. Terms above.
5. **Metadata, `Reflector` and custom decorators** (350). Step 1: a guard that checks the role
   by the route's path string breaks when the path is renamed. Intuition: a sticker on the door
   that the guard reads. Defines **`@SetMetadata`**, **`Reflector`** (`get`, `getAllAndOverride`,
   `getAllAndMerge`), **`Reflector.createDecorator<T>()`** (12.8.0 recalled and run; P4),
   **role metadata** (`@Roles(["staff"])`) and **public metadata** (`@Public()`),
   **`createParamDecorator`** (a `@Principal()` that returns `request.principal`; P4, P6: it is
   piped) and **`applyDecorators`** (one decorator that applies three; P4). Runs: `get` reads
   one target; `getAllAndOverride([handler, class])` returns the first defined value (a
   method's `@Roles` wins over the class's); `getAllAndMerge` concatenates arrays
   (`["method","class-a","class-b"]`). A decorator needs the build of 5.3.3 (metadata is set at
   class definition). Step 7: `Reflector.get` on the class when the metadata is on the method
   (`undefined`, the guard lets everyone in: the fail-closed rule is what catches it).
   Step 8: a decorator vs a config object vs a route table (D170: the lab's 405 fallbacks do
   not use a table). Step 9: **the metadata is a promise only a guard keeps**: a `@Roles` with
   no guard registered does nothing, silently (the guard test of 5.4.7 again). `::: version`
   box: `Reflector.createDecorator` in 12.8.0 (run), the `schema` key of `ArgumentMetadata` is
   5.5.8's. Terms above.
6. **The minimum of Observable and RxJS** (300). Step 1: `next.handle()` returns something a
   reader cannot `await` or log. Intuition: a recipe card that cooks nothing until someone
   follows it. Defines **Observable** (a description of values over time; **cold**: nothing runs
   until subscribed; each subscription re-runs: P12), **subscription**, **operator**,
   **`pipe`**, **`map`**, **`tap`**, **`catchError`**, **`timeout`** (`TimeoutError`), **`retry`**,
   **`firstValueFrom`** and **`lastValueFrom`** (`EmptyError` when nothing is emitted;
   `{ defaultValue }`). Runs (P12): `of(1,2,3)` first and last; a cold Observable runs twice
   when subscribed twice; `catchError` with `throwError` maps and with `of` recovers;
   `retry(2)` makes 3 attempts; `timeout(20)` fails with `TimeoutError`. **What the book does
   not teach**: marble diagrams, subjects, schedulers, `switchMap` and the rest (RxJS docs,
   "recalled, verify at https://rxjs.dev"). A handler returning an Observable: the last value
   is the answer (P5). Step 7: forgetting to subscribe (a pipe that logs nothing). Step 8:
   Observable vs Promise (lazy and repeatable against eager and once); an async function inside
   `intercept` is fine too (P5). Step 9: **`timeout` stops waiting, not working** (P5: the handler
   finished late). `::: version` box: RxJS 7.8.2 (7 removed the deprecated forms, recalled).
   Terms above.
7. **Interceptors** (370). Step 1: the order is stored and the client got a 503 (P14: the
   timeout does not cancel); and a handler's result must be logged without every handler
   remembering to. Intuition: a lift attendant who opens the door before and after the ride.
   Defines **interceptor (Nest sense)** (completing 5.4.10's sentence), **`NestInterceptor`**,
   **`CallHandler.handle()`**, **before/after** (code before `next.handle()` runs before the pipes
   and handler; the operators run after), **short circuit** (return `of(x)` and the handler
   never runs: P5), **error path** (`catchError` sees a handler's and a pipe's exception before
   the filter: P5). Runs: a logging interceptor (a `tap` that records the handler name from
   `ExecutionContext` and the elapsed ms, **printed as a count not a duration**); a timeout
   interceptor mapping `TimeoutError` to a 503 `ServiceUnavailableException` (P5); a `map`
   envelope; `retry(2)` on a handler that fails twice (3 calls; **only safe for idempotent
   work**, 3.7.9). **Neighbours**: the serializer of 5.4.10 is an interceptor (the same shape,
   a `map`), and **`@Res()` plus an interceptor** (5.4.4/5.4.5): with `@Res({ passthrough: true
   })` the interceptor's `map` still shapes the return value; with `@Res()` alone the handler
   writes the answer and the interceptor's `map` has no effect on it (to be run; recalled,
   verify at `/interceptors`); `StreamableFile`'s `tap` runs when the handler returns, not when
   the stream is read (P5). **Not seen**: a guard refusal and an unknown path (P5). A
   never-completing Observable is torn down on client abort (P5). Step 7: an interceptor that
   never calls `handle()` and answers a stale value. Step 8: interceptor vs middleware (per
   handler knowledge vs per URL), interceptor vs decorator (5.3.3's `withEvents` is the pattern
   by hand). Step 9: **a timeout that answers 503 while the work finishes is a double-write
   hazard** (P5, P14); the fix is an idempotency key (3.7.9) or an abort signal (recalled).
   `::: version` box: `StreamableFile` order (P5); RxJS 7.8.2. Terms above.
8. **Custom pipes** (340). Step 1: the three per-parameter `coded()` pipes of 5.4.11 repeat on
   every handler and a missing one validates nothing (5.4.7's silent failure). Intuition: the
   customs desk that stamps every bag, not only the bags the owner remembered. Defines **custom
   pipe** (a class with `transform(value, metadata)`), **`PipeTransform`**, **`ArgumentMetadata`**
   (`type` is `"body" | "query" | "param" | "custom"`, `metatype`, `data`, and `schema` in
   12.8.0: P6), **pipe scope** (parameter, method, controller, global: the binding levels of
   5.5.2 applied to pipes). Runs (P6): a pipe sees `@Body`, `@Query`, `@Param` and a custom
   decorator (four of six parameters) and **not `@Headers` or `@Req`**; a pipe that throws a
   plain `Error` is a 500 and one that throws `BadRequestException` is a 400; a global
   `APP_PIPE` `StandardSchemaValidationPipe` with only a `schema` option validates. The
   **`ContractPipe`** (lab): `transform(value, metadata)` delegates by `metadata.type` to a
   `StandardSchemaValidationPipe` with `coded()` for the three types and passes `custom` values
   through; one pipe instance per code. **Why custom, when 12.8.0 ships one** (Plan fact 11): the
   built-in pipe has one error shape; the contract wants a code per input type. Step 7: a
   pipe that returns `undefined` (the handler gets `undefined`; run). Step 8: custom pipe vs
   the built-in `StandardSchemaValidationPipe` vs a middleware (5.2.5: sees every URL). Step 9:
   **a global pipe runs on every piped parameter of every route**: it must be cheap and pure
   and must pass through what it does not own (the `@Principal()` custom decorator). `::: version`
   box: `schema` in `ArgumentMetadata` (12.8.0). Terms above.
9. **Exception filters** (400). Step 1: an unhandled `Error` answers `Internal server error`
   with the secret detail logged (P13); the contract wants `{ error: { code } }` for every failure.
   Intuition: the help desk that turns every incident into the one form the customer expects.
   Defines **exception filter** (a class with `catch(exception, host)`), **`@Catch`** (a class
   list, or none for **catch-all**), **`ArgumentsHost`** (`switchToHttp()`; the base of
   `ExecutionContext`, so a guard's `context` is also one), the **`HttpException` family**
   (`BadRequestException`, `UnauthorizedException`, `ForbiddenException`, `NotFoundException`,
   `MethodNotAllowedException`, `ServiceUnavailableException`; `getStatus()`, `getResponse()`),
   **`HttpAdapterHost`** (adapter-neutral reply: `reply`, `setHeader`, `getRequestUrl`; P7),
   **`BaseExceptionFilter`** (delegation to the built-in) and **global filter**. Runs (P7): what a
   catch-all sees (a handler's exception, a plain `Error`, a string, the router's 404 as a
   `NotFoundException`, bad JSON and 413 as the HTTP exception with a **`cause`** from the body
   parser, a bad `%` with a `URIError` cause); **registration order: the last matching filter is
   checked first**, so a catch-all registered after a specific one shadows it; a method-level filter wins;
   `useGlobalFilters` beats `APP_FILTER`. `mapError` (4.8.8) and `handleError` (the Part 04 and
   5.2.2 function) are reused by `AppExceptionFilter`: **one error mapping for three
   frameworks**. **Two limits** (Plan fact 12): stream failures never reach the filter (P7), and
   the 404 and 405 the router and the fallbacks raise are exceptions the filter turns into the
   contract's shape. Step 7: a filter that logs the `cause`'s message (a body echo) or prints a stack to the
   client (the lab's filter never sends `message` for a 500). Step 8: a filter vs an error
   middleware (5.2.2: Express's error handler sees only Express errors, a filter sees guards'
   and pipes' exceptions too). Step 9: **never send an unmapped exception's message** (9
   interview; 4.8.8); log with the request id (the context); the 401 body is one code. `::: version`
   box: filter order in 12.8.0 (P7) and the 413's string body (P7). Terms above.
10. **Global binding, injection and testing** (340). Step 1: a global guard bound in
    `main.ts` with `new` has no injected `Reflector` (P8) and disappears in a testing module
    (P8). Intuition: house rules posted in the lobby (global) against a note on one door.
    Defines **`APP_GUARD`, `APP_INTERCEPTOR`, `APP_PIPE`, `APP_FILTER`** (a provider under a
    token applies globally and is built by Nest with injection: 5.3.5), **`app.useGlobal*`**
    (an instance, no injection, set after `create`), **`useExisting` binding** (one instance,
    two roles), and **multiple providers under one token** (provider order, module order; the
    first interceptor is outermost: P11). Runs (P8): an `APP_GUARD` in a module with no
    controller still guards another module's controller; `useGlobalGuards(new G(app.get(Reflector)))`
    works by hand; the testing module drops `useGlobalGuards` and keeps `APP_GUARD`;
    **`overrideGuard(G)` does not replace an `APP_GUARD useClass`**, `useExisting` plus
    `overrideProvider(G)` does. **Testing a pipeline**: a module that imports `OrdersModule`
    without `PipelineModule` has no global pipe and a bad body answers 201 (the 5.4 silent
    failure, now by a missing import; P14): the helper builds apps with the **same** module
    list as production and the guard test (5.4.7) learns `APP_PIPE`. Step 7: that missing
    import. Step 8: `APP_*` vs `useGlobal*` vs `@UseGuards` (injection, testing, visibility; the
    lab picks `APP_*` in one `PipelineModule`, D173). Step 9: order **within** a module is
    provider order, so the module's list is the order; an unreviewed list is the review
    surface. `::: version` box: `APP_*` before `useGlobal*` (P1, P7). Terms above.
11. **Guided lab A: guard, interceptors, pipe and filter** (400). See "Lab A". The section
    prints the new files (`stub-session`, `metadata`, `bearer.guard`, `principal.decorator`,
    `contract-pipe`, `logging.interceptor`, `timeout.interceptor`, `known-error`,
    `app-exception.filter`, `pipeline.module`) and the edits to the controller, the 5 old
    tests, runs the tests, then the guard test failing once with `APP_GUARD` removed.
12. **Guided lab B: middleware, 405, order and the full suite** (390). See "Lab B".
13. **Common mistakes and debugging clinic** (230). One program `clinic.mts` runs five symptoms
    (each answers a status and the printed fact, port 0): a `@UseGuards` on one controller that
    leaves the other open; `forRoutes(Controller)` that never runs on a 404; `useGlobalGuards`
    set in `main.ts` missing in the testing module; a catch-all filter registered before a
    specific one (shadowed); `overrideGuard` that does not replace an `APP_GUARD`. Three
    one-line warnings not run: a `timeout` that does not cancel (5.5.7 ran it), an interceptor
    that never calls `handle()`, a pipe that returns `undefined`.
14. **Exercises (6)** (130): each a starter plus a compiled check and a solution in
    `examples/5.5/solutions/`: **E1 `public`** (make a guard fail closed with `@Public()`
    through `getAllAndOverride`), **E2 `order`** (predict, then print, the order for a given
    binding list), **E3 `envelope`** (an interceptor that wraps `{ data }` and one that
    short-circuits on a header), **E4 `ref-pipe`** (a custom `PipeTransform` for a ref with a
    coded error), **E5 `domain-filter`** (a filter that maps a domain error to 409 without the
    message), **E6 `deadline`** (a timeout interceptor answering 503, then show the handler
    finished late).
15. **Interview questions and quiz** (250): ten interview questions with a follow-up each
    (topics: the order of the six elements; middleware against a guard for authentication; 401
    against 403 and what a guard may reveal; fail closed and `@Public()`; `getAllAndOverride`
    against `getAllAndMerge`; what an interceptor sees that a middleware cannot; why an
    interceptor sees a pipe's error and a guard's refusal not; filter order and the shadowed
    catch-all; `APP_GUARD` against `useGlobalGuards` and testing; what `timeout` does to the
    work) and nine quiz items run as one program (`quiz.mts`, one line each): the order string,
    403 for `false`, 401 for a bare `UnauthorizedException`, 404 for an unknown path with no
    token, the `getAllAndMerge` array, 3 calls for `retry(2)`, which filter handles the
    `HttpException`, 403 after `overrideGuard`, and 4 piped parameters out of 6. Answers only in
    the key (`quiz-answers.md` is the notes file for its writer).
16. **Summary, cheat sheet, further reading, answer key** (1,400). Built by `build-key.mjs`
    from saved files only: nine quiz answers over the saved `quiz-output.txt`, six solutions
    (`@@code` plus `@@slice` of `exercises-output.txt`), ten interview notes (100 to 107 words
    by the D44 count) with an evidence block, summary, a 15-line cheat sheet (a code block of
    the six elements, their order and their binding forms), checklist, obligations paid,
    further reading (the pages fetched with status 200 and the docs.nestjs.com pages named as
    not fetched: the eight pages of "Sources"), one `::: version` box. **Hard stop 1,450.**

### Teaching-step coverage (steps 8 and 9 per core section)

Steps 1 to 7 are in every core section as written above. The two steps most often thin in 5.1
to 5.4 are fixed by section:

| Section | 8 Trade-offs (against what) | 9 Performance, security, testing |
| --- | --- | --- |
| 5.5.2 | which element for which job (decision table) | global runs on every request; no guard on a 404 |
| 5.5.3 | middleware vs guard vs interceptor | middleware is not the authorisation boundary; `forRoutes` lists |
| 5.5.4 | guard vs middleware for authentication; opt-in vs default deny | one `UNAUTHENTICATED` code; guard is not validation; the fail-open run |
| 5.5.5 | decorator vs config vs route table | metadata is a promise only a guard keeps |
| 5.5.6 | Observable vs Promise | `timeout` stops waiting, not working |
| 5.5.7 | interceptor vs middleware vs decorator | a 503 while the work finishes; `retry` only for idempotent work |
| 5.5.8 | custom pipe vs built-in vs middleware | a global pipe is on every parameter: cheap, pure, pass-through |
| 5.5.9 | filter vs Express error middleware | never send an unmapped message; log with the request id |
| 5.5.10 | `APP_*` vs `useGlobal*` vs `@UseGuards` | the module list is the order; test with the production module list |

## Terms

**Owned by this chapter** (Part plan section 3.1; each is added to course/glossary.md by the
section named, sorted; "(Nest sense)" where an earlier Part owns the general idea):

| Term | Section |
| --- | --- |
| request pipeline; the six elements and their order; binding level (controller, method, global) | 5.5.2 |
| middleware (Nest sense); functional middleware; class middleware (`NestMiddleware`); `MiddlewareConsumer`; `forRoutes`; `exclude` | 5.5.3 |
| guard; `CanActivate`; `ExecutionContext`; `UnauthorizedException` against `ForbiddenException`; fail closed (default deny); stub token (Bearer, Nest use) | 5.5.4 |
| `@SetMetadata`; `Reflector` (`get`, `getAllAndOverride`, `getAllAndMerge`); `Reflector.createDecorator`; role metadata; public metadata; `createParamDecorator`; `applyDecorators` | 5.5.5 |
| Observable (cold); subscription; operator; `pipe`; `map`; `tap`; `catchError`; `timeout`; `retry`; `firstValueFrom`; `lastValueFrom` | 5.5.6 |
| interceptor (Nest sense, completes 5.4.10's sentence); `NestInterceptor`; `CallHandler.handle()`; short circuit; error path (of an interceptor) | 5.5.7 |
| custom pipe; `PipeTransform`; `ArgumentMetadata`; pipe scope | 5.5.8 |
| exception filter; `@Catch`; catch-all filter; `ArgumentsHost`; `HttpException` family; `HttpAdapterHost`; `BaseExceptionFilter`; global filter; filter order | 5.5.9 |
| `APP_GUARD`, `APP_INTERCEPTOR`, `APP_PIPE`, `APP_FILTER`; `app.useGlobal*`; `useExisting` binding; multiple providers under one token | 5.5.10 |
| `BearerGuard`; `ContractPipe`; `LoggingInterceptor`; `TimeoutInterceptor`; `AppExceptionFilter`; `PipelineModule`; `MethodNotAllowed` (lab names, defined where first printed) | 5.5.11, 5.5.12 |

Not owned, **named only** with the owner's section: `CacheInterceptor` (named; not run),
`ClassSerializerInterceptor` (5.4.10), `ParseFilePipe` (named), `@nestjs/throttler` (named, Part
08), `@nestjs/config` (5.6), tenant resolution (5.6), RPC and WebSocket guards, filters and pipes
(5.9), Fastify and `Logger` (5.10), `helmet`, CSRF, JWT, sessions, password hashing (Part 08),
`supertest` (10.4), OpenAPI decorators (7.4). **Terms avoided before their owner**: no Observable operator before 5.5.6 (5.5.2's
recording run uses plain functions that call `trace` and an interceptor shown only as "the
element that wraps the handler, Section 5.5.7"; its body is printed in 5.5.7); no `Reflector`
before 5.5.5 (5.5.4's guard reads the principal and the token table only); `ExecutionContext`
first in 5.5.4 (5.5.2 says "the context object of Section 5.5.4"); `HttpAdapterHost` first in
5.5.9.

**Used from earlier sections (cross-referenced, not re-defined)**: trust boundary (1.12.7),
thin handler (1.2.5), failures as values (1.7.4), session stub (3.8.8), the proxy is not the
authorisation boundary (3.8.9), idempotent POST (3.7.9), `AsyncLocalStorage` and
`withContext` (4.6.7), body caps (4.7.4), `mapError` and the error contract (4.8.8), the
middleware contract and `next(err)` (5.1.4), body parsing and `declaredLength` (5.1.7,
5.2.3), the Express error middleware (5.2.2), the shared suite (5.1.11, 5.2.12), decorators
and metadata (5.3.3), custom providers and tokens (5.3.5), modules and `forRoot` (5.3.6,
5.3.7), the testing module (5.3.10), `createNestHost` (5.3.12), controllers, `@Res`,
`StreamableFile`, the schema pipe, the Parse pipes, the serializer interceptor and the
`ROUTE_ARGS_METADATA` guard test (5.4.x), mutant (4.2.15).

## Obligations (forward references to Chapter 5.5 in closed chapters and in 5.1 to 5.4)

From `grep -rnE "Chapters? 5\.5|Sections? 5\.5\." book/` on 2026-12-30 (before any 5.5
file exists). Closed files are **not edited**.

| # | Where | What it promises | Paid in |
| --- | --- | --- | --- |
| O1 | 1.7.3:332 ("a request handler (Chapters 5.2 and 5.5)") | the boundary that logs and reports | 5.5.9, Lab A (`AppExceptionFilter`) |
| O2 | 5.3.3:89 ("writing such a factory is Chapter 5.5") | a decorator factory | 5.5.5 (`createParamDecorator`, `Reflector.createDecorator`, `applyDecorators`) |
| O3 | 5.3.4:132 ("Nest's middleware runs on that Express (Chapter 5.5)") | Nest middleware | 5.5.3 |
| O4 | 5.3.10:305 ("`overrideGuard` (Chapter 5.5)") | overriding a guard in a test | 5.5.10 (what `overrideGuard` does not replace) |
| O5 | 5.3.12:1599 ("the 404 shape ... stay until Chapters 5.5 and ...") | the 404 shape | Lab A and B (the filter) |
| O6 | 5.4.2:83 ("the 405 the contract wants (Chapter 5.5 fixes that)") | 405 with `Allow` | Lab B (`MethodNotAllowed` fallbacks) |
| O7 | 5.4.3:170 ("error shape is Chapter 5.5's") | the error shape of every failure | 5.5.9, Lab A |
| O8 | 5.4.7:8, 13, 226 and 5.4.9:182 ("writing one is Chapter 5.5"; "controller and global levels come with Chapter 5.5"; "guards and filters are Chapter 5.5") | custom pipes, binding levels, guards and filters | 5.5.8, 5.5.10, 5.5.4, 5.5.9 |
| O9 | 5.4.10:57 ("Chapter 5.5 owns it") | the interceptor concept | 5.5.7 |
| O10 | 5.4.11:919 ("Failures outside the two pipes keep Nest's default shape until Chapter 5.5") | one shape for every failure | Lab A |
| O11 | 5.4.12:469, 480-497, 688-715, 875, 1227, 1248 (13 skipped cases, `pipeline: false`, "each DIFF is a case Chapter 5.5 closes", the request id) | the suite passes in full; the DIFF rows | Lab B (29 registered, 0 skipped; the table has 3 DIFF rows, all explained: D177) |
| O12 | Part plan sections 3, 4 and 6 row 5.5; the 5.4 plan Consequences ("`AppExceptionFilter` and a request-id middleware remove the `pipeline: false`"; "the guard test extends to guards") | the lab arc | Labs A and B, with the deviations below |

## Lab

Part plan section 6 row 5.5 is followed, with the deviations below. State before the chapter
(5.4 review baseline, 2026-12-30): `acme-orders/api-nest/` has `CoreModule`, `StoreModule`,
`OrdersModule` with the `OrdersController` (per-parameter `coded()` pipes), `HealthModule`,
`StartupLog`, `AppModule.register`, `createNestHost` (with `bodyParser: false` and a global
`useBodyParser`) and `serve-nest.mts`: **`test:nest` 64 passed and 13 skipped (77)**; the shared
suite runs on Nest with `pipeline: false`. Every count below is a target, not a result: the
writers write every file afresh (the prototype's `*.mts.txt` is a **lead**, 354 lines), wrap
lines to 90 characters, run, and **report the real count** (a count that cannot be reached is
reported, not padded). Target **+32 passing tests and 13 skipped removed** (D179): `test:nest`
becomes **96 passing, 0 skipped**; `npm test` is the two summaries, the unchanged **669** and
`test:nest`'s **96**; `node --test server/test/` stays **287** and `node --test
api-express/test/` **76** (the new suite flags default to today's behaviour for them). `src/`,
`web/`, `web-next/` and `server/` do not change.

Prototype arithmetic (P14): 53 non-contract tests + 29 contract = 82, plus 14 new = **96**.

### Lab A (5.5.11) creates or changes

- `api-nest/src/tokens.mts` (changed) — `HANDLER_TIMEOUT_MS` (a `Symbol`), `BODY_LIMIT` (a
  `Symbol`).
- `api-nest/src/auth/stub-session.mts` (new) — `STUB_TOKENS`: `tok-ana` is `{ tenantId:
  "t-acme", role: "staff" }`, `tok-bo` is `{ tenantId: "t-acme", role: "shopper" }` (a table, not
  a credential store; D175).
- `api-nest/src/auth/metadata.mts` (new) — `Public` (`SetMetadata`-based; or `Reflector.
  createDecorator<boolean>`) and `Roles`.
- `api-nest/src/auth/bearer.guard.mts` (new) — `@Injectable() BearerGuard implements
  CanActivate` with `Reflector` injected: `getAllAndOverride(PUBLIC, [handler, class])` returns
  true; no header, a non-Bearer header or an unknown token throws `UnauthorizedException({
  error: { code: "UNAUTHENTICATED" } })`; sets `request.principal`; a route with `@Roles` and a
  principal outside it throws `ForbiddenException({ error: { code: "FORBIDDEN" } })`.
- `api-nest/src/auth/principal.decorator.mts` (new) — `Principal = createParamDecorator(...)`.
- `api-nest/src/pipeline/contract-pipe.mts` (new) — `ContractPipe implements PipeTransform`:
  by `metadata.type` `body` to `coded("INVALID_ORDER")` over `orderBody`, `query` to
  `coded("INVALID_QUERY")` over `listQuery`, `param` to `coded("INVALID_PARAM")`, `custom`
  passes through.
- `api-nest/src/pipeline/logging.interceptor.mts` (new) — `tap` after the handler: logs `handled`
  with the handler name and the elapsed ms (a field, not a duration printed in the book).
- `api-nest/src/pipeline/timeout.interceptor.mts` (new) — `timeout(HANDLER_TIMEOUT_MS)` then
  `catchError` mapping `TimeoutError` to `ServiceUnavailableException({ error: { code:
  "TIMEOUT" } })` (no message: D172); everything else is rethrown.
- `api-nest/src/pipeline/known-error.mts` (new) — `toKnownNestError(exception)`: unwraps `cause`
  (a `URIError` is BAD_URL, a body-parser `SyntaxError` and `PayloadTooLargeError` through the
  reused `toKnownError`), maps a coded `{ error: { code } }` body to an `HttpError`, and the
  router's 404 to NOT_FOUND; the rest goes to `mapError`.
- `api-nest/src/pipeline/method-not-allowed.mts` (new) — `MethodNotAllowed extends
  MethodNotAllowedException` with an `allow` field.
- `api-nest/src/pipeline/app-exception.filter.mts` (new) — `@Catch()` catch-all: injects
  `LOGGER`, sets `Allow` for `MethodNotAllowed`, and calls the reused `handleError(res,
  toKnownNestError(e), logger.child({ tenantId }))` on the raw response (D171: no
  `HttpAdapterHost`; Fastify is 5.10's problem).
- `api-nest/src/pipeline/pipeline.module.mts` (new) — providers: `BearerGuard`, `{ provide:
  HANDLER_TIMEOUT_MS, useValue: 10_000 }`, `{ provide: APP_GUARD, useExisting: BearerGuard }`,
  `APP_INTERCEPTOR` `LoggingInterceptor` then `TimeoutInterceptor` (the first is outermost),
  `APP_PIPE` `ContractPipe`, `APP_FILTER` `AppExceptionFilter` (D173).
- `api-nest/src/orders/orders.controller.mts` (changed) — the per-parameter `pipes` are
  **removed** (`@Body() order`, `@Query() query`, `@Param("ref") ref`), `@Roles(["staff"])` on
  `export`, `@Principal()` unused (the guard sets it; shown in 5.5.5's example).
- `api-nest/src/health/health.controller.mts` (changed) — `@Public()`.
- Tests (**13**, `node:test`, compiled; temp folders removed in `t.after`):
  `test/bearer-guard.test.mts` (**4**: public route passes; no or unknown token 401
  `UNAUTHENTICATED`; shopper on a staff route 403 `FORBIDDEN`; a `@Roles` on the method wins
  over the class), `test/app-exception-filter.test.mts` (**4**: a coded `HttpException` keeps
  its code; a plain `Error` is 500 `INTERNAL` with no message; bad JSON is BAD_JSON; every
  row carries the `requestId`), `test/contract-pipe.test.mts` (**2**: the three codes; a custom
  parameter passes through), `test/interceptors.test.mts` (**3**: the logging row carries the
  handler name; a slow handler past the deadline answers 503 `TIMEOUT`; the **handler finished
  late** is asserted as the documented limit).
- **Changed existing tests (12; not new)**: `host-settings.test.mts` (a `bearer` constant:
  `authorization: "Bearer tok-ana"`), `nest-host.test.mts` (the log rows include `handled`),
  `orders-controller.test.mts` (imports `PipelineModule`; the unknown-ref body has `message`),
  `binding.test.mts` (asserts `PipelineModule` provides `APP_PIPE`). Lab A prints their `git
  diff --stat`.
- Run output: both runner summaries after Lab A (669 then `test:nest` 77 passing and 13 skipped: 64
  plus 13 new; the 13 skips close in Lab B), `typecheck` exit 0,
  the guard test failing once with the `APP_GUARD` binding removed (run by hand, then
  restored), `git diff --stat`.

### Lab B (5.5.12) creates or changes

- `api-nest/src/app.module.mts` (changed) — `AppModule implements NestModule`, injects
  `BODY_LIMIT`, imports `PipelineModule`, `configure(consumer)`: `consumer.apply(
  requestContext()).forRoutes("{*splat}")` (the request id and the context: reused from
  `api-express`) and `consumer.apply(declaredLength(limit), express.json({ limit
  })).forRoutes({ path: "orders", method: RequestMethod.POST })` (D169).
- `api-nest/src/nest-host.mts` (changed) — passes `bodyLimit` to `register` and **drops
  `useBodyParser`** (`bodyParser: false` stays).
- `api-nest/src/orders/orders.controller.mts` (changed) — `@All()` fallbacks **declared after
  the real routes** that throw `new MethodNotAllowed("GET, POST")` on the root, `"GET"` on
  `export` and `:ref` (D170); `HealthController` gets `@All()` likewise (`"GET"`).
- `api-contract/order-api.suite.mts` (changed) — `ApiFeatures.headers?` and `ApiFeatures.auth?`;
  a local `fetch` wrapper that merges the default headers; `postWith(send)`; the raw-socket
  case writes the headers too; the **5 auth cases** run when `auth` is true; **the `pipeline`
  gate is deleted** (D176; the prototype kept it unused); the Express and server callers do not
  pass the new flags, so **their counts do not move**. 5.1.11, 5.1.12, 5.2.11 and 5.4.12 print this
  file: **their blocks are replaced by chapter-state copies** (examples/5.5/chapter-state/).
- `api-nest/test/contract.test.mts` (changed) — `describeOrderApi("Nest app", ..., { list:
  true, auth: true, headers: { authorization: "Bearer tok-ana" } })`: **29 registered, 29
  pass, 0 skipped** (24 contract and the 5 auth cases).
- `api-nest/test/pipeline-order.test.mts` (new, **1**) — a recording test: with a recording
  module (the six elements, each pushing its name) the request meets them in the order of
  Section 5.5.2.
- `examples/5.5/lab-b-differences.mts` (new copy of 5.4's; **not** in `acme-orders`) — the
  table again against the prototype: **3 DIFF rows** (`HEAD /health`, `GET /orders`, `DELETE
  /orders`), all explained in one line each; the Nest requests send `Authorization: Bearer
  tok-ana`, the Part 04 requests send none (said once).
- `acme-orders/README.md` — one bullet each for `auth/` and `pipeline/` and a note that the
  suite runs in full.

Lab B test count: contract +18 (13 skipped become passing, 5 auth) and 1 recording test = **19**
new passing; the 12 changed tests are Lab A's. Lab total **32**; `test:nest` **96 passing, 0
skipped**; `npm test` sums **669 + 96 = 765**; server **287**; api-express **76**. **Ports**: no
test needs a fixed port (port 0); the manual demo and the `dev:nest` run use ports **3740 to
3754, one at a time**, checked free with `curl` first (3740 for the demo; none left after,
shown with `curl`'s `000`).

### Deviations from the Part plan (recorded in decisions.md)

- **D166** (sections and budget): the Part plan's ten core sections, 17 files and 6,600 words
  become nine core, 16 files and 6,200 words by the author's brief.
- **D168** (order): `APP_*` before `useGlobal*`; the book says what 12.8.0 does.
- **D169** (body parsing): D126's global `useBodyParser` is replaced by a route-scoped
  `express.json` and `declaredLength` as consumer middleware.
- **D170** (405): explicit `@All()` fallbacks after the real routes, not a metadata route table.
- **D176** (suite): `pipeline` is deleted; `headers` and `auth` are added; the Nest suite
  registers 29, 0 skipped.
- **D179** (test target): +32 passing, 13 skipped removed; `test:nest` 96.

## Mutant-probe plans

The 4.10, 4.11, 5.1 to 5.4 lessons are binding: mutants generated by operator class from the
source, every candidate run or listed as skipped with a reason, every survivor listed with
file, line, operator and a one-line reason, **no "equivalent" label without a run that shows
identical behaviour on a stated input set (otherwise "not covered by an input" with the input
named: 5.2 F-3)**, no "expected few" before the run, each mutant runs only its module's test
files serially under `timeout 60`, a hang is counted separately, scripts run twice in a scratch
copy with identical verdicts, end with the `git diff` check and a leftover listing; **a script
that reads the live tree says so in its header** or reads a chapter-state copy. "Mutant" is
cross-referenced to 4.2.15. **Plan: about 90 mutants across the two labs (70 to 110) and about
45 for the exercises.** The generator is copied from `examples/5.4/mutate.mjs` with another file
list (D136, reused); a mutant that breaks only the build is "build error, skipped".

- **Lab A** (`examples/5.5/probe-lab-a-mutants.sh`, about **45**): `bearer.guard.mts` (the
  `@Public` check removed: **must die**; the 401 and 403 swapped: **must die**; the role
  comparison negated: **must die**; the token table lookup; `getAllAndOverride` replaced by `get`:
  **must die** only if a test puts `@Public` on the class: the test is written to), `contract-pipe.mts`
  (the `metadata.type` branches swapped: **must die**; `custom` no longer passed through: **must
  die**), `timeout.interceptor.mts` (the mapped code; the rethrow of other errors),
  `logging.interceptor.mts` (the handler name; `tap` removed), `known-error.mts` (each
  mapping branch), `app-exception.filter.mts` (`Allow` header removed; `status` of the 500;
  `logger.child`), `pipeline.module.mts` (**`APP_GUARD` removed: must die** through the guard
  test and the contract suite; `APP_PIPE` removed: must die through the controller tests (the
  201 trap); the two interceptors swapped: survives unless a test pins the order: **forecast
  survivor, to be settled with the recording test of Lab B**). **Forecast survivor classes (not
  a claim)**: log wording, the interceptor order, a constant such as the 10_000 ms default.
- **Lab B** (`examples/5.5/probe-lab-b-mutants.sh`, about **45**): `app.module.mts` (the
  `{*splat}` path changed: **must die** through the request-id cases; `declaredLength` removed:
  **must die** through the declared-length case; `RequestMethod.POST` changed; `forRoutes`
  removed), `orders.controller.mts` (each `@All()` fallback removed or moved **before** a real
  route: **must die** through the 405 cases; a wrong `allow` string), `nest-host.mts` (`bodyLimit`
  not passed: **must die** through the 413 case), `order-api.suite.mts` (an auth case's
  assertion negated: **must die** by the contract file), the recording test's own list.
- **Exercises** (`probe-exercise-mutants.sh`, about **45**): the six solutions mutated; target
  **at least 85% killed, the real figure reported** (5.1 77%, 5.2 88.4%, 5.3 90%, 5.4 96%);
  survivors listed.
- Every script runs in a copy and ends with `git diff --stat` empty and a leftover listing
  (`pgrep` empty, no `dist` left in the live tree).

## Notes for section writers

Lessons from reviews/chapter-4.1.md to 4.11.md and reviews/chapter-5.1.md to 5.4.md apply,
plus:

- **Re-run before you print.** The probe outputs are leads: run each example into
  `examples/5.5/`, print what the run printed, and if a fact does not reproduce record the run
  and say so in decisions.md. A claim the plan does not list in "Verified facts" is probed
  first, and the claim follows the run. **Leads not probed yet**: `@Res()` (without
  passthrough) plus an interceptor's `map` (5.5.7 runs it; the plan's sentence is recalled);
  the `HEAD` and `OPTIONS` rows of the differences table; `AbortSignal` cancellation of a
  handler (named as "recalled, verify", not run).
- **State a cause as fact only when a saved run or a quoted source line shows it.** The filter
  order (P7), the `APP_*` before `useGlobal*` order (P1), the `overrideGuard` limit (P8) and "a
  guard does not run on a 404" (P4) are **run results of 12.8.0**: write "the run shows", never
  "Nest guarantees".
- **`::: version` boxes in every core section**: the plan fixes the content per section above.
  The chapter box (5.5.1) lists the pinned set (no change) and the 12.8.0-specific facts.
- **Define before use**: see the Terms section: `Reflector` first in 5.5.5; Observable and
  operators first in 5.5.6; `ExecutionContext` first in 5.5.4; `ArgumentsHost` and
  `HttpAdapterHost` first in 5.5.9; `APP_*` first in 5.5.10 (5.5.2 to 5.5.9 bind with a
  decorator or `useGlobal*` and say "the other form is Section 5.5.10"). A term used before its
  row says "(Section 5.5.N)".
- **Examples that fail**: the real `node` or `tsc` command and error, from a file under
  `examples/5.5/broken/` (excluded), never from a deleted scratch file.
- **Nest error text is printed from runs**; multi-line messages are cut to the first line in
  the script and the cut is said. The text is 12.8.0's.
- **No guide page quoted**; "recalled, verify at `https://docs.nestjs.com/<page>`" names the
  page.
- No `any`, no `@ts-ignore`, no enum or namespace declaration, no parameter property
  (`erasableSyntaxOnly` stays on): classes declare fields and assign in the constructor; a
  provider's constructor parameter is a value import. Use `import type` for every type used
  only as a type, **but a class used as a constructor parameter type is a value import** (the
  5.4 `design:paramtypes` trap: `Reflector`, `HttpAdapterHost`, the logger token).
- **Lab code imports the core only through `"acme-orders"`**; imports from `server/` and
  `api-express/` are relative with `.mts`; tests import `../src/...mts`.
- Every code block carries a `// file:` line and is byte-identical to the file; every `$
  command` block equals its saved output; `check-blocks.mjs` passes; tests print no durations.
- **A file that Lab A or B changes and that an earlier section prints**: `order-api.suite.mts`
  (5.1.11, 5.1.12, 5.2.11, 5.4.12), `app.module.mts` (5.3.11, 5.3.12, 5.4.12), `nest-host.mts`
  (5.3.12, 5.4.12), `tokens.mts` (5.3.11, 5.4.12), `orders.controller.mts` (5.4.11, 5.4.12),
  `health.controller.mts` (5.3.12), the tests `contract`, `host-settings`, `orders-controller`,
  `binding` and `nest-host`, and `helpers.mts` if it changes. **The writer of Lab A lists the
  changed files first and checks every printing section with grep on the full path** (`grep -rln
  "acme-orders/<path>" book/`; a grep on the base name over-matches, as the plan's first try
  showed), saves the earlier state under `examples/5.5/chapter-state/` and retargets the
  earlier section's template (5.3's pattern: D105; `check-blocks.mjs` reads the folder).
- **Glossary**: update course/glossary.md in each section's session, sorted; "interceptor
  (Nest sense)" is edited in place by 5.5.7 (the 5.4.10 sentence is its first appearance);
  "pipe (Nest sense)" gets the custom-pipe sentence in 5.5.8; "middleware (Nest sense)" says it
  is Express's middleware (5.1.4) mounted by Nest.
- **Section numbers**: write exact cross-references; `check-refs` passes and the writer opens
  each cited section's heading. The sections this chapter cites most: 1.12.7, 3.7.9, 3.8.8,
  3.8.9, 4.6.7, 4.8.8, 5.1.4, 5.1.7, 5.1.11, 5.2.2, 5.3.3, 5.3.5, 5.3.10, 5.4.4, 5.4.5, 5.4.7,
  5.4.10.
- **Stub tokens are not credentials.** The strings `tok-ana` and `tok-bo` are a fixture: the
  prose says so, no example reads `process.env` for a secret, and Part 08 owns the real guard.
  **Never put a real-looking secret in an example.**
- **Persistent hygiene**: no Nest process outlives a probe (`pgrep` check); nothing prints a
  path, port, pid or timestamp; ports **3740 to 3754, one at a time**, and a free check before
  each.
- Wrap prose at 88 columns; code lines at most 90 characters; at most 25% bullets and tables per
  teaching section; the cheat sheet is a code block; word counts include headings; ceilings are
  +8%; the chapter hard cap is 7,000; **the key stops at 1,450**.
- The site (`site/`): after 5.5.01 the writer runs `cd site && npm test` once (a failure is
  reported, not fixed here).
- The probe folder `examples/5.5/plan-probes/` stays as written; section writers do not move or
  delete it. The 5.5.01 writer runs `git status` and `node scripts/typecheck-examples.mjs` to
  check that the folder is ignored by the typecheck.

## Facts to re-run (leads, not facts)

| # | Lead | Section | How to re-run |
| --- | --- | --- | --- |
| R1 | P1 order, binding levels, error path | 5.5.2, Lab B | `order.mts`, `pipeline-order.test.mts` |
| R2 | P2 `forRoutes` forms, 404, controller binding | 5.5.3 | `middleware.mts` |
| R3 | P3 context across the pipeline, errors from middleware, body parser order | 5.5.3 | `middleware-errors.mts` |
| R4 | P4 401 against 403, 404 with no token, opt-in fails open, 400 before the guard | 5.5.4, 5.5.13 | `guards.mts`, `clinic.mts` |
| R5 | P4 `Reflector` forms, `createDecorator`, `createParamDecorator`, `applyDecorators` | 5.5.5 | `metadata.mts` |
| R6 | P12 cold, first/last, `EmptyError`, `catchError`, `retry`, `timeout` | 5.5.6 | `rxjs-minimum.mts` |
| R7 | P5 timeout, retry, short circuit, last value, pipe error, stream, abort, not-seen | 5.5.7 | `interceptors.mts`, `res-interceptor.mts` (the `@Res` plus `map` lead) |
| R8 | P6 four of six parameters, `ArgumentMetadata` keys, global pipe | 5.5.8 | `pipes.mts` |
| R9 | P7 what a catch-all sees, causes, stream limit, filter order, `HttpAdapterHost`, `BaseExceptionFilter` | 5.5.9, 5.5.13 | `filters.mts`, `filter-order.mts` |
| R10 | P8 `APP_*` cross-module, `useGlobal*` injection, testing module, `overrideGuard` limit | 5.5.10, 5.5.13 | `binding.mts` |
| R11 | P9 `ExecutionContext` fields (HTTP, by-hand RPC/WS) | 5.5.4 | `execution-context.mts` |
| R12 | P10 route options | 5.5.2 version box | `route-options.mts` |
| R13 | P11 provider order | 5.5.10 | `multiple.mts` |
| R14 | P13 the unhandled 500 and its log | 5.5.9 | `unhandled.mts` |
| R15 | P14 suite 29/29, tests 96, the 12 edited tests, server 287, Express 76 | Labs A, B | `npm test`, `node --test server/test/`, `node --test api-express/test/` |
| R16 | the baseline 669 / 64 + 13 skipped | Lab A (before) | `npm test` |

## Risks

- **Word budget.** Target 6,200 (D166); expected draft 5,750 to 6,020 and a fix pass of 200 to
  1,100 leave about 0 to 800 words under the 7,000 cap in the bad case. Mitigation: the key's
  hard stop, the trim order above, and the review's fix pass is told it has about 650 words.
  **Needs the author if the draft lands above 6,300.**
- **Nine concepts, nine sections, little room.** Guards (with `ExecutionContext`) and filters
  (with the `HttpException` family and `HttpAdapterHost`) each carry three or more terms in
  370 to 400 words. Mitigation: the trim order names what goes first; the labs carry the
  code, the sections carry the runs.
- **The lab touches files that 5.1 to 5.4 print** (list in Notes). Without chapter-state copies
  `check-blocks.mjs` fails. Mitigation: the Lab A and Lab B writers save the states first.
- **Twelve existing tests change.** The silent failure is the missing `PipelineModule` import
  (201 for a bad body); the Lab A writer must change the tests **before** the lab prints its
  first green summary and report the diff. A test count that does not equal 96 is reported.
- **A global body parser breaks the 405s** (3 cases in the prototype). The route-scoped
  `express.json` is the fix; a reader who restores `useBodyParser` sees three failures
  (shown once in Lab B).
- **The timeout does not cancel the handler.** The lab accepts that (documented, asserted); a
  later chapter (5.7) may wire an `AbortSignal` into the repository.
- **Docs sites blocked.** `docs.nestjs.com` is "recalled, verify" everywhere; the chapter relies
  on shipped sources and runs. The `@Res` plus interceptor claim is **not probed**: 5.5.7's
  writer runs it first.
- **Stub tokens look like a design.** The risk is a reader copying a Bearer table into
  production. Mitigation: the prose says "fixture" each time, Part 08 is named, no `process.env`
  secret appears.
- **Mutation run time.** About 135 mutants at a build and a test run each; each script runs in
  the background with `timeout` and is run twice. The interceptor-order mutant is a forecast
  survivor until the recording test pins it.
- **`HEAD` and `OPTIONS` differ between Express and the Part 04 server.** The table keeps
  `HEAD /health` as a DIFF and no claim is made about `OPTIONS` beyond the one run (405 `Allow`
  from the fallback).
- **Example runner reuse.** The runner and configs are extended, not replaced; the 5.5.2 writer
  reports the three files it touches.

## Decisions taken in this plan (also in course/decisions.md)

- **D166** 16 files, **nine** core sections (the Part plan's ten and 17 files are reduced),
  6,200 planned prose words (non-key 4,800 expected at 90 to 95%; key 1,400 with a hard stop at
  1,450; about 650 left for the fix pass).
- **D167** The binding rule on authentication is the Part plan's **D5** (the stub token), not
  "D4" as the brief said (D4 is validation).
- **D168** The book states the 12.8.0 order (`APP_*` before `useGlobal*`; the last registered
  filter checked first; `useGlobalFilters` beats `APP_FILTER`) as run results.
- **D169** Body parsing: `bodyParser: false` and a route-scoped `express.json` after
  `declaredLength` as consumer middleware replace 5.4's global `useBodyParser` (D126 amended).
- **D170** 405 by `@All()` fallbacks declared after the real routes and throwing
  `MethodNotAllowed` with `allow`; no metadata route table; middleware is functional.
- **D171** `AppExceptionFilter` is a catch-all that reuses `handleError` and `mapError` on the
  raw response; `HttpAdapterHost` is taught once in 5.5.9 and not used in the lab; `ContractPipe`
  is custom because the contract wants a code per input type.
- **D172** The timeout answers 503 `{ error: { code: "TIMEOUT" } }` with no message; the handler
  is not cancelled (documented and asserted).
- **D173** The lab binds with `APP_*` in one `PipelineModule`; the guard uses `useExisting` so a
  test can `overrideProvider` it.
- **D174** `LoggingInterceptor` logs a `handled` row only; the filter logs every refused
  request; an access-log middleware is named, not built.
- **D175** The guard reads `Authorization: Bearer tok-...` against a table and sets
  `request.principal`; matching the token's tenant to `x-tenant-id` is 5.6's.
- **D176** The shared suite gains `headers` and `auth`; the `pipeline` flag is deleted; the Nest
  suite registers 29 and skips none.
- **D177** 5.4.12's differences table has 10 DIFF rows (13 is the number of skipped cases); after
  the lab 3 remain, each explained.
- **D178** Chapter-state copies and printing sections are found with a full-path grep.
- **D179** Test target: +32 passing and 13 skipped removed; `test:nest` 96; `npm test` 765.
- **D180** Examples extend the runner (`5.5/**`, three configs); no new dependency; ports 3740
  to 3754.
- **D181** Testing apps pass `bodyParser: false`; the helper builds apps with the production
  module list.
- **D182** The `binding.test.mts` guard learns `APP_PIPE`: a schema is enforced by a pipe on the
  parameter or by a global `APP_PIPE`.
- **D183** 5.4.2's order claim gains two 12.8.0 options (off by default): an erratum
  candidate for 5.4.2, stated in 5.5.2's version box and left to the 5.5 review.
- **D184** The `@Res()` plus interceptor interaction is probed by the 5.5.7 writer before it
  is stated.

## Consequences

- **For 5.6**: the request context middleware is already `consumer.apply(requestContext())`;
  tenant resolution replaces the `unknown` `tenantId` by reading the principal the guard sets
  (the token's tenant) and decides the mismatch with `x-tenant-id`; `ConfigModule` provides
  `HANDLER_TIMEOUT_MS` and `BODY_LIMIT`; `PipelineModule` stays the one place for global
  bindings.
- **For 5.7**: the repository port replaces `storeRepository`; the timeout's "handler finishes
  late" limit is where an abort signal would enter.
- **For 5.8 to 5.9**: `ExecutionContext.getType()` is the switch a guard or filter uses for a
  job or a message handler (5.9); a queue processor is not an HTTP route and meets none of the
  six elements by default.
- **For 5.10**: `AppExceptionFilter` writes on the Express response; Fastify needs the
  `HttpAdapterHost` form taught in 5.5.9; the `consumer.apply(...)` functions are Express
  middleware and do not carry over.
- **For Part 08**: `BearerGuard` is the seam where a real session or JWT verifier replaces the
  token table; `@Public()` and `@Roles()` stay; CSRF and cookies are the typings 12.8.0 names.
- **For the test counts of 5.6 to 5.10**: every Part plan target after 5.5 starts from `npm
  test` 669 plus `test:nest` 96 passing and **0 skipped**.
- **For course/versions.md**: no change.
- **For 5.4 (closed)**: one erratum candidate (D183) and the two chapter-state copies; no
  closed file is edited by this plan.
