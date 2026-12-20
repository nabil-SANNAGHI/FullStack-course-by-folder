# Chapter 4.2 — Blocking Code, the Thread Pool & Worker Threads

Status: approved (automatic, 2026-12-20)

Part: 04. Prerequisites: 4.1 (the loop probe `startLoopProbe`, event loop delay and
utilization 4.1.8, "the pool is named, not defined" 4.1.4, the `server/` package 4.1.10,
the reset trap 4.1.8 and 4.1.12), 1.6.2 (blocking the event loop, run-to-completion; the
one place the event loop is defined), 1.6.4 (an `async` function runs synchronously until
its first `await`), 1.6.7 (concurrency limit, race condition), 1.3.6 (`structuredClone`
and `DataCloneError`: the structured clone algorithm is owned there), 1.7.2 and 1.7.3
(errors, `cause`), 1.7.7 (`using`; `await using` is used once for a worker), 1.8.3
(forward pointer: a worker has its own module map), 1.9.2 (heap, garbage collection: the
meaning of a heap limit), 1.1.7 (`node:test`). Forward only (one plain sentence each, no
teaching; use "Chapter", not "Section"): Chapter 4.3 (`Buffer`, `ArrayBuffer`), 4.4
(streams), 4.5 (`fs`, `node:os`), 4.6 (`AsyncLocalStorage`, `AsyncResource`,
`EventEmitter`), 4.7 (`node:http`, `node:dns`), 4.9 (`child_process`, `cluster`), 4.10
(reading a profile, worker heap snapshots), 4.11 (`--max-old-space-size`), Part 08
(`node:crypto`; regular expression denial of service, Chapter 8.2).

## Scope

Why a Node.js process that is "asynchronous" can still freeze, and the three tools Node
gives you for work the loop cannot afford: the libuv thread pool (what Node itself already
uses for files, DNS lookups, some crypto and compression, and what happens when it is
full), worker threads (extra JavaScript threads with their own loop, heap and module map)
and the data paths between threads (the structured clone copy, the transfer list, shared
memory with `Atomics`). It ends in a hand-written worker pool that prices orders off the
main thread and a measurement, with the 4.1 loop probe, of what that buys and what it
costs.

Out of scope, named in one sentence at most: `Buffer`, `ArrayBuffer` internals and
encodings (Chapter 4.3: one sentence, "a block of raw bytes"), streams between threads
(4.4), `fs` beyond `readFile` as the pool example (4.5), writing a custom `EventEmitter`
and `AsyncLocalStorage` (named: a worker has its own store, no code; 4.6), `AsyncResource`
for pool tasks (the Node docs recommend it for worker pools; named, 4.6), `node:http`
beyond the two-line servers of the probes (4.7), `node:dns` beyond "`lookup` uses the
pool, `resolve*` does not" (4.7), `child_process` and `cluster` (a process is heavier than
a thread: one measured line, 4.9), flame graphs and worker heap snapshots (4.10),
`--max-old-space-size` as a container rule (4.11), the security of `node:crypto` (Part 08),
piscina (named only: not installed, version not verified), `worker.postMessageToThread`
(Stability 1.1 in the docs: not used), `worker_threads.locks` (Stability 1: not used),
`BroadcastChannel`, `receiveMessageOnPort`, `SHARE_ENV`, `markAsUntransferable` (exist;
named at most), `Atomics.waitAsync` (exists, `typeof` printed `function`; not run),
SharedArrayBuffer in browsers and cross-origin isolation (not run), Windows and macOS (the
docs name differences; only Linux x86_64 was run), Node.js versions other than 26.14.0
(26.15.1 exists; not run), the libuv documentation (not fetched: HTTP 403 from the proxy).

## Environment finding that changes how probes are run (read first)

The sandbox that produced this plan has `NODE_OPTIONS=--use-openssl-ca
--max-old-space-size=8192` in its environment. The Node.js docs say that
`--max-old-space-size` overrides `resourceLimits.maxOldGenerationSizeMb` of a Worker (and
`--max-semi-space-size` overrides `maxYoungGenerationSizeMb`). Observed consequence
(fact 14): a worker given a 32 MB limit ran to **7.5 GB of heap** and 8 to 10 seconds
before `ERR_WORKER_OUT_OF_MEMORY`, and one probe (objects, 24 MB) took 55 seconds and was
then killed by the kernel (exit 137, the sandbox's shared memory limit). With the variable
unset the same worker stopped at 23 MB in 80 to 96 ms. **Every 4.2 probe that sets a
memory limit runs as `env -u NODE_OPTIONS node ...` and the book says why; no test in
`npm test` may depend on a worker reaching a limit** (the test runner inherits the
reader's `NODE_OPTIONS`).

The same variable explains a claim in the closed section 4.1.3 (fact 1): the "default heap
limit 8288 MiB on this machine" printed there comes with the sandbox's `--max-old-space-size=8192`
(8192 plus 96: the extra was not investigated), not from V8's own default; with `NODE_OPTIONS` unset `heap_size_limit` was
**2144 MiB** on the same machine (16 GB RAM, 4 CPUs). That is a defect in a completed
chapter: recorded in decisions.md and reported to the author for the next 4.1 review pass;
this plan does not edit 4.1 (closed chapters are not edited here). 4.2.8 must not repeat
the 8288 number.

## Verified facts already in hand

Every item below was run on 2026-12-20 with Node.js 26.14.0 (`source /opt/nvm/nvm.sh &&
nvm use 26`; `node -v` printed `v26.14.0`), 4 CPUs (`nproc` 4, `os.availableParallelism()`
4), in scratch folders outside the repo (`.../scratchpad/p42` for the probes,
`.../scratchpad/ao` for a copy of `acme-orders` made with `tar --exclude=./node_modules
--exclude=./web-next/node_modules --exclude=./web-next/.next` plus `cp -al` of both
`node_modules` folders; `ls node_modules | wc -l` printed 56 and `node_modules/node_modules`
did not exist, the 3.11 scratch lesson). Each probe ran at least twice; where two runs are
given they are run 1 / run 2. None of this is book text: every section writer re-runs the
item into a saved file and replaces any number that differs. Timings are one machine; the
book prints a number as the run printed it and says it will differ for the reader. All
probes ran with `NODE_OPTIONS` as the sandbox sets it except where fact 14 says `env -u`.

1. **Heap limit and `NODE_OPTIONS`** (4.2.8, version box). `node -p ...heap_size_limit`
   in MiB printed 8288 with the sandbox environment and 2144 with `env -u NODE_OPTIONS`
   (also 2144 with `NODE_OPTIONS=--use-openssl-ca` alone). The sandbox flag therefore
   produced 4.1.3's 8288. See the finding above.
2. **Pool waves** (4.2.3; `pool-pbkdf2.mts`: `crypto.pbkdf2("secret","salt",400000,32,
   "sha512")`, 8 jobs started in one loop, completion times from the start). `UV_THREADPOOL_
   SIZE=1`: 187, 386, 578, 783, 963, 1161, 1341, 1541 ms (run 2: 190, 395, 593, 790, 971,
   1169, 1350, 1554). Size 2: pairs at 181, 181, 364, 368, 543, 551, 722, 732. Size 4: four
   jobs at 191 to 199 ms, then four at 376 to 393 (run 2: 190 to 201, 372 to 392). One job
   alone takes about 190 ms. **The book uses `pbkdf2` as a stand-in for "a call that takes
   190 ms on a pool thread"** (deviation 1: `node:crypto` is Part 08's; one clause says so).
3. **`fs` and `zlib` do not give clean waves** (4.2.3, why pbkdf2 is the example). Eight
   `fs.readFile` of a 300 MB file: at size 1 all eight finished at 1091 to 1092 ms; at size
   4 at 324 to 325 ms (run 2, three reads, size 1: 429 to 431). Eight `zlib.gzip` of 8 MB of
   random bytes: size 1 first done 1282, last 1378 ms; size 4: 327 to 371 (run 2, three
   jobs: 476, 489, 503). Reading: the results arrive together, which fits work done in
   interleaved chunks (an inference: neither source was read; say "fits", not "is").
4. **A full pool delays unrelated calls** (4.2.3; `starve-pool.mts`: start N pbkdf2 jobs,
   20 ms later one `readFile` of a 6-byte file, one `dns.lookup("localhost")` and one
   `http.get` to a local server on port 0). N=0: readFile 4 and 5 ms, lookup 4 and 5, http
   request 8 and 9. N=4 (size 4, default): readFile **166 and 165 ms**, lookup **167 and
   165**, http 23 and 14 (the request goes through the loop and the OS, not the pool); the
   four pbkdf2 jobs ended at 187 to 233 ms. `UV_THREADPOOL_SIZE=8`, N=4: readFile 9,
   lookup 9, http 20. `dns.lookup` printed `127.0.0.1` (family 4); the Node docs (read)
   say `lookup` is "a synchronous call to getaddrinfo(3) that runs on libuv's
   threadpool" and `resolve*` "do not use libuv's threadpool".
5. **Setting the size** (4.2.3; `setsize.mts`, counts `libuv-worker` threads from
   `/proc/self/task/*/comm` after two reads). Assigning `process.env.UV_THREADPOOL_SIZE =
   "6"` at the top of the script, before the first pool use: 6 (twice). Assigning it inside
   the first read's callback (pool already created): 4 (twice). The docs (read): "setting
   this from inside the process ... is not guaranteed to work as the threadpool would have
   been created as part of the runtime initialisation"; default 4. Observed, not in the
   docs read: `2000` gave 1024 threads, `0` gave 1, `abc` gave 1 (say "observed"; the
   libuv page was not fetched). Thread name `libuv-worker`.
6. **The pool is per process, shared by worker threads** (4.2.3, 4.2.9; `shared-pool.mts`
   with `w-pbk.mts`, N workers each starting M pbkdf2 jobs). `UV_THREADPOOL_SIZE=1`, four
   workers with one job each: workers finished at 193, 390, 568, 771 ms (run 2: 193, 406,
   601, 817): serialized. Size 4: 190 to 282 ms. Four workers with four jobs each (16 jobs
   on 4 cores): 804, 619, 815, 253 with the default size and 773, 762, 763, 773 with
   `UV_THREADPOOL_SIZE=16`: the same four waves, because 4 cores are the limit (**a bigger
   pool does not speed up CPU-bound pool jobs past the core count**).
7. **Worker cost** (4.2.4, 4.2.9; `w-cost.mts`, `w-threads.mts`; the worker file is a
   `.mts` run by type stripping). `new Worker` to first `message`: 29.2, 23.5, 25.0, 21.9,
   23.0, 21.6, 22.1, 22.6, 23.1, 25.5 ms (run 2: 28.2, 22.0 to 24.3). Four live workers:
   `{"node-MainThread":1,"DelayedTaskSche":1,"node-V8Worker":4,"SignalInspector":1,
   "WorkerThread":4}`, no extra `libuv-worker`; RSS 66 MB before and 136 MB after (about 18
   MB each; identical in both runs); after `terminate()` the four `WorkerThread` are gone.
   A worker whose file only posts one message **exits by itself** (a probe that listed
   threads afterwards saw one thread, not four: keep the worker alive with a `message`
   listener). Named comparison for Chapter 4.9 (`proc-vs-thread.mts`, 5 runs x 2):
   `fork` to first message 40.8 to 49.1 ms, Worker 21.2 to 26.6. Pool cold start in the
   lab (4 workers that each import the core): constructor 2.6 to 2.7 ms, four first jobs
   done at 131, 134, 149 ms, a warm job 0.2 to 0.3 ms (`cold.mts`, three runs).
   `new Worker(file, { name: "price-1" })`: `worker.threadName` printed `price-1`
   (docs: added v24.6.0 and v22.20.0, Linux limit 16 characters, default `WorkerThread`).
8. **Worker identity and module state** (4.2.4; `ports.mts`, `state.mts`). Main:
   `isMainThread` true, `threadId` 0, `parentPort` null. Worker: `isMainThread` false,
   `threadId` 1; a terminated worker's `threadId` is -1. `state.mts` exports a counter:
   main bumped it once and again after the worker message and read 2; the worker bumped it
   twice and a third time and read 3: **each thread evaluates the module separately**
   (1.8.3's forward pointer: one paragraph). A `workerData` object the worker mutated
   (`n` 1 to 101) was unchanged in main (`objN` 1): `workerData` is a clone.
9. **What `postMessage` clones** (4.2.5; `clone.mts`, `w-clone.mts`; output identical in
   three runs by md5). A `Map` of a `Set` arrives as a `Map` of a `Set`; a `Date` arrives
   as a `Date`; a class instance with a getter arrives as a plain `Object` with only its
   own fields (`{ amountMinor: 500 }`, the getter `label` is gone); a function throws
   `DataCloneError: () => 1 could not be cloned.` **synchronously from `postMessage`**; a
   `BigInt` and `undefined` field arrive; a cyclic object arrives with its cycle; a
   `RangeError` with `cause` arrives as an error with its `cause` and **its `stack`
   (which names a file path of the sender)**; a `Symbol` value was in the output cut off
   by `head` (the writer re-runs and prints it). The docs (read) say the same about
   classes ("instances ... cloned as plain JavaScript objects"), non-enumerable
   properties and accessors, and that a `URL` throws `DataCloneError`.
10. **Clone cost** (4.2.5; `transfer.mts`, `clone-cost.mts`). `w.postMessage` of 200,000
    small objects `{ id, sku, qty }` returned after 45.6 and 43.5 ms (the sender pays the
    serialization before returning). `structuredClone` of 400,000 one-line orders in 80
    batches of 5,000: 285 and 268 ms in total. A batch whose orders all point at the same
    `lines` array clones that array once (shared references are preserved inside one
    message): the lab generates a distinct object per order so its numbers are honest.
11. **Transfer list** (4.2.6; `transfer.mts`, twice). A 200 MB `ArrayBuffer` posted
    without a transfer list: worker saw 209,715,200 bytes, main's `byteLength` stayed
    209,715,200, round trip 254 and 256 ms. With `[buffer]` in the transfer list: worker
    saw the bytes and the first byte 7, main's `byteLength` **0**, a `Uint8Array` view made
    before the transfer had `length` 0, round trip 3 and 6 ms. Posting the detached buffer
    again: `DataCloneError: An ArrayBuffer is detached and could not be cloned.` Listing
    something that cannot be transferred (`{}`): `DataCloneError: Found invalid value in
    transferList.` Listing `c.buffer` of a small `Uint8Array c`: afterwards `c.length` 0.
    The docs (read) warn that all views over a transferred buffer become unusable, and
    that a `Buffer` from the Buffer pool is always cloned, never transferred (Chapter 4.3
    owns the pool: one forward clause).
12. **`SharedArrayBuffer` and `Atomics`** (4.2.7; `sab.mts`, `w-count.mts`, three runs).
    Four workers each add 1 to one `Int32Array` cell 1,000,000 times. Plain `cell[0] =
    cell[0] + 1`: **3,953,607, 3,946,936 and 3,645,407 of 4,000,000** (48 to 52 ms).
    `Atomics.add(cell, 0, 1)`: **4,000,000 every time** (151 to 177 ms, about three times
    longer). `typeof SharedArrayBuffer` is `function` (a global). `Atomics.wait(cell, 0, 0)`
    in a worker with a main thread that waited 200 ms and then did `Atomics.store(cell, 0,
    42)` and `Atomics.notify(cell, 0, 1)`: `notify` returned 1, the worker's `wait`
    returned `"ok"`, read 42 and had waited 172 and 174 ms. `Atomics.wait` **works on the
    main thread in Node.js** (`"timed-out"` after 50 ms; with a mismatching value
    `"not-equal"`): it blocks the loop exactly like a spin (4.2.2). `typeof
    Atomics.waitAsync` is `function`; not run.
13. **Worker events and exit codes** (4.2.8; `modes.mts`, `w-modes.mts`, twice, identical).
    `ok` (posts and ends): `online | message | exit 0`. Top-level `throw new TypeError`:
    `online | error TypeError: boom in worker | exit 1`. Top-level `await
    Promise.reject(...)`: `error Error: rejected in worker | exit 1`. `process.exit(3)`:
    `online | exit 3` (**no `error` event**: the code is the only signal). `terminate()` of
    a spinning worker after 100 ms: `exit 1`. Unbounded recursion: `error RangeError:
    Maximum call stack size exceeded | exit 1` with and without `stackSizeMb: 0.5`. A
    `Worker` with **no `error` listener** whose worker throws: the main process died
    with the worker's `TypeError` printed from `node:internal/event_target` and **exit
    code 1** (it happened by accident in `transfer.mts`: a message with the wrong shape;
    re-run on purpose for the clinic). `worker.on("exit")` is the last event; messages
    posted before it arrive before it (docs).
14. **`resourceLimits`** (4.2.8; `limit.mts`, `oom3.mts`, `oom4.mts`; **run with `env -u
    NODE_OPTIONS`**, see the finding). `w.resourceLimits` with no option:
    `{ maxYoungGenerationSizeMb: 96, maxOldGenerationSizeMb: 2048, codeRangeSizeMb: 0,
    stackSizeMb: 4 }`; with `{ maxOldGenerationSizeMb: 48, maxYoungGenerationSizeMb: 8,
    codeRangeSizeMb: 16, stackSizeMb: 2 }` it echoed those values. Inside a worker,
    `v8.getHeapStatistics().heap_size_limit` printed 128 (limits 32 + default young 96),
    76 (64 + 8 young, rounded) and 608 (512 + 96) MiB; with `NODE_OPTIONS` set it printed
    the process value (2144 or 8288) whatever the option said. A worker that pushes
    10,000-element arrays until it dies, limit 32 MB: `ERR_WORKER_OUT_OF_MEMORY` ("Worker
    terminated due to reaching memory limit: JS heap out of memory"), `exit 1`, in 80 and
    96 ms (run 2: 89 and 91), last sampled `heapUsed` 23 MB; limit 128: 234 ms, 115 MB;
    limit 16: 51 ms. **With `NODE_OPTIONS` set the same worker with a 32, 64 or 128 MB
    limit used 7,501 MB of heap and took 7.6 to 10 s** (peak RSS 8,274 MB measured with
    `process.resourceUsage().maxRSS`). `import { resourceLimits } from
    "node:worker_threads"` inside the worker returned the requested values regardless of
    `NODE_OPTIONS` (the test seam of the lab). The docs (read): the limits "only affect
    the JS engine, and no external data, including no ArrayBuffers", and "the process may
    still abort if it encounters a global out-of-memory situation".
15. **CPU-bound against I/O-bound** (4.2.2; `cpu-io.mts`, twice). Four `await sleep(100)`
    together: 101 and 100 ms. Four `async` functions that each spin 100 ms, together:
    400 and 400 ms (`async` does not make them concurrent: 1.6.4). Four workers that each
    spin 100 ms: 137 and 135 ms (the extra is worker start-up, fact 7).
16. **Everyday blockers** (4.2.2; `culprits.mts`, twice, 300,000 objects `{ id, sku, qty,
    note }`). `JSON.stringify` 99 and 97 ms (19,088,891 characters); `JSON.parse` of that
    75 and 76 ms; sorting 1,000,000 numbers with a comparator 224 and 220 ms; `readFileSync`
    of a 300 MB file 171 and 145 ms; the regular expression `/^(a+)+$/` on 26 `a`s and a
    `b`: 499 and 510 ms; on 28 `a`s and a `b`: **13,933 and 13,989 ms**. Every one of them
    is a synchronous call and blocks the loop for that long (Part 08 owns the security
    treatment of the regular expression: Chapter 8.2).
17. **Lab prototype** (4.2.10, 4.2.11; scratch `ao`). Files: `server/src/workers/price-worker.
    mts`, `server/src/workers/price-pool.mts`, `server/test/price-pool.test.mts` (7 tests),
    `server/test/fixtures/flaky-worker.mts`, `server/bin/price-demo.mts`. Workload: 400,000
    orders of one line (`quantity` 1 to 5, 1250 minor units, a distinct object each), batches
    of 5,000, `createPricer` in the worker. Demo (`price-demo.mts`, workers 1, 2, 4, 8, two
    runs each; the in-thread run first): in thread 2,650 to 2,921 ms, loop utilization 0.98
    to 0.99, **delay p99 2,651 to 2,924 ms**, 3 samples. Pool of 1: 3,165 and 3,246 ms (slower
    than in thread), utilization 0.04, delay max 3.4 to 3.5 ms. Pool of 2: 2,257 and 2,530
    ms, delay max 2.9 and 5.3. Pool of 4: 1,104 and 1,182 ms, utilization 0.11 to 0.14,
    delay max 7.6 and 7.8. Pool of 8: 1,169 and 1,178 ms, utilization 0.16 to 0.18, delay
    max 17.0 and 14.9. Sum of totals identical in every case (1,620,000,000). **Three-way
    run (`three-way.mts`, twice): in thread 2,593 and 2,547 ms, delay max 2,595 and
    2,549 ms; sliced with `setImmediate` (2,500 orders per slice, the 4.1.11 technique)
    2,572 and 2,617 ms, utilization 0.98, delay max 31.8 and 18.9 ms; pool of 4 843 and
    883 ms, utilization 0.14 and 0.12, delay max 5.7 and 6.4 ms.** Reading: the pool made
    the loop free (utilization 0.12 against 0.98) and finished in a third of the time on 4
    cores; one worker alone was slower than doing the work in place; eight workers on four
    cores did no better than four. Tests: `node --test server/test/price-pool.test.mts`
    7 of 7 pass (1.8 s); `npm test` in the scratch copy: **317 tests, 317 pass, 0 fail**
    (9.2 s; workers started under `tsx` work: the test runner's `--import` flags are
    inherited by the worker); `npm run typecheck` exit 0 (`tsc -p server` included); 18 of
    18 runs of `price-pool.test.mts` plus `loop-probe.test.mts` passed with 6 runs at once
    on 4 CPUs. The crash test uses one `await sleep(100)` only to let the replacement
    worker start (a tolerance, see Notes).
18. **Prototype findings that shape the lab and the clinic.** (a) A first version of the
    `close()` test failed with `Error: pool is closed` and a `PromiseRejectionHandledWarning`:
    `close()` rejects the queued job synchronously, and the test attached `assert.rejects`
    **after** `await pool.close()`, so the rejection had no handler when it happened (an
    unhandled rejection: 1.6.4). Fix: attach every handler before the call that causes
    the rejection (`const waiting = assert.rejects(pool.run(...), /pool is closed/)`; then
    `await pool.close()`; then `await waiting`). Clinic case (4.2.12). (b) A first version of
    the memory-limit test used a worker that allocates until `resourceLimits` stops it: it
    took 10.9 s under `npm test` in the sandbox because of the `NODE_OPTIONS` override (fact
    14). Replaced by a test that asks the worker for its `resourceLimits` (4.2.10). (c)
    `worker.on("error")` fires before `"exit"`; the pool rejects the in-flight job on
    `error` (with the error as `cause`) and replaces the worker on `exit`; rejecting on
    `exit` too is harmless because a promise settles once. (d) The worker builds its pricer
    from `workerData` (a plain `PricingPolicy`) because **functions cannot be sent**
    (fact 9): `now` and `log` are created inside the worker.
19. **Other worker facts** (4.2.4, 4.2.8, 4.2.9). `await using w = new Worker(...)` ended
    the worker at the end of the block (docs: `worker[Symbol.asyncDispose]()` added v24.2.0
    and v22.18.0, "calls `worker.terminate()`"). `w.performance.eventLoopUtilization(e1,
    e0)` over 300 ms of work and 300 ms idle: 0.5 (twice): the 4.1.8 tool also works
    **per worker**. `w.cpuUsage()` returned `{ user, system }`; `w.getHeapStatistics()`
    returned the V8 fields (docs: added v24.0.0 and v22.16.0; both `Promise`s). `name:
    "price-1"` (fact 7).
20. **Worker file path rules** (4.2.4, clinic; `relpath.mts`). `new Worker("./hello-w.mts")`
    run from another directory: an `error` event, code `MODULE_NOT_FOUND` ("Cannot find
    module '<cwd>/hello-w.mts'"): a string path is resolved against the **current working
    directory**, not the file that calls `new Worker`. `new Worker("hello-w.mts")`: a
    **synchronous** `TypeError [ERR_WORKER_PATH]` ("must be an absolute path or a relative
    path starting with './' or '../'"). `new Worker(new URL("./hello-w.mts",
    import.meta.url))`: works from any directory. The docs (read) state the same three
    rules.
21. **`MessageChannel`** (4.2.5; `ports.mts`, `w-ports.mts`, `port-alive.mts`, 3 runs by
    md5). A port can travel in `workerData` if it is also in the `transferList` Worker
    option; the worker answered through it (`worker 1 echoes ping`) and called
    `port.close()`; the main side saw the `close` event. A `port.on("message")` listener
    **keeps the process alive** (a timer fired at 100 ms, the port was closed at 300 ms,
    `beforeExit` fired once after that; `unref()` was not run: the docs name it).
22. **`dns.resolve4("localhost")`** printed `ENOTFOUND` while `dns.lookup("localhost")`
    printed `127.0.0.1` (4.2.3, one sentence; the docs say `resolve*` ignores `/etc/hosts`
    and always queries the network; the sandbox has no resolver: "observed here").

Not verified (the book says "not run" where a section needs the claim): behaviour on
Node.js 26.15.1 or any other version; Windows or macOS (thread naming, the
`UV_THREADPOOL_SIZE` in-process rule); the libuv threadpool documentation (not fetched);
how `fs` and `zlib` split their pool jobs (fact 3 is an inference); `dns.resolve*` under a
saturated pool (no network); `Atomics.waitAsync`; `worker.postMessageToThread`;
`unref()` of a worker or port in a run; SharedArrayBuffer in browsers; the cost of a
worker's `name` option; piscina (no version asserted, not installed); AsyncResource in a
pool; whether `maxYoungGenerationSizeMb` alone changes anything observable; the ECMAScript
text for `Atomics` (not fetched: name tc39.es/ecma262 as "not fetched" in further reading).

## Sections (15)

| # | Section | File | Anatomy item | Words |
| --- | --- | --- | --- | --- |
| 1 | Why this matters, objectives, prerequisites | 4.2.01-why-this-matters.md | 1, 2 | 240 |
| 2 | CPU-bound and I/O-bound: what blocks the loop | 4.2.02-cpu-bound-io-bound.md | 3 | 420 |
| 3 | The libuv thread pool: what runs there and what happens when it is full | 4.2.03-libuv-thread-pool.md | 3 | 680 |
| 4 | Worker threads: creating one, its own loop and its own modules | 4.2.04-worker-threads.md | 3 | 510 |
| 5 | Messages: `MessagePort`, `postMessage` and the structured clone | 4.2.05-messages-structured-clone.md | 3 | 440 |
| 6 | The transfer list: moving instead of copying | 4.2.06-transfer-list.md | 3 | 340 |
| 7 | `SharedArrayBuffer` and `Atomics`: sharing memory | 4.2.07-shared-memory-atomics.md | 3 | 400 |
| 8 | When a worker fails: errors, exit codes and `resourceLimits` | 4.2.08-errors-exit-limits.md | 3 | 510 |
| 9 | A worker pool: why, and how a small one works | 4.2.09-worker-pool.md | 3 | 470 |
| 10 | Guided lab A: the pricing worker and its pool | 4.2.10-lab-pricing-pool.md | 4 | 510 |
| 11 | Guided lab B: measuring the pool with the loop probe | 4.2.11-lab-measure-pool.md | 4 | 400 |
| 12 | Common mistakes and debugging clinic | 4.2.12-common-mistakes.md | 5 | 280 |
| 13 | Exercises (6) | 4.2.13-exercises.md | 6 | 180 |
| 14 | Interview (12) and quiz (9) | 4.2.14-interview-quiz.md | 7, 8 | 420 |
| 15 | Summary, cheat sheet, answer key | 4.2.15-summary-answer-key.md | 9, 10 | 600 |

Total 6,400 prose words (headings count), the Part plan budget; hard cap 7,000. Section
ceilings are +10% of the target; the sum of the ceilings is 7,040, so writers land on
target and the orchestrator trims before the chapter passes 7,000 (4.1 ended at 6,982
after review, 3.8 to 3.11 at 6,998, 6,985, 6,923 and 6,510). Shape as 4.1: eight core
sections (2 to 9), two labs, clinic, exercises, one questions file and one answers file
(4.1.14, 4.1.15). If the chapter lands over 6,900 after the writers return, trim 4.2.3
(the `fs` and `zlib` paragraph, fact 3) first, then 4.2.8, then 4.2.2's table. No section
may be merged away to save words: 4.2.5 to 4.2.7 each teach one mechanism.

### Section detail

Each core section follows the nine teaching steps of course/style-guide.md section 2; a
step that does not apply gets one sentence. Examples live in `examples/4.2/` (small,
runnable with `node file.mts` from the repository root, type-checked by `npm run
typecheck:examples`, no import of `acme-orders`: decisions.md 2026-11-19); workers in
examples are `.mts` files loaded with `new URL("./name.mts", import.meta.url)` and sit
beside the script that starts them, so the `typecheck:examples` glob finds both. Every
`examples/4.2/*.mts` that prints has its saved `*-output.txt` (and `-output-run1.txt` where
timings vary), a pasted `text` block equals the saved file line for line, and a check
script maps every block to a file (4.1 and 3.10 practice). Scripts that need a fixed
port follow `examples/4.1/probe-lib.sh` (kill by group id, never `pkill`, wait for one
pid, never a bare `wait`, `curl` check before and after, bounded waits); none of the
planned examples needs one (they listen on port 0 and talk to themselves). Reserved ports
if a section later does need one: **3611 to 3614** (4.1 used 3601 to 3606). Thread
listings read `/proc/self/task` (Linux only: the book says so, as 4.1.2 does). Memory-limit
examples run as `env -u NODE_OPTIONS node ...` and the saved output says so in its first
line (the `$ ` command line is the contract of style-guide section 9).

1. Why this matters, objectives, prerequisites (240). Scenario: Acme Orders reprices the
   whole catalogue after a currency rate change; the first version prices 400,000 orders
   in one request handler; the health check from Section 3.7.10 (and the `/ping` of 4.1.1)
   times out for the length of the loop and the same handler cannot use more than one of
   the machine's four cores. State no number as a conclusion: 4.2.11 prints them (2.5
   to 2.9 s in place, 0.84 to 1.2 s through four workers, fact 17). Six questions, each a
   question a later section runs: what exactly blocks the loop and what does not (4.2.2);
   which of Node's own calls already run on other threads and what happens when those
   threads are busy (4.2.3); how do I run my own JavaScript on another thread (4.2.4);
   how does data get there and back, by copy, by move or shared (4.2.5 to 4.2.7); what
   happens when a worker fails or uses too much memory (4.2.8); what does a pool of
   workers buy and cost (4.2.9 to 4.2.11). Six objectives (classify a task as CPU-bound or
   I/O-bound and say which fix fits; name what runs on the libuv pool and show it
   saturate; start a `Worker` and exchange messages; choose clone, transfer or shared
   memory for a payload; handle `error` and `exit` and set `resourceLimits`; build and
   measure a worker pool). Prerequisites as above. Chapter heading, `::: version` box
   (Node.js 26.14.0 with "v26.15.1 current, pin kept (versions.md)", TypeScript 6.0.3,
   @types/node 26.6.6, tsx 4.23.15 (used by `npm test` only), the machine: 4 CPUs
   (`os.availableParallelism()` 4: the clause "node:os is Chapter 4.5"), and the
   `NODE_OPTIONS` sentence: "if your shell sets `NODE_OPTIONS` with a memory flag it
   overrides a worker's `resourceLimits` (docs; fact 14)"). The Linux-only sentence for
   thread listings. The sentence "every timing is one machine's; the speed-up the book
   shows is the speed-up four cores allow". No terms; no run output here.

2. CPU-bound and I/O-bound: what blocks the loop (420). Motivation: 1.6.2 said a long
   synchronous job freezes everything; 4.1 measured the freeze; the fix depends on what
   the task is waiting for. Intuition: a cook chopping (hands busy: more hands help) against
   a cook waiting for the oven (hands free: more hands do not help). Defines **CPU-bound**
   (the time is spent computing in JavaScript or native code on a thread; more threads,
   up to the cores, shorten it) and **I/O-bound** (the time is spent waiting for the
   operating system, disk or network; the thread is free meanwhile: concurrency, not
   threads, shortens it). Run `examples/4.2/cpu-io.mts` (fact 15): 4 sleeps 100 ms,
   4 spinning `async` functions 400 ms, 4 workers about 136 ms (forward to 4.2.4). Print
   the everyday blockers table from `culprits.mts` (fact 16; a table is allowed: it
   compares). Say the three families of remedy in one paragraph each at most: do less
   per turn (slice with `setImmediate`, 4.1.11), run it elsewhere in the process (the
   pool 4.2.3, workers 4.2.4), run it in another process (a process is heavier than a
   thread: 40 to 49 ms against 21 to 27 ms to first message, fact 7, "Chapter 4.9").
   What-ifs: the same loop as a `for` with `await` of a resolved promise per iteration
   (still blocks between turns? **run it; do not assert**). Common mistake: "it is
   `async`, so it does not block" (fact 15, 1.6.4). The regular expression row: say
   26 against 28 characters (0.5 s, 14 s) and "Chapter 8.2" for the security view.
   Trade-off: a worker does not help an I/O-bound task (docs: "They do not help much with
   I/O-intensive work", read); a worker for a 0.2 ms task loses to the clone and message
   cost (4.2.5, 4.2.11). Performance: utilization against delay, cross-reference 4.1.8
   (no redefinition). Security: input size limits are Chapter 8.x (forward clause).
   Testing: shapes with margins (4.1 rule). `::: version`: none new (the timings are
   26.14.0, 4 cores). Terms: CPU-bound, I/O-bound (two rows). Cross-references: blocking
   the event loop 1.6.2, `async` 1.6.4, `setImmediate` 4.1.6, slicing 4.1.11, ELU and
   delay 4.1.8.

3. The libuv thread pool: what runs there and what happens when it is full (680).
   Motivation: 4.1.4 showed four `libuv-worker` threads appear after the first file read
   and promised the design here; the pool is shared by unrelated features, so a slow
   job in one starves another. Intuition: four clerks behind one counter and a single
   queue (4.1.4's reception desk now with the queue visible). Defines **libuv thread
   pool** (a fixed set of threads, created on first use, that libuv uses to run blocking
   system calls and some CPU work for Node's asynchronous APIs and hands the result
   back to the loop as a callback; one pool per process, shared by the main thread and
   by worker threads: fact 6) and **`UV_THREADPOOL_SIZE`** (the environment variable that
   sets its thread count; default 4; set it before the process starts: fact 5).
   "What uses the pool" comes from the docs (cli page, read): all `fs` calls except the
   watcher and the explicitly synchronous ones, asynchronous `crypto` functions such as
   `pbkdf2`, `scrypt`, `randomBytes`, `randomFill`, `generateKeyPair`, `dns.lookup`, and
   all `zlib` calls except the synchronous ones; "what does not": sockets, timers and
   `dns.resolve*` (docs, read; the lab's server request of fact 4 went through at 14 to
   23 ms while the pool was full). Runs: `examples/4.2/waves.mts` (fact 2: sizes 1, 2, 4
   with 8 `pbkdf2` jobs, a table of completion times; say "`pbkdf2` is only a stand-in for
   any pool call that takes 190 ms: Part 08 owns `node:crypto`"; **say why `fs` and
   `zlib` are not the example** (fact 3, observed results arrive together; the cause is an
   inference)); `examples/4.2/starve-pool.mts` (fact 4: the 6-byte `readFile` and the
   `dns.lookup` wait 165 ms behind four 190 ms jobs and 4 to 5 ms without them, the local
   `http.get` does not wait; with `UV_THREADPOOL_SIZE=8` 9 ms; "an HTTP server,
   Chapter 4.7"; "`node:dns`, Chapter 4.7"); `examples/4.2/set-size.mts` (fact 5: before
   first use 6, after 4, docs say not guaranteed, observed caps 1024 and floor 1: "observed,
   libuv docs not fetched"); `examples/4.2/shared-pool.mts` (fact 6: workers share the
   one pool: four workers with one job each at size 1 finished 193, 390, 568, 771 ms).
   What-ifs: size 8 on 4 cores for CPU jobs (fact 6: 16 jobs, the same four waves,
   760 to 815 ms: the cores are the limit); `dns.resolve4("localhost")` ENOTFOUND
   against `lookup` (fact 22, one sentence). Common mistakes: believing every `async`
   call runs on its own thread (4.1.4: sockets do not); raising `UV_THREADPOOL_SIZE` to
   fix a CPU-bound route; setting the variable inside the program after start-up. Trade-
   off: raising the size helps when pool jobs wait (disk, network file systems, DNS) and
   not when they compute; a size above the core count only adds threads; the memory of
   an idle thread is not measured (**say so**). Performance: a canary (a 6-byte
   `readFile` timed on a schedule) measures pool queueing without any library: the
   exercise ex-canary and a sentence; no built-in pool queue metric is claimed (**not
   verified: say "I found none in the docs I read"**). Security: none. Testing: pool
   saturation is shown by completion-time shapes (the second wave starts after the first
   ends), never exact times. `::: version`: default 4 and the in-process caveat are the
   26.14.0 docs; `docs.libuv.org` was not fetched (HTTP 403 from the proxy). Terms:
   libuv thread pool, `UV_THREADPOOL_SIZE` (two rows), pool saturation (named in prose;
   third row amendment). Cross-references: 4.1.4 (threads listing, handles and
   requests), 4.1.5 (the poll phase is where a pool job's result arrives: **one sentence,
   from 4.1.5's text; the writer reads it first**).

4. Worker threads: creating one, its own loop and its own modules (510). Motivation:
   the pool runs Node's code; for your JavaScript you need your own thread. Intuition: a
   second kitchen with its own cook, own stove (loop) and own recipe books (module map),
   connected by a hatch (messages). Defines **Worker (`worker_threads`)** (a thread that
   runs its own JavaScript with its own V8 isolate, event loop, heap and module map;
   created with `new Worker(file, options)`; talks to its creator only by messages) and
   **`workerData`** (the value, cloned, that the creator passes in the options and that
   the worker reads from `node:worker_threads`). Names `isMainThread`, `parentPort`
   and `threadId` in the same pass. Runs: `examples/4.2/hello-worker.mts` + `w-hello.mts`
   (workerData in, message out, events online/message/exit); `examples/4.2/worker-cost.mts`
   (fact 7: 21 to 29 ms to the first message, 4 live workers `WorkerThread` x4, RSS 66 to
   136 MB, no new `libuv-worker`; the worker that posts and ends exits by itself);
   `examples/4.2/module-state.mts` (fact 8: counter 2 in main, 3 in the worker; the
   `workerData` mutation not visible: the paragraph 1.8.3 promised: "worker threads have
   their own module map"); `AsyncLocalStorage`: one sentence "a worker has its own
   store and nothing in the main thread's store reaches it; Chapter 4.6 shows the loss"
   (no code). Path rules (fact 20: URL from `import.meta.url`; a string is relative to the
   working directory and needs `./`; `ERR_WORKER_PATH` is synchronous, `MODULE_NOT_FOUND`
   arrives as an `error` event). A `.mts` worker file runs by type stripping like any
   `.mts` file (fact 7; the book says "as the main thread does"). What-ifs: `name:
   "price-1"` and `worker.threadName` (docs: v24.6.0 and v22.20.0; Linux 16 characters);
   `await using` a worker (fact 19: `Symbol.asyncDispose` v24.2.0 and v22.18.0 calls
   `terminate()`; cross-reference 1.7.7). Common mistakes: relative string path (fact
   20); waiting for a worker that already exited; expecting `process.exit()` in a worker
   to end the program (docs: "just the single thread", read; fact 13). Trade-off:
   a Worker costs about 22 ms and 18 MB (this machine) and shares the pool (fact 6): use
   few, long-lived ones (4.2.9); a worker does not isolate crashes the way a process does
   (a native crash takes the process: **docs say the process may abort on a global
   out-of-memory; not run**). `process.env` is a copy (docs; **not run**). Security: a
   worker is not a sandbox (same process, same rights; one sentence, no run). Testing:
   workers are asserted by message and event, not by timing. `::: version`: `Worker`
   is stable since v12.11.0 (docs: "no longer experimental"), `threadName` v24.6.0,
   `asyncDispose` v24.2.0. Terms: Worker (`worker_threads`), `workerData` (two rows).

5. Messages: `MessagePort`, `postMessage` and the structured clone (440). Motivation:
   threads cannot share objects, so everything crossing is copied by a fixed algorithm
   that has rules and a price. Intuition: faxing a document: the receiver gets a copy,
   not the original, and the fax machine rejects what cannot be faxed. Defines
   **`MessagePort`** (one end of an asynchronous two-way channel; a `MessageChannel`
   creates two linked ports; a Worker has a built-in pair, `parentPort` on the worker
   side; ports are `EventTarget`s in Node 26: docs `v14.7.0`) and **`postMessage`**
   (copies a value to the other end with the structured clone algorithm; 1.3.6 owns the
   algorithm and `DataCloneError`; this section teaches the rule as `postMessage`
   applies it). Runs: `examples/4.2/clone.mts` (fact 9: Map/Set/Date/cycles/BigInt arrive;
   a class instance becomes a plain object without its getter; a function throws
   `DataCloneError` synchronously; an `Error` arrives with `cause` and **a stack naming
   the sender's file path**: a log or response that forwards it leaks a path: one
   sentence, Chapter 8.x); `examples/4.2/channel.mts` (fact 21: a port inside `workerData`
   plus `transferList`, an echo, `close`; a listening port keeps the process alive).
   Cost: fact 10 (200,000 small objects: `postMessage` returned after 44 to 46 ms; 400,000
   one-line orders cloned in 270 to 285 ms in all: the sender pays, which is why the lab
   batches). Shared references inside one message clone once (fact 10: so the lab's
   workload uses distinct objects). What-ifs: send the same value twice; send an object
   with a method (the lab's pricer cannot be sent: it is built inside the worker from
   plain `PricingPolicy`, 4.2.10). Common mistakes: sending a class instance and
   calling a method on the other side; sending a huge array of small objects per job
   (the clone costs more than the work for small jobs: 4.2.11 measures); forgetting that
   the clone has no link back (a mutation on one side is invisible: fact 8). Trade-off:
   copy is safe and simple; its cost grows with the size of the value (next section
   removes it for binary data). Security: the clone copies exactly what the value
   holds; a secret in a message exists in two heaps (no run: one sentence). Testing:
   assert on the received value, not on timing. `::: version`: the clone's accepted types
   are the 26.14.0 docs' list (read: Histogram, X509Certificate, CryptoKey, KeyObject,
   BlockList, FileHandle are named there; **not run**). Terms: `MessagePort`,
   `postMessage` (two rows; `MessageChannel` inside the first). Cross-references: 1.3.6
   `structuredClone`, `DataCloneError`; `EventTarget` 1.7.5; `EventEmitter` is Chapter 4.6
   (the Worker object is one: "an `EventEmitter`, Chapter 4.6", Part plan section 4).

6. The transfer list: moving instead of copying (340). Motivation: copying 200 MB to
   a worker costs 254 ms on the sender's thread (fact 11). Intuition: handing over the
   original instead of faxing it: you no longer have it. Defines **transfer list** (the
   second argument of `postMessage`: objects listed there are moved, not cloned; the
   sender's copy becomes unusable (detached: `byteLength` 0); an `ArrayBuffer` and a
   `MessagePort` are transferable). One sentence: "an `ArrayBuffer` is a block of raw
   bytes, Chapter 4.3". Runs: `examples/4.2/transfer.mts` (fact 11: 254 ms to 3 ms and
   `byteLength` 0, `view.length` 0, the `DataCloneError` for a detached buffer and for an
   invalid list entry; the transferred buffer coming back from the worker in the lab is
   4.2.10). What-ifs: a view's buffer (fact 11: `c.length` 0); the docs' warning that all
   views over a transferred buffer die; a `Buffer` from the pool is always cloned, never
   moved (docs, read: Chapter 4.3 owns the pool; one clause). Common mistake: reading
   the buffer after transferring it. Trade-off: transfer for large binary payloads and
   for results (the lab returns its totals as a transferred `Float64Array`); not for small
   values, where a copy is cheaper than thinking; shared memory (4.2.7) when both sides
   must keep using it. Performance: fact 11 (copy about 1.3 GB/s here, transfer
   independent of size: **say "one size measured"**). Security/testing: a detached
   buffer fails loudly; assert `byteLength === 0` after. `::: version`: none new. Terms:
   transfer list (one row). Cross-references: Chapter 4.3 (`ArrayBuffer`, Buffer pool).

7. `SharedArrayBuffer` and `Atomics`: sharing memory (400). Motivation: neither copy
   nor move lets two threads work on one block while both are running (a progress counter,
   a flag to stop, a lookup table). Intuition: a whiteboard both kitchens can write on:
   fast, and two people writing the same cell lose each other's update. Defines
   **`SharedArrayBuffer`** (a block of raw bytes that every thread that receives it sees;
   created in one thread, posted to another without a transfer list; shared, not
   copied) and **`Atomics`** (the global object of operations that read and change a
   shared integer cell as one indivisible step: `add`, `load`, `store`, `wait`,
   `notify`). Also defines in prose **lost update** (two threads read the same old value
   and both write old + 1; the language-level race of 1.6.7 now has a real cause) as a
   row amendment. Runs: `examples/4.2/shared-counter.mts` + `w-count.mts` (fact 12: plain
   increments 3.65 to 3.95 million of 4 million, `Atomics.add` exactly 4,000,000 and about
   three times slower: both numbers; print all three runs' plain results); `examples/4.2/
   wait-notify.mts` (fact 12: a worker sleeps in `Atomics.wait` until the main thread
   stores 42 and notifies: `"ok"`, waited 172 ms). What-ifs: `Atomics.wait` on the main
   thread works in Node.js and blocks the loop (fact 12; do not do it, 4.2.2);
   `Atomics.waitAsync` exists (`typeof`: not run). Common mistakes: plain `+=` on shared
   memory; assuming the sum is wrong "sometimes only". Trade-off: shared memory removes
   copy cost and adds a class of bugs a copy cannot have; prefer messages and transfer;
   use shared memory for counters, flags and fixed-layout tables only. Performance: fact
   12 (atomic about 3x slower per operation here: **one machine, one pattern**). Security:
   browsers restrict `SharedArrayBuffer` (**not run, not claimed**). Testing: a lost-update
   test needs several runs; the check script asserts `got <= expected` for plain and
   `=== expected` for atomic. `::: version`: none. Terms: `SharedArrayBuffer`, `Atomics`,
   lost update (three rows). Cross-references: race condition 1.6.7 (no redefinition of
   it: the glossary row stays; `lost update` is the shared-memory case).

8. When a worker fails: errors, exit codes and `resourceLimits` (510). Motivation: a
   worker can throw, exit, be killed or run out of memory, and each looks different to
   the creator. Intuition: the second kitchen's alarm panel: a fire (error), a closed
   door (exit), the manager pulling the plug (terminate). Defines **`resourceLimits`**
   (the Worker option that caps the JavaScript engine's memory for that thread:
   `maxOldGenerationSizeMb`, `maxYoungGenerationSizeMb`, `codeRangeSizeMb`,
   `stackSizeMb`; reaching a limit terminates the worker; it does not cap `ArrayBuffer`s:
   docs). Runs: `examples/4.2/modes.mts` (fact 13: the event sequence per failure mode
   as a table: throw, rejected top-level `await`, `process.exit(3)` with no `error` event,
   `terminate()` exit 1, stack overflow `RangeError`); `examples/4.2/limits.mts` run as
   `env -u NODE_OPTIONS node examples/4.2/limits.mts` (fact 14: defaults, echo, 32 MB limit:
   `ERR_WORKER_OUT_OF_MEMORY` in about 90 ms at 23 MB; the code and `exit 1`);
   `examples/4.2/limits-override.mts` **only if the writer can run it safely**: the
   with-`NODE_OPTIONS` run climbed to 7.5 GB; the plan **forbids running it in the
   book's saved output** (risk 1): the section quotes the docs sentence and the plan's
   observed 7.5 GB as "observed once, not saved". The seam inside the worker: `import {
   resourceLimits } from "node:worker_threads"` (fact 14). The unhandled `error`
   (fact 13: the process dies with the worker's error and exit 1): shown as the clinic
   case (4.2.12) with a forward pointer, here one sentence. What-ifs: `worker.terminate()`
   returns a promise and `exit` code 1; per-worker `performance.eventLoopUtilization`
   (fact 19, 4.1.8's tool applied to a worker: 0.5 for half busy), `cpuUsage` and
   `getHeapStatistics` (docs: v24.6.0 and v24.0.0; one sentence each, 4.10 uses them).
   Common mistakes: no `error` listener (clinic); treating `exit 0` as success of the
   job; setting `resourceLimits` and testing it with a runaway allocation under a shell
   that sets `--max-old-space-size` (fact 14: the override). Trade-off: limits protect
   the process from one runaway job at the price of killing that worker and the jobs
   on it (a pool replaces it, 4.2.9); a limit too small is a worker that cannot start
   ("small values may lead to unusable Worker instances", docs for `stackSizeMb`).
   Security: limits are availability protection, not isolation. Performance: none
   measured. Testing: assert the limits the worker sees, never an OOM (lab test 4).
   `::: version`: the `NODE_OPTIONS` override (docs; fact 14), the defaults printed by
   26.14.0 (`96`, `2048`, `0`, `4`), `--max-old-space-size` meaning is Chapter 4.11's
   (one forward clause; and the **fact 1 correction** that the default main heap limit on
   this machine without the flag was 2144 MiB: say it here in one sentence because the
   book's 4.1.3 printed 8288 under the sandbox flag: the correction is recorded in the
   4.1 review, not edited in 4.1 by 4.2's writer). Terms: `resourceLimits` (one row).
   Cross-references: errors and `cause` 1.7.2, 1.7.3; unhandled rejection 1.6.4; heap and
   garbage collection 1.9.2; `process.exit` and exit codes are Chapter 4.5 (named here as
   "the worker's own exit code").

9. A worker pool: why, and how a small one works (470). Motivation: creating a worker
   per task costs about 22 ms and 18 MB (fact 7) and an unbounded number of them
   exhausts memory; a warm job costs 0.2 ms (fact 7, lab). The docs say the same
   ("use a pool of Workers ... otherwise the overhead of creating Workers would likely
   exceed their benefit", read). Intuition: a taxi rank: a fixed number of cars wait,
   passengers queue when all are out. Defines **worker pool** (a fixed number of
   long-lived workers plus a queue; `run(job)` gives the job to an idle worker or
   queues it; a worker runs one job at a time; the result settles a promise; a crash
   rejects the job and the pool replaces the worker; `close()` ends everything). Teach
   the design in prose with a four-step diagram, **Figure 4.2.1** (ASCII: caller ->
   queue -> idle worker -> reply; `<= 90` columns, only `+ - | / \ < > ^ v * =`):
   (1) job ids so a reply finds its job, (2) a `Pending` record holding `resolve` and
   `reject`, (3) `dispatch()` called after `run` and after every reply, (4) `error`
   rejects the in-flight job, `exit` replaces the worker, `close()` rejects the queue.
   The pool is a **concurrency limit** (1.6.7's idea implemented with threads). Sizing
   run (fact 17: sizes 1, 2, 4, 8 on 4 cores: 3.2 s, 2.3 to 2.5 s, 1.1 to 1.2 s, 1.2 s
   against 2.7 s in place): the result of the lab, printed in 4.2.11 and **referenced**
   here, not duplicated; this section states the rule "start with the core count minus
   what else runs" as an opinion with the reason and the 4.2.11 numbers as evidence.
   piscina: "a library that provides a pool (not installed, version not verified)"; the
   hand-written pool exists so the mechanism is visible, "Part plan: piscina named only".
   `AsyncResource` for pool tasks: named (docs recommend it; Chapter 4.6). Common
   mistakes: a pool with an unbounded queue (memory: a bounded queue and a `queue is
   full` rejection are the exercise); sending the pool a job per order (clone cost); no
   `close()` (the process stays alive: workers keep it running: **run it in the lab's
   test or the clinic and say what the run printed**). Trade-off: pool against slicing
   (4.1.11: slicing leaves utilization at 0.98, fact 17), against a process (4.9).
   Performance/security: the pool keeps the main thread free, not the machine: four
   workers on four cores starve other processes (opinion, flagged). Testing: queue shape
   (busy and queued counts, lab test 5) instead of timing. `::: version`: none. Terms:
   worker pool (one row). Cross-references: concurrency limit 1.6.7, `await using` 1.7.7
   (the lab pool exposes `close()`; `Symbol.asyncDispose` is the exercise), Chapter 4.9.

10. Guided lab A: the pricing worker and its pool (510). Plan row 4.2 of the Part plan,
    with the deviations below. Starting state: `acme-orders` after 4.1: `npm test` 310
    pass, `npm run typecheck` clean (print both runs first; the real numbers come from the
    run). The `package.json` glob already contains `server` (4.1.10): **no
    `package.json` change in 4.2**. Steps: (1) `server/src/workers/price-worker.mts`: reads
    `workerData` as a `PricingPolicy`, builds `createPricer` with `now: () => Date.now()` and
    a no-op `log` (functions cannot cross: fact 18d), answers `{ id, orders }` messages with
    `{ id, totals: Float64Array }` transferring `totals.buffer`, catches a pricing error and
    answers `{ id, error: { name, message } }` so a bad line rejects one job and the worker
    lives (the 1.7.2 split between a failed job and a crashed worker); exports the message
    types; throws at once if `parentPort` is null. (2) `server/src/workers/price-pool.mts`:
    `createPricePool({ policy, size = availableParallelism(), resourceLimits, workerUrl,
    maxRestarts = 3 })` returning `{ run(orders), stats(), close() }`; `stats()` is `{ size,
    busy, queued, completed, restarts }`; error and exit handling as fact 18c; `close()`
    sets a flag, rejects the queue with `pool is closed`, terminates all workers and waits;
    `workerUrl` is the seam that lets a test substitute a misbehaving worker (named in
    prose as a design decision). (3) `server/test/fixtures/flaky-worker.mts` (a worker that
    throws outside any `try` on the job `"crash"` and reports its `resourceLimits` on
    `"limits"`; its name has no `.test.` so the glob does not run it). (4) Six tests in
    `server/test/price-pool.test.mts`: (a) totals equal the in-thread `createPricer`
    results for 1,000 orders and are a `Float64Array`; (b) a negative quantity rejects
    with a `RangeError` name and the next job on the same worker succeeds, `restarts` 0;
    (c) a crashed worker rejects with message `pricing worker failed` and a `TypeError`
    `cause`, the replacement serves the next job, `restarts` 1 (a 100 ms sleep lets the
    replacement start: a tolerance); (d) `resourceLimits` reach the worker thread
    (`maxOldGenerationSizeMb` 48 read back inside the worker; **no OOM test**: fact 14,
    18b); (e) five jobs on two workers: right after submission `busy` 2 and `queued` 3,
    after all settle `completed` 5; (f) `close()` rejects a waiting job, ends the running
    one, leaves `size` 0 and refuses new work, **with every `assert.rejects` attached before
    `close()`** (fact 18a). (5) Run `node --test server/test/price-pool.test.mts` (plain
    Node, type stripping), then `npm test` and `npm run typecheck`: **test count after this
    section 316** (310 + 6; the writer runs it). Why the pool takes a `PricingPolicy` and
    not a pricer: only data crosses. What-ifs: a pool of 1 (fact 17: slower than in
    place, utilization 0.04); `maxRestarts: 0` with the crash fixture (`pool has no workers`?
    **run it and print what the pool does**: the prototype's behaviour after the last
    worker is gone is `run` queuing forever: the writer decides one of two fixes, a
    rejection when `slots.length === 0 && !closed`, and records which); unhandled
    `error` is not possible here because the pool always attaches one. Common mistakes:
    the clinic's. Trade-off: unbounded queue; no per-job timeout (exercise ex-timeout);
    totals only, not full quotes (Chapter 4.3 widens the payload to a frame). Testing: the
    list above. Creates: `acme-orders/server/src/workers/price-worker.mts`,
    `acme-orders/server/src/workers/price-pool.mts`,
    `acme-orders/server/test/price-pool.test.mts` (6 tests here, a seventh in 4.2.11),
    `acme-orders/server/test/fixtures/flaky-worker.mts`. Terms: none new. The book code
    is the file, byte for byte (title line `// file: acme-orders/server/...`), lines at most
    90 characters (the prototype's two longest lines need wrapping: the writer checks).

11. Guided lab B: measuring the pool with the loop probe (400). Creates
    `server/bin/price-demo.mts` (usage `node server/bin/price-demo.mts [workers] [orders]`:
    prints cores and workers; runs, in this order, the work in place, sliced with
    `setImmediate` (the 4.1.11 technique, copied in a line, not imported) and through the pool
    of N workers; prints each as `label (ms)` plus the `startLoopProbe().report()` JSON, and
    the pool's `stats()`; sleeps 30 ms after every `report()` because of the reset trap,
    4.1.8) and a seventh test. Test 7 (`server/test/price-pool.test.mts`): 60,000 orders
    priced in place and through a pool of 2 while the probe runs; asserts the in-place
    window's `delayMaxMs >= 0.8 * measured block time` and the pooled window's
    `delayMaxMs < blocked / 2` (a **relative** shape, no absolute millisecond limit; the
    comment names the reset trap and the warm-up job before measuring); prototype: passed
    18 of 18 under load. Run: `node server/bin/price-demo.mts 4 400000` twice and the sizes
    1, 2, 4 and 8 once each (fact 17: in place 2.5 to 2.9 s, delay 2.5 to 2.9 s; sliced 2.6
    s, delay max 19 to 32 ms, utilization 0.98; pool of 4 0.84 to 1.2 s, utilization 0.11
    to 0.14, delay max 5.7 to 7.8 ms; pool of 1 slower than in place; pool of 8 no
    better than 4). Print the table of one saved run and say the ranges of the other.
    **Reading, in this order:** (1) the pool frees the loop (utilization, delay); (2)
    it is faster only because there are four cores (about 2.4 to 3.1 times, not 4:
    cloning 400,000 orders costs 270 to 285 ms on the main thread, fact 10, and the
    results travel back); (3) a pool of one costs more than it saves except for keeping
    the loop free; (4) slicing keeps responsiveness but leaves the loop saturated (0.98)
    and takes as long as in place. Say the "does not claim a speed-up past 4 cores" rule.
    **Test count after this section: 317** (310 + 7), `npm run typecheck` clean (`tsc -p
    server`), `node --test server/test/` plain: 11 tests (core-import 1 + loop-probe 3 +
    price-pool 7), the stable-runs sentence once (18 of 18, 6 at once on 4 CPUs).
    What-ifs: batch size 500 and 50,000 (**run them and print**: the writer picks the sizes
    after one exploratory run; the prototype used 5,000 only); `await pool.run` in a
    `for` (one batch at a time: **run it**: should equal the pool of 1 in speed). Common
    mistake: asserting an absolute delay in a test (the Part plan's risk 1). Trade-off and
    forward: Chapter 4.3 replaces the array-of-lines payload with a transferred
    frame; Chapter 4.7 will call the pool from a route; 4.11 closes it on shutdown.
    Creates: `acme-orders/server/bin/price-demo.mts`; changes
    `acme-orders/server/test/price-pool.test.mts` (+1 test). Terms: none.

12. Common mistakes and debugging clinic (280). Four cases in `examples/4.2/clinic/`,
    each broken code, symptom, diagnosis, fix, and a probe script run twice (no server:
    nothing in this clinic needs a port): (a) **no `error` listener**: a worker throws,
    the whole process dies with the worker's error and exit 1 (fact 13); diagnosis: read
    the stack, find that the `Worker` has no `on("error")`; fix: listen for `error` and
    `exit` and reject the caller. (b) **string path** `new Worker("./w.mts")` that works
    from the project root and fails from another directory with `MODULE_NOT_FOUND`
    (fact 20) and `new Worker("w.mts")` with `ERR_WORKER_PATH`; fix: `new URL(...,
    import.meta.url)`. (c) **lost updates on shared memory**: plain `+=` on an `Int32Array`
    over a `SharedArrayBuffer` gives 3.65 to 3.95 million (fact 12); fix `Atomics.add`; **or**
    reading a transferred buffer (`byteLength` 0) in place of (c) if the section runs long:
    the writer picks the case the saved run reproduces and says in the progress log which
    was dropped. (d) **the rejection nobody caught**: the pool test of fact 18a, shown as
    the failing run (`Error: pool is closed`, `PromiseRejectionHandledWarning`) and the
    fixed order; diagnosis by reading when each handler was attached. The old "`UV_
    THREADPOOL_SIZE` fixes my slow route" case that 4.1.12 deferred to this chapter is
    **answered here in one paragraph** from the facts (a full pool of CPU jobs: size 8 on
    4 cores helped the 6-byte read, fact 4, and did nothing for 16 CPU jobs, fact 6).
    Output blocks are excerpts with line counts. Terms: none.

13. Exercises (6) (180). Starters in `examples/4.2/exercises/` (`ex-waves`, `ex-clone`,
    `ex-transfer`, `ex-counter`, `ex-timeout`, `ex-canary`), solutions in
    `examples/4.2/solutions/` (same names), each with a check script (`check-NAME.mjs`,
    `SOLUTION=1` switches folders, `run-all.sh` runs starters then solutions, as 4.1.13).
    Guided: **ex-waves** (predict the completion times of 6 jobs at `UV_THREADPOOL_SIZE=2`
    then run; write the prediction first), **ex-clone** (predict which of five values
    survive a `postMessage` and in what shape, then run). Independent: **ex-transfer**
    (change a copying `postMessage` of a 64 MB `ArrayBuffer` to a transfer; the check
    asserts `byteLength 0` and a ratio of at least 5 between copy and transfer times:
    a shape, not a number), **ex-counter** (fix a lost-update counter with `Atomics`; the
    check runs it 5 times, `=== expected`). Challenge: **ex-timeout** (add a per-job
    timeout to a small generic pool in the starter: on timeout reject, terminate the
    worker and start a replacement; check: a 50 ms timeout on a spinning job rejects
    within 1 s and the next job succeeds), **ex-canary** (a `poolLatencyMs()` that times a
    6-byte `readFile`, plus a pure `isSaturated(samples, limitMs)` tested with fabricated
    numbers, no timing; a mutant set as 4.1's ex-alert). Each solution runs; the answer key
    prints the real output. Starters are copies of generic code (no `acme-orders`).

14. Interview (12) and quiz (9) (420). Questions only, in one file (as 4.1.14), each
    answerable from a printed output in 4.2.2 to 4.2.11 and referenced by section in the
    answer key. Interview (one follow-up each): CPU-bound against I/O-bound and which fix
    for which; why `async` does not mean non-blocking; what runs on the libuv pool and what
    does not; why a 6-byte file read can take 165 ms (and what to check first); the default
    pool size, how to change it and why setting it inside the program is unreliable; worker
    thread against child process against pool; what `postMessage` can and cannot copy
    and what it costs; transfer against shared memory, with the lost-update example;
    `Atomics` and why a plain `+=` loses updates; the three ways a worker ends and what the
    creator sees (`error`, `exit`, nothing); `resourceLimits` and the `NODE_OPTIONS`
    override; when a worker pool is the wrong tool (I/O-bound, small jobs, one worker, more
    workers than cores). Quiz (9, answers only in the answer key): read an event sequence
    (`process.exit(3)`); read a completion-time list and name the pool size; predict a
    `byteLength`; which of five values `postMessage` rejects; the count of
    `libuv-worker` threads after four live workers (4: the four `WorkerThread` are not pool
    threads); a counter result range; which API in a list uses the pool; what
    `new Worker("x.mts")` throws; read a `LoopReport` pair and say which run used the pool.

15. Summary, cheat sheet, answer key (600). Summary: one sentence per core section;
    cheat sheet (`text` block of about 16 lines: the pool users list, `UV_THREADPOOL_SIZE`,
    the Worker options `workerData`, `resourceLimits`, `name`, the events in order, the
    clone rules, the transfer rule, the `Atomics` operations, the pool's five rules);
    caveats collected from the 4.2.x version boxes and from "Not verified"; further reading
    as links (official only; each marked fetched or not fetched): nodejs.org
    `worker_threads` (fetched), `cli` (fetched: `UV_THREADPOOL_SIZE`), `dns` (fetched),
    `os` (fetched: `availableParallelism` v19.4.0), `perf_hooks` (fetched in 4.1), libuv
    threadpool documentation (not fetched), the HTML Standard structured clone and the
    ECMAScript `Atomics` clause (not fetched). Answer key: quiz answers with section and
    saved-file references; the six exercise solutions (code and real output); interview
    notes; forward pointers (4.3 frame payload and `ArrayBuffer`, 4.4 streams, 4.6
    `AsyncLocalStorage` across a worker, 4.9 processes, 4.10 worker diagnostics, 4.11
    closing the pool on shutdown, Part 08 `node:crypto`).

## Terms

Owns (matches course/plans/part-04.md section 3.1, rows for 4.2): CPU-bound; I/O-bound
(4.2.2); libuv thread pool; `UV_THREADPOOL_SIZE` (4.2.3); Worker (`worker_threads`);
`workerData` (4.2.4); `MessagePort`; `postMessage` (4.2.5); transfer list (4.2.6);
`SharedArrayBuffer`; `Atomics` (4.2.7); `resourceLimits` (4.2.8); worker pool (4.2.9).

Term amendments to the Part plan table (taught here and nowhere else in Part 04; recorded in
decisions.md): `pool saturation (libuv)` (4.2.3: the state in which every pool thread is
busy and new jobs wait; its own glossary row so 4.5 and 4.7 can cross-reference it) and
`lost update` (4.2.7). `MessageChannel`, `parentPort`, `isMainThread`, `threadId`,
`worker.terminate()`, `Atomics.wait`/`notify` are explained inside the rows above, not as
separate rows. Named only, never defined (their owner is later): `Buffer`, `ArrayBuffer`
(4.3), streams (4.4), `fs` beyond `readFile` (4.5), `node:os` (`availableParallelism` used
in one line with "Chapter 4.5": deviation 3), `EventEmitter`, `AsyncLocalStorage`,
`AsyncResource` (4.6), `node:http`, `node:dns` (4.7), `child_process`, `cluster` (4.9),
flame graph, worker heap snapshots (4.10), `--max-old-space-size` (4.11), `node:crypto`
(Part 08), regular expression denial of service (Chapter 8.2), piscina.

Existing glossary rows relied on (checked 2026-12-20, `course/glossary.md`): `blocking the
event loop` 1.6.2, `event loop` 1.6.2, `race condition` 1.6.7, `concurrency limit
(bounded parallelism)` 1.6.7, `structuredClone` 1.3.6, `libuv` 4.1.2, `handle (libuv);
request (libuv)` 4.1.4, `event loop delay`, `event loop utilization (ELU)` 4.1.8,
`setImmediate` 4.1.6. No existing row for CPU-bound, I/O-bound, worker, thread pool,
`postMessage`, `SharedArrayBuffer`, `Atomics`, `resourceLimits`, transfer list, worker pool,
`MessagePort` (checked by grep on 2026-12-20: the grep for "worker|thread|transfer|
CPU-bound|I/O-bound|SharedArray|Atomics" found `long task`, `main thread` (3.10, browser
sense: not the same term; 4.2.4 says "the main thread of the Node.js process" and does not
re-define it) and the two rows above).

Glossary rows to add (one per owned term, sorted, in the section that defines it): `CPU-bound`,
`I/O-bound` (4.2.2); `libuv thread pool`, `pool saturation (libuv)`, `UV_THREADPOOL_SIZE`
(4.2.3); `Worker (worker_threads)`, `workerData` (4.2.4); `MessagePort`, `postMessage`
(4.2.5); `transfer list` (4.2.6); `lost update`, `SharedArrayBuffer`, `Atomics` (4.2.7);
`resourceLimits` (4.2.8); `worker pool` (4.2.9). 15 rows. Existing rows touched: none
edited.

Cross-references (defined elsewhere, not redefined): event loop, blocking the event loop
1.6.2; `async`/`await` 1.6.4; concurrency limit, race condition 1.6.7; `structuredClone`,
`DataCloneError` 1.3.6; errors and `cause` 1.7.2, 1.7.3; `using` 1.7.7; module map 1.8.3;
heap and garbage collection 1.9.2; event loop delay and ELU 4.1.8; loop probe 4.1.11;
reset trap 4.1.8 and 4.1.12; libuv, handles and requests, threads listing 4.1.2 and 4.1.4;
`setImmediate` 4.1.6; `node:test` 1.1.7; health route 3.7.10. Forward references only (one
plain sentence, no teaching): Chapters 4.3, 4.4, 4.5, 4.6, 4.7, 4.9, 4.10, 4.11 and 8.2
(check the title of 8.2 in the progress table: "Injection & Input Handling"). Use "Chapter"
for forward references.

## Lab

Part plan row 4.2 is followed, with the recorded deviations below. `acme-orders` after 4.2
(no new dependency; `package-lock.json` unchanged; `package.json` unchanged because its
test glob already includes `server` and `typecheck` already runs `tsc -p server`; nothing
under `web/` or `web-next/` changes; `README.md` unchanged):

Lab A (4.2.10): creates `server/src/workers/price-worker.mts`,
`server/src/workers/price-pool.mts`, `server/test/price-pool.test.mts` (6 tests),
`server/test/fixtures/flaky-worker.mts`. Test count after: **316** (310 + 6).

Lab B (4.2.11): creates `server/bin/price-demo.mts`; adds the seventh test to
`server/test/price-pool.test.mts`. Test count after: **317** (310 + 7; the plan's
prototype passed 317 of 317 under `tsx`, `npm run typecheck` exit 0, fact 17).

Must already exist: `acme-orders/src/index.mts` exporting `createPricer`, `sku`,
`PricedLine` and `PricingPolicy` (the last two are exported types; inspected 2026-12-20),
`server/src/loop-probe.mts` (`startLoopProbe`, `LoopReport`), `server/tsconfig.json`,
`package.json` `exports` and test glob with `server`. All true. The worker imports the
core as `"acme-orders"` (4.1.10 decision); it runs under plain `node` and under `tsx` (fact
17). `server/bin/` already holds `loop-demo.mts`.

Examples (`examples/4.2/`, none imports `acme-orders`; each with saved `*-output.txt` and,
where timings vary, `-output-run1.txt`): `cpu-io.mts` + `w-spin.mts`, `culprits.mts`,
`waves.mts`, `starve-pool.mts`, `set-size.mts`, `shared-pool.mts` + `w-pbk.mts`,
`hello-worker.mts` + `w-hello.mts`, `worker-cost.mts` + `w-live.mts`,
`module-state.mts` + `state.mts` + `w-state.mts`, `clone.mts` + `w-clone.mts`,
`channel.mts` + `w-channel.mts`, `transfer.mts` + `w-len.mts`, `shared-counter.mts` +
`w-count.mts`, `wait-notify.mts` + `w-wait.mts`, `modes.mts` + `w-modes.mts`, `limits.mts`
+ `w-limits.mts` (run with `env -u NODE_OPTIONS`), `elu-worker.mts` + `w-busy.mts`,
`clinic/`, `exercises/`, `solutions/`, and one `probe-*.sh` per section that runs its
examples twice and saves both outputs (4.1 practice). A worker that exits by itself after
one message and a worker that stays alive are different files on purpose (fact 7).
Every example sets no port. Ports reserved but unused: 3611 to 3614.

### Deviations from the Part plan (record in decisions.md)

1. **`node:crypto` is used once, as a stand-in job** (`crypto.pbkdf2`, 190 ms) in 4.2.3
   and 4.2.13. The Part plan section 4 says `node:crypto` "never; one forward reference
   to Part 08". Reason: of the pool users the docs list, only `pbkdf2` gave clean waves
   (fact 2); `fs.readFile` and `zlib.gzip` finished in a bunch (fact 3), and `dns.lookup`
   is too fast to saturate anything. The section says in one clause that `node:crypto` is
   Part 08's and teaches nothing about hashing; no key derivation advice is given.
2. **Files beyond the Part plan's creates column**: `server/bin/price-demo.mts` (the
   "shown blocking the loop and then off the loop" part of the Part plan row needs a
   runnable demonstration with `createPricer`, as 4.1 added `loop-demo.mts`) and
   `server/test/fixtures/flaky-worker.mts` (a misbehaving worker for the crash and limit
   tests). Test count is 317: the Part plan's three tests (same totals, an error rejects,
   `close()` ends all workers) become seven: they are all there (a, c/b, f) plus
   `resourceLimits` pass-through (d), queue shape (e), a bad line keeps the worker (b)
   and the loop-probe comparison (g).
3. **`node:os` `availableParallelism()` is used in 4.2** to size the pool and print the
   core count (Part plan section 5 requires the worker chapters to print the core count).
   The Part plan gives `node:os` to 4.5 with no earlier mention allowed; 4.2 uses the call
   in one line with "`node:os` is Chapter 4.5" and defines nothing.
4. **Pool test for `resourceLimits` checks the limits the worker sees, not an OOM.** The
   Part plan row says "`resourceLimits`" without a test; a runaway-allocation test is
   unsafe when the reader's `NODE_OPTIONS` carries `--max-old-space-size` (fact 14:
   7.5 GB, 8 to 10 s; sandbox kills at 137). The OOM behaviour is an example run with
   `env -u NODE_OPTIONS`, never a test.
5. **`transfers a buffer`**: the Part plan row says the pool "transfers a buffer". In 4.2
   the *result* travels back as a transferred `Float64Array` buffer; the *input* is a
   cloned array of lines. Chapter 4.3 changes the input to a transferred frame (its Part
   plan row: "the pool from 4.2 carries a frame as a transferred `ArrayBuffer`"): 4.3's
   plan must edit `price-pool.mts` and `price-worker.mts` and say so.
6. **The `NODE_OPTIONS` finding and the 4.1.3 correction** (see above): a defect in a
   closed chapter, reported, not fixed here.
7. **Observed contradictions of folk rules are printed, not smoothed**: one worker is
   slower than doing the work in place (fact 17), a pool bigger than the core count does
   not help CPU jobs (facts 6, 17), `Atomics.wait` is allowed on the main thread of Node.js
   (fact 12).
8. **Budget:** 6,400 words, equal to the Part plan; no raise requested.
9. **Examples may use `await using`** (1.7.7) for a worker; `Symbol.asyncDispose` of a
   `Worker` is v24.2.0 and v22.18.0 (docs): the `::: version` box names it.

## Decisions taken in this plan (also in course/decisions.md)

- Section list: 15 sections (see table); mapping as 4.1.
- Pool design: fixed size (default `availableParallelism()`), FIFO unbounded queue, one job
  per worker, a bad job rejects with the worker's error name and message and the worker
  lives, a crashed worker rejects its job with the error as `cause` and is replaced up to
  `maxRestarts` (default 3), `close()` rejects queued jobs and terminates all workers.
  Result totals travel as a transferred `Float64Array`; the pricer is built in the worker
  from a plain `PricingPolicy`.
- Tests assert shapes (counts, relative delay), never an exact time and never an OOM;
  every `assert.rejects` that watches a rejection a call will cause is attached before
  the call.
- Probes that set a memory limit run with `NODE_OPTIONS` unset (`env -u NODE_OPTIONS`).
- Test counts: 316 after 4.2.10, 317 after 4.2.11.
- `crypto.pbkdf2` as the stand-in pool job (deviation 1).

## Versions

Rows of course/versions.md the `::: version` box uses (4.2.1): Node.js 26.14.0 (with the
2026-12-20 note: v26.15.1 current, pin kept), TypeScript 6.0.3, @types/node 26.6.6
(26.6.12 current, pin kept), tsx 4.23.15 (`npm test` only). New values taken from runs
and the docs, to be added by the 4.2.1 writer as a "Runtime facts checked locally
(Chapter 4.2)" block in `course/versions.md` with the command that printed each (3.6
review lesson): `os.availableParallelism()` 4 (`node -p "require('os').availableParallelism()"`);
the default libuv pool size 4 and its in-process caveat (`https://nodejs.org/api/cli.html`,
fetched 2026-12-20); the main heap default 2144 MiB with `NODE_OPTIONS` unset (`env -u
NODE_OPTIONS node -p "require('v8').getHeapStatistics().heap_size_limit/1048576"` printed
2144) and the `--max-old-space-size` override of `resourceLimits` (`worker_threads` page);
the Worker API history from `https://nodejs.org/api/worker_threads.html` (stable since
v12.11.0; `resourceLimits` v13.2.0; `name` option v19.8.0; `getHeapStatistics` v24.0.0 and
v22.16.0; `asyncDispose` v24.2.0 and v22.18.0; `threadName` and `cpuUsage` v24.6.0;
`worker.performance` v15.1.0) and `os.availableParallelism` v19.4.0 and v18.14.0
(`https://nodejs.org/api/os.html`). No new tool is installed: nothing is added to the Part
plan's "new rows" list (piscina stays "not verified").

Version-sensitive facts to flag with `::: version`: the `NODE_OPTIONS` override and the
printed `resourceLimits` defaults (4.2.8); the pool size default and the in-process rule
(4.2.3); `threadName`, `asyncDispose` and `cpuUsage` dates (4.2.4, 4.2.8); thread names
(`WorkerThread`, `libuv-worker`) and the Linux-only listing (4.2.4); the clone's accepted
types as the docs list them (4.2.5); the pool's measured timings (4.2.11: Node.js 26.14.0,
Linux, 4 CPUs).

## Docs

Fetched 2026-12-20 through the egress proxy (saved as text in the scratch folder; the
section writers re-fetch what they quote): `https://nodejs.org/api/worker_threads.html`
(200; read: the introduction and the pool advice, "Considerations when transferring
TypedArrays and Buffers", "Considerations when cloning objects with prototypes, classes,
and accessors", the Worker class notes, the constructor options including `resourceLimits`,
`name`, `transferList` and the path rule, the events `error`/`exit`/`message`/`online`,
`worker.performance`, `cpuUsage`, `getHeapStatistics`, `threadName`, `asyncDispose`, the
`resourceLimits` export), `https://nodejs.org/api/cli.html` (200; read: the
`UV_THREADPOOL_SIZE` entry with the list of pool users, default 4 and the in-process
caveat; `--max-old-space-size` interplay is in the worker page), `https://nodejs.org/api/
dns.html` (200; read: `dns.lookup()` under the hood and `dns.resolve*`), `https://nodejs.org/
api/os.html` (200; `os.availableParallelism()` added v19.4.0 and v18.14.0). Not fetched:
`https://docs.libuv.org/` (HTTP 403 from the proxy: tried once for the threadpool page;
do not retry). Not read in full: the `MessagePort` event and `ref`/`unref` text beyond
the lines quoted above, `BroadcastChannel`, `receiveMessageOnPort`, `locks`, the
`async_hooks` "Using AsyncResource for a Worker thread pool" example (Chapter 4.6's),
`Atomics` (a JavaScript built-in: the Node docs do not describe it; the further-reading
link is the ECMAScript specification, **not fetched**). Further reading in 4.2.15 lists
these URLs, each marked fetched or not fetched.

## Notes for section writers

Lessons from reviews/chapter-3.6.md to 3.11.md and 4.1 (all apply) plus the rules of this
chapter:

- **Re-run before you print.** Every number, line and ordering in the plan is one session's
  observation. Run each example into a saved file and print what the run printed. If a
  fact here does not reproduce, say what the run showed and record it in the progress log
  (the 3.10, 3.11 and 4.1 reviews found plan facts that did not).
- **`NODE_OPTIONS` first.** Before any probe that sets `resourceLimits` or reads a heap
  limit, `echo "$NODE_OPTIONS"`; if it has `--max-old-space-size`, run that probe as `env -u
  NODE_OPTIONS`. A runaway-allocation probe must carry `timeout 60` and run alone (it ate 8
  GB of the 16 GB sandbox and one run was killed with 137). Never put a runaway worker in
  a test.
- **No unmeasured claims.** No sentence about "faster in production", the cost of an idle
  worker's memory, the cost of an extra pool thread, Windows or macOS behaviour, or another
  Node.js version unless a saved run gives it. Folk rules the runs contradict are reported
  as observations (deviation 7).
- **Speed-up honesty.** The machine has 4 cores. State the core count next to every pool
  timing and never claim a speed-up beyond what the saved run shows (the plan's runs show
  about 2.4 to 3.1 times for four workers).
- Pasted blocks equal saved output line for line; the `$ node examples/4.2/x.mts` line is
  the convention (style guide section 9; memory-limit runs print `$ env -u NODE_OPTIONS
  node examples/4.2/limits.mts`). Orderings and times that vary are printed from one saved
  run and the section names the lines that may differ.
- Examples do not import `acme-orders`. Lab code (`acme-orders/server`) imports the core
  only through `"acme-orders"` and `#lib/*`, and reaches the Worker file with `new URL(
  "./price-worker.mts", import.meta.url)`.
- Tests assert shapes and margins (Part plan risk 1): counts from `stats()`, a relative
  delay, never an exact timing, never an OOM. A test that blocks the loop sleeps first
  (4.1.8) and says why in a comment. The one `sleep(100)` in the crash test is a
  tolerance for "the replacement worker has started"; a writer who can wait on the
  pool's own state instead (for example polling `stats().size` until it is back, with a
  bounded loop) should, and says so.
- Process hygiene: every Worker a probe starts is terminated; every test closes its pool
  in `finally`; a leftover worker keeps the process alive (4.2.9 says this; check with
  `timeout` on every script run). Never `pkill`; bounded waits; no bare `wait`.
- The thread listing reads `/proc` (Linux): say so where used.
- Do not use `process.exit()` in a main script to stop a probe (exit codes are 4.5's and
  4.11's); a worker's `process.exit(3)` is shown only to read its exit code (4.2.8).
- Do not teach: `Buffer`, streams, `EventEmitter` (the Worker object is one: use it
  through `on`, "Chapter 4.6"), `AsyncLocalStorage` code, HTTP beyond the probe's two
  lines, hashing, child processes, signals, containers.
- Word counts include headings; ceilings are +10% of the section target and the chapter
  hard cap is 7,000. Wrap prose at 88 columns. Code lines at most 90 characters (shell
  included). Tables only for comparisons (the blockers in 4.2.2, the wave times in 4.2.3,
  the failure modes in 4.2.8, the pool sizes in 4.2.11); at most 25% bullets and tables
  per teaching section; the cheat sheet is a code block.
- `check-refs`: forward references to Chapters 4.3 to 4.11 and 8.2 are expected (use
  "Chapter", not "Section"); the section numbers 4.2.1 to 4.2.15 are written in this
  chapter and resolve.
- Glossary: update `course/glossary.md` in each section's session, sorted; the 15 rows
  above; `main thread` (3.10) is the browser sense, so 4.2.4 says "main thread of the
  Node.js process" without a new row.
- The first section writer adds the runtime-facts block to `course/versions.md`; no other
  section edits it.

## Risks

- **Memory** (fact 14). A worker allocation probe under `NODE_OPTIONS=--max-old-space-size`
  can use most of the machine's memory and be killed (exit 137). Mitigation: `env -u
  NODE_OPTIONS`, `timeout`, run alone, never in `npm test`.
- **Timing on 4 cores.** Pool timings (4.2.11) depend on the machine and on what else runs;
  the plan's own runs spread 843 to 1,182 ms for the pool of 4. Mitigation: ranges in
  prose, shape assertions in tests, the relative-delay test (18 of 18 stable at 6 runs at
  once).
- **Worker start-up inside `npm test`.** Workers start under `tsx` (fact 17) because
  `--import` flags are inherited; if a future `tsx` version stops that, the pool tests
  fail with a module error, not a timing one: the lab says so in one sentence.
- **Test duration.** The pool test file takes 1.8 s alone; the whole `npm test` 9.2 s
  (4.1: 9.1 s): no concern.
- **Plan fact 3 is an inference** (why `fs` and `zlib` finish together): the section says
  "fits", not "is".
- **4.1.3 contains a wrong number** (8288 MiB, fact 1): reported; 4.2 does not repeat it.
- **The pool prototype's last-worker case** (all workers dead after `maxRestarts`): the
  prototype's `dispatch()` would leave later jobs queued forever (read from the code,
  not run); the lab writer must run it, choose and test a rejection (4.2.10 what-ifs).
