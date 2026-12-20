# Part 04 Plan — Node.js

Status: approved (2026-12-04)
Automatic mode (no other stop than the workflow stop rules): approved by the author
on 2026-12-04 ("approve chapter plans automatically").

Written 2026-12-04. Binding for every chapter plan in Part 04 once approved. A chapter
plan that needs to deviate stops for the author.

## 1. Writing order and Parts 01-03

Part 04 is written after Part 03 (Next.js, complete 2026-12-04) and before Part 01
(JavaScript & TypeScript) only because Parts 01-03 supply the reader's prerequisites;
Part 01 is written later but readers need it to understand Part 04. Therefore:

- Part 04 may rely on Part 03 chapters 3.1-3.11 as taught (Next.js App Router, Server
  Components, Cache Components, Server Actions, Route Handlers, Proxy/Middleware, SEO,
  Performance, Deployment). Citations at chapter or section level are added, not in bulk.
- Part 04 does not assume Part 01 topics beyond what Parts 02-03 readers have: every
  example that uses a Part 01 concept (closures for stale state, Object.is for bail-outs,
  AbortController for cancellation) gives one clause of explanation.
- Lab: Part 04 builds a Node.js server inside the existing `acme-orders` package at
  `acme-orders/server/`. It shares nothing with the Vite or Next.js apps directly, but
  reuses the domain patterns (money, Product, Order) as plain TypeScript types imported
  from `acme-orders/web/src/domain/`. The server is a standalone `node --import tsx`
  app with no framework beyond Node.js built-ins and the shared domain types.
- Term ownership: every Node.js concept gets one owner chapter in Part 04; the React/Next.js
  terms it depends on (component, JSX, Action, useOptimistic, suspense, error boundary,
  RSC, Cache Components, Server Action, middleware, route handler, middleware, SEO metadata,
  Core Web Vitals, self-hosting, Docker, security headers) belong to Parts 02-03 and are
  cross-referenced, not redefined.

## 2. Chapter order and dependencies

Each chapter depends on Parts 02-03 (React/Next.js) and on the chapters above it in
Part 04.

| Chapter | Relies on (this Part) | Relies on (other Parts) |
| --- | --- | --- |
| 4.1 Why this matters, objectives and prerequisites | none | 1.6 promises, 2.6 server state, 3.1-3.11 all cited as cross-references only |
| 4.2 Node Architecture: V8, libuv & Event Loop Phases | 4.1 | 1.9 JIT, 1.8 modules, 3.10 Core Web Vitals |
| 4.3 Blocking Code, the Thread Pool & Worker Threads | 4.2 | 1.7 cancellation, 2.7 transitions, 3.10 performance |
| 4.4 Buffers, Encodings & Binary Data | 4.1 | 1.2 arrays, 1.9 memory, 3.9 next/image |
| 4.5 File System & Process I/O | 4.1 | 1.5 collections, 1.7 resources, 3.11 container build |
| 4.6 EventEmitter, Async Hooks & AsyncLocalStorage | 4.1 | 1.6 promises, 2.8 actions, 3.6 server actions |
| 4.7 HTTP, Networking & the Fetch API | 4.1 | 1.8 modules, 2.6 server state, 3.7 route handlers |
| 4.8 Configuration, Logging & Error Strategy | 4.1 | 1.7 errors, 2.10 profiling, 3.11 security headers |
| 4.9 Child Processes, Clustering & Scaling a Node Process | 4.1 | 1.9 memory leaks, 3.10 RUM vs Synthetics, 9.3 edge caching |
| 4.10 Diagnostics: Profiling, Heap Snapshots & Memory Leaks | 4.1 | 1.9 gc, 2.10 performance, 9.7 observability |
| 4.11 Deployment, Self-Hosting & Production Security | 4.1, 4.5, 4.8, 4.10 | 1.10 env vars, 8.11 secrets, 8.12 supply chain, 9.7 RUM, 9.9 budgets |

The order 4.1-4.11 is a progressive story: fundamentals, then the event loop, then
concurrency primitives, then I/O, then diagnostics, then production deployment.
4.7 (HTTP) and 4.8 (Config/Logging) sit between the core building blocks and the
application-specific chapters because they are cross-cutting concerns. 4.9-4.11 close
the Part on scaling, diagnostics, and shipping.

## 3. Term ownership

Each term is defined in exactly one chapter. "Earlier mentions" may name the term with a
forward reference ("see Chapter 4.6") and at most one plain-language sentence; they may
not teach it.

| Term | Owner | Earlier mentions allowed in |
| --- | --- | --- |
| Event Loop | 4.2 | none |
| libuv | 4.2 | 1.9 memory (high-level only) |
| Phase | 4.2 | none |
| Poll | 4.2 | none |
| Check | 4.2 | none |
| Handle | 4.2 | none |
| Timer | 4.2 | none |
| Immediate | 4.2 | none |
| Closure | 4.2 | 1.5, 1.6 |
| Thread Pool | 4.3 | 4.2 |
| Worker Thread | 4.3 | 4.2 |
| Buffer | 4.4 | 1.2, 1.8 |
| Encoding | 4.4 | 1.2 |
| Stream | 4.5 | 1.6 |
| Backpressure | 4.5 | 2.6 |
| File Descriptor | 4.5 | 1.9 |
| Process I/O | 4.5 | 1.9 |
| EventEmitter | 4.6 | 1.6 |
| AsyncHook | 4.6 | 1.7 |
| AsyncLocalStorage | 4.6 | 1.7 |
| NextRequest | 4.7 | 3.7 |
| NextResponse | 4.7 | 3.7 |
| Web Streams | 4.7 | 1.6 |
| Idempotency | 4.8 | 3.7, 7.3 |
| Logger | 4.8 | 1.7 |
| Error Strategy | 4.8 | 1.7 |
| Clustering | 4.9 | 4.3 |
| Master/Worker | 4.9 | 4.3 |
| Heap Snapshot | 4.10 | 1.9 |
| V8 Profiling | 4.10 | 1.9 |
| RUM vs Synthetics | 4.11 | 3.10, 4.10 |
| Self-Hosting | 4.11 | 3.11 |
| Standalone Output | 4.11 | 3.11 |
| Dockerfile | 4.11 | 3.11 |
| Security Headers | 4.11 | 3.11, 3.8 |
| Secrets | 4.11 | 1.10, 8.11 |

Owned outside Part 04 and used here: event loop (1.9), JIT (1.9), modules (1.8),
error handling (1.7), promises (1.6), streams (1.6), context (1.5), resources (1.7),
profiling (1.9), observability (9.7), budgets (9.9). All live in the indicated Part.

## 4. Allowed before taught

Within Part 04:

| Concept | May be used before its owner | Must be avoided before its owner |
| --- | --- | --- |
| `console.log`, `console.error` | 4.1 may use for debugging output | until 4.8, no structured logging |
| `process.exit()` | 4.5 may use in error paths | until 4.8, no controlled shutdown |
| `require()`, `import` | 4.1 may load domain types from `acme-orders/web/src/domain/` | anywhere before 4.1 |
| `Node --import tsx` | 4.1 lab setup | before 4.1 |
| `process.nextTick()` | 4.2 may use in event loop demos | before 4.2 |
| `Worker Threads` | 4.3 may use in demos | before 4.3 |
| `Buffer` | 4.4 may use in binary demos | before 4.4 |
| `fs.promises` | 4.5 may use in file demos | before 4.5 |
| `eventEmitter` | 4.6 may use in demo | before 4.6 |
| `fetch()` | 4.7 may use in HTTP demos | before 4.7 |
| `process.env` | 4.8 may use in config demos | before 4.8 |
| `child_process.fork()` | 4.9 may use in clustering demos | before 4.9 |
| `heapdump` | 4.10 may use in profiling demos | before 4.10 |
| `Docker`, `docker run` | 4.11 may use in deployment demos | before 4.11 |
| `AbortController` | 4.6 may use in async demo | before 4.6 |

Part 02 (React) and Part 03 (Next.js) terms are cross-referenced only. No Client
Component code, no RSC, no Cache Components, no Server Actions appear in Part 04
unless explicitly cross-referenced as "from Part 02/03".

## 5. Toolchain and example conventions (needs approval)

The Part 02/03 toolchain (tsx 4.23.15, @happy-dom/global-registrator 21.0.4) extends
naturally. Verdicts for Part 04 (probed and verified 2026-12-04):

- Node.js 26.13.1 stays (well above Next.js 16 minimum of 20.9+).
- TypeScript 6.0.3 stays. Run with `tsx` or `node --import tsx` for ESM type checking.
- @types/node 26.6.6 stays. All examples run with `node --import tsx`; no tsc alone
  without `--import tsx` for ESM examples (TS1522 / TS2338 noted in each section).
- @happy-dom/global-registrator 21.0.4 stays. Used only for browser globals in
  examples that need them (e.g. `console.log` from a Worker Thread sandbox); not used
  for framework simulation.
- No Next.js install in Part 04. The lab is a standalone `node --import tsx` app.
  `next` is not a dependency; `create-next-app` is not run.
- `zod` 4.6.7 stays. Re-imported from `acme-orders/web/src/checkout/schema.ts` if
  needed for schema examples; otherwise plain TypeScript types from
  `acme-orders/web/src/domain/`.
- `vi` (Jest) or built-in `node:test` may be used. The lab's `npm test` runs
  `node --test` (built-in) for plain Node examples; `vi` style fakes are allowed
  but not required.
- `turbopack` is not used (not relevant for Node.js). `webpack` is mentioned once
  in 4.5 for contrast with Node's native `fs`.
- `package.json` and `package-lock.json` are added under `acme-orders/server/`. The
  root `package.json` is updated to add `npm --prefix acme-orders/server run ...`
  scripts if needed; decided during the first lab, not here.

## 6. Lab arc (acme-orders/server/)

Goal: a real, runnable Node.js 26 application that extends Acme Orders across three
deliveries: a CLI order console, a HTTP API server, and a clustering worker pool.
Each lab adds one of those and clears `npm test` and `npm run typecheck` in
`acme-orders/`.

Constraint: `acme-orders/web/src/domain/` is the shared domain layer (Money,
Product, Cart, Order, Money formatter, currency / locale types, mock tenant list).
The server app reuses it through a relative import: `import { Product, Currency } from
'../../web/src/domain/';`. This requires only that `web/src/domain/` has no Node-only
dependencies; no extra package is added at the root to share types. If a name or path
changes, the Part 04 plan keeps the rename to a `server/src/acme-shared/` re-export file
inside one lab, never scattered refactors.

| Chapter | Lab adds | Creates / changes | Needs from earlier |
| --- | --- | --- | --- |
| 4.1 | Scaffolding: `npm init`, `tsconfig.json`, `package.json` with `scripts.test`, `scripts.typecheck`; one file `src/index.mts` that imports domain types and logs a product; `npm test` passes (1 test: import check). | creates `acme-orders/server/package.json`, `acme-orders/server/tsconfig.json`, `acme-orders/server/src/index.mts`; changes root `package.json` (`scripts.server:test`, `scripts.server:typecheck`) | acme-orders `web/src/domain/money.ts` (read-only) |
| 4.2 | Event Loop: `src/loop.mts` with `performance.now()` before/after `setTimeout`; `src/loop-what-ifs.mts` (missing `nextTick` vs `setImmediate`); `npm test` 1 test unchanged. | creates `acme-orders/server/src/loop.mts`, `acme-orders/server/src/loop-what-ifs.mts` | 4.1 |
| 4.3 | Worker Threads: `src/worker.mts` transferring a `PriceList` via `SharedArrayBuffer`; `src/worker-what-ifs.mts` (detached buffer throws); `npm test` 1 test unchanged. | creates `acme-orders/server/src/worker.mts`, `acme-orders/server/src/worker-what-ifs.mts` | 4.1, 4.2 |
| 4.4 | Buffers & Encodings: `src/buffer.mts` reading a binary file (`package.json`) with `readFile`, `toString('utf8')`, `toString('hex')`; `src/buffer-what-ifs.mts` (invalid encoding throws); `npm test` 1 test unchanged. | creates `acme-orders/server/src/buffer.mts`, `acme-orders/server/src/buffer-what-ifs.mts` | 4.1 |
| 4.5 | File System & Process I/O: `src/file-io.mts` using `fs.promises.readFile`, `fs.promises.writeFile`, `fs.stat`, `fs.watch`; `src/file-io-what-ifs.mts` (missing file throws, watch callback fires twice); `npm test` 1 test unchanged. | creates `acme-orders/server/src/file-io.mts`, `acme-orders/server/src/file-io-what-ifs.mts` | 4.1 |
| 4.6 | EventEmitter & AsyncLocalStorage: `src/events.mts` extending `EventEmitter` with `addListener`, `emit`; `src/al.mts` using `AsyncLocalStorage` with `run`, `getStore`; `src/events-what-ifs.mts`, `src/al-what-ifs.mts`; `npm test` 2 tests pass (event emit, store snapshot). | creates `acme-orders/server/src/events.mts`, `acme-orders/server/src/al.mts`, `acme-orders/server/src/events-what-ifs.mts`, `acme-orders/server/src/al-what-ifs.mts` | 4.1-4.5 |
| 4.7 | HTTP & Fetch: `src/http.mts` creating a minimal HTTP server with `createServer`, `request.url`, `request.method`; `src/http-api.mts` responding JSON with `response.end`; `src/http-what-ifs.mts` (route not found returns 404); `npm test` 2 tests pass (server starts, JSON response). | creates `acme-orders/server/src/http.mts`, `acme-orders/server/src/http-api.mts`, `acme-orders/server/src/http-what-ifs.mts` | 4.1-4.6 |
| 4.8 | Configuration, Logging & Error Strategy: `src/config.mts` reading `process.env.PORT` and `process.env.NODE_ENV` with defaults; `src/logger.mts` with `pino` or minimal `console` logger; `src/error.mts` with custom `Error` subclass and `cause`; `npm test` 3 tests pass (config defaults, logger output, error cause). | creates `acme-orders/server/src/config.mts`, `acme-orders/server/src/logger.mts`, `acme-orders/server/src/error.mts`; adds `pino` as devDependency if logger uses it | 4.1-4.7 |
| 4.9 | Child Processes & Clustering: `src/child.mts` forking a child that reads `process.env.PORT`; `src/clustering.mts` using `cluster.fork()` and `cluster.on('exit')`; `npm test` 2 tests pass (fork exits, cluster alive). | creates `acme-orders/server/src/child.mts`, `acme-orders/server/src/clustering.mts` | 4.1-4.7 |
| 4.10 | Diagnostics: `src/heapdump.mts` using `heapdump.writeSnapshot`; `src/memory.mts` using `process.memoryUsage()` and `process.memoryUsageHeapTotal`; `npm test` 2 tests pass (snapshot written, usage object shape). | creates `acme-orders/server/src/heapdump.mts`, `acme-orders/server/src/memory.mts` | 4.1-4.9 |
| 4.11 | Deployment, Self-Hosting & Production Security: `src/.dockerignore`, `Dockerfile` for `node:26-bookworm-slim`; `scripts/probe.sh` (`node start --port 3001`); `proxy.ts` setting `Strict-Transport-Security`, `Content-Security-Policy`, `Referrer-Policy`; `.env.local` with `PORT` and `NODE_ENV`; one follow-up: bad header named via the official `node start` docs. | creates `acme-orders/server/Dockerfile`, `acme-orders/server/scripts/probe.sh`, `acme-orders/server/src/.dockerignore`; changes `proxy.ts`, adds `.env.local` | 4.1-4.10 |

After every chapter, `npm test` and `npm run typecheck` in `acme-orders/` pass. The
running project now has a Node.js server at `acme-orders/server/` that extends the
Acme Orders domain, sharing types with the Vite and Next.js apps.

## 7. Word budget (prose words)

Target roughly 6,400 prose words per chapter. Each chapter lands within 5,500-7,000 and
within 10% of its budget.

| Chapter | Budget |
| --- | --- |
| 4.1 | 6,400 |
| 4.2 | 6,800 |
| 4.3 | 6,400 |
| 4.4 | 6,400 |
| 4.5 | 6,400 |
| 4.6 | 6,400 |
| 4.7 | 6,400 |
| 4.8 | 6,400 |
| 4.9 | 6,400 |
| 4.10 | 6,400 |
| 4.11 | 6,400 |
| Total | 70,400 |

Part 04 is 11 chapters; the difference from Part 03's 12 chapters is the omission of
a dedicated "Caching" chapter (covered in 3.5) and a dedicated "SEO" chapter (covered
in 3.9). The word totals absorb this difference within the per-chapter caps.

## 8. Versions (verified 2026-12-04)

Pinned versions for Part 04, added to `course/versions.md`:

| Tool | Pinned | Status on 2026-12-04 | Source |
| --- | --- | --- | --- |
| Node.js | 26.13.1 | Latest 26.x LTS. All examples run with `node --import tsx`. | https://nodejs.org/en/download/ |
| TypeScript | 6.0.3 | Stays from Parts 01-03. `next.config.ts` requires `--experimental-next-config-strip-types` but Part 04 has no Next.js install. | https://www.typescriptlang.org/ |
| @types/node | 26.6.6 | Stays from Parts 01-03. | https://www.npmjs.com/package/@types/node |
| tsx | 4.23.15 | Stays from Parts 01-03. Run examples with `node --import tsx`. | https://github.com/esbuild/tsx |
| pino | 9.0.0 | Optional logger in 4.8; pin to latest stable. | https://github.com/pinojs/pino |
| zod | 4.6.7 | Re-imported from `acme-orders/web/src/checkout/schema.ts` if needed for schema examples. | https://github.com/hapijs/zod |

Reused without change (already installed for the running project or the root
`package.json`):

| Tool | Pinned | Notes for Part 04 |
| --- | --- | --- |
| React / react-dom | 19.3.1 | Not a Part 04 dependency; kept for `acme-orders/web/` shared domain import. |
| @types/react / @types/react-dom | 19.3.0 | Match React 19.3. |
| tanstack/react-query | 5.108.0 | Named in 4.7 only for comparison with the fetch API. |
| @happy-dom/global-registrator | 21.0.4 | Used only for browser globals in Worker Thread sandbox examples. |

To verify at chapter time (Decisions, logged by each chapter's writer):

- Whether `pino` is installed in the lab (4.8) or only named as a minimal console logger.
  Decision deferred to the 4.8 plan; the install line is in section 6 above as a placeholder.
- Whether `heapdump` is available in Node.js 26. Section 6 notes it as a standard
  built-in; if the writer's Node.js build lacks it, the section notes the limitation.
- Whether `next-intl` is referenced in 4.9 or 4.11. No install; named only as a
  cross-reference to 3.9.
- Whether `output: 'standalone'` is left out of any config. Part 04 has no Next.js
  config; `standalone` is a Next.js concept left to 3.11 only.
- Whether `ws` (WebSocket) is used in 4.7 or 4.9. Decision deferred; the lab may
  use the built-in `net` module instead.

## 9. Guarantees

- Every example that produces output is saved under `examples/4.X/` or in
  `acme-orders/server/`, actually run against `node --import tsx`, `node --test`,
  or a probe via `node -e`, and its real output pasted. No hand-typed output.
- Every quoted error and every pasted command either comes from a saved file or is a
  documented limitation we mark clearly. The `examples must not import acme-orders
  code` rule from `course/decisions.md` (2026-11-19) applies to `examples/4.X/`; the
  lab code in `acme-orders/server/` is allowed to read `../web/src/domain/`.
- `npm test` and `npm run typecheck` in `acme-orders/` pass at the end of every lab.
  The Part 04 review records the final state.
- Term ownership and cross-references match the table in section 3 and the
  cross-references script (`node scripts/check-refs.mjs`) reports no broken references.

## 10. Risks and open questions (flag now, decide in the chapter plan)

- **`pino` vs minimal console logger.** 4.8 will name pino in the plan but may use
  only `console` in the lab to avoid an install. The section writes the actual
  behavior and cites the version page that differs.
- **`heapdump` availability in Node.js 26.** Newer Node.js builds may require
  `--enable-heapdump` flag. 4.10 measures this and notes it.
- **`ws` vs `net` vs built-in HTTP.** 4.7 may use the native `http` module; if
  WebSockets are needed, the section uses `net` as lower-level primitive. Decision
  deferred to the 4.7 writer.
- **Sharing `web/src/domain/` between the Vite/Next.js apps and the Node.js server.**
  Section 6 keeps the import via a relative path. If the writer finds a typecheck
  collision between the two tsconfigs, a single `server/src/acme-shared/` re-export
  shell can reroute the imports without touching Parts 02-03.

## 11. Before-first-chapter flag

- `course/versions.md` updated with Part 04 pinned versions (section 8).
- `course/progress.md` updated with Part 04 entry (section 11).
- `scripts/check-book.mjs` and `scripts/check-refs.mjs` already cover all files; no
  new patterns needed.
- `acme-orders/server/` directory created, `package.json` initialized, `tsconfig.json`
  authored, `src/index.mts` written. Decision deferred to the 4.1 plan; the first
  lab commits these three files before writing section text.
