# Review — Chapter 5.8 Background Jobs, Scheduling & Queues

Reviewed 2026-12-31 on branch `claude/part-05` (HEAD fb558b1, "Section 5.8.16"). The work
ran in two halves because the container restarted in the middle: the first half on Node.js
26.14.0, the second on **26.15.1** (`source /opt/nvm/nvm.sh && nvm use 26`; the shell's default
is older). Every output that was re-run after the restart (the 17 examples, the claims
below, the exercises) came out the same on 26.15.1 as the saved 26.14.0 files, so no
difference comes from the Node change. Packages were the repository's own `node_modules`
(Nest 12.8.0, `@nestjs/schedule` 12.0.5, `@nestjs/event-emitter` 12.0.4, `bullmq` 6.9.11,
a throwaway `redis-server` 7.x started and stopped by pid). The reviewer edited no book,
example, acme-orders or course file; `git status --short` was empty after every probe. All
scratch work (a `git archive` of HEAD and of the Lab A commit f3f4ae4 with the dependency
folders linked) lives in the session scratchpad. Nothing was started with `pkill`; no
port stayed open.

**What was redone after the restart, and what is missing.** The scratch copies, the 17
example re-runs, the six lab/mutation claims and the exercise run were redone. **Not redone:**
the full Lab A mutation re-run and its survivor probe (its detail files were lost with the
container; its figures below are what the finished run printed before the restart, quoted
from memory of that output and marked "pre-restart"), Lab B's mutation and survivor
re-runs, the two lab demos, and the exercise mutation re-run. Those are the saved files'
numbers, checked for arithmetic only.

Verdict: **ready after fixes** (no blocker, 4 major, 15 minor, 7 nit; 26 findings). The
evidence base is good: **all 17 printed examples re-ran equal to their saved files**
(and the book blocks equal the saved files by `check-blocks`), the Lab A and Lab B claims
reproduce, the six starters fail and the six solutions pass, `npm test` is 669 then 246
with none failed or skipped, and every gate is green. What is open: **F-1, since Section
5.8.15 `node scripts/run-nest-example.mjs` fails for every Nest example of the whole book
(Chapters 5.3 to 5.8), because `examples/tsconfig.nest.build.json` does not exclude the new
`5.8/quiz.mts`; F-2, Lab A's headline mutation figure (29 of 246 survived) is an artefact of
the known flaky test: three runs gave 29, 30 and 31, and 31 is the true count; F-3, two
printed Lab A tests never open their gate when an assertion fails, so a failure hangs the
run for ever (reproduced), and 78 of Lab A's 246 mutants are "killed" by a hang that is not
proven to end; F-4, step 2 (intuition) is missing in seven of nine core sections and step 6
is thin in most, silently.**

Counts: blocker 0, major 4, minor 15, nit 7 (26 findings).

Word budget (state for the fix pass): `node scripts/word-count.mjs` gives **5,835** prose
words (rule: at or below 6,300 before review: met; cap 7,000; at or below 6,950 after the
fix pass): 1,165 free. Applying every text fix adds about 400 words (F-4 +150, F-6 +40,
F-7 +15, F-8 +25, F-9 +0, F-12 +30, F-13 +45, F-14 +50, F-16 +25, others about 0), ending
near 6,240. Section words / ceiling: 5.8.1 188/205, 5.8.2 339/389, 5.8.3 369/432, 5.8.4
331/367, 5.8.5 349/410, 5.8.6 380/410, 5.8.7 312/356, 5.8.8 373/432, 5.8.9 330/389, 5.8.10
264/313, 5.8.11 385/421, 5.8.12 367/400, 5.8.13 212/248, 5.8.14 128/140, 5.8.15 242/270,
5.8.16 1,266/1,450. The F-4 words (about 20 per core section) fit every ceiling except
5.8.4 (331 + 20 = 351 of 367: fits) and 5.8.7; none needs a ceiling change. All 16 files are
generated: text fixes go in `examples/5.8/templates/` and `examples/5.8/key-template.md`,
then `build-section.mjs` / `build-key.mjs` re-run (`--check`); a printed example is fixed in
its own file. Line numbers are of the generated book files.

## Checks run and results

1. **Gates** (sequential, on 26.14.0, re-checked by the coordinator on 26.15.1). `node
   scripts/check-book.mjs`: "774 files checked, no problems". `node scripts/check-refs.mjs`:
   "4752 reference(s), 0 broken, 172 forward". `examples/5.1` to `5.8/check-blocks.mjs`: 0
   problems each (5.8: "16 sections, 57 code blocks, 48 text blocks, 1136 text lines").
   `build-section.mjs --check` and `build-key.mjs --check`: equal for all 15 sections and the
   key. `npm run typecheck:examples`: three tsconfigs "ok". `cd acme-orders && npm run
   typecheck`: exit 0. `npm test`: **669 pass, then 246 pass, 0 fail, 0 skipped**. `cd site
   && npm test`: 14 pass. Tree clean after each. **No gate runs `run-nest-example.mjs`, which
   is why F-1 went unseen.**
2. **Examples re-run (twice on 26.14.0, once on 26.15.1), diffed byte for byte against the
   saved `-output.txt` with its `$` header line:** `inline-import`, `queued-import`,
   `queue-run`, `drain-check`, `drain-check` (broken variant), `job-context`,
   `scheduled-tasks`, `lease-run` (two real forked processes), `events`, `async-api`,
   `queue-bullmq-run` and `bullmq-nest` (throwaway Redis), `close-run`, `shutdown-order`,
   `clinic`, `clinic-nest`, `quiz`: **all equal**. The Nest ones needed the F-1 fix
   applied in the scratch copy only (one added entry in the `exclude`).
3. **Lab claims.** At the Lab A commit: replacing `#lib/retry.mts` by the relative path
   passes `tsc` (exit 0) and the build and fails 3 of 12 queue tests ("a retryable error is
   tried again...", "when every try fails...", "close ends the wait between two tries"), as
   5.8.11:23-35 prints; `>` to `>=` in the memory lock passes `tsc` and the build and fails
   exactly "memory: a lease expires at its exact millisecond..." (5 of 6 pass). At HEAD:
   renaming `onModuleDestroy` to `beforeApplicationShutdown` gives 5 `error TS`, build exit
   0, 2 of 4 shutdown tests fail, as 5.8.12 prints. **Hang** (F-3): in a scratch copy the
   default `concurrency: 2` changed to `3` makes the printed `jobs-module.test.mts` run to my
   60 s limit and end by `timeout` (exit 124), one test cancelled.
4. **Exercises.** `run-all.sh` (scratch build, `--noCheck`): six `FAIL: ex-...` for the
   starters, six `PASS: ...` for the solutions, `children left alive: 0`; the output equals
   `exercises-output.txt` apart from the Node version line. Arithmetic of the printed mutant
   block (saved, not re-run): 256 - 41 = 215; 202 + 6 + 7 = 215; per exercise 29+25+28+39+
   46+48 = 215 and 29+22+26+37+46+48 = 208 killed; the five survivor groups sum to 7
   (2+2+1+1+1); "208 of 215" is true. Strictness: the exercise tick check pins `TZ=Asia/Tokyo`
   so the 02:00 UTC test cannot pass by luck: good.
5. **Quiz and key.** The nine quiz lines equal `quiz.mts`'s output; each answer follows
   (2, 3, 1, true, failed, waiting, "the queue is closed", false, false). The ten interview
   notes quote only saved runs (`queue-run`, `queue-bullmq-run`, `job-context`,
   `lease-run`, `scheduled-tasks`, `events`, `async-api`, `close-run`, `shutdown-order`,
   `clinic`); none over-reaches. Cheat-sheet numbers match the saved reports (A 223/29 of
   246, B 246/13 of 159, exercises 7 of 215), but the first is F-2's.
6. **Mutation arithmetic (saved files).** Lab A 299 = 234 + 65; 53 skipped = 47 + 6; 130 +
   9 + 78 + 29 = 246; survivor groups 13+1+1+1+2+1+5+2+2+1 = 29 = 14 `tsc` + 9 shutdown +
   6 defaults, as 5.8.11 says. Lab B 185 = 124 + 61; 26 skipped; 123 + 23 + 13 = 159;
   survivors 8 + 2 + 1 + 2 = 13, and the hang proof lists 23 hung mutants, 20 ended by a
   test's own 30 s timeout and 3 (`imports.controller` `passthrough: false`, and
   `jobs.module` `2 => 1` and `2 => 3`) only by my kind of external limit.
7. **Word counts, lists, lines.** 5,835 / 7,000 (above). Lists and tables: no section over
   25% of its non-code lines except 5.8.15 at 32% (the nine numbered quiz items, which the
   anatomy requires: not a finding). Eight prose lines are over 90 columns (N-1).
8. **Version callouts** match `course/versions.md` (`@nestjs/schedule` 12.0.5 with `cron`
   4.4.0 exact, `@nestjs/event-emitter` 12.0.4, `bullmq` 6.9.11, Redis 5.0.0 minimum / 6.2.0
   recommended). Read in `node_modules`: `cron/dist/job.js` `fireOnTick` returns at once when
   `waitForCompletion` is set and a run is going (5.8.5:89 is true), `@nestjs/event-emitter`
   reads `options?.suppressErrors ?? true` (5.8.7 box true), `@Headers` is `(property?:
   string) => ParameterDecorator` (5.8.8 box true), `@nestjs/schedule` pins `"cron": "4.4.0"`.
9. **Chapter state and decisions.** The nine `examples/5.8/chapter-state/` files equal `git
   show` of their path at the commit before their lab (seven at f5a7c5b, two at f3f4ae4).
   `course/decisions.md` has D317 to D361 with no gap; the glossary has rows for every term
   the plan's "Terms" table lists. Obligations O1 to O7 are paid (retry 5.8.3; tenant in the
   job 5.8.4 and Lab A; outbox named 5.8.7; `placeMany` for the import 5.8.12).
10. **`npm audit`** (read-only; item 5 of the brief): see "Judgments", item 5.
11. **Processes and files.** After the last probe: no `node` or `redis-server` of mine alive,
    no `examples/dist` (removed), `git status --short` empty.

## Findings

### Blocker

None.

### Major

**F-1. `node scripts/run-nest-example.mjs` fails for every Nest example in the book since
Section 5.8.15.** Location: `examples/tsconfig.nest.build.json` (`exclude` list, last changed
at 5.8.14); `examples/5.8/quiz.mts` (added at 5.8.15, 8d6ae5a) imports
`../../acme-orders/src/index.mts`; the 5.8 files that do the same (`queue-*`, `drain-check`,
`tenant-cut`, `job-context`, `async-api`, `close-run`, `clinic`) are all excluded, `quiz.mts`
is not. Evidence: on a `git archive` of HEAD, `node scripts/run-nest-example.mjs
examples/5.7/unit-of-work-nest.mts` prints `TS2877` and `TS6059` ("file ... is not under
'rootDir'") and exits 1; adding `"5.8/quiz.mts"` to the `exclude` in the copy makes it, and
all 17 5.8 examples, run and equal their saved output. The failing build also leaves
`.mjs` files next to `acme-orders/src` (my first, unfixed run did; I deleted them) and
`examples/dist`. Why it matters: the commands printed in 5.8.2, 5.8.5, 5.8.7, 5.8.9, 5.8.10,
5.8.13 and in 5.3 to 5.7 do not run at HEAD, so "every example is runnable" is false for
the reader, and `typecheck:examples` and every `check-*` gate stay green. Fix: add
`"5.8/quiz.mts"` to the `exclude`; add a guard so it cannot recur (a gate line in the
chapter's close routine: run one small Nest example, or a check in `check-blocks.mjs` that
every `examples/5.8/*.mts` importing `acme-orders` is in the `exclude`). Re-run nothing
else: saved outputs are unchanged.

**F-2. Lab A's headline mutation figure is a flake artefact: three runs, three different
numbers, and the largest is the true one.** Location: 5.8.11 Step 6 ("29 of
246", "fourteen are `tsc` kills, nine ... six ..."), 5.8.16 cheat sheet ("A 29 of 246"),
D346, D361, `examples/5.8/lab-a-mutants-output.txt` (29) and `-output-run1.txt` (30). The
two saved reports differ in three verdicts (`g140`, `g141` in `order-stored.listener.mts:19`
and `:20`, `g220` `jobs.module.mts:46` `?.`), plus six detail lines that differ only in the
"failed once, passed again" note. My own full run (before the restart; detail file lost)
printed `run 246: killed by own 130, by another file 7, hung 78, survived 31`, and its
three differing verdicts were `g140`, `g141`, `g220` all **survived**. The reason is in the
mutants themselves: `g140` and `g141` delete a field declaration (`readonly queue`, `readonly
tenants`), which `tsc` rejects and which changes nothing at run time (the same 13x group
the report explains), so a "kill by another test file" for them can only be the known flaky
test of Section 5.6.11 (`tenant-settings.test.mts`, D347) failing twice in a row under four
shards. So the book's 29 hides two survivors that the book's own reasoning classifies: the
true figures are 31 survivors (15 `tsc` kills, 10 shutdown facts that Lab B kills, 6
defaults). The "failed once, passed again" rule was meant to stop exactly this. Fix: remove
the flake (decision D-1), re-run `probe-lab-a-mutants.sh` twice and the survivor probe,
expect 31, and update 5.8.11 Step 6, the key's cheat sheet, the glossary if it quotes it,
and D346/D361 (append a new D, never rewrite). If the flake is not fixed, the minimum is to
print 31 with the count of `tsc` field declarations and drop "even so, the second full run
has 30 survivors, three of them different".

**F-3. Two printed Lab A tests never open their gate when an assertion fails, so a failure
hangs the run; 78 of 246 Lab A mutants are counted as killed by a hang that is not shown to
end.** Location: `jobs-module.test.mts` as printed at 5.8.11:1508-1600, tests "the queue
options of the host are the queue's: one loop runs one job at a time" and "the default queue
runs two jobs at a time": both `assert.equal(started, N)` **before** `hold.open()`; the app
is closed in a `t.after` that `startJobs` registered, and `app.close()` waits for the held
job (`JobsCloser.onModuleDestroy` awaits `queue.close()`), so a failed assertion leaves
`close()` waiting for ever. Evidence: the scratch mutant `concurrency: 2` to `3` ran to my
60 s `timeout` (exit 124, one test cancelled; D352's `probe-lab-b-hang.sh` lists the same two
mutants, `jobs.module.mts` `2 => 1` and `2 => 3`, and `imports.controller` `passthrough:
false`, as the three that only an external limit ends). Lab B's tests already have the
cure (D351: `opens(t, ...gates)` registered before `startJobs`, imports.test.mts:35 and
jobs-shutdown.test.mts:25) and 5.8.12 teaches it; Lab A, written first, was not updated. The
hook has no `timeout` either, which is why a hung `t.after` is not stopped by the test's 30 s
limit. The Lab A report counts 78 hung mutants as kills ("A hang counts as a kill") and
unlike Lab B has **no hang proof**: of the 77 that ended by `timeout` (exit 124) at the 25 s
limit, nobody knows how many a test's own 30 s timeout would have ended. Fix (decision D-2):
register an `opens`-style hook before `startJobs` in both gate-holding tests of
`jobs-module.test.mts` (move `opens` to `jobs-helpers.mts` so both labs share it), give
`startJobs`'s cleanup hook a timeout, re-run the suite, the repeats and the Lab A mutants,
and add a Lab A hang proof like Lab B's; the three infinite hangs then become fast failures.
Update the 5.8.11 listing, the counts, and the sentence in 5.8.12 that says "Lab A's test
... is not edited here".

**F-4. Steps 2 and 6 of the nine are missing without a word in most core sections.** Location:
5.8.4 to 5.8.10 have no intuition (step 2: a mental model or analogy before the definition);
5.8.2 (the waiter's ticket) and 5.8.3 (the kitchen's cooks) have one. Step 6 ("what if we
change X", each with its output) is absent in 5.8.2, 5.8.3, 5.8.5, 5.8.9 and 5.8.10, and
present as a variation in 5.8.4, 5.8.6, 5.8.7, 5.8.8. Step 4 (smallest example, then a
realistic one) is a single example in 5.8.5, 5.8.7, 5.8.9. CLAUDE.md and style-guide
section 2 allow a step to be short, "but it may not be skipped silently; if a step does not
apply, say so in one sentence". The chapter reads as definitions plus runs. Why it matters:
the book must teach, not summarise; the same gap was a minor in 5.7 (F-15), here it is the
chapter's shape. Fix, one or two sentences each, in the templates: 5.8.4 (a courier who is
handed a parcel with the sender's address written on it, not told it from the road), 5.8.5
(an alarm clock that rings whether or not you finished the last task), 5.8.6 (one key to the
till, handed back or timed out), 5.8.7 (a shout across the room against a letter), 5.8.8 (a
cloakroom ticket), 5.8.9 (a post office against a pigeonhole), 5.8.10 (closing a shop:
finish the customer at the till, lock the door); and a one-line what-if with the existing
output where one exists (5.8.3: concurrency 1 against 3 from `queue-run`; 5.8.5: the
`timeZone` option; 5.8.10: `abort` instead of waiting, said in a sentence). About +150
words; all fit their ceilings.

### Minor

**F-5. Two cross-references send the reader to the wrong section for `AppError`.** 5.8.3:144
("`AppError` with `retryable: true`, Section 5.2.5") and 5.8.4:129 ("`AppError` is not
retryable (Section 5.2.5)"): 5.2.5 is "Validation middleware and typed requests" and does not
mention `AppError`; the class is Section 1.7.2 (and its cut copy 5.2.6:160). `check-refs`
only tests that a section exists. Fix: "Section 1.7.2" in both, and in the template and the
glossary row of `retryable error (queue sense)` if it says 5.2.5.

**F-6. 5.8.5 teaches `@Interval`, `@Timeout` and the error of a tick without a run, and
states two things it did not show.** Location: 5.8.5:15-19 (definitions), :89 (the `cron`
source "shows", no file named), :99-102 ("A queue with a repeat (Section 5.8.9) survives
restarts and runs on one worker"), :80-82 (without `timeZone` "the zone is the server's ...
(an inference, not run)"). The plan's P2 probe ran an `@Interval(100)` with 350 ms of work
(up to 4 alive at once), a throwing async handler that does not crash the process, an
`@Timeout` that fires once and `app.close()` stopping the ticks (`plan-probes/
02-schedule-output.txt`, real clock); the section kept none of them, and the plan's step 1
(the overlapping interval) became a cron. D357 and the key's "What we did not verify" say
so, 5.8.5 does not. Also the repeat claim is not shown anywhere (5.8.9 shows one scheduler
per key, not a restart or a single worker), and the zone claim **is** shown: the lab's test
"the schedule is 02:00 UTC every day, whatever the machine's zone" and the exercise's
`TZ=Asia/Tokyo` check. Fix (decision D-3): one sentence in 5.8.5 saying `@Interval` and
`@Timeout` are not run here and an unguarded interval overlaps like the plain cron (the
mechanism of the run, not a clock), pointing to Exercise `ex-tick`, whose check covers the
guard and says it does not fire the timer; name `cron/dist/job.js` `fireOnTick` as the source;
mark the repeat claim "(an inference, not run)"; point the zone sentence at the lab test.
Optional: keep the plan probe as a saved `interval-overlap.mts` run (+40 words).

**F-7. `bullmq-nest.mts` does not show that `app.close()` waits, although 5.8.9 says it
does.** Location: 5.8.9 `examples/5.8/bullmq-nest.mts` (printed) and its prose ("`app.close()`
resolved only after the running job finished"); the file pushes `app.close() resolved` after
`await closing`, which runs **after** `release()`, so the printed order would be the same if
close had not waited (the continuation of the processor and of `await closing` are queued
in that order). The claim is true: my probe copy that records `closing.then(() => ...)`
and `release()` printed `release()`, `job import finished`, `close settled`, so close
settled only after the release. Fix: in the example, record `release()` and
`closing.then(push "close settled")` as `close-run.mts` does with its `settled()` race
(it checks "pending" before the gate opens), re-run `probe-bullmq.sh`, re-save, and the
prose stays. +0 words.

**F-8. Three words are used before they are defined.** (a) "tick": 5.8.1:17 ("How is a tick
scheduled (5.8.5), and run once (5.8.6)?") and throughout 5.8.5/5.8.6; no section defines
it (the glossary has no row). (b) "gate": 5.8.5:23 ("Each task waits on a gate that the
program opens"), 5.8.10 and the quiz; the examples' comments explain `pause`/`go` in
5.8.2 but "gate" is never named as a promise the program resolves by hand. (c)
`waitForCompletion` appears in the 5.8.5 prose only as "one with `waitForCompletion: true`"
before its run; its meaning comes after. Fix: in 5.8.5, "A **tick** is one firing of a
scheduled task", "a **gate** is a promise the program resolves by hand", and the option
named in the definition sentence ("`@Cron` takes ... and `waitForCompletion`, which skips a
tick while the last is running"); 5.8.1 says "task" instead of "tick". Two glossary rows.
About +25 words.

**F-9. Two forward references name the wrong chapter.** 5.8.7:116 and the glossary row for
`outbox (named)`: "This book names it and builds none (Chapter 7.9)", but `course/outline.md`
puts "Outbox, Sagas & Event Sourcing" in Chapter 7.10 (7.9 is queues, logs and delivery
guarantees). 5.8.6 and the glossary row `fencing token (named)`: "named for Chapter 7.9", but
locking and concurrency control are Chapter 6.7 (and a Redis lock is 6.12). Fix: 7.10 for the
outbox (5.8.7, the glossary, key "Obligations paid" if it repeats it), 6.7 for the fencing
token; keep 7.9 for "at-least-once". Check `check-refs` "forward" notes still resolve.

**F-10. The broken `drain()` is shown as five unplaced lines.** 5.8.3 `// excerpt:
examples/5.8/broken/queue-two-counters.mts` lists `let running`, `running += 1`, `running -=
1` and two conditions separated by "(lines left out)"; nothing says where each goes, and the
file keeps `pending` too (it differs from `queue-cut.mts` in six places: the header, three
import paths, the `running` counter and the two conditions). A reader cannot rebuild the
variant that `drain-check.mts` runs. Fix: print the excerpt as the five changed places with
their enclosing line as a comment (`// in notifyIdle`, `// in run, before the handler`, `//
in run's finally`, `// in drain`), or print the whole 130-line file as 5.7 did for variants;
the first is +0 words.

**F-11. Clinic cases e and f are weaker than they look.** 5.8.13 (`clinic-nest.mts`, cases e
and f). (a) Case f says `emit` "showed nothing": that is because the program creates the app
with `logger: false`; 5.8.7's run shows the default path logs `receipt failed`. A reader
debugging with logging on sees the line. (b) The fix "`suppressErrors: false` with
`emitAsync`" contradicts the lesson of 5.8.7 (with `suppressErrors: false` and plain `emit`
the error is an unhandled rejection that ends the process), and the lab's listener does
neither: it enqueues and lets the logger report. Say the fix is: read the log, test with
`emitAsync`, and let the listener catch what it must handle. (c) The cases give symptom and
fix but not the cause line of the 5.7.13 shape (symptom, probe, cause, fix); a clause each.
Also `clinic-nest.mts` ends with a blank line inside the code block (N-5). About +20 words;
5.8.13 has 36 words of room.

**F-12. 5.8.10 says the running job finishes and does not say what `close()` does to a job
that is waiting out a backoff.** 5.8.10 (definition, `close-run.mts`) shows two states
(running finishes, waiting stays); the port comment in 5.8.2 and the Lab A test "close ends
the wait between two tries: the job fails with the closing reason" show a third: a job
between two tries is **failed** by `close()` (and then lost with the memory queue). It is the
more surprising case and it is the one at-least-once makes visible. Fix: one sentence in
5.8.10 and the matching clause in the key's note 9. About +30 words.

**F-13. Retention is unbounded in two places and the book names only one.** The memory queue
keeps every job's record (data and result) for ever (`records` is never pruned; `get` needs it)
and `ImportsService.claims` never expires; a tenant with a valid token can add unique keys
until memory is gone (up to 1,000 rows per import). 5.8.3 names the unbounded waiting list
(exercise 1), 5.8.8 names the per-process map, neither the retention or the missing expiry.
The plan listed `removeOnComplete`/`removeOnFail` for 5.8.9; the book dropped them and the
BullMQ run therefore never shows how a real queue bounds it. Fix: one sentence each in
5.8.3 step 9 and 5.8.8 step 9 (jobs and claims kept for the life of the process; a real store
expires them, BullMQ's `removeOnComplete` and `removeOnFail` options, recalled, verify at
docs.bullmq.io), +45 words; optional exercise is out of scope.

**F-14. Lab A's `#lib/retry.mts` import is right but unexplained, and Lab B uses a relative
import without saying why it is safe (brief item 4).** 5.8.11:17-35 says a relative path
"builds a second `AppError`" and the saved run shows it; `queue-cut.mts` (5.8.3) and every
example and exercise use the relative path, which is fine there (they run from source with no
`dist`). What is missing: (a) why `#lib/...` works: the compiled file keeps `import { retry }
from "#lib/retry.mts"` (checked in `api-nest/dist/.../memory-queue.mjs`) and Node resolves it
through `package.json` "imports" to the one `src/lib` copy, whereas `../../../src/lib/retry.mts`
is compiled into a second copy under `dist/src` with its own `./errors.mts`; (b) a pointer from
5.8.3 (a reader who copies `queue-cut.mts` into the lab breaks it); (c)
`import.processor.mts` (5.8.12) imports `supplierOrders` from
`../../../src/orders/import-orders.mts`, which compiles to `dist/src/orders/import-orders.mjs`:
harmless because that file itself imports `#lib/errors.mts` (single `AppError`), but
5.8.12 does not say so and a careful reader will ask. Fix: one sentence in each of 5.8.3
(after the code: "Lab A imports `retry` as `#lib/retry.mts`; Section 5.8.11 says why"),
5.8.11 (the mechanism) and 5.8.12 (why this relative import is safe). +50 words.

**F-15. 5.8.6's two-process run simulates the tick, and its clock advice does not match the
printed adapter.** The parent sends `"tick"` to both children, so "none: started 2" shows
what happens if both are ticked, not that two `@Cron` instances do tick (the header comment
says so; the prose "Every instance of the app starts its own tick" in 5.8.5:104 and 5.8.6:12
states it as shown). And "use the database's clock" (5.8.6) is advice the printed SQLite
adapter does not follow (it passes the JavaScript `now()` as `:now`). Fix: "the parent plays
the clock" into the prose, and "a shared database server's own `now()` would remove the
skew; this adapter reads each instance's clock". +20 words, 5.8.6 has 30.

**F-16. Files used by several sections are printed once, but are named by number only, and
5.8.3 calls an identical file a "cut copy".** (Brief item 1; see Judgments.) 5.8.8:28
("The queue is Section 5.8.3's, the tenant helper Section 5.8.4's"), 5.8.9, 5.8.13 and 5.8.15's
quiz header ("the queue and the lock of Chapter 5.8") give section numbers, not file names; the
examples import `./queue-cut.mts`, `./tenant-cut.mts`, `./job-lock.mts`. Also `queue-cut.mts`
is the Lab A file with only the imports and header changed (126 lines, the diff is eight
lines), and still imports the live `AppError` and `retry` from `acme-orders`; "cut copy" and
"as a cut copy of what Lab A puts" suggest a reduced file. Fix: name the file with its section
at each use ("`queue-cut.mts` (Section 5.8.3)"); in 5.8.3's lead-in say it is Lab A's queue
with two imports changed. +20 words.

**F-17. A quiz item gives its answer away and one sentence in 5.8.1 cannot be understood.**
5.8.15 quiz 4 ("Two `add` calls, one `jobId`: one job (5.8.3)?") states the answer the
program prints (`true`). Ask instead "Which `data` does the stored job hold after
`add(\"work\", 1, {jobId})` and `add(\"work\", 2, {jobId})`?" and change the program's line
and the key's answer to print `1`. Separately 5.8.1:21 ("two saved runs are quoted as two
numbers") has no antecedent in the chapter; say what it means or drop it (about -10 words).

**F-18. A plan item was dropped: reading the tenant before the first `await` in a listener.**
The plan's 5.8.4 and 5.8.7 teach it ("a listener reads `TenantContext.current()` before its
first `await`"); it survives only as a comment in `order-stored.listener.mts` (5.8.11:402).
The 5.8.7 run shows the tenant visible both before and after the first `await`, so the
section also does not show why the rule exists. Fix: one sentence in 5.8.7 (the lab reads it
first because an emitter's context is the emitter's, and a listener that is moved to a
queue loses it), or drop the lab comment's imperative tone. +20 words.

**F-19. `npm audit` reports one high-severity vulnerability (brief item 5); it is
pre-existing and test-only, but nothing in the book or the decisions records it.** See
Judgments item 5. Fix: none to the chapter; append one line to `course/decisions.md` that
the audit was read and what it found, and decide on `npm audit fix` (a lock-only change).

### Nit

**N-1.** Prose lines over 90 columns (5.7 N-1 reflowed these in 5.7): 5.8.1:17 (91), 5.8.2:5
(92), :101 (91), :102 (93), 5.8.3:5 (102), 5.8.4:126 (107), 5.8.5:89 (134), 5.8.13:172 (91).
Reflow in the templates.

**N-2.** 5.8.9: "Lines five to nine equal `queue-run.mts`'s output": the lines are four to
eight of the printed output (five to nine counting the `$` line); say "the five lines after
the restart".

**N-3.** Version boxes carry dates (5.8.5 "(npm registry, 2026-12-31)"; the key "Tried on
2026-12-31"); 5.7 N-4 removed the date from its box. The key's reading note may keep it.

**N-4.** `examples/5.8/events.mts` has two `import ... from "@nestjs/event-emitter"` lines (the
second only `OnEvent`); merge them (the file is printed, so regenerate and re-run).

**N-5.** `clinic-nest.mts` ends with a blank line inside the code block (before the closing
fence); strip it.

**N-6.** 5.8.9:`queue-bullmq.mts` comment and prose say "BullMQ refuses the `<tenant>:<key>`
style of Section 5.6.9": 5.6.9 shows a stored-key prefix `<tenant>:<ref>`, not a job id; say
"the `<tenant>:<ref>` key style of Section 5.6.9". 5.8.7: "wildcards are off unless
`forRoot({ wildcard: true })` (recalled)" can be read from the typings; keep "recalled" or
check and drop it.

**N-7.** 5.8.14's six exercise statements are one line each (as in 5.7.14, the precedent);
the statement of each rule is in the starter file only (for instance the error name
`QueueFullError`). If one line is added to a statement for the exercise whose name or shape
a reader must guess (`ex-cap`, `ex-replay`), it costs 10 words each against 12 free.

## Judgments on the delegated items

**1. 5.8.8 and 5.8.9 cross-reference `queue-cut.mts`, `tenant-cut.mts` and `job-queue.mts`
instead of reprinting them.** Not the 5.7 F-1 situation. F-1 was a file that **no** section
printed or named. Here every one is printed, in full, once, in the section that introduced it
(`job-queue.mts` and `order-cut.mts` in 5.8.2, `queue-cut.mts` in 5.8.3, `tenant-cut.mts` in
5.8.4, `job-lock.mts` in 5.8.6), with a `// file:` title, and a reader following the chapter in
order has them on disk. Reprinting 126 + 28 lines in 5.8.8 and 5.8.9 would add nothing and
repeat the plan's note 10 ("a lab section prints a file once"). **Recommendation: keep as
is; apply F-16** (name the file as well as the section at each use, in 5.8.8, 5.8.9, 5.8.13
and the quiz). Residual: the book is not standalone for the examples, which need the
repository's `acme-orders/src` for `AppError` and `retry` (D334); say so once in 5.8.3.

**2. The two flaky tests.** (a) `tenant-settings.test.mts` (5.6.11, D347): the cause is in the
test: it starts a 20 ms-deadline request and a 30 s one, sleeps a fixed 100 ms, then opens the
gate; if the server has not yet received the short request within about 80 ms (a loaded
machine), the handler finishes first and the answer is 200, not 503. My 40 sequential runs of
that file under eight busy loops on 4 CPUs all passed (0 of 40), so the flake needs the
full-suite parallel load D347 saw; I could not reproduce it alone. **Recommendation: fix it
(decision D-1); do not carry it.** It makes Lab A's mutation report non-deterministic (F-2)
and `npm test` can fail for a reader. Fix: await the short request's 503 **first**, then open
the gate, then read the long request's 200, and give the fetches an `AbortSignal.timeout(5_000)`
so a regression fails in seconds instead of after 30 s; same shape for the "public route"
test below it. Section 5.6.11's printed block is pinned by `closedAt` (D283/D262), so the live
file may change without editing 5.6; 5.8.11 Step 6's sentence about "a test of Section
5.6.11 that fails now and then" is then rewritten, and the Lab A mutants re-run (F-2).
(b) `jobs-module.test.mts` "the default queue runs two jobs at a time" (and the "one loop"
test beside it): reproduced, see F-3. **Recommendation: fix both** with the `opens` hook,
re-run, update 5.8.11 and 5.8.12. It is printed in 5.8.11, so the template changes.

**3. Plan probes not run (`@Interval` overlap, throwing tick, `@Timeout`) and 5.8.14
`ex-tick`.** The plan probe ran all three with a real clock (saved in
`plan-probes/02-schedule-output.txt`); the chapter's own examples ran none. `ex-tick` covers
what can be covered without a timer: the guard skips an overlap, resolves at once, sends an
error to `onError` and lets the next call run; `poll()` goes through the guard; the interval
is registered under its name; the cron has `waitForCompletion` and its next run is 02:00 UTC
under `TZ=Asia/Tokyo`; a report that throws does not stop the next tick. It does **not** fire
an `@Interval`, does not run an unguarded throw through Nest (D357 says so), and nothing
covers `@Timeout`. That is honest in the key and in the exercise, but 5.8.5 says nothing.
**Recommendation: do not add a clock to the chapter; add the F-6 sentence** (not run here, an
unguarded interval overlaps like the cron, see `ex-tick`), and keep the plan probe's saved
file as the cited evidence for the interval overlap and the throwing handler if the author
wants a number ("recalled from the plan probe, `02-schedule-output.txt`").

**4. `#lib/retry.mts` in Lab A against the relative path in `queue-cut.mts` and the
exercises.** Keep the deviation: it is required (reproduced: 3 of 12 queue tests fail with the
relative path, `tsc` and the build pass) and recorded (D343). Keep the relative paths in the
examples and exercises: they run from source, there is no `dist`. What is wrong is only that
the book never connects the two (F-14): add the mechanism sentence to 5.8.11, the pointer to
5.8.3, and the "why this one is safe" sentence for `import.processor.mts` to 5.8.12.

**5. The npm "high severity vulnerability" notice (read-only: `npm audit`, `npm audit
--omit=dev`, `npm ls ws`, `npm view`).** One finding, `ws` 8.0.0 to 8.23.3 (four advisories:
memory exhaustion via retained buffers GHSA-rx28-c24h-x234, uncaught TypeError on frames
GHSA-w7p6-25gg-jppr, unaborted decompression GHSA-8862-65x6-997w, event-loop blocking on
frames GHSA-25qv-j4h4-x525). Installed `ws@8.23.0`, reached only through
`@happy-dom/global-registrator@21.0.4` then `happy-dom@21.0.4` (`^8.21.0`), a **dev**
dependency of the root and of `acme-orders` (the DOM test environment). `npm audit
--omit=dev`: 0 vulnerabilities; `site/`: 0. It is **not from Chapter 5.8**: the same `ws@8.23.0`
is in the lock at 6cf994d (before the plan), none of the 5.8 packages (`@nestjs/schedule`,
`@nestjs/event-emitter`, `@nestjs/bullmq`, `bullmq`, `ioredis`) appears in the report, and the
advisories are newer than the lock. A fixed `ws` 8.23.4 exists and satisfies happy-dom's range,
so `npm audit fix` would change only the lock files of the root and `acme-orders`. Not
reachable in the book's code (no WebSocket in tests). **Recommendation:** no chapter change;
run `npm audit fix` in a separate housekeeping commit (both lock files), re-run the gates,
and record it in decisions (F-19); do not mix it into the review fix pass.

**6. The Lab A mutation reports differ by three mutants between runs.** Reported fully in
F-2: the differing three are survivors that a flaky test turns into "kills"; a third run
gave 31, not 29 or 30. The 208 other verdicts (130 by own tests, 78 hung) were identical in
every run. **Recommendation:** fix the flake (item 2a), then re-run twice and expect 31
(15 `tsc`, 10 shutdown, 6 defaults) and two identical reports; until then do not quote 29.

**7. Anything the printed code or prose states that the runs do not show.** Collected:
`bullmq-nest.mts`'s ordering (true, but the printed order proves nothing; F-7); "a queue with
a repeat survives restarts and runs on one worker" (F-6); "every instance starts its own
tick" shown by a parent that sends the tick (F-15); "use the database's clock" against the
printed adapter (F-15); "`close()` lets the running job finish" without the backoff case
(F-12); the 78 hung Lab A kills (F-3); the cron zone "(an inference, not run)" that the lab
does run (F-6); 5.8.2's "a handler failing after two saves leaves two saved" (general, not
run; the import test shows the unit that prevents it, say so or flag it); 5.8.8's replay
window after a refused `add` (documented in a code comment, not in the prose). Everything
marked "(an inference, not run)" in the text is marked correctly; none was found false.

## Needs author decision

- **D-1 (flake):** fix `tenant-settings.test.mts` in the live tree (recommended) or leave it
  and print 31 with a caveat. Recommendation: fix, re-run Lab A mutants twice.
- **D-2 (hanging tests):** add the `opens` hook to Lab A's gate-holding tests and a hook
  timeout, with a Lab A hang proof (recommended).
- **D-3 (5.8.5):** one sentence flagging the unrun scheduler features (recommended) against
  adding a clock-based run to the chapter.
- **D-4 (npm audit):** a separate `npm audit fix` housekeeping commit (recommended).

## Fix order for the fix pass

1. F-1 (one `exclude` entry and a guard), then run one Nest example.
2. D-1 and D-2 (code in `acme-orders/api-nest/test`, `jobs-helpers.mts`): re-run `npm test`,
   the repeats idle and loaded, `probe-lab-a-mutants.sh` twice, the survivor probe and a
   Lab A hang proof; update 5.8.11 Step 6, the key's cheat sheet, D346/D361 by a new D.
3. F-7 (example change, re-run `probe-bullmq.sh`), then the text fixes in templates:
   F-4, F-5, F-6, F-8 to F-18, and the nits.
4. Gates: `check-book`, `check-refs`, `typecheck:examples`, `npm run typecheck` and `npm
   test` in `acme-orders`, `build-section --check`, `build-key --check`, `check-blocks` for
   5.1 to 5.8, `site npm test`, `word-count` (at or below 6,950), and, new, one
   `run-nest-example.mjs` run.

## Resolutions

Fix pass 2026-12-31 on `claude/part-05` (Node.js 26.15.1, `source /opt/nvm/nvm.sh && nvm use
26`). All 26 findings are fixed (4 major, 15 minor, 7 nit), none declined; the four author
decisions were taken at the reviewer's recommendation (D362 to D369). Generated sections
were edited only in `examples/5.8/templates/` and `examples/5.8/key-template.md`, then
rebuilt (`--check` equal). Code changed in `acme-orders/api-nest/test` only
(`tenant-settings.test.mts`, `jobs-helpers.mts`, `jobs-module.test.mts`,
`imports.test.mts`, `jobs-shutdown.test.mts`; `src` is untouched), in `scripts/` and
`examples/tsconfig.nest.build.json`, and in six examples (`bullmq-nest.mts`, `events.mts`,
`clinic-nest.mts`, `quiz.mts`, `queue-cut.mts` with the broken variant, `job-lock.mts`: a
header or a printed line only). Re-run and re-saved: `probe-lab-a.sh` (in a scratch clone at
f3f4ae4 with the fixed tests: tests, demo and repeats came out equal, the two stat
outputs changed), `probe-lab-b.sh` (scratch clone, equal except the stat), both mutant
scripts twice (identical output, detail and `.tsv`), both survivor probes twice
(identical), both hang proofs, `probe-bullmq.sh`, `probe-clinic.sh`, `probe-quiz.sh`, and
the other example probes (equal). `test:nest` stays **246** (Lab A 223); `npm test` 669
then 246, none skipped; Lab A mutants **31 of 246 survived** (was 29), Lab B 13 of 159
(hung 23 to 21); chapter prose **6,423** (cap after the fix pass 6,950), key 1,320.

- **F-1** fixed (D362): `5.8/quiz.mts` is in the `exclude`; `typecheck-examples.mjs` now
  also runs `tsc -p examples/tsconfig.nest.build.json --noEmit`, so a missing entry fails
  `npm run typecheck:examples` (shown by removing the entry). `run-nest-example.mjs`
  ran on examples of 5.3 to 5.8.
- **F-2** fixed (D363, D364; decision D-1): the flake is gone (`tenant-settings.test.mts`
  awaits the `503` first and has abort signals; 5.6.11's printed copy is covered by a
  chapter-state file). Lab A's mutants re-run twice: 31 survivors (16 `tsc`, 9 shutdown,
  6 export and defaults), identical runs. 5.8.11 Step 6, the key's cheat sheet and the
  decision log say 31; the old sentence about "30 survivors, three of them different" is
  gone, and so is the "failed once" rule.
- **F-3** fixed (D363, D364; decision D-2): `opens` is in `jobs-helpers.mts`, both
  gate-holding tests of `jobs-module.test.mts` use it, the close hook has a 10 s
  timeout; the hang proof `probe-lab-a-hang.sh` is new and printed in 5.8.11 (25 end by
  themselves, 41 fail a test or reach its 30 s timeout first, 8 are loops that only the
  limit ends: all named in D364). The three infinite hangs of the review are now fast
  kills (`2 => 1`, `2 => 3`), except `passthrough: false` (one unsent response, cut at
  the 90 s limit while a third 30 s timeout runs; Lab B's proof, D365).
- **F-4** fixed (D366): intuition in 5.8.4 to 5.8.10, step 6 in 5.8.2, 5.8.3, 5.8.5,
  5.8.9 and 5.8.10; 5.8.4 to 5.8.10 are within their ceilings. Step 4 stays one example
  in 5.8.5, 5.8.7 and 5.8.9 (reasoned in D366).
- **F-5** fixed: `AppError` is Section 1.7.2 in 5.8.3 and 5.8.4 (the glossary row had no
  section reference).
- **F-6** fixed (D368; decision D-3): 5.8.5 names `@Interval`, `@Timeout` and a throwing
  tick as not run, points to `ex-tick` and to the plan-time probe, names
  `cron/dist/job.js` `fireOnTick`, marks the repeat claim and "every instance" as
  inferences, and points the zone sentence at the lab test and `ex-tick`. The optional
  saved `interval-overlap.mts` run was not added (no clock in the chapter).
- **F-7** fixed (D368): `bullmq-nest.mts` records the close's end in a `then`, checks it
  stays pending for 20 loop turns while the job is held, then prints `release()`; re-saved
  by `probe-bullmq.sh` (two runs identical); 5.8.9's sentence says "stayed pending ... and
  resolved only after it finished".
- **F-8** fixed (D367): "gate" is defined in 5.8.2, "tick" and `waitForCompletion` in
  5.8.5, 5.8.1 says "task"; glossary rows `gate` and `tick`.
- **F-9** fixed (D367): outbox is Chapter 7.10 (5.8.7, glossary, key), fencing token
  Chapter 6.7 (5.8.6, glossary, key).
- **F-10** fixed: 5.8.3 prints the five changed places of the broken `drain()` with their
  enclosing lines (`let running` and `pending`, `notifyIdle`, the start of `run`, its
  `finally`, `drain`) and says so; the header of the file is as `queue-cut.mts`'s.
- **F-11** fixed (D368): case f says the logger is off and gives the right fix (read the
  log, `emitAsync` in a test, catch in the listener); case e names its cause; the example's
  row says "the logger is off, so no line" (re-saved twice, identical); the trailing blank
  line is gone (N-5).
- **F-12** fixed: 5.8.10, the key's note 9 and the glossary row say that `close()` fails a
  job waiting out a backoff (Lab A's test).
- **F-13** fixed: 5.8.3 (records kept for the process; BullMQ's `removeOnComplete` and
  `removeOnFail`, recalled) and 5.8.8 (claims never expire).
- **F-14** fixed: 5.8.11 explains `#lib/retry.mts` (an `"imports"` entry the compiled file
  keeps; the relative path makes a second copy under `dist/src`), 5.8.3 points to it, 5.8.12
  says why the relative import in `import.processor.mts` is safe.
- **F-15** fixed: 5.8.6 says the parent plays the clock and that the run shows what two
  ticked instances do; "a database server's own `now()`" replaces "use the database's
  clock"; 5.8.5 and the key's note 4 follow.
- **F-16** fixed: each shared-file use names the file (5.8.8, 5.8.9, 5.8.13, the quiz
  header); `queue-cut.mts` says it is Lab A's queue with a new header and import paths;
  5.8.3 says the examples need the repository's `acme-orders/src`.
- **F-17** fixed: quiz item 4 asks for the stored `data` and prints `1` (the key says
  so, `quiz-output.txt` re-saved twice, identical); 5.8.1 loses the unclear sentence.
- **F-18** fixed: 5.8.7 says Lab A's listener reads the tenant first and puts it in the
  job, which has no box.
- **F-19** fixed: no chapter change; the audit is read and decided in a separate commit
  after "Chapter 5.8 complete" (see the commit and D370).
- **N-1** fixed: the prose lines over 90 columns are reflowed in the templates (and the
  paragraphs this pass added are wrapped; the builder reports none over 90).
- **N-2** fixed: "the five lines after the restart".
- **N-3** fixed: the 5.8.5 box has no date (the key's reading note keeps its date).
- **N-4** fixed: `events.mts` imports from `@nestjs/event-emitter` once; re-saved,
  unchanged output.
- **N-5** fixed (with F-11).
- **N-6** fixed: "`<tenant>:<ref>` key style"; `wildcard` is read from the typings and
  loses "recalled".
- **N-7** fixed: the `ex-cap` statement names `QueueFullError` and `maxWaiting`, the
  `ex-replay` statement names the stored count and the unchanged `202`.

Also changed, not a finding: `job-lock.mts`'s header no longer cites a decision number;
`probe-lab-b.sh` had the wrong `# file:` line; both mutant scripts lose the "failed
once" rule; `probe-lab-b.sh` states what its stat lists.

Gates, run last, in this order on Node 26.15.1: check-book (774 files, no problems),
check-refs (4,764 references, 0 broken, 173 forward), check-blocks 5.1 to 5.8 (0 problems
each), `build-section.mjs --check` and `build-key.mjs --check` (equal),
`npm run typecheck:examples` (four checks ok), `cd acme-orders && npm run typecheck`
(exit 0), `npm test` (669 then 246, none failed or skipped), `cd site && npm test` (14).
