# Review — Chapter 4.3 Buffers, Encodings & Binary Data

Reviewed 2026-12-21 on branch `claude/part-04-nodejs` (HEAD 870591d), Node.js 26.14.0
(`node -v` printed `v26.14.0`), 4 CPUs, Linux x86_64. The reviewer edited no book,
example or acme-orders file. Scratch scripts lived in the session scratchpad; probes that
touch memory used `env -u NODE_OPTIONS` and `timeout`; the 8 CPU burners were started with
`timeout 900 node -e 'for(;;){}'` and killed by pid (`pgrep -af 'for\(;;\)'` found none
left); no `pkill`, no bare `wait`, no port opened. `git status` was clean after every
probe (the two temporary scripts written under `acme-orders/server/` were deleted at once).
The nodejs.org v26 pages `buffer`, `globals` and `worker_threads` were fetched; the
`buffer` page text was only partly returned (first 100,000 of 178,641 characters, plus a
second window that did not contain the sections asked for), so quotes below are limited to
what was returned.

Verdict: **ready after fixes.** The evidence base is sound: every result line of every
`text` block that is not a command or the cheat sheet is a line of a saved output file
(script check); the deterministic outputs re-run to the same text; all gates pass; the new
tests survive 10 runs under 8 burners; the pool's new `dispatch` holds up against my
adversarial script. What is open: six major problems (a wrong fix stated as fact, a lab
decoder that does what the clinic calls the mistake, a source claim the docs contradict,
an unflagged change to 4.2's listings, a codec that claims "each limit checked" but
accepts `NaN` and fractions, a thin answer key), twenty minor ones (among them a glossary
with 13 misplaced rows, F-11) and six nits. No finding blocks Chapter 4.4 from starting,
but F-2 shapes what 4.4 must build on (see "Consequences for Chapter 4.4").

Counts: blocker 0, major 6, minor 20, nit 6 (32 findings).

Word budget: `node scripts/word-count.mjs` gives 6,286 prose words (plan 6,200, cap 7,000):
714 words free. The fixes below add about 505 words if all are applied (F-1 +40, F-2 +70,
F-3 +40, F-4 +25, F-5 +25, F-6 +140 for answer-key model answers, F-7 +30, F-9 +20,
F-13 +5, F-14 +25, F-15 +35, F-21 +20, F-23 +30, small ones +0 to +5); cuts that free
about 120 (see the end) bring the chapter to about 6,670. There is room; no section needs merging.

## Checks run and results

1. **Pasted outputs against saved files.** A script took every line of every `text` block
   of the 14 sections and looked it up in all `*.txt` under `examples/4.3/`. Not found:
   only commands (`$ ...`) and the 4.3.14 cheat sheet (summary). Then 38 numbers were
   compared by hand against the saved files, riskiest first: poolSize 65,536 / half 32,768
   / slab 65,600 / `allocUnsafe(32767)` pooled and `(32768)` not; offsets 1608 and 1864
   (`thread-buffers`); stale count 8,372 (both runs); the 200 MiB `external` 206.7 and
   `arrayBuffers` 202.3, rss 59.6 to 60.1; alloc against allocUnsafe 49.4 / 42.2 and
   50.7 / 40.3 ms (gap 7.2 and 10.4); concat loop 289 / 293 and 10,755 / 12,500 ms and the
   ratios 37 and 43; one concat 1.1 to 5.5 ms; frame sizes 138,890 against 453,891 bytes
   and 11,888,890 for 80 frames; lab B ranges (`run` 872 to 1,041; `runFrame` 874 to 996;
   encode 163 to 192; encode plus `runFrame` 1,037 to 1,186, computed 947+192, 874+163,
   996+190, 965+166; slower than `run` in all four rounds; post 0.03 to 0.07 against 1.39
   to 1.86 ms; build 2.01 to 2.27 against stringify 1.24 to 1.61 ms); 8,372; 3 of 26
   pushes; 27 of 27 and 1000 of 1000; 1,750 and 1,250 U+FFFD of 3,000 bytes; 9 units, 8
   code points, 14 and 18 bytes; `3892314112`; `738263040`; `65534 -2 65279`; quiz and
   key lines; 40 of 152, 184 of 184, 14 of 20; the exercise starter and solution runs; the
   six cursor messages; the guard run (three variants); 329 / 23 test counts; 18 passes.
   All match. The only mismatches are in the findings (F-13, F-17).
2. **Fresh re-runs** (output to scratch, `diff` against the saved file): `views`,
   `encodings`, `base64`, `split-chars`, `endian`, `frame-run`, `stale`, `pool` (with
   `env -u NODE_OPTIONS`), `thread-buffers` (offsets 1608/1864 reproduce), `quiz`, the
   four clinic cases a, c, d and a-fixed, `exercises/run-all.sh` (starters all fail,
   solutions all pass): identical. `memory.mts`: only timings and rss differ (this run
   0.1 ms, 44.7 and 34.0 ms: a gap of 10.7 ms, see F-25). Concat loop re-run at 2000,
   4000 and 8000 chunks: 279, 1,244 and 7,158 ms (F-14).
3. **Gates.** Root: `node scripts/check-book.mjs` 519 files, no problems;
   `node scripts/check-refs.mjs` 3,292 references, 0 broken, 155 forward (4.3's are the
   planned 4.4, 4.7 and 8.11); `npm run typecheck:examples` ok (both tsconfigs); `site`:
   `npm test` 14 of 14, exit 0. In `acme-orders`: `npm run typecheck` exit 0; `npm test`
   329 pass / 0 fail; `node --test server/test/` 23 pass. 4.2's own demo
   (`node server/bin/price-demo.mts`): in place 2,841 ms, sliced 2,697 ms, pool of 4
   1,069 ms, `stats` completed 81: in the shapes 4.2.11 states (sliced is 9 ms under the
   quoted 2,706 to 2,823 range: machine noise). `git status` clean.
4. **Flakiness.** `node --test server/test/` 10 times in a row under 8 burners on 4 CPUs:
   10 of 10, 23 of 23 each, exit 0. The tests assert shapes and bounded polls, never
   durations; each new pool test carries a 30 s timeout. No flakiness finding.
5. **Lab dispatch (adversarial script, `server/adv-tmp.mts`, deleted).** All as intended:
   (1) size 2 pool, seven frames with three pooled slabs between them: `ok`, refused,
   `ok`, refused, refused, `ok`, `ok`, `stats` idle (completed 4); (2) a `run()` payload
   with a function in a line: that job refused, jobs on both sides `ok`; (3) `close()`
   with a running job, a slab and two queued frames: `pricing worker exited`, then three
   `pool is closed`; `runFrame` after close rejects `pool is closed`; (4) flaky worker,
   a crash frame followed by a good frame, a slab and another good frame: `pricing worker
   failed`, `ok`, refused, `ok`, `restarts 1`; (5) `maxRestarts: 0` and a queue behind a
   crash: the two queued jobs reject `pool has no workers`, and so does a later
   `runFrame`; (6) `close()` with a running 30,000-order frame and a queued one: the
   running frame is detached (`true`), the queued one stays attached (`b.detached`
   `false`), as the docs comment promises; (7) a 0-byte frame resolves with no totals,
   a 3-byte frame rejects `frame ends early`. A first version of case 6 died with an
   unhandled rejection because my script attached its handlers after `await close()`:
   my error, not the pool's. No race found. Design notes: F-15.
6. **Book code against files** (script over every titled block). Identical: all
   blocks of 4.3.3, 4.3.6, 4.3.7, 4.3.8, the lab A tests, all seven lab B files,
   `quiz.mts`. Differences: F-17 (comment in `order-frame.mts`; three example files lack
   the title line the book adds; two blocks without a title).
7. **Docs checks** (nodejs.org v26): `buf.slice` "only exists for legacy compatibility",
   `subarray` "should be preferred"; the pool paragraph says "less than `Buffer.poolSize
   >>> 1`" and the next says "less than or equal to half" (the book's "docs disagree, run
   agrees with less than" is correct; `allocUnsafeSlow` also says "less than");
   `Buffer.poolSize` history "v26.3.0 Default raised from 8192 to 65536"; hex truncation
   sentences and `1ag123` / `1a7` examples; base64 "URL and Filename Safe Alphabet"
   and whitespace ignored; `fatal` "not supported when ICU is disabled"; `ignoreBOM`; the
   `stream` option; `encodeInto` returns `read` (code units) and `written`;
   `allocUnsafe` "not initialized ... may contain sensitive data". Contradicted or not
   found: F-3 (pooled buffers are documented on the worker_threads page) and F-7 (no
   latin1 warning found).
8. **Term ownership.** 4.3 teaches no stream (4.4), `fs` (4.5), `crypto` (Part 08; the
   checksum is a byte sum and says hashes are Part 08), no pagination design (7.2).
   `os.endianness()` and `availableParallelism()` carry "Chapter 4.5". Glossary:
   F-11; undefined terms: F-21.

## Findings

### Major

**F-1. 4.3.6:82 gives a "fix" that does not work: `Buffer.from(small)` is cut from the
same pool.** "a long-lived cache entry cut from a pooled buffer holds the whole slab. Copy
it first, for example with `Buffer.from(small)`." A copy that is itself small is allocated
from the pool again, so it still keeps the 65,600-byte slab reachable:
```
$ env -u NODE_OPTIONS node -e 'const b=Buffer.from("x").subarray(0,1);
  console.log(Buffer.from(b).buffer.byteLength, Buffer.from(b).byteOffset>0)'
65600 true
alloc+copy: 1    Uint8Array.from: 1    new Uint8Array(sub): 1    allocUnsafeSlow: 1
```
The same slip sits in the lab: `order-frame.mts` (4.3.9, `createFrameDecoder`) says
`pending = Buffer.from(pending.subarray(consumed)); // copy: do not pin the old data`:
for a remainder under 32 KiB it pins the pool slab instead (the data are still copied,
so the old frame is released, but the comment's claim of freeing is about the old buffer
only; say so). Fix: "copy it into its own block: `Buffer.allocUnsafeSlow(n)` and
`copy`, or `new Uint8Array(small)`; `Buffer.from(small)` of a small buffer lands in the
pool again (`byteLength` 65,600 in `pool.mts`'s style of probe)"; add one line to
`pool.mts` (`console.log("copy of the 1-byte view:", ...)` for `Buffer.from`,
`allocUnsafeSlow`) and save two runs. Reword the lab comment: "copy: the old bytes are
released". Words +40.

**F-2. 4.3.9:193-195 and `createFrameDecoder` do exactly what 4.3.11 case 2 calls the
mistake, and "bounded by the 1 MiB cap" hides how bad it is.** The decoder runs
`Buffer.concat([pending, chunk])` on every `push`; 4.3.9 says "the cost is bounded by the
1 MiB cap, and not measured here", while 4.3.11 (written after) measures the same pattern
at 289 to 12,500 ms and says the fix is collect-then-concat "as the parser in Section 4.3.7
does". Measured on the lab decoder with a header that declares the 1 MiB maximum and the
body arriving one byte per push (scratch script, `createFrameDecoder` from
`order-frame.mts`):
```
chunk 1 B, 20000 B pushed: 110 ms, pending 20004
chunk 1 B, 40000 B pushed: 253 ms, pending 40004
```
Doubling the bytes took 2.3 times as long (quadratic); extrapolated to 1,048,576 bytes
that is about 250 ms x (1,048,576/40,000)^2, roughly 170 s of CPU for one connection
(extrapolation, not run). It is a cheap CPU attack on any socket that feeds this decoder
chunk by chunk, which is how Chapter 4.4 will feed it. After a `FrameError` the decoder
keeps its bytes and accepts more (no "failed" state, unlike the toy), so `pending` also
grows without a bound after a bad frame. Fix (pick one): (a) make `createFrameDecoder`
collect chunks and concatenate only when `held >= need`, as the toy does (the toy's
`FrameParser` is the model; the lab's decoder then needs a remembered `need`); or (b)
keep the code and replace "not measured here" with the two lines above and "Section
4.3.11 shows why the toy does not do this; Chapter 4.4's source feeds this decoder, so
replace it before using it on a socket". Prefer (a) with the toy's early-return test;
the three lab tests already cover partial frames, and a 4th assertion can check that
`pendingBytes()` follows. Words +70 for (b), about 0 net for (a).

**F-3. 4.3.8's version box says the pooled-`Buffer` behaviour is "not found on a docs
page", which is false and contradicts its own first paragraph.** 4.3.8:144-146: "The
pooled-`Buffer` behaviour is shown by these runs, not found on a docs page". 4.3.8:3 and
4.2.6 say it comes "from the docs only". The worker_threads page (v26) states it twice:
"for `Buffer`s created from the internal `Buffer` pool (using, for instance
`Buffer.from()` or `Buffer.allocUnsafe()`), transferring them is not possible and they
are always cloned, which sends a copy of the entire `Buffer` pool. This behavior may come
with unintended higher memory usage and possible security concerns", and under
`markAsUntransferable(object)`: "Node.js marks the `ArrayBuffer`s it uses for its
`Buffer` pool with this". The installed runtime shows the mechanism
(`process.binding('natives').buffer`, Node 26.14.0, `lib/buffer.js`):
```
201   markAsUntransferable(allocPool);
```
So the `DataCloneError` is not "because its `ArrayBuffer` is the shared slab" (4.3.11:54,
4.3.8:123) but because Node marks the slab untransferable; sharing is why. Fix: version
box: "The worker_threads page documents that pooled `Buffer`s are always cloned and that
Node.js marks the pool's `ArrayBuffer` with `markAsUntransferable()`; these runs confirm
it on 26.14.0"; 4.3.11 case 4: "because Node.js marks the pool's `ArrayBuffer`
untransferable". Name the page in Further reading (F-23). Words +40.

**F-4. 4.2.10's four listings no longer match the repository and the chapter that
changed them leaves no note in 4.2.** The user's question: "is the 4.2.10 listing note
present and accurate?" It is absent. `price-worker.mts`, `price-pool.mts`,
`flaky-worker.mts` and `price-pool.test.mts` as printed in 4.2.10 differ from the files
(script: `DIFF at line 2 / 3 / 4 / 7; file 58 / 151 / 25 / 154 lines, book 41 / 132 / 15
/ 117`). The only hint is 4.2.10's pitfall bullet "Chapter 4.3 adds a second input, a
transferred frame", and 4.3.10:8-9 says the 4.2.10 file "is the earlier version of the
file below" (accurate, one direction). A reader who types 4.2.10 gets 4.2's file and
`npm test` 316 in order; a reader who clones the repository at the end of 4.3 sees a
different file under the same title and no explanation in the section they are reading.
Everything the decision log says holds (the seven 4.2 tests, `run`, `PriceRequest` and
`price-demo.mts` are unchanged and passed: 329 of 329, 4.2's demo in shape), so no 4.2
output is stale. Fix: a `::: version`-style note under 4.2.10's Goal (4.2 is closed; this
is a one-sentence edit by the fix agent): "The repository's copies of these files are
extended in Chapter 4.3 (Section 4.3.10); the listings below are the 4.2 versions." Words
+25.

**F-5. The lab codec's "each limit checked" is not true for `NaN` and fractions, and a
silent wrong value in a money field is the worst way to fail.** 4.3.9 Goal: "orders to
bytes and back, each limit checked"; 4.3.5:12 "an out-of-range value throws
`ERR_OUT_OF_RANGE` instead of wrapping". `writeUInt32BE` only range-checks; `NaN` and
`1.5` are not out of range:
```
const x = Buffer.alloc(4); x.writeUInt32BE(1.5); x.toString("hex")  -> 00000001
const y = Buffer.alloc(4); y.writeUInt32BE(NaN); y.toString("hex")  -> 00000000
encodeOrder({ ..., quantity: NaN })  -> accepted, bytes ...0000000000000001
encodeOrder({ ..., quantity: 1.5 })  -> accepted, bytes ...0000000100000001
(Infinity price -> RangeError; -0 -> accepted as 0)
```
Fix: in `writeOrder` add `if (!Number.isInteger(line.quantity) || !Number.isInteger(
line.unitPriceMinor)) throw new RangeError("quantity and price must be integers")` (the
core's `PricedLine` types them as `number`, so the type does not prevent it), add one
assertion to test 5 and one sentence to 4.3.5 ("`write*` checks the range, not that the
number is an integer: `1.5` is truncated and `NaN` becomes 0"). Words +25. Re-save the
Lab A probe (test count stays 6: add the assertion to test 5).

**F-6. The answer key's interview notes and exercise solutions are thin, and one note is
wrong.** The style guide asks for "full exercise solutions" and the interview for model
answers; 4.3.14's interview notes are one clause each (about 130 words for ten answers),
four of the six exercise solutions are one sentence naming the API (ex-flags, ex-u64,
ex-u16, ex-base64url) with code only in files, and the section is 45% list lines
(`pct.mjs`: 25 of 55 non-code lines; the 25% rule exempts only further-reading lists).
Wrong: note 4 "1,250 of 3,000 bytes" (it is 1,250 U+FFFD among 1,750 characters
produced; the follow-up asked how many U+FFFD). Interview 9 asks "Is a binary frame faster
than JSON?" but the evidence compares `runFrame` with `run` (structured clone of arrays);
a JSON-to-worker transfer was never run (the only JSON facts are size and `stringify`
speed, F-24). Fix: write each interview answer as two or three sentences (what, why,
the run that shows it), correct note 4 to "1,250 of the 1,750 characters were U+FFFD",
rewrite note 9 to "not faster here, `run` against `runFrame`; against JSON only the size
(138,890 against 453,891 bytes) and the build time (2.0 to 2.3 against 1.2 to 1.6 ms)
were measured", and give solutions 1, 3, 5 a 3 to 5 line excerpt each (the `writeU16`
switch, the flags lines, the `writeBigUInt64BE` pair). Convert the quiz key from a list
to short paragraphs or accept the list but state it in the summary. Words +140.

### Minor

**F-7. 4.3.3:107-108 attributes an unverified warning to the Buffer page and does not
show the difference.** "`TextDecoder("latin1").encoding` printed `windows-1252`, the web
standard's reading of that label; the Buffer page warns that Node's `latin1` can
differ." The returned Buffer-page text defines `latin1` as ISO-8859-1 (U+0000 to U+00FF,
"truncated" beyond) and contains no warning about windows-1252; the globals page lists
`latin1` only as an alias of `windows-1252` in the full-ICU table. The difference is easy
to show and nowhere in the chapter:
```
Buffer latin1: 80 9f e9 -> U+0080 U+009F U+00E9
TextDecoder("latin1"): 80 9f e9 -> U+20AC U+0178 U+00E9   ("€Ÿé")
```
Fix: drop "the Buffer page warns" and add this line to `encodings.mts`: "bytes 0x80
to 0x9f read differently: `Buffer` U+0080, `TextDecoder('latin1')` U+20AC for 0x80".
Words +30.

**F-8. 4.3.6:73, the glossary row (line 729) and 4.3.14:27 say the 64 extra bytes are
"unexplained", but the cause is on the machine.** `lib/buffer.js` (read from the
installed runtime with `process.binding('natives').buffer`, which prints a deprecation
warning) has `const kPoolAlignment = 64;` and "The pool is over-allocated to be able to
align it, so `poolBase` is not necessarily 0", with `createUnsafeAlignedBuffer(poolSize,
kPoolAlignment)`. The `buffer` page also has an "aligned allocations" section
(`allocUnsafe(size[, alignment])`), unmentioned. Fix: "65,600 is `poolSize` plus an
alignment margin of 64 bytes (Node.js 26.14.0's `lib/buffer.js`: `kPoolAlignment`, read
from the runtime; the margin is an implementation detail)". Words about 0 (replaces three
"not investigated" clauses); update the glossary row and the caveat line.

**F-9. 4.3.7:74-77 and `FrameParser.push` lose the frames parsed before a bad one.**
`push` collects `texts`, then throws on the bad length, so the good frames of the same
chunk are never returned:
```
p.push(concat(encode("good1"), encode("good2"), ffffffff))
threw length 4294967295 > 1024 - good1 and good2 never returned
```
Whether to deliver them first is a design choice; the section's "stop at the first
malformed frame" is right but silent about this. Fix: one sentence ("frames decoded
before the bad header in the same chunk are lost with it; a real reader would return
them first or close the connection") or return `{ texts, error }`. Words +20.

**F-10. 4.3.12:80 tells the reader to apply exercises 3, 5 and 6 to the lab file, which
breaks the lab.** "Exercises 3, 5 and 6 edit a small copy of the lab codec; then apply the
same edit to `order-frame.mts`." The checksum (6) and the flags byte (3) change the wire
bytes, so test 1's hand-written hex, the 138,890-byte frame, 4.3.10's pool tests and the
demo numbers all change; exercise 5 makes `unitPriceMinor` a `bigint`, which the core's
`PricedLine` (`number`) does not accept, so `price-worker.mts` stops compiling (by
reading; not run). Fix: "then, optionally, apply it to `order-frame.mts` on a branch:
later chapters assume the lab codec as printed" or delete the clause.

**F-11. The glossary has 13 misplaced 4.3 rows, and the count is off.** 19 rows carry
`4.3.x` (decision 7 says 17). Six are in place (`base64`, `base64url`, `hex`,
`length-prefixed frame`, `opaque cursor`, `StringDecoder`); `ArrayBuffer`, `typed array`,
`view`, `Buffer` sit between "widening / Worker" and "worker pool" (lines 705-708) and
`encoding`, `TextEncoder`, `TextDecoder`, `mojibake`, `byte order`, `DataView`,
`zero-fill`, `Buffer.alloc versus allocUnsafe`, `Buffer pool` are appended at the end
(lines 721-729, after `real hide`). Not ours but in the same blocks: 4.2's `transfer list`,
`SharedArrayBuffer`, `Atomics`, `resourceLimits`, `worker pool`, `workerData` and the 3.10
tail rows (`Post/Redirect/Get`, `TBT`, `speed index`, `real hide`) are out of order too (a
crude sort check finds 74 out-of-order neighbours in 722 rows, most pre-existing).
No term is duplicated. Missing rows for terms the sections define in bold or by gloss:
`byte order mark (BOM)` (4.3.3), `partial` / `over-long` / `truncated` (frame states,
4.3.7), `ICU` (4.3.3 version box). Fix: move the 13 rows into alphabetical places
(`ArrayBuffer` after `ARIA`-style entries, `Buffer` and `Buffer pool` together, `view`
after `version skew`, etc.), add the three rows, and fix the decision count.

**F-12. 4.3.5:95, 4.3.1:7, 4.3.8:121 and :136, 4.3.14:60 are prose lines over 90
characters (144, 118, 130, 93, 91).** `node scripts/check-book.mjs` passes (it checks
code), so the fix agent must reflow: 4.3.5:95 ("... (Section 1.4.5 met the same limit).
Both range errors carry ..." is two sentences on one line), 4.3.1:7 (the last sentence of
the version box), 4.3.8:121 (the paragraph's first line), 4.3.8:136, 4.3.14:60. Words 0.

**F-13. 4.3.11:65-66 "the case 2 times above are the first run's" contradicts the file
names and 4.3.2's convention.** The quoted 289 and 10,755 ms are in
`probe-clinic-output-run1.txt`, and 4.3.2 says `views-output-run1.txt` "holds the second"
run; the text then says "second run: 293 and 12,500", which are in
`probe-clinic-output.txt`. Say which file each pair is in: "289 and 10,755 ms
(`probe-clinic-output-run1.txt`); the other run, 293 and 12,500 ms
(`probe-clinic-output.txt`)". Words +5.

**F-14. 4.3.11 case 2: the ratio is reported but the expected one is not, and the data
are superquadratic.** "Five times the chunks took 37 times as long ... Growth faster than
the input fits repeated copying, an inference, not profiled." Copying all kept bytes on
each pass predicts 5 x 5 = 25 times; 37 and 43 are well above it. Intermediate sizes show
the excess grows (fresh processes, this review): 2,000 chunks 279 ms, 4,000 chunks 1,244
ms (4.5x for a predicted 4x), 8,000 chunks 7,158 ms (5.8x for a predicted 4x). Fix: say
"quadratic copying predicts 25 times; the runs gave 37 and 43; the extra is not
explained (my guess is page faults on freshly allocated large blocks; not profiled)", or
add the 4,000 and 8,000 lines to the probe. Words +25.

**F-15. Lab B pool design notes the section should state (no bug found).** (a) The pool
takes ownership of the frame: after a worker crash (`pricing worker failed`) the caller's
bytes are gone and cannot be retried; say so in "the pool takes the frame" (4.3.10:422).
(b) The queue is unbounded, now with queued frames each holding up to 1 MiB-class buffers;
4.2.10 listed it as an exercise, 4.3.10 does not repeat it; Chapter 4.4's backpressure is
the natural home: say so in one clause. (c) `frame.detached` needs a runtime that has
`ArrayBuffer.prototype.detached` (26.14.0 does). Words +35.

**F-16. The quiz and key refer to "case a" and "case c", but 4.3.11 numbers its cases
1 to 4.** 4.3.13:180 and :186; 4.3.14:46 and :50 (`clinic/probe-clinic-output.txt`
labels them `case a`, `case c`). Use "case 1" and "case 3" (or "the first clinic case")
and add the letters to the clinic's heading ("**1. (a)**"). Also 4.3.13:172 "line 2 prints
`300`": line 2 of the file is the `u32` line only if the title comment is not counted,
and 4.3.13's block has a title comment on line 1; say "the `u32:` line". Words 0.

**F-17. 4.3.9:33 block differs from `order-frame.mts` in one comment, and four blocks
break the title rule.** The file line 59 reads `// the pool; every byte is written
below.`, the book `// the pool; each byte is written below.` (script: first diff at line
59). `base64.mts`, `split-chars.mts` and `endian.mts` have no `// file:` line while the
book adds one (they are otherwise identical; give the files the line); 4.3.2's block starts
with a comment that is not a title (`// Bytes in JavaScript: ...`; the command is
`node examples/4.3/views.mts`); 4.3.11's `diff` block has no title. Fix: copy the comment
into the book (or the file), add the titles.

**F-18. 4.3.8:128-130 overclaims: "only the `ArrayBuffer` is transferable".** Only the
cases tried are shown; `MessagePort` and other transferable types exist (worker_threads
page). Say "a `Buffer` is not: only its `ArrayBuffer`". Also 4.3.8:124-125 "came from the
same 65,600-byte slab at a later offset" is evidenced by the size and an offset (1864 >
1608), not by `===` of the `ArrayBuffer`s; say "a 65,600-byte slab at offset 1864". Words
0.

**F-19. Teaching step 7 (common mistakes with a debugging walkthrough) is one line in
4.3.3 to 4.3.8.** Each ends in `**Mistakes:** ...` or `**Mistake:** ...` (one or two
clauses, no broken code, symptom, diagnosis), except 4.3.2 and 4.3.6 which give one
scenario. The style guide allows a short step but not a silent one; the clinic (4.3.11)
covers four cases. Fix: nothing if the clinic is accepted as the home; otherwise add one
symptom sentence per section. Do not spend words on it: the budget is better used on
F-6. (Recorded so the decision is explicit; author decision: accept.)

**F-20. 4.3.2:141-144 states a scenario as if observed.** "An Acme Orders parser slices a
customer id out of a received chunk, the next read reuses the chunk, and the stored id
changes." It is hypothetical (no run, no reused chunk in the chapter). Label it ("Imagine
...") or use the saved `Buffer#slice shares: u8[3] = 201` line as the evidence. Words +5.

**F-21. Terms used before definition or cross-reference.** (a) `u32` (4.3.7:13, "a `u32`
big endian body length"), `u8`, `u16` (4.3.9 table, lines 21-27) are never defined:
add "`u8`, `u16`, `u32` mean unsigned integers of 8, 16 and 32 bits" at 4.3.7:13. (b)
`Buffer.concat` is used in 4.3.4 (lines 94, 138) with no gloss and 4.3.7:15 writes
"`Buffer.concat` (Section 4.3.6)" as if 4.3.6 defined it; 4.3.6 only lists it among the
pool's users. Add "`Buffer.concat(list)` joins buffers into a new one" at first use
(4.3.4) and point 4.3.7 there. (c) "slab" (4.3.6:10, the pool's block) is used in
the definition before it is glossed; "one preallocated slab" is a fine gloss, keep it
but add "block" at 4.3.2's mention. (d) `uncaughtException` (4.3.10 What if) has no
cross-reference. Words +20.

**F-22. 4.3.10:8-9 and 4.3.10:422-427 say two different things about `Buffer#buffer`'s
type.** 4.3.10:422 says `Buffer#buffer` is typed `ArrayBufferLike`, 4.3.9:103 and :195
say its type "includes `SharedArrayBuffer`", 4.3.10's pool comment says "an ArrayBuffer of
exactly the data". All three are consistent with the file but the reader meets the same
point three times (words) and the first statement does not say why `ArrayBufferLike`
includes `SharedArrayBuffer` (4.2.7 does). Cut two of the three (about 40 words, see the
cuts) and keep the `toFrame` comment. Words -40.

**F-23. Further reading lacks the primary sources the chapter leans on.** The list is
`buffer`, `string_decoder`, `globals`. Missing: the `worker_threads` page (4.3.8's whole
argument, F-3), RFC 4648 (base64 and base64url, section 5), the WHATWG Encoding Standard
(`TextDecoder`, `windows-1252`, U+FFFD replacement) and the ECMAScript `ArrayBuffer` and
TypedArray sections. Add them with "not fetched" if they were not. Words +30.

**F-24. Interview 9's follow-up and 4.3.1's objective do not match the evidence.**
4.3.1:25-26: "send a frame to a worker without copying it" (true: postMessage 0.03 to
0.07 ms) but the lab's result is that the end-to-end time is worse (encode 163 to 192 ms
not overlapped); the objective is met and the section says "not faster": fine. But the
interview question's framing "than JSON" is not tested (F-6). Fix with F-6.

**F-25. 4.3.6:172-173 "a gap of 7 to 10 ms" is slightly narrower than a third run.**
Saved runs: 49.4 against 42.2 (7.2) and 50.7 against 40.3 (10.4); this review's re-run:
44.7 against 34.0 (10.7). Say "7 to 11 ms in three runs" or keep two runs and say "in the
two saved runs". Also the cause (zero-fill, or page touching) is not shown; the text
correctly says "not a rule". Words 0.

**F-26. 4.3.6:83-84 "(both as in Section 4.3.1's probe)".** 4.3.1 prints no constants;
`probe-versions-output.txt` has them (`MAX_LENGTH` 9007199254740991, `MAX_STRING_LENGTH`
536870888). Say "(printed by `probe-versions.sh`, Section 4.3.1)" or add them to 4.3.1's
version box. Words +5.

### Nits

**F-27.** 4.3.1:13-14 "a cursor that ends in `=` breaks a URL": `=` is legal in a query
value; the real trouble is `+` and `/` (base64) and the padding needing escaping in some
contexts. Say "a cursor with `+`, `/` or `=` needs escaping in a URL".

**F-28.** 4.3.5:95 cites Section 1.4.5 (Money) for the 2^53 limit; the numbers and
`BigInt` section is 1.4.4 (1.4.5 mentions 2^53 only for cents).

**F-29.** 4.3.2:113-115 "Byte 99 is the least significant digit": write "the least
significant byte".

**F-30.** 4.3.9:19-27: the layout is a table of fields, not a comparison (style guide
section 4: "Tables only for comparisons"). Accept as a spec table or turn into a
`text` block.

**F-31.** 4.3.12:113 "Each starter fails its check." is true (all six exit 1) but the
ex-u64 starter prints `ok   at least 3 tests pass` among FAIL lines; say "fails at least
one check".

**F-32.** 4.3.14:29-33 "Further reading, fetched:" names pages the reviewer re-fetched
without problem, but the `buffer` page has sections (the `--zero-fill-buffers`
paragraph) that no fetch window of this review returned; the book says that option "was
not run" (true) and "the docs also name" it (could not be re-verified here: it is in the
page after character 100,000).

## Consequences for Chapter 4.4 and later

- **Frames arrive as chunks.** 4.4 will feed `createFrameDecoder` from a stream. F-2 is
  the finding to settle first: the toy's collect-then-concat parser is the right shape;
  the lab decoder is quadratic per partial frame and has no failure state. If the fix agent
  chooses option (b) of F-2, 4.4 must replace the decoder in its first section.
- **Backpressure.** `runFrame` returns a promise and the queue is unbounded
  (`stats().queued`); a fast stream feeding frames will queue bytes without limit unless
  4.4 gates reads on `pool.stats()` or on the returned promises (F-15 b).
- **Ownership.** A transferred frame cannot be retried after a crash (F-15 a); 4.9's
  child-process scaling and 4.11's shutdown will meet this (a closed pool rejects queued
  jobs with their frames still attached: verified, check 5 case 6).
- **Hashes and signing** stay Part 08: the checksum exercise and the "forged cursor
  passes" test both name it; nothing to fix.
- **Pool code.** `price-worker.mts` now imports the codec, which imports `sku` from
  `acme-orders`; any later change to `PricedLine` (bigint money, exercise 5) breaks the
  worker's typecheck (F-10).

## Verified OK

Pool numbers (65,536 / 32,768 / 65,600; offsets by run; 32,767 pooled, 32,768 not;
"less than" agrees with the run and the docs' disagreement is reported correctly);
`Buffer#slice` legacy claim (matches the page); hex/base64 decoder leniency (matches
the docs sentences and the run); DataView defaults and the pooled-offset pitfall (booleans
printed, not garbage values); `readBigUInt64BE` exact against `Number` rounding;
`fatal`, `ignoreBOM`, `stream`, `encodeInto` (matches globals page); the stale-byte
count prints counts only; the "clone arrives as `Uint8Array`" and detach results
(deterministic, re-run identical); frame sizes, ranges and the "slower in all four
rounds" claim (re-computed); lab B tests, the guard "What if" (three variants saved and
consistent with reading); `toFrame` copy and no-copy paths; the cursor's four checks
(each message saved); count chain 317 to 323 to 326 to 329 and 23; the 18-run stability
line is saved; no "the plan" or writer notes in reader text; no emojis; 4.3 teaches no
stream, `fs` or `crypto`; forward references resolve and say what the targets say (4.3.11
and 4.3.10 do return to concat and the cursor as promised); chapter heading and version
box present and matching `course/versions.md`.

## Cuts that free words (for the fix pass)

About 120: the repeated `ArrayBuffer`/`SharedArrayBuffer` typing explanation (F-22, -40);
4.3.9's "Nothing uses timers, files or ports." and the repeated "(the probe ran twice
... identical; it strips durations)" in the Lab A text (-25); 4.3.10's "Test 1 shows a
queued frame stays attached until sent." paragraph duplicates the test comment (-20); the
4.3.14 caveat line's list of not-run items repeats the version boxes (-35).

## Needs author decision

1. F-4: may a one-sentence note be added to the closed 4.2.10? (Recommended: yes.)
2. F-2: option (a), fix the lab decoder (recommended), or (b), keep it and warn.
3. F-19: accept the clinic as the home of teaching step 7 for 4.3.3 to 4.3.8.

## Resolution

Fixed 2026-12-21 by the fix agent on `claude/part-04-nodejs`, Node.js 26.14.0 (`node -v`
printed `v26.14.0`). Every finding was re-run first. Author decisions (delegated): a
one-sentence note in 4.2.10 (F-4), the lab decoder fixed rather than warned about (F-2),
and the clinic as the home of teaching step 7 (F-19). 31 fixed, 1 rejected in part (F-7:
the Buffer page does carry the latin1 warning), none deferred. New saved runs, each twice
(`-output.txt` and `-output-run1.txt`): `pool.mts` (copies), `probe-source.sh`
(Node's `lib/buffer.js` lines), `decoder-cost.mts`, `probe-lab-a-tests.sh`; re-saved after
their examples changed: `encodings`, `endian`, `frame-run`, the clinic probe (4,000 and
8,000 chunks), `probe-lab-b` (codec changed, so the demo timings changed). Chapter prose
is 6,977 words by `node scripts/word-count.mjs` (6,286 before; about 1,300 added, 600
cut); 4.2 is 7,000. Every `// file:` block of 4.3.x is byte-identical to its file
(script, 23 blocks; excerpts found in their files). Gates: `check-book` and `check-refs`
pass, `npm run typecheck:examples` ok, acme-orders typecheck exit 0, `npm test` 329 pass,
`node --test server/test/` 23 pass.

| Finding | Status | Where | What was done |
| --- | --- | --- | --- |
| F-1 | fixed | 4.3.6, `pool.mts`, decoder comment, glossary | Re-run: `Buffer.from(keep)` 65,600 (two runs); `allocUnsafeSlow(1)` + `set` and `new Uint8Array(keep)` 1. Text and lab comment corrected ("copy: old bytes go"); the decoder copies with `new Uint8Array`. |
| F-2 | fixed | `order-frame.mts`, 4.3.9 (Step 5), `decoder-cost.mts`, 4.3.11 | Decoder collects pieces, joins when `held >= need`, copies the remainder, fails for good after a bad frame. Re-measured: old pattern 78.4 and 77.3 ms (20,000 pushes), 153.1 and 190.8 ms (40,000); new 1.4, 3.1 to 3.6 ms, and 1,000,000 pushes 44.2 and 39.3 ms. Tests 3 and 5 got assertions; count unchanged. |
| F-3 | fixed | 4.3.8 text and version box, 4.3.11 case 4, further reading | Page quoted (worker_threads v26: pooled buffers always cloned; `markAsUntransferable` on the pool); source line 201 read from the runtime (`probe-source-output.txt`). |
| F-4 | fixed | 4.2.10 | One 11-word sentence (4.2 stays at the 7,000 cap); 4.3.10 Goal says the same for four files. |
| F-5 | fixed | `order-frame.mts`, test 5, 4.3.5, 4.3.9 | `Number.isInteger` check for quantity and price; `endian.mts` saves `1.5` -> `00000001`, `NaN` -> `00000000`; test 5 asserts both refused. |
| F-6 | fixed | 4.3.14 | Quiz key and interview notes rewritten as short paragraphs (no list lines); note 4 "1,250 U+FFFD among 1,750 characters"; note 9 compares `runFrame` with `run` and says JSON size and build time only; code excerpts for solutions 1, 3, 5. |
| F-7 | rejected in part | 4.3.3, `encodings.mts` | The Buffer page does warn (fetched: browsers alias `latin1` to `win-1252`, decoding "may incorrectly decode the characters"); the sentence stays and quotes it. The difference line was added and saved: `Buffer` U+80 U+9f U+e9, `TextDecoder` U+20ac U+178 U+e9. |
| F-8 | fixed | 4.3.6, 4.3.14, glossary | `kPoolAlignment = 64` and the over-allocation comment, read from the runtime (`probe-source-output.txt`); stated as an implementation detail. |
| F-9 | fixed | 4.3.7, `frame-run.mts` | Run added: two good frames and a bad header in one chunk threw and returned nothing; one sentence. |
| F-10 | fixed | 4.3.12 | Exercises 3, 5, 6 stay in copies; `order-frame.mts` is left alone, with the reason. |
| F-11 | fixed | `course/glossary.md` | 13 misplaced rows moved to sorted places; rows for BOM, frame states and ICU added (22 rows carry 4.3); decisions record the count. |
| F-12 | fixed | 4.3.1, .2, .3, .5, .6, .8, .9, .11, .14 | Script over all 4.3.* prose lines (outside fences): none over 90 characters. |
| F-13 | fixed | 4.3.11 | Says which file holds which pair; the clinic probe was re-run twice with more sizes, so the quoted run is `probe-clinic-output.txt`. |
| F-14 | fixed | 4.3.11, `probe-clinic.sh` | 4,000 and 8,000 chunks added (257 to 11,493 ms over the sizes); 25 predicted, 42 and 43 measured, 5.3 times for doubling; cause marked unexplained. |
| F-15 | fixed | 4.3.10 | Ownership after a crash, unbounded queue (4.4), `detached` needs the runtime feature. |
| F-16 | fixed | 4.3.11, 4.3.13, 4.3.14 | Cases carry their output letters; quiz items say "clinic case 1" and "case 3"; "the `u32:` line". |
| F-17 | fixed | 4.3.9, 4.3.2, four example files | Book block now equals the file (`every byte`); `// file:` lines added to `views`, `base64`, `split-chars`, `endian` (outputs unchanged, re-run); diff block has a header line. |
| F-18 | fixed | 4.3.8 | "a `Buffer` is not transferable, only its `ArrayBuffer`"; "a 65,600-byte slab at offset 1864 (later than 1608)". |
| F-19 | fixed (decision) | decisions | The clinic is the home of step 7 for 4.3.3 to 4.3.8; recorded. |
| F-20 | fixed | 4.3.2 | "Imagine ..." plus the saved `old[0] = 201` line. |
| F-21 | fixed | 4.3.7, 4.3.4, 4.3.10 | `u8`, `u16`, `u32` defined; `Buffer.concat` glossed at first use (4.3.4) and 4.3.7 points there; `uncaughtException` points to Chapter 4.8; slab was already glossed. |
| F-22 | fixed | 4.3.10 | The repeated `ArrayBufferLike` explanation cut; 4.3.9 keeps one. |
| F-23 | fixed | 4.3.14 | worker_threads (fetched), RFC 4648, WHATWG Encoding, ECMAScript sections (not fetched). |
| F-24 | fixed | 4.3.13, 4.3.14 | Question 9 asks what the evidence compares; note 9 as under F-6. |
| F-25 | fixed | 4.3.6 | "in these two runs". |
| F-26 | fixed | 4.3.6 | "printed by `probe-versions.sh`, Section 4.3.1". |
| F-27 | fixed | 4.3.1 | "a base64 cursor with `+`, `/` or `=` needs escaping in a URL". |
| F-28 | fixed | 4.3.5 | Section 1.4.4. |
| F-29 | fixed | 4.3.2 | "least significant byte". |
| F-30 | fixed | 4.3.9 | The field list is a `text` block, not a table. |
| F-31 | fixed | 4.3.12 | "Each starter fails at least one check." |
| F-32 | fixed | 4.3.6, 4.3.14 | Fetched again: `--zero-fill-buffers` appears only in the contents list (text not returned); the book says so and says the end of the page was not read. |
