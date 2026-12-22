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
Stdout     pipe: 19,008 false returns, 2,603,528 bytes queued; file: none
Exit loss  process.exit after 20,000 writes: 496 arrived; exitCode: 20,000
Handlers   log only: timer ran, exit 0; policy: one line, exit 1
Versions   --env-file, loadEnvFile, parseEnv stable v24.10.0 and v22.21.0
Stability  --process-timeout 1.1, capture callback 1: named, not run
```

Further reading, fetched 2026-12-21 as JSON pages:
[process](https://nodejs.org/api/process.html), [cli](https://nodejs.org/api/cli.html),
[util](https://nodejs.org/api/util.html) and
[errors](https://nodejs.org/api/errors.html); and the
[pino](https://www.npmjs.com/package/pino) README text. Not fetched: the `console`
docs, MDN `Error: cause`, the twelve-factor page, getpino.io.

::: version
Docs read: v26.15.1; runs: 26.14.0. `--env-file`, `process.loadEnvFile` and
`util.parseEnv`: stable since v24.10.0 and v22.21.0. `--process-timeout` (1.1) and
the capture callbacks (1): not run.
:::

### What we did not verify

pino and its speed (only the README's "over 5x faster" is quoted); the twelve-factor
page; Windows and macOS `.env` behaviour; a terminal as `stdout`; container and
orchestrator log collectors; signals (no `SIGTERM` was sent); Node.js 26.15.1. The
docs sentence on file and pipe writes (4.8.9) has no saved fetch; pipe sizes are samples.

### What carries forward

Chapter 4.9: a logger per worker. Chapter 4.11: signals, graceful shutdown, exit-code
conventions and the logger's `flush()` at shutdown (4.8.9, 4.8.11). Part 08: secret
rotation. Lab A now requires `API_TOKEN` (4.8.12), so the closed 4.7 script
`examples/4.7/lab-a-demo.sh` no longer starts without it; 4.7.11 was not edited.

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

**3.** `{}`: `message`, `stack` and `cause` are not enumerable (4.8.4, 4.8.7); the
clinic's broken log line has `"err":{}`.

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

**6.** The names, here `PORT, DATABASE_URL, API_TOKEN` (the others were missing),
never a value (4.8.3).

@@evidence@@
examples/4.8/config-validation-output.txt :: ^invalid configuration: PORT$ :: 1
@@end@@

**7.** `write()` returned `false` yet queued the data; `exit` ended the process with
lines unwritten (4.8.9). The mechanism was not shown. Samples, not diffed:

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
check lines below (saved twice, identical, in `solutions/solutions-output.txt`; the six
starters failed; 61 mutants were all killed, 4.8.14):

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

### Interview notes

**1. Validate at start.** A bad setting found by the first request fails users hours
after a deploy; parse once at start into a frozen, typed object and exit 2 (4.8.3). The
error names variables and rules, never values. `z.coerce.number()` read `PORT=` as 0 and
the server listened on a random port; the fixed schema stopped with `invalid
configuration: PORT`. A config library was not run.

@@evidence@@
examples/4.8/clinic-output.txt :: ^(config says|invalid configuration)
@@end@@

**2. Layering.** Defaults in code, then a file, then the environment, then flags; each
overrides the one before (4.8.2). The run: the environment beat two files, the later
file beat the earlier, a missing `--env-file` exited 9 and `--env-file-if-exists`
went on. Test with `parseEnv` and plain objects, not `process.env`. Windows and macOS
were not run, and 4.8.2 ran no flag layer; exercise 1 names the layer that won.

@@evidence@@
examples/4.8/env-flags-output.txt :: ^(PORT 1|exit)
@@end@@

**3. Operational against programmer.** An operational error is a failure of the world:
a refused connection, bad input, a full disk. Decide to retry, report or give up. A
programmer error is a bug: report it, fix it, and treat the process as suspect (4.8.4,
4.8.10). The line is who can fix it; the docs use neither term (0 mentions). A thrown
string has no stack, so throw `Error` objects.

@@evidence@@
examples/4.8/error-kinds-output.txt :: ^(operational|programmer)
@@end@@

**4. A good log line.** One JSON object per line: `time`, `level`, a constant `msg` and
fields, so lines group by `msg` and search by field (4.8.5). An error goes through a
serializer, not `JSON.stringify`. A circular field must not break the request: the
logger wrote a `logError` line. pino was compared from its README only; no speed
claim was run.

@@evidence@@
examples/4.8/log-demo-output.txt :: "msg": "(order stored|circular)"|logError
@@end@@

**5. A request id nobody passed.** The edge stores it in the request context
(`AsyncLocalStorage`, 4.6.7) and the logger reads `getContext()` on each line (4.8.6).
Two overlapping requests kept their own ids; an unsafe header got a generated one; a
line outside a request has none. An `end` listener lost it until `bindContext`
(4.7.10). A child process was not run.

@@evidence@@
examples/4.8/log-correlation-output.txt :: "msg":"(server starting|body end)
@@end@@

**6. Secrets.** A deny-list redacts named keys, at any depth and in any case, and cuts
cycles. It fails open: a secret under `note` or `x`, inside a URL or in `msg` was
logged. An allow-list fails closed: it drops a useful field not yet listed (4.8.7). A
value pattern matched one of five spellings. Never log a whole request or `process.env`;
log `pathname`, not the URL.

@@evidence@@
examples/4.8/redact-output.txt :: "(note|url|x)":|calling
examples/4.8/redact-output.txt :: ^(Bearer|hunter2 |aHVu|pass|h-u)
@@end@@

**7. A bug: client against you.** The client gets `500` and `{"error":{"code":
"INTERNAL"}}`, plus the request id header to quote. You get an `error` line with that
id, the code and the error's name and message (4.8.8, 4.8.12). Operational failures log
at `warn`, bugs at `error` (4.8.8): the demo's 400 and 413 each logged a `warn`. Its
lines show name and message, not a stack.

@@evidence@@
examples/4.8/lab-b-demo-output.txt :: ^POST /orders -> 500 :: 3
examples/4.8/lab-b-demo-output.txt :: "warn","msg":"request rejected :: 1
@@end@@

**8. A log-only `uncaughtException` handler.** It prints, the timer runs and the exit
code is 0: a supervisor sees success, though the docs say it is not safe to resume
normal operation (4.8.10). `exitCode` gave 70 and the timer still ran. Only a handler
that logs and exits stops it: `policy` printed one line and exited 1.
`--process-timeout` was not run.

@@evidence@@
examples/4.8/process-failure-output.txt :: crash-handlers.mts exitcode throw :: 4
examples/4.8/process-failure-output.txt :: crash-handlers.mts policy throw :: 3
@@end@@

**9. A slow `stdout`.** Into a pipe whose reader slept 500 ms, `write()` returned
`false` 19,008 times and 2,603,528 bytes waited in memory; a file and `/dev/null` had
none (4.8.9). The process holds the lines the reader has not taken: bound them with a
drop policy (exercise 5). The docs say a file write blocks; that was not run. Sizes are
samples; 133 bytes a line is 2,668,890 / 20,000.

@@evidence@@
examples/4.8/log-output-samples.txt :: ^mode=natural :: 1
@@end@@

**10. The last line before exit.** `process.exit` right after the writes delivered 496
of 20,000 lines into a pipe; `exitCode`, or exiting in the write callback, delivered all
(4.8.9). Await the logger's `flush()` (4.8.11), as exercise 6 does, then set `exitCode`
and let the loop end. Why it loses lines is inferred, not run. Signals and shutdown are
Chapter 4.11 and were not run.

@@evidence@@
examples/4.8/log-output-output.txt :: ^pipe, (exit|exitcode|callback):
examples/4.8/lab-a-tests-output.txt :: flush
@@end@@
