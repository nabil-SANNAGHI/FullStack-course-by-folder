<!-- file: examples/4.11/quiz-answers.md
Notes for the writer of 4.11.16 (not in the book). Quiz answers are lines of saved
files (run twice, identical); build the key from saved files only, no new run. Docker
facts are interview notes, not quiz items. -->

## Quiz answers (sections in brackets)

1. Alive: `true`. A listener removes the default exit, so the process stays; after
   `SIGKILL`: `code null, signal SIGKILL`. quiz/quiz-output.txt lines `1 ...`. (4.11.2)
2. 143 130 137 = 128 plus 15, 2, 9 (`os.constants.signals`). quiz-output.txt `2`. (4.11.2)
3. `KILL LANDS MID-DRAIN`: need more than 5 + 5 + 10 + 5 = 25 000 ms, grace 20 000.
   quiz-output.txt `3`; rule in nested-timeouts.mts. (4.11.10)
4. No: `callback called after 1000 ms: false`; the client saw complete. The kept-alive
   socket idles after its response; `drain()` reaps idle ones. drain-http-output.txt. (4.11.3)
5. Exit code 1 (`child exit code 1`; "second signal: exit at once").
   shutdown-order-output.txt run 3. (4.11.4)
6. 503, `{"status":"unavailable","reasons":["draining"]}`, `Connection: close`.
   probe-states-output.txt. (4.11.6)
7. Liveness asking the down database: 4 restarts, in rotation true; split: 0 restarts,
   in rotation false. probe-dependency-trap-output.txt. (4.11.6)
8. `no-stop` kind: forks 4, workers left 2 (two new workers replace the exited ones;
   the policy forks again). cluster-stop-output.txt. (4.11.5)
9. `reraise + SIGTERM: code null, signal SIGTERM` after "SIGTERM seen" (the process
   dies of the signal, shell shows 143). signal-spawn-output.txt. (4.11.2)

## Interview questions (each note: 100-120 words, follow-up, trade-off, failure mode)

1. `docker stop` waits 10 s (default grace) then SIGKILL: no handler as PID 1 gets no
   default action: exit 137, 10.2 s; with a handler 0.15 s exit 0. Follow-up fix: a
   handler or `--init`. healthcheck-output.txt, pid1-output.txt. (4.11.9, 4.11.7)
2. 143 = 128 + 15, SIGTERM; 137 = 128 + 9, SIGKILL (or OOM kill, 4.11.8). Sender:
   `docker stop` TERM then KILL; kernel for OOM. signal-exit-output.txt, pid1-output.txt.
3. Not a dependency (database): 4 restarts against 0 when split; it goes in
   readiness. probe-dependency-trap-output.txt. (4.11.6)
4. `close()`, reap idle sockets, wait; force with `closeAllConnections()` after a
   deadline (ECONNRESET). drain-http-output.txt. (4.11.3)
5. Not-ready first, drain, flush last; failing step, a stuck step (timeout 150 ms
   run 2), double signal exit 1. shutdown-order-output.txt. (4.11.4)
6. PID 1 has no default signal action; zombies not reaped (1 without, 0 with
   `--init`). pid1-output.txt. (4.11.7)
7. 256m: default 262 MiB, flag 128 -> 134, 75% -> 198; above the limit: 137
   OOMKilled, no V8 line; below: 139. container-memory-output.txt. (4.11.8)
8. Clients drop the kept-alive socket; cost: reconnects. probe-states-output.txt
   (`close` on every draining answer). (4.11.6, 4.11.3)
9. SIGTERM each worker with the restart policy off (or `worker.disconnect()`): upload
   200, code 0; policy on: forks 4. cluster-stop-output.txt. (4.11.5)
10. grace > preStop + readiness + shutdown + margin; shutdown > longest request;
    grace 15 s against 25 000 ms: KILL LANDS MID-DRAIN. probe-orchestrator-output.txt.
    (4.11.10)
