# Review — Chapter 1.2 Functions, "this" & Functional Techniques

Reviewed 2026-12-01 (Node.js 26.14.0, TypeScript 6.0.3, @types/node 26.6.6, tsx 4.23.15)
against course/brief.md, course/style-guide.md, course/plans/chapter-1.2.md and
course/plans/part-01.md (term ownership section 3, allowed-before-taught section 4, lab
arc section 6), applying .claude/skills/review-section/SKILL.md to all 14 sections.
Review only: no book, example or acme-orders file was changed; nothing committed.

Verdict: ready after fixes. No finding changes a run, an output or a test count.

## Chapter-level checks

- Anatomy: all ten items present and in order (1.2.1 = items 1-2, 1.2.2-1.2.7 core,
  1.2.8 lab, 1.2.9 clinic, 1.2.10 exercises, 1.2.11 interview, 1.2.12 quiz, 1.2.13
  summary/cheat sheet/further reading, 1.2.14 Answer Key). Pass.
- Core sections 1.2.2-1.2.7: each has "Common mistakes", "Trade-offs" and
  "Performance, security and testing" as their own `###` subsections; every step 7 has
  broken code, real output, symptom, diagnosis and fix. Steps 1-6 present in each;
  1.2.6 has its what-ifs but no "What if" heading (finding 6). Security "nothing
  specific" stated in one sentence where it does not apply (1.2.3, 1.2.4, 1.2.6). Pass.
- Interview: 10 questions in `::: interview` callouts, model answers 80-82 words, one
  follow-up each; 10 follow-up answers in 1.2.14. Pass.
- Quiz: 9 questions, no answers in 1.2.12; all 9 answered in 1.2.14, the three code
  questions (q1, q4, q7) with real output. Pass.
- Exercises: 6 (2 per tier). Every one has a full solution in examples/1.2/solutions/
  and in 1.2.14 with real output. The three fix/extend exercises (Guided 1, Guided 2,
  Challenge 1) name existing starters in examples/1.2/exercises/; each starter
  type-checks and prints the buggy behavior the plan records (`TypeError ... 'totalMinor'`
  / `total: 0`; `input: 4500 result: 4500` / `same object: true`; `search mug`). The
  three "write" exercises need no starter. Pass.
- Prose words (`node scripts/word-count.mjs --sections`): 6,615, within 5,500-7,000
  and within the plan's 5,940-7,000. Every section at or under its plan ceiling: 1.2.1
  443/450, 1.2.2 550/550, 1.2.3 598/600, 1.2.4 445/450, 1.2.5 500/500, 1.2.6 498/500,
  1.2.7 449/450, 1.2.8 497/500, 1.2.9 331/350, 1.2.10 218/220, 1.2.11 1,000/1,000,
  1.2.12 136/150, 1.2.13 182/200, 1.2.14 768 (floor 700, ceiling 770). Pass, but most
  sections have 0-5 words of headroom, so fixes that add words must trim elsewhere.
- Lists/tables (item lines over non-code lines): 1.2.1 16% (objectives), 1.2.3 7%
  (the four rules), 1.2.4 15% (the allowed comparison table), 1.2.7 10% (the allowed
  comparison table), 1.2.13 22% (further-reading bullets), all others 0-1%. Pass.
- Lab: matches plan section 3 and part-01.md row 1.2. Exactly four files added
  (src/lib/pipe.mts, pipe.test.mts, src/orders/pricing.mts, pricing.test.mts); nothing
  under web/, no package.json, tsconfig or README change. pricing.mts has no
  module-level `let`, no `Date.now()` or `console` (only `deps.now`/`deps.log`). Both
  `// excerpt:` blocks are verbatim substrings of pricing.mts. Re-run: `npm test` 125
  pass / 0 fail (117 + 8), `npm run typecheck` exit 0. Pass.
- Term ownership (part-01.md section 3): no "getter", "prototype", "event loop", "task
  queue", "promise", `Map`, "immutability" or `Object.freeze` in the chapter. Forward
  references present for method (1.3), class (1.3), minor units (1.2.2 glossed with
  Section 1.1.6 and Chapter 1.4, allowed from 1.2), rounding policy (1.2.8, Chapter 1.4,
  allowed from 1.2), `Set` (1.5), `toSorted` (1.5), `NaN` (1.4), `TypeError` (1.7),
  `addEventListener` (1.7), generics (1.11), `noImplicitThis` (1.12), dependency
  injection (5.3), test doubles (10.2), rate limiting (9.11). Memoization is only named
  with Section 2.10.3; no `memoize` helper. "side effect" is defined in 1.2.5 with the
  2.1.6-compatible wording and its glossary row moved (rendering clause kept as a
  cross-reference). "shallow copy" (1.2.5) is covered by 1.1.2's forward reference.
  Pass, apart from the percentage arithmetic in finding 9.
- Allowed-before-taught TypeScript: grep of examples/1.2 and the four lab files finds
  no `as` (other than `as const`), `!`, `satisfies`, declared generics, classes,
  `Object.is`/`freeze`/`defineProperty`, promises, `async`, `Reflect`, `Proxy`,
  getters/setters, `keyof`, utility types, enums, `@ts-` comments, `Date` objects,
  Temporal, BigInt or `Intl`. The `this` parameter is glossed at 1.2.3:76-78,
  `NodeJS.Timeout` at 1.2.7:27, `Set<() => void>` is a type argument. Pass.
- Inline explanations (plan table): function declaration/expression/arrow, default and
  rest parameters, `map`/`filter`/`reduce`/`forEach`, `void`, `name`/`length`, `this`
  parameter, `TypeError`, `Math.max`, `arguments`, `new`, `sort` in place, `Date.now()`,
  `Number.isInteger` (Section 1.1.7), `parseInt`, `Set`, `setTimeout`/`clearTimeout`,
  `mock.timers`, `-Infinity`, `reduceRight`, `join`, method shorthand, spread in calls
  are all glossed at or before first use. Exceptions are findings 3, 4 and 10.
- Facts re-fetched 2026-12-01: nodejs.org/api/test.html (MockTimers "Added in: v20.4.0,
  v18.19.0", history "v23.1.0 The Mock Timers is now stable"; anchor `class-mocktimers`
  exists); tc39.es (anchor `sec-ordinarycallbindthis` present on the multipage file);
  MDN `parseInt` (radix 0 or missing: inferred; nonzero outside 2-36: `NaN`), matching
  1.2.9:30-31. All ten further-reading URLs return 200.
- check-book: 172 files, no problems. check-refs: 0 broken (139 forward).
  typecheck:examples: ok (both configs).

## Outputs re-run

Every `$ ` command in the chapter (55) was re-run by script from the repository root
(lab commands from acme-orders/) and compared with test durations and `duration_ms`
normalized: all 55 match, including the four `tsc | grep | fold` outputs, the impure
counter's grep (with its repeated `✖` line) and the lab's `--input-type=module -e`
runs. All 53 `// file:` and `// excerpt:` blocks are byte-identical to (or verbatim
inside) their files. The real-timer outputs (debounce-demo, debounce-per-call,
debounce-what-ifs, cheat-sheet) were run three more times: identical each time. The
uncited `implicit-this.mts` tsc error reproduces as quoted.

## Findings

Meaning-preserving fixes:

1. Accuracy, 1.2.7:119 (and examples/1.2/timing.test.mts line 32). The comment
   "30-90 dropped; 120 is 100 ms after 0" is wrong: the call at 120 ms is 120 ms after
   the last run. Change to "// 30-90 dropped; 120 is at least 100 ms after 0" in the
   file and the book block (84 characters; output unchanged).
2. Accuracy, 1.2.14:94 (and examples/1.2/solutions/ex-lost-this.mts). "bind returns
   a copy of add whose `this` is fixed to the cart": `bind` returns a new bound
   function that calls `add`, not a copy (Section 1.2.3 says "a new bound function").
   Change to "// bind returns a new function that calls add with `this` fixed to the
   cart." (code comment; no prose words).
3. Term before definition, 1.2.2:98. `// a predicate` (and `filter` "predicate" at
   1.2.2:113) precede the gloss at 1.2.2:132 ("a function answering `true` or
   `false`"). Move the gloss into the comment at line 98: `// a predicate: answers
   true or false`, and shorten line 132-133 to "returns a predicate that remembers
   5000" (net zero prose words; update examples/1.2/order-filters.mts accordingly).
4. Undefined abbreviation, 1.2.6:263. "negligible next to any I/O": I/O is not used
   or defined elsewhere in Part 01 (1.2.5:294 says "input and output"). Change to
   "negligible next to any request or file access" (+1 word; 1.2.6 is at 498/500).
5. Missing output, 1.2.3:253-255. TS2683 from examples/1.2/broken/implicit-this.mts is
   quoted in prose only. Either add the real block
   (`$ npx tsc -p examples/1.2/broken | grep implicit-this | fold -s -w 90`, output:
   `examples/1.2/broken/implicit-this.mts(3,10): error TS2683: 'this' implicitly has
   type` / `'any' because it does not have a type annotation.`) after line 255, or keep
   the quote; the quoted fragment is correct. Adding the block costs no prose words.
6. Consistency, 1.2.6:113. Every other core section has a `### What if we change it?`
   heading; 1.2.6's what-ifs (the `save10` line in pricing-pipeline.mts and
   partial.mts) sit under "A pricing pipeline". Insert `### What if we change it?`
   before line 113 (headings are not counted as prose words by word-count.mjs;
   confirm with the script).
7. Unexplained output, 1.2.5:209-219. The impure-counter grep output shows
   `✖ prices a free-shipping order` twice with no word on why (the runner lists failed
   tests again in its closing summary). Add "(the failure summary repeats the failing
   test)" to line 209, and trim the same number of words elsewhere in 1.2.5 (500/500).
8. Minor glosses (nits; the author may decline for word budget): "scroll handler"
   (1.2.7:5; plan's cross-reference "event handler, Section 2.3.2" is missing), "CSV"
   (1.2.9:10, code comment: "comma-separated text"), `JSON.stringify` (1.2.14:183,
   comment says why, not what: "turns the string into JSON text, so quotes show the
   spaces"), `length` (1.2.3:174-175: it counts parameters before the first default
   or rest parameter; add "(before any default or rest parameter)" or leave as is).
   Re-wrap the over-long prose lines 1.2.1:37 and 1.2.9:122 (render the same).

Resolved (author decision delegated to the orchestrator, 2026-12-01; logged in
course/decisions.md):

9. Fixed amounts vs percentages. 1.2.8:361-362 says percentage discounts and tax
   "produce fractions of a cent, so they need a rounding policy" (Chapter 1.4), and the
   plan restricts this chapter to fixed amounts (rounding policy owned by 1.4). Yet
   quiz Q7 (1.2.12:70, `tenPercentOff = (n) => n - n / 10`, answer 1.2.14:44-46 "the
   discount is a percentage"), the pricer (1.2.3:105, `totalMinor * this.taxBps /
   10000`) and quiz Q4/Q5 compute percentages of minor-unit amounts. Every chosen input
   divides evenly, so no output is wrong. Options: (a) keep, and add one comment per
   file ("inputs chosen so the result is a whole number; rounding: Chapter 1.4");
   (b) change Q7 to a fixed-amount threshold rule where order still matters (for
   example `amountOff(500)(6000)` with shipping 500 free from 6000), rerunning q7 and
   updating the plan notes and 1.2.14; leave 1.2.3 and Q4/Q5 (tax illustrations, not
   pricing rules). Log the choice in course/decisions.md.

Resolution: item 9, option (a). The examples stay; each place that computes a
percentage of a minor-unit amount gets the comment "// Inputs chosen to divide evenly;
rounding money is taught in Chapter 1.4." (pricer-callback.mts in 1.2.3, quiz
q4-bind-twice.mts and q7-pipe-order.mts in 1.2.12, ex-bind-this.test.mts in 1.2.14).
Quiz Q5 is prose with no code, so it has no comment. Outputs re-run, unchanged.

Applied 2026-12-01: items 1-8 as described (item 5: real tsc block added and the prose
quote dropped; item 6: the 1.2.6 paragraph split so the base explanation stays under
"A pricing pipeline"; item 8: all four glosses, the scroll handler as "a scroll event
handler (Section 2.3.2)"). Headings count as prose words in word-count.mjs, so 1.2.5,
1.2.6 and 1.2.7 were trimmed elsewhere to stay at their ceilings.
