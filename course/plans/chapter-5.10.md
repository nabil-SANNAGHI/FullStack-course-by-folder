# Chapter 5.10 — NestJS in Production: Observability, Performance & Upgrades

Status: approved (automatic, 2026-12-31)

Part: 05 (tenth and last chapter). Binding: course/plans/part-05.md (term ownership section 3,
allowed-before-taught section 4, lab arc section 6 row 5.10, risks section 9, decisions D1-D17),
the Chapter 5.1 to 5.9 outcomes (course/plans/chapter-5.1.md to chapter-5.9.md,
reviews/chapter-5.1.md to chapter-5.9.md, D18-D429) and course/plans/section-brief-part-05.md.
Written 2027-01-01 (UTC) on Node.js 26.15.1 (the pin in course/versions.md stays 26.14.0) against
the tree at HEAD `27fbbcf` ("Chapter 5.9 complete": `cd acme-orders && npm run test:nest`
**293 passed, 0 skipped**; `npm test` is 669 in `src/` then 293 Nest = 962). The lab prototype
(`examples/5.10/plan-probes/lab-prototype/`) ran the whole Nest suite and the shared contract
suites on a **copy**; `acme-orders/`, `server/src` and `api-express/src` were **not touched** by
this planning pass. Standing author delegation: approved automatically; every open decision took
the planner's recommendation and is logged in course/decisions.md as D430 to D445.

Prerequisites (cross-referenced, never re-taught): 3.7.10 (the health route), 3.11.3 and 3.11.9
(container, image, multi-stage Dockerfile), 4.2.15 (mutant), 4.8 (structured logging, redaction,
correlation id), 4.9 (the load script `server/bin/load.mts`, percentiles, throughput), 4.10
(`--cpu-prof`, flame graph), 4.11.3 to 4.11.6 (draining, shutdown order, liveness, readiness),
4.11.12 (the container run, PID 1), 5.1 (Express 4 to 5, the layer list), 5.3.2 (the container),
5.3.3 (decorators, metadata, `tsc`), 5.3.4 (`NestFactory`, `Logger`), 5.3.9 (lifecycle hooks),
5.5.9 (exception filters, `HttpAdapterHost`), 5.6.11 (the config and tenant lab), 5.8.10 (the
shutdown order of a queue), 5.9.7 (the ping check: the route it says is this chapter's). Forward
(one plain sentence each, "Chapter"): 6.x (connection pools under load), 8.x (tracing a request
across services), 9.6 (reliability patterns), **9.7 (metrics, traces, SLOs: OpenTelemetry is only
named here)**, 10.x (capstone).

## Scope

One idea carries the chapter: **a Nest application is not production-ready until it answers four
questions with evidence: what is it saying (logs), is it alive and ready (health), how does it
stop (shutdown), and what does it cost and what will an upgrade change (performance and
versions); each of those already has an owner in the Part 04 core, and the framework's job is to
join that owner, not to replace it**. The order follows what an operator meets. **First what the
process says** (one section): Nest's `Logger`, `LoggerService`, `bufferLogs`, and an adapter that
sends every Nest line through the Part 04 logger (JSON lines, redaction, request id).
**Then is it alive** (one section): `@nestjs/terminus` (`HealthCheckService`,
`HealthIndicatorService`) mapped onto the liveness and readiness of 4.11.6, one source for
`/readyz` and `GET /health/details`. **Then how it stops** (one section): `enableShutdownHooks`,
`app.close()` and the order against the 4.11 coordinator; the rule **one owner of the signal**.
**Then what it costs** (three sections): the **Fastify adapter against the Express adapter** (and
why a filter written for Express breaks), **the cost of a request through a Nest pipeline**
(`server/bin/load.mts` against both adapters; measured as server CPU per request, because the
load generator is the bottleneck), and **the cost of starting** plus one `--cpu-prof` of the lab
app. **Then shipping** (two sections): the **build for production** (`tsc`, `design:paramtypes`,
SWC named and run once, a three-stage `Dockerfile`), and **upgrading** (Nest 11 to 12 from the
official guide, a deprecation workflow, the TypeScript pin and why, a test that checks the
versions). **Last the decision** (one section): Express, Nest, Fastify or Hono. **Two labs**
assemble it into `acme-orders` (Lab A: the logger adapter, the readiness indicator and
`GET /health/details`, one owner of the signal, the startup row; Lab B: the adapters test, the
`Dockerfile`, the production-dependencies test, the upgrade checklist). Boundaries:
**metrics, traces, SLOs and OpenTelemetry are 9.7 (named here with registry facts only); load
balancers, Kubernetes and autoscaling are Part 08/9.x; database pools are Part 06; the
coordinator itself is 4.11 (reused, never rewritten)**. **Docker is needed by no test**: the
`Dockerfile` is checked by a static test, and it was built and run once in the plan probes
(P13c) with a throwaway daemon.

## Sources and what could not be fetched

Fetched on 2027-01-01 (status 200, saved in `examples/5.10/plan-probes/16-reading-output.txt`):
`nodejs.org/docs/v26.15.1/api/cli.md` (`--cpu-prof`, `--cpu-prof-dir`, `--throw-deprecation`,
`--no-deprecation`, `--trace-deprecation`, `--max-old-space-size-percentage`, `--watch`),
`.../http.md` (`server.close()`, `closeIdleConnections()`, `closeAllConnections()`), and from
`raw.githubusercontent.com`: the Nest documentation repository's `content/migration.md` (26
headings, the 11 to 12 guide) and the `nestjs/terminus` README. The npm registry (`npm view`) and
the **installed tarballs' typings and compiled sources** are the authority for every signature
and default. **Not reachable (the proxy refuses)**: docs.nestjs.com, fastify.dev, hono.dev,
swc.rs, opentelemetry.io, npmjs.com (403). A fact taken from those pages is written "recalled,
verify at <page>" and **never quoted**. Each core section ends its version box with the page to
verify (`https://docs.nestjs.com/techniques/logger`, `.../recipes/terminus`,
`.../fundamentals/lifecycle-events`, `.../techniques/performance`, `.../migration-guide`;
`https://fastify.dev/docs/latest/`; `https://hono.dev/docs/`; `https://swc.rs/`;
`https://opentelemetry.io/docs/languages/js/`).

**What is recalled and what is verified.** Verified by a run or a source read (allowed to be
stated as fact): every row of the table below (P1 to P16). **Recalled, verify at the page
named**: the wording of the official 11 to 12 guide beyond the 26 headings read in P10 (the
writer of 5.10.9 reads the raw file again and quotes **only headings and names**); SWC options
beyond the one `transformSync` call of P9; `nest build --builder swc` and `nest start --watch`
(named, not run: the CLI is not installed); OpenTelemetry's Node SDK (named only); Fastify's
plugin system and schema serialisation (named, one sentence each); Hono's routing and runtime
list (one run, P11; the rest recalled).

## Versions

Verified 2027-01-01 against the registry and a scratch install (`01-registry-output.txt`);
course/versions.md is updated by this plan commit.

| Package | Version | Notes (read from the registry, the install or the typings) |
| --- | --- | --- |
| `@nestjs/terminus` | 12.2.1 (npm `latest`) | ESM; `engines.node` `^20.19.0 \|\| ^22.12.0 \|\| >=24.0.0`; **no dependencies**; peers core and common `^11 \|\| ^12`, `rxjs`, `reflect-metadata` and 14 optional peers (ORMs, gRPC, axios, swagger); `TerminusModule.forRoot` options `errorLogStyle` (`"pretty"` or `"json"`), `logger`, `gracefulShutdownTimeoutMs` (default 0); exports `HealthCheck`, `HealthCheckService`, `HealthIndicatorService` and the built-in indicators; **the legacy `HealthIndicator` and `HealthCheckError` are not exported** |
| `@nestjs/platform-fastify` | 12.8.0 | dependencies `fastify` 5.12.10, `@fastify/cors`, `@fastify/formbody`, `@fastify/middie`, `find-my-way`, `light-my-request`; peers core and common `^12.0.0`; `@fastify/static` `^10.1.10` and `@fastify/multipart` `^10.1.0` (optional) |
| `fastify` | 5.12.10 | `engines` not declared; 15 runtime dependencies; 3,063 KB unpacked (P11) |
| `@nestjs/core` 12.8.0 against 11.2.16 (`legacy`) | 12.8.0 | `type: module` against CommonJS; `engines.node >= 20` in both; `@nestjs/platform-express` 11.2.16 depends on `express` **5.2.1**, 12.8.0 on **5.3.0** (so "Express 5 under the adapter" is **not** an 11 to 12 change); dist-tags `latest` 12.8.0, `legacy` 11.2.16, `next` 12.0.0-alpha.7 (P10) |
| `@nestjs/cli` 12.1.0, `@nestjs/schematics` 12.1.0 | 12.1.0 | the CLI depends on `typescript` `~6.0.2`; schematics `engines.node` `^22.22.3 \|\| ^24.15.0 \|\| >=26.0.0`, peer `prettier` only; **named, never installed in the repository** |
| `typescript` | 6.0.3 (pin kept) | `latest` is 7.1.2; the CLI pins `~6.0.2`, `typescript-eslint` 8.79.0 peers `>=4.8.4 <6.1.0` (P10) |
| `@swc/core` 1.16.32, `@swc/cli` 0.8.2 | named; `@swc/core` run **once** in a scratch folder (P9) | `transformSync` with `legacyDecorator` and `decoratorMetadata` emits `design:paramtypes`; SWC reports no type error. Not a repository dependency |
| `hono` 5.0.7, `@hono/node-server` 2.2.0 | named; `hono` run once (P11) | zero runtime dependencies; `engines.node >=22.12.0`; `app.request()` returns a web `Response`. Root `devDependency` added by the 5.10.10 writer (D442) |
| `nestjs-pino` 5.3.2, `pino` 10.4.0 | named only | the common alternative to the lab's adapter (5.10.2 says why the lab does not use it) |
| `@nestjs/observe` 0.3.32, `@opentelemetry/sdk-node` 0.303.0, `@opentelemetry/instrumentation-nestjs-core` 0.74.0 | named only | `@nestjs/observe` peers core `^11 \|\| ^12`; registry description "Observability and APM agent for NestJS - traces, runtime metrics and custom metrics"; 9.7 owns the topic |
| Docker (local daemon) | throwaway `dockerd` with its own data root (P13c) | image `node:26.14.0-bookworm-slim`, **the digest of `server/Dockerfile`**; inside this sandbox the build needs `--network host` and the proxy CA copied into the context (probe script only; the `Dockerfile` is unchanged) |

Where they live: `@nestjs/terminus` becomes a **dependency of `acme-orders`** (Lab A);
`@nestjs/platform-fastify` 12.8.0 and `fastify` 5.12.10 become **exact `devDependencies` of
`acme-orders`** (Lab B: they are used by tests only) **and** root `devDependencies` for
`examples/5.10/` (added by the **5.10.5 writer**, the first section that runs them);
`@nestjs/microservices` **moves from `devDependencies` to `dependencies`** (Lab B, D439: a finding
below). **This plan commit installs nothing in the repository** (the probes use a scratch
install, `plan-probes/install-scratch.sh`). The Lab writers run `npm install --save-exact ...`
and record the lock-file change in the section log (D432).

## Verified facts already in hand (plan probes; leads, not facts)

All on Node v26.15.1; every probe ran **twice with identical output** (`*-output.txt` and
`*-output-run1.txt`, `cmp` equal; temp names stripped, no port, no pid, no duration printed; the
numbers of P7 and P8 go to `*-samples.txt` twins and are quoted as **two numbers**, never as a
range, as 5.9 did). `bash examples/5.10/plan-probes/run-probes.sh [suffix]` reruns P1 to P11 and
P16; `lab-prototype/{apply-and-run,lab-extras,docker-evidence,mutants}.sh` rerun P5, P12, P13, P14
and P15.

| # | Fact | Saved run |
| --- | --- | --- |
| P1 | Versions of the table resolve exactly. **`LoggerService` is `log`, `error`, `warn` and the optional `debug`, `verbose`, `fatal`, `setLogLevels`**; `ConsoleLoggerOptions` has `logLevels`, `timestamp`, `prefix`, `json`, `colors`, `context`, `forceConsole`, `compact`, `maxArrayLength`, `maxStringLength`, `sorted`, `depth`, `showHidden`, `breakLength`, **`structuredParams`, `flattenParams`, `redact`**; `NestApplicationOptions` has `logger`, `bufferLogs`, `abortOnError`, `autoFlushLogs`, `forceCloseConnections`, **`return503OnClosing`**, `bodyParser`, `instrument`, `preview`, `snapshot`; `enableShutdownHooks(signals?, options?)` with **`ShutdownHooksOptions.useProcessExit`**; called with no list it listens to **every** `ShutdownSignal` (11 names: `SIGHUP`, `SIGINT`, `SIGQUIT`, `SIGILL`, `SIGTRAP`, `SIGABRT`, `SIGBUS`, `SIGFPE`, `SIGSEGV`, `SIGUSR2`, `SIGTERM`); `Logger` has the static `flush`, `attachBuffer`, `detachBuffer`; `HealthIndicatorSession` has `up`, `down`, `degraded`, `attempt`, and `HealthCheckAttempt` has `withTimeout`, `withData`, `cacheFor`, `degradedAfter`, `degradedOnFailure`; `HttpAdapter` declares `reply`, `status`, `setHeader`, `getRequestUrl`, `getRequestMethod`, `isHeadersSent` | `01-registry-output.txt` |
| P2 | **Logging.** A `LoggerService` receives `log("msg", "Ctx")` and `error("boom", "STACK", "Ctx")`; **with one extra string that string is the context** (`error("boom", "Ctx")`); `new Logger("Local")` appends its context. `bufferLogs: true` plus `useLogger(x)`: the recorder receives **all 5** lines Nest wrote from the start (`Starting Nest application...`, the `InstanceLoader` lines); without `bufferLogs` the first 2 went to the console and the recorder got 3; `logger: false` plus `useLogger` also gets 3; **`bufferLogs: true` and no `useLogger`: the recorder gets 0 and the default logger prints the 5 held lines** (so the buffer is flushed by `useLogger` or `app.init()`, and the default logger is what remains). `Logger.overrideLogger` is **process-global**, so each case runs in a child process. v12's `ConsoleLogger` with `json: true` nests extra parameters under `params`; `flattenParams` spreads them; `structuredParams: false` makes a non-string message an object; `redact` prints `[REDACTED]` | `02-logging-output.txt` |
| P3 | **Terminus.** A `200` body is `{"status":"ok","info":{...},"error":{},"details":{...}}`; a failing check is `503` with `status: "error"` and the reasons under `error`; the header is `cache-control: no-cache, no-store, must-revalidate`; an indicator whose `attempt` throws is `down` with the message; `withTimeout(20)` gives "timeout of 20ms exceeded"; a check made from `onApplicationShutdown` reports `shutting_down`; **`HealthCheckExecutor.beforeApplicationShutdown` sleeps `gracefulShutdownTimeoutMs` only when the signal is `SIGTERM`** (none under `app.close()` without a signal); export list as in P1 | `03-terminus-output.txt` |
| P4 | **Shutdown under a real `SIGTERM` in a child.** Hook order: `onModuleDestroy`, `beforeApplicationShutdown SIGTERM`, `onApplicationShutdown SIGTERM`, then **the child ends with `signal=SIGTERM`** (Nest removes its listener and re-raises the signal; `useProcessExit` exits 0 instead). **The Express adapter drains**: a request in flight when the signal arrives is answered `200 done`, and the handler finishes between the two hooks (source: `markShuttingDown`, `Connection: close`, opt-in `forceCloseConnections`, `return503OnClosing`); an idle keep-alive connection does not block the exit. With Terminus `gracefulShutdownTimeoutMs: 1` the log shows "Received termination signal SIGTERM", "Awaiting 1ms before shutdown", "Timeout reached, shutting down now" between the hooks. **A throwing `onModuleDestroy` is logged through `Logger.error` and shutdown continues.** **A hook that never resolves, then a second `SIGTERM`: Nest ignores the second signal** (`receivedSignal` guard in `nest-application-context.js`); the process lives until the parent kills it. **The coordinator of 4.11 exits at once on a second signal.** `shutdown()` is at-most-once per cycle (12.8.0) | `04-shutdown-output.txt` |
| P5 | **Two owners of the signal, on the real `startApp` (the lab copy).** The coordinator alone: its steps in order (`not ready`, `drain`, `store`, `nest`), the row `api-nest stopped` with `signal=null` (Nest's hook ran inside the coordinator's `nest` step, **no signal name**), exit 0. **With `enableShutdownHooks()` switched on as well**: Nest's hooks run with `signal=SIGTERM`, the coordinator runs its steps, and the process ends with code 0 or 1 **by a race** between them (two runs gave both); **with a readiness grace longer than Nest's hooks the coordinator's own second-signal rule fires (`second signal: exit now`), exit 1, and its `drain` and `store` steps never run.** Only the stable lines are printed | `13b-lab-extras-output.txt` |
| P6 | **Adapters.** An Express-form filter (`response.status(n).json(body)`) works on Express; **on Fastify it answers `500 {"statusCode":500,"message":"Internal server error"}`** (the reply has no `json`, `set` or `writeHead`). The **`HttpAdapterHost` neutral filter** (`adapter.setHeader`, `adapter.reply(response, body, status)`) gives **identical 418 and 404 bodies on both**. `x-powered-by: Express` only on Express; the JSON content type is the same | `06-adapters-output.txt` |
| P7 | **Request cost, measured as server CPU per request** (`process.cpuUsage()` read from the server process, divided by the requests served; two runs, stable to within a few microseconds): `node:http` **38 and 40**; Express **70 and 70**; Fastify **46 and 46**; Nest on Express bare **79 and 80**; Nest on Express with a pipeline of 2 guards, 3 interceptors and 1 pipe **99 and 109**; Nest on Fastify bare **58 and 57**; Nest on Fastify with the same pipeline **74 and 76** (microseconds per request). **The single-process load generator saturates at about 8 to 12 thousand requests per second whatever the server, so client throughput cannot separate the servers** (the numbers are flat across configurations): the lesson "measure the measurer" is the 5.10.6 step 7. The gap between Nest and the bare server is about 0.02 to 0.03 ms per request | `07-request-cost-output.txt`, `07-request-cost-samples.txt` |
| P8 | **Startup.** A Nest application boots in **about 105 and 110 ms with 10 providers, 117 and 112 with 100, 145 and 143 with 1,000, 209 and 207 with 3,000** (a fixed cost of about 100 ms plus about 0.03 ms per provider: the providers are not the cost). Import time of the packages: `express` 37 and 37 ms, `fastify` 33 and 35, `@nestjs/platform-express` 19 and 17, `@nestjs/platform-fastify` 13 and 12, `@nestjs/terminus` 17 and 17. One `--cpu-prof` of a 1,000-provider boot, busy time by package: node internals 48 and 49 percent, `@nestjs/core` 14 and 15, `@nestjs/common` 3 and 4 (the stable claims only are printed in the book) | `08-startup-output.txt`, `08-startup-samples.txt` |
| P9 | **Build.** `tsc` (the decorator options of `acme-orders`) emits `design:paramtypes`; **SWC (`@swc/core` 1.16.32, `legacyDecorator` plus `decoratorMetadata`) emits it too, and emits it only when `decoratorMetadata` is on**; a `number` assigned a string is `TS2322` from `tsc` and **nothing** from SWC (a separate `tsc --noEmit` is the type check) | `09-build-output.txt` |
| P10 | **Upgrade.** Registry metadata of `@nestjs/core` 11.2.16 against 12.8.0 (table above); the CLI and schematics constraints; **6 `@deprecated` declarations in the installed typings of `@nestjs/common` and `@nestjs/core`** (`ParseArrayOptions`, a `message?` option, `attachRootInquirer`, `getAllFilteredMethodNames`, `getRootInquirer`, `scanFromPrototype`); the 26 headings of the official guide (Upgrading packages, Node.js requirements, ESM packages, New project defaults, Testing stack, Linting defaults, Route decorator schemas, Standard Schema serialization, GraphQL IDE configuration, GraphQL subscriptions transport, NATS v3, Fastify plugins, **Lifecycle hook ordering**, **`@Optional()` is no longer inherited by a redeclared constructor**, class-validator and class-transformer, Config module, **Terminus module**, Webpack deprecation in CLI workflows, New CLI commands and flags, Route conflict diagnostics, Machine-readable error codes, **Structured logging params**, **Native observability support**, Other notable release changes, Switching your project to ESM, Moving your own code to ESM); **Node's own switches** for a team's deprecations, run in a child each: no flag prints the warning, `--no-deprecation` hides it, `--throw-deprecation` ends the process with exit 1 | `10-upgrade-output.txt` |
| P11 | **Choosing.** Runtime dependencies: Express 28, Fastify 15, Hono 0, `@nestjs/core` 6, `@nestjs/common` 5; unpacked sizes 75, 3,063, 697, 966 and 625 KB; Hono's `app.request("/items/42")` returns `200 {"id":"42"}` with no server, and a path with no route `404 404 Not Found`; the result is a web `Response`; the Node adapter is a separate package (`@hono/node-server` 2.2.0) | `11-choose-output.txt` |
| P12 | **The clinic case.** The details route **without its catch**: while draining `/readyz` is `503`, and `GET /health/details` is **`503 {"error":{"code":"INTERNAL"}}`**: Terminus throws an `HttpException`, and the global `AppExceptionFilter` of 5.5.9 turns what it does not know into the contract's `INTERNAL`, so the body Terminus built is lost | `13b-lab-extras-output.txt` |
| P13 | **The lab prototype (a copy).** (a) Type-check 0 errors; **325 Nest tests pass, 0 fail, 0 skipped** (293 + 32): Lab A 20 (`nest-logger` 9, `nest-boot-log` 3, `health-details` 5, `shutdown-owner` 3), Lab B 12 (`adapters` 3, `upgrade-checklist` 4, `dockerfile` 3, `production-deps` 2); the shared contract suites unchanged (Part 04 server 21/21, Express 24/24). (b) **The negative control of `production-deps`**: against the `package.json` of today (`@nestjs/microservices` in `devDependencies`) it fails (`fail 1`, `pass 1`). (c) **The image, built and run**: `npm ci --omit=dev` stage, `USER node`, `docker run`: `/livez` `{"status":"ok"}`, `/readyz` `{"status":"ready"}`, `/health/details` with the Terminus body, the user is `node`, PID 1 is `node`, no `typescript` in the image, **`docker stop` exits 0 with the coordinator's rows in order** (`shutdown started`, `not ready`, `drained`, `drain`, `store`, `api-nest stopped`, `nest`) | `13a-lab-output.txt`, `13b-lab-extras-output.txt`, `13c-docker-output.txt` |
| P14 | **Mutation forecast: 43 hand-written mutants of the prototype, serial, each under `timeout`: 38 killed, 5 survived, 0 hung, 0 not applied** (two identical runs). Survivors: `o-graceful-timeout-on` (no test pins `gracefulShutdownTimeoutMs: 0`), `h-close-twice` (no test closes the host twice), `s-signal-always-null` (the stop row's signal is never asserted with a signal), `d-no-healthcheck` (the `Dockerfile` test accepts a commented `HEALTHCHECK`), `d-floating-base` (the image test does not pin the digest). **The Lab writers add an assertion for each** (no new test file; at most +5 tests, D443) | `14-mutants-output.txt`, `lab-prototype/mutants.py` |
| P15 | **One `--cpu-prof` of the lab app under `load.mts`** (`GET /health`, 5,000 requests, 16 at a time, profile written at exit 0 when the coordinator stops the child): busy time by package, stable claims only: `express`, `@nestjs/core`, `api-nest` and `server` (the Part 04 code) all appear, node internals lead, the app's own code is a few percent or less; the shares go to a sample file | `13b-lab-extras-output.txt` |
| P16 | Which documentation hosts answered (above); the migration guide has a section **"Express graceful shutdown"** (one line: the Express adapter now drains in-flight requests on shutdown, which P4 ran) | `16-reading-output.txt` |

### Plan facts that the probes contradict or extend (the Part plan or a closed section said otherwise)

1. **The Part plan lists "Express 5 under the adapter" as an 11 to 12 change.** P10: Nest 11's
   `@nestjs/platform-express` already depends on Express **5.2.1**; 12.8.0 on 5.3.0. The change
   that matters is **ESM-only packages** (11 is CommonJS, 12 is `"type": "module"`; a CommonJS app
   still runs them by `require(esm)` on the Node floors below). 5.10.9 says so and D440 records it.
2. **The Part plan says 10 core sections, 17 files and 6,500 words.** The task for this chapter
   is **9 core, 16 files, 6,200 words** (the 5.9 shape): the Part plan's ten topics fit nine
   sections by joining "request cost" with the adapter measurement only where they share a run
   (5.10.5 is the adapter and the filter that breaks; 5.10.6 is the cost ladder) and dropping the
   separate "security" section: the security step lives in each section's step 9 (D430).
3. **`enableShutdownHooks` does not add "the order" to a coordinated app; it adds a second owner.**
   P5: under `startApp` Nest must stay off signals and be closed by the coordinator's `nest` step;
   with both on, the exit code is a race and a second signal can skip `drain` and `store`. 5.3.9
   promised "the order"; 5.10.4 pays it with this.
4. **"The production image needs `@nestjs/microservices` declared" is a declaration finding, not
   a crash.** The lock file marks it `devOptional` and `npm ci --omit=dev` **installs it anyway**
   (P13: a dry run on the live `package.json` adds it; the image built with it in
   `devDependencies` ran). The image works **by an accident of npm's peer resolution**; the
   declaration is wrong, and Lab B's test pins the declaration (its negative control fails on
   today's file). The chapter says exactly this, never "the image would crash" (D439).
5. **Client throughput cannot rank servers here** (P7): the course's load script is one process
   and saturates first. The chapter reports server CPU per request and says why.
6. **Terminus v12 has no legacy `HealthIndicator` class** in its exports (P1); every indicator is
   written with `HealthIndicatorService`. A reader meeting v11 code sees `extends HealthIndicator`
   and `HealthCheckError`: 5.10.3 names both and says they are gone.
7. **Boot narration is info-level in Nest and would fill a production log**: the adapter logs
   Nest's boot contexts (`NestFactory`, `InstanceLoader`, `RoutesResolver`, `RouterExplorer`,
   `NestApplication`) at `debug` (D433); a lab test pins it both ways.

## Sections (16)

Sixteen files, the anatomy of 5.1 to 5.9 (one why, **nine** core, two labs, clinic, exercises,
one questions file, one answers file): `5.10.01` to `5.10.16`, written to
`book/05-express-nestjs/`. The word target is **6,200** (D430); **ceilings are +8% of the target,
decided here so the fix pass need not raise them**.

| # | Section | File | Anatomy item | Words | Ceiling |
| --- | --- | --- | --- | --- | --- |
| 1 | Why this matters, objectives, prerequisites | 5.10.01-why-this-matters.md | 1, 2 | 190 | 205 |
| 2 | What the process says: `Logger`, `LoggerService`, `bufferLogs` and an adapter | 5.10.02-logging-in-nest.md | 3 | 390 | 421 |
| 3 | Is it alive and ready: Terminus over the Part 04 probes | 5.10.03-health-with-terminus.md | 3 | 380 | 410 |
| 4 | How it stops: `enableShutdownHooks`, `app.close()` and the coordinator | 5.10.04-shutdown-in-nest.md | 3 | 390 | 421 |
| 5 | Express or Fastify adapter, and the filter that breaks | 5.10.05-express-or-fastify-adapter.md | 3 | 360 | 389 |
| 6 | What a request costs: the pipeline, measured | 5.10.06-what-a-request-costs.md | 3 | 340 | 367 |
| 7 | What starting costs, and one profile | 5.10.07-startup-cost-and-profiling.md | 3 | 340 | 367 |
| 8 | Building for production: `tsc`, SWC named, the image | 5.10.08-building-for-production.md | 3 | 350 | 378 |
| 9 | Upgrading Nest: 11 to 12, deprecations, the TypeScript pin | 5.10.09-upgrading-nest.md | 3 | 370 | 400 |
| 10 | Express, Nest, Fastify or Hono | 5.10.10-choosing-a-framework.md | 3 | 330 | 356 |
| 11 | Guided lab A: the logger, the health route and one owner of the signal | 5.10.11-lab-production-wiring.md | 4 | 380 | 410 |
| 12 | Guided lab B: adapters, the image and the upgrade checklist | 5.10.12-lab-adapters-build-upgrade.md | 4 | 370 | 400 |
| 13 | Common mistakes and debugging clinic | 5.10.13-common-mistakes.md | 5 | 230 | 248 |
| 14 | Exercises (6) | 5.10.14-exercises.md | 6 | 130 | 140 |
| 15 | Interview (10) and quiz (9) | 5.10.15-interview-quiz.md | 7, 8 | 250 | 270 |
| 16 | Summary, cheat sheet, further reading, answer key | 5.10.16-summary-answer-key.md | 9, 10 | 1,400 | 1,450 (hard stop) |

Total **6,200** prose words (headings count), **under the 7,000 hard cap** (190+390+380+390+360+
340+340+350+370+330+380+370+230+130+250+1,400 = 6,200). The 5.8 and 5.9 lessons applied: sections
land at 90 to 95% of target, so the **non-key sections total 4,800** and are expected to land at
about 4,350 to 4,560; **steps 2 (intuition) and 6 (what if) are written in the first draft of every
core section, in one or two sentences each, and counted in the targets** (the table of pictures
below fixes them); the key at 1,400 to 1,450; **expected draft 5,800 to 6,050; the chapter must
land at or below 6,300 before review and at or below 6,950 after it**. **The key's hard stop is
1,450 words of prose: if its prose would pass 1,450, its writer reports before writing more.**
Writers land on target; the +8% ceilings are not raised later.

**Trim order** if the chapter lands over 6,300 after the writers return (never merge a core
section away; each teaches one idea): (1) 5.10.11 and 5.10.12 keep only the arithmetic and the run
summaries (the files carry the code); (2) 5.10.10 to a decision list of four and one printed run
of Hono; (3) 5.10.9's Nest 11 to 12 list to the six items that change code (ESM, Node floor,
lifecycle ordering, `@Optional`, Terminus, Jest); (4) 5.10.7 keeps the boot ladder and one
sentence on the profile; (5) 5.10.8's image paragraph to three sentences (keep the `tsc` and SWC
runs); (6) 5.10.2's `ConsoleLogger` JSON paragraph to one sentence (keep the recorder run).

All sixteen files are **generated** from committed templates as 5.1 to 5.9 did (D18, D47, D83).
**D262's `closedAt` rule, applied again (this plan commit does it, D431)**:
`examples/5.9/check-blocks.mjs` now has `const closedAt = "27fbbcf"` (the Chapter 5.9 close), so a
closed 5.9 section can never print a live file that Lab A or B changes. The 5.10 scaffolding is
**already in this plan commit**: `examples/5.10/{build-section.mjs, build-key.mjs,
check-blocks.mjs, samples.mjs, templates/, chapter-state/}` (`build-key.mjs` skips until
`examples/5.10/key-template.md` exists; `check-blocks.mjs` has `closedAt = null` until the first
Part 06 commit sets it and reads the chapter-state folders of 5.1 to 5.10; the checkers of 5.1
to 5.9 also read `examples/5.10/chapter-state`); `"5.10/**"` is in the `exclude` of
`examples/tsconfig.json`, `5.10/**/*.mts` is in `examples/tsconfig.nest.json`'s `include` (so
`tsconfig.nest.build.json`, which extends it, builds 5.10 too: **the guard of D362 applies: an
example that imports `acme-orders` must be added to `tsconfig.nest.build.json`'s `exclude` the
day it is written, and `typecheck:examples` fails otherwise**), and
`scripts/typecheck-examples.mjs`'s Nest pattern is
`examples/{5.3,5.4,5.5,5.6,5.7,5.8,5.9,5.10}/**/*.mts`. Every generated file starts with
`[//]: # (Generated by build-section.mjs from templates/...; edit it.)`. CLAUDE.md and
course/style-guide.md already say "4.7-5.x": **no edit to either**.
`examples/5.10/plan-probes/` is all `.txt`, `.sh`, `.py` and `.mts.txt`: ignored by every config.

### Running the Nest examples (D135, reused)

`node scripts/run-nest-example.mjs examples/5.10/<file>.mts`. **Examples that fork a child**
(5.10.4's signal runs, 5.10.7's profile) run the compiled file of themselves with an argument
(`process.argv[1]`), as P4 and P5 do, send the signal to the pid `spawn` returned, and kill a
stuck child by that pid. **Examples that measure** (5.10.6, 5.10.7) print only stable lines and
write their numbers to `*-samples.txt` (two runs); the book quotes **two numbers** through
`{{name}}` ranges of `examples/5.10/samples.mjs`. **No example prints a port, a pid, a path, a
date or a duration.** Examples set `{ logger: false, abortOnError: false }` when they do not
show the logger.

### Section detail

Each core section follows the nine teaching steps of course/style-guide.md section 2, with the
lessons of the 5.1 to 5.9 reviews: **step 1 states what breaks (a symptom the reader would
see)**, **step 2 is the intuition in the table below (one or two sentences, before the
definition)**, **step 6 is a one-line what-if with its saved output**, **step 7 is a real
broken-code walkthrough with a saved run in every core section**, **a `::: version` box in every
core section**, every term defined or cross-referenced before use (the "Terms" table fixes where;
**"gate" is 5.8.2's; "opens" is 5.8.12's; "sample" is 4.9's**), **no cause stated as fact without
a saved run or a quoted source line**, **every API an example or an exercise uses is taught
earlier in this chapter or in a closed one** (the writer greps the book), **every cut copy or
helper a section's examples depend on is printed in the first section that uses it** (the 5.7
F-1 lesson: the cost examples print the pipeline they time in 5.10.6, and the Fastify example
prints the filter it breaks in 5.10.5), and **every cross-reference to a file names the file**
(the 5.8 F-16 lesson). A claim about a Nest, Terminus or Node default **names the typing line,
source line or saved run that shows it** (the 5.9 review's F-lessons). Examples live in
`examples/5.10/`, type-check with `npm run typecheck:examples`, and are run twice with identical
saved output (`probe-*.sh`). **Timing is never printed and never waited on**: a wait is for an
event (a row, a status, a reply); a measurement is a server CPU figure in microseconds per
request, quoted as two saved numbers, **and a test asserts shape, never a number** (D437).
**Routes are reserved before examples use them**: `GET /livez`, `GET /readyz` (Part 04's,
unchanged), **`GET /health/details`** (staff only, Terminus body), and the existing `GET /health`
of 5.3 used as the load target; no example invents another.

| # | Core section | Step 2 (intuition) | Step 6 (what if, with its run) | Step 7 (broken run) |
| --- | --- | --- | --- | --- |
| 2 | logging | one house style for every letter the office sends, including the ones the building itself writes | `bufferLogs: true` with no `useLogger` (P2: the held lines go to the default) | the first two boot lines lost to the console without `bufferLogs` (P2) |
| 3 | health | the open sign on the door against a nurse taking your pulse: the sign answers fast, the nurse tells you why | a check whose `attempt` throws, and `withTimeout(20)` (P3) | the details route without its catch: Terminus's 503 becomes `INTERNAL` (P12) |
| 4 | shutdown | two doormen locking up the same shop: each one is right, together they lock each other out | `useProcessExit` on a lone owner (P4: exit 0 instead of the signal) | both owners on; a long grace and a second signal (P5) |
| 5 | adapters | the same plug in a different socket: the appliance works only if it does not reach behind the wall | the neutral filter on both adapters (P6) | the Express-form filter on Fastify: `500` (P6) |
| 6 | request cost | weighing the van, not the parcel: count what the server spends per parcel, not how fast the delivery driver runs | the same pipeline, on each adapter (P7) | reading client throughput: flat across servers (P7) |
| 7 | startup | a restaurant's opening time: setting tables is cheap, unlocking the building is the fixed cost | 3,000 providers against 10 (P8) | blaming the providers for the boot time (P8: 0.03 ms each) |
| 8 | build | a translator who checks grammar against one who only translates | `decoratorMetadata` off in SWC (P9) | SWC accepts a type error (P9) |
| 9 | upgrade | changing the engine of a moving car: read the service notes, then change one thing at a time | `--throw-deprecation` on a team's own warning (P10) | a companion that still peers the old major (`upgrade-checklist` negative case) |
| 10 | choosing | choosing a vehicle by the trip, not by the brochure | Hono's `app.request` with no server (P11) | choosing by a benchmark the generator cannot resolve (P7) |

1. **Why this matters, objectives, prerequisites** (190). Scenario with symptoms: the service
   runs in a container and at 3 a.m. the log has three formats (Nest's colourful lines, the
   service's JSON, a crash as plain text); the orchestrator kills it mid-request because two
   parts of the process both think they own `SIGTERM`; a load test says "Fastify is 40% faster"
   and the team rewrites an adapter; an upgrade lands and a hook runs in a new order. Objectives
   (10 verbs, each tied to a section) and prerequisites as the list above. Says once that
   **timings are measured as server CPU per request, quoted as two saved numbers, never asserted**,
   and that **no port, pid or path is printed**.
2. **What the process says** (390). Step 1 symptom: three log formats in one stream. Define
   **`Logger` (Nest class)**, **`LoggerService`** (the interface: `log`, `error`, `warn`, optional
   `debug`, `verbose`, `fatal`: P1), **`bufferLogs`** and **`useLogger`** (P2: five lines held and
   replayed), **context** (the last string argument: P2), **adapter (logger sense)** over the
   Part 04 logger (`createLogger` of 4.8: a cross-reference, not a re-teach). Runs: a recorder
   `LoggerService` receiving `log` and `error` with their arguments; the buffer cases; `json:
   true` on v12's `ConsoleLogger` (`params`, `flattenParams`, `redact`: one sentence each, P2) and
   why the lab does **not** use it (one redaction list and one request id already exist in Part
   04). Prints `NestLogger` (the `split` of params and the level mapping) from the lab and its
   nine tests' names. Step 9: a secret in a logged object is redacted by the **Part 04**
   redaction, pinned by a test; boot narration at `debug` (plan fact 7). Version box: the
   `fatal` method, the `structuredParams` option (v12, P1); verify at docs.nestjs.com/techniques/logger.
   `nestjs-pino` named with its version (D441).
3. **Is it alive and ready** (380). Step 1 symptom: `/readyz` says ready while `/health` says
   "ok" for a dead database; or two routes answer differently. Define **Terminus** (the package),
   **health check** (Nest sense: a function list run by `HealthCheckService.check`),
   **indicator** (`HealthIndicatorService.check(key)`, then `up`, `down`, `attempt`: P1, P3),
   **liveness** and **readiness** (cross-reference 4.11.6, never re-taught). Runs: the `200`/`503`
   bodies and the cache header (P3); a throwing `attempt`; `withTimeout(20)`. Prints
   `ReadinessIndicator` (one source: the coordinator's `Health.snapshot()`, so the two routes cannot
   disagree) and `HealthDetailsController` (staff only; the catch that keeps Terminus's 503,
   P12). The **mapping** is the section's table: liveness stays `/livez` (Part 04, no dependency
   checked), readiness stays `/readyz`, Terminus serves the **detail** for a human. Step 9: the
   details route names internals, so it needs a staff token (a lab test: 401, 403, 405);
   Terminus's own `gracefulShutdownTimeoutMs` is left at 0 because the coordinator's "not ready"
   step owns that wait (P3: it only sleeps on `SIGTERM`). Version box: the v11 `HealthIndicator`
   and `HealthCheckError` are **removed** (P1, plan fact 6); the `timeout` option of the built-in
   indicators is deprecated (migration guide, P10 headings: recalled, verify).
4. **How it stops** (390). Step 1 symptom: a deploy drops requests, or the process outlives its
   grace period. Define **`enableShutdownHooks`** (what it does: one listener per signal, P1, and
   re-raises the signal: P4), **`app.close()`** (runs the hooks once: P4), **signal owner**
   (the rule: one), and the **order** in a coordinated app (P5). Runs (child processes, a real
   `SIGTERM`): the hook order; the in-flight request finishing between the two hooks (the Express
   adapter drains: source lines named); a throwing `onModuleDestroy`; the never-resolving hook and
   a second signal (Nest ignores it); the coordinator alone and both owners (P5). Prints the
   host's `close()` and the `nest` step and the test that counts `process.listenerCount` (Nest
   adds none under `startApp`). Step 8: Nest-only app (`enableShutdownHooks` is right) against a
   coordinated app (Nest stays off). Step 9: a never-resolving hook is a deadline problem: the
   coordinator's deadline is the guard; Nest has none. Version box: `useProcessExit`,
   `return503OnClosing`, `forceCloseConnections`; "the Express adapter drains" is **new in 12**
   (migration guide heading "Express graceful shutdown": recalled, P16 confirms the heading).
5. **Express or Fastify adapter** (360). Step 1 symptom: the filter of 5.5.9 answers `500` after
   the adapter is swapped. Define **platform adapter** (cross-reference 5.3.4), **Fastify**
   (one paragraph: a Node HTTP framework; `fastify` 5.12.10, 15 dependencies, P11),
   **`HttpAdapterHost`** (cross-reference 5.5.9), and the **neutral filter** (adapter calls only).
   Runs: the same `/orders`-like route on both adapters (status, content type, `x-powered-by`); the
   Express-form filter on Fastify (`500`); the neutral filter on both (identical). Prints the two
   filters side by side. Step 8: what is **not** portable: Express middleware and
   `response.status().json`; `@fastify/*` plugins in place of Express middleware (named:
   `@fastify/static` and `@fastify/multipart` at the v12 peer ranges, P1). Step 9: pin the adapter
   in a test (the lab's `adapters` test); a new adapter is a new security review (headers, body
   limits). Version box: `platform-fastify` 12.8.0 and `fastify` 5.12.10; verify at fastify.dev.
6. **What a request costs** (340). Step 1 symptom: "Fastify is faster" from a load test that
   shows the same throughput everywhere. Define **server CPU per request** (`process.cpuUsage()`
   of the server process divided by requests served) and **the measurer** (the load generator:
   4.9.x's script is one process). Runs: the ladder of P7 (`node:http`, Express, Fastify, Nest on
   each, bare and with the pipeline of three interceptors, two guards, a pipe): printed as a
   table of two runs; the client throughput flat across rows. The cost of Nest over a bare server
   is about 0.02 to 0.03 ms a request; a pipeline adds about the same; the database is a thousand
   times that. Step 9: a response schema's cost (5.4.10 promised: not measured here either: one
   sentence, the lab does not serialise through a schema on the hot path) and the layer list of
   5.1.2 (one sentence). Prints the timed pipeline (a cut copy in `examples/5.10/`).
   Version box: `load.mts` reports; it does not rank (4.9).
7. **What starting costs, and one profile** (340). Step 1 symptom: the container takes a second
   to become ready and someone blames decorators. Define **boot time** (the time to `init`) and
   **import time** (P8). Runs: 10, 100, 1,000 and 3,000 providers (the fixed cost dominates: two
   saved numbers each); the import times of the four packages; one `--cpu-prof` of a 1,000-provider
   boot and of the lab app under `load.mts` (P8, P15), busy time by package (stable claims: node
   internals lead, `@nestjs/core` is a minority, the app's code is a few percent). Step 8:
   lazy loading and snapshots are **named** (`snapshot`, `preview`: P1 typings), not run. Step 9:
   a readiness probe starts only after `init` (5.10.3); memory by `--max-old-space-size-percentage`
   (named with the CLI page; 4.11 owns the container limit). Version box: `--cpu-prof`,
   `--cpu-prof-dir` (nodejs.org cli.md, P16).
8. **Building for production** (350). Step 1 symptom: the image ships the dev dependencies, the
   TypeScript compiler and a shell-form `CMD`; or the build "works" with SWC while a type error
   ships. Define **build** (`tsc` writes JavaScript; Nest needs `design:paramtypes`: P9),
   **SWC** (named; run once), **production dependencies** (`npm ci --omit=dev`), the
   **multi-stage image** (cross-reference 3.11.9 and 4.11.12). Runs: `tsc` and SWC on the same
   source (P9); the image (P13c: user, PID 1, no `typescript`, `docker stop` exit 0 and the
   coordinator's rows). Prints `api-nest/Dockerfile` (three stages, the server's pinned digest,
   exec-form `CMD`, `HEALTHCHECK` on `/livez`). The finding: **`@nestjs/microservices` was declared
   a dev dependency and shipped by npm's peer resolution** (plan fact 4). Step 9: `USER node`,
   no dev dependencies, the digest. **Docker is not run by `npm test`.** Version box: SWC and
   `nest build` named; verify at swc.rs and docs.nestjs.com/cli.
9. **Upgrading Nest** (370). Step 1 symptom: a Renovate pull request bumps `@nestjs/core` and
   the suite is green while a hook order changed. Define **semver range** (cross-reference),
   **peer range**, **deprecation** and the **deprecation workflow** (run with
   `--throw-deprecation` in CI on a branch; read `@deprecated` in the typings: P10's six; one
   change per pull request), **the pin** (exact versions: the checklist test). Runs: P10's
   registry diff, the Node switches in a child each, the checklist test against a companion
   that peers the old major. The **11 to 12 list** from the official headings: ESM-only packages
   (`require(esm)` on Node 20.19+/22.12+), Node floors (the CLI schematics need 22.22.3+), testing
   stack (Jest needs Node 24.9+ for ESM packages; Vitest is the new default: recalled),
   **lifecycle hook ordering**, **`@Optional()` not inherited by a redeclared constructor**,
   Terminus, `structuredParams`, the `errorCode` of `HttpException` options, `@nestjs/observe`
   (named), webpack deprecated. **The TypeScript pin**: 6.0.3 because the CLI peers `~6.0.2` and
   typescript-eslint `<6.1.0` while `latest` is 7.1.2: check `npm view` for both before moving.
   Step 9: an upgrade is a security change (a lock-file review). Version box: the guide's URL.
10. **Express, Nest, Fastify or Hono** (330). Step 1 symptom: the team picks a framework by a
    benchmark or by fashion. Define **decision record** (one paragraph, cross-reference), and the
    four candidates by what each gives (P11: Express 28 dependencies, a layer list; Nest 6+5, a
    container and decorators; Fastify 15, a plugin system; Hono 0, web-standard `Request`/`Response`).
    One run of Hono with no server (P11). The **decision table**: size of team, need for structure,
    runtime portability, existing code, ecosystem. Step 8 is the whole section. Step 9: the cost of
    switching is the tests you wrote (the contract suite of 5.7.6 ran against two frameworks in
    this Part: the proof). Version box: Hono `>=22.12.0` on Node; verify at hono.dev.

11. **Guided lab A** (380): the logger adapter, Terminus and `GET /health/details`, one owner of
    the signal, the startup row. See "Lab". Arithmetic: +20 tests.
12. **Guided lab B** (370): the adapters test, the `Dockerfile`, the production-dependencies test,
    the upgrade checklist, the mutants. See "Lab". Arithmetic: +12 tests.
13. **Common mistakes and debugging clinic** (230): six mistakes, one saved run each: (1) the
    details route without its catch (`INTERNAL`, P12); (2) `bufferLogs: true` and no `useLogger`
    (P2); (3) `enableShutdownHooks()` under a coordinator (P5); (4) an Express-form filter on
    Fastify (P6); (5) reading client throughput (P7); (6) a dev dependency imported by production
    code (P13). Each ends with the fix and the test that pins it.
14. **Exercises (6)** (130): self-contained plain TypeScript run by Node as it is (no build, no
    `acme-orders` import): (1) split Nest's `log` params into context and stack; (2) a readiness
    indicator from a snapshot; (3) order the hooks for a given configuration; (4) write the
    neutral filter; (5) read a `--cpu-prof` and name the package; (6) a peer-range check.
    Starters fail, solutions pass, two identical runs, mutants (D443).
15. **Interview (10) and quiz (9)** (250): ten questions with follow-ups citing 5.10.2 to 5.10.10;
    nine quiz items run as one program (`quiz.mts`), answers in the key.
16. **Summary, cheat sheet, further reading, answer key** (1,400; hard stop 1,450): built by
    `build-key.mjs` from saved files only.

### Teaching-step coverage (steps 8 and 9 per core section)

| Section | 8 Trade-offs (against what) | 9 Performance, security, testing |
| --- | --- | --- |
| 5.10.2 | the lab's adapter against `nestjs-pino` against `ConsoleLogger` `json` | secrets redacted by Part 04's list; boot lines at `debug`; a test pins both |
| 5.10.3 | Terminus against the Part 04 probes | details route behind a staff token; liveness checks no dependency |
| 5.10.4 | Nest-only hooks against the coordinator | one signal owner; a listener-count test; a never-resolving hook needs a deadline |
| 5.10.5 | Express adapter against Fastify adapter | a neutral filter; pin the adapter in a test |
| 5.10.6 | Nest against a bare server | measure server CPU; assert shape; the database is the cost |
| 5.10.7 | eager boot against lazy and snapshots (named) | readiness after `init`; memory percentage flag named |
| 5.10.8 | `tsc` against SWC | `USER node`, no dev dependencies, digest pin, exec-form `CMD`; static `Dockerfile` test |
| 5.10.9 | upgrade now against later | exact pins; `--throw-deprecation` on a branch; a lock-file review |
| 5.10.10 | each candidate against the others | the contract suite makes switching cheap |

## Terms

**Owned by this chapter** (Part plan section 3.1; each is added to course/glossary.md by the
section named, sorted; "(Nest sense)" where an earlier Part owns the general idea):

| Term | Section |
| --- | --- |
| `Logger` (Nest class), `LoggerService`, `bufferLogs`, `useLogger`, logger adapter, context (Nest log sense) | 5.10.2 |
| Terminus, health check (Nest sense), indicator, `HealthIndicatorService`, health details route | 5.10.3 |
| `enableShutdownHooks`, `app.close()`, signal owner | 5.10.4 |
| platform adapter (Fastify), `HttpAdapterHost` filter form (neutral filter) | 5.10.5 |
| server CPU per request, the measurer | 5.10.6 |
| boot time, import time | 5.10.7 |
| production build, SWC (named), production dependencies, multi-stage image (Nest sense) | 5.10.8 |
| peer range, deprecation workflow, the pin (versions sense) | 5.10.9 |
| decision table (framework choice) | 5.10.10 |

**Used from earlier chapters and not redefined** (cross-reference on first use): structured
logging, redaction, correlation id (4.8), throughput and percentiles, the load script (4.9),
`--cpu-prof` and flame graph (4.10), liveness, readiness, draining, shutdown order, PID 1 and the
coordinator (4.11), Express 4 to 5 (5.1), providers, modules, lifecycle hooks (5.3.5 to 5.3.9),
`NestFactory` and `Logger` use (5.3.4), exception filters and `HttpAdapterHost` (5.5.9), `APP_*`
(5.5.10), `TenantContext` (5.6), `Health` and `startApp` of the lab host (5.3.12, 5.9.7), gate
(5.8.2), `opens` (5.8.12), mutant (4.2.15), contract suite (5.7.6). **Not used before it is
taught**: "metrics", "traces", "spans", "SLO", "OpenTelemetry" are **named for Chapter 9.7** in
one sentence each with the registry facts and not explained; "APM" likewise; "load balancer" and
"autoscaling" are Part 08/9.x; "connection pool" is Part 06; "Kubernetes" is 4.11.10's.

## Obligations (forward references to Chapter 5.10 in closed chapters)

From `grep -rnE "Chapters? 5\.10|Sections? 5\.10\." book/` on 2027-01-01 (the 5.10.1 writer
re-runs it; closed files are **not edited**).

| # | Where | What it promises | Paid in |
| --- | --- | --- | --- |
| O1 | 5.1.02 line 169 (layer-list cost: "not measured; Chapter 5.10 measures") | the cost of a layer | 5.10.6 (the ladder: one sentence on Express's layer list) |
| O2 | 5.3.02 line 247 ("Chapter 5.10 measures boot cost") | boot cost | 5.10.7 |
| O3 | 5.3.03 lines 264 and 265, 5.3.16 line 572 (SWC; metadata cost; `nest build`) | SWC named; the cost of metadata | 5.10.8 (P9), 5.10.7 (`@nestjs/common` 3 to 4 percent of a boot) |
| O4 | 5.3.04 lines 67 and 134 (Fastify adapter; `Logger`) | both | 5.10.5, 5.10.2 |
| O5 | 5.3.09 lines 137 and 140 (hook order against the coordinator; a hook that throws) | the comparison | 5.10.4 (P4, P5) |
| O6 | 5.3.12 line 1600 and 5.3.16 line 13 (`checkIntervalMs` not applied; the Nest close against the coordinator) | the close | 5.10.4, Lab A (the `nest` step; the test counts signal listeners) |
| O7 | 5.4.10 line 175 (response schema cost: "not measured; Chapter 5.10") | the cost | 5.10.6 (one sentence: the timed pipeline does not serialise through a schema, so the cost stays unmeasured and the section says so) |
| O8 | 5.5.11 line 267 and 5.6.11 line 556 (the `HttpAdapterHost` form for Fastify) | the neutral filter | 5.10.5 (P6), Lab B (`adapters` test) |
| O9 | 5.8.10 line 184 (`enableShutdownHooks`, "which routes signals to the app, is Chapter 5.10's") | who owns signals | 5.10.4 |
| O10 | 5.9.07 line 175 ("the production route is Chapter 5.10's") | the health route | 5.10.3, Lab A |
| O11 | Part plan sections 3, 4 and 6 row 5.10 | the lab | Labs A and B |

## Lab

Part plan section 6 row 5.10 is followed, with the deviations below. State before the chapter
(HEAD `27fbbcf`, 2027-01-01): `acme-orders/api-nest/` has `CoreModule` (`LOGGER` token),
`DataModule.register`, `OrdersModule`, `JobsModule`, `PipelineModule` (the `APP_*` bindings, the
global `AppExceptionFilter`), `QuotesModule.register` (5.9), `TenantContext`, the host
`createNestHost` (`nest-host.mts`, 5.3.12) with `bin/serve-nest.mts`, and `StartupLog`; **293**
Nest tests. **The prototype that fixes the file list ran against exactly this tree**; its overlay
files are the lab's first draft (`examples/5.10/plan-probes/lab-prototype/**/*.txt`).

### Lab A (5.10.11) creates or changes

| File | Change |
| --- | --- |
| `api-nest/src/observability/nest-logger.mts` | **new**: `NestLogger implements LoggerService` over the Part 04 `Logger` (`split` of params; boot contexts at `debug`; `Error` message keeps `err`; `fatal` is `error` with `fatal: true`; an object message is `(object)` with a `message` field) |
| `api-nest/src/observability/readiness.indicator.mts` | **new**: `ReadinessIndicator` over a `ReadinessSource` |
| `api-nest/src/observability/health-details.controller.mts` | **new**: `GET /health/details`, `@Roles(["staff"])`, `@HealthCheck()`, the catch of plan fact P12, `@All()` 405 |
| `api-nest/src/observability/observability.module.mts` | **new**: `ObservabilityModule.register({ readiness })` with `TerminusModule.forRoot({ errorLogStyle: "json", gracefulShutdownTimeoutMs: 0 })` |
| `api-nest/src/tokens.mts` | adds `READINESS` |
| `api-nest/src/core/core.module.mts` | provides and exports `NestLogger` |
| `api-nest/src/app.module.mts` | `observability?` option: the module is imported when given |
| `api-nest/src/nest-host.mts` | `attach(health)`, `readiness` box ("starting" until attached), `bufferLogs: true`, `useLogger(get(NestLogger))` |
| `api-nest/src/startup/startup-log.service.mts` | the ready row gains `sinceStartMs` |
| `api-nest/bin/serve-nest.mts` | `host.attach(app.health)` after `startApp` |
| `api-nest/test/{nest-logger,nest-boot-log,health-details,shutdown-owner}.test.mts`, `hosted-helpers.mts` | **new** (20 tests; P13) |
| `package.json`, `package-lock.json` | `@nestjs/terminus` 12.2.1 in `dependencies` (exact) |
| `README.md` (acme-orders) | the health route and the logger adapter (the writer edits the section that lists routes) |

`server/src` and `api-express/src` are **untouched**: the details route reads the coordinator's
`Health.snapshot()` through `host.attach`, because `startApp` makes its `Health` after the server.

### Lab B (5.10.12) creates or changes

| File | Change |
| --- | --- |
| `api-nest/Dockerfile`, `api-nest/Dockerfile.dockerignore` | **new**: build, deps and runner stages; the digest of `server/Dockerfile`; `USER node`; `HEALTHCHECK` on `/livez`; exec-form `CMD` with `--max-old-space-size-percentage=75` |
| `api-nest/test/{adapters,dockerfile,production-deps,upgrade-checklist}.test.mts` | **new** (12 tests; P13) |
| `package.json`, `package-lock.json` | `@nestjs/microservices` moves to `dependencies`; `@nestjs/platform-fastify` 12.8.0 and `fastify` 5.12.10 in `devDependencies` (exact) |
| `examples/5.10/*` | the measuring examples (5.10.6, 5.10.7), the profile of the lab app |
| `README.md` (acme-orders) | how to build and run the image |

### Test-count forecast (from the P13 run)

New tests: `nest-logger` 9, `nest-boot-log` 3, `health-details` 5, `shutdown-owner` 3 (Lab A, 20);
`adapters` 3, `dockerfile` 3, `production-deps` 2, `upgrade-checklist` 4 (Lab B, 12): **32
new**. **`npm run test:nest` 293 -> 325**; `npm test` (root `src/` 669, then Nest 325) = **994** by
the same arithmetic 5.9 used (the Lab writers recompute from the real run; up to **+5** more
tests are allowed to kill the five P14 survivors, D443); `server/test` 287 and `api-express/test`
76 unchanged; the shared contract suites still pass against the Part 04 server (21/21) and the
Express app (24/24) (P13).

### Deviations from the Part plan (recorded in decisions.md)

1. **Fastify is in tests and examples only** (exact `devDependencies`); the lab app is not
   ported, and `AppExceptionFilter` stays in its Express form; the neutral form is printed in
   5.10.5 and tested in `adapters.test.mts`. D436.
2. **The details route, not the probes, uses Terminus**; `/livez` and `/readyz` stay Part 04's.
   D434.
3. **`enableShutdownHooks` is shown, not used**: the lab keeps Nest off signals and a test counts
   the listeners. D435.
4. **Docker is not run by any test**: a static test reads the `Dockerfile`; the writer builds and
   runs the image **if a daemon starts** (the plan did: P13c) and records it. D438.
5. **`@nestjs/microservices` moves to `dependencies`**. D439.
6. **The upgrade checklist is a test of the repository** (`upgrade-checklist.test.mts`): one
   exact Nest version, companions' peers, `versions.md` rows, TypeScript below 7. D440.
7. **Tests +32 (+5 allowed), not +22**. D443.

### Chapter-state copies (written by the Lab A writer **before** the first lab change)

`check-blocks.mjs` fails when a closed chapter prints a live file that changed. 5.9's own script
now has `closedAt = "27fbbcf"`, so only chapters whose printers are not git-pinned need copies;
**the Lab A writer still saves**, under `examples/5.10/chapter-state/before-lab-a-*`, the
pre-change copy of each file below, **after re-running**
`grep -rln "acme-orders/<path>" book/` for it:

| File | Printed by (lead) |
| --- | --- |
| `api-nest/src/tokens.mts` | 5.3.11, 5.4.12, 5.8.11, 5.9.11 |
| `api-nest/src/app.module.mts` | 5.3.11, 5.3.12, 5.4.12, 5.5.12, 5.7.11, 5.8.11, 5.8.12, 5.9.11 |
| `api-nest/src/nest-host.mts`, `bin/serve-nest.mts` | 5.3.12, 5.5.12, 5.9.12 |
| `api-nest/src/core/core.module.mts`, `startup/startup-log.service.mts` | 5.3.12 |
| `README.md`, `package.json` | the sections listed by the grep |

The writer checks that `node examples/5.X/check-blocks.mjs` still reports 0 problems for every
X from 1 to 10 after each lab change.

## Mutant-probe plans

The 4.10, 4.11, 5.1 to 5.9 lessons are binding: mutants are written by operator class from the
source, every candidate is run or listed as skipped with a reason, every survivor is listed with
file, line and why, each mutant runs **under `timeout`**, serial, in a throwaway copy, and the
live tree is not touched. **The 5.8 F-3 lesson is binding**: a mutant "killed" by a hang must be
provable. The Lab B writer (1) runs the mutants with `--test-force-exit` and a per-file
`--test-timeout`, so a timed-out test is a **failure, not a hang**, and shows one representative;
(2) puts every test that holds a handler or a child behind a gate registered with **`opens`**
(5.8.12) or kills the child **by the pid it started** in `t.after`; (3) never lets a test sleep
or read a clock; (4) runs the suite 10 idle and 10 loaded times and reports the real counts;
(5) lists the survivors of the table below.

**Forecast (P14)**: 43 mutants of the prototype: **38 killed, 5 survived, 0 hung**. The survivors
and the assertion that kills each (the writer adds them to the existing files):

| Mutant | Why it survives | Kill |
| --- | --- | --- |
| `o-graceful-timeout-on` | nothing pins `gracefulShutdownTimeoutMs: 0` | the writer picks the cheapest assertion on the module's options (verified in the typings); if none exists without reading Terminus internals, the survivor is listed with P3's reason (the wait applies only to `SIGTERM`, and no test sends one) |
| `h-close-twice` | no test closes the host twice | `shutdown-owner`: a second `host.close()` resolves and the stop row is written once |
| `s-signal-always-null` | the stop row is never asserted with a signal | `shutdown-owner`: a unit call `onApplicationShutdown("SIGTERM")` logs `SIGTERM` |
| `d-no-healthcheck` | the test accepts a commented line | `dockerfile`: match `^HEALTHCHECK` on a non-comment line |
| `d-floating-base` | the digest is not pinned by the test | `dockerfile`: the `ARG DIGEST` equals the one in `server/Dockerfile` |

Each equivalent or timing-only survivor is listed with its reason, never left unexplained.

## Notes for section writers

1. **Read this plan's P-table rows for your section, then re-run the probe** (`run-probes.sh`
   and the lab scripts) on **your** tree before quoting any number; P7 and P8 figures are samples
   of this machine, quoted as two saved numbers through `samples.mjs`, never as a range, never as
   a promise.
2. **Every cut copy you time or run is printed in the first section that uses it** (5.10.5 prints
   both filters; 5.10.6 prints the pipeline it times, with its counts of guards, interceptors and
   pipes); **never print a port, a pid, a path, a date, a duration or a random id** (the request id
   in the lab's rows is stripped).
3. **Gates, not clock waits**: the signal examples wait for a row on stdout (`listening`), signal
   the child by the pid `spawn` returned, and wait for `exit`; a stuck child is killed by that pid.
4. **Verify every recalled API against the installed typings or source** before writing it
   (`grep` the `.d.ts`); the lab scripts' `p01-registry.sh` is the model. A page that cannot be
   fetched is named "recalled, verify at <page>".
5. **Steps 2 and 6 are in the first draft of every core section**, as are step 7 (a real broken
   run) and the `::: version` box.
6. **Do not claim the image "would crash"** without the dependency (plan fact 4); say what the
   probe showed.
7. **Do not claim Fastify is faster.** Say what P7 measured (server CPU, two numbers) and what it
   did not (client throughput, the database, your hardware).
8. **Hono is run once** (5.10.10); Fastify's plugin system and SWC's options are one sentence
   each, recalled; OpenTelemetry is **named** with the registry facts and "Chapter 9.7".
9. **Word counts**: run `node scripts/word-count.mjs`; land at 90 to 95% of target; trim in the
   order above.
10. **The glossary**: add the terms the table names in the section that defines them; a section
    that defines none says so in its log row.
11. **Docker**: the writer of 5.10.8 and Lab B builds and runs the image **only if a daemon
    starts** (the plan's recipe: a throwaway `dockerd` with its own data root, `--network host`,
    the proxy CA in the build context, stopped by its pid) and otherwise writes "not run: no
    daemon" and keeps the static test.

## Facts to re-run (leads, not facts)

`run-probes.sh` (P1 to P11, P16), `lab-prototype/apply-and-run.sh` (P13a),
`lab-prototype/lab-extras.sh` (P5, P12, P13b, P15), `lab-prototype/docker-evidence.sh` (P13c,
needs `DOCKER_HOST`), `lab-prototype/mutants.sh` (P14). Re-run on the real lab tree when the
labs are written, and again when `versions.md` changes. **Lead-only claims** (recalled, not
verified): the wording of the official guide beyond its headings, SWC options, `nest build`
flags, Fastify's plugin model, Hono's runtime list, OpenTelemetry's API.

## Risks

| # | Risk | Mitigation |
| --- | --- | --- |
| R1 | A cost number is quoted as a law | two saved numbers through `samples.mjs`; tests assert shape; 5.10.6 step 7 |
| R2 | Two signal owners in a reader's app | 5.10.4's rule, the listener-count test, P5's two runs |
| R3 | The migration guide is read once and quoted from memory | headings and names only; "recalled, verify at" |
| R4 | A Fastify section that claims portability of Express code | P6's `500`; the neutral filter as the fix |
| R5 | The Dockerfile drifts from the server's | `dockerfile` test pins the digest (P14 survivor) |
| R6 | A hung mutant "proves" nothing | `--test-force-exit`, `opens`, the 5.8 F-3 rule |
| R7 | A chapter over the cap | 5,800 to 6,050 expected draft; trim order; hard stop on the key |
| R8 | Node floor claims for Jest/Vitest are recalled | named as recalled; the lab runs `node:test` |
| R9 | A dependency changes between plan and lab | the checklist test and `versions.md`; re-run P1 |
| R10 | The profile groups change with Node | only stable claims printed; the shares in a sample file |

## Decisions taken in this plan (also in course/decisions.md)

D430 (shape and budget: 9 core, 16 files, 6,200 words, ceilings +8%; the Part plan's 10 core,
17 files and 6,500 words are superseded by the task; security lives in step 9), D431 (`closedAt`
of 5.9, scaffolding and registrations), D432 (versions and where they live), D433 (the logger
adapter), D434 (Terminus on the details route only, staff-only, catch), D435 (one owner of the
signal), D436 (Fastify scope), D437 (measurement: server CPU, two numbers, shape tests), D438
(the build and the image, Docker optional), D439 (`@nestjs/microservices` is a production
dependency; the honest finding), D440 (the upgrade checklist; Express 5 is not an 11 to 12
change), D441 (OpenTelemetry, `@nestjs/observe`, `nestjs-pino` named only), D442 (Hono run once;
root `devDependency`), D443 (tests +32, +5 allowed; the five survivors), D444 (the probes and
their reruns), D445 (chapter-state copies re-verified by the writer).

## Consequences

- **Part 08 and Chapter 9.7** start from a service that logs one format, answers two health
  routes, stops in one order and has a known cost; 9.7 adds metrics and traces to the same
  logger and the same request id.
- **Chapter 9.6** (reliability) reuses the coordinator's deadline and the `nest` step.
- **The review of Chapter 5.10** checks: every P-number quoted, the two-numbers rule, the
  `INTERNAL` clinic, the survivors of P14, and that `Dockerfile` claims match P13c.
- **Part 05 closes** with this chapter: the Part review reads the 5.10 obligations table and the
  closed chapters' "Chapter 5.10" sentences (O1 to O10) for payment.
