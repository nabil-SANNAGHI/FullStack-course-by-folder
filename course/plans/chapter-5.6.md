# Chapter 5.6 — Configuration, Request Context & Multi-Tenancy in NestJS

Status: approved (automatic, 2026-12-30)

Part: 05 (sixth chapter). Binding: course/plans/part-05.md (term ownership section 3,
allowed-before-taught section 4, lab arc section 6, decisions D1-D17), the Chapter 5.1 to 5.5
outcomes (course/plans/chapter-5.1.md to chapter-5.5.md, reviews/chapter-5.1.md to
chapter-5.5.md, D18-D211) and course/plans/section-brief-part-05.md. Written 2026-12-30 on
Node.js 26.14.0 against the tree at the end of Chapter 5.5 (`cd acme-orders && npm test` 669
then `npm run test:nest` **100 passed, 0 skipped**, `node --test server/test/` 287, `node --test
api-express/test/` 76: the baseline of the 5.5 review; the prototype below ran the Nest, server
and Express contract suites on a **copy**, and `acme-orders/` was not touched by this planning
pass). Standing author delegation: approved automatically; every open decision took the
planner's recommendation and is logged in course/decisions.md as D212 to D229.

Prerequisites (cross-referenced, never re-taught): 3.8.8 to 3.8.10 (the session stub, the proxy
is not the authorisation boundary, tenant and tenant resolution, multi-tenancy), 3.11.4 and
3.11.5 (environment variables, fail fast), 4.6.7 (`AsyncLocalStorage`), 4.8.2 and 4.8.3
(configuration layering, the validated schema `loadConfig`, `ConfigError`), 4.8.10 (exit code
2), 5.3.5 to 5.3.8 (custom providers, modules, dynamic modules, injection scopes and scope
bubbling), 5.3.10 (the testing module), 5.4.10 (the serializer interceptor), 5.5.2 to 5.5.10
(the pipeline, middleware, guards, interceptors, filters, `APP_*` binding), 5.5.12 (the
`requestContext()` ALS middleware), the stub tokens `tok-ana` and `tok-bo` (5.5.11). Forward (one
plain sentence each, "Chapter"): 5.7 (the repository port replaces the prefix wrapper; a
transaction manager through ALS), 5.8 (a job must carry the tenant, because ALS does not cross a
queue), 5.9 (ALS does not cross a process), 5.10 (`Logger`, the production host), 6.8 (data
isolation strategies: row, schema, database), Part 08 (real authentication; the principal here
is a stub).

## Scope

One idea carries the chapter: **in a Nest app, "who is this request for" and "which setting
applies" are values that must be read from one place that the framework fills once; configuration
is filled once at boot and fails the start when it is wrong, the request context is filled once
per request before any code needs it, and a tenant's data is kept apart by a rule that is
tested at the boundary, not by good intentions in every handler**. The order follows what the
reader needs at each step. **First configuration** (three sections): `@nestjs/config` as a
dynamic module (`ConfigModule.forRoot`, `ConfigService`, `isGlobal`, `validate`, fail-fast),
configuration as a **typed provider** (`registerAs`, `ConfigType`), and **layering** (`.env`
files against the real environment, `expandVariables`, and the hazard that validated values are
written into `process.env`). **Then the request context** (two sections): the options
(`Scope.REQUEST`, `AsyncLocalStorage`, `nestjs-cls` named), **`Scope.REQUEST` measured** (what it
rebuilds, what it breaks at boot, what it costs) and **ALS in Nest** (an empty box made by a
middleware and filled by a guard: why that shape reaches the filter). **Then the tenant** (three
sections): resolving it (guard against middleware, the header that lies), a tenant-aware
provider with per-tenant configuration, and **isolation tests and what they cannot prove**.
It ends in two labs on `acme-orders/api-nest/`: **Lab A** replaces the plain `CONFIG` provider by
`ConfigModule` and adds the tenant layer (context, guard, tenant-aware orders, per-tenant
timeout, isolation tests); **Lab B** builds the `Scope.REQUEST` variant as a fixture, measures it
against ALS with `server/bin/load.mts` and runs the mutation probe of the isolation tests.

The chapter pays the carry-overs of 5.3 to 5.5: `ConfigModule` ("the lab's `CONFIG` stays a plain
provider next to `@nestjs/config`", 5.3 plan; "`ConfigModule` provides `HANDLER_TIMEOUT_MS`",
5.5 plan), the request-scoped cost that 5.3.8 only defined, the "5.6 compares the options" of
5.5.12, the `tenantId` of the stub principal that nothing used, and the `"unknown"` tenant in the
filter's log line.

**Out of scope, named with the owning chapter**: the repository port, adapters and transactions
(5.7: the lab's tenant partition is a **wrapper over the borrowed `OrderStore`**, D216); real
authentication and sessions (Part 08: stub tokens only, D5); data isolation strategies compared
(6.8: row, schema, database); secret managers and rotation (Part 10 and the deployment
chapters: the chapter handles **no secret**, `process.env` is read only through the host's
`env` argument); `ConfigurableModuleBuilder` (5.3.7 owns it); `@nestjs/config`'s `forFeature`
and `ConfigService.getOrThrow` are used, the `cache` option and `ConfigModule.forRoot`'s
`envFilePath` arrays are named in one sentence; `nestjs-cls` is named and run only in a probe
(D222); a database per tenant.

## Sources and what could not be fetched

`docs.nestjs.com` is unreachable through the proxy (Part plan section 5), so **no Nest guide
page was read**. Every fact below comes from (1) a run on the pinned versions
(`examples/5.6/plan-probes/`, table "Verified facts"), (2) the packages' own files read in a
temporary folder (`@nestjs/config` typings and `dist`, `@nestjs/core` scope handling, `nestjs-cls`
`cjs/lib/cls-service.globals.js`) and (3) the registry (`npm view`). A statement that would
need a guide page is written "recalled, verify at `https://docs.nestjs.com/<page>`" and names the
page: `/techniques/configuration`, `/fundamentals/injection-scopes`,
`/recipes/async-local-storage`, `/faq/request-lifecycle`. `nestjs-cls`'s own documentation
(`https://papooch.github.io/nestjs-cls/`) is "recalled, verify"; only its installed behaviour was
run. Nest's own error text is real output.

## Versions

Rows of course/versions.md the chapter's `::: version` boxes use: Node.js 26.14.0, TypeScript
6.0.3, `@types/node` 26.6.6, `@types/express` 5.0.6, Express 5.3.0, Zod 4.6.7, NestJS 12.8.0,
`reflect-metadata` 0.2.2, RxJS 7.8.2, **`@nestjs/config` 12.1.2** (row updated by this plan: peers
`@nestjs/common ^11 || ^12`, `rxjs ^7.1.0`; dependencies `dotenv` 18.0.10, `dotenv-expand`
13.0.0, `es-toolkit` 1.53.2, `@standard-schema/spec` 1.1.0; npm `modified` 2026-12-22) and
**`nestjs-cls` 7.1.0** (named; peers `@nestjs/core >=10 <13`, `rxjs >=7`). The probe install
printed `v26.14.0 tsc 6.0.3 nest 12.8.0 config 12.1.2 nestjs-cls 7.1.0 rxjs 7.8.2 express 5.3.0
zod 4.6.7` (`00-versions-output.txt`).

**Dependency change (D215).** This plan ran `npm install --save-exact --save-dev
@nestjs/config@12.1.2` in the **repository root** (`package.json` +1 line, `package-lock.json`
+76 lines) so `examples/5.6/` runs it; the install also pruned **212 extraneous packages** that
were in `node_modules` but not in the lockfile (nothing that a test or typecheck needs: `node
scripts/typecheck-examples.mjs` prints three `ok` lines afterwards). The **Lab A writer** adds
`"@nestjs/config": "12.1.2"` (exact, a dependency) to `acme-orders/package.json` and its lock
with `npm install --save-exact` inside `acme-orders/` and reports the diff; the plan did not
touch `acme-orders/`. `nestjs-cls` is **not** added anywhere.

## Verified facts already in hand (plan probes; leads, not facts)

Saved under `examples/5.6/plan-probes/` (`README.txt` says how: `run-probes.sh` installs the
pinned set in a `mktemp -d` folder removed on exit, touches no `package.json`, compiles the
`*.mts.txt` sources with `tsc` (the repository's strict options plus the two decorator flags,
exit 0) and writes `NN-name-output.txt`; **run twice with identical output except `07` (timings,
a machine-dependent run)**; every server listens on port 0; the last line is a `pgrep` that
printed nothing). **A number or an output here is one run; each section re-runs what it prints.**

| Probe | File | What the run showed |
| --- | --- | --- |
| P1 | 01-config-basics | `validate(config)` receives the **whole `process.env`** plus file variables unless `ignoreEnvVars: true` (deprecated in the 12.1.2 typings); the object it returns is served, typed. **The validated values are written back into `process.env` as strings and stay after `app.close()`** (`PORT=4000`, `typeof` number from `get`, `process.env.PORT` the string): a test-isolation hazard. `get("NOPE")` is `undefined`; with a default it returns the default; `getOrThrow("NOPE")` throws `Configuration key "NOPE" does not exist`. Without `isGlobal`, a feature module that injects `ConfigService` fails at boot (`Nest can't resolve dependencies of the Feature (?) ... argument ConfigService at index [0]`); with `isGlobal: true` it is injected. **`ConfigService.get` falls back on `process.env` for a key no namespace loaded** (`ONLY_IN_PROCESS_ENV` read as `yes`); `skipProcessEnv: true` returns `undefined` |
| P2 | 02-config-validate | The 12.1.2 typings add `validationSchema` (any **Standard Schema**, e.g. Zod), `validatePredefined`, `skipProcessEnv`, `cache`, `override`, `envFilePath`. `validate` and `validationSchema` together fail at boot with a clear message. **A thrown `ConfigError` (from `validate` or a `registerAs` factory) reaches the caller as the original class**, so `serve-nest.mts`'s `refuse()` and exit code 2 still work. A Zod `validationSchema` failure reads `Config validation error: PORT: Invalid string...` (names the key, never the value). **`ConfigModule.forRoot` returns a `Promise<DynamicModule>`**, accepted in `imports` |
| P3 | 03-config-registeras | `registerAs("http", () => ({...}))`: `.KEY` is `CONFIGURATION(http)`; `@Inject(http.KEY) cfg: ConfigType<typeof http>` is typed; **Nest does not freeze the object**; `get("http.port")` works; the factory runs **once**; `forFeature` works in a non-global module; a namespace not loaded fails at boot (`Nest can't resolve ... CONFIGURATION(http)`). **A dotted key breaks path lookups**: `get("tenants.acme.corp.currency")` is `undefined`; use `get("tenants")["acme.corp"]` |
| P4 | 04-config-expand | `expandVariables: true` expands `${HOST}` and `$HOST` in a file's values; without it they stay literal. The **real environment beats the file** (`PORT=9999`); `override: true` makes the file win; **a missing file is silently ignored** (fail-open: the next line is where validation must catch it); `$5` is kept |
| P5 | 05-scope-bubbling | A request-scoped provider and its consumer chain (Tenant, Repo, Service, controller) are rebuilt per request (3 requests, 3 each); an unrelated controller is not. **A global `APP_GUARD` or `APP_INTERCEPTOR` that depends on a request-scoped provider throws at boot** (`The APP_GUARD provider (useClass: G) depends on a request-scoped provider, so it would run with its dependencies undefined. Mark the class with @Injectable({ scope: Scope.REQUEST })...`); marking both enhancers `Scope.REQUEST` boots but **rebuilds even an unrelated controller per request**. A provider that depends on a request-scoped one **never runs `onModuleInit`**. **The request-scoped constructor runs before the guard** (it saw no principal; reading `request.principal` lazily in a getter works) |
| P6 | 06-als-vs-request | ALS set in a **middleware** reaches the handler (before and after an `await`) and the filter. `als.run(store, () => next.handle())` in an **interceptor** reaches the handler but **not the filter**. `enterWith` in a guard reaches the handler and the filter. **An empty box made by a middleware and filled by the guard** reaches both; on an unknown path (no guard) the filter reads the box's empty value. 60 concurrent requests over two tenants: the ALS singleton 60 of 60 correct; **a singleton field written per request fewer than 60** (33 in the first run) |
| P7 | 07-scope-cost | Sequential `fetch`, 1,500 requests x 5 rounds, order alternated, median per request: baseline, ALS, request-1, request-5, request-20 (a chain of 1, 5 or 20 request-scoped providers). **Ordering, stable in every run: baseline <= ALS < request-1 < request-5 < request-20**; the ratios moved between runs (request-20 x2.65, x2.89, x3.06 of baseline; ALS x1.00 to x1.26); the first round is the slowest. `server/bin/load.mts` at concurrency 16 (4,000 requests, one run) **cannot separate ALS from baseline or request-1**; only request-20 stands out (4,578/s against 7,193/s). **The book states the order and "grows with the chain", never a duration or a ratio as a fact** (D221) |
| P8 | 08-tenant-resolution | Guard-resolved tenant: `tok-ana` to `t-acme`, `tok-gus` to `t-globex`; a matching `x-tenant-id` is accepted; **a lying header (`tok-ana` with `x-tenant-id: t-globex`) is a 403**; no token a 401; a public route that calls `current()` a 500 `TenantNotResolvedError` (fail closed); an unknown path with no token a 404. **A header-trusting middleware lets `tok-ana` act as `t-globex`** (spoof, run). `resolve` is write-once; `current()` outside a request throws |
| P9 | 09-tenant-store | Prefix partition tests against three leaky variants: `no-prefix` fails 4 of 5; `export-unfiltered` fails 3; **`prefix-without-separator` is killed only by the colliding-tenant test (`t-a` against `t-ab`)**. A first-draft "every exported line is mine" test **passed vacuously on an empty list**; the fix is "my lines, exactly one, and only mine". The `self:paramtypes` metadata of a class reveals a provider that injects the raw store token (a structural guard for what no behaviour test proves) |
| P10 | 10-per-tenant-config | A tenant registry through `registerAs("tenants")`, merged over defaults; an unknown tenant fails closed; boot rejects a dotted id, `../etc` and a timeout over the cap with `ConfigError` naming `tenants.<path>` |
| P11 | 11-nestjs-cls | `nestjs-cls` 7.1.0 on Nest 12.8.0, `ClsModule.forRoot({ global: true, middleware: { mount: true, setup } })`: 30 concurrent requests, 30 correct. `AsyncLocalStorage` is what it uses (`cjs/lib/cls-service.globals.js`). **Named, never a dependency** |
| P12 | 12-lab-prototype | The lab on a **copy** of `acme-orders` (`lab-prototype/apply-and-run.sh`; run twice, identical): typecheck clean; **Nest 123 tests, 123 pass, 0 skipped** (100 existing, 23 new: 21 first draft plus 2 added after the mutant forecast); the shared contract suite (30 tests with the count test) passes unchanged on the tenant-aware app with `tok-ana`, apart from one fixture wrapper; Part 04 server contract 21 of 21 and Express contract 24 of 24 unchanged |
| P13 | 13-lab-mutants | 22 hand-written mutants of the prototype (`mutants.sh`, one at a time, serial, `timeout 120`): **run 1: 18 killed, 4 survived** (the write-once check, the per-tenant settings lookup, the per-tenant timeout, `skipProcessEnv`); after one test each was added or sharpened (the per-tenant timeout test had passed through an **implicit 10 s default**): **run 2: 22 of 22 killed**. A forecast, not the lab's mutation run |

### Plan facts that the probes contradict or extend (the Part plan or a closed section said otherwise)

1. **The lab adopts `@nestjs/config` (D213).** The Part plan (section 6 row 5.6 and section 8)
   keeps `ConfigModule` in `examples/5.6/` and the lab's `CONFIG` a plain provider; the 5.3
   plan said "stays a plain provider next to `@nestjs/config`". The brief of this plan says to
   replace it; the prototype shows it costs **no consumer change** (`CONFIG` is
   `useExisting: getConfigToken("core")`). Recorded as a deviation.
2. **`Scope.REQUEST` is worse than 5.3.8 said**: a global guard or interceptor cannot depend on
   it at all (boot error), and marking the enhancers request-scoped rebuilds every controller
   (P5). 5.3.8 showed bubbling only through ordinary providers.
3. **The request-scoped constructor runs before the guard (P5)**: a request-scoped tenant
   provider cannot read a principal the guard sets in its constructor. This is the practical
   reason the lab's tenant lives in ALS, not in a request-scoped provider.
4. **Validated config leaks into `process.env` (P1)** and `get` falls back on `process.env`:
   `ConfigModule` is not hermetic unless `ignoreEnvFile: true`, `skipProcessEnv: true` and
   `load: [...]` closures over the host's `env` are all set (D214). The lab sets all three.
5. **Dotted tenant ids break `get("a.b")` (P3)** and the id regex of P10 rejects dots at boot.
6. **An interceptor's `als.run` does not reach the filter (P6)**, so the Part plan's "ALS
   through middleware or interceptor" is taught as "middleware makes the box, a guard fills it,
   an interceptor is the wrong place for anything a filter must read".
7. **A shared contract fixture that fakes the export stream bypasses the tenant layer
   (P12)**: the Nest contract file wraps those fixture lines with the tenant prefix. The shared
   suite file is unchanged.
8. **`createInterface` opened eagerly on a fast in-memory stream lost lines (P12)**; the
   tenant-aware export opens it lazily inside the generator (a real bug found by an isolation
   test returning an empty list, shown in Lab A's debugging step).
9. **`load.mts` at concurrency 16 is too noisy for small effects (P7)**; Lab B uses the
   sequential median loop for the ordering and `load.mts` for the chain-of-20 case only.

## Sections (16)

Sixteen files, the anatomy of 5.1 to 5.5 (one why, **nine** core, two labs, clinic, exercises,
one questions file, one answers file): `5.6.01` to `5.6.16`, written to
`book/05-express-nestjs/`. The Part plan's 9 core sections, 16 files and 6,400 words are kept
in shape; **words are reduced to 6,170 (D212)**.

| # | Section | File | Anatomy item | Words | Ceiling |
| --- | --- | --- | --- | --- | --- |
| 1 | Why this matters, objectives, prerequisites | 5.6.01-why-this-matters.md | 1, 2 | 190 | 205 |
| 2 | `@nestjs/config`: `forRoot`, `ConfigService` and failing at start | 5.6.02-config-module.md | 3 | 380 | 410 |
| 3 | Configuration as a typed provider: `registerAs` | 5.6.03-register-as.md | 3 | 350 | 378 |
| 4 | Layers, `expandVariables` and the `process.env` hazard | 5.6.04-layers-process-env.md | 3 | 320 | 346 |
| 5 | Request context: the options and `Scope.REQUEST` | 5.6.05-request-context-options.md | 3 | 380 | 410 |
| 6 | What `Scope.REQUEST` costs, measured | 5.6.06-scope-cost-measured.md | 3 | 330 | 356 |
| 7 | `AsyncLocalStorage` in Nest: the box and where to fill it | 5.6.07-als-in-nest.md | 3 | 360 | 389 |
| 8 | Resolving the tenant: guard, middleware and the header that lies | 5.6.08-resolving-the-tenant.md | 3 | 380 | 410 |
| 9 | A tenant-aware provider and per-tenant configuration | 5.6.09-tenant-provider-config.md | 3 | 350 | 378 |
| 10 | Isolation tests and what they cannot prove | 5.6.10-isolation-tests.md | 3 | 360 | 389 |
| 11 | Guided lab A: `ConfigModule` and the tenant layer | 5.6.11-lab-config-tenant.md | 4 | 390 | 421 |
| 12 | Guided lab B: the `Scope.REQUEST` variant, the measurement, the mutants | 5.6.12-lab-scope-measure.md | 4 | 370 | 400 |
| 13 | Common mistakes and debugging clinic | 5.6.13-common-mistakes.md | 5 | 230 | 248 |
| 14 | Exercises (6) | 5.6.14-exercises.md | 6 | 130 | 140 |
| 15 | Interview (10) and quiz (9) | 5.6.15-interview-quiz.md | 7, 8 | 250 | 270 |
| 16 | Summary, cheat sheet, further reading, answer key | 5.6.16-summary-answer-key.md | 9, 10 | 1,400 | 1,450 (hard stop) |

Total **6,170** prose words (headings count), **under the author's cap of 6,200 (D212) and
below the Part plan's 6,400**. Lessons from the 5.5 review applied: **sections land at 90 to 95%
of target** (the 5.5 chapter landed at 6,170 with a key of 1,430), the key needs **about 1,400**
(ten interview notes of 100 or more words by the D44 count are about 1,014 and the rest about
390), and the review's fix pass added **200 to 1,100** words (5.5: about 670 net). So the
**non-key sections total 4,770** and are expected to land at about 4,300 to 4,530; the key at
1,400 to 1,450; **expected draft 5,700 to 5,980; the chapter must land at or below 6,300 before
review and at or below 6,950 after it**, leaving about **650 words for the fix pass under the
7,000 cap**. **The key's hard stop is 1,450 words of prose: if its prose would pass 1,450, its
writer reports before writing more.** Ceilings are +8% of the target; writers land on target,
not on ceiling.

**Trim order** if the chapter lands over 6,300 after the writers return (never merge a core
section away; each teaches one idea): (1) 5.6.11 and 5.6.12 keep only the arithmetic and the
run summaries (the files carry the code); (2) 5.6.04's `override` and `$5` rows to one
sentence (keep `expandVariables`, the environment-beats-file run and the `process.env` hazard);
(3) 5.6.06's `load.mts` paragraph to one sentence (keep the sequential ordering run and the boot
error); (4) 5.6.07's `enterWith` row to a sentence (keep middleware box plus guard and the
interceptor-does-not-reach-the-filter run); (5) 5.6.09's per-tenant timeout to a pointer to Lab A
(keep the tenant-aware provider and the fail-closed unknown tenant); (6) 5.6.03's `forFeature`
run to a sentence.

All sixteen files are **generated** from committed templates as 5.1 to 5.5 did (D18, D47, D83):
the writer of 5.6.01 copies `examples/5.5/build-section.mjs`, `build-key.mjs`,
`check-blocks.mjs` and `samples.mjs` into `examples/5.6/` (chapter number and names list
changed; `check-blocks.mjs` reads `examples/5.6`, `acme-orders`, `course` and the chapter-state
folders of 5.1 to 5.6, and the `closedAt` guard now covers 5.5), puts templates in
`examples/5.6/templates/`, and starts every generated file with `[//]: # (Generated by
build-section.mjs from templates/...; edit it.)`. CLAUDE.md and course/style-guide.md already say
"4.7-5.x": **no edit to either**.

### Running the Nest examples (D135, reused; written by the writer of 5.6.2)

The runner is reused: `node scripts/run-nest-example.mjs examples/5.6/<file>.mts`. The writer of
5.6.2 adds `"5.6/**"` to the `exclude` of `examples/tsconfig.json`, extends
`examples/tsconfig.nest.json`'s `include` and `examples/tsconfig.nest.build.json` to cover
`5.6/**/*.mts`, and changes the Nest `pattern` of `scripts/typecheck-examples.mjs` to
`examples/{5.3,5.4,5.5,5.6}/**/*.mts` (`node scripts/typecheck-examples.mjs` must print three
`ok` lines). The plan-probes folder is all `.txt`, `.sh` and `.json`: ignored by every config.
**`@nestjs/config` resolves from the root `node_modules`** (D215); no example installs
anything.

### Section detail

Each core section follows the nine teaching steps of course/style-guide.md section 2, with the
lessons of the 5.1 to 5.5 reviews: **step 1 states what breaks (a symptom the reader would
see)**, **step 7 is a real broken-code walkthrough with a saved run in every core section**, **a
`::: version` box in every core section**, every term defined or cross-referenced before use
(the "Terms" table fixes where), **no cause stated as fact without a saved run or a quoted
source line**, and **every API an example or an exercise uses is taught earlier in this chapter
or in a closed one** (the writer greps the book). Examples live in `examples/5.6/` and print no
port, pid, `Date`, absolute path, duration or stack frame; each Nest example creates its app with
`{ logger: false, abortOnError: false }`, closes it in `finally`, uses port 0, calls with `fetch`
under `AbortSignal.timeout`, and runs under `timeout`; **an example that sets `process.env`
removes the key in `finally` and says so** (P1). Each example has a saved `*-output.txt` (and
`-output-run1.txt` where a number varies), a pasted block equal to the saved file line for line
(`check-blocks.mjs`), and one `probe-*.sh` per section that runs its examples twice. Examples do
not import `acme-orders`: a cut copy (`examples/5.6/order-cut.mts`: one controller, a stub token
table `tok-ana` (t-acme, staff), `tok-bo` (t-acme, shopper), `tok-gus` (t-globex, staff), an
in-memory map) stands in where a section needs one; the labs use the real files. **Stub tokens
are fixtures, never credentials; no example reads a secret from `process.env`.**

1. **Why this matters, objectives, prerequisites** (190). Scenario with symptoms: the Nest app
   of 5.5 reads `HANDLER_TIMEOUT_MS` from a constant a deploy cannot change; two shops share one
   store and shop A's staff lists shop B's orders because the store has no notion of "whose";
   the filter's log line says `tenantId: "unknown"` for every failure; a team that reads the
   tenant from a header lets any caller pick it. Eight questions, each answered later: how a
   Nest module receives configuration and when it fails (5.6.2); how a namespace becomes a typed
   provider (5.6.3); which layer wins and what `process.env` keeps (5.6.4); which request
   context options exist (5.6.5); what `Scope.REQUEST` costs (5.6.6); where ALS must be filled
   to reach every step (5.6.7); where the tenant is decided and from what (5.6.8); how a
   tenant's data and settings are kept apart and tested (5.6.9, 5.6.10). Four objectives (load
   and validate configuration with `ConfigModule` and fail the start; inject a typed namespace;
   carry a tenant through a request with ALS and measure the alternative; write the isolation
   tests that kill a leaky wrapper). `::: version` box: `@nestjs/config` 12.1.2, `nestjs-cls`
   7.1.0 (named).
2. **`@nestjs/config`: `forRoot`, `ConfigService` and failing at start** (380). Step 1: an
   `API_TOKEN` of 3 characters is accepted at boot and fails on the first call 20 minutes later
   (the 3.11.5 symptom in Nest). Intuition: a pre-flight checklist read before the engines
   start. Defines **`ConfigModule.forRoot`** (a dynamic module of 5.3.7; the run prints that it
   returns a promise), **`ConfigService`** (`get`, `get` with a default, `getOrThrow`),
   **`isGlobal`**, **`validate`** (a function from the raw environment to the config; the
   cross-reference to `loadConfig` of 4.8.3 is the point: one validation, two hosts) and
   **fail-fast in Nest** (the `ConfigError` reaches `refuse()` as the original class, P2).
   Runs (P1, P2): `get` of a missing key, a default, `getOrThrow`; a feature module without
   `isGlobal` (the Nest error text) and with it; `validate` rejecting a short value naming the
   key and **not the value**; `validate` together with `validationSchema` (Standard Schema,
   Zod) is refused at boot, the two are alternatives; exit code 2 of 4.8.10 through `refuse()`.
   Step 7: **`ConfigService.get` returns `undefined` for a typo'd key and the code that uses it
   fails far away**; the fix is `getOrThrow` or a typed namespace (5.6.3). Step 8: `validate`
   function against `validationSchema` against the plain `loadConfig` provider (decision
   table). Step 9: the error message names keys, never values; `ConfigModule` reads
   `process.env` unless told not to (5.6.4). `::: version` box: `forRoot` is async in 12.1.2;
   `ignoreEnvVars` deprecated. Terms: `ConfigModule.forRoot`, `ConfigService`, `isGlobal`,
   `validate` (config sense), fail-fast in Nest. Cross-references: 3.11.5, 4.8.3, 5.3.7.
3. **Configuration as a typed provider: `registerAs`** (350). Step 1: `configService.get(
   "http.port")` is typed `any` and a rename breaks nothing at compile time. Intuition: a labelled
   drawer instead of a pile on the desk. Defines **configuration namespace** (`registerAs(name,
   factory)`), its **`.KEY` token** (`CONFIGURATION(http)`, P3), **`ConfigType<typeof ns>`** and
   `forFeature`. Runs (P3): the typed injection compiles and `cfg.port` is a number; the factory
   runs **once**; a namespace that is not loaded fails at boot with Nest's text; `forFeature` in a
   non-global module. Step 7 (two runs): **the object is not frozen** (a consumer mutates it and
   the next consumer sees the change; the fix is `Object.freeze` in the factory, as 4.8.3 froze
   `Config`), and **the dotted tenant id** (`get("tenants.acme.corp.currency")` is `undefined`;
   the registry is read as an object). Step 8: `ConfigService.get(path)` against a namespace
   provider against `CONFIG` as an alias (the lab's choice: consumers do not change). Step 9:
   a namespace per concern keeps secrets out of the objects that log (4.8.7 redaction);
   testing: build the module with a `load: [() => ({...})]` closure, no environment at all.
   `::: version` box: `ConfigType` is exported by `@nestjs/config` 12.1.2. Terms:
   configuration namespace, `.KEY`, `ConfigType`.
4. **Layers, `expandVariables` and the `process.env` hazard** (320). Step 1: a test passes alone
   and fails after another test, because the first one left `PORT` in `process.env`. Intuition:
   a whiteboard that the previous class did not erase. Reuses the layering order of 4.8.2
   (defaults, file, environment, flags) and shows which layers `ConfigModule` implements: file
   then environment (**the real environment wins**), `override: true`, `expandVariables`
   (`${HOST}` and `$HOST`; `$5` kept), `ignoreEnvFile`, `skipProcessEnv`. Runs (P1, P4): the
   environment beats the file; a missing file is ignored without a word (so the schema must be
   the check); **validated output written into `process.env` and still there after
   `app.close()`**; `get` of a key no namespace loaded reads `process.env` unless
   `skipProcessEnv: true`. Step 7: the leak run, fixed by the three options together
   (`ignoreEnvFile`, `skipProcessEnv`, `load` closures over the host's `env`: D214). Step 8:
   a `.env` file against the real environment against a flag; why Part 04's `loadConfig(env)`
   takes the environment as an argument. Step 9: **`.env` files are not secrets stores**
   (3.11.4); the lab reads no file. `::: version` box: `ignoreEnvVars` deprecated, `dotenv`
   18.0.10 and `dotenv-expand` 13.0.0 are the file parsers. Terms: `expandVariables`,
   `skipProcessEnv`, `ignoreEnvFile`.
5. **Request context: the options and `Scope.REQUEST`** (380). Step 1: a handler needs "which
   tenant" three calls below the controller, and the team adds a parameter to every function
   (the 4.6.7 symptom). Intuition: a badge worn by the visitor, against a badge desk the
   visitor must be walked to. Defines **request context (Nest sense)** and the **three
   options**: a request-scoped provider (5.3.8), ALS through a middleware or a guard (5.6.7) and
   a library (**`nestjs-cls`**, named; P11 ran it once: 30 of 30 concurrent requests correct).
   Runs (P5): a request-scoped `Tenant` provider and the chain above it rebuilt per request (3
   requests, 3 builds; an unrelated controller 1); **a global guard that injects it fails at
   boot** with Nest's text; marking both enhancers `Scope.REQUEST` boots **and rebuilds an
   unrelated controller**; a dependent provider's `onModuleInit` never runs; the constructor
   runs **before** the guard (P5). Step 7: the global-guard boot error and its two bad fixes.
   Step 8: option table (cost, reach to filters, testability, hidden coupling). Step 9: a
   request-scoped provider is a public-API-shaped dependency that spreads; **never put a
   secret in a request-scoped object that is logged**. `::: version` box: the 12.8.0 error text
   and `ContextIdFactory` named (5.3 owns it). Terms: request context (Nest sense).
6. **What `Scope.REQUEST` costs, measured** (330). Step 1: "request scope is slow" is repeated
   as folklore; the section replaces it with a run. Intuition: setting a new table for every
   guest, against one table with place cards. Defines **the measurement shape** (a sequential
   `fetch` loop, 1,500 requests, five rounds, the order alternated, the median per request; the
   chain of 1, 5 and 20 request-scoped providers) and reads it as an **order**, not a number.
   Runs (P7): the ordering `baseline <= ALS < request-1 < request-5 < request-20`, two runs
   printed side by side so the reader sees the ratios move and the order hold;
   `server/bin/load.mts` at concurrency 16 for baseline and request-20 only, and the sentence
   "it cannot separate ALS from baseline". Step 7: **a micro-claim from one run** (the ALS
   variant "faster than baseline" in one round): the section's own run shows an inversion and
   states why a single number is not evidence. Step 8: request scope against ALS (cost grows
   with the chain against flat; boot-time failures against none; DI-visible against hidden);
   `nestjs-cls` as ALS with a library. Step 9: no test asserts a duration (D221); the
   reader's own app is measured with their own chain. `::: version` box: numbers are one
   machine, 4 CPUs, Node 26.14.0. Terms: none new (request-scoped cost is a statement, not a
   term).
7. **`AsyncLocalStorage` in Nest: the box and where to fill it** (360). Step 1: the tenant is
   set in an interceptor and the exception filter logs `unknown` (the Lab A symptom). Intuition:
   a clipboard handed to the guest at the door, filled in at the desk, read anywhere. Reuses
   4.6.7 (`AsyncLocalStorage`, `run`, `getStore`) and 5.5.12 (`requestContext()`); defines
   **the empty box** (a middleware calls `als.run(box, next)`; the guard fills the box once) and
   the **write-once rule**. Runs (P6): middleware-set context reaches the handler before and
   after an `await` and the filter; **`als.run` in an interceptor does not reach the filter**;
   `enterWith` in a guard does (and is named as the footgun it is: it leaks into code that runs
   later in the same async chain); the box made by the middleware and filled by the guard
   reaches both, and on an unknown path the filter reads the empty value (`peek()` returns
   `undefined`); **concurrency: 60 requests over two tenants, the ALS singleton 60 of 60, the
   per-request field written on a singleton fewer than 60**. Step 7: the singleton-field run
   (the bug that looks right in a single-user test). Step 8: middleware, guard and interceptor as
   the place to fill; `peek` against `current` (fail closed). Step 9: the ALS cost line of 5.6.6;
   ALS is lost across a process or a queue (5.8, 5.9). `::: version` box:
   `AsyncContextFrame` (4.7.10's glossary row) and `--no-async-context-frame`. Terms: the empty
   box, write-once resolve, `TenantContext` (named here, built in Lab A).
8. **Resolving the tenant: guard, middleware and the header that lies** (380). Step 1: an
   `X-Tenant-Id` header selects the tenant and `tok-ana` reads `t-globex`'s orders. Intuition:
   the hotel key card opens the room printed on it; the number a guest says at the desk is a
   claim. Reuses 3.8.10 (tenant, tenant resolution) and 5.5.4 (guards, 401 against 403), and
   defines **tenant resolution in Nest** (from the verified principal in a guard; D217),
   **claim against resolution** (the header may only agree) and the two error codes
   **`TENANT_MISMATCH`** and **`TENANT_DISABLED`** (both 403, P8). Runs (P8): the table of
   `tok-ana`, `tok-gus`, matching header, lying header, no token, unknown path; a
   **header-trusting middleware** run in which `tok-ana` acts as `t-globex`. Step 7: the spoof
   run, fixed by the guard. Step 8: resolving in a middleware (earlier, covers 404s, but it
   runs before the guard so it can only use what it can verify) against a guard (after the
   principal) against a request-scoped provider (the constructor runs first, P5). Step 9:
   **fail closed**: a tenant that is not in the registry is a 403, not a default; the stub
   principal stands in for Part 08. `::: version` box: none (no new API); the 5.5.4 box
   cross-referenced. Terms: tenant resolution (Nest sense), claim against resolution,
   `TENANT_MISMATCH`, `TENANT_DISABLED`.
9. **A tenant-aware provider and per-tenant configuration** (350). Step 1: one `OrderStore`
   serves every tenant and a `list()` returns all of them (the Part 04 store has no tenant).
   Intuition: one filing cabinet, with every folder's label starting with the shop's name.
   Defines **the tenant-aware provider** (`TenantOrders implements OrderRepository`: it is the
   only class that injects the raw store token; D216), the **key prefix `<tenant>:<ref>`**
   (prefix over the shared store, not a directory per tenant), **per-tenant configuration**
   (`TenantSettings` over the `tenants` namespace: the tenant's value over the default, unknown
   tenant fails closed) and `peek` for public routes. Runs (P9, P10, P12): two tenants write
   `PO-1` and neither overwrites the other; `list` returns only mine; boot rejects a dotted id,
   `../etc` and an out-of-range timeout with a `ConfigError` naming the path; the tenant
   timeout beats the default. Step 7: the **lazy readline** bug (a `list` that returned empty
   because the stream was opened eagerly; the run, the fix). Step 8: prefix against a
   directory or a database per tenant (cost of the wrapper, blast radius; 6.8 forward); wrapper
   against a request-scoped repository (5.6.5). Step 9: the order body's `tenantId` is
   **data, not authority** (D219); the guard's value is the only authority. `::: version`
   box: none new; `Object.hasOwn`. Terms: tenant-aware provider, key prefix partition,
   per-tenant configuration.
10. **Isolation tests and what they cannot prove** (360). Step 1: the suite is green, one tenant
    can read another's order, and no test noticed (P9: a `t-a` against `t-ab` collision).
    Intuition: a lock tested with the right key only. Defines **isolation test** (two tenants, the
    same reference, each direction, through the pipeline **and** directly on the wrapper),
    **colliding tenants** (one id a prefix of another), **vacuous pass** (an assertion over an empty
    list) and **a structural guard** (`self:paramtypes` shows no other class injects the raw store
    token). Runs (P9, P13): the prefix store against `no-prefix`, `export-unfiltered` and
    `prefix-without-separator` (the colliding test alone kills the last); the vacuous test
    passing on an empty list, then the "exactly one, and only mine" version. Step 7: the
    separator mutant that survives eight of nine tests. Step 8: example tests against a
    property over generated tenant ids (named, not built; 4.2 owns it) against a contract suite
    run per tenant. Step 9: **what the tests cannot prove**: a new class that reads the
    store through another path (the structural guard catches the injection, not an import of
    the file), a cache, a log line, a queue message; a **cross-tenant leak through a shared
    cache** is named for 5.7 and 5.8. `::: version` box: none. Terms: isolation test,
    colliding tenants, vacuous pass.
11. **Guided lab A: `ConfigModule` and the tenant layer** (390). Steps: save the chapter-state
    copies; add `@nestjs/config` to `acme-orders`; write `src/config/namespaces.mts` and rewire
    `CoreModule`; write the tenant files; change `OrdersService`, `OrdersModule`,
    `PipelineModule`, the timeout interceptor and the filter; **change the 14 existing tests
    before the first green summary and report the diff**; write the 23 new tests; the shared
    suite on tenant-aware Nest. Verification block is the real run. See "Lab A".
12. **Guided lab B: the `Scope.REQUEST` variant, the measurement, the mutants** (370). Build the
    request-scoped variant as a test fixture (`scoped-variant.test.mts`: it must boot with
    both enhancers request-scoped and read the principal lazily), run `examples/5.6/
    scope-cost.mts` (the 5.6.6 loop against the lab app) and `server/bin/load.mts`, run the
    isolation mutants and the config mutants, report survivors. See "Lab B".
13. **Common mistakes and debugging clinic** (230). One program, five symptoms, each with a
    fix row run: `validate` leaks into `process.env` (a test fails after another); a global
    guard with a request-scoped dependency (boot error); tenant read from the header (spoof);
    `get("a.b.c")` with a dotted id; `list` empty (lazy readline) or a `t-a` leak
    (separator). Debugging method: reproduce, print the context at each layer, bisect the
    pipeline.
14. **Exercises (6)** (130). (1) Add `TENANT_ID` to a namespace with a Zod schema and make boot
    fail on a bad id. (2) Replace a `validate` function by `validationSchema`. (3) Make a request-scoped
    variant that reads the principal lazily. (4) Write the colliding-tenant test for a new
    wrapper. (5) Add a per-tenant `bodyLimit`. (6) Break isolation on purpose and show the test
    that dies. Each has a hidden solution and a mutant probe in 5.6.16.
15. **Interview (10) and quiz (9)** (250). Interview topics: (1) why validate configuration at
    start; (2) `ConfigModule` against reading `process.env` in a service; (3) `registerAs` and
    typed injection; (4) what request scope costs and what it breaks; (5) ALS against request
    scope; (6) where to resolve the tenant and why not the header; (7) what an isolation test
    must include; (8) tenant isolation by prefix, schema and database; (9) config in tests
    (hermetic modules); (10) what ALS does not cross. Quiz (9) runs as one program: `get` of a
    missing key; `getOrThrow` message; `isGlobal` default; `process.env.PORT` after validate;
    environment against file; builds of a request-scoped provider after 3 requests; the
    interceptor-run ALS in the filter; header-lies status; `t-a`/`t-ab` result.
16. **Summary, cheat sheet, further reading and Answer Key** (1,400; hard stop 1,450). Built by
    `examples/5.6/build-key.mjs` from saved files only: nine quiz answers over the saved
    `quiz-output.txt`, six solutions, ten interview notes (100 or more words by the D44 count)
    with an evidence block, summary, 15-line cheat sheet, checklist, obligations paid, further
    reading (docs pages "recalled, verify" unless fetched in the writing session; pages tried
    and their status recorded).

### Teaching-step coverage (steps 8 and 9 per core section)

| Section | 8 Trade-offs (against what) | 9 Performance, security, testing |
| --- | --- | --- |
| 5.6.2 | `validate` vs `validationSchema` vs plain provider | messages name keys, never values |
| 5.6.3 | `get(path)` vs namespace vs alias | a frozen factory result; hermetic `load` closures |
| 5.6.4 | file vs environment vs flag | `.env` is not a secrets store; test hygiene |
| 5.6.5 | request scope vs ALS vs library | scope spreads; boot error; no secrets in logged context |
| 5.6.6 | request scope vs ALS cost | order not number; no duration asserts |
| 5.6.7 | middleware vs guard vs interceptor to fill | write-once; context lost across a process |
| 5.6.8 | middleware vs guard vs request provider | fail closed; claim vs resolution |
| 5.6.9 | prefix vs directory vs database | body tenant is data; fail closed |
| 5.6.10 | examples vs properties vs contract | vacuous pass; structural guard; limits of tests |

## Terms

**Owned by this chapter** (Part plan section 3.1; each is added to course/glossary.md by the
section named, sorted; "(Nest sense)" where an earlier Part owns the general idea):

| Term | Section |
| --- | --- |
| `ConfigModule.forRoot`, `ConfigService`, `isGlobal`, `validate` (config sense), fail-fast in Nest | 5.6.2 |
| configuration namespace (`registerAs`), `.KEY`, `ConfigType`, `forFeature` | 5.6.3 |
| `expandVariables`, `skipProcessEnv`, `ignoreEnvFile` | 5.6.4 |
| request context (Nest sense) | 5.6.5 |
| the empty box (ALS), write-once resolve, `TenantContext` | 5.6.7 |
| tenant resolution (Nest sense), claim against resolution, `TENANT_MISMATCH`, `TENANT_DISABLED` | 5.6.8 |
| tenant-aware provider, key prefix partition, per-tenant configuration | 5.6.9 |
| isolation test, colliding tenants, vacuous pass | 5.6.10 |

**Used from earlier chapters and not redefined** (cross-reference on first use): `loadConfig`,
`ConfigError`, config schema (4.8.3), configuration layering (4.8.2), `AsyncLocalStorage`
(4.6.7), request context (lab) (4.6.11), `multi-tenancy`, tenant, tenant resolution (3.8.10),
fail fast (3.11.5), environment variable (3.11.4), injection scope and scope bubbling (5.3.8),
dynamic module, `forRoot` (5.3.7), global module (5.3.6), `BearerGuard` (5.5.11),
`AppExceptionFilter` (5.5.11), `APP_GUARD` (5.5.10), mutant (4.2.15). **Not used before it is
taught**: `nestjs-cls` is named in 5.6.5 with "named, not installed, P11 ran it once".

## Obligations (forward references to Chapter 5.6 in closed chapters)

From `grep -rnE "Chapters? 5\.6|Sections? 5\.6\." book/` (the Lab A writer re-runs it; closed
files are **not edited**).

| # | Where | What it promises | Paid in |
| --- | --- | --- | --- |
| O1 | 5.3 plan and 5.3.11 (`CONFIG` "stays a plain provider ... `@nestjs/config` is Chapter 5.6") | `ConfigModule` | 5.6.2 to 5.6.4, Lab A |
| O2 | 5.3.8 (request scope and its cost "Chapter 5.6") | measured cost | 5.6.5, 5.6.6, Lab B |
| O3 | 5.5.2, 5.5.4, 5.5.11 (tenant from the token "Chapter 5.6") | tenant resolution | 5.6.8, Lab A |
| O4 | 5.5.12 (`requestContext()`; "5.6 compares the options") | the comparison | 5.6.5 to 5.6.7 |
| O5 | 5.5.9 and 5.5.11 (the filter's `tenantId: "unknown"`) | the tenant in the log line | Lab A (`peek()`) |
| O6 | Part plan sections 3, 4 and 6 row 5.6 | the lab | Labs A and B |

## Lab

Part plan section 6 row 5.6 is followed, with the deviations below. State before the chapter
(5.5 review baseline, 2026-12-30): `acme-orders/api-nest/` has `CoreModule` (a plain `CONFIG`
provider wrapping `loadConfig`), `StoreModule`, `OrdersModule`, `HealthModule`,
`PipelineModule` (`BearerGuard`, interceptors, `ContractPipe`, `AppExceptionFilter`),
`AppModule.register`, `createNestHost` and `serve-nest.mts`: **`test:nest` 100 passed, 0
skipped**. Every count below is a target, not a result: the writers write every file afresh
(the prototype's `*.mts.txt` is a **lead**), wrap lines to 90 characters, run, and **report the
real count** (a count that cannot be reached is reported, not padded). Target **+23 passing
tests** (D224): `test:nest` becomes **123 passing, 0 skipped**; `npm test` is the two summaries,
the unchanged **669** and `test:nest`'s **123**; `node --test server/test/` stays **287** and
`node --test api-express/test/` **76**; the shared suite file `api-contract/` is **unchanged**
(Nest's `contract.test.mts` wraps one fixture). `src/`, `web/`, `web-next/`, `server/src` and
`api-express/src` do not change.

Prototype arithmetic (P12): 100 existing + 21 first-draft + 2 after the mutant forecast = **123**.

### Lab A (5.6.11) creates or changes

- `acme-orders/package.json` and `package-lock.json` (changed) — `"@nestjs/config": "12.1.2"`.
- `api-nest/src/config/namespaces.mts` (new) — `namespaces(env)` returns `[core, nest,
  tenants] as const` of `registerAs` namespaces that are **closures over the host's `env`**:
  `core` is `loadConfig(env)`; `nest` holds the Zod-validated `HANDLER_TIMEOUT_MS` (default
  10,000; 1 to 60,000) frozen as `{ handlerTimeoutMs }`; `tenants` parses `TENANTS_JSON` or the
  default `{ "t-acme": {}, "t-globex": { timeoutMs: 25000 } }`, the id regex
  `/^[a-z][a-z0-9-]{0,31}$/`. Errors throw Part 04's `ConfigError` with the issue path as the
  name.
- `api-nest/src/core/core.module.mts` (changed) — `imports: [ConfigModule.forRoot({ isGlobal:
  true, ignoreEnvFile: true, skipProcessEnv: true, load: [...namespaces(env)] })]`; `{ provide:
  CONFIG, useExisting: getConfigToken("core") }`; the `LOGGER` provider unchanged; `forRoot`
  stays synchronous for the host (the dynamic module is a promise only inside `imports`).
- `api-nest/src/tenant/tenant-context.mts` (new) — `TenantNotResolvedError`; `TenantContext`
  with `AsyncLocalStorage<Box>`, `run`, write-once `resolve`, `peek`, `current` (throws);
  `TenantBox` class middleware making an empty box per request.
- `api-nest/src/tenant/tenant-settings.mts` (new) — `TenantSettings`: `has(id)` with
  `Object.hasOwn`, `current()` over `peek()` returning `{ timeoutMs? }` (public routes `{}`).
- `api-nest/src/tenant/tenant.guard.mts` (new) — skips `@Public`; tenant from
  `request.principal.tenantId`; no principal 401 `UNAUTHENTICATED`; not in the registry 403
  `TENANT_DISABLED`; resolves; `x-tenant-id` present and different 403 `TENANT_MISMATCH`.
- `api-nest/src/tenant/tenant-orders.mts` (new) — `TenantOrders implements OrderRepository`:
  key `<tenant>:<ref>`, `get` strips the prefix, `put` prefixes, `list` and `exportLines` filter
  by prefix and **open the readline lazily inside the generator** (D225's bug).
- `api-nest/src/tenant/tenant.module.mts` (new) — `@Global`; provides and exports
  `TenantContext` and `TenantSettings`; `configure(consumer)` applies `TenantBox` to
  `"{*splat}"`. **`TenantOrders` is provided by `OrdersModule`, not here** (pipeline tests have
  no `StoreModule`).
- `api-nest/src/auth/stub-session.mts` (changed) — `["tok-gus", { tenantId: "t-globex", role:
  "staff" }]` (a fixture, D223).
- `api-nest/src/orders/{orders.service,orders.module}.mts` (changed) — the service takes
  `(LOGGER, TenantOrders)`; the module imports `TenantModule` and provides `TenantOrders`.
- `api-nest/src/pipeline/{pipeline.module,timeout.interceptor,app-exception.filter}.mts`
  (changed) — `HANDLER_TIMEOUT_MS` from `getConfigToken("nest")`; a second `APP_GUARD
  useExisting: TenantGuard` after `BearerGuard`; the interceptor uses `settings.current()
  .timeoutMs ?? this.ms`; the filter's `tenantId` is `this.tenant.peek() ?? "unresolved"`.
- **Tests changed (14 failures before the edits)**: `orders-service.test.mts` (7 tests wrapped
  in `inTenant("t-acme", ...)`; the raw key is `t-acme:PO-1`), `orders-controller.test.mts`
  (raw `store.get/put` use the prefix), `app-module.test.mts` (paramtypes `[Object,
  TenantOrders]`), `app-exception-filter.test.mts` (`tenantId` becomes `t-acme`),
  `contract.test.mts` (the failing-export fixture re-prefixed with a `prefixed` helper),
  `pipeline-helpers.mts` (`startPipeline(t, controllers, deadlineMs, env, providers)`).
- **New tests (23)**: `tenant-helpers.mts` (headers, `startTenanted`); `tenant-guard.test.mts`
  (6); `tenant-isolation.test.mts` (8: both directions, direct wrapper, `t-a`/`t-ab`, fail
  closed outside a tenant, the structural `self:paramtypes` guard, exactly-one-and-only-mine);
  `config-module.test.mts` (5); `tenant-settings.test.mts` (2: the per-tenant deadline beats
  the default with a **default shorter than the tenant's** so an ignored setting cuts the
  request); `scoped-variant.test.mts` (2, Lab B).

Lab A's tests are **21 of the 23** (the two `scoped-variant` tests are Lab B's).

### Lab B (5.6.12) creates or changes

- `api-nest/test/scoped-variant.test.mts` (new, 2 tests) — a request-scoped tenant provider
  (reads `request.principal` lazily) with `Scope.REQUEST` guard and interceptor: boots, serves
  two tenants, builds counted per request; the same app with the default scope **fails at
  boot** with Nest's text (asserted on a fragment, not the whole message).
- `examples/5.6/scope-cost.mts` (new) — the P7 loop against a cut app (baseline, ALS,
  request-1, request-5, request-20), saved twice; **prints only the order and the ratios
  rounded to one decimal, never an absolute number as a claim**; `server/bin/load.mts` is spawned
  for baseline and request-20.
- `examples/5.6/probe-lab-mutants.sh` (new) — the mutation probe (below).
- Lab B ends with the **suite counts and the survivor table**; no test asserts a duration.

### Deviations from the Part plan (recorded in decisions.md)

1. **`@nestjs/config` in the lab, not only in `examples/5.6/` (D213, D215).** The Part plan
   section 6 row 5.6 and section 8 kept `CONFIG` a plain provider; this plan replaces it
   (`CONFIG` is an alias of the `core` namespace) and adds `@nestjs/config` to `acme-orders`.
2. **The partition is a key prefix over the borrowed store (D216)**, not a per-tenant
   directory; file names are `tenant-orders.mts` (the Part plan said `tenant-store.mts`).
3. **The `Scope.REQUEST` variant is a test fixture (D221)**, not a second production module.
4. **Target +23 (D224)**, not +26.
5. **The chapter-state list is long (below)** because the lab changes seven files that closed
   chapters print.

### Chapter-state copies (written by the Lab A writer **before** the first lab change)

`check-blocks.mjs` fails when a closed chapter prints a live file that changed. The Lab A writer
saves, under `examples/5.6/chapter-state/before-lab-a-*`, the pre-change copy of each file below
and **repoints the printing section's block** only if the section is not yet closed (all 5.1 to
5.5 are closed: `closedAt` handles them). Printers from `grep -rln "acme-orders/<path>" book/`
on 2026-12-30 (the writer **re-verifies each**):

| File | Printed by |
| --- | --- |
| `api-nest/src/core/core.module.mts` | 5.3.11, 5.3.12 |
| `api-nest/src/auth/stub-session.mts` | 5.5.11, 5.5.16 |
| `api-nest/src/orders/orders.service.mts` | 5.3.11, 5.4.11, 5.4.12 |
| `api-nest/src/orders/orders.module.mts` | 5.3.11, 5.3.12, 5.4.11 |
| `api-nest/src/pipeline/pipeline.module.mts` | 5.5.11 |
| `api-nest/src/pipeline/timeout.interceptor.mts` | 5.5.11 |
| `api-nest/src/pipeline/app-exception.filter.mts` | 5.5.11 |
| `api-nest/test/orders-service.test.mts` | 5.3.11, 5.3.12, 5.4.11 |
| `api-nest/test/orders-controller.test.mts` | 5.4.11, 5.5.11 |
| `api-nest/test/app-module.test.mts` | 5.3.11, 5.3.12, 5.4.11, 5.4.12 |
| `api-nest/test/app-exception-filter.test.mts` | 5.5.11, 5.5.12 |
| `api-nest/test/contract.test.mts` | 5.4.12, 5.5.11, 5.5.12 |
| `api-nest/test/pipeline-helpers.mts` | 5.5.11 |

## Mutant-probe plans

The 4.10, 4.11, 5.1 to 5.5 lessons are binding: mutants generated by operator class from the
source, every candidate run or listed as skipped with a reason, every survivor listed with
file, line, operator and a one-line reason, **no "equivalent" label without a run that shows
identical behaviour on a stated input set (otherwise "not covered by an input" with the input
named)**, no "expected few" before the run, each mutant runs only its module's test files
serially under `timeout 60`, a hang is counted separately, scripts run twice in a scratch copy
with identical verdicts, end with the `git diff` check and a leftover listing; **a script that
reads the live tree says so in its header** or reads a chapter-state copy. "Mutant" is
cross-referenced to 4.2.15. **Plan: about 60 mutants across the two labs (45 to 80) and about 30
for the exercises.** The generator is copied from `examples/5.5/mutate.mjs` with another file
list (D136, reused).

- **Lab A + B** (`examples/5.6/probe-lab-mutants.sh`, about **60**): `tenant-orders.mts` (the
  prefix removed on `get`, `put`, `list` and `export`; the separator `:` dropped; the
  `startsWith` filter forced true; the prefix not stripped on read: **each must die**),
  `tenant.guard.mts` (the mismatch check removed; the registry check removed; `resolve` removed;
  the `@Public` skip removed: **each must die**), `tenant-context.mts` (`current()` returning a
  default instead of throwing; the write-once check removed), `tenant-settings.mts` (the
  per-tenant lookup replaced by `{}`), `timeout.interceptor.mts` (the per-tenant value ignored),
  `app-exception.filter.mts` (`peek` replaced by the constant), `core.module.mts`
  (`skipProcessEnv` turned off; the `CONFIG` alias replaced), `namespaces.mts` (the id regex
  loosened to accept a dot; a per-tenant timeout constant changed), `tenant.module.mts` (the
  `TenantBox` mount removed), `stub-session.mts` (`tok-gus`'s tenant changed).
- **Forecast from the prototype (P13, a hand-written set of 22; not a claim for the lab)**: 18
  killed in the first run; the four survivors were the write-once check, the per-tenant settings
  lookup, the per-tenant timeout and `skipProcessEnv`, each because a test passed through a
  default (the per-tenant timeout test ran with the 10 s default and a 25 s tenant value, so
  ignoring the tenant still passed). **Forecast survivor classes**: log wording, the order of
  the two `APP_GUARD`s (a test that pins it is **written**: a tenant guard that runs first on a
  token-less request would answer 403 where 401 is wanted), constants such as the 60,000 cap.
- **Exercises** (`probe-exercise-mutants.sh`, about **30**): the six solutions mutated;
  target **at least 85% killed, the real figure reported** (5.5: 96%); survivors listed.
- Every script runs in a copy and ends with `git diff --stat` empty and a leftover listing
  (`pgrep` empty, no `dist` left in the live tree).

## Notes for section writers

Lessons from reviews/chapter-4.1.md to 4.11.md and reviews/chapter-5.1.md to 5.5.md apply,
plus:

- **Re-run before you print.** The probe outputs are leads: run each example into
  `examples/5.6/`, print what the run printed, and if a fact does not reproduce record the run
  and say so in decisions.md. A claim the plan does not list in "Verified facts" is probed
  first, and the claim follows the run. **Leads not probed**: `forFeature` with `registerAs` and
  `isGlobal` together; the `cache` option; `ConfigModule` with `forRootAsync`/`useFactory`
  (named, "recalled, verify at docs.nestjs.com/techniques/configuration").
- **State a cause as fact only when a saved run or a quoted source line shows it.** The
  constructor-before-guard order, the global-enhancer boot error, the interceptor-versus-filter
  reach of ALS and the `process.env` leak are **run results of 12.8.0 and 12.1.2**: write "the
  run shows".
- **Land at 90 to 95% of target** and count with `node scripts/word-count.mjs` before you
  commit; a section over its ceiling is cut, not shipped.
- **Lab prints stay reproducible.** A lab section prints the **chapter-state copy** of any file a
  later section changes; **never leave a closed section printing a changed live file**.
  `check-blocks.mjs` enforces it; run it with `node examples/5.6/check-blocks.mjs`.
- **Every claim in the mutation section is backed by a saved run** (script, output, survivors
  table). The label "equivalent" appears only with a run.
- **Secrets.** Stub tokens (`tok-ana`, `tok-bo`, `tok-gus`) are fixtures, never credentials. No
  example puts a real-looking key or password in a file, and **none reads a secret from
  `process.env`**; the examples that set `process.env` set a non-secret marker and delete it in
  `finally`.
- **Measurements.** State the **order** and "grows with the chain", never a duration or a
  ratio as a fact (D221); a table of numbers carries "one run on this machine, 4 CPUs".
  No test asserts a duration; the tenant timeout test uses a **default shorter than the
  tenant's** so a wrong implementation fails by status, not by time.
- **No `process.env` reads in the lab.** `serve-nest.mts` passes `process.env` to the host as
  the existing code does; the namespaces read only the `env` they are given.
- **Port 0 everywhere; stop only what you started, by pid.** Remove `examples/dist` after type
  checks.

## Facts to re-run (leads, not facts)

1. P1, P3, P4: the three `ConfigModule` behaviours of 5.6.2 to 5.6.4 (the `process.env` leak
   especially; it depends on the 12.1.2 implementation).
2. P5: the global-enhancer boot error text (Nest 12.8.0).
3. P6: the ALS reach table (middleware, interceptor, guard `enterWith`, filter).
4. P7: the ordering (timings are machine-dependent; the order is what is printed).
5. P8: the 401, 403, 404 and spoof table.
6. P9: the three leaky variants against the isolation tests.
7. P11: `nestjs-cls` 7.1.0, if the section mentions the run (else removed).

## Risks

- **Word budget.** Target 6,170 (D212); expected draft 5,700 to 5,980 and a fix pass of 200 to
  1,100 leave about 0 to 800 words under the 7,000 cap in the bad case. Mitigation: the key's
  hard stop, the trim order above. **Needs the author if the draft lands above 6,300.**
- **Nine concepts, nine sections, little room.** The `registerAs` section carries four terms and
  the tenant sections three each in 350 to 380 words. Mitigation: the trim order; the labs carry
  the code, the sections the runs.
- **The lab touches 13 files that closed chapters print.** Without chapter-state copies
  `check-blocks.mjs` fails. Mitigation: Lab A's first step saves them.
- **14 existing tests change.** The silent failure is a test that runs outside a tenant
  (`TenantNotResolvedError` at the repository). The Lab A writer changes the tests **before** the
  first green summary and reports the diff. A count that is not 123 is reported.
- **Timing claims.** P7's ratios moved between runs (x2.65 to x3.06 for the longest chain) and
  `load.mts` cannot see small effects. Mitigation: the order only, two runs shown, no assertion.
- **`@nestjs/config` mutates `process.env`.** Examples and tests that use it set `ignoreEnvFile`,
  `skipProcessEnv` and `load` closures, or delete what they set; a test that forgets leaks into
  the next one (the 5.6.4 symptom).
- **The root install pruned 212 packages (D215).** Typecheck and the Nest runner still pass;
  if a later chapter needs one of the pruned packages, it is **in the lockfile or it was not
  needed**: the packages were extraneous, not declared. Reported to the author.
- **Dotted tenant ids.** The registry is read as an object; the regex rejects dots; a writer
  who "improves" it to `get("tenants.<id>")` reintroduces the P3 bug.
- **The prefix wrapper is not isolation at the storage layer.** A class that imports the store
  file directly bypasses it; 5.6.10 says so and 5.7 replaces the wrapper with a port.

## Decisions taken in this plan (also in course/decisions.md)

- **D212** 16 files, **nine** core sections, 6,170 planned prose words (non-key 4,770 expected
  at 90 to 95%; key 1,400 with a hard stop at 1,450; about 650 left for the fix pass), under
  the author's 6,200 cap and the Part plan's 6,400.
- **D213** The lab replaces the plain `CONFIG` provider by `ConfigModule` (a deviation from the
  Part plan section 6 row 5.6 and section 8): `CONFIG` is `useExisting: getConfigToken("core")`,
  so no consumer changes.
- **D214** `ConfigModule` is configured hermetically: `ignoreEnvFile: true`, `skipProcessEnv:
  true` and `load` closures over the host's `env`; validation is Zod inside the namespaces and
  throws Part 04's `ConfigError`, which propagates as the original class (exit code 2 stays).
- **D215** `@nestjs/config` 12.1.2 is a root devDependency (exact; added by this plan, with a
  pruning of 212 extraneous packages) and an exact dependency of `acme-orders` (added by the Lab
  A writer). `nestjs-cls` 7.1.0 is named, run once in a probe, never a dependency.
- **D216** The tenant partition is a key prefix `<tenant>:<ref>` over the one borrowed
  `OrderStore`, behind `TenantOrders implements OrderRepository` (the only injector of the raw
  store tokens); not a directory per tenant; 5.7 replaces it with a port.
- **D217** The tenant is resolved by a second global guard from the verified principal; an
  empty ALS box is made by a middleware (`TenantBox`, mounted by `TenantModule`) and filled
  once by the guard. `x-tenant-id` is a claim that must agree (403 `TENANT_MISMATCH`); a
  tenant not in the registry is 403 `TENANT_DISABLED`.
- **D218** Public routes have no tenant: `current()` fails closed (throws), `peek()` serves logs
  and defaults.
- **D219** The tenant of an order body is data, not authority; the contract suite's `"t1"` body
  is left untouched.
- **D220** The per-tenant setting is `timeoutMs` only (the `HANDLER_TIMEOUT_MS` token stays the
  default, now from the `nest` namespace); the registry comes from `TENANTS_JSON` or a default
  of two tenants; the id regex is `^[a-z][a-z0-9-]{0,31}$`.
- **D221** `Scope.REQUEST` is built as a test fixture; the cost is measured in
  `examples/5.6/` with the sequential median loop and `server/bin/load.mts`; the book states
  the order and never a duration; no test asserts a duration.
- **D222** `nestjs-cls` is named and shown by one probe run only.
- **D223** A new stub fixture `tok-gus` (t-globex, staff) joins `tok-ana` and `tok-bo`.
- **D224** Target +23 tests (`test:nest` 100 to 123, 0 skipped); the shared suite file is
  unchanged; the Nest `contract.test.mts` wraps one fixture.
- **D225** `TenantModule` is `@Global`; `TenantOrders` is provided by `OrdersModule`; the
  export stream is opened lazily (the eager-readline bug is shown in 5.6.9 and Lab A).
- **D226** Mutation plan: about 60 lab mutants and about 30 exercise mutants; the P13 forecast
  (18 of 22 killed, then 22 of 22 after sharpening) is a forecast only.
- **D227** The `Scope.REQUEST` consequences are taught from runs: the global-enhancer boot
  error, the rebuilt unrelated controller, the constructor before the guard, `onModuleInit`
  never run for a dependent.
- **D228** The probe scripts (`run-probes.sh`, `mutants.sh`) are saved with their outputs under
  `examples/5.6/plan-probes/`; timing output `07` is machine-dependent and excluded from the
  identical-twice rule.
- **D229** The root `package.json` and lockfile change in this commit (D215) is the only
  change outside `course/` and `examples/5.6/`.

## Consequences

- **5.7** replaces `TenantOrders` by an `OrderRepository` port with three adapters; the
  tenant scoping moves into each adapter and the isolation tests become an **adapter contract
  suite run per tenant**; the transaction manager reads the tenant from `TenantContext`
  (ALS, 5.6.7). `TENANT_ID` regex and `TenantSettings` stay.
- **5.8** a job message **carries the tenant id** (ALS does not cross a queue) and the worker
  re-enters `TenantContext.run`; the leak through a shared cache is named.
- **5.9** an RPC envelope carries `requestId` and `tenantId`; ALS does not cross a process.
- **5.10** `serve-nest.mts` is the one place `process.env` is read; the production host adds
  `Logger`, `helmet` and CORS; `ConfigModule` stays hermetic.
- **6.8** compares row, schema and database isolation; the prefix wrapper is the row-level
  form.
- **Part 08** replaces the stub principal; `TenantGuard` reads `principal.tenantId` unchanged.
