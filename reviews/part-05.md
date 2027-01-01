# Part 05 Review (FINAL, chapters 5.1-5.10) - Express & NestJS

Date: 2027-01-01. Scope: book/05-express-nestjs (10 chapters, 160 section files),
acme-orders/{api-express,api-nest,api-contract} and the one `server/` seam,
examples/5.1-5.10, course/{glossary,progress,outline,decisions,versions}.md, GUIDE.md,
acme-orders/README.md, against course/plans/part-05.md, the ten chapter plans and
reviews/chapter-5.1.md to 5.10.md (Resolutions). Branch claude/part-05, HEAD a9daf90
("Chapter 5.10 complete"). Node.js 26.15.1 (`source /opt/nvm/nvm.sh && nvm use 26`). The
reviewer edited no book section, example, code, plan or course file; the only file
written is this one. Every probe ran one at a time; `pgrep node` after the runs found no
process left and `git status` was clean before this file was added. The chapters were not
re-reviewed line by line: this review samples them for regressions and checks what no
single chapter review can see (promises, ownership across chapters, shared numbers,
bookkeeping, the reader path).

Verdict: **ready to close Part 05 after the one Major (M-1) is decided.** Nothing is a
build, test, type, reference, format or saved-output failure; every gate is green and
every count agrees.

Counts: blocker 0, major 1, minor 8, nit 6 (15 findings). Needs author decision: 4 items
(section 8).

## Gates, all run now

| Gate | Result |
| --- | --- |
| `node scripts/check-book.mjs` | 806 files, no problems |
| `node scripts/check-refs.mjs` | 4,946 references, 0 broken, 166 forward (the 42 forward mentions in Part 05 point at Chapters 6.2, 6.6-6.9, 6.12, 7.1-7.4, 7.6, 7.7, 7.9-7.11, 8.4, 9.6, 9.7, 10.2, 10.4; every outline title fits the claim, sampled with the citing line) |
| `npm run typecheck:examples` | four configs ok (`tsconfig.json`, `.react`, `.nest`, nest build `--noEmit`) |
| `acme-orders: npm run typecheck` | exit 0 (`tsc && web && web-next && server && api-express && api-nest`) |
| `acme-orders: npm test` | root run **669 tests, 669 pass, 0 fail**, then `test:nest` **336 tests, 336 pass, 0 fail** (49.8 s; matches 5.10.11, 5.10.12, 5.10.16:15 and README) |
| `site: npm test` | 14 pass, 0 fail |
| `build-section.mjs --check` 5.1-5.10 | every one of the 16 files per chapter "equal", 0 not equal |
| `build-key.mjs --check` 5.1-5.10 | equal (printed with the section list above) |
| `check-blocks.mjs` 5.1-5.10 | 0 problems in all ten (58, 89, 84, 56, 46, 41, 63, 57, 38, 46 code blocks) |
| Saved outputs re-run (10 examples across 5.1-5.10: `route-table`, `query-parser`, `hello-app`, `res-interceptor`, `filters`, `guards`, `job-context`, `envelope`, `upgrade`, `build`) | 10 identical to the saved `-output.txt` (below its `$` command line) |
| Installed packages against `course/versions.md`, root `package.json` and `acme-orders/package.json` | all equal: express 5.3.0 (router 2.3.0), @types/express 5.0.6, @nestjs/* 12.8.0, @nestjs/config 12.1.2, schedule 12.0.5, event-emitter 12.0.4, terminus 12.2.1, platform-fastify 12.8.0 with fastify 5.12.10, bullmq 6.9.11, ioredis 6.2.0, zod 4.6.7, rxjs 7.8.2, reflect-metadata 0.2.2, tsx 4.23.15, typescript 6.0.3; no `^` or `~` range in either file; the two `package.json` agree wherever both list a package |
| `::: version` boxes (all 160 files, script) | Express 5.3.0 (17), Nest/NestJS 12.8.0 (49), TypeScript 6.0.3 (30), Zod 4.6.7 (17), RxJS 7.8.2 (11), Fastify 5.12.10, Terminus 12.2.1, class-validator 0.15.1, class-transformer 0.5.1, SQLite 3.54.1, Node.js 26.14.0 (5.1-5.8, 42 boxes) or 26.15.1 (5.8-5.10, 12 boxes, each naming the pin); one tool, one version, except Docker (m-5) |

Test-count chain (root 669, then `test:nest`), each step checked against the book's own
`ℹ tests` lines and the "goes from" sentences: 5.1 596 then 620 (server 274 then 281);
5.2 656 then 669 (server 287); `test:nest` 5.3 14 then 34; 5.4 46 then 64 passing (13
skipped, the class-validator comparison); 5.5 77 then 100; 5.6 123 then 125; 5.7 166 then
189; 5.8 223 then 246; 5.9 287 then 293; 5.10 320 then 336. Every "baseline was X" line
matches the previous lab's end figure. The numbers named in the request are all correct
historical statements: 287 is the `server/` count from 5.2.12 on and `test:nest` after
5.9.11; 293 is `test:nest` after 5.9.12; 320 after 5.10.11; 313 and 325 occur in no book
section, README or GUIDE (325 in progress.md is a word count). No stale final figure
survives in book/, README or course/.

## 1. The Part plan's promises and obligations

Method: plan sections 3.1, 3.3, 4, 6, 9 and 11 against the files, the "Obligations paid"
blocks of 5.3.16 to 5.9.16, and a grep of the Part 04 closed files for "Chapter 5.x".

| Promise (plan) | Delivered in |
| --- | --- |
| 3.3: DI as a container, the pure core still holds (1.2.5) | 5.3.2 (lines 95, 168) |
| 3.3: decorators not erasable, which form, what `tsx` does (1.12.4) | 5.3.3 ("Section 1.12.4's use tsx or a bundler holds for tsx only when ..." line 255), probes saved |
| 3.3: request handler is the boundary that logs and reports (1.7.3) | 5.2.2, 5.2.3 (error layer) and 5.5.9 (filter): paid in substance, never cited (N-1) |
| 3.3: job retry with a cap against a fail-fast request (1.7.6) | 5.8.2, 5.8.3 (`retry` of 1.7.6 inside the queue, cap and jitter), 5.8.11 |
| 3.3: `express.Router`, `express.json({ limit })` against `readJsonBody` (4.7.3, 4.7.4, 4.7.16) | 5.1.5, 5.1.7, 5.1.11 |
| 3.3: drain mounted under Express; Nest hooks against the coordinator (4.11.16) | 5.1.12 (line 83: `withProbes` and `drainServer` unchanged), 5.10.4 |
| 3.3: tenant context in Nest (glossary `multi-tenancy`) | 5.6.7 to 5.6.10 |
| 3.3: DTOs and validation pipes (Part 01 plan) | 5.4.6 to 5.4.9 |
| 3.3: the router replaces the path switch, the contract stays (Part 04 plan 10) | 5.1.11 and 5.1.12 (24-case suite against Part 04, Express, later Nest) |
| 1: one `server/` change (the `createServer` seam) plus tests | `git diff 224ccae HEAD -- acme-orders/{server,src,web,web-next}`: 3 files, +133 -1 (`start-app.mts` 5 lines, `server/test/contract.test.mts`, `server/test/start-app-create-server.test.mts`). `src/`, `web/`, `web-next/` untouched |
| 1: the three implementations answer alike | `api-contract/order-api.suite.mts` runs on the Part 04 server (21), Express (24) and Nest (29 with auth) |
| 6: 5.1 Express app, middleware, seam, `serve-express` | `api-express/{src,bin,test}`, `start-app.mts` seam, `npm run dev:express` |
| 6: 5.2 errors, `validate`, list with cursor, feature folders, `createApp(deps)`, `/v1` prefix, fake repository | `api-express/src/{errors,validation,orders,health,create-app.mts}`, `test/fake-repository.mts` |
| 6: 5.3 skeleton, async store provider, `CONFIG`/`LOGGER`, testing module, Nest in `startApp`, build + `test:nest` | `api-nest/src/{core,store,health,nest-host.mts,app.module.mts}`, `package.json` scripts `build:nest`, `test:nest`, `dev:nest` |
| 6: 5.4 controller, Zod pipe, Parse pipes, `StreamableFile`, suite on Nest, class-validator kept in examples | `orders.controller.mts`, `examples/5.4/`, `contract.test.mts` |
| 6: 5.5 guard, interceptors, pipe, filter, order test, `APP_*`, functional middleware | `api-nest/src/{auth,pipeline}`, `pipeline-order.test.mts` |
| 6: 5.6 tenant context, isolation tests, `Scope.REQUEST` measured, `@nestjs/config` | `api-nest/src/{tenant,config}`, `scoped-variant.test.mts`, `tenant-isolation.test.mts` (the plan's examples-only `@nestjs/config` became a real module in the lab; recorded, README says so) |
| 6: 5.7 port, three adapters, contract suite three times, `TransactionManager`, ORMs in prose | `api-nest/src/data`, `order-repository.suite.mts`, 5.7.10 |
| 6: 5.8 queue port, schedule with a lock, `@OnEvent`, `202` imports, BullMQ example | `api-nest/src/jobs`, `examples/5.8/` (BullMQ against a throwaway `redis-server`), 5.8.9 |
| 6: 5.9 TCP service, `ClientProxy` with deadline, envelope, `@EventPattern`, hybrid, failure paths, Redis example | `api-nest/src/{quote,audit}`, `hybrid.test.mts`, `examples/5.9/` |
| 6: 5.10 logger adapter, Terminus details, hooks against the coordinator, Fastify measured, `--cpu-prof`, image, upgrade checklist | `api-nest/src/observability`, `adapters.test.mts`, `api-nest/Dockerfile`, `upgrade-checklist.test.mts`, 5.10.6 and 5.10.7 |
| 9: every output saved, run, pasted; version boxes from versions.md; refs and format pass | section 2 and the gate table |
| 11: accepted gaps stay out (auth, OpenAPI, GraphQL, WebSockets, gRPC, ORMs run, observability stack, `supertest`, Nest view engine) | each is named with a forward reference only; `supertest` named in 5.3.10 and 5.2.9, never installed |

Every chapter plan's deviation from the Part plan is recorded in decisions.md (for
example D317, D371, D430: 5.8, 5.9 and 5.10 became 9 core sections and 16 files; the
plan's 164 files are 160 now). Two promises were not recorded as deviations: m-3 (the
plan's table was never amended) and m-7 (5.10's "security pointers").

## 2. Terms, glossary and ordering of teaching

- 427 glossary rows in 5.x; 1,353 rows overall; **no duplicate term** (case-insensitive,
  backticks stripped); every 5.x "Defined in section" names an existing file, and 77
  compound rows whose exact key does not occur verbatim were spot-checked (for example
  `constructor injection` 5.3.2 line 98, `async provider` 5.3.5, `functional middleware`
  5.5.3, `logger adapter` 5.10.2): all define the term under a variant spelling.
- Bold definitions: the same bold phrase in two Part 05 chapters only where the plan
  allows it, each checked in context: `default final handler` (5.1.6 names it and points
  to 5.2.3, which owns it), `interceptor` (5.4.10 says "Chapter 5.5 owns it"),
  `platform adapter` (5.10.5 points back to 5.3.4), `route order` (5.4.2 is the "(Nest
  sense)" row), `tenant resolution` (5.6.8 cites 3.8.10), `enableShutdownHooks` (5.10.4
  cites 5.3.9), `graceful close` (two glossary rows, "queue sense" and "transport
  sense"), `repository` (5.2.6 "layer sense" and 5.7.2 "port and adapter", both glossary
  rows). No double definition.
- Use before definition: first-occurrence scan of 28 restricted terms (`@Injectable`,
  `Reflector`, `@Roles`, `APP_GUARD`, `Observable`, `ConfigService`, `Scope.REQUEST`,
  `TenantContext`, `ClientProxy`, `@nestjs/terminus`, `@Cron`, `BullMQ`, `node:sqlite`,
  `@OnEvent`, `StreamableFile`, `NestInterceptor`, `CanActivate`, `MessagePattern`,
  `OnModuleDestroy`, `TransactionManager`, `RpcException`, `enableShutdownHooks` ...) in
  chapter order: all first appear at or after the owner, except the two below.
- **m-4 (minor). 5.4.5 writes a custom interceptor before 5.5.** The printed example
  `examples/5.4/res-interceptor.mts` declares `class Wrap implements NestInterceptor`
  with `next.handle().pipe(map(...))`, `CallHandler`, `ExecutionContext` and
  `Observable`; the surrounding text says "interceptors still run around the handler"
  and has no pointer to Chapter 5.5 (the only other `interceptor` sentence of 5.4 is
  5.4.10's, which points to 5.5). Plan section 4 forbids "writing a custom ...
  interceptor" and "`pipe`, operators" before 5.5, and CLAUDE.md forbids a term before
  its definition or cross-reference. The listing came in with the 5.4 review fix F-1
  (D162, option A). Fix (about 25 words, 5.4 has 883 words of headroom): one sentence
  before the listing: "An interceptor wraps a handler and maps its result with RxJS
  (Sections 5.5.6 and 5.5.7 teach both); this one only records that it ran." Or accept
  as recorded (Needs author decision 3 offers it).
- **N-1 (nit).** The 1.7.3 promise ("a request handler (Chapters 5.2 and 5.5) is the
  boundary that logs and reports") is paid (5.2.2 error layer, 5.5.9 filter: both log
  the code and status and answer one shape) but neither section says so or cites 1.7.3
  (5.2.1 lists it as a prerequisite only). One clause in 5.2.2 (and 5.5.9 if words
  allow) "the boundary of Section 1.7.3".
- **m-6 (minor). The glossary is not alphabetical around the Part 05 rows.** Header says
  sorted; 164 of 1,352 adjacent pairs are out of order and 96 of them involve a 5.x row.
  Cause: the Part 05 rows were added in per-chapter runs, and a first block of about 160
  rows (lines 8-168: `afterCommit` ... `observable (cold)`, mostly 5.x) precedes the
  older body (`abi` ... `zustand`, line 169 on); one row (`scheduled task`, 5.8.5) is the
  last line. Part 04's fix pass re-sorted its rows (reviews/part-04.md N-3); check-book
  does not enforce it. Fix: one script that sorts the table by the lower-cased term with
  backticks and asterisks stripped, keeping rows intact (no content change).
- **N-2 (nit).** "contract suite" names two things: the HTTP suite (`describeOrderApi`,
  glossary `scenario (contract suite)` 5.2.11, file `contract.test.mts`, plan name "the
  shared behaviour suite") and the adapter suite (`contract suite for adapters`,
  5.7.6). Each is defined, but a reader of 5.7.6 has just met the first. One clause in
  the 5.7.6 glossary row or text: "not the HTTP suite of Section 5.1.11".

## 3. acme-orders across chapters, README, GUIDE, bookkeeping

What matches: the final file tree equals what each lab's README bullet names; every
`api-*` path quoted in book/ exists except five that are printed lab snapshots the next
lab deletes (`config/config.provider.mts`, `log/logger.provider.mts`,
`orders/order-parser.mts`, `tenant/tenant-orders.mts`, `providers.test.mts`; each later
lab says it replaced them); `api-nest/dist` is git-ignored; `npm run typecheck`,
`build:nest`, `test:nest`, `dev:express`, `dev:nest` exist in `package.json` and match
the README; constants agree (`HANDLER_TIMEOUT_MS` default 10,000 in
`namespaces.mts:28`, the 5.5.11 provider and the README; 24 + 5 = 29 suite cases in
README, 5.5.12 and `contract.test.mts`).

- **m-1 (minor). The two entry-point documents still describe Part 04.**
  `acme-orders/README.md` lines 1-3 introduce "a health check (src/), a Vite + React web
  app and a Next.js app", and lines 7-8 say `npm test` runs "`src/`, `web/`,
  `web-next/test` and `server/` tests" and `npm run typecheck` runs "`tsc` on src/,
  `tsc -p web`, `tsc -p web-next` and `tsc -p server`". The real scripts
  (`package.json`) add `api-express` and `api-contract` to the glob, end `test` with
  `npm run test:nest`, and add `tsc -p api-express && tsc -p api-nest`. The same
  omission was Part 04's m-3. `GUIDE.md` is further behind: line 178 and the "all tests"
  comment stop at `server/`; the acme-orders command block lists no `dev:express`,
  `dev:nest`, `build:nest`, `test:nest` or `docker build -f api-nest/Dockerfile`;
  "Running the Nest examples (Chapter 5.3 on)" names only `examples/5.3/` and
  `examples/5.3/broken/`; nothing tells a reader that the 5.8 and 5.9 examples start a
  throwaway `redis-server` (`bullmq`, `ioredis`, 7.0.15 locally; the book marks a run
  "not run" without it, 5.8.9 line 5) or that 5.10 Lab B needs a Docker daemon only for
  an optional build. Fix: edit the two README lines, add five commands and one Redis and
  Docker paragraph to GUIDE (about 120 words of non-book prose; no word budget).
- **m-2 (minor). progress.md is not closed for Part 05.** The block still says `Part
  status: planned (2026-12-29): 10 chapters, 164 section files, budget 64,000 ...`; no
  `Part status: complete` line (10 chapters, 160 files, 63,632 prose words, budget
  64,000, ceiling 70,000) and no `Part review` line as in Parts 01-04; the chapter table
  writes `complete (reviewed and fixed)` for 5.10 and `complete` for 5.1-5.9.
  decisions.md has an entry for every section and chapter fix (D1xx to D478) but no
  Part-level "Part 05 final review" entry yet (expected: the fix pass adds it, as for
  Part 04). Fix after this review.
- **m-3 (minor). The Part plan still describes the planned structure.** Section 6 is
  "binding" but names files and targets the build did not use, and only decisions.md
  records the differences (as for Part 04's m-6): plan `store/tokens.mts`,
  `config/config.provider.mts`, `log/logger.provider.mts`, `orders/orders.service.mts`
  with `tenant-store.mts` versus final `tokens.mts`, `core/core.module.mts`,
  `config/namespaces.mts`, `data/*`; plan `jobs/nightly-export.mts` plus
  `import.processor.mts` versus final `jobs/*` (13 files incl. `job-lock.mts`,
  `tenant-job.mts`); plan 164 files versus 160 (5.3, 5.5, 5.8, 5.10 have 16); plan test
  targets (601, 635, 659, 689, 721, 747, 781, 813, 837, 859, "two runner summaries")
  versus real 596/620, 656/669, then 669 + {34, 64, 100, 125, 189, 246, 293, 336} (the
  target column added the Nest tests to the root count). Recommendation (Needs author
  decision 2): add one "As built (2027-01-01)" paragraph to section 6 with the final
  tree and the count chain above, as Part 03 and Part 04 did.
- **m-5 (minor). One version box has no row.** 5.10.12's box names **Docker 29.10.2**;
  `course/versions.md` has Docker Engine and CLI **29.9.3** (Chapter 3.11 row, line 224)
  and no 29.10.2 row; D462 records the daemon but not a versions row. The lab runs in
  5.10.12 used 29.10.2 while the base image is the 4.11 pin
  `node:26.14.0-bookworm-slim`. Fix: one versions.md row ("Docker Engine and CLI 29.10.2,
  used by 5.10.12; 29.9.3 remains the Chapter 3.11 and 4.11 row") or change nothing and
  say so in the box. No Node box conflicts (26.14.0 pin, 26.15.1 "current" named in 12
  boxes; Node row of versions.md line 9 states the 5.8 to 5.10 runs).
- **m-8 (minor). 19 distinct commit ids are printed in 44 command lines.** Examples: 5.10.11
  `git diff --stat dbc0db5`, 5.10.12 `git diff --stat ba2a8c0`, 5.2.12 `git archive
  <id>` for the Lab A state. All 19 resolve today; a squash or rebase of
  `claude/part-05` when it merges to main would make each `fatal: bad object`. F-21 of
  reviews/chapter-5.10.md noticed this for two outputs and D478 left it. The commands
  are saved outputs, so the decision is about the merge, not the text (Needs author
  decision 4).

## 4. Repeated claims across chapters

Checked for contradictions; none found.

- **Shutdown ownership.** One owner everywhere: the 4.11 coordinator owns SIGTERM and
  SIGINT; Nest is its last step (`nest-host.close()`), `enableShutdownHooks` is shown
  only in a child process in 5.3.9 and 5.3.12 ("under startApp the coordinator owns
  the signals, so the stop row carries null", line 216), 5.8.10 bounds the queue wait by
  "the one timeout of Section 4.11.4", 5.10.4 and its key (5.10.16:46) and README
  ("Nest stays off the process signals ... `shutdown-owner.test.mts` counts the
  listeners") agree.
- **Health routes.** `GET /health` (contract, 3.7.10), `/livez` and `/readyz` (4.11
  probes, unchanged in Express and Nest), `GET /health/details` (5.10.3, Terminus, staff
  only, 405 `Allow: GET` for other methods); every chapter and README name the same four.
- **Error envelope.** `{ "error": { "code", "message"? } }` in 5.2, 5.4, 5.5, 5.9; the
  Nest filter calls the same `handleError` as Express; `known-error.mts` gives a bare
  401, 403, 405 or 5xx its own code (README, 5.5.9, 5.5.12).
- **Pipeline order and bindings.** Six elements in the 5.5.2 order in 5.5.16, 5.10.6
  (which times the guards, interceptors and pipe), the lab's `pipeline-order.test.mts`
  and README (`LoggingInterceptor`, `TransactionInterceptor`, `TimeoutInterceptor`,
  `ContractPipe`, `AppExceptionFilter`; `BearerGuard` then `TenantGuard`).
- **DI scopes, config, tenancy.** 5.3.8 defines the three scopes; 5.6 measures
  `Scope.REQUEST` against ALS and the lab ships ALS; `CONFIG` is an alias of the `core`
  namespace after 5.6.11 and every later section says so; the tenant is the principal's,
  `x-tenant-id` only a claim (5.6.8, README, 5.7 and 5.8 adapters each ask the context on
  every call and fail closed).
- **Library facts spot-checked against the installed packages.** Express 5 default
  `query parser` is `simple` (`express/lib/application.js:97`, 5.2.4 line 95);
  `bullmq` `minimumVersion` 5.0.0 and `recommendedMinimumVersion` 6.2.0 (`dist/cjs/
  classes/redis-connection.js:627-628`, 5.8.9 line 5); `@nestjs/terminus`
  `gracefulShutdownTimeoutMs` exists (`terminus-options.interface.d.ts:20`, README);
  `@nestjs/platform-express` 12.8.0 depends on `express` 5.3.0, `@nestjs/schedule` on
  `cron` 4.4.0, Nest packages are ESM with `engines.node >= 20`, as versions.md says.
  Claims marked "recalled, verify" in the book (Nest docs, Hono, SWC options, `snapshot`,
  `LazyModuleLoader`) are all still marked; I found no recalled claim presented as read.

- **M-1 (Major). A taught rule from Part 04 is violated by the Part 05 defaults, and no
  section says so.** 4.11.10 (as fixed by Part 04's M-1) states that the longest request
  must fit `SHUTDOWN_TIMEOUT_MS - READINESS_GRACE_MS`: `createShutdown` gives all steps
  one deadline (`server/src/shutdown/shutdown.mts:20`, "for the whole shutdown, never
  per step"), and `startApp` spends `READINESS_GRACE_MS` in the first step
  (`start-app.mts:121-125`), leaving the drain 10,000 - 5,000 = **5,000 ms** at the
  defaults. The Nest app's `TimeoutInterceptor` promises a handler up to
  `HANDLER_TIMEOUT_MS` = **10,000** ms (`api-nest/src/config/namespaces.mts:28`, 5.5.7,
  README), and 5.6.9's per-tenant `timeoutMs` deadline can be set higher still. So a
  request that is legitimately in flight at SIGTERM and takes more than 5 s is cut by
  the forced path (exit 1), while 5.10.4 and the key say the Express adapter "drains
  requests in flight" and never state the nesting. Nothing in 5.5, 5.6, 5.8 or 5.10
  cites 4.11.10's rule (`grep` for "longest request", "READINESS_GRACE" and
  "4.11.10" in 5.5.7, 5.6, 5.10.4, 5.10.11, 5.10.16: 5.10.4:11 names the grace period
  only). This is derived from the code and the Part 04 rule, not run (no test signals a
  server with a 6 s request). Fix (about 45 words in 5.10.4, and one clause in
  5.10.16's "who owns the signal" answer; 5.10 has 559 words of headroom, 5.10.16 is
  under its hard stop): "The handler deadline and the drain share the coordinator's
  clock: at the defaults the drain has 5,000 ms (Section 4.11.10), so a handler allowed
  10,000 ms can be cut at shutdown. Keep `HANDLER_TIMEOUT_MS` at or below `SHUTDOWN_
  TIMEOUT_MS - READINESS_GRACE_MS`, or raise the shutdown timeout." Needs author
  decision 1.

## 5. Word budget (`node scripts/word-count.mjs`)

| Chapter | Prose | Plan budget | Difference | Cap headroom |
| --- | --- | --- | --- | --- |
| 5.1 | 6,816 | 6,500 | +4.9% | 184 |
| 5.2 | 5,976 | 6,400 | -6.6% | 1,024 |
| 5.3 | 6,667 | 6,600 | +1.0% | 333 |
| 5.4 | 6,117 | 6,200 | -1.3% | 883 |
| 5.5 | 6,170 | 6,600 | -6.5% | 830 |
| 5.6 | 6,344 | 6,400 | -0.9% | 656 |
| 5.7 | 6,465 | 6,200 | +4.3% | 535 |
| 5.8 | 6,423 | 6,300 (6,200 in D317) | +1.9% (+3.6%) | 577 |
| 5.9 | 6,213 | 6,300 | -1.4% | 787 |
| 5.10 | 6,441 | 6,500 | -0.9% | 559 |
| Total | **63,632** | 64,000 | -0.6% | ceiling 70,000: 6,368 under |

All ten are inside 5,500-7,000 and inside the plan's "within 10% of budget" rule.
Code words: 193,035 for Part 05 (largest 5.7 at 25,120 and 5.8 at 24,938; the whole
book 555,612). Part 04's total is unchanged at 75,385 (no edit
since its review). Any fix in this review adds at most about 120 words, all inside
chapters with at least 333 words of headroom (5.3 is not touched).

## 6. Reader path, navigation, site

- Prerequisites are listed in each "Why this matters" and point only backward: 5.1 none
  in the Part; 5.2 cites 5.1.3-5.1.8; 5.3 cites 5.1, 5.2 and 1.2.5, 1.8.2, 1.8.3,
  1.12.4, 3.7.13, 4.2.15, 4.8.3, 4.11.2; 5.5 cites 5.1.4, 5.2.2, 5.3.3 onward; 5.6 to
  5.10 cite the earlier Part 05 sections they use (5.8.1: 1.7.6, 3.7.9, 4.6.7, 5.3.5 to
  5.3.7, 5.6.7 to 5.6.10, 5.7.2). No prerequisite points forward; the outline order
  equals the plan's (5.1 to 5.10).
- The last section (5.10.16, line 17) closes the Part ("Part 06 takes the service to its
  first database") with a named forward reference; the plan calls for no separate Part
  introduction or summary (Part 04 had none) and the book does not have one.
- Outline: 150 typed entries plus the ten "Why this matters" entries match the 160 files
  by path; heading text differs from the outline title in 16 entries (for example 5.1.15
  "Interview questions and quiz" against "... self-check quiz", 5.10.2 to 5.10.4 longer
  outline titles). Part 04 had 37 such differences and closed; N-3.
- Site: `site/ARCHITECTURE.md` conventions unchanged; `site` `npm test` renders the real
  book, 14 pass; no `site/` file names a chapter or Part, so Part 05 needs no site
  change. The generator marker (`[//]: # (Generated by build-section.mjs ...)`) is on
  line 1 of 159 of the 160 files and is documented in course/style-guide.md section 6
  and CLAUDE.md (Part 04 decision m-7); the exception is N-6.
- **N-3 (nit).** Outline titles and headings differ in 16 entries (list above); harmless
  because the site reads headings, but CLAUDE.md calls outline titles fixed. Either
  update the 16 outline titles or leave.

## 7. What a senior interviewer would expect (technical accuracy and gaps)

Covered, with runs: Express request listener, middleware contract and order, routers,
`path-to-regexp` 8 syntax, `req.query` parsers, body limits, error middleware and the
paths that skip it, Express 4 versus 5 (run on 4.22.3 and 5.3.0), async handlers; Nest
DI, tokens, custom providers, modules and encapsulation, dynamic modules, scopes and the
cost of `Scope.REQUEST` (measured), circular dependency, lifecycle hooks, testing
module, the decorator-metadata and `tsx` trap (the run that answers 500); controllers,
DTOs, Standard Schema pipe versus class-validator, serialization leaks; guards, RBAC via
metadata, interceptors, RxJS operators, pipes, filters, exact order and binding levels;
tenancy (leak test, isolation test, what it cannot prove); ports and adapters, unit of
work, ORMs compared; queues, cron overlap, locks, idempotent `202` imports, BullMQ;
transports, `@MessagePattern` versus `@EventPattern`, timeouts, context across a
process, hybrid apps; logger adapter, Terminus, one signal owner, Fastify versus
Express cost, startup cost, build, Nest 11 to 12 upgrade, framework choice.

- **m-7 (minor). Nest-side security and API-surface pointers are not named, and the
  plan's 5.10 "security pointers (named)" was dropped without a recorded deviation.**
  `grep` finds `helmet` in 5.1.4 (Express) and 5.3.4:132 ("Chapter 8.4 names helmet"),
  `cors` and `express-rate-limit` in 5.1.4, and no `enableCors`, `@nestjs/throttler`,
  `@nestjs/swagger` or `@nestjs/axios` anywhere in Part 05 (OpenAPI: "Chapter 7.4" in
  5.4.6 and 5.4.8 only). Plan section 4 says helmet, CORS, rate limiting and OpenAPI are
  "named once as middleware examples with 'Chapter 8.4' or 'Chapter 7.11'" and section 7
  lists "security pointers (named)" for 5.10; chapter-5.10.md and D430 do not mention the
  drop, while versions.md still carries the named-only rows. The interview questions
  "how do you add CORS or rate limiting in Nest" and "how do you document a Nest API"
  are therefore unanswerable from the Part, though the accepted-gaps section makes them
  Part 07/08 topics. Fix (about 60 words, 5.10.10 or the 5.10.16 "did not verify" list):
  "In Nest these are `app.enableCors()`, a `helmet` middleware, `@nestjs/throttler`
  (Chapter 7.11) and `@nestjs/swagger` (Chapter 7.4); named, not run", marked recalled,
  verify at docs.nestjs.com. Needs author decision 3 (same decision as m-4, a pair of
  one-sentence additions).
- **N-6 (nit).** `book/05-express-nestjs/5.6.07-als-in-nest.md` is generated (its
  template `examples/5.6/templates/5.6.07-als-in-nest.md` exists and `build-section.mjs
  --check` says "equal") but has no generator marker: the template lacks the
  `@@generated@@` line that the other 149 templates carry. CLAUDE.md says a file is
  edited in its template only "if it starts with the marker", so a hand edit of 5.6.7
  would be overwritten silently. Fix: add `@@generated@@` as the first template line and
  rebuild (adds one comment line, no prose word).
- **N-4 (nit).** `nest new` / `nest generate` are not shown (plan: "the Nest CLI run
  once in a temporary folder"): 5.3.4 lines 238-251 print the CLI's `package.json` scripts
  and name `nest start` and `nest build`, and 5.3.16 says `nest build` is not run. The
  chapter plan for 5.3 decided this; only the wording "run once in a temporary folder"
  of the Part plan is unmet. Covered by m-3's as-built paragraph.
- **N-5 (nit).** The Part does not state in one place that 5.1.12's `createServer` seam
  is why the same Part 04 `startApp` hosts all three servers; it is said in 5.1.12, 5.3.12
  and 5.10.4 separately and consistently. No action.

## 8. Needs author decision

1. **M-1, the handler deadline against the drain room (Major).** Recommendation: add
   the nesting sentence and the "keep `HANDLER_TIMEOUT_MS` at or below `SHUTDOWN_
   TIMEOUT_MS - READINESS_GRACE_MS`" rule to 5.10.4 and a clause to the 5.10.16 answer;
   keep the lab defaults (10 s and 5 s), which every saved run, test and README line
   uses. Alternative: lower `HANDLER_TIMEOUT_MS`'s default to 4,000 (changes `namespaces.
   mts`, five tests and their saved outputs: far larger). Do not add a test now.
2. **Amend course/plans/part-05.md section 6 with an "As built (2027-01-01)" paragraph
   (m-3).** Recommendation: yes, as Part 03 and Part 04 did: the final tree of
   `api-express`, `api-nest` and `api-contract`, 160 files, the count chain
   (596/620/656/669, then `test:nest` 34/64/100/125/189/246/293/336) and the five
   recorded structure differences; the plan is "binding" and the next Part's plan reads
   it.
3. **Two one-sentence additions that close plan promises (m-4, m-7).** Recommendation:
   accept both: the 5.4.5 pointer to 5.5.6 and 5.5.7 (about 25 words) and the Nest
   security/OpenAPI names in 5.10.10 (about 60 words, marked recalled). Both fit their
   chapters' headroom; no saved output changes; the templates of 5.10.10 are edited,
   then `build-section.mjs` run for 5.10.
4. **Commit ids in printed commands (m-8).** Recommendation: merge `claude/part-05`
   without squashing or rebasing (then every id stays valid) and say so in GUIDE; do not
   rewrite 19 saved records.

Everything else (m-1, m-2, m-5, m-6, N-1 to N-6) is a meaning-preserving fix the fix pass
can apply without a decision: m-1 README/GUIDE lines, m-2 progress.md, m-5 one
versions.md row, m-6 the glossary sort script, N-1 one clause, N-2 one clause, N-3 16
outline titles or nothing, N-6 one template line. Nothing found blocks starting Part 06.

## Resolutions (2027-01-01, Part 05 fix pass)

The four author decisions of section 8 were taken as the reviewer recommended (standing
delegation; D479 to D483 in course/decisions.md). Node.js 26.15.1.

| Finding | Status | Resolution |
| --- | --- | --- |
| M-1 | fixed, narrower than stated | Verified by a saved, run example (`examples/5.10/drain-room.mts`, `probe-drain-room.sh`, two identical runs): with the timeouts scaled to 2,000 and 1,000 ms, a 1,600 ms request in flight at the signal finished (200, exit 0); the same request sent 900 ms after the signal, inside the grace wait, was cut (exit 1, forced line); a 2,600 ms request in flight was cut. So the claim "a request in flight at SIGTERM and longer than 5 s is cut" was wrong as written: an in-flight request has the whole `SHUTDOWN_TIMEOUT_MS`; `SHUTDOWN_TIMEOUT_MS - READINESS_GRACE_MS` is the room of a request that arrives at the end of the grace (the server keeps accepting then). The true risk remains (a 10,000 ms handler arriving late in the grace is cut at the defaults). 5.10.4 now has the run and the rule "keep `HANDLER_TIMEOUT_MS` at or below `SHUTDOWN_TIMEOUT_MS - READINESS_GRACE_MS`, or raise the timeout"; 5.10.16 answer 3 has one clause. Defaults, tests and Section 4.11.10 unchanged (D479). |
| m-1 | fixed | README intro and the `npm test` and `npm run typecheck` lines name server/, api-express/, api-contract/, api-nest/ and `test:nest`; GUIDE.md has `dev:express`, `dev:nest`, `build:nest`, `test:nest`, the Nest Dockerfile build, the final counts and a paragraph on the throwaway `redis-server` (5.8, 5.9) and the optional Docker build (5.10.12). |
| m-2 | fixed | progress.md: Part status complete (63,701 words), Part review line, chapter statuses all `complete`, Next: Part 06 planning, Part-level decisions entry D483. |
| m-3 | decided | "As built (2027-01-01)" paragraph appended to course/plans/part-05.md section 6 (D480). |
| m-4 | fixed | 5.4.5: one sentence pointing to Sections 5.5.6 and 5.5.7; 5.4.5 ends at 362 (ceiling 367) after two cuts (D481). |
| m-5 | fixed | versions.md row "Docker Engine and CLI (Chapter 5.10) 29.10.2", source `docker --version` printed `Docker version 29.10.2, build 57d3ebd`; 29.9.3 stays the 3.11 row. |
| m-6 | fixed | Glossary sorted by lower-cased term with backticks and asterisks stripped: 0 out-of-order pairs, 1,353 rows unchanged (the site sorts by itself, so its tests do not depend on file order). |
| m-7 | decided | 5.10.10 names `app.enableCors()`, `helmet`, `@nestjs/throttler`, `@nestjs/swagger` with Chapter 8.4, 7.11 and 7.4, marked "recalled, verify at" two docs.nestjs.com pages, not run; 346 words (ceiling 356) (D481). |
| m-8 | decided | Commit ids kept; merge `claude/part-05` without squash or rebase; recorded in D482 and GUIDE.md. |
| N-1 | fixed | 5.2.2: the error-handling middleware is "the request boundary of Section 1.7.3" (361 words, ceiling 378); 5.5.9 not touched (no need). |
| N-2 | fixed | 5.7.6 text and the glossary row: "not the HTTP suite of Section 5.1.11" (384, ceiling 410). |
| N-3 | fixed | 19 outline titles (not 16: the headings of the ten "Summary ... Answer Key" entries included) aligned to the book headings. |
| N-4 | recorded | Deviation in the plan's As built paragraph: the Nest CLI is not run in a temporary folder (5.3.4 prints its scripts). |
| N-5 | no action | As the review said. |
| N-6 | fixed | `@@generated@@` is the first line of the 5.6.7 template; rebuilt; the marker comment adds 7 counted words to 5.6 (6,344 to 6,351). |

Other changes: `examples/tsconfig.nest.build.json` excludes `5.10/drain-room.mts` (it imports
`acme-orders/server` and runs as plain `node`). 5.10.4 ends at 421 (ceiling 421) and 5.10.16
at 1,446 (hard stop 1,450): both were cut inside themselves to fit.

Gates after the fixes: `acme-orders` typecheck exit 0; `npm test` 669 pass then `test:nest`
336 pass (no test added); `site` 14 pass; check-book 806 files, no problems; check-refs 4,952
references, 0 broken, 169 forward; typecheck:examples four configs ok; build-section and
build-key `--check` 5.1 to 5.10 all equal; check-blocks 0 problems in all ten. Part 05 prose:
5.1 6,816; 5.2 5,992; 5.3 6,667; 5.4 6,112; 5.5 6,170; 5.6 6,351; 5.7 6,472; 5.8 6,423; 5.9
6,213; 5.10 6,485; total 63,701 (budget 64,000, ceiling 70,000).
