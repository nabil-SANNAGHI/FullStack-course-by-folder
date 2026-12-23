# Review — Chapter 4.6 EventEmitter, Async Hooks & AsyncLocalStorage

Reviewed 2026-12-21 on branch `claude/part-04-nodejs` (HEAD 335fe6c), Node.js 26.14.0
(`node -v` printed `v26.14.0`), 4 CPUs, Linux x86_64, root. The reviewer edited no book,
example, acme-orders or course file; `git status` was clean after every probe. Scratch
scripts, a scratch copy of `acme-orders` (`src`, `server`, `web*` copied, both
`node_modules` symlinked; used for the mutants, the typing check and the edge probes) and
the fetched docs lived in the session scratchpad. CPU burners were
`timeout N node -e 'for(;;){}'`, eight of them on 4 CPUs, killed by pid (`pgrep -af
'for\(;;\)'` found none left after each batch); no `pkill`, no bare `wait`, no port
opened. Memory probes ran as `env -u NODE_OPTIONS ... --expose-gc` under `timeout`. The
docs were read as the full pages `nodejs.org/docs/latest-v26.x/api/{events,async_context,
async_hooks,diagnostics_channel,cli}.json` (not a summary) and walked with a script that
prints each entry's `meta.added`, `meta.changes` and `stability`.

Verdict: **ready after fixes.** The evidence base is good: 487 of the 534 `text`-block
lines are lines of saved files (the other 47 are 30 command lines and the 17 lines of the
cheat sheet and checklist); 30 of 33 fenced code blocks equal their files byte for byte;
all 38 deterministic commands re-ran to the printed text (idle and under load) except the
labelled samples; every `::: version` entry and every docs quote I could find matches the
v26 pages, with two imprecisions (F-8, F-9); all gates pass (380 and 74 tests); the 12 new
tests passed 10 of 10 idle and 10 of 10 loaded runs; the saved mutant tables reproduce
byte for byte; all six starters fail, all six solutions pass, idle and loaded. What is
open: three major findings (the quiz prints its own answers; the lab's "a listener bug
cannot hurt the put" claim is false for an async rejection and for a throwing `'error'`
handler and says nothing of either; a mutant that emits for a failed put survives), thirteen
minor, five nits. No finding blocks Chapter 4.7; F-12 (the "emitter's context" wording)
should be fixed before 4.7 copies it.

Counts: blocker 0, major 3, minor 13, nit 5 (21 findings).

Word budget: `node scripts/word-count.mjs` gives 5,833 prose words for Chapter 4.6 (plan
5,920, Part plan 6,400, cap 7,000): 1,167 free. Applying every fix below adds about 330
words (F-1 -25, F-2 +70, F-3 +30, F-5 +15, F-6 +10, F-8 +20, F-9 +10, F-11 +60, F-13 +50,
F-14 +25, F-15 +15, F-17 +30 (optional), F-18 +40), ending near 6,160. No cut is needed;
three optional ones are named at the end.

## Checks run and results

1. **Pasted outputs against saved files.** A script took every line of every `text` block
   of the 16 sections (534 lines) and looked it up in every `*.txt` and `*.ndjson` under
   `examples/4.6/` (after `trimEnd`). Not found: 30 command lines (`$ ...` and their
   `\` continuations) and the 17 lines of the 4.6.16 cheat sheet and checklist. No
   output line is missing. A second script found no prose line ending in `:` or
   `,` whose next block is missing (the 4.6.3 failure mode): all 16 sections clean.
   Every `$` block that can run was then **run as printed** from the repo root (38 blocks:
   every example mode, the `for m in ...` loops, the `--no-async-context-frame` pairs, the
   `sed -f trim.sed` crash cases, `leakmem` with `env -u NODE_OPTIONS`) and compared with
   the printed text after normalising `(node:PID)`, trailing spaces from `fold`, and the
   random 4-hex request-id suffix: identical except the labelled samples (the `cost` block,
   see 4), `npx tsc -p server` (needs the scratch file, see F-5) and `lab-b-demo` (must run
   from `acme-orders`, as the section says; from there it matched, 25 of 25 runs, idle and
   loaded, same four lines). The 10 `grep`/`head`/`tail` clinic and answer-key commands
   (4.6.13, 4.6.14, 4.6.16 incl. `probe-stability.sh`, which re-fetched the live docs) gave
   the printed lines. The same 38 blocks run twice more under 8 burners: identical, except
   `leakmem.mts off` printed `arrayBuffers MiB 17` once (see F-15).
2. **Numbers and causal claims.** Compared by hand with the saved files: `cost` ranges
   (none 184-217, `run` 427-483, `run`+`getStore` 566-593, hook 553-614, flag `run`
   1,183-1,262, flag `run`+`getStore` 1,491-1,661 across `cost-output.txt`, `-run1`,
   `-run2`: all correct; 427-187 = 240 correct); `leak` rows (11th, 21st with
   `setMaxListeners(20)`, 50 with `0`, `type=order count=11`, `count=6` for the signal);
   `leakmem` 200 and 1 MiB (12 more runs of `off`: 1 MiB each; 6 of `leak`: 200 each);
   `onhwm` 100,000 / 0 pauses and 10 / 1 pause / 0 resumes; `drain` 5 `false`;
   `als` 15 of 15 on both implementations; `lab-a-repeat`, `lab-b-repeat` 10 of 10;
   `lab-a-suite` 374/68, `lab-b-suite` 380/74. Each stated cause ("because") is backed by
   a saved run or labelled an inference ("why is an inference, not run" 4.6.4; "an
   inference" 4.6.4 security line). Unlabelled inference: F-20.
3. **Docs claims** (v26 pages, full text). Matches: `events.on` history (v20.0.0 `close`
   and water marks; v22.0.0 and v20.13.0 "Support `highWaterMark` and `lowWaterMark`
   options, For consistency. Old options are still supported"); `highWaterMark` default
   `Number.MAX_SAFE_INTEGER`, "Supported only on emitters implementing `pause()` and
   `resume()`"; "removes all listeners when exiting the loop"; "not handled until after
   the current execution stack runs to completion"; the 'will allow more listeners to be
   added' and "`defaultMaxListeners` has no effect on `AbortSignal`" quotes; "intentionally
   generic" and "treated as an uncaught exception on `process.nextTick()`"; `getEventListeners`
   "the only way"; `addAbortListener` stable v24.0.0 and v22.16.0, v26.11.0 change;
   `AsyncLocalStorage` stable v16.4.0; `enterWith`, `exit`, `disable`, `withScope` (added
   v25.9.0) Stability 1; `AsyncLocalStorage.bind` and `snapshot` (classMethods) stable
   v23.11.0 and v22.15.0 (added v19.8.0, v18.16.0); `AsyncResource` stable v16.4.0;
   `new AsyncLocalStorage({ name, defaultValue })` v24.0.0; `async_hooks` stability text
   "Experimental. Please migrate away from this API, if you can."; "all
   'uncaughtException' listeners are removed"; "infinite recursion"; the docs' `eid 1 tid
   0` example; `snapshot()` "can replace the use of `AsyncResource` for simple async
   context tracking purposes"; "all events emitted by instances of
   `events.EventEmitterAsyncResource` will run within its async context";
   `diagnostics_channel` stable (v19.2.0), `tracingChannel` "Marked as stable" v26.8.0,
   `boundedChannel` added v26.1.0, Stability 1; `--no-async-context-frame` added v24.0.0
   with the quoted text and "retained for compatibility with Electron"; the string
   `AsyncContextFrame` occurs once in the five pages, in `cli.json` (0 in events,
   async_context, async_hooks, diagnostics_channel). Imprecise or unsupported: F-8, F-9
   and F-10.
4. **Fresh cost run** (idle, `env -u NODE_OPTIONS`, one more sample): none 189, `run` 491,
   `run`+`getStore` 559, hook 770 ns. `run` and the hook fall outside the printed ranges
   (483 and 614), as expected of three-run ranges; the book calls them samples, but the
   cheat sheet and an interview note quote single runs unlabelled (F-15).
5. **Code against files** (script over every fenced block of 4.6.1 to 4.6.16): 33 code
   blocks, 30 start with `// file: <path>` and equal that file; two (`leak.mts`,
   `leakmem.mts`, 4.6.4) carry a title line the file does not have (F-4); one untitled
   block (4.6.12, the typing scratch file, F-5). `text` blocks: no line over 90
   characters. Prose lines over 90: 9 (F-7). In files: `lab-b-demo.mts` line 3 is 105
   characters and 18 lines in the `probe-*.sh` scripts exceed 90 (F-7); no line over 90 in
   the lab modules, the two test files, the fixture, the exercise files or the solutions.
6. **Gates.** Root: `node scripts/check-book.mjs` 566 files, no problems; `node
   scripts/check-refs.mjs` 3,559 references, 0 broken, 174 forward (the 4.6 ones are
   Chapter 4.7, 4.8, 4.10 and Part 07); `npm run typecheck:examples` ok (both tsconfigs);
   `site`: `npm test` 14 of 14. In `acme-orders`: `npm run typecheck` exit 0; `npm test`
   380 pass / 0 fail / 0 cancelled; `node --test server/test/` 74 pass.
7. **Flakiness.** The 12 new tests (6 + 6) in one `node --test` call: 10 idle runs (0.21
   to 0.25 s) and 10 runs under 8 burners (0.51 to 0.67 s): 12 of 12 in all 20. No test
   reads a clock; the only sleeps are `sleep((n + i) % 3)` and `sleep(1)` whose results
   are not asserted. The `server-events` test 2 listens on `process` `'warning'`; it
   passed in all 20. One test prints `(node:PID) Error: listener bug` to stderr in every
   run (the warning under test, F-14). `lab-b-demo.mts` 15 idle and 10 loaded runs: one
   output. The exercise `ex-stream` solution: 10 idle and 5 loaded runs, always `received
   2000; most in flight 16; pauses 222`; `run-all.sh solutions` under load: identical to
   the saved file.
8. **Mutants** (scratch copy; both saved scripts re-run unchanged against it:
   `lab-a-mutants-output.txt` and `lab-b-mutants-output.txt` reproduce **byte for byte**).
   Further mutants, each run against all 12 tests:

   | Mutant | Result | Disclosed? |
   | --- | --- | --- |
   | `enterWith` instead of `run` | 1 fails (the "gone after" test) | yes (4.6.11) |
   | the six saved lab A and seven saved lab B mutants | as saved | yes |
   | `MissingContextError` message changed / `name` removed | **survive** | no (F-13) |
   | `withContext` forgets to `return` | 4 fail | no (fine) |
   | `compact` delegates to a no-op | **survives** | no (F-13) |
   | `logSize` returns 0; `repairedTail` returns `false` | **survive** | no (F-13) |
   | `Symbol.asyncDispose` does nothing | **survives** | no (F-13) |
   | `publish` in `finally` (an event even when the put fails) | **survives** | no (F-3) |
   | a non-`Error` throw not wrapped | **survives** | no (F-13) |
   | `error` emitted without the `listenerCount` check | 1 fails | no (fine) |
   | no `emitWarning` fallback | cancelled by the 30 s timeout, `fail 0` | **yes** ("by timeout (`cancelled 1`)") |

   The listener half of lab A test 5 has no mutant of its own (progress.md says so; the
   book says "None survives", F-13). The timeout-cancelled mutant is honestly disclosed in
   4.6.12.
9. **Adversarial runs** (scratch `edge.mts`, nothing saved in the repository):
   `put` after `close` rejects `the order store is closed`, emits nothing, a second `close`
   is fine (correct; untested); a first listener that throws means the second listener
   never receives the event while the put reports success (F-2); an `'error'` listener
   that itself throws makes `put` reject although the order is stored (`size` 1) (F-2);
   an `async` listener that rejects with **no** `'error'` listener: the put resolves, then
   the process dies, exit 1, `throw er; // Unhandled 'error' event` (F-2); a listener
   that throws a string reaches `'error'` as `Error: plain string` (works); `withContext`:
   assigning to the stored context throws in strict mode, an extra field is copied (a
   cast caller), nested contexts restore (`inner/outer`), a sync throw and an async
   rejection leave no context, `bindContext` made inside a context keeps it when called
   outside, `bindContext` made outside any context gives `undefined` even inside a
   context; the put's caller context is read after the `await` and survives it (twenty
   puts, test 5); `addAbortListener` on an aborted signal ran **after** the call returned,
   not during it (F-8).
10. **Typing check.** In the scratch copy the seven lines of `lab-b-typing-scratch.txt`
    gave exactly the three errors the book lists (full text: `... not assignable to
    parameter of type 'keyof ServerEventMap'`); `emit("order.created")` and
    `on("order.created")` compile, as stated. Disclosed in 4.6.12 and decisions.md.
11. **Exercises.** `bash examples/4.6/exercises/run-all.sh`: six starters exit 1 with
    FAIL lines (e.g. `no listener left after resolve (3)`, `limit 1: 4 of 5 jobs read
    another request's id`, `most in flight 1960; pauses 0`), six solutions exit 0 with
    PASS; the output equals `exercises-output.txt` and, for `run-all.sh solutions`,
    `solutions/solutions-output.txt` (the block printed in 4.6.16). Checks read in full:
    each tests behaviour (the listener count on the emitter and the signal after three
    exits, `using` and a second listener, a nested frame over three concurrent requests,
    five requests through a limit-1 and a limit-2 queue with a peak, 2,000 events and a
    bounded in-flight count with no clock, 100 concurrent logged requests and a token two
    levels deep), so a hard-coded answer fails. Findings: F-16.
12. **Glossary.** 14 rows with `4.6.x` sections, no duplicate term, every bold-defined
    term has a row (`EventEmitterAsyncResource`, `bind`, `snapshot` and `enterWith` sit in
    the `AsyncResource` and `AsyncLocalStorage` rows, as decisions.md item 6 says). Sorting
    is loose in the whole file (55 adjacent pairs are out of order under an
    ignore-punctuation key); the 4.6 rows are in place under that key, except none moved
    out of order by this chapter. Terms first used before a definition or pointer: F-18.
13. **Section anatomy** (lists and tables, teaching steps). Bullet/table lines: 0% in
    4.6.1 to 4.6.14 and 4.6.16, 26% in 4.6.15 (the numbered quiz). Style guide section 2
    steps 7 to 9: 4.6.2 to 4.6.7 and 4.6.10 have Mistakes, Trade-offs, Security and Testing
    lines; 4.6.8 and 4.6.9 have only Mistakes and Testing (F-11). 4.6.15 has 10 interview
    questions with follow-ups; 4.6.16 has 10 interview notes, 9 quiz answers and six full
    solutions (F-1 for the quiz).

## Findings

### Major

**F-1. 4.6.15 prints the answers to its own quiz.** Location: 4.6.15 lines 52-65 (the
`quiz.mts` source and the `text` block with its output) under "Self-check quiz";
questions 1 and 2 at lines 67-68. Evidence: the block prints `two`, `one`, `three`,
`first emit: true`, `count: 2`, `second emit: true`, `other event: false`; question 1 is
"In which order do the three listeners run on the first emit?" and question 2 "What does
each `emit` return?": both answered on the page, and 3 ("Why does `count` print 2?") is
half answered. The brief and the style guide (section 2 item 8) say "answers NOT shown
here". 4.5.15 printed an output only for a "why" question. Fix: keep the source block,
delete the output block (11 lines) and the sentence introducing it, and put the output
block in 4.6.16 "Quiz answers" after answer 3 (it is already saved as a line-for-line
file). Words -25.

**F-2. Lab B's "a throwing listener must not fail the put" holds for one failure shape
of four, and the book says nothing of the other three.** Location:
`server-events.mts` lines 35-44 (comment and `publish`), 4.6.12 lines 50, 88-92 and 172
(test 2), glossary row `withEvents (lab)`. Evidence (`edge.mts`, scratch):
(a) first listener throws, second registered after it: the second never gets the
event, the put resolves (`put ok; size 1`), only the `'error'` listener is told;
(b) an `'error'` listener that throws: `put` **rejects** with its message although
`size` is 1; (c) an `async` listener that rejects while no `'error'` listener is
registered (the default: `ServerEvents` adds none, decisions.md item 4): `put` resolves,
then the process exits 1 with `throw er; // Unhandled 'error' event`, whereas a
synchronous throw in the same position only produces a warning. (c) is the 4.6.3 rule
the chapter taught, but the lab text and the glossary row present `publish` as making the
put immune. Fix (text, +70 words, no code change needed): after the `publish`
paragraph add: "Three failures stay outside this net: a listener that throws stops the
listeners registered after it; an `'error'` listener that throws fails the put; and an
`async` listener that rejects while no `'error'` listener exists ends the process
(Section 4.6.3), because only the synchronous path has the warning fallback." Add them to
the Trade-off line, and change the comment on `publish` to "...so a throwing listener
does not fail it (a throwing `'error'` listener still does)". Optional code change (the
author decides, see the last section): register a default `'error'` listener in the
constructor that calls `process.emitWarning`, which gives (c) the same fallback.

**F-3. No test says a failed put emits nothing; a mutant that emits anyway survives.**
Location: `server-events.test.mts` (six tests), 4.6.12 lines 160-250 and 289-292.
Evidence: replacing `await store.put(order); publish(...)` by `try { await
store.put(order); } finally { publish(...); }` passes all 12 tests (scratch mutant). The
contract an `order.stored` listener relies on is "the order is stored"; the lab tests the
order of events and the context, but not that `put` on a closed store (it rejects `the
order store is closed`, checked by hand, nothing emitted) or any rejected put stays
silent. The seven saved mutants do not cover it and the "Survivor:" sentence names only
the request id read early. Fix: add a seventh test (about 10 lines) to
`server-events.test.mts`:

```ts
test("a put that fails emits nothing", limit, async () => {
  await inStore(async (events, store) => {
    const got: string[] = [];
    events.on("order.stored", (e) => got.push(e.ref));
    await store.close();
    await assert.rejects(store.put(order("R1")), /closed/);
    assert.deepEqual(got, []);
  });
});
```

(`await using` closes again in `inStore`; a second `close` is fine, checked.) Then 13
tests: the baselines in 4.6.12 ("380") become 381 and 75, 4.6.12 Step 3 and 4 blocks,
`lab-b-*` saved files, the glossary row and `lab-b-mutants-output.txt` (add the finally
mutant, now failing 1) are re-saved; 4.6.16 and progress.md quote 380/74 and need the
same change. If the author prefers not to add a test, add the mutant to the survivors
list in 4.6.12 (F-13).

### Minor

**F-4. Two code blocks are not byte-identical to their files.** Location: 4.6.4 line 12
(`leak.mts`) and line 106 (`leakmem.mts`); 4.6.13 mistake 3 quotes `leak.mts:29:12`.
Evidence: the block's first line is `// file: examples/4.6/leak.mts`; the file starts at
`// The listener limit warning.`; a script comparing every titled block with its file
reports exactly these two (the other 30 are equal). The trace line `29:12` is the line in
the file, line 30 in the block. Fix: add the `// file:` line to both files and re-run
`probe-leaks.sh` twice (the `leak-trace` line becomes `30:12`; the 4.6.13 `grep` block
and `leak-trace-output.txt` change), or drop the title line from the two blocks and add
the file name to the sentence before each block. The first is the book's rule.

**F-5. The typing check in 4.6.12 cannot be re-run from the text.** Location: 4.6.12
lines 94-113. Evidence: the seven-line block is untitled (no `// file:`); the printed
command `npx tsc -p server` does not print the shown lines: the probe filtered with `grep
typing-scratch`, `sed` and `cut -c1-82`, and the real output starts `server/test/
typing-scratch.mts(5,18): error TS2345: ...` and is 50 characters longer. The sentence
says "long lines cut" only. Fix: title the block `// file: examples/4.6/lab-b-typing-
scratch.txt` (copy it to `server/test/typing-scratch.mts` first), print the command as
run (`cp ... && npx tsc -p server 2>&1 | grep typing-scratch | cut -c1-110`), and say the
scratch file is deleted afterwards. +15 words.

**F-6. The 4.6.12 demo is explained without its source.** Location: 4.6.12 lines 259-270.
Evidence: "The demo, `examples/4.6/lab-b-demo.mts`: three requests and a fourth put
outside any" is followed by its output (`req-1 PO-1` ... `- PO-4`, `stored 4`); the
source (28 lines) is not printed, so the reader cannot see why `-` appears. Line 3 of
the file is 105 characters. Fix: print the file (a `// file:` block, the long comment
wrapped) before the output block. +10 words, +28 code lines.

**F-7. Prose and script lines over 90 characters.** Location: 4.6.4 line 4 (93), 4.6.12
line 291 (121: a broken wrap in "**Survivor:** reading the request id ..."), 4.6.15 line 9
(115), 4.6.16 lines 167, 185, 210, 236, 275, 317 (91 to 102, the bold first lines of the
six solution notes); `examples/4.6/lab-b-demo.mts:3`, `probe-target.sh`, `probe-leaks.sh`,
`probe-lab-a.sh`, `probe-lab-b.sh`, `probe-cost.sh`, `probe-hooks.sh`, `probe-awaiting.sh`,
`probe-lost.sh` (18 lines, 92 to 142). `check-book.mjs` only checks code blocks, so the
gate passes. Fix: re-wrap the 9 prose lines (script: 4.5.16 F-14 did the same) and wrap
the script lines.

**F-8. `addAbortListener` on an aborted signal: "ran at once" is not what happens.**
Location: 4.6.6 line 105 and the `shapes` mode of `target.mts`. Evidence: the docs' v26.11.0
entry reads "the listener now receives an `abort` event and disposing cancels the pending
call"; a scratch run (not saved) printed `after addAbortListener (sync)` and only then
`listener ran`, and disposing before the next tick suppressed it. The saved output only
shows `late listener ran` after a 10 ms wait, so it does not show the order. Fix: say "ran
after `addAbortListener` returned (the docs call it a pending call; the order is not saved,
not run here)" or add a mode to `target.mts` that prints a line between the call and the
listener and save it twice. +20 words.

**F-9. The 4.6.1 box dates `captureRejections` stability to the wrong entry.** Location:
4.6.1 line 11 ("`captureRejections` is stable since v17.4.0 (docs)"). Evidence: in
`events.json` the constructor option `captureRejections` has `meta.added` v13.4.0 and
v12.16.0 and no stability entry; "No longer experimental" (v17.4.0, v16.14.0) is on
`events.captureRejections` (the global default) and on `Symbol.for('nodejs.rejection')`.
4.6.3 line 170 states the second correctly. Fix: "the `Symbol.for('nodejs.rejection')`
method and the global `events.captureRejections` are no longer experimental since v17.4.0
and v16.14.0; the constructor option was added in v13.4.0 and v12.16.0 (docs)".

**F-10. "The docs ... say `run` should be preferred" is not in the docs for `enterWith`.**
Location: 4.6.8 line 9. Evidence: in `async_context.json` the word "prefer" occurs for
`AsyncLocalStorage` over a hand-built `async_hooks` layer and in the `withScope` note
("For async operations, prefer using `run()`"); the `enterWith`, `exit` and `disable`
entries carry only Stability 1 and the text about the whole synchronous execution. Fix:
"The docs mark ... Stability 1 (experimental); their `withScope` note tells async code to
prefer `run()`."

**F-11. Sections 4.6.8 and 4.6.9 skip steps 8 and 9 silently.** Location: 4.6.8 lines
178-180 and 4.6.9 lines 212-214. Evidence: both end with "**Mistakes:** ... **Testing:**";
there is no Trade-offs and no Security or Performance line, and no sentence says the step
does not apply (style guide section 2: "may not be skipped silently"); the neighbours
4.6.6, 4.6.7 and 4.6.10 have all four. 4.6.8 has the substance for the security line (a
leaked context is another user's id, line 85) and 4.6.9 for performance (the hook cost,
4.6.10) and trade-offs (`snapshot` against `AsyncResource`, line 66). Fix: one line each,
about +30 words per section.

**F-12. "The emitter's context" is wrong wording for a right fact.** Location: 4.6.11
line 184 ("a listener sees the emitter's context"), 4.6.16 line 19 (cheat sheet "the
EMITTER's context"), line 57 (answer 6 "`B`, the emitter's context") and line 382
(interview note 6 "the emitter's or pump's context"). Evidence: 4.6.8 says correctly that
the listener ran "in the `emit` caller's context" and the glossary row says the same;
`lost-context.mts` shows `B` because `bus.emit` was called inside `run("B", ...)`, and
`none` when it was called outside; an emitter has no context of its own. Fix: "the
context of the code that calls `emit`" in the four places. Chapter 4.7 will meet sockets
and `req` emitters whose `emit` callers are the runtime, so the wording matters there.

**F-13. Mutant disclosure is incomplete in 4.6.11 and 4.6.12.** Location: 4.6.11 lines
219-226, 4.6.12 lines 286-292. Evidence: 4.6.11 says "None survives, but no mutant of the
module fails test 6"; but (a) the listener half of test 5 has no mutant that fails it
(progress.md says so, the book does not), and (b) changing the error's `name` or message
passes (the test asserts the class only). 4.6.12 names one survivor; scratch mutants show
`compact`, `logSize`, `repairedTail` and `Symbol.asyncDispose` delegations can be broken
with all 12 tests green, and a non-`Error` throw passing unwrapped also survives. Fix: one
sentence in each, e.g. 4.6.12: "Survivors: breaking `compact`, `logSize` or `repairedTail`
or the async disposal, and not wrapping a non-`Error` throw; `withEvents` delegates
members no test calls." (+50 words). If F-3's test is added, extend it with a `compact`
call (`await store.compact(); assert.equal(store.logSize, store.size)`) to close the
delegation gap cheaply.

**F-14. One lab B test writes a warning to the reader's terminal and the book does not
say so.** Location: 4.6.12 lines 172-190 (test 2) and the Step 3 block (filtered with
`grep`, so the saved output never shows it). Evidence: every one of the 20 runs prints
`(node:PID) Error: listener bug` (plus on some Node setups a `--trace-warnings` hint)
above the ✔ lines. A reader who sees a stack-less "Error" line in a green run may think a
test failed. Fix: one sentence under Step 3 ("test 2 prints `Error: listener bug` on
stderr: that is the warning it asserts"). +25 words.

**F-15. Samples quoted as single numbers.** Location: 4.6.16 line 22 (cheat sheet "run
427 ns, flag off 1,210 ns"), line 389-391 (interview note 8: "the second run gave 184,
483, 1,262"), 4.6.4 line 142. Evidence: the ranges in 4.6.10 are correct, but the cheat
sheet gives the first run's numbers with no "sample" and with "flag off", which reads as
"the flag is off" when it means `--no-async-context-frame`; "the second run" is
`cost-output-run2.txt`, the third file (`-run1` gave 217, 433, 1,183); a fresh idle run
gave `run` 491 and `hook` 770, outside the printed ranges; `leakmem.mts off` printed 17
MiB once under load (the book says 1 MiB, "a sample", "the shape is 200 against about
0"). Fix: cheat sheet "run about 430 to 480 ns, with `--no-async-context-frame` about
1,200 ns (samples)"; "the third run (`-run2`)"; add "17 MiB once under load" to the
4.6.4 sample sentence.

**F-16. Exercise messages hand over the answer; two checks are thinner than the task.**
Location: `check-next.mjs`, `check-stream.mjs`, `check-queue.mjs`, `check-extend.mjs`,
`check-logger.mjs` (the final `FAIL:` line of each), `check-logger.mjs`. Evidence: the
FAIL line of the Challenge exercise 5 is "use events.on with highWaterMark and feed
Readable.from", exercise 4's "capture AsyncLocalStorage.snapshot() in submit", exercise 3's
"{ ...parent, ...fields }"; exercise 1 ("events.once does") is solved by a one-line `once`
wrapper. The checks themselves are behavioural and none is passable by a constant (all 12
runs reviewed), but `check-logger.mjs` redacts at depth 2 only, while the task says "at
any depth" and the solution recurses over arrays too, so a solution that skips arrays
passes. Fix: make the FAIL lines state the symptom ("the buffer grew past 4 x
highWaterMark"), keep the technique in 4.6.16; add one array-nested `token` to the logger
check (+4 lines; the saved outputs change).

**F-17. Plan items dropped without a decision entry; one decision entry is stale.**
Location: `course/plans/chapter-4.6.md` lines 21-31, 582, 622, 511; `course/decisions.md`
item 5 of "Chapter 4.6 plan". Evidence: the plan's forward sentences (React context
comparison in one sentence 2.5.3; Chapter 4.9 "a child process does not inherit a
context"; Chapter 4.10 `getEventListeners` and `--trace-warnings` as leak clues and heap
snapshots; Chapter 4.11 `process.once("SIGTERM")`; Chapter 5.6 NestJS named once) are not
in the book (grep for React, NestJS, SIGTERM, ChildProcess, 4.9, 4.11: no hit; 4.10 only
for profiling); decisions.md does not record dropping them. Item 5 says `executionAsyncId()`
"is 0 at an ES module's top level"; the 4.6.9 section entry and the run (`top level has an
id: true`) say the opposite. Fix: either add the five sentences (4.6.4 gets the 4.10 one,
4.6.7 the React one, 4.6.8 the 4.9 and 4.11 ones; about 45 words in all) or add a
decisions entry saying they were left to those chapters; append a correction to item 5.

**F-18. Terms met before they are defined or pointed to.** Location: 4.6.1 box line 6
("Stability 1" and "Stability 1 (experimental)" in 4.6.8 line 9: never explained; 4.4.8
uses it too, no glossary row); 4.6.1 box line 8 and 4.6.7 box ("`AsyncContextFrame`" named
in the opening box, first explained in the 4.6.7 box); 4.6.7 line 165 and 200 ("custom
thenable": 1.6.3 owns it, no pointer); 4.6.9 box ("`tracingChannel`", "`boundedChannel`"
named with a version, no sentence says what they are). Fix: one clause or pointer each:
"Stability 1 is the docs' 'experimental' level", "(`AsyncContextFrame`, the implementation
named in Section 4.6.7)", "(Section 1.6.3)", "`tracingChannel` wraps a function call in
start, end and error channels (docs; not run)". +40 words.

**F-19. The `probe-stability.sh` printed in 4.6.16 answer 9 shows the cheat sheet's
claim for two of four APIs only.** Location: `examples/4.6/probe-stability.sh` line 8;
4.6.16 lines 68-74. Evidence: the regex lists `bind|snapshot` but matches only
`asyncLocalStorage.*`; the two static methods are under `classMethods` with the text
"Static method: `AsyncLocalStorage.bind(fn)`" (decisions.md item 7 warns about exactly
this), so the output has `enterWith`, `run` and `Async hooks` and nothing for `bind` and
`snapshot`, while the cheat sheet says "Stable: run, getStore, bind, snapshot". The block
also needs network. Fix: walk `classMethods` too and match `Static method`; the output
gains two lines (`... bind ... | stability none`, `... snapshot ...`, with "stable v23.11.0
and v22.15.0" from `meta.changes`); say "needs network" in the sentence before the block.

**F-20. One unlabelled inference.** Location: 4.6.12 line 295 ("a slow listener slows the
put"). It follows from synchronous `emit` before `put` resolves (4.6.2 ran the synchronous
part, `put` resolving after `publish` is in the code), but no run shows it. Fix: "(an
inference from the code, not run)".

### Nit

**F-21. Smaller points.**
(a) 4.6.9 and `docs-promise.cjs`: the CommonJS file is run but not printed, "both forms"
(line 141) points at a file the reader never sees; print the 6-line `.cjs` or say it is
the same three lines with `require`. (b) 4.6.13 says "Five mistakes. No new run": fine,
but mistake 3's `grep 'leak.mts'` prints one line, which depends on F-4. (c) 4.6.12 prose
"typed" in the title and Goal while `emit` and `on` accept an unknown name (disclosed in
the same section; no change needed, listed so 4.7 does not assume a checked `emit`). (d)
`ServerEvents.subscribe` and `once`-style disposal: disposing a subscription made with a
function that was also registered with `on` elsewhere removes one of the two
registrations, which one is unspecified; not worth a sentence. (e) 4.6.5 "Mistakes: `await
once` in a loop over a burst" is shown (missed) but its fix is only in 4.6.5's `on`
example; fine.

## Consequences for Chapter 4.7 (HTTP, Networking & the Fetch API)

1. 4.6 promised, in plain sentences, that **4.7 runs `AsyncLocalStorage` with
   `http.createServer`** (4.6.7 "Not run: the docs' `http` logger (Chapter 4.7)"; 4.6.10
   "plain functions, not `http`: Chapter 4.7"; 4.6.11 "Chapter 4.7 wires it to a server;
   no HTTP ran here") and that it **runs the context across the handler and
   `req.on("data")`** (plan). Nothing in 4.6 is run on a socket, a `req` stream or a
   response event, so every claim about where context survives is for promises, timers,
   pool callbacks, streams of 4.4 and a worker, not for `net`. 4.7 has to run at least:
   `withContext` at the top of the handler, the id read in a `req.on("data")` listener,
   in `res.on("finish")` and after an `await` of `fetch`; the likely loss point is the
   listener on an emitter whose `emit` caller is the runtime (F-12: say "the context of
   whoever calls `emit`").
2. **Reuse, do not rewrite:** `withContext`, `getContext`, `requireContext` and
   `bindContext` in `acme-orders/server/src/context/request-context.mts`; `ServerEvents`
   and `withEvents` in `server/src/events/server-events.mts` (typed `subscribe` returning a
   `Disposable`, F-2's three limits, `emit` and `on` unchecked for names). Baselines for
   4.7's labs: `npm test` 380, `node --test server/test/` 74, or 381 and 75 if F-3's test
   is added; the lab edits no file of 4.5.
3. **Ports** 3651 to 3654 were reserved by 4.6 and never opened; 4.7 should take the next
   unused block (3661 onward) and re-check with `curl` before binding, per the brief.
4. **Built-in channels.** 4.6.9 ends "Built-in channels such as the HTTP ones: Chapter
   4.7" and the version box says `tracingChannel` is stable since v26.8.0 and
   `boundedChannel` experimental; `channel.mts` subscribes to `http.server.request.start`
   but nothing publishes to it, so 4.7 owns the first run of a real built-in channel
   message (and F-18's one-sentence definition of `tracingChannel`).
5. **Servers are emitters.** 4.6.2 shows `process`, streams, `FSWatcher` and `Worker` are
   emitters and 4.6.3 the `'error'` rule: `server.on("error")` for `EADDRINUSE`, `'listening'`
   with `once(server, "listening")` (4.6.5's rule: create the `once` before `listen()`),
   `'clientError'`, `req.on("error")`, `'close'` and `'aborted'`. 4.6.3's `captureRejections`
   (and its "no `'error'` listener means exit 1" half) applies to an `async` request
   listener written with `server.on("request", async ...)`; whether `http.Server` takes the
   option is not run in 4.6 and must not be assumed.
6. **The not-run list 4.7 may inherit:** `AsyncLocalStorage` with `fetch`/undici
   (4.6.7, 4.6.10), library code, TTY output, cost of a request (4.6.10 says the loop
   ratio is not a request's cost), and `EventEmitterAsyncResource` with a socket.
7. **Forward pointers 4.6 did not write** (F-17): 4.9 (a child process does not inherit a
   context), 4.10 (`getEventListeners` and `--trace-warnings`; heap snapshots), 4.11
   (`process.once("SIGTERM")`). 4.7 should not assume the reader has seen them.

## Cuts (optional; none is needed for the 7,000 cap)

The fixes end near 6,160 words, so these are for taste only. (1) 4.6.1 lines 19-22, the
"Questions, each run later: ..." paragraph repeats the section titles of the chapter and
could lose its last two sentences (about 45 words). (2) 4.6.2's closing "Not run:" list
and 4.6.3's "Not run: a throw inside an `'error'` handler, setting the global option to
`true`" (about 35 words together): after F-2 the first of those is a run-and-stated fact
in the lab. (3) 4.6.7 repeats the `impl` names in the box and in "Only the `impl` line
differs" (about 25 words). Total about 105.

## Needs author decision

1. **F-2, a code change or a sentence.** Give `ServerEvents` a default `'error'` listener
   (for example `this.on("error", (error) => process.emitWarning(error))`) so an async
   rejection no longer ends the process and `publish` can drop its `listenerCount`
   branch, or keep decisions.md item 4 ("adds no default `'error` listener") and teach
   the three limits in text. The first is shorter and safer for a server; the second keeps
   4.6.3's rule demonstrated by the lab. Recommendation: text first, code in a later
   edition.
2. **F-3, a seventh lab test** (381 and 75 afterwards) against listing the survivor. The
   review recommends the test; it touches the counts in 4.6.12, 4.6.16, progress.md and
   five saved files.
3. **F-4, which side moves**: add the `// file:` line to `leak.mts` and `leakmem.mts`
   (re-save the trace, line 30) or remove it from the two blocks. Recommendation: add it,
   as in the other 28 files.
4. **F-17, add the dropped forward sentences or record that 4.9, 4.10, 4.11, 5.6 and 2.5.3
   will carry them.** Recommendation: add the three one-line pointers (4.10, 4.9, 4.11);
   skip React and NestJS.
5. **F-16, change the exercise FAIL lines.** They are hints by design in the guided
   exercises; the question is only whether Challenge exercises 5 and 6 should keep them.

## Resolution (2026-12-21)

All 21 findings were worked: 20 fixed, 1 rejected (F-10), none deferred. The needs-author
decisions were taken as recommended: F-2 text first (the default `'error'` listener is a
possible later change), F-3 the seventh test, F-4 the `// file:` line added to both files,
F-17 the three pointers (React and NestJS skipped), F-16 the exercise `FAIL:` lines kept.
Chapter prose is 6,471 words by `node scripts/word-count.mjs` (5,833 before; cap 7,000;
headroom 529: the fixes added more than the review's estimate, mainly the printed
`lab-b-limits` source and output, which are code and text blocks, and the 4.6.4 load
probe). New or re-saved runs, each twice where deterministic (`-output.txt` and
`-run1.txt`): `lab-b-limits` (new), `lab-b-tests`, `lab-b-demo`, `lab-b-repeat`,
`lab-b-typing`, `lab-b-suite` (381 and 75), `lab-b-mutants` (13 mutants, one saved run),
`lab-a-mutants` (8 mutants, one saved run), the `leak-trace` pair (line 30),
`exercises-output` and `solutions-output` (ex-logger), `probe-stability-output`
(two identical runs), and `leakmem-off-load-output` (new, one saved run: load results
vary). Gates: `check-book` (566 files) and `check-refs` (0 broken) pass,
`npm run typecheck:examples` ok, acme-orders typecheck exit 0, `npm test` 381 pass,
`node --test server/test/` 75 pass, site `npm test` 14 of 14, `run-all.sh` 6 FAIL
starters and `run-all.sh solutions` 6 PASS. Every titled block of 4.6.x equals its file
(script); every `text` line that is not a command or the 4.6.16 cheat sheet and
checklist is a line of a saved file; no prose, code, script or saved-output line in the
chapter is over 90 characters.

| Finding | Status | Where | What was done |
| --- | --- | --- | --- |
| F-1 | fixed | 4.6.15, 4.6.16 | The `quiz.mts` source stays in 4.6.15 with "predict what it prints before you run it"; the output block moved to the key after answer 3. |
| F-2 | fixed | 4.6.12, 4.6.3, 4.6.16 (answer 2, checklist, cheat sheet), `server-events.mts` comment, glossary, `lab-b-limits.mts` (new) | Text, no behaviour change: the three failures are run by a saved program (`lab-b-limits-output.txt`: second listener skipped; `put rejected: error listener fails` with `stored: 1`; exit 1 after `put resolved`), printed with its source, and added to the Trade-off line; the comment on `publish` mentions the `'error'` listener. 4.6.3 no longer lists the throwing `'error'` handler as not run. The default-listener option is named as a possible later change; decisions item 4 stands. |
| F-3 | fixed | `server-events.test.mts`, 4.6.12, 4.6.16, progress.md, decisions, saved lab B files | Seventh test: a put on a closed store rejects and emits nothing; it also calls `compact` and reads `logSize` (the review's extension). 381 and 75 everywhere; the publish-in-`finally` mutant now fails 1 test (`lab-b-mutants-output.txt`). |
| F-4 | fixed | `leak.mts`, `leakmem.mts`, 4.6.4, 4.6.13, `leak-trace-output*.txt` | `// file:` line added to both files; `probe-leaks.sh` re-run (two identical runs); the trace line and the 4.6.13 `grep` block read `30:12`. |
| F-5 | fixed | 4.6.12, `lab-b-typing-scratch.txt`, `probe-lab-b.sh`, `lab-b-typing-output.txt` | The scratch block has a `// file:` title (the file gained the line, so errors move to lines 6 to 8); the printed commands are the ones run (`cp`, `npx tsc -p server \| sed -n ... \| cut -c1-82`, `rm`), without a trailing "..."; the text says the scratch file is removed. |
| F-6 | fixed | 4.6.12, `lab-b-demo.mts` | The demo source (comment wrapped) is printed before its output, with a sentence on the `-`. |
| F-7 | fixed | 4.6.4, 4.6.11, 4.6.12, 4.6.15, 4.6.16, `lab-b-demo.mts`, nine `probe-*.sh` | Prose re-wrapped; script lines wrapped (the saved echo strings are unchanged text). No line over 90 in the book, scripts, examples or saved outputs. |
| F-8 | fixed | 4.6.6 | "Ran at once" removed: the run shows the listener ran (after a 10 ms wait; not whether before or after `addAbortListener` returned) and the docs' v26.11.0 entry is quoted. No new mode saved. |
| F-9 | fixed | 4.6.1 | The box says the `Symbol.for('nodejs.rejection')` method and the global `events.captureRejections` are no longer experimental since v17.4.0 and v16.14.0, and the constructor option was added in v13.4.0 and v12.16.0. Re-fetched `events.json` confirms this. |
| F-10 | rejected | 4.6.8 (quote added) | The re-fetched v26 `async_context.json` `enterWith` entry does say "That is why `run()` should be preferred over `enterWith()` unless there are strong reasons to use the latter method"; the review's search missed it. 4.6.8 now quotes the sentence instead of paraphrasing. |
| F-11 | fixed | 4.6.8, 4.6.9 | 4.6.8 gained Trade-off and Security lines; 4.6.9 gained Trade-off (`snapshot` against `AsyncResource`), Performance (the hook cost) and a Security line saying nothing separate applies. |
| F-12 | fixed | 4.6.11, 4.6.16 (cheat sheet, answer 6, interview note 6) | "The context of the code that calls `emit`" (or "pumps the queue"). Old decisions entries keep their history. |
| F-13 | fixed | 4.6.11, 4.6.12, `probe-lab-a-mutants.sh`, `probe-lab-b-mutants.sh` | Lab A: a changed error message and a removed `name` survive (both run, saved); the listener half of test 5 and test 6 have no mutant. Lab B: the new test closes the `compact` and `logSize` gaps (mutants fail); `repairedTail`, async disposal and an unwrapped non-`Error` throw survive (run, saved) and are listed. |
| F-14 | fixed | 4.6.12 | A sentence under Step 3: test 2 prints `Error: listener bug` on stderr, the warning it asserts. |
| F-15 | fixed | 4.6.4, 4.6.16, `probe-leakmem-load.sh`, `leakmem-off-load-output.txt` | Cheat sheet "samples (4.6.10): run 430-480 ns; --no-async-context-frame about 1,200 ns"; interview note 8 names `cost-output-run2.txt` as the third run; the 4.6.4 sample sentence now rests on a saved loaded run (6 of 30 `off` runs at 17 to 77 MiB), not on an unsaved digit. |
| F-16 | fixed (partly by decision) | `check-logger.mjs`, saved exercise outputs, 4.6.16 | The `FAIL:` lines stay as hints (author's decision). The logger check has a `token` inside an array; the starter still fails, the solution passes; the pretty-printed first line and the new row are in the saved outputs and in the 4.6.16 block. |
| F-17 | fixed | 4.6.4, 4.6.8, decisions.md | Pointers to Chapter 4.10 (4.6.4), 4.9 and 4.11 (4.6.8), worded so that nothing unrun is claimed; React and NestJS skipped. A dated correction to item 5 (`executionAsyncId()` was nonzero at the module top level) was appended. |
| F-18 | fixed | 4.6.1, 4.6.7, 4.6.8, 4.6.9, glossary | "Stability 1" explained in the box and a glossary row added; `AsyncContextFrame` points at the stack frame Section 4.6.7 prints (the review said the 4.6.7 box names it; it prints `async_context_frame`); "custom thenable" points to Section 1.6.3; `tracingChannel` and `boundedChannel` are described from the docs (not run). |
| F-19 | fixed | `probe-stability.sh`, `probe-stability-output.txt`, 4.6.16 answer 9 | The script walks `classMethods`; the output has `bind` and `snapshot` ("stable in v23.11.0, v22.15.0"); the page column was dropped to keep lines under 90; the sentence says it needs network access. Two identical runs. |
| F-20 | fixed | 4.6.12 | "(an inference from the code, not run)". |
| F-21 | fixed (a, b), no change (c, d, e) | 4.6.9, 4.6.13 | (a) one sentence says `docs-promise.cjs` is the same code with `require`; (b) the `grep` block depends on F-4 and prints `30:12`; (c) to (e) were listed by the review as needing no change. |
