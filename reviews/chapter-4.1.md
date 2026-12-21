# Review — Chapter 4.1 Node Architecture: V8, libuv & Event Loop Phases

Reviewed 2026-12-20 at HEAD ba47691 (branch `claude/part-04-nodejs`), Node.js 26.14.0
(`node -v` printed `v26.14.0`), 4 CPUs, Linux x86_64. The reviewer edited no book,
example or acme-orders file. Everything was re-run in a scratch copy outside the working
tree (`examples/`, `acme-orders/` without `node_modules`, `node_modules` hard-linked with
`cp -al`, 56 entries, no doubled `node_modules`). Ports 3601 to 3610 answered nothing
(curl exit 7) before use; servers were stopped by the probe scripts, CPU burners and
one stray `script` child were stopped by pid, no `pkill`, no bare `wait`. nodejs.org was
reachable (process, perf_hooks, cli, timers, deprecations and the event-loop guide were
fetched and read for the quoted sentences).

Verdict: ready after fixes. The evidence base is sound: every result line of every
`text` block that is not a deliberate abbreviation is a line of a saved output file; the
fresh re-runs reproduce every deterministic line; all gates pass (310 tests); the lab
tests survived 32 of 32 runs under 24 CPU burners. What is open: five places where the
book states something its own runs contradict or cannot support (F-1 to F-5), one place
where the printed command does not reproduce the printed output (F-6), one number that
is in no saved file (F-8), and a presentation problem that weakens the core sections:
most example sources are never printed, so the "walkthrough" steps explain code the
reader cannot see (F-10). No finding blocks Part 04 from continuing; the major ones
should be fixed before 4.1 is marked complete.

Counts: blocker 0, major 10, minor 17, nit 5 (32 findings).

Word budget: `node scripts/word-count.mjs` gives 6,344 prose words for 4.1 (target
6,400, cap 7,000), so 656 words are free. Printing example sources (F-10) adds code
words, which the budget does not count. The prose fixes below add about 350 words in
total.

## Checks run and results

1. Pasted outputs against saved files. A script took every line of every `text` block of
   the 15 sections (whitespace normalised) and looked it up in all `*.txt` under
   `examples/4.1/`. Not found: 4.1.3:29 (`took 0.000, 0.160, 0.006 ms`: F-8); 4.1.10:41-49
   and :87-97 (the "shortened" import table and the package.json and README excerpts:
   every value equals `probe-lab-a-output.txt` lines 22-39 and the files); 4.1.11:179
   (the idle line with `...`, equals the second demo run); 4.1.15:13-25 (the cheat
   sheet). Everything else is a saved line. Spot checks beyond that, numbers compared
   by hand against the files (36 of them): 31 `process.versions` keys and the six
   values; threads 7 then 11, with `--v8-pool-size=1` 4 then 8; three timing runs
   (v8Start 3.2 to 4.3, environment 14.1 to 23.3, bootstrapComplete 18.8 to 27.9); pool
   4 and 2 workers; net-server `0, 0, 4`; phases order and the 28/2 split (both saved
   runs); race counts 38/2, 37/3, 40/0 and the first run's 39/1, 36/4, 40/0; the nine
   tick lines; starve 300, 300 (301 in run 1), 10; delay-elu `elu=0.001 ... count=48`
   and `0.498 ... mean=18.51 p99=60.46` (run 1: 0.503, 59.51); blocked-server
   `0.000589`, `0.402821`, `501`, exit 7; per-iter 9 and 4 samples; reset trap 10.3 and
   310.4; cpu-prof 135/904/876 (96.9%) and run 1 118/793/762; lab B `639`, `638.02`,
   `21.2`, `43`, the 638 to 712 and 17.6 to 32.5 ranges, 171 and 335, 18.3 and 18.9,
   0.89, `18 of 18`; clinic 0.498723, 0.000622, 609, 0.001756, 11, 37/3, 40/0, 10.2,
   308.5, exit 124 and 0; the four exercise starters' failure lines; the six
   solution lines; `lineTotal` bailout 1 and 0; quiz `S N P T`. Two runs of every probe
   (`-run1.txt` and final) differ only where the text says they vary.
2. Fresh re-runs (scratch copy): probe-what-node-is, v8, versions, libuv, phases,
   phases-repeat, immediate, ticks, loop, reset, cpu-prof, tiers-bailout, quiz, clinic
   and `exercises/run-all.sh`. Deterministic lines identical. Varying lines and what the
   re-run printed: timing ranges inside the saved ranges; `took 0.000, 0.675, 0.005`
   (F-8); phases order `readFile` before `timers` in the single run (1 of 1; the
   30-run count was 29/1); immediate starvation `10 ms timer ran after 9 ms`, nextTick
   `301` (F-12); race counts 37/3 and 38/2; delay-elu `0.501 ... mean=18.25 p99=60.33`;
   cpu-prof 125/821/794 (96.7%); clinic `max delay 605`, ping during warm-up 0.499181
   and 0.000665, flaky 38/2; `ex-slice` 15 ms gave 15.4 to 15.6 where the saved file has
   15.5 and 29.5; starter `grep -c bailout` 3 and 2 where the saved file has 2 and 1
   (both only counted as "varies" by the text).
3. Gates in the scratch copy: `node scripts/check-book.mjs` 490 files, no problems;
   `node scripts/check-refs.mjs` 3,104 references, 0 broken, 147 forward (4.1 points to
   Chapters 4.2, 4.3, 4.7 to 4.11, 8.12, planned: expected); `npm run typecheck:examples`
   ok (both tsconfigs); in `acme-orders` `npm run typecheck` ok, `npm test` 310 pass /
   0 fail (306 + 1 + 3), `node --test server/test/` 4 pass. Word count above.
4. Lab flakiness. `node --test server/test/` 10 times in a row under 8 CPU burners: 10
   of 10. `node --test server/test/loop-probe.test.mts` 32 runs (4 batches of 8
   concurrent, each waited by pid) under 24 `for(;;){}` burners on 4 CPUs: 32 of 32.
   The assertions are shape-with-margin (`samples >= 5`, `utilization < 0.5`, `mean < 50`,
   `max >= 100`, `utilization > 0.4`, `samples <= 12`); the one tight bound is
   `second.windowMs < first.windowMs + 100` (4.1.11 test 3), which would need a 100 ms
   scheduling stall in only one of two sleeps and did not trip. No flakiness finding.
5. Book code against files (script mapping every `// file:` block). Identical to the
   file: `versions.mts`, `server/tsconfig.json`, `core-import.test.mts`. Identical except
   that the file has no `// file:` title line: `loop-probe.mts`, `loop-probe.test.mts`,
   `loop-demo.mts` (F-20). Excerpts: `liveness.mts` ("first lines"), `phases.mts`
   (not a verbatim subset, F-18), `race-io.mts` (omits the import, F-18), `isDegraded`,
   `makeLine` (verbatim). The self-reference and `#lib/*` story holds: `package.json`
   `exports` maps `.` to `./src/index.mts`, `imports` maps `#lib/*`; the five spellings of
   Step 3 reproduce in `probe-lab-a-output.txt` (and `src/index.test.mts` has the
   contract list the text names); the README line is present (README.md:14).
6. Docs checks (nodejs.org, v26.15.1 pages, the book pins 26.14.0): the quoted
   sentences from the process page ("fully drained ... before the event loop is allowed
   to continue"; the ES module microtask paragraph), the guide ("not technically part of
   the event loop", "node will block here when appropriate", "some types of TCP errors",
   "non-deterministic", "always executed first", the libuv 1.45.0 timers paragraph, FIFO
   queue and callback limit), timers ("at the end of this turn", "less than 1", an
   immediate queued from a callback waits for the next iteration), cli (`--cpu-prof`
   stable since v22.4.0 and v20.16.0, default interval 1000 µs, `--v8-pool-size` "used to
   allocate background jobs"), perf_hooks ("every sample includes the resolution",
   "should not be compared directly", `samplePerIteration` v26.5.0, `lowest`, `highest`,
   `figures` v26.11.0), DEP0111 wording: all present as quoted. The docs page for
   `process.getActiveResourcesInfo` shows `TTYWrap` entries (F-3). `docs.libuv.org` was
   not tried; the book says so.

## Findings

### Major

**F-1. 4.1.7:11-12 cites a demonstration that does not exist, and the claim it supports
is not demonstrated anywhere.** The text says the drain happens "after each callback, not
once per phase: Section 4.1.5 showed it between `timer 1` and `timer 2`". 4.1.5 has no
`timer 1` or `timer 2`; decision 9 dropped the plan's `between.mts`.
```
$ grep -rn "timer 1\|timer 2" examples/4.1 book/04-nodejs/4.1.*
book/04-nodejs/4.1.07-nexttick-microtasks.md:12:Section 4.1.5 showed it between `timer 1` ...
```
The glossary row `microtask drain between callbacks` (course/glossary.md:321) repeats
"not once per phase (observed order in `ticks.mts`)", but `ticks.mts` is a single main
module and shows nothing about several callbacks of one phase. The claim is true (a
scratch check printed `timer 1, tick from 1, promise from 1, timer 2` and `imm 1, tick
from imm 1, imm 2`), so the fix is to show it. Fix: add a 10-line `between.mts` (two
5 ms timers and two immediates, each first one queueing a `nextTick`), save and run it
twice, print it in 4.1.7 in place of the dead reference, and fix the glossary row's
evidence. Or drop "not once per phase" and the reference. Words: +40.

**F-2. 4.1.7:35-51 (and 4.1.15:31-33, decision 11) says the process page is
"contradicted" and picks no side; the cause is one line of code and the order flips.**
The page says ES module microtasks run before ticks "since ESM modules are processed
already as part of the microtask queue". On 26.14.0 an ES module main without top-level
`await` runs its body outside the microtask queue, so ticks come first; add `await 0;`
and the docs' order appears:
```
$ node top.mjs         (no await)          nextTick resolve microtask
$ node t3.mjs          (adds `await 1;`)   resolve microtask nextTick
$ node t6.mts          (ticks.mts plus a last line `await 0;`)
  sync|promise B|microtask C|promise inside promise B|tick A|tick D|tick inside
  promise B|tick inside tick A|promise inside tick A
$ node --input-type=module -e "Promise.resolve().then(...);process.nextTick(...)"
  resolve  tick          (module run from -e)
```
So the page is right for code that runs inside a microtask (top-level `await`, a module
loaded through `import()`), and 4.1.7's nine-line "ticks first" result holds only for a
main module without `await`. Every later ES module with a top-level `await` (the lab's
`loop-demo.mts`, `reset-window.mts`, `slice.mts`) is in the other regime; a reader who
adds `await` to `ticks.mts` gets a different nine lines and no hint why. "Do not rely on
either order" is advice, but "contradicts the page's claim" teaches the wrong lesson.
Fix: add `top-await.mts` (the three lines plus `await 0;`), print both ES module
outputs, say "observed: with and without top-level `await`; the cause is where the
module body runs, which the process page describes for the `await` case; version-
sensitive, see the Node.js release notes". Keep "do not rely". Reword 4.1.15:31-33 and
the interview/answer notes. Words: +70.

**F-3. 4.1.4:25-38, 4.1.12:47-50 (and glossary row 17, quiz answer 4.1.15:50): the
`getActiveResourcesInfo()` outputs are those of a pipe, not of a terminal.** Every saved
run had stdout redirected. In a terminal the same files print standard-stream handles:
```
$ script -qec "node examples/4.1/liveness.mts" /dev/null
interval: [ 'Timeout' ]
cleared: [ 'TTYWrap', 'TTYWrap' ]
mixed: [ 'TTYWrap', 'TTYWrap', 'Timeout', 'Immediate' ]
$ script -qec "timeout 3 node examples/4.1/clinic/stray-interval.mts broken" /dev/null
still active: [ 'TTYWrap', 'Timeout' ]
```
The docs example for this API shows `TTYWrap` entries too. A reader typing the commands
sees `cleared: [ 'TTYWrap', 'TTYWrap' ]`, quiz 4 asks "what did it print after
`clearInterval`" with answer `[]`, and 4.1.4:82 says "`[ 'Timeout' ]` names a forgotten
`setInterval`". Fix: in `liveness.mts` and `stray-interval.mts` filter
`.filter((type) => type !== "TTYWrap")` with a one-sentence reason (standard streams
that are terminals show as `TTYWrap`; the docs example lists them), re-run twice, and
change the quiz question to "after `clearInterval`, ignoring `TTYWrap`". Words: +35.

**F-4. 4.1.4:81 advises a diagnostic that cannot work for the case it describes.**
"Print `process.getActiveResourcesInfo()` from a `beforeExit` listener or a late timer;
`[ 'Timeout' ]` names a forgotten `setInterval`". `beforeExit` is emitted only when the
loop is empty (the book's own definition, 4.1.4:36-37), and a forgotten interval keeps
it from ever emptying. 4.1.12's own broken run shows it: `still active: [ 'Timeout' ]`
then exit 124, and no `beforeExit` line (only the fixed run prints it). Fix: "from a
late `unref()`ed timer, as `stray-interval.mts` does"; keep `beforeExit` only as the
sign that the loop did empty. Words: +0.

**F-5. 4.1.5:3-4 opens with a claim the section's own counts refute.** "A timer set for
0 ms and a file read finish 'at the same time', yet the logs print them in a fixed
order." Lines 61-64 then report 2 of 30 runs with `readFile` before `setTimeout` (my
fresh single run printed that order too, `poll: readFile callback` then `timers`). Fix:
"print them in an order that is usually the same but is not guaranteed". Words: +4.

**F-6. 4.1.15:85-104 prints commands that do not produce the printed output, and
`SOLUTION=1` appears nowhere in the book.** The key's block shows
`$ node examples/4.1/exercises/ex-order/check-order.mjs   (solutions)` with `PASS`
lines. Run as printed it runs the starter and prints `FAIL: write the six names`
(`exercises-output.txt:1-6`); the solution is reached only with `SOLUTION=1` (see
`run-all.sh`, header of each `check-*.mjs`). `grep -n SOLUTION book/04-nodejs/4.1.*`
and `GUIDE.md` find nothing. Same for `check-elu`, `check-slice`, `check-tiers`.
Fix: print `$ SOLUTION=1 node examples/...` and say once in 4.1.13 ("`SOLUTION=1`
runs the same check against the solution folder; try your own first").

**F-7. 4.1.15 "Exercise solutions" gives results where the exercises ask for
explanations.** 4.1.13 asks to "explain" the thread count (ex-threads), "say why" for
the ranking (ex-elu), and to report a slice size; the key gives `size 1 gives one worker
after the read`, `sleeping, timerLoop, spinning` and no reason. The anatomy item is "full
exercise solutions". Fix, one sentence each (about 70 words): why 8 threads (7 plus the
one worker, the pool is created at the first read and sized by the variable); why
`timerLoop` is above `sleeping` (20 ms timer callbacks are tiny but real work, 0.0055
against 0.0004) and `spinning` is 1.0; why `immediate` before `timeout` in ex-order
(I/O callback, 4.1.6) and ticks before promises (4.1.7).

**F-8. 4.1.3:29 prints a number that is in no saved file.** The block has
`took 0.000, 0.160, 0.006 ms`; `probe-v8-output.txt:11` has `0.001, 0.257, 0.007` and
`-run1.txt:11` `0.000, 0.247, 0.006`; my re-run printed `0.000, 0.675, 0.005`. 0.160
matches only the plan's unsaved fact (0.165). It breaks the rule "paste the real
output". Fix: paste `took 0.001, 0.257, 0.007 ms` (and explain the three numbers: V8
prints them as phases of the compile, the middle one is the part done on the worker; if
the author is not sure, say "three times in ms; the book does not read them"). Also
4.1.3:33-34 and :66-67 are mis-wrapped (lines of 113 and 118 characters followed by
stubs).

**F-9. Core sections skip teaching steps silently (style-guide section 2).** 4.1.3 has
no trade-off, performance, security or testing sentence (nor a "does not apply"): its
"Mistakes" line is a bare list ("putting a V8 flag after the file name, and tuning V8
before measuring") with no symptom, diagnosis, fix. 4.1.2's "Mistakes:" is also a bare
list and has no trade-off sentence; 4.1.8's three "traps" have no symptom and fix;
4.1.9's mistake ("profiling a run so short ... I did not save such a run") is unrun and
has no fix. Step 4 (a realistic Acme Orders example) is absent from 4.1.2 to 4.1.7 (the
only production-shaped example in the core is 4.1.8's blocked server). Fix: for 4.1.3
add the one-sentence symptom/diagnosis/fix for a flag after the file name (the book has
`argv.mts` already: `[ '--max-old-space-size=64' ]` is the symptom) and a trade-off
sentence; for 4.1.9 either save the short-run profile (a 20 ms workload, the output is
a three-line change to `spin.mts`) or drop the claim. Words: +120.

**F-10. Most example sources are never printed, so the walkthrough steps (2.4, 2.5, 2.6)
describe code the reader does not see.** Printed in the book: `versions.mts`, the first
lines of `liveness.mts`, an excerpt of `phases.mts`, `race-io.mts` (without its import).
Not printed: `threads.mts`, `timing.mts`, `builtins.mts`, `trace-tiers.mts` (the whole
subject of 4.1.3), `heap-limit.mts`, `pool.mts`, `net-server.mts`, `unref.mts`,
`ticks.mts` (4.1.7 explains nine lines of output of a 15-line file it never shows;
"tick inside promise B" cannot be checked), `top.mts`, `starve.mts`, `chunk.mts`,
`delay-elu.mts`, `blocked-server.mts`, `per-iter.mts`, `spin.mts`, `top-self.mts`. The
reader must open the repository to follow the text. Fix: print the short ones with their
`// file:` title: `ticks.mts` (15 lines), `top.mts` (3), `starve.mts` (17),
`trace-tiers.mts`, `delay-elu.mts` (30) and `blocked-server.mts` (17) at least; the
code is not counted in the prose budget.

### Minor

**F-11. 4.1.8:32 (and glossary, key 4.1.15:138, interview note 9): "The maximum is the 50 ms
block plus the 10 ms resolution" is an overclaim from one run.** The first run printed
`max=59.51` (below 60); `blocked-server.mts` reads `501 ms` for a 500 ms block (not
510); `per-iter interval` reads 109.45 for 100 ms. A sample is the time between two
ticks, so it is the stall plus anywhere from 0 to the resolution depending on where in
the tick interval the stall began. Fix: "the maximum is the block plus up to one
resolution (60.46, 59.51 and 501 ms for a 500 ms block in the saved runs)".

**F-12. 4.1.7:63-70, interview 7 and quiz 6 give `10 ms` for the immediate case as a
fixed number; it is 9 or 10.** Both saved runs print 10; my re-run printed
`immediate: 10 ms timer ran after 9 ms` and the plan's fact 13 said 9. A 10 ms timer
reported as firing after 9 ms is unexplained. Fix: "10 ms in both saved runs, 9 in a
re-run; `Date.now()` differences and timer rounding can put it a millisecond either
side", and make the key answer "about 300, about 300, about 10".

**F-13. 4.1.8:7 and glossary row 169 define delay as "how long after its due time a
timer-driven check ran", but the histogram stores the interval between ticks.** The
next sentences say an idle loop reads about 10 ms, and the lab subtracts the
resolution. The reader meets two definitions of the same number. Fix: "Event loop delay
is how late the loop is. In interval mode the histogram stores the time between two
ticks, which is the resolution plus the lateness, so an idle loop reads about 10 ms and
the lab subtracts it." Same text in the glossary row.

**F-14. 4.1.8:33-34 `percentile means "p99 of the samples"` is circular; `p99` equals
`max` in both outputs without a word.** Fix: "p99 is the value that 99% of the samples
are at or below. With 24 samples it is the largest one, which is why p99 and max print the
same." Words: +20.

**F-15. 4.1.9:31 `fib:1` is a zero-based line number.** `spin.mts` has the title comment
on line 1 and `fib` on line 2; V8's profile numbers lines from 0. The text says "the line
number V8 reports", which a reader checking `spin.mts` will not match. Also
"start-up work such as `__require`" is stated as fact; the origin of `__require:7` was
not traced (probably the type-stripping loader). Fix: "V8 counts lines from 0, so `:1` is
line 2 of `spin.mts`" and "`__require` (not traced; it appears with a few samples in
every saved profile)".

**F-16. 4.1.2:5 uses "ABI" undefined; `modules` and `napi` are printed and never
explained.** "a native module built for another ABI", "Whether an addon loads depends on
`modules` and `napi`". Fix: one clause: "ABI (the binary interface a compiled addon is
built against; `modules` 147 is Node's own number for it, `napi` 10 the version of the
stable Node-API)". Words: +25.

**F-17. 4.1.4 / quiz 4: "why did `mixed` not list the pending `readFile`?" has no
explanation in the text, and the text never says a pending request still keeps the
process alive.** 4.1.4:35-36 only observes it; the key answer (4.1.15:50) restates the
observation. I re-ran: `readFile` and `fs/promises.readFile` pending both leave
`getActiveResourcesInfo()` at `[ 'Timeout' ]`. Fix: reword the quiz item ("which of the
three did `mixed` list?") or add "the book did not find out why; the process still
waits for the read" if true (it does: a script with only a pending `readFile` runs the
callback). Add the nine-word sentence that an active request also keeps the loop alive.

**F-18. Block titles break the style-guide excerpt rule and some blocks are not runnable
as printed.** 4.1.4:18 and 4.1.5:32 use `// file: ... (first lines)` and
`// file: ... (the callback)` where the guide wants `// excerpt:`. 4.1.5's block is not
a subset of `phases.mts` (it drops `server.close()` and the nesting). 4.1.6:16 titles
`race-io.mts` as the whole file but omits `import { readFile } from "node:fs";`, so as
printed `readFile` is undefined. 4.1.15:110 prints `$ node --trace-deopt <starter> | ...
| sed` (placeholder, bare `sed`). The `(once)` and `(40 runs, first line counted)`
suffixes on 4.1.6's command lines are not part of any command.

**F-19. 4.1.5:53-60 narrates "then began the next iteration with timers", then 61-68 says the run
cannot tell whether timers come first or after poll.** The guide (fetched) says libuv
1.45.0 runs timers once before the loop and then after poll in each iteration; the
observed order check, close, timers, poll fits both. Fix: "then the timers (the guide
draws timers at the start of the cycle; since libuv 1.45.0 they also run after poll)".

**F-20. Lab files are not byte-identical to the book.** `acme-orders/server/src/
loop-probe.mts`, `server/test/loop-probe.test.mts`, `server/bin/loop-demo.mts` lack the
`// file: acme-orders/...` first line that the book prints and that every other
acme-orders file carries (`src/index.mts:1`, `server/test/core-import.test.mts:1`).
Fix: add the title line to the three files (`loop-demo.mts` keeps its `// Usage:` line
second) and re-run typecheck and tests.

**F-21. 4.1.11:188-189, 194-197: arithmetic and "because" are from other runs.** "About
17 ms (675 ms over 40 slices, a calculation)" uses the first demo's 675 ms, the shown run
printed 639 ms (16 ms). The 25,000-quote what-if gives 171 and 335 ms ("the delay
grows with it"): 335 is twice 171 and is not explained. Fix: use the shown run ("639 ms
over 40 slices, about 16 ms") and say "171 and 335 ms in two runs; the second is about
two slices, not explained".

**F-22. Glossary: bolded terms without rows, and an owned-elsewhere term defined.**
`**Starvation**` (4.1.7:53) has no row (course/glossary.md); `**profile**` (4.1.9:4)
is a bold definition of a term the Part plan gives to 4.10 ("CPU profile"); `**thread
pool**` (4.1.4:55) is bold but defined by 4.2. 4.1.4:10 reads "a **handle and request
(libuv)** are the two kinds of work" (the glossary key leaks into the sentence). Fix: add
a `starvation` row; un-bold `profile` and `thread pool` (use plain words and the
forward reference); write "a **handle** ... and a **request** ...".

**F-23. 4.1.13:34-37 / ex-tiers: the starter forbids what the solution does, and the
exercise never says how to see the bailout.** The starter says "Do not edit lineTotal's
arithmetic"; the solution (`solutions/ex-tiers/tiers.mts`) drops `?? 0` and makes
`discountMinor` required. The exercise says "check with `grep -c 'bailout.*lineTotal'`"
without `node --trace-deopt` (4.1.3 says it did not run `--trace-deopt`; 1.9.5 owns it).
Fix: keep `?? 0` in the solution (still 0 bailouts, check by re-running), and write
"`node --trace-deopt examples/4.1/exercises/ex-tiers/tiers.mts | grep bailout`".

**F-24. 4.1.12 case 1: the "fix" is a 600 ms busy poll that still reads `elu 1.00`.** The
text says so and the lesson (delay, not ELU, tells them apart) is the point, but the diff
presents `setImmediate(poll)` as the fix while the prose says "yield, or use a timer".
Fix: one sentence: "`setImmediate` polling is still a busy wait; wait for the cache's
own event or a timer when there is one". Words: +20.

**F-25. 4.1.12 case 3 and 4.1.8:67-69: "the docs do not explain this" is honest, but the
extent is knowable.** In a scratch run (60 ms block, 20 trials each): gap 0 ms recorded
0 of 20, gap 1 ms 9 of 20, gap 3, 5, 8, 12 and 30 ms 20 of 20. So the blind spot is a few
milliseconds after `reset()`, consistent with the first tick after a reset recording
nothing (an inference; the docs say only "resets the collected histogram data"). The lab's
`report()` calls `reset()` at the end of every window, so a block that starts within a
few ms after a report is invisible; the lab's Pitfalls do not say it. Fix: add to 4.1.11
Pitfalls: "a stall that begins within a few milliseconds after `report()` is not
recorded" and in 4.1.8 "a block that starts within a few ms; 30 ms was enough in these
runs". Words: +30.

**F-26. 4.1.15:20 and :134 overclaim.** The cheat sheet says `fs yes, sockets no` after
one `readFile` run; 4.1.4's text only supports "`readFile` yes, plain HTTP request
handling no" (the full list is 4.2's). Interview note 7 says "The loop never reaches
timers: 300, 300, 10 ms" although the `immediate` case did reach timers (10 ms). Fix:
"`readFile` yes, plain sockets no (full list: Chapter 4.2)"; "for ticks and microtasks the
loop never reached timers (300, 300 ms); for immediates it did (10 ms)".

**F-27. 4.1.3:46-57: `heap limit 8288 MiB` is machine-dependent and is not said to be.**
The default limit depends on the machine's memory; a reader gets a different number. Also
the three `took` numbers (F-8) are never explained. Fix: "without the flag it printed
8288 on this machine; the default depends on available memory".

### Nit

**F-28.** Prose lines over 90 characters (no rule fails; 20 lines): 4.1.1:7,15;
4.1.3:33,66; 4.1.4:68; 4.1.5:57,61,83,84; 4.1.6:58; 4.1.7:36,70,76,79; 4.1.8:50;
4.1.9:38; 4.1.11:196; 4.1.12:9 (141 characters); 4.1.15:29,37. Several are the result of
sentences appended to wrapped paragraphs without re-wrapping; reflow.

**F-29.** 4.1.5:21 puts parentheses and a semicolon in the ASCII figure; the style guide
lists `+ - | / \ < > ^ v * =` and letters (check-book does not flag it). Reword the
note as `idle and prepare sit before poll, internal`.

**F-30.** 4.1.1 has 26% list lines (the six-question list), above the 25% cap. Fold the
six questions into two sentences or drop the numbers. 4.1.14 is 28% (inherent to a
question list) and 4.1.15 56% (answer key lists): consistent with earlier chapters.

**F-31.** 4.1.4:3 "Why does a script with one timer wait, and one without exit?" reads as
garbled; "...and one without a timer exit at once?".

**F-32.** `examples/4.1/probe-lab-a.sh` echoes `== 4. four spellings` while running five
(output file line 20); the book says five. Fix in the script and re-save both output files
(or leave the saved line and change the book to "five").

## Plan-versus-run discrepancies

Handled consistently: ELU 0.498 against the plan's 0.501, worst delay 501 against 496 ms,
per-iteration counts (9 and 4), blocked p99 range 638 to 712, `race.cts` instead of
`race.cjs`, the `between.mts` replacement by `phases.mts`. All quote saved files.
Handled inconsistently: (a) plan fact 11's between-callbacks demonstration was dropped but
the claim and a cross-reference to it stayed (F-1); (b) plan fact 13's `9 ms` for the
immediate case was replaced by the saved `10` with no mention that a run gives 9 (F-12);
(c) the ES module top-level order was observed, found to disagree with the docs, and left
as "neither" without the one experiment that explains it (F-2); (d) plan fact 3's
`setsid`/pid lesson is applied in the probe scripts (checked: they wait for specific pids).

## Verified OK

- All 15 files exist, headings follow the guide (`# Chapter` only in 4.1.1, one `##` per
  file, `###` unnumbered), the chapter opens with the `::: version` box and values match
  `course/versions.md` and `probe-versions-output.txt`; 12 interview questions with
  follow-ups, 9 quiz questions with no answers shown, 6 exercises in 2/2/2 tiers; every
  quiz and interview item has an answer in 4.1.15 and each answer matches the saved
  output it cites (quiz 1 `S N P T` re-run here;
  2 `11`/`4`; 3 `2`; 5 first `not a phase: nextTick`, last `poll: readFile callback`;
  6 `300, 300 (301), 10`; 7 `638.02` against `21.2` with equal 0.95; 8 `40`; 9
  `fib:1 876 samples (96.9%)`).
- Forward references resolve (`check-refs`: 0 broken) and use "Chapter" for unwritten
  chapters; no "the plan", "decision" or planning words in reader text; no hype or filler
  words; no emoji; every code block has a language tag; no code line over 90 characters
  (check-book); examples are strict TypeScript and type-check; the `.cts` example is in
  `examples/tsconfig.json`.
- Probe-block convention: only the first `$ bash examples/4.1/probe-*.sh` line is typed;
  the following `$` lines are echoes printed by the script (checked against each `.sh`).
- Figure 4.1.1 matches the guide's diagram (timers, pending callbacks, idle and prepare,
  poll, check, close callbacks) and its caption follows the fence.
- Glossary rows exist for the Part plan's 4.1 terms (Node.js runtime, V8 as embedded,
  libuv, core module, binding, native addon, `process.versions`, event loop phase, poll
  phase, `setImmediate`, `process.nextTick`, microtask drain, event loop delay, ELU) and
  for handle and request, active handle and `beforeExit`; `binding (Node.js sense)` is
  distinct from 1.1.3's.
- No term owned by another chapter is defined here other than the three in F-22; JIT
  tiers are cross-referenced to 1.9.5 (decision 3), not redefined.
- Docs-quoted sentences and version facts (see check 6) are present as quoted; the book
  does not use `docs.libuv.org` and says so.
- Lab: `tsc -p server` and test glob edits exactly as printed; counts 306, 307, 310 and 4
  reproduce; the self-reference and `#lib/*` evidence reproduces; `test:compiled` is
  untouched and the book says it was not run.
- Probe scripts wait for specific pids, check ports before starting, and leave nothing
  behind (checked: no node process left after the clinic, libuv and loop probes).
- `git status` was clean after every run in the working tree (all runs were in the
  scratch copy); this file is the only addition.

## Resolution

Fixed 2026-12-20 by the fix agent on `claude/part-04-nodejs`, Node.js 26.14.0 (`node -v`
printed `v26.14.0`). Each finding was re-run before it was changed; all 32 held (none
rejected). New saved runs, each run twice (`-output.txt` and `-output-run1.txt`):
`probe-between` (F-1, F-2), `probe-tty` (F-3), `probe-reset-gap` (F-25),
`probe-starve-immediate` (F-12), `probe-cpu-prof-short` (F-9). Re-saved after the fixes
they touch: `probe-lab-a` (F-32), `tiers-bailout` (F-18, F-23), `exercises-output` and
`solutions/solutions-output` (F-23; the solution's timing numbers changed, the book now
quotes the new files: `timerLoop` 0.0050, `slice 10 ms` 0.2 ms, 15 ms slices 15.4 to
29.6). Chapter prose is 6,982 words by `node scripts/word-count.mjs` (cap 7,000); the
fixes net added 638 words (6,344 before), after tightening older sentences. Every `//
file:` block in 4.1.x is byte-identical to its file (checked by script, 0 differences),
acme-orders included.

| Finding | Result | Where | What was done |
| --- | --- | --- | --- |
| F-1 | fixed | 4.1.7, `between.mts`, `probe-between.sh`, glossary | Printed the 15-line demo and its output (`timer 1`, `tick from timer 1`, `promise from timer 1`, `timer 2`, then `immediate 1`, its tick, `immediate 2`; two identical runs). Dead reference removed; glossary row now cites the demo. |
| F-2 | fixed | 4.1.7, 4.1.15 caveats, version box, glossary, `top-await.mts` | Reproduced the flip: `top.mts` prints `nextTick` first, `top-await.mts` (`await 0;` last) prints `promise, microtask, nextTick`, as the process page says. The text no longer says "contradicts"; it gives both outputs, says the module-with-`await` reading is untested, notes that a `-e` module printed `promise` first without `await`, marks it version-sensitive and keeps "rely on neither". |
| F-3 | fixed | 4.1.4, 4.1.12 case 4, quiz 4, key 4, `liveness.mts`, `stray-interval.mts`, `probe-tty.sh`, glossary `TTYWrap; PipeWrap` | Reproduced with `script -qec` (`cleared: [ 'TTYWrap', 'TTYWrap' ]`). Found the same for a pipe (`PipeWrap`), so both are filtered, with a comment. `probe-tty.sh`: stdout a file `[]`, a pipe `[ 'PipeWrap' ]`, a pseudo-terminal `[ 'TTYWrap' ]`; filtered `liveness.mts` prints the same four lines in all three. Quiz 4 reworded. The clinic probe was not re-run: the filter does not change its piped output, and its saved numbers are quoted. |
| F-4 | fixed | 4.1.4 | The diagnosis is now a late `unref()`ed timer as in `stray-interval.mts`; `beforeExit` is named as the sign the loop did empty. |
| F-5 | fixed | 4.1.5 | "an order that is usually the same but is not guaranteed". |
| F-6 | fixed | 4.1.13, 4.1.15 | `SOLUTION=1` is explained in 4.1.13 (three typed commands) and 4.1.15; the key's commands are printed as typed (`SOLUTION=1 node ...`); starter and solution of `check-tiers` are separate lines. |
| F-7 | fixed | 4.1.15 | One explanation each: 7 plus 1 threads (pool created at the first read, sized by the variable); `timerLoop` above `sleeping`, `spinning` 1.0; why `immediate` before `timeout` and ticks before promises; slice size follows the delay (the 29.6 value is marked unexplained). |
| F-8 | fixed | 4.1.3 | Pasted `took 0.001, 0.257, 0.007 ms` (probe-v8-output.txt:11); the three numbers are not read (the book says so; `0.655` in one run); wrapped lines reflowed. |
| F-9 | fixed | 4.1.2, 4.1.3, 4.1.8, 4.1.9 | 4.1.2 and 4.1.3 got symptom, diagnosis, fix and trade-off (4.1.3 uses `argv.mts`; `--single-threaded` gives `kSynchronous`). 4.1.8's three traps each have a symptom and fix. 4.1.9's short-run mistake is now run: `spin-short.mts` (`fib(20)`) gave 28 samples, `__require:7` 9 (32.1%), `fib` not in the top three; second run 27 and 10. Not added: a realistic Acme Orders example in each of 4.1.2 to 4.1.7 (word budget; the production-shaped examples are 4.1.8, 4.1.11 and 4.1.12). |
| F-10 | fixed | 4.1.2 to 4.1.9 | Printed in full, with their `// file:` title: `ticks.mts`, `top.mts`, `top-await.mts`, `between.mts`, `starve.mts`, `trace-tiers.mts`, `delay-elu.mts`, `blocked-server.mts`, `spin.mts`, `liveness.mts`, `phases.mts`, `race-io.mts`; an excerpt of `threads.mts`. Still not printed (each is explained by its own output): `timing.mts`, `builtins.mts`, `heap-limit.mts`, `pool.mts`, `net-server.mts`, `unref.mts`, `chunk.mts`, `per-iter.mts`, `top-self.mts`. |
| F-11 | fixed | 4.1.8, 4.1.15 note 9, glossary | "the block plus up to one resolution" (60.46 and 59.51; 501 ms for a 500 ms block). |
| F-12 | fixed | 4.1.7, 4.1.15 (cheat sheet, quiz 6, note 7), glossary `starvation` | 30 runs of `starve.mts immediate` printed 9 in 14 and 10 in 16 (second set 16 and 14); "9 or 10" and "about 10" everywhere. |
| F-13 | fixed | 4.1.8, 4.1.15 note 8, glossary | "How late the loop is"; in interval mode a sample is resolution plus lateness, an idle loop reads about 10 ms, and a probe subtracts it. |
| F-14 | fixed | 4.1.8 | p99 defined as the value 99% of the samples are at or below; with 24 samples it is the largest, so it equals max. |
| F-15 | fixed | 4.1.9 | "V8 counts lines from 0, so `:1` is line 2 of `spin.mts`"; `__require` "was not traced". |
| F-16 | fixed | 4.1.2, glossary `ABI` | ABI defined at first use; `modules` and `napi` explained. |
| F-17 | fixed | 4.1.4, quiz 4 and key | Quiz asks which of the three `mixed` listed; the text says the book did not find out why the read is absent, and that an active request keeps the loop alive (the `readFile` callback of `phases.mts` ran). A single unsaved run printed `FSReqCallback` in `mixed` once; 50 later runs (30 to a file, 20 to a pipe) never did, so it is not claimed. |
| F-18 | fixed | 4.1.4 to 4.1.6, 4.1.15 | Blocks that claimed a whole file now are the whole file (`phases.mts`, `race-io.mts` with its import and title suffix, `liveness.mts`); no `(first lines)` or `(the callback)` titles left; the `sed` placeholder is gone from the key and from `tiers-bailout.sh`; the `(once)` suffix is explained as the probe's note. |
| F-19 | fixed | 4.1.5 | The narration says "the timers" and points to the paragraph that gives both placements (guide diagram, libuv 1.45.0 text). |
| F-20 | fixed | `acme-orders/server/{src/loop-probe.mts,test/loop-probe.test.mts,bin/loop-demo.mts}` | Added the `// file: acme-orders/...` first line (the `// Usage:` line stays second); typecheck exit 0, `npm test` 310 pass, `node --test server/test/` 4 pass. |
| F-21 | fixed | 4.1.11 | "639 ms over 40 slices, about 16 ms"; 171 and 335 ms stated, the second "about two slices, not explained". |
| F-22 | fixed | 4.1.4, 4.1.9, glossary | `starvation (event loop)` row added; `profile` and `thread pool` no longer bold; "a **handle (libuv)** ... a **request (libuv)**" with the glossary row renamed. |
| F-23 | fixed | `solutions/ex-tiers/tiers.mts`, 4.1.13, 4.1.15 | The solution keeps `?? 0` and the optional field (3 runs: 0 bailouts, sum 3009000); the exercise gives `node --trace-deopt <file> \| grep -c 'bailout.*lineTotal'`. |
| F-24 | fixed | 4.1.12 | "`setImmediate` polling is still a busy wait; use the cache's own event." |
| F-25 | fixed | 4.1.8, 4.1.11 Pitfalls, 4.1.12 case 3, glossary, `reset-gap.mts` | 60 ms block after a gap, 20 trials each: 0 of 20 at 0 ms, 19 and 17 of 20 at 1 ms, 20 of 20 from 3 ms (two runs). The text says "within a few milliseconds", not 30; the first-tick explanation is not repeated as a claim. |
| F-26 | fixed | 4.1.15 | "`readFile` yes, plain sockets no (full list: Chapter 4.2)"; note 7 separates ticks and microtasks (300) from immediates (about 10). |
| F-27 | fixed | 4.1.3 | "8288 on this machine; the default depends on the memory available". |
| F-28 | fixed | all 4.1.x | Paragraphs reflowed; no prose line over 90 characters (awk over the 15 files, 0). Code lines were already within 90 (check-book). |
| F-29 | fixed | 4.1.5 | Figure note is `idle and prepare sit before poll, internal`. |
| F-30 | fixed | 4.1.1 | The six questions are two sentences' worth of running text; 4.1.14 and 4.1.15 keep their lists, as in earlier chapters. |
| F-31 | fixed | 4.1.4 | "one without a timer exit at once?". |
| F-32 | fixed | `probe-lab-a.sh`, both saved outputs | Echo says "five spellings"; step 5 is labelled "(Lab B included)" and prints 310 (it printed 307 before Lab B existed), and 4.1.10 says so. Two runs, identical. |
