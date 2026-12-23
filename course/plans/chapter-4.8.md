# Chapter 4.8 — Configuration, Logging & Error Strategy

Status: approved (automatic, 2026-12-21)

Part: 04. Prerequisites: 1.7.2 (`AppError`, `ValidationError`, `ErrorCode`, `cause`), 1.7.6
(retry: reused, not rewritten), 1.12.7 and 1.12.8 (trust boundary; Zod `safeParse`, `issues`,
`z.coerce`: **owned there**), 1.12.10 (`z.stringbool`), 1.6.4 (unhandled rejection: the default
mode `throw` is **owned there**), 3.11.4 (environment variable), 3.11.5 (secrets, `fail fast`,
`readEnv`: **owned there**; this chapter builds the Node-server version and does not redefine),
4.1 (`beforeExit`; `process.exit()` stops the loop), 4.4 (backpressure, `highWaterMark`, `write()`
returning `false`, `'drain'`), 4.5 (`process.env` holds strings 4.5.10; **the exit-code book
convention 0, 1, 2 in 4.5.10**; `EPIPE` 4.5.9; `process.stdout` as a stream 4.5.9; `parseArgs`
4.5.10; the store `openOrderStore` 4.5.12), 4.6 (`withContext`, `getContext`, `bindContext`;
`'error'` event rule 4.6.3; `process.emitWarning` as the fallback in `publish` 4.6.8;
`ServerEvents`), 4.7 (`createOrderServer`, `HttpError`, `readJsonBody`, the request-id rule 4.7.11,
the context across the server 4.7.10, Lab B's `AppError` for a `>= 500` reply 4.7.12). Forward
only (one plain sentence each, "Chapter", not "Section"): 4.9 (every worker process runs its own
copy of this configuration and logger; `process.env` is copied per thread, docs), 4.10 (a
log line is not a profile), 4.11 (graceful shutdown: signals, draining, calling `logger.flush()`
before exit; the health route), 5.1 and 5.2 (a framework's error middleware replaces the
`fail` function), Part 08 (secret rotation, audit logs, log injection and privacy law), Part 10
(metrics, tracing and alerting: named, never taught).

## Scope

What a Node.js service needs around its code to be run by someone else at 3 a.m. One idea
carries the chapter: **a service has three kinds of boundary traffic that nobody wrote a
test for until it failed: values that come in (configuration), facts that go out (logs) and
failures that cross a layer (errors); each needs one decision made once, in one module, so
that the rest of the code does not decide again**. Order: **configuration first** (strings
from `process.env`, `--env-file`, `process.loadEnvFile`, `util.parseEnv`, precedence;
then a Zod schema read once at start that refuses to run on a bad value and names the
variable, never the value); **errors next** (operational against programmer errors, the
`AppError` family against `HttpError`, `cause`, stack traces); **then logs** (JSON lines,
levels, fields, the request id from 4.6's context, redaction, where the bytes go and what a
slow reader does to the process); **then the mapping from an error to an HTTP response**
(stable codes, nothing leaked, the client that left); **last the process itself**
(`uncaughtException`, `unhandledRejection`, `warning`, exit codes, flush-then-exit). It
ends in two labs that extend `acme-orders/server/`: configuration and logger, then the
error mapping, the process handlers and the wiring into the 4.7 server.

Out of scope, named in one sentence at most: signals, `SIGTERM`, draining and the health
route (Chapter 4.11; one `process.once("SIGTERM")` is **not used here**), clustering and a
logger per worker (4.9), metrics, tracing, `OpenTelemetry` and alerting (Part 10; named),
log shipping, rotation, retention and a log search tool (the platform's job; **not run**;
a file sink is shown once with `createWriteStream` from 4.5 and not rotated), `pino`'s
API (named and compared from its npm README text; **not installed**, no speed claim),
`console` methods other than `log` and `error` (the docs page was read; `console.table`
and `console.group` are not taught), secret managers, vaults and key rotation (3.11.5 and
Part 08), the Next.js environment loader (3.11.4: a different layer), Docker `--env-file`
(3.11.3: the same word, a different flag; one sentence), `dotenv` (the npm package: **named
once as what `--env-file` replaced**, not installed), `node:util` `styleText` beyond one run
if words allow, `domain` (deprecated; named), `process.report` and `--report-on-fatalerror`
(named, **not run**; Chapter 4.10), Windows and macOS, Node.js versions other than 26.14.0
(the docs pages read are v26.15.1; behaviour on 26.15.1 **not run**).

## Environment note (read first)

The sandbox sets `NODE_OPTIONS=--use-openssl-ca --max-old-space-size=8192` and runs as
**root**; `echo "$NODE_OPTIONS"` is the first line of every probe script that uses a child
`node` (a flag test must not depend on it). Every example that opens a server uses
`127.0.0.1` and port 0; **ports 3671 to 3674 are reserved** (4.7 used 3661 to 3664, only
3661 opened); **only 3671 is opened**, by the lab's `serve.mts` demo in 4.8.12, free-checked
with `curl` first. A server a script starts in the background is started with `&` and
`$!` (no `setsid`), killed by pid in the same script; never `pkill`, never a bare `wait`;
every probe runs under `timeout`. **A slow reader is made, not hoped for**: a second small
`node` script that sleeps 500 ms before it reads (4.8.9), because `sleep 1; wc -l` made the
plan author's counts depend on timing. Stack traces, absolute paths, `pid`, `Date` and any
port are replaced (`<path>`, `<pid>`, `<date>`, `PORT`) **in the script before saving**, not
by hand. Temporary `.env` files are written into a `mkdtemp` folder and removed in
`finally` or `trap`. Test baseline of `acme-orders`: **403** (`npm test`, 403 pass, 0
fail, about 14 s in the scratch copy) and **`node --test server/test/` 97** (both re-run on
2026-12-21, Node.js 26.14.0); the plan author's lab prototype reached **433 and 127** with 30
new tests (below). `acme-orders` has `zod` 4.6.7 in its `dependencies` already (no install).

## Verified facts already in hand

Every item was run on **2026-12-21** with Node.js 26.14.0 (`source /opt/nvm/nvm.sh && nvm use
26`; `node -v` printed `v26.14.0`), Linux x86_64, root, in `.../scratchpad/p48` (probes
`env1.mts`, `zod1.mts`, `crash1.mts`, `ser1.mts`, `pipe1.mts`, `exit1.mts`, `style1.mts` and
three shell one-liners for `--env-file`) and in `.../scratchpad/ao48` (a copy of `acme-orders`
made as in 4.3 to 4.7: `tar` without `node_modules` or `dist`, `cp -al` of the **two**
`node_modules` folders). **None of this is book text**: every section writer re-runs the item
into a saved file under `examples/4.8/` and replaces any number that differs. Numbers marked
*sample* vary by machine or timing. **Plan facts are leads, not results.** The default `node`
in the sandbox shell is v22; every run above used `nvm use 26`.

1. **Environment, files and precedence** (4.8.2; `env1.mts`). `util.parseEnv` of `PORT=4000`,
   a quoted `NAME="acme orders"`, a `# c` line, `export TOKEN=abc#def`, `EMPTY=` and a
   two-line quoted value returned `{ EMPTY: "", MULTI: "a\nb", NAME: "acme orders", PORT:
   "4000", TOKEN: "abc" }`: **a `#` inside an unquoted value starts a comment and
   truncated the token to `abc`** (docs: "Any text after a # is treated as a comment"; the
   quoting rule is in the same docs entry). `process.env.N = 5` stored `"5"` (type `string`)
   and `process.env.U = undefined` stored `"undefined"` (4.5.10 owns both; one sentence and
   a cross-reference). `process.loadEnvFile(file)` returned `undefined`, **left an
   already-set `PORT` (9000) alone** and set `NAME`, `TOKEN`, `EMPTY`; a missing file threw
   an `Error` with `code` **`ENOENT`**. Shell probe: `PORT=1 node --env-file=a.env
   --env-file=b.env -p ...` with `a.env` (`PORT=4000`, `A=file1`) and `b.env` (`A=file2`,
   `B=file2`) printed `PORT 1`, `A file2`, `B file2`: **the environment beats every file and a
   later file beats an earlier one** (docs say both). `--env-file=nope.env` printed `node:
   nope.env: not found` and exited **9** (the docs' exit code 9 is "Invalid Argument");
   `--env-file-if-exists=nope.env` printed `nope.env not found. Continuing without it.`
   and exited 0 (the writer checks which stream it used). `process.execArgv` lists the
   `--env-file=...` flags.
2. **Zod on an environment object** (4.8.3; `zod1.mts`, zod 4.6.7). `z.prettifyError`,
   `z.flattenError`, `z.treeifyError`, `z.stringbool` and `z.coerce` exist. `z.coerce.number()`
   read `""` and `" "` as **0** (1.12.8 owns the row) and `z.coerce.boolean()` read `"false"`
   as **true** (1.12.10 owns it); `z.stringbool()` read `"yes"` as true and `"maybe"` as a
   failure. **An issue carries the rule and the path, not the value**: for `PORT: "99999"`
   `Too big: expected number to be <=65535`; for `LOG_LEVEL: "verbose"` `Invalid option:
   expected one of "debug"|"info"|"warn"|"error"`; for `API_TOKEN: "hunter2"` `Too small:
   expected string to have >=20 characters`; for a missing key `Invalid input: expected
   string, received undefined`. `z.prettifyError` printed `✖ message` / `→ at NAME` pairs.
   `.strict()` reports `unrecognized_keys`. A parsed object passes `Object.freeze`. The lab
   replaced `z.coerce.number()` with a **digits-only string, `.transform(Number)`, `.pipe(
   z.number().min().max())`** after a test caught `PORT=` (empty) loading as port 0. Whether
   `.default(3671)` after a `.pipe` type-checks and short-circuits: **ran in the prototype**
   (the default applied, typecheck 0); the writer re-runs it.
3. **Errors as data** (4.8.4, 4.8.5; `ser1.mts`). `JSON.stringify(new Error("db down", {
   cause }))` is **`{}`**; `Object.getOwnPropertyNames` gives `['stack', 'message', 'cause']`
   (non-enumerable own properties, 1.7.2). A replacer-free `JSON.stringify` of a circular
   object and of `{ n: 1n }` both throw **`TypeError`**; `{ a: undefined, b: () => 1, c:
   Symbol() }` stringifies to `{}` (fields silently dropped). `Error.isError(e)` is `true` for
   an `Error` and `false` for `{ name: "x" }`. The prototype's `serializeError` walks `name`,
   `message`, `code`, `stack` and a `cause` chain capped at 3.
4. **Warnings** (4.8.10; `ser1.mts`). `process.emitWarning("custom thing", { code:
   "ACME_W1", type: "AcmeWarning" })` printed `(node:PID) [ACME_W1] AcmeWarning: custom thing`
   to stderr **and** reached `process.on("warning")` with `name` `AcmeWarning` and `code`
   `ACME_W1`; 11 listeners on one emitter gave `MaxListenersExceededWarning` with **no
   `code`** (`undefined`). Docs: `--no-warnings` silences the print "but the `'warning'`
   event will still be emitted".
5. **Where the bytes go** (4.8.9, 4.8.10; `pipe1.mts`, `exit1.mts`). 20,000 `process.stdout.write`
   calls of a 201-byte line: to `/dev/null` and to a file **0** calls returned `false` and
   `writableLength` stayed 0; into a pipe whose reader slept 1 s, **19,354 returned `false`
   and `writableLength` reached 3,955,680** (*sample*; 20,000 lines arrived in the end).
   Docs ("A note on process I/O"): files synchronous, TTYs synchronous on POSIX, **pipes
   asynchronous on POSIX**. `exit1.mts` with `process.exit(70)` right after the writes to
   the slow pipe delivered **320 of 20,000** lines (*sample*); `process.exitCode = 70` and
   `process.stdout.write("", () => process.exit(70))` both delivered all 20,000. The docs
   say `process.exit()` forces exit "even if there are still asynchronous operations pending
   ... including I/O operations to process.stdout".
6. **Process-level handlers** (4.8.10; `crash1.mts`). A script that throws inside a
   `setTimeout`, and one that rejects a promise nobody handles: **with no handler** both
   printed the stack, ran the `'exit'` event with code 1 and exited **1** (the 50 ms timer
   did not run). **With a handler that only logs**, both printed the line, **the timer
   still ran, `'exit'` saw 0 and the exit code was 0**: the process went on serving and a
   supervisor saw success. With `process.exitCode = 70` (throw) and `71` (reject) in the
   handler the timer ran and the codes were 70 and 71; with `process.exit(70)` inside the
   `uncaughtException` handler the timer did not run. The handler's second argument was the
   string `uncaughtException`; the `unhandledRejection` handler got the reason and a
   `Promise`.
7. **`util.styleText` and `debuglog`** (4.8.5 or 4.8.10; `style1.mts`). With stdout a pipe
   `styleText("red", "x")` returned `"x"` (no escape codes), with and without `{ stream:
   process.stdout }`; `debuglog("acme")` was `enabled` `false` until `NODE_DEBUG=acme`, then
   printed `ACME <pid>: hello 1` to stderr. Whether `FORCE_COLOR` or `NO_COLOR` changes the
   first result: **not run** (the writer runs it or cuts the sentence).
8. **The lab prototype** (`ao48`; **not copied to the repo**). Four new source
   files, five new test files and an edit to `http-server.mts`, 30 tests (config 7, logger 9, error mapping 7, process handlers 4, server 3);
   `npm test` **433 of 433**, `node --test server/test/` **127**, `npm run typecheck` exit 0
   (all with the 403 existing tests unchanged: `createOrderServer` takes an **optional**
   `logger`, default silent). Findings that shape the lab: (a) `STATUS_BY_CODE = {...} as
   const satisfies Record<ErrorCode, number>` makes a new core error code a compile error
   until it is mapped; (b) after `error instanceof AppError` the expression
   `STATUS_BY_CODE[error.code]` failed with TS7053 and `const code: ErrorCode = error.code`
   fixed it (the writer re-runs and says what it saw); (c) the `'close'` listener that writes
   the access line, wrapped in `bindContext`, logged the request id (test: `rid-2`), as 4.7.10
   predicted; (d) a programmer-error test (`store.get` throws a `TypeError("secret detail")`)
   got a 500 whose body contained neither the message nor `at `, while the **log line carried
   the message and the request id**; (e) the first draft's `PORT=` test failed: see fact 2.
9. **`pino`** (4.8.5; `npm view pino version time.modified` printed `10.4.0` and
   `2026-10-02T18:18:55.176Z`; `npm view pino readme` printed the README). Facts allowed from
   that text, quoted as "README on the npm registry, read 2026-12-21; **not installed**":
   description "super fast, all natural json logger"; output like `{"level":30,"time":...,
   "msg":"hello world","pid":657,"hostname":"..."}` (**levels are numbers, 30 is info**);
   `logger.child({ a: "property" })`; docs for redaction, child loggers and transports; "we call
   all log processors transports and recommend that the transports be run in a worker
   thread"; "In many cases, Pino is over 5x faster than alternatives" (**a claim of the
   README, not measured here: say so**). `github.com` and `getpino.io` pages are **not
   read** (github.com is blocked).
10. **Baselines** (`ao48`, `source /opt/nvm/nvm.sh && nvm use 26`): `npm test` **403 pass, 0
    fail**; `node --test server/test/` **97 pass** (the `grep` that printed nothing in the
    plan author's first try used `# tests`; the runner prints `ℹ tests 97`).

## Sections (16)

| # | Section | File | Anatomy item | Words |
| --- | --- | --- | --- | --- |
| 1 | Why this matters, objectives, prerequisites | 4.8.01-why-this-matters.md | 1, 2 | 170 |
| 2 | Configuration sources: `process.env`, `--env-file` and precedence | 4.8.02-config-sources.md | 3 | 390 |
| 3 | Validating configuration at start: a schema that fails fast | 4.8.03-config-validation.md | 3 | 400 |
| 4 | Operational errors, programmer errors and the error family | 4.8.04-error-kinds.md | 3 | 380 |
| 5 | Structured logging: JSON lines, levels and fields | 4.8.05-structured-logging.md | 3 | 400 |
| 6 | Correlation: the request id on every line | 4.8.06-correlation.md | 3 | 360 |
| 7 | Secrets in logs: redaction | 4.8.07-redaction.md | 3 | 360 |
| 8 | The error-to-response mapping | 4.8.08-error-mapping.md | 3 | 390 |
| 9 | Where logs go: stdout, a slow reader and the cost | 4.8.09-log-output.md | 3 | 380 |
| 10 | When the process itself fails: handlers, warnings and exit codes | 4.8.10-process-failure.md | 3 | 420 |
| 11 | Guided lab A: configuration and a logger | 4.8.11-lab-config-logger.md | 4 | 390 |
| 12 | Guided lab B: error mapping, process handlers and the wiring | 4.8.12-lab-errors-wiring.md | 4 | 380 |
| 13 | Common mistakes and debugging clinic | 4.8.13-common-mistakes.md | 5 | 230 |
| 14 | Exercises (6) | 4.8.14-exercises.md | 6 | 130 |
| 15 | Interview (10) and quiz (9) | 4.8.15-interview-quiz.md | 7, 8 | 290 |
| 16 | Summary, cheat sheet, answer key | 4.8.16-summary-answer-key.md | 9, 10 | 900 |

Total **5,970** prose words (headings count), 430 under the Part plan's 6,400 and 1,030
under the 7,000 cap **on purpose**: the reviews of 4.4 to 4.7 added 500 to 1,000 words each
(4.7: planned 5,900, ended at 6,956 after its review fixes). The plan therefore asks for
a chapter that lands near 5,970 and ends **below 6,900 after review**. The answer key is
planned at **900** (six solutions printed in full, quiz answers with section numbers,
interview notes as short paragraphs); **4.7.16 planned 850 and ended at 1,533** because the
author raised the ceiling so the key is not thin: if the same happens here the chapter ends
near 6,600 before fixes, so the key's *prose* is held to 1,100 and the code and output the
generator copies in do not count (prose only). Section ceilings are +8% of the target (sum
6,446); **writers land on target, not on ceiling**. Shape as 4.1 to 4.7: nine core sections
(2 to 10), two labs, clinic, exercises, one questions file, one answers file.
**Deviation 1**: nine core sections cover the outline's list (configuration 2 sections,
errors 2, logging 4 with the mapping, process failure 1); the **error-to-response mapping is
its own section** because 4.7 deferred it by name. `pino` is one table inside 4.8.5, not a
section. **If the chapter lands over 6,800 after the writers return**, trim in this order:
4.8.5's `pino` table (keep one sentence), 4.8.9's file-sink paragraph, 4.8.10's
`--unhandled-rejections` modes sentence (1.6.4 owns the default), 4.8.4's
`--enable-source-maps` paragraph, 4.8.2's `loadEnvFile` against `--env-file` paragraph. No
core section may be merged away: each teaches one idea.

### Section detail

Each core section follows the nine teaching steps of course/style-guide.md section 2; a
step that does not apply gets one sentence. Examples live in `examples/4.8/` (small,
runnable with `node file.mts` from the repository root, type-checked by `npm run
typecheck:examples` after the writer of 4.8.1 adds the include as 4.6 and 4.7 did, **no import
of `acme-orders`**; a cut copy such as `examples/4.8/request-context.mts` stands in where a
section needs `withContext`), each with a saved `*-output.txt` (and `-output-run1.txt` where a
number varies), a pasted `text` block equal to the saved file line for line, a check script
mapping every block to a file, and one `probe-*.sh` per section that runs its examples twice.
**The 4.6.3 and 4.7 lessons: every prose pointer to a printed command or output is followed
by its block.** Every example that opens a server uses port 0, closes everything in `finally`,
and runs under `timeout`; a crash or hang mode sits behind a mode argument with a bounded
wait (**no example may hang**). The same *generated section* arrangement as 4.7 applies to
**4.8.13 to 4.8.16**: the writer copies `examples/4.7/build-key.mjs` and
`examples/4.7/quiz/build-section.mjs` into `examples/4.8/`, templates live in
`examples/4.8/templates/`, each generated file starts with `[//]: # (Generated by ...; edit
it.)` and `--check` compares (4.7 review F-11: **quote the template, never the generated
4.7.15 or 4.7.16**).

1. Why this matters, objectives, prerequisites (170). Scenario: the Acme Orders server of 4.7
   works on a laptop. In production a supplier posts a bad order and the log says
   `console.log("stored ...")` or nothing; a database password is in an error message that
   reached a customer; the server needs a different port per environment and somebody edits
   the source; a stray `TypeError` returns the same 500 as a real outage. Six questions, each
   run later: where do settings come from and which wins (4.8.2); what does a service do when a
   setting is wrong (4.8.3); which errors are the caller's and which are ours (4.8.4); what is
   a log line (4.8.5), how is it tied to a request (4.8.6) and how is a secret kept out
   (4.8.7); what does the client see (4.8.8); where do the bytes go (4.8.9); and what happens
   when the process itself is in trouble (4.8.10). Six objectives (read, layer and validate
   configuration so a bad value stops the process at start and names the variable; classify
   an error as operational or a programmer error and say what each deserves; write a JSON-line
   logger with levels, the request id and redaction; map any thrown value to a status, a stable
   code and a safe body; explain what a slow stdout does to a process and why `process.exit`
   can lose the last lines; install process-level handlers that log once and exit with a
   defined code). `::: version` box: Node.js 26.14.0 (v26.15.1 current, pin kept: versions.md),
   TypeScript 6.0.3, `@types/node` 26.6.6, zod 4.6.7, tsx 4.23.15 (`npm test` only), Linux
   x86_64, root; **"`--env-file`, `process.loadEnvFile` and `util.parseEnv` stopped being
   experimental in v24.10.0 and v22.21.0; `--env-file-if-exists` is v22.9.0; assigning a
   non-string to `process.env` converts it and is deprecated since v10.0.0; `util.styleText`
   is stable since v23.5.0 and takes hex colours since v26.1.0; `process.addUncaughtException
   CaptureCallback` is v25.9.0, Stability 1; `--process-timeout` (exit code 124) is v26.11.0,
   Stability 1.1; `pino` 10.4.0 is named, not installed"**. The 4.8.1 writer adds a "Runtime
   facts checked locally (Chapter 4.8, 2026-12-21, Node.js 26.14.0)" block to
   `course/versions.md` (rows under Versions). No terms; no run output.

2. Configuration sources: `process.env`, `--env-file` and precedence (390). Motivation: the
   same code runs on a laptop, in CI and in a container; what differs must live outside the code,
   and a service that reads `process.env.PORT` in nine files has nine defaults. Intuition: **a
   form filled in by several people, later signatures overriding earlier ones**: the code's
   defaults are the printed form, a file is the first person's hand-written values, the shell
   environment the second's, a command-line flag the last. Defines **configuration (layering)**
   (a service's settings, read once from layers in a fixed order: **defaults, then a file, then
   the environment, then flags**, each layer overriding the one before; Section 3.11.4 owns
   the environment variable, Section 4.5.10 owns that `process.env` holds strings),
   **`--env-file`** and **`--env-file-if-exists`** (Node flags that load a `.env` file into
   `process.env` before your code runs; the environment wins over a file, a later file over an
   earlier one; a missing `--env-file` exits 9), **`process.loadEnvFile(path)`** (the same load
   from code; an existing variable **is not overwritten**; ENOENT throws) and **`util.parseEnv(text)`**
   (text in, plain object out, `process.env` untouched, the one to **test** layering with).
   Runs (fact 1): `examples/4.8/env-parse.mts` (`parseEnv` on a file with a quoted value, a
   comment, `export`, an empty value, a multi-line value and the **`TOKEN=abc#def` truncation**);
   `examples/4.8/env-load.mts` (`loadEnvFile` leaves `PORT`, sets the rest, ENOENT);
   `examples/4.8/env-flags.sh` (the shell probe: three layers, the winner printed per name;
   `--env-file=nope.env` and its exit 9; `--env-file-if-exists`). What-ifs: `NODE_OPTIONS`
   inside the file (docs: parsed by `--env-file`, no effect through `loadEnvFile`: **text read,
   not run**); a file path is relative to the current directory (docs); `.env` in the
   repository: **never commit it** (3.11.5; `.gitignore` gets `.env` in Lab B). Common mistake:
   `if (process.env.DEBUG)` with `DEBUG=0` (4.5.10 owns `"0"` is truthy: one sentence);
   an unquoted `#` in a value. Trade-off: `--env-file` (no dependency, applied before any import,
   one more flag in `package.json`) against `process.loadEnvFile` (in code, visible, can run after
   an import already read the variable) against `dotenv` (named once, not installed: the
   built-in replaced what it did). Security: a `.env` is a secret file (3.11.5); a variable
   named in a log of `process.env` leaks. Testing: layering is tested with plain objects
   and `parseEnv`, never by mutating `process.env`. **One `::: version` box** (the stability
   dates above).

3. Validating configuration at start: a schema that fails fast (400). Motivation: a missing or
   misspelt setting found by the first request, hours after a deploy, is the most expensive
   place to find it; and a `Number("")` of 0 is a valid port that binds randomly. Intuition: **a
   customs desk at the border (1.12.7's trust boundary) that checks every parcel once and
   hands the inside a sealed, typed box**. Defines **config schema (validated at start)** (one
   Zod object over the environment, parsed once by `loadConfig(env)` into a frozen, typed
   `Config`; a failure throws `ConfigError` whose message lists variable **names** only;
   Section 3.11.5 owns "fail fast" and the Next.js `readEnv`: here the same decision in a
   plain Node process, where "start" is the top of `serve.mts`). Teaching order: defaults
   live in the schema (`PORT` 3671, `BODY_LIMIT_BYTES` 1,048,576, the three timeouts and
   `CHECK_INTERVAL_MS`); **`z.coerce.number()` accepts `""` as 0** (1.12.8: cross-reference)
   so the lab uses a digits-only regex, `.transform(Number)`, `.pipe(z.number().min().max())`;
   **`z.stringbool()`, not `z.coerce.boolean()`** (1.12.10: one sentence); an issue holds the
   rule and the path, not the value (fact 2: the run **prints the four issues**, so the reader
   sees no value in any), and the `ConfigError` message is built from `issue.path` alone;
   `Object.freeze` and `Readonly`; what **not** to put in the schema (a value read at request
   time). Runs: `examples/4.8/config-schema.mts` (a bad and a good environment, the four
   issues from `safeParse`, `z.prettifyError` output, the frozen result);
   `examples/4.8/config-failfast.mts` (prints the names and `process.exitCode`: **exit code 2**,
   see below; run twice). **Exit code decision (honours the 4.5.10 book convention 0 done, 1
   data or disk failed, 2 bad command line):** an invalid configuration exits **2** (the
   operator edits an input, like a bad command line); an uncaught exception, an unhandled
   rejection and a failed run exit **1** (Node's own default, so adding a handler changes the
   log and not the code); the BSD `sysexits.h` values (`EX_CONFIG` 78, `EX_SOFTWARE` 70,
   present at `/usr/include/sysexits.h` in the sandbox) are **named as the alternative, not
   adopted** (the plan author's prototype used 70 and 78: changed here). What-ifs: an extra
   variable in the environment (the schema ignores it; `.strict()` would report
   `unrecognized_keys`: **a whole environment is never strict**, say why: `PATH`); a value
   that is valid for the schema and wrong for the machine (a port in use: `EADDRINUSE`, 4.7.2,
   still happens at `listen`). Common mistake: validating inside the handler on every request;
   printing the received value in the error; a default for a secret. Trade-off: a schema (one
   dependency already present) against hand-written `Number(x)` checks (they forgot `NaN` in
   the plan author's first draft: **not run, omit unless run**) against a config library (named
   only). Performance: one parse, at start. Security: **a secret has no default**;
   the redacted print is 4.8.7. Testing: `loadConfig({})` is a plain function over a plain
   object.

4. Operational errors, programmer errors and the error family (380). Motivation: a `throw`
   in a server can mean "the supplier is down", "the client sent junk" or "we dereferenced
   `undefined`", and the right reaction to each differs: retry, a 4xx, an alert and a fix.
   Intuition: **a shop with a customer who orders something out of stock (tell them and carry
   on) against a till that catches fire (stop and call the fire brigade)**. Defines
   **operational error** (a failure of the world the code ran in, expected in production:
   a refused connection, a full disk, invalid input, a timeout; handled by deciding retry,
   report or give up) and **programmer error** (a bug: a `TypeError` from `undefined.x`, a
   violated precondition; handling it by retrying cannot help, it is reported and fixed);
   **the line is drawn by who can fix it, not by the class name**; `Error.captureStackTrace` (hides
   the constructor frames: `Error.captureStackTrace(this, MyError)`, docs read); **`--enable-source-maps`**
   (docs: stack traces for transpiled code; may add latency when `error.stack` is read often;
   **run once** against a `.mts` file under type stripping to show whether frames already
   point at the `.mts` lines: *to be run*; "not needed for type stripping" is **not claimed**
   unless the run shows it). The error family of the server (Section 1.7.2 owns `AppError`,
   `ValidationError`, `retryable`, `cause`): **`AppError` carries a domain `code` and
   `retryable`; `HttpError` (4.7.4) carries a transport `status` and `code`**; they are
   two families that meet at the mapping in 4.8.8; **Lab B's decision: keep both, map by
   class, one `code` space for the client**. `cause` chains: `new AppError("SUPPLIER_UNAVAILABLE",
   msg, { cause })`; a log walks the chain (4.8.5). Runs: `examples/4.8/error-kinds.mts` (four
   thrown values: a `ValidationError`, an `AppError` with `retryable`, a `TypeError` from a
   real `undefined.x`, a thrown string; a `classify` function prints
   operational/programmer for each and the reason; **a thrown string has no stack**: printed);
   `examples/4.8/error-cause.mts` (a three-level chain printed by `err.cause` walking, and
   `JSON.stringify` of an `Error` printing `{}`, fact 3); `examples/4.8/stack-frames.mts`
   (the probe above). What-ifs: an `Error` subclass without `this.name` (the log shows
   `Error`); `instanceof` across a worker or a realm (**named**, `Error.isError` is the
   realm-safe check, run in fact 3). Common mistake: catching everything and returning
   `undefined`; `catch (e) { throw new Error(e.message) }` (drops the cause and the stack);
   classifying by message text. Trade-off: classify by class (`instanceof`) against by `code`
   (survives a boundary, needs a registry: `ERROR_CODES` in the core) against a flag
   (`retryable`). Security: an error message is for people who can fix it, not for the caller
   (4.8.8). Testing: assert the `code`, never the message. **No new test framework.**

5. Structured logging: JSON lines, levels and fields (400). Motivation: `console.log("stored
   " + ref)` is for a person watching a terminal; at 3 a.m. the question is "show me every
   line with `tenantId` t1 and `level` error between 02:10 and 02:20", and a program must
   answer it. Intuition: **a log line is a row in a table written by a program, not a sentence
   for a reader**. Defines **structured logging** (one event per line, a JSON object, written
   to a stream and read by tools), **log level** (`debug`, `info`, `warn`, `error` with a
   numeric order; a line below the threshold is dropped before any work: the count, not a
   time, shows it) and **log field** (a named value on the line: `time`, `level`, `msg` and
   your own keys; **`msg` is a constant text, the variable parts are fields**, so lines group).
   Teaching order: the smallest logger (a function that builds an object, `JSON.stringify`s
   it and hands the string to a **sink**: `(line: string) => void`; the injected sink is what
   makes it testable); levels and the gate (run: a getter-counting field proves **the logger
   never reads the fields of a dropped line but the caller's argument was already built**, so
   an expensive field belongs behind `logger.isLevelEnabled("debug")` — counts, no times);
   serialising an `Error` (fact 3: `{}`; the `serializeError` shape: `name`, `message`, `code`,
   `stack`, `cause` chain with a depth cap); what `JSON.stringify` does to circular
   references and `bigint` (throws `TypeError`: the logger **must never throw**: a fallback line
   `logError: "unserializable"`); a **child logger** (`logger.child({ component: "store" })`
   adds fields to every line). **One table: `pino` against the lab's logger** (fact 9: from the
   README text; levels as numbers, `pid` and `hostname` on every line, child loggers,
   redaction and transports in a worker thread are **named by the README**; the lab does none
   of the worker-thread part; "over 5x faster" is the README's claim, **not measured here**).
   Runs: `examples/4.8/log-shape.mts` (one info line, one error line with a `cause` chain, with
   `time` replaced by `<date>` by an injected clock); `examples/4.8/log-levels.mts` (a
   counter on a getter: the number of reads at `info` threshold for a `debug` call);
   `examples/4.8/log-never-throws.mts` (circular, `bigint`, a throwing `toJSON`);
   `examples/4.8/log-error-json.mts` (`{}` against the serialiser). What-ifs: a `warn` as
   `console.warn` (stderr: 4.8.9 chooses stdout for everything; `console.error` writes to
   **stderr**, docs `console.json` read); pretty colours: **`util.styleText` returned the
   text unchanged when stdout is a pipe** (fact 7: one sentence and one run if words allow,
   else cut). Common mistake: interpolating values into `msg`; logging an `Error` object as a
   field with `JSON.stringify` directly; logging a whole request. Trade-off: JSON lines
   (machines first) against pretty text (people first; a dev-only sink); own logger (visible
   field model, no dependency) against `pino` (fast path, transports, a community). Performance:
   the cost of a **written** line is a `JSON.stringify` and a write (4.8.9); a dropped line is a
   comparison. Security: a log is a **second database**; see 4.8.7. Testing: a capture sink and
   `JSON.parse` of each line, a fixed clock.

6. Correlation: the request id on every line (360). Motivation: ten lines from ten requests
   interleave; without a shared key nobody can say which `warn` belongs to which `POST`.
   Intuition: **a luggage tag**: written once at the airport (the server's edge, 4.7.11), read
   by every handler on the way (4.6's `getContext`), never passed by hand. Defines
   **correlation id (request id)** (a value generated or accepted at the edge, stored in the
   request context, added to every log line and echoed to the client and to downstream calls;
   Section 4.6.10 showed the log line, 4.7.11 the edge rule; **this section owns it as a
   policy**): where it comes from (`x-request-id` only if it matches `^[\w.-]{1,64}$`, else
   `randomUUID()`), why a client-supplied id is a **log field and never a credential**, why
   the length bound matters (**a mutant that removes the bound survived 4.7's tests: Lab B adds
   the test**, 4.7 review), and where it appears: the logger reads `getContext()` per line
   (the context is never an argument), `fetch` in the api-client sends it (4.7.12), and an
   **access line** is written when the response closes: **the `'close'` listener of `res` runs in
   the request's context, `req.on("end")` and `connection` do not (4.7.10): `bindContext`
   fixes any listener that reads it**. Runs: `examples/4.8/log-context.mts` (a request-
   scoped logger: two overlapping requests each log their own id through the same logger
   object, a line outside any request logs none; a cut copy of `request-context.mts`);
   `examples/4.8/log-close-context.mts` (an `http.createServer` on port 0: access line
   from `res.on("close")` carries the id; from `req.on("end")` it does not; wrapped in
   `bindContext` it does: **reuses 4.7.10's finding, runs it again through the logger**).
   What-ifs: `tenantId` on every line (the context has it; **a log field, not an identity**,
   4.7.11); a `child` logger per request against the context lookup (a child allocates per
   request; the lookup costs a store read per line: **4.6.10 measured the context; no new
   number here**). Common mistake: a logger that takes `requestId` as a parameter and
   half the call sites forget it; trusting `x-request-id` for access. Trade-off: context
   lookup (nothing to pass, an implicit dependency) against passing a request logger
   (explicit, noisy). Security: **log injection**: a header with `\n` cannot forge a second
   line because the field is JSON-escaped (the id pattern never lets a newline through, so the run
   logs a **raw header value** held in an ordinary field: one line out, the `\n` escaped; the
   writer prints what it saw). Testing: a request with `x-request-id: rid-2` and the sink's lines.

7. Secrets in logs: redaction (360). Motivation: the most common secret leak is not an
   attacker, it is `logger.info("calling", { headers })` with an `Authorization` header in it,
   kept for 30 days by a log tool a hundred people can read (3.11.5: secrets belong to one
   process). Intuition: **a black marker over the sensitive words before the page is
   photocopied**: you cannot un-copy a leaked page. Defines **redaction** (replacing the value
   of a sensitive field with a fixed marker `[redacted]` **before** the line is written):
   **by key** (a case-insensitive pattern: `authorization`, `cookie`, `password`, `secret`,
   `token`, `api-key`, at any depth, through arrays), **by shape** (what key redaction cannot
   see: a token inside a URL query string or inside a `msg`; **`redactUrl` strips credentials
   and sensitive query parameters** and is the exercise's twin), **by not logging** (the best
   redaction: do not put the object in the line). Teaching order: the recursive `redact`
   function with a depth cap and a `WeakSet` for cycles; the config print (`describeConfig`
   replaces `SUPPLIER_API_TOKEN` and prints the rest: the startup line that records which
   settings won, **without** the secret); the error side: a Zod issue holds no value
   (4.8.3), a `fetch` error's `cause` may carry a URL with a token (**ran: the writer
   prints the `cause` of a refused connect to `http://user:pw@127.0.0.1:PORT`; whether the
   message contains the password is shown, not assumed**). Runs: `examples/4.8/redact.mts`
   (nested headers, an array of objects, a cycle, a `bigint`, a key in different
   cases; the printed lines); `examples/4.8/redact-url.mts` (a URL with `user:pw@` and
   `?token=`); `examples/4.8/redact-miss.mts` (**what the key pattern does not catch**: a
   secret in a value of an innocent key, in a `msg`: printed as a failure of the method).
   What-ifs: an **allow-list** (log only named fields) against a **deny-list** (redact
   named keys): the deny-list fails open on a new field called `x` that holds a secret, the
   allow-list fails closed (the trade-off the section ends on; the lab uses the deny-list
   **and** the rule "never log a whole request or response"). Common mistake: redacting in
   the sink after the line is built into a string (too late for a second sink); redacting
   only top-level keys; a partial mask that leaks the last four characters of a short
   secret. Trade-off: the cost of a recursive walk on every line (a gate first: a dropped
   line pays nothing; the walk is a count of nodes, not a time). Security: `[redacted]`
   carries no length; **redaction is a last line of defence, not a policy** (secret
   rotation and audit logs: Part 08). Testing: a test that every secret key name in a
   list is redacted at depth 3.

8. The error-to-response mapping (390). Motivation: 4.7's `fail` mapped `HttpError` and
   `URIError` and answered 500 for everything else with nothing logged; a caller cannot tell
   a bad request from our bug and nobody is told either happened. Intuition: **a hospital's
   triage desk**: every arriving case gets a category, a wristband the patient understands
   and a note for the doctors that the patient never sees. Defines **error-to-response
   mapping** (one pure function from any thrown value to `{ status, code, message?, operational,
   clientGone }`, called from one place, so the HTTP layer decides in one place and the rest
   of the code just throws) and **stable error code** (a short upper-case string a client may
   branch on, never a message; `INVALID_INPUT`, `BODY_TOO_LARGE`, `NOT_FOUND`, `INTERNAL`; the
   body is the 3.7.4 shape `{ error: { code, message? } }`). **Starts from the 4.7 review's
   consequence**: the `new URL` `TypeError` already became `HttpError(400, "BAD_URL")` at the
   call site (4.7 F-14: kept), `URIError` maps to `400 BAD_URL`, `readJsonBody` failures map by
   `HttpError`, and the **rest** is the table: `HttpError` keeps its status; `ValidationError`
   (`INVALID_INPUT`) 400 **with its message**; an `AppError` with a 5xx status shows **no
   message** (the lab's `STATUS_BY_CODE ... satisfies Record<ErrorCode, number>`: a new core
   code does not compile until it is mapped); `SUPPLIER_UNAVAILABLE` 503; a programmer error
   500 `INTERNAL` with **no message, no stack, and the request id** so a caller can quote it;
   `ECONNRESET`, `EPIPE`, `ERR_STREAM_PREMATURE_CLOSE` and `ABORT_ERR` (the client left,
   4.7.5) **write no response** and log at `info`. The decision tree: headers already sent
   means `res.destroy()` (a status cannot be changed after the first byte). Logging rule:
   operational errors log at `warn` with the code, programmer errors at `error` with the
   full error (stack, cause chain) and **the response never carries what the log carries**.
   Runs: `examples/4.8/map-error.mts` (the mapper over eight thrown values: a table printed from
   the function's output: status, code, message shown or `-`, operational); `examples/4.8/
   map-server.mts` (a small server with the mapper: a 400, a 413, a 500 from a `TypeError` whose
   message contains `secret detail`: the body printed, then the log line printed with the
   detail; the **two texts side by side**). What-ifs: `Retry-After` on a 503 (**named**; the
   lab does not set it); an error in a streaming response after headers (4.7.5: destroy; the
   client sees `ERR_STREAM_PREMATURE_CLOSE`); a problem-details body (RFC 9457: **named, not
   fetched**; `www.rfc-editor.org` is blocked). Common mistake: `res.status(500).json({ error:
   err.message })` (leaks); a mapper with a `default` that returns 400 (a bug becomes the
   caller's fault); two places that map. Trade-off: map by class (`instanceof`, rich types)
   against by `code` (survives a boundary): Lab B maps by class and keeps the `code` string in
   the body. Security: no stack, no SQL text, no path in a body (3.7.4: the same rule on the
   client side). Testing: one test per error class for the pure mapper (4.7's style), plus a
   server test of the 500 body.

9. Where logs go: stdout, a slow reader and the cost (380). Motivation: a log call looks
   free until the process that reads stdout stops reading. Intuition: **a conveyor belt into
   a sink that someone else empties**: the belt is the process's memory, and a full sink
   does not stop the belt. Defines **log to stdout** (the service writes one JSON line per
   event to `process.stdout` and lets the platform collect, ship and rotate; the twelve-factor
   rule, **the book names the rule and does not fetch its page**; 4.5.9 owns `process.stdout`
   as a stream and `EPIPE`, 4.4.4 owns `write()` returning `false`). Facts: stdout is
   **synchronous for files and TTYs and asynchronous for pipes on POSIX** (docs "A note on
   process I/O": quoted); with a pipe the writes **queue in memory** when the reader is slow
   (fact 5: 19,354 of 20,000 writes returned `false`, `writableLength` 3,955,680: *sample*);
   **`process.exit()` right after a write can lose the queued lines** (320 of 20,000 reached
   the reader: *sample*; docs: "including I/O operations to process.stdout"); the cure is
   **flush, then exit**: `process.exitCode = n` and let the loop end, or `process.stdout.write("",
   () => process.exit(n))` with a deadline timer **`unref`ed**, and the lab logger exposes
   **`flush(): Promise<void>`** (the hook Chapter 4.11's shutdown calls). A **file sink** with
   `createWriteStream` (4.5): same queueing, `'error'` listener needed, no rotation here
   (named). **The cost of logging, as counts not times**: bytes per line (the 201-byte line of
   the probe against the lab's typical line: printed lengths), the number of fields read for a
   dropped line (0, 4.8.5), the number of `false` returns and the queued bytes. **A drop
   policy** (what to do when the sink is full: block the request path, drop `debug`/`info`
   first, or let memory grow) is a **decision**; the lab's logger **does not drop** (a
   one-sentence honest limit) and exercise 5 builds a bounded sink. Runs:
   `examples/4.8/stdout-slow-pipe.mts` + `slow-reader.mts` (a reader that sleeps 500 ms then reads;
   the writer prints `writes`, `false returns`, `writableLength` and the lines that arrived;
   the same writes to `/dev/null`); `examples/4.8/exit-flush.mts` (modes `exit`, `exitcode`,
   `callback`; the count of lines delivered by the slow reader for each; all three saved).
   What-ifs: `console.log` is the same stream (docs); `console.error` goes to stderr (an
   orchestrator may merge or split them: **not run**); a TTY. Common mistake: `process.exit(1)`
   in a catch block after an error log; a logger that buffers lines itself and loses them on
   a crash. Trade-off: stdout (simple, someone else's problem) against a file (local, a
   disk to fill) against a network sink (a dependency in the failure path). Performance:
   the count-based cost above; **no latency or throughput claim** (4.9 owns a load run).
   Testing: a fake sink with a `flush`.

10. When the process itself fails: handlers, warnings and exit codes (420). Motivation: the
    `fail` function guards one request; nothing guards a rejection in a timer, a throw in an
    event listener (4.6.3) or a bug in code that ran after the response was sent. Intuition:
    **a smoke alarm, not a fire door**: it tells the building something is wrong; it cannot make
    the room safe again. Defines **`uncaughtException`** (the event for a throw no `catch`
    saw; the handler is a **last resort for logging and synchronous cleanup**, docs: "It is
    not safe to resume normal operation"), **`unhandledRejection`** (a process event for a
    rejection nobody handled; 1.6.4 owns the default: raise as uncaught, exit 1), **the
    `warning` event** and `process.emitWarning` (docs: a warning is not an error;
    `--no-warnings` silences the print and not the event) and `process.on("exit")` (docs:
    **synchronous work only**: the loop will not run again). Teaching order: **the trap**
    (fact 6): a handler that only logs makes the process **keep running and exit 0**; the matrix of
    four runs (no handler, log only, `exitCode`, `process.exit`); **the policy**: log once
    (a `dying` flag so a second failure while dying does not log twice), flush (4.8.9),
    exit **1**; a failure **inside one request** never reaches here because `route(...).catch(fail)`
    ends it (4.8.8): *what a failed request does to the process is nothing*; the trade-off
    stated honestly (a team may keep serving after an `unhandledRejection` in code that shares
    no state; this lab does not, and the docs call resuming "pulling out the power cord");
    **warnings** (fact 4: `warning` events become `warn` lines; `MaxListenersExceededWarning`
    has no `code`; 4.6.8's `publish` emits a warning when a listener throws and no `'error'`
    listener exists: the log line now exists); **exit codes** (Node's table read: 1 uncaught,
    9 invalid argument, 13 unsettled top-level `await`, 124 `--process-timeout` (v26.11.0,
    Stability 1.1: named); the book convention from 4.5.10 extended: **0 done, 1 failed at
    run time, 2 bad command line or bad configuration**; signal exits 128 + n are Chapter
    4.11). **Named, not run**: `uncaughtExceptionMonitor` (observes without changing the
    default), `process.setUncaughtExceptionCaptureCallback` and `addUncaughtExceptionCaptureCallback`
    (v25.9.0, Stability 1), `--unhandled-rejections=` modes (`throw` default, `strict`, `warn`,
    `warn-with-error-code`, `none`; **one run of `warn` is optional**: 1.6.9's glossary row
    already shows it). Runs: `examples/4.8/crash-handlers.mts` (modes `none`, `log`,
    `exitcode`, `exit` for `throw` and `reject`: the eight lines of facts 6, each with the shell's
    `$?`); `examples/4.8/process-warning.mts` (fact 4); `examples/4.8/exit-codes.sh` (the
    book's codes printed from three tiny scripts). What-ifs: a throw **inside** the
    `uncaughtException` handler (docs: the process exits non-zero: **text read, run one
    line**); `process.on("beforeExit")` (4.1.4 owns); `debuglog` for a library's own
    diagnostics (fact 7: off unless `NODE_DEBUG=name`; **one sentence: a library should use
    it, an application logs**). Common mistake: log-only handler (the headline); `process.exit()`
    in a handler before the flush; `async` work in `'exit'`. Trade-off: crash and restart
    (the supervisor, Chapter 4.11, Chapter 4.9's primary) against limp on. Security: the crash
    line holds the stack and the cause chain, **never the request body**. Testing: the
    handlers take an `EventEmitter` target and an `exit` function (Lab B), so a test emits
    `uncaughtException` on a fake and asserts the code and the one line; **a real crash is
    checked by the demo script's `$?`**.

11. Guided lab A: configuration and a logger (390). Prints the lab files in full with a
    `// file:` line each: `server/src/config.mts` (`ConfigSchema`, `loadConfig`,
    `ConfigError`, `describeConfig`, `SECRET_NAMES`), `server/src/log/logger.mts` (`createLogger`,
    `LEVELS`, `serializeError`, `redact`, `stdoutSink`, `silentLogger`, `flush`),
    `server/test/config.test.mts` (8) and `server/test/logger.test.mts` (10). Steps: the
    schema and its eight tests (defaults; strings to numbers; **empty `PORT` rejected**; a bad
    value reported by name never by value; frozen; `describeConfig` hides the secret; **a
    process variable beats a file value** via `parseEnv`; a secret has no default); the logger
    and its ten tests (one JSON line; level gate; request id from the context; redaction at any
    depth; an `Error` with cause; circular; `bigint`; child; a throwing `toJSON` becomes a
    fallback line; **`flush` resolves after the sink's callback**). Checkpoint: `npm test` **421** (403 +
    18); `node --test server/test/` **115**; `npm run typecheck` 0. A **mutant run** (as 4.7:
    `examples/4.8/probe-lab-a-mutants.sh`, about 10 mutants: no frozen result, port as `Number`,
    names replaced by messages, no redaction on arrays, no depth cap, no `try` around
    `stringify`, level gate removed, context lookup removed, secret regex without `i`,
    `flush` resolving at once) with the **survivors listed** (4.7's 8 and 8 survivors were
    disclosed; plan on 2 to 3). Honest notes: the logger does not drop under pressure; the
    deny-list redaction; the configuration reads `process.env` only in `serve.mts`
    (Lab B). The lab edits **no earlier file**.

12. Guided lab B: error mapping, process handlers and the wiring (380). Creates
    `server/src/http/error-handler.mts` (`STATUS_BY_CODE`, `mapError`, `Mapped`),
    `server/src/process-handlers.mts` (`installProcessHandlers`, `EXIT_FAILURE` 1, `EXIT_CONFIG`
    2), `server/test/error-handler.test.mts` (8), `server/test/process-handlers.test.mts` (5),
    `server/test/http-server-errors.test.mts` (6); **edits** `server/src/http/http-server.mts`
    (an optional `logger` in `OrderServerOptions`, `fail` replaced by the mapper and two log
    calls, an access line on `res.on("close", bindContext(...))`, the dropped client logged at
    `info`; **printed as the changed functions with "where it goes" and the imports, not the
    whole file again: 4.7.11 printed the old one and is closed**), `server/bin/serve.mts`
    (`loadConfig(process.env)` with `--dir` and `--port` mapped onto `STORE_DIR` and `PORT` as
    **flag-over-environment** layering; a `ConfigError` prints the names and exits **2**;
    one `listening` line from the logger; the 4.6 `order.stored` line from the logger instead of
    `console.log`; `installProcessHandlers`; **no signal handling**: Chapter 4.11),
    `package.json` (`dev:server` gains `--env-file-if-exists=.env`) and `.gitignore` (`.env`).
    Tests (19): mapper (HttpError kept, `ValidationError` 400 with its message, a 503 without its
    message, a `TypeError` is 500 with nothing, a thrown string, a client that left, `URIError`,
    **every `ErrorCode` has a status**); handlers (one line and exit 1 for an uncaught
    exception, a second failure while dying logs nothing more, an unhandled rejection exits 1, a
    warning logs and does not exit, dispose removes the listeners); server (a programmer error:
    500, body without message or `at `, **log line with the message and request id**;
    operational: 400 logged at `warn` with `BAD_JSON`; **access line with the request id and
    status**; **a request-id header of 65 characters is replaced** (the 4.7 review's untested
    bound); a client that leaves mid-export is logged at `info` and not at `error`; an
    `ECONNRESET` during a body read writes no response). Checkpoint: `npm test` **440**; `node
    --test server/test/` **134**; `npm run typecheck` 0; every earlier test passes unchanged.
    **Demo** `examples/4.8/lab-b-demo.sh` (port 3671, free-checked with `curl`, killed by pid):
    start the server with a bad `PORT` (names, exit **2**, no value), start with a good one,
    one good `POST`, one bad body, one body over the cap, print the JSON lines (request id
    and `tenantId` on each), no crash is triggered in the
    demo (the handlers are proved by the tests and by 4.8.10's runs; no crash route is added to
    the server). Mutants (about 10, survivors listed). **Honest notes**: logs are not
    rotated or shipped; the mapping leaves `Retry-After` out; no authentication (Part 08);
    `serve.mts`'s default port moves from 3661 (4.7) to **3671** (config default).

13. Common mistakes and debugging clinic (230). Four cases, each with broken code, the symptom,
    a diagnosis from a run and the fix, **generated from saved files as 4.7.13**: (1) `PORT=`
    (empty) starts a server on a random port and the health check hits nothing: `z.coerce.number()`
    reads `""` as 0 (found by the lab's own test); (2) an error logs as `{}`: `JSON.stringify`
    on an `Error` (and the `cause` that never appears); (3) an `uncaughtException` handler that
    only logs: the supervisor sees exit 0 while the process serves on in an unknown state;
    (4) the last lines of a crash missing from the log: `process.exit` after a write to a
    pipe. If words allow, a fifth: a secret in a URL query that key redaction missed.

14. Exercises (130). Six, three tiers, each with a check: guided (1: `layerEnv(file, env,
    flags)` returning the merged map **and** which layer won per name, tested against a table;
    2: `redactUrl(url)` that removes `user:password@` and the values of query parameters named
    like secrets), independent (3: `sampledLogger(logger, everyN)` that samples `debug` and
    `info` lines but **never** `warn` or `error`, counting dropped lines in a `dropped`
    field of the next written line; 4: `mapFsError(error)` that turns `ENOENT` into a 404-style
    operational `AppError`, `EACCES` and `ENOSPC` into 500s that say nothing, with the `cause`
    kept), challenge (5: `boundedSink(sink, { maxBytes })`, the drop policy of 4.8.9: queues up
    to `maxBytes`, drops `debug` and `info` first, counts dropped lines and writes a summary
    line when space returns, tested against a stalled sink; 6: `runMain(main, { logger })` that
    runs a function, maps `ConfigError` to exit 2 and anything else to exit 1, logs once, flushes
    and exits through `exitCode`, **checked by a shell script that prints `$?`**). Solutions in
    the Answer Key (4.8.16). Files in `examples/4.8/exercises/` and `examples/4.8/solutions/`
    with saved outputs, a `run-all.sh` printing six `FAIL`s and six `PASS`es, each check under
    `timeout 60`. Port 0 only; **no reserved port opened**.

15. Interview (10) and quiz (9) (290). Questions only (as 4.4.14 to 4.7.15), the model answers
    in 4.8.16: interview, one follow-up each: (1) why must configuration be validated at start
    and what does the error message contain; (2) how do you layer defaults, a file, the
    environment and flags, and which wins; (3) operational against programmer error and what
    each deserves; (4) what is in a good log line and why is `msg` constant; (5) how does a request
    id reach a log line that no handler passed it to; (6) how do you keep secrets out of logs
    and what does key redaction miss; (7) what does the client see for a bug and what do you see;
    (8) what does an `uncaughtException` handler that only logs do; (9) what can a slow stdout do
    to your process; (10) how do you make sure the last log line is written before exit. Quiz: nine
    short programs or outputs whose result the reader predicts, answers only in 4.8.16
    (each ends with a one-line `text` block of the saved output produced by `quiz.mts`): (1)
    `util.parseEnv` of `A=b#c`; (2) precedence of `--env-file` against a shell variable;
    (3) `JSON.stringify(new Error("x"))`; (4) the exit code of a log-only handler; (5) the status
    for a `TypeError` thrown in a handler and what the body contains; (6) the first line of
    `loadConfig({ PORT: "" })`'s error; (7) `process.stdout.write` returning `false` and `exit`;
    (8) redaction of `{ Authorization }` and of `{ url }` with a token query; (9) which of
    two `STATUS_BY_CODE` objects compiles. Generated from `examples/4.8/quiz/` as 4.7.15.

16. Summary, cheat sheet, further reading and answer key (900). Summary (one sentence per core
    section; what next: Chapter 4.9, many processes, each with this config and logger); a
    **text cheat sheet generated from saved lines** (the 4.7 review F-11 asked for generated
    lines: this one is, ~17 lines: the layers, the validation rule, the exit codes, the log
    line shape, the mapping table, the flush rule); a checklist; further reading (docs
    fetched this chapter: `process`, `cli`, `util`, `errors`, `console`; the `pino` npm page;
    MDN `Error: cause` **only if fetched**); **Answer Key**: quiz answers with section
    numbers, the six exercise solutions (printed from `examples/4.8/solutions/` with their
    saved output slices, by `build-key.mjs`), interview notes as short paragraphs. Prose of the
    key held to **900 words** (code and generated output are not prose words); if the key
    would exceed 1,100, the writer reports before writing more.

## Terms

Owns (matches course/plans/part-04.md section 3.1, the 4.8 rows, split by section):

- 4.8.2: `configuration (layering)`; `--env-file` and `--env-file-if-exists`;
  `process.loadEnvFile`; `util.parseEnv`.
- 4.8.3: `config schema (validated at start)`.
- 4.8.4: `operational error`; `programmer error`; `Error.captureStackTrace`; `--enable-source-maps`.
- 4.8.5: `structured logging`; `log level`; `log field`; `log sink` (the injected `(line) => void`).
- 4.8.6: `correlation id (request id)`.
- 4.8.7: `redaction`.
- 4.8.8: `error-to-response mapping`; `stable error code`.
- 4.8.9: `log to stdout`; `flush (logger)`.
- 4.8.10: `uncaughtException`; `unhandledRejection (process handler)`; `warning event
  (process.emitWarning)`; `process.on("exit")`; `exit code convention (0, 1, 2)`
  **extends** the 4.5.10 row by a sentence in this section, the row is **not edited**
  (decisions.md records it).

Term amendments to the Part plan table (recorded in decisions.md): the Part plan's one row
"error strategy: operational error versus programmer error; error-to-response mapping;
error codes; `Error.captureStackTrace`; `--enable-source-maps`" is **split** (4.8.4 and 4.8.8);
the logging row is **split** (4.8.5, 4.8.6, 4.8.7, 4.8.9); **added** rows (the Part plan names
none): `log sink`, `flush (logger)`, `stable error code`. Explained inside rows, not rows of
their own: `--env-file-if-exists`, `process.emitWarning`, `uncaughtExceptionMonitor`
(named), `debuglog`, `styleText`, `child logger`, `access log line`, `deny-list and
allow-list`, `log injection`, `NODE_DEBUG`. **Named only, never defined** (owner is later):
metrics, tracing and alerting (Part 10), `cluster` (4.9), profiling (4.10), graceful shutdown,
signals and health checks (4.11), routing and error middleware (5.1, 5.2), secret rotation
and audit logs (Part 08), `pino` (a library: named from its README).

Existing glossary rows relied on (grep on 2026-12-21; **re-check before writing**):
`environment variable` (3.11.4), `fail fast` and `readEnv` (3.11.5), `secret (Next.js sense)`
(3.11.5), `trust boundary` and `runtime validation` (1.12.7), `safeParse`, `ZodError`,
`issues`, `.brand()`, `z.coerce` (1.12.8), `z.stringbool()` (1.12.10), `issue (Zod)` (2.8.6),
`Error`, `throw` and `cause` (1.7.2), `error class`, `Result type` (1.7.4), `unhandled
rejection` (1.6.4), `PromiseRejectionHandledWarning` (1.6.9), `process.argv; process.env`
and `exit code` (4.5.10), `EPIPE` (4.5.9), `captureRejections` and `'error'` event rule
(4.6.3), `request context (lab)` (4.6.11), `request context across an HTTP server` and
`request id at the edge` (4.7.10, 4.7.11), `error response (API sense)` (3.7.4), `beforeExit`
(4.1.4), `backpressure (Node stream sense)` (4.4), `server timeouts` (4.7.6), `source map`
(1.8.7). **No glossary row exists** for `structured logging`, `log level`, `redaction`,
`correlation id`, `uncaughtException`, `operational error` (grep on 2026-12-21).

Glossary rows to add (one per owned term, sorted, in the section that defines it): 14 rows:
`config schema (validated at start)`; `configuration (layering)`; `correlation id (request id)`;
`error-to-response mapping`; `--env-file; --env-file-if-exists; process.loadEnvFile; util.parseEnv`;
`flush (logger)`; `log sink`; `log to stdout`; `operational error; programmer error`;
`redaction`; `stable error code`; `structured logging; log level; log field`;
`uncaughtException; unhandledRejection (process handler)`; `warning event;
process.on("exit")`. `Error.captureStackTrace; --enable-source-maps` is the fifteenth. **15
rows.** Existing rows touched: none edited.

Cross-references (defined elsewhere, not redefined): `AppError` 1.7.2; retry 1.7.6; trust
boundary 1.12.7; Zod 1.12.8; `process.env` strings 4.5.10; secrets and fail fast 3.11.5;
`bindContext` and `getContext` 4.6.7; `'error'` event rule 4.6.3; `res`/`req` 4.7.3; the body
cap and `HttpError` 4.7.4; the client that leaves 4.7.5; the request-id edge 4.7.11 and the
api-client 4.7.12; backpressure 4.4.4; `process.stdout` 4.5.9; `node:test` 1.1.7. Forward
references only (one plain sentence, "Chapter"): 4.9, 4.10, 4.11, 5.1, 5.2, Part 08, Part 10.

## Lab

Part plan row 4.8 is followed with the deviations below. `acme-orders` after 4.8 (no new
dependency; `package-lock.json` unchanged; nothing under `web/` or `web-next/` changes):

Lab A (4.8.11): creates `server/src/config.mts`, `server/src/log/logger.mts`,
`server/test/config.test.mts` (8), `server/test/logger.test.mts` (10). **Edits no earlier
file.** Test count after: **421** (403 + 18); `node --test server/test/` **115**.

Lab B (4.8.12): creates `server/src/http/error-handler.mts`, `server/src/process-handlers.mts`,
`server/test/error-handler.test.mts` (8), `server/test/process-handlers.test.mts` (5),
`server/test/http-server-errors.test.mts` (6); **edits** `server/src/http/http-server.mts`,
`server/bin/serve.mts`, `package.json` (one script) and `.gitignore` (one line). Test count
after: **440**; `node --test server/test/` **134**. The part plan names
`server/src/process-handlers.mts` and `server/src/http/error-handler.mts`: kept. **The
prototype's files are in the scratch copy and are not copied into the repo**: the section
writers write the lab files afresh into `acme-orders/server/`, wrap every line to 90
characters (the prototype has long lines in `error-handler.mts`), re-run, and replace any
figure that differs; the prototype's counts (433 and 127 with 30 tests) are a lower-confidence
check of feasibility, **not** the plan's targets.

Must already exist (inspected 2026-12-21; all true): `createOrderServer`, `OrderServerOptions`
and `listen` in `server/src/http/http-server.mts` (the `fail` function is the one `.catch`;
`SAFE_ID` and `safe`; the `withContext` call; `new URL` failing throws `HttpError(400,
"BAD_URL")` at the call site; `URIError` maps to 400 `BAD_URL`); `HttpError`, `readJsonBody`
from `body.mts`; `withContext`, `getContext`, `bindContext` and `requireContext` from
`server/src/context/request-context.mts`; `ServerEvents`, `withEvents` (`publish` falls back
to `process.emitWarning`); `OrderStore`, `openOrderStore`, `LOG_NAME`, `StoreCorruptionError`
from `file-store.mts`; `AppError`, `ValidationError` and the **type** `ErrorCode` (four codes:
`INVALID_INPUT`, `SUPPLIER_UNAVAILABLE`, `SAVE_FAILED`, `IMPORT_STOPPED`) exported from
`"acme-orders"` (`errorMessage` and `isRetryable` are **not** exported there: the lab does not
use them; `Error.isError` replaces `errorMessage`); `zod` 4.6.7 in `dependencies`;
`@types/node` 26.6.6 (`Error.isError` typed; the prototype type-checked); the repo's
`tsconfig.json` has `erasableSyntaxOnly` (no enums or parameter properties; `<T>` arrow
generics need a trailing comma in `.mts`: use a function declaration) and `server/tsconfig.json`
includes `src`, `test` and `bin`.

Examples (`examples/4.8/`, none imports `acme-orders`; each with saved `*-output.txt` and
`-output-run1.txt` where a number varies): `env-parse.mts`, `env-load.mts`, `env-flags.sh`,
`config-schema.mts`, `config-failfast.mts`, `error-kinds.mts`, `error-cause.mts`,
`stack-frames.mts`, `log-shape.mts`, `log-levels.mts`, `log-never-throws.mts`,
`log-error-json.mts`, `log-context.mts`, `log-close-context.mts`, `redact.mts`,
`redact-url.mts`, `redact-miss.mts`, `map-error.mts`, `map-server.mts`, `stdout-slow-pipe.mts`
+ `slow-reader.mts`, `exit-flush.mts`, `crash-handlers.mts`, `process-warning.mts`,
`exit-codes.sh`, `probe-pino-readme.sh` (the npm README lines the table quotes),
`lab-b-demo.sh`, `exercises/`, `solutions/`, `quiz/`, `templates/` and one `probe-*.sh`
per section. Ports: **3671 to 3674 reserved; 3671 opened only by `lab-b-demo.sh`**. Every
script runs under `timeout`; every server closes its connections in `finally`.

### Deviations from the Part plan (record in decisions.md)

1. **Sixteen sections, nine core** (the Part plan gives none; 4.7's anatomy is followed);
   the mapping is its own section (4.7's deferral); `pino` is one table, not a section.
2. **Exit codes follow the book convention (0, 1, 2) of 4.5.10, not `sysexits.h`**: invalid
   configuration exits 2, a crash exits 1; 70 and 78 are named as the alternative. The plan
   author's prototype used 70 and 78 and is not the plan.
3. **`flush()` is added to the logger** (the Part plan's 4.11 row says the shutdown module
   does "log flush"; a logger with no `flush` would force 4.11 to edit 4.8's file).
4. **The lab edits `http-server.mts` and `serve.mts`** (the Part plan says "changes
   `http-server.mts`"; `serve.mts` and `package.json` and `.gitignore` are added). 4.7.11 printed
   the old `http-server.mts` and is **closed**: 4.8.12 prints the changed functions and says
   so; check-book compares block against file only where a `// file:` block claims a whole file,
   so Lab B's excerpts use `// file: ... (excerpt)` **only if the checker accepts it: the writer
   of 4.8.12 runs `node scripts/check-book.mjs` first on a stub and records the rule used**.
5. **`createOrderServer`'s new `logger` option is optional and defaults to a silent logger**
   so the 11 existing server tests, Lab B of 4.7 and 4.7's printed tests stay valid.
6. **`serve.mts`'s default port moves 3661 to 3671** (config default; the 4.7 demo script and
   blocks are closed and keep 3661).
7. **The Part plan lists "tests (invalid config lists variable names only; secrets are
   redacted; a programmer error returns 500 with no stack in the body; an operational error
   returns its mapped status)": all four are in the labs**: names-only in `config.test.mts`,
   redaction in `logger.test.mts`, the 500 body and the mapped 400 in
   `http-server-errors.test.mts`.
8. **Observed-only statements** (not in the docs pages read), each says "observed on
   26.14.0": a `#` truncating an unquoted value (docs say text after `#` is a comment: the
   run shows the consequence), a log-only handler exiting 0 (docs: "the process will exit
   with 0" with a handler and no `exitCode`: **docs and run agree: print both**),
   `process.exit` losing queued stdout lines through a slow pipe (docs say it can; the count is
   the run), the pipe queue length, `styleText` returning plain text off a TTY, a
   `MaxListenersExceededWarning` having no `code`.
9. **Docs against run, reported both ways** (no side picked): `--env-file` "The environment
   variables which configure Node.js, such as NODE_OPTIONS, are parsed and applied" against
   `loadEnvFile` "Usage of NODE_OPTIONS in the .env file will not have any effect" (both
   quoted; **not run**).
10. **Budget 5,970 words, under the Part plan's 6,400**, answer-key prose 900.
11. **Test baseline 403 and 97, not 381**: 4.7 added 12 (Lab A) + 7 (Lab B) + 3 (review
    F-4 and F-14) tests. After 4.8: **440** and **134**.

## Decisions taken in this plan (also in course/decisions.md)

- Section list: 16 sections (see table); mapping as 4.1 to 4.7.
- Lab pieces: `config.mts` and `logger.mts` (Lab A, 18 tests), `error-handler.mts`,
  `process-handlers.mts` and the `http-server.mts` and `serve.mts` wiring (Lab B, 19 tests);
  counts 421 and 440; `node --test server/test/` 115 and 134; the logger has `flush()`;
  a dropped client is logged at `info`; the mapper maps by class and the body keeps the `code`.
- Exit codes 0, 1, 2 (the 4.5.10 convention); `sysexits.h` named, not adopted.
- Tests assert statuses, ids, codes, counts, `names` of invalid variables and listener counts,
  **never a duration, never a port, never a message that contains a value**; every test that
  can hang carries `{ timeout: 30_000 }` and closes its server and sockets in `t.after()` (the
  4.7 review F-1 pattern, **mandatory**: a server test without `t.after()` is a finding);
  every `once` that watches a call is created **before** it (4.2.12); servers on port 0.
- The logger's sink is injected; the default writes to `process.stdout`; **no `console.log`
  in server code after 4.8** (the `order.stored` line in `serve.mts` becomes a log call).
- Memory and timing: counts only (writes, `false` returns, `writableLength`, fields read); no
  latency or throughput claim.
- The docs for this chapter are fetched as the full `.json` pages (`process`, `cli`, `util`,
  `errors`, `console`); the converter must walk `modules`, `classes`, `methods`, `properties`,
  `events`, `miscs` and `signatures[].params[].options` (the plan author's `txt.mjs` walks
  every array key; the `process.env` entry has `textRaw` `Type: {Object}`, so search by body
  text, not by name).
- `pino` is compared from the npm README text only; no installation; no speed measurement.

## Versions

Rows of course/versions.md the `::: version` box uses (4.8.1): Node.js 26.14.0 (with the
2026-12-20 note: v26.15.1 current, pin kept), TypeScript 6.0.3, @types/node 26.6.6, tsx
4.23.15 (`npm test` only), **zod 4.6.7** (the row says "4.8 only" in the Part plan; the root
row says installed 2026-11-24 and latest still 4.6.7: re-check with `npm view zod version`,
which printed `4.6.7` on 2026-12-21), **pino 10.4.0** (Part plan row; `npm view pino version`
printed `10.4.0`, `time.modified` 2026-10-02; **not installed**). **New values** taken from
runs and the docs, to be added by the 4.8.1 writer as a "Runtime facts checked locally
(Chapter 4.8, 2026-12-21, Node.js 26.14.0)" block in `course/versions.md`, each with the
command that printed it: `--env-file` added v20.6.0, multi-line v21.7.0, no longer
experimental v24.10.0 and v22.21.0 (`cli.json`); `--env-file-if-exists` v22.9.0 (`cli.json`);
`process.loadEnvFile` and `util.parseEnv` added v21.7.0 and v20.12.0, no longer experimental
v24.10.0 and v22.21.0 (`process.json`, `util.json`); `process.env` implicit string conversion
deprecated v10.0.0 (`process.json`); `uncaughtException` `origin` argument v12.0.0;
`process.addUncaughtExceptionCaptureCallback` v25.9.0 Stability 1 and
`setUncaughtExceptionCaptureCallback` changed v25.9.0 (`process.json`); `--unhandled-rejections`
default `throw` since v15.0.0 (`cli.json`); `--process-timeout` v26.11.0 Stability 1.1, exit 124
(`cli.json`); `util.styleText` stable v23.5.0, hex colours v26.1.0, `'none'` v24.2.0
(`util.json`); `util.debuglog` v0.11.3, `debuglog().enabled` v14.9.0 (`util.json`); exit
code table (`process.json`: 1, 9, 13, 124, >128). No new tool is installed.

Version-sensitive facts to flag with `::: version`: the stability dates of `--env-file`,
`loadEnvFile` and `parseEnv` (4.8.2); the `process.env` conversion deprecation (4.8.2);
`--env-file-if-exists` (4.8.2); `--enable-source-maps` latency note (4.8.4, docs text);
`styleText` hex colours and stability (4.8.5, only if run); pipes asynchronous on POSIX and
synchronous on Windows (4.8.9: **Linux only run; Windows text read**); the capture-callback
APIs (4.8.10, named); `--process-timeout` (4.8.10, named; **not run**); the `--unhandled-
rejections` default (4.8.10: cross-reference).

## Docs

Fetched 2026-12-21 through the egress proxy with `curl` as the **full `.json` pages**
(`https://nodejs.org/docs/latest-v26.x/api/<name>.json`, HTTP 200 each; **not through a
summariser**): the writers re-fetch and quote from the page they read.

- `cli.json` (267,480 characters): read `--env-file`, `--env-file-if-exists`,
  `--enable-source-maps`, `--unhandled-rejections`, `--process-timeout`,
  `--report-on-process-timeout`, `--trace-uncaught`, `--no-warnings`. **Not read**: the rest.
- `process.json` (228,395): read `process.env` (by body text), `process.loadEnvFile`,
  `'uncaughtException'` and its warning section, `'uncaughtExceptionMonitor'`,
  `'unhandledRejection'`, `'warning'`, `process.emitWarning` (both signatures), `'exit'`,
  `'beforeExit'`, `process.exit`, `process.exitCode`, `process.setUncaughtExceptionCaptureCallback`,
  `process.addUncaughtExceptionCaptureCallback`, "Exit codes", "A note on process I/O".
  **Not read**: `process.stdout` and `process.stderr` property text beyond the I/O note,
  `process.report`, signal events.
- `util.json` (214,588): read `util.parseEnv`, `util.styleText`, `util.debuglog` and
  `debuglog().enabled`. **Not read**: `util.inspect`, `util.parseArgs` (4.5.10).
- `errors.json` (310,039): read `Error.captureStackTrace`, `error.cause` and the `Error`
  constructor entry. **Not read**: system error code tables (4.7.9 read the network ones).
- `console.json` (40,972): read the introduction and `console.error`/`console.log` text
  (stdout against stderr). **Not read**: the rest.
- npm registry (reachable): `npm view pino version time.modified description dependencies`
  and `npm view pino readme` (saved by `probe-pino-readme.sh`); `npm view zod version`.
- **Blocked** (HTTP 403 from the egress proxy, per the task and 4.7's check): `github.com`,
  `docs.libuv.org`, `nextjs.org`, `web.dev`; `getpino.io` and `12factor.net` were **not tried**:
  the writers try each once and record the code, else say "not fetched".
- **Not fetched**: MDN `Error.cause` (reachable in 4.7; the 4.8.4 writer reads it or says
  not), the twelve-factor app page, RFC 9457, `stream.json` (4.4 owns).

## Notes for section writers

Lessons from reviews/chapter-4.1.md to 4.7.md and the 3.x reviews (all apply) plus this
chapter's rules:

- **Re-run before you print.** Every number in this plan is one session's observation. Run each
  example into a saved file and print what the run printed. If a fact does not reproduce, say
  what the run showed and record it in the progress log and decisions.md. Counts that vary
  (the pipe queue, the lines that arrive after `process.exit`, the `false` returns) are
  **samples**: print one saved run and say which numbers vary; **print no port, no pid, no
  `Date`, no absolute path** (replace them in the script before saving).
- **Every prose pointer to a printed command or output ("the run printed", "the table below")
  is followed by its block**; every quoted line (a JSON log line, an exit code, a stack frame)
  is a block with a saved file behind it.
- **`NODE_OPTIONS` first** for any probe that starts a child `node`; `timeout 60` on every run.
  Never `pkill`; bounded waits; no bare `wait`; servers start inside the script and are
  stopped by pid or by closing; **no example may hang**: crash modes run in a child with a
  `timeout`, never in the main run of the example. **A test that can hang closes its server
  and sockets in `t.after()` and carries `{ timeout: 30_000 }`** (4.7 F-1).
- **No unmeasured claims**: no "pino is faster" (the README says 5x, which is the README's
  claim), no "JSON logging is expensive" (print counts and bytes), no "async logging is
  safer" (it queues memory: shown), no "a handler makes the process safe" (the docs say the
  opposite). Where the plan says "not run" or "not measured", say so.
- **Docs quotes**: re-read the docs entry for each quote; paraphrase except where a sentence
  is the point (the `uncaughtException` "not safe to resume normal operation" warning, the
  `process.exit` stdout sentence, the `--env-file` precedence sentences). **When a run and the
  docs differ, print both and pick no side.**
- **State a cause as fact only when a saved run shows it**: "`process.exit` lost lines because
  the pipe write is asynchronous" is shown only by the three-mode run, not by the docs alone;
  "key redaction missed the secret because the key was innocent" is shown by `redact-miss.mts`.
- **Do not teach**: signals and shutdown (4.11), `cluster` (4.9), profiling (4.10), a metrics or
  tracing system (Part 10), a framework's error middleware (5.2), secret rotation (Part 08).
- **Never log a whole request, response or `process.env` in an example**: the examples
  demonstrate the rule. Examples that print a secret use the obviously fake `tok_fake1` form
  (3.11 convention) and prove it is **absent** from the output with a `grep -c` block.
- **Do not edit closed sections**: 4.1 to 4.7 stay as they are; 4.7.11's printed
  `http-server.mts` is the *before* picture of 4.8.12 (say so in one sentence). Quote the
  4.7 **templates**, not the generated 4.7.15 and 4.7.16 (review F-11).
- Pasted blocks equal saved output line for line; the `$ node examples/4.8/x.mts` line is the
  convention (**only the first `$ bash ...` line of an output block is what the reader types**);
  lines that vary are named in the text. Lab code imports the core only through
  `"acme-orders"`; **lab tests import `../src/...` relatively like the existing server tests**;
  every code block carries a `// file:` line and is byte-identical to the file; **tests carry
  no durations**; temporary folders are removed in `finally`.
- `check-refs`: forward references to Chapters 4.9 to 4.11, 5.1, 5.2, Parts 08 and 10 are
  expected (use "Chapter", not "Section"); sections 4.8.1 to 4.8.16 resolve; 4.1 to 4.7 are
  closed: **do not edit them** (4.7.11's and 4.7.16's "Chapter 4.8" pointers are kept by 4.8.8;
  4.6.10's "structured logging is Chapter 4.8" by 4.8.5).
- Glossary: update `course/glossary.md` in each section's session, sorted; the 15 rows above.
  The first section writer adds the runtime-facts block to `course/versions.md`; no other
  section edits it.
- Word counts include headings; ceilings are +8% of the section target and the chapter hard
  cap is 7,000 prose words. Wrap prose at 88 columns. Code lines at most 90 characters (shell
  included). At most 25% bullets and tables per teaching section; the cheat sheet is a code block.

## Risks

- **A hang is the failure mode** (a slow reader, a crash mode, a pipe that never drains): every
  example has a bounded wait and a `timeout`; **a hung example is a stop condition** (CLAUDE.md
  stop rules); the slow reader is a script of its own with a fixed sleep.
- **Sampled counts** (facts 5): the 19,354 `false` returns, 3,955,680 queued bytes and 320
  lines are kernel and pipe-buffer samples; the book prints one saved run, names which numbers
  vary, and asserts shapes (queued bytes above 0 on a pipe and 0 on a file; fewer lines arrive
  after `exit` than after the callback form), never an exact figure in a test.
- **Docs conflicts** (deviation 9; facts 1 and 6): `--env-file` says `NODE_OPTIONS` in a file
  is applied; `loadEnvFile` says it has no effect (**not run**). The `uncaughtException` docs
  say a handler without an `exitCode` exits 0; the run agrees (fact 6): print both.
- **Redaction is a deny-list**: the section must say it **fails open** for a new field; the
  lab shows the miss (`redact-miss.mts`) instead of promising coverage.
- **The exit-code deviation** (2): a reader who knows `sysexits.h` may expect 70 and 78; 4.8.3
  says why the book keeps 1 and 2 and names the other convention.
- **The prototype's TS7053 workaround** (fact 8b) may not reproduce: the writer reports what
  the compiler said; the plan does not assume it.
- **`process.env` in tests**: a test that sets `process.env.X` leaks into later tests in the
  same process: tests pass plain objects to `loadConfig` and never touch `process.env`.
- **Lab B edits a file the book printed in full in a closed section** (4.7.11): drift between
  the 4.7.11 block and the repo file is the **intended** state; the 4.8.12 text says so and the
  check script compares 4.8 blocks only. If `check-book` compares 4.7.11 to the changed file,
  the writer stops and reports (do **not** edit 4.7.11 without the author).
- **The word budget** (5,970) holds only if 4.8.10 and 4.8.16 do not grow: 4.8.10 carries
  the handler matrix, warnings and the exit-code table; 4.8.16 carries six full solutions; the
  trim order above names what goes first. Review fixes in 4.4 to 4.7 added 500 to 1,000 words:
  the plan leaves 1,030 under the cap for them.
- **Logs and the law**: a log holds personal data (a tenant, an order ref); retention, access
  control and deletion on request are Part 08's and a lawyer's: the chapter says so in one
  sentence and does not advise.
