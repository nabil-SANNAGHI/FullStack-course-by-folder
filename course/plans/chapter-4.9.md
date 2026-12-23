# Chapter 4.9 — Child Processes, Clustering & Scaling a Node Process

Status: approved (automatic, 2026-12-22)

Part: 04. Prerequisites: 1.7.5 (`AbortController`, `AbortSignal`, `AbortSignal.timeout`: **owned
there**), 1.8.8 (`execFileSync` shown once), 4.1 (the loop, what keeps it alive 4.1.4,
event loop delay and `p99` used informally 4.1.8), 4.2 (CPU-bound against I/O-bound 4.2.2,
worker threads 4.2.4, **structured clone 4.2.5, transfer 4.2.6, `SharedArrayBuffer` 4.2.7**,
worker errors and exit codes 4.2.8, the pool 4.2.9: **none of it is re-taught**), 4.4
(backpressure, `pipeline`), 4.5 (`process.stdout` and pipes 4.5.9; `process.env`, **the exit-code
convention 0, 1, 2 in 4.5.10**, `node:os` 4.5.10; the store and its in-memory index 4.5.12),
4.6 (`'error'` event rule 4.6.3; `AsyncLocalStorage` 4.6.7, the context is lost where no `run`
frame exists 4.6.8), 4.7 (`createOrderServer`, `listen`, a socket and a port 4.7.2, the request
id 4.7.11; **4.7.2 forward-references "a cluster can share a listening socket"**), 4.8
(`loadConfig`, `ConfigError`, `createLogger`, `child`, `flush()`, `installProcessHandlers`,
`EXIT_CONFIG`, the log-only handler trap 4.8.10, `process.env` is per thread 4.8.1 forward
sentence). Forward only (one plain sentence each, "Chapter", not "Section"): 4.10 (a cluster is
where a leak shows up first; a profile per process), 4.11 (graceful shutdown: signals,
draining a worker, `cluster.disconnect`, the PID 1 problem in a container, health checks),
5.x (a framework runs inside a worker unchanged), Part 06 and Part 07 (a shared store, a cache
and a queue are where state goes when it leaves the process), Part 08 (shell injection as a
class of attack, running untrusted code), 9.3 and 9.4 (horizontal scaling at system level:
load balancers, instances), 10.7 (performance testing).

## Scope

How one Node.js process becomes several, and what each choice costs. One idea carries the
chapter: **a Node.js process uses one core for JavaScript; to use more, run more of
something, and what you run (a thread, a child process, a cluster worker) decides what is
shared, what is isolated and what happens when one of them dies**. Order: **child processes
first** (`spawn`, `execFile`, `exec`, the events, `stdio`; then output limits and deadlines:
`maxBuffer`, `timeout`, `AbortSignal`; then the one shell-injection example; then `fork` and
the IPC channel with its two serializations; then stopping a child and the process tree it
leaves behind); **cluster next** (primary and workers, the shared listening socket and its
two scheduling policies, then the worker lifecycle, restart and a crash-loop guard); **then
scaling** (CPU-bound against I/O-bound measured with one process against N, memory per
process, and why state must leave the process); **then the one judgement of the chapter**
(threads, child processes or a cluster: a decision table). It ends in two labs that extend
`acme-orders/server/`: a bounded child-process runner and a forked job (Lab A), and a cluster
launcher with a restart policy and a hand-written load script (Lab B).

Out of scope, named in one sentence at most: graceful shutdown, `SIGTERM` handling,
draining and `cluster.disconnect()` as a shutdown tool, the container PID 1 problem
(Chapter 4.11; a `process.on("SIGTERM")` is **not used** here; signals are only *sent* by
`kill`), profiling a worker (4.10), load balancers, reverse proxies, `nginx`, PM2, Kubernetes
replicas and system-level scaling (9.3, 9.4; **not run**), sticky sessions **implemented**
(named only: the docs say Node provides no routing logic), `sendHandle` (passing a socket
or server to a child by hand: named, **not run**; the cluster module does it internally),
`spawnSync`, `execSync` and `execFileSync` (1.8.8 showed one; named), `detached` daemons and
`unref` for background services (shown once for the group kill in 4.9.6, not taught as a
pattern), Windows (`.cmd` files and signals: docs text read, **not run**), macOS, `dgram`
and UDP, `stdio: 'overlapped'`, `uid` and `gid`, `util.convertProcessSignalToExitCode`
(named), `--process-timeout` (named in 4.8.10: not repeated), `NODE_CLUSTER_SCHED_POLICY`
(named from the docs, **not run**), `autocannon` as a dependency (named; one optional run
from a `mktemp -d` folder), a message queue or a job system (Part 07), Node.js versions
other than 26.14.0 (the docs pages read are the `latest-v26.x` pages; behaviour on 26.15.1
**not run**).

## Environment note (read first)

The sandbox sets `NODE_OPTIONS=--use-openssl-ca --max-old-space-size=8192` and runs as
**root**, with **4 CPUs** (`os.availableParallelism()` and `nproc` printed 4 on 2026-12-22);
**PID 1 is `process_api`, not an init that reaps orphans**: an orphaned grandchild stayed in
state `Z` after its parent was killed (fact 3), which is a property of this sandbox, not of
Node.js, and is said so (the container PID 1 problem is Chapter 4.11). `echo "$NODE_OPTIONS"`
is the first line of every probe script that starts a child `node` (a child **inherits** the
variable: say so, run once), and a probe that measures memory or heap runs under `env -u
NODE_OPTIONS`. **Ports 3681 to 3684 are reserved** (4.8 used 3671 to 3674, only 3671 opened);
all four answered `000` to `curl` on 2026-12-22; **only 3681 is opened**, by Lab B's demo
(4.9.12), free-checked with `curl` first. Every other example that listens uses
`127.0.0.1` and port 0 (a cluster worker that calls `listen(0)` gets **the same port as every
other worker**: fact 4). A server or cluster a script starts in the background is started
with `&` and `$!` **directly** (not behind `timeout`: `$!` of `timeout ... &` is the wrapper,
which the plan author's first demo killed by mistake and then counted the wrong children),
its workers found with `pgrep -P $PID`, killed by pid; never `pkill`, never a bare `wait`;
every probe runs under `timeout` **as a whole script**. **A load run shares the 4 CPUs with
the server it measures** (the generator is a process too): the book says so beside every
number and asserts shapes (4 workers serve a CPU-bound route faster than 1; an I/O-bound route
does not), never an exact rate. Stack traces, absolute paths, `pid`, `Date` and any port are
replaced (`<path>`, `<pid>`, `<date>`, `PORT`) **in the script before saving**. Test baseline
of `acme-orders`: **444** (`npm test`, 444 pass, 0 fail) and **`node --test server/test/`
138** (both re-run on 2026-12-22 in the scratch copy, Node.js 26.14.0, after
`source /opt/nvm/nvm.sh && nvm use 26`); the plan author's lab prototype reached **461 and
155** with 17 new tests (below). `acme-orders` has no new dependency in this chapter.

## Verified facts already in hand

Every item was run on **2026-12-22** with Node.js 26.14.0 (`node -v` printed `v26.14.0`),
Linux x86_64, root, 4 CPUs, in `.../scratchpad/p49` (probes `cp1.mts`, `cp2.mts`, `cp3.mts`,
`cl1.mts`, `cl2.mts`, `ld1.mts`, `mem1.mts`, `wt1.mts`, `to1.mts`) and in `.../scratchpad/ao49` (a
copy of `acme-orders` made as in 4.3 to 4.8: `tar` without `node_modules` or `dist`, `cp -al` of
the **two** `node_modules` folders). **None of this is book text**: every section writer re-runs
the item into a saved file under `examples/4.9/` and replaces any number that differs. Numbers
marked *sample* vary by machine or timing. **Plan facts are leads, not results.**

1. **Events and failure shapes** (4.9.2, 4.9.3; `cp1.mts`). `spawn(process.execPath, ["-e",
   "console.log('hi'); process.exit(3)"])` emitted `spawn`, `exit 3 null`, `close 3 null` in
   that order and stdout `"hi\n"`. `spawn("no-such-binary-xyz")` emitted **`error` with `code`
   `ENOENT`, `pid` `undefined`, no `exit`, and `close` with code `-2`** (docs: `'close'` always
   emits after `'exit'` "or `'error'` if the child process failed to spawn"; `'exit'` "may or may
   not fire after an error"). The promisified `execFile` of a child that exits 4 rejected with
   `code` **4**, `signal` null, `killed` false, `timedOut` false, `cmd`, `stdout`, `stderr`. With
   `timeout: 300` the rejection had `code` **null**, `signal` `SIGTERM`, `killed` true,
   **`timedOut` true** (docs: `error.timedOut`). With an aborted `AbortController` the rejection
   was an `Error` named **`AbortError`** with `code` `ABORT_ERR` (docs: "the error passed to the
   callback will be an AbortError"). With `maxBuffer: 1000` and 5,000 bytes written the
   rejection had `code` **`ERR_CHILD_PROCESS_STDIO_MAXBUFFER`** and `stdout.length` **1000**
   (docs: "the child process is terminated and any output is truncated"). Docs: `maxBuffer`
   default `1024 * 1024`; the unit is **bytes**, so "`console.log('中文测试')` sends 13 bytes for 4
   characters" (docs caveat, **the writer runs it**). `subprocess.timedOut` is **added v26.14.0**
   (`child_process.json`) and `subprocess.timedOut` was `true` after a `spawn` with `timeout` ended
   (`to1.mts`: `close null SIGTERM timedOut true killed true`); **`@types/node` 26.6.6 does not
   declare `timedOut` on `ChildProcess`** (`grep -c timedOut` printed 0 in
   `child_process.d.ts`; `tsc` printed TS2339 on `child.timedOut`): the lab reads the flag
   through a narrowed type or keeps its own, and says which and why (decide in the run).
2. **Shell injection and the two serializations** (4.9.4, 4.9.5; `cp1.mts`, `cp2.mts`).
   `exec("echo a; echo INJECTED")` printed `a` and `INJECTED` on two lines; `execFile("echo",
   ["a; echo INJECTED"])` printed `a; echo INJECTED` on one (docs: `exec` "Never pass
   unsanitized user input"; **DEP0190**: `args` with `shell: true` "are not escaped, only
   space-separated", documentation-only v23.11.0 and v22.15.0, **runtime deprecation v24.0.0**:
   the writer runs `execFile` with `{ shell: true }` once and prints the warning). **IPC with
   `serialization: "json"`** sent `{ map: new Map([[1, 2]]), d: new Date(0), n: NaN, set: new
   Set([1]), u: undefined }` and the child received `{ map: {}, d: "1970-01-01T00:00:00.000Z",
   n: null, set: {} }` (`u` dropped); a `BigInt` made **`send` throw synchronously**
   (`Do not know how to serialize a BigInt`). **With `serialization: "advanced"`** the child
   received a real `Map` (`size` 1), a `Date`, a `bigint`, an `Error` (message kept), `undefined`
   as an own key (`"u" in m` true) and a **`Buffer` arrived as a `Uint8Array`** (docs list "Buffer"
   among the supported types: **print both**, pick no side). Docs: "properties set on objects of
   such built-in types will not be passed", "performance may not be equivalent to that of JSON".
   Whether `serialization` costs more or less than `json` for a given payload: **not
   measured, not claimed**.
3. **Stopping and the process tree** (4.9.6; `cp2.mts`, `cp3.mts`). `exec("node -e '...' & echo
   $!; wait")` then `sh.kill()`: **the shell died and the grandchild stayed alive** (`/proc/<pid>/
   stat` state `S`) (docs: "On Linux, child processes of child processes will not be terminated
   when attempting to kill their parent"). With `detached: true` the shell is a **new process
   group leader** and `process.kill(-pid, "SIGTERM")` ended the group; the grandchild's state was
   then **`Z`** because its parent died and **this sandbox's PID 1 does not reap**. A plain
   `spawn("true")` whose parent is Node left **no zombie** (`gone` 300 ms later: libuv reaps
   its own children). `sh -c "true & sleep 1"` left no zombie either (dash reaped); a
   `python3` parent that does not call `wait()` showed state `Z` for a finished child, then
   `reaped` after `p.wait()` (a probe, not course code: the writer decides whether to show a
   zombie with `python3` or only the orphan above). `process.kill(pid, 0)` as an existence test
   works on Linux (docs: "0 can be sent to test for the existence of a process"). `subprocess[
   Symbol.dispose]()` calls `kill("SIGTERM")` (docs: v20.5.0, **no longer experimental v24.2.0**).
   `killed` "does not indicate that the child process has been terminated" (docs).
4. **Cluster scheduling and the shared port** (4.9.7; `cl1.mts`). Four workers each called
   `listen(0, "127.0.0.1")` and **all reported the same port**. Forty `fetch` calls with
   `connection: close` under the **default policy** (`cluster.schedulingPolicy ===
   cluster.SCHED_RR`) reached the workers **10, 10, 10, 10** times; under `cluster.
   schedulingPolicy = cluster.SCHED_NONE` (set before the first `fork`) they reached **15, 8, 8, 9**
   (*sample*: say that the operating system decides). Forty requests on **one keep-alive socket**
   reached **one worker 40 times** under both policies (the unit RR schedules is the
   **connection**, not the request: 4.7.7's agent explains the socket). Docs: RR "is the default
   on all platforms except Windows"; "Loads have been observed where over 70% of all connections
   ended up in just two processes, out of a total of eight" (the docs' reason for RR);
   "`server.listen(0)` ... each worker will receive the same 'random' port each time".
   `cluster.isMaster` and `setupMaster` are **deprecated since v16.0.0**: the book uses
   `isPrimary` and `setupPrimary`.
5. **Worker lifecycle** (4.9.8; `cl2.mts`). `worker.kill("SIGKILL")`: events `disconnect` then
   `exit` with `code` **null**, `signal` `SIGKILL`, **`exitedAfterDisconnect` false**, `isDead()` true.
   `worker.disconnect()` (listening server, no connections): `exit` `code` 0, `signal` null,
   **`exitedAfterDisconnect` true**. A worker that calls `process.exit(7)`: `exit` `code` 7,
   `exitedAfterDisconnect` false. Inside a worker `getStore()` of a fresh `AsyncLocalStorage`
   was `undefined`, `cluster.worker.id` was 1, `process.env` was the primary's copy plus the
   `fork(env)` keys. **A worker with `process.on("uncaughtException")` that only logs and sets
   `exitCode = 1` stayed alive** (the server kept it up; the primary waited 8 s: the 4.8.10
   trap again, now with a supervisor that never hears of it): the primary's own handler is not
   involved (a throw in a worker is that process's `uncaughtException`; **the writer runs the
   case with a handler installed in the primary** and prints that it is not called). Docs:
   `worker.disconnect()` waits for connections, "it may be useful to implement a timeout,
   killing a worker if the `'disconnect'` event has not been emitted after some time" (the
   timeout is Chapter 4.11's). `cluster 'exit'` "can be used to restart the worker by calling
   `.fork()` again"; "It is the application's responsibility to manage the worker pool".
6. **One process against N** (4.9.9; `ld1.mts`, 400 requests, 16 connections, keep-alive agent
   in the primary, route `/cpu` spins 10 ms in the handler, `/io` waits 10 ms on a timer).
   `/cpu` with 1, 2, 4 workers: **97, 194, 371 requests per second**, p50 **153, 81, 41 ms**,
   p99 **704, 266, 98 ms** (*sample*). `/io`: **1,353, 1,358, 1,348 requests per second**, p50 11
   ms, p99 26, 23, 27 ms (*sample*): **one process already overlaps waiting; extra workers add
   nothing**. The generator ran inside the primary beside the router (a bias the book states).
   `autocannon` 9.0.0 installed in `.../scratchpad/ac49` (`npm install`, exit 0, 0
   vulnerabilities) and ran `-c 8 -d 3 -j` against `/health` of a 2-worker cluster (the JSON had
   `latency`, `requests`, `2xx`, `non2xx`; it shares the same 4 CPUs); optional, from a temp
   folder, never in the repo.
7. **Memory per process and start time** (4.9.9, 4.9.10; `mem1.mts`, `env -u NODE_OPTIONS` **not
   used in the probe: the writer repeats it with `env -u`**). A primary and four idle workers:
   VmRSS **76 MiB** primary, **74 to 75 MiB** each worker (*sample*): **a worker is a whole
   runtime**, so N workers cost about N times 74 MiB before any application data. Time from the
   first `fork` to the fourth `listening` event: **117 and 151 ms** (*sample*, includes the
   workers' start-up, so it is **not** the cost of one request: 4.2's lesson on start-up).
8. **State in a process** (4.9.9; the lab prototype). A three-worker cluster of the real
   `createOrderServer` with its in-memory store: `POST /orders` was **201** on one worker and six
   `GET /orders/A-1` with `connection: close` returned `404 404 200 404 404 200`: **only the worker
   that stored the order knew it** (`openOrderStore` holds the orders in a `Map` per process,
   4.5.12). The log lines carry `worker` and `pid` through `logger.child`. A killed worker
   (`kill -9`) was replaced within 1.5 s (`worker exited ... signal SIGKILL`, three children again);
   SIGTERM sent to the primary left **0 children** (observed; shutdown is Chapter 4.11).
   **Concurrent appends from several processes to one NDJSON file and two processes compacting
   it: not run** (4.5.5 and 4.2.7 give the single-process rules; the book names the risk).
9. **Worker threads for comparison** (4.9.10; `wt1.mts`; 4.2.8 owns worker errors). A throw in
   a worker thread **did not reach the main thread's `uncaughtException` handler**; it emitted
   the Worker's **`'error'` event** and `exit` code 1; a worker that installed its **own**
   `process.on("uncaughtException")` caught it, kept running (its second timer ran) and exited
   0. `AsyncLocalStorage.getStore()` was `undefined` in the thread and `process.env` was a copy
   (docs: "a copy of the parent thread's environment variables ... Changes to one copy are not
   visible in other threads"; `worker.SHARE_ENV`; "Signals are not delivered through
   `process.on('...')`"; "`process.exit()` does not stop the whole program, just the single
   thread"). `fs.writeSync(1, ...)` inside a worker thread: **not run** (the 4.8 review's open
   item; the writer runs it once or keeps it in the not-run list).
10. **Docs read** (2026-12-22, full `.json` pages from `https://nodejs.org/docs/latest-v26.x/api/`,
    HTTP 200 each: `child_process` 167,879 bytes, `cluster` 52,489, `os` 55,925, `process`
    228,395, `worker_threads` 129,503, `deprecations` 280,900). The plan author's walker
    (`txt.mjs`, `list.mjs`, `dump.mjs` in `p49`) must walk `modules`, `classes`, `methods`,
    `properties`, `events`, `miscs` **and** `signatures[].params[].options` (the `exec` options
    live there, not in `desc`). Entries read: `exec`, `execFile`, `fork`, `spawn` (with `options.
    stdio` and `options.detached`), `maxBuffer and Unicode`, `Advanced serialization`, `Class:
    ChildProcess` (`kill`, `send`, `disconnect`, `killed`, `timedOut`, `Symbol.dispose`, events
    `spawn`, `exit`, `close`, `error`, `message`, `disconnect`), the whole `cluster` page (How it
    works, `Worker`, `fork`, `setupPrimary`, `schedulingPolicy`, `disconnect`, events),
    `os.availableParallelism()` ("an estimate of the default amount of parallelism a program
    should use ... a small wrapper about libuv's `uv_available_parallelism()`": the libuv page is
    blocked, **not fetched**) and `os.cpus()` ("should not be used to calculate the amount of
    parallelism"), `process` events `disconnect`, `message`, `exit`, `uncaughtException`, Signal
    events, `process.disconnect()`; `worker_threads` ("Notable differences inside a Worker
    environment", `error` and `exit` events); DEP0190, DEP0209 (**documentation-only, v26.8.2**:
    "Using `AbortSignal` to dispose of resources", "AbortSignal is still a good fit for
    canceling actions, propagating cancellation from the outside, and timeouts"; the
    `exec`/`execFile`/`fork`/`spawn` entries repeat it). **Not read**: `spawnSync`/`execSync`
    option tables, `sendHandle` examples (server and socket objects), `cluster.settings` options
    beyond `exec`/`args`/`silent`/`stdio`, `process.report`, the `util.promisify` custom
    symbol.
11. **The lab prototype** (`ao49`; **not copied to the repo**). Seven new source files and six test
    files: `child/run-tool.mts`, `child/summary-process.mts`, `child/run-summary.mts`,
    `cluster/restart-policy.mts`, `cluster/cluster-main.mts`, `cluster/worker-main.mts`,
    `bin/serve-cluster.mts`; tests for the runner (8), the summary job (2), the policy (3), the
    primary (3 with a fake cluster and 1 with a real cluster and a crasher fixture); `npm test`
    **461 of 461**, `node --test server/test/` **155**, `tsc -p server` **two errors**: TS2339
    (`ChildProcess.timedOut`, fact 1) and TS2722 (`process.send` may be `undefined`: the
    prototype's `process.send!(msg, undefined, undefined, cb)` form must be written with a
    check). Findings that shape the lab: (a) the runner maps `execFile` failures onto the
    existing core code `SUPPLIER_UNAVAILABLE` with a `reason` field (`timeout`, `aborted`,
    `output-too-large`, `not-found`, `exit`, `signal`) so **no core change and no new
    `STATUS_BY_CODE` entry** is needed (4.8.8's compile error would otherwise force both); (b)
    the restart policy is a pure function of the time and whether the exit was planned
    (`exitedAfterDisconnect`); (c) a worker that exits with **`EXIT_CONFIG` (2)** must **not** be
    restarted (a bad configuration cannot heal: the prototype did not yet do this, the lab
    does); (d) a real-cluster test needs `cluster.setupPrimary({ exec })` with a fixture, which
    is global state, safe because `node --test` runs each file in its own process; (e) a worker
    cannot be started through `loadConfig` with `PORT=0` (`limit(1, 65535)`), so **no test
    listens**: the real server is the demo's job, exactly as `serve.test.mts` ends before
    `listen`.
12. **Baselines** (`ao49`, Node.js 26.14.0): `npm test` **444 pass, 0 fail**; `node --test
    server/test/` **138 pass**.

## Sections (16)

| # | Section | File | Anatomy item | Words | Ceiling |
| --- | --- | --- | --- | --- | --- |
| 1 | Why this matters, objectives, prerequisites | 4.9.01-why-this-matters.md | 1, 2 | 160 | 173 |
| 2 | Starting a program: `spawn`, `execFile`, `exec` and the events | 4.9.02-spawn-execfile-exec.md | 3 | 390 | 421 |
| 3 | Output, limits and deadlines: `maxBuffer`, `timeout`, `AbortSignal` | 4.9.03-output-limits-deadlines.md | 3 | 380 | 410 |
| 4 | Shell injection: `exec` against `execFile` | 4.9.04-shell-injection.md | 3 | 320 | 346 |
| 5 | `fork` and the IPC channel: `'json'` and `'advanced'` | 4.9.05-fork-ipc.md | 3 | 400 | 432 |
| 6 | Stopping a child: signals, the process tree and zombies | 4.9.06-stopping-process-tree.md | 3 | 380 | 410 |
| 7 | `node:cluster`: primary, workers and a shared socket | 4.9.07-cluster-shared-socket.md | 3 | 390 | 421 |
| 8 | The worker lifecycle: exit, restart and a crash-loop guard | 4.9.08-worker-lifecycle.md | 3 | 400 | 432 |
| 9 | Scaling a Node process: cores, memory and state | 4.9.09-scaling-cores-state.md | 3 | 400 | 432 |
| 10 | Threads, child processes or a cluster: the decision | 4.9.10-decision.md | 3 | 360 | 389 |
| 11 | Guided lab A: a bounded runner and a forked job | 4.9.11-lab-runner-job.md | 4 | 370 | 400 |
| 12 | Guided lab B: the cluster launcher, restart policy and load script | 4.9.12-lab-cluster.md | 4 | 380 | 410 |
| 13 | Common mistakes and debugging clinic | 4.9.13-common-mistakes.md | 5 | 230 | 248 |
| 14 | Exercises (6) | 4.9.14-exercises.md | 6 | 130 | 140 |
| 15 | Interview (10) and quiz (9) | 4.9.15-interview-quiz.md | 7, 8 | 290 | 313 |
| 16 | Summary, cheat sheet, answer key | 4.9.16-summary-answer-key.md | 9, 10 | 1,050 | 1,134 |

Total **6,030** prose words (headings count), 370 under the Part plan's 6,400 and 970 under the
7,000 cap **on purpose**: the reviews of 4.4 to 4.8 added 500 to 1,000 words each (4.8: planned
5,970, ended at 6,974 after review fixes; its answer key planned at 900 ran 1,209, then fix
passes added about 900 more). The plan therefore asks for a chapter that lands near 6,030
**before review** and ends **at or below 6,950 after review**. **The answer key is planned at
1,050 prose words** (six solutions printed in full as code and generated output, which do not
count; quiz answers with section numbers; interview notes of about 100 words each with a
follow-up, a trade-off and a failure mode, 4.8 F-15), **not 900**: 4.7 and 4.8 both needed more.
If the key's prose would pass **1,200**, the writer reports before writing more. Section
ceilings are +8% of the target (sum 6,511); **writers land on target, not on ceiling**. Shape
as 4.1 to 4.8: nine core sections (2 to 10), two labs, clinic, exercises, one questions file,
one answers file.

**Deviation 1**: nine core sections (child processes 5, cluster 2, scaling 1, decision 1):
the outline lists child processes, cluster and scaling as one chapter and the Part plan gives
one chapter row, so the split follows the teaching order (a child process first because the
cluster is built on `fork`, per the docs). **The decision table is its own section** because
it is the chapter's main judgement (the brief's "one comparison"); it is **one table and a
short decision rule, not a survey**. **If the chapter lands over 6,800 after the writers
return**, trim in this order: 4.9.6's `using` paragraph, 4.9.3's `subprocess.timedOut` and
`TS2339` paragraph (keep one sentence), 4.9.9's `autocannon` paragraph, 4.9.7's `SCHED_NONE`
counts (keep the keep-alive finding), 4.9.4's `{ shell: true }` DEP0190 run. No core section may
be merged away: each teaches one idea. **All sixteen sections are generated** from committed
templates (4.8.1 to 4.8.6 were hand-written and 4.8 review F-12 had to add a separate block
checker): the writer of 4.9.1 copies `examples/4.8/build-section.mjs`, `examples/4.8/build-key.mjs`
and `examples/4.8/check-blocks.mjs` into `examples/4.9/` (changing the chapter number), puts
templates in `examples/4.9/templates/` (`key-template.md` for 4.9.16) and every generated file
starts with `[//]: # (Generated by ...; edit it.)`; `--check` compares. **Quote templates, never
the generated 4.8.15 or 4.8.16** (4.7 review F-11).

### Section detail

Each core section follows the nine teaching steps of course/style-guide.md section 2; a
step that does not apply gets one sentence. Examples live in `examples/4.9/` (small, runnable
with `node file.mts` from the repository root, type-checked by `npm run typecheck:examples`
after the writer of 4.9.1 adds the include as 4.6 to 4.8 did, **no import of `acme-orders`**; a
cut copy such as `examples/4.9/request-context.mts` stands in where a section needs the
context), each with a saved `*-output.txt` (and `-output-run1.txt` where a number varies), a
pasted `text` block equal to the saved file line for line, `check-blocks.mjs` mapping every
block to a file, and one `probe-*.sh` per section that runs its examples twice. **The 4.6.3,
4.7 and 4.8 lessons: every prose pointer to a printed command or output is followed by its
block.** Every example that opens a server uses port 0, closes everything (and kills every
child) in `finally`, and runs under `timeout`; a crash or hang mode sits behind a mode
argument with a bounded wait (**no example may hang, and none may leave a child alive**: a probe
ends with `pgrep -f examples/4.9` printing nothing, saved).

1. Why this matters, objectives, prerequisites (160). Scenario: the Acme Orders server of 4.8
   runs on one core of a four-core machine. A supplier import (4.5) ends in an outside tool
   that must run for at most ten seconds; a CPU-bound route holds the loop (4.2.2); one worker
   dies at 3 a.m. and nobody restarts it; adding "more instances" makes `GET /orders/A-1` answer
   404 for an order that was stored a second ago. Six questions, each run later: how do you run
   an outside program safely (4.9.2 to 4.9.4); how do two Node processes talk (4.9.5); what
   happens to a child's own children when you stop it (4.9.6); how does a cluster share one
   port (4.9.7); what restarts a worker and what stops a crash loop (4.9.8); what does scaling
   cost and what must leave the process (4.9.9); and which of threads, child processes or a
   cluster fits which problem (4.9.10). Six objectives (run a program with a size limit, a
   deadline and no shell; send a message to a forked child and say what survives
   serialization; stop a child and its tree; run a cluster that restarts workers without a crash
   loop; measure one process against N and read the result honestly; choose between a thread,
   a child process and a cluster and defend it). `::: version` box: Node.js 26.14.0 (the `latest-v26.x`
   docs read 2026-12-22; 26.15.1 not run), TypeScript 6.0.3, **`@types/node` 26.6.6 (does not
   declare `subprocess.timedOut`)**, tsx 4.23.15 (`npm test` only), `autocannon` 9.0.0
   (named; an optional run from a temp folder), Linux x86_64, root, **4 CPUs**; **"`subprocess.
   timedOut` is v26.14.0; `subprocess[Symbol.dispose]()` is stable since v24.2.0; the `signal`
   option for `exec`, `execFile`, `fork` and `spawn` is v15.4.0 and using it to dispose of
   long-lived resources is documentation-deprecated (DEP0209, v26.8.2); passing `args` with
   `shell` is a runtime deprecation since v24.0.0 (DEP0190); `cluster.isMaster` and
   `setupMaster` are deprecated since v16.0.0; `os.availableParallelism()` is v19.4.0"**. The
   4.9.1 writer adds a "Runtime facts checked locally (Chapter 4.9, 2026-12-22, Node.js 26.14.0)"
   block to `course/versions.md`. No terms; no run output.

2. Starting a program: `spawn`, `execFile`, `exec` and the events (390). Motivation: the order
   import must call `gzip` or a supplier's converter; Node cannot do everything in JavaScript
   and a service that shells out badly is the one that hangs. Intuition: **a phone call to a
   colleague: `exit` is the colleague hanging up, `close` is when the line itself has gone
   quiet** (and `error` is "the number does not exist"). Defines **child process** (a
   separate operating-system process the program starts, with its own memory, its own V8 where
   it is Node.js, and three byte streams to the parent: Section 4.5.9 owns stdin, stdout,
   stderr), **`spawn`**, **`execFile`** and **`exec`** (the three starters: `spawn` streams the
   output and takes the program and an **argument array**; `execFile` buffers the output and
   returns it in a callback or a promise, **no shell**; `exec` starts **a shell** and takes one
   command string), **`stdio` (child)** (`'pipe'` default, `'inherit'`, `'ignore'`, an array by
   fd; `subprocess.stdout` is a `Readable`, 4.4.2), and the events **`'spawn'`**, **`'exit'`
   against `'close'`** (docs: `'exit'` can fire while stdio is still open; `'close'` comes after
   the streams ended; a child that never started emits `'error'` and `'close'` and **no
   `'exit'`**: fact 1). Runs (fact 1): `examples/4.9/child-events.mts` (a child that prints and
   exits 3: the event list and the captured output; a missing program: `error` `ENOENT`, `pid`
   `undefined`, `close -2`; **two printed event lists side by side**); `examples/4.9/
   child-stdio.mts` (`'pipe'` captured, `'inherit'` writes to the parent's own stdout, `'ignore'`
   drops it: three lines each from one child). What-ifs: **no `'error'` listener on a failed
   start throws** (4.6.3's rule, printed in a child process of the example); reading the exit
   code in `'exit'` and the output in `'data'` races (`'close'` is the safe place: **say why
   from the docs; run the order once**); `spawn` with `cwd` that does not exist (docs: emits
   `ENOENT`). Common mistake: `child.on("exit", () => use(output))` before the data ended; no
   `'error'` handler; building a command string. Trade-off: `spawn` (large or endless output,
   backpressure through `pipeline`, 4.4.7) against `execFile` (small output, one await, a
   limit: 4.9.3) against `exec` (a shell, a risk: 4.9.4). Performance: a process start is
   **not free** (a whole runtime: fact 7, 4.9.9; **no per-call cost claim**). Security: argument
   array against string (4.9.4). Testing: run `process.execPath` with `-e`, never a program
   that may not exist on the next machine. Terms: `child process`, `spawn / execFile / exec`,
   `stdio (child)`, `exit and close (child events)`.

3. Output, limits and deadlines: `maxBuffer`, `timeout`, `AbortSignal` (380). Motivation: an
   outside program can print a gigabyte, hang for ever or be no longer wanted; the caller needs
   the answer or a clean failure, not a stuck request. Intuition: **a tradesperson on a quote:
   a size limit on the materials (`maxBuffer`), a deadline (`timeout`) and a way to call
   it off (`AbortSignal`)**. Defines **`maxBuffer`** (the most **bytes** `exec`/`execFile` hold
   from stdout or stderr; default 1 MiB; past it the child is **killed** and the output cut:
   docs and fact 1; **bytes, not characters**: run the docs' 13-byte example). Teaching order: the
   promisified `execFile` (`util.promisify` returns `{ stdout, stderr }` and on failure the
   error carries them: docs, 1.7.5 for the promise shape) and **the five shapes of a failed
   run** (fact 1, one table printed from the run: non-zero exit has `code` a number; timeout has
   `code` null, `signal` `SIGTERM`, `timedOut` true; abort is `AbortError`; too much output is
   `ERR_CHILD_PROCESS_STDIO_MAXBUFFER`; not found is `ENOENT`); `timeout` with `killSignal`
   (docs: default `SIGTERM`; a program that **ignores `SIGTERM`** survives it: **run it, then
   `killSignal: "SIGKILL"`**); `AbortSignal` with `AbortSignal.timeout` and a user's
   `AbortController` (1.7.5, 4.7.8 used it for `fetch`); **DEP0209** (documentation-only,
   v26.8.2: `signal` is "a good fit for canceling actions", not for disposing of a
   long-lived child: the book uses it for deadlines and cancellation only); `subprocess.timedOut`
   v26.14.0 and the typing gap (fact 1: one sentence and the `tsc` line from a saved run).
   Runs: `examples/4.9/child-limits.mts` (all five failures from five tiny `node -e` children,
   a table of `code`, `signal`, `killed`, `timedOut` per case, the output length); `examples/
   4.9/child-bytes.mts` (the 13 bytes against 4 characters, with `maxBuffer: 12` failing);
   `examples/4.9/child-ignore-term.mts` (a child with a `SIGTERM` handler that stays alive,
   killed after `timeout` by `killSignal: "SIGKILL"`; **a handler of `SIGTERM` is in the child
   script only**, 4.11 owns the topic). What-ifs: `maxBuffer: Infinity` (docs allow it: **named,
   not advised**); output as a stream with `spawn` (no cap: you own the backpressure);
   `timeout` on `fork`. Common mistake: catching the error and reading `error.message` for
   the reason; a retry on `ERR_CHILD_PROCESS_STDIO_MAXBUFFER`; a limit in characters.
   Trade-off: buffer (simple, capped) against stream (no cap, more code). Security: a limit
   is also a defence against a child that fills memory (the parent holds at most `maxBuffer`
   bytes per stream); `stderr` may hold secrets the program printed (4.8.7). Testing: the five
   failures in one test with `{ timeout: 30_000 }`. Term: `maxBuffer`.

4. Shell injection: `exec` against `execFile` (320). Motivation: the cheapest way to call a
   program is a template string, and the cheapest way to be attacked is the same string.
   Intuition: **dictating an address to a taxi driver: with `execFile` you hand over a
   slip with one line, with `exec` you read it aloud and the driver acts on every word
   including "and then drive to the bank"**. Defines **shell injection** (input that a shell
   reads as syntax, here `;`, `&&`, `$(...)` or a backtick, so that data becomes a command; the
   class of attack and the defence in depth belong to Part 08, this section shows one example
   and the one rule). Runs (fact 2): `examples/4.9/shell-injection.mts` (`exec(`echo ${name}`)`
   and `execFile("echo", [name])` with `name = "a; echo INJECTED"`: two outputs, **the second
   one line**; the harmless payload is `echo` only, **never `rm`**, and the file proves
   `INJECTED` is on its own line in the first only with `grep -c`); `examples/4.9/
   shell-flag.mts` (`execFile` with `{ shell: true }` and an `args` array: the **DEP0190** runtime
   warning printed from a saved run, and the same injection works). The rule: **a program and
   an argument array, never a string built from input; allow-list the values** (`^[A-Za-z0-9._-]+$`
   as one regex; 1.12.7's trust boundary); and a limit: `execFile` still passes an argument
   such as `-rf` or `--output=/etc/x` **to the program**, which may read it as an option (`--`
   separates options: **named, the exercise 3 twin**). What-ifs: Windows `.bat` and `.cmd` cannot
   be run by `execFile` (docs: use `exec` or `spawn` with `shell`, "not recommended"): **text
   read, not run**; `quote` helpers (a library's job: **named, not shown**); an environment
   variable as an input (`env` values are not shell-parsed by `execFile`: **not run**). Common
   mistake: `exec(`convert ${file} ...`)`; "I escaped the quotes"; trusting an upload's file name.
   Trade-off: `exec` (pipes, globs, redirection in one line) against `execFile` (no features,
   no injection): **the book uses `execFile` and a script file when a pipeline is needed**.
   Security: this section is the security of the chapter; the **tenant id and the order ref are
   input** too. Testing: a test whose argument is `"a; echo X"` asserts one line. Term: `shell
   injection`.

5. `fork` and the IPC channel: `'json'` and `'advanced'` (400). Motivation: two Node processes
   must exchange values, not bytes (the 4.7.2 lesson: a socket carries bytes, not messages).
   Intuition: **a pneumatic tube between two offices: what goes in is rolled up (serialized)
   and unrolled at the other end, and some things do not survive the roll**. Defines **`fork`**
   (starts a new Node.js process of a module **and opens an IPC channel**; docs: it "does not
   clone the current process"; each process has "its own memory, with their own V8 instances"),
   **IPC channel** (the pipe `fork` and `cluster` open for `subprocess.send()` and the child's
   `process.send()`, with `'message'` on the other side; `process.connected`, `disconnect()`),
   and **`serialization` (IPC)** (`'json'` default, `'advanced'`: the `node:v8` serializer, "based on
   the HTML structured clone algorithm", **Section 4.2.5 owns structured clone; this section does not
   re-teach it** and shows where the two IPC modes differ from `postMessage`). Runs (fact 2):
   `examples/4.9/ipc-json.mts` + `ipc-child.mts` (the same payload through `json`: a `Map` became
   `{}`, a `Date` a string, `NaN` `null`, `undefined` gone, `BigInt` **made `send` throw**; one printed
   before-and-after table); `examples/4.9/ipc-advanced.mts` (the same payload through
   `advanced`: what survived, the `Buffer` that arrived as `Uint8Array`: **print the docs sentence and
   the run**); `examples/4.9/ipc-request-id.mts` (**a parent that has a request id in its context
   (a cut copy of `request-context.mts`) forks a child whose `getContext()` is `undefined`; the
   id travels in the message and the child's logger line carries it**: the 4.8 review's
   consequence 2, with a run). What-ifs: `send` returns `false` and takes a callback (docs: "the
   backlog of unsent messages exceeds a threshold"; the callback form is the flow control: **named,
   no overload run**); `send` to a child that exited (docs: `'error'` emitted when there is no
   callback: **run once**); the child's channel is `unref`'d until it registers a `'message'` or
   `'disconnect'` listener (docs: **a child with no listener exits by itself**); `NODE_`-prefixed `cmd`
   messages are reserved (docs, named); sending a handle (`sendHandle`: **named**, cluster does it
   for you: 4.9.7). Common mistake: sending a class instance and expecting methods back; a message
   with a `BigInt` under `json`; assuming the child sees the parent's context or its variables
   (it sees `process.env` and the `execArgv` the parent had: **docs `fork` options `env` and `execArgv`
   defaults; run `NODE_OPTIONS` inheritance once**). Trade-off: `json` (portable, lossy, **throws on
   what it cannot write**) against `advanced` (more types, still not a superset: docs) against a
   file or a socket for large payloads (4.7.2). Performance: **no claim** (docs: "may not be
   equivalent to JSON"). Security: a message is **input** for the receiver (1.12.7) even from a child
   of yours. Testing: a round trip with `{ timeout: 30_000 }` and the child killed in `t.after()`.
   Terms: `fork`, `IPC channel`, `serialization (IPC)`.

6. Stopping a child: signals, the process tree and zombies (380). Motivation: a deadline that
   kills the child and leaves its children running is a leak that grows with every timeout.
   Intuition: **firing a manager does not fire the manager's team: the team keeps working with no
   one to report to**. Defines **process tree** (a process, the processes it started and
   theirs; killing a process does **not** kill its descendants on Linux: docs), **signal (as sent
   by `kill`)** (a number the operating system delivers to a process; `subprocess.kill(signal)`
   sends it, default `SIGTERM`; **receiving and handling signals, `SIGTERM` in a server and
   exit code 143 are Chapter 4.11**; `SIGKILL` cannot be caught: docs, Signal events), and
   **zombie process** (a process that ended but whose parent has not yet collected its exit
   status; it holds a process-table entry only; Node.js reaps the children it started, **fact 3**,
   so a zombie shows an orphan whose new parent does not reap: **a property of this sandbox's
   PID 1**, a container's PID 1 is Chapter 4.11). Teaching order: `kill()` returns a boolean and
   `killed` means "a signal was sent", not "it ended" (docs); the exit event after a kill:
   `code` null and `signal` `SIGTERM` or `SIGKILL` (**both printed**: fact 1 and 3); the tree
   (run B: shell killed, grandchild `S`); the **group kill**: `detached: true` makes the child a
   group leader and `process.kill(-pid, signal)` signals the group (run C); `process.kill(pid, 0)`
   tests existence; `using` and `Symbol.dispose` (docs: v24.2.0 stable): a scope that sends
   `SIGTERM` at the end. Runs: `examples/4.9/kill-tree.mts` (a shell with a background `node`
   child: before, after `kill()`, after the group kill; states read from `/proc/<pid>/stat`
   (**Linux only: say so**; the grandchild's pid read from the shell's own output); the leftover
   grandchild is killed by pid in `finally`); `examples/4.9/zombie.mts` (**the writer decides**
   between the `python3` parent probe and the orphan under this sandbox's PID 1 and prints
   what the run showed; `spawn("true")` from Node: no zombie after 300 ms); `examples/4.9/
   kill-dispose.mts` (`using`: **only if `tsc` 6.0.3 accepts it in a `.mts` example under the
   repo's `tsconfig`: the writer reports the compiler output**, else one sentence). What-ifs:
   the signal race (the PID reused: docs warn); Windows (docs: every kill is forceful: **text
   read**); a child that ignores `SIGTERM` (4.9.3's run). Common mistake: `exec("a | b")`,
   `child.kill()`, and "the pipeline is gone"; counting `killed` as "dead". Trade-off: kill the
   child (simple) against a process group (reaches descendants, needs `detached` and a
   negative pid: **POSIX only**). Security: `detached` children outlive the parent unless
   `unref`'d and stdio-cut (docs). Testing: a test that asserts the tree's states and kills
   leftovers in `t.after()`. Terms: `process tree`, `signal (sent by kill)`, `zombie process`.

7. `node:cluster`: primary, workers and a shared socket (390). Motivation: one process serves
   one core; the cheapest way to use four is four copies of the server behind **one port**. Intuition:
   **a restaurant with one front door and a host who seats each new party at the next free
   table: tables are separate kitchens**. Defines **`cluster`** (the module that forks worker
   processes with `child_process.fork` and lets them share server ports; docs), **primary and
   worker** (`cluster.isPrimary`: the process that forks and watches; each worker is a full
   Node.js process with its **own** memory, loop and modules; the old `isMaster` is
   deprecated), **round-robin (cluster)** (the default `SCHED_RR`: **the primary accepts each
   connection and hands it to the next worker**; `SCHED_NONE`: the primary gives the socket to the
   workers and the **operating system** picks; Windows defaults to `SCHED_NONE`; docs fact 4).
   Runs (fact 4): `examples/4.9/cluster-share.mts` (four workers `listen(0)`: **one port**, 40
   requests with `connection: close` counted per worker pid: `10 10 10 10`); `examples/4.9/
   cluster-policy.mts` (the same under `SCHED_NONE`: **the counts of one run, `15 8 8 9`, marked
   *sample***; the docs' "70% in two of eight" quoted as the reason RR exists); `examples/4.9/
   cluster-keepalive.mts` (**forty requests on one keep-alive socket, one worker serves all**:
   the unit is the connection, and **sticky sessions are named only**: the docs say Node.js "does not
   provide routing logic", so session data in memory is a design error: 4.9.9). The printed cluster
   example has the primary **and** the worker in one file (the docs' shape, `isPrimary` branch).
   What-ifs: `listen(0)` in every worker gives the same port, "random the first time, predictable
   after" (docs, run); no workers alive: connections refused (docs, **text**); `cluster.fork(env)` adds
   environment keys; `NODE_CLUSTER_SCHED_POLICY` (docs, **named**); a worker that listens on
   a named pipe on Windows (docs: not yet possible: **text**). Common mistake: assuming requests,
   not connections, are balanced (a load test with one keep-alive socket "proves" the cluster
   does nothing); module-level state assumed shared; writing `if (cluster.isMaster)`. Trade-off:
   `SCHED_RR` (even, the primary does the accepting) against `SCHED_NONE` (no hand-off, uneven in
   the docs' report; **the run above is one sample, no claim about speed**). Performance: the primary is a
   process too and relays every connection under RR (**not measured here**). Security: every
   worker has the same privileges and the same secrets (3.11.5). Testing: counts of workers seen,
   never an exact split (**the RR run is exact by design here; the test asserts "all four
   workers served", not 10 each**). Terms: `cluster`, `primary and worker`, `round-robin
   (cluster)`.

8. The worker lifecycle: exit, restart and a crash-loop guard (400). Motivation: a worker will die
   (a bug, an out-of-memory kill, a `kill -9`); the cluster keeps serving with the others, and
   **restarting it is your job** (docs). Intuition: **a night-shift manager: replace a sick
   colleague at once, but if every replacement is sick within a minute, call the owner instead of
   hiring for ever**. Defines **worker lifecycle** (events on `cluster`: `fork`, `online`,
   `listening`, `disconnect`, `exit`; `worker.exitedAfterDisconnect` tells a **planned** exit
   (`disconnect()`, then `code` 0) from a crash (`SIGKILL`: `code` null, `signal`; `process.exit(7)`:
   `code` 7); fact 5) and **crash-loop guard (restart policy)** (restart an unplanned exit after a
   delay that doubles; if more than `maxRestarts` happen inside `windowMs`, **give up** and let the
   operator or the supervisor of Chapter 4.11 decide; **an exit with the configuration code (2,
   4.8.10) is never restarted**: a bad setting cannot heal itself). Teaching order: the event list
   from a real kill (run: `kill`, `disc`, `exit`, three printed event sequences); the restart
   loop with `cluster.on("exit")` and `cluster.fork()`; **the policy as a pure function**
   `onExit(nowMs, planned, code)` returning `restart(delayMs)` or `give-up` (testable with a fake
   clock, the lab's file: printed in 4.9.12, **described here**); **what a restarted worker
   starts with: nothing** (fresh memory; **the per-worker configuration and logger of Chapter 4.8**:
   each worker runs `loadConfig(process.env)` again and builds its **own** logger, so a `ConfigError` in a worker
   exits 2 and the primary must not loop; its `flush()` and `pending` set are its own, so **a worker
   flushes before it ends** (4.8.9) and `logger.child({ worker, pid })` tags every line; an
   empty `AsyncLocalStorage` means no `requestId` outside a request: fact 5); **process
   handlers**: `installProcessHandlers` (4.8.10) is installed **in each worker** and ends it with
   exit 1, which the primary sees as a crash and restarts; **the primary's own handlers do not
   cover a worker's throw** (run with a handler in the primary). Runs: `examples/4.9/
   worker-events.mts` (modes `kill`, `disc`, `exit`: the sequences of fact 5); `examples/4.9/
   worker-handler.mts` (modes `log` and `exit`: a worker whose handler only logs **stays up** and the
   primary never hears; with `process.exit(1)` it exits and is replaced; the primary's handler
   count printed as 0 calls); `examples/4.9/restart-loop.mts` (a worker that exits at once, an
   inline policy of 3 restarts per 10 s with 5 ms backoff: the log of restarts then `give-up`, the
   wall time **not printed**). What-ifs: `cluster.disconnect()` and a long-lived connection blocking
   `disconnect` (docs; **timeout and drain are Chapter 4.11**); `cluster.setupPrimary({ exec,
   args, silent })` changes future forks only (docs); `worker.kill()` against `disconnect()`
   (docs). Common mistake: restarting with no delay and no limit (a CPU-pinned loop); a handler that
   logs and goes on; restarting on exit code 2. Trade-off: restart in the primary (a few lines, no
   extra tool) against a process manager or an orchestrator (Chapter 4.11, 9.x: **named**).
   Security: restart storms hide an attack as noise: the give-up line is **an `error` log** (4.8).
   Testing: the policy as a pure function with a fake clock; the primary with a fake cluster
   emitter; **one** test with a real cluster and a crasher fixture. Terms: `worker lifecycle
   (exitedAfterDisconnect)`, `crash-loop guard (restart policy)`.

9. Scaling a Node process: cores, memory and state (400). Motivation: "add processes" fixes the
   CPU-bound case, does nothing for the I/O-bound case, costs memory and **breaks anything that
   lived in a variable**. Intuition: **opening more tills in a shop: it helps when the queue is
   long because each customer takes a long time at the till (CPU) and not when customers
   are waiting for the stockroom (I/O), and each till needs its own cash drawer (state)**. Defines
   **vertical against horizontal scaling (process level)** (a bigger machine or more cores used
   by one process, against more processes or instances; **9.3 and 9.4 own the system level**; at
   process level the cheapest "vertical" move is using every core), **shared-nothing** (each
   process owns its memory; processes share what they exchange explicitly), **stateful against
   stateless process** (state kept in the process, such as a `Map` of orders or a session, against state read from
   a store outside it; **a stateless process can be killed and restarted at will**), **throughput**
   (completed requests per second), **latency percentile** (p50, p95, p99: the value 99% of
   requests finished within; 4.1.8 used p99 informally), **load run** (a fixed number of
   requests at a fixed concurrency against a running server, reporting throughput and
   percentiles; the **lab's own `load.mts`** is the tool and `autocannon` 9.0.0 is **named**, one
   optional run from a temp folder). Teaching order: **CPU-bound against I/O-bound** (4.2.2 owns the
   words; this section **measures the process-count answer**: facts 6, `/cpu` 97, 194, 371 requests
   per second with 1, 2 and 4 workers on 4 CPUs, and `/io` flat at about 1,350: *sample*, the shape
   is the claim); **`os.availableParallelism()` against `os.cpus().length`** (docs: the second
   "should not be used"; printed: 4 and 4; the libuv wrapper sentence from the docs, the libuv page
   **not fetched**); **memory**: a worker is a whole runtime (fact 7: about 74 MiB each, *sample*,
   `env -u NODE_OPTIONS`), N workers cost about N times that before data; **state**: the three-worker run
   of the real server (fact 8): `POST` 201, six `GET`s `404 404 200 404 404 200`, **the order
   exists in one process only**; the options named and not built: sticky sessions (docs, 4.9.7),
   an external store, a cache, a queue (**Part 06 and Part 07**). **A load run is honest only when its
   limits are said**: the generator shares the 4 CPUs; 400 requests is a small run; numbers
   are samples. Runs: `examples/4.9/scale-cpu-io.mts` (the `ld1.mts` shape: N workers, a route
   that spins and a route that waits, 400 requests, concurrency 16: three rows per route, with
   `workers`, `rps`, `p50`, `p99`; **cut to the lab's `load.mts` code where it exists**);
   `examples/4.9/scale-memory.mts` (RSS of the primary and four idle workers from `/proc`,
   `env -u NODE_OPTIONS`); `examples/4.9/scale-state.mts` (a cluster of a small order store
   cut from the lab's shape: `POST` then six `GET`s). What-ifs: more workers than cores (**the
   writer runs 8 workers on the 4-CPU `/cpu` route or says not run**); `WORKERS` equal to 1 behind a
   restart policy (still useful); a CPU-bound route moved to a worker thread (4.2.9: the pool)
   against more processes (4.9.10). Common mistake: benchmarking with one keep-alive connection
   (4.9.7); comparing a run on an idle machine with one on a busy one; trusting a mean. Trade-off:
   N processes (isolation, a crash costs one worker, memory times N, state must move) against
   one process with threads (shared memory possible, one crash kills all: 4.9.10). Performance:
   **the only measured claims of the chapter**: 4 workers served the CPU route faster than 1, and
   the I/O route did not speed up (shapes asserted in the lab's test of `percentile`, not of
   a rate). Security: shared-nothing also means a leaked secret stays in one process (a small
   benefit). Testing: shapes and counts, never a rate; `percentile` as a pure function. Terms:
   `vertical and horizontal scaling (process level)`, `shared-nothing`, `stateful and stateless
   process`, `throughput`, `latency percentile`, `load run`; **sticky session** is explained
   inside the stateful row, not a row of its own.

10. Threads, child processes or a cluster: the decision (360). Motivation: three tools can all
    "use more cores" and an engineer who picks by habit picks wrong: a thread for a socket, a
    process for a calculation, a cluster for a one-off call. Intuition: **choosing a
    vehicle: a bicycle (thread: light, shares your bag), a van (child process: its own
    cargo, a bigger start), a fleet (cluster: many identical vans behind one depot gate)**. No
    new term (the three are defined in 4.2.4, 4.9.2 and 4.9.7); defines the **decision rule**
    in two questions: *does the work need to share memory or move large data cheaply?* (threads:
    4.2.6, 4.2.7) and *does the work need to be isolated, written in another language, or accept the
    same connections as its siblings?* (child process or cluster). **One table** (printed from the
    lab and the runs, **not a survey**), rows: what it is; memory (shared by `SharedArrayBuffer`
    only, own, own); messages (structured clone and transfer 4.2.5, 4.2.6; IPC `json` or
    `advanced`, 4.9.5; IPC); start cost (**cross-reference 4.2's measured thread start-up and
    4.9.9's worker start: "includes start-up of a runtime, not the cost of one request"; no
    new number**); a crash (**the `'error'` event on the `Worker`, the main thread's handler is not
    called: fact 9, run**; the child's `'exit'` with `code` or `signal`; the cluster's `'exit'`);
    what is inherited (`process.env` copy for a thread and the `env` of a fork, **an empty
    `AsyncLocalStorage` in all three: runs in 4.9.5, 4.9.8, fact 9**); a shared port
    (never, never, **yes**); the right job (CPU work inside a request; an outside program or untrusted
    code; many connections on one port). **The chapter's decision for Acme Orders**: the order
    server is I/O-bound and wants a shared port, so a **cluster** (or an orchestrator's replicas,
    9.3); the pricing is CPU-bound inside a request, so the **worker-thread pool of 4.2.9**;
    the supplier converter is an outside program with a deadline, so a **child process**
    (`runTool`, 4.9.11). Runs: `examples/4.9/thread-crash.mts` (fact 9: a worker thread throws:
    main's handler count 0, `'error'` event 1, then with the worker's own handler: it catches and
    exits 0). What-ifs: a thread inside a cluster worker (allowed: **named, not run**); a cluster
    for a CPU-bound route that holds long (a queue's job: Part 07); a container per core instead
    of a cluster (9.3: named). Common mistake: a cluster to run one long calculation (the shared
    socket buys nothing); a child process per request (start cost, 4.9.2); threads for something
    that must survive a crash of the main thread (it dies with it). Trade-off: this section **is**
    the trade-off. Security: isolation is a security property only for the child process and the
    cluster (**separate address spaces**: Part 08 owns running untrusted code). Testing: **n/a**
    (the table is a reading aid; no number in it is new).

11. Guided lab A: a bounded runner and a forked job (370). Prints the lab files in full with a
    `// file:` line each: `server/src/child/run-tool.mts` (`runTool(file, args, { timeoutMs,
    maxBuffer, signal })`: `execFile` with no shell, a **timeout, a byte limit and an
    `AbortSignal`**, failures as **`ToolError extends AppError<"SUPPLIER_UNAVAILABLE">`** with a
    `reason` (`timeout`, `aborted`, `output-too-large`, `not-found`, `exit`, `signal`) and
    `retryable` true only for `timeout`; **no core change and no new `ErrorCode`**: deviation 3),
    `server/src/child/summary-process.mts` (a forked child: receives `{ dir, requestId }`, counts
    orders per tenant by reading `orders.ndjson` line by line (4.5.4), replies with a
    `Map` under `serialization: "advanced"`, then disconnects), `server/src/child/run-summary.mts`
    (`runSummary(dir, requestId, { timeoutMs, signal })`: `fork` with a timeout, the reply and the
    exit mapped to a result or a `ToolError`; **`process.send` checked, not asserted**: the TS2722
    of the prototype), `server/test/run-tool.test.mts` (8) and `server/test/run-summary.test.mts`
    (6). Steps: the runner and its eight tests (stdout returned; **no shell: `"a; echo X"` stays
    one line**; timeout is `retryable`; the byte limit; abort; not found; non-zero exit;
    killed by a signal); the job and its six tests (a `Map` round trip with a counted result; the
    request id travels and comes back; a missing log ends the child without a reply and the
    error says `exit`; **a child killed by `SIGKILL` mid-job is observed as `signal`**; the
    timeout kills it; an abort kills it). Checkpoint: `npm test` **458** (444 + 14); `node
    --test server/test/` **152**; `npm run typecheck` 0 (**the writer reports the TS2339 of
    `subprocess.timedOut` and the choice made**). A **mutant run** (as 4.8: `examples/4.9/
    probe-lab-a-mutants.sh`, about 12 mutants: `shell: true`, no timeout, no `maxBuffer`, no
    `signal`, `ENOENT` mapped to `exit`, `timeout` not retryable, signal case dropped, the child
    not killed on timeout, `serialization` back to `json`, the `requestId` dropped, `close`
    replaced by `exit`, the reply ignored) with **every survivor disclosed** (4.8 left 3 and 15:
    plan on 2 to 4). Honest notes: the runner kills only the child it started, **not its
    descendants** (4.9.6: the group kill is not in the lab); the summary job is a teaching job
    (a real export is 4.4's stream); **no change to `http-server.mts` or `serve.mts`**; stdout
    of the tool is held in memory up to the limit. **The lab edits no earlier file.**

12. Guided lab B: the cluster launcher, restart policy and load script (380). Creates
    `server/src/cluster/restart-policy.mts` (`createRestartPolicy({ maxRestarts, windowMs,
    backoffMs })`: `onExit(nowMs, planned, code)` returns `restart` with a delay or `give-up`;
    **`EXIT_CONFIG` never restarts**), `server/src/cluster/cluster-main.mts` (`runPrimary({ cluster,
    workers, policy, log, now, delay, onGiveUp })` over a `ClusterLike` interface so a test passes
    an emitter; returns a stop function), `server/src/cluster/worker-main.mts` (`startWorker(env)`:
    `loadConfig`, **a per-worker `logger.child({ worker, pid })`**, `installProcessHandlers`, the
    store, the server, `listen`; **it repeats the wiring of `serve.mts` instead of editing it**,
    deviation 4), `server/bin/serve-cluster.mts` (`WORKERS` or `--workers`, capped at
    `os.availableParallelism()`, **default 1**: the store is per process, deviation 5; a
    `ConfigError` in a worker exits 2 and the primary exits 2 without a loop; a give-up logs at
    `error` and exits 1), `server/bin/load.mts` (**the hand-written load run of the Part plan**:
    `fetch` with a fixed concurrency, a fixed request count, `percentile(sorted, p)` exported, a
    JSON line of `throughput`, `p50`, `p95`, `p99`; it lives in `bin/`, not `scripts/`, so
    `server/tsconfig.json` is not edited: deviation 6), `server/test/restart-policy.test.mts` (4),
    `server/test/cluster-main.test.mts` (5), `server/test/serve-cluster.test.mts` (2: a bad
    configuration exits 2 and names the variable only, **no `listen`**, as `serve.test.mts`;
    a bad `WORKERS` is rejected) and `server/test/load.test.mts` (3: `percentile` of fixed arrays,
    empty input, the p99 of 24 samples equals the maximum as 4.1.8 said), plus the fixture
    `server/test/fixtures/cluster-crasher.mts`. Tests (14): policy (4: backoff
    doubles and the `maxRestarts + 1`th crash gives up; crashes leave the window; a planned exit
    restarts at once and is not counted; **exit code 2 gives up at once**); primary
    (starts N workers; a crash restarts after the delay; a crash loop ends in `onGiveUp` and no
    more forks; `stop` ends restarts; **a real cluster with the crasher fixture gives up**); serve
    and load as above. Checkpoint: `npm test` **472**; `node --test server/test/` **166**; `npm run
    typecheck` 0; every earlier test passes unchanged. **Demo** `examples/4.9/lab-b-demo.sh`
    (port **3681**, free-checked with `curl`, the primary started with `&` and killed by pid, its
    workers found with `pgrep -P`): start with a bad `PORT` (names, exit **2**, no restarts);
    start with `WORKERS=3`; one `POST` (201); six `GET`s of the same order (**`404 404 200 404 404 200`**:
    the state limit, printed as the lab's honest result); `kill -9` of one worker and the `worker
    exited` and next `worker listening` lines (**`worker` and `pid` on every line**); `bin/load.mts`
    against `/health` with 1 and then 3 workers (**one line each, sample, the 4 CPUs shared**; or the
    optional `autocannon` from a temp folder: the writer decides and says which). **No crash route is
    added to the server.** Mutants (about 10, survivors listed; **`worker-main.mts` is covered by the
    demo only**: say so, as 4.8 did for `serve.mts` before the review). **Honest notes**: the store
    is per process and DATA_DIR is shared (appends from several processes and compaction by two:
    **not run**: the lab's default of one worker keeps the 4.8 behaviour); no graceful shutdown
    (Chapter 4.11: SIGTERM to the primary left 0 children in the plan's run: observed, not taught);
    no sticky sessions; no load balancer; **`bin/load.mts` shares the CPUs with the server it
    measures**.

13. Common mistakes and debugging clinic (230). Four cases, each with broken code, the symptom, a
    diagnosis from a run and the fix, **generated from saved files as 4.8.13**: (1) a timeout that
    kills the shell and leaves `node` running (`exec("a & b")`, `child.kill()`: the process tree,
    4.9.6); (2) `exec(`convert ${name}`)` with `name = "x; echo INJECTED"` (4.9.4); (3) a cluster
    "load test" over one keep-alive connection that shows one busy worker (4.9.7); (4) `GET` returns
    404 for an order the server stored: state in a worker (4.9.9). If words allow, a fifth: a
    worker whose handler only logs, so the primary never restarts it (4.9.8).

14. Exercises (130). Six, three tiers, each with a check: guided (1: `execBounded(file, args,
    { maxBytes, timeoutMs })` that returns `{ stdout, stderr }` or throws one of three named errors,
    tested on five tiny children; 2: `diffIpc(value)` that sends a value through `json` and `advanced`
    and returns which keys changed), independent (3: `safeArg(value)` that rejects anything that
    is not `^[A-Za-z0-9._-]+$` **and anything starting with `-`**, used with `execFile` and a `--`,
    tested with `"a; echo X"` and `"--output=/x"`; 4: `killTree(child)` that ends a shell child and
    its descendant by the group kill, checked by `/proc` states), challenge (5: `createRestartPolicy`
    extended to a **per-worker budget** (a worker slot may crash three times, a slot that exhausts
    its budget stays down while others keep running), tested with a fake clock; 6: `loadRun(url,
    { requests, concurrency })` with percentiles, **checked by a shell script that starts a
    two-worker cluster (port 0), runs it and prints one line**). Solutions in the Answer Key
    (4.9.16). Files in `examples/4.9/exercises/` and `examples/4.9/solutions/` with saved outputs, a
    `run-all.sh` printing six `FAIL`s and six `PASS`es, each check under `timeout 60` and ending
    with no child alive; **a probe that mutates each solution** (4.8's 61 of 61 killed is the bar).
    Port 0 only; **no reserved port opened**.

15. Interview (10) and quiz (9) (290). Questions only (as 4.4.14 to 4.8.15), the model answers
    in 4.9.16: interview, one follow-up each: (1) `spawn`, `exec` and `execFile`: when each; (2)
    what is shell injection and how does `execFile` change it; (3) what do `exit` and `close` mean
    and why both; (4) what does `maxBuffer` protect and what happens past it; (5) what survives
    IPC `json` and `advanced`; (6) how do you stop a child that started its own children; (7) how
    does `cluster` share one port and what does round-robin balance; (8) what restarts a dead worker
    and what stops a crash loop; (9) why did an order vanish behind two workers and what is the
    fix; (10) threads, child processes or a cluster for a given job. Quiz: nine short programs or
    outputs whose result the reader predicts, answers only in 4.9.16 (each ends with a one-line
    `text` block of the saved output produced by `quiz.mts`): (1) `exec` of `echo a; echo b` output
    lines against `execFile`; (2) the event order for a missing program; (3) a `Map` through `json`
    IPC; (4) `exitedAfterDisconnect` after `kill("SIGKILL")`; (5) the `code` and `signal` of a
    child killed by `timeout`; (6) the counts per worker over one keep-alive socket; (7) which
    `error.code` follows a 5,000-byte output with `maxBuffer: 1000`; (8) the status codes of six
    `GET`s behind three workers (answered from a saved file); (9) what `getStore()` returns in a
    forked child. Generated from `examples/4.9/quiz/` as 4.8.15.

16. Summary, cheat sheet, further reading and answer key (1,050). Summary (one sentence per core
    section; what next: Chapter 4.10, diagnosing a process that is slow or leaks, and Chapter 4.11,
    shutting it down); a **text cheat sheet generated from saved lines** (the 4.7 review F-11
    asked for generated lines; ~17 lines: the three starters, the five failure shapes, the two
    serializations, the group kill, the RR rule, the restart policy, the decision table in one line);
    a checklist; further reading (docs fetched this chapter: `child_process`, `cluster`, `os`,
    `process`, `worker_threads`, `deprecations` (DEP0190, DEP0209); `autocannon` npm page **only if
    fetched**; **no** blocked-site link); **Answer Key**: quiz answers with section numbers, the six
    exercise solutions (printed from `examples/4.9/solutions/` with their saved output slices, by
    `build-key.mjs`), interview notes as short paragraphs of about 100 words each. Prose of the key
    held to **1,050 words** (code and generated output are not prose words); if the key would
    exceed 1,200, the writer reports before writing more.

## Terms

Owns (matches course/plans/part-04.md section 3.1, the 4.9 rows, split by section):

- 4.9.2: `child process`; `spawn`, `execFile`, `exec` (one row: the three starters); `stdio
  (child)`; `exit` and `close` (child events).
- 4.9.3: `maxBuffer`.
- 4.9.4: `shell injection` (Part 08 owns the attack class; this row is the Node example and the
  rule; the Part plan says "one example").
- 4.9.5: `fork`; `IPC channel` (with `send` and `'message'`); `serialization (IPC)`.
- 4.9.6: `process tree`; `signal (sent by kill)`; `zombie process`.
- 4.9.7: `cluster` (`node:cluster`); `primary and worker`; `round-robin (cluster)`.
- 4.9.8: `worker lifecycle (exitedAfterDisconnect)`; `crash-loop guard (restart policy)`.
- 4.9.9: `vertical and horizontal scaling (process level)`; `shared-nothing`; `stateful and
  stateless process` (explains `sticky session`); `throughput`; `latency percentile`; `load run`.

Term amendments to the Part plan table (recorded in decisions.md): the Part plan's row
"`child_process` (`spawn`, `execFile`, `exec`, `fork`); stdio; IPC channel; `send` / `message`" is
**split** (4.9.2, 4.9.5); "`node:cluster`; primary and worker process; round-robin distribution;
process restart on exit" is **split** (4.9.7, 4.9.8); the "scaling" row and the "throughput;
latency percentile; load run" row **stay in one section** (4.9.9). **Added** rows (the Part plan names
none): `maxBuffer`, `exit and close (child events)`, `serialization (IPC)`, `process tree`,
`signal (sent by kill)`, `zombie process`, `crash-loop guard (restart policy)`. Explained inside
rows, not rows of their own: `exitedAfterDisconnect`, `SCHED_RR` and `SCHED_NONE`, `detached`,
`killSignal`, `timedOut`, `Symbol.dispose` for a child, `sticky session`, `os.availableParallelism`,
`autocannon`, `DEP0190`, `DEP0209`. **Named only, never defined** (owner is later): graceful
shutdown, SIGTERM handling, draining and the PID 1 problem (4.11), profiling (4.10), load
balancers and instances (9.3, 9.4), a shared store, a cache and a queue (Part 06, 07), running
untrusted code and the class of injection attacks (Part 08), `sendHandle` (named).

Existing glossary rows relied on (grep on 2026-12-22; **re-check before writing**): `AbortSignal`
(1.7.5), `exit code (process.exitCode, process.exit())` and `exit code convention (0, 1, 2)`
(4.5.10, 4.8.10), `process.argv; process.env` (4.5.10), `SharedArrayBuffer` (4.2.7), `node:test`
(1.1.7), `unhandledRejection` and `uncaughtException` (4.8.10), `flush (logger)` (4.8.11),
`correlation id (request id)` (4.8.6), `event loop delay` (4.1.8). **No glossary row exists** for
`child process`, `cluster`, `fork`, `IPC channel`, `zombie process`, `latency percentile`, `throughput`,
`shell injection`, `load run` (grep on 2026-12-22; `p99` appears only inside the 4.1.8 row's prose).

Glossary rows to add (one per owned term, sorted, in the section that defines it): **23 rows**:
`child process`; `cluster` (`node:cluster`); `crash-loop guard (restart policy)`; `exit and close
(child events)`; `fork`; `IPC channel`; `latency percentile`; `load run`; `maxBuffer`; `primary
and worker`; `process tree`; `round-robin (cluster)`; `serialization (IPC)`; `shared-nothing`;
`shell injection`; `signal (sent by kill)`; `spawn / execFile / exec`; `stateful and stateless
process`; `stdio (child)`; `throughput`; `vertical and horizontal scaling (process level)`; `worker
lifecycle (exitedAfterDisconnect)`; `zombie process`. **The writers keep the running count in
decisions.md.** Existing rows touched: none edited.

Cross-references (defined elsewhere, not redefined): `AbortSignal` 1.7.5; `execFileSync` 1.8.8;
the loop and what keeps it alive 4.1.4; CPU-bound and I/O-bound 4.2.2; worker thread 4.2.4;
structured clone 4.2.5; transfer 4.2.6; `SharedArrayBuffer` 4.2.7; worker errors 4.2.8; the pool
4.2.9; backpressure 4.4.4 and `pipeline` 4.4.7; `process.stdout` and pipes 4.5.9; the exit
codes 4.5.10 and 4.8.10; `process.env` strings 4.5.10; files as streams 4.5.4; the `'error'`
event rule 4.6.3; `AsyncLocalStorage` 4.6.7 and where the context is lost 4.6.8; sockets 4.7.2;
keep-alive 4.7.7; `fetch` with a deadline 4.7.8; the request id 4.7.11 and 4.8.6; `loadConfig`
and `ConfigError` 4.8.3; the logger, `child` and `flush` 4.8.5 and 4.8.9; the process handlers
4.8.10; the error mapping 4.8.8. Forward references only (one plain sentence, "Chapter"): 4.10,
4.11, 5.x, Part 06, 07, 08, 9.3, 9.4, 10.7.

## Lab

Part plan row 4.9 is followed with the deviations below. `acme-orders` after 4.9 (no new
dependency; `package-lock.json` unchanged; nothing under `web/` or `web-next/` changes):

Lab A (4.9.11): creates `server/src/child/run-tool.mts`, `server/src/child/summary-process.mts`,
`server/src/child/run-summary.mts`, `server/test/run-tool.test.mts` (8),
`server/test/run-summary.test.mts` (6). **Edits no earlier file.** Test count after: **458**
(444 + 14); `node --test server/test/` **152**.

Lab B (4.9.12): creates `server/src/cluster/restart-policy.mts`, `server/src/cluster/cluster-main.mts`,
`server/src/cluster/worker-main.mts`, `server/bin/serve-cluster.mts`, `server/bin/load.mts`,
`server/test/restart-policy.test.mts` (4), `server/test/cluster-main.test.mts` (5),
`server/test/serve-cluster.test.mts` (2), `server/test/load.test.mts` (3),
`server/test/fixtures/cluster-crasher.mts`. **Edits no earlier file** except
`acme-orders/package.json` (one script, `dev:cluster`, added **only if** the writer finds it useful and
says so) and `acme-orders/README.md` (one line naming `serve-cluster.mts` and the `WORKERS`
variable). Test count after: **472**; `node --test server/test/` **166**. The Part plan names
`server/src/cluster/cluster-main.mts`, `restart-policy.mts`, `server/bin/serve-cluster.mts`,
`server/src/child/export-process.mts` and `server/scripts/load.mts`: **`export-process.mts` is
`summary-process.mts`** (deviation 2) and **`scripts/load.mts` is `bin/load.mts`** (deviation 6).
**The prototype's files are in the scratch copy and are not copied into the repo**: the section
writers write the lab files afresh into `acme-orders/server/`, wrap every line to 90
characters (the prototype has long lines), fix the two type errors, re-run, and replace any figure
that differs; the prototype's counts (461 and 155 with 17 tests) are a lower-confidence check of
feasibility, **not** the plan's targets.

Must already exist (inspected 2026-12-22; all true): `createOrderServer`, `OrderServerOptions`
and `listen` in `server/src/http/http-server.mts`; `loadConfig`, `ConfigError`, `Config`,
`describeConfig`, `configSchema` (`PORT` 1 to 65,535, default 3671; **0 is invalid**, `DATA_DIR`,
`LOG_LEVEL`, `API_TOKEN` min 20 characters, no default) in `server/src/config.mts`; `createLogger`
(`child`, `flush`, `isLevelEnabled`), `stdoutSink`, `silentLogger`, `Logger` in
`server/src/log/logger.mts`; `installProcessHandlers`, `EXIT_FAILURE` 1, `EXIT_CONFIG` 2 in
`server/src/process-handlers.mts`; `openOrderStore`, `LOG_NAME` (`orders.ndjson`), `OrderStore` from
`file-store.mts`; `AppError` (generic over its code) and the type `ErrorCode` (four codes) from
`"acme-orders"`; `server/test/serve.test.mts` (**the pattern**: `spawnSync` of `serve.mts` with
only `PATH` in the environment, a bad configuration, exit 2); `server/bin/serve.mts` (not edited);
`@types/node` 26.6.6 (`ChildProcess.timedOut` **missing**; `process.send` optional); the repo's
`tsconfig.json` has `erasableSyntaxOnly` (no enums or parameter properties; `<T>` arrow generics
need a trailing comma in `.mts`: use a function declaration) and `server/tsconfig.json` includes
`src`, `test` and `bin`.

Examples (`examples/4.9/`, none imports `acme-orders`; each with saved `*-output.txt` and
`-output-run1.txt` where a number varies): `child-events.mts`, `child-stdio.mts`,
`child-limits.mts`, `child-bytes.mts`, `child-ignore-term.mts`, `shell-injection.mts`,
`shell-flag.mts`, `ipc-json.mts`, `ipc-advanced.mts`, `ipc-request-id.mts`, `ipc-child.mts`,
`kill-tree.mts`, `zombie.mts`, `kill-dispose.mts`, `cluster-share.mts`, `cluster-policy.mts`,
`cluster-keepalive.mts`, `worker-events.mts`, `worker-handler.mts`, `restart-loop.mts`,
`scale-cpu-io.mts`, `scale-memory.mts`, `scale-state.mts`, `thread-crash.mts`, `lab-b-demo.sh`,
`exercises/`, `solutions/`, `quiz/`, `templates/`, `build-section.mjs`, `build-key.mjs`,
`check-blocks.mjs` and one `probe-*.sh` per section. Ports: **3681 to 3684 reserved; 3681 opened
only by `lab-b-demo.sh`**. Every script runs under `timeout`; every example kills its children
and closes its servers in `finally`; **every probe ends by listing leftover processes (saved,
empty)**.

### Deviations from the Part plan (record in decisions.md)

1. **Sixteen sections, nine core** (4.7 and 4.8's anatomy); the decision table is its own
   section; **all sixteen are generated from templates** (4.8 generated only 7 to 16).
2. **`summary-process.mts`, not `export-process.mts`**: the Part plan's "`fork`ed child that
   exports a tenant over IPC" would re-teach 4.4's streaming export and 4.8's mapping; the
   job counts orders per tenant from the log, replies with a `Map` over `serialization:
   "advanced"` and carries the request id, so it teaches IPC and nothing else. Its name says
   what it does.
3. **A bounded runner `runTool` is added** (the brief's execFile with timeout, `AbortSignal`,
   `maxBuffer` and `AppError` mapping): it maps onto the **existing** `SUPPLIER_UNAVAILABLE`
   code with a `reason` field and **no core change**, because a new `ErrorCode` would force
   edits in `acme-orders/src` and in `STATUS_BY_CODE` (4.8.8). The reason is said in the
   section: "an outside program that failed" is an operational error of the same family as a
   supplier that failed, and a team may prefer its own code; adding one is **exercise-sized**
   (not an exercise).
4. **`worker-main.mts` repeats `serve.mts`'s wiring** (config, logger, store, server) instead of
   extracting a shared function: `serve.mts` is tested (`serve.test.mts`), printed in 4.8.12
   and closed; the duplication is **named as a cost** in 4.9.12 and the fix is a one-line
   exercise-style note, not an edit.
5. **`serve-cluster.mts` defaults to ONE worker, not `os.availableParallelism()`**: the store keeps its
   orders in a `Map` per process (4.5.12), so N workers answer `404` for an order another worker
   stored (fact 8). The lab shows the limit in the demo and documents it; `WORKERS=n`
   (capped at `availableParallelism()`) opts in. The Part plan's default is not followed.
6. **`server/bin/load.mts`, not `server/scripts/load.mts`**: `server/tsconfig.json` includes `src`,
   `test` and `bin` only; the new folder would need an edit. The measured comparison of one
   against N processes is done in 4.9.9's examples (port 0) and in the demo (port 3681).
7. **`worker-main.mts` is covered by the demo only** (a test cannot call `startWorker` with `PORT=0`
   because the config forbids it): stated, and the mutants report it.
8. **Observed-only statements** (not in the docs pages read), each says "observed on 26.14.0":
   the ENOENT event sequence (`error`, then `close -2`, no `exit`; docs say `close` "will always
   emit after `exit` ... or `error`"), `execFile` timeout giving `code` null and `timedOut` true
   (docs: `error.timedOut`), the `Buffer` arriving as `Uint8Array` under `advanced` (docs list
   `Buffer`), the grandchild's `Z` state under this sandbox's PID 1, 404 and 200 across
   workers, RSS per worker, the primary's children after SIGTERM, throughput and percentiles.
9. **Docs against run, reported both ways** (no side picked): `Buffer` under `advanced`; the
   docs' "`listen(0)` random first time, predictable after" against the run's "same port
   for every worker" (they agree: print both).
10. **Budget 6,030 words, under the Part plan's 6,400**, answer-key prose **1,050** (the 4.8
    key planned 900 and ran 1,209).
11. **Test baseline 444 and 138, not 403 and 97**: 4.8 added 18 (Lab A) + 19 (Lab B) + 4 (review
    fixes). After 4.9: **472** and **166** (28 new).

## Decisions taken in this plan (also in course/decisions.md)

- Section list: 16 sections (see table); mapping as 4.1 to 4.8; every section generated.
- Lab pieces: `run-tool.mts`, `summary-process.mts`, `run-summary.mts` (Lab A, 14 tests);
  `restart-policy.mts`, `cluster-main.mts`, `worker-main.mts`, `serve-cluster.mts`, `load.mts`
  (Lab B, 14 tests); counts 458 and 472; `node --test server/test/` 152 and 166.
- **Child-process failures map to `SUPPLIER_UNAVAILABLE` with a `reason` field; no new
  `ErrorCode`.** `retryable` only for a timeout.
- **A worker that exits with `EXIT_CONFIG` (2) is never restarted**; a crash loop gives up after
  `maxRestarts` in `windowMs` and the primary exits 1 with an `error` line.
- **Default workers 1** (state per process); `WORKERS` opts in; capped at the core count.
- Tests assert statuses, ids, codes, reasons, counts of workers seen, states, never a duration,
  never a port, never an exact per-worker split; every test that can hang carries `{ timeout:
  30_000 }` and kills its children and closes its servers in `t.after()` (the 4.7 review F-1
  pattern, **mandatory**: a test that starts a process without `t.after()` is a finding);
  `once` that watches an event is created **before** the call (4.2.12); no test listens on a
  fixed port; **no test depends on `PORT=0`** (the config forbids it).
- Measurements: only shapes are claimed (4 workers beat 1 on a CPU-bound route, no gain on an
  I/O-bound one); rates, percentiles, RSS and counts per worker are samples, printed from one
  saved run with the varying numbers named; the generator shares the CPUs.
- Docs for this chapter are the full `.json` pages (`child_process`, `cluster`, `os`, `process`,
  `worker_threads`, `deprecations`); the converter walks `signatures[].params[].options`.
- `autocannon` is named; at most one run from a `mktemp -d` folder, never a dependency of the repo.

## Versions

Rows of course/versions.md the `::: version` box uses (4.9.1): Node.js 26.14.0 (with the
2026-12-20 note: v26.15.1 current, pin kept), TypeScript 6.0.3, `@types/node` 26.6.6, tsx
4.23.15 (`npm test` only), **autocannon 9.0.0** (the Part plan row: `npm view autocannon version`
printed `9.0.0`, `time.modified` `2026-11-06T17:46:44.545Z` on 2026-12-22; it installed in a temp
folder with exit 0; **not a dependency**). **New values** taken from runs and the docs, to be added by
the 4.9.1 writer as a "Runtime facts checked locally (Chapter 4.9, 2026-12-22, Node.js 26.14.0)"
block in `course/versions.md`, each with the command that printed it: `subprocess.timedOut` added
v26.14.0 (`child_process.json`); `subprocess[Symbol.dispose]` added v20.5.0 and v18.18.0, no
longer experimental v24.2.0; `options.signal` v15.4.0 (`exec`) and v15.4.0 and v14.17.0
(`execFile`); `timeout` for `spawn` and `fork` v15.13.0 and v14.18.0; `net.BoundSocket` can be sent
v26.10.0 (named); DEP0190 documentation-only v23.11.0 and v22.15.0, runtime v24.0.0; DEP0209
documentation-only v26.8.2 (`deprecations.json`); `Advanced serialization` added v13.2.0 and
v12.16.0; `cluster.isMaster` and `setupMaster` deprecated v16.0.0, `setupPrimary` added v16.0.0;
`cluster.schedulingPolicy` added v0.11.2; `os.availableParallelism()` added v19.4.0 and v18.14.0
(`os.json`); worker threads' `process.env` a copy since v11.14.0 (already in versions.md); the
`@types/node` 26.6.6 gap (`grep -c timedOut` 0). No new tool is installed.

Version-sensitive facts to flag with `::: version`: `subprocess.timedOut` and the typing gap
(4.9.3); DEP0209 and `signal` (4.9.3); DEP0190 (4.9.4); `Symbol.dispose` stable v24.2.0 (4.9.6);
`isMaster` against `isPrimary` (4.9.7); the Windows scheduling default (4.9.7: **text, not
run**); `os.availableParallelism()` (4.9.9: the libuv page **not fetched**); the Linux-only
`/proc` states (4.9.6).

## Docs

Fetched 2026-12-22 through the egress proxy with `curl` as the **full `.json` pages**
(`https://nodejs.org/docs/latest-v26.x/api/<name>.json`, HTTP 200 each; **not through a
summariser**): the writers re-fetch and quote from the page they read. Read: see fact 10.
**Blocked** (HTTP 403 from the egress proxy, per the task): `github.com`, `docs.libuv.org`,
`nextjs.org`, `web.dev`: not fetched; the libuv `uv_available_parallelism` page is **not
fetched** (the Node docs' wrapper sentence is quoted instead). **Not fetched**: the
`autocannon` README (the npm registry text via `npm view autocannon readme` is reachable: the
writer reads it before naming a flag), MDN pages on signals, `man 7 signal` and `man 2 waitpid`
(not reachable by design: the book says "see `signal(7)`" as the docs do and **does not claim**
their content), the twelve-factor page.

## Notes for section writers

Lessons from reviews/chapter-4.1.md to 4.8.md and the 3.x reviews (all apply) plus this
chapter's rules:

- **Re-run before you print.** Every number in this plan is one session's observation. Run each
  example into a saved file and print what the run printed. If a fact does not reproduce, say what
  the run showed and record it in the progress log and decisions.md. Counts that vary (requests
  per worker under `SCHED_NONE`, rates, percentiles, RSS, the start time) are **samples**:
  print one saved run and say which numbers vary; **print no port, no pid, no `Date`, no
  absolute path** (replace them in the script before saving).
- **Every prose pointer to a printed command or output is followed by its block**; every quoted
  line (an event list, an error code, a `/proc` state) is a block with a saved file behind it.
- **`NODE_OPTIONS` first** for any probe that starts a child `node`; `timeout 60` on every run.
  Never `pkill`; bounded waits; no bare `wait`; **`$!` is the pid of the thing you started**
  (do not put `timeout` in front of a background cluster: start it directly and wrap the whole
  script); workers are found with `pgrep -P`; **no example may hang and none may leave a
  process behind** (leftover listing saved). Crash modes run in a child with a `timeout`.
- **No unmeasured claims**: no "a cluster is faster" (4 workers served a CPU-bound route faster:
  the run, with its limits), no "`advanced` is slower or faster" (not measured), no "processes
  are heavier than threads" without the runs (4.2's measured start-up line and 4.9.9's RSS), no
  "round-robin is fairer" beyond the docs' sentence and the run's one sample, no "`execFile` is
  faster" (the docs say "slightly more efficient": quote, do not measure). Where the plan says
  "not run" or "not measured", say so.
- **Docs quotes**: re-read the docs entry for each quote; paraphrase except where a sentence is
  the point (`exec`'s "Never pass unsanitized user input", the Linux "child processes of child
  processes will not be terminated" sentence, the cluster "does not provide routing logic"
  sentence, `maxBuffer`'s "child process is terminated"). **When a run and the docs differ,
  print both and pick no side.**
- **State a cause as fact only when a saved run shows it**: "the grandchild lived because the
  shell was killed and the signal went to the shell only" is shown by the tree run; "the
  zombie stayed because PID 1 does not reap" is an **inference from this sandbox**, say so.
- **Do not teach**: signal handling and shutdown (4.11), profiling a worker (4.10), a load balancer
  or an orchestrator (9.3, 9.4), a queue or a store (Part 06, 07), the class of injection attacks
  (Part 08), `sendHandle`, `worker_threads` again (4.2), structured clone again (4.2.5).
- **Never log a whole request, response or `process.env` in an example**; examples that print a
  secret use the obviously fake `tok_fake1` form (3.11 convention); the injection payload is
  `echo` only, **never a destructive command, even in a quoted string**.
- **Do not edit closed sections**: 4.1 to 4.8 stay as they are; quote 4.8's **templates**, not the
  generated 4.8.15 and 4.8.16 (4.7 review F-11). If `check-book` compares a closed section
  against a changed file, stop and report.
- Pasted blocks equal saved output line for line; the `$ node examples/4.9/x.mts` line is the
  convention (**only the first `$ bash ...` line of an output block is what the reader types**);
  lines that vary are named in the text. Lab code imports the core only through `"acme-orders"`;
  **lab tests import `../src/...` relatively like the existing server tests**; every code block
  carries a `// file:` line and is byte-identical to the file; **tests carry no durations**;
  temporary folders are removed in `finally` or `t.after()`; **a `/proc` read is Linux-only and
  the example says so**.
- `check-refs`: forward references to Chapters 4.10, 4.11, 5.x, Parts 06, 07, 08, 9.3, 9.4 and 10.7
  are expected (use "Chapter", not "Section", for another chapter's forward reference);
  sections 4.9.1 to 4.9.16 resolve; 4.1 to 4.8 are closed: **do not edit them** (4.2.2's "Chapter
  4.9", 4.7.2's "Chapter 4.9" and 4.8's "Chapter 4.9" pointers are kept by 4.9.10, 4.9.7 and
  4.9.8).
- Glossary: update `course/glossary.md` in each section's session, sorted; the rows above. The
  first section writer adds the runtime-facts block to `course/versions.md`; no other section
  edits it.
- Word counts include headings; ceilings are +8% of the section target and the chapter hard cap is
  7,000 prose words. Wrap prose at 88 columns. Code lines at most 90 characters (shell included).
  At most 25% bullets and tables per teaching section; the cheat sheet is a code block.

## Risks

- **A hang or a leaked process is the failure mode** (a child that ignores `SIGTERM`, a cluster
  that is not disconnected, a `fork` with a listener that keeps the channel open): every example
  has a bounded wait, a `timeout` and a `finally` that kills by pid; **a hung or leaking example is a stop
  condition** (CLAUDE.md stop rules); the probe ends with a leftover listing.
- **Sampled measurements** (facts 4, 6, 7): rates, percentiles, RSS and the `SCHED_NONE` counts are
  one session's samples on a 4-CPU sandbox whose generator shares the CPUs; the book prints one saved
  run, names which numbers vary and asserts shapes only.
- **`/proc` and `PID 1` are environment facts**: the grandchild's `Z` state, `pgrep -P` and
  `/proc/<pid>/stat` are Linux-only and the sandbox's PID 1 does not reap; the writer says so and does
  not generalise to containers (Chapter 4.11).
- **The state limit is a feature of the demo**: the lab's server answers 404 for an order another
  worker stored (fact 8). A reader may take it as a bug in the lab; 4.9.9 and 4.9.12 say it is the
  chapter's point and where the fix lives (Part 06 and Part 07). **Concurrent appends and compaction from
  several processes** are named and **not run**.
- **Docs against run** (deviation 9; facts 1, 2, 4): the `Buffer` under `advanced`, ENOENT events;
  print both ways.
- **`@types/node` does not declare `subprocess.timedOut`** (fact 1): the lab's workaround must keep
  strict TypeScript without `any`; the writer reports what the compiler said and how the type is
  narrowed.
- **`worker-main.mts` is untested except by the demo** (deviation 7): the mutant run lists it among
  the survivors, as 4.8.12 did for `serve.mts` (15 survivors, then fixed by the review: **plan a
  `serve-cluster` test that spawns the script with a bad configuration and with a bad
  `WORKERS`**, which is already in the 14).
- **A real-cluster test uses global state** (`cluster.setupPrimary({ exec })`): safe only because
  `node --test` gives every file its own process; the test says so in a comment and restores
  nothing.
- **The word budget** (6,030) holds only if 4.9.9 and 4.9.16 do not grow: 4.9.9 carries three
  measurements and six terms; 4.9.16 carries six full solutions; the trim order above names what goes
  first. Review fixes in 4.4 to 4.8 added 500 to 1,000 words: the plan leaves 970 under the cap for
  them.
- **Security wording**: the injection example runs `echo` only; the chapter does not teach an attack
  and does not advise on untrusted code (Part 08). A reader who wants more is pointed forward.
