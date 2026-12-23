@@generated@@
## 4.11.16 Summary, cheat sheet, further reading and answer key

A listener replaces the default exit on `SIGTERM`; a shell reports 128 plus the
signal number (4.11.2). `drain()` reaps idle sockets (4.11.3). Shutdown steps run in
order under one deadline (4.11.4). A cluster stops with its restart policy off
(4.11.5). Liveness asks only whether the process answers; readiness decides traffic
(4.11.6). PID 1 needs a handler or `--init` (4.11.7). The heap flag and the container
limit are two numbers (4.11.8). `HEALTHCHECK` reports and heals nothing (4.11.9).
Timeouts must nest (4.11.10). The labs built a coordinator with probes (4.11.11) and
an entry point, a cluster stop and an image (4.11.12).

Part 04 followed one process from the loop (4.1) through blocking, buffers, streams,
files, events, the network, configuration, processes and diagnosis (4.2 to 4.10) to
its stop (4.11). Chapters 5.1 and 5.10 put these hooks in a framework; 9.3 and 9.7
show what a balancer and a dashboard see; 10.7 tests a stop under load; Part 06 adds a
pool; Part 08 hardens the image.

```text
Signals    SIGTERM 15, SIGINT 2, SIGKILL 9; shell status: 128 + number
Codes      143 TERM, 130 INT, 137 KILL or OOM kill; Node: code null, signal name
Handler    a listener removes the default exit; it must end the process itself
Drain      close(); closeIdleConnections() every 25 ms; closeAllConnections() last
Drain run  clean {{cleanMs:to}} ms; never ends: {{forcedMs:to}} ms, client ECONNRESET
Order      not ready, wait; diagnostics; drain; store; flush last; one deadline
Second     a second signal: exit 1 at once; a stuck step: timeout, exit 1
Cluster    policy off, SIGTERM each worker: forks 2, left 0; policy on: forks 4
Probes     /livez 200; /readyz 503 + reasons; Connection: close only while draining
Trap       liveness asks a down database: 4 restarts; readiness: 0 and out of rotation
PID 1      no handler: exit 137 after {{stopNoHandlerMs:to}} ms; handler 0; --init 143
Zombies    orphaned child: 1 zombie without --init, 0 with it
Heap       256m: default 262 MiB; size=128: 134; 75%: 198 each, 2 workers
OOM        flag over the limit: 137, OOMKilled true; under it: 139 (host: 134)
Healthcheck  unhealthy after 2 failures, restarts 0: Docker reports only
Timeouts   grace > preStop + readiness + shutdown + margin; 15 s < 25 000 ms
```

### Checklist

- Handle `SIGTERM` and `SIGINT`; exit 0 done, 1 failed.
- Fail readiness first, drain under a deadline, flush last.
- Keep dependencies out of liveness; its timeout above any stall.
- Exec-form `CMD` with a handler, or `--init`.
- Heap flag below the limit, shared by the processes.
- Grace above `preStop`, readiness, shutdown and a margin.

### Further reading

Node.js v26 pages read (as JSON) for this chapter:
[process](https://nodejs.org/api/process.html), [http](https://nodejs.org/api/http.html),
[cluster](https://nodejs.org/api/cluster.html), [cli](https://nodejs.org/api/cli.html)
and [os](https://nodejs.org/api/os.html). MDN, fetched for this section (title and
status only):
[503](https://developer.mozilla.org/docs/Web/HTTP/Reference/Status/503) and
[Connection](https://developer.mozilla.org/docs/Web/HTTP/Reference/Headers/Connection).
`child_process` and `net` are named, not read. Recalled, verify at the official docs
(blocked here): Kubernetes, "Configure Liveness, Readiness and Startup Probes"; Docker,
"Dockerfile reference".

### What we did not verify

Kubernetes field names and behaviour; `--start-interval`; tini itself; cgroup v2;
Windows; why a limit stop gave 139 and the host 134; why PID 1 ignores `SIGTERM`.

### Quiz answers

The quiz output, saved twice, identical (`quiz.mts`; items 1 to 3):

@@text examples/4.11/quiz/quiz-output.txt@@

**1.** `true`; after `SIGKILL`: `code null`, `signal SIGKILL` (4.11.2).

**2.** `143 130 137`: 128 plus 15, 2 and 9 (arithmetic) (4.11.2).

**3.** `KILL LANDS MID-DRAIN`: the file adds a 5 s readiness wait and a 5 s margin, so
20,000 is below 25,000 (4.11.10).

**4.** No: `false` after 1000 ms; the client saw complete (4.11.3).

**5.** Exit code 1 (4.11.4).

**6.** 503, `reasons` `["draining"]`, `Connection: close` (4.11.6).

**7.** 4 restarts against 0 (4.11.6).

**8.** Forks 4, workers left 2 (4.11.5).

**9.** `code null`, `signal SIGTERM` (4.11.2).

@@evidence@@
examples/4.11/drain-http-output.txt :: ^close\(\)
examples/4.11/shutdown-order-output.txt :: second signal|child exit
examples/4.11/probe-states-output.txt :: readyz -> 503 close
examples/4.11/probe-dependency-trap-output.txt :: ^(trap|split)
examples/4.11/cluster-stop-output.txt :: ^kind no-stop :: 6
examples/4.11/signal-spawn-output.txt :: ^reraise :: 1
@@end@@

### Exercise solutions

From the repository root, `bash examples/4.11/exercises/run-all.sh` printed these
lines for the solutions (saved twice, identical; mutants: 71 of 82 killed, 1 hung, 10
survived with reasons, 4.11.14):

**1. `exitCodeFor`** (4.11.2).

@@code ts examples/4.11/solutions/ex-exit/exit-code.mts@@

@@slice examples/4.11/exercises-output.txt exit@@

**2. `readyzBody`** (4.11.6).

@@code ts examples/4.11/solutions/ex-readyz/readyz.mts@@

@@slice examples/4.11/exercises-output.txt readyz@@

**3. `budget`** (4.11.10).

@@code ts examples/4.11/solutions/ex-budget/budget.mts@@

@@slice examples/4.11/exercises-output.txt budget@@

**4. `heapFlagFor`** (4.11.8).

@@code ts examples/4.11/solutions/ex-heap/heap-flag.mts@@

@@slice examples/4.11/exercises-output.txt heap@@

**5. `runPerStep`** and the test that shows a total above the grace period
(4.11.4).

@@code ts examples/4.11/solutions/ex-steps/per-step.mts@@

@@code ts examples/4.11/solutions/ex-steps/overrun-test.mts@@

@@slice examples/4.11/exercises-output.txt steps@@

**6. `withDrainz`** (4.11.3, 4.11.6).

@@code ts examples/4.11/solutions/ex-drainz/drainz.mts@@

@@slice examples/4.11/exercises-output.txt drainz@@

### Interview notes

**1. Why `docker stop` takes 10 s.** As PID 1 the process has no default signal
action, so `SIGTERM` without a handler does nothing (observed; why: an inference,
not run), and Docker sends `SIGKILL` after its grace period, 10 s by default: exit
137 after {{stopNoHandlerMs:to}} ms, against exit 0 in {{stopHandlerMs:to}} ms with
a handler (4.11.7, 4.11.9). Follow-up, the fix: a handler, or `--init` (exit 143 in
{{initMs:to}} ms). Trade-off: `--init` fixes the signal, not the drain; only a
handler drains. Failure mode: a shell-form `CMD`, where `/bin/sh -c` is PID 1 and
the handler never ran (exit 137).

**2. Exit 143 against 137.** A shell reports 128 plus the signal number: 143 is
`SIGTERM` (15), what `docker stop` sends first; 137 is `SIGKILL` (9), sent at its
deadline, or for a process over its container's memory limit (4.11.2, 4.11.8).
Follow-up, who sends each: an operator sends `SIGTERM`; Docker or the kernel sends
`SIGKILL`, and `docker inspect` names the memory case (`OOMKilled true`). Trade-off:
a handler that exits 0 hides the signal, while one that re-raises dies by it (`code
null, signal SIGTERM`). Failure mode: reading 137 as a crash in your code when it is
a missing handler or a limit.

**3. What a liveness probe must not check.** A dependency such as the database: the
probe decides a restart, and a restart does not repair a database. A stub supervisor
that restarts after three failures in a row restarted the child 4 times when
`/livez` asked a down database, and 0 times when the question moved to readiness
(4.11.6). Follow-up, where it goes: `/readyz`. Trade-off: a shared dependency in
readiness can take every instance out at once (inference, not run). Failure mode: a
timeout below a stall; at 200 ms a snapshot-sized stall failed {{stallStreak:to}}
probes in a row, at 10 s none (4.11.13).

**4. Draining an HTTP server.** Call `close()` to stop accepting, then reap idle
keep-alive sockets with `closeIdleConnections()` until the last request ends
(4.11.3). Plain `close()` had not called back after 1,000 ms though the client had
its answer; `drain()` finished clean in {{cleanMs:to}} ms, once the response ended.
Follow-up, when to force: at a deadline, with `closeAllConnections()`; a request
that never ended was cut after {{forcedMs:to}} ms and the client saw `ECONNRESET`.
Trade-off: a long deadline serves slow clients and delays the stop. Failure mode: no
deadline, so one stuck request holds the process until the platform's `SIGKILL`.

**5. Why shutdown order matters.** Each step needs the one before: not ready and
wait, diagnostics, drain, store, then the logger's `flush()` last (4.11.4); exiting
first lost both lines of a sink that settled 20 ms late. Follow-up, a step that
never ends: one deadline covers all steps; at 150 ms the run named the running step,
listed an active `Timeout` and exited 1. A failing step is logged and the next still
runs. Trade-off: a shared deadline is simple, but a slow early step leaves less time
for the later ones. Failure mode: `process.exit()` inside a step skips the rest; a
second signal exits 1 at once.

**6. What is special about PID 1.** It is the first process of the container's pid
namespace; without a handler `SIGTERM` did not end it (observed), and it did not
reap an orphaned child: 1 zombie after a `sleep` (4.11.7). Follow-up, `--init`:
Docker's `/sbin/docker-init` runs in front of the command, which then ended with 143
in {{initMs:to}} ms, and left 0 zombies; "tini" is a common implementation (named,
not verified). Trade-off: it adds a process and does not drain; a handler does.
Failure mode: a shell-form `CMD`, or `npm start` (not run), as PID 1: the handler
never ran (exit 137).

**7. The heap flag against the container limit.** Two numbers: the kernel enforces
`--memory`, V8 its heap limit (4.11.8). In a 256m container the default heap limit
was 262 MiB, already above the limit; `size=128` gave 134 and 75% gave 198.
Follow-up, a flag above the limit: 1024 in a 128m container ended in exit 137 and
`OOMKilled true` with no V8 message; 64 printed V8's FATAL line and exited 139.
Trade-off: a flag below the limit gives a readable crash but less heap. Failure
mode: a percentage flag in a cluster: two workers took 198 MiB each, 396 against
256.

**8. What `Connection: close` buys.** While draining, `/readyz` answered 503 with
`Connection: close` (4.11.6). The client then drops its kept-alive socket, and its
next request opens a new connection, which a balancer can send to another instance;
the run shows the header, not a balancer's reaction (inference, see 9.3). Follow-up,
its cost: a reconnect for each client, which the kept-alive socket had spared (not
timed). Trade-off: fewer idle sockets stay for `closeIdleConnections()` to reap
(inference). Failure mode: sending it in every phase, which discards keep-alive for
nothing and makes every health check reconnect (inference); the lab's probes send it
only while draining.

**9. Stopping a cluster.** Stop the restart policy first, then send `SIGTERM` to
each worker and wait for the exits (4.11.5). With the policy off, the upload in
flight answered 200, each worker exited with code 0 and none was left;
`worker.disconnect()` did the same, marked `exitedAfterDisconnect true`. Follow-up,
the policy on: forks 4 instead of 2, so two workers were left running after the
stop. Trade-off: `SIGTERM` is simple; `disconnect()` marks the exit as planned,
which the primary can read (4.11.5). Failure mode: signalling only the primary: the
upload failed with `ECONNRESET`, and the primary itself died of the signal.

**10. How the timeouts nest.** The grace period must exceed the `preStop` sleep, the
readiness wait, the shutdown timeout and a margin; the shutdown timeout must exceed
the longest request promised (4.11.10). Follow-up, grace too short: a 15 s grace
against a need above 25,000 ms printed `KILL LANDS MID-DRAIN`; a 30 s grace printed
ok; the check is arithmetic only. Trade-off: a long grace lets slow requests finish
but delays each rollout and node drain (not run). Failure mode: nesting only on
paper: no cluster ran, the field names are recalled, and a `preStop` sleep spends
grace too (recalled).
