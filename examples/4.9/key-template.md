@@generated@@
## 4.9.16 Summary, cheat sheet, answer key

A child process is another program, started with `spawn`, `execFile` or `exec`
(4.9.2); its output and run time are bounded (4.9.3) and its arguments never reach a
shell (4.9.4). `fork` adds a message channel whose serialization decides what
survives (4.9.5). Stopping a child means stopping its tree (4.9.6). A cluster shares
one port between workers (4.9.7) that the application restarts, with a guard against
loops (4.9.8). More processes scale CPU work, not state (4.9.9), and the decision
between threads, children and a cluster rests on measured costs (4.9.10). Chapter 4.10
diagnoses a process that is slow or leaks; Chapter 4.11 shuts it down.

```text
Starters   spawn streams; execFile buffers, no shell; exec: shell, one string
Events     exit: ended; close: ended and stdio closed; no program: error, close
Limits     maxBuffer 1 MiB default, counted in bytes; timeout: code null, SIGTERM
Injection  execFile, an argument array, "--", an allow-list; shell:true is DEP0190
IPC json   Map, Set -> {}; Date -> string; NaN -> null; BigInt throws; advanced keeps
Context    the store is per process: getContext() is undefined in a child
Tree       kill() signals one pid; detached: true, then process.kill(-pid)
Zombie     ended, status not collected; nothing is left to signal
Cluster    primary holds the socket; workers listen(0) report one port; SCHED_RR
Balance    round-robin balances connections: keep-alive, 40 requests on one worker
Restart    the application restarts: 5, 10, 20 ms, then give-up; exit 2 is not retried
Planned    exitedAfterDisconnect is true only after disconnect(); false after SIGKILL
State      shared-nothing: POST on one worker, GETs 404 404 200 404 404 200
Scale      CPU route {{cpu1}} rps on 1 worker, {{cpu8}} on 8; I/O route {{ioall}}
Start      thread {{threadMs}} ms, +{{threadMib}} MiB (main grew); child {{childMs}} ms,
           {{childMib}} MiB (its own)
Choose     another program: child; shared memory: thread; one port: cluster
Not run    Windows, sticky sessions, container CPU limits, a native crash in a thread,
           a thread pool behind a transferred net.Server
```

Further reading, the Node.js v26 pages read for this chapter (saved in
`probe-docs-output.txt` and `probe-decision.sh`):
[child_process](https://nodejs.org/api/child_process.html),
[cluster](https://nodejs.org/api/cluster.html), [os](https://nodejs.org/api/os.html),
[worker_threads](https://nodejs.org/api/worker_threads.html),
[esm](https://nodejs.org/api/esm.html) (`import.meta.main`) and
[deprecations](https://nodejs.org/api/deprecations.html) (DEP0190, DEP0209).
Not fetched: the `autocannon` page; the load generator here was `load.mts`.

::: version
Runs: Node.js 26.14.0, 4 CPUs, Linux. `subprocess.timedOut` is added in v26.14.0 and
untyped in `@types/node` 26.6.6 (4.9.3). `cluster.setupPrimary` is v16.0.0; DEP0190
is a runtime deprecation since v24.0.0. Docs: `latest-v26.x`.
:::

### What we did not verify

Windows (`.cmd` files, process groups, scheduling default); a worker thread inside a
cluster worker; a native crash in a thread; a thread pool behind a transferred
`net.Server` (docs only); sticky sessions; a container's CPU limit in
`availableParallelism` (not in the Node `os` page; libuv's page was not read);
`NODE_CLUSTER_SCHED_POLICY`; `sendHandle`; several processes on one `DATA_DIR`; why a
group-killed grandchild lingers as a zombie (an inference); Node.js 26.15.1;
`autocannon`.

### Quiz answers

The quiz output, saved twice, identical (`quiz.mts`):

@@text examples/4.9/quiz/quiz-output.txt@@

**1.** `exec` ran a shell, so both `echo` commands ran: `"a\nb\n"`. `execFile` took
the whole string as a program name and gave `ENOENT` (4.9.4).

**2.** `error`, then `close`; no `exit`, since no process started (4.9.2).

**3.** `{}` for a `Map` under `'json'` (4.9.5).

**4.** `false`: `exitedAfterDisconnect` is true only for a planned `disconnect()`
(4.9.8).

**5.** `code=null`, `signal=SIGTERM` (4.9.3).

**6.** All forty on one worker; the other three got none, under `SCHED_RR` and
`SCHED_NONE` alike (4.9.7).

@@evidence@@
examples/4.9/cluster-share-output.txt :: keepalive$ :: 5
@@end@@

**7.** `ERR_CHILD_PROCESS_STDIO_MAXBUFFER` (4.9.3).

**8.** `404 404 200 404 404 200`: the three workers each held their own memory; only
the one that stored the order answered 200 (4.9.9).

@@evidence@@
examples/4.9/scale-state-output.txt :: ^(POST|six)
@@end@@

**9.** `undefined`: the context lives in the parent and is not sent (4.9.5).

### Exercise solutions

From the repository root; the check scripts print the lines below (saved twice,
identical; 51 of 52 mutants died, one survived, 4.9.14):

```text
$ node examples/4.9/exercises/ex-exec/check-exec.mjs
$ bash examples/4.9/exercises/run-all.sh solutions
```

**1. `execBounded`.** `timeout`, `killSignal` and `maxBuffer` map to three named
errors; a stubborn child gets `SIGKILL` (4.9.3).

@@code ts examples/4.9/solutions/ex-exec/exec-bounded.mts@@

@@slice examples/4.9/solutions/solutions-output.txt exec@@

**2. `diffIpc`.** Send a value through both modes and list the keys that changed
(4.9.5).

@@code ts examples/4.9/solutions/ex-ipc/diff-ipc.mts@@

@@slice examples/4.9/solutions/solutions-output.txt ipc@@

**3. `safeArg`.** An allow-list, no leading dash, `--` before the name, no shell; the
text end is checked so `"ok\n"` fails (4.9.4).

@@code ts examples/4.9/solutions/ex-arg/safe-arg.mts@@

@@slice examples/4.9/solutions/solutions-output.txt arg@@

**4. `killTree`.** Group-kill a detached child, then await its end (4.9.6).

@@code ts examples/4.9/solutions/ex-kill/kill-tree.mts@@

@@slice examples/4.9/solutions/solutions-output.txt kill@@

**5. `slotPolicy`.** A crash budget per slot; give-up sticks; exit code 2 gives up at
once (4.9.8).

@@code ts examples/4.9/solutions/ex-budget/slot-policy.mts@@

@@slice examples/4.9/solutions/solutions-output.txt budget@@

**6. `loadRun`.** Fixed concurrency, status counts and percentiles; the check starts
a two-worker cluster on port 0 (4.9.9).

@@code ts examples/4.9/solutions/ex-load/load-run.mts@@

@@slice examples/4.9/solutions/solutions-output.txt load@@

### Interview notes

**1. `spawn`, `execFile`, `exec`.** `spawn` streams output and suits large or endless
output; `execFile` buffers it behind one `await` and suits small output; `exec` starts a
shell and takes one string, so use it almost never (4.9.2). Follow-up, which for the
supplier converter: `execFile`, since no shell parses the arguments and `maxBuffer` and
`timeout` bound it (4.9.3). Trade-off: `exec` gives pipes and globs in one line; a
pipeline belongs in a script file run by `execFile`. Failure mode: unbounded output ends
in `ERR_CHILD_PROCESS_STDIO_MAXBUFFER`; switch to `spawn` and own the backpressure. Each
start creates a whole runtime (4.9.9). In tests, run `process.execPath`.

**2. Shell injection.** Input that a shell reads as syntax (`;`, `&&`, `$(...)`), so
data becomes a command (4.9.4). `execFile` takes a program and an argument array and no
shell, so the whole string reaches the program as one argument. Follow-up: it does not
stop argument injection; a value starting with `-` is still an option, so use `--` and
an allow-list. Chapter 8.2 owns the attack class. Test with `"a; echo X"` and expect one
output line, not quote escaping. Trade-off: arrays lose pipes and globs. Failure mode:
`shell: true` joins `args` into one string again (DEP0190), so injection works again.

**3. `exit` and `close`.** `exit` means the process ended; `close` means it ended and
its stdio streams have closed (4.9.2). A grandchild holding the pipe open made `exit`
fire first, then the data, then `close`. Follow-up, where to read output: in `close`.
Trade-off: `close` can wait on a descendant that keeps the pipe open. Failure mode:
acting on `exit` loses or cuts the output; a missing program gives `error` and `close`
with -2 and no `exit`, and an `error` with no listener throws. A listener on `exit`
alone never sees a start failure. Read `code`, not `message`. In tests, wait for
`close`.

@@evidence@@
examples/4.9/child-events-output.txt :: no such program
@@end@@

**4. `maxBuffer`.** It caps the bytes `execFile` keeps from stdout or stderr, by default
1 MiB (4.9.3). Past it the child is terminated (`SIGTERM`), the output is truncated and
the error code is `ERR_CHILD_PROCESS_STDIO_MAXBUFFER`. Follow-up, bytes or characters:
bytes; 12 bytes failed `maxBuffer: 12` for four characters. Trade-off: a small limit
protects memory and cuts legitimate output; stream with `spawn` instead. Failure mode:
retrying that error, because the program prints the same output again. Set both limits
and retry only the timeout. A timeout has `code` null and `timedOut` true; a child may
ignore `SIGTERM`, so `killSignal` can pick `SIGKILL`.

**5. IPC serialization.** Under `'json'` (the default) a `Map` and a `Set` arrive as
plain objects, a `Date` as a string, `NaN` as `null`, `undefined` keys vanish and a
`BigInt` makes `send` throw (4.9.5). `'advanced'` (the `node:v8` serializer) kept all of
them. Follow-up, does the context cross: no, the store is per process, so send the
request id and restore it with `withContext`. Trade-off: `'json'` is portable;
`'advanced'` is "not a full superset of JSON" (properties set on a `Map` are lost).
Failure mode: trusting a message from your own child; check the shape of every message.
Speed was not measured.

**6. Stopping a tree.** `child.kill()` signals one pid; a shell's own child, the
grandchild, keeps running, adopted by process 1 (4.9.6). Start the child with `detached:
true`, which makes it a process group leader on POSIX, then `process.kill(-pid,
"SIGTERM")`. Follow-up, a zombie: an ended process whose parent has not collected its
status; it has already ended, so nothing is left to signal. Trade-off: a group kill
reaches the tree but needs POSIX and `detached`. Failure mode: a signal a child ignores;
follow with `SIGKILL`, and kill only pids you started.  The saved run showed the
grandchild adopted by process 1.

@@evidence@@
examples/4.9/stop-tree-output.txt :: ^(-- |after:|end:)
@@end@@

**7. One port in a cluster.** The primary holds the listening socket; workers calling
`listen(0)` all report one port (4.9.7). With round-robin (`SCHED_RR`, the default
except on Windows) the primary accepts each connection and hands it to the next worker,
so it balances connections, not requests. Follow-up, `SCHED_NONE`: the operating system
picks, and the counts were uneven (15, 6, 14, 5). Trade-off: a cluster uses cores but
isolates memory. Failure mode: a keep-alive client reuses one socket, so forty requests
reached one worker; a load test over one connection measures one worker. The docs add
built-in smarts against overload (not run).

**8. Restarting workers.** The application restarts them: the docs say managing the pool
is the application's responsibility (4.9.8). A policy restarts an unplanned `exit` after
a delay that doubles, and gives up when `maxRestarts` exits fall inside `windowMs`.
Follow-up: `exitedAfterDisconnect` is true only for a planned `disconnect()`. Trade-off:
a longer delay slows recovery; give-up needs an operator or a supervisor (Chapter 4.11).
Failure mode: exit code 2 (a bad configuration) restarted, or restarts with no delay and
no limit, a CPU-pinned loop. A give-up is an `error` log, never silent. A restart
without a delay or a count hides the fault in a flood.

@@evidence@@
examples/4.9/restart-loop-output.txt :: ^(worker|forks)
@@end@@

**9. A vanished order.** The `POST` reached one worker and stored the order in that
worker's memory; the next `GET`s went to others and gave 404 (4.9.9). The design is
shared-nothing: each process owns its memory, and a shared folder did not help because
the store loads its file once at open (4.5.12). Follow-up, the fix: move state out of
the process, to a database, a cache or a queue. Trade-off: a store adds a network hop
and a dependency; sticky sessions pin a client but die with the worker. Failure mode: a
session or order index held in a variable.

**10. Threads, child or cluster.** Another program: a child process. Shared memory or
cheap large data: a worker thread. The same port across processes: a cluster, the tested
way. Otherwise one process (4.9.10). Follow-up, for Acme Orders: the I/O-bound order
server wants a cluster, pricing wants the thread pool, the supplier converter wants a
child. Trade-off: a thread shares its process and starts in {{threadMs}} ms; a child
pays {{childMs}} ms and {{childMib}} MiB; a cluster multiplies memory. Failure mode: a
thread for a socket, or a process per request, paying start-up each time. Name the cost
with a number, not a feeling.

@@evidence@@
examples/4.9/start-cost-samples.txt :: ^(worker thread|forked child)
@@end@@
