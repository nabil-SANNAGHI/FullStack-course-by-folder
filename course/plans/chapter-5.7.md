# Chapter 5.7 — Data Access in NestJS: Repositories, Adapters, Unit of Work

Status: approved (automatic, 2026-12-30)

Part: 05 (seventh chapter). Binding: course/plans/part-05.md (term ownership section 3,
allowed-before-taught section 4, lab arc section 6 row 5.7, section 9 `node:sqlite` risk,
decisions D1-D17), the Chapter 5.1 to 5.6 outcomes (course/plans/chapter-5.1.md to chapter-5.6.md,
reviews/chapter-5.1.md to chapter-5.6.md, D18-D262) and course/plans/section-brief-part-05.md.
Written 2026-12-30 on Node.js 26.14.0 against the tree at HEAD `cbe29a5` (the end of the 5.6
review: `cd acme-orders && npm test` 669 then `npm run test:nest` **125 passed, 0 skipped**,
`node --test server/test/` 287, `node --test api-express/test/` 76). The prototype below ran the
Nest, server and Express contract suites on a **copy**; `acme-orders/` was not touched by this
planning pass. Standing author delegation: approved automatically; every open decision took the
planner's recommendation and is logged in course/decisions.md as D263 to D283.

Prerequisites (cross-referenced, never re-taught): 3.6.7 (data access layer), 3.7.13 (fake),
4.5.2 to 4.5.5 (the NDJSON file store, atomic write), 4.3 (cursors), 4.6.7 (`AsyncLocalStorage`),
4.8.10 (exit code 2), 5.2.5 and 5.2.6 (the hand-written `AppError` and the repository of the
layers), 5.3.5 to 5.3.7 (custom providers, modules, dynamic modules), 5.3.10 (the testing
module), 5.5.2 to 5.5.10 (interceptors, filters, `APP_*` binding, order), 5.6.7 to 5.6.10 (the
tenant box, `TenantContext`, the prefix partition and its isolation tests). Forward (one plain
sentence each, "Chapter"): 5.8 (a job must carry the tenant and call `manager.run`; the
reliable "after commit" is an outbox), 5.9 (a unit does not cross a process), 5.10 (the
production host decides the adapter), 6.2 (SQL), 6.6 (database transactions and isolation), 6.8
(isolation strategies compared), 6.9 (ORMs, query builders, pooling), 7.x (MongoDB).

## Scope

One idea carries the chapter: **the order feature depends on a small interface it owns (a
port), and storage is one of several interchangeable implementations (adapters) that are all held
to the same executable contract; a write that spans several steps is one unit that is stored
together or not at all; and the way a database driver fails is translated once, at the
adapter**. The order follows what the reader needs. **First the shape** (three sections): the
repository and the port (the interface the feature owns, why the 5.2 one must change to fit a
driver, the vocabulary of ports and adapters), the **adapters and their tokens** (custom
provider, `DataModule.register({ adapter })`, how the feature cannot tell), and the **file
adapter** (the 4.5 store behind the port, the tenant prefix of 5.6 moved into it, and what a
file cannot do). **Then the second and third adapters and the proof** (three sections): a **SQL
adapter on `node:sqlite`** (the smallest driver; `DatabaseSync`, `prepare`, bound parameters,
`:memory:`, a STRICT table with rules), the **in-memory fake and the adapter contract suite** (one
suite, run three times, written so that a wrong adapter fails it), and **mapping rows to domain
objects** (a data mapper; why rows are not orders). **Then the write path** (two sections): the
**transaction boundary and unit of work** (a write set bound through `AsyncLocalStorage` and an
interceptor, and why the lab does **not** hold a database `BEGIN` across the handler's awaits)
and **error mapping from a driver** (a constraint failure is a 400 with a fixed message, any
other failure a 500 with none; names of tables and columns never reach a client). **Then the
alternatives** (one section): the ORM integrations of Nest, compared in prose, **not installed
and not run**. It ends in two labs on `acme-orders/api-nest/`: **Lab A** adds the port, the
three adapters, the contract suite and `DataModule`; **Lab B** adds the unit of work, the
`@Transactional()` interceptor, the batch route and the mutation probe.

The chapter pays the carry-overs: "Chapter 5.7 turns [the repository] into a port" and
"Hexagonal vocabulary is Chapter 5.7's" (5.2.6), "adapter moves the same checks to Chapter
5.7" and "Chapters 5.7 and 6.8 return" for the cache, log and queue leak (5.6.10, 5.6.16), "the
prefix is not storage isolation (Chapter 5.7)" (5.6.11).

**Out of scope, named with the owning chapter**: SQL itself, schema design, indexes and query
plans (6.2, 6.3; the chapter shows one STRICT table, one upsert and one paged query, each with
"SQL is Chapter 6.2"); database transactions, isolation levels and locking (6.6: the lab's
unit of work is an **application-level** write set, D266); ORMs, query builders and connection
pooling (6.9: four integrations named and compared, none installed); isolation strategies
compared (6.8); migrations (6.x: the lab creates its two tables at start with
`CREATE TABLE IF NOT EXISTS` and says so); a connection pool; MongoDB (7.x); the outbox and the
reliable "after commit" (5.8 names it, 6.x builds it).

## Sources and what could not be fetched

Fetched (status 200, 2026-12-30, `07-reading-output.txt`): `https://nodejs.org/docs/v26.14.0/
api/sqlite.md` and `.../deprecations.md`. **Not fetchable through the proxy (status 000,
Part plan section 5): every `docs.nestjs.com` page** (`/techniques/database`,
`/recipes/prisma`, `/techniques/mongodb`, `/fundamentals/custom-providers`), `typeorm.io`,
`mongoosejs.com`, `www.prisma.io/docs`, `orm.drizzle.team` and `sqlite.org/lang_upsert.html`.
So **no Nest, TypeORM, Mongoose, Prisma, Drizzle or SQLite documentation page was read**. Every
fact in the "Verified facts" table comes from (1) a run on the pinned versions
(`examples/5.7/plan-probes/`), (2) the Node pages above, (3) the registry (`npm view`, a tarball
read in a temporary folder, never installed or run). A statement that would need a page is
written **"recalled, verify at `<page>`"**: for the ORM integrations in 5.7.10 that is all of
what the section says about their APIs beyond the names, the peer ranges and the exported names
read from the published tarballs (`06-orm-registry-output.txt`). **Prisma's Nest "service
pattern" and Drizzle inside Nest are recalled, verify**: no verified Nest module for Drizzle
exists in this plan (the registry was searched for the name; the book says "a community
integration, verify" and shows only a provider written by hand). SQLite's own page is
"recalled, verify at `https://sqlite.org/lang_upsert.html`"; the behaviour printed is the run's.

## Versions

Rows of course/versions.md the chapter's `::: version` boxes use: Node.js 26.14.0, TypeScript
6.0.3, `@types/node` 26.6.6, Zod 4.6.7, NestJS 12.8.0, `reflect-metadata` 0.2.2, RxJS 7.8.2 and
the rows this plan **updates** (D281): **`node:sqlite`** (Stability 1.2 release candidate;
`Database` is the name and `DatabaseSync` a deprecated alias; `@types/node` 26.6.6 declares only
`DatabaseSync`; SQLite 3.54.1) and **"Named, not installed"**: `@nestjs/typeorm` 12.0.4,
`typeorm` 1.1.4, `@nestjs/mongoose` 12.0.3 (new), `mongoose` 9.14.2 (new), `prisma` and
`@prisma/client` **7.10.1** (the Part plan's "prisma 8.0.1 with @prisma/client 7.10.1" is **not a
pair that exists**: `@prisma/client@8.0.1` answers E404, `prisma` `latest` is 8.0.1 and `prev` is
7.10.1, `@prisma/client` `latest` is 7.10.1), `drizzle-orm` 0.45.4 (no `node:sqlite` driver in its
exports). The probe printed `v26.14.0 tsc 6.0.3 sqlite 3.54.1 nest 12.8.0 rxjs 7.8.2 @types/node
26.6.6 zod 4.6.7` (`00-versions-output.txt`). **No dependency is added to the repository or to
`acme-orders`** (`node:sqlite` is built in; D281).

## Verified facts already in hand (plan probes; leads, not facts)

Saved under `examples/5.7/plan-probes/` (`README.txt` says how: `run-probes.sh` symlinks the
repository's `node_modules` into a `mktemp -d` folder removed on exit, **installs nothing and
touches no `package.json`**, compiles the `p0N-*.mts.txt` sources with `tsc` (the repository's
strict options plus the two decorator flags, exit 0), writes `NN-name-output.txt`, runs the lab
prototype on a copy; **run twice with identical output**; the last line is a `pgrep` that printed
nothing). The mutation script is separate (`lab-prototype/mutants.sh`, about ten minutes, run
three times). **A number or an output here is one run; each section re-runs what it prints.**

| Probe | File | What the run showed |
| --- | --- | --- |
| P1 | 01-sqlite-basics | `node:sqlite` needs **no flag and prints no warning** on Node 26.14.0 (also with `--pending-deprecation`); `process.versions.sqlite` 3.54.1; exports `Database`, `DatabaseSync`, `Session`, `Statement`, `StatementSync`, `backup`, `constants`. **`new DatabaseSync(":memory:")`**: `location()` is `null`; two `:memory:` databases are **separate**. `exec` for DDL; `prepare(sql)` returns a `StatementSync`; `run(...)` returns `{ changes, lastInsertRowid }` (numbers); `get` of a missing row is `undefined`; `all` an array. **Rows are null-prototype objects**: `assert.deepStrictEqual(row, { a: 1 })` **fails**, `{ ...row }` passes. Named parameters work with and without the `$`/`:` prefix. **Binding `undefined` or giving too few parameters silently binds NULL (no throw)**; a boolean binds as 1; an object binding throws `ERR_INVALID_ARG_TYPE`; an unknown named parameter `ERR_INVALID_STATE`; an integer above 2^53 read back throws `RangeError ERR_OUT_OF_RANGE` unless `setReadBigInts(true)`. A closed database throws `ERR_INVALID_STATE` "database is not open" (closing twice also throws); **foreign keys are ON by default** (an orphan row is refused) |
| P2 | 02-sqlite-transactions | `BEGIN` inside a transaction fails (`cannot start a transaction within a transaction`); `COMMIT` without one fails; **after a statement fails inside a transaction `isTransaction` stays true** (the caller must `ROLLBACK`); a batch without a transaction **leaves its first rows stored** when the third fails. **The interleave hazard**: a transaction held across an `await` lets another request's write run **inside it** and be lost by the rollback (rows `[]`, "B sees its own write"), and B's own `BEGIN` fails. Synchronous `BEGIN ... COMMIT` blocks: 20 concurrent units gave all-or-nothing results. **An upsert on an `AUTOINCREMENT` key consumes a sequence number on conflict**: positions have gaps (the contract says "increasing", never "consecutive") |
| P3 | 03-sqlite-errors | Every driver error has `code: "ERR_SQLITE_ERROR"` plus **`errcode`** and `errstr`: 1555 (primary key), 275 (`CHECK`), 1299 (`NOT NULL`), 3091 (`STRICT` type), 1 (logic or syntax), 5 (`database is locked`, with `timeout: 0`); **the message names the table and column** (never shown to a client); the class of constraint failure is `errcode & 0xff === 19` |
| P4 | 04-sqlite-mapping | One order is two tables (`orders`, `order_lines`); the mapper reads a head row and its line rows into a `SupplierOrder` and back; **a tenant filter built by concatenation with `x' OR '1'='1` returned 3 rows of another tenant; the bound version none** |
| P5 | 05-types-database | **`import { Database } from "node:sqlite"` fails to compile**: `error TS2305: Module '"node:sqlite"' has no exported member 'Database'` (`@types/node` 26.6.6 declares `DatabaseSync` only), while the Node page of v26.14.0 says **`DatabaseSync` is a deprecated alias of `Database`** (DEP0210, `StatementSync` DEP0211, documentation-only since v26.11.0; both names are the same object at run time) |
| P6 | 06-orm-registry | `npm view` 2026-12-30: `@nestjs/typeorm` 12.0.4 (peers Nest `^10 \|\| ^11 \|\| ^12`, `typeorm ^0.3.0 \|\| ^1.0.0-dev`); `typeorm` 1.1.4; `@nestjs/mongoose` 12.0.3 (peers Nest `^11 \|\| ^12`, `mongoose ^7 \|\| ^8 \|\| ^9`); `mongoose` 9.14.2; `prisma` 8.0.1 (engines node `^22.18.0 \|\| ^24.11.0 \|\| >=26.0.0`) and **no matching `@prisma/client`** (latest 7.10.1; `@prisma/client@8.0.1` E404); `drizzle-orm` 0.45.4: **no `node-sqlite` export**; SQLite drivers it ships: `better-sqlite3`, `bun-sqlite`, `durable-sqlite`, `expo-sqlite`, `libsql`, `op-sqlite`, `sqlite-proxy`. Exports read from the tarballs: `@nestjs/typeorm`: `TypeOrmModule` (`forRoot`, `forFeature`, `forRootAsync`), `InjectRepository`, `InjectDataSource`, `getRepositoryToken`, `getDataSourceToken`; `@nestjs/mongoose`: `MongooseModule` (`forRoot`, `forRootAsync`, `forFeature`, `forFeatureAsync`), `InjectModel`, `InjectConnection` |
| P7 | 07-reading | the page statuses above; **the Node page says `Stability: 1.2 - Release candidate`** (release candidate since v25.7.0), so the Part plan's section-9 risk resolves to "use it" and the lab keeps the **port** as the thing taught (an adapter is replaceable) |
| P8 | 08-lab-old-tests | the **live (5.6) tests against the new sources**: `tsc` 3 errors; 115 tests ran, 69 passed, 46 failed, and files did not load: **56 of the 125 do not pass** until two helper files and six test files change (`orders-service`, `orders-controller`, `app-module`, `tenant-isolation`, `config-module`, `pipeline-order`) |
| P9 | 09-lab-prototype | the lab on a **copy** (`lab-prototype/apply-and-run.sh`; run twice, identical): `tsc` clean; **Nest 179 tests, 179 pass, 0 skipped**; per-file counts printed; the shared contract suite passes **unchanged** on every Nest app (30 tests, `tok-ana`); Part 04 server contract 21 of 21 and Express contract 24 of 24 unchanged |
| P10 | 10-lab-variant | **`POST /orders` made `@Transactional()`** (one write, "it cannot hurt"): the shared contract test "a failing store is 500 INTERNAL with no message" **fails**: the `Location` header was already set when the commit failed (`'/orders/PO-1'` where `null` is wanted). A side effect that precedes the commit is the hazard of a deferred write |
| P11 | 11-lab-leaky-cache | a `get` cache in front of the memory adapter keyed by `ref` alone: **2 of the 9 contract cases fail** (`t-a`/`t-ab` and "the same ref in two tenants"); keyed by `<tenant>:<ref>` all 9 pass. Pays the "cross-tenant leak through a shared cache" that 5.6.10 left for this chapter |
| P12 | 13-lab-mutants | 47 hand-written mutants of the prototype (`lab-prototype/mutants.sh`, one at a time, serial, `timeout`): **run 1 (44 mutants): 41 killed, 3 survived** (an update's position not asserted; `more: rows.length >= limit` with no exact-fill test; the sqlite `ORDER BY` removed while the test inserted in alphabetical order); **after five tests were added or sharpened, runs 2 and 3: 47 of 47 killed** (`13-lab-mutants-run1-output.txt`, `13-lab-mutants-output.txt`). A forecast, not the lab's mutation run |

### Plan facts that the probes contradict or extend (the Part plan or a closed section said otherwise)

1. **`DatabaseSync` is now the deprecated name (P1, P5, P7).** The Part plan and course/versions.md
   say `DatabaseSync`; Node 26.14.0's page calls it a deprecated alias of `Database`, but
   `@types/node` 26.6.6 has only `DatabaseSync`, so type-checked code **must** import
   `DatabaseSync`. The lab uses it (the Part plan's name) and a `::: version` box in 5.7.5 names
   `Database` and the type gap, with the line to re-check when `@types/node` catches up (D272).
2. **`node:sqlite` is a release candidate, not experimental (P7).** No flag, no warning. The Part
   plan's "read the stability, keep the port if not acceptable" risk resolves to **use it**.
3. **The prisma pairing in the Part plan and versions.md does not exist (P6).** Fixed in
   versions.md by this plan (D281); the book says "Prisma 7.10.1" and does not claim 8.
4. **The 5.2 interface cannot be the port (D263).** `api-express/src/orders/repository.mts` has a
   **synchronous** `get`; a database driver call is asynchronous in every real adapter (node:sqlite
   is synchronous but the port must fit the slowest adapter). The port is **asynchronous**, and
   `OrdersService` is rewritten over it with the cursor-consistency check **restated** (Express
   is closed and unchanged). The 5.2 `RepoPage`/`Positioned` **types are reused**.
5. **A real `BEGIN` held across the handler's awaits is unsafe on one connection (P2).** The
   Part plan's "rollback on error" is delivered as **a write set stored by one all-or-none
   `putAll` at the end** (D266). The database transaction is inside that call (`BEGIN`,
   statements, `COMMIT`, in one synchronous run). **Honest limit stated in 5.7.8**: reads inside
   a unit see the unit's own writes, other readers see committed data only, and a unit does not
   protect read-then-write races (6.6).
6. **A side effect before the commit is a hazard (P10).** `POST /orders` stays non-transactional
   (a single `put` is already all-or-none); the new Nest-only **`POST /orders/batch`** is the
   transactional route and its "orders placed" log row is written after the commit by
   `afterCommit` (D267, D268).
7. **A timeout does not stop work (5.5.7).** A handler that outlives its 503 would write into a
   committed unit. The interceptor order is `Logging, Transaction, Timeout` so the unit is
   **outside** the timeout: the late write finds an **ended** unit and throws `UnitEndedError`
   (tested with a gate; D269).
8. **A constraint stricter than the DTO is the last line of defence (P3).** The `ref` column has a
   `CHECK (length(ref) BETWEEN 1 AND 64)` that the Zod schema does not; the adapter maps it to
   `INVALID_INPUT` (400, fixed message). The file and memory adapters do not enforce it: the
   **contract suite cannot state a storage-specific rule**, and the sqlite adapter has its own
   five tests.
9. **The file adapter's batch is validate-first, not crash-atomic.** It validates every order,
   then appends one by one; a crash between two appends leaves a prefix. 5.7.4 says so and names
   the write-ahead technique as a limit (D270).
10. **Positions have gaps (P2).** The contract says "increasing, not consecutive"; a test that
    expects consecutive positions fails on sqlite.
11. **The `<tenant>:<ref>` prefix relies on the tenant-id grammar** (`^[a-z][a-z0-9-]{0,31}$`, no
    colon): the contract includes `t-a` against `t-ab` and a `ref` containing the separator.
12. **Contract tests need a non-vacuous guard** (5.6.10): "my orders, exactly these, not empty".

## Sections (16)

Sixteen files, the anatomy of 5.1 to 5.6 (one why, **nine** core, two labs, clinic, exercises, one
questions file, one answers file): `5.7.01` to `5.7.16`, written to `book/05-express-nestjs/`.
The Part plan's 9 core sections, 16 files and 6,200 words are kept (D263 numbering starts the
decision list; the word target is **6,160**, D264).

| # | Section | File | Anatomy item | Words | Ceiling |
| --- | --- | --- | --- | --- | --- |
| 1 | Why this matters, objectives, prerequisites | 5.7.01-why-this-matters.md | 1, 2 | 190 | 205 |
| 2 | The repository and the port | 5.7.02-repository-port.md | 3 | 370 | 400 |
| 3 | Adapters, tokens and `DataModule.register` | 5.7.03-adapters-tokens.md | 3 | 360 | 389 |
| 4 | The file adapter | 5.7.04-file-adapter.md | 3 | 320 | 346 |
| 5 | A SQL adapter with `node:sqlite` | 5.7.05-sqlite-adapter.md | 3 | 390 | 421 |
| 6 | The in-memory fake and the adapter contract suite | 5.7.06-fake-contract-suite.md | 3 | 380 | 410 |
| 7 | Mapping rows to domain objects | 5.7.07-mapping-rows.md | 3 | 320 | 346 |
| 8 | The transaction boundary and the unit of work | 5.7.08-unit-of-work.md | 3 | 400 | 432 |
| 9 | Error mapping from a driver | 5.7.09-error-mapping.md | 3 | 320 | 346 |
| 10 | ORMs in Nest, compared | 5.7.10-orms-compared.md | 3 | 340 | 367 |
| 11 | Guided lab A: the port, three adapters and the contract suite | 5.7.11-lab-port-adapters.md | 4 | 390 | 421 |
| 12 | Guided lab B: the unit of work, the interceptor and the mutants | 5.7.12-lab-unit-mutants.md | 4 | 370 | 400 |
| 13 | Common mistakes and debugging clinic | 5.7.13-common-mistakes.md | 5 | 230 | 248 |
| 14 | Exercises (6) | 5.7.14-exercises.md | 6 | 130 | 140 |
| 15 | Interview (10) and quiz (9) | 5.7.15-interview-quiz.md | 7, 8 | 250 | 270 |
| 16 | Summary, cheat sheet, further reading, answer key | 5.7.16-summary-answer-key.md | 9, 10 | 1,400 | 1,450 (hard stop) |

Total **6,160** prose words (headings count), **under the Part plan's 6,200 and the 7,000 hard
cap**. Lessons of the 5.6 review applied (5.6 planned 6,170 and landed at 6,344 after review):
**sections land at 90 to 95% of target**, the key needs about 1,400, and the review's fix pass
added 200 to 1,100 words. So the **non-key sections total 4,760** and are expected to land at
about 4,300 to 4,520; the key at 1,400 to 1,450; **expected draft 5,700 to 5,970; the chapter must
land at or below 6,300 before review and at or below 6,950 after it**, leaving about 650 words
for the fix pass. **The key's hard stop is 1,450 words of prose: if its prose would pass 1,450, its
writer reports before writing more.** Ceilings are +8% of the target; writers land on target.

**Trim order** if the chapter lands over 6,300 after the writers return (never merge a core
section away; each teaches one idea): (1) 5.7.11 and 5.7.12 keep only the arithmetic and the run
summaries (the files carry the code); (2) 5.7.10 keeps the comparison table and one sentence per
integration (drop the per-integration paragraph about the module's own methods); (3) 5.7.04's
limits paragraph to two sentences (keep the prefix and the lazy export); (4) 5.7.07's
`setReadBigInts` and null-prototype detail to one sentence each (keep the mapper and the
injection run); (5) 5.7.09's lock-error row to a sentence (keep the constraint mapping and
the "message names a column" rule); (6) 5.7.08's nested-`run` paragraph to a sentence (keep the
write set, the interleave run, the late-write run).

All sixteen files are **generated** from committed templates as 5.1 to 5.6 did (D18, D47, D83).
**D262's `closedAt` rule**: the **first Chapter 5.7 commit sets `const closedAt = "cbe29a5"` in
`examples/5.6/check-blocks.mjs`** (the Chapter 5.6 close; this plan commit does it, D262/D283),
so a closed 5.6 section can never print a live file that Lab A changes. The **writer of 5.7.01**
scaffolds the builders **before** writing: copy `examples/5.6/build-section.mjs`, `build-key.mjs`,
`check-blocks.mjs`, `samples.mjs`, `mutate.mjs` and `mutants-report.mjs` into `examples/5.7/`
(chapter number and names list changed; `check-blocks.mjs` reads `examples/5.7`, `acme-orders`
and `course` and the chapter-state folders of 5.1 to 5.7; its own `closedAt` stays `null` until
the first Chapter 5.8 commit sets it, as D262 did for 5.6), create
`examples/5.7/templates/`, and start every generated file with `[//]: # (Generated by
build-section.mjs from templates/...; edit it.)`. CLAUDE.md and course/style-guide.md already say
"4.7-5.x": **no edit to either**.

### Running the Nest examples (D135, reused; the 5.7.01 writer registers the folder)

The runner is reused: `node scripts/run-nest-example.mjs examples/5.7/<file>.mts`. The 5.7.01
writer adds `"5.7/**"` to the `exclude` of `examples/tsconfig.json`, extends
`examples/tsconfig.nest.json`'s `include` and `examples/tsconfig.nest.build.json` to cover
`5.7/**/*.mts`, and changes the Nest `pattern` of `scripts/typecheck-examples.mjs` to
`examples/{5.3,5.4,5.5,5.6,5.7}/**/*.mts` (`node scripts/typecheck-examples.mjs` must print three
`ok` lines). The plan-probes folder is all `.txt`, `.sh` and `.json`: ignored by every config.
**`node:sqlite` is built in**: no example installs anything (D281).

### Section detail

Each core section follows the nine teaching steps of course/style-guide.md section 2, with the
lessons of the 5.1 to 5.6 reviews: **step 1 states what breaks (a symptom the reader would
see)**, **step 7 is a real broken-code walkthrough with a saved run in every core section**, **a
`::: version` box in every core section** (a section with no version-sensitive fact says "no
version-sensitive fact here" in the plan, not in the book), every term defined or cross-referenced
before use (the "Terms" table fixes where), **no cause stated as fact without a saved run or a
quoted source line**, and **every API an example or an exercise uses is taught earlier in this
chapter or in a closed one** (the writer greps the book). Examples live in `examples/5.7/` and
print no port, pid, `Date`, absolute path, duration or stack frame; each Nest example creates its
app with `{ logger: false, abortOnError: false }`, closes it in `finally`, uses port 0, calls with
`fetch` under `AbortSignal.timeout`, and runs under `timeout`. Each example has a saved
`*-output.txt`, a pasted block equal to the saved file line for line (`check-blocks.mjs`), and one
`probe-*.sh` per section that runs its examples twice. **Examples that use `node:sqlite` use
`:memory:` or a file in `os.tmpdir()` removed in `finally`**, and print no path. Examples do not
import `acme-orders` except through a cut copy (`examples/5.7/order-cut.mts`: the `SupplierOrder`
type, a stub tenant function and a three-line order factory); the labs use the real files.
**Stub tokens are fixtures, never credentials; no example reads a secret from `process.env`.**

1. **Why this matters, objectives, prerequisites** (190). Scenario with symptoms: the 5.6 lab
   keeps tenants apart by a **prefix wrapper over one borrowed file store**: the wrapper is the
   only guard, a new class that imports the store file bypasses it, and the isolation tests
   named what they cannot prove; the order service knows the store's key format and its file
   names; a second storage (a database) means rewriting the service and its tests; a batch import
   stores the first two orders and then fails on the third and the supplier retries into a
   half-written state. Eight questions, each answered later: what the feature should depend on
   (5.7.2); how Nest chooses and swaps an implementation (5.7.3); what the file store can and
   cannot be (5.7.4); what a second, SQL adapter looks like and what `node:sqlite` is (5.7.5);
   how all adapters are proven alike (5.7.6); why rows are not orders (5.7.7); how several writes
   become one (5.7.8); how a driver's failure becomes a 400 or a 500 (5.7.9); and where an ORM
   fits (5.7.10). Four objectives (define a port and write two adapters behind it; run one
   contract suite against all of them and kill a leaky adapter; bind a unit of work through
   `AsyncLocalStorage` and an interceptor; map a constraint failure to the application's error).
   `::: version` box: Node 26.14.0, `node:sqlite` release candidate (5.7.5), Nest 12.8.0.
2. **The repository and the port** (370). Step 1: the order service does `store.get`, builds
   `<tenant>:<ref>` keys itself, and a test that needs another storage must rewrite it. Intuition:
   a wall socket: the lamp (the feature) asks for "power", not for a particular power station.
   Defines **repository** (the object through which the feature reads and writes orders; the 5.2.6
   layer sense, now with a contract), **port** (an interface the **feature owns** and storage
   implements), **adapter** (one implementation of a port), **persistence port** and
   **hexagonal architecture** (ports and adapters, one sentence; the 5.2.6 promise). Cross-
   references 3.6.7 (data access layer), 5.2.6. Runs: the 5.2 interface (synchronous `get`)
   against a driver call that returns a promise: the type error (compile output saved); the
   port of the lab printed (`get`, `put`, `putAll`, `list(afterPosition, limit)`, `exportLines`),
   with each method's reason in one line. Step 7: **a port shaped by one adapter** (a method
   named `readLine` or taking a file path) fails to fit the second; the walkthrough shows the
   `list(afterPosition, limit)` from 4.3's cursor idea instead of `offset`. Step 8: a port **the
   feature owns** against an interface **the ORM owns** (the 5.7.10 link); a thin port
   against a generic `Repository<T>` (named). Step 9: the port is where the tenant rule lives
   (5.7.3); testing: the fake (5.7.6) needs no mock library. `::: version` box: none that is
   version-sensitive (`TS` interface syntax only). Terms: repository (port and adapter),
   port, adapter, persistence port, hexagonal architecture.
3. **Adapters, tokens and `DataModule.register`** (360). Step 1: a test that swaps the store
   edits the service's constructor. Intuition: a switchboard with labelled sockets. Defines
   **custom repository provider** (`{ provide: ORDER_REPOSITORY, inject: [...], useFactory }`
   from 5.3.5, applied to a port) and the **adapter token** (a `Symbol` token because an
   interface has no runtime value, 5.3.5), the dynamic module **`DataModule.register({ adapter
   })`** of 5.3.7 (global; one provider branch per adapter; the file branch needs
   `ORDER_STORE`, and the run shows Nest's error naming it when `StoreModule` is absent).
   Runs: the same three-line controller served by each adapter (`:memory:` sqlite included);
   **the app boots with each name and answers the same body**; an unknown adapter name is a
   type error; `overrideProvider(ORDER_ADAPTER)` swaps a hand double in a test. Step 7: the
   **`ORDER_REPOSITORY` injected where `ORDER_ADAPTER` is meant** (a decorator over the adapter,
   5.7.8, wraps it twice): the stack of tokens printed. Step 8: factory providers over classes
   (an adapter as a **plain function returning an object**: no decorators, trivially
   constructed in a test, no `self:paramtypes`) against `@Injectable()` classes; `register`
   against `forRoot` (5.3.7). Step 9: the module closes the sqlite handle in `onModuleDestroy`
   (the run shows the database closed after `app.close()`); a global module is a deliberate
   choice (5.3.6). `::: version` box: none. Terms: custom repository provider, adapter token.
   Cross-references: 5.3.5, 5.3.6, 5.3.7, 5.6.9.
4. **The file adapter** (320). Step 1: the Nest app of 5.6 stores through a wrapper that is **not
   the port**; the tests of the wrapper cannot be reused for another store. Intuition: a filing
   cabinet with a drawer per customer. Wraps the Part 04 store (4.5) behind the port: the tenant
   prefix `<tenant>:<ref>` moves **into** the adapter and reads `tenant()` on every call (fail
   closed outside a tenant, 5.6.7); `list` reuses `storeRepository` from the Express app
   (reuse, not copy); `exportLines` opens its `readline` **lazily inside the generator** (the 5.6
   bug, referenced, not re-shown); `putAll` **validates every order, then appends one by one**.
   Runs: put, get, update (keeps its position), list by position, export; the colliding tenants
   `t-a`/`t-ab`; the batch whose third order is invalid stores none; **and the limit**: a crash
   simulated by a failing `store.put` on the second order leaves the first stored (the run
   states it; P-file in the lab). Step 7: the **separator dropped** mutant (survives eight of nine
   tests before the colliding-tenant case exists, as in 5.6.10), referenced from the contract
   suite. Step 8: file against SQL (what a file store gives: simplicity and an audit trail; what
   it cannot: a transaction, a query, concurrent writers across processes); **the append-only
   log of 4.5** and the last line wins. Step 9: not crash-atomic for a batch (named: a
   write-ahead record, "recalled, verify"); security: the tenant grammar has no colon, so the
   prefix cannot collide (5.6.9); **a path is never built from a tenant or ref**. `::: version`
   box: none. Terms: none new. Cross-references: 4.5.2 to 4.5.5, 5.6.9, 5.6.10.
5. **A SQL adapter with `node:sqlite`** (390). Step 1: the file adapter lists 100,000 orders by
   reading the file from the top for every page; the team asks for "a database", and every
   change touches the feature. Intuition: an index card box that finds the card by its label.
   Defines **`node:sqlite`** (the built-in SQLite driver, "the smallest SQL driver"; **SQL is
   Chapter 6.2**), `DatabaseSync` (and `Database`, the new name), `prepare`/`StatementSync`,
   `run`, `get`, `all`, **bound parameters** (`?` and `:name`; the injection run of P4), `:memory:`,
   a STRICT table with `CHECK`, `UNIQUE (tenant, ref)` and a foreign key, and the **upsert**
   (`ON CONFLICT (tenant, ref) DO UPDATE ... RETURNING seq`). Runs (P1, P3, P4): the
   open/prepare/run/get cycle on `:memory:`; the null-prototype row; **a missing row is
   `undefined`**; **an `undefined` binding stores NULL without a word** (a missing key is a
   `NOT NULL` failure only because the column says so); a bound `x' OR '1'='1` returns none and
   the concatenated query leaks three rows; the STRICT `CHECK` refusing a 65-character `ref`.
   Step 7: the **concatenated tenant filter** (the leak run) and the **`undefined` that binds
   NULL**. Step 8: node:sqlite against `better-sqlite3` and an async driver (`pg`: Chapter 6.x):
   synchronous calls block the event loop (the adapter wraps them in `async` so the port is
   unchanged; a real server database is network I/O); a file database against `:memory:`.
   Step 9: **every value is bound, no identifier is built from input**; the adapter does not
   migrate (the tables are created at start, "migrations are Chapter 6.x"); `defensive`
   and foreign keys defaults are read from the Node page. `::: version` box: **release
   candidate** (Stability 1.2, v26.14.0 page), `Database` against `DatabaseSync` and the
   `@types/node` gap (P5), SQLite 3.54.1, no flag, no warning. Terms: `node:sqlite`,
   bound parameter (SQL sense; "SQL injection" is 3.x or 6.x: cross-reference if defined, else
   "recalled"), STRICT table (named). Cross-references: 5.7.2 to 5.7.4. **SQL syntax beyond
   the printed statements is "Chapter 6.2".**
6. **The in-memory fake and the adapter contract suite** (380). Step 1: three adapters, three
   hand-written test files that drift; one adapter has a bug the others do not. Intuition: one
   driving test that every candidate car takes. Defines the **fake** adapter use (3.7.13 owns
   "fake"; here as the third adapter and the default of unit tests) and **contract suite for
   adapters** (one function `describeOrderRepository(name, make)` that registers the same nine
   cases per adapter: store and read back equal; update keeps its place and position; list pages
   by position and says `more`; **an exact-fill page says `more: false`**; export has one line
   per order, last wins; colliding tenants; same ref in two tenants; outside a tenant fails
   closed; `putAll` all-or-none). Runs: the suite against the three adapters (27 tests, ids
   printed); a deliberately leaky fourth adapter (the P11 cache keyed by ref) fails **2 of 9**
   cases and the right key passes 9 of 9; **non-vacuous** assertions (5.6.10). Step 7: a suite
   that **passes on an empty list** and a contract that asserts **consecutive** positions (fails
   on sqlite: the sequence gap). Step 8: contract tests against per-adapter tests against
   property tests (named, 4.2 owns it); a fake against a mock library. Step 9: what the
   contract **cannot** assert (storage-specific rules: the 64-character `ref` is the sqlite
   adapter's own test); a fake that is wrong in the same way as the feature. `::: version` box:
   none. Terms: contract suite for adapters, fake adapter (cross-reference 3.7.13).
7. **Mapping rows to domain objects** (320). Step 1: the sqlite adapter returns the row's
   `unit_price` as text and the line rows in whatever order they come; the service receives an
   object that is not a `SupplierOrder`. Intuition: a translator between two languages that
   each keep their own grammar. Defines **mapping rows to domain** / **data mapper** (the pattern;
   `mapper` is the 5.4.6 DTO sense, cross-referenced, not redefined; "DTO versus entity versus
   domain object" 5.4.6): `toHead`, `toLineRows`, `toOrder`, **rows are not the domain** (column
   names `unit_price` against `unitPrice`; a head and its lines are two reads; **the line order
   is `line_no`**, not insertion luck). Runs (P1, P4): the mapper round trip on a three-line
   order equals the original under `assert.deepStrictEqual` after the spread (the null-prototype
   row fails the first draft: the exact assertion error is printed); `unit_price` is TEXT in the
   table because the money is a decimal text (4.1/5.4 decision), never a JS float; a missing
   line row is a **mapper error**, not an `undefined`. Step 7: **the null-prototype row that
   fails `deepStrictEqual`** and the **line order lost** (two lines swap). Step 8: data mapper
   against active record (named, Part 07 or ORM sections) against passing rows through. Step 9:
   the mapper is the one place that knows column names; a read model is allowed to differ from
   the write model (named); `setReadBigInts` and money as integers are named, not used. `::: version` box: null-prototype rows and `readBigInts` are
   `node:sqlite` behaviours of v26.14.0 (P1). Terms: data mapper, mapping rows to domain.
   Cross-references: 5.4.6, 5.7.5.
8. **The transaction boundary and the unit of work** (400). Step 1: the batch import stores two
   orders and then fails on the third; the supplier retries and finds two. Intuition: a shopping
   basket paid for at the till: nothing is bought until the end. Defines **unit of work**
   (application sense: the writes of one business operation, stored together or not at all; the
   database transaction is **6.6**), **transaction boundary** (where the unit starts and ends:
   the interceptor), **the current unit through ALS** (`CurrentUnit`, 4.6.7; the same
   technique as `TenantContext`, 5.6.7), **rollback** (here: drop the write set; nothing was
   stored), `TransactionManager.run(work)` (nested `run` joins the open unit), the
   `@Transactional()` decorator and `TransactionInterceptor` (5.5.5), and `afterCommit`. Runs
   (P2, P10, P12): a transactional batch whose third order is invalid **stores nothing** (400);
   one that succeeds stores three and logs **one** "orders placed" after the commit; a
   failure inside the unit logs nothing (the `afterCommit` row is dropped); **the interleave
   hazard**: a real `BEGIN` held across an `await` loses another request's write (P2's saved
   output printed), which is why the lab commits a write set with one synchronous
   `BEGIN ... COMMIT`; the late write of a timed-out handler throws `UnitEndedError`.
   Step 7: **`POST /orders` made `@Transactional()`: the contract test fails** (P10): the
   `Location` header is set before the commit; the fix is to keep a single write
   non-transactional, and side effects go through `afterCommit`. Step 8: write set against a
   `BEGIN` held across awaits (needs a connection per unit; the lab's one-connection driver
   cannot) against `@Transactional()` on every route; **an application unit is not a database
   isolation level** (named, 6.6). Step 9: the unit sits **outside** the timeout interceptor
   (`Logging, Transaction, Timeout`); a unit does not protect read-then-write races (the honest
   limit, 6.6); testing: gates, not sleeps. `::: version` box: Nest 12.8.0 `APP_INTERCEPTOR`
   order is the order of the providers (5.5.10); `lastValueFrom` from RxJS 7.8.2. Terms: unit of
   work, transaction boundary, rollback (application sense), `afterCommit`, current unit.
   Cross-references: 4.6.7, 5.5.5, 5.5.7, 5.6.7, 6.6.
9. **Error mapping from a driver** (320). Step 1: a client posts a 65-character ref and reads the
   body `CHECK constraint failed: orders ... length(ref)`: the table and column names reach the
   client. Intuition: a hospital's triage desk that says "not allowed" without reading out the
   patient's file. Defines **error mapping** (driver error to `AppError`; `errcode & 0xff === 19`
   is "a constraint failed" in the run; `AppError` codes `INVALID_INPUT` 400 with the **fixed
   message** "the order breaks a storage rule", `SAVE_FAILED` 500 with **no message**, the
   `cause` kept for the log). Runs (P3): the five `errcode`s printed against the mapping table;
   a 65-character ref through HTTP is a 400 with the fixed body; a failing driver (closed
   database) is a 500 with no message (the shared contract's "failing store" case on the sqlite
   adapter); **the `cause` is logged, never serialised**. Step 7: the **raw driver message in the
   body** and the mapping that forgets `cause`. Step 8: mapping at the adapter against mapping
   at the filter (the adapter knows the driver; the filter knows HTTP). Step 9: errors name keys,
   never values (5.6.2); `database is locked` is retriable and says so only in the log (5.8 owns
   retries). `::: version` box: `errcode`, `errstr` and `code: "ERR_SQLITE_ERROR"` are
   v26.14.0 behaviour (P3). Terms: error mapping (driver sense). Cross-references: 5.2.5, 5.5.9.
10. **ORMs in Nest, compared** (340). Step 1: a team asks "why not an ORM" after the third adapter.
    Intuition: a prefabricated kitchen against a hand-built one. **Named, compared, not
    installed and not run** (D273): `@nestjs/typeorm` 12.0.4 (`TypeOrmModule.forRoot`,
    `forFeature`, `@InjectRepository`), `@nestjs/mongoose` 12.0.3 (`MongooseModule.forRoot`,
    `forFeature`, `@InjectModel`), the **Prisma service pattern** (a `PrismaService` provider
    that extends or wraps the client; recalled, verify at docs.nestjs.com/recipes/prisma) and
    **Drizzle** (a provider that returns the `drizzle()` client; no node:sqlite driver in
    0.45.4, P6). The table: what each gives, where the **port still sits** (the adapter wraps the
    ORM's repository; the feature never imports an entity decorator), peers read from the registry,
    what the book did not run. Step 7: **an ORM repository injected straight into the service**
    (the feature now imports `typeorm`; swapping needs a rewrite): the same wall-socket story.
    Step 8: ORM against query builder against hand mapper (the lab's), cost of each in the lines
    the 5.7.4 to 5.7.7 code needed. Step 9: lazy loading and N+1, pooling, migrations: "Chapter 6.9";
    an entity class is not the domain object (5.4.6). `::: version` box: the registry rows
    (P6), the **Prisma 7.10.1 pairing** (8.0.1 not paired), Nest peers (`@nestjs/mongoose` needs
    Nest 11 or 12). Terms: ORM integration (Nest sense), custom repository provider reused.
    Cross-references: 5.7.2, 5.7.3, 6.9.
11. **Guided lab A: the port, three adapters and the contract suite** (390). Steps: save the
    chapter-state copies; change `tokens.mts`; write the port, the three adapters, the mapper,
    the error mapping and `DataModule`; rewrite `OrdersService` and the two modules; **change
    the helpers and six tests before the first green summary and report the diff**; write the
    contract suite and its three runs; the shared suite on the three apps. See "Lab A".
12. **Guided lab B: the unit of work, the interceptor and the mutants** (370). `transaction.mts`,
    `transactional.mts`, the batch route and its DTO, `PipelineModule`'s interceptor order, the
    tests with gates, the shared suite again, then `examples/5.7/probe-lab-mutants.sh`
    (about 60 mutants) with the survivor table. See "Lab B".
13. **Common mistakes and debugging clinic** (230). One program, five symptoms, each with a fix row
    run: a port shaped by the first adapter; a concatenated filter leaking tenants; a transaction
    across awaits losing a write; the `Location` header before the commit; the driver message in
    the body. Debugging method: reproduce on `:memory:`, run the contract suite on the suspect
    adapter, print the unit's write set.
14. **Exercises (6)** (130). (1) Add `delete(ref)` to the port and the contract. (2) Add a fourth
    adapter (a `Map` with a latency wrapper) and run the suite. (3) Make the sqlite adapter reject a
    `currency` that is not three letters and map it. (4) Write the test that kills a missing
    `WHERE tenant = ?`. (5) Add `afterCommit` to a second route. (6) Break the unit on purpose (drop
    the ended-unit check) and show the test that dies. Each has a hidden solution and a mutant
    probe in 5.7.16.
15. **Interview (10) and quiz (9)** (250). Interview topics: (1) repository against DAO and
    active record; (2) port and adapter; (3) why the contract suite; (4) unit of work against a
    database transaction; (5) what transaction manager through ALS gives and where it breaks; (6)
    an ORM against a hand mapper; (7) mapping a constraint error; (8) tenant isolation in an adapter
    against in a wrapper; (9) a fake against a mock; (10) what a transaction held across awaits
    does. Quiz (9) runs as one program: a bound `undefined`; the null-prototype `deepStrictEqual`;
    `:memory:` twice; the exact-fill `more`; the contract against the leaky cache; the position gap;
    `errcode & 0xff`; the unit after the answer; the number of `orders placed` rows after a failed
    batch.
16. **Summary, cheat sheet, further reading and Answer Key** (1,400; hard stop 1,450). Built by
    `examples/5.7/build-key.mjs` from saved files only: nine quiz answers over the saved
    `quiz-output.txt`, six solutions, ten interview notes (100 or more words by the D44 count)
    with an evidence block, summary, 15-line cheat sheet, checklist, obligations paid, further
    reading (docs pages "recalled, verify" unless fetched in the writing session; pages tried
    and their status recorded: the Node `sqlite.md` page is fetchable).

### Teaching-step coverage (steps 8 and 9 per core section)

| Section | 8 Trade-offs (against what) | 9 Performance, security, testing |
| --- | --- | --- |
| 5.7.2 | owned port against ORM-owned repository | the port is where the tenant rule lives |
| 5.7.3 | factory function against `@Injectable()` class | close the handle; global module is a choice |
| 5.7.4 | file against SQL | not crash-atomic; no path from input |
| 5.7.5 | node:sqlite against better-sqlite3 and async drivers | bound values only; synchronous call blocks the loop |
| 5.7.6 | contract against per-adapter against property tests | what a contract cannot say |
| 5.7.7 | data mapper against active record | the mapper alone knows column names |
| 5.7.8 | write set against `BEGIN` across awaits | unit outside timeout; no race protection |
| 5.7.9 | map at the adapter against at the filter | fixed message; cause logged, not sent |
| 5.7.10 | ORM against query builder against hand mapper | pooling, N+1, migrations: 6.9 |

## Terms

**Owned by this chapter** (Part plan section 3.1; each is added to course/glossary.md by the
section named, sorted; "(Nest sense)" where an earlier Part owns the general idea):

| Term | Section |
| --- | --- |
| repository (port and adapter), port, adapter, persistence port, hexagonal architecture | 5.7.2 |
| custom repository provider, adapter token | 5.7.3 |
| `node:sqlite`, `DatabaseSync`, `StatementSync`, bound parameter (SQL sense), STRICT table | 5.7.5 |
| contract suite for adapters, fake adapter (use of "fake", 3.7.13) | 5.7.6 |
| data mapper, mapping rows to domain | 5.7.7 |
| unit of work (application sense), transaction boundary, rollback (application sense), `afterCommit`, current unit | 5.7.8 |
| error mapping (driver sense) | 5.7.9 |
| ORM integration (Nest sense) | 5.7.10 |

**Used from earlier chapters and not redefined** (cross-reference on first use): data access layer
(3.6.7), fake (3.7.13), atomic write (4.5.5), cursor (4.3), `AsyncLocalStorage` (4.6.7), mapper
and "DTO versus entity versus domain object" (5.4.6), `AppError` (5.2.5), repository (layer sense,
5.2.6), custom provider, dynamic module, `forRoot`, global module (5.3.5 to 5.3.7), interceptor
(5.5.5), `APP_INTERCEPTOR` (5.5.10), `TenantContext`, the empty box (5.6.7), key prefix partition,
isolation test, colliding tenants, vacuous pass (5.6.9, 5.6.10), mutant (4.2.15). **Not used
before it is taught**: "SQL injection" is **named with a cross-reference if the book defines it
earlier, else described in one sentence**; "ACID", "isolation level", "pool" are **named for
Chapter 6.6 and 6.9 and not explained**.

## Obligations (forward references to Chapter 5.7 in closed chapters)

From `grep -rnE "Chapters? 5\.7|Sections? 5\.7\." book/` (the 5.7.01 writer re-runs it; closed
files are **not edited**).

| # | Where | What it promises | Paid in |
| --- | --- | --- | --- |
| O1 | 5.2.6 line 56 ("repository (layer sense) ... Chapter 5.7 turns it into a port") | the repository as a port | 5.7.2, Lab A |
| O2 | 5.2.6 line 402 ("Hexagonal vocabulary is Chapter 5.7's") | the vocabulary | 5.7.2 |
| O3 | 5.6.10 lines 193 to 194 and 5.6.16 line 562 ("an adapter moves the same checks"; "a cache, a log line or a queue message ... Chapters 5.7 and 6.8 return") | the checks in the adapter; the shared-cache leak | 5.7.6 (the P11 run), Lab A |
| O4 | 5.6.11 line 1744 ("The prefix is not storage isolation (Chapter 5.7)") | a partition inside the adapter, with a port | 5.7.4, Lab A |
| O5 | Part plan sections 3, 4 and 6 row 5.7 | the lab | Labs A and B |

## Lab

Part plan section 6 row 5.7 is followed, with the deviations below. State before the chapter
(HEAD `cbe29a5`, 2026-12-30): `acme-orders/api-nest/` has `CoreModule` over `ConfigModule`,
`StoreModule.forRoot` (borrowed or owned `OrderStore`, `EXPORT_LINES`), `TenantModule` (box,
`TenantContext`, `TenantGuard`, `TenantSettings`), `TenantOrders` (the prefix wrapper),
`OrdersModule`, `HealthModule`, `PipelineModule` (`BearerGuard`, `TenantGuard`, `Logging`,
`Timeout`, `ContractPipe`, `AppExceptionFilter`), `AppModule.register`, `createNestHost` and
`serve-nest.mts`: **`test:nest` 125 passed, 0 skipped**. Every count below is a target, not a
result: the writers write every file afresh (the prototype's `*.mts.txt` is a **lead**), wrap
lines to 90 characters, run, and **report the real count** (a count that cannot be reached is
reported, not padded). Target **+54 passing tests net** (D275): `test:nest` becomes **179
passing, 0 skipped**; `npm test` is the two summaries, the unchanged **669** and `test:nest`'s
**179**; `node --test server/test/` stays **287** and `node --test api-express/test/` **76**; the
shared suite file `api-contract/` is **unchanged**. `src/`, `web/`, `web-next/`, `server/src` and
`api-express/src` do not change. **The Part plan's "about +34 (about 781)" is exceeded by 20**:
the Part plan counted before the contract suite became 9 cases times 3 adapters (27 tests) and
before the 5.6 lab made every adapter tenant-aware; a writer who must cut starts with the
per-adapter HTTP loop in `data-module.test.mts` (3) and merges the three `orders-batch` HTTP
checks into one (the count then falls to 175; reported, not padded).

Prototype arithmetic (P9): 125 existing, **minus 3** (the direct `TenantOrders` tests of
`tenant-isolation.test.mts`, gone with the class), **plus 2** (`orders-service.test.mts`: a cursor
refused when its id is not the ref at its position; a failing unit logs nothing), **plus 55
new** = **179**: `order-repository.contract` 27 (9 cases times 3 adapters), `sqlite-adapter` 5,
`transaction` 7, `transactional` 3, `data-module` 6, `orders-batch` 7 (27+5+7+3+6+7 = 55;
55+2-3 = +54 net).

### Lab A (5.7.11) creates or changes

- `api-nest/src/tokens.mts` (changed) — `ORDER_REPOSITORY` and `ORDER_ADAPTER` symbols.
- `api-nest/src/data/order-repository.mts` (new) — the port `OrderRepository` (`get`, `put`,
  `putAll`, `list`, `exportLines`), `TenantSource`; **imports `Positioned` and `RepoPage` from
  `api-express/src/orders/repository.mts`** (types only, re-exported).
- `api-nest/src/data/order-lines.mts` (new) — `validated`, `line`: the order rules shared by the
  file and memory adapters (a refused order is `INVALID_INPUT`).
- `api-nest/src/data/memory-adapter.mts` (new) — `createMemoryAdapter({ tenant })`: a `Map` per
  tenant, positions from a counter, export built from the map; fail closed when `tenant()`
  throws.
- `api-nest/src/data/file-adapter.mts` (new) — `createFileAdapter({ store, lines, tenant })`:
  prefix `<tenant>:<ref>`, `storeRepository` for `list`, lazy `readline` for `exportLines`,
  **validate every order, then `store.put` one by one** for `putAll` (named: not crash-atomic).
- `api-nest/src/data/sqlite-adapter.mts` (new) — `createSqliteAdapter({ db, tenant })`: the
  two STRICT tables from `order-rows.mts`, the upsert with `RETURNING seq`, a paged `list` with
  `limit + 1` for `more`, all values bound, `write` = `BEGIN`, statements, `COMMIT`, `ROLLBACK` on
  failure, all in one synchronous function; errors through `guarded`.
- `api-nest/src/data/order-rows.mts` (new) — `SCHEMA`, `toHead`, `toLineRows`, `toOrder` (the data
  mapper; `{ ...row }` for the null-prototype rows).
- `api-nest/src/data/sqlite-errors.mts` (new) — `toDataError` and `guarded`: `errcode & 0xff ===
  19` is `AppError("INVALID_INPUT", "the order breaks a storage rule", { cause })`; any other
  driver failure `AppError("SAVE_FAILED", "the order store failed", { cause })` (5xx never carries
  the message, 5.2.5).
- `api-nest/src/data/data.module.mts` (new) — `DataModule.register({ adapter, filename? })`
  (global; imports `TenantModule`; one provider branch per adapter; `SQLITE_DB`; `SqliteCloser`
  closes the handle on destroy; provides `ORDER_REPOSITORY`; exports `ORDER_REPOSITORY` and
  `TransactionManager`).
- `api-nest/src/orders/{orders.service,orders.module}.mts` (changed) — the service takes
  `(LOGGER, ORDER_REPOSITORY, TransactionManager)`; `find` is asynchronous; the cursor-consistency
  check is **restated over the asynchronous port**; `placeMany` runs in a unit (Lab B) and logs
  "orders placed" **after** the commit; the module imports nothing from `StoreModule`.
- `api-nest/src/app.module.mts` (changed) — `AppModule.register` gains `adapter` (default
  `"file"`) and `sqliteFile`; **`StoreModule` is imported only for `"file"`**; the body parser
  mounts for `orders/batch` as well (Lab B). `createNestHost` and `serve-nest.mts` are unchanged.
- `api-nest/src/tenant/tenant-orders.mts` (**deleted**) — replaced by the adapters; its direct
  tests leave `tenant-isolation.test.mts` (five HTTP tests stay).
- **Tests changed** (helpers and six test files, **46 failures and 10 files that do not load
  before the edits**, P8): `pipeline-helpers.mts` and `tenant-helpers.mts` (build `PipelineModule`
  with `DataModule.register({ adapter: "memory" })`: the interceptor of Lab B needs
  `TransactionManager`), `orders-controller.test.mts`, `orders-service.test.mts` (async `find`; two
  new tests), `app-module.test.mts` (paramtypes `[Object, Object, TransactionManager]`; the
  structural `self:paramtypes` guard of 5.6.10 is **dropped** because factory providers have none:
  recorded), `tenant-isolation.test.mts`, `config-module.test.mts`, `pipeline-order.test.mts`.
- **New tests**: `data-helpers.mts`; `order-repository.suite.mts` (`describeOrderRepository`)
  and `order-repository.contract.test.mts` (27); `sqlite-adapter.test.mts` (5: a 65-character
  `ref` refused by the table, the bound hostile tenant, an unknown driver failure is
  `SAVE_FAILED`, the table rules, a closed handle); `data-module.test.mts` (6: three adapters
  over HTTP, sqlite closes on `app.close`, `overrideProvider(ORDER_ADAPTER)`, the file adapter
  without `StoreModule` fails naming `ORDER_STORE`).

### Lab B (5.7.12) creates or changes

- `api-nest/src/data/transaction.mts` (new) — `Unit` (`writes` map, `afterCommit` list, `open`),
  `UnitEndedError`, `CurrentUnit` (ALS holder), `UnitRepository` (the decorator over the adapter:
  inside a unit buffers writes, reads own writes first, `list` and export read committed data;
  a write into an ended unit throws `UnitEndedError`), `TransactionManager.run(work)`,
  `afterCommit(callback)`.
- `api-nest/src/data/transactional.mts` (new) — `@Transactional()` (`SetMetadata`) and
  `TransactionInterceptor` (`Reflector`; `from(manager.run(() => lastValueFrom(next.handle())))`).
- `api-nest/src/orders/orders.controller.mts` and `orders.dto.mts` (changed) — **`POST
  /orders/batch`** (`@Transactional()`, `batchBody = z.object({ orders: z.array(orderBody).min(1)
  .max(100) })`, answers `201 { stored: n }`), `@All("batch")` answering 405 with `Allow: POST`.
  **Nest only**: the Express app and the shared suite do not have this route (D268).
- `api-nest/src/pipeline/pipeline.module.mts` (changed) — the interceptors become
  `[Logging, Transaction, Timeout]`: the unit is **outside** the timeout (D269); the order is
  pinned by a test.
- **New tests**: `transaction.test.mts` (7: commit, drop on failure, nested `run` joins, a write
  into an ended unit throws, concurrent units, read-own-writes, `afterCommit` after the commit and
  never after a failure); `transactional.test.mts` (3: over HTTP, with gates); `orders-batch.test.mts`
  (7: three adapters store three, the invalid third stores none, a 65-character ref in the third
  stores none and logs nothing, a body of zero or 101 orders is 400, **through `AppModule.register`**
  with `adapter: "memory"` no data directory is created, 405).
- `examples/5.7/probe-lab-mutants.sh` (new) — the mutation probe (below).
- Lab B ends with the **suite counts and the survivor table**; no test asserts a duration.

### Deviations from the Part plan (recorded in decisions.md)

1. **The port is asynchronous and the 5.2 `OrderRepository` is not reused (D263)**: only its
   `RepoPage` and `Positioned` types.
2. **`TransactionManager` stores a write set; it does not hold a database `BEGIN` across the
   handler (D266)**: the Part plan's "rollback on error" becomes "the write set is dropped".
3. **A new Nest-only route `POST /orders/batch` carries the transactional demonstration (D268)**:
   the shared suite and the Express app are unchanged.
4. **Target +54 net, not +34 (D275).**
5. **The 5.6 `TenantOrders` is deleted (D271)** and one 5.6.10 structural test is dropped.
6. **The Part plan's "adapter `file-adapter.mts`" is a plain function, not a class (D265).**
7. **Prisma and Drizzle are "recalled, verify" and the Prisma pairing is corrected (D281).**
8. **The chapter-state list is long (below)** because the lab changes eleven files that closed
   chapters print.

### Chapter-state copies (written by the Lab A writer **before** the first lab change)

`check-blocks.mjs` fails when a closed chapter prints a live file that changed. The Lab A writer
saves, under `examples/5.7/chapter-state/before-lab-a-*`, the pre-change copy of each file below.
**5.6 and earlier are closed: `closedAt` (D262) and the chapter-state folders handle them.**
Printers from `grep -rln "acme-orders/<path>" book/` on 2026-12-30 (the writer **re-verifies each**):

| File | Printed by |
| --- | --- |
| `api-nest/src/tokens.mts` | 5.3.11, 5.4.12, 5.5.11, 5.5.12 |
| `api-nest/src/app.module.mts` | 5.3.11, 5.3.12, 5.4.12, 5.5.11, 5.5.12 |
| `api-nest/src/orders/orders.service.mts` | 5.3.11, 5.4.11, 5.4.12, 5.6.11 |
| `api-nest/src/orders/orders.module.mts` | 5.3.11, 5.3.12, 5.4.11, 5.6.11 |
| `api-nest/src/orders/orders.controller.mts` | 5.4.11, 5.4.12, 5.5.11, 5.5.12 |
| `api-nest/src/orders/orders.dto.mts` | 5.4.11 |
| `api-nest/src/pipeline/pipeline.module.mts` | 5.5.11, 5.6.11 |
| `api-nest/src/tenant/tenant-orders.mts` (deleted: a section that prints it prints the saved state) | 5.6.11 |
| `api-nest/test/app-module.test.mts` | 5.3.11, 5.3.12, 5.4.11, 5.4.12, 5.6.11 |
| `api-nest/test/config-module.test.mts` | 5.6.11 |
| `api-nest/test/orders-controller.test.mts` | 5.4.11, 5.5.11, 5.6.11 |
| `api-nest/test/orders-service.test.mts` | 5.3.11, 5.3.12, 5.4.11, 5.6.11 |
| `api-nest/test/pipeline-helpers.mts` | 5.5.11, 5.6.11 |
| `api-nest/test/pipeline-order.test.mts` | 5.5.12 |
| `api-nest/test/tenant-helpers.mts` | 5.6.11 |
| `api-nest/test/tenant-isolation.test.mts` | 5.6.11 |

## Mutant-probe plans

The 4.10, 4.11, 5.1 to 5.6 lessons are binding: mutants generated by operator class from the
source, every candidate run or listed as skipped with a reason, every survivor listed with file,
line, operator and a one-line reason, **no "equivalent" label without a run that shows identical
behaviour on a stated input set (otherwise "not covered by an input" with the input named)**, no
"expected few" before the run, each mutant runs only its module's test files serially under
`timeout`, a hang is counted separately, scripts run twice in a scratch copy with identical
verdicts, end with the `git diff` check and a leftover listing; **a script that reads the live
tree says so in its header** or reads a chapter-state copy. "Mutant" is cross-referenced to
4.2.15. **Plan: about 60 mutants across the two labs (45 to 80) and about 30 for the exercises.**
The generator is copied from `examples/5.6/mutate.mjs` with another file list (D136, reused).

- **Lab A + B** (`examples/5.7/probe-lab-mutants.sh`, about **60**): `memory-adapter.mts`,
  `file-adapter.mts` and `sqlite-adapter.mts` (the tenant condition dropped from each of `get`,
  `put`, `list`, `export`; `WHERE tenant = ?` removed; the separator dropped; the upsert's
  `DO UPDATE` replaced by `DO NOTHING`; `limit + 1` changed to `limit`; `more` comparison
  changed; `ORDER BY seq` removed; the `ROLLBACK` removed; `BEGIN` removed: **each must die**),
  `order-rows.mts` (the line order, a column rename, `unit_price` coerced), `sqlite-errors.mts`
  (the 19 mask changed; the fixed message replaced by `error.message`; `cause` dropped),
  `transaction.mts` (the commit moved before the work; `open = false` removed; the nested-`run`
  check removed; the ended-unit error removed; `afterCommit` run at once; the write map keyed
  differently), `transactional.mts` (the metadata check forced true or false),
  `pipeline.module.mts` (Transaction moved after Timeout), `orders.service.mts` (the cursor check
  removed; the `afterCommit` wrapper removed), `orders.dto.mts` (`min(1)` and `max(100)` changed),
  `data.module.mts` (the sqlite close removed; the adapter branch swapped).
- **Forecast from the prototype (P12, a hand-written set of 47; not a claim for the lab)**:
  **run 1 (44): 41 killed, 3 survived** (the update's position not asserted, `more: rows.length
  >= limit` with no exact-fill case, `ORDER BY seq` removed with an alphabetical insertion); each
  survivor was a test that passed through a default, as in 5.6; **after five tests were
  sharpened, 47 of 47 were killed in runs 2 and 3**. **Forecast survivor classes**: log
  wording, the 100-order cap constant, the empty-batch bound (`min(0)`: the lab now has a test), the
  order of `afterCommit` callbacks among themselves.
- **Exercises** (`probe-exercise-mutants.sh`, about **30**): the six solutions mutated; target
  **at least 85% killed, the real figure reported** (5.5: 96%); survivors listed.
- Every script runs in a copy and ends with `git diff --stat` empty and a leftover listing
  (`pgrep` empty, no `dist` left in the live tree).

## Notes for section writers

Lessons from reviews/chapter-4.1.md to 4.11.md and reviews/chapter-5.1.md to 5.6.md apply, plus:

- **Re-run before you print.** The probe outputs are leads: run each example into
  `examples/5.7/`, print what the run printed, and if a fact does not reproduce record the run and
  say so in decisions.md. A claim the plan does not list in "Verified facts" is probed first, and
  the claim follows the run. **Leads not probed**: `node:sqlite`'s `backup`, `Session`,
  `createTagStore` and user-defined functions (named at most in one sentence, "recalled, verify");
  `DatabaseSync` option `timeout` beyond the one run of `0`; WAL mode.
- **State a cause as fact only when a saved run or a quoted source line shows it.** The
  interleave loss, the `Location`-before-commit failure, the sequence gap and the late-write
  `UnitEndedError` are **run results**: write "the run shows".
- **Land at 90 to 95% of target** and count with `node scripts/word-count.mjs` before you commit;
  a section over its ceiling is cut, not shipped.
- **Lab prints stay reproducible.** A lab section prints the **chapter-state copy** of any file a
  later section changes; **never leave a closed section printing a changed live file**.
  `check-blocks.mjs` enforces it; run it with `node examples/5.7/check-blocks.mjs`.
- **Every claim in the mutation section is backed by a saved run** (script, output, survivors
  table). The label "equivalent" appears only with a run.
- **SQL stays small.** Print only the statements the adapter runs; each is followed by "SQL is
  Chapter 6.2"; no index, join or isolation discussion. Do **not** import `better-sqlite3`,
  `typeorm`, `mongoose`, `prisma` or `drizzle-orm`: **none is installed** (D273); a section that
  needs one shows a short excerpt marked "not run" and the book says what it would show.
- **`DatabaseSync` in code.** `@types/node` 26.6.6 declares `DatabaseSync` and `StatementSync` only
  (P5): import those. The prose says `Database` is the new name and `DatabaseSync` the deprecated
  alias, in the `::: version` box only.
- **Rows are null-prototype objects (P1)**: every example that compares a row spreads it first;
  the first failing `deepStrictEqual` is printed once (5.7.7).
- **Secrets.** Stub tokens (`tok-ana`, `tok-bo`, `tok-gus`) are fixtures, never credentials. No
  example reads a secret; the sqlite file, if any, is in `os.tmpdir()` and removed.
- **Measurements.** No timing claim about SQL against files is made: the plan did not measure one
  (the Step 1 of 5.7.5 is a scenario, not a number). If a writer measures, the book states the order
  and "grows with the file", never a duration (D221).
- **Port 0 everywhere; stop only what you started, by pid.** Remove `examples/dist` after type
  checks.
- **No raw `process.env` reads in the lab.** The adapter name and the sqlite filename come from
  `AppModule.register` options; `serve-nest.mts` is unchanged (D283).

## Facts to re-run (leads, not facts)

1. P1, P3: node:sqlite behaviours of 5.7.5, 5.7.7, 5.7.9 (the null prototype, the `undefined`
   binding, `errcode` numbers: they depend on SQLite 3.54.1 and Node 26.14.0).
2. P2: the interleave run and the sequence gap (5.7.5, 5.7.8).
3. P5: the `Database` type error (changes the day `@types/node` adds it: the box must say "as of
   26.6.6").
4. P6: the registry rows (peers move; re-run `06-orm-registry.sh`).
5. P10 and P11: the `Location`-before-commit failure and the leaky cache (Nest 12.8.0).
6. P12: the forecast; the real mutation run is Lab B's.

## Risks

- **Word budget.** Target 6,160 (D264); expected draft 5,700 to 5,970 and a fix pass of 200 to
  1,100 leave about 0 to 800 words under the 7,000 cap in the bad case. Mitigation: the key's hard
  stop, the trim order above. **Needs the author if the draft lands above 6,300.**
- **Nine concepts, nine sections, little room.** The unit-of-work section carries five terms in
  400 words, the sqlite section a driver, a table and a statement in 390. Mitigation: the trim
  order; the labs carry the code, the sections the runs.
- **The lab touches 16 files that closed chapters print.** Without chapter-state copies
  `check-blocks.mjs` fails (the `closedAt` guard of D262 is set by this plan's commit).
  Mitigation: Lab A's first step saves them.
- **56 of the 125 existing tests do not pass until eight files change (P8).** The silent failure
  is a test that runs outside a tenant (`TenantNotResolvedError` at the adapter). The Lab A writer
  changes them **before** the first green summary and reports the diff. A count that is not 179
  is reported.
- **A release-candidate driver in a lab.** The Node page may change the API; mitigation: the port,
  one `::: version` box, no flag; **a failure to import `node:sqlite` fails only the sqlite
  adapter's tests** (the suite file imports it lazily: the writer keeps that shape).
- **`DatabaseSync`/`Database` flip.** When `@types/node` adds `Database`, the P5 probe stops
  failing. The box says "as of `@types/node` 26.6.6".
- **The write-set unit is not a database transaction.** A reader who expects isolation or
  read-your-own-writes across requests is told in 5.7.8 and the interview notes (6.6 owns the
  rest). The honest limit is part of the section, not a footnote.
- **The prefix still relies on the tenant grammar.** A writer who loosens the id regex (a colon
  is allowed) reintroduces the collision; the contract's `t-a`/`t-ab` and separator-in-`ref`
  cases are there for it.
- **The file adapter's `putAll` is not crash-atomic.** 5.7.4 says so; the contract asserts only
  "invalid order stores none", which the file adapter meets by validating first.
- **Hidden coupling to Express.** The port imports two types from `api-express`; Express is
  closed and unchanged (D263). A later cleanup could move them to a shared file; not done here.

## Decisions taken in this plan (also in course/decisions.md)

- **D263** The port `OrderRepository` is **asynchronous** (`get`, `put`, `putAll`, `list`,
  `exportLines`), not the 5.2 interface (a synchronous `get`); only `RepoPage` and `Positioned`
  are reused (types); `OrdersService` is rewritten over it and **restates the cursor-consistency
  check**; `api-express` is closed and unchanged.
- **D264** 16 files, **nine** core sections, 6,160 planned prose words (non-key 4,760 expected at
  90 to 95%; key 1,400 with a hard stop at 1,450; about 650 left for the fix pass), under the
  Part plan's 6,200 and the 7,000 cap.
- **D265** Adapters are **plain factory functions** returning an object (`createMemoryAdapter`,
  `createFileAdapter`, `createSqliteAdapter`), each taking `tenant: () => string`; tokens are
  `ORDER_ADAPTER` (the raw adapter) and `ORDER_REPOSITORY` (the unit decorator over it).
- **D266** The unit of work is a **write set** stored by one all-or-none `putAll` at the end of
  `TransactionManager.run`; rollback is dropping the set; **no database `BEGIN` is held across
  awaits** (P2 shows the loss); the database transaction lives inside the sqlite adapter's `putAll`;
  an application unit is not an isolation level (6.6).
- **D267** Side effects of a write go through `TransactionManager.afterCommit` (run after the
  commit, dropped on failure, at once outside a unit); the reliable form is an outbox (5.8
  names it).
- **D268** `POST /orders` stays non-transactional (P10: the `Location` header precedes the
  commit); a new **Nest-only** route `POST /orders/batch` (`{ orders: [...] }`, 1 to 100, `201 {
  stored }`) carries `@Transactional()`; `AppModule` mounts the JSON body parser for it.
- **D269** `TransactionInterceptor` is bound in `PipelineModule` as `[Logging, Transaction,
  Timeout]`, **outside** the timeout, so a handler that outlives its 503 writes into an ended unit
  and gets `UnitEndedError`; every module that builds `PipelineModule` imports
  `DataModule.register(...)`.
- **D270** The file adapter validates every order of a batch and then appends one by one; **not
  crash-atomic**, stated in 5.7.4.
- **D271** The 5.6 `TenantOrders` is **deleted**; tenant scoping lives in every adapter; the
  direct-wrapper tests and the structural `self:paramtypes` guard of 5.6.10 are dropped (factory
  providers have no `self:paramtypes`); the five HTTP isolation tests stay.
- **D272** The lab imports **`DatabaseSync`** (the type name `@types/node` 26.6.6 declares) with a
  `::: version` box naming `Database` (the Node 26.14.0 page's name) and DEP0210; the page's
  stability is **1.2 release candidate**, so `node:sqlite` is used with no flag.
- **D273** ORM integrations are **named and compared in prose**: nothing is installed and nothing
  is run; Prisma's Nest service pattern and Drizzle in Nest are "recalled, verify" (their sites
  were unreachable); `@nestjs/typeorm` 12.0.4 and `@nestjs/mongoose` 12.0.3 facts come from the
  registry and the tarballs.
- **D274** SQL is limited to what the adapter prints (two STRICT tables, an upsert, a paged
  select, `BEGIN`/`COMMIT`/`ROLLBACK`), each with "SQL is Chapter 6.2"; tables are created at
  start with `CREATE TABLE IF NOT EXISTS`; no migration tool.
- **D275** Target **+54 tests net** (`test:nest` 125 to 179, 0 skipped), exceeding the Part plan's
  +34; the shared suite file is unchanged; the contract suite is 9 cases times 3 adapters.
- **D276** `describeOrderRepository(name, make)` is the one contract suite; it asserts
  **increasing, not consecutive** positions (P2), an exact-fill page with `more: false`, colliding
  tenants, a `ref` containing the separator, non-empty lists, fail-closed outside a tenant and
  all-or-none `putAll`; storage-specific rules (the 64-character `ref`) are the adapter's own tests.
- **D277** The leaky-cache run (P11) is the chapter's answer to "a shared cache leaks across
  tenants" (5.6.10): a decorator keyed by `ref` fails 2 of 9 contract cases.
- **D278** The sqlite adapter maps a constraint failure (`errcode & 0xff === 19`) to
  `INVALID_INPUT` with the fixed message "the order breaks a storage rule" and any other driver
  failure to `SAVE_FAILED` (no message); `cause` is kept for the log only.
- **D279** Mutation plan: about 60 lab mutants and about 30 exercise mutants; P12's forecast (41
  of 44 killed, then 47 of 47 after five tests were sharpened) is a forecast only.
- **D280** The probe scripts (`run-probes.sh`, `lab-prototype/{apply-and-run,mutants,
  variant-transactional-create,variant-leaky-cache}.sh`) are saved with their outputs under
  `examples/5.7/plan-probes/`; the mutation script is run separately (about ten minutes).
- **D281** `course/versions.md` is corrected by this plan: `node:sqlite` (Stability 1.2 release
  candidate, `Database` as the name, `DatabaseSync` the alias still typed) and the "Named, not
  installed" row (`@nestjs/mongoose` 12.0.3, `mongoose` 9.14.2 added; **`prisma` 7.10.1 with
  `@prisma/client` 7.10.1**, the Part plan's 8.0.1 pairing does not exist). **No dependency is
  added** to the root or to `acme-orders`.
- **D282** `AppModule.register` gains `adapter` (`"file"` default, `"memory"`, `"sqlite"`) and
  `sqliteFile`; `StoreModule` is imported only for `"file"`; `createNestHost` and `serve-nest.mts`
  keep the file adapter (the host does not read an adapter from the environment in this chapter).
- **D283** The plan commit sets **`closedAt = "cbe29a5"`** in `examples/5.6/check-blocks.mjs` (the
  D262 rule: the first Chapter 5.7 commit does it) and changes **no other file outside `course/`
  and `examples/5.7/`**; the 5.7.01 writer scaffolds `examples/5.7/` builders and registers the
  folder in `examples/tsconfig*.json` and `scripts/typecheck-examples.mjs` (reused procedure of
  5.6.1 and 5.6.2).

## Consequences

- **5.8** a job message **carries the tenant id** (ALS does not cross a queue) and the worker
  re-enters `TenantContext.run` and calls `manager.run(...)` for its own unit; the reliable "after
  commit" is an **outbox**, which `afterCommit` here deliberately is not; the leak through a shared
  cache is named again in the job context.
- **5.9** an RPC envelope carries `requestId` and `tenantId`; a unit does not cross a process.
- **5.10** `serve-nest.mts` stays the one place `process.env` is read; the production host decides
  the adapter (D282); `Logger`, `helmet` and CORS arrive there.
- **6.2** teaches the SQL the adapter only printed; **6.6** replaces the write set by a real
  transaction with an isolation level and says what the application unit cannot do; **6.8**
  compares row, schema and database isolation (the adapter's `tenant` column is the row-level
  form); **6.9** takes the ORM integrations of 5.7.10 from names to runs.
- **Part 07** (MongoDB) adds a fourth adapter that the contract suite must accept.
