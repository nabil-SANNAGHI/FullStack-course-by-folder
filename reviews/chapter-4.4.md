# Review — Chapter 4.4 Streams & Backpressure

Reviewed 2026-12-21 on branch `claude/part-04-nodejs` (HEAD ce1c8f0), Node.js 26.14.0
(`node -v` printed `v26.14.0`), 4 CPUs, Linux x86_64. The reviewer edited no book,
example, acme-orders or course file. Scratch scripts and a scratch copy of `acme-orders`
(`src` and `server`, `node_modules` symlinked, used for mutation and adversarial runs)
lived in the session scratchpad; memory probes used `env -u NODE_OPTIONS` and `timeout`;
the 8 CPU burners were started with `timeout 900 node -e 'for(;;){}'` (and a second set
with `timeout 300`) and killed by pid (`pgrep -af 'for\(;;\)'` found none left); no
`pkill`, no bare `wait`, no port opened (the book's own `sources.mts` uses port 0). One
temporary file under `examples/4.4/_tmpchk/` (a `tsc` probe) was deleted at once;
`git status` was clean after every probe. The nodejs.org v26 `stream` page was fetched in
three windows; the last 28,781 characters were not returned, and the answers come from a
summariser, so quotes are limited to what it returned.

Verdict: **ready after fixes.** The evidence base is sound: every result line of every
`text` block that is not a command or the 4.4.15 cheat sheet is a line of a saved output
file (script over 257 `text`-block lines, commands included); all deterministic examples re-ran to identical text; every code
block with a `// file:` line is byte-identical to its file; all gates pass (340 tests);
the 11 new tests survive 10 idle and 10 loaded runs; mutants of both labs are caught
(one by a hang, F-5). What is open: three major problems (a line splitter that rejects
any chunk over 1,024 characters whatever the lines are, a thin answer key with two
solutions given as excerpts, a stability claim the docs history contradicts), twelve
minor ones and three nits. No finding blocks Chapter 4.5, but F-1 must be fixed before
4.5 feeds `lines()` from a file (see "Consequences for Chapter 4.5").

Counts: blocker 0, major 3, minor 12, nit 3 (18 findings).

Word budget: `node scripts/word-count.mjs` gives 5,507 prose words for Chapter 4.4 (plan
6,140, cap 7,000): 1,493 words free. The fixes add about 460 words if all are applied
(F-1 +25, F-2 +300, F-3 +5, F-8 +20, F-9 +20, F-10 +30, F-12 +20, F-13 +40); the chapter
would end near 5,970. There is room; no section needs merging.

## Checks run and results

1. **Pasted outputs against saved files.** A script took every line of every `text` block
   of the 15 sections (257 lines) and looked it up in all `*.txt` under `examples/4.4/`.
   Not found: only the 13 cheat-sheet lines of 4.4.15 (summary, not output). Saved
   figures were then compared by hand: `connect` peaks 27/27, 27/28, 22/18, 185/185 (run
   and run1 files); honour peaks 19.4 and 19.5; ignore 312.6 twice; demo ranges 124 to 132
   MiB and 28 to 29 MiB (four rounds: 124, 132, 127, 124 and 28, 29, 29, 29), times 1,000
   to 1,075 and 1,034 to 1,067 ms (1000, 1011, 1075, 1049 and 1067, 1054, 1034, 1040);
   queue 0 in three runs and 48 in three; stalled writer 10 and 10 pulled; 2790 pulled in
   `ex-gone`. All match.
2. **Fresh re-runs** (to scratch, `cmp` against the saved `-output.txt`): `kinds`,
   `read-modes`, `backpressure`, `ignore-false` (ignore), `connect` pipeline and naive,
   `push-after-false`, `lines` (flush, noflush, tostring, long), `two-buffers`, `life` (six
   modes), `abort-generators` (five modes), `gzip`, `sources`, `exercises/run-all.sh`:
   identical. Different only where the book says the value varies: `honour` peak 19.9 (saved
   19.4 and 19.5), `connect` pipe 24 (27 and 28), manual 20 (22 and 18). `examples/4.4/quiz/`
   has `quiz-output.txt` inside the folder, not `quiz-output.txt` next to the other outputs
   (no book text names it; fine).
3. **Gates.** Root: `node scripts/check-book.mjs` 534 files, no problems;
   `node scripts/check-refs.mjs` 3,383 references, 0 broken, 165 forward (4.4's are the
   planned 4.5 to 4.11, Part 07 and 08); `npm run typecheck:examples` ok (both tsconfigs);
   `site`: `npm test` 14 of 14, exit 0. In `acme-orders`: `npm run typecheck` exit 0;
   `npm test` 340 pass / 0 fail; `node --test server/test/` 34 pass. `git status` clean.
4. **Flakiness.** The three new test files (11 tests) 10 times idle (0.72 to 0.78 s each)
   and 10 times under 8 burners on 4 CPUs (1.5 to 2.0 s each): 21 of 21... that is 11 of
   11 in all 20 runs, exit 0. The six exercise checks under load, three rounds: identical
   output every time (`stalled: produced 4`, `peak unanswered 4, peak queued 2`,
   `2790 pulled`). `read-modes`, `two-buffers` and `abort-generators map` (a 50 ms timer
   against 5 ms ones) under load, six rounds: same text each time. The tests assert
   counts and shapes, never durations. Only F-5 (no timeout on lab A's abort test) is a
   determinism concern.
5. **Mutation runs (scratch copy).** Lab A: huge `highWaterMark` on `Readable.from`
   (stalled test fails), `.slice(header.length)` removed (tests 1 and 2 fail), `signal`
   not passed to `pipeline` (the abort test never ends: `timeout 25` killed it, exit 124,
   F-5). Lab B: `priceStream` calls back at once (tests 1 and 2 fail), no `flush` pricing
   (test 1 fails), decoder `flush` ignoring pending bytes (test 4 fails), totals shifted
   by one (test 1 fails). The tests are meaningful; the queue assertion `deepest <= 1` is
   not trivially passable.
6. **Lab adversarial runs (scratch copy).** Lab A: `batchSize` 0, -1, `NaN`, 1.5,
   `Infinity`, with and without gzip: `RangeError`, sink destroyed (the guard is lazy,
   inside the generator, so it is a rejection, not a throw); empty order list equals the
   header; exact multiple of the batch size and an id with a quote and a newline equal the
   core's text; a sink error at the third write rejects with that error, destroys the
   sink and runs the source generator's `finally`; an already aborted signal pulls 0
   orders; abort with gzip destroys everything and runs the `finally`; an async source
   that throws rejects and destroys the sink. Lab B (stub pool): 5 orders and 3 totals
   rejects `no total for order o3` after 3 outputs; empty input resolves; a rejecting pool
   rejects; abort with a job in flight rejects `AbortError`, stage destroyed, and the late
   pool answer raised neither `uncaughtException` nor `unhandledRejection`; `frameEncoder`
   with quantity `NaN` rejects with the codec's `RangeError`; 50,000 frames in one chunk
   decode in 67 ms; a string chunk `"abc"` fails `input ended inside a frame (3 bytes)`;
   one good frame plus a bad header in one chunk delivers 0 orders (F-9). No bug found in
   the labs; findings F-9 and F-10 are gaps in what the text and tests say.
7. **Book code against files** (script over every block, 26 blocks): 23 titled blocks
   identical, two titled excerpts found in their files, three blocks without a `// file:`
   line (F-6). Prose and code line lengths: F-7 and F-14.
8. **Exercises.** `run-all.sh`: all six starters exit 1 with FAIL lines, all six solutions
   exit 0 with PASS, output identical to `exercises-output.txt`. Checks read in full: each
   tests behaviour (stalled count and full drain; split at every offset and pieces per
   line; `final` seen at `'finish'`; line count and parse equality; window used and
   bounded, order and totals against `pool.run`; abort and pulled-after-gone), so a
   hard-coded answer or an empty solution fails. Findings: F-11 only.
9. **Docs checks** (nodejs.org v26 `stream`, returned text): `writable.write` return value
   sentence (matches 4.4.4); "writing a socket that is not draining may lead to a remotely
   exploitable vulnerability" (matches the 4.4.4 security line); `readable.pipe`
   destination "is not closed automatically" (matches 4.4.7); "resume() without a
   listener ... data will be lost" (matches 4.4.3); `read()` v26.0.0 history row (matches
   the version boxes); `pipeline` destroys all streams "except `Readable` streams which
   have emitted `'end'` or `'close'` and `Writable` streams which have emitted `'finish'`
   or `'close'`"; `finished` "leaves dangling event listeners"; byte default 65,536 and 16,384
   on Windows; `readable.map` and `filter` "Stability: 1 - Experimental"; `Readable.toWeb`,
   `fromWeb`, `Writable.toWeb` "v24.0.0, v22.17.0 Marking the API stable". Contradicted or
   not found: F-3 (`compose` is "v26.2.0 Marking the API stable"), F-4 (`'close'` order not
   documented; `destroy` emits `'close'` "unless `emitClose` is set to `false`"). Not found
   in the returned text and so correctly marked "observed" or "not read" by the book:
   the last-stage async function's return value, `autoDestroy`.
10. **`pipeline` typing claim** (4.4.8:133-135, 4.4.10 code comment, decision 7: "the
    array-plus-options overload fails `tsc`"). The book says "a plan check, not re-run".
    Re-run with a union-typed array `[Readable, Gzip, Writable]` and with
    `[Readable, PassThrough, Writable]`: `error TS2345: Argument of type '[{ signal:
    AbortSignal; }]' is not assignable to parameter of type '[...(PipelineTransformStreams
    ...)[], ..., options: PipelineOptions]'`. The claim holds; it can be stated as run.
11. **Word budget and format.** See above; `check-book` passes; list share per section
    was not an issue except 4.4.15's interview notes (F-2).

## Findings

### Major

**F-1. 4.4.6:32 (`lines.mts`) rejects any chunk longer than 1,024 characters, whatever the
lines are, and the section presents it as a line-length cap.** `transform` appends the
chunk to `held` and tests `held.length > MAX_LINE_CHARS` before it splits on `\n`, so the
test measures the whole buffered text, not the unfinished last line. The saved `long` run
(2,000 characters, no newline) is the only case shown; the false positive is not. Run
(scratch copy of the book's `lines()` with the `flush` mode, one 2,400-character chunk of
200 lines, the longest 11 characters):
```
chunk chars 2400 longest line 11
failed: line longer than 1024
```
Real chunks from a file or socket are 64 KiB (4.4.9: `file Readable: true 65536`), so
the stage as printed fails on ordinary input, and the message says something false. The
security remark in 4.4.6:162-164 ("a splitter with no newline holds everything ... the
cap") is the right idea; the code does not implement it. Fix: split first, then test
what is kept and each completed line:
```ts
const parts = held.split("\n");
held = parts.pop() ?? "";
if (held.length > MAX_LINE_CHARS || parts.some((p) => p.length > MAX_LINE_CHARS)) {
  callback(new Error(`line longer than ${MAX_LINE_CHARS}`));
  return;
}
```
Add a mode `many` (200 short lines in one chunk, expect `rows` of 200) to `lines.mts`,
save two runs as `lines-many-output.txt` and `-run1.txt`, re-save the other four modes
(output unchanged, re-run), paste the block, and keep `long`. The 4.4.15 `ex-upper`
solution has no cap and is unaffected. Words +25.

**F-2. The answer key repeats the 4.3 review's F-6: the interview "model answers" are one
clause each, two of six exercise solutions are excerpts, and a quiz answer does not answer
its question.** The style guide (section 5, items 7 and 10) asks for model answers and
"full exercise solutions". 4.4.14 holds only questions and follow-ups (acceptable: the
answers are in the key); 4.4.15's "Interview notes" (lines 249-259) are ten lines of one
clause (for example "**5.** `pipeline` destroys every stage; bare `.pipe()` destroyed only
`mid`." answers neither "which one" nor why), no teaching step, no trade-off; they are a
list of 11 lines, so the section's non-code lines are mostly list lines (the exemption is
for further-reading links only). Solutions 5 (`ex-window`) and 6 (`ex-gone`) are
`// excerpt:` blocks (4.4.15:214 and :230), and the `ex-window` excerpt ends on an unclosed
`flush(callback) {` line, so the reader cannot see `start`, `emitOldest` or `inFlight`;
the challenge-tier solution is the one that needs the whole file. Quiz answer 9 (line
55) answers "which stages stayed alive" but not "why does `pipeline` avoid that" (the
second half of the question). Fix: (a) rewrite the ten interview notes as two or three
sentences each (what, why, the saved run that shows it; one sentence on a trade-off for
5, 6 and 9) in short paragraphs, not a list; (b) print `ex-window/window-stream.mts` in
full (it is 40 lines) as a titled block, or state in one sentence that the file is in the
repository and the two excerpts are the lines that matter; (c) extend quiz answer 9 with
"`pipeline` destroys every stream that has not finished, so none stays open". Words +300.

**F-3. 4.4.8:118 (version box), `course/versions.md:267` and the 4.4 plan/decision 4 say
`compose` is "stable since v24.0.0 and v22.17.0"; the v26 docs history says otherwise.**
Fetched (stream page, `stream.compose(...streams)` History): `v26.2.0 | Marking the API
stable.`, `v21.1.0, v20.10.0 | Added support for stream class.`, `v19.8.0, v18.16.0 |
Added support for webstreams.` The v24.0.0 and v22.17.0 "Marking the API stable" rows
belong to `Readable.toWeb`, `Readable.fromWeb` and `Writable.toWeb` (returned text). The
book runs none of `compose` and `Duplex.from`, so only the sentence is wrong. Fix:
4.4.8:117-118 to "`compose` is marked stable in v26.2.0 (docs history); `Readable.toWeb`
and `fromWeb`, used in Section 4.4.9, in v24.0.0 and v22.17.0"; correct
`course/versions.md:267` the same way (the fix agent may edit course files; I did not);
note it in decisions. Words +5.

### Minor

**F-4. 4.4.7:11 says `'close'` "is always the last event" after `destroy(error)`.** The
docs sentence returned: `writable.destroy()` "emit a `'close'` event (unless `emitClose`
is set to `false`)"; the page text read says nothing about order against other events, and
the book itself says three lines later that the order of `close` events across streams is
observed, not documented (4.4.7:314). All saved runs show `close` last. Fix: "and `'close'`
follows (observed last in every run here; `emitClose: false` turns it off)". Words +8.

**F-5. Lab A's abort test has no timeout, so a regression hangs `npm test` instead of
failing it.** `export-orders.test.mts` test 3 (file line 133) ends with `await rejected`.
Mutant "signal not passed to `pipeline`": the test never settled (`timeout 25`, exit 124,
no failure line). The 4.4.10 Pitfalls bullet names the hang ("A sink that never destroys
itself would hang the abort test"); lab B and 4.2's pool tests carry `{ timeout: 30_000 }`
for exactly this. Fix: add `const limit = { timeout: 30_000 };` and pass it to tests 3
and 4 (or all four), and say in one clause that a failure then shows up as a timeout.
Words +10. Re-save `probe-lab-a` runs (the test names do not change).

**F-6. Three book blocks have no `// file:` title and the files lack the line:**
4.4.3:16 (`read-modes.mts`), 4.4.5:17 (`connect.mts`), 4.4.5:139 (`push-after-false.mts`).
The walkthrough then talks about "Block 1 ... Block 6" and the file name appears only in
the later `$` line. The style guide (section 8) wants a title comment on every block and
4.4.5's first block is the 80-line source the text explains. Fix: add
`// file: examples/4.4/<name>.mts` as line 1 of the three files and the blocks (outputs do
not change; re-run once to confirm `cmp`), and name the file before the first block in
4.4.3.

**F-7. Prose and format slips.** (a) Prose lines over 90 characters (`check-book` checks
code only): 4.4.3:112 (95) and :113 (135, two sentences on one line), 4.4.5:135 (91),
4.4.12:49 (91), 4.4.15:33 (92), 4.4.15:41 (91); reflow. (b) 4.4.15:31-32 breaks a URL
over two lines (`https://nodejs.org/api/` / `webstreams.html`), which is not a Markdown
link; put the link on one line (reflow the sentence around it). (c) 4.4.15:29 "Fetched
2026-12-21, in three parts by a small model, so not every section was read" is a process
note in reader text; say "Fetched 2026-12-21 in three parts; the last 28,781 characters
of the page were not read" (that is what the reviewer saw). Words 0.

**F-8. `final` is used and never taught.** 4.4.13:27 ("set `closed` in `final`"), the
starter comment ("`final()` (called after the last write, before 'finish')") and the 4.4.15
solution 3 ("`final` runs before `'finish'`") are the only mentions; no section 4.4.2 to
4.4.11 defines the `Writable` option `final(callback)` (the plan names `_final` "named").
Add one sentence to 4.4.4 (after `'drain'`): "`final(callback)` is a `Writable` option
that runs once after the last write and before `'finish'`; call `callback` when the
sink's own cleanup is done" and a glossary row (or cross-reference in the exercise to
4.4.4). Words +20. Run: the `ex-sink` solution already shows `closed` true at `'finish'`.

**F-9. 4.4.11 omits that `frameDecoder` loses the orders decoded before a bad header in the
same chunk.** Run (scratch): one chunk holding one good frame and `ff ff ff ff` rejects
`frame body of 4294967295 bytes` with 0 orders delivered; the decoder (4.3.9) throws from
`push` before returning what it parsed. 4.4.11:332-335 says "A thrown `FrameError` goes to
the callback"; a reader who streams a log expects the good orders first. 4.3's review
F-9 made the same point for the toy parser. Fix: one sentence ("orders decoded earlier in
the same chunk are lost with the error; a reader that needs them would decode frame by
frame") or push before failing; the first needs a saved run (scratch case 8; add it to
`probe-lab-b.sh`). Words +20.

**F-10. Lab paths that work but are untested or unsaid.** All verified in check 6: (a)
the `batchSize` guard (acknowledged in 4.4.10 and 4.4.11 Pitfalls as "no test") exists in
two places, and both are a one-line `assert.rejects`; the guard in `csvChunks` fires on the
first pull (a rejection, not a throw), which the pitfall should say; (b) an error from
the sink (disk full) mid-export, which destroys the source and runs its `finally`, is the
reason to use `pipeline` and is not tested (test 4 covers only a source error); (c)
`priceStream` on a rejecting pool and on a short `totals` array (`no total for order o3`)
are untested: the 4.4.11 text claims a missing total throws and no test runs it; (d)
`this.push` after the stage was destroyed (abort with a job in flight) is "ignored (not
run)": scratch case 4 shows no uncaught error. Fix (minimal, about 30 words and about
25 lines of test, counts to 342 or 343 then): add one test to each lab: lab A, a sink
whose `write` fails on its third call, asserting rejection, `sink.destroyed` and that the
source generator's `finally` ran; lab B, a pool stub returning too few totals,
asserting `/no total for order/`. Update the counts in 4.4.10, 4.4.11, 4.4.15's checkpoint
text, `decisions.md` and `progress.md`. Alternatively state "not tested" for (b) to (d)
as the 4.4.10 text already does for (a).

**F-11. Exercise 5's solution uses `?? NaN`, the idiom 4.4.11 teaches against.**
`examples/4.4/solutions/ex-window/window-stream.mts` has `totalMinor: totals[i] ?? NaN`;
4.4.11:481-482 says "A missing total throws instead of becoming `NaN`". The starter's
`flush` also prices an empty batch when the input is a multiple of the batch size (the
check's 1,000 orders in batches of 10 hit it and pass, because the pool answers a 0-byte
frame with no totals). Fix: make both files throw like `priceStream` and guard `flush`
with `batch.length === 0`; the check is unchanged; re-run `run-all.sh` and re-save.

**F-12. Terms used before definition in 4.4.3.** `readableLength` (block 2 and 6,
4.4.3:171, 214), `readableEnded` and `destroyed` (block 1) are printed before any gloss;
4.4.4:14 glosses `writableLength` and `writableNeedDrain` only. Add to 4.4.3's first
paragraph after `readableFlowing`: "`readableLength` is the bytes or objects waiting in the
buffer, `readableEnded` is `true` after `'end'` and `destroyed` after `destroy()` or an
automatic close". Words +20. (Cross-references otherwise check out: `NDJSON` 3.7.6,
`StringDecoder` 4.3.4, `setImmediate` 4.1.6, `AbortSignal` 1.7.5, `once` "an awaited
event, Chapter 4.6", the libuv pool 4.2.3, `uncaughtException` Chapter 4.6.)

**F-13. Statements not backed by a run or a docs sentence and not labelled.** (a)
4.4.2:124 "**Performance:** a few objects per chunk" (no run; the nearest fact is the
unmeasured per-chunk promise in 4.4.3). (b) 4.4.5:189-191 and 4.4.5:343-345: that `.pipe()`
"calls `pause()` when `write()` returns `false` and `resume()` on `'drain'`" is the
mechanism behind the `.pipe()` run (chunks ahead 2); no docs sentence was read for it:
say "(how `.pipe()` does it is inferred from the run and from the manual version, not read
in the docs)". (c) 4.4.7:294 "an `uncaughtException`, which by default ends the process":
the run installs a handler (`process.once`), so the exit was not observed; label "(docs
behaviour of Chapter 4.8, not run here)". (d) 4.4.8:128-129 "Do not test `signal.aborted`
inside a generator; let `pipeline` destroy it" is advice with no run or source; label as
an opinion with the reason. (e) 4.4.4:173 "Symptom: ... or the process dies" (no run:
`rss` 383.5 MiB was in the plan, not the book; say "or runs out of memory (not run)").
Words +40.

**F-14. 22 lines of example files exceed 90 characters** (CLAUDE.md: code lines at most
90; `check-book` does not read `examples/`): `exercises/ex-gone/cancel.mts:7` (91),
`ex-sink/check-sink.mjs:30` (92), `ex-window/check-window.mjs:13` (95) and `:15` (100),
`ex-window/window-stream.mts:6, 7, 8, 15` (97, 91, 91, 92), the same file in `solutions/`
(`:3, 4, 5, 12`: 97, 91, 91, 92), `solutions/ex-gone/cancel.mts:4` (91), and probe scripts
`probe-connect.sh:20` (93), `probe-lab-a.sh:3, 11, 55`, `probe-lab-b.sh:11, 60`,
`probe-transform.sh:13`, `probe-versions.sh:13, 14` (104, 102). The long ones are import
paths (`../../../../acme-orders/...`) and comments. Fix: wrap the imports over two lines
and the comments; the printed excerpts are unaffected.

**F-15. Glossary order and one missing sort slot.** All 17 rows with `4.4.x` are present
and none is duplicated; every row sits in a sorted place except `premature close` (line
438), which comes before `preload (next/image)` (line 439) and should follow it
(`prel` before `prem`). The Part plan's backpressure row remains 3.7.6's, as decided.

### Nits

**F-16. Plan against run not recorded.** The plan (fact 4) said the three obeying
connections had "a maximum of 1 chunk produced ahead"; the saved runs say 2 (4.4.5 prints
2, correct, with `produced - consumed` defined). `decisions.md` has no 4.4.5 entry (4.4.1
to 4.4.3, 4.4.5, 4.4.12, 4.4.14 and 4.4.15 have none): add one line for 2 against 1, and
for the `compose` correction (F-3).

**F-17. Small wording and hygiene.** 4.4.12:3 says "Four mistakes" and ends on "A fifth";
say "Five". `examples/4.4/exercises/run-all.sh` hard-codes `source /opt/nvm/nvm.sh` (a reader
without nvm sees nothing break, but the line is the author's environment; say so in the
header comment). Lab A test 1 uses `assert.equal(a === b, true)`, which shows no diff on
failure; `assert.equal(a, b)` on two strings prints one (a 10,000-order CSV is long, so
`assert.ok` with a first-difference index in the message is kinder).

**F-18. 4.4.10:240-243 compares like with unlike without saying it.** The `memory` mode
holds 200,000 `Order` objects (`[...orders()]`) plus one string; the `stream` mode holds
neither, and `heapUsed` is sampled once in `memory` (one write) and per write in
`stream`. The text does say "every order alive at once" in the code comment; add one
clause to the prose ("the memory mode's peak includes the orders themselves, which the
stream never holds"). Words +15.

## Consequences for Chapter 4.5 and later

- **`lines()` and files.** 4.5's `createReadStream` feeds 64 KiB chunks; the splitter must
  be fixed (F-1) before the book reuses it on a file, a log or `readline`'s
  alternative. The two-sided mark (65,536 in, 16 out) is shown and can be cited.
- **Frames from a socket.** `frameDecoder` is correct for any chunking (cut at every
  offset, one byte at a time, 50,000 frames in one chunk) but drops good frames before a
  bad header (F-9) and fails on a string chunk only through `ended inside a frame`; 4.7's
  socket section should say it feeds `Buffer`s.
- **The export route (4.7, 7.2).** `exportOrders(orders, sink, { signal })` takes a
  `Writable`; `ServerResponse` is not `instanceof Writable` (run, 4.4.9) but `pipeline`
  accepted it (run). 4.7 can pass `res` and the request's signal; F-5's timeout belongs in
  any test that does so.
- **Pool queue.** `priceStream` bounds the queue at one batch and uses one worker at a
  time (stated in the text; exercise 5 widens it); 4.9's child-process scaling can cite
  the window exercise.
- **Stream errors and logs (4.8).** The labs reject with the original error and destroy
  every stage; nothing logs. 4.8 owns "log the rejection" (named in 4.4.7).
- **Versions.** If `compose` is used in 4.5 or later, cite v26.2.0 (F-3).

## Verified OK

Pasted outputs (every non-command, non-cheat-sheet `text` line saved; four numeric ranges and the
two "two runs matched on every line but the sampled peak" claims re-derived from the
`-run1` files); `write()` false at the fourth 16 KiB write and `falses 3 drains 3`;
312.5 MiB arithmetic (5,000 x 64 KiB = 320,000 KiB); the honour/ignore comparison in
separate processes; `ERR_STREAM_WRITE_AFTER_END`; `push()` after `false` accepted
(`first false at push 16`, `readableLength 20`); the two-buffer probe (7th write, 4 calls,
17 and 4) and its "fits, an inference" wording; `.pipe()` leaves source and sink open and
`pipeline` destroys all three (re-run identical); `pipe-bare` as `uncaught(bad row)`;
`finished` premature close and the callback form; `ABORT_ERR`, the pre-aborted signal, the
last-stage return value `6` (labelled observed); `map` with `concurrency` out of order,
output in order (Stability 1 stated, matches docs); gzip 6,000 to 53 bytes and
`Z_DATA_ERROR` (labelled observed); `res instanceof Writable` false (labelled observed,
docs page not read); the `pipeline` array-plus-options typing claim (check 10);
`::: version` boxes for 65,536 / 16,384 and `read()` v26.0.0; the lab test counts
(329, 333, 337, 340; 23, 27, 31, 34) and the 4.4.10 and 4.4.11 checkpoints; ownership
statements (4.4 teaches no `fs`, no HTTP, no `EventEmitter` beyond "has `.on`"; `process.stdout`
absent; Web Streams only as a bridge); no emojis, hype, "the plan" or writer notes in reader
text (apart from F-7c); chapter heading and version box present and matching
`course/versions.md` except `compose` (F-3); exercises tiers labelled guided,
independent, challenge; exercise commands runnable as printed (`SOLUTION=1` forms run);
lab files named in the text match the repository; imports in the labs use
`"acme-orders"` and relative `.mts` paths with `import type` for types.

## Cuts that free words (for the fix pass)

None needed: the chapter is 1,493 words under the cap and the fixes use about 460.
If the fix pass wants room for F-2's longer answers, 4.4.12's "Not run" sentences and
the repeated "Two runs gave identical output (`...-run1.txt`)" lines in 4.4.2 to 4.4.6
(about 60 words) can go.

## Needs author decision

1. F-10: add the two tests (counts 342 or 343) or state "not tested" for those paths
   (recommended: add them; they cost about 30 words).
2. F-2(b): print `ex-window`'s full file (about 40 lines of code, 0 prose words) or keep
   the excerpts and say so (recommended: print it).
3. F-3: correcting `course/versions.md:267` is a course-file edit (the fix agent's
   job; this review edited none).

## Resolution

Fixed 2026-12-21 by the fix agent on `claude/part-04-nodejs`, Node.js 26.14.0 (`node -v`
printed `v26.14.0`). Author decisions (delegated): add the two extra lab tests for F-10
(and test the `batchSize` guards too), print the full `ex-window` and `ex-gone` solutions
and fill out the interview notes and quiz answer 9 (F-2), correct the `compose` stability
claim to v26.2.0 after re-reading the v26 `stream` page (F-3). 18 fixed, 0 rejected, none
deferred. Chapter prose is 6,528 words by `node scripts/word-count.mjs` (5,507 before; cap
7,000; the interview notes, the answer-key solution text and the lab test text took most
of the 1,021 added). New or re-saved runs, each twice (`-output.txt` and `-run1.txt`):
`lines-many`, `probe-pipeline-typing` (new), `probe-lab-a` and `probe-lab-b` (new tests; the
demo figures changed, see F-10), `probe-transform` (five modes). Re-run and compared
with the saved text (`cmp`, or every line but the sampled peak for `connect`): `read-modes`,
`push-after-false`, the four `connect` modes, `probe-versions`, `exercises/run-all.sh`
(starters and solutions) and the other four `lines` modes: identical. Gates: `check-book`
(534 files) and `check-refs` (0 broken) pass, `npm run typecheck:examples` ok, acme-orders
typecheck exit 0, `npm test` 346 pass (340 + 6), `node --test server/test/` 40 pass, site
`npm test` 14 of 14. Every titled book block of 4.4.x equals its file (script, 26 blocks;
no untitled block left); every `text` line that is not a command or the 4.4.15 cheat sheet
is a line of a saved file; no prose or code line is over 90 characters.

| Finding | Status | Where | What was done |
| --- | --- | --- | --- |
| F-1 | fixed | `lines.mts`, 4.4.6, `probe-transform.sh` | Split first, then test the kept tail and each finished line. New mode `many` (200 lines, 2,089 characters, one chunk): `rows 200`; `long` still fails with `line longer than 1024`. Both saved twice; the other four modes re-run, output unchanged, so no other quote changed (grep of 4.4.12, 4.4.14, 4.4.15 and the exercises). The text says the cap limits a line, not a chunk. |
| F-2 | fixed | 4.4.15, `ex-window`, quiz answer 9 | Interview notes are ten short paragraphs (what, why, a saved run; a trade-off for 5, 6 and 9). `ex-window` and `ex-gone` solutions are printed in full (no excerpt) with a short walkthrough. Quiz answer 9 now says `pipeline` destroys every stream that has not finished. |
| F-3 | fixed | 4.4.8 version box, `course/versions.md`, decisions | The v26 page re-read: `compose` "v26.2.0 Marking the API stable"; `Readable.toWeb`, `fromWeb`, `Writable.toWeb` v24.0.0 and v22.17.0. Box, versions file and a dated decision entry say so. |
| F-4 | fixed | 4.4.7 | "`'close'` follows (observed last in every run here; `emitClose: false` turns it off)". |
| F-5 | fixed | `export-orders.test.mts`, 4.4.10 | All six lab A tests carry `{ timeout: 30_000 }`. Mutant "signal not passed to `pipeline`" now fails the abort test after 30 s (`✖`, one cancelled) instead of hanging; the file was restored (no diff). The text says a regression shows as a timeout. |
| F-6 | fixed | `read-modes.mts`, `connect.mts`, `push-after-false.mts`, 4.4.3, 4.4.5 | `// file:` line 1 in the three files and blocks; outputs re-run and unchanged; 4.4.3 names the file before block 1. |
| F-7 | fixed | 4.4.3, 4.4.5, 4.4.12, 4.4.15 | Long prose lines reflowed (script: none over 90); the stream.html link is on one line; the fetch note reads "Fetched 2026-12-21 in three parts, the last 28,781 characters of the page not read". |
| F-8 | fixed | 4.4.4, glossary | One sentence on `final(callback)` after `'drain'`; glossary row; exercise 3 already points to 4.4.4. |
| F-9 | fixed | 4.4.11, `frame-stream.test.mts` | A fifth frame test saves the case: one good frame plus a bad header in one chunk delivers 0 orders. One sentence says earlier orders in the chunk are lost with the error. |
| F-10 | fixed (decision) | `export-orders.test.mts`, `frame-stream.test.mts`, `price-stream.test.mts`, 4.4.10, 4.4.11, probes | Added: sink error on the third write (rejects, sink destroyed, source `finally` ran); `batchSize` 0, -1, 1.5, `NaN` in both labs (lab A a rejection on the first pull, lab B a throw at construction); stub pool with too few totals (`no total for order o2`); rejecting pool. Counts 329, 335, 340, 346; server tests 29, 34, 40. Text lists what is and is not tested (empty list, abort with a job in flight, real HTTP sink). Probes re-saved twice: demo memory peaks 118, 128, 122, 112 MiB, stream 29 x4, times 979 to 1,121 and 1,077 to 1,132 ms (the old 124 to 132 MiB figures are gone from the book). |
| F-11 | fixed | `ex-window` starter and solution | Both throw `no total for order ...` and the starter guards `flush` with `batch.length === 0`; `run-all.sh` output unchanged (starters fail six, solutions pass six). |
| F-12 | fixed | 4.4.3 | `readableLength`, `readableEnded`, `destroyed` glossed in the first paragraph. |
| F-13 | fixed | 4.4.2, 4.4.4, 4.4.5, 4.4.7, 4.4.8 | (a) "a stream adds work per chunk (not measured here)"; (b) `.pipe()` mechanism marked inferred; (c) `uncaughtException` exit labelled "docs behaviour of Chapter 4.8, not run here"; (d) the `signal.aborted` advice labelled an opinion with its reason; (e) "runs out of memory (not run)". The `pipeline` array typing claim is now a saved run (`probe-pipeline-typing-output.txt`, source `broken/pipeline-array.mts`, `error TS2345`). |
| F-14 | fixed | `examples/4.4/` files and probes | All listed lines wrapped (imports over several lines, comments, echo and `sed` helpers); script over every `.mts`, `.mjs` and `.sh` in `examples/4.4`: none over 90. `probe-versions` output identical. |
| F-15 | fixed | `course/glossary.md` | `premature close` moved after `preload (next/image)`; new row `final(callback)` sorted between `fill` and `FinalizationRegistry`. |
| F-16 | fixed | `course/decisions.md` | Appended: 2 chunks ahead against the plan's 1; the `compose` correction. |
| F-17 | fixed | 4.4.12, `run-all.sh`, `export-orders.test.mts` | "Five mistakes" with the fifth numbered; the header says the nvm line is the author's environment; test 1 compares with `firstDifference` and names the first differing index. |
| F-18 | fixed | 4.4.10 | "The memory mode's peak includes the orders themselves, which the stream never holds." |
