# Chapter 4.1 — Node Architecture: V8, libuv & Event Loop Phases

Status: approved (automatic, 2026-12-20)

Part: 04. Prerequisites: 1.6.2 (call stack, task queue, microtask queue, run-to-completion,
blocking the event loop; the one place the event loop is defined), 1.6.3 and 1.6.4
(promises, `async`/`await`, microtasks in use), 1.2.7 (`setTimeout` runs "about" `ms`
later), 1.9.2 (heap, garbage collection), 1.9.5 (JIT tiers, deoptimization, hidden classes,
inline caches: already taught), 1.9.6 (`performance.now()`, warm-up), 1.8 (ES modules and
CommonJS; the loaders are named only), 1.7.5 (`AbortSignal`, unused here), 1.1.7
(`node:test`). Outside Part 01: 3.11.2 (`next start` is a Node process; named once).
Forward only (one plain sentence each, no teaching; use "Chapter", not "Section"): Chapter
4.2 (thread pool, `UV_THREADPOOL_SIZE`, worker threads, CPU-bound versus I/O-bound),
4.3 (`Buffer`), 4.4 (streams), 4.5 (`fs`), 4.6 (`EventEmitter`, `AsyncLocalStorage`), 4.7
(`node:http`, sockets), 4.8 (`process.on("exit")`, logging), 4.10 (reading a CPU profile),
4.11 (`--max-old-space-size`, signals), Chapter 9.7 (observability).

## Scope

What a Node.js process is made of and how it runs JavaScript: the runtime as V8 plus libuv
plus the core modules plus the bindings between them (and the threads the process really
has); what Node adds to what Section 1.9.5 already taught about V8 (flags pass through,
compilation runs on a background thread, the heap limit is a V8 flag); what libuv is (the
loop, handles, requests, the thread pool and the operating system's own readiness
mechanism, and what keeps the loop alive); the six loop phases and what each runs;
`setImmediate` against `setTimeout`; `process.nextTick` against promise microtasks, the
drain between callbacks and how a tick loop starves the loop; event loop delay and event
loop utilization as the two numbers that say how healthy the loop is; and one `--cpu-prof`
run to show that "the loop is busy" has a cause that a tool finds. The lab creates the
`acme-orders/server` package skeleton (so that every later chapter has a place to put
code), the import decision for the core, an event loop probe with tests, and the two
`acme-orders/package.json` script changes.

Out of scope, named in one sentence at most: the libuv thread pool as a design (Chapter
4.2: this chapter only shows the threads exist and that `fs` uses them while a socket does
not), worker threads, `Buffer`, streams, `EventEmitter`, `AsyncLocalStorage` and `async_hooks`
(4.6), HTTP (4.7), `process.on("exit")` and `uncaughtException` (4.8), reading a flame graph
(4.10), `--max-old-space-size` and signals (4.11), writing a native addon or N-API (named
only), Node.js startup snapshots and `node:sea` (not run), Windows and macOS loop
differences (the docs name them; only Linux x86_64 was run), Node.js versions other than
26.14.0 (26.15.1 exists; not run), V8 internals beyond Section 1.9.5 (Turboshaft, Liftoff,
Wasm tiers: named, not run), Deno and Bun (accepted gap, Part plan section 11), the
`Histogram` statistics added in 26.x (`ewmaMean`, `ksTest` and others exist in this build;
not taught), the `uvMetricsInfo` field of `performance.nodeTiming` (exists; its meaning was
not verified, so it is not used).

## Verified facts already in hand

Every item below was run on 2026-12-20 with Node.js 26.14.0 (`source /opt/nvm/nvm.sh &&
nvm use 26`; `node -v` printed `v26.14.0`), 4 CPUs (`nproc` 4), in scratch folders outside
the repo (`$SCRATCH/f` for probes, `$SCRATCH/ao` for a copy of `acme-orders`; the copy used
`tar --exclude=./node_modules --exclude=./web-next/node_modules ...` then `cp -al` for
both `node_modules` folders; `ls node_modules | wc -l` printed 56 and `web-next/
node_modules` 24, and `node_modules/node_modules` did not exist: the 3.11 plan's scratch
bug lesson). Ports 3601 to 3605 answered nothing (curl exit 7) before use; servers were
stopped by pid and curl exit 7 was checked after. None of this is book text yet: every
section writer re-runs the item into a saved file and replaces any number that differs.
Timings and counts are observations of one machine; a number is printed as the run printed
it, with the run count, and the section says it will differ for the reader. nodejs.org was
reachable (`/api/perf_hooks.html`, `/api/timers.html`, `/api/process.html`,
`/api/deprecations.html`, `/api/cli.html` answered 200; the event-loop guide answered a
redirect to `https://nodejs.org/learn/asynchronous-work/event-loop-timers-and-nexttick`,
200). `docs.libuv.org` answered 403 from the proxy (not fetched: say so). `v8.dev/blog/
maglev` answered 200 (already cited by 1.9.5).

1. `process.versions` (4.1.2). `node` 26.14.0; `v8` `14.6.202.34-node.58`; `uv` `1.52.1`;
   `undici` `8.12.4`; `openssl` `3.5.9`; `zlib` `1.3.2.1-motley-9f9f52c`; `modules` `147`
   (the ABI number native addons are built against); `napi` `10`; `icu` `78.3`; `unicode`
   `17.0`; `llhttp` `9.4.4`; `nghttp2` `1.71.0`; `ada` `4.0.0`; `simdjson` `5.1.1`. The key
   list printed: `node acorn ada amaro ares brotli cldr icu libffi lief llhttp merve modules
   napi nbytes ncrypto nghttp2 nghttp3 ngtcp2 openssl simdjson simdutf sqlite tz undici
   unicode uv uvwasi v8 zlib zstd` (the key for c-ares is `ares`, not `cares`; the section
   writer prints the list from a saved file). `process.release.name` `node`, `.lts`
   `Lithium`.
2. Threads of a Node process (4.1.2, 4.1.4; Linux only, read from `/proc/self/task/*/comm`).
   At the start of the main module: 7 threads, `node-MainThread` x1, `DelayedTaskSche` x1,
   `node-V8Worker` x4, `SignalInspector` x1. After one `fs.readFile` completed: 11 threads,
   the same plus `libuv-worker` x4. With `node --v8-pool-size=1`: 4 threads at start (one
   `node-V8Worker`), 8 after the read. With `UV_THREADPOOL_SIZE=2`: 7 at start, 9 after the
   read (`libuv-worker` x2). Eight concurrent `readFile` calls: 11 threads (the pool stays
   at 4). A name is a kernel thread name (`comm`, truncated to 15 characters; the book says
   the names are the runtime's own and may change). Printed as the run printed it, twice.
3. Network I/O does not use the pool (4.1.4, port 3601): a three-line `node:http` server
   whose handler counts `libuv-worker` threads: two `curl` requests to `/` printed
   `libuv workers: 0` each; a request that first called `fs.readFile` printed `libuv
   workers: 4`. (Server stopped by pid; curl exit 7 afterwards.) Lesson for probes: a
   background `setsid node ... &` typed in an interactive shell forks and `$!` is the wrong
   pid; inside a script `setsid node ... & PGID=$!` is correct (as `examples/3.10/
   probe-lib.sh` does). A script that runs `wait` with no argument also waits for the
   server: wait for the one curl pid instead (scratch bug: the probe hung until killed).
4. `process.binding` (4.1.2). `typeof process.binding` is `function`; `process.binding
   ("fs")` printed nothing. The deprecations page says DEP0111 "process.binding() is for
   use by Node.js internal code only", "Documentation-only (supports
   `--pending-deprecation`)", and "unavailable when the permission model is enabled".
   Quote the page, do not run it as an example.
5. Core modules (4.1.2). `require("node:module").builtinModules` filtered to names with the
   `node:` prefix printed `node:ffi node:sea node:sqlite node:test node:test/reporters`;
   `isBuiltin("test")` false, `isBuiltin("node:test")` true, `isBuiltin("fs")` and
   `isBuiltin("node:fs")` true. Without the prefix filter, the count of non-underscore,
   non-slash names was 46. `node:ffi` exists in this build (named in one clause at most:
   its stability was not read; do not teach).
6. Startup timeline (4.1.2). `performance.nodeTiming` of `node -p` printed `nodeStart`
   0.30, `v8Start` 2.80, `environment` 12.29, `bootstrapComplete` 17.02, `duration`
   18.61, `loopStart` -1, `loopExit` -1, `idleTime` 0 (milliseconds; one run; the writer
   prints three runs and the ranges). `loopStart` is -1 until the loop starts; inside a
   timer callback `loopStart > 0` printed `true`.
7. V8 flags (4.1.3). `node --help` lists `--cpu-prof`, `--cpu-prof-dir`, `--cpu-prof-
   interval`, `--cpu-prof-name`, `--heap-prof` (+ `-dir`, `-interval`, `-name`),
   `--expose-gc`, `--jitless`, `--max-old-space-size-percentage`, `--prof`, `--v8-options`
   ("print V8 command line options") and `--v8-pool-size` ("set V8's thread pool size").
   `node --v8-options` lists `--maglev`, `--maglev-inlining`, `--maglev-as-top-tier` and
   others (the count is not stated). `--trace-opt` and `--trace-deopt` are V8 flags that
   `node` passes through (1.9.5 uses them; the writer greps `node --v8-options` for both
   and prints the lines).
8. Trace of one function (4.1.3; `examples/4.1/trace-tiers.mts`: `lineTotal` called 300,000
   times with one object shape, 300,000 times with a differently ordered literal, once with
   a string). `node --trace-opt --trace-deopt trace-tiers.mts | grep lineTotal` printed, in
   order: `marking ... for optimization to MAGLEV, ConcurrencyMode::kConcurrent, reason: hot
   and stable`; `compiling method ... (target MAGLEV), mode: ConcurrencyMode::kConcurrent`;
   `completed compiling ... (target MAGLEV) - took 0.000, 0.165, 0.005 ms`; `bailout (kind:
   deopt-eager, reason: wrong map): begin. deoptimizing ... <Code MAGLEV>`; marking and
   compiling MAGLEV again, then `marking ... to TURBOFAN_JS`, `completed optimizing ...
   (target TURBOFAN_JS)`; then, for the string, `marking dependent code <Code TURBOFAN_JS>
   ... for deoptimization, reason: dependent field representation changed` (twice, MAGLEV
   and TURBOFAN_JS) and a final re-mark to MAGLEV. Addresses (`0x...`), `sfi` and `opt id`
   vary: the book strips them with `sed` as the script prints. **The point for Node:
   `ConcurrencyMode::kConcurrent` and `took 0.000, 0.165, 0.005 ms`: the optimizing compile
   ran on a V8 worker thread; the main thread only marked the function and later
   installed the code.** Plain `trace-opt` of the single-shape variant printed only the
   MAGLEV marking and compile (no TURBOFAN in 300,000 calls of a cheap function). 1.9.5 owns
   the vocabulary; 4.1.3 reads the same lines for a different reason.
9. Phase ordering from the main module (4.1.5 to 4.1.7; `phases.mts`, ES module, `readFile`
   of itself). Printed, 6 runs: `main: sync end`, `main: nextTick`, `main: promise
   microtask`, `main: queueMicrotask`, then either (4 of 6 runs) `main: setTimeout 0`,
   `--- inside an I/O callback ---`, `io: nextTick`, `io: promise microtask`, `main:
   setImmediate`, `io: setImmediate`, `io: setTimeout 0`, or (2 of 6) the I/O callback
   first and `main: setTimeout 0` after `io: setImmediate`. **The `readFile` callback ran
   before the main module's `setImmediate` in every run**, which contradicts the folk
   rule "setImmediate comes right after the script". The book prints one saved run and
   says which lines vary; it does not use this file to teach the timer/immediate
   ordering (it mixes two races). Inside the I/O callback: nextTick, then microtask, then
   `setImmediate`, then `setTimeout 0`, in all 6 runs.
10. `setTimeout(0)` against `setImmediate` (4.1.6; two tiny files, 40 runs each, count of
    the first printed line). From an ES module main: `immediate` 39, `timeout` 1; from a
    CommonJS main (`race.cjs`): `immediate` 38, `timeout` 2. From inside an `fs.readFile`
    callback: `immediate` 40, `timeout` 0. So on this machine the "not deterministic" main
    case went to `setImmediate` first 39 of 40 times (the usual textbook answer is
    "either"): print the counts, say "not guaranteed" (the guide says the order depends
    on process performance), and say the I/O case is guaranteed because the check phase
    follows the poll phase in the same loop iteration. `setTimeout(f, 0)` measured with
    `Date.now()`: 1 to 2 ms (three runs: 2, 1, 1); timers 0, 1 and 2 ms ran in the order
    0, 1, 2; the timers page says a delay less than 1 is set to 1.
11. Phase demonstration (4.1.5; `examples/4.1/phases.mts` = `between.mts`: two 5 ms
    timers, two immediates from the main module, the first timer queues a `nextTick`, a
    microtask, an immediate and a `setTimeout(0)`; one immediate queues another). Output
    of the first run: `immediate 1 (queued by main)`, `immediate 2 (queued by main)`,
    `  immediate queued by an immediate`, `timer 1`, `  nextTick from timer 1`, `  microtask
    from timer 1`, `timer 2`, `  immediate from timer 1`, `  timeout 0 from timer 1`. Over 30
    runs the pair "immediate from timer 1, then timeout 0 from timer 1" held 30 of 30
    (line numbers 7-8 once, 8-9 twenty-nine times: the first three lines can move relative
    to `timer 1` because the 5 ms timer may be due before the loop's first check phase).
    Lessons: `nextTick` and the microtask ran **between** `timer 1` and `timer 2` (the
    drain after each callback); an immediate queued from a timer ran before a 0 ms
    timer queued at the same place. **Unverified:** the "close callbacks" phase as a
    distinct observable step: a `net.Server.close()` callback ran before a `nextTick`
    queued later (it is delivered through `nextTick`, not the close phase), so no demo
    of that phase exists; the "pending callbacks" phase is not demonstrated either (the
    guide's example is a TCP error on some systems). The book names both from the guide and
    says they were not observed.
12. `nextTick` and microtask ordering (4.1.7; `examples/4.1/ticks.mts`, outputs identical
    as `.mts` ES module and as CommonJS). Queued from the main module: tick A (which
    queues a promise reaction and a tick), a promise reaction B (which queues a tick and a
    promise reaction), `queueMicrotask` C, tick D, then synchronous `sync`. Printed: `sync`,
    `tick A`, `tick D`, `tick inside tick A`, `promise B`, `microtask C`, `promise inside
    tick A`, `promise inside promise B`, `tick inside promise B`. So: all ticks (including
    ticks queued by ticks) first, then all microtasks (including microtasks queued by
    microtasks), then the ticks the microtasks queued, and so on. Top-level ordering:
    `Promise.resolve().then(log)` followed by `process.nextTick(log)` printed `nextTick`
    then `promise` in `.mjs` and in `.cjs` (two runs each), on 26.14.0. (Older Node.js
    versions are said to differ for ES modules: **not run, unverified**; say "on 26.14.0".)
13. Starvation (4.1.7; `starve*.mts`; a `setTimeout(f, 10)` and a loop that re-queues
    itself for 300 ms). With `process.nextTick(spin)`: the timer ran after 300 ms; with
    `queueMicrotask(spin)`: after 300 ms; with `setImmediate(spin)`: after 9 ms (the
    10 ms timer is early by rounding: print the number, say timers can fire up to about
    1 ms early on the loop's clock). One run each; the book prints one run and tests nothing.
14. Event loop delay and utilization (4.1.8; `examples/4.1/delay-elu.mts`, resolution 10
    ms, `h.enable()`, three phases timed with `performance.eventLoopUtilization(before)`;
    run twice). Idle 500 ms: `elu=0.001 min=10.08 mean=10.12 p99=10.21 max=10.21 ms
    count=49`. Five blocks of 50 ms with 50 ms sleeps: `elu=0.501 min=10.08 mean=18.41
    p99=60.33 max=60.33 ms count=24`. Second run: `0.001 / 10.08 10.13 10.24 10.24 / 49`
    and `0.501 / 10.1 18.49 60.98 60.98 / 24`. **The histogram reports the time between
    timer ticks, so an idle loop reads about the resolution (10 ms)**; a 50 ms block reads
    about 60. A probe that wants "delay" subtracts the resolution (the lab does). Keys of
    `performance.eventLoopUtilization()`: `idle`, `active`, `utilization`;
    `typeof performance.eventLoopUtilization` is `function` (the global `performance` is
    the same object as `node:perf_hooks` `performance`, `true`), and
    `perf_hooks.eventLoopUtilization` exists as an alias since v25.2.0 / v24.12.0 (docs).
15. The `reset()` trap (4.1.8, clinic case; `probe2.mts` to `probe6.mts`). After
    `h.reset()`, a block of 300 ms that starts immediately is **not recorded**: `max
    10.37 ms count 9` (and 10.36, count 19, with two more sleeps); with a 30 ms sleep
    between `reset()` and the block: `max 308.5 ms count 22`; with no `reset()` at all,
    the 300 ms block recorded `max 309.6 ms count 29`; a block inside a timer with no
    `reset()`: `max 310.6 p50 10.1 p99 310.6 count 20 exceeds 0`. Reading: the first
    sample after a reset only sets the baseline (an inference from these runs; the docs do
    not say it: say "observed"). The lab's `report()` resets between windows, so the
    lab's test sleeps before it blocks, with a comment.
16. `samplePerIteration` (4.1.8; version box). The perf_hooks docs: `monitorEventLoopDelay
    ({ samplePerIteration, resolution, lowest, highest, figures })`; `samplePerIteration`
    added v26.5.0 (samples once per loop iteration; default false; `resolution` ignored
    then), `lowest`, `highest`, `figures` added v26.11.0. Run (`per-iter.mts`, a 100 ms
    block in each case, twice): default mode `count=14 min=10.13 mean=17.36 p99=108.79
    max=108.79`; `samplePerIteration: true`: `count=2 min=0.33 mean=50.42 p99=100.53
    max=100.53`. In iteration mode the histogram holds one sample per loop iteration (an
    iteration here lasted 100 ms, or 0.3 ms when idle), so the counts mean different
    things in the two modes. Say "the book uses the default interval mode".
17. The blocked server (4.1.1, 4.1.8; `examples/4.1/blocked-server.mts`, port 3602;
    `probe-blocked.sh`). `/ping` alone 0.000515 s; with a 500 ms `/block` in flight, `/ping`
    took 0.400061 s (it arrived 0.1 s after the block began, so about 0.4 s of the block
    remained: arithmetic, not a measurement of the server) and a later `/ping` reported
    `worst loop delay so far 496 ms` from the in-process histogram. The probe waits for
    its curl pid (not bare `wait`) and kills the server group by pid; curl exit 7 after.
18. The lab probe (4.1.10, 4.1.11; run in the scratch `ao`). `server/bin/loop-demo.mts`
    with 100,000 `createPricer` quotes (3 x 1250 minor units, no promotions): idle window
    `{"windowMs":200.64,"utilization":0,"samples":19,"delayMeanMs":0.17,"delayP99Ms":0.92,
    "delayMaxMs":0.92}`; one synchronous run took 675 ms: `utilization 0.93, samples 5,
    delayMeanMs 134.81, delayP99Ms 673.15`; the same work in 40 slices of 2,500 quotes
    with a `setImmediate` between slices: `utilization 0.92, samples 43, delayMeanMs 7.71,
    delayP99Ms 33.78, delayMaxMs 33.78`. Second run: blocked `0.93 / 137.96 / 689.4`,
    sliced `0.92 / 6.19 / 19.67`. **The point: the same work gives the same utilization
    (about 0.92) and a delay that differs by a factor of 20 to 35**: utilization says "busy",
    delay says "busy in a way that hurts". Earlier run with 400,000 quotes: 2.6 s block,
    utilization 0.98, p99 2,624 ms against 32 ms sliced.
19. The two `package.json` edits and the test count (4.1.10; scratch `ao`). Baseline
    before any change: `npm test` 306 tests, 306 pass, 0 fail, 10.2 s; `npm run typecheck`
    passed (11.3 s). After creating `server/tsconfig.json`, `server/src/loop-probe.mts`,
    `server/test/loop-probe.test.mts` (3 tests), `server/test/core-import.test.mts` (1
    test), `server/bin/loop-demo.mts` and changing `package.json` (the diff is exactly two
    lines: `"typecheck": "tsc && tsc -p web && tsc -p web-next && tsc -p server"` and the
    test glob `{src,web,web-next/test,server}/**/*.test.*`): `npm test` **310 tests, 310
    pass, 0 fail** (9.1 s); `npm run typecheck` passed; `npx tsc -p server` exit 0; root
    `npx tsc` exit 0 (root `include` is `src/**` only, so `server/` is not double-checked).
    `node --test server/test/` (plain `node`, type stripping, no tsx) also passes: 4 tests.
    The server tests are stable: 18 of 18 runs passed with 6 parallel runs on 4 CPUs.
    An empty `server/bin/` does not break `tsc -p server`.
20. Core import methods (4.1.10; decision in decisions.md). Four spellings run from a file
    in `server/` with `node` (type stripping) and `tsc -p`:
    (a) **self-reference `"acme-orders"`** (the `exports` map `".": "./src/index.mts"`):
    `node` printed `function`; `tsc` clean; also runs under `tsx` with
    `--tsconfig web/tsconfig.json` (the `npm test` runner; the core-import test passed).
    (b) **relative `../../src/index.mts`**: `node` printed `function`; `tsc` clean (nothing
    stops a relative path from reaching `../../src/orders/pricing.mts` directly).
    (c) **`#lib/retry.mts`** (the `imports` map `"#lib/*": "./src/lib/*"` already in
    `acme-orders/package.json`): `node` printed `function`; `tsc` clean; works from
    `server/` because `server/` is inside the package scope; passes under `tsx`
    (`retry` and `LruCache` imported in a scratch test: 5 of 5 tests passed; `createLruCache`
    does not exist: the class is `LruCache`, and `tsc` says TS2305 for a wrong name).
    (d) **names the public API does not export**: `import { priceOrder } from "acme-orders"`
    fails in `node` with `SyntaxError: The requested module 'acme-orders' does not provide
    an export named 'priceOrder'` and in `tsc` with `TS2724: '"acme-orders"' has no
    exported member named 'priceOrder'. Did you mean 'PricerDeps'?`; `import ... from
    "acme-orders/src/lib/retry.mts"` fails in `node` with `ERR_PACKAGE_PATH_NOT_EXPORTED`
    and in `tsc` with `TS2307: Cannot find module ...` (already tested in
    `src/index.test.mts`). **Decision:** self-reference for the public API; `#lib/*` for
    the library helpers `exports` does not publish (`retry`, `lru-cache`, `event-bus`);
    never a relative path into `../../src`; a later chapter that needs a core module that
    is neither adds a named export to `src/index.mts` and its contract list in
    `src/index.test.mts` (a deliberate, tested change; its plan says so). The public API
    list already contains `AppError`, `ValidationError`, `KeyedLock`, `createOrderEvents`,
    `exportOrdersCsv`, `ok`, `err`, `orderId`, `sku`, `tenantId`, `money` and the rest (the
    exact keys: read `src/index.test.mts` at section time).
21. `--cpu-prof` (4.1.9; `examples/4.1/cpu-prof/spin.mts` = recursive `fib(32)`). `node
    --cpu-prof --cpu-prof-dir=prof spin.mts` printed `2178309` and wrote one file
    `CPU.20261220.181347.12022.0.001.cpuprofile` (27,423 bytes; the name has a date, time,
    pid and counters: it varies; a `*.cpuprofile` glob is stable). The JSON has keys
    `nodes`, `startTime`, `endTime`, `samples`, `timeDeltas` (138 nodes, 51 samples in the
    run). A 10-line script counting `samples` per node `id` printed the top self-time
    names `__require:11 fib:5 fib:3` (51 samples for a short run: `__require` is module
    loading, not `fib`; **the section uses a longer run (`fib(40)` or a 2 s loop) so
    `fib` dominates; the writer re-runs and prints what it prints**). Reading a profile
    as a flame graph is Chapter 4.10: 4.1.9 reads the JSON by script and says so.
22. Active resources and liveness (4.1.4; `liveness.mts`). `process.getActiveResourcesInfo()`
    printed `[ 'Timeout' ]` with a pending `setInterval`, `[]` after `clearInterval`, and
    `[ 'Timeout', 'Immediate' ]` for a `setTimeout`, a `setImmediate` and a pending
    `readFile` (the file read appeared as neither: an `fs` request, not a handle, in this
    listing; say what the run printed). `setTimeout(...).unref()` as the only work: the
    process exited at once without running the timer. `process.on("beforeExit")` fired
    once with the loop empty, before `exit`. (`process.on("exit")` is Chapter 4.8's:
    the section shows only `beforeExit`.)
23. The nodejs.org event loop guide (read 2026-12-20, fetched text): phases listed as
    timers, pending callbacks, idle/prepare ("only used internally"), poll, check, close
    callbacks; poll "retrieve new I/O events; execute I/O related callbacks (almost all
    with the exception of close callbacks, the ones scheduled by timers, and
    `setImmediate()`); node will block here when appropriate"; check: `setImmediate()`
    callbacks; close callbacks "some close callbacks, e.g. `socket.on('close', ...)`";
    pending callbacks "executes I/O callbacks deferred to the next loop iteration" (TCP
    error example); "if the poll queue is not empty ... executing them synchronously until
    either the queue has been exhausted, or the system-dependent hard limit is reached".
    The book paraphrases (never copies) and links the guide and the libuv design page
    (libuv page: not fetched, 403).

Not verified (the book says "not run" where a section needs the claim): behaviour on Node.js
26.15.1 or any other version; Windows or macOS; the `close callbacks` and `pending
callbacks` phases as separate observations (fact 11); the libuv design documentation
(not fetched); how many `libuv` threads other runtime features create (`dns.lookup`,
`zlib`, `crypto`: Chapter 4.2 and 4.7); whether `--v8-pool-size` changes JIT behaviour
beyond the thread count; V8 flag defaults (`node --v8-options` lists them; the book does
not quote one); ELU's definition beyond "active time over time" (the docs define it; read
the docs text before writing the definition: not yet read in full).

## Sections (15)

| # | Section | File | Anatomy item | Words |
| --- | --- | --- | --- | --- |
| 1 | Why this matters, objectives, prerequisites | 4.1.01-why-this-matters.md | 1, 2 | 260 |
| 2 | What Node.js is: V8, libuv, core modules and bindings | 4.1.02-what-node-is.md | 3 | 480 |
| 3 | V8 inside Node: flags, background compiles and the heap limit | 4.1.03-v8-in-node.md | 3 | 380 |
| 4 | libuv: handles, requests, the thread pool and what keeps the loop alive | 4.1.04-libuv-thread-pool.md | 3 | 480 |
| 5 | The event loop phases | 4.1.05-event-loop-phases.md | 3 | 560 |
| 6 | `setImmediate` and `setTimeout` | 4.1.06-immediate-vs-timeout.md | 3 | 430 |
| 7 | `process.nextTick`, microtasks and starving the loop | 4.1.07-nexttick-microtasks.md | 3 | 520 |
| 8 | Event loop delay and utilization | 4.1.08-loop-delay-utilization.md | 3 | 520 |
| 9 | From "the loop is busy" to a cause: a first CPU profile | 4.1.09-first-profile.md | 3 | 300 |
| 10 | Guided lab A: the `server` package, the core import and the scripts | 4.1.10-lab-skeleton-core-import.md | 4 | 460 |
| 11 | Guided lab B: the loop probe, its tests and a demonstration | 4.1.11-lab-loop-probe.md | 4 | 480 |
| 12 | Common mistakes and debugging clinic | 4.1.12-common-mistakes.md | 5 | 280 |
| 13 | Exercises (6) | 4.1.13-exercises.md | 6 | 190 |
| 14 | Interview (12) and quiz (9) | 4.1.14-interview-quiz.md | 7, 8 | 440 |
| 15 | Summary, cheat sheet, answer key | 4.1.15-summary-answer-key.md | 9, 10 | 620 |

Total 6,400 prose words (headings count), the Part plan budget. Hard cap 7,000. Section
ceilings are +10% of the target; the sum of the ceilings is 7,040, so writers land on
target and the orchestrator trims before the chapter passes 7,000 (3.8 to 3.11 ended at
6,998, 6,985, 6,923 and 6,510 after review). Shape as 3.10 and 3.11: seven core sections
for the mechanisms plus one (9), two labs ("make the place for the code", then "make the
loop measurable"), clinic, exercises, interview with quiz (questions only) and one
answers file (as 3.9.14/3.9.15, 3.10.14/3.10.15, 3.11.14/3.11.15). Section 9 is the
`--cpu-prof` run the Part plan allows; if the chapter lands over 6,900 after the writers
return, 9 is the first section to shorten to one page, then 3.

### Section detail

Each core section follows the nine teaching steps of course/style-guide.md section 2; a
step that does not apply gets one sentence. Examples live in `examples/4.1/` (small,
runnable with `node file.mts` from the repository root, type-checked by `npm run
typecheck:examples`, no import of `acme-orders`: decisions.md 2026-11-19). Every
`examples/4.1/*.mts` has its saved `*-output.txt` (and `-output-run1.txt` where timings or
orderings vary, as 3.9 to 3.11 did); a pasted `text` block equals the saved file line for
line, and a check script maps every block to a file as the 3.10 review did. Scripts that
start a server follow the 3.10 `probe-lib.sh` pattern (copy it to `examples/4.1/`, keep
`wait_for`, drop the Next.js helpers, add `start_node <port> <file>` that runs `setsid node
<file> >server.log 2>&1 &`, remembers the group id, refuses a port that already answers,
and `stop_node`), kill by group id, never `pkill`, and wait for a specific curl pid, not a
bare `wait` (fact 3). Process and thread listing reads `/proc/self/task` and therefore
works on Linux only: the book says so and gives the macOS and Windows reader the other
checks (the counts are the point; a reader without `/proc` can skip the listing and read
the saved output).

1. Why this matters, objectives, prerequisites (260). Scenario: the Acme Orders health
   check from Sections 1.6.1 and 3.7.10 answers in half a millisecond until one slow route
   runs: `examples/4.1/blocked-server.mts` shows `/ping` taking 0.40 s while a 500 ms
   `/block` is in flight (fact 17); state the numbers as a result the reader will see in
   4.1.8, not as a conclusion here. Six questions the chapter answers, each as a question a
   later section runs, not a result: what is a Node.js process made of and which threads
   does it have (4.1.2, 4.1.4); what does V8 do that Node controls (4.1.3); what does the
   loop do, in what order (4.1.5 to 4.1.7); how do I measure whether it is healthy
   (4.1.8); what do I do when it is not (4.1.9, then Chapter 4.2); where does the server
   code of this Part live (4.1.10). Six objectives (name the parts of the runtime and
   find them in `process.versions`; place a callback in its phase; predict the order of
   `nextTick`, microtasks, `setImmediate` and `setTimeout`; measure event loop delay and
   utilization and say what each means; start a CPU profile; create the `server` package
   and import the core by its public name). Prerequisites as above. Chapter heading,
   `::: version` box (Node.js 26.14.0 with the note "v26.15.1 current, pin kept (versions.
   md)", V8 `14.6.202.34-node.58` and libuv `1.52.1` from `process.versions`, TypeScript
   6.0.3, @types/node 26.6.6, tsx 4.23.15 (used by `npm test` only), curl 8.5.0), the
   network sentence (nodejs.org reachable; `docs.libuv.org` not), the Linux-only sentence
   (thread names from `/proc`; the loop behaviour was run on Linux x86_64 only), and the
   sentence "the book runs on Node.js 26.14.0; a reader on another version should expect
   the ordering of Section 4.1.7 to be checked, not assumed". No terms, no example run
   output here except by reference.

2. What Node.js is: V8, libuv, core modules and bindings (480). Motivation: "Node is
   JavaScript on the server" hides the parts that fail differently: a loop blocked by
   JavaScript, a pool exhausted by file reads, a native module built for another ABI.
   Intuition: a restaurant kitchen: V8 is the cook (it runs the recipes, one at a time),
   libuv is the pass and the phones (it takes orders, watches the oven timers, rings the
   bell when a delivery arrives), the core modules are the standard equipment on the wall,
   and the bindings are the doors between the cook's station and the equipment. Defines
   **Node.js runtime** (one process that embeds V8, runs libuv's loop, ships the core
   modules and the bindings, and starts your file), **V8 (as embedded)** (Google's
   JavaScript engine as a library: it parses, compiles and runs JavaScript and manages the
   heap, and knows nothing about files or sockets; Section 1.9 taught what it does to your
   code), **libuv** (a C library that gives Node an event loop and asynchronous I/O across
   operating systems; defined fully in 4.1.4), **Node.js core module** (a module shipped
   inside the binary, imported as `node:fs`; the `node:` prefix is required for `node:test`,
   `node:sqlite` and `node:sea`, optional for `fs` and the older ones; fact 5), **binding**
   (Node.js sense: the C++ layer that a core module's JavaScript calls to reach V8
   features, libuv or the OS; not reachable from user code in the supported API: `process.
   binding` is "for use by Node.js internal code only", fact 4), **native addon**
   (named only: a compiled `.node` file loaded into the process; `process.versions.modules`
   and `napi` are the numbers that decide whether it loads; Chapter 8.12 for supply chain
   is a forward clause at most) and **`process.versions`** (the object that lists the
   versions of everything bundled: fact 1). Runs: `examples/4.1/versions.mts` prints the
   chosen `process.versions` keys (fact 1); `examples/4.1/threads.mts` prints the thread
   listing at the start (fact 2: seven threads, one of them the main thread running your
   code, four V8 workers, one inspector, one delayed-task scheduler); `performance.
   nodeTiming` of three runs (fact 6: V8 starts about 3 ms in, bootstrap is complete about
   17 ms in). What-ifs: `require("node:module").builtinModules` filtered for `node:`
   (fact 5); `isBuiltin("test")` false against `isBuiltin("node:test")` true. Common
   mistake: "Node.js is single-threaded" stated flat: your JavaScript is, the process is
   not (fact 2; the next two sections say who the other threads serve); and "importing
   `fs` and `node:fs` differ" (they do not: the prefix selects the core module and makes
   the intent visible). Trade-off: bundled versions mean every Node.js release pins a V8,
   a libuv and an OpenSSL: upgrade Node and you upgrade all (the lab uses the pinned
   26.14.0). Security: a native addon runs with the process's full rights; no claim about
   how to vet one (Chapter 8.12). Testing: `process.versions.node` is what a CI log
   should print. `::: version`: the `process.versions` keys and their values are the ones of
   26.14.0 and change with each release; `node:ffi` exists in this build and is not
   taught. Terms: Node.js runtime, V8 (as embedded), libuv (first sentence; the row is
   completed in 4.1.4), Node.js core module, binding (Node.js sense), native addon,
   `process.versions`.

3. V8 inside Node: flags, background compiles and the heap limit (380). Motivation: the
   engine is not a black box a Node developer never touches: three things reach it, flags,
   threads and the heap. Cross-reference up front, in the first paragraph: Section 1.9.5
   owns JIT tiers (Ignition, Sparkplug, Maglev, TurboFan), hidden classes, inline caches
   and deoptimization; this section does **not** define them again (deviation 1) and
   says what is Node-specific. Intuition: the cook has apprentices in a back room who
   prepare faster versions of a recipe while the cook keeps serving (the optimizing
   compile runs concurrently). Content: (a) **flags**: `node` passes V8 flags through;
   `node --v8-options` lists them; `--trace-opt` and `--trace-deopt` are V8's (fact 7),
   `--cpu-prof` and `--heap-prof` are Node's (4.1.9 and Chapter 4.10); the `NODE_OPTIONS`
   environment variable is named once (Chapter 4.11 uses it); (b) **background compile**:
   run `examples/4.1/trace-tiers.mts` with the two flags (fact 8) and read the lines for
   a new reason: `ConcurrencyMode::kConcurrent` and the three `took` numbers (milliseconds
   on the compile thread), so the JIT does not occupy the loop; the `bailout` line shows
   where the main thread pays (it falls back to the interpreter); `--v8-pool-size=1` shows
   the number of `node-V8Worker` threads going 4 to 1 (fact 2) and the book does **not**
   claim a performance effect (not measured); (c) **the heap limit**: 1.9.2's heap has a
   default limit chosen by V8 from the machine; `--max-old-space-size` changes it
   (Chapter 4.11 owns the meaning and the container rule; one sentence and a forward
   reference, no run). What-ifs: a differently ordered literal causes `wrong map` (the
   1.9.5 case, shown in the trace of fact 8, one line); a string where a number was
   expected causes `dependent field representation changed` (fact 8; say that the book
   reads the label, it does not explain V8's internal reason). Common mistake: tuning
   with `--jitless` or V8 flags in production because a benchmark said so (no run: opinion
   flagged as opinion; reason: flags are unstable across V8 versions, `node --v8-options`
   itself says so? **not verified: do not quote**; say instead "the flag list changes with
   each Node.js release because it is V8's"). Trade-off: leave V8 flags alone unless a
   measured problem needs one. Performance: warm-up (1.9.6) is why a short Node script
   measures the interpreter. Testing: none beyond the saved trace. `::: version`: the trace
   text (`ConcurrencyMode::kConcurrent`, tier names, `reason:` strings) is V8 14.6's and is
   not a stable interface; Maglev and TurboFan appeared in the same run (fact 8). Terms: no
   new glossary row (JIT tiers, deoptimization, hidden class, inline cache and warm-up are
   rows of 1.9.5 and 1.9.6); the Part plan's ownership row for "JIT tiers; deoptimisation"
   is amended in decisions.md.

4. libuv: handles, requests, the thread pool and what keeps the loop alive (480).
   Motivation: "asynchronous" means three different things in one process: the operating
   system does the waiting (sockets), a pool thread does the work (files), or a timer
   waits inside the loop. Intuition: a reception desk with a phone bank (OS readiness:
   many lines watched by one person) and four back-office clerks (the pool) who do the
   jobs the phones cannot. Defines **libuv** (completed: the library that runs the loop,
   watches OS readiness through epoll on Linux, kqueue and IOCP elsewhere (named from
   memory: **unverified** against the libuv docs page, which was not fetched; mark "named,
   not checked" or drop the platform list), provides timers and the thread pool),
   **handle** and **request** (libuv sense: a handle is a long-lived object that can
   produce events (a timer, a socket, a server); a request is one operation with a
   result (a file read, a DNS lookup); both are libuv's words and the book uses them
   only here), and **what keeps the loop alive** (the loop runs while at least one
   referenced handle or pending request exists; `unref()` removes a timer from that
   count; when none remain the loop ends, `beforeExit` fires once, then the process
   exits). The **libuv thread pool** is named, **not defined**: Chapter 4.2 owns it and
   `UV_THREADPOOL_SIZE` (one sentence: the default is four threads; the run shows four).
   Runs: `examples/4.1/threads.mts` again after a `readFile` (fact 2: 7 then 11 threads, the
   four new ones `libuv-worker`; they are created on first use); the `UV_THREADPOOL_SIZE=2`
   what-if (fact 2: 9 threads); eight concurrent reads still 11 (fact 2); the probe
   `examples/4.1/probe-pool.sh` (port 3601: a server whose handler counts workers: 0 for a
   plain request, 4 after a file read; fact 3); `examples/4.1/liveness.mts` (fact 22:
   `getActiveResourcesInfo()`, `unref`, `beforeExit`). Common mistakes: believing every
   async call uses a thread (fact 3); a stray `setInterval` that keeps a CLI alive (the
   liveness run lists it as `Timeout`). Trade-off: the pool is shared by `fs`, DNS lookups
   and some crypto and compression work (named from the docs; **not run here**: Chapter
   4.2), so a slow job there delays others; sockets scale with the OS. Performance/
   security: none measured beyond the counts. Testing: threads listing is a Linux
   observation, not a test. `::: version`: libuv 1.52.1 (from `process.versions`);
   thread names are the runtime's own (observed on Linux). Terms: libuv (row completed),
   handle (libuv sense), request (libuv sense), active handle and the rule that keeps
   the loop alive, `beforeExit` (event; one sentence, 4.8 owns `exit`), `unref`/`ref`.
   `process.getActiveResourcesInfo()` is named as the way to look.

5. The event loop phases (560). Motivation: 1.6.2 gave the one-queue model; Node's loop has
   several queues visited in a fixed order, and `setImmediate` and I/O callbacks do not
   queue where `setTimeout` does. Intuition: a lighthouse keeper's rounds: every round
   visits the same rooms in the same order and sleeps in one of them when there is
   nothing to do. Defines **event loop phase** (one stop of a loop iteration with its own
   queue of callbacks; the loop visits timers, pending callbacks, idle/prepare (internal),
   poll, check, close callbacks, then starts again: **Figure 4.1.1**, ASCII, from the
   run's facts and the guide's order), and for each: the **timers phase** (runs due
   `setTimeout` and `setInterval` callbacks: due, not exact), the **pending callbacks**
   phase (named; the guide's TCP-error example; **not observed**, fact 11), the **poll
   phase** (collects new I/O events and runs their callbacks; blocks here, for as long as
   the nearest timer allows, when nothing else is ready; if `setImmediate` callbacks wait
   it does not block), the **check phase** (runs `setImmediate` callbacks), the **close
   callbacks** phase (named; e.g. a socket's `close`; **not observed as its own step**,
   fact 11). Run: `examples/4.1/phases.mts` (fact 11) printed one run, then the one
   comparison that does not vary, and the reading of every line: the two main-module
   immediates run in the check phase of the first iteration; `timer 1` and `timer 2`
   run in the timers phase of a later iteration; `nextTick from timer 1` and the
   microtask run **between** the two timer callbacks (preview of 4.1.7); the immediate
   queued by a timer ran before the `0 ms` timer queued beside it (check phase follows
   the poll phase in the same iteration, the timer waits for the next iteration's timers
   phase). The "hard limit" the guide gives for the poll queue (a system-dependent
   maximum of callbacks per visit) is quoted as the guide's, not run. What-ifs: a timer
   scheduled with `setTimeout(f, 0)` is a 1 ms timer (fact 10: measured 1 to 2 ms; the
   timers page: a delay below 1 becomes 1); timers of 0, 1 and 2 ms ran in that order.
   Common mistake: "timers are exact" (they are lower bounds; a busy loop delays them:
   the blocked-server run of 4.1.8 is the same idea). Trade-off: the phases are an
   implementation of libuv and Node; **code should not rely on the order between phases
   except where the guide or the run says it is guaranteed** (the I/O callback case in
   4.1.6). Performance: a long callback in any phase delays every later phase. `::: version`:
   the guide's phase list (fetched 2026-12-20); Windows differs slightly per the guide
   (not run). Terms: event loop phase; poll phase (own row, as the Part plan lists it);
   `setTimeout` gets no new row (1.2.7); timers/pending/check/close are explained in the
   `event loop phase` row, not as separate rows except `poll phase`; "loop iteration".

6. `setImmediate` and `setTimeout` (430). Motivation: two ways to say "later" that
   interleave unpredictably and bite in tests. Intuition: "after this round" (immediate)
   against "when the clock says so" (timer). Defines **`setImmediate(fn)`** (queue `fn`
   for the check phase of the current loop iteration; returns an `Immediate` object that
   `clearImmediate` cancels; docs: "at the end of this turn of the Node.js Event Loop").
   Runs, as two tiny files and a counting script (fact 10): from the main module
   `setTimeout(0)` and `setImmediate` printed `immediate` first 39 of 40 times and `timeout`
   first once (ES module), 38 and 2 (CommonJS); from inside an `fs.readFile` callback,
   `immediate` first 40 of 40. The explanation: from the main module the order depends on
   whether 1 ms has passed when the loop first reaches the timers phase (the guide:
   "depends on the performance of the process"); from an I/O callback the loop is in the
   poll phase, the next stop is check, so immediate wins **by construction**. The book
   states the counts for this machine and says they are not a guarantee. What-ifs: the
   recursive `setImmediate` (fact 13: timer ran at 9 ms: each recursion waits for the
   next iteration, so timers and I/O get their turn: this is the way to chunk a long
   job: shown for real in 4.1.11). Common mistakes: testing the order of
   `setTimeout(0)` and `setImmediate` from the main module and asserting it; using
   `setTimeout(fn, 0)` where `setImmediate` or `queueMicrotask` was meant (a 1 ms
   minimum). Trade-off: `setImmediate` to yield to I/O, `queueMicrotask` to run before
   it, `setTimeout` for a real delay; `process.nextTick` is the next section. Performance:
   one immediate per iteration slice costs a loop iteration (the lab measures a slice of
   2,500 quotes). Testing: tests that depend on timer ordering are flaky by design (say
   what to do: await the event, not the order). `::: version`: the counts are
   Node.js 26.14.0, Linux, 4 CPUs, 40 runs; startup time decides the main-module case.
   Terms: `setImmediate` (row).

7. `process.nextTick`, microtasks and starving the loop (520). Motivation: Section 1.6.2
   promised "the microtask drain"; Node has a second queue in front of it, and a loop
   that queues itself there can freeze the process. Intuition: the cook's tray (1.6.2)
   now has a "priority" slot to the left of it. Defines **`process.nextTick(fn)`** and the
   **nextTick queue** (a queue of functions Node runs after the current operation
   completes, before the promise microtasks; `nextTick` is not part of the event loop's
   phases, it runs when the current JavaScript operation finishes); **the drain between
   callbacks** (Node runs the nextTick queue and then the microtask queue after each
   callback, not once per phase: the 4.1.5 run showed it between `timer 1` and `timer 2`;
   the `ticks.mts` run shows the nesting rules: fact 12); **starvation** (a callback that
   keeps queueing itself into the nextTick queue or the microtask queue never lets the
   loop move on: fact 13: the 10 ms timer ran after 300 ms; the `setImmediate` version
   at 9 ms). Runs: `ticks.mts` (fact 12) with the nine lines and a step-by-step reading
   (all ticks, including ticks queued by ticks, then all microtasks, including those
   queued by microtasks, then the ticks microtasks queued); the `.mjs` and `.cjs`
   top-level pair (fact 12: `nextTick` then `promise` in both, **on 26.14.0**; version box
   says other versions were not run); the three starvation files (fact 13). What-ifs:
   what if the tick queues a tick forever (the book never runs an infinite version: the
   300 ms bound is in the example); what if `await` is used instead of `.then` (the same
   microtask queue: `1.6.4`). Common mistake: `process.nextTick` "to make it async" in an
   API that sometimes calls back synchronously (the problem is real: say the rule "a
   function must be always sync or always async" and name `queueMicrotask` or
   `setImmediate` as the choice; **the Node docs' advice is cited, not run**); using a
   tick loop to wait. Trade-off: prefer promises and `queueMicrotask`; `nextTick` exists
   for ordering inside Node's own APIs and old code; docs' "When to use `queueMicrotask()`
   vs. `process.nextTick()`" is named as further reading. Performance: starvation is a
   latency failure that does not show in CPU use at first glance (utilization is high
   either way: 4.1.8). Testing: a test cannot assert the nextTick/microtask order across
   Node versions without a version guard: this chapter's lab does not assert it. `::: version`:
   top-level order observed on 26.14.0 for ES modules and CommonJS; older versions
   reported otherwise by other sources: **not run, so not claimed**. Terms: `process.nextTick`
   and the nextTick queue (one row); "microtask drain between callbacks" (row).
   Cross-references: microtask queue 1.6.2, promise 1.6.3, `await` 1.6.4.

8. Event loop delay and utilization (520). Motivation: the blocked server of 4.1.1 gave
   one second's worth of symptom and no number; operators need two numbers per window.
   Intuition: delay is how late the bus is; utilization is how full the driver's day is
   (a driver can be full and on time, or full and late). Defines **event loop delay**
   (how long after its due time a timer-driven check actually ran; Node's
   `monitorEventLoopDelay({ resolution })` returns a histogram, in nanoseconds, with
   `min`, `max`, `mean`, `stddev`, `percentile(p)`, `count`, `enable()`, `disable()`,
   `reset()`; in the default mode the histogram records the interval between ticks, so
   an idle loop reads about the resolution: fact 14; a probe subtracts it) and **event
   loop utilization (ELU)** (`performance.eventLoopUtilization()` returns `{ idle,
   active, utilization }`; call it again with the previous result to get the value for
   the window in between; fact 14: idle 0.001, a half-blocked loop 0.501). Runs:
   `examples/4.1/delay-elu.mts` (fact 14, two saved runs); `examples/4.1/blocked-server.mts`
   with `probe-blocked.sh` (fact 17: 0.000515 s, 0.400061 s and a worst delay of 496
   ms); `examples/4.1/per-iteration.mts` (fact 16: `samplePerIteration`). What-ifs:
   `resolution: 100` makes small stalls invisible (**not run: the writer runs it or
   drops the sentence**); the iteration mode (fact 16: the counts are loop iterations,
   not ticks). The reset trap is the clinic's (4.1.12, fact 15): this section says only
   "call `reset()` between windows, and see Section 4.1.12 for what it hides". Common
   mistakes: reading the mean (an average of a spike and a hundred quiet ticks hides the
   spike: the lab prints p99 and max); alerting on utilization alone (4.1.11 shows the
   same work with the same utilization and a delay 20 to 35 times apart). Trade-off: the
   interval histogram costs one timer; iteration mode costs a measurement per loop
   iteration (**the cost of either was not measured: say so**). Performance, security:
   none. Testing: tolerances, never exact values; shapes ("a 150 ms block shows delay
   >= 100 ms") as the lab's tests do. `::: version`: `samplePerIteration` v26.5.0 and
   `lowest`/`highest`/`figures` v26.11.0 (docs); `perf_hooks.eventLoopUtilization` alias
   v25.2.0; the book uses the interval mode. Terms: event loop delay (row, with
   `monitorEventLoopDelay`), event loop utilization (ELU) (row). Cross-references:
   `performance.now()` 1.9.6 (not redefined), p99 words: "percentile" is used in plain
   words with "latency percentile" owned by 4.9 (forward clause).

9. From "the loop is busy" to a cause: a first CPU profile (300). Motivation: delay and
   utilization say that the loop is busy, not with what. Intuition: a time sheet. Defines
   nothing new from the Part plan's owned list (CPU profile and flame graph are 4.10's),
   so the section is **one run and one script**: `node --cpu-prof --cpu-prof-dir=prof
   spin.mts` writes a `.cpuprofile` (fact 21: JSON with `nodes`, `samples`, `timeDeltas`);
   a ten-line script counts samples per node and prints the three functions with the
   most samples. The writer chooses the workload so `fib` (or the pricing loop of the
   lab, copied into the example as plain code: examples cannot import the core) dominates
   (fact 21 warns that a 50 ms run is mostly module loading). The section says in one
   sentence that DevTools draws the same file as a flame graph and that reading one is
   Chapter 4.10; no flame-graph vocabulary. What-ifs: `--cpu-prof-interval` named. Common
   mistake: profiling a short run (51 samples). Trade-off: sampling profilers show where
   time goes, not why; overhead **not measured**. Performance/security: a profile file
   contains function names and file paths of the program: say it is not a secret-free
   file (paths only: **no run beyond the one profile; state as a caution, not a finding**).
   `::: version`: `--cpu-prof*` flags from `node --help` (fact 7). No glossary row.

10. Guided lab A: the `server` package, the core import and the scripts (460). Plan row
    4.1 of the Part plan, with the deviations below. Starting state: `acme-orders` after
    Part 03, `npm test` 306 pass, `npm run typecheck` clean (fact 19; print both runs
    first). Steps: (1) create `server/tsconfig.json` (extends `../tsconfig.json`, `types:
    ["node"]`, `include` `src/**/*.mts`, `test/**/*.mts`, `bin/**/*.mts`; title comment
    `// file: acme-orders/server/tsconfig.json`); (2) the import decision, shown as the
    four spellings of fact 20 with the real `node` and `tsc` output of each, then the
    decision (self-reference; `#lib/*`; no relative path; add a named export plus the
    contract test line when neither fits); (3) `server/test/core-import.test.mts` (one
    test: `createPricer` through `"acme-orders"` returns the expected total 2500 for two
    mugs at 1000 with 500 shipping under 5000); (4) the two `acme-orders/package.json`
    edits, printed as a diff (fact 19: `typecheck` and the test glob); (5) one line in
    `acme-orders/README.md` ("`server/` holds the Node.js service built in Part 04: `npm
    test` and `npm run typecheck` cover it"); (6) run `npm run typecheck` and `npm test`:
    **the count after this section is 307** (306 plus the core-import test; the writer
    runs it: the loop-probe tests arrive in 4.1.11, which ends at 310). Why no `package.json`
    or `node_modules` in `server/`: it shares the package like `web/` and `web-next/`
    do (Part plan structure decision), so `#lib/*` and the self-reference both resolve (fact
    20). What-ifs: delete the glob edit and the tests are silently not run (the
    writer proves it once: with the old glob `npm test` still prints 306; **run it, do
    not assert**); a `tsc -p server` run with a wrong name (TS2724, fact 20). Common
    mistake: a relative import into `../../src/` compiles and runs (fact 20b) and the
    contract is gone. Testing: the one test. `::: version`: none new. Terms: none.
    Creates: `acme-orders/server/tsconfig.json`, `acme-orders/server/test/core-import.test.
    mts`; changes `acme-orders/package.json` (two lines), `acme-orders/README.md` (one
    line).

11. Guided lab B: the loop probe, its tests and a demonstration (480). Creates `server/src/
    loop-probe.mts` (`startLoopProbe(resolutionMs = 10): LoopProbe`; `LoopReport`
    `{ windowMs, utilization, samples, delayMeanMs, delayP99Ms, delayMaxMs }`;
    `report()` returns the figures since start or the previous report and starts a new
    window (ELU delta from the last snapshot, histogram then `reset()`); `stop()`; the
    delay figures are the histogram's minus the resolution, never below 0), `server/test/
    loop-probe.test.mts` (3 tests: idle loop `samples >= 5`, `utilization < 0.5`, mean
    `< 50`; a 150 ms block after a 50 ms sleep shows `delayMaxMs >= 100` and `utilization
    > 0.4`; `report()` starts a new window and returns a plain object, checked by a JSON
    round trip), `server/bin/loop-demo.mts` (the demonstration: idle, one synchronous run
    of 100,000 `createPricer` quotes, the same work in 40 slices with a `setImmediate`
    between slices) (fact 18). The test comment says why the block test sleeps first
    (fact 15). Run: `node server/bin/loop-demo.mts` twice (fact 18: utilization 0.93 and
    0.92 for blocked and sliced, p99 delay 673 ms and 34 ms, 689 and 20 on the second
    run) and the ratio in prose with ranges; `npm test` **310 pass** and `npm run
    typecheck` clean (fact 19); `node --test server/test/` plain (4 pass, no tsx);
    18 of 18 stable runs under load (fact 19; say it once). Walkthrough: the probe's three
    decisions (subtract the resolution because the histogram records the interval: fact 14;
    reset per window so figures do not accumulate for ever; report a plain object so a
    later chapter's `/debug` route or logger can serialize it: Chapter 4.10 and 4.8
    forward clauses); the slicing (2,500 quotes is about 17 ms of work: arithmetic from
    675 ms / 40; the book prints the measured slice time). What-ifs: slice size 25,000
    (**run it**: delay grows with the slice; the writer prints the numbers); an `await
    sleep(0)` in place of `setImmediate` (**run it** and say what it did: a 1 ms timer per
    slice). Common mistake: asserting an exact delay in a test (the tests assert shapes
    with margins: the stated rule from the Part plan, risk 1). Trade-off: slicing is a
    stopgap; **Chapter 4.2 moves the same pricing work to a worker thread** and measures
    it with this probe. Security/performance: the probe adds one timer to the process
    (cost not measured). Testing: stated above. Creates: `server/src/loop-probe.mts`,
    `server/test/loop-probe.test.mts`, `server/bin/loop-demo.mts`. Terms: none new.

12. Common mistakes and debugging clinic (280). Four cases, each with broken code, symptom,
    diagnosis and fix, in `examples/4.1/clinic/` with `probe-clinic.sh` (ports 3603 and
    3604, own process group, kill by pid, bounded waits): (a) a "health check" route
    that loops a tick: `process.nextTick` recursion in a handler so `/ping` hangs while
    CPU is busy (diagnosis by `monitorEventLoopDelay` and ELU; fix: `setImmediate`
    slicing; the Case reuses fact 13's shape); (b) asserting `setTimeout(0)` before
    `setImmediate` (a test that passes 39 of 40 times and fails once: fact 10; fix: await
    the event); (c) the `reset()` trap (fact 15: `count 9, max 10.37` for a 300 ms
    block; fix: do not read a window that starts at a `reset()` as proof of silence, or
    take a second sample; the lab's test sleeps first); (d) "`UV_THREADPOOL_SIZE` fixes my
    slow route" is **not run here** (Chapter 4.2): the case is dropped unless the writer
    runs it; replacement case (d): a stray `setInterval` keeps a script alive and
    `process.getActiveResourcesInfo()` lists it (fact 22). Common-mistake summary is not a
    list: four short walkthroughs; output blocks are excerpts with line counts.

13. Exercises (6) (190). Starters in `examples/4.1/exercises/` (`ex-order`, `ex-threads`,
    `ex-elu`, `ex-slice`, `ex-alert`, `ex-tiers`), solutions in `examples/4.1/solutions/`
    (same names), each exercise with a check script or a `node:test` file: guided: **ex-order**
    (predict the printed order of a given file mixing the five scheduling calls, then run
    it; write the prediction before running), **ex-threads** (print the thread count before
    and after `fs.readFile` with `UV_THREADPOOL_SIZE=1`; explain the result); independent:
    **ex-elu** (measure utilization for three workloads: sleeping, spinning, awaiting
    a 20 ms timer in a loop; order them and say why), **ex-slice** (slice a 600 ms job
    until p99 delay is under 40 ms and report the slice size you chose); challenge:
    **ex-alert** (extend the lab's probe with a pure function `isDegraded(report,
    limits)` and tests that use fabricated `LoopReport` objects, no timing), **ex-tiers**
    (find the `deopt` reason for a given function with the trace flags and fix it; check
    by `grep -c bailout`). Each solution runs; the answer key prints the output.

14. Interview (12) and quiz (9) (440). Questions only, in one file (as 3.11.14), every one
    answerable from a printed output in 4.1.2 to 4.1.11 and referenced by section in the
    answer key. Interview (with one follow-up each): what is Node.js made of; is Node
    single-threaded (which threads exist: fact 2); which operations use the thread pool
    and which do not (fact 3); name the loop phases in order; why does `setImmediate`
    beat `setTimeout(0)` inside an I/O callback but not reliably from the main module;
    `nextTick` versus microtask order and nesting; how can a `nextTick` loop starve the
    process; what do event loop delay and utilization measure and how do they differ;
    why not average the delay; how do you find out what blocks the loop; how does the lab
    import the core and why not by relative path; what does a V8 `deopt` bailout line
    tell you and what does `kConcurrent` mean. Quiz (9, short answers or multiple choice,
    answers only in the answer key): fact-recall and read-the-output items (one asks for
    the order of a given 6-line file; one for the thread count after a given call; one
    reads a `LoopReport`).

15. Summary, cheat sheet, answer key (620). Summary: one sentence per core section; cheat
    sheet (`text` block of about 15 lines: the phase list, the ordering rule, the three
    flags `--cpu-prof`, `--trace-opt`, `--trace-deopt`, the two probe calls, the import
    rule); caveats collected from the 4.1.x version boxes and from "Not verified" above;
    further reading as links (official only; each marked "not fetched" unless it was:
    nodejs.org event loop guide (fetched), `perf_hooks`, `timers`, `process`, `cli`
    (fetched), libuv design (not fetched), v8.dev Maglev post (fetched earlier, 1.9.5)).
    Answer key: quiz answers with section and saved-file references; the six exercise
    solutions (code and real output); interview notes (model answers condensed with
    the sections they come from); forward pointers (4.2 pool and workers, 4.10 profiles,
    4.11 `--max-old-space-size`).

## Terms

Owns (matches course/plans/part-04.md section 3.1, rows for 4.1): Node.js runtime; V8 (as
embedded); libuv; Node.js core module (`node:` prefix); binding; native addon (named only);
`process.versions` (4.1.2, 4.1.4); event loop phase (timers, pending callbacks, poll,
check, close callbacks), poll phase, `setImmediate`, `process.nextTick` and the nextTick
queue, the microtask drain between callbacks (4.1.5 to 4.1.7); event loop delay
(`monitorEventLoopDelay`) and event loop utilization (ELU) (4.1.8).

**Not owned after all (deviation 1):** "JIT tiers in V8 (Ignition, Sparkplug, Maglev,
TurboFan); deoptimisation": glossary rows `JIT tiers (V8: Ignition, Sparkplug, Maglev,
TurboFan)` and `deoptimization` already exist from 1.9.5 (also `hidden class (shape)`,
`inline cache (IC)`, `warm-up` 1.9.6). 4.1.3 cross-references 1.9.5 and defines nothing
twice.

Term amendments to the Part plan table (taught here and nowhere else in Part 04; record in
decisions.md): handle (libuv sense), request (libuv sense), what keeps the loop alive
(active handle, `unref`/`ref`), `beforeExit` (the Part plan gives `process.on("exit")` to
4.8: 4.1 uses `beforeExit` only, one sentence), loop iteration, `process.
getActiveResourcesInfo` (named). Named only, never defined (their owner is later):
libuv thread pool and `UV_THREADPOOL_SIZE` (4.2), `CPU-bound`/`I/O-bound` (4.2), worker
threads (4.2), `Buffer` (4.3), streams (4.4), `fs` (4.5), `EventEmitter` and
`AsyncLocalStorage` (4.6), `node:http` and sockets (4.7), `process.on("exit")` and logging
(4.8), CPU profile and flame graph vocabulary (4.10), `--max-old-space-size` and signals
(4.11), `NODE_OPTIONS` (one clause; 4.11).

Existing glossary rows touched or relied on (checked 2026-12-20, `course/glossary.md`, 670
lines): `event loop` 1.6.2 (its row says "Node.js: libuv, phases in Chapter 4.1": 4.1.5
extends the explanation with new rows; the existing row is not rewritten), `task (macrotask);
task queue` 1.6.2, `microtask; microtask queue` 1.6.2, `blocking the event loop` 1.6.2,
`call stack` 1.6.2, `run-to-completion` 1.6.2, `JIT tiers` 1.9.5, `deoptimization` 1.9.5,
`hidden class (shape)` 1.9.5, `inline cache (IC)` 1.9.5, `warm-up` 1.9.6, `garbage
collection` 1.9.2, `stack and heap (memory)` 1.9.2, `node:test` 1.1.7, `node:assert/strict`
1.1.7. **A row named `binding (`let`, `const`, `var`)` exists (1.1.3):** the new row is
`binding (Node.js sense)`, per the Part plan's "(Node sense)" convention, and says once
that 1.1.3 owns the language sense. No row exists for V8, libuv, `setImmediate`, `nextTick`,
`process.versions`, Node.js core module, native addon, ELU or event loop delay (checked by
grep). The Part plan's "Node.js runtime" and "V8 (as embedded)" rows are new.

Glossary rows to add (one per owned term, sorted, in the section that defines it): `binding
(Node.js sense)`, `native addon`, `Node.js core module`, `Node.js runtime`, `process.
versions`, `V8 (as embedded)` (4.1.2); `active handle (libuv)`, `beforeExit`, `handle and
request (libuv)`, `libuv` (4.1.4); `event loop phase`, `poll phase` (4.1.5); `setImmediate`
(4.1.6); `process.nextTick` (with the nextTick queue), `microtask drain between callbacks`
(4.1.7); `event loop delay`, `event loop utilization (ELU)` (4.1.8). 17 rows. Existing rows
touched: none edited (closed chapters are not edited here).

Cross-references (defined elsewhere, not redefined): event loop, task and microtask queues,
run-to-completion, blocking the event loop 1.6.2; promise 1.6.3; `await` 1.6.4; `setTimeout`
1.2.7; heap, garbage collection 1.9.2; JIT tiers, deoptimization, hidden class, inline cache
1.9.5; `performance.now()`, warm-up 1.9.6; ES modules and CommonJS 1.8; `node:test` 1.1.7;
self-reference and package `exports` 1.8.6 (read the exact Section 1.8.x for self-reference
before writing 4.1.10: the plan has not looked it up); health route 3.7.10; `next start`
3.11.2. Forward references only (one plain sentence, no teaching): Chapters 4.2, 4.3, 4.4,
4.5, 4.6, 4.7, 4.8, 4.10, 4.11, 9.7. Use "Chapter 4.2" (not "Section") for forward
references; `check-refs` reports them as forward until written.

The 13 forward pointers the Part plan lists (section 3.3, each found in `book/`), and which
bind 4.1: only the first row in this table does.

| Pointer in book/ | Owner | Binds 4.1? |
| --- | --- | --- |
| 1.6.2 (and the glossary row `event loop`): phases, `process.nextTick`, `setImmediate` "are Chapter 4.1's" | 4.1 | **Yes**: 4.1.5, 4.1.6, 4.1.7 |
| 1.6.2, 1.6.9, 1.6.13, 1.6.14: worker threads | 4.2 | No; 4.1.8 and 4.1.11 end by naming Chapter 4.2 |
| 1.7.2: process-level handler | 4.8 | No |
| 1.7.9: structured logging | 4.8 | No |
| 1.7.5, 1.7.8: `fetch`, `EventEmitter` | 4.7, 4.6 | No |
| 1.8.3: worker threads' module graph | 4.2 | No |
| 1.8.8: `execFileSync` | 4.9 | No |
| 1.7.7: file API | 4.5 | No |
| 1.9.2: `--max-old-space-size`; secrets in snapshots | 4.11, 4.10 | No (4.1.3 forwards one sentence) |
| 1.9.3, 1.9.8, 1.9.10: heap snapshots | 4.10 | No |
| 1.9.6: `node --cpu-prof` | 4.10 | Partly: 4.1.9 runs it once (allowed by Part plan section 4); reading it is 4.10 |
| 1.11.9: `EventEmitter` and a durable queue | 4.6 | No |
| 3.6/3.7 Web Streams, 3.11.3, 3.11.5 | 4.4, 4.11 | No |

## Lab

Part plan row 4.1 is followed, with the recorded deviations below. `acme-orders` after
4.1 (no new dependency; `package-lock.json` unchanged; nothing under `web/` or `web-next/`
changes):

Lab A (4.1.10): creates `server/tsconfig.json`, `server/test/core-import.test.mts`; changes
`acme-orders/package.json` (`typecheck`, `test` glob: two lines), `acme-orders/README.md`
(one line). Test count after: **307**.

Lab B (4.1.11): creates `server/src/loop-probe.mts`, `server/test/loop-probe.test.mts`
(3 tests), `server/bin/loop-demo.mts`. Test count after: **310** (306 + 4: the plan's
prototype passed 310 of 310, fact 19). `npm run typecheck` passes with `tsc -p server`.

Must already exist: `acme-orders/src/index.mts` with `createPricer` and `sku` exported,
`package.json` `exports` (`"."`) and `imports` (`#lib/*`), root `tsconfig.json` (strict,
`erasableSyntaxOnly`, `allowImportingTsExtensions`, `module: nodenext`, `types: ["node"]`).
All true (inspected 2026-12-20). `server/bin/` is created by 4.1.11 (a directory with no
file is not tracked by git; fact 19 shows `tsc -p server` accepts an empty `bin/`).

Examples (`examples/4.1/`, none imports `acme-orders`): `versions.mts`, `threads.mts`,
`trace-tiers.mts`, `liveness.mts`, `phases.mts`, `immediate-main.mts`,
`immediate-main.cjs`, `immediate-io.mts` (+ `count-first.sh`: runs each file N times and
counts the first line), `ticks.mts`, `top-ordering.mjs`, `top-ordering.cjs`,
`starve-tick.mts`, `starve-microtask.mts`, `starve-immediate.mts`, `delay-elu.mts`,
`per-iteration.mts`, `blocked-server.mts` + `probe-blocked.sh` (port 3602),
`probe-pool.sh` + `pool-server.mts` (port 3601), `cpu-prof/spin.mts` +
`cpu-prof/top-self.mts`, `clinic/`, `exercises/`, `solutions/`, saved `*-output.txt` for
each, `probe-lib.sh` (copied from `examples/3.10/probe-lib.sh`, trimmed). Ports: **3601 and
up** (3.11 used 3501 to 3524; this plan's scratch used 3601 to 3602; assignment: pool probe
3601, blocked server 3602, clinic 3603 and 3604, exercises 3605 and 3606). Every probe
bounds every wait at 20 s, starts servers in their own process group, kills by pid, never
`pkill`, checks the port with `curl` first (this container has no `ss`), runs twice and is
diffed; the varying parts (timings, counts of the race, thread-free pids, addresses in the
trace, profile file names) are listed in the progress log.

### Deviations from the Part plan (record in decisions.md)

1. **JIT tiers and deoptimization are not owned by 4.1.** Part plan section 3.1 gives
   them to 4.1 ("Earlier mentions: 1.9.6"). Section 1.9.5 already teaches both, and the
   glossary has `JIT tiers (V8: Ignition, Sparkplug, Maglev, TurboFan)` and
   `deoptimization` rows. 4.1.3 cross-references 1.9.5 and adds only what is
   Node-specific (flags pass through, concurrent compile on a worker thread, `--v8-pool-size`,
   the heap flag forward reference). The Part plan's row is amended in decisions.md; no
   glossary row is added for those terms.
2. **Files beyond the Part plan's creates column:** `server/test/core-import.test.mts` (so
   the import decision is a test, not only prose) and `server/bin/loop-demo.mts` (the
   "phase demonstration" part of the Part plan row becomes `examples/4.1/phases.mts`
   because examples cannot import the core; the probe's demonstration, which uses
   `createPricer`, needs lab code). Test count 310, not 306 plus three.
3. **Core import:** self-reference, `#lib/*`, never relative; decided and logged (fact 20,
   decisions.md). The Part plan said "self-reference or a relative path"; the chapter
   picks one and records what a later chapter must do for a module the public API lacks
   (add an export and the contract test line).
4. **`process.on("exit")`** is 4.8's; 4.1.4 shows `beforeExit` only.
5. **The phase demonstration cannot show every phase.** The close-callbacks and
   pending-callbacks phases are named from the Node.js guide and not observed (fact 11).
   The Part plan allows only what runs.
6. **Observed contradictions of folk rules are printed, not smoothed:** the main-module
   `setImmediate` vs `setTimeout(0)` result (39 of 40 immediate first, fact 10), the
   `readFile` callback before the main module's `setImmediate` (fact 9), `nextTick` before
   a promise reaction at the top of an ES module (fact 12). Each is a 26.14.0, Linux,
   4-CPU observation.
7. **Budget:** 6,400 words, equal to the Part plan; no raise requested.
8. `process.nodeTiming.uvMetricsInfo`, `Histogram` statistics added in 26.x and
   `node:ffi` exist and are not used.

## Decisions taken in this plan (also in course/decisions.md)

- Core import by self-reference `"acme-orders"` for the public API and `#lib/*` for
  library helpers; no relative path into `../../src`; a missing public name is added to
  `src/index.mts` and its contract test deliberately (fact 20).
- `server/` has no `package.json` and no `node_modules`; the two shared script edits are
  made in 4.1.10 (fact 19).
- Test counts: 307 after 4.1.10, 310 after 4.1.11.
- Deviation 1: JIT tiers and deoptimization stay with 1.9.5.
- The default interval mode of `monitorEventLoopDelay` is used; `samplePerIteration` is
  shown once and flagged with its version.
- Probe ports start at 3601; Linux-only thread listing is declared in 4.1.1.

## Versions

Rows of course/versions.md the `::: version` box uses (4.1.1): Node.js 26.14.0 (with the
2026-12-20 note: v26.15.1 current, pin kept), TypeScript 6.0.3, @types/node 26.6.6 (26.6.12
current, pin kept), tsx 4.23.15 (`npm test` only), curl 8.5.0 (3.7 row). Values taken from
runs, to be added by the 4.1.1 writer as a "Runtime facts checked locally (Chapter 4.1)"
block in `course/versions.md` with the command that printed each (3.6 review lesson):
`process.versions.v8` `14.6.202.34-node.58`, `uv` `1.52.1`, `modules` `147`, `napi` `10`,
`openssl` `3.5.9` (`node -p process.versions.v8`, and so on); the `perf_hooks` option
history (`samplePerIteration` v26.5.0; `lowest`/`highest`/`figures` v26.11.0;
`eventLoopUtilization` alias v25.2.0 and v24.12.0) from `https://nodejs.org/api/
perf_hooks.html` fetched 2026-12-20; DEP0111 from `https://nodejs.org/api/deprecations.
html`. No new tool is installed: nothing is added to the Part plan's "new rows" list.

Version-sensitive facts to flag with `::: version`: `process.versions` values (4.1.2);
thread names and counts (Linux, 26.14.0; 4.1.2, 4.1.4); V8 trace text (4.1.3); the phase
list as the guide states it (4.1.5); the main-module `setImmediate`/`setTimeout` counts
(4.1.6); the `nextTick`-before-promise order at the top of an ES module and CommonJS
(26.14.0 only; 4.1.7); `samplePerIteration`, `lowest`/`highest`/`figures` and the `reset()`
observation (4.1.8); `--cpu-prof*` flags (4.1.9); `#lib/*` and self-reference resolution
by `node` and `tsc` (4.1.10).

## Docs

Fetched 2026-12-20 through the egress proxy (read as text; the section writers re-fetch
what they quote): `https://nodejs.org/learn/asynchronous-work/event-loop-timers-and-
nexttick` (200 after a redirect from `/en/learn/...`), `https://nodejs.org/api/
perf_hooks.html` (`monitorEventLoopDelay`, `eventLoopUtilization`, the Histogram class),
`https://nodejs.org/api/timers.html` (`setImmediate`, `setTimeout`, delay below 1 becomes
1, `ref`/`unref`), `https://nodejs.org/api/process.html` (`process.nextTick`,
`getActiveResourcesInfo`, `beforeExit`, the "When to use `queueMicrotask()` vs
`process.nextTick()`" section), `https://nodejs.org/api/deprecations.html` (DEP0111),
`https://nodejs.org/api/cli.html` (`--cpu-prof`, `--v8-pool-size`, `--v8-options`).
Not fetched: `https://docs.libuv.org/` (HTTP 403 from the proxy; do not retry). Not
read in full: the ELU definition text in the perf_hooks page (read it before writing
4.1.8's definition), the `process.nextTick` section text (read it before 4.1.7). Further
reading in 4.1.15 lists these URLs, each marked fetched or not fetched, plus
`https://v8.dev/blog/maglev` (fetched; cited by 1.9.5).

## Notes for section writers

Lessons from reviews/chapter-3.6.md to 3.11.md (all apply) plus the rules of this chapter:

- **Re-run before you print.** Every number, line and ordering in the plan is a starting
  point from one session. Run each example into a saved file and print what the run
  printed. If a fact here does not reproduce, say what the run showed and record it in
  the progress log (the 3.10 and 3.11 reviews found several plan facts that did not).
- **No unmeasured claims.** No sentence about throughput, "faster in production", the cost
  of the probe, the cost of `samplePerIteration`, the effect of `--v8-pool-size` on
  speed, or what other platforms do, unless a saved run gives it. Folk rules that the runs
  contradict are reported as observations (deviation 6).
- Pasted blocks equal saved output line for line; the `$ node examples/4.1/x.mts` line is
  the convention (style guide section 9). Orderings that vary are printed from one saved
  run and the section names the lines that may differ. Counts of repeated runs come from
  a saved `count-first.sh` run (printed).
- Examples do not import `acme-orders`. Lab code (`acme-orders/server`) imports the core
  only through `"acme-orders"` and `#lib/*`.
- Tests assert shapes and margins, never exact timings (Part plan risk 1); a test that
  blocks the loop sleeps first (fact 15) and says why in a comment.
- Process hygiene: servers in their own process group started from a script, killed by
  group id; bare `wait` waits for the server too (use the curl pid); never `pkill`; check
  the port with `curl` before and after (curl exit 7 means nothing listens); leave no
  process running. A `setsid node ... &` typed in an interactive shell leaves a stray
  server (fact 3); inside a script it is correct.
- The thread listing reads `/proc` (Linux). Say so where it is used; do not claim the
  same thread names elsewhere.
- Do not use `process.exit()` in the starvation examples to stop them (exit codes are
  4.5's and 4.11's): the spin function checks `performance.now()` and stops itself.
- Do not teach: the thread pool design, worker threads, `Buffer`, streams, `EventEmitter`
  (use only through returned objects: 4.1 has none), HTTP beyond the small servers of the
  probes (one sentence "an HTTP server, Chapter 4.7"), logging beyond `console.log`
  (first use: "structured logging is Chapter 4.8"), signals, containers.
- Word counts include headings; ceilings are +10% of the section target and the chapter hard
  cap is 7,000. Wrap prose at 88 columns. Code lines at most 90 characters (shell included).
  Tables only for comparisons (the four import spellings; the three starvation runs); at
  most 25% bullets and tables per teaching section; the cheat sheet is a code block.
- `check-refs`: forward references to Chapters 4.2 to 4.11 and 9.7 are expected (use
  "Chapter", not "Section").
- Glossary: `binding (Node.js sense)` (not `binding`) because 1.1.3 owns `binding (let,
  const, var)`; update `course/glossary.md` in each section's session, sorted.
- The first section writer adds the runtime-facts block to `course/versions.md`; no other
  section edits it.
