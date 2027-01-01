# Chapter 5.4 — Controllers, DTOs & Validation with Standard Schema

Status: approved (automatic, 2026-12-30)

Part: 05 (fourth chapter). Binding: course/plans/part-05.md (term ownership section 3,
allowed-before-taught section 4, lab arc section 6, decisions D1-D17), the Chapter 5.1 to 5.3
outcomes (course/plans/chapter-5.1.md to chapter-5.3.md, reviews/chapter-5.1.md to
chapter-5.3.md, D18-D120) and course/plans/section-brief-part-05.md. Written 2026-12-30 on
Node.js 26.14.0 against the tree at the end of Chapter 5.3 (`cd acme-orders && npm test` 669
of 669 then `npm run test:nest` 34 of 34, `npm run typecheck` exit 0, `node --test
server/test/` 287, `node --test api-express/test/` 76, all re-run today). Standing author
delegation: approved automatically; every open decision took the planner's recommendation and
is logged in course/decisions.md as D121 to D136.

Prerequisites (cross-referenced, never re-taught): 1.12.7 (trust boundary), 1.12.8 (Zod), 2.8.6
(Standard Schema, `~standard`, issues), 3.7.6 (NDJSON, web streams), 3.7.9 (idempotent POST),
3.7.10 (DTO), 4.3.10 (the opaque cursor), 4.4.7 and 4.4.10 (the pipeline, the streamed export),
4.7.4 (body caps), 4.8 (error mapping), 5.1.7 (body parsing), 5.1.11 (`describeOrderApi`, the
shared suite), 5.2.2 to 5.2.5 (error middleware, the query string, the validation middleware),
5.2.12 (the cursor consistency check), 5.3.2 to 5.3.12 (providers, modules, the testing module,
`createNestHost`). Forward (one plain sentence each, "Chapter"): 5.5 (custom pipes, guards,
interceptors, exception filters, `AppExceptionFilter`, the request-id middleware, binding at
the global level with `APP_PIPE`, `createParamDecorator`, Observable), 5.6 (`@nestjs/config`,
request context), 5.7 (the repository port), 7.4 (OpenAPI from schemas), Part 08 (authentication
and the `Authorization` header), 10.4 (`supertest`).

## Scope

One idea carries the chapter: **an HTTP edge is a place where untyped bytes become a typed
value and a typed value becomes bytes again; Nest gives each crossing a declaration (a route
decorator, a schema on a parameter, a status or a header on a handler), and the declaration
does nothing unless something enforces it**. The order follows what a reader can use at each
step. **First the controller** (routes, route order, parameters, the request objects).
**Then the response** (status codes, headers, return values, the `@Res({ passthrough })`
escape, then streaming with `StreamableFile`). **Then the input DTO** (three shapes of one
order, wire, domain and stored; a DTO class against a Zod schema), **validation with the
built-in `StandardSchemaValidationPipe`**, the **incumbent comparison** (`ValidationPipe` with
`class-validator` and `class-transformer`, in `examples/5.4/` only), **the built-in `Parse*Pipe`
set and the validation error shape**, and last **serialization on the way out** (the leak and
two ways to stop it). It ends in two labs on `acme-orders/api-nest/`: **Lab A** the orders
controller (`POST`, `GET :ref`, `GET` list with the cursor) with Zod DTO schemas, per-parameter
pipes, the contract's error shape and a guard test that every schema is enforced; **Lab B** the
export as a `StreamableFile`, the Express settings the contract needs, the shared behaviour
suite run against the Nest app (11 cases pass, 13 are skipped for 5.5) and the class-validator
comparison.

Out of scope (named in one sentence, with the owner): writing a custom pipe, guard,
interceptor, exception filter or decorator factory, the order of the request pipeline and
global binding (5.5); `ConfigService`, request context (5.6); the repository port (5.7);
OpenAPI decorators (7.4); `Authorization` (Part 08); Fastify (5.10); `supertest` (10.4);
file upload (`FileInterceptor`, `multer`: named, not run); server-sent events (`@Sse`: named,
not run); `@Redirect` beyond one run; versioning by header or media type (named; the URI
mechanism is run once); `class-transformer` beyond `@Type`; `@nestjs/mapped-types` beyond one
run in `examples/5.4/` (named: `PartialType`, `OmitType`).

## Sources and what could not be fetched

`docs.nestjs.com` answers 403 through the proxy (Part plan section 5), so **no Nest guide
page was read**. Every fact below comes from (1) a run on the pinned versions
(`examples/5.4/plan-probes/`, table "Verified facts"), (2) files shipped in the installed
packages (`@nestjs/common/pipes/standard-schema-validation.pipe.js` and `.d.ts`,
`@nestjs/common/serializer/standard-schema-serializer.interceptor.js`,
`@nestjs/common/file-stream/streamable-file.js`, `@nestjs/core/router/router-response-
controller.js` `stream()`, `streaming-body.js`, `@nestjs/common/constants.js`, the packages'
`package.json`) and (3) the registry (`npm view`). A statement that would need a guide page is
written "recalled, verify at `https://docs.nestjs.com/<page>`" and names the page:
`/controllers`, `/pipes`, `/techniques/validation`, `/techniques/streaming-files`,
`/techniques/serialization`, `/techniques/versioning`, `/openapi/mapped-types`. The writer of
each section re-fetches nothing it cannot reach and quotes no page it did not read. Nest's own
error messages are real output.

## Versions

Rows of course/versions.md the chapter's `::: version` boxes use: Node.js 26.14.0, TypeScript
6.0.3, `@types/node` 26.6.6, `@types/express` 5.0.6, Express 5.3.0, Zod 4.6.7, NestJS
(`@nestjs/common`, `core`, `platform-express`, `testing`) 12.8.0, `reflect-metadata` 0.2.2,
RxJS 7.8.2, class-validator 0.15.1, class-transformer 0.5.1, `@nestjs/mapped-types` 12.0.2.
**Re-verified 2026-12-30** with `npm view` (and by the probe installs, which print the
installed versions in `00-versions-output.txt`): `@nestjs/core` `latest` still 12.8.0
(published 2026-12-29; `legacy` 11.2.16), `@nestjs/mapped-types` 12.0.2 (2026-12-22),
class-validator 0.15.1 (published 2026-02-26), class-transformer 0.5.1, `@standard-schema/spec`
1.1.0, Zod 4.6.7. **One row is wrong and is corrected (D132)**: course/versions.md and the Part
plan say class-transformer 0.5.1 was published 2022-12-09; **`npm view class-transformer time`
gives 2021-11-22 for 0.5.1**, and 2022-12-09 is the registry's `modified` date. The maintenance
fact for the trade-off is therefore "no release since 2021-11-22". The 5.4.8 writer edits that
one cell of course/versions.md (this plan does not: the log entry D132 is the record) and says so. Peers read
today: `@nestjs/common` peers `class-validator >=0.13.2` and `class-transformer >=0.4.1`, both
optional; `npm install` of both next to Nest 12.8.0 prints **no peer warning** (probe). Both are
CommonJS (`main`, no `exports`) and their named imports work from ESM under `nodenext`
(probe 06).

## Verified facts already in hand (plan probes; leads, not facts)

Saved under `examples/5.4/plan-probes/` (`README.txt` says how: `run-probes.sh` installs the
pinned set in a `mktemp -d` folder removed on exit, touches no `package.json`, compiles the
`*.mts.txt` sources with `tsc` (the repository's strict options plus the two decorator flags)
and writes `NN-name-output.txt`; **run twice with identical output**; every server listens on
port 0; the last line of the run is a `pgrep` that printed nothing). `lab-prototype/` holds the
throwaway `api-nest` files and the changed suite that the numbers in "Lab" come from
(`*.mts.txt`; not lab code). **A number or an output here is one run; each section writer
re-runs into `examples/5.4/` and prints its own saved run.**

| # | Probe (saved output) | What it showed (Node.js 26.14.0, Nest 12.8.0, TypeScript 6.0.3) |
| --- | --- | --- |
| P1 | 01-basics | A controller: `POST` is **201**, `GET`, `PUT`, `PATCH`, `DELETE` are **200**; a returned object or array is `application/json; charset=utf-8`; **a returned string or number is `text/html`**; `undefined` and `null` give an empty 200 with **no content-type**; an `async` handler is awaited; `@HttpCode(202)` and `@HttpCode(204)` (empty body, no content-type); `@Header("cache-control", "no-store")` plus a custom header; `x-powered-by: Express` and a weak `etag` are present on a default app. **Route order: `@Get(":ref")` declared before `@Get("export")` answered `{"ref":"export"}`**; an unmatched method is Nest's 404 `{"message":"Cannot POST /things/list","error":"Not Found","statusCode":404}` (not 405). |
| P1b | 01-basics | Express 5 path syntax works in a Nest route: `@Get("splat/*splat")` gives the param as an **array** (`["a","b"]`), `opt{/:id}` an optional segment (`"7"` and `null`), and the legacy `"star/*"` gives `{"path":["x","y"]}` (Nest rewrites it; **recalled, verify at `/controllers`**: the run is the claim). |
| P2 | 02-params | `@Param("ref")` is decoded (`%2F` gives `A/B`); `@Param()` gives all params; `@Query()` gives **strings** (`"5"`, `"abc"`); `?limit=1&limit=2` gives an **array**; `?a[b]=1` gives the key **`"a[b]"`** (the simple parser, 5.2.4); `@Query("limit")` of an absent key `undefined`; `@Headers("x-request-id")`; `@Body()` of JSON gives the object, of an **empty body `{}`**, of a **text/plain body `undefined`**, of a JSON array the array; invalid JSON is `400 {"message":"Expected property name or '}' in JSON at position 1 ...","error":"Bad Request","statusCode":400}`; a bad `%` escape is `400 Failed to decode param '%E0%A4%A'`; `@Req()` is the Express request (`method`, `url`). |
| P3 | 03-res | `@Res({ passthrough: true })` plus `res.location(...)` and a returned value: **201 with `location=/r/A%2FB`** for `encodeURIComponent("A/B")`; `@Res()` **without** `passthrough` that does not send: **no answer** (the client timed out in 400 ms; the example runs under `AbortSignal.timeout`); `@Redirect("/r/new", 301)` and a dynamic `{ url, statusCode }` return (307). |
| P4 | 04-stream | `new StreamableFile(readable)`: default `application/octet-stream`; `{ type: "application/x-ndjson" }`; a `Buffer` with `{ type, disposition: 'attachment; filename="a.txt"', length: 5 }` gives `content-disposition` and `content-length`; **a stream that fails before the first byte is `400 text/plain "Bad Request"`** (the error is logged, not sent; a different shape from every other failure); **a stream that fails after the first chunk: status 200 and the first chunk arrive, then the body errors (`TypeError` in the client)** and the next request is served; a client that aborts **destroys the source stream** (`destroyed` false before, true after). |
| P4b | 04b-streaming-body | **Nest 12.8.0 streams other values with no `StreamableFile`**: a handler returning an async generator of objects answers `application/x-ndjson` (one JSON line per object), of strings `text/plain; charset=utf-8`, of Buffers `application/octet-stream`; a **bare `Readable`** is sent as a stream (`text/plain`), **not serialized as `{}`** (source: `router-response-controller.js` `stream()` and `streaming-body.js`; the type comes from the first chunk). **Version-sensitive and not in the recalled docs**: shown in 5.4.5's `::: version` box. |
| P5 | 05-standard-schema | **Nest 12.8.0 ships `StandardSchemaValidationPipe` in `@nestjs/common`** (the Part plan's claim holds; no custom pipe is needed). The schema is a **parameter decorator option**: `@Body({ schema, pipes: [...] })`, `@Query({ schema, pipes })`, `@Param("id", { schema, pipes })`. **A schema with no pipe validates nothing** (a): the bad body answered 201. With the pipe (b): `400 {"message":["ref: Too small: expected string to have >=1 characters","qty: ..."],"error":"Bad Request","statusCode":400}` (each message is `path: text`, a root issue has the text only); a Zod query schema **coerces and defaults** (`limit` `"5"` becomes `5`, absent becomes `20`, `abc` is `expected number, received NaN`); (c) a controller-level `@UsePipes(new StandardSchemaValidationPipe())` **also works, with the schema option still on each parameter** (400 for the bad body; a parameter with no schema is not validated: `note: no schema, not validated`); `@UsePipes` is 5.5's binding level, so 5.4 names it and the lab binds per parameter. |
| P5b | 05b-error-shape | Pipe options read in `standard-schema-validation.pipe.d.ts` and run: `transform` (default **true**: the parsed value is returned, so Zod strips unknown keys; `transform: false` returns the raw body with `extra` kept), `errorHttpStatusCode: 422` (`"error":"Unprocessable Entity"`), **`exceptionFactory(issues)`** (receives the issues only, **no metadata**: the pipe cannot tell body from query, so a per-place code needs one pipe instance per place) gives the contract's `{"error":{"code":"INVALID_ORDER","message":...}}`, `maxErrorMessagesLength`, `validateCustomDecorators` (named). Exceptions: `new NotFoundException({ error: { code: "NOT_FOUND" } })` sends **that object verbatim**; `new NotFoundException()` gives `{"message":"Not Found","statusCode":404}`; `new HttpException("plain message", 409)` gives `{"statusCode":409,"message":"plain message"}`; a plain `Error` is `500 {"statusCode":500,"message":"Internal server error"}`; a JSON body that is a bare string (`"x"`) is rejected by Express 5's strict parser before the pipe (400, parser message). |
| P6 | 06-class-validator | `ValidationPipe` with class-validator 0.15.1 and class-transformer 0.5.1 compiles under the repository's strict options (`field!: type`, target es2024) and runs. **Default (no `transform`): the handler gets a plain object**; `transform: true` gives a **class instance** and **keeps unknown keys** unless `whitelist: true` strips them; `forbidNonWhitelisted: true` gives `400 ["property extra should not exist"]` **only with `whitelist: true`**: without it 12.8.0 **logs a WARN and accepts the extra key**; a query needs `@Type(() => Number)` and `transform: true` to become a number; messages are a list of strings like Zod's but **worded per decorator** (`ref must be longer than or equal to 1 characters`), an empty body lists every field. |
| P6b | 06b-import-type | **A DTO class imported with `import type` loses its metadata**: `design:paramtypes` is `["Function"]` against `["ThingDto"]` and the pipe validates **nothing** (201 for a bad body, against 400 for the value import). The same TS1484-free trap as 5.3.3, now silent for validation. |
| P7 | 07-parse-pipes | `ParseIntPipe`, `ParseFloatPipe`, `ParseBoolPipe`, `ParseUUIDPipe`, `ParseEnumPipe`, `ParseDatePipe`, `ParseArrayPipe`: messages `Validation failed (numeric string is expected)`, `(boolean string is expected)`, `(uuid v 4 is expected)`, `(enum string is expected)`, `(invalid date format)`, array `[1] item must be a number` (a **string message**, not a list); `ParseIntPipe` accepts `^-?\d+$` only (`0x10`, `1e2`, `10abc` rejected, **`007` accepted as 7**, **`9999999999999999999` accepted and rounded to `10000000000000000000`**: no safe-integer check), checks the **shape, not the range** (`limit=0` and `limit=101` pass), `limit=1&limit=2` is a 400; `DefaultValuePipe(20)` before it fills an absent value; `{ optional: true }`; `errorHttpStatusCode: 422`. `ParseBoolPipe` accepts `true` and `false` only (`1` and `yes` rejected). |
| P8 | 08-serialize | With **no serializer a returned object with `passwordHash` leaks it** (200 with the field). `StandardSchemaSerializerInterceptor` with `@SerializeOptions({ schema })` strips it (arrays item by item); an item that fails the schema is **`500 {"statusCode":500,"message":"Internal server error"}`** (the interceptor throws `Serialization failed: ...`, not sent). `ClassSerializerInterceptor` strips `@Exclude()` fields **only on class instances**: **a plain object passes through unchanged and leaks**. |
| P9 | 09-versioning-mapped | URI versioning: `app.enableVersioning({ type: VersioningType.URI })` and `@Controller({ path, version })`: `/v1/orders` 200, `/v2/orders` 200, **`/orders` 404**. `@nestjs/mapped-types` 12.0.2 `PartialType(CreateDto)` keeps the parent's rules (a bad `qty` is 400) and `OmitType` works with Nest 12.8.0. |
| P10 | prototype (lab) | **After `NestFactory.create` the Express router already exists, so `app.enable("case sensitive routing")` and `"strict routing"` have no effect on Nest's routes** (`/Things/a` and `/things/a/` still 200); passing `new ExpressAdapter(express())` **with the settings set first** gives 404 for both (probe 12). `x-powered-by` off and `etag` false work the same way. `NestFactory.create<NestExpressApplication>(root, adapter, { bodyParser: false })` then `app.useBodyParser("json", { limit })` applies a limit: **default limit: 90,000 bytes 201, 120,000 bytes 413; with `limit: 1_048_576`: 120,000 bytes 201, 1,100,000 bytes 413** (probe 13); the 413 body is Nest's `{"statusCode":413,"message":"request entity too large"}`, not the contract's `BODY_TOO_LARGE`. |
| P11 | prototype (lab) | `ROUTE_ARGS_METADATA` (`"__routeArguments__"`) is importable from `@nestjs/common/constants` and typed under `nodenext`; per parameter it holds `{ index, data, pipes, schema? }`, so **a test can assert that every parameter with a schema also has a pipe** (the guard against P5 (a)). `design:paramtypes` of the controller is `[OrdersService]`; of a handler `[Object, Object]` (an inferred type: a schema type is not a runtime value). |
| P12 | prototype (lab) | **The shared suite (24 cases, `{ list: true }`) against the Nest controller: 11 pass and 13 fail** (four 405 `Allow` cases, BAD_JSON, the 413 `BODY_TOO_LARGE` shape, the declared-length answer, BAD_URL, the failing store's 500 `INTERNAL`, the unknown-path 404 shape, the trailing-slash and case 404 shape, two request-id cases): all need the 5.5 filter, middleware or an Express feature. With a `pipeline: false` flag on `ApiFeatures`: **11 pass, 13 skipped, 0 fail**; `api-express` and `server` contract files unchanged at 45 passing together. `startApp` hosts it: `POST /orders` 201 with `Location: /orders/PO-1`, `GET /orders/export` 200 `application/x-ndjson`, `GET /orders?limit=1` 200, shutdown exit 0. |
| P13 | baseline (re-run today) | `cd acme-orders && npm test` 669 pass then `test:nest` 34 pass, `npm run typecheck` exit 0, `node --test server/test/` 287, `node --test api-express/test/` 76. |

**P10 erratum (D150, D161):** after `create`, `x-powered-by` is off either way; only the two
routing settings need the handed `express()`; `etag` was not run after `create`. D126 and
the two "P10: settings after `create` do nothing" lines below stay as written.

Facts from shipped sources that no probe ran (the writer runs them or labels them): the
`StandardSchemaValidationPipe` option `errorFormat` (typings only; **named, not run**),
`ParseFilePipe` (named, not run), `@Sse()`, the `@Query()` object form with a class
(`ParameterDecoratorOptions` typings), `@Ip()`, `@HostParam()`, `@Session()` (named).

### Plan facts that the probes contradict or extend (the Part plan or a closed section said otherwise)

1. **class-transformer 0.5.1 was published 2021-11-22**, not 2022-12-09 (versions.md and the
   Part plan): P-versions, D132.
2. **A bare `Readable` returned from a handler is not serialized as `{}`** in Nest 12.8.0: its
   streaming-body path sends it; async generators of objects give NDJSON. `StreamableFile` is
   still the owned way to set a type, a disposition and a length: P4b, D129.
3. **Express `case sensitive routing` and `strict routing` set after `NestFactory.create` do not
   reach Nest's routes**; they must be set on the `express()` given to `ExpressAdapter`
   (5.3.12's differences table is the reader's evidence): P10, D126.
4. **The shared suite cannot fully pass at 5.4**: 13 of its 24 cases need the 5.5 pipeline, so
   "the suite against the Nest app" is **11 passing and 13 skipped** behind a new `pipeline`
   feature flag: P12, D127.
5. **"`Parse*Pipe` for params" and "`HttpCode`" (lab arc row) are not needed by the lab's
   routes** (`ref` is a free string, `POST` is 201 by default): the Parse pipes are taught in
   5.4.9 with runs and compared with the Zod `limit`; `@HttpCode(HttpStatus.CREATED)` is
   stated on `create` anyway (D128) and a mutant removing it is documented as equivalent with
   a run.
6. **`StandardSchemaValidationPipe` is built in**, so the lab does not write a pipe (the Part
   plan's lab row could be read as "write one"): P5, D122.
7. **A schema option without a pipe is silent**: P5 (a). The guard test of D123 is the
   consequence.
8. **`forbidNonWhitelisted` without `whitelist` logs a warning and accepts the key** in 12.8.0:
   P6.

## Sections (16)

Sixteen files, the anatomy of 5.1 to 5.3 (one why, **nine** core, two labs, clinic, exercises,
one questions file, one answers file): `5.4.01` to `5.4.16`, written to
`book/05-express-nestjs/`. The Part plan's nine core sections and 16 files are kept (no
reconciliation needed, unlike 5.3).

| # | Section | File | Anatomy item | Words | Ceiling |
| --- | --- | --- | --- | --- | --- |
| 1 | Why this matters, objectives, prerequisites | 5.4.01-why-this-matters.md | 1, 2 | 190 | 205 |
| 2 | Controllers and routes | 5.4.02-controllers-routes.md | 3 | 360 | 389 |
| 3 | Parameters and request objects | 5.4.03-parameters-request.md | 3 | 350 | 378 |
| 4 | Status codes, headers and return values | 5.4.04-status-headers-returns.md | 3 | 340 | 367 |
| 5 | Streaming a response | 5.4.05-streaming-response.md | 3 | 340 | 367 |
| 6 | DTOs and the three shapes | 5.4.06-dtos-three-shapes.md | 3 | 360 | 389 |
| 7 | Validation with Standard Schema | 5.4.07-validation-standard-schema.md | 3 | 430 | 464 |
| 8 | Validation with class-validator and the trade-off | 5.4.08-class-validator-trade-off.md | 3 | 380 | 410 |
| 9 | Built-in pipes and the error shape | 5.4.09-builtin-pipes-error-shape.md | 3 | 340 | 367 |
| 10 | Serialization on the way out | 5.4.10-serialization-out.md | 3 | 310 | 335 |
| 11 | Guided lab A: the orders controller and its DTOs | 5.4.11-lab-orders-controller.md | 4 | 410 | 443 |
| 12 | Guided lab B: export, the contract suite and the comparison | 5.4.12-lab-export-contract.md | 4 | 390 | 421 |
| 13 | Common mistakes and debugging clinic | 5.4.13-common-mistakes.md | 5 | 230 | 248 |
| 14 | Exercises (6) | 5.4.14-exercises.md | 6 | 130 | 140 |
| 15 | Interview (10) and quiz (9) | 5.4.15-interview-quiz.md | 7, 8 | 250 | 270 |
| 16 | Summary, cheat sheet, further reading, answer key | 5.4.16-summary-answer-key.md | 9, 10 | 1,400 | 1,450 (hard stop) |

Total **6,210** prose words (headings count), **equal to the Part plan's 5.4 budget of 6,200**
(D121). Lessons from 5.1 to 5.3 applied: sections land at **90 to 95% of target**, the key needs
**about 1,400** (ten interview notes of 100 or more words by the D44 count are about 1,014 words
and the rest of the key about 390; 5.3's key landed at 1,436 to 1,440), and the review's fix
pass added **400 to 1,100** words (5.1 about 900, 5.2 about 385, 5.3 about 209 net). So the
**non-key sections total 4,810** and are expected to land at about 4,350 to 4,570; the key at
1,400 to 1,450; **expected draft 5,750 to 6,020; the chapter must land at or below 6,300 before
review and at or below 6,950 after it**, leaving about **650 words for the fix pass under the 7,000
cap**. **The key's hard stop is 1,450 words of prose: if its prose would pass 1,450, its writer
reports before writing more.** Ceilings are +8% of the target; writers land on target, not on
ceiling.

**Trim order** if the chapter lands over 6,300 after the writers return (never merge a core
section away; each teaches one idea): (1) 5.4.5's 12.8.0 streaming-body run to a sentence (keep
`StreamableFile` and the two failure runs); (2) 5.4.8's `@nestjs/mapped-types` run to a sentence;
(3) 5.4.9's `ParseArrayPipe` and `ParseDatePipe` rows to a sentence; (4) 5.4.2's URI versioning run
to a sentence; (5) 5.4.10's `ClassSerializerInterceptor` run to a sentence (keep the leak and the
Standard Schema fix).

All sixteen files are **generated** from committed templates as 5.1 to 5.3 did (D18, D47, D83):
the writer of 5.4.01 copies `examples/5.3/build-section.mjs`, `build-key.mjs`,
`check-blocks.mjs` and `samples.mjs` into `examples/5.4/` (chapter number and names list
changed; `check-blocks.mjs` reads `examples/5.4`, `acme-orders`, `course` and the chapter-state
folders of 5.1 to 5.4), puts templates in `examples/5.4/templates/`, and starts every generated
file with `[//]: # (Generated by build-section.mjs from templates/...; edit it.)`.
CLAUDE.md and course/style-guide.md already say "4.7-5.x": **no edit to either for the
builders**.

### Running the Nest examples (D135; written by the writer of 5.4.2, the first section that
runs a 5.4 example)

The 5.3 runner is reused: `node scripts/run-nest-example.mjs examples/5.4/<file>.mts`. The
writer adds `"5.4/**"` to the `exclude` of `examples/tsconfig.json`, extends
`examples/tsconfig.nest.json`'s `include` and `examples/tsconfig.nest.build.json` to cover
`5.4/**/*.mts`, and changes the Nest `pattern` of `scripts/typecheck-examples.mjs` to
`examples/{5.3,5.4}/**/*.mts` (`node scripts/typecheck-examples.mjs` must print three `ok`
lines). The plan-probes folder is all `.txt`, `.sh` and `.json`: ignored by every config
(`git status` and the typecheck confirm). **The probes install nothing in the repository; the
5.4.8 writer, the first section that needs them, adds class-validator 0.15.1,
class-transformer 0.5.1 and `@nestjs/mapped-types` 12.0.2 to the root `package.json`
devDependencies with `--save-exact` and prints the real package count** (the install next to
Nest 12.8.0 printed no peer warning in the probes; **not** added to `acme-orders`, D130).

### Section detail

Each core section follows the nine teaching steps of course/style-guide.md section 2, with the
lessons of the 5.1 to 5.3 reviews: **step 1 states what breaks (a symptom the reader would
see)**, **step 7 is a real broken-code walkthrough with a saved run in every core section**, **a
`::: version` box in every core section** (the box lists the version-sensitive fact, or says
which versions the run used), every term defined or cross-referenced before use (the "Terms"
table fixes where), **no cause stated as fact without a saved run or a quoted source line**
(5.3 review F-1, F-6), and **every API an example or an exercise uses is taught earlier in this
chapter or in a closed one** (the writer greps the book). Examples live in `examples/5.4/` and
print no port, pid, `Date`, absolute path, `+Nms` log suffix or stack frame; each Nest example
creates its app with `{ logger: false, abortOnError: false }` (D90), closes it in `finally`, uses
port 0 where it listens, calls with `fetch` under `AbortSignal.timeout`, and runs under
`timeout`; each probe script ends with `pgrep -f '^[^ ]*node .*examples/(5.4|dist/5.4)/'`
printing nothing. Each example has a saved `*-output.txt` (and `-output-run1.txt` where a
number varies), a pasted block equal to the saved file line for line (`check-blocks.mjs`), and
one `probe-*.sh` per section that runs its examples twice. Examples do not import
`acme-orders`: a cut copy (`examples/5.4/order-cut.mts`: the `orderBody` schema over Zod and an
in-memory list) stands in where a section needs one; the labs use the real files.

1. **Why this matters, objectives, prerequisites** (190). Scenario with symptoms: the Express
   app of 5.2 validates in a middleware that every route must remember, and the Nest app of
   5.3 answers `/health` and 404 for everything else. Eight questions, each answered later: how
   a method becomes a route and which one wins (5.4.2); where each part of a request arrives
   (5.4.3); what a handler's return value and `@Res` do to the answer (5.4.4); how a large body
   leaves without being buffered (5.4.5); how the three shapes of an order differ (5.4.6); how
   a schema is enforced and what happens when it is not (5.4.7); what the class-validator route
   costs (5.4.8); how a response stops leaking a field (5.4.10). Four objectives (write a
   controller whose routes, statuses and headers are the contract's; validate every input with
   a schema and prove it is enforced; stream an export; choose between a schema and a DTO
   class). `::: version` box (Versions).
2. **Controllers and routes** (360). Step 1: a route declared in the wrong order answers a
   different route (P1: `/things/export` returned `{"ref":"export"}`). Intuition: a controller
   is a reception desk: the class has the street, each method has a door. Defines **controller
   (Nest sense)** (a class with `@Controller(prefix)` that a module lists under `controllers`,
   5.3.6; its methods are handlers), **route decorators** (`@Get`, `@Post`, `@Put`, `@Patch`,
   `@Delete`, `@Head`, `@Options`, `@All`: the method and path of a handler), **route order**
   (declaration order: Express matches the first one, 5.1.5), **path parameters in route
   paths** (`:ref`, the Express 5 syntax of 5.1.6: `*splat` and `{/:id}`: P1b), and **URI
   versioning (mechanism)** (`enableVersioning`, `@Controller({ path, version })`: P9, one run).
   Runs `routes.mts` (P1: the verbs, the 404 for an unmatched method, **the order run in both
   orders**), `paths.mts` (P1b) and `versioning.mts` (P9). Says: a controller is **a thin
   edge** (1.2.5): it binds HTTP to a provider call and holds no rule; a Nest 404 for a wrong
   method is not a 405 (**the contract wants 405: 5.5**, one sentence); `@Head` and `@Options`
   are not served by default the way 5.3.12's differences table shows (cross-reference, not
   re-run). Step 7: the swapped order and the fix (literal before parameter). Trade-off: one
   controller per feature (the contract) against one per verb group; prefix on the class
   against full paths on methods; URI versioning against header versioning (named). Step 9:
   routes are registered at boot, so a duplicate shows at the first request, not at compile
   time (said, run in the order run); a controller class is a provider-like object resolved by
   the container (its dependencies are 5.3.4's); a testing module builds it (5.4.11).
   `::: version`: Express 5.3.0 path syntax and the 404 wording are 12.8.0's. Not run:
   `@Controller` with `host`, `@Sse`, `@HostParam`.
3. **Parameters and request objects** (350). Step 1: every value arrives as a string, an empty
   body is `{}` and a text body is `undefined` (P2). Intuition: the decorators are labelled
   slots on the handler; the container fills each slot from the request. Defines **parameter
   decorators** (`@Param`, `@Query`, `@Body`, `@Headers`, `@Req`; with and without a name; the
   object form `@Body(options)` that **5.4.7 uses**), **request object** (`@Req()`: the Express
   request of 5.1.3), and the facts of P2 as definitions of "what each slot holds": strings
   only in `@Query` and `@Param`, an array for a repeated key, `"a[b]"` as a key, `{}` for an
   empty JSON body, `undefined` for a non-JSON body (5.1.7's body parsing, cross-referenced).
   Runs `params.mts` (P2, every row) and `bad-input.mts` (bad JSON, bad `%`, the Nest messages).
   Says: **the slots do not check**: `@Body()` typed as an interface checks nothing at run time
   (the type is erased, 5.3.3's `Object`: **P11 run**, one line), which is the problem 5.4.7
   solves; `@Req()` couples the handler to Express (named: a test then needs a request);
   `@Query()` with no schema is the string map of 5.2.4. Step 7: a handler typed `limit: number`
   that receives `"5"`: `typeof` printed (`string`), fix pointer to 5.4.7 and 5.4.9. Trade-off:
   decorator slots against `@Req()` (typed, testable, no Express) against a whole-object
   `@Query()` (one schema). Step 9: **untrusted input** (1.12.7): length and shape unchecked
   here, body size is capped by `bodyLimit` (5.4.12); a `%`-bad URL is 400 (the contract's code
   is 5.5); testing a handler by calling it with plain values (5.4.11). `::: version`: P2's
   messages are 12.8.0's and Express 5.3.0's parser's. Not run: `@Ip`, `@Session`, `@Headers()`
   whole-object form (named).
4. **Status codes, headers and return values** (340). Step 1: a `POST` that should say 202 says
   201; a returned string is `text/html`; a handler that takes `@Res()` never answers (P1, P3).
   Intuition: the return value is the letter, the decorators are the envelope. Defines **default
   status codes** (201 for `@Post`, 200 for the rest), **`@HttpCode`**, **`@Header`**,
   **return value rules** (object and array to JSON; string and number to `text/html`;
   `undefined` and `null` to an empty 200; a promise is awaited), **`@Res({ passthrough:
   true })`** (the library response object for one header, the framework still sends the
   return value), **`@Redirect`** (one run), the **`Location` header** (3.7.9, 4.8). Runs
   `status.mts` (P1 every row) and `response.mts` (P3: passthrough, `@Res()` that forgets to
   send under `AbortSignal.timeout`, `@Redirect` static and dynamic, **`encodeURIComponent` in
   `Location`**: `A%2FB`). Says: `@Res()` without `passthrough` hands the whole answer to you
   (and turns off the return value), **state this as the run shows (no answer in 400 ms)**; a
   string return is `text/html` so JSON needs an object (the contract's `{ ref }`: said);
   `@HttpCode(HttpStatus.CREATED)` restates a default and is **kept in the lab for the
   reader** (D128). Step 7: the missing-answer run and the fix. Trade-off: decorators
   (declarative, testable by metadata) against `@Res()` (full control, loses interceptors and
   the testing shape: **recalled, verify at `/controllers`**; the run shows only the hang) against
   `@Res({ passthrough })` (one header with the default flow). Step 9: **header injection**:
   `res.location` with a ref that came from a user is encoded (the `%2F` run; 5.2.5's `Location`
   in Express is cross-referenced); caching headers on an error answer (named); a 204 has no
   body (`content-type -`). `::: version`: the default statuses and the empty-200 rule are
   12.8.0's. Not run: `@Redirect` with a computed status, `@Header` on a failing route.
5. **Streaming a response** (340). Step 1: an export of every order built as one array is held
   in memory and the client sees nothing until the last row (4.4.10: **quoted, not re-run**).
   Intuition: a pipe in the wall: the reader drinks while the tap runs. Defines
   **`StreamableFile`** (`new StreamableFile(source, { type, disposition, length })`: Nest's
   wrapper that sends a stream or a `Buffer`), and the **failure rules** it shows (before the
   first byte: 400 text; after: an aborted body; a client abort destroys the source). Runs
   `streamable.mts` (P4: type, disposition, length, the three failures), `abort.mts` (the
   `destroyed` flag false then true) and `streaming-body.mts` (P4b, **a `::: version` box
   example**: async generators of objects give NDJSON, a bare `Readable` is sent, not `{}`).
   Says: `StreamableFile` is the owned API and the lab's (5.4.12); the 12.8.0 streaming-body
   path is newer than the recalled docs (**recalled, verify at
   `/techniques/streaming-files`**) and is shown, not used; backpressure is the Node stream's
   (4.4: cross-reference); the contract's export is NDJSON with `application/x-ndjson`
   (5.1.9). Step 7: a source that throws before and after the first chunk (P4), diagnosis
   (headers already sent: the status cannot change), fix (validate before streaming; end the
   stream with an error line the client can read, **not run: named**). Trade-off:
   `StreamableFile` against a returned array (memory, time to first byte) against `@Res()` and
   `pipeline` by hand (4.4.7: full control, no interceptors). Step 9: memory is the stream's
   high-water mark (named; 4.4 measured it); **a client that stops reading must destroy the
   source** (the abort run); an export is an authenticated route in Part 08 (named). `::: version`:
   P4 and P4b are 12.8.0's and Node 26.14.0's. Not run: `ReadableStream` bodies, `@Sse`.
6. **DTOs and the three shapes** (360). Step 1: one `Order` type is used for the request body,
   the domain value and the stored row, and a field added for the database appears in the API
   (the 3.7.10 symptom, now in a controller). Intuition: three documents with one name: the
   order form, the packing list and the warehouse record. Defines **DTO class (Nest sense)**
   (a class or schema that **describes the wire shape of one input or output**; the general DTO
   is 3.7.10), **the three shapes** (**wire**: what a client sends; **domain**: what the core
   works with, `SupplierOrder` of Part 04 and `parseSupplierOrder`'s result; **persisted**: what
   the store keeps, 4.5), **DTO versus entity versus domain object** (the shapes differ in
   names, optionality and trust, so one type for all three couples the API to storage), **schema
   as DTO** (a Zod schema and `z.output` give the validator and the type from one source,
   1.12.8; a class gives the type and, with decorators, rules), and the term **mapper** (a
   function from one shape to another: the lab's `orderBody` followed by the core, 5.2.5).
   Runs `shapes.mts` (a cut: the same order as wire JSON, parsed domain value and stored line,
   printed side by side; the field that exists only in storage) and `schema-or-class.mts` (the
   same DTO as a Zod schema and as a class, `typeof` of each at run time: the schema is a value,
   the interface is erased, 5.3.3). Says: the wire DTO is the contract; **the lab keeps the
   Zod schemas of 5.2 (`orderBody`, `listQuery`) and re-exports them**: no second definition
   (D125); a class DTO is what Nest's docs show first (**recalled, verify at
   `/techniques/validation`**) and what 5.4.8 compares; `z.infer` of a schema is the type used
   in a handler signature. Step 7: the leak: returning the stored row (with `passwordHash`
   or an internal `version`) directly; fix: map to the response shape (5.4.10 enforces it).
   Trade-off: schema as DTO (one source, runtime value, adapters) against class DTO (decorators
   and metadata, the Nest idiom, needs `emitDecoratorMetadata`) against a hand-written
   interface (no run-time check: 5.4.3). Step 9: **mass assignment** (a body key written into
   the stored shape: the schema strips it by default, P5); versioned shapes (named, P9);
   testing: the mapper is a pure function (5.2.9). `::: version`: Zod 4.6.7's default strip
   (P5), the 3.7.10 definition. Not run: OpenAPI generation from a DTO (7.4).
7. **Validation with Standard Schema** (430). Step 1: a controller declares `schema: orderBody`
   and **accepts an invalid order** because nothing runs it (P5 (a): bad body, status 201).
   Intuition: a schema is a passport check; someone must stand at the gate. Defines **Standard
   Schema** (2.8.6: reused, not re-defined) as used here, **`StandardSchemaValidationPipe`**
   (Nest 12.8.0's built-in pipe: runs the schema on one value and returns the parsed value or
   throws), **pipe (Nest sense)** (one sentence: a function Nest calls on a parameter before the
   handler; **writing one is 5.5**), the parameter **`schema` option** and **`pipes` option**,
   **`transform`** (default true: the output of the schema replaces the input: strip, coerce,
   default), **`exceptionFactory`** and the **per-place pipe** (the factory sees issues only: P5b),
   and **binding level (parameter)**; the other levels, `@UsePipes`, controller and global,
   are named with 5.5. Runs `schema-pipe.mts` (P5 (a), (b), the coerced and defaulted query),
   `coded-pipe.mts` (P5b: the lab's `coded(code)` factory: `exceptionFactory` produces
   `{"error":{"code","message"}}` for body and query separately), `transform.mts` (P5b: `transform`
   true and false against a body with `extra`) and `bind-guard.mts` (P11: a test that reads
   `ROUTE_ARGS_METADATA` and fails when a parameter has a schema and no pipe). Says: **a schema
   option is a declaration, a pipe is the enforcement**: the guard test is the cure for the silent
   failure (D123); a Zod schema is a Standard Schema, so the same pipe takes Valibot or ArkType
   (**named, not run**: 2.8.6 owns the standard); the pipe returns the **parsed** value, so the
   handler sees the schema's output type (`z.output`), not the raw body. Step 7: the silent
   bad-body run, diagnosis (no pipe on the parameter), fix and the guard test failing first.
   Trade-off: per-parameter pipes (explicit, repeated) against a global pipe (**5.5**) against
   the Express middleware of 5.2.5 (one place, easy to forget a route: the same failure);
   returning issues as a list (Nest's default) against the contract's single message. Step 9:
   **validate at the trust boundary and nowhere deeper** (1.12.7); unknown keys stripped (mass
   assignment); `maxErrorMessagesLength` for a hostile body of ten thousand bad fields (named;
   the default is 1,000,000: P5b); a schema is a run-time cost per request (named, not
   measured; 5.10). `::: version`: the built-in pipe, its options and the message format are
   12.8.0's (read in `standard-schema-validation.pipe.d.ts`); the recalled docs show
   `ValidationPipe` first. Not run: `errorFormat`, `validateCustomDecorators`.
8. **Validation with class-validator and the trade-off** (380). Step 1: a team arrives with
   `class-validator` DTOs and asks whether to adopt Zod. Intuition: the same gate with the rules
   written on the form instead of in a separate rulebook. Defines **`ValidationPipe`** (Nest's
   class-validator pipe), **class-validator** (decorators such as `@IsString()` on a class's
   fields: a rule list in metadata), **class-transformer** (`plainToInstance`, `@Type`: turns a
   plain object into a class instance), **`whitelist`**, **`forbidNonWhitelisted`**,
   **`transform`** (the three options of P6) and **`@nestjs/mapped-types`** (named: `PartialType`,
   `OmitType`: one run, P9). Runs `class-dto.mts` (P6: default, `transform`, `whitelist`,
   `forbidNonWhitelisted` with and without `whitelist` (the WARN), the query with `@Type`),
   `import-type.mts` (P6b: the **silent** `import type` trap beside the working value import) and
   `mapped.mts` (P9). Says: it needs `emitDecoratorMetadata` and a **value import** of every DTO
   class (5.3.3's rule, now with a silent failure); the default pipe returns the **plain
   object**, `transform` returns an instance; `whitelist` is a separate switch; class-transformer
   has had **no release since 2021-11-22** (D132; npm registry); class-validator messages are
   per-decorator strings. **The lab does not use it** (D130): the course's DTOs are schemas.
   Step 7: `import type` of a DTO class: 201 for a bad body (run), diagnosis (`design:paramtypes`
   is `Function`), fix. Trade-off, **against Standard Schema**: schemas give one source for
   validation, type, OpenAPI (7.4) and the client (the same schema runs in the browser, 1.12.8),
   work with any Standard Schema library and need no metadata, **but** lose the Nest idiom,
   mapped types and per-field decorators on a class that is also a model; class-validator is
   familiar to Nest teams and has decorators for every common rule, **but** ties validation to
   `reflect-metadata`, to a class and to a maintenance-light transformer. **Said as a judgement,
   not a measurement**; **no benchmark claim** (5.10). Step 9: `whitelist` stripping is mass-
   assignment control; `transform: true` on a query makes `"5"` a number only with `@Type`
   (P6); a class DTO is **not** validated if the parameter type is an interface (erased). `::: version`:
   class-validator 0.15.1, class-transformer 0.5.1, mapped-types 12.0.2 (D132, versions.md). Not
   run: `@ValidateNested` beyond the nested lines of P6, groups, custom validators.
9. **Built-in pipes and the error shape** (340). Step 1: `?limit=abc` is a 500 in a handler that
   did `Number(limit)`, and `limit=0` and `limit=101` pass a `ParseIntPipe`. Intuition: the
   built-in parse pipes are small turnstiles: each admits one shape. Defines **`Parse*Pipe`
   set** (`ParseIntPipe`, `ParseFloatPipe`, `ParseBoolPipe`, `ParseUUIDPipe`, `ParseEnumPipe`,
   `ParseDatePipe`, `ParseArrayPipe`; P7), **`DefaultValuePipe`**, the options `optional`,
   `errorHttpStatusCode` and `exceptionFactory`, and **the validation error shape** (Nest's
   default `{ message: string[] | string, error, statusCode }`, the contract's
   `{ error: { code, message } }`, and `HttpException` (named; **the family and filters are
   5.5**): P5b). Runs `parse-pipes.mts` (P7: the table of accepted and rejected values),
   `error-shapes.mts` (P5b: every exception body in one table: `NotFoundException()`, with an
   object, `HttpException` with a string, a plain `Error`) and `limit-compare.mts` (P7 and
   5.4.7: `ParseIntPipe` against the Zod `limit` schema on `0`, `101`, `abc`, `007`,
   `1&limit=2`). Says: `ParseIntPipe` checks **shape, not range**: `limit=0` and `101` pass and
   a huge digit string rounds (P7), so a range rule needs a schema; for `ref` (a free string) no
   Parse pipe applies; **a Parse pipe is right for one scalar, a schema for an object or a
   range**; a thrown `NotFoundException({ error: { code } })` sends the object verbatim, which
   is how the lab matches the contract (**the shape for every other failure is 5.5's filter**).
   Step 7: `limit=101` accepted, diagnosis and fix with a schema. Trade-off: `ParseIntPipe`
   (one line) against `z.coerce.number().int().min(1).max(100)` (range and default in one
   place). Step 9: **parse pipes are not a trust boundary for ranges** (said with the run); an
   error body must not echo input (the messages here do not); testing an error shape is a
   contract test (5.4.12). `::: version`: every message string is 12.8.0's. Not run:
   `ParseFilePipe`, `ParseArrayPipe` with `separator` beyond one row.
10. **Serialization on the way out** (310). Step 1: a handler returns the stored user and the
    answer contains `passwordHash` (P8: 200 with the field). Intuition: a customs check on the
    way out, the mirror of the one on the way in. Defines **response serialization** (shaping a
    value before it is sent), **leaking fields** (a field present in the returned value that the
    contract does not name), **`StandardSchemaSerializerInterceptor`** with `@SerializeOptions({
    schema })` (strip and check the output; **interceptor (Nest sense): one sentence, 5.5 owns
    it, the course uses a built-in**), and **`ClassSerializerInterceptor`** with `@Exclude()`
    (class instances only). Runs `leak.mts` (P8 (a)), `serializer.mts` (P8: schema, list, a failing
    item: 500, the interceptor's message not sent) and `class-serializer.mts` (P8: instance strips,
    **plain object leaks**). Says: the cheapest fix is to **map explicitly** in the service or
    controller; the interceptor is a safety net that fails closed; a failing output schema is a
    **server bug**, so 500 (not 400); `ClassSerializerInterceptor` does nothing for plain objects,
    which is what a service often returns (P8: the run). Step 7: the leak run, diagnosis (no
    output shape) and two fixes. Trade-off: explicit mapping (no framework, repeated) against the
    schema interceptor (one declaration, a safety net) against `@Exclude` (class DTOs only);
    allow-list (schema) against deny-list (`@Exclude`: a new field leaks by default). Step 9:
    **allow-list on output** is the safe default; do not log the full returned value; testing:
    the guard test of 5.4.7 extends to the serializer (named). `::: version`: the serializer
    interceptor is in `@nestjs/common` 12.8.0 (P8; source file named); recalled docs show
    `ClassSerializerInterceptor` first. **The lab does not use it** (D131: its responses are
    already shaped by the core's projection).
11. **Guided lab A: the orders controller and its DTOs** (410). See "Lab A" below. Steps (each
    with its saved run): 1. `orders.dto.mts` (re-exports `listQuery` and `orderBody`, the
    `ListQueryDto` type: D125), 2. `OrdersService` over the core service, 3. the `coded()` pipe
    factory and `POST /orders` (`@HttpCode(HttpStatus.CREATED)`, `Location` through
    `@Res({ passthrough: true })`), 4. `GET /orders/:ref` and `GET /orders` with the cursor,
    5. `OrdersModule`, 6. the tests (both runner summaries, `typecheck`, `git diff --stat`), the
    **guard test** and its mutation by hand (remove a pipe: it fails). Says: **the weakness
    Lab B removes**: no export yet and Express settings at Nest's defaults. Limits: no custom
    error filter (5.5), the 404 route and 405 answers are Nest's.
12. **Guided lab B: export, the contract suite and the comparison** (390). See "Lab B" below.
    Steps: 1. `EXPORT_LINES` provider in `StoreModule` and `GET /orders/export` as a
    `StreamableFile`; 2. `createNestHost`: an `express()` with the settings, `bodyParser: false`
    and `useBodyParser("json", { limit })` (P10); 3. the shared suite with `pipeline: false`
    (11 pass, 13 skipped); 4. host tests; 5. the **class-validator comparison** in `examples/5.4/`
    (same order, same bad bodies, both answers side by side); 6. run output: both runner
    summaries, the `serve-nest` start and `curl -i` for `POST`, `GET`, the export and a 404, **the
    13 skipped case names printed as the list 5.5 closes**, the differences table of 5.3.12
    re-run with the orders routes. Limits: 13 cases skipped, Nest's 404 and 413 shapes, no
    request id: 5.5.
13. **Common mistakes and debugging clinic** (230). Symptom table with five runs: (a) a schema
    that validates nothing (no pipe: P5 (a)) and the guard test; (b) a route that never
    matches or the wrong one (`:ref` before `export`: P1); (c) `@Res()` that hangs (P3); (d) a
    DTO class with `import type` (P6b); (e) a leaked field (P8). One-line warnings without runs:
    `ParseIntPipe` range (5.4.9), `forbidNonWhitelisted` without `whitelist` (P6), a stream that
    fails after the first byte (P4). Debugging: print the route metadata (`ROUTE_ARGS_METADATA`),
    print `design:paramtypes`, `curl -i` for the status and `content-type`, and `timeout` for a
    hang. `::: version`: wordings are 12.8.0's.
14. **Exercises (6)** (130). Tier 1 guided: (1) predict then run the order of `:ref` and `export`
    and fix it; (2) a `POST` that answers 202 with a `Location` header using `@HttpCode` and
    `@Res({ passthrough })`, and show what the missing `passthrough` does under a timeout. Tier 2
    independent: (3) a `PATCH` body schema (partial of `orderBody`) with the built-in pipe and a
    `coded` factory, plus the guard test; (4) compare `ParseIntPipe` + `DefaultValuePipe` with the
    Zod `limit` on six inputs and justify the choice. Tier 3 challenge: (5) an NDJSON export that
    destroys its source on client abort and fails closed on a source error (assert both); (6) stop
    a leaked `passwordHash` two ways (explicit mapping and the schema serializer) and a class DTO
    version of the same controller with `ValidationPipe` (`whitelist`, `transform`), asserting
    equal answers for a good body and stating the difference for a body with an extra key. Every
    solution is full in the key and run; every API a solution uses is taught (checked by grep);
    exercise mutants below.
15. **Interview (10) and quiz (9)** (250). Interview: what a controller is and what it must not
    hold (5.4.2); why route order matters (5.4.2); where each request value arrives and in what
    type (5.4.3); what `@Res({ passthrough: true })` changes (5.4.4); how you stream an export and
    what happens when it fails halfway (5.4.5); the three shapes of an order and why one type is a
    bug (5.4.6); how Nest enforces a Standard Schema and what silently breaks it (5.4.7);
    class-validator against a schema: when each (5.4.8); what `ParseIntPipe` does not check
    (5.4.9); how you stop a field leaking (5.4.10). Model answers and follow-ups in the key.
    Quiz: nine snippets run as one program `examples/5.4/quiz/quiz.mts` (through
    `run-nest-example.mjs`; one-line outputs, D42): the status of a bare `@Post`; the
    content-type of a returned number; which of two routes answers `/x/export`; the type of
    `@Query("limit")` for `?limit=5`; the status when a schema option has no pipe; the result of
    `ParseIntPipe` on `007`; the result of `limit=101` through `ParseIntPipe`; `transform: false`
    keeping an unknown key; a plain object through `ClassSerializerInterceptor`. Answers only in
    the key.
16. **Summary, cheat sheet, further reading, answer key** (1,400), generated by `build-key.mjs`.
    Summary names the through-line (a crossing of the edge needs a declaration and an
    enforcement; schemas are the declaration, pipes and interceptors the enforcement). The cheat
    sheet is a code block (routes and order, the parameter slots and their types, statuses and
    headers, `StreamableFile`, the three shapes, the schema option plus pipe, `coded()`, the
    Parse pipes and what they skip, serializer, the errors and their causes). Further reading:
    the Standard Schema spec (standardschema.dev: **fetched only if reachable**, else named), the
    Zod docs (read in 1.12), the class-validator README and class-transformer README shipped in
    their packages, Nest's shipped typings (named by package and version), and
    `https://docs.nestjs.com/` pages **named as not fetched** (the seven in Sources). Answer key:
    quiz answers with explanations, six full solutions (each run, saved), ten interview notes of
    100 or more words each (D44 count). **Obligations paid** list. The key's prose is capped at
    **1,450 words (hard stop)**.

### Teaching-step coverage (steps 8 and 9 per core section)

Steps 1 to 7 are in every core section as written above. The two steps most often thin in 5.1
to 5.3 are fixed by section:

| Section | 8 Trade-offs (against what) | 9 Performance, security, testing |
| --- | --- | --- |
| 5.4.2 | one controller per feature vs per verb; URI vs header versioning | duplicate routes found at the first request; build in the testing module |
| 5.4.3 | decorator slots vs `@Req()` vs whole-object `@Query()` | untrusted input; body size by `bodyLimit` |
| 5.4.4 | decorators vs `@Res()` vs passthrough | header injection (`%2F`), 204 has no body |
| 5.4.5 | `StreamableFile` vs array vs `@Res()` + `pipeline` | stream memory; abort destroys the source |
| 5.4.6 | schema as DTO vs class DTO vs interface | mass assignment; mapper is pure |
| 5.4.7 | per-parameter pipe vs global (5.5) vs middleware (5.2.5) | trust boundary; strip; error-list size; guard test |
| 5.4.8 | schema vs class-validator (maintenance, metadata, ecosystem) | `whitelist` as control; silent `import type` |
| 5.4.9 | Parse pipe vs schema | shape vs range; no echoed input |
| 5.4.10 | explicit mapping vs schema interceptor vs `@Exclude` | allow-list vs deny-list; failing output is a 500 |

## Terms

**Owned by this chapter** (Part plan section 3.1; each is added to course/glossary.md by the
section named, sorted; "(Nest sense)" where an earlier Part owns the general idea):

| Term | Section |
| --- | --- |
| controller (Nest sense); route decorators; route order; URI versioning (mechanism) | 5.4.2 |
| parameter decorators (`@Param`, `@Query`, `@Body`, `@Headers`, `@Req`); request object | 5.4.3 |
| default status codes; `@HttpCode`; `@Header`; return value rules; `@Res({ passthrough })`; `@Redirect`; `Location` header (Nest use) | 5.4.4 |
| `StreamableFile` | 5.4.5 |
| DTO class (Nest sense); the three shapes (wire, domain, persisted); DTO versus entity versus domain object; mapper | 5.4.6 |
| `StandardSchemaValidationPipe`; pipe (Nest sense, one sentence); the `schema` and `pipes` parameter options; `transform`; `exceptionFactory`; binding level (parameter); guard test (every schema is enforced) | 5.4.7 |
| `ValidationPipe`; class-validator; class-transformer; `whitelist`; `forbidNonWhitelisted`; `@nestjs/mapped-types` (named) | 5.4.8 |
| `Parse*Pipe` set; `DefaultValuePipe`; validation error shape | 5.4.9 |
| response serialization; leaking fields; `StandardSchemaSerializerInterceptor`; `ClassSerializerInterceptor` | 5.4.10 |

Not owned, **named only** with the owner's section: custom pipe, `PipeTransform`,
`ArgumentMetadata`, pipe scope and global binding (5.5), guards, interceptors (the concept),
filters, `HttpException` family and `@Catch` (5.5), `createParamDecorator`, `Reflector`,
Observable (5.5), `ConfigService` (5.6), repository port (5.7), OpenAPI (7.4), authentication
(Part 08), `supertest` (10.4), Fastify (5.10). **Terms avoided before their owner** (Part plan
section 4): no custom pipe, guard, interceptor or filter is written (the built-in serializer
interceptor is used in `examples/5.4/` with one sentence, "an interceptor (Chapter 5.5)"); no
`Observable` or RxJS operator; `HttpException` named in 5.4.9 only as the thing a handler may
throw; no `APP_PIPE`, `app.useGlobalPipes` or `@UsePipes` run (named with "Chapter 5.5").

**Used from earlier sections (cross-referenced, not re-defined)**: trust boundary (1.12.7), Zod
and `z.infer`, `z.coerce` (1.12.8), Standard Schema (2.8.6), DTO (3.7.10), idempotent POST
(3.7.9), NDJSON and web streams (3.7.6), cursor (4.3.10), the pipeline and the streamed export
(4.4.7, 4.4.10), body caps (4.7.4), `mapError` and the error contract (4.8), body parsing (5.1.7),
the Express error middleware and validation middleware (5.2.2, 5.2.5), the shared suite
(5.1.11, 5.2.12), the controller-as-thin-edge idea (1.2.5), providers, modules,
`design:paramtypes`, the testing module and `createNestHost` (5.3.x), mutant (4.2.15).

## Obligations (forward references to Chapter 5.4 in closed chapters and in 5.1 to 5.3)

From `grep -rnE "Chapters? 5\.4|Sections? 5\.4" book/` and the Part plan section 3.3 on
2026-12-30 (other hits are Section 1.5.4 to 4.5.4 and the TypeScript 5.4 release notes). Closed
files are **not edited**.

| # | Where | What it promises | Paid in |
| --- | --- | --- | --- |
| O1 | 5.3.3:8 ("Chapter 5.4 the controller") | the controller that injects a provider | 5.4.2, Lab A |
| O2 | 5.3.6:7 (`controllers`: "Chapter 5.4") | route classes under `controllers` | 5.4.2, Lab A (`OrdersModule` gains `controllers`) |
| O3 | 5.3.11:222, 302, 466, 908; 5.3.12:186, 451 ("a controller as 5.4 writes it", "No controller exists until Chapter 5.4") | an `OrdersController` consuming `OrdersService`; the `order-parser` successor is a pipe | Lab A (`orders.controller.mts`; `OrderParser` replaced, D125) |
| O4 | 5.3.12:1335 ("The shared suite does not run against Nest before Chapter 5.4") | the suite runs against Nest | Lab B (`contract.test.mts`: 11 pass, 13 skipped, D127) |
| O5 | 5.3.16:13 ("Chapter 5.4 runs the shared suite against this app") | the same | Lab B |
| O6 | 5.3 plan Consequences ("`OrdersController` goes into `OrdersModule`", `features.list: true`, "examples extend `tsconfig.nest.json`") | the lab's shape | Labs A and B |
| O7 | Part plan sections 3 and 4 (`StandardSchemaValidationPipe`, `ValidationPipe`, `Parse*Pipe`, `StreamableFile`, URI versioning, DTO) | the Part's terms | 5.4.2 to 5.4.10 (the Terms table) |
| O8 | Part plan section 6 row 5.4 | the lab arc | Labs A and B, with the deviations below |
| O9 | 5.2.5 and 5.2.12 ("the same validation, as a pipe in 5.4") if present; the Part plan "5.4 shows the same schema as a pipe" | the Express schemas reused | 5.4.6, 5.4.7, Lab A (`orders.dto.mts` re-exports) |

## Lab

Part plan section 6 row 5.4 is followed, with the deviations below. State before the chapter
(inspected 2026-12-30): `acme-orders/api-nest/` has `CoreModule.forRoot`, `StoreModule.forRoot`,
`OrdersService` (class-typed `OrderParser`, token-injected store and logger), `OrdersModule`,
`HealthModule`, `StartupLog`, `AppModule.register`, `createNestHost` and `serve-nest.mts`: **34
tests, all green; one controller (`GET /health`)**; `api-express/` has the schemas, service,
repository and controller the lab reuses. Every count below is a target, not a result: the
writers write every file afresh, wrap lines to 90 characters, run, and **report the real count**
(a count that cannot be reached is reported, not padded). Target **+30 passing tests** (D133):
`test:nest` becomes **64 passing and 13 skipped (77 tests)**; `npm test` is the two summaries,
the unchanged **669** and `test:nest`'s **64 passed, 13 skipped**; `node --test server/test/` stays
**287** and `node --test api-express/test/` **76** (the suite flag defaults to today's behaviour
for them). `src/`, `web/`, `web-next/` and `server/` do not change.

### Lab A (5.4.11) creates or changes

- `api-nest/src/orders/orders.dto.mts` (new) — re-exports `orderBody` and `listQuery` from
  `../../../api-express/src/orders/schemas.mts` (framework-free, already tested by 5.2) and
  exports `type ListQueryDto = z.output<typeof listQuery>` and `type OrderBodyDto`. **Imported,
  not copied** (D125; the alternative, a copy, would fork two definitions of the wire shape).
- `api-nest/src/orders/orders.service.mts` (changed) — `place(order: SupplierOrder)` (a value
  the pipe already validated; logs `order placed` with the ref), `find(ref)`, `list(query)`
  (the core service of `api-express`), `exportLines()`; composes `createOrderService(
  storeRepository(store, exportLines))`. `order-parser.mts` is **deleted** (5.3.11 prints its
  saved state from `examples/5.3/chapter-state/`: the 5.3.12 pattern, D105; the writer adds the
  copy for every changed file that 5.3 prints).
- `api-nest/src/orders/orders.controller.mts` (new) — `@Controller("orders")`; `coded(code)`
  returns `new StandardSchemaValidationPipe({ exceptionFactory: ... })` producing `new
  BadRequestException({ error: { code, message } })` (the contract's shape, **no custom pipe**:
  D122, D124); `@Post() @HttpCode(HttpStatus.CREATED) create(@Body({ schema: orderBody, pipes:
  [coded("INVALID_ORDER")] }) order, @Res({ passthrough: true }) res)` sets `res.location(
  `/orders/${encodeURIComponent(ref)}`)` and returns `{ ref }`; `@Get() list(@Query({ schema:
  listQuery, pipes: [coded("INVALID_QUERY")] }) query)`; `@Get(":ref") one(@Param("ref") ref)`
  throws `NotFoundException({ error: { code: "NOT_FOUND" } })` when absent. (`GET export` is
  Lab B and is declared **before** `:ref`.)
- `api-nest/src/orders/orders.module.mts` (changed) — `controllers: [OrdersController]`.
- Tests (**12**, `node:test`, compiled; temp folders removed in `t.after`):
  `test/orders-controller.test.mts` (**8**, testing module with an overridden store, real HTTP
  on port 0): `POST` 201, `Location` (`/orders/PO-1`) and the order stored; a ref with `/` is
  encoded (`%2F`); an invalid body 400 with the contract shape and nothing stored; an unknown key
  is stripped; `GET :ref` 200; an unknown ref 404 `NOT_FOUND`; `GET` list default limit and the
  cursor round trip; an invalid query 400 `INVALID_QUERY`. `test/binding.test.mts` (**3**): every
  parameter with a `schema` also has a pipe (via `ROUTE_ARGS_METADATA`; P11), the controller's
  `design:paramtypes` names `OrdersService`, and the route-order guard (`export` is registered
  before `:ref` once Lab B adds it: the test is written in Lab A against the list of handlers and
  extended in Lab B). `test/orders-service.test.mts` (**6 to 7**, net +1): the service takes a
  validated order (the 5.3.11 parse case moves to the controller test) and `list` is covered.
- Run output: both runner summaries (669 then `test:nest` 46: **34 + 12**), `typecheck` exit 0,
  the guard test failing when a pipe is removed (run once by hand, then restored), `git diff
  --stat`.

### Lab B (5.4.12) creates or changes

- `api-nest/src/tokens.mts` (changed) — `EXPORT_LINES` (a `Symbol`: a function returning the
  NDJSON `Readable`).
- `api-nest/src/store/store.module.mts` (changed) — the owning form provides `EXPORT_LINES` as
  `() => createReadStream(path.join(config.DATA_DIR, LOG_NAME))` and the borrowed form takes
  `exportLines` from the options (`useValue`); both export it. **2 tests** (`store-module.
  test.mts`): owning exports the file as lines; borrowed uses the given function.
- `api-nest/src/orders/orders.controller.mts` (changed) — `@Get("export") exportAll()` returns
  `new StreamableFile(exportLines(), { type: "application/x-ndjson" })`, **declared before
  `@Get(":ref")`**.
- `api-nest/src/app.module.mts` (changed) — `AppOptions` gains `exportLines?`.
  `api-nest/src/nest-host.mts` (changed) — builds `express()` with `disable("x-powered-by")`,
  `set("etag", false)`, `enable("case sensitive routing")`, `enable("strict routing")`, passes
  it as `new ExpressAdapter(expressApp)` (**P10: settings after `create` do nothing**), creates
  the app with `{ logger: false, abortOnError: false, bodyParser: false }` and calls
  `useBodyParser("json", { limit: bodyLimit })` before `init()`. **5 tests** (`nest-host.test.mts`):
  the export streams NDJSON with the right type; a body over the limit is 413 (**status only**:
  the shape is 5.5's); `/orders/` and `/ORDERS/PO-1` are 404; `x-powered-by` and `etag` are
  absent; `bodyLimit` from the options is applied.
- `api-contract/order-api.suite.mts` (changed) — `ApiFeatures.pipeline?: boolean`; `const gated
  = features.pipeline === false ? { ...limit, skip: "needs the request pipeline (Chapter 5.5)"
  } : limit;` applied to the 13 cases in P12; the Express and server callers do not pass it, so
  **their counts do not move**. 5.2.11 and 5.1.11/5.1.12 print this file: **their blocks are
  replaced by chapter-state copies** (examples/5.4/chapter-state/, `check-blocks.mjs` reads it).
- `api-nest/test/contract.test.mts` (new, **11 pass, 13 skipped**) — `describeOrderApi("Nest
  app", ..., { list: true, pipeline: false })` over `createNestHost` and `openTempStore`.
- `examples/5.4/dto-comparison/` (new, **not** in `acme-orders`; D130) — the same
  `POST /orders` as a class-validator DTO with `ValidationPipe` (`whitelist`, `transform`) beside
  the schema pipe: the same four bad bodies, both answers printed. Runs through
  `run-nest-example.mjs`; not a test of the lab.
- `package.json` — `dev:nest` unchanged; `acme-orders/README.md` — one bullet each for
  `orders/{controller,dto}` and the `contract.test.mts` skip note.

Lab B test count: store-module 2 + nest-host 5 + contract 11 passing (13 skipped) = **18**.
Lab total **30**; `test:nest` **64 passing, 13 skipped**; `npm test` sums **669 + 64**; server
**287**; api-express **76**. **Ports**: no test needs a fixed port (port 0); the manual demo and
the `dev:nest` run use ports **3725 to 3739, one at a time**, checked free with `curl` first
(3725 for the demo; none left after, shown with `curl`'s `000`).

### Deviations from the Part plan (recorded in decisions.md)

- **D121** (sections and budget): the Part plan's nine core sections and 16 files and 6,200
  words are kept; the key is budgeted at 1,400 with a hard stop at 1,450.
- **D122** (`StandardSchemaValidationPipe` is built in): the lab uses Nest 12.8.0's pipe, no
  custom pipe (P5); a custom pipe is 5.5's.
- **D126** (Express settings): `case sensitive routing` and `strict routing` come from an
  `express()` passed to `ExpressAdapter` (P10); `bodyParser: false` plus `useBodyParser`.
- **D127** (suite): the suite runs against Nest with a `pipeline` flag: 11 pass, 13 skipped
  (Part plan: "suite against the Nest app"; closes in 5.5).
- **D133** (test target): the Part plan's +30 is kept as **passing** tests (`test:nest` 64
  passing plus 13 skipped, 77 registered); skipped tests are reported separately.

## Mutant-probe plans

The 4.10, 4.11, 5.1, 5.2 and 5.3 lessons are binding: mutants generated by operator class from
the source, every candidate run or listed as skipped with a reason, every survivor listed with
file, line, operator and a one-line reason, **no "equivalent" label without a run that shows
identical behaviour on a stated input set (otherwise "not covered by an input" with the input
named: 5.2 F-3)**, no "expected few" before the run, each mutant runs only its module's test
files serially under `timeout 60`, a hang is counted separately, scripts run twice in a scratch
copy with identical verdicts, end with the `git diff` check and a leftover listing; **a script
that reads the live tree says so in its header** or reads a chapter-state copy. "Mutant" is
cross-referenced to 4.2.15. **Plan: about 85 mutants across the two labs (70 to 110) and about
45 for the exercises.** The generator is copied from `examples/5.3/mutate.mjs` with another file
list (D136); a mutant that breaks only the build is reported as "build error, skipped"; each
mutant builds into a scratch `dist` in the scratch copy (symlinked `node_modules`) and runs only
that module's compiled tests.

- **Lab A** (`examples/5.4/probe-lab-a-mutants.sh`, about **45**): `orders.controller.mts` (a
  `pipes` entry removed from a schema parameter: **must die** through `binding.test.mts`; the
  `schema` removed; the two `coded` codes swapped; `@HttpCode` removed (**forecast: survives; to
  be shown equivalent with a run on `POST`'s 201 default**: D128); `passthrough` removed:
  **must die** (the request hangs: counted as a hang or a timeout kill, reported apart);
  `encodeURIComponent` removed: **must die** through the `%2F` test; the `Location` prefix;
  `NotFoundException` code; `list` argument order), `orders.service.mts` (`place`'s log, `find`'s
  branch, `list` forwarding), `orders.dto.mts` (a re-export swapped), `orders.module.mts`
  (`controllers` removed: **must die**), the binding test's own list (a decorator order change).
  **Forecast survivor classes (not a claim)**: log message wording, an equivalent `@HttpCode`.
- **Lab B** (`examples/5.4/probe-lab-b-mutants.sh`, about **40**): `orders.controller.mts` (the
  `export`/`:ref` order swapped: **must die**; the stream type; `StreamableFile` replaced by an
  array), `store.module.mts` (`EXPORT_LINES` branch swapped), `nest-host.mts` (each `express()`
  setting removed: **must die** by the matching host test; the `limit` argument; `bodyParser` flag
  flipped; `useBodyParser` removed), `order-api.suite.mts` (the `pipeline` gate: `skip` removed
  makes 13 failures: **must die** by the contract file), the host tests.
- **Exercises** (`probe-exercise-mutants.sh`, about **45**): the six solutions mutated; target
  **at least 85% killed, the real figure reported** (5.1 77%, 5.2 88.4%, 5.3 90%); survivors
  listed.
- Every script runs in a copy and ends with `git diff --stat` empty and a leftover listing
  (`pgrep` empty, no `dist` left in the live tree).

## Notes for section writers

Lessons from reviews/chapter-4.1.md to 4.11.md and reviews/chapter-5.1.md to 5.3.md apply, plus:

- **Re-run before you print.** The probe outputs are leads: run each example into
  `examples/5.4/`, print what the run printed, and if a fact does not reproduce record the run
  and say so in decisions.md. A claim the plan does not list in "Verified facts" is probed first,
  and the claim follows the run. **Two leads are not probed yet**: `errorFormat` (typings only,
  named) and the client-side read of an aborted stream body (5.4.5 prints what `fetch` threw: a
  `TypeError`, class only).
- **State a cause as fact only when a saved run or a quoted source line shows it** (5.3 review
  F-1, F-6). The `StreamableFile` failure rules cite `router-response-controller.js` or are
  worded "the run shows"; the silent `import type` cites `design:paramtypes` printed. "`@Injectable()`
  is not the cause of `design:paramtypes`" (5.3 F-1): any decorator does it, and a controller is
  decorated by `@Controller`.
- **`::: version` boxes in every core section** (5.1 F-1 and 5.2 F-1 were the same finding): the
  plan fixes the content per section above. The chapter box (5.4.1) lists the pinned set and the
  class-transformer correction.
- **Define before use**: 5.4.2 uses no pipe; `schema` and `pipes` options first appear in 5.4.3
  as "the object form, 5.4.7" and are defined in 5.4.7; `StandardSchemaValidationPipe` first in
  5.4.7 (5.4.6 shows schemas only); `ValidationPipe` first in 5.4.8; `Parse*Pipe` first in 5.4.9
  (5.4.3 does not use one); `StandardSchemaSerializerInterceptor` first in 5.4.10. A term used
  before its row says "(Section 5.4.N)".
- **Examples that fail**: the real `node` or `tsc` command and error, from a file under
  `examples/5.4/broken/` (excluded), never from a deleted scratch file.
- **Nest error text is printed from runs**; multi-line messages are cut to the first line in the
  script and the cut is said. The text is 12.8.0's: a `::: version` box says so.
- **No guide page quoted**; "recalled, verify at `https://docs.nestjs.com/<page>`" names the
  page. No docs claim about pipes, interceptors or order that the run does not show.
- No `any`, no `@ts-ignore`, no enum or namespace declaration, no parameter property: classes
  declare fields (`field!: type` for a DTO class) and assign in the constructor. Use `import
  type` for every type, interface and class used only as a type; **a DTO class used as a
  parameter type is a value import** (P6b), and so is a controller's service type.
- **Lab code imports the core only through `"acme-orders"`**; imports from `server/` and
  `api-express/` are relative with `.mts`; tests import `../src/...mts`.
- Every code block carries a `// file:` line and is byte-identical to the file; every `$ command`
  block equals its saved output; `check-blocks.mjs` passes; tests print no durations.
- **A file that Lab A or B changes and that an earlier section prints** (`orders.service.mts`,
  `orders.module.mts`, `store.module.mts`, `nest-host.mts`, `app.module.mts`, `tokens.mts`,
  `order-api.suite.mts`, the tests): the lab writer saves the earlier state under
  `examples/5.4/chapter-state/` and the earlier section's template prints it (5.3's pattern:
  D105; `check-blocks.mjs` reads the folder). **The writer of Lab A lists the changed files
  first and checks every printing section with grep** (`grep -rln "acme-orders/<path>" book/`).
- **Glossary**: update course/glossary.md in each section's session, sorted; "DTO class (Nest
  sense)" cross-references 3.7.10; "pipe (Nest sense)" says one sentence and "custom pipes:
  Chapter 5.5"; "`StreamableFile`" gives the 12.8.0 streaming-body note.
- **Section numbers**: write exact cross-references; `check-refs` passes and the writer opens
  each cited section's heading. The sections this chapter cites most: 1.12.7, 1.12.8, 2.8.6, 3.7.6,
  3.7.9, 3.7.10, 4.3.10, 4.4.7, 4.4.10, 4.7.4, 5.1.7, 5.1.11, 5.2.5, 5.2.12, 5.3.3, 5.3.12.
- **Persistent hygiene**: no Nest process outlives a probe (`pgrep` check); nothing prints a path,
  port, pid or timestamp; ports **3725 to 3739, one at a time**, and a free check before each.
- Wrap prose at 88 columns; code lines at most 90 characters; at most 25% bullets and tables per
  teaching section; the cheat sheet is a code block; word counts include headings; ceilings are
  +8%; the chapter hard cap is 7,000; **the key stops at 1,450**.
- The site (`site/`): after 5.4.01 the writer runs `cd site && npm test` once (a failure is
  reported, not fixed here).
- The probe folder `examples/5.4/plan-probes/` stays as written; section writers do not move or
  delete it. The 5.4.01 writer runs `git status` and `node scripts/typecheck-examples.mjs` to
  check that the folder is ignored by the typecheck.

## Facts to re-run (leads, not facts)

| # | Lead | Section | How to re-run |
| --- | --- | --- | --- |
| R1 | P1 verbs, defaults, return rules, route order | 5.4.2, 5.4.4 | `routes.mts`, `status.mts` |
| R2 | P1b path syntax | 5.4.2 | `paths.mts` |
| R3 | P2 slot values and errors | 5.4.3 | `params.mts`, `bad-input.mts` |
| R4 | P3 passthrough, hang, redirect, `%2F` | 5.4.4 | `response.mts` |
| R5 | P4, P4b `StreamableFile`, failures, abort, streaming body | 5.4.5 | `streamable.mts`, `abort.mts`, `streaming-body.mts` |
| R6 | P5, P5b schema option, pipe, factory, `transform`, messages | 5.4.7 | `schema-pipe.mts`, `coded-pipe.mts`, `transform.mts` |
| R7 | P11 guard via `ROUTE_ARGS_METADATA` | 5.4.7, Lab A | `bind-guard.mts`, `binding.test.mts` |
| R8 | P6, P6b class-validator options, `import type` trap | 5.4.8 | `class-dto.mts`, `import-type.mts` |
| R9 | P9 versioning, mapped types | 5.4.2, 5.4.8 | `versioning.mts`, `mapped.mts` |
| R10 | P7 Parse pipes and messages | 5.4.9 | `parse-pipes.mts`, `limit-compare.mts` |
| R11 | P5b exception bodies | 5.4.9 | `error-shapes.mts` |
| R12 | P8 serialization | 5.4.10 | `leak.mts`, `serializer.mts`, `class-serializer.mts` |
| R13 | P10 Express settings, body limit | Lab B | `nest-host.test.mts`; `examples/5.4/router-settings.mts` |
| R14 | P12 suite 11 + 13 and `startApp` | Lab B | `contract.test.mts` |
| R15 | P13 baseline 669 / 34 / 287 / 76 and the lab counts 46 / 64 / 13 | Labs A, B | `npm test`, `node --test server/test/`, `node --test api-express/test/` |
| R16 | versions: class-transformer 0.5.1 on 2021-11-22 | 5.4.1, 5.4.8 | `npm view class-transformer time` |

## Risks

- **Word budget.** Target 6,200 (D121); expected draft 5,750 to 6,020 and a fix pass of 400 to
  1,100 leave about 0 to 600 words under the 7,000 cap in the bad case. Mitigation: the key's hard
  stop, the trim order above, and the review's fix pass is told it has about 650 words.
  **Needs the author if the draft lands above 6,300.**
- **The lab touches files that 5.1, 5.2 and 5.3 print.** `order-api.suite.mts`
  (5.1.11, 5.1.12, 5.2.11), `orders.service.mts`, `orders.module.mts`, `store.module.mts`,
  `nest-host.mts`, `app.module.mts`, `tokens.mts` and tests (5.3.11, 5.3.12). Without
  chapter-state copies `check-blocks.mjs` fails. Mitigation: the Lab A and Lab B writers save
  the states first (Notes for section writers).
- **The silent failures** (a schema with no pipe; a DTO class imported as a type) are the
  chapter's main traps; the guard test and the clinic say so; the lab has one guard test and a
  mutation that must die.
- **`@Res()` hangs in an example.** Every such run uses `AbortSignal.timeout` and `timeout`; a
  hang is a counted result, not a failure of the script.
- **Docs sites blocked.** `docs.nestjs.com` is "recalled, verify" everywhere; the chapter relies
  on shipped sources and runs.
- **Streaming facts are version-sensitive.** The 12.8.0 streaming-body path (P4b) is newer than
  the recalled docs; the box says so and the lab uses `StreamableFile`.
- **The class-validator comparison is an incumbent, not the course's choice**; the section states
  the trade-off as a judgement without a benchmark; class-transformer's last release is
  2021-11-22 (a maintenance fact, from the registry).
- **13 skipped tests are visible in `test:nest`.** The summaries print `skipped 13`; the chapter
  says why and 5.5 removes them. A reader who prefers zero skips can set `pipeline: true` and sees
  13 failures: shown once in Lab B.
- **Mutation run time.** About 130 mutants at a build and a test run each; each script runs in
  the background with `timeout` and is run twice. `passthrough` removed hangs a request: the
  mutant harness uses `timeout 60` and counts it as a hang.
- **Example runner reuse.** The 5.3 runner and configs are extended, not replaced; the 5.4.2 writer
  reports the three files it touches.

## Decisions taken in this plan (also in course/decisions.md)

- **D121** 16 files, nine core sections as in the Part plan, 6,200 planned prose words (6,210 by
  the table; non-key 4,810 expected at 90 to 95%; key 1,400 with a hard stop at 1,450; about 650
  left for the fix pass).
- **D122** The lab uses Nest 12.8.0's built-in `StandardSchemaValidationPipe`; no custom pipe is
  written (a custom pipe is 5.5).
- **D123** Binding is **per parameter** (`@Body({ schema, pipes })`); a schema with no pipe
  validates nothing (probe), so `binding.test.mts` reads `ROUTE_ARGS_METADATA` and fails when a
  parameter has a schema and no pipe; the controller-level (`@UsePipes`, which the probe showed works with the schema option) and global bindings are 5.5.
- **D124** The contract's error shape comes from a `coded(code)` factory that wraps the built-in
  pipe's `exceptionFactory`, one pipe instance per place (the factory sees issues only);
  `NotFoundException({ error: { code } })` sends its object verbatim; every other failure keeps
  Nest's default shape until 5.5.
- **D125** The lab **imports** `orderBody` and `listQuery` and the core service and repository
  from `api-express` (framework-free) instead of copying them; `orders.dto.mts` re-exports and
  types them; `order-parser.mts` is deleted and its saved state kept in a chapter-state folder.
- **D126** Express settings (`case sensitive routing`, `strict routing`, `x-powered-by`, `etag`)
  are set on an `express()` passed to `new ExpressAdapter(...)`: set after `NestFactory.create`
  they have no effect (probe); the body limit uses `bodyParser: false` and `useBodyParser("json",
  { limit })`.
- **D127** The shared suite gains `ApiFeatures.pipeline?: boolean`; with `false` the 13 cases that
  need the 5.5 pipeline are `skip`ped with a reason; the Nest contract file registers 24, 11 pass,
  13 skip; the Express and server callers are unchanged.
- **D128** `create` states `@HttpCode(HttpStatus.CREATED)` although 201 is the default (the lab
  arc names it); a mutant removing it is documented as equivalent **with a run**.
- **D129** The lab's export returns `new StreamableFile(lines, { type: "application/x-ndjson" })`;
  Nest 12.8.0's streaming-body path (a bare `Readable`, async generators) is shown in 5.4.5's
  `::: version` box and not used.
- **D130** The class-validator and class-transformer comparison lives in `examples/5.4/` only;
  both and `@nestjs/mapped-types` are added to the **root** `package.json` devDependencies
  (`--save-exact`) by the 5.4.8 writer, never to `acme-orders`.
- **D131** Serialization (5.4.10) is run in `examples/5.4/` only; the lab's responses are already
  shaped by the core's projection (`{ ref }`, the list items), so it adds no interceptor.
- **D132** course/versions.md corrects class-transformer: 0.5.1 was published 2021-11-22 (the
  registry's `modified` is 2022-12-09); the maintenance fact is "no release since 2021-11-22".
- **D133** Test target +30 passing: Lab A 12, Lab B 18 (11 contract + 5 host + 2 store);
  `test:nest` 64 passing and 13 skipped; `npm test` 669 plus 64; skipped tests are reported
  separately; server 287 and api-express 76 unchanged.
- **D134** URI versioning is named as the mechanism and run once; `*splat` and `{/:id}` route paths
  are shown in 5.4.2 as Express 5's (5.1.6).
- **D135** Examples extend the 5.3 runner: `5.4/**` excluded from `examples/tsconfig.json`,
  included in the two Nest tsconfigs and in the Nest pattern of `scripts/typecheck-examples.mjs`.
- **D136** Mutation tooling copied from `examples/5.3/mutate.mjs` with a new file list; a `passthrough`
  removal that hangs a request is a counted hang.

## Consequences

- **For 5.5**: the 13 skipped cases of the shared suite are 5.5's acceptance test (405 with
  `Allow`, BAD_JSON, BODY_TOO_LARGE shape, the declared-length answer, BAD_URL, INTERNAL 500, the
  404 shape, the request id): `AppExceptionFilter` and a request-id middleware remove the
  `pipeline: false`; the per-parameter `coded()` pipes become a `ZodPipe`-style custom pipe or an
  `APP_PIPE`; `ValidationPipe` and the serializer interceptor are the examples of "built-in
  pipe" and "built-in interceptor" that 5.5 opens up; the guard test extends to guards.
- **For 5.6**: request context and tenant resolution read the `x-tenant` header with `@Headers`
  (5.4.3's slot); the `CONFIG` provider is unchanged.
- **For 5.7**: `OrdersService` composes the core service over `storeRepository`; a repository
  port replaces `storeRepository` without a controller change (the controller holds no rule).
- **For 5.10**: the Express settings, the body limit and the `ExpressAdapter(express())` shape are
  the starting point for the Fastify comparison (the settings do not carry over).
- **For Part 07**: a schema as DTO is the input to OpenAPI generation (7.4).
- **For the test counts of 5.5 to 5.10**: every Part plan target after 5.4 starts from `npm test`
  669 plus `test:nest` 64 passing and 13 skipped (the skips are removed in 5.5).
- **For course/versions.md**: one cell (class-transformer 0.5.1 date) is corrected by the 5.4.8
  writer; no other version changes.
