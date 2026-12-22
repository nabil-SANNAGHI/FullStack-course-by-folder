## 4.8.16 Summary, cheat sheet, answer key

@@generated@@

Settings come from layers (4.8.2), validated once at start (4.8.3). A failure is
operational or a bug (4.8.4). Logs are JSON lines (4.8.5) with the request id (4.8.6),
without secrets (4.8.7). One function answers errors (4.8.8). Stdout can queue memory
(4.8.9); a process-level failure must end the process (4.8.10). Chapter 4.9 runs many
processes, each with this configuration and logger.

```text
Layers     defaults < file < environment < flags; a later layer overrides
Files      env beat file (PORT 1); later file beat earlier; missing: exit 9
parseEnv   # starts a comment, unspaced too: A=b#c is {"A":"b"}; quote it
Validate   once at start, frozen Config; "" is not 0; names, never values
Exit       0 done, 1 failed, 2 bad configuration (70 and 78: not adopted)
Errors     operational: the world failed (retry, report); programmer: a bug
Error JSON JSON.stringify(new Error("x")) is {}; write name, message, code, cause
Log line   time, level, constant msg, fields; one JSON object per line
Request id from the context on each line; none outside a request
Redact     deny-list fails open (note, url, msg missed); never log all of env
Mapping    one pure function: status, code, operational; 5xx body: code only
Table      satisfies Record<ErrorCode, number>: a new code must be mapped
Stdout     pipe: 19,008 false returns, 2,603,528 bytes queued (samples); file: none
Exit loss  process.exit after 20,000 writes: 496 arrived (a sample); exitCode: all
Handlers   log only: timer ran, exit 0; policy: one line, exit 1
Versions   --env-file, loadEnvFile, parseEnv stable v24.10.0 and v22.21.0
Stability  --process-timeout 1.1, capture callback 1: named, not run
```

Further reading (re-read 2026-12-22, saved in `probe-docs-output.txt`):
[process](https://nodejs.org/api/process.html), [cli](https://nodejs.org/api/cli.html),
[util](https://nodejs.org/api/util.html), [errors](https://nodejs.org/api/errors.html),
[console](https://nodejs.org/api/console.html) and the
[pino](https://www.npmjs.com/package/pino) README. Not fetched: MDN `Error: cause`,
the twelve-factor page, getpino.io.

::: version
Docs read: v26.15.1; runs: 26.14.0. `--env-file`, `process.loadEnvFile` and
`util.parseEnv`: stable since v24.10.0 and v22.21.0. `--process-timeout` (1.1) and
the capture callbacks (1): not run.
:::

### What we did not verify

pino and its speed (only the README's "over 5x faster" is quoted); a config library;
the twelve-factor page; Windows and macOS `.env` behaviour; a flag layer in 4.8.2
(`serve.mts` has one, 4.8.12); a terminal as `stdout`; log collectors; a child process
and `--process-timeout`; signals; why `process.exit` loses queued lines and what
blocking as a drop policy costs (inferences); Node.js 26.15.1.

### What carries forward

Chapter 4.9: a logger and a configuration per worker. A worker starts with an empty
`AsyncLocalStorage`, so `getContext()` is `undefined` there and a worker's lines have
no `requestId` unless the id travels in the message; process handlers cover the main
thread only. Chapter 4.11: signals, graceful shutdown, exit-code conventions and the
logger's `flush()` at shutdown (4.8.9, 4.8.11). Part 08: secret rotation. Lab A
requires `API_TOKEN` (4.8.12); the 4.7 demo script sets a fake one.

### Quiz answers

The quiz output, saved twice, identical (`quiz.mts`):

@@text examples/4.8/quiz/quiz-output.txt@@

**1.** `{"A":"b"}`: `#` began a comment (4.8.2); `TOKEN=abc#def` gave `abc`.

@@evidence@@
examples/4.8/env-parse-output.txt :: ^TOKEN
@@end@@

**2.** `PORT 1`: the shell variable beat the file (4.8.2).

@@evidence@@
examples/4.8/env-flags-output.txt :: ^PORT 1
@@end@@

**3.** `{}`: `message`, `stack` and `cause` are not enumerable (4.8.4); the clinic's
broken log line has `"err":{}`.

@@evidence@@
examples/4.8/error-kinds-output.txt :: ^JSON plain
examples/4.8/clinic-output.txt :: "err":\{\}
@@end@@

**4.** `exit 0`, and the timer ran: a supervisor sees success (4.8.10).

@@evidence@@
examples/4.8/process-failure-output.txt :: crash-handlers.mts log throw :: 4
@@end@@

**5.** `500` and a body with the code only; the log line holds the detail (4.8.8).

@@evidence@@
examples/4.8/error-mapping-output.txt :: ^/bug
examples/4.8/error-mapping-output.txt :: request crashed :: 1
@@end@@

**6.** `invalid configuration: PORT, DATABASE_URL, API_TOKEN`: the empty `PORT` and
the two missing settings, by name, never a value (4.8.3).

@@evidence@@
examples/4.8/config-validation-output.txt :: ^invalid configuration: PORT$ :: 1
@@end@@

**7.** No. `write()` returned `false` yet queued the data, and `process.exit` ended
the process with lines unwritten: 496 of 20,000 arrived, all with `exitCode` (4.8.9).
The mechanism was not shown. Samples, not diffed:

@@evidence@@
examples/4.8/log-output-output.txt :: ^pipe, (natural|exit):
examples/4.8/log-output-samples.txt :: ^pipe, exit: :: 2
@@end@@

**8.** `Authorization` is redacted; the `url` keeps `?token=abc123`, since a key
pattern never reads inside a value (4.8.7). Exercise 2 fixes it.

@@evidence@@
examples/4.8/redact-output.txt :: "url"
@@end@@

**9.** The one with every code; a mutant lacking `PAYMENT_DECLINED` fails (4.8.8):

@@evidence@@
examples/4.8/error-mapping-tsc.txt :: error TS(1360|7053)|is missing
@@end@@

### Exercise solutions

From the repository root; `SOLUTION=1` loads a solution. The second command prints the
lines below (saved twice, identical; the six starters failed; 61 mutants died, 4.8.14):

```text
$ SOLUTION=1 node examples/4.8/exercises/ex-layers/check-layers.mjs
$ bash examples/4.8/exercises/run-all.sh solutions
```

**1. `layerEnv`.** Apply layers weakest first; a later one overwrites value and
source. `undefined` is skipped; `""` is set and wins (4.8.2).

@@code ts examples/4.8/solutions/ex-layers/layers.mts@@

@@slice examples/4.8/solutions/solutions-output.txt layers@@

**2. `redactUrl`.** Parse with `URL`, clear the credentials, replace secret query
values. Bad input gives fixed text: the `TypeError` would quote it (4.8.7).

@@code ts examples/4.8/solutions/ex-url/url.mts@@

@@slice examples/4.8/solutions/solutions-output.txt url@@

**3. `sampledLogger`.** One counter for `debug` and `info`; `warn` and `error` pass;
the next line carries the drop count (4.8.5, 4.8.9).

@@code ts examples/4.8/solutions/ex-sample/sample.mts@@

@@slice examples/4.8/solutions/solutions-output.txt sample@@

**4. `mapFsError`.** `ENOENT` is a 404 without the path; `EACCES` and `ENOSPC` are
500s that say nothing; the original is the `cause` (4.8.4, 4.8.8).

@@code ts examples/4.8/solutions/ex-fserr/fs-error.mts@@

@@slice examples/4.8/solutions/solutions-output.txt fserr@@

**5. `boundedSink`.** A byte-counted queue and a pump. A full queue drops `debug` and
`info`; an `error` pushes out the oldest of those; a summary follows (4.8.9).

@@code ts examples/4.8/solutions/ex-bounded/bounded.mts@@

@@slice examples/4.8/solutions/solutions-output.txt bounded@@

**6. `runMain`.** One `try` around `await main()` catches a synchronous throw; one log
line; `exitCode`, not `exit`, so the `late` timer still ran; the flush awaited (4.8.10).

@@code ts examples/4.8/solutions/ex-main/main.mts@@

@@slice examples/4.8/solutions/solutions-output.txt main@@

The `$ node drive-main.mts ...` lines are labels the checker prints (each driver runs
in `examples/4.8/exercises/ex-main/`); `-> $? is N` is the expected exit code.

### Interview notes

**1. Validate at start.** A bad setting found by the first request fails users hours
after a deploy, so parse the environment once at start into a frozen, typed object and
exit 2 (4.8.3). Follow-up: the error names the variables, never the values, because a
log keeps them for weeks. Trade-off: a hand-written schema is small and visible; a
config library adds features and a dependency, so choose by how many sources you
have. Failure mode: `z.coerce.number()` read `PORT=` as 0 and the server listened on
a random port; the digits-only schema stopped with `invalid configuration: PORT`.
Test the schema with plain objects, not `process.env`.

@@evidence@@
examples/4.8/clinic-output.txt :: ^(config says|invalid configuration)
@@end@@

**2. Layering.** Defaults in code, then a file, then the environment, then flags;
each overrides the one before (4.8.2). Follow-up, which layer wins: the later one. The
environment beat two files, the later file beat the earlier, a missing `--env-file`
exited 9 and `--env-file-if-exists` went on; a flag beats the environment in
`serve.mts` (4.8.12). Trade-off: a file is easy to edit and to leak, so in a container
prefer real variables and keep the file for a laptop. Failure mode: `NODE_OPTIONS` in
a file took effect with `--env-file` (heap 160 MiB) and not with `loadEnvFile` (2144):
the wrong loader does nothing. Test with `parseEnv` and plain objects.

@@evidence@@
examples/4.8/env-flags-output.txt :: ^(PORT 1|exit|heap)
@@end@@

**3. Operational against programmer.** An operational error is a failure of the
world: a refused connection, bad input, a full disk. Decide to retry, report or give
up. A programmer error is a bug: report it, fix it, and treat the process as suspect
(4.8.4, 4.8.10). Follow-up, what each deserves: an operational error a mapped
response and a `warn` line; a bug a 500, an `error` line and a fix. Trade-off: the
line is who can fix it, and the docs use neither term (0 mentions), so classify by
class, by `code`, which survives a process boundary, or by a flag such as
`retryable`; each has a cost. Failure mode: a thrown string has no stack.

@@evidence@@
examples/4.8/error-kinds-output.txt :: ^(operational|programmer)
@@end@@

**4. A good log line.** One JSON object per line: `time`, `level`, a constant `msg`
and fields, so lines group by `msg` and search by field (4.8.5). Follow-up, why `msg`
is constant: the variable part goes in fields, so `order stored` can be counted, while
`stored o-17` makes every line unique. An error goes through a serializer, not
`JSON.stringify`, which prints `{}`. Trade-off: an own logger has no dependency and a
visible field model; pino brings tested serializers, and was compared from its README
only. Failure mode: a circular field or a `bigint` makes `JSON.stringify` throw, so the
logger wrote a `logError` line instead of breaking the request.

@@evidence@@
examples/4.8/log-demo-output.txt :: "msg": "(order stored|circular)"|logError
@@end@@

**5. A request id nobody passed.** The edge stores a safe `x-request-id`, or a
generated one, in the request context (`AsyncLocalStorage`, 4.6.7), and the logger
reads `getContext()` on each line (4.8.6). Follow-up, where it lives: in the context,
not in a parameter, so no call site can forget it. Overlapping requests kept
their own ids; a line outside a request has none. Trade-off: the lookup passes
nothing but is an implicit dependency; a logger per request is explicit and noisy.
Failure modes: an `end` listener lost the id until `bindContext` (4.7.10), and an
unbound `close` listener loses it when a client leaves (4.8.12).

@@evidence@@
examples/4.8/log-correlation-output.txt :: "msg":"(server starting|body end)
examples/4.8/lab-b-mutants-output.txt :: access listener not bound
@@end@@

**6. Secrets.** A deny-list redacts named keys, at any depth and in any case, and
cuts cycles (4.8.7). Follow-up, what it misses: a secret under `note` or `x`, inside a
URL or in `msg` was logged. Trade-off: the deny-list fails open, so a new field leaks
until someone names it; an allow-list fails closed and drops a useful field until
someone lists it. A value pattern matched one of five spellings, so do not rely on
one. Failure mode: logging a whole request or `process.env`; log `pathname`, not the
URL. Redaction is a last line of defence, so keep secrets out of fields in the first
place.

@@evidence@@
examples/4.8/redact-output.txt :: "(note|url|x)":|calling
examples/4.8/redact-output.txt :: ^(Bearer|hunter2 |aHVu|pass|h-u)
@@end@@

**7. A bug: client against you.** The client gets `500` and
`{"error":{"code":"INTERNAL"}}`, plus the request id header to quote; you get an
`error` line with that id, the code and the error's name and message (4.8.8, 4.8.12).
Follow-up, what each sees: the caller never sees the message, which may name a path
or a query; the operator sees all of it. Trade-off: a stable `code` lets a client
branch and survives rewording, but a bare 500 gives it nothing to act on; the lab's
503 lacks `Retry-After`. Failure mode: a 4xx logged at `error` pages someone for a
client's typo, so operational failures log at `warn` and bugs at `error`.

@@evidence@@
examples/4.8/lab-b-demo-output.txt :: ^POST /orders -> 500 :: 3
examples/4.8/lab-b-demo-output.txt :: "warn","msg":"request rejected :: 1
@@end@@

**8. A log-only `uncaughtException` handler.** It prints, the timer runs and the exit
code is 0: a supervisor sees success, though the docs say it is not safe to resume
normal operation (4.8.10). Follow-up, the exit code: 0, against 1 with no handler.
`exitCode` gave 70 and the timer still ran; only a handler that logs and exits stops
it, and `policy` printed one line and exited 1. Trade-off: exiting drops the requests
in flight, but a process in an unknown state is the larger risk, and the supervisor
restarts it. Failure mode: exiting before the line is written loses it, so a crash
log uses `writeSync`.

@@evidence@@
examples/4.8/process-failure-output.txt :: crash-handlers.mts exitcode throw :: 4
examples/4.8/process-failure-output.txt :: crash-handlers.mts policy throw :: 3
@@end@@

**9. A slow `stdout`.** Into a pipe whose reader slept 500 ms, `write()` returned
`false` 19,008 times and 2,603,528 bytes waited in memory; a file and `/dev/null` had
none (4.8.9). Follow-up, what grows: the process's memory, holding the lines the
reader has not taken. Trade-off, the drop policy: growing never loses a line and can
exhaust memory; dropping `debug` first bounds memory and loses lines; blocking slows
requests to the reader's pace (exercise 5 bounds the queue). Failure mode: a stalled
collector becomes your memory problem. One stream keeps every level in order. Sizes
are samples; 133 bytes a line is 2,668,890 / 20,000.

@@evidence@@
examples/4.8/log-output-samples.txt :: ^mode=natural :: 1
@@end@@

**10. The last line before exit.** `process.exit` right after the writes delivered
496 of 20,000 lines into a pipe; `exitCode`, or exiting in the write callback,
delivered all (4.8.9). Follow-up, why not `process.exit()`: it ends the process with
the queue unwritten, even with asynchronous work pending (docs). Await the logger's
`flush()` (4.8.11), as exercise 6 does, then set `exitCode` and let the loop end.
Trade-off: waiting delays the exit, and a stalled reader can stall it, so bound the
wait (Chapter 4.11); `writeSync` never loses a line but blocks the loop. Failure mode:
an asynchronous crash logger loses its last line.

@@evidence@@
examples/4.8/log-output-output.txt :: ^pipe, (exit|exitcode|callback):
examples/4.8/lab-a-tests-output.txt :: flush
@@end@@
