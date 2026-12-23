# Part 04 Plan — Node.js

Status: approved (automatic, 2026-12-20)
Approved automatically by standing delegation from the author (as for Parts 01 and 03);
no stop for approval. Chapter plans are also approved automatically.

Written 2026-12-20. Binding for every chapter plan in Part 04. A chapter plan that has
to deviate stops and shows the deviation, as write-part step b.2 says.

## 1. Where Part 04 sits

Parts 01 (JavaScript and TypeScript), 02 (React) and 03 (Next.js) are complete. Part 04
is the first backend Part: it teaches the runtime that Parts 05-09 run on (Express and
NestJS in Part 05, databases in 06, API design in 07, security in 08, system design in 09,
testing in 10).

- Part 04 relies on Part 01 as taught: the event loop, task and microtask queues,
  promises, `async`/`await`, `AbortSignal`, errors and `cause`, ES modules and CommonJS,
  memory and garbage collection, `node:test`. Those terms are cross-referenced, never
  re-defined (section 3).
- Part 04 relies on Chapters 3.7 (Web Streams, health route, Route Handlers) and 3.11
  (`next start`, standalone output, multi-stage Dockerfile, `docker stop` exit code 143,
  `instrumentation.ts`, `server-only`, secrets, environment variables, security headers,
  nginx and streaming). Chapter 4.11 and Chapter 4.8 cross-reference them and do not
  re-teach them (section 3, "Owned outside Part 04").
- Part 04 does not teach Express, NestJS, databases, API design, security, system design
  or the test pyramid. Each of those Parts is named only by a forward reference
  (section 4).
- Several earlier chapters already point at Part 04; those promises are binding on the
  chapter that owns the topic (section 3.3).

## 2. Chapter order and dependencies

The outline order (titles in `course/outline.md` are fixed) works and is kept. It is one
story: how Node runs code (4.1), what to do when code blocks it (4.2), the data types
that I/O uses (4.3), the stream model built on them (4.4), files and the process's own
I/O (4.5), the event and context patterns that tie callbacks together (4.6), the network
(4.7), what a service needs around the code (4.8), more than one process (4.9), finding
what is wrong inside a process (4.10), and starting and stopping it in production (4.11).

| Chapter | Relies on (this Part) | Relies on (other Parts) |
| --- | --- | --- |
| 4.1 Node architecture: V8, libuv and event loop phases | none | 1.6.2 event loop, task and microtask queues; 1.8 modules; 1.9.2 heap and GC |
| 4.2 Blocking code, the thread pool and worker threads | 4.1 | 1.6.2 blocking the event loop; 1.3.6 `structuredClone`; 1.6.7 concurrency limit |
| 4.3 Buffers, encodings and binary data | 4.1 | 1.4.6 UTF-16 code units and code points; 1.5 iterables |
| 4.4 Streams and backpressure | 4.1, 4.3 | 1.5.5 generators; 1.6.6 async iterables; 3.7.6 Web Streams |
| 4.5 File system and process I/O | 4.1, 4.2 (thread pool), 4.3, 4.4 | 1.7.2 errors; 1.7.7 `using` for files; 1.8.6 module resolution |
| 4.6 EventEmitter, async hooks and AsyncLocalStorage | 4.1 | 1.7.5 `EventTarget`, `AbortSignal`; 1.6.4 promises; 2.5 context (comparison only) |
| 4.7 HTTP, networking and the Fetch API | 4.1, 4.3, 4.4, 4.5, 4.6 | 1.7.5 cancellation; 1.7.6 retry; 3.7 Route Handlers (comparison) |
| 4.8 Configuration, logging and error strategy | 4.5, 4.6, 4.7 | 1.7.2-1.7.4 errors; 1.12.7 trust boundary and Zod; 3.11.4 environment variables; 3.11.5 secrets and fail fast |
| 4.9 Child processes, clustering and scaling a Node process | 4.1, 4.2, 4.5, 4.7, 4.8 | 1.8.8 `execFileSync` seen once |
| 4.10 Diagnostics: profiling, heap snapshots and memory leaks | 4.1, 4.2, 4.3, 4.6 | 1.9.2 GC; 1.9.3 memory leak; 1.9.6 `performance.now()`, benchmarking |
| 4.11 Graceful shutdown, health checks and running in containers | 4.5, 4.7, 4.8, 4.9, 4.10 | 3.7.10 health route; 3.11.2-3.11.5 self-hosting, container, secrets; 3.11.9 version skew, reverse proxy |

Order reasons.

- 4.3 and 4.4 precede 4.5 and 4.7 because a file read, a socket and an HTTP body are all
  streams of buffers; a chapter that used `createReadStream` first would use terms it had
  not taught.
- 4.6 precedes 4.7 because `http.Server`, `IncomingMessage`, sockets and streams are all
  `EventEmitter`s, and `AsyncLocalStorage` carries the request context that 4.8 logs.
- 4.8 follows 4.7 because the error strategy ends in an HTTP response and a log line.
- 4.9 follows 4.8 because every worker process needs the configuration and logger.
- 4.10 follows 4.9 because a cluster is where a leak shows up first.
- 4.11 is last because it uses the lab's whole server: the shutdown order closes the
  HTTP server (4.7), drains requests with their context (4.6), flushes logs (4.8) and
  stops workers (4.2, 4.9).

## 3. Term ownership

Each term has one owning chapter. "Earlier mentions" may name the term with a forward
reference ("Chapter 4.4") and at most one plain-language sentence; they may not teach it.
Where an earlier Part already owns the general term, the table row is a Node-specific
sense, written "(Node sense)" in the glossary, like Part 03's "(Next.js sense)", and the
chapter says once which Section owns the general idea.

### 3.1 Terms owned by Part 04

| Term | Owner | Earlier mentions allowed in |
| --- | --- | --- |
| Node.js runtime; V8 (as embedded); libuv; Node.js core module (`node:` prefix); binding; native addon (named only); `process.versions` | 4.1 | none (Part 01 names V8) |
| JIT tiers in V8 (Ignition, Sparkplug, Maglev, TurboFan); deoptimisation | 4.1 | 1.9.6 (benchmark warm-up) |
| event loop phase (timers, pending callbacks, poll, check, close callbacks); poll phase; `setImmediate`; `process.nextTick` and the nextTick queue; the microtask drain between callbacks | 4.1 | 1.6.2 (nextTick named, forward reference) |
| event loop delay (`monitorEventLoopDelay`); event loop utilization (ELU) | 4.1 | 1.6.2, 4.2 |
| CPU-bound; I/O-bound | 4.2 | 4.1 |
| libuv thread pool; `UV_THREADPOOL_SIZE` | 4.2 | 4.1 (named), 4.5 (fs uses it), 4.7 (`dns.lookup` uses it) |
| Worker (`worker_threads`); `workerData`; `MessagePort`; `postMessage`; transfer list; `resourceLimits` | 4.2 | 1.6.9 clinic (named), 4.1 |
| `SharedArrayBuffer`; `Atomics` | 4.2 | 4.3 (one sentence) |
| worker pool (piscina named only; a hand-written pool) | 4.2 | none |
| `Buffer`; `Uint8Array` (as Node's byte type); `ArrayBuffer`; typed array; view | 4.3 | 1.4.6, 4.2 (transferables, one sentence), 4.1 |
| encoding (`utf8`, `utf16le`, `latin1`, `hex`, `base64`, `base64url`); `TextEncoder`; `TextDecoder`; `StringDecoder` | 4.3 | 4.1 |
| byte order (endianness); `readUInt32BE`; length-prefixed frame (binary protocol) | 4.3 | none |
| `Buffer.alloc` versus `allocUnsafe`; the Buffer pool; zero-fill | 4.3 | none |
| Node.js stream (`Readable`, `Writable`, `Duplex`, `Transform`); chunk; `objectMode` | 4.4 | 3.7.6 (Web Streams, "not Node's `stream` module"), 4.1 |
| backpressure (Node stream sense): `write()` returning `false`, `drain`, `highWaterMark` | 4.4 | 3.7.6 owns the general term and the Web Streams sense; 4.4 owns the Node sense |
| `pipeline`; `stream/promises`; `finished`; `Readable.from`; `Readable.toWeb` / `fromWeb`; stream error handling | 4.4 | none |
| `node:zlib` (gzip as a Transform; compression is named, not studied) | 4.4 | none |
| `node:fs` (callback, promise and sync forms); file descriptor; `FileHandle`; `fs.glob` | 4.5 | 4.4 (`createReadStream` forward reference) |
| error-first callback; `util.promisify` | 4.5 | 1.2.2 (callback: owned there; the Node convention is owned here) |
| atomic write (temp file plus `rename`); `fsync`; `fs.watch` caveats; `EEXIST`/`ENOENT` error codes | 4.5 | none |
| `node:path`; `fileURLToPath`; path traversal check (one guard, not security) | 4.5 | 8.x (forward reference: "path traversal is Chapter 8.x") |
| standard streams (`process.stdin`, `stdout`, `stderr`); `process.argv`; `util.parseArgs`; `readline`; exit code (`process.exitCode`, `process.exit()`) | 4.5 | 1.7.3 (`exitCode`, named); 4.11 (signals) |
| `node:os` (`availableParallelism`, `EOL`, `tmpdir`) | 4.5 | none |
| `EventEmitter`; `on`, `once`, `off`, `emit`; the `error` event rule; listener limit warning; `events.once`; `events.on` (async iterator); `captureRejections` | 4.6 | 1.7.5 (`EventTarget`; `EventEmitter` forward reference), 1.11.9 (event bus lab) |
| `AsyncLocalStorage` (`run`, `getStore`, `enterWith`); async context; context propagation | 4.6 | 4.1 (named) |
| `async_hooks` and `AsyncResource` (legacy layer; `executionAsyncId` named); `diagnostics_channel` (named) | 4.6 | none |
| `node:http` server (`createServer`, `IncomingMessage`, `ServerResponse`); `listen`; port 0; `EADDRINUSE` | 4.7 | 3.7 (Route Handler is the framework's version) |
| socket; `node:net` (TCP server and client) | 4.7 | 4.1 (poll phase names sockets) |
| keep-alive; `http.Agent`; `keepAliveTimeout`, `headersTimeout`, `requestTimeout`, `server.closeIdleConnections()` | 4.7 | none |
| Node.js `fetch` (undici); `Request`, `Response`, `Headers` as globals; response body stream; `fetch` timeout with `AbortSignal.timeout` | 4.7 | 1.7.5 (`fetch` named, forward reference), 3.4.6 (Next.js cache options for `fetch` are not this) |
| `node:dns` (`lookup` versus `resolve`); `node:tls` and `node:http2` (named only); WebSocket client global (named only) | 4.7 | 4.2 (`dns.lookup` uses the pool) |
| configuration (twelve-factor sense); config layering; `--env-file`; `process.loadEnvFile`; `util.parseEnv`; config schema validated at start | 4.8 | 3.11.4 (env vars as OS facts), 1.12.7 (validation) |
| structured logging; log level; log field; correlation id (request id); redaction; log to stdout | 4.8 | 1.7.9 (named), 3.11.5 (secrets in logs), 4.6 |
| error strategy: operational error versus programmer error; error-to-response mapping; error codes; `Error.captureStackTrace`; `--enable-source-maps` | 4.8 | 1.7.2, 1.7.3 (errors) |
| `uncaughtException`; `unhandledRejection` (process handler); `process.on("exit")`; `warning` event | 4.8 | 1.6.4 owns the default mode (cross-reference); 4.1 |
| `child_process` (`spawn`, `execFile`, `exec`, `fork`); stdio; IPC channel; `send` / `message` | 4.9 | 1.8.8 (`execFileSync` shown once) |
| shell injection with `exec` (one example; the rule belongs to Part 08) | 4.9 | 8.x (forward reference) |
| `node:cluster`; primary and worker process; round-robin distribution; process restart on exit | 4.9 | 4.2 (comparison with threads) |
| scaling a Node process: vertical (cores) versus horizontal (instances); shared-nothing; stateful versus stateless process; sticky sessions (named) | 4.9 | 9.3 and 9.4 own the system-level horizontal scaling; 4.9 owns the process level |
| throughput; latency percentile (p50, p95, p99); load run (autocannon named, not installed) | 4.9 | 3.10 (field versus lab words are separate); 9.2 and 10.7 cross-reference this row |
| CPU profile; flame graph; `--cpu-prof`; `--heap-prof`; `--inspect`; `node:inspector` | 4.10 | 1.9.6 (`--cpu-prof` named), 4.1 |
| `perf_hooks`: `performance.mark`, `measure`, `timerify`, `PerformanceObserver` | 4.10 | 1.9.6 owns `performance.now()` |
| heap snapshot; retainer; retained size versus shallow size; dominator; detached object | 4.10 | 1.9.3, 1.9.8 (named) |
| `v8.getHeapStatistics`; `process.memoryUsage()` fields (`rss`, `heapUsed`, `external`, `arrayBuffers`); `--trace-gc` | 4.10 | 1.9.2 (GC generations: owned there), 4.3 (`arrayBuffers`) |
| `--heapsnapshot-signal`; `v8.writeHeapSnapshot`; diagnostic report (`--report-on-signal`) | 4.10 | none |
| graceful shutdown; draining; shutdown timeout; shutdown order | 4.11 | 3.11 (`docker stop` ended in 0.2 s with 143: observed, not explained), 4.7 (`server.close`) |
| signal handling in Node (`SIGTERM`, `SIGINT`, `process.once("SIGTERM")`); exit codes 143, 137 and their meaning | 4.11 | 4.5 (exit code), 4.8 |
| liveness; readiness; startup probe; health check semantics | 4.11 | 3.7.10 owns the "health route" (the endpoint); 4.11 owns what it must and must not check |
| PID 1; init process (`docker run --init`, tini named); zombie reaping | 4.11 | 3.11.3 (container) |
| `--max-old-space-size` and `--max-old-space-size-percentage`; container memory limit versus V8 heap; OOM kill (137) | 4.11 | 1.9.2, 4.10 |
| `HEALTHCHECK` (Dockerfile) and Kubernetes probe fields (YAML shown, not run) | 4.11 | 3.11.3 |

Notes on contested ownership.

- Event loop. Part 01 (1.6.2) owns the general idea. 4.1 owns only what is Node-specific:
  the phases, `setImmediate`, `process.nextTick`, event loop delay and utilization. The
  phases are one chapter's job; no other chapter draws them again.
- `Buffer` and typed arrays. 4.2 uses `ArrayBuffer` for transfer lists before 4.3
  defines it; it says one sentence ("a block of raw bytes; Section 4.3.1") and does not
  teach it.
- Backpressure. The glossary row `backpressure` belongs to Section 3.7.6. 4.4 adds the
  row `backpressure (Node stream sense)` and says in its first paragraph that Section
  3.7.6 owns the general idea and the Web Streams call (`pull`).
- Health. 3.7.10 owns "health route" (an endpoint). 4.11 owns liveness, readiness and
  startup (what each says to an orchestrator). 4.8 and 4.9 may say "a health check
  (Chapter 4.11)" and no more.
- Unhandled rejection. 1.6.4 owns the default mode (`throw`). 4.8 owns the process-level
  handlers and the decision to log and exit.
- `AbortSignal`. Owned by 1.7.5; 4.4, 4.7, 4.9 and 4.11 use it and cross-reference.
- `fetch`. 4.7 owns Node's global `fetch` (undici). Next.js's patched `fetch` and its
  cache options stay with 3.4.6; 4.7 says once that it is a different layer.
- `process.env`. 3.11.4 owns "environment variable"; 4.8 owns how a service layers,
  validates and exposes configuration and the `--env-file` family.
- Fail fast. 3.11.5 owns the term (with `register()`); 4.8 uses it for config checks and
  cross-references it.
- `structuredClone`. 1.3.6 owns it; 4.2 teaches the structured clone algorithm only as
  the rule `postMessage` applies and cross-references 1.3.6.
- `--max-old-space-size`. 1.9.2 forwards to 4.11. 4.10 may use the flag in a run with
  "see Section 4.11.x" and one clause; 4.11 owns the meaning and the container rule.

### 3.2 Owned outside Part 04 and used here (listed, not re-owned)

| Term | Owner | How Part 04 uses it |
| --- | --- | --- |
| event loop; task and microtask queue; run-to-completion; blocking the event loop | 1.6.2 | 4.1 adds the Node phases; 4.2 adds the fixes |
| promise; `async`/`await`; unhandled rejection; concurrency limit; `AbortSignal`; cancellation | 1.6.3, 1.6.4, 1.6.7, 1.7.5 | used as taught |
| `Error`, `cause`, error classes, `finally`, `using` | 1.7.2, 1.7.3, 1.7.7 | used as taught; 4.5 uses `using` for file handles |
| ES module, CommonJS, `import.meta`, module resolution | 1.8 | 4.1 names the loaders only |
| stack and heap, garbage collection, memory leak, `FinalizationRegistry` | 1.9.2, 1.9.3 | 4.10 uses them in production |
| `performance.now()`, microbenchmark | 1.9.6 | 4.10 adds `perf_hooks` marks |
| Zod, schema validation, trust boundary | 1.12.7 (Zod), 2.8 (Standard Schema) | 4.8 validates config with Zod |
| `node:test` | 1.1.7 | every lab test |
| Web Streams, `ReadableStream`, NDJSON | 3.7.6 | 4.4 shows the bridge |
| health route, Route Handler, BFF | 3.7.10, 3.7 | 4.7 compares; 4.11 deepens health |
| environment variable, secret, fail fast, `register` | 3.11.4, 3.11.5 | 4.8 and 4.11 cross-reference |
| container, image, multi-stage Dockerfile, `docker stop` exit 143, `HEALTHCHECK` not covered | 3.11.3 | 4.11 goes deeper, not again |
| reverse proxy, version skew | 3.11.9 | 4.9 and 4.11 cross-reference |
| security headers, nonce, CSP | 3.11.6, 3.11.7 | not used in Part 04 |
| retry with exponential backoff (code level) | 1.7.6 | 4.7 reuses `src/lib/retry.mts` |
| idempotency key | 3.7.9 | 4.7 lab reuses the idea |

### 3.3 Forward references the earlier Parts already made (binding)

| Pointer found in book/ | Owner chapter | What the chapter must say |
| --- | --- | --- |
| 1.7.2: process-level handler (Chapter 4.8) | 4.8 | `uncaughtException` / `unhandledRejection` handlers |
| 1.7.9: structured logging, logs as fields (Chapter 4.8) | 4.8 | a structured logger with redaction |
| 1.7.5, 1.7.8: `fetch` (Chapter 4.7), `EventEmitter` (Chapter 4.6) | 4.7, 4.6 | an abortable `fetch`; `getEventListeners` and the listener leak |
| 1.6.2, 1.6.9, 1.6.13, 1.6.14: worker threads (Chapter 4.2) | 4.2 | moving CPU work off the main thread |
| 1.8.3: worker threads have their own module graph (Chapter 4.2) | 4.2 | one paragraph |
| 1.8.8: `execFileSync` (Chapter 4.9) | 4.9 | child processes |
| 1.7.7: file API (Chapter 4.5) | 4.5 | `fs/promises`, `FileHandle`, `using` |
| 1.9.2: `--max-old-space-size` (Chapter 4.11); secrets in heap snapshots (Chapter 4.10) | 4.11, 4.10 | meaning of the flag; secrets in a snapshot |
| 1.9.3, 1.9.8, 1.9.10: heap snapshots (Chapter 4.10) | 4.10 | two-snapshot comparison |
| 1.9.6: `node --cpu-prof` (Chapter 4.10) | 4.10 | reading a CPU profile |
| 1.11.9: `EventEmitter` and a durable queue (Chapter 4.6) | 4.6 | typed `EventEmitter`; durable queue is Part 07 |
| 3.6/3.7 (Web Streams, "not Node's `stream` module, Chapter 4.4") | 4.4 | the Node stream model and the bridge to Web Streams |
| 3.11.3 (Chapter 4.11 goes deeper); 3.11.5 (a health check that acts on the 500, Chapter 4.11) | 4.11 | probes that act on a 500; shutdown; PID 1 |

## 4. Allowed before taught

Within Part 04 and from Part 04 into earlier Parts' "forward reference" promises.

| Concept | May be used before its owner | Must be avoided before its owner |
| --- | --- | --- |
| `Buffer` | 4.1 and 4.2 may show a `Buffer` returned by an API with "a block of bytes; Chapter 4.3" | slicing, encodings, framing before 4.3 |
| stream, `pipeline` | 4.1 may name "a stream of chunks (Chapter 4.4)"; 4.3 may use `Readable.from([...])` as a source with "Chapter 4.4" | `pipe`, `pipeline` code, `highWaterMark` before 4.4 |
| `fs` | 4.1 uses `fs.readFile` as the example of a thread-pool call (one call, explained as "reads a file; Chapter 4.5"); 4.2 uses `fs.readFile` the same way; 4.3 may read a file to a `Buffer` | `createReadStream`, `FileHandle`, directories, watch before 4.5 |
| `EventEmitter` | 4.1-4.5 may use `emitter.on` through a returned object (a stream or a worker) with "an `EventEmitter` (Chapter 4.6)" | writing a custom emitter before 4.6 |
| `node:http` | 4.1 may use a three-line server as a probe of event loop delay with "Chapter 4.7"; 4.2 may use one to show a blocked server; 4.4 uses `IncomingMessage` as a source of chunks with one sentence | headers, routing, keep-alive, timeouts before 4.7 |
| `fetch` | 4.2 and 4.4 may call it with "Node's `fetch`, Chapter 4.7" | agents, undici options before 4.7 |
| `AsyncLocalStorage` | 4.2 may name that a worker has its own store; no code | before 4.6 |
| logging | 4.1-4.7 use `console.log` for run output with "structured logging is Chapter 4.8" at first use of a log call that matters | levels, redaction, correlation ids before 4.8 |
| `process.on("SIGTERM")` | 4.1-4.8 may use `process.once("SIGTERM", ...)` only in a one-line example of cleaning a temporary directory, with "Chapter 4.11" | shutdown order, draining, exit codes 143/137 before 4.11 |
| `child_process` | 4.2 may compare "a process is heavier than a thread (Chapter 4.9)" | before 4.9 |
| `--cpu-prof`, `--heap-prof`, heap snapshots | 4.1 and 4.2 may run `node --cpu-prof` once to show where time goes, with "reading a profile: Chapter 4.10" | the flame graph vocabulary before 4.10 |
| Express, NestJS, `req`/`res` frameworks | never (forward reference "Part 05") | before Part 05 |
| database drivers, queues, caches | never (Part 06, 07, Redis forward references only) | before Part 06 |
| JWT, hashing, `node:crypto`, TLS certificates, CSRF, rate limiting | never; one forward reference to Part 08 or 07.11 where an example would use them (`randomUUID` for ids is allowed: one clause) | before Part 08 |
| observability stack (metrics, traces, OpenTelemetry) | never (forward reference "Section 9.7") | before 9.7 |
| load testing tools | 4.9 may name autocannon and show its output only if it was run from a temporary folder; no installation in the repo | none |
| TypeScript | the strict, erasable-syntax subset of the repository (`.mts`, `erasableSyntaxOnly`); generics only as taught in 1.10-1.12 | enums, namespaces, decorators |

## 5. Toolchain and environment (what the chapter plan writers must know)

Environment checked 2026-12-20 for this plan.

- `node -v` printed `v26.14.0` (after `source /opt/nvm/nvm.sh && nvm use 26`; verify in
  every session). `npm -v` printed 11.21.3. `docker --version` printed
  `Docker version 29.9.3, build 5457199`. Docker has a client but no daemon by default;
  a private daemon can be started by hand (socket `/tmp/dk311`; see GUIDE.md, Chapter
  3.11 probes). Only 4.11 needs it; 4.1-4.10 do not use Docker.
- Machine: 4 CPUs (`os.availableParallelism()` printed 4, `nproc` printed 4); `ulimit -n`
  20000. Worker and cluster chapters (4.2, 4.9) must print the core count they ran on and
  must not claim speed-ups beyond what 4 cores allow.
- `nodejs.org` is reachable through the proxy (`https://nodejs.org/dist/index.json` and
  `https://nodejs.org/api/worker_threads.html` answered 200). `nextjs.org`, `web.dev` and
  `developer.chrome.com` may be unreachable: for Part 04, prefer the Node.js docs at
  `https://nodejs.org/api/` and the shipped `node --help` and runtime behaviour as
  sources, and say "not fetched" for any page that was not.
- Facts probed on Node 26.14.0 while writing this plan (each chapter plan re-runs the
  ones it uses; several earlier plan facts did not reproduce, so no plan fact is trusted
  as an output): `process.versions` libuv 1.52.1, undici 8.12.4, V8
  14.6.202.34-node.58, OpenSSL 3.5.9; `util.parseEnv`, `process.loadEnvFile`,
  `fs.glob`, `v8.writeHeapSnapshot`, `perf_hooks.monitorEventLoopDelay`,
  `performance.eventLoopUtilization`, `worker_threads.Worker`, global `fetch` and
  `WebSocket`, `Uint8Array.fromBase64` and `http.Server.prototype.closeAllConnections`
  exist; `node --help` lists `--env-file`, `--env-file-if-exists`, `--heapsnapshot-signal`,
  `--cpu-prof`, `--heap-prof`, `--permission`, `--report-on-signal`,
  `--max-old-space-size-percentage`, `--watch` and `--watch-kill-signal`. `AsyncLocalStorage`
  is not a global (import from `node:async_hooks`).
- Rule for plan facts: a chapter plan writer re-runs every fact it will rely on (a flag,
  a default, a timing, an exit code) on Node 26.14.0 and records the real output. A
  number in this plan is a pointer, not a result.
- Word caps: each chapter 5,500-7,000 prose words (hard cap 7,000; the chapter plan
  states its own target), counted by `node scripts/word-count.mjs`; lines of code at
  most 90 characters.
- Examples: `examples/4.X/` (small, runnable, type-checked by `examples/tsconfig.json`
  with `npm run typecheck:examples`), run with `node file.mts`; examples must not import
  `acme-orders` code (decisions.md 2026-11-19). Lab code lives in `acme-orders/server/`
  and may import the core package.
- Tests: `node:test` through the existing `npm test` runner. Servers in tests listen on
  port 0 and close in `after`; no test depends on a fixed port, wall-clock timing
  tighter than a stated tolerance, or the network. Tests that spawn processes (4.2, 4.9,
  4.11) use short timeouts and clean up children, including in failure paths.
- No new heavy dependency in `acme-orders`. The lab server uses only Node core modules,
  the existing `zod` 4.6.7 (4.8) and the existing core package. Rows below record the
  tools that are only named or only run from a temporary folder.

## 6. Lab arc (acme-orders/server/)

Goal: a small, real Node.js HTTP service ("acme-orders-server") built chapter by chapter
from `node:http` and Node core modules only, so that Part 05 can replace its HTTP layer
with Express and NestJS and keep its core (workers, streams, config, logging, shutdown).
It serves the Acme Orders core (`acme-orders/src/`: pricing, order, import, export,
event bus) over HTTP.

Existing state (inspected 2026-12-20): `acme-orders/` has `src/` (core), `web/` (Vite
app, Part 02), `web-next/` (Next.js storefront, Part 03; imports nothing from `web/`).
`npm test` runs `tsx ... --test "{src,web,web-next/test}/**/*.test.*"` and reported 306
tests, 306 pass, 0 fail (about 15 s; that is the total of the `src`, `web` and
`web-next/test` suites together, run 2026-12-20). `npm run typecheck` is `tsc && tsc -p web && tsc -p
web-next` and passes. Run both again before the first lab and at each chapter's end;
the totals in this table are targets, the real numbers come from the run.

Structure decision: a new directory `acme-orders/server/` with its own `tsconfig.json`
(same strict options as the root `tsconfig.json`, `types: ["node"]`, `include:
["src/**/*.mts", "test/**/*.mts", "bin/**/*.mts"]`), no own `package.json` and no own
`node_modules` (it shares `acme-orders/package.json` like `web/` does). Chapter 4.1 makes
the two shared changes in `acme-orders/package.json`:

- `typecheck`: `tsc && tsc -p web && tsc -p web-next && tsc -p server`.
- `test`: the glob `{src,web,web-next/test}/**/*.test.*` becomes
  `{src,web,web-next/test,server}/**/*.test.*`.
- scripts: `dev:server` (`node server/bin/serve.mts`), added in 4.7 when there is a
  server; the other `bin/` scripts are run directly with `node`.

`server/` imports the core by self-reference (`"acme-orders"`, defined by `exports`) or a
relative path; 4.1 decides which by running both through `tsc -p server` and `node`,
and records the choice in decisions.md. Imports use `.mts` extensions
(`allowImportingTsExtensions`). No file under `acme-orders/web` or `web-next` changes in
Part 04. Port 10 (testing) later replaces `node:test` helpers; nothing here installs
Vitest.

After every chapter, `npm test` and `npm run typecheck` in `acme-orders/` pass. The test
count after a chapter equals 306 plus the chapter's new server tests; each chapter
records the new count.

| Chapter | Lab adds | Creates / changes | Needs from earlier |
| --- | --- | --- | --- |
| 4.1 | The package skeleton and an event loop probe: `loop-probe.mts` (`monitorEventLoopDelay`, ELU, a `report()` that returns a plain object), the phase demonstration run once as an example, and the two `acme-orders/package.json` script changes | creates `server/tsconfig.json`, `server/src/loop-probe.mts`, `server/test/loop-probe.test.mts`; changes `acme-orders/package.json` (typecheck and test glob), `acme-orders/README.md` (one line) | core package exports (`createPricer`) |
| 4.2 | A pricing worker pool: `price-pool.mts` (fixed-size pool of `Worker`s running `createPricer`, `run(job)`, `close()`, `resourceLimits`, rejects on worker error, transfers a buffer), a CPU-heavy `priceAll(orders)` shown blocking the loop and then off the loop (loop probe from 4.1 measures both) | creates `server/src/workers/price-pool.mts`, `server/src/workers/price-worker.mts`, tests (pool returns the same totals as the in-thread pricer; a thrown error rejects; `close()` ends all workers) | 4.1 `loop-probe`; core `createPricer` |
| 4.3 | A binary order frame codec: `order-frame.mts` (length-prefixed, big-endian, UTF-8 text fields, CRC not used; `encodeOrder`, `decodeOrders(buffer)` over partial buffers) and base64url order cursors for pagination; the pool from 4.2 carries a frame as a transferred `ArrayBuffer` | creates `server/src/codec/order-frame.mts`, `server/src/codec/cursor.mts`, tests (round trip, partial frame waits, truncated and over-long frames reject, cursor tamper detection by structure only); changes `price-pool.mts` to accept frames | 4.2 pool |
| 4.4 | A streaming export: `export-orders.mts` (`Readable.from` an async generator of orders, a `Transform` to NDJSON, optional gzip, `pipeline` to a `Writable`), tested with a slow consumer to show backpressure (`write()` returns false, memory bounded) | creates `server/src/export/export-orders.mts`, tests (output equals the in-memory result for 10,000 orders; the generator pulled no more than `highWaterMark` ahead of a stalled writer; an error in the middle destroys all stages) | 4.3 codec; core `export-csv` for the format row |
| 4.5 | A file-backed order store and a CLI: `file-store.mts` (append-only NDJSON file plus atomic snapshot write: temp file, `fsync`, `rename`), `import-cli.mts` (reads stdin or `--file`, `util.parseArgs`, exit codes 0/1/2) | creates `server/src/store/file-store.mts`, `server/bin/import-orders.mts`, tests (a crash between temp write and rename leaves the old snapshot readable; a corrupt last line is detected; exit codes through `spawn` use `--import` of nothing external) | 4.4 export; 1.7 `using` helpers |
| 4.6 | A typed event emitter over the core event bus and a request context: `server-events.mts` (typed `EventEmitter` wrapper `order.created` etc., `error` handling, listener cleanup), `request-context.mts` (`AsyncLocalStorage` with `requestId` and `tenantId`, `withContext`, `getContext`), proof that context survives `await`, timers and `EventEmitter` callbacks and is lost across a worker | creates `server/src/events/server-events.mts`, `server/src/context/request-context.mts`, tests (context across `await`, `setTimeout`, a stream callback; two concurrent contexts do not mix; emitter without an `error` listener is tested to throw) | 4.1 loop; core `event-bus` |
| 4.7 | The HTTP server: `http-server.mts` on `node:http` only (routes `GET /orders`, `POST /orders`, `GET /orders/export` streaming 4.4, `GET /health` placeholder), JSON body reader with a size limit, timeouts set, request context from 4.6; `api-client.mts` using `fetch` with `AbortSignal.timeout` and retry from `src/lib/retry.mts` | creates `server/src/http/http-server.mts`, `server/src/http/body.mts`, `server/src/http/api-client.mts`, `server/bin/serve.mts`, tests (port 0; 201 on create, 413 on oversize body, 404, aborted client request, timeout), adds `dev:server` script | 4.4, 4.5 (store), 4.6 (context) |
| 4.8 | Configuration, logging and the error strategy: `config.mts` (Zod schema over `process.env` and an `--env-file`, fail fast with names not values), `logger.mts` (JSON lines on stdout, levels, redaction, `requestId` from the context), `errors.mts` mapping (domain errors to HTTP status and stable codes; unknown errors to 500 with a log), process handlers `uncaughtException` and `unhandledRejection` that log and exit with a defined code | creates `server/src/config.mts`, `server/src/log/logger.mts`, `server/src/http/error-handler.mts`, `server/src/process-handlers.mts`, tests (invalid config lists variable names only; secrets are redacted; a programmer error returns 500 with no stack in the body; an operational error returns its mapped status), changes `http-server.mts` | 4.6 context, 4.7 server; core `lib/errors.mts` |
| 4.9 | A cluster entry and a worker process: `cluster-main.mts` (`node:cluster` primary that forks `os.availableParallelism()` workers, restarts one that dies, caps the restart rate), `export-process.mts` (`fork`ed child that exports a tenant over IPC), and a measured comparison of one versus N processes with a small hand-written load script (`fetch`, fixed concurrency, p50/p99) | creates `server/src/cluster/cluster-main.mts`, `server/src/cluster/restart-policy.mts`, `server/bin/serve-cluster.mts`, `server/src/child/export-process.mts`, tests (restart policy as a pure function; `fork` IPC round trip; a killed child is observed), `server/scripts/load.mts` | 4.7 server, 4.8 config and logger |
| 4.10 | Diagnostics in the server: `diag.mts` (guarded `/debug/memory` JSON of `process.memoryUsage()` and heap statistics, `v8.writeHeapSnapshot` on demand, `--heapsnapshot-signal` documented), a deliberately leaking route kept in `examples/4.10/` (not in the server) and the fix applied to a server cache that had the same defect (an unbounded `Map` replaced by the core `lru-cache`); a performance mark per request | creates `server/src/diag/diag.mts`, `server/src/diag/request-timing.mts`, tests (the memory endpoint is off unless enabled in config; timing entries are recorded; the bounded cache holds a maximum), changes `http-server.mts` | 4.8 config, 4.9 load script; core `lib/lru-cache.mts` |
| 4.11 | Shutdown, probes and a container: `shutdown.mts` (ordered `stop()`: stop accepting, `closeIdleConnections`, wait for in-flight requests up to a timeout, close the pool and log flush, exit code), `/livez` and `/readyz` (readiness false while draining), a `Dockerfile.server` reusing the 3.11 pattern (non-root, pinned base, `--init` run, `HEALTHCHECK` command, memory flag) and a `docker stop` run if a private daemon can be started | creates `server/src/shutdown.mts`, `server/src/http/probes.mts`, `acme-orders/server/Dockerfile`, tests (SIGTERM through `spawn`: exit 0 after in-flight request completes; second signal forces exit; `/readyz` flips to 503 during drain), changes `serve.mts` and `cluster-main.mts` | everything above; 3.11.3 Dockerfile style |

**As built (2026-12-23, final review m-6).** The table above is the plan; five rows
changed in delivery, each recorded in decisions.md and the chapter plan, and the next Part
plan reads the real structure: (1) 4.9: `child/export-process.mts` became
`src/child/summary-process.mts`, `run-summary.mts` and `run-tool.mts`; (2) 4.9:
`server/scripts/load.mts` became `server/bin/load.mts`; (3) 4.10: `diag/diag.mts` became
five modules under `src/diag/` plus `bin/serve-diag.mts`; `request-timing.mts` was dropped
and no `lru-cache` bound was added, because the server has no cache to bound; (4) 4.11:
`src/shutdown.mts` became `src/shutdown/shutdown.mts` and `shutdown-config.mts`; (5) 4.11:
`cluster-main.mts` and `serve.mts` were not changed; new files are `cluster-stop.mts`,
`app/start-app.mts` and `bin/serve-prod.mts`, plus `server/Dockerfile` and
`server/deploy/pod.yaml`. `acme-orders/package.json` gained no dependency; `npm test` ends
at 569 tests (263 in `server/`).

If a chapter's lab cannot be delivered inside its word cap, record the deviation in the
chapter plan and decisions.md as Part 03's final review recorded 3.6 (do not silently
drop files). Labs are guided like those of Part 03: one run, real output, tests that
`npm test` runs.

## 7. Word budget (prose words)

Target about 6,400 prose words per chapter; each chapter lands within 5,500-7,000 and
within 10% of its budget. Code and run output are counted separately by
`node scripts/word-count.mjs`.

| Chapter | Budget |
| --- | --- |
| 4.1 | 6,400 |
| 4.2 | 6,400 |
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

Part total near 70,000 (Part 03 ended at 73,530). A chapter plan may raise its own
target up to 7,000 only with a reason in its plan (a fourth lab section, or measured runs
that need the room); the Part total then stays below 77,000. Part 02 and Part 03
chapters that ended near the cap spent the room on labs and clinics; Part 04 expects the
same for 4.2 (worker pool), 4.4 (streams) and 4.11 (shutdown) and the smaller room for
4.3, 4.5 and 4.6.

## 8. Versions (checked 2026-12-20)

Reused without change (rows in course/versions.md):

| Tool | Pinned | Notes for Part 04 |
| --- | --- | --- |
| Node.js | 26.14.0 | The runtime of every run and the pin of the Docker base image `node:26.14.0-bookworm-slim` (Chapter 3.11). Re-checked against `https://nodejs.org/dist/index.json` on 2026-12-20: v26.15.1 (2026-12-17) and v26.15.0 (2026-12-07) exist (Lithium, V8 14.6.202.34 unchanged). The pin stays 26.14.0 because the installed runtime, the 3.11 image and every Part 01-03 run use it; version boxes say "run on 26.14.0; 26.15.1 is current". A chapter that finds a 26.14-to-26.15 difference in a Part 04 fact records it with a `::: version` callout. |
| @types/node | 26.6.6 | npm registry on 2026-12-20: latest 26.x is 26.6.12 (2026-12-10); pin kept because it is installed and `npm run typecheck` passes with it; a bump is a separate decision. |
| TypeScript | 6.0.3 | `.mts`, `erasableSyntaxOnly`, `node file.mts` (type stripping). |
| tsx | 4.23.15 | Used only by `npm test` (as in Parts 01-03). |
| zod | 4.6.7 | 4.8 only. |
| Docker Engine and CLI | 29.9.3 | 4.11 only; `docker --version` printed it on 2026-12-20. |
| `node:26.14.0-bookworm-slim` | digest in versions.md | 4.11 only; the floating `node:26-bookworm-slim` already printed v26.15.0 on 2026-12-16. |

New rows to add to course/versions.md when the chapter that uses them is written (the
chapter plan writer verifies each and logs it; this plan does not add them, except the
two note changes in "Verification done now"):

| Tool | Version found | Use in Part 04 | Source |
| --- | --- | --- | --- |
| autocannon | 9.0.0 (npm modified 2026-11-06) | Named in 4.9; run only if the plan writer confirms it installs in a `mktemp -d` folder, never a dependency of `acme-orders`; the lab's own `load.mts` is the primary tool | `npm view autocannon version` |
| pino | 10.4.0 (npm modified 2026-10-02) | Named only in 4.8 as the library a team would adopt; the lab writes its own logger so the field model is visible; not installed | `npm view pino version` |
| undici | 8.14.1 (npm modified 2026-12-04); Node 26.14.0 bundles 8.12.4 (`process.versions.undici`) | Named in 4.7 as the engine behind global `fetch`; not installed | `npm view undici version`; `node -p process.versions.undici` |
| clinic 13.0.0, 0x 6.0.0 | npm registry | Considered for 4.10 and not used: they are not needed for what `--cpu-prof`, `--heap-prof` and Chrome DevTools show; named at most as further reading; flame graphs come from the built-in profiler's `.cpuprofile` and DevTools | `npm view clinic version`, `npm view 0x version` |
| Chrome DevTools (Chrome 158) | as in the 3.10 row | 4.10 opens `.cpuprofile` and `.heapsnapshot` files; the Chapter 3.10 Playwright pattern applies if a screenshot is needed; if the browser cannot be driven, the chapter reads the files by script and says so | versions.md "Tools named in Chapter 3.10" |
| piscina, PM2, Kubernetes | not verified | Named only (worker pool library, process manager, orchestrator); no installs, no versions asserted | none |
| `fetch`, `node:*` core modules | Node 26.14.0 | Behaviour comes from `https://nodejs.org/api/` for 26.x and from runs | https://nodejs.org/api/ |

Verification done now (2026-12-20), written to course/versions.md in this commit: the
Node.js row's status (26.15.1 current, pin kept) and the @types/node row (26.6.12 current,
pin kept); both pins are unchanged.

To verify at chapter time (decisions logged by each chapter's plan writer):

- Whether `server/` imports the core by self-reference or by relative path (4.1).
- `--max-old-space-size-percentage` semantics in a container (4.11; present in
  `node --help` on 26.14.0, introduced in a version the plan writer must look up and
  cite at `https://nodejs.org/api/cli.html`).
- Which of `fs.watch`, `fs.glob` and `--permission` the chapter 4.5 plan keeps (named or
  run); the `--permission` model may stay a named paragraph.
- Whether a Docker daemon can run in the session (private `dockerd`, socket
  `/tmp/dk311`); if not, 4.11 says "not run" for every container claim and runs the
  shutdown tests on the host only.
- Whether a Chrome DevTools session is available for 4.10, and the `.heapsnapshot`
  reading approach if not (a script that loads the file as JSON and counts nodes by
  constructor).

## 9. Guarantees

- Every example that produces output is saved under `examples/4.X/` or in
  `acme-orders/server/`, actually run, and its real output pasted. No hand-typed output;
  a run that varies (timings, pids, ports, heap sizes) is shown with the caveat and
  tested by ranges, never exact values.
- Every `::: version` callout takes its versions from course/versions.md.
- `npm test` and `npm run typecheck` in `acme-orders/` pass at the end of every lab; the
  chapter log in course/progress.md records the real test count.
- Term ownership matches section 3; `node scripts/check-refs.mjs` and
  `node scripts/check-book.mjs` pass at every commit.
- Part 04 chapters do not teach terms owned by Parts 05-10: they carry forward
  references (Express and NestJS 5.x, databases 6.x, API design 7.x, security 8.x,
  system design 9.x, testing 10.x).

## 10. Risks and open questions (flag now, decide in the chapter plan)

- **Timing results depend on the machine.** 4 cores. Chapters 4.2, 4.9 and 4.10 report
  timings as examples of one run and assert only shapes (a number larger or smaller than
  another by a stated margin) in tests.
- **Process and signal tests can hang.** Every spawned child has a timeout and is killed
  in `after`; a test that leaves a child alive is a defect.
- **`dns`, `tls`, `http2` and `WebSocket`** are named in 4.7 and not studied; Part 07.7
  owns real-time and Part 08 owns TLS.
- **Overlap with Part 05.** Routing, middleware and request lifecycle belong to Chapters
  5.1-5.2. The 4.7 lab implements the minimum (a path switch) so the later Part can
  replace it; 4.7 does not teach a router.
- **Overlap with 3.11.** 4.11 may re-run a `docker stop` only to explain what the
  process does with the signal (the handler, the order, the exit code); it does not
  re-teach the Dockerfile or `next start`.
- **Observability.** 4.8 teaches logs as events a service writes; metrics, traces and
  SLOs stay in 9.7. 4.10 shows `perf_hooks` and V8 statistics as data, not a dashboard.
- **Graceful shutdown and `next start`.** 4.11 uses the lab server; the Next.js server's
  own `SIGTERM` behaviour (3.11) is not re-measured unless the chapter plan finds it
  necessary and says so.
- **The unreviewed draft on `origin/deepiaworkflow`** was not read and is not used. Part
  04 starts from `main` (8dff125).

## 11. Accepted gaps (decided now)

- `node:crypto` (hashes, random bytes, key derivation): Part 08. 4.3 uses `randomUUID`
  and says so in one clause.
- `node:sqlite`, database drivers and connection pools: Part 06.
- `node:vm`, `node:repl`, `node:readline/promises` beyond one example, `node:module`
  hooks and loaders, WASI, N-API: out of scope; named only where a section needs the
  word.
- Single Executable Applications, `node --permission` as a security feature, and
  `node:sea`: named in 4.11 at most; security evaluation is Part 08.
- Deno and Bun comparisons: not covered (Part 09.8 may mention runtimes).
- Web Streams versus Node streams for everything: 4.4 shows the bridge once; the Web
  Streams API stays Chapter 3.7.6.
