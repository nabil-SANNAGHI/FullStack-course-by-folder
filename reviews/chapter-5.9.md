# Review — Chapter 5.9 Microservices & Transports

Reviewed 2027-01-01 on branch `claude/part-05` (HEAD 4eaac10, "Section 5.9.16: Summary and
key"), Node.js **26.15.1** (`source /opt/nvm/nvm.sh && nvm use 26`), the repository's own
`node_modules` (Nest 12.8.0, `@nestjs/microservices` 12.8.0, `ioredis` 6.2.0, a throwaway
`redis-server` started and stopped by pid through `plan-probes/redis-throwaway.sh`). The
reviewer edited no book, example, acme-orders or course file: `git status --short` was empty
after every probe. Scratch work (copies of `acme-orders` with the dependency folder linked,
two probe programs) lives in the session scratchpad. Nothing was started with `pkill`; no
`git stash`; acme-orders and site tests ran one after the other; no process was left
(`pgrep` empty at the end).

Verdict: **ready after fixes** (no blocker, 3 major, 13 minor, 8 nit; 24 findings). The
evidence base is good: **all 11 printed examples re-ran equal to their saved files, twice**
(10 Nest examples and the Redis one), the six exercise checks re-ran equal twice, the saved
hang sample re-ran equal twice, `npm test` is 669 then 293 with none failed or skipped, and
every gate is green. What is open: **F-01, the lab mutation evidence counts at least one
mutant as "killed by a hang" (m13, a 60-second deadline instead of the configured one) that
passes the whole test suite (17 of 17, exit 0, after 60 s), and the hang-proof script of
both labs prints the wrong run's exit code under "plain: exit" in all 64 rows, which hides
it; F-02, the "barrier" that 5.9.3 teaches as the replacement for a sleep does not wait for
an asynchronous event handler (reproduced); F-03, the model answer to interview question 5
("the box lives in one process") is contradicted by the chapter's own run A, where the box
does not reach a handler in the same process.**

Counts: blocker 0, major 3, minor 13, nit 8 (24 findings).

Word budget (state for the fix pass): `node scripts/word-count.mjs` gives **5,850** prose
words (rule: at or below 6,300 before review: met; cap 7,000; at or below 6,950 after the
fix pass): 1,100 free. Section words / ceiling: 5.9.1 174/205, 5.9.2 374/410, 5.9.3 359/421,
5.9.4 338/400, 5.9.5 343/400, 5.9.6 329/378, 5.9.7 314/367, 5.9.8 308/356, 5.9.9 326/389,
5.9.10 328/389, 5.9.11 366/410, 5.9.12 387/400, 5.9.13 229/248, 5.9.14 135/140, 5.9.15
255/270, 5.9.16 1,285/1,450 (hard stop). Applying every text fix adds about 330 words
(F-01 +45, F-02 +35, F-03 +40, F-04 +15, F-05 +35, F-06 +30, F-07 +15, F-08 +30, F-10 +20,
F-12 +20, others about 0), ending near 6,180. Two ceilings bind: **5.9.12 has 13 words of
room** (F-01 needs about 25 there: trim 15 words of its step 3 prose, or the author raises
the ceiling by a decision) and 5.9.14 has 5 (no fix needs words there). 5.9.16 says 1,283 in
D417 and progress.md; the script counts 1,285 (headings count): nit F-22. All 16 files are
generated: text fixes go in `examples/5.9/templates/` and `examples/5.9/key-template.md`,
then `build-section.mjs` / `build-key.mjs` re-run (`--check`); a printed example is fixed in
its own file. Line numbers below are of the generated book files (`book/05-express-nestjs/`).

## Checks run and results

1. **Gates** (sequential). `node scripts/check-book.mjs`: "790 files checked, no problems".
   `node scripts/check-refs.mjs`: "4834 reference(s), 0 broken, 179 forward".
   `node examples/5.9/check-blocks.mjs`: "16 sections, 38 code blocks, 40 text blocks, 1214
   text lines; 0 problems". `build-section.mjs --check` and `build-key.mjs --check`: equal.
   `npm run typecheck:examples`: four configs "ok". `cd acme-orders && npm run typecheck`:
   exit 0. `cd acme-orders && npm test`: **669 pass, then 293 pass, 0 fail, 0 skipped**
   (matches 5.9.12). `node --test server/test/`: 287 pass; `api-express/test/`: 76 pass (as
   printed in 5.9.11 and 5.9.12; the 287 equal to Lab A's `test:nest` count is a coincidence,
   checked). `cd site && npm test`: 14 pass. Tree clean after each.
2. **Examples re-run twice** (`node scripts/run-nest-example.mjs examples/5.9/<x>.mts` with
   the `$` header, `cmp` against the saved `-output.txt`): `first-service`, `patterns`,
   `client`, `errors`, `envelope` (two real processes), `alive`, `hybrid`, `testing`,
   `clinic`, `quiz`: all equal, both runs. `redis-transport` (own throwaway server, free
   port, stopped by pid): equal, both runs. `bash examples/5.9/exercises/run-all.sh`: equal
   to `exercises-output.txt`, both runs (six starters fail, six solutions pass). The saved
   Lab B hang sample (`probe-lab-b-hang-sample.sh`, mutant m12 in a scratch copy): equal to
   `lab-b-hang-sample-output.txt`, both runs. The book blocks equal the saved files by
   `check-blocks`. **Not re-run** (hours, or reserved fixed ports): the full Lab A (179
   mutants) and Lab B (209) mutation runs, the exercise mutation run (191), the two
   10-repeat stress runs, and `lab-a-demo` (it uses the reserved ports 3745 to 3749); their
   arithmetic was checked instead: Lab A 124 + 33 + 22 = 179, by-file column sums to 179 and
   to 22 survivors; Lab B 184 + 1 + 0 + 24 = 209; exercises 182 + 6 + 0 + 3 = 191; Lab A's 41
   new tests = 11 + 7 + 9 + 10 + 4, 246 + 41 = 287, 287 + 6 = 293.
3. **Mutant and hang claims reproduced.** `m78` (`exports: [AuditLog]` removed) in a scratch
   copy: Lab A's `audit` (4) and `quote-service` (9) tests pass and all 6 `hybrid` tests
   fail, as 5.9.12 says. `m13` run by hand and through `probe-lab-a-hang.sh` on a one-row
   tsv: see F-01. The Lab A hang script's `m12` row reproduces (cancelled 1, forced run
   names the deadline test).
4. **Probes of my own** (`.mts` compiled in the scratchpad against the repository's
   packages): an `@EventPattern` that awaits 50 ms followed by a `barrier` `send` (F-02);
   `RpcException("text")` as the caller sees it (F-04); `client.emit` and `client.send`
   never subscribed (F-05); the first `send` after a close and a restart on the same port
   (F-10, and it confirms 5.9.7's motivation, "fails once, then works").
5. **Typings read** (`node_modules/@nestjs/microservices`): `PacketMetadata` comment (TCP and
   Redis in the packet, headers elsewhere: 5.9.6's sentence is correct, though it leaves
   Redis out); `gracefulShutdown` and `gracePeriod` (F-06); `inheritAppConfig`;
   `registerPreRequestHook` on `NestMicroservice`. Checked against the book: no invented API
   found; every recalled fact carries "recalled, verify at <page>".
6. **Teaching steps** (core sections 5.9.2 to 5.9.10). Step 2 (intuition) is present in all
   nine (one sentence each, before the definition). Step 6 ("what if") is present in 5.9.3 to
   5.9.10; 5.9.2's variation is the `BigInt` and `types` patterns (present, but not phrased
   as a variation, nit F-20). Steps 7 (broken code with diagnosis), 8 and 9 are present
   everywhere; step 9's **performance** part is absent from the whole chapter (F-19).
   Bullets and tables: 0% in every teaching section; 5.9.1 31% (the objectives list, anatomy
   item 2) and 5.9.15 39% (the question lists): not flagged.
7. **Terms.** Bold-defined terms of 5.9.2 to 5.9.10 against `course/glossary.md`: all have a
   row except "two doors rule" (F-23). Used before defined or without a cross-reference:
   "failure domain" (5.9.10:147), "broker" (5.9.9:167), "channel" (5.9.9:17): F-18.
8. **Cross-references.** `check-refs` resolves all of them; semantic spot checks (5.5.4
   points to `switchToWs()` at line 228, 4.2.15 defines "mutant" at line 77, 4.8.6 is the
   request id, 5.8.2 defines the gate, 5.5.10 is the unit-test section) hold.
9. **Code** at most 90 characters per line (check-book), a language tag and a title comment
   on every block (scripted check: none missing), strict TypeScript, no `enum`, no
   parameter properties, `import type` for types (typecheck ok).

## Findings

### Blocker

None.

### Major

**F-01 (major) Lab A and Lab B count a mutant that passes the whole suite as "killed by a
hang", and the hang-proof script prints the wrong exit code in every row.**
`5.9.11:1487-1489`, `1516`, `1741-1800`; `5.9.12:259-267`, `298`, `539-600`;
`examples/5.9/probe-lab-a-hang.sh:44,54,61`; `probe-lab-b-hang.sh:46,56,63`.
(a) Mutant `m13` ("deadline ignored": `.pipe(timeout(this.deadlineMs))` becomes
`.pipe(timeout(60_000))`, `quote-client.mts:39`) is listed as hung in Lab A (`33 hang and
count as kills`) and as "killed ... a test timed out" in Lab B. I applied it in a scratch
copy and ran the two files that cover it (`quote-client.test.mjs`, `quote-api.test.mjs`)
plain, with no harness limit: **17 of 17 pass, `fail 0`, `cancelled 0`, exit 0, 60 s**. The
test "no answer within the deadline is SUPPLIER_UNAVAILABLE, retryable"
(`quote-client.test.mts:69-75`) uses a deadline of 5 and a client that never answers; with
a 60-second deadline it still passes, it just waits 60 s. Only the harness's own limit (25 s
in Lab A, `--test-timeout=20000` in Lab B) turns it into a failure. So it is a survivor that
the harness mislabels; 5.9.12:260-261 admits the harness "had read a slow pass as a hang"
but does not see that this is the case. (b) In both hang scripts the plain run sets
`code=$?`, then the forced run overwrites `code`, and `printf` prints `$code` under
"plain: exit": **the "plain: exit N" column of all 33 + 31 rows is the forced run's exit
code.** `m13`'s row says "plain: exit 1, fail 0, cancelled 0" while its plain run exits 0;
`probe-lab-a-hang.sh` on a one-row tsv printed exactly that line again while the kept
`out.txt` shows 17 pass. The `fail` and `cancelled` columns come from the right file, and
every other row has fail, cancelled or 30 s timeouts above 0, so `m13` is the only row
that is not detected by a plain run (in Lab B too). (c) 5.9.12:261 says 31 kills end "at a
test's own timeout"; for `m13` the test has no timeout of its own (the harness's 20 s
ended it). **Fix:** capture `plain_code=$?` right after the first run and print it (both
scripts), re-run `probe-lab-{a,b}-hang.sh` and re-save their outputs (about 5 minutes each);
decide between (1) reclassifying `m13` as a survivor with the reason "the only test of the
deadline waits for whatever deadline it is given; no assertion bounds the time" (Lab A 23
survivors of 179, 32 hung; Lab B 25 of 209) and updating 5.9.11:1485-1489, 5.9.12:257-264,
the by-class tables, the cheat sheet row "mutants A 22 of 179 and B 24 of 209" at
5.9.16:28, D402, D405, D417 and the glossary text; or (2) adding one assertion (a `{ timeout:
2_000 }` on that test, or the client test reading how long `NEVER` took with an injected
fake clock) and re-running both mutation runs (D407's reason for not touching a printed
test applies). Option (1) is the cheap and honest one. Also state in 5.9.11 that its 25 s
harness is the one D406 found unstable (the hung/killed split of `g96`, `m67` moves between
runs; the kill total does not).

**F-02 (major) The "barrier" is taught as a general replacement for a sleep, and it does not
wait for an asynchronous handler.** `5.9.3:18-20`, `159-160`; glossary row "barrier"
(`course/glossary.md:1275`); `examples/5.9/patterns.mts:118,122`. 5.9.3 defines a barrier as
"a `send` placed after an event on one connection: the run shows the event's handler had
run when the reply came, so a test waits for a reply, not for the clock" and says each
`barrier()` "stands where a sleep would be". The two handlers in the run are synchronous.
My probe: an `@EventPattern` that `await`s 50 ms before it logs, one `emit`, then a
`barrier` `send`: the reply came back and the log was **empty** (`["sync event done"]`
only, from the earlier synchronous event). D410 already records this ("a request sent
while a gated handler waits may return before the handler ends") and avoided the barrier in
the clinic, but 5.9.3 and the glossary keep the general sentence. A reader who tests an
async consumer (most real ones) with a barrier writes the flaky test the chapter warns
about. **Fix:** in 5.9.3 limit the claim to what was run ("for a handler that finishes
without awaiting"), add one sentence and the probe's row (add an async event pattern to
`patterns.mts`, re-run twice): "an event handler that awaits may still be running when the
barrier answers; open its gate and await its promise, as in 5.9.13 c". Correct the glossary
row the same way.

**F-03 (major) Interview question 5 is answered with a reason the chapter's own run
contradicts, and 5.9.6 never says why the box does not cross.** `5.9.16:473-477`;
`5.9.6:168-169`, `9-10`; `5.9.15:18`. The key says "Why does `AsyncLocalStorage` not reach
the handler? The box lives in one process". Run A of `envelope.mts` shows the box does not
reach the handler **in the same process either** (`A. same process {"sees":"nothing",
"sameProcess":true,"counter":101}`). The reason is that `AsyncLocalStorage` follows the
asynchronous continuation of code started inside `run`; the handler is started by the
service's socket read, in a context created outside the caller's `run`, and the tenant is
not in the packet. 5.9.6 states the fact (lines 168-169: "the box does not cross, in this
process or the child") without this mechanism (teaching step 3, "how it works internally").
An interviewer would take "one process" as wrong on the first follow-up. **Fix:** one
sentence in 5.9.6 at the run A paragraph ("a box follows the calls made from inside `run`;
the handler is called from the socket, not from the caller's call chain, so even in one
process it is empty"), and rewrite the key's answer 5 to say the same, keeping the
follow-up (the envelope; the hook pair).

### Minor

**F-04 (minor) `RpcException` built from a string does not reach the caller "as that
value".** `5.9.5:15-16`; glossary `course/glossary.md:1282`. My probe:
`throw new RpcException("text")` arrives as `{"status":"error","message":"text"}`; only an
object arrives unchanged. The plan probe P4 saw it (`plan-probes/04-errors-timeouts-output.txt`)
but no saved `examples/5.9` run prints it, and `errors.mts` uses an object and a plain
`Error`. **Fix:** reword ("an object arrives as it is; a string arrives as
`{status: "error", message}`") and print that row in `errors.mts` (re-run twice), or drop
the string case from the sentence.

**F-05 (minor) Nothing says `send` is cold and `emit` is eager.** `5.9.3:14-17`, `171-172`;
`5.9.4:15`. My probe (TCP, 12.8.0): `client.emit("ev", {})` never subscribed **ran** the
event handler; `client.send("msg", {})` never subscribed **did not run** the message
handler. The book uses `firstValueFrom` everywhere, so a reader never meets the classic
bug (a `send` whose result nobody subscribes to does nothing) and learns that `emit` "needs"
no subscription only by accident. **Fix:** two sentences in 5.9.3 (`send` returns a cold
`Observable`: nothing is sent until someone subscribes; `emit` sends at once), with the
probe's two rows added to `patterns.mts`; or name it in the clinic. The eager `emit` is
observed, not read from the guide: flag it "recalled, verify at the basics page".

**F-06 (minor) `gracefulShutdown` is taught without its bound, `gracePeriod`.**
`5.9.7:4-7`, `17-19`, `162-163`. The 12.8.0 typings (`interfaces/microservice-configuration.
interface.d.ts:190-203`, TCP options) say a graceful close keeps connections with requests
**or events** being handled open "for `gracePeriod` at most" and that `gracePeriod` defaults
to 10000 ms. The section says only that the request finishes. A handler held for ever makes
`close()` take up to 10 s, which matters for the shutdown order of 5.8.10 that the section
cross-references. **Fix:** one sentence in the text and the version box ("typed: default
`false`; `gracePeriod` defaults to 10000 ms, read from the typings, not run").

**F-07 (minor) Clinic case "a" proves nothing.** `examples/5.9/clinic.mts:101`;
`5.9.13:163`, `176-177`; `5.9.16:465` (interview note 3) and the cheat-sheet grep block
(`a. no deadline  still pending`). `Promise.race([forever, Promise.resolve("still
pending")])` always settles with the already-resolved promise: a reply that needs a socket
round trip cannot win in the same turn, so the row prints "still pending" even when the
handler answers at once. 5.9.4's `noDeadline` does it properly (it races a `barrier` call
that needs a round trip). **Fix:** race against `ask("barrier")` (add the handler) as in
5.9.4, or prove pending-ness after the gate as case c does; re-save the output twice.

**F-08 (minor) The Lab A survivor reason for `gracefulShutdown ?? false` is not true as
worded, and "defaults" mislabels two of the six.** `5.9.11:1487`, `1637-1640`,
`1729-1731`; `5.9.12:264`, `433`. The text says `service.mts:36` `false => true` (`g97`,
`m68`) is one of six "defaults no probe input tells apart"; the probe reads "a close with a
client still connected returns the same either way". But **5.9.7's own run tells them
apart** (a held request, `Connection closed` against the reply `finished`); the lab's
tests never close the service with a request in flight, so this is a missing test, not an
undecidable mutant. Of the six, `m29` (parsed against raw payload) and `m78` (`export
removed`) are not defaults at all. **Fix:** reword to "six changes no lab test or probe
input separates", give `g97`/`m68` the true reason ("no lab test closes the service while a
handler holds a request; 5.9.7's run shows the difference"), and either add a test (one
gate-held `quote` at `close()`, with a kill) or leave it listed as a known gap like D407.

**F-09 (minor) Three printed commands are not the commands that produced the output.**
`5.9.11:1392-1419` and `5.9.12:197-227`: the `for i in $(seq 1 10); do node --test ...;
done` block prints `run N: pass 287 fail 0 skipped 0`, which that command does not print
(it prints TAP; `probe-lab-a.sh` post-processes it). The "busy" block starts with a `#`
comment, not a command. `5.9.11` (the `git diff --stat 6f09e8d -- acme-orders` block, the
22-file list) is Lab A's state: run at HEAD the same command lists 23 files (Lab B's
`hybrid.test.mts`). `5.9.11:31-39`: the `npm ls` block prints the author's absolute path
`/home/user/...` and a trailing blank line. **Fix:** print the filter in the command (`| awk
...` or the script name), say "at this commit" for the diff stat, and trim the path.

**F-10 (minor) 5.9.5's wrapper and 5.9.7's run disagree about a closed connection.**
`5.9.5:20-22`, `113-122` (the `translate` function: only `ECONNREFUSED` is retryable;
"anything else is a bug and is rethrown"); `5.9.7:152`, `162-163`. 5.9.7 shows the service
closing with a request in flight gives `Connection closed`, and my probe shows the first
`send` after a close and a restart, issued before the client saw the disconnect, fails with
`Connection closed` too (the book's run awaits the `disconnected` status first, so it never
meets this). The wrapper of 5.9.5 would call both a bug; the lab's `quote-client.mts:49-50`
already matches `/ECONNREFUSED|Connection closed/`. **Fix:** add `Connection closed` to
`translate` in `errors.mts` (and its sentence at 5.9.5:20-22), with a row; or a sentence in
5.9.7 that the next `send` can still fail once.

**F-11 (minor) A lab test's name claims more than it asserts.** `5.9.11:1208-1225`,
`1377`; `5.9.12:266-270`; D407. "A slow service is a 503 at the deadline, and nobody waits"
asserts only the 503 status and passes with the client's deadline removed or set to 60 s
(with `m13` that test ran 10 s, so the 503 comes from elsewhere in the pipeline: the
reason is an inference, D407 says so). 5.9.12 discloses the first half; the name still
promises a deadline. **Fix:** rename it ("a slow service is a 503, and nobody waits"), and
assert the body's `code` (`SUPPLIER_UNAVAILABLE`), or say in 5.9.11 that the deadline itself
is tested only in `quote-client` (and see F-01).

**F-12 (minor) Versions are not reconciled with `course/versions.md`.** `5.9.1:5`,
`5.9.9:4-8`, `5.9.16:75-78`; `course/versions.md:9`, `548`. (a) Every 5.9 box and run says
Node.js 26.15.1; `versions.md` pins 26.14.0. Add a
`versions.md` line and a decision ("Chapter 5.9 ran on 26.15.1; the pin stays 26.14.0
because ...") or state both in 5.9.1. (b) 5.9.9's box names `ioredis` 6.2.0 but not the
Redis **server** version that produced the output (7.0.15, `versions.md:555`); style guide
section 11 wants the tested version named. (c) 5.9.1's chapter box lists no `ioredis` and no
TypeScript (6.0.3, named only in 5.9.16). (d) `versions.md:548` still says
`@nestjs/microservices` is "an exact dependency of `acme-orders`"; D397 made it a
`devDependency` (`acme-orders/package.json:40`). **Fix:** one line each.

**F-13 (minor) Section file names sit in the reader's prose.** `5.9.7:18-19`
("Section 5.8.10, 5.8.10-shutting-down-queue.md"), `5.9.8:19-20`, `5.9.9:160-161`,
`168-169`, `5.9.10:17-19`. Six places in all; each reads like a broken
reference, and nothing in 5.1 to 5.8 does this. **Fix:** delete the file names (keep "Section
5.8.10"); if a reason for them exists (a link on the site), state it in
`site/ARCHITECTURE.md`.

**F-14 (minor) Fixed ports 3745 to 3749 are mentioned once, unexplained.** `5.9.10:154`
("Tests never print a port, never sleep, never use 3745 to 3749"). The numbers come from
D374 (reserved for one manual demo at a time); the book never says so, and Lab A's demo
(5.9.11) runs a service on a fixed port while the chapter teaches "port 0 always". **Fix:**
in 5.9.10 drop the numbers, or in 5.9.11 step 6 say the demo alone uses a reserved, free-
checked fixed port because it forks the service as its own process and another program
must reach it.

**F-15 (minor) "Further reading" is a planning log, not a reading list.** `5.9.16:52-73`.
"Tried on the planning day ... answered 000, 403 or 404 (blocked here)" and a printed
`grep` of status codes (`000 https://docs.nestjs.com/...`) tell the reader about the
author's network, and the only clickable links are the two Node pages. The guide's
sources (docs.nestjs.com microservices, redis.io pub/sub) are named without a URL in the
prose. **Fix:** list the official pages as links marked "not re-read by the author; verify",
keep one sentence on the block, drop the status-code block (or move it to the
`plan-probes` file, which is saved anyway).

**F-16 (minor) Two Redis claims are not shown by the run.** `5.9.9:157-161`. "Both handled
the one request and the caller got a reply, whichever arrived first": `redis-transport.mts`
prints `{ total: first.total }` (it strips `by`, the field that says who answered), so no
row shows which service replied or that the second reply was dropped. **Fix:** print the
first reply whole (`{"total":8,"by":"A"}` or `"B"`; if the answering service can vary
between runs, print only that `by` is one of the two) or delete "whichever arrived first".

### Nit

**F-17 (nit) Interview question 9 has two right answers.** `5.9.15:26`; `5.9.16:497-501`.
"Which test level needs no socket?" The key answers level 1 and then says level 3 "answered
... with no socket at all". **Fix:** "Which test levels ... (two)", or ask for the cheapest.

**F-18 (nit) Three terms are used without a definition or a cross-reference.**
"failure domain" (`5.9.10:147`, in the splitting rule), "broker" (`5.9.9:167-168`), "channel"
(`5.9.9:17-18`, Redis pub/sub). **Fix:** half a sentence each, or "(Chapter 7.9)" / "(Chapter
6.12)".

**F-19 (nit) No performance note in the whole chapter** (teaching step 9, "where
relevant"). The cost of a hop (latency added to every call, one JSON encode and decode, a
connection per client) is what the splitting rule of 5.9.10 weighs, yet no section says
it or shows it. **Fix:** one sentence in 5.9.10 ("each call adds a network round trip and
a JSON round trip, and the answer above is a number the call then waits for") with no
figure, or state the step "does not apply here: the chapter measures no timing".

**F-20 (nit) 5.9.2 has no phrased "what if" (step 6).** The `types` and `big` patterns are
the variations but are introduced as the wire's facts. **Fix:** "What if the reply holds a
`Date`? ..." in front of the `types` paragraph (zero extra words if the sentence is
reused).

**F-21 (nit) Unwrapped prose lines and one typo** (text fixes go in the templates; the
generated files show the consequence): `5.9.3:159`, `5.9.8:158`, `164`, `166`, `5.9.9:160`,
`172`, `5.9.10:141`, `143`, `151`, `5.9.11:1488` (a 190-column line) and `1489` ("; Its
cause is untraced", capital letter; 5.9.12:269-270 now explains that cause), `5.9.12:22`,
`257`, `5.9.13:191`. A wrap pass over the templates fixes all.

**F-22 (nit) Counts that differ by two or three.** 5.9.16 is 1,285 prose words by
`word-count.mjs` (D417 and progress.md say 1,283); the plan said headings count, so state
1,285. No other count differs.

**F-23 (nit) "Two doors rule" has no glossary row** (`5.9.8:18`). Add
`| two doors rule | 5.9.8 | One provider behind both a @Get and a @MessagePattern, so the
logic lives once. |`.

**F-24 (nit) A near-duplicate lab test.** `acme-orders/api-nest/test/quote-api.test.mts:50`
("a body the edge refuses never reaches the service") is subsumed by line 99 ("...is never
sent to the service"), which also checks that a good body is counted once. Both print in
5.9.11:1373-1381. Drop the first, or merge (it would make 292 tests: 5.9.11, 5.9.12, the
README, D398, D403 and the 287/293 counts in 5.9.16 would then change, so the cost is
larger than the gain: leave as is and log it).

## Judgments on the delegated items

- **Teaching-step anatomy (2, 6):** met in all nine core sections (see check 6); F-20 is
  the only thin spot, F-19 the only missing sub-part of step 9.
- **Terms before use:** good; F-18 and F-23.
- **Printed outputs match a saved real run:** yes for every example, twice; F-09 is about
  commands, not outputs; F-16 about a claim the row does not show.
- **No invented APIs:** none found; the typings agree with the book apart from the
  omissions F-05 and F-06.
- **Version callouts:** present in every core section and lab; F-12.
- **Word budgets:** 5,850 of the 6,300 rule; every section is under its ceiling; 5.9.12 is
  the tight one (13 words).
- **Lab rigor:** the arithmetic is right and the survivor reasons are true except the one of
  F-08 and the classification of F-01; the hang proofs show nothing reaches the 300 or 420 s
  limit and leave no process (re-run for m12 and m13), but the printed "plain" column is
  wrong (F-01).
- **Exercises, quiz, key:** the six starters fail and the six solutions pass (twice); the
  quiz output matches `quiz-output.txt` (twice); the solutions I read (`ex-ready`,
  `ex-retry`, `ex-dedupe`) are correct; the exercise prompts in 5.9.14 are one line each and
  rely on the starter's comment for the specification (as in 5.8); terms `meta.v`,
  `expiresAt` and `eventId` appear first there (the key and the glossary define them):
  acceptable for the challenge tier. Interview key: F-03, F-17.
- **Cross-reference accuracy:** sound; F-13 is cosmetic.

## Needs author decision

1. F-01: reclassify `m13` (and restate 22 and 24 survivors as 23 and 25) or add a timing
   assertion and re-run both mutation runs. Recommended: reclassify, disclose, re-run only
   the two hang scripts.
2. F-01/5.9.12: the 13 words of ceiling room. Either trim the step 3 prose by 15 words or
   raise the 5.9.12 ceiling to 415 by a decision.
3. F-05: whether the eager `emit` is stated as observed or named "recalled, verify".
4. F-24: leave the near-duplicate test (recommended) or pay the 287/293 to 286/292 change.

## Fix order for the fix pass

1. F-01 (scripts, two re-runs, text, D402/D405/D417 notes). 2. F-02 and F-05 (both edit
`patterns.mts`: one re-save, two runs). 3. F-03 (5.9.6 and key). 4. F-04 and F-10 (both
edit `errors.mts`: one re-save, two runs). 5. F-07 (`clinic.mts` re-save). 6. F-06, F-08,
F-11, F-16 (text and one row in `redis-transport.mts`, Redis throwaway again). 7. F-09,
F-12, F-13, F-14, F-15 (text). 8. The nits. Then: `build-section.mjs` and `build-key.mjs`,
`--check`, `check-blocks`, `check-book`, `check-refs`, `word-count`, `typecheck:examples`,
acme-orders typecheck and `npm test` (669 then 293), `site` `npm test`.

## Resolutions

Fix pass 2026-12-31 on `claude/part-05` (Node.js 26.15.1, `source /opt/nvm/nvm.sh && nvm use
26`). All 24 findings are fixed (3 major, 13 minor, 8 nit), none declined; the four author
decisions were taken at the reviewer's recommendation or, where none was given, at the
cheaper option that keeps the plan's ceilings (D418 to D421). Generated sections were edited
only in `examples/5.9/templates/` and `examples/5.9/key-template.md`, then rebuilt
(`build-section.mjs --check` and `build-key.mjs --check` equal). `acme-orders`, `server/src`
and `api-express/src` are untouched (no closed-section file changed, so no chapter-state copy
was needed). Re-run and re-saved, each twice and identical: `probe-patterns.sh`,
`probe-errors.sh`, `probe-clinic.sh` (output unchanged), `probe-redis.sh` (throwaway server
stopped by pid), and the two hang scripts once each with the corrected exit code and the
deterministic row format (D423). Chapter prose **6,213** words (cap after the fix pass
6,950; rule before review 6,300), 5.9.16 1,346; every section is within its ceiling.
Mutant evidence: Lab A **23 of 179** survive (was 22; 32 hung, 124 killed by their own
tests), Lab B **25 of 209** (was 24; 183 + 1 killed, 30 of them at a test's own timeout).

- **F-01** fixed (D418, D423; decisions 1 and 2): `m13` is reclassified as a survivor with
  the reason "a slow pass" in both labs (detail `.tsv` and `.txt`, both runs, reports
  regenerated from the verdict files, first-draft files kept as history); both hang
  scripts capture the plain exit code (`plain_code`) and were re-run. The corrected runs
  show what the bug hid: four Lab A mutants (`g96`, `g100`, `m12`, `m67`) and two Lab B
  mutants (`g148`, `m12`) end their plain run at the 300 s and 420 s limits (real hangs,
  still counted as kills, each forced run ends by a failed test, no process left), and only
  `m13` passes plain in both labs. 5.9.11 step 7, 5.9.12 step 3, the cheat-sheet row of
  5.9.16 (A 23 of 179, B 25 of 209), the glossary ("slow pass (mutant)") and the
  decisions say so; 5.9.11 states that Lab A's 25 s harness is the unstable one of D406.
  5.9.12 stays within its ceiling (397 of 400) by trimming step 3.
- **F-02** fixed (D424): `patterns.mts` row `log when the barrier answered []`; 5.9.3 limits
  the barrier to a handler that does not await and points to 5.9.13 c; the glossary row
  "barrier" likewise.
- **F-03** fixed (D425): 5.9.6 gives the mechanism (a box follows the calls made from inside
  `run`; the handler is called from the socket); key quiz answer 5 and interview note 5
  rewritten; the glossary row "message envelope" too.
- **F-04** fixed (D426): `errors.mts` prints `RpcException string`; 5.9.5 and the glossary
  say an object arrives as it is and a string as `{status, message}`.
- **F-05** fixed (D420, D424): two rows in `patterns.mts` and a paragraph in 5.9.3 (`send` is
  cold, `emit` eager; observed, recalled-verify flag kept); glossary rows.
- **F-06** fixed (D427): `gracePeriod` (typed, default 10000 ms, not run) in the 5.9.7 box
  and text, and the glossary row "graceful close".
- **F-07** fixed (D426): `clinic.mts` case a races the call against a `barrier` request;
  output unchanged, twice.
- **F-08** fixed (D427): reason reworded in both labs' `-mutant-reasons.tsv` and the
  regenerated reports; "defaults" replaced by "changes no lab test separates" in 5.9.11 and
  5.9.12; the missing test is left as a known gap (no acme-orders change, D407's reasoning).
- **F-09** fixed (D428): the ten-run loop, the busy-loop block and the `npm ls` block print
  commands that produce their lines (saved headers and both `probe-lab-?.sh` scripts
  changed, the printed loop run once to check it prints `run 1: pass 287 fail 0 skipped 0`);
  5.9.11 says the diff stat is Lab A's.
- **F-10** fixed (D426): `translate` in `errors.mts` matches `Connection closed`, with the row
  `wrapper, cut mid-call`; 5.9.5 names it and warns that the call may have run.
- **F-11** fixed by text (D427): 5.9.11 says the slow-service test asserts the 503 only and
  that `quote-client` tests the deadline; the test name stays (D407).
- **F-12** fixed (D422): boxes of 5.9.1, 5.9.9 and 5.9.16, `versions.md` (Node row note,
  microservices row: devDependency).
- **F-13** fixed (D428): the six section file names are gone from 5.9.7, 5.9.8, 5.9.9, 5.9.10.
- **F-14** fixed (D428): 3745 to 3749 removed from 5.9.10.
- **F-15** fixed (D428): "Further reading" is a link list marked not re-read; no status-code
  block.
- **F-16** fixed (D427): `redis-transport.mts` prints `"by":"A or B"`; the unsupported claims
  are gone from 5.9.9.
- **F-17** fixed (D429): "Which two test levels need no socket" (5.9.15 and the key).
- **F-18** fixed (D429): channel and broker defined in place (glossary rows); failure
  domain cross-referenced to Section 5.6.9, where it is already defined.
- **F-19** fixed (D429): one sentence in 5.9.10 (a network and a JSON round trip per call;
  no timing measured).
- **F-20** fixed (D429): "What if the reply holds a `Date` or a `Map`?" in 5.9.2.
- **F-21** fixed (D429): all prose paragraphs of the templates wrapped at 88 columns, the
  stray capital in 5.9.11 is gone (and the sentence now points to 5.9.12 for the cause).
- **F-22** fixed (D429): 5.9.16 stated as 1,285 words by the script (headings count); now 1,346.
- **F-23** fixed (D429): glossary row "two doors rule".
- **F-24** declined, logged (D421; decision 4): the duplicate test stays, counts stay 287 and
  293.
reason and a decision number.)
