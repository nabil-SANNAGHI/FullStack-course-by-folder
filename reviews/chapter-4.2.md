# Review — Chapter 4.2 Blocking Code, the Thread Pool & Worker Threads

Reviewed 2026-12-20 on branch `claude/part-04-nodejs` (HEAD b3fd333), Node.js 26.14.0
(`node -v` printed `v26.14.0`), 4 CPUs (1 thread per core, 1 socket, a VM), Linux x86_64.
The reviewer edited no book, example or acme-orders file; every probe and scratch file
lives in the session scratchpad. Probes used `env -u NODE_OPTIONS` and `timeout` when they
touched memory; CPU burners were started with `timeout 600` and stopped by pid; no
`pkill`, no bare `wait`; no port was opened (all 4.2 examples use port 0 or none). The
`nodejs.org` v26 pages `worker_threads`, `cli` and `dns` were fetched and read for the
quoted sentences.

Verdict: **ready after fixes.** The evidence base is sound: every result line of every
`text` block that is not the cheat sheet or a deliberate abbreviation is a line of a saved
output file (script check, below); the deterministic lines reproduce; all gates pass; the
tests are stable under load. What is open: seven major problems (a wrong derived figure, a
misleading unexplained observation, an unsaved number whose cause is findable, an
unreproducible lab step, one inconsistent number, one claim no run backs, three unanswered
interview follow-ups), nineteen minor ones and six nits. No finding blocks Chapter 4.3
from starting, but F-4 and F-5 should be fixed before 4.2 is marked complete, and 4.3's
plan must read finding F-26 (the lab arc).

Counts: blocker 0, major 7, minor 19, nit 6 (32 findings).

Word budget: `node scripts/word-count.mjs` gives 6,736 prose words for 4.2 (plan 6,400, cap
7,000), so 264 words are free. The fixes below add about 330 words if all are applied
(F-1 +10, F-2 +25, F-3 +35, F-4 +30, F-6 +45, F-7 +40, F-9 +35, F-12 to F-16 +60, F-19 +20,
F-21 +30); the cuts at the end of the report free about 190, which brings the chapter to
about 6,880.

## Checks run and results

1. **Pasted outputs against saved files.** A script took every line of every `text` block
   of the 15 sections (whitespace normalised) and looked it up in all `*.txt` under
   `examples/4.2/`. Not found: only the 4.2.15 cheat sheet (lines 10-24, a summary) and
   `(runs 2 to 5 print the same)` (4.2.15:117, a stated abbreviation). Every other result
   line is a saved line. 44 numbers were then compared by hand against the saved files,
   riskiest first: waves at sizes 1, 2, 4, 8 (both runs); `starve-pool` 179/180/4/17/5;
   `shared-pool` 234 to 806 and 234 to 295; `gzip-bunch` 36 ms spread (1372 to 1408);
   `UV_THREADPOOL_SIZE` 2000/0/abc giving 1024/1/1; `set-size` 6 and 4; worker cost 26 to
   30 ms (both runs), 62/129 MB and the 17 MB subtraction; 139 and 137 ms workers;
   101/400 ms; `culprits` four lines; regex 875/3614/13966; `clone-cost` 0.5/4.9/54.9 and
   47.5; transfer 267/258 and 3/2; the lost-update ranges (2,524,125 to 3,511,579 and
   2,372,902 to 3,583,115) and the 187 to 214, 45 to 49, 181 to 194, 42 to 51 ms ranges;
   `wait-notify` 186/51; the six failure modes; `limits` 108 ms/36 MB; the override run
   (11,101 ms, 7,504 MB, 8288 MiB); mini-pool shapes; Lab A durations; Lab B: the four
   demo runs (in place 2,706 to 2,860, sliced 2,706 to 2,823, delay 17.4 to 18.6, pool of 4
   972 to 1,183, utilization 0.13 to 0.17, delay 6.5 to 20.6), the sweep (3,301, 1,671,
   1,064, 1,056; 3,228 to 3,301 for one worker), the batch what-ifs (1,025 to 1,059,
   981 to 1,051, 1,049 to 1,133; 61 to 87 ms; serial 3,159 and 3,347), 990/1,064 and
   1,056/1,059, `18 of 18`; clinic 2,653,094, 2,564,277, 2,114,725; exercise starters and
   solutions (`2 2 2`, 52 ms, 38 ms, 90/2 ms, 2,088,758 to 3,149,486 across both starter
   files); the quiz and interview answers. All match, with the exceptions in the findings.
2. **Fresh re-runs** (in place, output to scratch): `cpu-io`, `workers-spin`,
   `per-iteration`, `culprits`, `hello-worker`, `module-state`, `channel`, `clone`,
   `clone-cost`, `mini-pool-demo`, `dead-pool`, `no-close` (both modes, exit 0 and 124),
   `relpath` from both folders, `limits 32` twice (exit 1 after 111 and 100 ms, heap 37
   and 35 MB), `probe-failures.sh`, `probe-clinic.sh`, `exercises/run-all.sh` (starters
   all fail, solutions all pass, 7 of 7 tests). Deterministic lines identical. Varying
   lines stayed in the shapes the text claims, except: `mini-pool-demo` thread ids
   `[ 1, 2, 1, 2, 1 ]` (the text says the order varies); clinic case c plain totals 2,892,535,
   1,709,199 and 3,450,375 (below 4.2.7's "2.5 to 3.5 million", F-18); starter `ex-counter`
   printed `1 of 5 runs were exact` once, because one plain run totalled exactly 4,000,000
   (F-18).
3. **Gates.** Root: `node scripts/check-book.mjs` 505 files, no problems;
   `node scripts/check-refs.mjs` 3,213 references, 0 broken, 152 forward (4.2's 2 are the
   planned Chapters 4.3 and 4.9); `npm run typecheck:examples` ok (both tsconfigs);
   `site`: `npm test` 14 of 14. In `acme-orders`: `npm run typecheck` exit 0; `npm test`
   317 pass / 0 fail; `node --test server/test/` 11 pass. `git status` clean after all of it.
4. **Lab flakiness.** `node --test server/test/` 10 times in a row under 8 CPU burners
   (`for(;;){}`, 4 CPUs): 10 of 10, 11 of 11 tests each. `price-pool.test.mts` 20 times in
   two batches of 10 concurrent runs under the same 8 burners: 20 of 20 (no `✖` in any
   output). The burners were then killed by pid (`pgrep` found 0 left). The relative-delay
   test (test 7) and the `close()` ordering test (test 6) both survived; the assertions
   are shape-with-margin (`>= 0.8 * blocked`, `< blocked / 2`). No flakiness finding.
   One design remark in F-23 (no per-test timeout).
5. **Book code against files** (script over every titled block). Identical to the file:
   `cpu-io`, `waves`, `w-hello`, `hello-worker`, `counter`, `w-clone`, `clone`, `channel`,
   `w-ports`, `clone-cost`, `transfer`, `w-count`, `shared-counter`, `wait-notify`,
   `w-modes`, `modes`, `no-listener`, `w-job`, `mini-pool`, `mini-pool-demo`, `price-worker`,
   `price-pool`, `flaky-worker`, `price-demo`. Identical except that the file has no title
   line: `w-transfer.mts` (nit, F-31). The 4.2.10 `price-pool.test.mts` block is the
   six-test version and differs from the final file by the import and the seventh test
   (expected, but see F-4); the 4.2.11 block has no `// file:` title and no import (F-4);
   the two 4.2.15 solution excerpts are re-indented/subsets (labelled `excerpt`).
6. **Docs checks** (nodejs.org v26 pages): "They do not help much with I/O-intensive work"
   (worker_threads), `resourceLimits` "no external data, including no ArrayBuffers",
   `--max-old-space-size` "overrides this setting", `UV_THREADPOOL_SIZE` list and "is not
   guaranteed to work", `dns.resolve*` not using the pool, exit code 1 after `terminate()`,
   `MessagePort` extends `EventTarget` (v14.7.0), the Buffer-pool "always cloned" paragraph,
   the AsyncResource recommendation, `name` option v19.8.0, `await using` v24.2.0,
   `threadName` v24.6.0: all present as quoted, except F-14 (`name` date) and F-9 (the
   docs say the pool "would have been created as part of the runtime initialisation").
7. **Term ownership.** Glossary: 15 rows for 4.2 (CPU-bound, I/O-bound, libuv thread pool,
   `UV_THREADPOOL_SIZE`, pool saturation, Worker, `workerData`, `MessagePort`,
   `postMessage`, transfer list, `SharedArrayBuffer`, `Atomics`, lost update, `resourceLimits`,
   worker pool), no duplicates of terms owned elsewhere (`structuredClone` is 1.3.6 and is
   cross-referenced; `main thread` stays 3.10's). 4.2 teaches no `Buffer` (4.3), stream,
   `child_process` body, profiling or hashing advice; each is named with its chapter.
   Undefined terms: F-12.

## Findings

### Major

**F-1. 4.2.2:79 quotes a number from an unsaved probe, and the cause that explains it is
one flag away.** "a probe printed 513 ms for 26 after 22 and 24". Decision 4.2.2 admits
the probe was a scratch run and "cause not investigated". It is reproducible and the cause
is V8's regular-expression tier-up: the first execution of a regex in a process runs in
the regexp interpreter, later ones in compiled code (`--regexp-tier-up` default, ticks 1).
Evidence (fresh process, this machine):
```
$ node examples/4.2/regex.mts 26
regex, 26 a's then b: 3840 ms (matched: false)
$ node --no-regexp-tier-up examples/4.2/regex.mts 26
regex, 26 a's then b: 521 ms (matched: false)
$ node --regexp-tier-up-ticks=0 examples/4.2/regex.mts 26
regex, 26 a's then b: 521 ms (matched: false)
```
and in one process (scratch `rx.mjs`, `/^(a+)+$/` on 22, 24, 26, 26 a's): 239, 144, 567, 565
ms. So the three headline timings (875, 3,614, 13,966 ms) are the interpreter's, the
plan's "0.5 s for 26" is the compiled engine's, and "later calls were far faster" is the
tier-up. The "four times per two characters" shape holds in both tiers. Fix: add
`node --no-regexp-tier-up examples/4.2/regex.mts 26` (and 28) to `regex.mts`'s probe,
save it twice, quote 521 ms, and replace the sentence with "the first run of a regular
expression in a process uses V8's interpreter; with `--no-regexp-tier-up` (V8 option, not
a supported Node.js one) 26 a's took 521 ms; the steep growth is the same". Words +10.

**F-2. 4.2.7:90-93 "about four times slower" is a wrong figure: the timings include worker
start-up.** `shared-counter.mts` times from before `new Worker` to the last `exit`, so
each reported 45 to 49 ms contains four thread start-ups (26 to 30 ms each, 4.2.4), and the
plain loop itself is a few milliseconds. Timed inside the worker (scratch `loopcost.mjs`,
three runs, four workers, 1,000,000 iterations each):
```
plain  wall 27 inner 4,6,6,6      atomic wall 174 inner 157,155,157,153
plain  wall 27 inner 6,6,4,6      atomic wall 162 inner 85,144,141,129
plain  wall 33 inner 6,3,5,9      atomic wall 181 inner 156,165,164,146
```
The loop cost ratio is about 25 to 30 times, not 4. The same start-up skew explains why a
plain run can be exact (F-18: the workers need not overlap at all when one finishes in
about 5 ms before the next has started). The interview follow-up 9 ("how much slower was
`Atomics.add`") inherits the wrong figure. Fix: make `w-count.mts` report its own loop
time (`performance.now()` around the `for`), save two runs, print "inside the worker: plain
about 5 ms, `Atomics.add` about 150 ms: about thirty times for this loop; the wall times
include start-up" and drop "about four times slower". The conclusion (use `Atomics.add`,
it costs more) stands. Words +25.

**F-3. 4.2.4:120-126 presents four `node-V8Worker` threads as something workers left
behind, and says "I did not investigate why".** They are not the workers'. They exist
before any worker is created (V8's platform pool, `--v8-pool-size`, Sections 4.1.2 and
4.1.3 counted 4):
```
$ node -e 'count thread names in /proc/self/task'   (no worker created)
{ 'node-MainThread': 1, DelayedTaskSche: 1, 'node-V8Worker': 4, SignalInspector: 1 }
$ node --v8-pool-size=2 -e '...'
{ ..., 'node-V8Worker': 2, ... }
```
`worker-cost.mts` prints the list only after the workers exist and after `terminate()`, so
the reader cannot see what changed (only `WorkerThread x4` appears and disappears). Fix:
print the thread list once before creating the workers (save two runs) and replace the
sentence with "four `node-V8Worker` threads were there before the first worker (V8's own
pool, Section 4.1.3); only the four `WorkerThread` threads came and went". Words +35;
also resolves quiz 5's explanation (F-17).

**F-4. 4.2.11 Step 4 cannot be followed: the import and the place of the seventh test are
missing.** The block starts at `test("a pool leaves the loop free ...` and uses
`startLoopProbe` and `sleep`; the file printed in 4.2.10 does not import `startLoopProbe`
(the final file has `import { startLoopProbe } from "../src/loop-probe.mts";` on line 7,
the Lab B step never mentions it) and the block has no `// file:` or `// excerpt:` title.
A reader who pastes the test gets a `ReferenceError` at run time and a TS2304 from
`npm run typecheck`. Evidence:
```
$ diff <(book 4.2.10 test block) acme-orders/server/test/price-pool.test.mts
6a7
> import { startLoopProbe } from "../src/loop-probe.mts";
112a114,149  (the seventh test)
```
Fix: title the block `// excerpt: acme-orders/server/test/price-pool.test.mts (test 7,
appended after test 6; add the import below to the imports)` and add the import line as
the first line of the block, or say in one sentence "add `import { startLoopProbe } from
"../src/loop-probe.mts";` next to the other imports". Words +30.

**F-5. 4.2.9:3 quotes the plan's numbers, not the chapter's own run.** "A worker costs
about 22 ms and 18 MB to start (Section 4.2.4)". 4.2.4 prints 26.6 to 29.7 ms, "about 17
MB" (62 to 129 MB for four), the glossary row says 26 to 30 ms and 17 MB, and the answer
key says 26.6 to 29.7. 22 ms and 18 MB are plan fact 7 (decision 4.2.4 point 1 says the
run differed and that "the section quotes only the saved run"). Fix: "about 27 ms and
17 MB". Words 0.

**F-6. 4.2.2:98 "a 0.2 ms task loses to the cost of copying its data (Sections 4.2.5 and
4.2.11)" is backed by neither section.** Neither prints a 0.2 ms task; 4.2.5 measures
postMessage of 2,000 to 200,000 objects, and 4.2.11's batch what-if shows the opposite
for batches of 500 (1,025 to 1,059 ms, no worse than 5,000). The same unmeasured claim
sits in the cheat sheet ("Not a pool: tiny jobs", 4.2.15:24), 4.2.9 ("one job per order
pays the clone cost ... send batches") and interview 12's answer. The claim is true; the
reviewer measured it (`server/bin/price-demo.mts 4 40000 <batch>`, one run each):
```
batch 1     in place (283 ms)  pool of 4 (1425 ms)   utilization 0.96
batch 10    in place (280 ms)  pool of 4 (205 ms)
batch 100   in place (287 ms)  pool of 4 (164 ms)
batch 5000  in place (296 ms)  pool of 4 (153 ms)
```
Fix: add to 4.2.11's What if? one saved line: "One order per job: 40,000 orders took 1,425 ms in a pool of 4 against 283 ms in place
(`price-demo.mts 4 40000 1`)", save two runs in `probe-lab-b.sh`, and change 4.2.2:98 to
cite it. Words +45 (offset by cuts below).

**F-7. 4.2.15 interview notes leave three follow-ups unanswered.** The 12 questions in
4.2.14 each carry a follow-up; the notes answer them except: 2 (the number of timer ticks,
0: note 2 only says "runs to its first await"), 6 (how much memory a worker added, about
17 MB: only 26.6 to 29.7 ms is given), 9 (how much slower `Atomics.add` was: only the
range is given; see F-2 for the figure). Also the notes are one or two lines each, thin
for "model answers"; they are acceptable only because the follow-ups carry the numbers.
Fix: add "0 ticks (4.2.2)", "about 17 MB (62 to 129 MB for four)" and the corrected
Atomics figure. Words +20.

### Minor

**F-8. 4.2.5:164 states an unrun claim.** "Objects that point at one shared array copy it
once per message, so benchmark with distinct objects." True, but nothing saved shows it
(decision 4.2.6 point 2 flags it for this review). Reviewer's run (scratch `sh.mjs`,
`sh2.mjs`): the same array inside one message is one object after the round trip (`true`),
across two messages two objects (`false`); 200,000 orders sharing one `lines` array
posted in 40.8 ms, the same orders with their own arrays in 131.2 ms. Fix: either save a
10-line example and quote the 41 and 131 ms, or cut the sentence and keep "benchmark with
distinct objects (the lab does)" (the lab's `orders()` does build distinct arrays). Words
-25 if cut.

**F-9. 4.2.3:5-8, 118-120 handles a docs-against-run contradiction by quoting half of the
docs.** The definition says the pool is "created on first use" (the run: assigning 6
before the first read gave 6 threads). The cli page says setting it in the process "is not
guaranteed to work as the threadpool would have been created as part of the runtime
initialisation much before user code is run": the stated reason is contradicted by the
run, and the book quotes only "not guaranteed to work". Fix: one sentence: "The docs give
as the reason that the pool exists at start-up; here it did not (6 threads when set at the
top of the script, 4 when set in the first callback), but a library or loader that does a
file read first would create it, so set it in the environment." Words +35.

**F-10. 4.2.6:3 and 93 attribute the round trip to the sender.** "Posting 200 MB copies it
..., and the sender pays, as the run below shows", then "the copy ran at about 0.8 GB/s
(200 MB in 258 to 267 ms)". The 267 ms is a round trip (serialize, deserialize in the
worker, reply); the sender's share was not measured and the 0.8 GB/s is unsaved. Reviewer's
run (scratch `sendcost.mjs`, three runs): `postMessage returned 139, 141, 135 ms; round
trip 274, 275, 248 ms`. Fix: reword "the round trip took 267 ms (the sender's part is about
half: `postMessage` returned after about 140 ms in a scratch run)" or add the return time
to `transfer.mts`; drop the GB/s figure or compute it from the saved sender time (about 1.5
GB/s). Words 0.

**F-11. 4.2.8:117-119 says a non-zero exit code rejects the waiting job; the pool code
rejects on any exit.** "on `exit`, a non-zero code while a job is still waiting rejects that
job, whichever way the worker ended". The code (4.2.9, 4.2.10) rejects `slot.current` in the
`exit` handler whatever the code, which is right: a worker that exits 0 mid-job
(`process.exit(0)`, or a loop that ended) also strands its job, and 4.2.8 itself says "exit
0 ... says the thread ended, not that the job succeeded". Fix: "on `exit`, any job still
waiting is rejected, whatever the code". The cheat sheet's "Exit code" row is fine.

**F-12. Terms used before definition or cross-reference.** (a) "V8 isolate" (4.2.4:5, in
the definition of Worker): defined nowhere in the book; add "(an isolate is V8's
independent engine instance, Section 4.1.3)" or drop the word. (b) "RSS" (4.2.4:116): never
defined; add "resident set size, the memory the process holds in RAM". (c) `Int32Array`
(4.2.7:19, first use) and `Float64Array` (4.2.10, the reply type, 4.2.11): the only pointer
is "Chapter 4.3 owns typed arrays" at the end of 4.2.7 (line 142), after both appear; add a
clause at first use "a fixed-length array of 32-bit integers over an `ArrayBuffer`
(Chapter 4.3)" and, in 4.2.10, say integers up to 2^53 are exact in a `Float64Array`
(the totals are integer cents; the style guide forbids floating-point currency, so the
reader needs the sentence). (d) `os.availableParallelism()` is never said to return the
number of CPUs the process may use (decision 4 asked for "defines nothing", but the lab
leans on it). (e) "mutant" (4.2.13:30 "the check breaks it five ways" is plain, but 4.2.15
uses "mutants" and "SURVIVED": 4.1.15 used it without a definition too); add "a copy of
the function with one deliberate bug" in 4.2.15. Words +30 in all.

**F-13. 4.2.4:134 "the docs say it ends only that thread; not run" is stale.** `modes.mts`
(4.2.8) ran `process.exit(3)` in a worker and the main process went on to start the next
mode: `exit3  online | exit 3` followed by `stack` and `spin`. Fix: replace "(the docs say
...; not run)" with "(Section 4.2.8 ran it: the worker exited 3 and the main thread went
on)". Words +0.

**F-14. 4.2.15:28 gives the wrong version for the `name` option.** "`name` (docs v24.2.0)".
The docs: `new Worker` option `name` added v19.8.0 and v18.16.0; v24.2.0 is
`worker[Symbol.asyncDispose]()` (`await using`), v24.6.0 is `threadName`. The 4.2.4 version
box lists the three together as "(v24.2.0, v24.6.0)" and the versions.md block already has
the right dates. Fix both: `name` v19.8.0.

**F-15. 4.2.8:127-129 points at a sentence that is no longer in 4.1.3.** "so Section
4.1.3's 8288 came from the flag". The chapter 4.1 correction (decisions, "Chapter 4.1
correction") changed 4.1.3 to print 2144 MiB and say the default depends on the machine.
A reader of 4.1.3 will not find 8288. Fix: "an earlier draft of Section 4.1.3 printed 8288
for the same reason" or simply delete the clause (-18 words).

**F-16. 4.2.15:3 and the cheat sheet over-claim.** "Only threads help CPU-bound work"
contradicts 4.2.2's own three remedies (slice, thread, process) and the Part's 4.9. Say
"More threads, up to the core count, help CPU-bound work; more concurrency does not".
"Events: ... error (at most one)" is a claim nothing ran; delete "(at most one)" or label it
docs-level. "Lost update ... 2.4 to 3.5 million" omits the 3,583,115 of the second saved
run (see F-18).

**F-17. 4.2.15 answer-key reasoning that is wrong or vacuous.** (a) Quiz 5: "No
`libuv-worker` row, `WorkerThread x4`: no file was read". Files were read (the module
files, synchronously); what the run shows is that nothing used the pool. Reword "nothing
in the script used the pool (4.2.3)". (b) Solution 5: "Clearing `current` first stops the
`exit` handler settling the job twice". A promise settles once whatever happens, so a
second `reject` is a no-op; clearing `current` is needed so a later `exit` does not touch a
slot that already belongs to a replacement/new job path and so the intent reads clearly,
not to prevent double settlement. State the real reason, or say "harmless but explicit".
The same `// settles once` comment is in 4.2.9, 4.2.10 (fine there: it explains that a
second reject is ignored). (c) Solution 6 says "the seven tests kill the five mutants":
right, but the four-item list ("boundary sample, exactly half, one outlier, empty input")
is not the five mutants' names; map each mutant to a test.

**F-18. The lost-update range is stated more tightly than the runs support.** 4.2.7:90-92
and the cheat sheet say 2.4 to 3.5 million; 4.2.12 says 4.2.7 "saw 2.5 to 3.5 million".
Saved/observed totals span 2,114,725 (clinic), 2,088,758 (starter), 1,709,199 (reviewer's
clinic re-run) to 3,583,115. And a plain run can be exact: the reviewer's re-run of
`exercises/run-all.sh` printed `run 3: total 4000000 ... ok` for the unfixed starter
(`FAIL: 1 of 5 runs were exact`), and `loopcost.mjs` shows why: the plain loop takes about 5
ms per worker, less than the 27 ms spread of worker start-ups (F-2). Fix: say "usually
well under 4,000,000 (1.7 to 3.6 million in our runs) and occasionally exact when the
workers happen not to overlap", in 4.2.7, 4.2.12 and the cheat sheet; 4.2.13's "Each
starter fails its check" stays true because the check needs 5 of 5.

**F-19. 4.2.11:35-40 and reading item 2 state a cause as fact.** "It is faster because
there are four cores: 2.3 to 2.9 times, not 4; the main thread still clones batches and
receives results (Section 4.2.5)". The four-core part is supported by sizes 4 and 8 being
equal; the "not 4 because the main thread clones" part is an inference (no run isolates
it). The machine is a 4-vCPU VM, so "cores" is "CPUs". Fix: "fits" instead of "because",
"(the main thread clones every batch: an inference, not measured)". Words +5.

**F-20. Teaching steps thin or skipped silently.** 4.2.2 has no Mistakes step (broken
code, symptom, diagnosis, fix): the async-spin example is the closest; add one sentence
"Mistake: marking a loop `async` and expecting it to yield; symptom 400 ms for four, fix:
slice or a worker" (+25, or cover in the existing text). 4.2.4's Mistakes is a single
sentence without symptom/diagnosis/fix. 4.2.7 and 4.2.5 say nothing on security, and no
section says "does not apply" for steps 9 (style guide section 2: "may not be skipped
silently"); 4.2.5 has it, 4.2.6 does not. The chapter clinic (4.2.12) covers four cases,
which mitigates this.

**F-21. The unguarded pool run is not reproducible.** 4.2.9:187-190 and the saved
`dead-pool-unguarded-output.txt` describe "an earlier version of the pool" run "in a
scratch folder"; the source copy is not saved. A reader cannot reproduce "still pending
after 500 ms". Fix: save `dead-pool-unguarded/mini-pool.mts` (the two guards removed;
a 6-line diff) and run it twice, or say "not reproducible from the repository". Words
+10.

**F-22. 4.2.13:6-12 and the answer key describe the commands imprecisely.** "The second
runs all six": `run-all.sh` runs the six starters (all must fail) and then the six
solutions with `SOLUTION=1` exported, so a reader who has fixed three starters sees six
`PASS` lines from the solutions that are not their own. Say so ("prints the starters, then
the solutions"), or give the script a `starters` argument. The answer-key line "The
starters failed (`exercises-output.txt`): ... counter totals 2,088,758 to 3,149,486"
mixes the two saved files (2,088,758 is in `-run1`). Fix: "(`exercises-output.txt` and
`-run1.txt`)".

**F-23. Tests have no per-test timeout.** The Part plan (section 5) asks tests that spawn
processes or threads to "use short timeouts". A pool hang (a worker that never starts
after a future `tsx` change, a bug in `close()`) would run until the runner's default (none
for `node --test` by default on this version). `until()` bounds one wait only. Fix: pass
`{ timeout: 30_000 }` to the seven tests (3 words each); add one sentence in 4.2.10
"Pitfalls". Verified all 7 tests finish in under 1.1 s here.

**F-24. 4.2.1:15 prerequisites are incomplete.** Section 4.2 leans on 4.1.5 (poll phase,
4.2.3), 4.1.7 (microtask drain, 4.2.2), 4.1.11 (slicing, loop probe, 4.2.2/4.2.11), 1.7.3
(`cause`, 4.2.9), 1.7.5 (`EventTarget`, 4.2.5), 1.8.3 (module map, 4.2.4), 1.9.2 (heap,
4.2.8) and 3.7.10, none in the list. Add them (one line).

**F-25. 4.2.3 and 4.2.4 walk through source the reader is not shown.** Decision 4.1
(last bullet) accepted unprinted small files, "each explained by its output". For 4.2,
four of them carry the argument and are not explained by the output alone:
`starve-pool.mts` (the HTTP request is made to `127.0.0.1`, so it never calls
`getaddrinfo`; with `"localhost"` it would queue behind the pool, which is why "http waited
17 ms" works), `set-size.mts`, `limits.mts` and `worker-cost.mts` (`/proc/self/task`). One
sentence each would do: "(the request uses the address `127.0.0.1`, so no lookup)". Words
+30; or print `starve-pool.mts` and cut the `zlib` paragraph (cut 2 below).

**F-26. Lab arc and Chapter 4.3's consequences (Part plan section 6).** The Part plan says
4.3 "changes `price-pool.mts` to accept frames" and 4.2.10's Pitfalls says "Chapter 4.3
widens it". But the 4.2 pool's input is a cloned `orders` array: `PriceRequest.orders`, the
`named()` cast in the tests, `flaky-worker.mts`'s contract (`request.orders` is a name),
`price-demo.mts` and test 7 all use it, and 4.2.11's printed numbers (80 batches of 5,000,
"the main thread still clones batches") describe it. If 4.3 replaces `run(orders)`, the 4.2
tests, demo and saved outputs stop describing the code. Recommended: record in
decisions.md that 4.3 adds a second entry point (`runFrame(frame: ArrayBuffer)` that
transfers the input) beside `run`, edits `price-worker.mts` to accept both, extends the
flaky worker, and leaves 4.2's tests, demo and outputs valid; change 4.2.10's pitfall to
"Chapter 4.3 adds a second input, a transferred frame". Also: 4.3 must define `Float64Array`
before or when it explains why the reply is a typed array (F-12c).

### Nit

**F-27. Prose lines over 90 characters** (the plan says wrap at 88; `check-book.mjs`
checks code only): 4.2.2:99 (158), 4.2.3:7 (91), 4.2.3:134 (91) and :135 (102), 4.2.4:99
(91), 4.2.5:94 (120), 4.2.6:91 (114) and :99 (128), 4.2.11:203 (109), 4.2.12:40 (154),
4.2.13:12 (91), 4.2.14:7, :15, :17 (126, 105, 139). They are leftovers of edits that
replaced text without re-wrapping. Re-wrap; the interview lines (4.2.14:5-27) should
also be wrapped like the rest.

**F-28. 4.2.2:54 "times four synchronous calls on 300,000 orders"**: the sort is of
1,000,000 numbers and the read is of a 300 MB file; only the first two lines use the orders.

**F-29. 4.2.7:143-145 "Browsers restrict `SharedArrayBuffer`; that was not run and is not
claimed."** claims it in the first half. Rewrite: "Whether a browser exposes
`SharedArrayBuffer` depends on its security settings; this section runs only Node.js".

**F-30. 4.2.4:6 "it talks to its creator only by messages"** (and the glossary row) is
contradicted three sections later by `SharedArrayBuffer`. Say "by messages and, if you
share one, a `SharedArrayBuffer` (Section 4.2.7)".

**F-31. 4.2.6:10 `w-transfer.mts` differs from the file by the missing title line** (the
file has none); decision 4.1 made lab files carry it; examples should too (4.1 review
F-20). Add the `// file:` line to the file or the book will be the only one.

**F-32. Small accuracy and wording points.** 4.2.8:85 "Read the table" (a text block, not
a table); 4.2.4 relpath says "synchronous `TypeError`" but the saved output prints only
the code (verified here: `TypeError ERR_WORKER_PATH`; add `e.name` to `relpath.mts`);
4.2.5 says ports are `EventTarget`s while every example uses `.on("message")` with the
payload as the argument (Node's `NodeEventTarget` addition; one clause would stop the
question); 4.2.4's `AsyncLocalStorage` sentence ("a worker has its own store") is a docs
statement with no run and no "not run" tag; the glossary `worker pool` row contains the
fragment "Sizes of the example pool: `examples/4.2/mini-pool.mts`;" which reads as garbled;
4.2.10's test 6 name says "running jobs" but the job is dispatched, not yet running (the
worker has not started when `close()` runs; the branch tested is still `slot.current !==
null`).

## Things verified OK

- Every example output is saved and re-runs to the same shape (check 1 and 2); every
  varying line is declared as varying; no output was guessed. Starters fail and solutions
  pass (`run-all.sh`, 7 of 7 solution tests).
- Docs claims quoted from nodejs.org (check 6); `dns.resolve*` and the sockets/timers
  exclusions are the docs'; the 1024-thread cap and `0`/`abc` giving 1 are marked "observed,
  not in those docs".
- The NODE_OPTIONS override is handled consistently: every memory probe runs under
  `env -u NODE_OPTIONS`, the override run is one saved run under `timeout 20`, no test
  depends on a limit being reached, and the exit code of main (0) is recorded.
- Plan-versus-run differences are reported honestly in decisions (lost-update counts, 513
  ms, terminate threads, resourceLimits -1 at construction) and the book quotes the saved
  run, except F-5.
- Gates: typecheck (all four tsconfigs), 317 tests, 11 server tests, check-book, check-refs,
  site tests; flakiness 10 of 10 and 20 of 20 under 8 burners; byte-identical lab files.
- Figure 4.2.1 follows the rules (ASCII, under 90 columns, caption on the next line,
  numbered per chapter); the version box opens the chapter; all forward references
  resolve or are marked planned; no "the plan" appears in reader text.
- Part-plan term ownership: no `Buffer`, stream or hashing teaching; `node:os` and
  `node:crypto` deviations are disclosed in the text (decisions 3 and 4); 15 glossary rows,
  no duplicates; `main thread` left to 3.10.
- Worker/pool design is sound in the cases run: a dead pool rejects, `close()` rejects the
  queue and terminates, attach-before-cause ordering is stated and tested.

## Suggested cuts (to pay for the additions)

1. 4.2.1:13-20: the "Six questions" paragraph repeats the objectives and the chapter map
   (about 90 words); keep one sentence. -60.
2. 4.2.3:97-100 (`zlib` "worse example" paragraph and the gzip run): the plan itself ranks
   it first to trim; the cores-bound point is already shown by size 8. -80 (drop the
   inference caveat too).
3. 4.2.9 trade-offs: the piscina and `AsyncResource` sentence duplicates the version
   facts the further-reading list covers. -35.
4. 4.2.15:3-7 opening summary repeats the cheat sheet. -20.

With cuts 1 to 3 (-175) and the additions above (about +330) the chapter lands near 6,890
prose words, under the 7,000 cap; if the author wants more room, cut F-25's sentences
instead of adding them.

## Verdict

Ready after fixes. Fix F-1 to F-7 first (they change numbers or explanations a reader
would repeat in an interview), then F-8 to F-26, then the nits. Re-run
`node scripts/check-book.mjs`, `check-refs.mjs`, `npm run typecheck:examples`, and in
`acme-orders` `npm run typecheck && npm test` (317) after the fix pass; the saved
`probe-*.sh` outputs for 4.2.2, 4.2.4, 4.2.7 and 4.2.11 need re-saving (twice) where F-1,
F-2, F-3 and F-6 add lines.

## Resolution

Fixed 2026-12-20 by the fix agent on `claude/part-04-nodejs`, Node.js 26.14.0 (`node -v`
printed `v26.14.0`), 4 CPUs. All 32 findings held when re-run; none rejected, none
deferred. New saved runs, each run twice (`-output.txt` and `-output-run1.txt`):
`probe-fixes.sh` (F-1, F-6, F-8, F-21), `probe-lab-a-timeout.sh` (F-23); re-saved after
their examples changed: `probe-shared` (F-2, F-18), `worker-cost` (F-3, F-5),
`transfer` (F-10), `relpath` (F-32). Chapter prose is 6,989 words by
`node scripts/word-count.mjs` (cap 7,000; 6,736 before, about 770 added, 520 cut). Every
`// file:` block in 4.2.x is byte-identical to its file except the six-test
`price-pool.test.mts` of 4.2.10, which is the final file minus test 7 and its import by
construction (checked by script). Where run and review disagree both are given.

| Finding | Status | Where | What was done |
| --- | --- | --- | --- |
| F-1 | fixed | 4.2.2, `probe-fixes.sh`, decisions | Reproduced: fresh process, 26 a's 4,036 ms by default and 556 ms with `--no-regexp-tier-up` (reviewer: 3,840 and 521). Block shows lengths 24, 26, 28 both ways (989/147, 4,036/556, 15,982/2,225; first run 1,036/138, 4,014/555, 15,677/2,169); the old 875/3,614/13,966 and the "513 ms probe" sentence are gone. |
| F-2 | fixed | 4.2.7, `w-count.mts`, `shared-counter.mts`, `probe-shared-output*.txt`, 4.2.14 to 4.2.15 | Workers time their own loop: plain 3 to 12 ms (mean 5.6), `Atomics.add` 91 to 171 ms (mean 139 and 144): about 25 times (reviewer: 25 to 30). "About four times" removed; wall times labelled as including start-up. |
| F-3 | fixed | 4.2.4, `worker-cost.mts`, glossary | A "before any worker" listing shows `node-V8Worker x4` first (two runs); the sentence now says only the four `WorkerThread` threads came and went. Quiz 5 key updated. |
| F-4 | fixed | 4.2.11 Step 4 | Two `excerpt` blocks: the `startLoopProbe` import (line 7) and test 7 (byte-identical to the file tail), with where each goes. |
| F-5 | fixed | 4.2.9:3, glossary | "about 30 ms and 17 MB (27 to 35 ms, Section 4.2.4)" from the new saved runs (the review suggested 27 ms; the re-saved runs give 27.2 to 35.3). |
| F-6 | fixed | 4.2.2, 4.2.9, 4.2.11, `probe-fixes.sh` | `price-demo.mts 4 40000 1`: 1,514 ms in the pool against 302 ms in place (first run 1,504 and 289; reviewer 1,425 and 283); batches of 10 and 100 253 and 158 ms. The "0.2 ms task" claim now cites 4.2.11. |
| F-7 | fixed | 4.2.15 notes 2, 6, 8, 9 | Added 0 ticks, about 17 MB (62 to 128 MB for four) and 27 to 35 ms, the round trip and `postMessage` times, and the 25 times loop cost. |
| F-8 | fixed | 4.2.5, `share-array.mts`, `probe-fixes.sh` | Ran it: one message `true`, two messages `false`; 44.4 against 82.7 ms (first run 42.5 and 77.1; reviewer 41 and 131). |
| F-9 | fixed | 4.2.3 | Both docs sentences quoted; the reason (pool exists at start-up) is contradicted by the 6-thread run; advice stays to set it in the environment. |
| F-10 | fixed | 4.2.6, `transfer.mts`, `transfer-output*.txt` | `postMessage` returned after 141 ms of a 270 ms round trip (first run 145 and 272); the "0.8 GB/s" figure replaced by about 1.5 GB/s for the sender's share. |
| F-11 | fixed | 4.2.8 | "on `exit`, any job still waiting is rejected, whatever the code." |
| F-12 | fixed | 4.2.4, 4.2.7, 4.2.10, 4.2.11, 4.2.15, glossary | Defined at first use: V8 isolate, RSS, `Int32Array` and `Float64Array` (with the 2^53 and whole-cents sentence), `availableParallelism()`, mutant; glossary rows added for V8 isolate, RSS and mutant. |
| F-13 | fixed | 4.2.4 Mistakes | Points at the `exit3` run in 4.2.8. |
| F-14 | fixed | 4.2.4 version box, 4.2.15 | `name` is v19.8.0, `await using` v24.2.0, `threadName` v24.6.0. |
| F-15 | fixed | 4.2.8 version box | The 4.1.3 clause deleted. |
| F-16 | fixed | 4.2.15 | "More threads, up to the core count, help CPU-bound work; more concurrency does not"; "(at most one)" removed; lost-update row says usually well under 4,000,000 (2.1 to 3.6 million). |
| F-17 | fixed | 4.2.15 quiz 5, solutions 5 and 6 | Quiz 5: nothing used the pool; solution 5: harmless but explicit; solution 6 maps each mutant to its test (checked against `check-canary.mjs`). |
| F-18 | fixed | 4.2.7, 4.2.12, 4.2.15 cheat sheet, glossary | Ranges from the new saved runs (2,382,671 to 3,638,483; exercises as low as 2.1 million); a plain run can be exact (seen once, unsaved re-run, so said so). |
| F-19 | fixed | 4.2.11 item 2 | "as four CPUs allow ... may explain the gap (an inference, not measured)". |
| F-20 | fixed | 4.2.2, 4.2.4, 4.2.6, 4.2.7 | Mistake lines with symptom and fix added to 4.2.2 and 4.2.4; one Security sentence each in 4.2.6 and 4.2.7. |
| F-21 | fixed | 4.2.9, `dead-pool-unguarded/` | The unguarded copy and script are in the repository, run twice in `probe-fixes-output*.txt` (`still pending after 500 ms`, `queued: 1`); the scratch output file was removed. |
| F-22 | fixed | 4.2.13, 4.2.15 | "prints the six starters ... and then the six solutions"; the starters line cites `exercises-output.txt` and `-run1.txt`. |
| F-23 | fixed | `price-pool.test.mts`, 4.2.10, 4.2.11, `probe-lab-a-timeout.sh` | `limit = { timeout: 30_000 }` on all seven tests (one call split over two lines for the 90-character limit); `npm test` 317 pass. The six-test listing is re-saved twice. |
| F-24 | fixed | 4.2.1 | Prerequisites extended with 4.1.5, 4.1.7, 4.1.11, 1.7.3, 1.7.5, 1.8.3, 1.9.2, 3.7.10. |
| F-25 | fixed | 4.2.3, 4.2.4, 4.2.8 | One clause each: `127.0.0.1` needs no lookup, `set-size.mts` counts `/proc/self/task`, `limits.mts` allocates in a loop, `worker-cost.mts` reads `/proc/self/task`. The `zlib` paragraph and gzip run were cut instead (`gzip-bunch.mts` kept, not quoted). |
| F-26 | fixed | decisions (point 10), 4.2.10 Pitfalls | Recorded: 4.3 adds a second entry point beside `run`, keeps 4.2's tests, demo and outputs valid, and defines `Float64Array`. `part-04.md` not edited. |
| F-27 | fixed | 4.2.2 to 4.2.15 | Every prose line is at most 90 characters (script over all 15 files, outside code fences). |
| F-28 | fixed | 4.2.2 | "the first two on 300,000 orders". |
| F-29 | fixed | 4.2.7 | "Whether a browser exposes `SharedArrayBuffer` depends on its security settings; this section runs only Node.js." |
| F-30 | fixed | 4.2.4, glossary | "by messages and, if you share one, a `SharedArrayBuffer`". |
| F-31 | fixed | `w-transfer.mts`, 4.2.6 | `// file:` title line added to the file; the book block is byte-identical. |
| F-32 | fixed | 4.2.4, 4.2.5, 4.2.8, 4.2.10, `relpath.mts`, glossary | "Read the lines"; `relpath.mts` prints `TypeError ERR_WORKER_PATH` (re-saved); one clause on `port.on("message")`; `AsyncLocalStorage` tagged "docs; not run"; the `worker pool` row's fragment reworded; test 6's "running" job explained instead of renaming the test (a rename would change every saved listing). |

Gates after the fixes: `node scripts/check-book.mjs` 505 files, no problems;
`node scripts/check-refs.mjs` 0 broken (152 forward); `npm run typecheck:examples` ok
(both); in `acme-orders` `npm run typecheck` exit 0, `npm test` 317 pass / 0 fail,
`node --test server/test/` 11 pass.
