# Chapter 4.10 — Diagnostics: Profiling, Heap Snapshots & Memory Leaks

Status: approved (automatic, 2026-12-23)

Part: 04. Prerequisites: 1.9.2 (stack and heap, garbage collection, reachability,
generations: **owned there**), 1.9.3 (memory leak as a root plus a forgotten chain, `LruCache`,
`v8.queryObjects`: **owned there**, the four chains are not re-built as lessons), 1.9.4
(`WeakRef`, `WeakMap`, `FinalizationRegistry`: owned there), 1.9.6 (`performance.now()`,
microbenchmark), 1.7.5 (`AbortSignal`), 4.1 (the loop; **4.1.8 owns `monitorEventLoopDelay`,
event loop utilisation and the `LoopProbe` of the 4.1.11 lab: cross-referenced, not re-taught**;
**4.1.9 owns the first `--cpu-prof` run and `top-self.mts`: this chapter extends it, it does not
repeat it**), 4.2 (worker threads own their isolate and heap 4.2.4; `resourceLimits` 4.2.8; RSS
row 4.2.4), 4.3 (`arrayBuffers` and `external` met in 4.3.6, "fields: Chapter 4.10"), 4.5
(`process.getActiveResourcesInfo()` named in 4.5.3 as "another clue"; the exit-code convention
4.5.10; `process.stdout` 4.5.9), 4.6 (`EventEmitter`, `getEventListeners`, the listener limit
warning 4.6.4, "Chapter 4.10 reads `getEventListeners`, `--trace-warnings` and heap snapshots as
leak clues"; `AsyncLocalStorage` 4.6.7, `bindContext` 4.6.10; `diagnostics_channel` row 4.6.9),
4.7 (`createOrderServer`, `listen`, the request id 4.7.11), 4.8 (`loadConfig`, `ConfigError`,
`createLogger`, `child`, redaction 4.8.7, `flush`, the log-only handler trap 4.8.10), 4.9 (the
cluster and its **per-process heap** 4.9.7 to 4.9.9, `bin/load.mts` and `summarize` 4.9.12,
`serve-cluster.mts`, the 4.9.8 `worker`/`pid` log fields, memory per worker 4.9.9). Forward only
(one plain sentence each, "Chapter", not "Section"): 4.11 (graceful shutdown, **draining a node
before a snapshot**, readiness, `--max-old-space-size` and the container limit, the OOM kill and
exit 137: **4.11 owns the meaning of the flag; this chapter uses it in runs with "Chapter
4.11"**), 5.10 (NestJS in production: a framework's memory and metrics), 9.7 (metrics, traces
and dashboards: this chapter shows V8 data as data, not as a dashboard), 10.7 (performance
testing), Part 08 (secrets in artifacts, constant-time comparison, 8.11).

## Scope

How to see what a slow or leaking Node.js process is doing. One idea carries the chapter:
**a diagnostic is a measurement taken from inside a running process, and every measurement
costs something (time, memory, a blocked loop, a file that holds your data); the skill is to
choose the cheapest measurement that can tell the two suspected causes apart**. Order: **the
memory model first** (what the numbers of `process.memoryUsage()` and `v8.getHeapStatistics()`
mean, the heap limit, what an out-of-memory crash looks like); **then the garbage collector
as seen from outside** (`--trace-gc` lines and `PerformanceObserver` `'gc'` entries; the heap
floor that a leak raises); **then time** (a CPU profile: capture three ways, then read the file
by script: self against total time, folded stacks as the text form of a flame graph; then the
cheap tools `performance.mark`, `measure`, `timerify` and a `diagnostics_channel`
subscription); **then memory in detail** (a heap snapshot: capture, the cost measured, then
reading the file by script: shallow against retained size, dominators, retainers, the
three-snapshot technique); **then the classic leak shapes**, each built, measured and fixed;
**then what is not a fix** (`WeakRef`, `FinalizationRegistry`, a bigger heap); **then the one
judgement of the chapter** (which tool for which symptom, and what is safe on a live node: the
diagnostic report, signal-triggered capture, `--inspect`, a cluster). It ends in two labs that
extend `acme-orders/server/`: **Lab A** a guarded diagnostics endpoint with a memory sampler and
a rate- and size-limited snapshot trigger; **Lab B** a summariser for `.heapsnapshot` and
`.cpuprofile` files, a leaky-handler fixture with its fixed twin, and a leak-hunt demo that
finds the leak with three snapshots.

Out of scope, named in one sentence at most: **Chrome DevTools** (Memory and Performance
panels, "Comparison", "Containment", "Dominators", the flame chart: **no browser session is
used; every file is read by a script and the book says "not run" wherever DevTools would show
the same numbers**), `0x`, `clinic`, `pprof` and any profiling package (named at most in
further reading; the Part plan considered `clinic` 13.0.0 and `0x` 6.0.0 and does not use them),
`async_hooks` as a profiler (4.6.9 owns the layer; `createHook` overhead was measured in
4.6.10), `v8.startHeapProfile` and `v8.setHeapProfileNearHeapLimit` (**Stability 1** in the v26
docs: named once, **not run** except where a fact below says so), `v8.getCppHeapStatistics`,
`v8.setFlagsFromString` (named from the docs' trace example), `--expose-gc` outside tests and
examples (1.9.2 owns it), `perf_hooks` `'http'`, `'http2'`, `'net'` and `'dns'` entry types
(named; the `'http'` entry's memory overhead warning is quoted), `inspector.Network` and the
DevTools integration, `process.report` on Windows or macOS, the Linux `perf` tool, eBPF,
OpenTelemetry and every metrics backend (Chapter 9.7), a memory limit from a container and the
OOM killer (Chapter 4.11), load balancers and rotation (9.3), native memory leaks and
`--max-old-space-size-percentage` semantics beyond one observed run, `WeakRef` internals,
Windows signals, Node.js versions other than 26.14.0 (the docs pages read are the
`latest-v26.x` pages; behaviour on 26.15.1 **not run**).

## Environment note (read first)

The sandbox sets `NODE_OPTIONS=--use-openssl-ca --max-old-space-size=8192` and runs as **root**,
with **4 CPUs** (`nproc` printed 4 on 2026-12-23) and about 16 GiB of RAM (`free -m` printed
16,087 total; `process.constrainedMemory()` printed 14,338,224,128 bytes). **Every probe that
measures memory, the heap limit or GC output runs under `env -u NODE_OPTIONS`** (the sandbox flag
would otherwise raise the heap limit to 8 GiB and hide every OOM: the 4.9 plan says the same),
and **a probe that starts a child `node` inherits the variable unless the child is started
with `env -u`**: `echo "$NODE_OPTIONS"` is the first line of any script that does. **Ports 3685
to 3688 are reserved**; all four answered `000` to `curl` on 2026-12-23; **only 3685 (the
leaky app) and 3686 (the diagnostics endpoint) are opened, by Lab B's demo** (4.9.12 used 3681);
every other server in an example or test listens on `127.0.0.1` and port 0, and the endpoint's
default port (Lab A) is **3672** (the unused slot after the order server's 3671; free-check it
with `curl` first). `kill` is only ever used to **send** a signal (`USR2`, `TERM`) to a pid the
script started with `&` and `$!` **directly** (never behind `timeout`: 4.9 plan), never `pkill`,
never a bare `wait`; every probe runs under `timeout` as a whole script. **Artifacts are
large**: an idle Node.js process writes an **8.6 MB** `.heapsnapshot` and a 60 MiB heap wrote
**107 MB** (fact 8): every example writes into a `mktemp -d` folder, prints sizes with `stat`,
**deletes the folder in `finally` and saves no snapshot in the repository** (only the script's
printed summary is saved); a probe ends with `ls` of the folder (saved, "removed") and with
`pgrep -f examples/4.10` printing nothing. A heap snapshot **holds the program's data**
(fact 9): examples use the fake secret form `tok_fake1_...` (3.11 convention) only. Numbers
marked *sample* vary by machine or timing (GC counts, pauses, snapshot times, RSS); stack
traces, addresses (`0x...`), `pid`, `Date`, absolute paths and ports are replaced (`<path>`,
`<pid>`, `<addr>`, `PORT`) **in the script before saving**. **Test baseline of `acme-orders`:
476** (`npm test`, 476 pass, 0 fail) and **`node --test server/test/` 170** (both re-run on
2026-12-23 in the real tree, clean `git status` after, Node.js 26.14.0 after `source
/opt/nvm/nvm.sh && nvm use 26`). `acme-orders` has no new dependency in this chapter.

## Verified facts already in hand

Every item was run on **2026-12-23** with Node.js 26.14.0 (`node -v` printed `v26.14.0`), Linux
x86_64, root, 4 CPUs, in `.../scratchpad/p410` (probes `a1`, `b1`, `c1`, `d1`, `e1`, `f2`, `f3`,
`g1`, `h1`, `i1`, `j1`, `k1`, `k2`, `m3`, `t1`, `w1`, `als1`, `sec2`, `cl1`, `oom`, plus the
walker scripts `walk.mjs` and `txt.mjs` over `.../scratchpad/docs410`). **None of this is book
text**: every section writer re-runs the item into a saved file under `examples/4.10/` and
replaces any number that differs. **Plan facts are leads, not results.** Where a lead rests on
one run it says so.

1. **Memory fields** (4.10.2; `a1.mts`). `Object.keys(process.memoryUsage())` printed `rss,
   heapTotal, heapUsed, external, arrayBuffers`; `v8.getHeapStatistics()` printed
   `total_heap_size, total_heap_size_executable, total_physical_size, total_available_size,
   used_heap_size, heap_size_limit, malloced_memory, peak_malloced_memory, does_zap_garbage,
   number_of_native_contexts, number_of_detached_contexts, total_global_handles_size,
   used_global_handles_size, external_memory, total_allocated_bytes`; `getHeapSpaceStatistics()`
   named 13 spaces (`new_space`, `old_space`, `code_space`, `large_object_space` among them;
   the count is a *sample of this V8*); `process.resourceUsage()` keys `userCPUTime,
   systemCPUTime, maxRSS, ...`. Docs (process page): `heapTotal` and `heapUsed` "refer to V8's
   memory usage", `external` "refers to the memory usage of C++ objects bound to JavaScript
   objects", `arrayBuffers` "is also included in the external value", `rss` includes "all C++
   and JavaScript objects and code"; **"The `process.memoryUsage()` method iterates over each
   page to gather information about memory usage which might be slow"**, and
   `process.memoryUsage.rss()` "is faster". With worker threads "rss will be a value that is
   valid for the entire process, while the other fields will only refer to the current
   thread" (docs). 4.3.6's saved run showed a 200 MiB `Buffer` in `external` and `arrayBuffers`
   while `heapUsed` and `rss` barely moved: **the section cross-references it, it does not
   repeat it**; it runs one array of strings (heap up) against one `Buffer.alloc` (external up).
2. **The heap limit and an OOM** (4.10.2; `a1`, `oom.mts`). Default `heap_size_limit` printed
   **2,144 MiB** here (a function of the machine; *sample*). With `--max-old-space-size`
   of 32, 64, 128, 256, 512 the limit printed **128, 160, 224, 352, 608 MiB**: **the flag plus
   96 MiB** on this machine (*lead: the 96 MiB is the young generation's share in this V8;
   say "observed", do not explain it*). `--max-old-space-size-percentage=10` printed 1,463 MiB
   (the docs page has **no `added` version** for it: say so; named, one run at most). A loop that
   pushes arrays until the limit (`--max-old-space-size=48`) ended with **exit 134**, a block
   `<--- Last few GCs --->` with two `Mark-Compact` lines (`46.9 (49.5) -> 46.9 (49.5) MB`:
   **nothing was freed**) and `FATAL ERROR: Ineffective mark-compacts near heap limit
   Allocation failed - JavaScript heap out of memory`, then a native stack (addresses vary:
   `<addr>`). 1.9.3 already says "aborts ... exit 134 in prose": 4.10.2 **prints** it and
   explains each line; **exit 137 and the container's OOM kill are Chapter 4.11**.
3. **GC as seen from outside** (4.10.3; `b1.mts`). `--trace-gc` printed lines of the form
   `[<pid>:<addr>]   73 ms: Scavenge 8.3 (9.2) -> 7.8 (10.0) MB, pooled: 0.0 MB, 3.45 / 0.00
   ms (average mu = 1.000, current mu = 1.000) allocation failure;` (fields: elapsed since
   start, the kind, used (total committed) MB **before -> after**, a pause pair, `mu`, a reason);
   the OOM trace's kind is **`Mark-Compact`**, while the nodejs.org "Using GC traces" guide
   shows `Mark-sweep` in its sample: **a `::: version` callout: the printed kind name and the
   fields differ between V8 versions** (the guide's text was **fetched, headings read, not read in
   full**: the writer reads it before quoting; *lead*: what `mu` is, read from the guide or say
   "V8's term, not defined here"). A `PerformanceObserver` on `{ entryTypes: ['gc'] }` delivered
   entries with `detail.kind` and `detail.flags` (`{"name":"gc","entryType":"gc","startTime":59.5,
   "duration":3.58,"detail":{"kind":1,"flags":0}}`); **kind 1 is `NODE_PERFORMANCE_GC_MINOR`**
   (docs list MAJOR, MINOR, MINOR_MARK_SWEEP, INCREMENTAL, WEAKCB as `perf_hooks.constants`);
   400,000 short-lived objects gave `incremental=1 major=1 minor=13` (*sample*). A
   `v8.GCProfiler` (docs: "collects GC data in current thread") returned an object with
   `version, startTime, statistics, endTime`, **15 statistics** each `{ gcType, beforeGC, cost,
   afterGC }` (*sample*). The **heap floor** (used size after a full collection) is the number a
   leak raises: **lead: save two runs of the same sampler, leaky and fixed** (4.10.3's
   `examples/4.10/gc-floor.mts`; a forced full GC is `v8.queryObjects` or `--expose-gc`).
4. **A CPU profile** (4.10.4, 4.10.5; `c1.mts`, `k1.mts`, `k2.mts`). **`v8.startCpuProfile({
   sampleInterval: 1 })` returns a handle whose `stop()` returns a JSON *string*** (`typeof`
   printed `string`; `@types/node` 26.6.6 declares `stop(): string`; the docs example does
   `console.log(profile)` and its prose says "return the profile data": **print both**);
   parsed, the keys are `nodes, startTime, endTime, samples, timeDeltas`; a node is `{ id,
   hitCount, callFrame: { functionName, lineNumber, columnNumber, scriptId, url }, children }`
   (V8 counts lines from 0: 4.1.9 said so). Docs: added **v25.0.0 and v24.12.0** (the handle:
   `Symbol.dispose` discards). The **`node:inspector/promises` `Session`** with `Profiler.enable`,
   `Profiler.setSamplingInterval`, `Profiler.start`, `Profiler.stop` returned `{ profile }` with the
   same five keys; **the Promises API is "Stability: 1 - Experimental"** in the v26 `inspector`
   page (the module itself is Stable); the callback API is the stable one (the docs show both).
   `--cpu-prof` wrote `<name>.cpuprofile` (4.1.9; `--cpu-prof-dir`, `--cpu-prof-interval` default
   1000 microseconds). A **time-weighted** reader (self time = the `timeDeltas` entry of the
   sample **after** the hit, a convention the writer must **verify against the V8 documentation
   or say is this script's choice**; total time = self plus descendants) printed for `k1.mts`
   (`main` calls `handle`, `handle` calls `parseLine` and `checksum`): **`checksum` 1,317 ms self,
   1,317 total; `main` 1 ms self, 1,321 total; `parseLine` 2 ms** and **`handle` was absent: the
   optimising compiler inlined it** (*lead*: run with `--no-turbo-inlining` to show it; say
   "observed", do not explain beyond "an inlined function has no frame of its own": the V8 docs
   are not fetched). `k2.mts` (3,000,000 short-lived objects) showed the pseudo-frame
   **`(garbage collector)` 34 ms** next to `churn` 43 ms: **GC time is visible in a CPU
   profile** (also `(idle)`, `(program)`, `(root)`, `Module`, `__require` frames from start-up:
   4.1.9). Samples are *samples*: the profile has 1,221 samples for a 1.37 s run.
5. **Timing a hot path** (4.10.5; `t1.mts`, `j1.mts`). `performance.timerify(fn, { histogram })`
   with `createHistogram()` recorded `count 200` for 200 calls (nanoseconds; `percentile(50)
   <= percentile(99)`); **`timerify` of an `async` function recorded one entry of 51 ms for a
   50 ms wait** (it times until the promise settles: observed; the docs are not explicit:
   *say "observed"*); a `PerformanceObserver` with `entryTypes: ['function']` received `function:
   work` with `detail` an array of the arguments (docs: "the input arguments"). **`performance.mark`
   and `measure` entries are buffered in the global timeline until cleared**: 20,000 loops of two
   marks and one measure left **40,000 marks and 20,000 measures** (`getEntriesByType`) and
   `heapUsed` 21 MiB; `clearMarks()` and `clearMeasures()` brought `getEntries().length` to 0; an
   observer that `observe`s `measure` received 100 entries **and the buffer still held 100**.
   Docs (`mark`): "the entries should be cleared from the global Performance Timeline manually
   with `performance.clearMarks`"; docs (`'http'` entries): "This could add additional memory
   overhead and should only be used for diagnostic purposes, not left turned on in production by
   default". **Lead, not fact: Node.js warns when a million entries are buffered** (recalled, **not
   run**: the writer runs it with a 1,000,001-mark loop under `timeout` and reports, or says "not
   run"). `diagnostics_channel.subscribe('http.server.request.start', ...)` and
   `'http.server.response.finish'` exist (docs: "Emitted when server receives a request" and
   "when server sends a response"; the payload fields are **not read: the writer reads them from
   the page and runs a subscriber on a plain `http` server on port 0**); 4.6.9 owns
   `diagnostics_channel` itself.
6. **Heap statistics from the file side** (4.10.6 and 4.10.7; `d1.mts`, `snapsum.mts`). In a
   process holding 5,000 `LeakedOrder` objects, `v8.writeHeapSnapshot("d1.heapsnapshot")` wrote
   **8,657,638 bytes** (*sample*); the JSON's top-level keys are `snapshot, nodes, edges,
   trace_function_infos, trace_tree, samples, locations, strings`; `snapshot.meta.node_fields` is
   `["type","name","id","self_size","edge_count","detachedness"]` and `edge_fields` `["type",
   "name_or_index","to_node"]`; `node_types[0]` lists `hidden, array, string, object, code,
   closure, regexp, number, native, synthetic, concatenated string, sliced string, symbol,
   bigint, object shape`; `edge_types[0]` lists `context, element, property, internal, hidden,
   shortcut, weak`; `node_count` **119,341**, `edge_count` **415,231**, `strings` 34,046,
   `extra_native_bytes` 0 (*sample*). **The schema is "undocumented and specific to the V8
   engine, and may change from one version of V8 to the next" (docs, `getHeapSnapshot`)**: the
   lab's reader **checks the field layout and refuses an unknown one** (a test). `detachedness`
   was **0 for all 89,079 nodes** of one snapshot: **in Node.js the field is not used (it is a
   browser DOM notion); `number_of_detached_contexts` was 0** and the docs entry says "the number of
   contexts that were detached and not yet garbage collected" (named, *a `vm.createContext`
   loop did not make it non-zero: not claimed*).
7. **The reader script** (4.10.7, Lab B; `snapsum.mts`, a prototype of `heap-summary.mts`).
   About 60 lines parse the snapshot into typed arrays, drop `weak` and `shortcut` edges, run
   an iterative dominator algorithm (Cooper, Harvey and Kennedy over reverse post-order: **the
   writer explains the algorithm in one paragraph and names it, it does not teach it**), sum
   shallow sizes up the dominator tree and group by constructor name. On the 119,341-node file
   it took **299 ms**; its top rows were `Map` (retained 4,055,780), `Object`, `system /
   Context`, `LeakedOrder` (**count 5,000, shallow 200,000, retained 1,517,072**). Three
   snapshots taken 1,000 objects apart in one process printed `LeakedOrder` **1,000, 2,000, 3,000**
   (retained 213,528, 429,528, 645,528) while 1,000 short-lived objects per step **did not
   appear**: `writeHeapSnapshot` reports live objects only (*an inference from this run, not a
   documented guarantee: say so*). **This script's rules are an approximation of what DevTools
   shows** (DevTools' own rules are in its source, on a blocked host: **not read**): the book says
   "numbers need not equal DevTools'", and a test pins the script's rules on a hand-built graph.
8. **Capture cost** (4.10.6; `e1.mts`, run twice). A process with a **60 MiB** `heapUsed` and
   `VmRSS` **182,868 kB (178.6 MiB)**: `kill -USR2` with `--heapsnapshot-signal=SIGUSR2` wrote
   **`Heap.20261223.015106.<pid>.0.001.heapsnapshot`, 107,011,559 bytes**, with mode
   **`-rw-------`**; during the capture the file was **0 bytes for about two seconds** and a
   10 ms-interval timer in the same process saw a **maximum gap of 2,311 ms** (*sample*); **peak
   `VmHWM` 528,780 kB (516.4 MiB), 2.9 times the RSS before** (docs: "requires memory about
   twice the size of the heap" and "a synchronous operation which blocks the event loop for a
   duration depending on the heap size", both **quoted**). The first run printed the same shape.
   The signal handler **ran on the main thread** (the timer gap proves the loop was stopped:
   an inference stated as such). Names: the CLI/signal file is `Heap.${yyyymmdd}.${hhmmss}.${pid}.
   ${tid}.${seq}.heapsnapshot` (docs, and the run), the API default is `Heap-${yyyymmdd}-${hhmmss}-
   ${pid}-${thread_id}.heapsnapshot` (docs: **print both, they differ in separators**); the
   writer runs the API default once. `--heapsnapshot-near-heap-limit=1` with `--max-old-space-size=48`
   wrote **one 4.6 MB snapshot and then aborted with exit 134** (docs: "may be written ... before the
   Node.js instance finally runs out of memory", "It's not guaranteed ... exactly max_count"). In a
   **cluster**, `node --heapsnapshot-signal=SIGUSR2 cl1.mts` gave **both workers the flag**
   (cluster's `execArgv` defaults to `process.execArgv`: docs, 4.9.7) and `kill -USR2 <worker
   pid>` wrote **one** snapshot named with **that worker's pid** (the other worker and the
   primary wrote none). `v8.getHeapSnapshot()` (a `Readable`, same cost per the docs),
   `exposeInternals`, `exposeNumericValues` (docs: options) and the snapshot of a **worker
   thread** (docs: "will not contain any information about the workers, and vice versa") are
   **named from the docs, not run** unless a section has words to spare.
9. **Secrets and files** (4.10.6, 4.10.10; `sec1`, `sec2`). A string `tok_fake1_abcdefghijklmnop`
   held in a variable was found in the written `.heapsnapshot` (`grep -c` printed 1 for the
   one-line file: **the writer uses `grep -o | wc -l`**); `process.report.getReport()` **contains
   `environmentVariables` (199 entries in the sandbox)**; with `API_TOKEN` set, the report text
   contained the token (**the probe must not contain the token as a literal: the first attempt
   did and its `commandLine` made the result meaningless**; `sec2.mts` builds the needle from
   pieces), and **with `--report-exclude-env` it did not** (added v23.3.0 and v22.13.0: docs).
   `writeHeapSnapshot` and `--heapsnapshot-signal` files had mode **0600** here.
10. **Leak shapes** (4.10.8; `f2.mts`, `f3.mts`, `als1.mts`). 2,000 simulated requests each
    creating one `Tracked` object (about 1 KB) and one thing that keeps or drops it; the live
    count is `v8.queryObjects(Tracked, { format: "count" })` (**a full GC first: docs say it "can
    be useful for memory leak regression tests"**; it still prints an `ExperimentalWarning` on
    26.14.0 though documented as no longer experimental since v25.4.0 and v24.13.1: 1.9.3's note;
    run with `--disable-warning=ExperimentalWarning`): **cache `Map` leaky 2,000, bounded to 10:
    10; global array leaky 2,000, ring of 10: 10; listener on a shared `EventEmitter` leaky 2,000
    (2,000 listeners; `MaxListenersExceededWarning` "11 tick listeners added" printed), `off` with
    the same function: 0; `setInterval` per request leaky 2,000, `clearInterval`: 0; listener on
    a shared `AbortSignal` leaky 2,000, removed in `finally`: 0.** **Traps found by running them
    (each is a clinic case or a section paragraph):** (a) a listener registered through
    **`AsyncLocalStorage.bind(fn)`** is a *new function*: `bus.off("tick", fn)` with the original
    **removed nothing** (2,000 listeners and 2,000 live objects after 2,000 `off` calls);
    (b) **a `setInterval` or a bound listener created inside `als.run(store, ...)` kept the whole
    store alive (1,000 live store objects) though the callback never mentions it**; an *unbound*
    listener did not (0 alive), and a never-settling `new Promise(() => {})` did not (0 alive);
    all dropped to 0 after `clearInterval` or `removeAllListeners`; **the same under
    `--no-async-context-frame`** (4.7.10's flag), so it is not an artifact of one
    implementation; (c) **12 `abort` listeners added to an `AbortSignal` printed no warning, while
    12 `x` listeners on a plain `EventTarget` printed `MaxListenersExceededWarning: Possible
    EventTarget memory leak detected. 11 x listeners added`** (observed; the warning is emitted on
    the next tick: a probe that calls `process.exit` straight after prints none, which the first
    attempt showed); (d) **an unresolved promise is not a leak by itself**: it leaks only when
    something long-lived holds its *resolver* (the plan's first attempt kept the promise and
    saw 0 live: the writer builds the shape as a request that races its work against a shared
    shutdown signal, the listener holding `reject`); (e) the unfixed abort-race leaked
    **2,000 listeners but 0 `Tracked`** when the listener did not capture the record: **a leak holds
    what its closure captures, and a count of listeners can grow while memory barely moves**
    (so the lab's abort shape captures the record).
11. **Weak things** (4.10.9; `w1.mts`). A `Map<number, WeakRef<Tracked>>` plus a
    `FinalizationRegistry` that deletes the key: after a forced GC **`Tracked` was 1, the map
    still had 2,000 entries, 2,000 `WeakRef` cells and 0 finalizer calls**; **50 ms later 1,999
    finalizer calls and a map of 1** (*sample; timing is the point*); a `WeakMap` keyed by a
    request-like object held its value only while the key lived (`Tracked` 2 with one key kept).
    1.9.4 owns the semantics and the "not guaranteed" docs sentences: **this section re-runs one
    table and quotes them, it does not re-teach**.
12. **The diagnostic report** (4.10.10; `g1.mts`, `rp/`). `process.report.getReport()` returned
    the keys `header, javascriptStack, javascriptHeap, nativeStack, resourceUsage,
    uvthreadResourceUsage, libuv, workers, environmentVariables, userLimits, sharedObjects`
    (`header.reportVersion` 5, 25 header keys, `event` `JavaScript API`, `trigger` `GetReport`);
    `javascriptHeap` has `totalMemory ... memoryLimit ... heapSpaces`; **`libuv` listed 11
    handles (`async, timer, check, idle, prepare, tcp, loop`)** for a process with a TCP server
    and five `setInterval`s while **`process.getActiveResourcesInfo()` listed `TCPServerWrap,
    PipeWrap, PipeWrap, Timeout x5`** (five JavaScript timers shared **two** `libuv` timer
    handles: *an observation, not an explanation*); `writeReport("g1-report.json")` printed
    `Writing Node.js report to file: ...` and `Node.js report completed` to **stderr**.
    `--report-on-fatalerror --max-old-space-size=48` on the OOM loop wrote a report
    (`header.event` text for a fatal error, `javascriptHeap.memoryLimit` 150,994,944,
    `javascriptStack.message` "No stack. Unavailable."), `--report-on-signal` wrote one on `kill
    -USR2` (default signal SIGUSR2; docs: `--report-signal`). Docs: report Stability 2; "intended
    for development, test, and production use"; `--report-on-process-timeout` and
    `--process-timeout` are **v26.11.0, Stability 1.1** (named, **not run**: 4.8.10 named the
    timeout flag).
13. **The inspector and the signal** (4.10.10; `i1.mts`, `u1`). `node --inspect=127.0.0.1:0`
    printed `Debugger listening on ws://127.0.0.1:PORT/<uuid>` and `For help, see:
    https://nodejs.org/learn/getting-started/debugging` to stderr; `inspector.url()` returned the
    URL; **`curl http://127.0.0.1:PORT/json/list` answered with a JSON array** (`description`,
    `devtoolsFrontendUrl`, ... : **any local process that can reach the port can drive the
    debugger: the docs carry a security warning for the `host` parameter, the writer quotes it**).
    **A plain `node -e` process with no flag started its inspector when it received `SIGUSR1`**
    (`Debugger listening ...` appeared); `--disable-sigusr1` (docs: added v23.7.0 and v22.14.0,
    no longer experimental v24.8.0 and v22.20.0) left the process alone (exit 0). Chrome
    DevTools **cannot be run here: not run**.
14. **`--heap-prof`** (4.10.6; `h1.mts`). `node --heap-prof --heap-prof-dir=hp2` wrote
    `Heap.<date>.<time>.<pid>.0.001.heapprofile` (mode 0600, 10,703 bytes) with the keys `head,
    samples`; `head` is a tree of `{ callFrame, selfSize, id, children }`, `samples` entries are
    `{ size, nodeId, ordinal }`; summing `selfSize` gave 65,903,328 bytes for a program that
    keeps 100 arrays of 20,000 strings, **the top node `(anonymous) h1.mts` 47,187,000** (a
    *sampling* profile of allocations still live: the writer checks the docs wording for
    "heap profile" before saying "live"; *an inference*). Docs: default interval `512 * 1024`
    bytes.
15. **Existing server pieces that the labs rely on** (inspected 2026-12-23, all true):
    `createOrderServer`, `listen` (`http-server.mts`; the request handler is `withContext(...)`
    around `route`), `loadConfig`, `ConfigError(names)`, `configSchema` (closed: `server/test/
    config.test.mts` line 30 **`deepEqual`s the whole `loadConfig` result**, so **adding keys to
    `configSchema` would break it and is a closed-file edit: deviation 4**), `describeConfig`,
    `SECRET_NAMES`; `createLogger`, `child`, `redact` (a `DENY` regex `authorization|cookie|
    password|secret|token|api[-_]?key`: key names, 4.8.7), `stdoutSink`, `silentLogger`, `flush`;
    `withContext`, `getContext`, `bindContext` (`AsyncLocalStorage.bind`: **a new function per
    call**, fact 10a); `startLoopProbe` (`loop-probe.mts`: `report()` returns a plain object, "a
    `/debug` route or a logger can serialize it (Chapters 4.10 and 4.8)": **the endpoint of Lab A
    serves it**); `installProcessHandlers`, `EXIT_CONFIG` 2; `startWorker` (`cluster/worker-main.mts`:
    `loadConfig`, logger with `who`, store, server, `listen`; returns nothing); `bin/load.mts`
    (`loadRun`, `summarize`, `percentile`); `server/test/fixtures/` (four files); the core
    **does not export `LruCache`** (`acme-orders/src/index.mts` lists no `lib/lru-cache`; the class
    lives at `src/lib/lru-cache.mts` and **no server code caches anything**: deviation 3);
    `@types/node` 26.6.6 declares `v8.startCpuProfile`, `SyncCPUProfileHandle.stop(): string`,
    `GCProfiler`, `startHeapProfile` and the `NODE_PERFORMANCE_GC_*` constants; the repo's
    `tsconfig.json` has `erasableSyntaxOnly` (a **class with a parameter property fails at run time**:
    the prototype's first `Tracked` class did and printed `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX`: use
    explicit fields); `server/tsconfig.json` includes `src`, `test` and `bin`; `npm test` runs
    through `tsx` with `--disable-warning=ExperimentalWarning`, `node --test server/test/` runs
    natively. **`v8.queryObjects` under `tsx --test` and under `node --test` both counted 50 then 0
    for a class held and then dropped (3 runs each)**: the lab's regression test pattern works in
    both runners.
16. **Docs read** (2026-12-23, full `.json` pages from `https://nodejs.org/docs/latest-v26.x/api/`,
    HTTP 200: `cli` 267,480 bytes, `process` 228,395, `v8` 112,896, `perf_hooks` 206,809,
    `inspector` 50,383, `report` 31,942, `diagnostics_channel` 144,778; **fetched and not yet read
    beyond a search**: `async_context` 51,676, `events` 138,720, `errors` 310,039). The walkers
    (`walk.mjs` prints `meta.added`, `meta.changes` and stability per entry; `txt.mjs` prints the text,
    stripping tags) walk `modules, classes, methods, properties, events, miscs` **and**
    `signatures[].params[].options`. Entries read: `cli`: `--cpu-prof` family (stable v22.4.0 and
    v20.16.0), `--heap-prof` family (stable v22.4.0 and v20.16.0), `--heapsnapshot-signal`
    (v12.0.0), `--heapsnapshot-near-heap-limit` (v15.1.0 and v14.18.0, "no longer experimental"
    v25.4.0, v24.13.1, v22.22.1), `--diagnostic-dir`, `--max-old-space-size`, `--max-old-space-size-
    percentage`, the `--report-*` family (`--report-exclude-env` v23.3.0 and v22.13.0,
    `--report-exclude-network` v22.0.0 and v20.13.0, `--report-compact` v13.12.0 and v12.17.0),
    `--inspect` family, `--disable-sigusr1`, `--trace-warnings`; `v8`: `getHeapStatistics`,
    `getHeapSpaceStatistics`, `getHeapCodeStatistics`, `getHeapSnapshot`, `writeHeapSnapshot`
    (v11.13.0; options v19.1.0), `setHeapSnapshotNearHeapLimit` (stable v24.0.0 and v22.17.0),
    `queryObjects` (v22.0.0 and v20.13.0, no longer experimental v25.4.0 and v24.13.1),
    `startCpuProfile` (v25.0.0 and v24.12.0), `GCProfiler` (v19.6.0 and v18.15.0),
    `startHeapProfile` (v26.1.0, **Stability 1**), `setHeapProfileNearHeapLimit` (v26.9.0,
    **Stability 1**); `process`: `memoryUsage`, `memoryUsage.rss`, `resourceUsage`,
    `availableMemory` (v22.0.0 and v20.13.0, stable v24.0.0 and v22.16.0), `constrainedMemory`
    (v19.6.0 and v18.15.0), `getActiveResourcesInfo` (stable v24.0.0 and v22.16.0), `report.*`;
    `perf_hooks`: `PerformanceObserver`, `performance.mark`, `measure`, `timerify` (v8.5.0; the
    `perf_hooks.timerify` alias v25.2.0 and v24.12.0), `createHistogram` (v15.9.0 and v14.18.0),
    the `'gc'`, `'http'` and `'function'` detail sections; `inspector`: both `Session` APIs,
    the CPU and heap profiler examples; `report`: usage and the report format, version history
    (report version 5); `diagnostics_channel`: the HTTP channel names. **Not read**: the
    DevTools-integration section of `inspector`, `Worker`/`resourceLimits` details (4.2.8 read
    them), `process.report` property setters beyond a probe, `events` and `errors`.
    **Guides**: `https://nodejs.org/learn/diagnostics/memory/using-heap-snapshot`, `.../
    using-gc-traces`, `.../understanding-and-tuning-memory`, `.../flame-graphs`,
    `.../poor-performance`, `.../user-journey` and `https://nodejs.org/learn/getting-started/
    debugging` answered 200 (the `/en/learn/...` form answers 307 to these); **only the table
    of contents and a few sentences of the first three were read**: the writers read a guide in
    full before linking it or quoting it.
17. **Baselines and ports** (2026-12-23, real tree): `npm test` **476 pass, 0 fail** (19.2 s);
    `node --test server/test/` **170 pass** (6.6 s); `git status` clean after both; ports 3685,
    3686, 3687, 3688 each answered `000`.

## Sections (16)

| # | Section | File | Anatomy item | Words | Ceiling |
| --- | --- | --- | --- | --- | --- |
| 1 | Why this matters, objectives, prerequisites | 4.10.01-why-this-matters.md | 1, 2 | 150 | 162 |
| 2 | The memory of a process: RSS, heap, external and the limit | 4.10.02-memory-model.md | 3 | 340 | 367 |
| 3 | The garbage collector as seen from outside | 4.10.03-gc-visible.md | 3 | 340 | 367 |
| 4 | CPU profiles: capture, then read | 4.10.04-cpu-profiles.md | 3 | 380 | 410 |
| 5 | Timing a hot path: marks, `timerify` and a channel | 4.10.05-timing-hot-paths.md | 3 | 300 | 324 |
| 6 | Heap snapshots: capture and what it costs | 4.10.06-heap-snapshots.md | 3 | 360 | 389 |
| 7 | Reading a heap snapshot: sizes, retainers, three snapshots | 4.10.07-reading-snapshots.md | 3 | 380 | 410 |
| 8 | Six leak shapes, measured and fixed | 4.10.08-leak-shapes.md | 3 | 400 | 432 |
| 9 | What is not a fix: `WeakRef`, finalizers and a bigger heap | 4.10.09-not-a-fix.md | 3 | 260 | 281 |
| 10 | Diagnosing a live process safely: the decision | 4.10.10-production-diagnostics.md | 3 | 370 | 400 |
| 11 | Guided lab A: a guarded diagnostics endpoint | 4.10.11-lab-diag-endpoint.md | 4 | 330 | 356 |
| 12 | Guided lab B: the summariser, a leaky fixture and a leak hunt | 4.10.12-lab-leak-hunt.md | 4 | 350 | 378 |
| 13 | Common mistakes and debugging clinic | 4.10.13-common-mistakes.md | 5 | 220 | 238 |
| 14 | Exercises (6) | 4.10.14-exercises.md | 6 | 130 | 140 |
| 15 | Interview (10) and quiz (9) | 4.10.15-interview-quiz.md | 7, 8 | 280 | 302 |
| 16 | Summary, cheat sheet, answer key | 4.10.16-summary-answer-key.md | 9, 10 | 1,400 | 1,512 |

Total **5,990** prose words (headings count), 410 under the Part plan's 6,400 and **1,010 under
the 7,000 cap on purpose**. The history says why: 4.8 planned 5,970 and ended at 6,974; 4.9 planned
6,030 and its answer key planned at 1,050 **ran 1,494** (the ten interview notes alone were 1,011
words; the 4.9.16 ceiling was raised to about 1,800), the chapter ended at 6,281 before review and
**6,993 after** the review fixes. The plan therefore (a) **plans the key at 1,400 prose words, not
1,050**, (b) plans the core sections lean (average 340), and (c) asks for a chapter that lands near
6,000 **before review** and **at or below 6,950 after it**. If the key's prose would pass **1,600**,
the writer reports before writing more. Section ceilings are +8% of the target (sum 6,468);
**writers land on target, not on ceiling**. Shape as 4.1 to 4.9: nine core sections (2 to 10), two
labs, clinic, exercises, one questions file, one answers file.

**Deviation 1**: nine core sections cover the Part plan's single row (profiling 2, GC and memory 2,
heap snapshots 2, leaks 2, the decision 1). **The decision section is its own** (4.10.10: the
chapter's judgement, the brief's "one comparison"): **one table of symptom, first tool, cost and
"safe on a live node?", and a short rule list; not a survey.** **If the chapter lands over 6,800
after the writers return**, trim in this order: 4.10.9's bigger-heap run (keep the sentence),
4.10.5's `diagnostics_channel` paragraph (keep one sentence and the file), 4.10.3's
`GCProfiler` sentence, 4.10.4's `inspector` `Session` run (keep the docs sentence and the
Stability 1 callout), 4.10.10's `--inspect` run. No core section may be merged away: each
teaches one idea. **All sixteen sections are generated** from committed templates as 4.9 did: the
writer of 4.10.1 copies `examples/4.9/build-section.mjs`, `build-key.mjs`, `check-blocks.mjs` and
`samples.mjs` into `examples/4.10/` (changing the chapter number and the names list), puts
templates in `examples/4.10/templates/` (`key-template.md` for 4.10.16) and every generated file
starts with `[//]: # (Generated by ...; edit it.)`; `--check` compares. **Quote templates, never the
generated 4.9.15 or 4.9.16** (4.7 review F-11), and **use `samples.mjs` for every range that
varies** (4.9 review F-5: ranges in prose and the cheat sheet are computed from the saved sample
files, one source of truth).

### Section detail

Each core section follows the nine teaching steps of course/style-guide.md section 2; a step that
does not apply gets one sentence. Examples live in `examples/4.10/` (small, runnable with `node
file.mts` from the repository root, type-checked by `npm run typecheck:examples` after the writer
of 4.10.1 checks that `**/*.mts` covers the folder as 4.8 and 4.9 found, **no import of
`acme-orders`**; a cut copy such as `examples/4.10/request-context.mts` stands in where a section
needs the context), each with a saved `*-output.txt` (and `-output-run1.txt` where a number
varies), a pasted `text` block equal to the saved file line for line, `check-blocks.mjs` mapping
every block to a file, and one `probe-*.sh` per section that runs its examples twice. **The 4.6.3,
4.7, 4.8 and 4.9 lessons: every prose pointer to a printed command or output is followed by its
block.** Every example that opens a server uses port 0, closes everything (and kills every
child) in `finally`, writes artifacts only into `mktemp -d` and removes them, and runs under
`timeout`; **no example may hang, leave a child alive or leave a file behind** (the probe ends
with `pgrep -f examples/4.10` printing nothing and `ls` of its temp folder printing "removed",
both saved). **A snapshot that is larger than 150 MiB is a stop condition**: examples keep heaps
at or below 100 MiB.

1. Why this matters, objectives, prerequisites (150). Scenario: after 4.9 the Acme Orders server
   runs as four workers. After a week one worker is killed by the operating system, the others
   answer slowly, and the 3 a.m. alert says only "memory". Eight questions, each run later: what
   do `rss`, `heapUsed` and `external` mean and what does an out-of-memory crash print (4.10.2);
   what does the collector cost and how do you see it (4.10.3); where does CPU time go (4.10.4,
   4.10.5); how do you take a heap snapshot without taking the service down, and what does it
   cost (4.10.6); what do you read in one (4.10.7); which defects leak and what fixes each
   (4.10.8, 4.10.9); and which tool you may run on a live node (4.10.10). Six objectives (read
   the memory numbers and the OOM text; read a GC trace line; build a profile and find the
   self-time and total-time culprit by script; take three snapshots and name the growing
   constructor; fix six leak shapes and prove each with a test that fails on the leak; choose a
   diagnostic by its cost and run it safely). `::: version` box: Node.js 26.14.0 (the
   `latest-v26.x` docs read 2026-12-23; 26.15.1 not run), TypeScript 6.0.3, `@types/node` 26.6.6,
   tsx 4.23.15 (`npm test` only), Linux x86_64, root, **4 CPUs**, **no browser and no DevTools
   session**; **"`v8.startCpuProfile` is v25.0.0 and v24.12.0; `node:inspector/promises` is
   Stability 1; `v8.startHeapProfile` and `v8.setHeapProfileNearHeapLimit` are Stability 1
   (named, not run); `--heapsnapshot-near-heap-limit` and `v8.setHeapSnapshotNearHeapLimit` are
   stable; `v8.queryObjects` is documented as stable since v25.4.0 and v24.13.1 but still prints
   an `ExperimentalWarning` on 26.14.0; `--report-exclude-env` is v23.3.0; the heap snapshot
   schema is undocumented and may change between V8 versions"**. The 4.10.1 writer adds a
   "Runtime facts checked locally (Chapter 4.10, 2026-12-23, Node.js 26.14.0)" block to
   `course/versions.md`. No terms; no run output.

2. The memory of a process: RSS, heap, external and the limit (340). Motivation: "memory" in an
   alert is four numbers that move for different reasons, and a heap snapshot sees only one of
   them. Intuition: **a warehouse: the shelves (the V8 heap), the loading dock for big crates
   (`external`, `arrayBuffers`) and the whole building's floor space the landlord bills (RSS)**.
   Defines **`process.memoryUsage()` fields** (`rss`, `heapTotal`, `heapUsed`, `external`,
   `arrayBuffers`; docs; **RSS is already a glossary row 4.2.4: cross-referenced**),
   **`v8.getHeapStatistics()`** (`used_heap_size`, `total_heap_size`, **`heap_size_limit`**,
   `external_memory`, `number_of_detached_contexts`: named; the 13 spaces named only), and
   **heap limit and out-of-memory** (`--max-old-space-size` in MiB; V8 spends more time collecting
   as usage approaches it: docs; **what the flag means in a container is Chapter 4.11**). Runs
   (facts 1 and 2): `examples/4.10/memory-fields.mts` (an array of strings against a
   `Buffer.alloc(50 MiB)`: which field moved; `memoryUsage()` against `memoryUsage.rss()`: docs
   say the second is faster, **not timed here**); `examples/4.10/heap-limit.mts` (`heap_size_limit`
   for four flag values, **printed beside the flag**: the plus-96 observation, *sample*);
   `examples/4.10/oom.mts` (child with `--max-old-space-size=48`: **the whole OOM text, every
   line explained: `Last few GCs`, the two `Mark-Compact` lines where before equals after,
   `Ineffective mark-compacts near heap limit`, exit 134**; addresses replaced). What-ifs: the
   same loop with a limit of 96 (it lasts longer and ends the same way: **4.10.9's run, pointed
   to**); a worker with `resourceLimits` (4.2.8 owns: one sentence); `process.constrainedMemory()`
   and `availableMemory()` (docs: named, one printed line). Common mistake: reading `rss`
   as "the heap"; alerting on `rss` alone; trusting `heapTotal` as use. Trade-off: **`rss`
   catches everything and explains nothing, `heapUsed` explains JavaScript only, `external` and
   `arrayBuffers` hide where Buffers live (4.3)**. Performance: `memoryUsage()` walks pages (docs
   quote): a sampler calls `rss()` plus `getHeapStatistics()`. Security: none new. Testing: assert
   which field moved, never a number. Terms: `process.memoryUsage()` fields,
   `v8.getHeapStatistics()`, `heap limit and out-of-memory (--max-old-space-size)`.

3. The garbage collector as seen from outside (340). Motivation: the collector is the largest
   cost you cannot call by name; a process that "leaks" and a process that "allocates a lot" look
   alike until you watch what survives a collection. Intuition: **a janitor on two rounds: a
   quick sweep of the lobby every few minutes (scavenge) and a full building clean-out when the
   storeroom is nearly full (mark-compact); what is still in the building afterwards is what you
   actually own (the floor)**. Defines **`--trace-gc`** (a V8 option that prints one line per
   collection; **line anatomy printed**), **scavenge and mark-compact (trace kinds)** (the young
   generation's frequent collection and the full one: **1.9.2 owns generations: cross-referenced,
   one sentence**; the name `Mark-Compact` here, `Mark-sweep` in the guide: callout), **heap
   floor** (the used size right after a full collection: it is flat for a healthy process and
   rises for a leak), **`GC performance entry ('gc')`** (a `PerformanceObserver` over `{
   entryTypes: ['gc'] }`: `detail.kind` and `detail.flags`, `duration`; the kind constants in
   `perf_hooks.constants`). Runs (fact 3): `examples/4.10/trace-gc.mts` (a short allocation loop
   under `--trace-gc`, **run once as a probe whose lines are normalised**: pid, address and
   times replaced; the first four lines and one `Mark-Compact` line printed **with each field
   named**); `examples/4.10/gc-observer.mts` (counts per kind and total ms, **sample-labelled**:
   400,000 short-lived objects); `examples/4.10/gc-floor.mts` (the **floor** of a leaky and of a
   fixed loop after a forced full GC at ten checkpoints: **the leaky floor rises, the fixed one
   does not; printed as two columns**; `v8.queryObjects` or `--expose-gc` as the forcing tool: 1.9.2
   and 1.9.3 own both). What-ifs: `v8.GCProfiler` returns the same facts as an object with
   `beforeGC` and `afterGC` heap statistics (docs; **one run, keys printed**); `v8.setFlagsFromString
   ('--trace-gc')` at run time (docs example; **named, not run**); a GC pause inside a request
   (the loop is stopped: **4.1.8's delay histogram is where it shows; cross-reference**).
   Common mistake: counting scavenges as a problem (a high allocation rate is normal); reading
   `heapUsed` between collections as the leak (it saw-tooths; **only the floor is evidence**);
   forgetting that `--trace-gc` goes to stdout and mixes with your output. Trade-off:
   `--trace-gc` (free to add, noisy, text) against `PerformanceObserver` (structured, in
   process, costs the observer) against `GCProfiler` (a window, more data). Performance: **the
   cost of observing is not measured**. Security: a trace holds no data. Testing: assert that the
   floor after N requests is within a bound **through `queryObjects` counts, not `heapUsed`** (4.10.8).
   Terms: `--trace-gc`, `scavenge and mark-compact (trace)`, `heap floor`, `GC performance entry
   ('gc')`.

4. CPU profiles: capture, then read (380). Motivation: 4.1.8 said the loop is busy and 4.1.9
   named `fib`; a real handler has a call tree, and "where is the time" has two honest answers
   (in this function, or under it). Intuition: **a time sheet again, but now with a manager's view
   and a worker's view: the manager's hours include the team's (total), the worker's are their own
   (self)**. Defines **CPU profile (`.cpuprofile`)** (a tree of call frames plus a list of
   samples and the gaps between them), **sampling profiler** (V8 stops the program about once per
   interval and records the stack: **4.1.9 gave the 1,000 microsecond default**; samples, not exact
   times), **self time and total time** (time in the function's own code against time in it and
   everything it called), **flame graph** (a picture of the call tree: one box per frame, width
   proportional to total time, callee above caller; **text form: folded stacks**,
   `main;handle;checksum 1317`, which `flamegraph` tools read: **named, not run**), **`--cpu-prof`**
   (4.1.9 ran it; here the **flag family**: `--cpu-prof-dir`, `--cpu-prof-name`,
   `--cpu-prof-interval`, stable since v22.4.0 and v20.16.0) and **`node:inspector` `Session`**
   (an in-process client of V8's debugger protocol: `post('Profiler.start')`, `post('Profiler.stop')`
   returns `{ profile }`; **the Promises API is Stability 1**, callout). Teaching order: three
   ways to capture, **one example each** (`--cpu-prof` of a script; `v8.startCpuProfile()` whose
   `stop()` returns a **string** (fact 4: print the docs example and the run); `Session`); **then the file** (keys, one node, one sample); **then the
   reader** `examples/4.10/cpu-self-total.mts` (the lab's `cpu-summary.mts` logic cut down:
   self from `timeDeltas`, total through the tree, one table sorted by self; **`main`, `handle`,
   `parseLine`, `checksum` of fact 4 printed**; **`handle` missing because inlined: observed**);
   **then folded stacks** (`examples/4.10/cpu-folded.mts`: five lines; "a flame graph is these
   lines drawn: **not run**: DevTools and `flamegraph` are not available here"); **then the
   pseudo-frames** (`(garbage collector)`, `(idle)`, `(program)`: fact 4's `k2` run: **GC time is
   in the profile**). What-ifs: a 1 ms against a 10 ms interval (`--cpu-prof-interval`: **one
   run, the file's sample counts printed**); profiling a handler that mostly waits (`(idle)`
   dominates: it is not CPU time); a short run (4.1.9's start-up frames). Common mistake:
   sorting by total and blaming `main`; profiling a run whose samples come from start-up
   (4.1.9); reading `hitCount` instead of time (**an unevenly spaced sample is the reason
   `timeDeltas` exists**: say it as the docs-backed fact only if the writer finds the sentence,
   else "this script weights by the gaps"). Trade-off: `--cpu-prof` (whole run, needs a restart,
   writes at exit) against `Session` or `startCpuProfile` (a window of a running process, **no
   restart**) against DevTools (not run). Performance: **the overhead of sampling is not
   measured**. Security: a profile holds function names and file paths (4.1.9's caution); **no
   data values**. Testing: the reader is a pure function over a JSON object: **Lab B tests it on
   a hand-made profile**. Terms: `CPU profile (.cpuprofile)`, `sampling profiler`, `self time and
   total time`, `flame graph`, `--cpu-prof`, `node:inspector Session`.

5. Timing a hot path: marks, `timerify` and a channel (300). Motivation: a profile is a heavy
   whole-process tool; often you already know the suspect function and need its latency
   distribution in production, per call. Intuition: **a stopwatch on one door instead of a camera
   in the whole building**. Defines **`performance.mark`, `measure` and `timerify`** (a mark is
   a named instant on the global performance timeline; a measure is the span between two marks;
   `timerify(fn, { histogram })` wraps `fn` and records each call's duration; **1.9.6 owns
   `performance.now()`: cross-referenced**) and **`PerformanceObserver`** (a callback for new
   timeline entries by type). Runs: `examples/4.10/timerify.mts` (fact 5: 200 calls into a
   histogram: count, p50, p99 in **nanoseconds, said**; an `async` function timed to
   settlement: observed); `examples/4.10/marks-buffer.mts` (**the trap: 20,000 loops of two marks
   and a measure leave 40,000 and 20,000 entries; `clearMarks()` empties; an observer does not
   drain the buffer**: docs quote); `examples/4.10/channel-timing.mts` (a plain `http` server on
   port 0 and a `diagnostics_channel.subscribe` pair on `http.server.request.start` and
   `response.finish` that measures each request **without editing the server**: the start time
   kept in a `WeakMap` keyed by the request object (**a legitimate use of a weak map: 4.10.9**);
   four requests, durations **not printed** (printed: count and that every duration is
   non-negative); **payload fields read from the docs page by the writer**). What-ifs: the
   observer's `buffered` option (docs; named); `monitorEventLoopDelay` for the loop as a whole
   (**4.1.8, one sentence**); the 1,000,001-entry warning (fact 5 lead: run or "not run").
   Common mistake: **a mark and a measure per request, never cleared** (the clinic's second
   case); timing with `Date.now()` (1.9.6); reading `timerify` of an async function as CPU time
   (it includes the wait). Trade-off: marks and `timerify` (per-call, cheap, you must know where)
   against a profile (finds where, heavier). Performance: **buffered entries cost memory per entry;
   the `'http'` entry type's docs warning is quoted**. Security: a channel subscriber sees the
   `request` and `response` objects: **it must not log them** (4.8.7). Testing: assert counts
   and non-negative durations, never a duration. Terms: `performance.mark / measure /
   timerify`, `PerformanceObserver`; **`diagnostics_channel` is the 4.6.9 row**.

6. Heap snapshots: capture and what it costs (360). Motivation: a flat floor says "no leak" and a
   rising floor says "something is kept"; only a snapshot says **what**. Intuition: **an
   inventory taken by stopping the whole warehouse for the day and writing down every crate and
   who holds it**. Defines **heap snapshot** (a JSON file V8 writes of every live object in one
   isolate and the references between them; "undocumented and specific to the V8 engine": docs),
   **snapshot triggers** (`v8.writeHeapSnapshot([file])`, `--heapsnapshot-signal=SIGUSR2`,
   `v8.getHeapSnapshot()` a `Readable`, inspector `HeapProfiler.takeHeapSnapshot`: the guide lists the
   first three; **one row**), **`--heapsnapshot-near-heap-limit`** (writes snapshots as the heap
   nears the limit: up to `max_count`; **the last chance before an OOM**) and **`--heap-prof`**
   (a *sampling* profile of where memory is allocated, `.heapprofile`: facts 14; **not a snapshot**).
   Runs: `examples/4.10/snapshot-write.mts` (fact 6: a process with 5,000 objects writes a file:
   **size, top-level keys, the node and edge field names, node count**; **the file is one JSON
   document, read back by `JSON.parse`**; deleted in `finally`); `examples/4.10/snapshot-cost.sh`
   (fact 8: the 60 MiB process, `--heapsnapshot-signal`, the **timer gap, file size, `VmRSS`
   before and `VmHWM` after**, run twice, **sample-labelled**; the docs' "twice the size of the
   heap" and "blocks the event loop" quoted **beside the run, not instead of it**); `examples/4.10/
   near-limit.sh` (`--heapsnapshot-near-heap-limit=1` with a 48 MiB limit: one snapshot, then
   exit 134: fact 8); `examples/4.10/heap-prof.mts` (facts 14: the two keys and the top node, said
   to be allocation sites, **a sampling profile**). What-ifs: the same signal sent to a **worker
   pid** of a cluster (fact 8: one file, that worker's pid; **the primary is not the worker**:
   cross-reference 4.9.7); a snapshot from a worker thread (docs: sees only its own isolate:
   **named, not run**); `exposeInternals` and `exposeNumericValues` (docs: named); the two file
   name patterns (fact 8: **print both**). Common mistake: taking a snapshot on a node that serves
   traffic (**the loop was stopped about two seconds in the run and the RSS rose 2.9 times**: the
   clinic's third case); taking one and not the second (**one snapshot cannot show growth**: 4.10.7);
   leaving files in the working directory. Trade-off: snapshot (what, expensive, blocks) against
   `--heap-prof` (where allocated, cheaper, no per-object detail) against the sampler of Lab A
   (that, cheap). Performance: **the measured cost above**. Security: **a snapshot holds your
   program's data, strings included (fact 9: the fake token was in the file)**; the file is mode
   0600 here (observed); treat it as a secret and delete it; Part 08 owns secrets handling (one
   sentence). Testing: **a snapshot test writes to a temp folder, asserts a parseable file with
   the expected keys and removes it** (Lab A). Terms: `heap snapshot`, `v8.writeHeapSnapshot /
   --heapsnapshot-signal` (one row: the triggers), `--heapsnapshot-near-heap-limit`, `--heap-prof`.

7. Reading a heap snapshot: sizes, retainers, three snapshots (380). Motivation: a 100 MB JSON
   file is unreadable by eye and without a tool you will blame the wrong constructor. Intuition:
   **a family tree of ownership: who holds a crate, who holds the holder, and if you threw this
   one away what else would you free**. Defines **shallow size and retained size** (shallow: the
   bytes of the object itself; retained: the bytes that would be freed if the object were
   deleted, i.e. its own plus everything only it keeps alive), **dominator** (object A dominates B
   if every path from the roots to B goes through A: the retained size of A is the sum over the
   objects it dominates), **retainer** (an object that holds a reference to another: "who keeps
   this alive" is the chain of retainers back to a root; **1.9.2 owns roots and reachability**),
   **three-snapshot technique** (take three snapshots under a steady load; **objects present in
   all three whose count grows between each pair are the leak**; the first snapshot warms caches,
   so one pair can mislead) and **detached object** (a DOM notion; **in a Node.js snapshot the
   `detachedness` field was 0 for all nodes: fact 6; named so that a reader of DevTools'
   "Detached" filter is not misled**). Teaching order: the file (fact 6: flat `nodes` array,
   stride from `node_fields`, `edges` with `to_node` as an offset into `nodes`, `strings`); the
   **reader** (printed from the lab's `heap-summary.mts` **in a cut form** `examples/4.10/
   snapshot-summary.mts`: weak and shortcut edges dropped, the dominator pass named after its
   authors in one sentence, groups by constructor: **a table of count, shallow and retained**
   for the 5,000-object process; **299 ms and 119,341 nodes, sample**); **three snapshots**
   (`examples/4.10/snapshot-three.mts`: 1,000 more `LeakedOrder` per step, the diff prints
   `LeakedOrder 1000 -> 2000 -> 3000` and **no row for the 1,000 garbage objects per step**:
   live only, an inference stated as such); **a retainer path** (`examples/4.10/snapshot-path.mts`:
   the shortest path from the root to one `LeakedOrder`, printed as `Map (cache) -> table ->
   LeakedOrder`; **the path is the answer to "who holds it"**; **BFS over the same edges, a few
   lines**). **"What DevTools shows (Summary, Comparison, Containment): the same numbers, not
   run"**. What-ifs: a leak made of **strings** (the constructor table shows `(string)`; the
   retainer path names the holder: **one run**); `weak` edges counted or not (**the one-line
   change in the reader and its effect: run**); a snapshot taken without the second warm-up
   (the first pair misleads: **run, 4.10.12's demo uses three**). Common mistake: sorting by
   shallow size (`(string)` and `Object` always win) and ignoring **retained** size and count
   growth; comparing two snapshots taken in different phases; **forgetting the snapshot's own
   cost** (4.10.6). Trade-off: a script (portable, you own the rules, **its numbers need not equal
   DevTools'**) against DevTools (interactive, **not run**). Performance: parsing a 100 MB file
   needs memory and seconds: **read it on a different machine, never in the process you
   diagnose** (a sentence; the 299 ms is for a small file). Security: a snapshot is data
   (4.10.6): **the summariser prints constructor names and counts, never string contents** (a
   Lab B test). Testing: **pin the rules on a hand-built graph** (Lab B: a diamond whose shared
   child is dominated by the root only). Terms: `shallow size and retained size`, `dominator`,
   `retainer`, `three-snapshot technique`, `detached object`.

8. Six leak shapes, measured and fixed (400). Motivation: leaks in a server are a handful of
   shapes repeated; knowing the shape names the fix before the tool finishes. Intuition: **six
   ways a coat check loses coats: never throwing tickets away (cache), a hook for every coat that
   is never emptied (listener), a bell that rings for ever (timer), a note left at the door for
   the whole street (abort listener), a staff badge copied with the coat (context), a ledger that
   only grows (array)**. No new term besides the shapes (1.9.3 owns **memory leak** and four
   chains: **cross-referenced**; 4.6.4 owns the listener warning; 4.6.7 owns `AsyncLocalStorage`;
   1.7.5 owns `AbortSignal`); the section **defines "live count"** as the number
   `v8.queryObjects(Class, { format: "count" })` returns after a full collection (**1.9.3's row**).
   Teaching order: **the harness** (printed: `examples/4.10/leak-harness.mts`: 2,000 simulated
   requests each making one 1 KB `Tracked` object, a `shape` and a `variant` argument, prints
   `shape variant live listeners heapUsed`; **runs once per shape and variant**), then **one
   paragraph and a few lines per shape**: (1) **unbounded cache** (`Map` keyed by id: leaky 2,000,
   bounded 10; the fix is a size bound: `LruCache` is 1.9.3's: **not exported from the core, so
   the fixture holds a 12-line bounded map**; the section names that it is a design decision
   whether to evict); (2) **listener on a shared emitter** (2,000 listeners and the
   `MaxListenersExceededWarning`; fix: `off` with the same function or `once`; **the warning
   fires at 11 and is the clue 4.6.4 taught**); (3) **timer capture** (`setInterval` per
   request keeps its closure: `clearInterval`, `unref` is not a fix: **a leaked timer that is
   `unref`'d still holds what it captured: run**); (4) **abort listener on a shared signal plus
   a promise that only that signal settles** (fact 10 d and e: 2,000 listeners **and no warning
   from `AbortSignal`**, while a plain `EventTarget` warns; **the leak is the listener, and it
   holds memory only if it captures something**; fix: remove in `finally`); (5) **context
   retention** (a timer or **bound** listener created inside `als.run` keeps the whole store alive
   though the callback never mentions it: fact 10 b; **keep stores small: ids, not bodies**; an
   unbound listener does not: both printed); (6) **a growing array** (a "recent requests"
   list: ring buffer of 10). **One table printed from the runs**: shape, leaky live, fixed live,
   the clue (`warning`, `listeners`, `active resources`, none). Clues: `getEventListeners` and the
   warning (4.6.4), `process.getActiveResourcesInfo()` (4.5.3 named it: **one printed line with
   five `Timeout`s**), a rising floor (4.10.3), a growing constructor (4.10.7). What-ifs: 20,000
   requests instead of 2,000 (linear: **one run**); the fix applied to only one of two
   registrations. Common mistake: **`bus.off("tick", original)` after `bindContext(original)`**
   (fact 10 a: a new function; nothing removed: **the clinic's first case**); fixing the symptom
   (`setMaxListeners(0)`). Trade-off: a bound with eviction (loses entries, a policy) against
   a store (Part 06). Performance: none claimed. Security: **an unbounded structure keyed by input
   is a denial of service** (1.9.3's claim; one sentence). Testing: **a leak test counts live
   objects with `queryObjects` before and after N calls and asserts a bound; the same test passes
   the fixed variant and fails the leaky one** (Lab B; **it never reads `heapUsed`**).

9. What is not a fix: `WeakRef`, finalizers and a bigger heap (260). Motivation: three plausible
   fixes appear in every incident thread; two of them move the leak and one delays it. Intuition:
   **a coat check that throws coats away "when the room is needed" (weak), a bigger room (heap
   limit), and a clerk who promises to phone you when a coat is gone (finalizer)**. No new terms
   (**`WeakRef`, `WeakMap`, `FinalizationRegistry` are 1.9.4 rows: cross-referenced**).
   Runs: `examples/4.10/weak-cache.mts` (fact 11: a `Map` of `WeakRef`s plus a registry: **after a
   full GC `Tracked` 1, map 2,000, cells 2,000, finalizer calls 0; 50 ms later map 1: the
   table of three time points**, *sample*); `examples/4.10/weakmap-ok.mts` (a `WeakMap` keyed by
   the request object: **the right use: a value whose life should equal its key's; run**);
   `examples/4.10/bigger-heap.sh` (the leaky `Map` loop under two limits: **count reached before
   the abort and exit 134 both times: a bigger heap postponed it**, *sample*; the flag's meaning
   is Chapter 4.11). Docs quoted (1.9.4 owns): finalizers are not guaranteed to run. What-ifs:
   `WeakRef` to **a value that something else also holds** (the entry survives: **named**); a
   registry callback that throws (**not run**). Common mistake: "I used a `WeakMap`, so it cannot
   leak" (it keys by object identity only and **the value may reference the key**: 1.9.4 owns
   the ephemeron note; **not re-run**). Trade-off: a weak cache (entries vanish at the
   collector's whim: **the hit rate is not yours to choose**) against a bounded cache (a policy you
   can test). Performance: none. Security: none. Testing: a test for a weak cache is a test for
   the collector's timing: **don't**. Terms: none.

10. Diagnosing a live process safely: the decision (370). Motivation: every diagnostic is a load
    on a node that is already sick, and the wrong one takes it down: a snapshot **stops the loop
    for seconds and triples memory**. Intuition: **a doctor choosing tests for an unstable
    patient: the cheap blood draw first, the scan that needs sedation last and only after
    moving the patient to a bed (out of rotation)**. Defines **diagnostic report** (a JSON file
    the runtime writes on demand or on a trigger (`process.report.writeReport()`, `--report-on-signal`,
    `--report-on-fatalerror`, `--report-uncaught-exception`): JavaScript and native stack, V8 heap
    figures, the `libuv` handles, resource usage and **the environment variables**; Stability 2:
    fact 12) and **`--inspect` (inspector port)** (the V8 debugger over a socket: **an
    unauthenticated remote control of the process**; binds `127.0.0.1` by default, a signal
    (`SIGUSR1`) starts it without a flag: fact 13; `--disable-sigusr1`). **The decision table**
    (printed, from the runs; **one table**): rows = symptom (loop slow; memory rising; killed by
    out-of-memory; hangs; one worker odd), columns = first cheap tool (loop delay 4.1.8, `/debug/
    memory` of Lab A, near-limit snapshot, report on signal, signal the worker's pid), the
    expensive tool that follows (profile, three snapshots), **cost** and **safe on a live node?**.
    **Rules** (a short paragraph each): (1) **take the node out of rotation first** (drain: the
    mechanism is Chapter 4.11's readiness and a load balancer's: 9.3; a sentence); (2) **guard
    the trigger: size and rate limit and a token** (Lab A); (3) **an artifact is data: restrict
    the folder, restrict the report (`--report-exclude-env`: fact 9), delete after** (Part 08, one
    sentence); (4) **never expose `--inspect` beyond localhost; disable `SIGUSR1` where a stray
    signal must not open a debugger**; (5) **in a cluster signal one worker pid, not the shared
    port** (fact 8: the flag is inherited; 4.9.7: a connection reaches an arbitrary worker);
    (6) **the cost of a tool is not measured unless this chapter measured it** (snapshot: yes;
    profile overhead and report time: no). Runs: `examples/4.10/report.mts` (fact 12: keys of a
    report, the `libuv` handle types and `getActiveResourcesInfo` of the same process; **no env
    printed**: the count only); `examples/4.10/report-env.sh` (fact 9: the fake token **present
    without** and **absent with** `--report-exclude-env`: two lines); `examples/4.10/report-
    signal.sh` (`--report-on-signal` and `kill -USR2`: file appears; `--report-on-fatalerror` on
    the OOM loop: report with the heap limit: fact 12); `examples/4.10/inspect-url.sh` (fact 13:
    the listener line, `/json/list` answers, `SIGUSR1` starts it; **what a debugger could then do
    is not run**). What-ifs: `--report-on-process-timeout` (v26.11.0, Stability 1.1: **named, not
    run**); `--heapsnapshot-signal` and `--report-signal` on the same signal (**not run**).
    Common mistake: **a health-check-triggered snapshot** (the probe times out because the loop is
    stopped; the orchestrator kills the node: Chapter 4.11); leaving `--inspect=0.0.0.0` on in
    a container. Trade-off: this section **is** the trade-off. Security: this section is the
    security of the chapter. Testing: **n/a** (the table is a reading aid; the guards are tested in
    Lab A).

11. Guided lab A: a guarded diagnostics endpoint (330). Prints the lab files in full with a
    `// file:` line each: `server/src/diag/diag-config.mts` (`loadDiagConfig(env)`: a **second
    schema**, same pattern as `config.mts` and the same `ConfigError`: `DIAG_ENABLED` (`true` or
    `false`, default **false**), `DIAG_PORT` (1 to 65,535, default **3672**), `DIAG_TOKEN` (**20
    characters or more; required only when enabled**; the error names `DIAG_TOKEN`, never the
    value), `SNAPSHOT_DIR` (default under `os.tmpdir()`), `SNAPSHOT_MAX_FILES` (1 to 20, default 3),
    `SNAPSHOT_MIN_INTERVAL_MS` (default 600,000), `SNAPSHOT_MAX_HEAP_MB` (default 512: **refuse a
    snapshot when `heapUsed` is above it: the capture needs about twice the heap**); **`configSchema`
    is not edited: deviation 4**), `server/src/diag/memory-sampler.mts` (`createMemorySampler({
    intervalMs, capacity, read, setTimer })`: a **ring** of samples `{ at, rss, heapUsed,
    heapTotal, external, arrayBuffers }` from `process.memoryUsage.rss()` and `v8.getHeapStatistics()`
    (docs: `memoryUsage()` walks pages), timer **`unref`'d**, `stop()`; and the pure functions
    `growth(samples)` (bytes per minute by least squares) and **`floorRising(samples, windows)`**
    (the minimum of each window rises: **the sawtooth-safe verdict of 4.10.3**)),
    `server/src/diag/snapshot-trigger.mts` (`createSnapshotTrigger({ dir, maxFiles, minIntervalMs,
    maxHeapBytes, now, write, heapUsed })`: `trigger()` returns `{ ok: true, file }` or
    `{ ok: false, reason: "too-soon" | "heap-too-large" }`, **writes a fixed name pattern that holds
    no caller input**, creates the directory with mode 0700, **keeps only the newest
    `maxFiles`**), `server/src/diag/diag-server.mts` (`createDiagServer({ token, sampler, trigger,
    loop, logger })`: a **separate `http.Server`** on `127.0.0.1` through the existing `listen`:
    `GET /debug/memory` (latest sample, `v8.getHeapStatistics()` subset, `growth`, `floorRising`),
    `GET /debug/loop` (**the `LoopProbe` of 4.1.11: its `report()`**), `POST /debug/heapsnapshot`
    (202 is wrong: the write is synchronous, so **201 with the file name, 429 `too-soon`, 503
    `heap-too-large`**); every route needs `Authorization: Bearer <token>`, compared **in constant
    time** (`crypto.timingSafeEqual` over equal-length digests: **a one-sentence forward reference
    to Part 08; the book does not teach `node:crypto`**), a missing or wrong token is 401 with
    `www-authenticate`, **one log line per call with the request id and never the token** (the
    logger's key-name redaction **and a test that checks the line text**), `server/bin/serve-diag.mts`
    (`loadDiagConfig` first (exit 2 on `ConfigError`, **names only**), then `startWorker(process.env)`
    of 4.9 for the order server, then the endpoint **only if `DIAG_ENABLED`**; **no edit of
    `serve.mts`**) and the tests: `diag-config.test.mts` (4), `memory-sampler.test.mts` (4),
    `snapshot-trigger.test.mts` (4), `diag-server.test.mts` (4), `serve-diag.test.mts` (1: a bad
    `DIAG_TOKEN` exits 2 and names only the variable, **no `listen`**, as `serve.test.mts` and
    `serve-cluster.test.mts`). Steps: config and its four tests (defaults off and token not
    required; enabled needs a long token and the error names the variable only; numeric bounds
    name the variable; **the description of the config hides the token**); the sampler (ring
    capacity; `growth` of fixed arrays; **`floorRising` true for a sawtooth with a rising floor and
    false for a flat sawtooth**; `stop()` leaves no active resource: `process.getActiveResourcesInfo()`
    before and after); the trigger (a fake clock gives `too-soon` then ok after the interval; a
    large `heapUsed` is refused **without calling `write`**; rotation keeps `maxFiles` and names
    match the pattern; **one real `v8.writeHeapSnapshot` into a temp folder: a parseable file,
    mode 0600 and directory 0700 where the platform has modes**); the server (401 without or with a
    wrong token and the log line has no token; `GET /debug/memory` JSON has the sampler fields;
    `POST` is 201 and the second is 429; unknown path 404, wrong method 405). Checkpoint: `npm
    test` **493** (476 + 17); `node --test server/test/` **187**; `npm run typecheck` 0. A **mutant
    run** (as 4.9: `examples/4.10/probe-lab-a-mutants.sh`, **about 14 mutants** run twice in a
    scratch copy: token compared with `startsWith`; the 401 branch removed; the rate limit
    removed; the heap guard removed; rotation removed; the file name from a request parameter;
    the token written to the log; `DIAG_ENABLED` default true; bind `0.0.0.0` instead of
    `127.0.0.1` (**needs a test that reads `address()`**); sampler capacity off by one; `floorRising`
    sign flipped; timer not `unref`'d; `growth` per second instead of per minute; directory mode
    0755) with **every survivor disclosed** (4.9 left 22 and 41: **plan on 2 to 6 per lab and list
    each with a true reason**). Honest notes: **the endpoint is per process**: in a cluster every
    worker would bind the same port and a request reaches an arbitrary worker (4.9.7), so
    `serve-diag.mts` runs **one** process and the cluster uses the signal (4.10.10); **the
    snapshot blocks the order server too** (one loop); no TLS, no rotation of the token, no
    metrics format (9.7); **the token comparison and the bind address are the security of
    the endpoint and the tests pin both**; no shutdown handling (Chapter 4.11). **The lab edits no
    earlier file** except one README line (below).

12. Guided lab B: the summariser, a leaky fixture and a leak hunt (350). Creates
    `server/src/diag/heap-summary.mts` (`parseSnapshot(json)` **checks the field layout and
    throws a named error for an unknown one**; `summariseSnapshot(snapshot)` returns rows `{
    name, count, shallow, retained }` (weak and shortcut edges dropped, dominators by the
    iterative algorithm; **constructor names and counts only, never string contents**);
    `diffSnapshots([a, b, c])` returns the names whose count **grew in both steps**, with the three
    counts; `readSnapshot(path)` is the only function that touches the file system),
    `server/src/diag/cpu-summary.mts` (`summariseProfile(profile)` rows `{ name, self, total }`
    time-weighted by `timeDeltas`; `foldedStacks(profile)`), `server/bin/diag-summary.mts` (`heap
    FILE`, `diff A B C`, `cpu FILE`, `folded FILE` with `--top N`; **exit 2 and a usage line on bad
    arguments**; it runs in **another process than the one being diagnosed**), `server/test/
    fixtures/leaky-handlers.mts` (the six shapes of 4.10.8 as `handle(shape, variant, i)` over a
    `QuoteRecord` class, **inside `withContext` of the real request context** and a shared emitter,
    signal and bounded map; **variant `fixed` carries the fix**; the context shape uses its own
    `AsyncLocalStorage` whose store holds the record, so that the retention is measurable: said),
    `server/test/fixtures/leaky-server.mts` (the demo's process: a plain `http` server with `GET
    /leak/<shape>` that calls `handle`, the Lab A endpoint attached, **only used by the demo**),
    tests `heap-summary.test.mts` (6), `cpu-summary.test.mts` (3), `diag-summary-cli.test.mts` (1),
    `leaky-handlers.test.mts` (6). Tests: heap (a hand-built graph's counts and shallow sizes;
    **the diamond: a shared child's retained size belongs to the root only**; weak edges ignored;
    the diff of three lists only a constructor that grew twice; **a real snapshot of this process
    with 300 live `QuoteRecord`s lists at least 300**, in a temp folder; an unknown layout is
    rejected); cpu (a parent whose child holds the time: self and total; **time weighting by
    `timeDeltas`**; folded stacks; the same function under two parents summed); CLI (exit 0 and a
    table for a tiny file, exit 2 and usage without arguments, **two assertions in one test**);
    **leak (six tests, one per shape: N = 200 calls, the leaky variant's live count equals N (the
    abort shape counts listeners as well), the fixed variant's is at most the bound; every
    assertion goes through `v8.queryObjects`, never `heapUsed`; each test calls the fixture's own
    `reset()` in `t.after()`)**. Checkpoint: `npm test` **509** (493 + 16); `node --test
    server/test/` **203**; `npm run typecheck` 0; every earlier test passes unchanged. **Demo**
    `examples/4.10/lab-b-demo.sh` (ports **3685** (leaky app) and **3686** (endpoint), free-
    checked with `curl`; the app started with `&` and its pid from `$!`; all artifacts in a
    `mktemp -d` folder removed at the end; **fake token only**): start the **leaky** variant with
    `DIAG_ENABLED=true`; `bin/load.mts` against `/leak/cache` in three bursts, **one snapshot by
    `POST /debug/heapsnapshot` after each**; a **second `POST` at once answers 429** (printed);
    `bin/diag-summary.mts diff` of the three files **names `QuoteRecord`** (counts printed
    with *sample* labelled); then the **fixed** variant: the same three bursts, **no growth,
    nothing named**; the token is absent from the log (`grep -c` 0). Mutants (**about 14**: wrong
    stride in the node array; weak edges counted; retained of a dominator not summed; diff
    uses one pair only; string contents printed; self taken from `hitCount`; total without
    children; fixed variant not fixed (each shape: **six**, the leak test must fail); usage exit
    code 1) with survivors listed (the fixture's `reset()` and the demo shell script are covered
    by the demo only: said). **Honest notes**: the reader is a teaching tool, **not DevTools**,
    and parses the whole file in memory (a 100 MB file needs a few hundred MB: run it elsewhere);
    the dominator pass is an approximation of DevTools' rules (**not compared**); a **second
    cluster worker's** leak would be found the same way by signalling its pid; the fixture is a
    test fixture: **no route is added to the order server**.

13. Common mistakes and debugging clinic (220). Four cases, each with broken code, the symptom, a
    diagnosis from a run and the fix, **generated from saved files as 4.9.13**: (1) **the listener
    that cannot be removed**: `bus.on("tick", bindContext(fn))` and `bus.off("tick", fn)`; the
    count stays at 2,000 (fact 10 a; 4.10.8); (2) **a mark and a measure per request**: 60,000
    entries after 20,000 requests, `heapUsed` up; `clearMarks`, or a histogram (fact 5; 4.10.5); (3)
    **the snapshot that took the node down**: a signal on a serving process, the timer gap of
    about two seconds and the RSS peak (fact 8; the health check would fail: Chapter 4.11; 4.10.6);
    (4) **heap flat, RSS rising**: `Buffer`s retained (`arrayBuffers` grows, `heapUsed` does not): a
    heap snapshot's constructor table shows the small `Buffer` objects and not the bytes
    (*lead: the writer runs it and keeps the case only if the run shows it; else the fourth case
    is "the leak that only a floor shows": a sawtooth `heapUsed` read as a leak*). If words allow,
    a fifth: a `setInterval` created inside `run` keeping the store (fact 10 b).

14. Exercises (130). Six, three tiers, each with a check: guided (1: `growthPerMinute(samples)` over
    `{ at, heapUsed }` pairs, tested on three fixed arrays; 2: `topConstructors(summary, n)` that
    sorts the rows by **retained** size and breaks ties by name, tested on a fixed array),
    independent (3: `foldedLines(profile)` over a hand-made profile with the exact expected lines;
    4: `leakGuard(makeWork, { calls, maxLive, cls })` that returns `{ live, ok }` through
    `queryObjects`, tested against a leaky and a fixed fixture), challenge (5: **fix a given leaky
    module** (a cache with a timer and a listener) **and write the test that fails on the leak and
    passes after**; 6: **add `GET /debug/timing` to the diagnostics server**, fed by the
    `diagnostics_channel` subscriber of 4.10.5 and `createHistogram`, with the same token guard
    and **a test that a missing token is 401**). Solutions in the Answer Key (4.10.16). Files in
    `examples/4.10/exercises/` and `examples/4.10/solutions/` with saved outputs, a `run-all.sh`
    printing six `FAIL`s and six `PASS`es, each check under `timeout 60` and ending with no child
    alive; **a probe that mutates each solution** (4.9: 52 run, 51 killed; **plan on at least 90%
    killed and list the rest**). Port 0 only; **no reserved port opened**.

15. Interview (10) and quiz (9) (280). Questions only (as 4.4.14 to 4.9.15), the model answers in
    4.10.16: interview, one follow-up each: (1) `rss`, `heapUsed`, `external` and `arrayBuffers`:
    which moves for which allocation; (2) what an out-of-memory crash prints and what you do
    first; (3) how do you tell a leak from a high allocation rate; (4) what is in a CPU profile
    and what are self and total time; (5) a handler is slow in production: your first three
    steps and their costs; (6) shallow against retained size and a dominator; (7) the
    three-snapshot technique and why three; (8) name four leak shapes in a Node.js server and the
    fix of each; (9) why is a `WeakRef` cache not a fix; (10) what may you run on a live node
    and what must you not (snapshot cost, `--inspect`, a report's secrets). Quiz: nine short
    programs or outputs whose result the reader predicts, answers only in 4.10.16 (each ends with
    a one-line `text` block of the saved output produced by `quiz.mts`): (1) which field grows
    for `Buffer.alloc(50 MiB)`; (2) the exit code of a heap OOM; (3) in `--trace-gc` which kind
    shows `47.0 (49.5) -> 46.9 (49.5) MB` twice before the crash; (4) self and total of a
    caller with one slow callee; (5) the type `v8.startCpuProfile().stop()` returns; (6) the live
    count after `cache.clear()`; (7) the listener count after `off` with the original of a
    `bindContext`ed function; (8) whether 12 `abort` listeners on one `AbortSignal` warn; (9)
    the `getStore()` value outside `run` when a bound listener fires later (4.6.8's rule, with
    the retention twist). Generated from `examples/4.10/quiz/` as 4.9.15.

16. Summary, cheat sheet, further reading and answer key (1,400). Summary (one sentence per core
    section; what next: **Chapter 4.11, shutting a process down and running it in a container,
    which will use the drain and the memory limit this chapter assumed**); a **text cheat sheet
    generated from saved lines** (~17 lines: the four memory numbers, the GC trace line, the three
    CPU-profile captures, self against total, the three snapshot triggers and their cost, the six
    leak shapes and fixes, what is not a fix, the production rules in one line each, the decision
    table in one line; ranges from `samples.mjs`); a checklist; further reading (docs fetched this
    chapter: `cli`, `process`, `v8`, `perf_hooks`, `inspector`, `report`, `diagnostics_channel`;
    the nodejs.org diagnostics guides **only after the writer read them in full**; **no**
    blocked-site link; no DevTools documentation unless fetched); **Answer Key**: quiz answers
    with section numbers, the six exercise solutions (printed from `examples/4.10/solutions/` with
    their saved output slices by `build-key.mjs`), interview notes as short paragraphs of about
    100 words each. Prose of the key held to **1,400 words** (code and generated output are
    not prose words); **if it would pass 1,600, the writer reports before writing more**.

## Terms

Owns (matches course/plans/part-04.md section 3.1, the 4.10 rows, split by section):

- 4.10.2: `process.memoryUsage()` fields; `v8.getHeapStatistics()`; `heap limit and out-of-memory
  (--max-old-space-size)` (the flag's container meaning is 4.11).
- 4.10.3: `--trace-gc`; `scavenge and mark-compact (trace)`; `heap floor`; `GC performance entry
  ('gc')`.
- 4.10.4: `CPU profile (.cpuprofile)`; `sampling profiler`; `self time and total time`; `flame
  graph`; `--cpu-prof`; `node:inspector Session`.
- 4.10.5: `performance.mark / measure / timerify`; `PerformanceObserver`.
- 4.10.6: `heap snapshot`; `v8.writeHeapSnapshot / --heapsnapshot-signal` (one row: the
  triggers); `--heapsnapshot-near-heap-limit`; `--heap-prof`.
- 4.10.7: `shallow size and retained size`; `dominator`; `retainer`; `three-snapshot technique`;
  `detached object`.
- 4.10.10: `diagnostic report (process.report)`; `--inspect (inspector port)`.
- 4.10.11: `memory sampler (createMemorySampler)`; `snapshot trigger (createSnapshotTrigger)`;
  `guarded diagnostics endpoint`.
- 4.10.12: `heap summary (summariseSnapshot)`; `leak test (live count)`.

Term amendments to the Part plan table (recorded in decisions.md): the Part plan's row "`--heapsnapshot-
signal`; `v8.writeHeapSnapshot`; diagnostic report (`--report-on-signal`)" is **split** (4.10.6, 4.10.10);
"`v8.getHeapStatistics`; `process.memoryUsage()` fields; `--trace-gc`" is **split** (4.10.2, 4.10.3);
"CPU profile; flame graph; `--cpu-prof`; `--heap-prof`; `--inspect`; `node:inspector`" is **split**
(`--heap-prof` in 4.10.6; `--inspect` in 4.10.10; the rest in 4.10.4). **Added** rows (the Part
plan names none): `heap floor`, `GC performance entry ('gc')`, `sampling profiler`, `self time and
total time`, `--heapsnapshot-near-heap-limit`, `three-snapshot technique`, the lab rows. **"Detached
object" is defined as a browser notion with the measured Node.js fact** (field 0 for all nodes).
Explained inside rows, not rows of their own: `external` and `arrayBuffers`, `heapTotal`,
`mu`, `Mark-Compact` against `Mark-sweep`, folded stacks, `(garbage collector)`, `(idle)`,
`(program)`, `timeDeltas`, `hitCount`, `exposeInternals`, `exposeNumericValues`, `--cpu-prof-interval`,
`--diagnostic-dir`, `--report-exclude-env`, `--disable-sigusr1`, `SIGUSR1`, `SIGUSR2`. **Named
only, never defined** (owner is later): graceful shutdown, drain, readiness, container memory
limit, exit 137 and the OOM killer (4.11), metrics and dashboards (9.7), load balancer rotation (9.3),
`node:crypto` (Part 08), secrets handling (Part 08), a data store for cached values (Part 06),
Chrome DevTools panels (not run).

Existing glossary rows relied on (grep on 2026-12-23; **re-check before writing**): `RSS (resident
set size)` (4.2.4), `memory leak` (1.9.3), `LRU cache (bounded cache)` (1.9.3), `v8.queryObjects`
(1.9.3), `garbage collection`, `generational garbage collection`, `reachability`, `stack and heap
(memory)` (1.9.2), `WeakRef`, `WeakMap`, `FinalizationRegistry` (1.9.4), `performance.now()`,
`microbenchmark` (1.9.6), `event loop delay; monitorEventLoopDelay` (4.1.8), `V8 isolate` (4.2.4),
`resourceLimits` (4.2.8), `listener (EventEmitter)` and `listener limit warning
(MaxListenersExceededWarning)` (4.6.2, 4.6.4), `AsyncLocalStorage` (4.6.7), `request context (lab)`
(4.6.11), `diagnostics_channel` (4.6.9), `correlation id (request id)` (4.8.6), `bounded runner`,
`ClusterLike`, `latency percentile`, `load run` (4.9), `mutant` (4.2.15), `--no-async-context-frame`
(4.7.10), `warning event (process.emitWarning)` (4.8.10). **No glossary row exists** for the 4.10 terms
(grep on 2026-12-23: `memoryUsage`, `heapUsed`, `flame`, `cpuprofile`, `snapshot` (only the React
"snapshot (state as a snapshot)" row 2.3.3), `inspector`, `dominator`, `retain`, `trace-gc`).

Glossary rows to add (one per owned term, sorted, in the section that defines it): **31 rows**:
`--cpu-prof`; `CPU profile (.cpuprofile)`; `detached object`; `diagnostic report (process.report)`;
`dominator`; `flame graph`; `GC performance entry ('gc')`; `guarded diagnostics endpoint`;
`--heap-prof`; `heap floor`; `heap limit and out-of-memory (--max-old-space-size)`; `heap snapshot`;
`heap summary (summariseSnapshot)`; `--heapsnapshot-near-heap-limit`; `--inspect (inspector port)`;
`leak test (live count)`; `memory sampler (createMemorySampler)`; `node:inspector Session`;
`performance.mark / measure / timerify`; `PerformanceObserver`; `process.memoryUsage()` fields;
`retainer`; `sampling profiler`; `scavenge and mark-compact (trace)`; `self time and total time`;
`shallow size and retained size`; `snapshot trigger (createSnapshotTrigger)`; `three-snapshot
technique`; `--trace-gc`; `v8.getHeapStatistics()`; `v8.writeHeapSnapshot / --heapsnapshot-signal`.
The writers keep the running count in decisions.md and **merge** `memory sampler` and `snapshot
trigger` into the endpoint row if 4.10.11's words run short (then **29**). Existing rows touched:
none edited.

Cross-references (defined elsewhere, not redefined): stack and heap, garbage collection,
generations and reachability 1.9.2; memory leak, `LruCache`, `queryObjects` 1.9.3; `WeakRef`,
`FinalizationRegistry`, `WeakMap` 1.9.4; `performance.now()` 1.9.6; `AbortSignal` 1.7.5;
`monitorEventLoopDelay` and the `LoopProbe` 4.1.8 and 4.1.11; `--cpu-prof` first run and
`top-self.mts` 4.1.9; worker isolates 4.2.4 and `resourceLimits` 4.2.8; `external` and `arrayBuffers`
first seen 4.3.6; `getActiveResourcesInfo` named 4.5.3; the exit-code convention 4.5.10; `EventEmitter`,
`getEventListeners` and the listener warning 4.6.2 and 4.6.4; `AsyncLocalStorage` 4.6.7 and where the
context is lost 4.6.8; `bindContext` 4.6.10; `diagnostics_channel` 4.6.9; `createOrderServer`,
`listen` and the request id 4.7.2, 4.7.11; `loadConfig`, `ConfigError` 4.8.3; the logger, redaction,
`child` 4.8.5 to 4.8.7; the process handlers 4.8.10; cluster and per-process state 4.9.7 to 4.9.9;
`bin/load.mts` 4.9.12. Forward references only (one plain sentence, "Chapter"): 4.11, 5.10, 9.7, 9.3,
10.7, Part 08, Part 06.

## Lab

Part plan row 4.10 is followed with the deviations below. `acme-orders` after 4.10 (no new
dependency; `package-lock.json` unchanged; nothing under `web/` or `web-next/` changes):

Lab A (4.10.11): creates `server/src/diag/diag-config.mts`, `server/src/diag/memory-sampler.mts`,
`server/src/diag/snapshot-trigger.mts`, `server/src/diag/diag-server.mts`,
`server/bin/serve-diag.mts`, `server/test/diag-config.test.mts` (4),
`server/test/memory-sampler.test.mts` (4), `server/test/snapshot-trigger.test.mts` (4),
`server/test/diag-server.test.mts` (4), `server/test/serve-diag.test.mts` (1). **Edits no earlier
file** except `acme-orders/README.md` (one line naming `serve-diag.mts` and the `DIAG_*` and
`SNAPSHOT_*` variables) and `acme-orders/package.json` (one script `dev:diag`, **only if** the writer
finds it useful and says so). Test count after: **493** (476 + 17); `node --test server/test/`
**187**.

Lab B (4.10.12): creates `server/src/diag/heap-summary.mts`, `server/src/diag/cpu-summary.mts`,
`server/bin/diag-summary.mts`, `server/test/fixtures/leaky-handlers.mts`,
`server/test/fixtures/leaky-server.mts`, `server/test/heap-summary.test.mts` (6),
`server/test/cpu-summary.test.mts` (3), `server/test/diag-summary-cli.test.mts` (1),
`server/test/leaky-handlers.test.mts` (6). **Edits no earlier file.** Test count after: **509**
(493 + 16); `node --test server/test/` **203** (33 new in all). **The prototype is not in the
repository**: only the three probes `snapsum.mts` (the dominator reader), `cpusum.mts` (the
time-weighted reader) and `f2.mts` (the leak harness) were run in the scratchpad against real
files; **no lab file exists yet and no test count above has been reached**: the targets rest on the
4.9 pattern (16 and 16 tests: 4 per module) and on the probes in facts 7, 10 and 15. The section
writers write the lab files **afresh** into `acme-orders/server/`, wrap every line to 90
characters, re-run and replace any figure that differs; **a count that cannot be reached is
reported, not forced**.

Must already exist (inspected 2026-12-23; all true): see fact 15. Examples (`examples/4.10/`, none
imports `acme-orders`; each with saved `*-output.txt` and `-output-run1.txt` where a number
varies): `memory-fields.mts`, `heap-limit.mts`, `oom.mts`, `trace-gc.mts`, `gc-observer.mts`,
`gc-floor.mts`, `cpu-capture.mts`, `cpu-inspector.mts`, `cpu-self-total.mts`, `cpu-folded.mts`,
`timerify.mts`, `marks-buffer.mts`, `channel-timing.mts`, `snapshot-write.mts`, `snapshot-cost.sh`,
`near-limit.sh`, `heap-prof.mts`, `snapshot-summary.mts`, `snapshot-three.mts`, `snapshot-path.mts`,
`leak-harness.mts`, `weak-cache.mts`, `weakmap-ok.mts`, `bigger-heap.sh`, `report.mts`,
`report-env.sh`, `report-signal.sh`, `inspect-url.sh`, `lab-b-demo.sh`, `exercises/`, `solutions/`,
`quiz/`, `templates/`, `build-section.mjs`, `build-key.mjs`, `check-blocks.mjs`, `samples.mjs` and
one `probe-*.sh` per section. Ports: **3685 to 3688 reserved; 3685 and 3686 opened only by
`lab-b-demo.sh`; 3672 is the endpoint's default and is opened by no example**. Every script runs
under `timeout`; every example kills its children, closes its servers and removes its artifacts in
`finally`; **every probe ends by listing leftover processes and leftover files (saved, empty)**.

### Deviations from the Part plan (record in decisions.md)

1. **Sixteen sections, nine core** (4.7 to 4.9's anatomy); the decision is its own section; **all
   sixteen are generated** from templates (4.9's machinery).
2. **Five diag modules and a launcher, not `diag.mts` and `request-timing.mts`**: the Part plan's
   `diag.mts` is split into `diag-config`, `memory-sampler`, `snapshot-trigger` and `diag-server`
   (one idea and four tests each); **`request-timing.mts` is dropped from the lab**: a mark and a
   measure per request is the leak 4.10.5 and the clinic teach, and the request-timing
   subscription (`diagnostics_channel`) is an exercise (6), not server code.
3. **The leaky route is a test fixture, not `examples/4.10/`**, and **the fix is a 12-line bounded
   map, not the core `LruCache`**: the Part plan says "an unbounded `Map` replaced by the core
   `lib/lru-cache.mts`" and assumes a server cache; **no server code caches anything and the core
   does not export `LruCache`** (fact 15), so using it would mean editing the core's public API.
   The fixture lives in `server/test/fixtures/` so that `tsc -p server` type-checks it, six tests
   prove each leak and its fix, and the demo runs it (`leaky-server.mts`). `LruCache` is named as
   1.9.3's version of the same fix.
4. **A second config schema, `loadDiagConfig`, and no edit of `config.mts`**: the Part plan's
   `changes http-server.mts` and the brief's "config via `loadConfig`" would add keys to `configSchema`
   and **`config.test.mts` `deepEqual`s the whole result** (fact 15), a closed 4.8 test, **and
   4.8.3 prints `config.mts`**: an edit would break a generated block of a closed section. The
   pattern (zod, digits-only `limit`, `ConfigError` of names) and the class are **reused**; the
   duplication of a seven-line helper is **named as a cost**.
5. **No edit of `http-server.mts`, `serve.mts` or `worker-main.mts`**: the endpoint is a **separate
   `http.Server` on `127.0.0.1`** started by a new `bin/serve-diag.mts` that calls 4.9's
   `startWorker` (the Part plan's "changes `http-server.mts`" would alter code printed in 4.7.11
   and closed). The cost is a second listener, named; the benefit is that **the diagnostic
   surface is never on the order server's port** (a security property the lab states).
6. **Chrome DevTools is not available and is not used** (the Part plan's open question): every
   `.cpuprofile` and `.heapsnapshot` is read by a script; **the book says "not run" wherever DevTools
   would show the same numbers**, and says the script's rules are an approximation of DevTools'.
7. **Budget 5,990 words, under the Part plan's 6,400**, answer-key prose **1,400** (4.9 planned
   1,050 and ran 1,494).
8. **Observed-only statements** (not in the docs pages read), each says "observed on 26.14.0": the
   heap limit equals the flag plus 96 MiB; the `Mark-Compact` kind name; the OOM text; `stop()`
   returns a string; `timerify` of an async function; an `AbortSignal` does not warn at 12
   listeners; a bound listener's `off`; the store kept alive by a timer; the file mode 0600; the
   snapshot's timer gap and RSS peak; `SIGUSR1` starting the inspector; the report's contents; the
   inlined function missing from a profile; the `detachedness` field 0.
9. **Docs against run, reported both ways** (no side picked): the two snapshot file-name patterns
   (docs: API `Heap-...-...` against CLI `Heap.....`); `Mark-sweep` (guide) against `Mark-Compact`
   (run); `stop()` "return the profile data" against the string.
10. **Test baseline 476 and 170** (the 4.9 plan's 444 and 138 plus the review's 32). After 4.10:
    **509** and **203** (33 new).

## Decisions taken in this plan (also in course/decisions.md)

- Section list: 16 sections (see table); mapping as 4.1 to 4.9; every section generated.
- Lab pieces: `diag-config`, `memory-sampler`, `snapshot-trigger`, `diag-server`, `serve-diag` (Lab A,
  17 tests); `heap-summary`, `cpu-summary`, `diag-summary` CLI, `leaky-handlers` and `leaky-server`
  fixtures (Lab B, 16 tests); counts 493 and 509; `node --test server/test/` 187 and 203.
- **A leak test counts live objects with `v8.queryObjects` and asserts a bound; it never reads
  `heapUsed` or `rss`** (a timing- and GC-dependent number); the leaky variant is asserted to leak
  and the fixed variant not, so reverting a fix fails a test.
- **The diagnostics endpoint is off by default, bound to `127.0.0.1`, token-guarded in constant
  time, and its snapshot trigger is size- and rate-limited**; its snapshots are mode 0600 in a
  mode 0700 folder, a fixed name pattern with no caller input, newest `maxFiles` kept.
- **No DevTools**; files are read by script; every DevTools sentence says "not run".
- Tests assert counts, statuses, reasons, file properties, never a duration, never a port, never a
  byte size; every test that can hang carries `{ timeout: 30_000 }` and closes its servers and
  removes its folders in `t.after()` (the 4.7 review F-1 pattern, **mandatory**); **a test that
  writes a snapshot removes it**; no test listens on a fixed port; **no test depends on `PORT=0`
  in `loadConfig`** (the config forbids it).
- Measurements: only shapes are claimed (a snapshot blocks the loop and raises RSS well above
  the heap; the floor rises for a leak and not for its fix); the GC counts, pauses, the snapshot's
  seconds and peak RSS, the sample counts of a profile are samples printed from one saved run
  with the varying numbers named (`samples.mjs`).
- Docs for this chapter are the full `.json` pages (`cli`, `process`, `v8`, `perf_hooks`,
  `inspector`, `report`, `diagnostics_channel`); the converter walks
  `signatures[].params[].options`.
- No profiling package is installed or named as a dependency.

## Versions

Rows of course/versions.md the `::: version` box uses (4.10.1): Node.js 26.14.0 (with the 2026-12-20
note: v26.15.1 current, pin kept), TypeScript 6.0.3, `@types/node` 26.6.6, tsx 4.23.15 (`npm test`
only). The Part plan's `clinic` 13.0.0, `0x` 6.0.0 and "Chrome DevTools (Chrome 158)" rows are
**considered and not used** (no new tool is installed). **New values** taken from runs and the docs, to
be added by the 4.10.1 writer as a "Runtime facts checked locally (Chapter 4.10, 2026-12-23, Node.js
26.14.0)" block in `course/versions.md`, each with the command that printed it: `v8.startCpuProfile`
added v25.0.0 and v24.12.0 (`stop()` returns a string: observed and `@types/node` 26.6.6);
`v8.startHeapProfile` added v26.1.0 and `v8.setHeapProfileNearHeapLimit` added v26.9.0, both
Stability 1; `node:inspector/promises` Stability 1 (v19.0.0), `node:inspector` Stability 2;
`--heapsnapshot-near-heap-limit` v15.1.0 and v14.18.0, no longer experimental v25.4.0, v24.13.1
and v22.22.1; `v8.setHeapSnapshotNearHeapLimit` v18.10.0 and v16.18.0, stable v24.0.0 and
v22.17.0; `v8.queryObjects` v22.0.0 and v20.13.0, no longer experimental v25.4.0 and v24.13.1
(still warns on 26.14.0: 1.9.3); `v8.GCProfiler` v19.6.0 and v18.15.0; `--cpu-prof` and `--heap-prof`
families v12.0.0 and v12.4.0, stable v22.4.0 and v20.16.0; `--heapsnapshot-signal` v12.0.0;
`--report-exclude-env` v23.3.0 and v22.13.0, `--report-exclude-network` v22.0.0 and v20.13.0;
`--process-timeout` and `--report-on-process-timeout` v26.11.0 (Stability 1.1); `--disable-sigusr1`
v23.7.0 and v22.14.0, no longer experimental v24.8.0 and v22.20.0; `perf_hooks.timerify` alias v25.2.0
and v24.12.0; `process.getActiveResourcesInfo` and `availableMemory` stable v24.0.0 and v22.16.0;
`process.memoryUsage.rss()` v15.6.0 and v14.18.0; `--max-old-space-size-percentage` (**no version in
the docs**); report version 5; `diagnostics_channel.tracingChannel` stable v26.8.0 (named); the
`heap_size_limit` equals the flag plus 96 MiB (**observed, this machine**); `@types/node` 26.6.6
declares `SyncCPUProfileHandle.stop(): string`.

Version-sensitive facts to flag with `::: version`: `v8.startCpuProfile` and the string result
(4.10.4); `node:inspector/promises` Stability 1 (4.10.4); `--trace-gc` kind names and fields differ
between V8 versions (4.10.3); the snapshot schema is undocumented and may change (4.10.6); the two
snapshot file-name patterns (4.10.6); `v8.queryObjects`'s warning (4.10.8); `--heapsnapshot-near-
heap-limit` stability (4.10.6); `--report-exclude-env` v23.3.0 (4.10.10); `--disable-sigusr1`
(4.10.10); `v8.startHeapProfile` Stability 1 (4.10.6).

## Docs

Fetched 2026-12-23 through the egress proxy with `curl` as the **full `.json` pages** (`https://
nodejs.org/docs/latest-v26.x/api/<name>.json`, HTTP 200 each; **not through a summariser**): the
writers re-fetch and quote from the page they read. Read: see fact 16. **Blocked** (HTTP 403 from
the egress proxy, per the task): `github.com` (so the DevTools source and `flamegraph` repositories
are **not read**), `docs.libuv.org`, `nextjs.org`, `web.dev`, `fetch.spec.whatwg.org`,
`undici.nodejs.org`, `rfc-editor.org`. **Reachable**: the nodejs.org diagnostics guides (fact 16),
MDN. **Not fetched**: the V8 blog (the 1.9.2 sources are the book's), the Chrome DevTools
documentation (`developer.chrome.com`: not tested; DevTools is not used), `man 7 signal`.

## Notes for section writers

Lessons from reviews/chapter-4.1.md to 4.9.md and the 3.x reviews (all apply) plus this chapter's
rules:

- **Re-run before you print.** Every number in this plan is one session's observation. Run each
  example into a saved file and print what the run printed. If a fact does not reproduce, say what
  the run showed and record it in the progress log and decisions.md. Counts that vary (GC events
  per kind, pauses, sample counts, snapshot seconds, RSS peaks, finalizer timing) are **samples**:
  print one saved run, say which numbers vary, and use `samples.mjs` for ranges. **Print no port, no
  pid, no `Date`, no address and no absolute path** (replace them in the script before saving).
- **`env -u NODE_OPTIONS` first** for any probe that measures memory, the heap or GC (the
  sandbox's `--max-old-space-size=8192` hides every OOM); `timeout 60` on every run; bounded
  waits; never `pkill`; no bare `wait`; **`$!` is the pid of the thing you started**; no example may
  hang and none may leave a process or a file behind (leftover listing saved). **Crash modes (the
  OOM loop) run in a child with a limit and a `timeout`**; a probe that writes artifacts uses
  `mktemp -d` and removes it.
- **Snapshots are big and hold data**: no snapshot, profile or report is committed or saved under
  `examples/4.10/` (only printed summaries); fake secrets only (`tok_fake1_...`); a probe that
  searches an artifact for a secret **must not contain the secret as a literal in its own command
  line** (fact 9: the first attempt's `commandLine` held it); heaps in examples at or below 100 MiB.
- **No unmeasured claims**: no "a snapshot is slow" (the run: seconds and times the RSS), no "profiling
  is cheap" (**the overhead was not measured**), no "`timerify` is accurate", no "a `WeakRef` cache
  is worse" beyond the table of the run, no "DevTools shows X" (not run), no "the collector pauses
  for N ms" (GC output is a sample). Where the plan says "not run" or "not measured", say so.
- **Docs quotes**: re-read the docs entry for each quote; paraphrase except where a sentence is
  the point (`getHeapSnapshot`'s "requires memory about twice the size of the heap" and "blocks
  the event loop", `memoryUsage`'s "might be slow", `mark`'s "should be cleared ... manually",
  `'http'`'s "should only be used for diagnostic purposes", the inspector security warning,
  the heap snapshot schema "undocumented"). **When a run and the docs differ, print both and pick
  no side.**
- **State a cause as fact only when a saved run shows it**: "the loop was stopped for two seconds"
  is shown by the timer gap; "because the capture runs on the main thread" is an inference
  from it; "the optimiser inlined `handle`" is an **inference** (the run shows only that the
  frame is absent); "live objects only" in a snapshot is an inference from one run.
- **The reader script is not DevTools**: state that its dominator and size rules are this
  book's approximation; never say "DevTools shows the same"; say "not run".
- **Do not teach**: graceful shutdown, draining, readiness and the container memory limit (4.11),
  metrics and dashboards (9.7), `node:crypto` beyond the one `timingSafeEqual` line (Part 08), a
  store for cached values (Part 06), worker threads again (4.2), the generational collector again
  (1.9.2), `WeakRef` semantics again (1.9.4), the listener warning again (4.6.4), the event-loop
  delay histogram again (4.1.8), the first `--cpu-prof` run again (4.1.9).
- **Never log a whole request, response, snapshot, report or `process.env` in an example**; the
  endpoint's tests assert the token is absent from the log text; an example that prints a
  secret-like value uses `tok_fake1_...`.
- **Do not edit closed sections**: 4.1 to 4.9 stay as they are; quote 4.9's **templates**, not
  the generated 4.9.15 and 4.9.16 (4.7 review F-11). If `check-book` compares a closed section
  against a changed file, stop and report. The 4.9 review's consequences are **binding here**:
  4.9's `serve-cluster.mts` logs `who` per worker, so **the primary and worker pids differ in every
  line** (4.10.10 says so when it points at a worker pid); `load.mts` and its `summarize` are
  the load tool (**its p95 line is tested since the 4.9 fixes**); **do not copy `import.meta.main`
  (Stability 1; 4.9.12's callout) into more files before a callout exists** (the new bin scripts
  follow `serve-cluster.mts`'s pattern: **check how it is written**); and the 4.9 review's three
  memory baselines (thread +12 to 18 MiB, child 64 MiB idle, worker 76 to 77 MiB with a server) are
  **cited from 4.9.10, not re-measured**, and said to be **different quantities**.
- Pasted blocks equal saved output line for line; the `$ node examples/4.10/x.mts` line is the
  convention (**only the first `$ bash ...` line of an output block is what the reader types**;
  `env -u NODE_OPTIONS` appears in the printed command wherever it is needed); lines that vary are
  named in the text. Lab code imports the core only through `"acme-orders"`; **lab tests import
  `../src/...` relatively like the existing server tests**; every code block carries a `// file:`
  line and is byte-identical to the file; **tests carry no durations**; temporary folders are
  removed in `finally` or `t.after()`; **a `/proc` read is Linux-only and the example says so**.
- `check-refs`: forward references to Chapters 4.11, 5.10, 9.3, 9.7, 10.7 and Parts 06 and 08 are
  expected (use "Chapter", not "Section", for another chapter's forward reference); sections 4.10.1
  to 4.10.16 resolve; 4.1 to 4.9 are closed: **do not edit them** (4.1.9's "Chapter 4.10", 4.1.11's
  "Chapters 4.10 and 4.8", 4.3.6's "fields: Chapter 4.10", 4.5.3's "Chapter 4.10 names
  `process.getActiveResourcesInfo()`", 4.6.4's "Chapter 4.10 reads `getEventListeners`,
  `--trace-warnings` and heap snapshots", 4.6.10's "profiling: Chapter 4.10", 4.7.16's "4.10:
  profiling a slow handler", 1.9.3 and 1.9.8's "Chapter 4.10" pointers and 4.9.16's "Chapter 4.10"
  are **promises 4.10 must keep**: `getEventListeners` (4.10.8), `--trace-warnings` (4.10.8: one
  run of a warning with its stack), `getActiveResourcesInfo` (4.10.8 and 4.10.10), a slow
  handler profile (4.10.4), `LoopProbe` served by an endpoint (4.10.11), heap snapshots as leak
  clues (4.10.7, 4.10.12), secrets in a snapshot (4.10.6) and the two-snapshot comparison of
  1.9.3, 1.9.8 and 1.9.10 (4.10.7: **the book says three, and why**)).
- Glossary: update `course/glossary.md` in each section's session, sorted; the rows above. The
  first section writer adds the runtime-facts block to `course/versions.md`; no other section
  edits it.
- Word counts include headings; ceilings are +8% of the section target and the chapter hard cap is
  7,000 prose words. Wrap prose at 88 columns. Code lines at most 90 characters (shell included).
  At most 25% bullets and tables per teaching section; the cheat sheet is a code block.

## Facts to re-run (leads, not facts)

Each lead is something the plan author believes from a docs sentence, a recalled behaviour or one
run; **each is re-run by the section that teaches it before it is printed, and a lead that does not
reproduce is replaced by what the run showed** (and recorded in progress.md and decisions.md).

| # | Lead (flagged: lead, not fact) | Section | How to re-run |
| --- | --- | --- | --- |
| L1 | `heap_size_limit` equals `--max-old-space-size` plus 96 MiB (128, 160, 224, 352, 608 for 32 to 512) | 4.10.2 | `env -u NODE_OPTIONS node --max-old-space-size=N -e 'console.log(require("v8").getHeapStatistics().heap_size_limit)'` for five values; say "this machine" |
| L2 | A heap OOM ends with exit 134 and the text of fact 2; the last two GC lines free nothing | 4.10.2 | the `oom.mts` loop under `--max-old-space-size=48`, `timeout 60`; save with `<addr>` replaced; check `$?` |
| L3 | `--trace-gc` lines have the fields of fact 3 and the kind prints `Mark-Compact` where the guide prints `Mark-sweep` | 4.10.3 | `env -u NODE_OPTIONS node --trace-gc x.mts`, normalise pid and address; read the guide page in full first |
| L4 | `v8.startCpuProfile(...).stop()` returns a string; the five keys; the inspector `Session` returns an object with the same five keys | 4.10.4 | `typeof`, `Object.keys(JSON.parse(...))`; `node:inspector/promises` run with the Stability 1 note |
| L5 | self time is the `timeDeltas` of the sample **after** the hit | 4.10.4 | **verify** against the V8 or Chrome profile format (fetch if reachable) **or** state that the script chooses it and test the choice on a hand-made profile |
| L6 | `handle` is absent from the profile because it was inlined | 4.10.4 | run `k1.mts` under `--cpu-prof` with and without `--no-turbo-inlining` (**the flag name is recalled, not checked: `node --v8-options \| grep -i inlin` first**); if absent, say "observed" only |
| L7 | `timerify` of an async function records until settlement | 4.10.5 | 50 ms `await`; histogram mean |
| L8 | Node.js warns at one million buffered mark entries | 4.10.5 | 1,000,001 `performance.mark` calls under `timeout`; **recalled, not verified**: report or say "not run" |
| L9 | `diagnostics_channel` `http.server.request.start` payload has `request`, `response`, `socket`, `server` | 4.10.5 | read the docs page entry; subscribe on a plain `http` server on port 0 and print `Object.keys` |
| L10 | A signal-triggered snapshot of a 60 MiB heap writes about 107 MB, stops the loop about two seconds and peaks near 2.9 times the RSS | 4.10.6 | `snapshot-cost.sh`, twice; **only the shapes are claimed** |
| L11 | The default name pattern differs between the API and the CLI signal (docs) | 4.10.6 | run both; print both names with pid and date replaced |
| L12 | `--heapsnapshot-near-heap-limit=1` writes one snapshot before the OOM abort | 4.10.6 | `near-limit.sh` under `--max-old-space-size=48` |
| L13 | A cluster worker inherits `--heapsnapshot-signal`; a signal to its pid writes one file with that pid | 4.10.6, 4.10.10 | `cl1.mts` shape from fact 8 |
| L14 | `v8.getHeapSnapshot()` is a `Readable` of the same JSON; the worker thread snapshot sees only its isolate; `exposeInternals` and `exposeNumericValues` change the content | 4.10.6 | **not run in the plan**: run each once or write "named from the docs, not run" |
| L15 | A heap snapshot holds string values of live variables | 4.10.6 | write a snapshot, search with `grep -o \| wc -l` using a needle built from pieces |
| L16 | `detachedness` is 0 for every node in a Node.js snapshot | 4.10.7 | count the field's values in one snapshot |
| L17 | The weak edges and shortcut edges are the ones DevTools ignores in retained size | 4.10.7 | **not verifiable here (source on a blocked host)**: say "this script's rule" |
| L18 | Only live objects appear in a snapshot (the garbage between snapshots did not) | 4.10.7 | `snapshot-three.mts`; keep as an inference |
| L19 | A `bindContext` listener cannot be removed with the original; a timer or bound listener inside `run` retains the store; an unbound listener does not; same under `--no-async-context-frame` | 4.10.8 | `f2.mts` and `als1.mts` shapes; both flag settings |
| L20 | An `AbortSignal` with 12 `abort` listeners prints no warning, a plain `EventTarget` with 12 does | 4.10.8 | wait one tick before exit; `f4.mts` shape; check the `events` docs page for `setMaxListeners` wording |
| L21 | `unref` on a leaked timer does not free what it captured | 4.10.8 | `setInterval(...).unref()` per request; `queryObjects` count |
| L22 | A `Map` of `WeakRef`s keeps its keys and cells until a finalizer runs, and the finalizer runs after the collection, not with it | 4.10.9 | `w1.mts`; three time points; label as timing |
| L23 | A bigger heap delays the OOM and does not prevent it | 4.10.9 | the leaky `Map` loop under 48 and 96 MiB limits: count at abort |
| L24 | A diagnostic report contains the environment and `--report-exclude-env` removes it | 4.10.10 | `sec2.mts` shape (needle from pieces) |
| L25 | `--report-on-fatalerror` and `--report-on-signal` write reports; the signal default is SIGUSR2 | 4.10.10 | `report-signal.sh` |
| L26 | A process with no flag starts its inspector on `SIGUSR1`; `--disable-sigusr1` prevents it; `/json/list` answers | 4.10.10 | `inspect-url.sh`; bind `127.0.0.1`; kill by pid |
| L27 | `v8.queryObjects` counts match under `tsx --test` and `node --test` | 4.10.12 | the lab's leak tests in both runners, 10 runs each |
| L28 | The summariser's dominator pass needs about 300 ms per 100,000 nodes | 4.10.7, 4.10.12 | **a sample**: do not claim a rate; claim "a small file in under a second" only if the run shows it |
| L29 | `process.report.getReport()` and `writeReport` block the loop | 4.10.10 | **not claimed** unless a timer-gap run shows it |
| L30 | The profile and report overhead on a live process | 4.10.4, 4.10.10 | **not measured, not claimed** (say so) |

## Risks

- **A heap snapshot of a large process** is the main danger: the docs warn of about twice the heap
  and a blocked loop, the run showed 2.9 times the RSS and two seconds. **Every example's heap is at
  or below 100 MiB, artifacts go to `mktemp -d` and are removed in `finally`, a probe runs under
  `timeout`, and a snapshot larger than 150 MiB is a stop condition** (CLAUDE.md stop rules).
  The sandbox has about 16 GiB of RAM, so the plan's runs fit; a reader's machine may not: the
  book says so beside the 100 MiB figure.
- **Timing-dependent GC output** (facts 3, 4, 11): counts per kind, pauses, `mu`, finalizer timing and
  the profile's sample counts are *samples*. The book prints one saved run, names which numbers
  vary, asserts shapes only (the floor rises for a leak; a count of live objects equals N), and
  **the tests never read `heapUsed`, never wait for a finalizer and never assert a pause**.
- **Flags and APIs that differ between versions**: `--trace-gc` kind names and fields (the guide
  against the run), `v8.startCpuProfile` (v24.12 and v25), `node:inspector/promises` (Stability 1),
  the snapshot schema ("undocumented, may change"), `v8.queryObjects`'s warning, `--max-old-space-
  size-percentage` (no version in the docs), and `--process-timeout` (Stability 1.1). Each is flagged
  with `::: version` and **named as "26.14.0"**; the reader script **checks the snapshot layout
  and refuses an unknown one**.
- **The reader script is not DevTools** (fact 7, deviation 6): its dominator rules may differ from
  DevTools' (the source is on a blocked host). The book never says "the same as DevTools"; a test
  pins the script's rules on a hand-built graph; a reader who compares with DevTools may see other
  numbers, and the section says so.
- **The leaky fixture could leak into the real tests**: `leaky-handlers.mts` holds module-level
  state (a map, an array, a shared emitter and signal). Each variant keeps its state behind a
  `reset()` that the test calls in `t.after()`, the fixture is **never imported by non-test code**
  except `leaky-server.mts`, and `node --test` gives each file its own process (said in a
  comment).
- **`v8.queryObjects` prints an `ExperimentalWarning`** on 26.14.0 (1.9.3's note): `npm test`
  already passes `--disable-warning=ExperimentalWarning`; `node --test server/test/` prints the
  one line on stderr and passes (said once; not suppressed in code).
- **The diagnostics endpoint is a security surface** (a token, a loopback bind, a snapshot that
  holds data): the tests pin the 401 paths, the constant-time comparison, the bind address, the
  file modes and the absence of the token from the log; **mutants for each of these are in the
  run**. The endpoint is **off by default** and **per process** (a cluster worker would bind the
  same port: 4.9.7); the book does not wire it into a cluster.
- **`import.meta.main`** (4.9 review F-11 d: Stability 1): the new `bin/` scripts are written like
  `serve-cluster.mts`; the writer reads how that file starts and **does not add a new use before a
  callout exists**.
- **The word budget** (5,990) holds only if 4.10.16 stays at 1,400 and 4.10.8 at 400: 4.10.8
  carries six shapes and one table, 4.10.16 carries ten interview notes and six solutions; the
  trim order above names what goes first. Review fixes in 4.4 to 4.9 added 500 to 1,000 words:
  the plan leaves **1,010 under the cap** for them.
- **Prototype confidence**: only the readers and the leak harness were run; **no lab test
  exists**. The test counts (17 and 16) are targets from the 4.9 pattern, **not results**; the
  mutant counts are estimates; if a module needs fewer or more tests the writer **reports the real
  number and updates the checkpoint**, never pads or cuts a test to hit a figure.
- **Security wording**: the chapter teaches diagnosis of **your own** process; it does not teach
  attacking one. A debugger port is described as a risk; the `/json/list` run shows what an
  outsider on localhost could read, and **no debugger command is run**.

## Mutant-probe plans

- **Lab A** (`examples/4.10/probe-lab-a-mutants.sh`, about 14 mutants, each script run twice in a
  scratch copy with identical verdicts, as 4.9's): token compared with `startsWith`; the 401 branch
  removed; rate limit removed; heap guard removed; rotation removed; file name from a request
  parameter; token written to the log; `DIAG_ENABLED` default true; bind `0.0.0.0`; sampler
  capacity off by one; `floorRising` sign flipped; timer not `unref`'d; `growth` per second;
  directory mode 0755. **Expected survivors (plan 2 to 6, each with a reason)**: the order of
  fields in the JSON (no assertion on key order), `serve-diag.mts`'s wiring beyond the config
  failure (**covered by the demo only**: said, as 4.9 said for `worker-main.mts`), the log level of
  the endpoint's access line, the `www-authenticate` realm text.
- **Lab B** (`examples/4.10/probe-lab-b-mutants.sh`, about 14 mutants): wrong stride in the node
  array; weak edges counted; retained of a dominator not summed up; diff uses one pair only; string
  contents printed; self taken from `hitCount`; total without children; each of the six fixes
  reverted (**the leak test must fail: six mutants**); usage exit code 1 instead of 2. **Expected
  survivors**: the demo script and `leaky-server.mts` (demo only), the fixture's `reset()` (a leak
  test reaches only the variant under test), the CLI's `--top` default, the table's column
  widths.
- **Exercises** (`probe-exercise-mutants.sh`): each of the six solutions mutated (4.9: 52 run, 51
  killed); **plan on at least 90% killed**, every survivor listed with a reason.
- Every mutant script **runs in a copy, ends by printing the `git diff` check and the leftover
  listing** (4.9 review F-19), and **matches leftovers by command line and working directory**
  (an orphan has no `-P` parent).

## Consequences

- **For 4.11** (graceful shutdown, health checks, containers): this chapter **assumes** a node can
  be taken out of rotation before a snapshot (4.10.10 says it in one sentence and points to 4.11),
  **names but does not explain** the container limit, exit 137 and the OOM killer, and ends Lab A
  with **no shutdown path**: `serve-diag.mts` has no signal handling, and the sampler's `stop()` and
  the endpoint's `close()` are the entry points 4.11 reuses (`exitedAfterDisconnect` of 4.9.8 is
  the worker side). 4.11's health check **must not trigger a snapshot** (the clinic's third case).
  4.11 owns `--max-old-space-size` in a container and `--max-old-space-size-percentage`; 4.10's
  plus-96 observation is **this machine's** and 4.11 should say its own.
- **For 5.10** (NestJS in production): a framework's memory and metrics are the same four numbers;
  the sampler and the leak test are reusable shapes: one sentence in the 5.10 plan, nothing built here.
- **For 9.7**: the sampler returns plain objects and `growth` and `floorRising` are pure: a metrics
  backend would read the same objects; **no dashboard is built here** (the Part plan's risk).
- **For 10.7**: `load.mts` plus the three-snapshot demo is a leak test **by hand**; 10.7 may
  automate it. The `queryObjects` leak test pattern is **the regression-test form** that 10.7 should
  cite instead of a memory threshold.
- **For the 4.9 chapter**: nothing is edited; its forward sentence ("a cluster is where a leak
  shows up first; a profile per process") is answered by 4.10.6 and 4.10.10 (signal one worker's
  pid).
