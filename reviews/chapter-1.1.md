# Review — Chapter 1.1 Values, Scope & Closures

Reviewed 2026-12-01 (Node.js 26.14.0, TypeScript 6.0.3, @types/node 26.6.6, tsx 4.23.15)
against course/brief.md, course/style-guide.md, course/plans/chapter-1.1.md and
course/plans/part-01.md (term ownership section 3, allowed-before-taught section 4),
applying .claude/skills/review-section/SKILL.md to all 14 sections. Review only: no
book, example or acme-orders file was changed; nothing committed.

Verdict: ready after fixes. No finding changes a run, an output or a test count.

## Chapter-level checks

- Anatomy: all ten items present and in order (1.1.1 = items 1-2, 1.1.2-1.1.7 core,
  1.1.8 lab, 1.1.9 clinic, 1.1.10 exercises, 1.1.11 interview, 1.1.12 quiz, 1.1.13
  summary/cheat sheet/further reading, 1.1.14 Answer Key). Pass.
- Core sections 1.1.2-1.1.7: each has steps 7, 8 and 9 as their own `###` subsections;
  step 7 has broken code, real output, symptom, diagnosis and fix in every section.
  1.1.7 states "Security does not apply." in one sentence. Pass.
- Interview: 10 questions in `::: interview` callouts, model answers 80-83 words, one
  follow-up each; 10 follow-up answers in 1.1.14. Pass.
- Quiz: 9 questions, no answers in 1.1.12; all 9 answered in 1.1.14 (three code
  questions with real output, matching the plan's quiz notes). Pass.
- Exercises: 6 (2 per tier), each with a full solution in examples/1.1/solutions/ and
  real output in 1.1.14. Pass.
- Prose words (`node scripts/word-count.mjs --sections`): 6,507, within 5,500-7,000
  and within the plan's 5,940-7,000. Every section is at or under its plan ceiling:
  1.1.1 496/500, 1.1.2 530/550, 1.1.3 549/550, 1.1.4 499/500, 1.1.5 567/600, 1.1.6
  422/450, 1.1.7 340/350, 1.1.8 492/500, 1.1.9 347/350, 1.1.10 200/200, 1.1.11
  1,000/1,000, 1.1.12 148/150, 1.1.13 188/200, 1.1.14 729 (floor 700, ceiling 770).
  Pass.
- Lists/tables (item lines over non-code lines): 1.1.1 13%, 1.1.3 13% (the one
  allowed comparison table), 1.1.13 17% (further-reading bullets), all others 0%. Pass.
- Lab: matches plan section 3 and part-01.md row 1.1. src/orders/order-number.mts
  (no module-level `let`; only `DEFAULT_START` and exports) and order-number.test.mts
  (the 5 planned tests); nothing under web/ or package.json changed; README unchanged
  (logged). Re-run: `node --test src/orders/order-number.test.mts` 5 pass,
  `npm test` 117 pass / 0 fail, `npm run typecheck` exit 0. Pass.
- Term ownership (part-01.md section 3): no "getter", "pure", "side effect",
  "first-class", "event loop", "promise" or "generic" in the chapter. Forward
  references present for module (1.8), shallow copy and immutability (1.3), `#private`
  (1.3), higher-order function and callback (1.2), `Map` (1.5), `throw`/`RangeError`
  and `try`/`catch` (1.7), garbage collection (1.9), type stripping (1.12), tsx
  (2.1.2). Two borderline uses (prototype, minor units) are findings 6 and 9.
- Allowed-before-taught TypeScript: grep of examples/1.1 and acme-orders/src/orders
  finds no `as` (other than `as const`), `!`, `satisfies`, declared generics, classes,
  `Object.is`, promises, timers, `keyof`, utility types, enums or `@ts-` comments.
  `unknown` appears only in hoisting.mts's `() => unknown`. Pass.
- Facts re-fetched 2026-12-01: nodejs.org/api/test.html (default patterns include
  `**/*.test.{cts,mts,ts}` unless `--no-strip-types`; process isolation is the default;
  randomization "Added in: v26.1.0", Stability 1.0 Early development; `--test-random-seed`
  enables it); nodejs.org/api/assert.html (strict mode `equal` uses `Object.is`;
  legacy mode uses `==`); tc39.es/ecma262 (anchors `sec-environment-records`,
  `sec-let-and-const-declarations` and CreatePerIterationEnvironment exist). All nine
  further-reading URLs return 200.
- check-book: 158 files, no problems. check-refs: 0 broken (121 forward).
  typecheck:examples: ok.

## Outputs re-run

Every `$ ` command in the chapter was re-run by script from the repository root (lab
commands from acme-orders/) and diffed with durations normalized: all 49 commands
match. Two of the three `tsc | fold -s -w 90` outputs differ only by the trailing
spaces fold leaves, which course/decisions.md (2026-11-18) says to trim. All 47
`// file:` blocks are byte-identical to their files; 1.1.8's `// excerpt:` block
matches examples/1.1/shared-state.test.mts lines 6-12. The `--test-random-seed=1` order and the
failing-test grep output reproduced exactly.

## Findings

Meaning-preserving fixes:

1. Rule (decisions 2026-11-18, tsc wrapping), 1.1.3:132-136 and 1.1.3:147-153. The
   first `npx tsc -p examples/1.1/broken | grep ... | fold -s -w 90` is shown without
   saying what broken/ is, what `tsc` is, or that `grep` keeps one file's errors and
   `fold` only wraps lines; the decision requires the text to say so. Add before line
   132: "`npx tsc -p examples/1.1/broken` runs the TypeScript compiler on the
   deliberately broken files (excluded from `npm run typecheck:examples`); `grep` keeps
   this file's errors and `fold` only wraps long lines." 1.1.3 is at 549/550, so trim
   about 35 words elsewhere in 1.1.3 (for example the "Trade-offs" sentence "Learn
   `var` only to read legacy code.", which the interview Q2 repeats).
2. Undefined before use, 1.1.3:65 (and 1.1.4:46). `"legacyRate" in globalThis` uses
   the `in` operator two sections before 1.1.5:80-81 explains it. Move the gloss
   ("the `in` operator checks whether an object has a property") to 1.1.3:78-79, where
   the `on globalThis: false` line is discussed, and drop it from 1.1.5:80-81 (net
   zero words in the chapter).
3. Consistency with the scenario, 1.1.4:6-7. "A pricing function kept an old VAT rate
   because a same-named parameter hid the updated one" reads as the scenario's VAT bug,
   which 1.1.1:22-24 and 1.1.6 attribute to a rate read once at startup. Change to
   "Another pricing function read an old VAT rate because ...", so shadowing is a
   second incident, not a different cause of the same one.
4. Accuracy, 1.1.11:68-69 (Q6). "Only a `let` in the head fixes it" contradicts the
   follow-up answer (1.1.14:453-455: a function parameter, a `map` index, `for (const x
   of ...)`). Change to "A `let` must be in the head: clinic-outer-let.mts declared ...".
5. Accuracy, 1.1.7:14-15. "`describe` and `it` group tests": `it` is an alias of
   `test` (nodejs.org/api/test.html), it does not group. Change to "`describe` groups
   tests, and `it` is another name for `test`".
6. Term ownership, 1.1.5:181. "share methods through a prototype": prototype is owned
   by 1.3 and may be mentioned early only from 1.2. Change to "share one copy of each
   method across instances" (interview Q8 at 1.1.11:90 already says it that way).
7. Precision, 1.1.6:16 vs 1.1.6:90. The third cause is "capturing a parameter of one
   call", but the React case is a component's local `const count`. Change line 16 to
   "capturing a parameter or local binding of one call while later calls bring newer
   values".
8. Undefined before use, 1.1.3:168 (also 1.1.9:128, 1.1.14:127). `.map((read) =>
   read())` is used without a word; 1.1.2:186-187 glosses `some` with a Chapter 1.2
   reference. Add to 1.1.3:184-186 "(`map` calls each function and collects the
   results; Chapter 1.5)" and pay for it with the trim in finding 1.

Resolved (author decisions delegated to the orchestrator, 2026-12-01; logged in
course/decisions.md; items 1-8 applied as described):

9. Term ownership, minor units. 1.1.6:46 (`// flat shipping in minor units`) and
   1.1.14:216 (`// fixed discount in minor units (cents)`) use a term part-01.md
   assigns to 1.4 with early mention allowed only from 1.2; the chapter plan itself
   prescribes "amounts in minor units". Options: gloss as "minor units (cents;
   Chapter 1.4)" in both comments (and examples/1.1/price-quoter.mts,
   solutions/ex-promo.mts), or add 1.1 to the term's "may be mentioned earlier"
   column in part-01.md. Either way log it in course/decisions.md.
10. Exercise starting points, 1.1.10:163-185. Guided 1, Guided 2 and Independent 2 say
    "fix a ..." in a file the reader does not have; the broken version exists only in
    the Answer Key's solution. Either describe the broken code in one more sentence
    each (the section is at its 200-word ceiling) or reword as "write ... so that ...".
11. Minor glosses (nits; the author may decline for word budget): `10_000` numeric
    separators (1.1.4:85, first use), `Number.isInteger` (1.1.7:104, explained only in
    1.1.8:93-95), `label.name` (1.1.9:40), "regular expression" (1.1.7:148). Also
    1.1.14:462-463 has a short line ("... checks `current()`. Exporting") that could be
    re-wrapped; it renders the same.

Resolutions: item 9, minor units glossed in prose at first use (1.1.6); later use kept;
part-01.md unchanged. Item 10, starter files in examples/1.1/exercises/ referenced by
1.1.10 and the Answer Key; 1.1.10 ceiling 220. Item 11, all glosses added at first use
(code comments for `10_000`, `Number.isInteger`, `label.name`; prose for regular
expression); 1.1.14 line re-wrapped.
