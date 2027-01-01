# Chapter 5.8 — Background Jobs, Scheduling & Queues

Status: approved (automatic, 2026-12-31)

Part: 05 (eighth chapter). Binding: course/plans/part-05.md (term ownership section 3,
allowed-before-taught section 4, lab arc section 6 row 5.8, risks section 9, decisions D1-D17),
the Chapter 5.1 to 5.7 outcomes (course/plans/chapter-5.1.md to chapter-5.7.md,
reviews/chapter-5.1.md to chapter-5.7.md, D18-D316) and course/plans/section-brief-part-05.md.
Written 2026-12-31 on Node.js 26.14.0 against the tree at HEAD `6cf994d` (the end of the 5.7
review: `cd acme-orders && npm test` 669 then `npm run test:nest` **189 passed, 0 skipped**,
`node --test server/test/` 287, `node --test api-express/test/` 76). The lab prototype
(`examples/5.8/plan-probes/lab-prototype/`) ran the Nest, server and Express contract suites on a
**copy**; `acme-orders/` was not touched by this planning pass. Standing author delegation:
approved automatically; every open decision took the planner's recommendation and is logged in
course/decisions.md as D317 to D331.

Prerequisites (cross-referenced, never re-taught): 1.6.7 (concurrency limit, worker pool idea),
1.7.6 (`retry` with backoff and jitter), 1.7.7 (`using`), 1.7.8 (lock), 3.7.9 (idempotency
key, claim), 4.2.9 (worker pool, process sense), 4.4 (streams), 4.6.2 and 4.6.6 (`EventEmitter`
and its listener errors), 4.6.7 (`AsyncLocalStorage`), 4.11.3 and 4.11.4 (draining, shutdown
order), 5.2.5 (`AppError`), 5.3.5 to 5.3.7 (providers, modules, dynamic modules, lifecycle hooks),
5.3.10 (testing module), 5.5.10 (`APP_*`), 5.6.7 to 5.6.10 (`TenantContext`, `runAsTenant`),
5.7.2 to 5.7.8 (port and adapter, `DataModule`, `TransactionManager`, `afterCommit`),
5.7.5 (`node:sqlite`). Forward (one plain sentence each, "Chapter"): 5.9 (a message that crosses
a process needs an envelope with the tenant), 5.10 (the host runs `app.close()`), 6.12 (Redis in
depth, a lock on Redis), 6.7 and 7.3 (idempotency in the database), 7.9 (message queues,
delivery guarantees: "at-least-once" in **one sentence**), 8.x (observability of a queue).

## Scope

One idea carries the chapter: **work that must not run inside the request is described as a
job, handed to a queue through a small port the feature owns, and run later by a worker; the
job carries everything it needs (above all the tenant), the worker is a place where no request
context exists, and every promise the queue makes (runs once, runs on one instance, runs before
the process exits) is something the code has to earn**. The order follows what the reader
needs. **First the queue** (three sections): why a request must not do slow or retryable work and
the `JobQueue` port (add, process, get, failed, drain, close) that the order feature owns; the
**in-memory adapter** (a fixed number of long-lived worker loops, retries with the 1.7.6 `retry`
and its backoff, a failed list, `drain()` meaning "wait until idle"); and **what a job inherits**
(nothing from the request: the tenant travels in the job data and the worker re-enters
`runAsTenant`, with the run that shows a queue starting jobs from `add()` hands them the
producer's context). **Then time and many processes** (two sections): **scheduled tasks**
(`@nestjs/schedule`: `@Cron`, `@Interval`, `@Timeout`, `SchedulerRegistry`, the cron expression,
the overlap of two ticks, an error in a tick) and **many instances** (two processes both fire
the tick; a **lease** in a shared store elects one; a lease is not a mutex). **Then events and
the API** (two sections): **in-process events** (`@nestjs/event-emitter`, `@OnEvent`, listener
errors, async listeners, why `emit` after the commit is best effort and the outbox is the
reliable form), and **the asynchronous API** (`POST /imports` answers `202` with a job id,
`GET /imports/:id` is the job resource, polling, **idempotency by key** with the claim set before
the first `await`, `409` for the same key and another body). **Then BullMQ** (one section,
examples only: the same port over Redis, `attempts` and `backoff`, `UnrecoverableError`,
job schedulers, the jobId rules, `@nestjs/bullmq`) and **shutting a queue down** (one section:
close lets the running job finish, `onModuleDestroy` runs before the data module's, why a drain in
a later hook meets a closed database). **Two labs** assemble it into `acme-orders` (Lab A: the
port, the memory adapter, the tenant-carrying job, the nightly export with its lease and the
`order.stored` listener; Lab B: the imports API, the processor, idempotency, shutdown and the
mutants). Boundaries: **message queues and delivery guarantees are Chapter 7.9; Redis itself is
Chapter 6.12; microservices and transports are Chapter 5.9**. BullMQ runs only in `examples/5.8`
against a throwaway `redis-server`; **`npm test` needs no Redis and no Docker**.

Prototype evidence: every claim below marked P-number was run (see "Verified facts"). The Part
plan's 10 core sections and 17 files become **9 core sections and 16 files at 6,200 words**
(D317, the author's 5.8 budget), because 5.7 showed the lab pair and the clinic cost 1,000 words
and a tenth core section would push the chapter over the cap.

## Sources and what could not be fetched

Fetched on 2026-12-31 (status 200, saved in `examples/5.8/plan-probes/08-reading-output.txt`):
`raw.githubusercontent.com/nestjs/schedule`, `.../taskforcesh/bullmq` and `.../kelektiv/node-cron`
READMEs, `nodejs.org/docs/v26.14.0/api/async_context.md` (Stability 2, stable). The npm registry
(`npm view`) and the installed tarballs' **typings and sources** are the authority for every
signature. **Not reachable (the proxy refuses; status 000 or 403)**: docs.nestjs.com
(task-scheduling, events, queues, lifecycle-events), docs.bullmq.io, redis.io, npmjs.com,
github.com HTML pages, crontab.guru. A fact taken from those pages is written "recalled, verify
at <page>" and **never quoted**; facts read from typings or run in a probe are marked as such.
Each core section ends its version box with the page to verify.

## Versions

Verified 2026-12-31 against the registry and a scratch install (`01-registry-output.txt`);
course/versions.md is updated by this plan commit.

| Package | Version | Notes (read from the registry, the install or the typings) |
| --- | --- | --- |
| `@nestjs/schedule` | 12.0.5 | peers core and common `^11 \|\| ^12`; **depends on `cron` exactly `4.4.0`** (latest `cron` is 5.0.1: the book never says "latest cron"); node `>=20.19.0`; ESM (`type: module`); decorators `Cron`, `Interval`, `Timeout`; `CronExpression`; `SchedulerRegistry` |
| `@nestjs/event-emitter` | 12.0.4 | peers core and common `^11 \|\| ^12`; depends on `eventemitter2` 6.4.9; ESM; `OnEvent` options `prependListener`, `suppressErrors`, `priority` plus the eventemitter2 ones |
| `bullmq` | **6.9.11** (published 2026-12-30; versions.md said 6.9.7) | CJS; optional peers `pg`, `redis`, `ioredis` (>=5), `bullmq-otel`; `ioredis` is loaded lazily and must be installed; Redis **minimum 5.0.0, recommended 6.2.0** (read from `dist`) |
| `@nestjs/bullmq` | 12.1.0 | peers bullmq `^3 \|\| ^4 \|\| ^5 \|\| ^6`, Nest `^10 \|\| ^11 \|\| ^12`; ESM |
| `ioredis` | 6.2.0 | the client BullMQ uses; node `>=20` |
| Redis (local) | 7.0.15 (`/usr/bin/redis-server`) | throwaway, port 0 style (a free port), `--save "" --appendonly no` |
| `@nestjs/core` / `common` / `testing` | 12.8.0 | as 5.3 to 5.7; `@Headers(property?: string)` only (no schema, no pipes form) |

Where they live: `@nestjs/schedule` and `@nestjs/event-emitter` become **dependencies of
`acme-orders`** (the lab uses them; `npm test` is offline once installed, as 5.3 did for Nest);
`bullmq`, `@nestjs/bullmq` and `ioredis` become **root `devDependencies` of the book's examples
only** (D318). The Lab A writer runs `npm install --save-exact` for the two lab packages and
records the lockfile change in the section log.

## Verified facts already in hand (plan probes; leads, not facts)

All on Node v26.14.0; every probe ran **twice with identical output** (`*-output.txt` and
`*-output-run1.txt`, `cmp` equal; durations and temp names are stripped by `run-probes.sh`).

| # | Fact | Saved run |
| --- | --- | --- |
| P1 | Versions of the table above resolve exactly; `@Headers(property?: string)`; Redis minimum/recommended read from `bullmq/dist` | `01-registry-output.txt` |
| P2 | `@Cron("0 2 * * *", { name, timeZone: "UTC" })` registers under its name; the next run is 02:00 UTC; `fireOnTick()` runs the handler deterministically (what the lab tests use); `@Interval(100)` with 350 ms of work **overlaps** (up to 4 at once); `@Cron` without `waitForCompletion` overlaps (2 alive), with `waitForCompletion: true` it does not (1); a throwing async handler does not crash the process; `@Timeout` fires once; `app.close()` stops the ticks | `02-schedule-output.txt` |
| P3 | Two real processes with the same `@Cron`: without a lock up to 2 runs alive at once; with a SQLite lease row 1 alive and the other logs a skip; **a lease shorter than the work lets a second runner in** (a lease is not a mutex); the lease is not re-entrant, a non-holder cannot release, an expired lease can be taken, a crashed holder's late release does not undo the new holder's lease | `03-two-instances-output.txt` |
| P4 | `emit` runs listeners synchronously in registration order up to their first `await`; `AsyncLocalStorage` (the tenant) is visible in sync and post-await listener code; **a throwing listener does not reach the emitter** (suppressed and logged); `emit` returns whether anyone listened; `emitAsync` resolves one result per listener; `suppressErrors: false` turns a listener failure into a rejected promise (an `unhandledRejection`, exit code 1, if nobody handles it; `emitAsync` rejects); `order.*` does **not** match without `wildcard: true`; `emit` after `app.close()` returns false | `04-events-output.txt` |
| P5 | BullMQ on a throwaway `redis-server`: add/process/state/returnvalue; `data` carries the tenant; concurrency 3 runs 3 at once; `attempts: 4` with exponential backoff 100 gaps ≥100 and ≥200 ms and completes with `attemptsMade` 3; **`UnrecoverableError` skips the retries**; `removeOnComplete: true` leaves 0 completed; `removeOnFail: { count: 1 }` keeps 1; **a custom `jobId` containing `:` throws "Custom Id cannot contain :"**; the same `jobId` twice returns the first job (first data kept); a delayed job is `delayed` then runs; `upsertJobScheduler` runs every 100 ms; `worker.close()` waits for the active job; **BullMQ's `queue.drain()` removes the waiting jobs** (it does not wait: a name clash with ours); a worker on a closed port emits `error` (`ECONNREFUSED`) | `05-bullmq-output.txt` |
| P6 | `@nestjs/bullmq` under Nest 12.8.0: `BullModule.forRoot`, `registerQueue`, `@Processor(name, { concurrency })` on a `WorkerHost`, `@InjectQueue`, `@OnWorkerEvent('completed')`; `app.close()` waits for a running job and `onApplicationShutdown` runs | `06-nest-bullmq-output.txt` |
| P7 | Nest shutdown order: a consumer module's `onModuleDestroy` runs **before** the data module's (reverse of the dependency order; global or not, either import order); a queue drained in `beforeApplicationShutdown` or `onApplicationShutdown` meets a **closed database** (`ERR_INVALID_STATE`); drained in `onModuleDestroy` it is fine | `07-shutdown-order-output.txt` |
| P8 | Which documentation hosts answered (above) | `08-reading-output.txt` |
| P9 | Variants of the prototype (each edits one file of a throwaway copy): a queue that starts each job from `add()` runs it in the producer's context, and the processor that forgets `runAsTenant` then **passes** its HTTP tests (a vacuous pass) while the long-lived loops find the missing tenant (6 tests fail); a claim set after the `await` lets 20 concurrent requests with one key through; a `drain()` that reads two counters fails 5 tests; a queue closed in `beforeApplicationShutdown` fails the shutdown test | `09-variants-output.txt` |
| P10 | The lab prototype: type-check 0 errors; **230 Nest tests pass** (189 + 41 new); shared contract suites unchanged (Part 04 server 21/21, Express 24/24); no leftover process | `10-lab-prototype-output.txt` |
| P11 | Mutation forecast: **62 hand-written mutants** of the prototype, serial, each under timeout: **54 killed, 2 hung (the test run did not finish: detected), 6 survived**; one run, about 25 minutes | `11-mutants-output.txt`, `mutants.py` |

### Plan facts that the probes contradict or extend (the Part plan or a closed section said otherwise)

1. **Part plan row 5.8 lists `import.processor.mts` as "reusing the core `import-orders`"**.
   `src/index.mts` pins the public exports (`src/index.test.mts` fails on any change), and
   `retry` and `supplierOrders` are not public. The lab imports them by relative path
   (`#lib/retry.mts` for `retry`, `../../../src/orders/import-orders.mts` for the supplier feed
   mapping) and says so in the lab text; no `src/index.mts` edit (D321).
2. **The 5.6 job id habit `<tenant>:<key>` does not work in BullMQ**: P5 shows the colon is
   refused. The book uses a hash (`sha256` hex of the length-prefixed tenant and key) as the jobId
   and says why; the memory adapter accepts any string but the **port documents the same rule**
   (D327).
3. **BullMQ's `drain()` is not ours**: `queue.drain()` empties the waiting list. The port's method
   is `drain()` = "resolve when no job is waiting or running" (D319); 5.8.9 states the clash in
   one box and the BullMQ example waits for idle by polling `getJobCounts` (examples only; recalled, verify at
   docs.bullmq.io).
4. **An event listener that throws is invisible to the code that emitted** (P4). The lab's
   `order.stored` listener therefore never fails the request and a test shows a listener that
   cannot add its job leaves the request a 201.
5. **`@Headers({ schema })` does not exist in Nest 12.8.0** (P1): the `Idempotency-Key` header is
   validated by `idempotencyKey.safeParse` in the controller, not by a pipe on the parameter.
6. **A lease is not a mutex** (P3): TTL shorter than the work admits a second runner. The nightly
   export uses a 30-minute TTL and the book says a longer run needs a renewal or a fencing
   token (named, not built; 6.12 and 7.9).
7. **Resource: shutdown order** (P7). Part plan said "graceful close"; the exact rule is
   `onModuleDestroy` of the queue module, which runs before the data module's.

## Sections (16)

Sixteen files, the anatomy of 5.1 to 5.7 (one why, **nine** core, two labs, clinic, exercises,
one questions file, one answers file): `5.8.01` to `5.8.16`, written to
`book/05-express-nestjs/`. The word target is **6,200** (D317); **ceilings are +8% of the target,
decided here so the fix pass need not raise them** (D317, the 5.7 review's lesson).

| # | Section | File | Anatomy item | Words | Ceiling |
| --- | --- | --- | --- | --- | --- |
| 1 | Why this matters, objectives, prerequisites | 5.8.01-why-this-matters.md | 1, 2 | 190 | 205 |
| 2 | Background jobs and the `JobQueue` port | 5.8.02-job-queue-port.md | 3 | 360 | 389 |
| 3 | The in-memory queue: workers, retries, failed jobs, `drain()` | 5.8.03-memory-queue.md | 3 | 400 | 432 |
| 4 | What a job inherits: the tenant travels in the job | 5.8.04-job-context-tenant.md | 3 | 340 | 367 |
| 5 | Scheduled tasks with `@nestjs/schedule` | 5.8.05-scheduled-tasks.md | 3 | 380 | 410 |
| 6 | Many instances: a lease so one runs the tick | 5.8.06-many-instances-lock.md | 3 | 380 | 410 |
| 7 | In-process events with `@OnEvent` | 5.8.07-in-process-events.md | 3 | 330 | 356 |
| 8 | The asynchronous API: `202`, the job resource, idempotency by key | 5.8.08-async-api-imports.md | 3 | 400 | 432 |
| 9 | BullMQ on Redis (examples only) | 5.8.09-bullmq-redis.md | 3 | 360 | 389 |
| 10 | Shutting a queue down | 5.8.10-shutting-down-queue.md | 3 | 290 | 313 |
| 11 | Guided lab A: the queue, the tenant, the nightly export, the event | 5.8.11-lab-queue-schedule-events.md | 4 | 390 | 421 |
| 12 | Guided lab B: the imports API, idempotency, shutdown and the mutants | 5.8.12-lab-imports-mutants.md | 4 | 370 | 400 |
| 13 | Common mistakes and debugging clinic | 5.8.13-common-mistakes.md | 5 | 230 | 248 |
| 14 | Exercises (6) | 5.8.14-exercises.md | 6 | 130 | 140 |
| 15 | Interview (10) and quiz (9) | 5.8.15-interview-quiz.md | 7, 8 | 250 | 270 |
| 16 | Summary, cheat sheet, further reading, answer key | 5.8.16-summary-answer-key.md | 9, 10 | 1,400 | 1,450 (hard stop) |

Total **6,200** prose words (headings count), **under the 7,000 hard cap**. Lessons of the 5.7
review applied (5.7 planned 6,160 and landed at 6,330 draft, 6,9xx after the fix pass): sections
land at 90 to 95% of target, so the **non-key sections total 4,800** and are expected to land at
about 4,350 to 4,560; the key at 1,400 to 1,450; **expected draft 5,750 to 6,010; the chapter
must land at or below 6,300 before review and at or below 6,950 after it**. **The key's hard stop
is 1,450 words of prose: if its prose would pass 1,450, its writer reports before writing
more.** Writers land on target; the +8% ceilings are not raised later.

**Trim order** if the chapter lands over 6,300 after the writers return (never merge a core
section away; each teaches one idea): (1) 5.8.11 and 5.8.12 keep only the arithmetic and the run
summaries (the files carry the code); (2) 5.8.09 keeps the comparison and one sentence per
BullMQ feature (drop the `@nestjs/bullmq` paragraph to two sentences); (3) 5.8.05's
`SchedulerRegistry` paragraph to two sentences (keep the cron expression, the overlap run and
`waitForCompletion`); (4) 5.8.07's `OnEvent` options to one sentence (keep the error run and the
afterCommit rule); (5) 5.8.10's hook-order table to two sentences (keep the P7 run); (6) 5.8.06's
fencing-token paragraph to one sentence (keep the three lease runs).

All sixteen files are **generated** from committed templates as 5.1 to 5.7 did (D18, D47, D83).
**D262's `closedAt` rule, applied again (this plan commit does it, D331)**:
`examples/5.7/check-blocks.mjs` has `const closedAt = "6cf994d"` (the Chapter 5.7 close), so a
closed 5.7 section can never print a live file that Lab A changes. The 5.8 scaffolding is **already
in this plan commit** (unlike 5.7, where the 5.7.01 writer scaffolded): `examples/5.8/{build-
section.mjs, build-key.mjs, check-blocks.mjs, samples.mjs, templates/}` (names list for 5.8.01 to
5.8.15 as the table; `build-key.mjs` skips until `examples/5.8/key-template.md` exists;
`check-blocks.mjs` has `closedAt = null` until the first Chapter 5.9 commit sets it and reads the
chapter-state folders of 5.1 to 5.8); `"5.8/**"` is in the `exclude` of `examples/tsconfig.json`,
`5.8/**/*.mts` is in `examples/tsconfig.nest.json`'s `include`, and
`scripts/typecheck-examples.mjs`'s Nest pattern is `examples/{5.3,5.4,5.5,5.6,5.7,5.8}/**/*.mts`.
Every generated file starts with `[//]: # (Generated by build-section.mjs from templates/...;
edit it.)`. CLAUDE.md and course/style-guide.md already say "4.7-5.x": **no edit to either**.
`examples/5.8/plan-probes/` is all `.txt`, `.sh`, `.py` and `.mts.txt`: ignored by every config.

### Running the Nest examples (D135, reused)

`node scripts/run-nest-example.mjs examples/5.8/<file>.mts`. **Examples that need Redis** (5.8.09)
are plain `.mts` files that read `REDIS_PORT` from the environment and are run by
`examples/5.8/probe-bullmq.sh`, which starts a throwaway `redis-server` on a free port, runs them
(twice) and stops **only the pid it started** (`plan-probes/redis-throwaway.sh` is the model).
The scratch install of `bullmq` and friends is a root `devDependencies` entry (D318); examples
that import them are type-checked by `typecheck:examples` like any other.

### Section detail

Each core section follows the nine teaching steps of course/style-guide.md section 2, with the
lessons of the 5.1 to 5.7 reviews: **step 1 states what breaks (a symptom the reader would
see)**, **step 7 is a real broken-code walkthrough with a saved run in every core section**, **a
`::: version` box in every core section**, every term defined or cross-referenced before use (the
"Terms" table fixes where), **no cause stated as fact without a saved run or a quoted source
line**, **every API an example or an exercise uses is taught earlier in this chapter or in a
closed one** (the writer greps the book), and **every cut copy a section's examples depend on is
printed in the first section that uses it** (the 5.7 F-1 lesson: `examples/5.8/order-cut.mts` is
printed in 5.8.2 with the roles of its parts). Examples live in `examples/5.8/` and print no port,
pid, `Date`, absolute path, duration or stack frame; each Nest example creates its app with
`{ logger: false, abortOnError: false }`, closes it in `finally`, uses port 0, calls with `fetch`
under `AbortSignal.timeout`, and runs under `timeout`. Each example has a saved `*-output.txt`, a
pasted block equal to the saved file line for line (`check-blocks.mjs`), and one `probe-*.sh` per
section that runs its examples twice. Timing is measured with **a counter or a recorded order,
never a wall-clock number in the book**. Examples do not import `acme-orders` except through the
cut copy; the labs use the real files. **Stub tokens are fixtures, never credentials.**
**Routes are reserved before examples use them**: `POST /imports`, `GET /imports/:id`, and `405`
for other methods on `/imports` (a route shape that 5.4 and 5.7 taught); no example invents a
route that the lab then contradicts (the 5.7 F-8 lesson).

1. **Why this matters, objectives, prerequisites** (190). Scenario with symptoms: a feed import
   of 800 orders runs inside `POST /orders/batch`, the proxy times out at 30 s while the work goes
   on, the supplier retries and the import runs twice; the nightly export is a `setInterval`
   that runs twice when a second instance is added and twice a day when a deploy overlaps it; an
   email the order triggers is sent from the request, so a slow mailer slows the order. The
   objectives (10 verbs, each tied to a section) and prerequisites as the list above.
2. **Background jobs and the `JobQueue` port** (360). Step 1 symptom: the inline import (run:
   the request waits the whole import; a client timeout aborts the request but not the work).
   Define **background job**, **job queue (application sense)**, **producer**, **consumer**,
   **job options** (attempts, backoff, jobId), **failed job** (and name **dead-letter**
   "named, not built"). The port `JobQueue` (`add(name, data, options?)`, `process(name,
   handler)`, `get(id)`, `failed()`, `drain()`, `close()`; the document of what each promises:
   `add` resolves when the job is **accepted**, not run). The port is owned by the feature
   (5.7.2). Step 6: pitfalls (a job is not a transaction; at-least-once, "Chapter 7.9", one
   sentence). Step 7: the inline import run broken (P-run `inline-import.mts`). Step 8:
   inline against a job against a separate service. Step 9: what a payload may hold (no secret in
   job data, ids not entities). Prints `order-cut.mts`. Version box: no version-sensitive fact
   here is stated in the book; the box says "the port is ours; versions start in 5.8.5".
3. **The in-memory queue: workers, retries, failed jobs, `drain()`** (400). Step 1 symptom: a
   queue that runs every added job at once (50 at once on a slow API) and one whose `drain()`
   resolved early (the P9c run: counters read between the hand-off). Teaches: **`concurrency` of
   a queue** (N long-lived worker loops, 1.6.7), the waiting list, retry with the 1.7.6 `retry`
   (attempts, backoff, `signal` aborted by `close`), a **retryable** error (`AppError.retryable`)
   against a permanent one (fails at once with its reason), the **failed list**, `drain()` with a
   `pending` counter (the whole accounting: `+1` at add, `-1` when the job settles), `jobId`
   dedupe. Runs: max concurrency never above the limit; retry gaps recorded as an ordered log
   under a recorded fake delay; failed list reasons. Step 7: broken `drain()` (the P9c variant)
   with its saved failing run. Step 8: loops against a pump; memory against Redis. Step 9:
   backpressure (the waiting list is unbounded: name it, give a cap exercise), a test uses fake
   timers or `baseDelayMs: 1`. Version box: `retry` is the Acme core file (1.7.6), no package.
4. **What a job inherits: the tenant travels in the job** (340). Step 1 symptom: the P9a run (a
   queue that starts jobs from `add()` hands them the producer's `AsyncLocalStorage` context: the
   job sees tenant A's context even when the worker should serve B; and a processor that forgets
   `runAsTenant` passes its HTTP tests and fails in production). Teaches: a job runs in **no**
   request's context (4.6.7, 5.6.7); the job data carries the tenant (`TenantJob`), the processor
   calls `runAsTenant` (5.6) and `TransactionManager.run` (5.7.8) itself; why the memory queue's
   loops are started at construction (they inherit the construction context, empty); a listener
   reads `TenantContext.current()` **before its first `await`**. Runs: the P9a variant (3 tests
   fail with the pump; 6 imports tests fail when the loops meet a missing tenant). Step 7: the
   vacuous pass. Step 8: tenant in the data against in a header of the message (7.9, 5.9 envelope).
   Step 9: **security**: a job without a tenant must fail permanently, never run as "default".
   Version box: no version-sensitive fact (ALS is Stable, Node 26 page, P8).
5. **Scheduled tasks with `@nestjs/schedule`** (380). Step 1 symptom: the P2 run of the
   `@Interval(100)` with 350 ms of work (4 runs alive at once). Define **scheduled task**,
   **cron expression** (five and six fields; the seconds field is first when present; `0 2 * * *`
   is 02:00; read from the node-cron README, P8), **`@Cron`/`@Interval`/`@Timeout`/
   `SchedulerRegistry`**, **overlapping runs**. Runs: `fireOnTick()` as the deterministic way a
   test calls a tick (never wait for 02:00); the `name` registers the job; the `timeZone`
   option; `waitForCompletion: true` stops overlap on one instance (1 alive against 2); an error
   in a tick is logged and does not crash (P2). Step 7: the overlapping tick run. Step 8:
   `@nestjs/schedule` against an OS cron against a queue with a repeat. Step 9: a tick starts
   on **every instance** (the next section), and `ScheduleModule.forRoot()` is imported once.
   Version box: the `cron` dependency is pinned to 4.4.0 while latest is 5.0.1; "recalled,
   verify at docs.nestjs.com/techniques/task-scheduling".
6. **Many instances: a lease so one runs the tick** (380). Step 1 symptom: two real processes
   (P3): without a lock, two runs alive and the export written twice. Define **duplicate runs on
   many instances**, **lock to elect one runner** (**lease**: holder, name, expiry), the `JobLock`
   port (`acquire(name, ttlMs)` returns a lease or `undefined`; `release`), a memory adapter and a
   SQLite adapter (`INSERT ... ON CONFLICT (name) DO UPDATE ... WHERE expires_at <= :now
   RETURNING holder`, `DatabaseSync`, 5.7.5). Runs (the P3 saved runs, printed as the boundary
   table): one runner with the lease; the other logs a skip; the crashed holder's lease expires;
   a lease shorter than the work admits a second runner. Step 6: pitfalls (clock skew between
   instances: the database's clock decides, here one file; a release by a non-holder does nothing).
   Step 7: the TTL-shorter-than-work run. Step 8: DB lease against Redis `SET NX PX` ("recalled,
   verify; Chapter 6.12") against a leader election service; a lease is not a mutex and a
   fencing token is named. Step 9: the lock is a seam for the tests (`createMemoryLock`).
   Version box: `node:sqlite` is 5.7.5's (Stability 1.2).
7. **In-process events with `@OnEvent`** (330). Step 1 symptom: P4 (a listener throws and the
   request never hears of it; a listener runs before the commit and the order is later rolled
   back). Define **`@nestjs/event-emitter`** (`EventEmitterModule.forRoot()`, `EventEmitter2`,
   `@OnEvent`), **listener errors** (suppressed and logged by default; `suppressErrors: false`
   rejects, and an unhandled one ends the process), **async listeners** (the emit does not wait),
   `emitAsync` (waits). Runs (P4): order, context visible, sync throw swallowed, `emit` returns a
   boolean, `order.*` silent without `wildcard`, emit after close false. Teaches: emit from
   `afterCommit` (5.7.8) so a rolled-back write emits nothing; the event is **best effort**: a
   crash after the commit loses it, and the reliable form is an **outbox** (a row written in the
   same unit as the order and read by a worker; **named, not built**, Chapter 7.9); the listener
   enqueues a job rather than doing slow work. Step 7: the listener that throws. Step 8: events
   against a direct call against a job. Step 9: a listener runs in the emitter's context
   (security: tenant visible, P4). Version box: `suppressErrors` default; "recalled, verify at
   docs.nestjs.com/techniques/events".
8. **The asynchronous API: `202`, the job resource, idempotency by key** (400). Step 1 symptom:
   the supplier's retry after a timeout runs the import twice (20 requests with one key: the
   P9b variant stores them all). Define **asynchronous API pattern** (`202 Accepted`, a
   `Location`, a **job resource** that polls `queued | running | succeeded | failed`), **polling**,
   idempotency by key in the application sense (the claim of 3.7.9 set **before the first
   `await`**, keyed by tenant and key, with a **fingerprint** of the body: same key and another
   body is `409 IDEMPOTENCY_KEY_REUSED`), the `idempotent-replayed: true` header on a replay, the
   key rule (8 to 64 letters, digits, `-`, `_`; **validated in the controller**, since Nest 12.8
   `@Headers` has no schema form), a queue that refuses the job **gives the key back**. Reserved
   routes: `POST /imports` (`202`), `GET /imports/:id` (`200`/`404`), `405` for the rest. Runs:
   the 202 with `Location`; a replay; the 409; twenty concurrent requests make one job (P9b broken
   variant fails the test). Step 8: polling against webhooks against SSE (named). Step 9: the
   claim map is per process (two instances need the database, Chapters 6.7 and 7.3; named);
   a job of another tenant is a `404`, not a `403`. Version box: Nest 12.8.0 `@Headers`
   signature (P1).
9. **BullMQ on Redis (examples only)** (360). Step 1 symptom: the memory queue loses every job
   when the process restarts, and a second instance cannot share it (run: a restarted process
   with waiting jobs: none; the same with BullMQ: the job survives). Define **BullMQ on Redis**
   (`Queue`, `Worker`, `@nestjs/bullmq` `@Processor`, `@InjectQueue`), **job schedulers**
   (`upsertJobScheduler`), `attempts` and `backoff`, `UnrecoverableError`, `removeOnComplete`,
   **sandboxed processors** (named only). Runs (P5, P6): a job is added, processed and returns a
   value; `attempts: 4` with backoff gaps; `UnrecoverableError` fails at once; `removeOnFail`;
   the **jobId colon refusal** and the hash; `queue.drain()` removing waiting jobs (the name
   clash); `upsertJobScheduler` replaces a nightly `@Cron` for a Redis-backed fleet (without a
   lease: the scheduler is unique by key). Redis is "a server that keeps data in memory with
   optional persistence" in one sentence, **Chapter 6.12 owns it**. Step 7: the colon. Step 8:
   BullMQ against pg-boss against SQS (named). Step 9: Redis eviction/`maxmemory-policy`
   (`noeviction` recommended; "recalled, verify at docs.bullmq.io"), **an unreachable Redis**
   (worker emits `error`), no job data with secrets. Version box: bullmq 6.9.11, Redis minimum
   5.0.0 / recommended 6.2.0 (read from `dist`), `ioredis` installed separately.
10. **Shutting a queue down** (290). Step 1 symptom: `app.close()` returns while a job is
    half done (or the job runs against a closed database: P7). Teaches: `close()` lets the running
    job finish, leaves waiting jobs waiting (memory: lost; BullMQ: kept), refuses new `add`s; the
    **shutdown order** (4.11.4) of a Nest app: `onModuleDestroy` of the queue module runs **before**
    the data module's (P7), so the queue closes there; a drain in `beforeApplicationShutdown` or
    `onApplicationShutdown` meets a closed database (the P9d variant fails 1 test); a bounded wait
    (`timeout`, 4.11.11's coordinator). Step 7: the P9d run. Step 8: wait for the running job
    against abort it. Step 9: a worker killed with `SIGKILL` loses its in-flight job (at-least-once
    again); `enableShutdownHooks` is 5.10's. Version box: lifecycle hook order, "recalled, verify at
    docs.nestjs.com/fundamentals/lifecycle-events".
11. **Guided lab A: the queue, the tenant, the nightly export, the event** (390). See "Lab".
12. **Guided lab B: the imports API, idempotency, shutdown and the mutants** (370). See "Lab".
13. **Common mistakes and debugging clinic** (230). Six clinic cases, each a saved run of a short
    broken program in `examples/5.8/clinic.mts` (symptom, probe, cause, fix): (a) a job without a
    tenant (`TenantNotResolvedError` in the worker); (b) the claim after the `await` (20 requests,
    20 jobs); (c) an `@Interval` that overlaps itself; (d) a lease shorter than the work; (e) a
    listener that throws silently; (f) a custom jobId with a colon. Each keeps the 3-line shape of
    5.7.13.
14. **Exercises (6)** (130): `examples/5.8/exercises/` and `solutions/`; six exercises, each with a
    hidden-test file (5.7.14's shape): (1) cap the waiting list (backpressure); (2) a `priority`
    option; (3) a lease **renewal**; (4) `waitForCompletion` in the nightly export; (5) a
    `failed()` page with a cursor; (6) a replayed import returns `200` and the stored count.
    Every solution has a saved run and a mutant run (as 5.7.14).
15. **Interview (10) and quiz (9)** (250): `examples/5.8/quiz.mts`, one plain-`node` program that
    runs the nine quiz checks (a shared fact each); interview answers are short and cite sections.
16. **Summary, cheat sheet, further reading, answer key** (1,400; hard stop 1,450): built by
    `build-key.mjs` from `examples/5.8/key-template.md`; reading list uses only hosts that
    answered (nodejs.org, the three GitHub raw READMEs) and names the blocked pages "verify at".

### Teaching-step coverage (steps 8 and 9 per core section)

| Section | 8 Trade-offs (against what) | 9 Performance, security, testing |
| --- | --- | --- |
| 5.8.2 | inline against job against separate service | no secret in a payload; ids not entities |
| 5.8.3 | loops against a pump; memory against Redis | unbounded waiting list; tests use `baseDelayMs: 1` |
| 5.8.4 | tenant in data against in an envelope header | a tenantless job fails permanently |
| 5.8.5 | `@nestjs/schedule` against OS cron against queue repeat | a tick starts on every instance; `fireOnTick()` in tests |
| 5.8.6 | database lease against Redis lock against election | clock skew; lease is not a mutex |
| 5.8.7 | event against direct call against job | listener sees the emitter's context; best effort |
| 5.8.8 | polling against webhook against SSE | per-process claim map; `404` for another tenant |
| 5.8.9 | BullMQ against pg-boss against SQS | `noeviction`; unreachable Redis; no secrets in data |
| 5.8.10 | wait for the job against abort it | SIGKILL loses the in-flight job |

## Terms

**Owned by this chapter** (Part plan section 3.1; each is added to course/glossary.md by the
section named, sorted; "(application sense)" where an earlier Part owns the general idea):

| Term | Section |
| --- | --- |
| background job, job queue (application sense), producer, consumer, job options, failed job, dead-letter (named), `JobQueue` (port) | 5.8.2 |
| concurrency of a queue, retryable error (queue sense), `drain()` (ours; BullMQ's differs), `pending` counter | 5.8.3 |
| job context (what a job inherits), tenant job | 5.8.4 |
| scheduled task, cron expression, `@nestjs/schedule` (`@Cron`, `@Interval`, `@Timeout`, `SchedulerRegistry`), overlapping runs, `waitForCompletion` | 5.8.5 |
| duplicate runs on many instances, lock to elect one runner, lease, `JobLock` | 5.8.6 |
| `@nestjs/event-emitter` (`@OnEvent`), listener errors, async listeners, outbox (named) | 5.8.7 |
| asynchronous API pattern (`202`, job resource, polling), idempotency by key (application sense), fingerprint | 5.8.8 |
| BullMQ on Redis (`Queue`, `Worker`, `@Processor`, `@InjectQueue`), job schedulers, `UnrecoverableError`, sandboxed processors (named) | 5.8.9 |
| graceful close (queue sense) | 5.8.10 |

**Used from earlier chapters and not redefined** (cross-reference on first use): concurrency
limit and worker pool (1.6.7, 4.2.9), retry with backoff (1.7.6), lock (1.7.8), idempotency key
and claim (3.7.9), `EventEmitter` and listener errors (4.6.2, 4.6.6), `AsyncLocalStorage` (4.6.7),
draining and shutdown order (4.11.3, 4.11.4), `AppError` (5.2.5), module lifecycle hooks
(5.3.7), `TenantContext` and `runAsTenant` (5.6.7, 5.6.10), port, adapter, `afterCommit`,
`TransactionManager` (5.7.2, 5.7.8), `node:sqlite` (5.7.5), mutant (4.2.15), contract suite
(5.7.6). **Not used before it is taught**: "message queue", "exactly-once", "at-least-once" are
**named for Chapter 7.9** in one sentence and not explained; "Redis" is one sentence with 6.12
named; "outbox" is defined in 5.8.7 (one sentence) before 5.8.2's pitfall uses it (5.8.2 says
"Section 5.8.7" instead).

## Obligations (forward references to Chapter 5.8 in closed chapters)

From `grep -rnE "Chapters? 5\.8|Sections? 5\.8\." book/` (the 5.8.01 writer re-runs it; closed
files are **not edited**).

| # | Where | What it promises | Paid in |
| --- | --- | --- | --- |
| O1 | 1.7.6 line 407 ("retry longer in background jobs (Chapter 5.8)") | retry with more attempts in a job | 5.8.3 |
| O2 | 5.6.7 line 246, 5.6.16 line 590 ("the job carries the tenant itself (Chapters 5.8 and 5.9)") | the tenant travels in the job | 5.8.4, Lab A |
| O3 | 5.7.6 line 275 ("a queue message leaks `ref` alone; Chapter 5.8 names the queue") | the queue is named; the message carries the tenant | 5.8.2, 5.8.4 |
| O4 | 5.7.8 line 16, 5.7.12 line 107 ("the reliable form is an outbox, Chapter 5.8") | the outbox named | 5.8.7 |
| O5 | 5.7.12 line 326 ("several orders as one unit ... a feed import, Chapter 5.8") | the import processor uses `placeMany` | 5.8.8, Lab B |
| O6 | 5.7.16 line 36 ("a queue message is left to Chapters 5.8 and 6.8") | the message carries the tenant | 5.8.4 |
| O7 | Part plan sections 3, 4 and 6 row 5.8 | the lab | Labs A and B |

## Lab

Part plan section 6 row 5.8 is followed, with the deviations below. State before the chapter
(HEAD `6cf994d`, 2026-12-31): `acme-orders/api-nest/` has `CoreModule`, `DataModule.register`
(file, memory, sqlite adapters), `TransactionManager` with `afterCommit`, `OrdersModule`,
`PipelineModule`, `TenantContext`/`runAsTenant`, and the Part 04 `retry` and `supplierOrders`
core files; 189 Nest tests. **The prototype that fixes the file list ran against exactly this
tree**; its overlay files are the lab's first draft (`lab-prototype/api-nest/**/*.mts.txt`).

### Lab A (5.8.11) creates or changes

Creates (`acme-orders/api-nest/`):

| File | Role |
| --- | --- |
| `src/jobs/job-queue.mts` | the `JobQueue` port, `AddOptions`, `JobInfo` |
| `src/jobs/memory-queue.mts` | long-lived worker loops, `retry()` with `signal`, failed list, `pending`, `drain()`, `close()` |
| `src/jobs/tenant-job.mts` | `TenantJob`, `runAsTenant` re-entry helper |
| `src/jobs/job-lock.mts` | `JobLock` port, memory and SQLite lease |
| `src/jobs/nightly-export.mts` | `@Cron("0 2 * * *", { name: "nightly-export", timeZone: "UTC" })`, lease TTL 30 min, per-tenant files, tmp then rename |
| `src/jobs/order-stored.listener.mts` | `@OnEvent("order.stored")` enqueues a receipt job |
| `src/jobs/jobs.module.mts` | `JobsModule.register(options)` (queue, lock, schedule, closer in `onModuleDestroy`) |
| `test/{memory-queue,job-lock,nightly-export,order-stored,jobs-helpers}.test.mts` | 26 tests (`jobs-helpers.mts` is not a test) |

Changes: `src/tokens.mts` (`JOB_QUEUE`, `JOB_LOCK`, `EXPORT_DIR`), `src/orders/orders.service.mts`
(a fourth constructor parameter `EventEmitter2`; `place` emits `order.stored` in `afterCommit`),
`src/orders/orders.module.mts` (imports `EventEmitterModule.forRoot()`), `src/app.module.mts`
(`JobsModule.register`, a `jobs` option), `test/orders-service.test.mts` (passes `new
EventEmitter2()`), `test/app-module.test.mts` (the constructor metadata now lists four).
`package.json` of `acme-orders` gains `@nestjs/schedule` 12.0.5 and `@nestjs/event-emitter`
12.0.4 (exact).

### Lab B (5.8.12) creates or changes

Creates: `src/jobs/imports.dto.mts`, `imports.service.mts`, `imports.controller.mts`,
`import.processor.mts`, `test/{imports,jobs-shutdown}.test.mts` (15 tests). Changes:
`src/app.module.mts` (body parser for `POST /imports`), `README.md` of `acme-orders` (the new
routes and the Redis note). The mutation run is a `mutants` run as 5.7.12 (below).

### Test-count forecast (from the P10 run)

New tests: memory-queue 11, job-lock 6, nightly-export 5, order-stored 4 (Lab A, 26); imports 13,
jobs-shutdown 2 (Lab B, 15): **41 new**. **`npm run test:nest` 189 -> 230**; `npm test` (root
`src/` 669, then Nest 230) = **899** by the same arithmetic 5.7 used (the Lab writers recompute
from the real run); `server/test` 287 and `api-express/test` 76 unchanged; the shared contract
suites still pass against the Part 04 server (21/21) and the Express app (24/24) (P10).

### Deviations from the Part plan (recorded in decisions.md)

1. **File names**: the Part plan lists five files; the lab creates twelve (the lock, the
   listener, the tenant job, the DTOs and the service are needed to keep every file under the
   90-column and one-idea rules). D321.
2. **`retry` and `supplierOrders` are imported by relative path**, `src/index.mts` stays pinned
   (above). D321.
3. **`OrdersService` gains a constructor parameter** (`EventEmitter2`): 5.7.12 printed the
   service with three; the Lab A writer saves the 5.7 state as `chapter-state` and the 5.7 sections
   keep their pasted blocks via `closedAt`. D323.
4. **BullMQ is not in the lab**: `examples/5.8/` only (Part plan row, kept). No Redis in `npm test`.
5. **No outbox is built**: named in 5.8.7 (D323).

### Chapter-state copies (written by the Lab A writer **before** the first lab change)

`check-blocks.mjs` fails when a closed chapter prints a live file that changed. 5.7's own script
now has `closedAt = "6cf994d"`, so only chapters whose printers are not git-pinned need copies;
**the Lab A writer still saves**, under `examples/5.8/chapter-state/before-lab-a-*`, the
pre-change copy of each file below. Printers from `grep -rln "acme-orders/<path>" book/` on
2026-12-31 (the writer **re-verifies each**):

| File | Printed by |
| --- | --- |
| `api-nest/src/tokens.mts` | 5.3.11, 5.4.12, 5.5.11, 5.5.12, 5.7.11, 5.7.12, 5.7.16 |
| `api-nest/src/app.module.mts` | 5.3.11, 5.3.12, 5.4.12, 5.5.11, 5.5.12, 5.7.11, 5.7.12 |
| `api-nest/src/orders/orders.service.mts` | 5.3.11, 5.4.11, 5.4.12, 5.6.11, 5.7.11, 5.7.12 |
| `api-nest/src/orders/orders.module.mts` | 5.3.11, 5.3.12, 5.4.11, 5.6.11, 5.7.11 |
| `api-nest/test/orders-service.test.mts` | 5.3.11, 5.3.12, 5.4.11, 5.6.11, 5.7.11, 5.7.12 |
| `api-nest/test/app-module.test.mts` | 5.3.11, 5.3.12, 5.4.11, 5.4.12, 5.6.11, 5.7.11, 5.7.12 |
| `README.md` | 1.12.9, 4.1.10, 5.2.12, 5.4.11, 5.4.12, 5.5.11, 5.5.12, 5.6.11, 5.6.12, 5.7.11, 5.7.12 |

Printer lists **are leads**: the writer re-greps and saves a copy for every changed file that a
closed section prints.

## Mutant-probe plans

The 4.10, 4.11, 5.1 to 5.7 lessons are binding: mutants are generated or written by operator
class from the source, every candidate is run or listed as skipped with a reason, every survivor
is listed with file, line and why, each mutant runs **under `timeout`**, serial, in a throwaway
copy, and the live tree is not touched.

**The forecast** (P11, `mutants.py`, hand-written mutants of the prototype): see
`11-mutants-output.txt`; the Lab B writer generates the real list, runs it, and pastes the real
count; the forecast's job is to show that the tests kill what matters and which survivors to
expect:

**Forecast result (P11, 62 mutants: 54 killed, 2 hung, 6 survived).** The two hangs are
`q-pending-not-released` and `q-no-wake` (`drain()` or the loops never wake: detected by the
timeout; the report lists them as "hung" like 5.7's). The **six survivors are the gaps the Lab B
writer closes with about three more tests** (forecast `test:nest` 230 -> about 233; the real
number is recomputed): (1) `q-idle-not-released-on-close`: no test calls `drain()` while `close()`
is in flight; (2) `l-memory-expiry-gte` and (3) `l-sqlite-expiry-lt`: an expiry boundary needs an
injected clock (`createMemoryLock({ now })`; the SQLite adapter takes `:now` from a parameter) and
a test at the exact millisecond; (4) `s-queued-label`: no test reads a job that is still queued
(block the queue, `GET /imports/:id` says `queued`); (5) `n-timezone-dropped`: the test checks the
expression, not the zone (read `job.cronTime.zone` from the registry); (6)
`a-imports-body-parser-missing`: **possibly equivalent** (Nest's own parser may already serve the
route); the writer checks before adding a test and lists it as equivalent if so.

Lab B's mutation targets: `memory-queue.mts` (attempt counting, loop count, signal, close check,
pending accounting, dedupe, close idle release), `job-lock.mts` (expiry comparison, release by
holder, TTL), `imports.service.mts` (fingerprint, claim key without tenant, claim after the
await, claim kept on failure, tenant filter, state labels), `imports.controller.mts` (status
code, `Location`, replay header, `405` root), `imports.dto.mts` (limits and key length),
`import.processor.mts` (tenant re-entry, paging, stored count), `nightly-export.mts` (lease
release, skip branch, per-tenant loop, rename, line count, cron and zone), `order-stored.listener.mts`
(event name, tenant read), `orders.service.mts` (emit in `afterCommit`), `jobs.module.mts` (close
hooks). Operator classes: arithmetic and comparison boundaries, removed statements, swapped
constants, removed guards, moved `await`.

## Notes for section writers

1. Run `grep -rnE "Chapters? 5\.8|Sections? 5\.8\." book/` first (the obligations table).
2. **Ceilings are fixed in the table**; a writer over the ceiling trims, not asks.
3. **Print every cut copy**: `examples/5.8/order-cut.mts` in 5.8.2; the queue's cut copy
   (`queue-cut.mts`) in 5.8.3 with the roles of its parts; no section prints a file it has not
   introduced.
4. Say once, in 5.8.1, that **timings are not printed** and what that means; the runs show
   recorded orders and counters.
5. A section never claims a Nest behaviour from memory: it is a typings read, a source read or a
   saved run, else "recalled, verify at <page>".
6. `@nestjs/schedule`, `@nestjs/event-emitter` and the BullMQ packages are **ESM**; examples
   import them as the probes do (`import { Cron } from "@nestjs/schedule"`), under the Nest
   tsconfig with decorators (`scripts/run-nest-example.mjs`).
7. Never use the words "dead-letter queue" as if built: **named, not built**.
8. A test calls a tick with `SchedulerRegistry.getCronJob(name).fireOnTick()` (P2); no test sleeps
   until a clock time.
9. The Lab A writer registers `JobsModule` in `AppModule` through a `jobs` option so the Part 04
   shared suite and the 5.7 tests still build the app without a schedule.
10. A lab section prints a file once; the second mention is a line reference.
11. Version box wording: "recalled, verify at <page>" for anything from a blocked host.

## Facts to re-run (leads, not facts)

`bash examples/5.8/plan-probes/run-probes.sh` (about two minutes; it installs the pinned packages
into a mktemp folder, starts and stops its own `redis-server`, and compares nothing by itself:
run it twice and `cmp`), `bash examples/5.8/plan-probes/lab-prototype/apply-and-run.sh`
(about 70 s; a copy of `acme-orders`, `KEEP=1` keeps it), `bash .../variants.sh` (P9), and
`bash .../mutants.sh` (P11, about 20 minutes). A fact that differs on the writer's day is
re-run and recorded; the book follows the run.

## Risks

| Risk | Mitigation |
| --- | --- |
| BullMQ's `drain()` means "remove waiting jobs" | a named box in 5.8.9 and the port's doc comment; the adapter never calls `queue.drain()` for waiting |
| custom jobId with `:` is refused | hash as jobId (5.8.8, 5.8.9), a clinic case |
| `@nestjs/schedule` pins `cron` 4.4.0 | the version box says so; no book code imports `cron` |
| ALS inheritance by a pump queue | P9a, 5.8.4 and a lab test (the producer's store is not visible) |
| a lease is not a mutex | P3, the TTL rule, renewal as exercise 3 |
| in-memory jobs are lost at a restart | named in 5.8.3 and 5.8.9; the BullMQ example shows survival |
| the claim map is per process | named in 5.8.8; databases in 6.7 and 7.3 |
| `placeMany` emits no per-order events | the receipt jobs come from `place`; 5.8.8 says an import does not emit `order.stored` per row (a documented limit) |
| shutdown order | P7; the closer is in `onModuleDestroy` |
| docs hosts blocked | "recalled, verify at <page>"; typings and runs are the authority |
| Redis in CI | `npm test` never needs Redis; the examples' probe starts and stops its own server by pid |
| timing flake of the lab tests | the prototype uses recorded order, `baseDelayMs` 1 and `fireOnTick`; no test sleeps for a clock; the P10 run was repeated (identical counts) |
| the mutation run is slow (about 1 minute per mutant) | the writer runs it in the background, serial, under timeout, and reports the real count |

## Decisions taken in this plan (also in course/decisions.md)

D317 to D331; the text of each is in course/decisions.md. In short: **D317** shape, 16 files,
6,200 words, ceilings +8% decided now; **D318** versions and where packages live; **D319** the
`JobQueue` port and `drain()` meaning; **D320** long-lived worker loops and the `pending`
counter; **D321** `retry` and `supplierOrders` by relative path, the file list; **D322** the
`JobLock` port and the lease; **D323** events in `afterCommit`, best effort, outbox named,
`OrdersService` constructor change; **D324** idempotency by key (claim map, fingerprint, 409,
header validated in the controller); **D325** the tenant travels in the job; **D326** shutdown in
`onModuleDestroy`; **D327** BullMQ in examples only, hash jobId; **D328** the import limits and
the routes; **D329** the cron pin; **D330** test-count forecast and chapter-state; **D331**
scaffolding in the plan commit and the `closedAt` of 5.7.

## Consequences

For **5.9** (microservices): a message that leaves the process needs an envelope with the tenant
and a request id (5.8.4 says it); the `@EventPattern('order.created')` consumer reuses the
`runAsTenant` re-entry. For **5.10**: the host's `app.close()` is what drains the queue; the
queue closes in `onModuleDestroy`, so the 4.11 coordinator's timeout bounds it. For **6.7 and
7.3**: the claim map moves into the database. For **6.12**: the Redis lock and BullMQ's
internals. For **7.9**: delivery guarantees and the outbox are built there. For Part 08
(observability): queue depth, failed count and job age become metrics.
