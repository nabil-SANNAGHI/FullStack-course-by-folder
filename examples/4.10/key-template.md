@@generated@@
## 4.10.16 Summary, cheat sheet, further reading and answer key

`rss`, `heapUsed`, `external` and `arrayBuffers` move for different reasons, and an
out-of-memory abort prints a fixed message (4.10.2). `--trace-gc` and the `gc` entries
show what survives a collection, the heap floor (4.10.3). A CPU profile is nodes,
samples and gaps; self time is a node's own, total time adds its callees (4.10.4).
Marks, `timerify` and a channel time one path, and the entries must be cleared
(4.10.5). A heap snapshot lists every live object and stops a loaded node for seconds
(4.10.6); a reader sorts by retained size, and three snapshots show what keeps growing
(4.10.7). Six shapes leak, each with a fix that a live count pins (4.10.8). A
`WeakRef` cache, a finalizer and a bigger heap are not fixes (4.10.9). On a live node
the cheap tools come first and the files are secrets (4.10.10). The labs build a
guarded endpoint (4.10.11) and a summariser with a leak test (4.10.12). Chapter 4.11
covers shutting a process down and running it in a container.

```text
Memory     rss: whole process; heapUsed: JS; Buffer bytes: external, arrayBuffers
Limit      heap_size_limit = flag + {{limitGap}} MiB here; default {{defaultLimit}} MiB here
OOM        FATAL ERROR: Ineffective mark-compacts ...; SIGABRT (shell: 134)
GC trace   --trace-gc: time, kind, before (total) -> after (total) MB, mu, reason
Floor      leaky {{leakyFirst}} -> {{leakyLast}} MiB after Mark-Compact; fixed {{fixedFloor}}
CPU        --cpu-prof (restart); v8.startCpuProfile (a window; string); Session
Self       a sample owns the gap after it; total = self + callees; sort by self
Timing     clear marks; timerify p99 {{timerifyP99:to}} ns; an async call is its wait
Snapshot   writeHeapSnapshot; --heapsnapshot-signal; near-limit: one file, then abort
Cost       loop stopped {{snapGap:to}} ms, RSS x{{snapRatio:to}}: out of rotation first
Reading    retained size and growth over three files; Buffer: JSArrayBufferData
Shapes     cache, emitter, timer, abort, context, array
Fixes      bound it; off(same fn); clearInterval; finally; off(bound); ring
Not fixes  WeakRef cache, finalizer, bigger heap (flag 96: 320,000 records)
Tests      count live objects with queryObjects; never heapUsed, pauses, finalizers
Live       getReport {{reportMs:to}} ms, --report-exclude-env; --inspect: localhost only
Order      CPU: profile; memory: rss up? heap floor or external? snapshot, else report
```

### Checklist

- Which number moved: `rss`, the heap floor after full collections, or `external` and
  `arrayBuffers`? If only `rss`, say what was not measured.
- Read a profile by self time; sort a snapshot by retained size.
- Clear marks and measures, or use a histogram.
- Snapshot only a node out of rotation, three times, into a private folder, then delete.
- Prove a fix with a live-count test, not with `heapUsed`.
- Guard the endpoint: off by default, loopback, a token.

### Further reading

The Node.js v26 pages read for this chapter:
[cli](https://nodejs.org/api/cli.html), [process](https://nodejs.org/api/process.html),
[v8](https://nodejs.org/api/v8.html),
[perf_hooks](https://nodejs.org/api/perf_hooks.html),
[inspector](https://nodejs.org/api/inspector.html),
[report](https://nodejs.org/api/report.html) and
[diagnostics_channel](https://nodejs.org/api/diagnostics_channel.html). Two Node.js
guides were fetched and quoted, in 4.10.3 and 4.10.7:
[GC traces guide](https://nodejs.org/learn/diagnostics/memory/using-gc-traces) and
[heap snapshot guide](https://nodejs.org/learn/diagnostics/memory/using-heap-snapshot).

### What we did not verify

Chrome DevTools; the overhead of a profile, a mark or an observer; a report of a large
heap; `--inspect` under load; Windows; a container's memory limit (Chapter 4.11); the
other `diagnostics` guides, which were not fetched.

### Quiz answers

The quiz output, saved twice, identical (`quiz.mts`):

@@text examples/4.10/quiz/quiz-output.txt@@

**1.** `external` and `arrayBuffers`; `heapUsed` and `rss` did not. That the untouched,
zero-filled pages kept `rss` low fits the run, not proven (4.10.2, 4.10.13).

**2.** `code=null`, `signal=SIGABRT`. A shell shows 134, which is 128 plus 6:
arithmetic, not a saved run (4.10.2).

**3.** `Mark-Compact` twice, before equal to after at one decimal: nothing was
freed (4.10.3).

**4.** Self 100 us; the 1,800 us of `parse` is in `handle`'s total 1,900 (4.10.4).

**5.** A string (4.10.4).

**6.** One: `clear()` drops the Map's references, but `newest` holds record 99 (4.10.8).

**7.** Three: `bind` returned a new function, so `off(original)` removed nothing
(4.10.8, 4.10.13).

**8.** No warning: an `AbortSignal` does not warn by default; a plain `EventTarget`
did (4.10.8).

**9.** Bound 7, plain `undefined` (no store outside `run`); one extra `Tracked`, since
the bound function keeps a context that holds the record (4.10.8, 4.6.8).

@@evidence@@
examples/4.10/leak-shapes-output.txt :: ^(shape|cache|abort|context)
@@end@@

### Exercise solutions

From the repository root, `bash examples/4.10/exercises/run-all.sh` printed the
lines below for the solutions (saved twice, identical; 99 of 103 mutants died and the
four survivors are equivalent, 4.10.14):

**1. `growthPerMinute`.** The least-squares slope, so a sawtooth does not fool it
(4.10.3).

@@code ts examples/4.10/solutions/ex-growth/growth.mts@@

@@slice examples/4.10/exercises-output.txt growth@@

**2. `topConstructors`.** Retained size, then name (4.10.7).

@@code ts examples/4.10/solutions/ex-top/top.mts@@

@@slice examples/4.10/exercises-output.txt top@@

**3. `foldedLines`.** A sample is charged the gap after it, the root is left out
(4.10.4, 4.10.12). The recursive `walk` would overflow on a call stack thousands of
frames deep; Lab B's `foldedStacks` uses a loop, and a deep profile was not run.

@@code ts examples/4.10/solutions/ex-folded/folded.mts@@

@@slice examples/4.10/exercises-output.txt folded@@

**4. `leakGuard`.** Run the work, then count live objects (4.10.8).

@@code ts examples/4.10/solutions/ex-guard/guard.mts@@

@@slice examples/4.10/exercises-output.txt guard@@

**5. The cache.** `close()` clears the map, the bus listener and the timer; the test
counts each (4.10.8).

@@code ts examples/4.10/solutions/ex-fix/cache.mts@@

@@code ts examples/4.10/solutions/ex-fix/leak-check.mts@@

@@slice examples/4.10/exercises-output.txt fix@@

**6. `GET /debug/timing`.** A token guard that reads the header only, 401 and 405, and
a channel subscriber that `stop()` removes (4.10.5, 4.10.11).

@@code ts examples/4.10/solutions/ex-timing/diag-copy.mts@@

@@slice examples/4.10/exercises-output.txt timing@@

### Interview notes

**1. The four numbers.** `rss` is the whole process, `heapUsed` the JavaScript
objects, `external` memory of C++ objects tied to JavaScript, `arrayBuffers` its part
in buffers (4.10.2). Follow-up, a `Buffer`: `external` and `arrayBuffers` move,
`heapUsed` does not; a snapshot lists the bytes in a separate `system /
JSArrayBufferData` row (4.10.13). Trade-off: `memoryUsage()` walks pages, so a sampler
calls `memoryUsage.rss()` (not timed). Failure mode: alerting on `rss` alone explains
nothing, and watching `heapUsed` misses a buffer leak.

**2. An out-of-memory crash.** `FATAL ERROR: Ineffective mark-compacts near heap limit`
follows two `Mark-Compact` lines that freed nothing; the parent sees `SIGABRT` (4.10.2).
First: read the trace and compare `heap_size_limit` with `heapUsed`. Trade-off:
`--heapsnapshot-near-heap-limit=1` keeps one file, but a snapshot needs memory near the
limit (4.10.6). Failure mode: raising `--max-old-space-size`; the child under 96 kept
320,000 records against {{bigger48}} under 48, and still aborted (4.10.9).

**3. Leak or allocation rate.** A high rate means frequent scavenges; a leak raises
the heap floor, the used size after a full collection (4.10.3). Follow-up, the number:
the after-arrow value of the `Mark-Compact` lines. The leaky loop's floor went from
{{leakyFirst}} to {{leakyLast:to}} MiB; the fixed one stayed at {{fixedFloor}}.
Trade-off: the trace needs no code change but is text; the observer is structured but
in process, and the cost of either was not measured. Failure mode: reading `heapUsed`
between collections, which includes garbage.

**4. A CPU profile.** Nodes (a function in one call path), samples and `timeDeltas`
(4.10.4). Self time is a node's own gaps; total adds its callees. Follow-up: in the
hand-made profile `handle` had self 100 us and total 1,900 us, and sorting by total puts
the runtime's entry frames on top. Trade-off: `--cpu-prof` covers the run but needs a
restart; `v8.startCpuProfile` takes a window. Failure mode: hits count samples, not
time; which sample owns a gap is the script's choice, not checked against DevTools.

**5. A slow handler.** Cheapest first: time the path with marks, `timerify` or a channel
(4.10.5); find the function with a CPU profile (4.10.4); a report or snapshot only for
memory (4.10.6, 4.10.10). Follow-up, costs: marks are cheap but 60,000 uncleared entries
took the heap from 8 to 14 MiB; `getReport()` took {{reportMs:to}} ms on a small heap; a
snapshot stopped the loop {{snapGap:to}} ms. Trade-off: timing needs the right place.
Failure mode: a snapshot on a node that serves traffic.

**6. Shallow and retained.** Shallow is an object's own bytes; retained is what
freeing it frees, its bytes plus what only it keeps alive (4.10.7). Follow-up: A
dominates B when every path from a root to B passes through A; in the hand-built graph
A retained 10 + 5, and the weak edge added nothing. Trade-off: retained size needs a
dominator pass; reading three files took {{readMs}} ms, so parse big files elsewhere.
Failure mode: sorting by shallow size, or taking one file; `(string)` tops both sorts,
so read the rows below it and the count growth.

**7. Three snapshots.** Take three under steady load; a class that grows in both steps
is the leak (4.10.7): `LeakedOrder 1000 -> 2000 -> 3000` while `Scratch` stayed 0.
Follow-up, why three: one pair shows what grew once, such as start-up allocation; the
second step shows what grows again. Trade-off: each file blocks a node for seconds
(4.10.6). Failure mode: a snapshot before bootstrapping ends, or on a node in the pool;
the retainer path then names what holds the object.

**8. Leak shapes.** A cache with no bound: keep the newest 10. An emitter: `off` with
the same function (2,000 listeners to 0). A timer: `clearInterval`; `unref` left 2,000
alive. An abort signal: remove the listener in `finally`. A context: `off` the bound
function. An array: a ring (4.10.8). Trade-off: what to evict is a design decision.
Failure mode: `setMaxListeners(0)` hides the warning, not the leak; an `AbortSignal`
never warned. A live-count test catches the rest.

**9. A `WeakRef` cache.** The collector decides when an entry goes (4.10.9). In the
same job a collection freed nothing; in the next task all but one record were gone,
yet the map held 2,000 cells and no callback had run (50 ms later it held one). When
an entry goes is the collector's choice, and MDN allows never, so the hit rate cannot
be tested and you do not bound the cache. Follow-up: a bounded cache (10 kept, not
2,000), or a `WeakMap` when a value's life equals its key's. Failure mode: a finalizer
that runs late, and a bigger heap, which only moves the date.

**10. A live node.** Ask in order: sample memory, take a report, profile if drained,
snapshot only out of rotation (4.10.10). Follow-up, costs: `getReport()`
{{reportMs:to}} ms, the snapshot {{snapGap:to}} ms of stopped loop and RSS
x{{snapRatio:to}}. Secrets: a report holds `environmentVariables`
(`--report-exclude-env` drops them), a snapshot holds values. Trade-off: `--inspect`
is a debugger, so bind localhost; a flagless process opened one on `SIGUSR1`, and
`--disable-sigusr1` stops it. Failure mode: a public bind allows remote code execution
(docs).