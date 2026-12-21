# Review — Chapter 4.7 HTTP, Networking & the Fetch API

Reviewed 2026-12-21 on branch `claude/part-04-nodejs` (HEAD 3e210c0), Node.js 26.14.0
(`node -v` printed `v26.14.0`), 4 CPUs, Linux x86_64, root. The reviewer edited no book,
example, acme-orders or course file; `git status` was clean after every probe. Scratch
scripts, two scratch copies of `acme-orders` (`src`, `server`, `web*` copied, both
`node_modules` symlinked; used for the saved mutant scripts, the new mutants and the
edge probes), a scratch copy of `examples/4.7` (exercise mutants, the two builders) and
the fetched docs lived in the session scratchpad. CPU burners were `timeout N node -e
'for(;;){}'`, eight of them on 4 CPUs, killed by pid and by the pid of their child
(`pgrep -af 'for\(;;\)'` found none left after each batch); no `pkill`, no bare `wait`.
Every port was 0 except the one the book itself opens: `lab-a-demo.sh` on 3661, run once
in the scratch copy after a `curl` free check (it kills its server by pid in a `trap`).
The docs were read as the full pages `nodejs.org/docs/latest-v26.x/api/{http,https,net,
dns,tls,globals,diagnostics_channel,async_context,cli,errors,stream}.json` (not a
summary) and walked with a script that prints each entry's `meta.added`, `meta.changes`
and `stability` beside its text. `registry.npmjs.org/undici` was read for the version
claim. Five scratch directories that killed mutant runs left in `/tmp` were removed.

Verdict: **ready after fixes.** The evidence base is strong: every one of the 59
deterministic `$` commands in the 16 sections re-ran to the printed text, idle and
under eight burners (59 of 59 identical both times, the labelled samples included);
35 of 38 fenced code blocks equal their files byte for byte (the other three are titled
excerpts that I found verbatim in their files); of 681 `text` lines all but 58 are lines
of saved files (32 command lines, the 17-line cheat sheet, 7 hand-composed lines in
4.7.6, 2 `grep` outputs with a file-name prefix); all 38 saved run/run1 pairs are
identical; every docs claim and `::: version` entry I could find matches the v26 pages
(with two imprecisions, F-16); `npm run typecheck`, `npm test` (400), `node --test
server/test/` (94), check-book, check-refs, `typecheck:examples` and the site tests
pass; the 19 new tests passed 10 of 10 idle and 10 of 10 loaded runs; all six starters
fail and all six solutions pass, idle and loaded; the saved mutant tables reproduce.
What is open: five major findings (a "30 s limit instead of a hung `npm test`" claim
that a run refutes; Lab A prints 5 of its 12 tests; three printed commands that cannot
run from either directory; mutant disclosure that omits 15 survivors; a "the timers are
checked each interval" statement that is false for `keepAliveTimeout`), thirteen minor,
one nit group. No finding blocks Chapter 4.8; F-5 should be fixed before 4.8
configures these timers.

Counts: blocker 0, major 5, minor 13, nit 1 (19 findings).

Word budget: `node scripts/word-count.mjs` gives 6,345 prose words for Chapter 4.7 (plan
5,900, Part plan 6,400, cap 7,000): **655 free**; the plan's own aim of "below 6,800
after review" leaves 455. Applying every fix below adds about 540 words (F-1 +40, F-2
+10, F-3 +20, F-4 +60, F-5 +15, F-6 +30, F-8 +20, F-9 +85, F-12 +25, F-13 +25, F-14 +20,
F-15 +10, F-16 +25, F-17 +120, F-19 +15), ending near 6,885: under the cap by 115 and 85
over the plan's aim. The three optional cuts at the end (about 140 words) bring it to
about 6,745. 4.7.16 is a generated file: every fix there is made in
`examples/4.7/key-template.md` and `node examples/4.7/build-key.mjs` re-run (F-11).

## Checks run and results

1. **Printed commands re-run.** A script took every `text` block of the 16 sections that
   starts with `$ `, split it into commands, ran each from the repository root exactly
   as printed (59 distinct commands: every example mode, the `for m in ...` loops, the
   `env -u NODE_OPTIONS` pair, `UV_THREADPOOL_SIZE=8`, `--no-async-context-frame`, the
   `quiz.mts` run, `drain-finding.mts`, `clinic.mts broken|fixed`, and every
   `grep -E` block of 4.7.13, 4.7.14 and 4.7.16) and compared stdout plus stderr with
   the printed lines after normalising `(node:PID)` and `127.0.0.1:PORT`. Idle: 59
   identical. Under eight burners: 59 identical (the `default-interval` mode waited its
   30 s both times; `fetch-connections` printed `2 / 1 / 10 / 3 / 3` again; `chunks`
   `17`; `upload-cap` `982839`; `backpressure` `60`; `dns-pool` positions `2, 2, 2` and
   `1, 1, 1`). Not in that script, run by hand: `lab-a-demo.sh` (output equals
   `lab-a-run-output.txt` apart from the `$` line, but see F-3), `lab-b-demo.mts` (equals
   `lab-b-demo-output.txt`, from the root and from `acme-orders`), the two mutant scripts
   (check 8), `npm test`, `npm run typecheck` and `node --test` (check 6). All 38
   `*-output-run1.txt` files equal their `*-output.txt`.
2. **Blocks against files** (script over every fenced block of 4.7.1 to 4.7.16): 38
   code blocks; 35 start with `// file: <path>` and equal that file byte for byte
   (including the six solutions, `quiz.mts` and `drain-finding.mts`); the three that
   do not are titled `// excerpt:` (two, 4.7.11: the test helper and the slow-head
   test) or `(excerpt)` (one, 4.7.13: the `clientError` listener); all three are
   contiguous in their files. `text` lines not found in any saved file: 32 command lines,
   the 17 cheat sheet lines (4.7.16 line 12, typed, F-19), 7 lines of the 4.7.6
   docs-against-run block (F-7) and 2 `grep` output lines that equal the real output
   after the `file:` prefix (F-10). No code or `text` line over 90 characters; one prose
   line is 96 (F-19). `// file:` titles exist on every `ts` block except the two
   `// excerpt:` ones.
3. **Generated files.** `node examples/4.7/build-key.mjs` run in a scratch copy
   reproduces 4.7.16 **byte for byte**, and `quiz/build-section.mjs` reproduces 4.7.15
   byte for byte (F-11 is about how a fix pass must edit them).
4. **Numbers and causal claims.** Compared by hand with the saved files: 17 `data`
   events and 65,536 (both runs); the `cap hit at 4000` and `5000` lines and
   `982,839` bytes left on disk (the plan's 982,844 did not recur; the book quotes the
   saved line); 60 writes, 0.1 MiB, 100.0 MiB, 100 MiB `arrayBuffers`; the abort order
   in `client-leaves-output.txt`; 408 with 0 and 1 handler calls; the keep-alive counts
   (1, 5, 5, 1; 8 queued, 2 in use; 2 connections, 2 free); `fetch` 2, 1, 10, 3, 3 with
   `closed 3` only after `cancel()`; redirects (`301/303` POST to GET, `307` stays,
   `manual` 301 `basic`, 21 requests for the loop, `Authorization` dropped across
   origins); `TimeoutError` without a cause; `lookup` positions; four TLS lines; the
   context table. All match. Each stated cause is backed by a saved run or labelled
   "fits"/"inference"/"not run" except the five in F-13 and the two in F-5 and F-6.
5. **Docs claims** (v26 pages, full text, `meta.added`/`changes`/`stability` walked).
   Matches: `keepAliveTimeout` **Default: 65000** on the `createServer` option and
   **Default: 5000 (5 seconds)** on `server.keepAliveTimeout` (the contradiction is in
   the docs, as printed); `keepAliveTimeoutBuffer` added v24.6.0 and v22.19.0, default
   1000, "helps reduce connection reset (ECONNRESET) errors"; `headersTimeout` "minimum
   between `server.requestTimeout` or 60000" (v19.4.0, v18.14.0); `requestTimeout`
   300000 (v18.0.0 "changed from no timeout to 300s"); the 408 sentence "without
   forwarding the request to the request listener" is in **both** the `headersTimeout`
   and the `requestTimeout` entries (the book quotes both); `message.signal` (the
   `IncomingMessage` property of type `AbortSignal`) added v26.1.0, changed v26.7.0
   "The signal is no longer aborted after the message completes normally." (exact);
   `message.aborted` and `'aborted'` Stability 0; `server.close()` "closes idle
   connections before returning" v19.0.0; `http.globalAgent` v19.0.0 "keep-alive and a 5
   second timeout"; `closeIdleConnections()` and `closeAllConnections()` added v18.2.0;
   `response.write` "sends the new data separately" (exact); duplicate-header rules
   (`host`, `user-agent` discarded; cookies joined with `; `); `http.Server` "Extends
   net.Server"; `ServerResponse` extends `OutgoingMessage`, which extends `Stream`;
   `clientError` "Listener of this event is responsible for closing/destroying the
   underlying socket"; `readable.iterator` added v16.3.0, stable v24.0.0 and v22.17.0,
   "the option to cancel the destruction of the stream if the `for await...of` loop is
   exited by `return`, `break`, or `throw`"; `fetch` added v17.5.0 and v16.15.0, "No
   longer experimental" v21.0.0, "based upon undici, an HTTP/1.1 client written from
   scratch", `process.versions.undici`, the `dispatcher` option; `AbortSignal.any`
   added v20.3.0 and v18.17.0 (on the globals page, no stability value, no changes);
   `dns.lookup` "a synchronous call to `getaddrinfo(3)` that runs on libuv's
   threadpool"; `resolve*` "do not use `getaddrinfo(3)` ... does not use libuv's
   threadpool"; `net` `address()` `null` before `'listening'` and after `close()`;
   `listen` without a host: `::` or `0.0.0.0`; `allowHalfOpen` default `false`; the HTTP
   `diagnostics_channel` channels sit under a Stability 1 heading and the seven names
   exist; `--no-async-context-frame` added v24.0.0 ("uses the prior implementation which
   relied on async_hooks ... retained for compatibility with Electron"); `--use-env-proxy`
   Stability 1.1 added v24.5.0 and v22.21.0; the X509 code `DEPTH_ZERO_SELF_SIGNED_CERT`
   and the Node codes `ERR_TLS_CERT_ALTNAME_INVALID`, `ERR_HTTP_HEADERS_SENT`,
   `ERR_HTTP_REQUEST_TIMEOUT`, `ERR_STREAM_PREMATURE_CLOSE` exist. The undici claim:
   `process.versions.undici` 8.12.4 is printed by `probe-versions.sh`; `registry.npmjs.org`
   `dist-tags.latest` is **8.14.1**, modified 2026-12-04, as versions.md and 4.7.16 say.
   Imprecise or unsaved: F-7, F-16. The docs also carry a sentence the book could use
   (F-5): `connectionsCheckingInterval` is "the interval ... to check for request and
   headers timeout in incomplete requests".
6. **Gates.** Root: `node scripts/check-book.mjs` 582 files, no problems; `node
   scripts/check-refs.mjs` 3,655 references, 0 broken, 175 forward (the 4.7 ones: Chapters
   4.8, 4.9, 4.10, 4.11, 5.1 and 8.5); `npm run typecheck:examples` ok (both tsconfigs);
   `site`: `npm test` 14 of 14. `acme-orders`: `npm run typecheck` exit 0; `npm test` 400
   pass / 0 fail / 0 cancelled (13.0 s); `node --test server/test/` 94 pass.
7. **Flakiness.** The 19 new tests (`body`, `http-server`, `api-client`) in one `node
   --test` call: 10 idle runs (0.49 to 0.59 s) and 10 runs under 8 burners (0.99 to 1.32
   s): 19 of 19 in all 20. No test reads a clock. `lab-b-demo.mts`: one output.
   Exercises: `run-all.sh` idle once and under load three times: the output equals
   `exercises-output.txt` every time; `run-all.sh solutions` under load equals
   `solutions-output.txt`; `repeat.sh` (60 runs) under load: 10 of 10 for each of the six
   checks. A failing run can still hang the *process* (F-1).
8. **Mutants.** Both saved scripts re-run unchanged in the scratch copy: the tables equal
   `lab-a-mutants-output.txt` and `lab-b-mutants-output.txt` **line for line** (only the
   `$` line and the `git status` tail differ, because the scratch copy is not a
   repository). Further mutants, each run against all 19 tests (22 for Lab A, 13 for Lab B;
   full list in F-4): Lab A 13 killed, **9 survive**; Lab B 5 killed, **8 survive** (two
   are the disclosed ones). Two mutants (export route renamed, `.pipe`) were "killed"
   only by the 30 s test limit and then hung the run until I cut it off (F-1); a third
   (the deadline times 1000) was cancelled by the limit and the run ended.
9. **Adversarial runs** (scratch `edge.mts`, port 0, nothing saved in the repository):
   `GET /orders/%E0%A4%A` is `400 BAD_URL` (correct); `GET //[` is **`500 INTERNAL`**
   (`new URL` throws a `TypeError`, F-14); `HEAD /health` is `405`; `OPTIONS *` is
   `404`; a `POST` of exactly 100 bytes at a limit of 100 is read whole (`400 BAD_JSON`
   for junk); `Content-Length: 101` is `413`; a client that sends 3 of 50 body bytes and
   drops leaves no unhandled rejection or uncaught exception and the server still
   answers; a client that sends 3 of 50 body bytes and then waits holds its socket (no
   lab test covers a slow body, only a slow head). Keep-alive: with `keepAliveTimeout:
   200`, `keepAliveTimeoutBuffer: 0` and the **default** 30,000 ms check interval an idle
   keep-alive socket was closed after 202 ms (204 ms with interval 50; 1,202 ms with the
   default buffer of 1,000): `keepAliveTimeout` does not wait for the interval (F-5).
   After `server.close()` called 20 ms into a 100 ms response, that response carried
   `Connection: keep-alive` and `Keep-Alive: timeout=5` and the socket closed 5,688 ms
   later, i.e. at `keepAliveTimeout` plus buffer (F-6).
10. **Exercise checks against mutants** (scratch copy of `examples/4.7`; the solution
    changed one thing at a time, `SOLUTION=1`): 19 mutants, 16 fail the check, **3
    survive**: `readBodyLimited` without the declared-length check, with `>=` in place of
    `>`, and `fetchJson` that reads the body only after it tests `res.ok` (F-15). All
    six starters fail (exit 1, the printed FAIL lines) and all six solutions pass.
11. **Glossary.** 14 rows with `4.7.x` sections, no duplicate term. Bold-defined terms
    without a row: `deadline` (4.7.8), "two error shapes" (4.7.8). The row `server
    timeouts` repeats the F-5 error. Terms used before a definition: F-12.
12. **Section anatomy.** List and table lines: 0% in 4.7.1 to 4.7.14 and 4.7.16, 24% of
    the non-code lines of 4.7.15 (the numbered quiz) and about 1.5% of the chapter; no
    table anywhere (the plan's "worth a retry?" table became a prose line, F-18). 4.7.15:
    10 interview questions with follow-ups and 9 quiz items; the quiz source prints
    nothing (no answers shown, unlike 4.6 F-1); the key answers all 9 quiz items and all
    10 follow-ups, with the six solutions in full. Steps 6 and 7 of the nine teaching
    steps are thin in every core section (F-18).

## Findings

### Major

**F-1. The tests' "a hung wait fails its test after 30 s instead of hanging `npm test`"
is false for the failure it was written for.** Location: `body.test.mts` line 7,
`http-server.test.mts` line 18, `api-client.test.mts` line 13 (the comment), 4.7.11 line
264 ("a 30 s limit per test"), 4.7.12 lines 432-434 and the two mutant tables
("cancelled 2" with a `✖ server/test/api-client.test.mts` line). Evidence (scratch
copy): mutating the export route to `exportLines().pipe(res)` makes "a client that
leaves destroys the export source" hang; `node --test server/test/http-server.test.mts`
printed `✖ a client that leaves destroys the export source (30001.77ms)` at 30 s but the
process did not end: `timeout -k 5 100` killed it at 100 s (`exit 124`, `pass 7`,
`cancelled 2`, the second being the file itself, `99959.79ms`); the same happened for
the "export route renamed" mutant in a 150 s run. The cause fits the code: the
`finally` that closes the server and the sockets sits after the hung `await`, so it
never runs, and the open server keeps the event loop alive. The line `✖
server/test/api-client.test.mts` in the book's own Lab B table is the same file-level
cancellation: the author's run was also cut off by the script's `timeout 150`, not
finished by itself. A regression in either lab would hang `npm test` (and a CI job)
rather than fail it. The Lab A saved mutant "connectionsCheckingInterval not passed"
ends because the 408 does arrive at 30 s, which is a late pass, not a hang. Fix: find a
form that does exit (for example register the cleanup with the test's `t.after()` or
`after()` hook, or `unref()` the server and sockets in the test helper; the reviewer did
not run these), re-run the two mutants above and one hang-type mutant of Lab B, save the
output, and change the comment to what is true. If no form works, reword the comment
and 4.7.11 line 264 to "the test is marked cancelled after 30 s, but the process may
not exit" and tell the reader to run `node --test --test-timeout=...` together with an
outer `timeout`. Words +40.

**F-2. Lab A prints 5 of its 12 tests.** Location: 4.7.11 lines 266-269 and 319-398.
Evidence: the section prints the four `body.test.mts` tests in full and, from
`http-server.test.mts`, only the imports plus `withServer` and the slow-head test; the
other seven tests (valid POST 201 with `location`, bad JSON and bad order, oversize
declared and chunked, 404/405/health, the NDJSON export, a client that leaves, ten
concurrent POSTs) are not in the book, yet the output block lists all twelve names and
the mutant table says "✖ ten concurrent POSTs each keep their own request id" and "✖ an
oversize body is 413 declared and chunked, and closes", tests the reader never saw. Lab
B prints its whole file. The brief says walkthrough text must not explain code the
reader cannot see and a guided lab must be reproducible from the page. Fix: print the
whole file (about 175 lines; code lines are not prose words), or print the six
mutant-killing tests and say where the other two are. The test file has no line over 90
characters. Words +10.

**F-3. Three printed commands cannot run from either directory.** Location: 4.7.11
lines 229 (`bash examples/4.7/lab-a-demo.sh`) and 437 (`bash
examples/4.7/probe-lab-a-mutants.sh`), 4.7.12 line 400 (`probe-lab-b-mutants.sh`), 4.7.16
line 673; also the `node --test server/test/...` blocks (4.7.11 lines 400, 427; 4.7.12
lines 278, 384) and `npm test` blocks, which need `acme-orders` as the working
directory without saying so, while `lab-b-demo.mts` says "from the repository root".
Evidence: the three scripts say in their headers "Run from acme-orders/" (they use
`server/src/...` and `server/bin/serve.mts`), but `examples/` is one level up. As
printed from the root, `bash examples/4.7/lab-a-demo.sh` dies with `Error: Cannot find
module '.../server/bin/serve.mts'`; from `acme-orders` the path `examples/4.7/...` does
not exist. It runs as `cd acme-orders && bash ../examples/4.7/lab-a-demo.sh`, which is
what I ran in the scratch copy (output equal to the saved file). The section brief says
every `text` command block must be runnable as printed. Fix: print the `cd acme-orders`
once at the start of Step 3 and use `../examples/4.7/...` in the three blocks (or move
the scripts' `cd` into the scripts, as `run-all.sh` does with `cd "$(dirname "$0")/..`);
say which directory each later block uses. Words +20.

**F-4. Mutant disclosure is incomplete: 15 further mutants survive and both sections
say which survive as if the list were complete.** Location: 4.7.11 lines 467-469, 4.7.12
lines 432-434, 4.7.16 interview note 7, glossary row `request id at the edge`. Evidence
(scratch copy, all 19 tests per mutant). **Lab A, survive:** the default `bodyLimit`
(`1_048_576` to `Infinity`); the `BAD_URL` branch removed (`URIError` falls to 500);
`/health` accepting any method (the 405 test does not try `POST /health`);
`content-type` dropped from every reply; the id pattern's length bound (`{1,64}` to
`{1,}`); `requestTimeout` and `keepAliveTimeout` options ignored (only `headersTimeout`
is noticed: it fails the slow-head test); `Connection: close` sent on every error, not
only `413`; and the declared-length check as `>=` (the unit test declares 11 at a limit
of 10, and the at-the-limit test declares nothing). **Lab A, killed (not disclosed, for
the record):** export route renamed and `.pipe` instead of `pipeline` (both hang, F-1),
`headersSent` branch of `fail` removed, `INVALID_ORDER` renamed, `x-request-id` not
echoed, `201` to `200`, `405` without `allow`, a missing ref answered `200`, an
unknown path answered `200`, `size >= limit`, `BAD_JSON` as `422`, and `Connection:
close` never sent. **Lab B, survive:** `>= 500` as `> 500` (a plain `500` is untested,
only `503`); the caller-abort check removed from the body-read `catch`; `content-type`
dropped; `method: "POST"` as `"PUT"` (the stub never looks at the method); the `signal`
not passed to `retry` (no test aborts during a back-off wait); `maxDelayMs` 1,000 to
1,000,000; and the two disclosed ones. **Lab B, killed:** one deadline for the client's
whole life, `> 400`, `attempts` default 2, `x-request-id` sent as `"undefined"`, the
deadline times 1000 (the last one only by the 30 s limit, F-1). The method and
`BAD_URL` survivors are real behaviours of the server the labs teach; the default
`bodyLimit` is the number Chapter 4.8's configuration will move. Fix: add to the
Survivors paragraphs "Also surviving: ..." with the list above (+60 words), and, if the
author wants tests rather than a list, three one-line tests would kill the most useful
survivors: `POST /health` is 405; a body of exactly `limit` bytes declared in a header
is accepted; `GET /orders/%E0%A4%A` is 400 (then re-save both mutant outputs, and the
counts become 403 and 97). Words +60 for the list alone.

**F-5. "The timers are checked each `connectionsCheckingInterval`" is false for
`keepAliveTimeout`.** Location: 4.7.16 interview note 4 (line 606: "they are checked
each `connectionsCheckingInterval` (30000 ms)", after naming `keepAliveTimeout`), the
glossary row `server timeouts` ("The timers fire only when the interval checks"), 4.7.6
lines 6-9 ("those four settings", with the interval listed beside the three
timers), 4.7.11 line 187 ("expiry is checked only every `connectionsCheckingInterval`").
Evidence: the docs describe the option as the interval "to check for request and
headers timeout in incomplete requests"; the only runs in the book that depend on it
are `headersTimeout: 100` (4.7.6) and the lab's slow head. My run (scratch): a server
with `keepAliveTimeout: 200`, `keepAliveTimeoutBuffer: 0` and the default interval
closed an idle keep-alive socket after 202 ms; with `connectionsCheckingInterval: 50`
after 204 ms; with the default buffer of 1,000 after 1,202 ms. So the check interval
governs the two request timers (a `requestTimeout` alone was not run), and an idle
keep-alive socket is closed by its own timer. The answer-key sentence is the one a
candidate would repeat in an interview, and Chapter 4.8 will configure these values.
Fix: in note 4 write "`headersTimeout` and `requestTimeout` are checked each
`connectionsCheckingInterval` (30000 ms); an idle connection is closed by
`keepAliveTimeout` alone (run in review, not saved: save it as a fifth mode of
`timeouts.mts`)"; change the glossary row to "the two request timers"; in 4.7.6 say
"three timers and the interval that checks two of them" and quote the docs sentence;
in 4.7.11 "a slow head is expired only every...". Words +15.

### Minor

**F-6. Exercise 6's cause is stated as fact in three places and as "not run" in a
fourth.** Location: `ex-drain/drain.mts` lines 6-7 (the starter hint "a connection whose
response ended after `close()` is idle only now"), `solutions/ex-drain/drain.mts` lines
3-4, 4.7.16 exercise 6 ("because a connection whose response ends after `close()`
becomes idle only then") and line 542 ("The cause is not run"). Evidence: only the
effect is saved (`drain-finding-output.txt`: `open 1` 300 ms after the response ended,
`open 0` after a second sweep). The cause can be shown cheaply: in the review a
response that ends after `close()` still carried `Connection: keep-alive` and
`Keep-Alive: timeout=5`, and the socket closed 5,688 ms later (`keepAliveTimeout` 5,000
plus the 1,000 buffer, 20 ms into a 100 ms response; check 9). That also reconciles the
two statements that look contradictory: 4.7.7 says `closeIdleConnections()` "changed
nothing" because `close()` already closed the idle connection, and 4.7.16 says a sweep
every 50 ms is needed; both are true because `close()` and the first sweep see only the
connections idle at that moment. The docs' `closeIdleConnections()` example comment
("Server will close once remaining active connections are terminated") says nothing
about a keep-alive connection that goes idle later. Fix: add a second mode to
`drain-finding.mts` that prints the raw response head and the time to close (two runs,
saved), change the three "because" sentences to what it shows, and add one sentence to
4.7.7 pointing at exercise 6 (4.7.16 says the same). Chapter 4.11 will build on this.
Words +30.

**F-7. No docs evidence is saved for Chapter 4.7, and the one hand-composed block
mixes docs lines with run lines.** Location: 4.7.6 lines 136-145 (7 lines in no saved
file), every `::: version` box (4.7.1, 4.7.4 to 4.7.8, 4.7.12, 4.7.16), the 4.7.12
sentence "`AbortSignal.any` is on the v26 globals docs page". Evidence: `examples/4.7/`
has `probe-versions.sh`, which prints runtime facts only; Chapter 4.6 had
`probe-stability.sh` (4.6 F-19) that walks the docs. I walked the live v26 pages (check
5) and every claim matches, including the two printed contradictions (the `createServer`
option says "Default: 65000" and `server.keepAliveTimeout` says "Default: 5000 (5
seconds)"; the 408 sentence is in both timeout entries) and `AbortSignal.any` (added
v20.3.0 and v18.17.0, on `globals.json`), but a reader cannot re-run that from the
repository. Fix: a `probe-docs.sh` (curl, then the 15-line walker used in review) that
prints `meta` and the quoted sentences for the entries the boxes cite, saved twice, and
build the 4.7.6 block from it plus the two saved run lines. Words 0.

**F-8. "Not run" in 4.7.8 against what the chapter runs, and a code comment that states an
unrun behaviour.** Location: 4.7.8 lines 107-108 ("A timeout during the body read and
`AbortSignal.any` were not run"), 4.7.5 (`client-leaves.mts` uses `AbortSignal.any`
around a real `fetch`), 4.7.12 line 66 (the comment "a deadline during the body rejects
here") and line 11 ("the tests below run it"). Evidence: `AbortSignal.any` ran in 4.7.5, in `ex-fetch`, in the Lab B
tests and in the first Lab B mutant; the progress log says a timeout during the body
read was "not run" for 4.7.8, though the plan's fact 7 records it as run in scratch
(`res.text()` rejected with the same `TimeoutError`). Fix: change 4.7.8 to "`AbortSignal.any`
runs in Section 4.7.12; a timeout during the body read was not run", or save the 8-line
case (a server that sends headers and stalls) as a third `fetch-basics.mts` line and
drop the "not run"; make the 4.7.12 comment say "a deadline during the body is meant to
reject here (not run)" if it stays unsaved. Words +20.

**F-9. The clinic is thin: 138 prose words against 220, three of the four planned cases,
and two of the three have no broken code.** Location: 4.7.13 in full. Evidence: the plan
lists four cases, each with broken code, symptom, diagnosis from a real run and a fix:
(a) the `clientError` listener, (b) the loop that ignores `write()`, (c) the unread
`fetch` body, (d) **`headersTimeout: 100` in a test that waits 30 s** (the check
interval; fix `connectionsCheckingInterval`), plus an optional fifth (the `end` listener
that reads `none`). The book has (a), (b), (c). Cases 2 and 3 show a symptom and a `grep`
of a saved file but no broken code, so the reader sees a number and not the line to
blame. The omitted case (d) is the one that actually bit the lab author (plan fact 5; the
Lab A mutant "cancelled 1") and every line of it is already saved. **It should be
added** (about 60 words, no new run): broken code `createServer({ headersTimeout: 100 },
...)` or the lab's `timeouts` object without `checkIntervalMs`; symptom: the 408 comes
after 30 s or the test is cancelled at 30 s; diagnosis: `grep 'after more than'
examples/4.7/timeouts-default-interval-output.txt` prints `true` and
`timeouts-defaults-output.txt` prints `connectionsCheckingInterval 30000`, with the docs
sentence of F-5; fix: `connectionsCheckingInterval: 20`. Add the two broken lines for
cases 2 and 3 (the `for` loop without the `if (!ok)` branch of `backpressure.mts`, and
`await fetch(url)` with no `text()`), about 25 words, and optionally the fifth case from
`context-http-output.txt` (`end none`, `end (bound) A1`) if words allow. Words +85.

**F-10. Hand-pasted `grep` blocks, and one output that is not what its command prints.**
Location: 4.7.13 lines 35-48 (two blocks), 4.7.14 line 15, 4.7.12 lines 383-395. Evidence:
the 4.6.13 practice (and the plan, "generated `$ grep`/`head` excerpts") generates such
blocks from the saved files; 4.7.16's blocks are generated by `build-key.mjs`, but the
four in 4.7.13 and 4.7.14 are typed. I re-ran them: they are correct. The 4.7.13
`backpressure-*-output.txt` block prints two lines with a `file:` prefix that the
builder's single-file format cannot produce. 4.7.12's `$ for i in $(seq 1 10); do node
--test ...; done` prints `ℹ pass 7 (run 1)` ... lines that the loop does not print (the
real output is ten full TAP reports; the saved file is a filtered version), which breaks
"runnable as printed". Fix: build the 4.7.13 and 4.7.14 blocks with the same builder (a
`@@evidence@@` section in a small template), and print the filter in the 4.7.12 command
(`... | grep -E '^ℹ pass'`). Words 0.

**F-11. 4.7.15 and 4.7.16 are build artifacts; nothing tells the next editor.**
Location: `book/04-nodejs/4.7.15-interview-quiz.md`, `4.7.16-summary-answer-key.md`,
CLAUDE.md file map, GUIDE.md, decisions item 18. Evidence: both files are overwritten by
`quiz/build-section.mjs` and `build-key.mjs` from `quiz/section-template.md` and
`key-template.md` (rebuilt byte for byte in review); the book files carry no "generated"
marker, check-book does not compare them, and a hand edit would be lost at the next
build. Every fix for this chapter in those two files must be made in the template and the
builder re-run. Fix: add a one-line "Generated by ..." comment line at the top of each
template and a sentence in decisions.md and the CLAUDE.md file map; optionally a
`scripts/check-book.mjs` rule that fails when a generated section differs from its
rebuild. Words 0.

**F-12. Terms used before they are defined or pointed to.** Location: `ECONNRESET` (4.7.6
line 16 in the box, lines 160 and 168; 4.7.7 line 6; defined by the glossary at 4.7.9),
`UND_ERR_SOCKET` (4.7.7 line 236, defined at 4.7.9), "keep-alive" (4.7.4's output
`... 200 ok 500 keep-alive`; 4.7.5; 4.7.6 line 11 `Keep-Alive: timeout=N`, defined at
4.7.7, which line 12 of 4.7.6 points to), "TCP" (4.7.2 lines 3 and 7: never defined or
pointed to; 4.1.5 uses it), "Slowloris" (4.7.6 line 253, a name with no sentence),
"`Content-Length`"/"chunked" (first output at 4.7.3, defined in its prose: fine),
"smuggling" (4.7.4, pointed to Part 08: fine). Fix: "(a connection reset by the other
side; Section 4.7.9)" at the first use in 4.7.6 and "(Section 4.7.9)" at `UND_ERR_SOCKET`;
"TCP, the byte-stream protocol the operating system provides (Section 4.1.5)" at 4.7.2
line 3; "(a slow-client attack: it opens many connections and sends each very slowly)" in
4.7.6. Words +25.

**F-13. Five causes stated as fact without a saved run or a label.** Location: 4.7.4
lines 107-108 ("the unread body would otherwise be parsed as the next request on that
connection"; the plan said to give the reason in one sentence, and the lab comment in
4.7.11 repeats it); 4.7.4 line 119 ("`res` keeps its own socket"); 4.7.10 line 114 ("`data`
had drained the stream"); 4.7.9 lines 189-190 ("so both clients went through
`lookup`": the message names `getaddrinfo`, which supports it but is not a run); 4.7.7
line 6 (the `ECONNRESET` race: labelled "not run": fine). Fix: "(an inference, not
run)" after the first four, as 4.7.5 does for the 3.75 MiB. Words +25.

**F-14. Lab A turns a malformed request target into a 500, and no lab test covers a slow
body.** Location: `http-server.mts` `route` (the `new URL(req.url ?? "/", ...)` line) and
`fail`, 4.7.11 Step 2 and Step 4. Evidence (check 9): `GET //[ HTTP/1.1` gives `500
INTERNAL` (`new URL` throws a `TypeError`; `fail` maps only `HttpError` and `URIError`),
a client mistake reported as a server fault; `HEAD /health` is `405` (4.7.3 says `HEAD`
is "not run": fine); a client that sends part of a body and stops is held until
`requestTimeout`, a case the book runs for `node:http` in 4.7.6 but the lab test does not
(the slow-head test only). Nothing crashes. Fix: either catch the `TypeError` from the
`URL` constructor next to the `URIError` (one line plus one test) or add one sentence to
the Trade-off line ("a request target `new URL` rejects answers 500; Chapter 4.8's
mapping owns it"); add "a slow body is not tested here (Section 4.7.6 ran it)". Words
+20.

**F-15. Three exercise checks accept an answer that skips the point of the exercise.**
Location: `ex-body/check-body.mjs`, `ex-fetch/check-fetch.mjs`. Evidence (check 10):
removing the declared-length check from the solution passes (the count catches the
4,000-byte body anyway), and so does `>=` for it; so the exercise's first requirement,
"decide from the declared length before reading", is not tested, while Lab A's body test
tests it with a read counter ("zero reads"); and a `fetchJson` that tests `res.ok`
before it reads the body passes, although the answer key says the body is always read
(4.7.7). Fix: give `ex-body`'s oversize case a source that counts reads, as `fake()` in
`body.test.mts` does, and assert zero reads for the declared case; give `ex-fetch`'s
check a server that counts `'connection'` events over two sequential 404s with a large
body and assert one. Words +10.

**F-16. Two version-box imprecisions and four missing callouts.** Location: 4.7.1 box
line 6 and the 4.7.16 cheat sheet "Stable fetch v21.0.0": the docs say `fetch` was "No
longer experimental" in v21.0.0 (4.7.8 quotes that correctly) and give the entry no
stability value; "stable since" is the box's wording, not the docs'. 4.7.8's box says "no
longer experimental" and the 4.7.1 box says "stable". Missing `::: version` boxes for
version-sensitive facts that the text states: the HTTP `diagnostics_channel` channels
are Stability 1 (4.7.10, prose only; the docs put the whole HTTP group under Stability
1); `--no-async-context-frame` added v24.0.0 (4.7.10; the glossary has the version, the
section does not); `closeIdleConnections()` and `closeAllConnections()` added v18.2.0
(4.7.7); `AbortSignal.any` added v20.3.0 and v18.17.0 (4.7.12, owned by 1.7.5; one
clause). Fix: align 4.7.1 and 4.7.16 on "no longer experimental since v21.0.0 (the docs
give no stability value)"; add one box line each to 4.7.7, 4.7.10 and 4.7.12. Words +25.

**F-17. The interview notes are short for senior-level answers.** Location: 4.7.16
"Interview notes" 1 to 10. Evidence: the prose of the ten notes is 72, 78, 57, 63, 58,
59, 68, 53, 47 and 68 words (about 620 in all) before each note's evidence block, which
doubles its size but is quotation, not answer. Notes 3 (backpressure), 5 (`ECONNRESET`),
8 (`dns`) and 9 (losing the id) are the thinnest: note 3 never says why `highWaterMark`
is a threshold and not a cap; note 5 gives a rule ("keep the client's idle time below
the server's `keepAliveTimeout`") that is not run and a docs sentence about
`keepAliveTimeoutBuffer` (in the 4.7.6 box) that it does not use; note 8 does not say
what to do when the pool is the bottleneck (raise `UV_THREADPOOL_SIZE` or use
`resolve`, and the trade-off); note 9 says what lost the id but not how to find it ("print
`getContext()` in the listener": 4.7.10 has it). No note gives the weaker answer or a
trade-off. The plan raised the key from 850 to about 1,500 so that it would not be
thin, and it is 1,533 prose words; the room went to the quiz, the solutions and the
evidence. Fix: about 30 to 40 words each for notes 3, 5, 8, 9 and 10 from sentences that
the chapter already holds (edit `key-template.md`, F-11). Words +120.

**F-18. Steps 6 and 7 of the nine teaching steps are thin in every core section, and the
planned error-code table is gone.** Location: 4.7.2 to 4.7.10 ("What if?" and
"Mistakes" lines). Evidence: style guide section 2: step 6 "variations, each with its
real output", step 7 "common mistakes, with a debugging walkthrough: broken code,
symptoms, diagnosis, fix". In the core sections the "What if?" paragraphs mostly list what
was not run (4.7.2, 4.7.3, 4.7.4, 4.7.5, 4.7.6, 4.7.7) and the one-sentence "Mistakes:"
lines hold no walkthrough; the variations that have a run (4.7.4's
`destroyOnReturn: false`, 4.7.7's four agents, 4.7.10's flag) are part of the main text.
The clinic carries the three walkthroughs (F-9). The plan's 4.7.9 error-code table with a
"worth a retry?" column (docs lines plus the author's judgement) is a prose paragraph
("Retries (my judgement, not a docs claim)") and the chapter has no table, though the
codes are a comparison. The plan allows a step to get one sentence when it does not
apply, so this is a judgement for the author: if no fix is made, record it in
decisions.md as the plan's choice. Fix (optional): make the 4.7.9 retry paragraph a
five-row table (code, meaning, retry?), about the same word count. Words 0 to +10.

### Nit

**F-19. Smaller points.** (a) 4.7.3 line 154 is a prose line of 96 characters
(check-book tests code lines only); 8 scripts have lines over 90 characters
(`build-key.mjs` 1, `probe-backpressure.sh` 1, `probe-clinic.sh` 1, `probe-drain.sh` 1,
`probe-fetch.sh` 1, `probe-http-server.sh` 1, `probe-lab-a.sh` 3, `probe-lab-b.sh` 1); no
other file in the chapter has one. (b) 4.7.6 line 254 and 4.7.7 line 250 write "Part 8",
every other mention "Part 08". (c) 4.7.1 line 19 says "What must you do around `fetch`
(4.7.7 to 4.7.9)": `fetch` is 4.7.8. (d) 4.7.16 line 128 (answer 8) says "a listener runs
in its emitter's context", the wording 4.6 F-12 asked to retire; 4.7.10 says the right
thing ("the context of the code that calls `emit`"): copy that. (e) The glossary lacks
rows for the bold-defined `deadline` and "two error shapes" (4.7.8). (f) 4.7.5 line 207 ends "re-fetch
the history above": say "re-read the version box above". (g) 4.7.9 "A certificate check
is the only evidence of who answered" is an absolute; "is the evidence the client has".
(h) 4.7.16's cheat sheet lines are typed, not generated (17 lines; they are the one text
block of the chapter that no saved file backs, as in 4.6). (i) `GUIDE.md` and
`acme-orders/README.md` mention neither `dev:server` nor the HTTP server (the same gap as
4.2 to 4.6). (j) 4.7.8 line 194 points to "Chapter 8.5" (SSRF, exists in the outline); the
plan listed only Part 08. (k) 4.7.12's demo imports the lab files by relative path from
`examples/` (decisions item 16 records it; examples/tsconfig covers it). Words +15.

## Consequences for Chapter 4.8 (Configuration, logging and error strategy)

1. **Baselines.** `npm test` 400, `node --test server/test/` 94 (403 and 97 if F-4's
   three tests are added); `server/src/http/{body,http-server,api-client}.mts` and
   `bin/serve.mts` are new; the lab edits no file of 4.1 to 4.6. Port 3661 is the only
   port the chapter opens (`lab-a-demo.sh`, `serve.mts` default); 4.8 should take the next
   block (3671 onward) and free-check with `curl`.
2. **Replace, do not copy:** `fail` in `http-server.mts` (the one `.catch`, "Chapter 4.8
   replaces it") maps `HttpError` and `URIError` and sends 500 for the rest with nothing
   logged; the 500 for `GET //[` (F-14) and the `ECONNRESET` a handler sees from a
   dropped client belong in the mapping. `HttpError` and `AppError` (`code`,
   `retryable`) are two error families; 4.8 decides how they meet (Lab B already turns a
   `>= 500` reply into an `AppError`).
3. **Configuration.** The knobs that become config: `bodyLimit` (default 1,048,576, F-4:
   no test sees the default), the three timeouts and `checkIntervalMs`, the port, the
   store directory (`serve.mts` takes `--dir` and `--port` through `parseArgs`). The
   docs contradict themselves on the `keepAliveTimeout` default (65000 and 5000; the run
   says 5000): a config default must be checked by a run, not by one docs page; and F-5:
   the check interval does not govern `keepAliveTimeout`.
4. **Logging and the request id.** The id is accepted only if it matches `^[\w.-]{1,64}$`
   (F-4: the length bound is untested); `x-tenant-id` is read the same way and not
   asserted. 4.7.10 shows `req.on("end")` and `req.on("close")` read `none`, and the
   `connection` listener too; a logger that reads the context in those listeners
   needs `bindContext` or an `await`. `serve.mts` prints `stored <ref> for request <id>` with
   `console.log`, the line a structured logger replaces. `fetch` fires none of the
   `http.client.*` channels, so client-side logging cannot hang off them.
5. **Process-level handling.** `serve.mts` has no signal handling (4.11) and no
   `uncaughtException` or `unhandledRejection` handler; the route's `.catch(fail)` is the
   only guard. A hung test leaves the process alive (F-1), the same shape as a server
   with no shutdown path: 4.8's error strategy should say what a failed request does to
   the process.
6. **Not run, inherited:** proxy variables, HTTP/2, WebSocket, `431` and
   `maxHeaderSize`, `ETIMEDOUT` on connect, `dns.resolve` against a resolver, the
   `keepAliveTimeout` reset race, a `requestTimeout` alone with the default interval,
   Windows and macOS, undici 8.14.1, Node.js 26.15.1.
7. **Generated sections.** If 4.8 adds a section that quotes 4.7.15 or 4.7.16, quote the
   template (F-11).

## Cuts (optional; none is needed for the 7,000 cap)

The fixes end near 6,885 words, 85 over the plan's aim of 6,800 and 115 under the cap, so
these are to restore the aim. (1) 4.7.1 lines 12-15, the "Questions, each run later: ..."
paragraph repeats the section titles of the chapter and the objectives sentence: it can
lose its last two sentences (about 45 words). (2) The opening paragraph of 4.7.16 (lines
3-9, about 95 words) restates the 17-row cheat sheet that follows it; keep the last
sentence ("Chapter 4.8 turns ...") and cut the rest (about 75 words). (3) 4.7.2's "What
if?" paragraph says three things "are in the docs; not run" (about 20 words). Total
about 140.

## Needs author decision

1. **F-1, the fix.** The `t.after()`/`unref` forms were not run by the reviewer; the
   author chooses a form that exits (and re-saves the mutant outputs) or rewords the
   claim. Recommendation: try `t.after()` for the server and sockets, because the
   rewording leaves a CI job able to hang.
2. **F-2, all of `http-server.test.mts` or the six tests.** Recommendation: the whole
   file; the 175 lines are code, not prose words.
3. **F-4, a list or three tests** (403 and 97 afterwards, which touches the counts in
   4.7.11, 4.7.12, 4.7.16, progress.md and five saved files). Recommendation: the list
   now, `POST /health` and the declared-at-the-limit tests as two further tests (the
   `BAD_URL` one with F-14).
4. **F-14, a one-line code change (`TypeError` to 400) or a sentence.** Recommendation:
   the code change with its test, since 4.8's mapping will start from this function.
5. **F-9, add the fourth clinic case (and the fifth if words allow).** Recommendation:
   yes to the fourth, no to the fifth.
6. **F-18, the retry table.** Recommendation: make it a table (five rows), as the plan
   intended.
7. **F-11, a "generated" rule in check-book.** Recommendation: a comment line in each
   template and one sentence in decisions.md; no new check yet.

## Resolution (2026-12-21)

All 19 findings were worked: 19 fixed, none rejected, none deferred. The six
needs-author decisions were taken as recommended (F-1 `t.after()`, F-2 whole file, F-4 list
plus tests, F-14 code change, F-9 fourth case, F-18 table, F-11 comment plus one decision
sentence). Final counts: `npm test` 403, `node --test server/test/` 97 (Lab A alone 396
and 90, measured by setting Lab B's test file aside); prose 6,956 words (cap 7,000).

| Finding | Status | Where | What changed |
| --- | --- | --- | --- |
| F-1 | fixed | `server/test/*.test.mts`, 4.7.11, 4.7.12, mutant outputs | Cleanup in `t.after()`; the hang-type mutants (`.pipe`, no interval, export renamed, deadline removed, deadline x1000) end by the 30 s limit and the run exits; comments fixed; outputs re-saved twice. |
| F-2 | fixed | 4.7.11 | Both test files printed whole. |
| F-3 | fixed | 4.7.11, 4.7.12 | Each section says which directory each command runs from; scripts `cd` themselves. |
| F-4 | fixed | tests, 4.7.11, 4.7.12, 4.7.16, progress.md | Survivor lists (8 of 20, 8 of 16); tests for `POST /health`, at-the-limit and `BAD_URL`; counts 403 and 97 everywhere. |
| F-5 | fixed | 4.7.6, 4.7.11, 4.7.16 note 4, glossary | The interval checks the two request timers; `idle-keep-alive` run saved. |
| F-6 | fixed | 4.7.7, 4.7.16 exercise 6 | The cause is backed by the `head` run of `drain-finding.mts` and the docs text. |
| F-7 | fixed | `probe-docs.sh`, 4.7.6, version boxes | Docs evidence saved twice; the docs-vs-run block is generated. |
| F-8 | fixed | 4.7.8, `api-client.mts` comment | "Not run" statements corrected. |
| F-9 | fixed | 4.7.13 | Fourth case; broken code for cases 2 and 3; `grep` blocks generated. |
| F-10 | fixed | 4.7.6, 4.7.13, 4.7.14, 4.7.16 | `grep` blocks generated from saved files by `build-key.mjs`. |
| F-11 | fixed | builders, templates, decisions.md | Hidden `[//]: #` line (an HTML comment fails the site's raw-HTML test); no new check. |
| F-12 | fixed | 4.7.2, 4.7.6, 4.7.7, 4.7.9 | `TCP`, `ECONNRESET`, `UND_ERR_SOCKET`, Slowloris defined or pointed to. |
| F-13 | fixed | 4.7.4, 4.7.9, 4.7.10 | Causes labelled as inferences. |
| F-14 | fixed | `http-server.mts`, test, 4.7.11 | `BAD_URL` 400 with a test. |
| F-15 | fixed | exercise checks, `probe-mutants.sh`, 4.7.14 | Three checks strengthened; the four mutants die. |
| F-16 | fixed | 4.7.1, 4.7.7, 4.7.10, 4.7.12 | Version wording and boxes. |
| F-17 | fixed | 4.7.16 | Interview notes 3, 5, 8, 9, 10 expanded. |
| F-18 | fixed | 4.7.9 | Five-row retry table. |
| F-19 | fixed (a to g, i, j); no change (h, k) | various, GUIDE.md, README | Long lines wrapped, "Part 08", `dev:server` documented, glossary rows `deadline`, `two error shapes`, `t.after()`; (h) typed cheat sheet kept as in 4.6; (k) recorded in decisions. |
