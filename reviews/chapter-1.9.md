# Review — Chapter 1.9 Memory, Garbage Collection & Runtime Performance

Reviewed 2026-12-04 (Node.js 26.14.0, V8 14.6.202.34-node.58, TypeScript 6.0.3, tsx
4.23.15) against course/brief.md, course/style-guide.md, course/plans/chapter-1.9.md
and course/plans/part-01.md, applying .claude/skills/review-section/SKILL.md to all 13
sections. Review only: no book, example or acme-orders file was changed; nothing
committed. Probe copies (os3000.mts, tiers2000.mts) lived in the session scratchpad.

Verdict: ready after fixes. Two pasted trace outputs are not deterministic (findings 1
and 2); everything else re-ran identically.

## Chapter-level checks

- check-book: 268 files, no problems. check-refs: 1,822 references, 0 broken.
  typecheck:examples: ok (both configs). Prose lines over 90 characters: only the
  further-reading link lines of 1.9.12 (146-149, 154-155; exempt).
- Prose words (`node scripts/word-count.mjs --sections`): 6,104, within 5,500-7,000
  and within 10% of 6,300. Every section at or under its ceiling: 1.9.1 369/380, 1.9.2
  546/560, 1.9.3 569/580, 1.9.4 530/540, 1.9.5 548/560, 1.9.6 508/520, 1.9.7 529/540,
  1.9.8 292/320, 1.9.9 225/240, 1.9.10 942/1,000, 1.9.11 133/140, 1.9.12 165/200,
  1.9.13 748 (floor 700, ceiling 770). Pass.
- Anatomy: all ten items present and in order (1.9.1 = items 1-2 with the chapter
  heading and `::: version` box; 1.9.2-1.9.6 core; 1.9.7 lab; 1.9.8 clinic; 1.9.9
  exercises; 1.9.10 interview; 1.9.11 quiz; 1.9.12 summary/cheat sheet/further reading;
  1.9.13 Answer Key). Each core section has motivation, an intuition picture (library,
  coat check, sticky notes, warehouse picker, runner's laps), bold definitions,
  smallest and realistic examples with real output, and the four `###` subsections;
  every step 7 has broken code, symptom, diagnosis and fix (1.9.6's broken file has no
  pasted output by design: it varies, 27/30, logged 2026-12-03). Intuitions are short
  (one or two sentences) but present.
- Interview: 10 `::: interview` callouts, each with a model answer citing saved files
  and one follow-up; 10 follow-up notes in 1.9.13. Pass, except findings 1 and 6.
- Quiz: 9 questions (3 code questions from examples/1.9/quiz/), no answers in 1.9.11;
  all 9 answered in 1.9.13, each citing a saved file (q1-reachability, q2-weak-api,
  finalization, q4-lru, generations, deopt-shape(-fixed), q7-weak-key, cold-vs-warm,
  measure). Pass.
- Exercises: 6 (2 per tier). The four fix/extend exercises name existing starters
  (ex-listener-leak.mts, ex-lru-peek.mts, ex-read-only-cache/, ex-shape-deopt/); each
  runs and shows the bug. Every exercise has a full solution in examples/1.9/solutions/
  with an `// excerpt:` (verbatim) and real output in 1.9.13; all 16 solution tests
  pass. Pass.
- Lists/tables (non-blank lines): 1.9.1 21%, 1.9.4 13% (the allowed comparison table),
  1.9.5 10% (the allowed tiers table), 1.9.12 50% (further reading, exempt), all others
  0%. Pass.
- Lab: matches plan 1.9.7 and part-01.md row 1.9. `git diff --stat` since Chapter 1.8
  shows exactly src/lib/lru-cache.mts (+ test), src/orders/total-cache.mts (+ test),
  src/perf/bench-pricing.mts, package.json (`bench`, and `--disable-warning=
  ExperimentalWarning` on both test scripts: a logged 1.9.7 refinement), one README and
  one GUIDE.md line; no web/, src/index.mts or tsconfig change. `npm test` 192 pass / 0
  fail, no warning line; `npm run typecheck`, `npm run build:web` and `npm run
  build:core` exit 0; `npm run bench` output identical in five runs. Pass.
- Term ownership: narrowing appears only as the allowed "TypeScript knows ... (Chapter
  1.10)" lines (gc-helper, lru, lab); the Result union in throw-vs-return.mts carries
  "(Chapter 1.10)" and is only read via `.ok` (Section 1.7.4's form); generics only as
  type arguments to built-ins with "(Chapter 1.11)"; no declaration files or schemas;
  heap snapshots, `--cpu-prof` and production leak hunting point to Chapter 4.10;
  memoization cross-references Section 2.10.3. Grep of examples/1.9 and the lab files:
  no `as` (other than `import * as`), `!`, `satisfies`, `keyof`, `declare`, `@ts-`,
  enums or declared generics. Pass.
- Glossary: rows for every owned term cite 1.9.x; `Map` row now "(Section 1.9.3)",
  "prototype" row "(Section 1.9.5)"; no "Chapter 1.9" left in the glossary. Pass.
- Inline explanations: the plan's table was checked item by item; all glossed at or
  before first use. Nits in finding 9.
- Version facts re-checked 2026-12-04: `process.versions.v8` 14.6.202.34-node.58;
  `node --v8-options`: `--maglev` default on, `--minor-ms` off; nodejs.org/api/v8.md
  (`queryObjects` added v22.0.0/v20.13.0, "no longer experimental" v25.4.0/v24.13.1;
  26.14.0 still prints the ExperimentalWarning, confirmed); cli.md (`--cpu-prof`
  stable v22.4.0/v20.16.0; "Useful V8 options" have "no stability guarantee";
  `--jitless` listed); finished-proposals.md (WeakRefs 2021, Symbols as WeakMap keys
  2023); tc39.es/ecma262 HostEnqueueFinalizationRegistryCleanupJob "at some future
  time, if possible" (quoted verbatim in 1.9.4:120-121), AddToKeptObjects exists;
  v8.dev/blog/maglev ("roughly 10x slower than Sparkplug, and 10x faster than
  TurboFan"); v8.dev/blog/trash-talk (survive one GC -> intermediate, another -> old
  generation: "two collections" holds). WeakMap/WeakSet edition deliberately unstated.
  All boxes hold; wording nit in finding 7.
- `queryObjects` warning handling is consistent: every book command that runs a file
  calling `queryObjects` (quote-cache, weak-cache, total-cache-demo, clinic-debug-log
  `--short`, clinic-debug-log-fixed, clinic-weak-value(-fixed), ex-listener-leak demo,
  ex-weak-totals test, total-cache.test.mts) passes
  `--disable-warning=ExperimentalWarning`; 1.9.9 tells the reader to; the starter and
  demo headers say so; the npm test scripts carry it; the bench avoids `queryObjects`.
  The `--max-old-space-size` run of clinic-debug-log never reaches `queryObjects`.
- Further reading: all twelve URLs return 200. Pass.
- Forward references kept: every "Chapter 1.9" citation outside the chapter (25 in
  book/, one in acme-orders/src/lib/read-only-view.mts) is picked up: 1.1.4:233
  (1.9.5:11-13), 1.1.5:188, 1.1.11:116, 1.1.14:473 (1.9.2, 1.9.3), 1.2.2:213 (1.9.2:11),
  1.3.3:233/238 (1.9.5:35-43), 1.3.4:286 (1.9.5:223), 1.3.6:231 and 1.3.14:301 (1.9.2:12,
  exercise "a harness"), 1.3.7:243 (proxy-read-bench), 1.3.8:235 and read-only-view.mts
  (1.9.4:5, Challenge 1), 1.5.3:65/251 (1.9.3, 1.9.4, lookup-bench), 1.5.4-1.5.6
  (1.9.6:177-178), 1.5.7:443 (1.9.3:171, 1.9.7:481), 1.5.13:282 (1.9.4), 1.6.3:280
  (1.9.3:169), 1.7.2/1.7.3/1.7.4 (throw-vs-return), 1.7.5:367 and 1.7.9:172
  (listener-leak, clinic 1), 1.7.7:405 (1.9.4:117-121), 1.8.3:332 and 1.8.4:245
  (1.9.3:170, 1.9.6:178-180), 2.4.1:47 and 2.4.2:427 (1.9.3:119), 2.10.1:47 (1.9.2-1.9.6).
  Exception: Section 1.3.2:244 (getter cost, finding 4).

## Outputs re-run

All 63 `$ ` commands re-run five times each in book order by script (lab commands from
acme-orders/, the rest from the root; trailing spaces stripped). 61 match in all five
runs, including every GC, WeakRef, `queryObjects`, heap-limit, benchmark, `npm test`,
build and `npm run bench` command. Extra runs: the trace commands of deopt-shape,
deopt-shape-fixed, shape-what-ifs and both ex-shape-deopt mains 20 times each
(identical); proxy-read-bench, lookup-bench, throw-vs-return, cold-benchmark-fixed,
ex-measure-demo, cheat-sheet and the generations trace 15 times each (identical); 13
WeakRef demos 10 times each (identical); cold-vs-warm 20 times idle and 10 times beside
four busy CPU loops, with throw-vs-return and proxy-read-bench (all `true`;
`--times` ratios 60-91x, so the 5x threshold is safe).

Varying outputs:

- 1.9.5:80-85 (tiers.mts): 2 of 5, then 1 of 20 runs differ: `optimization to
  TURBOFAN_JS` is missing and `reason: prepare for on stack replacement` appears.
- 1.9.5:159-164 (order-shapes.mts): 3 of 50 runs print nothing (no bailout line).

Every pasted output is a boolean, a count or a stable trace word; no raw timings, byte
counts, addresses or process ids are pasted. Every `// file:` block is byte-identical
to its file; every `// excerpt:` is a verbatim substring except two (finding 3).

## Findings

Meaning-preserving fixes:

1. 1.9.5:75 and :80-85 (tiers.mts, not deterministic): change the loop to
   `call < 2_000` and drop the reason from the capture: `grep -oE "optimization to
   [A-Z_]+"`. Probe (scratch copy, 30 runs): always `optimization to MAGLEV`,
   `optimization to TURBOFAN_JS`; stdout still `total: 10000`. The pasted output loses
   `reason: hot and stable` (still shown by deopt-shape.mts at :262-264). Update
   1.9.5:91 "identical in five runs" only if re-verified; interview 8 stays true.
2. 1.9.5:151 (order-shapes.mts, 3/50 runs empty): change `i < 300` to `i < 3_000`
   (probe: 30 of 30 runs `JSFunction sumImported`, `reason: wrong map`). Output unchanged.
3. 1.9.8:130-136 and :181-186: the two `// excerpt:` blocks are not verbatim (an
   inserted "// inside ...'s loop:" line, indentation removed), unlike every other
   excerpt (decision 2026-12-02, 1.3.14; review 1.8 finding 9). Show verbatim lines:
   clinic-debug-log-fixed.mts lines 18-29 (`debugRows` through `buildReport`) and
   clinic-weak-value-fixed.mts lines 7-15. The 1.9.8 decision that chose the format
   should be amended.
4. 1.9.6:3-4: Section 1.3.2:244 deferred getter cost ("engine costs are Chapter
   1.9's"); no 1.9 section picks it up (the plan assigned it to 1.9.6's "measure, do
   not guess"). Change "Sections 1.3.7, 1.5.3, 1.7.2 and 1.8.4" to "Sections 1.3.2
   (getters), 1.3.7, 1.5.3, 1.7.2 and 1.8.4" (+2; 510/520).
5. 1.9.8:124-126: "Diagnosis: a short run" is a short line inside a paragraph; re-wrap
   lines 124-127 at 90.
6. 1.9.10:22 "under a 32 MiB heap": `--max-old-space-size` caps the old generation
   (1.9.2:322). Write "with the old generation capped at 32 MiB" (+3; 945/1,000).
7. 1.9.5:20-21 (tiers table): v8.dev says "roughly 10x"; write "about 10x slower than
   Sparkplug" / "about 10x slower than Maglev" (+2).
8. 1.9.2:117 (Figure 1.9.1): the cycle is labelled `A-2 <---> A-3`, but
   cycle-collected.mts's cycle is A-1/A-2 and reachability.mts's order is A-1. Label it
   `B-1 <---> B-2` (or the example's ids) so the figure does not suggest A-1's order is
   part of the cycle.
9. Glosses at first use (nits): 1.9.3:358 FIFO -> "FIFO (first in, first out)" and
   TTL -> "TTL, time to live"; 1.9.5:224 "elements kinds" -> "elements kinds (how V8
   stores array elements: integers, doubles, others)"; 1.9.4:235 code comment add
   "(like f.apply, Section 1.2.3)" after `Reflect.apply`; 1.9.6:16 "BigInt" ->
   "BigInt (Section 1.4.4)".

Needs author decision: none left (items 10 and 11 resolved below).

## Resolved

Decided 2026-12-04 by the orchestrator (the author delegated these decisions); logged
in course/decisions.md.

10. Unbacked output claims. 1.9.5:222-223 and 1.9.13:341 "without the `delete`, no
    line" rest on a deleted scratch probe (decision 2026-12-04 cites the prose instead
    of a file); 1.9.8:39-40 (a `let` set to `undefined` "also frees the data") rests on
    a probe stated in prose only. CLAUDE.md requires a saved, run example for each.
    Either add a line or tiny saved file that prints it (for example a second function
    in shape-what-ifs.mts that gets the same objects without `delete`, and a third
    probe in clinic-unsubscribe-fixed.mts), or drop the two clauses.
11. 1.9.7:438-439 quotes machine-specific ratios ("71 to 80 times faster" in ten
    `--times` runs). Not a raw timing, but it varies by machine, and 1.9.6 deliberately
    avoids such numbers. Keep (it justifies the threshold) or say "far more than 10x
    in every run on the test machine".

Resolution of 10: two saved, unshown examples print each outcome. examples/1.9/
shape-no-delete.mts (shape-what-ifs.mts without `delete`; `--trace-opt` shows both
functions reached Maglev) gives `0` from `grep -c deoptimiz` in ten of ten runs; cited
at 1.9.5:221-222 and 1.9.13:341. examples/1.9/clinic-unsubscribe-let.mts (`let widget`
set to `undefined` after `unsubscribe()`) prints `collected after widget = undefined:
true` in ten of ten runs with `--expose-gc`; cited at 1.9.8:39-41. No output block is
pasted (1.9.5 is at 558 of 560 words).

Resolution of 11: 1.9.7 now says the bench prints `true` for "at least 10x faster" in
every run and that the exact ratio varies by machine (`npm run bench` identical in six
runs on 2026-12-09).

## Fixes applied

Findings 1-9 applied. 1: tiers.mts loops 2,000 times, capture keeps only
`optimization to [A-Z_]+`; 40 of 40 runs `MAGLEV`, `TURBOFAN_JS` (twice, 80 runs);
version box says "identical in 40 runs". 2: order-shapes.mts loops 3,000 times; 40 of
40 runs (twice) `JSFunction sumImported`, `reason: wrong map`; outputs unchanged. 3:
verbatim excerpts (clinic-debug-log-fixed.mts lines 18-29, clinic-weak-value-fixed.mts
lines 7-15). 4-9 as written (weak-what-ifs.mts comment re-wrapped; output unchanged).

