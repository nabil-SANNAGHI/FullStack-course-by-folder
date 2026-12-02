# Review — Chapter 1.5 Collections, Iterators & Generators

Reviewed 2026-12-02 (Node.js 26.14.0, TypeScript 6.0.3, @types/node 26.6.6, tsx 4.23.15)
against course/brief.md, course/style-guide.md, course/plans/chapter-1.5.md and
course/plans/part-01.md (term ownership section 3, allowed-before-taught section 4, lab
arc section 6), applying .claude/skills/review-section/SKILL.md to all 13 sections.
Review only: no book, example or acme-orders file was changed; nothing committed.

Verdict: ready after fixes. No finding changes a run, an output or a test count.

## Chapter-level checks

- Anatomy: all ten items present and in order (1.5.1 = items 1-2 with the chapter
  heading and `::: version` box, 1.5.2-1.5.6 core, 1.5.7 lab, 1.5.8 clinic, 1.5.9
  exercises, 1.5.10 interview, 1.5.11 quiz, 1.5.12 summary/cheat sheet/further reading,
  1.5.13 Answer Key). Pass.
- Core sections 1.5.2-1.5.6: each has motivation, an intuition picture (shelf,
  cloakroom/cabinet/guest list, ticket dispenser, cook with a bookmark, assembly line),
  bold definitions, a smallest and a realistic example with real output, and
  `### What if we change it?`, `### Common mistakes`, `### Trade-offs`,
  `### Performance, security and testing` as their own subsections. Every step 7 has
  broken code, real output, symptom, diagnosis and fix. 1.5.2 says "No security point
  applies" in one sentence. Pass.
- Interview: 10 questions in `::: interview` callouts, each with a model answer citing a
  saved example and one follow-up; 10 follow-up notes in 1.5.13. Counted as
  scripts/word-count.mjs counts: questions 8-12 words; model answers 68-82 (plan 72-78:
  q1 68, q5 80, q9 82, q10 79 outside); follow-ups 4-7 words (plan at most 6: q3, q5,
  q10 have 7). Section 955/1,000. See decision A.
- Quiz: 9 questions (3 code questions from examples/1.5/quiz/), no answers in 1.5.11;
  all 9 answered in 1.5.13. The three code answers carry real output that matches a
  re-run; the six others cite saved files (array-what-ifs.mts, map-set-what-ifs.mts,
  iteration-what-ifs.mts, manual-iteration.mts, no-consumer.mts, lazy-validation.mts and
  acme-orders/src/lib/paginate.test.mts), each re-run and showing what is quoted. Pass.
- Exercises: 6 (2 per tier). The four fix/extend exercises name existing starters in
  examples/1.5/exercises/; each type-checks and prints the bug the text describes
  (`top 2: A-2 $49.99, A-1 $250.00` and a reordered caller list; `constructor:
  'function Object() { [native code] }1'` and `2 of 3`; `orders read: 100000`;
  `A1 A2 A3 A4 B1 C1 C2`). The two "write" exercises need no starter. Every exercise
  has a solution file in examples/1.5/solutions/ (plus demos for the four starters) and
  key-line excerpts with real demo and filtered test output in 1.5.13, as plan 1.5.13
  and decision 2026-12-02 (1.3.14) allow; `node --test *.test.mts` in solutions/: 18
  pass, 0 fail. Pass.
- Prose words (`node scripts/word-count.mjs --sections`): 6,097, within 5,500-7,000 and
  the plan's 5,670-6,930. Every section at or under its ceiling: 1.5.1 386/400, 1.5.2
  570/580, 1.5.3 569/580, 1.5.4 512/520, 1.5.5 504/540, 1.5.6 461/480, 1.5.7 527/540,
  1.5.8 310/330, 1.5.9 229/240, 1.5.10 955/1,000, 1.5.11 127/140, 1.5.12 184/200,
  1.5.13 763 (floor 700, ceiling 770). Pass; the fixes below are sized to fit.
- Lists/tables (item lines over non-code lines): 1.5.1 19% (objectives), 1.5.2 6%,
  1.5.3 8%, 1.5.4 11%, 1.5.6 7% (the four allowed comparison tables), 1.5.12 35%
  (further-reading links, exempt by decision 2026-12-02), all others 0% except finding
  1's accidental list in 1.5.8. Pass.
- Lab: matches plan section 3, plan 1.5.7 and part-01.md row 1.5. `git diff --stat
  3ac2d97 HEAD -- acme-orders examples/tsconfig.json` shows exactly the four created
  files (order-index.mts, order-index.test.mts, paginate.mts, paginate.test.mts) and the
  one-line `lib` change in acme-orders/tsconfig.json (`["es2025", "esnext.temporal"]`);
  examples/tsconfig.json is byte-identical to its pre-1.5.3 content (override removed);
  nothing under web/, no package.json change. API, tests and the "does not solve"
  paragraph agree with the plan. Re-run: `npm test` 156 pass / 0 fail (146 + 10),
  `npm run typecheck` exit 0. The failing `npx tsc | grep -v TS7006 | fold` output
  (1.5.7:360-374) was reproduced in a scratch copy of acme-orders/ with `lib` set back
  to es2024: identical (6 errors; 3 TS7006 lines filtered). Pass.
- Term ownership (part-01.md section 3): `finally` (1.5.5, 1.5.10; Chapter 1.7), async
  generators (1.5.5; Chapter 1.6), `WeakMap` (1.5.3, 1.5.10, 1.5.13; Chapter 1.9, no
  code), garbage collection (1.5.13, glossed; Chapter 1.9), the `[string, number]` pair
  (Chapter 1.10), generics (lab comment; Chapter 1.11), `lib` (Chapter 1.12), API
  pagination (Chapter 7.2) all carry a reference. Grep of examples/1.5 and the four lab
  files: no promises, `async`/`await`, `for await`, `finally`, `using`, `WeakMap`/
  `WeakSet`/`WeakRef`, timers or module syntax beyond `import`/`export`. Exceptions
  (both finding 6): `finally` unglossed at 1.5.5, narrowing in clinic-inspect.mts.
- Allowed-before-taught TypeScript: no `as` other than English words in test names, no
  `!`, `satisfies`, `keyof`, generic declarations, utility types (only `Record<string,
  number>` read in the ex-sku-counts starter, glossed in Section 1.3.3), enums,
  `declare` or `@ts-` comments. Type arguments to built-in generics only (`Map`, `Set`,
  `ReadonlySet`, `ReadonlyMap`, `Iterable`, `Iterator`, `IteratorResult`, `Generator`).
  Pass.
- Inline explanations (plan table): glossed at or before first use: callback arguments,
  `map`/`filter`/`reduce`, find family, short-circuit, `includes`, `flat`/`flatMap`,
  `forEach`, `Array.from`, array-like, `_`, mutating vs change-by-copy, comparator,
  default sort order, `localeCompare`, `||` tie-break, `readonly` + `sort` (TS2339),
  broken/ command, `slice`, `Map`/`Set` methods, dictionary, hash table, sublinear,
  linear scan, insertion order, entry pair, `Object.entries`/`fromEntries`,
  `Object.keys` order, JSON of a Map, ES2025 Set methods, set-like, `ReadonlySet`,
  `groupBy`, null prototype, `WeakMap`, iterator/iterable/protocol, consumer,
  one-shot, `in`, computed key, rest element, `for...in`, TS2488, generator,
  `function*`, generator method, `yield`/`yield*`, `Generator<T, TReturn, TNext>`,
  `next(value)`, lazy evaluation, infinite sequence, destructuring swap, iterator
  helpers, terminal helper, pull-based pipeline, `Iterator.from`, `[, count]` hole,
  `IteratorObject`, pagination, page size, index, type stripping (Section 1.1), TS7006,
  tenant. Exceptions: findings 6 and 7.
- Results tables re-run (scratch script, not kept): 1.5.2 (`sort`/`reverse` return the
  same array, `splice` the removed items, `a[i] = v` evaluates to `v`, the four copy
  methods return new arrays and leave the original), 1.5.3 (key types, order, missing
  key, JSON `{}` for Map and Set, `constructor` inherited only by the object), 1.5.4
  (array, string by code point, Map entries, Set values, segments with a `segment`
  string, generator values, plain object `is not iterable`), 1.5.6 (a helper result
  has no `length`, index, `sort` or `reverse` and is one-shot). All cells match.
- Edition/Baseline facts re-checked 2026-12-02: tc39/proposals finished-proposals.md:
  Sync Iterator helpers 2025, New Set methods 2025, Array Grouping 2024, Change Array by
  Copy 2023, Array find from last 2023, flat/flatMap 2019, Iterator Sequencing 2026,
  Upsert 2026, iterator chunking 2027. tc39.es/ecma262: introduction lists "iterators and
  generators" for ES2015 and "requiring that Array.prototype.sort be a stable sort" for
  ES2019; `sec-array.prototype.sort` "i.e., the sort is stable"; SortCompare applies
  `ToNumber(? Call(comparator, ...))`; Map/Set "sublinear on the number of elements";
  anchor `sec-iteration` exists. MDN: `Set.prototype.union` "Baseline 2024", `Iterator`
  `take` and `from` "Baseline 2025", `Map.groupBy`, `Object.groupBy`, `toSorted`
  "Widely available"; `WeakMap.prototype.set` throws `TypeError` for a key that is not an
  object or non-registered symbol (1.5.13 note 4 holds). Node.js 26.14.0: `typeof
  Iterator.concat`, `getOrInsertComputed`, `getOrInsert` "function", `chunks`
  undefined; TypeScript 6.0.3 declares `getOrInsertComputed` only in
  lib.esnext.collection.d.ts (1.5.1 box holds). Pass, apart from finding 2.
- `\u` escapes on disk: 37 of the 38 `// file:` blocks are byte-identical to their
  files (the 38th, examples/tsconfig.json, matches apart from the display header, as in
  Sections 2.1.7 and 2.7.8) and the 7 `// excerpt:` blocks are verbatim substrings. The one
  escape the chapter's code shows (`"A\u{1F44D}"`, manual-iteration.mts) is an escape on
  disk; `LC_ALL=C grep -P '[^\x00-\x7F]'` finds no non-ASCII character in examples/1.5
  or the four lab files. The quiz shows the escape in prose only. Pass.
- Forward references kept: every "Chapter 1.5" citation in book/ outside the chapter
  (Sections 1.1.1, 1.1.3, 1.1.8, 1.2.2, 1.2.5, 1.2.9, 1.3.6, 1.3.11, 1.4.2, 1.4.3 (three),
  1.4.6 (two), 1.4.8, 1.4.13, 1.4.14, 2.2.1, 2.3.4) is picked up: `map` and the method
  family, `toSorted`/non-mutating methods and the default sort (1.5.2, naming 1.2.2,
  1.2.5, 2.3.4, 1.4.6 and 1.4.8), `Map`/`Set` and SameValueZero keys (1.5.3, naming
  1.1.8, 1.2.9, 1.4.3, 1.4.8 and 1.3.6), `Symbol.iterator`, why spread splits by code
  points and why segments loop (1.5.4, naming 1.4.2 and 1.4.6). No "Section 1.5.x"
  reference exists outside the chapter. The glossary row `Intl.Segmenter` already says
  "(Section 1.5.4)". Pass.
- check-book: 213 files, no problems. check-refs: 1,400 references, 0 broken (147
  forward). typecheck:examples: ok (both configs).

## Outputs re-run

Every `$ ` command in the chapter (48) was re-run by script, twice, from the repository
root (lab commands from acme-orders/), with test durations and `duration_ms` normalized
and trailing spaces ignored: 47 match, including the four broken/ `tsc | grep | fold`
outputs, the 18 filtered solution test runs and demos, the two lab `node --test` runs,
`npm test` (156), `npm run typecheck` and `npm run typecheck:examples`. The 48th, the
lab's failing `npx tsc` (1.5.7:360), now passes by design and was reproduced from an
es2024 copy as described under "Lab": identical. The claim at 1.5.7:427-428 that
earlier broken/ files report unchanged errors was checked by re-running all 39 broken/
commands of Chapters 1.1-1.4 under es2025: 0 mismatches (see finding 5 for the wording).

## Findings

Meaning-preserving fixes:

1. Rendering bug, 1.5.8:144-145. The wrapped line "1. Re-filing brings both to 1.
   Symptom: ..." starts with `1. `, which interrupts the paragraph as an ordered list
   in CommonMark (the site's renderer; micromark probe printed `<p>...recount of</p>
   <ol><li>Re-filing brings both to 1. ...</li></ol>`). Re-wrap 144-148 so no line
   starts with a number and a period, e.g. "After the assignment, the index still
   files A-1 under draft: 0 against a recount of 1. Re-filing / brings both to 1. ...".
   Word-neutral. It is the only such line in book/ (awk scan); check-book does not
   catch it (see decision C).
2. Accuracy, 1.5.6:10-11. "`Iterator.prototype`, the prototype (Section 1.3.3) of every
   built-in iterator and generator object" is not exact: `Object.getPrototypeOf([].values())
   === Iterator.prototype` printed `false`; the array iterator's prototype's prototype is
   `Iterator.prototype` (`true`). Change to "`Iterator.prototype`, which is on the
   prototype chain (Section 1.3.3) of every built-in iterator and generator object"
   (+4; 1.5.6 461 -> 465/480). The glossary row ("methods on `Iterator.prototype`, so
   every ... has them") is correct as it is.
3. Wrong citation, 1.5.13:299-300 (interview note 10). "Use `values()` or
   `Iterator.from(array)`, then chain helpers, as the date-range test does": the
   date-range test calls `Iterator.from(range)` on a `DateRange`, not an array. Change
   to "as helpers-what-ifs.mts and helpers-basics.mts do" (`[1, 2, 3].values().map`,
   `Iterator.from([1, 2, 3, 4, 5])`; word-neutral, 763/770).
4. Misleading wording, 1.5.7:376. "TypeScript does not know ES2025's Set methods and
   iterator helpers yet" reads as a TypeScript limitation; TypeScript 6.0.3 knows them
   under `lib` es2025, which is the point of the step. Change to "Under `lib` es2024,
   TypeScript does not know ES2025's Set methods and iterator helpers" (+2; 1.5.7
   527 -> 529/540).
5. Claim not shown by its output, 1.5.7:427-428. "At the root, the examples pass and
   earlier broken/ files report unchanged errors:" precedes `npm run
   typecheck:examples`, which excludes broken/ and cannot show it. The claim is true
   (all 39 broken/ commands of Chapters 1.1-1.4 re-run identical under es2025). Change
   to "At the root, the examples pass:" (-6 words; 1.5.7 then 523/540 with finding 4),
   or keep the fact as "(earlier broken/ outputs were re-run unchanged)".
6. Jargon without a gloss (each within its ceiling):
   - 1.5.1:8 "MDN Baseline 2024 and 2025": "Baseline" is defined nowhere in the book.
     Change to "(MDN Baseline 2024 and 2025, the year every major browser supported
     them; older browsers lack them)" (+8; 1.5.1 386 -> 394/400).
   - 1.5.1:11 "finished for 2026": plan section 5 asks to gloss "finished" as Stage 4.
     Change to "finished (Stage 4, Section 1.4.4) for 2026" (+4; 398/400 with the
     item above).
   - 1.5.5:55-56 "uses `finally` (Chapter 1.7)": the gloss appears only later, at
     1.5.10:79. Change to "uses `finally`, a block that runs however its code exits
     (Chapter 1.7)" (+8; 1.5.5 504 -> 512/540).
   - 1.5.8:176-178 (examples/1.5/clinic-inspect.mts): `Symbol.iterator in parsed` on an
     `unknown` value compiles only because tsc narrows through the `isObject` constant
     (narrowing, Chapter 1.10), unexplained. Add the comment
     `// tsc allows in parsed after this check (narrowing, Chapter 1.10)` above line
     178 in the file and the book; re-run, output unchanged (code words only).
7. Nits (the author may decline for budget):
   - Re-wrap prose lines over 90 characters: 1.5.8:92 (102) and 1.5.12:11 (149); both
     render the same. Remove the double blank line at 1.5.7:401-402.
   - 1.5.6:157 "reject a negative or `NaN` count": only `-1` is shown; add "(the
     specification also rejects NaN)" or a `take(NaN)` line to helpers-what-ifs.mts.
   - 1.5.5:147 "no arrays built" -> "no intermediate arrays built" (the batch itself
     holds an array; +1).
   - 1.5.3: `clear` is named only in catalog-sets.mts's `ReadonlySet` comment (line 90);
     the plan's method row lists it. Either add `stock.clear()` to map-set-basics.mts
     (output changes: re-run and re-paste) or leave it.
   - 1.5.4:25 comment `tsc: ArrayIterator<number>` precedes the explanation of lib
     iterator names at 1.5.4:64-67; add "(see below)" or leave.

Resolved (decided by the orchestrator for the author, 2026-12-02; course/decisions.md):

A. Interview length plan (plan 1.5.10: answers 72-78 words, follow-ups at most 6): q1's
   answer has 68 words, q5 80, q9 82, q10 79; follow-ups 3, 5 and 10 have 7 words. The
   section is 955/1,000 and every answer is complete. Options: (a) accept as is and log
   it (recommended: the plan's range is a budgeting device, the ceiling holds); (b) trim
   q5, q9, q10 and the three follow-ups and add 4 words to q1.
B. 1.5.2:139-140 names `pop`, `shift`, `unshift` and `fill` without a gloss (their first
   use in Part 01; `push`, `splice`, `sort`, `reverse` are covered). Options: (a) gloss
   briefly: "`pop`, `shift` (remove an end item), `unshift` (add at the front), `fill`"
   (+7; 570 -> 577/580; recommended); (b) drop the four names (-4 words); (c) leave.
C. Tooling, not book text: check-book did not flag finding 1. A check that a prose line
   starting with `1. ` or `1) ` follows a non-list, non-blank line would catch it.
   Options: (a) add it to scripts/check-book.mjs (then run site `npm test`); (b) leave.

Decisions: A accepted as is (the section is within its ceiling). B glossed:
"`unshift` (add or remove at either end)" and "`fill` (overwrite slots)" (1.5.2
578/580). C added to scripts/check-book.mjs and course/style-guide.md section 4; over
all 213 book files it flagged only 1.5.8:145 before the fix and nothing after.

## Fixes applied (2026-12-02)

Findings 1-6 as proposed (finding 5: "At the root, the examples pass:"). Nits: re-wraps
(1.5.8:92, 1.5.12:11, and paragraphs the edits lengthened in 1.5.2, 1.5.6, 1.5.7,
1.5.13), double blank line removed; `take(NaN)` added to helpers-what-ifs.mts (output
gains `RangeError: NaN must be positive`); "no intermediate arrays built";
`stock.clear()` added to map-set-basics.mts (output gains `0`); manual-iteration.mts
comment moved above its line with "(lib names, see below)" (output unchanged). Words:
chapter 6,126; 1.5.1 399/400, 1.5.2 578/580, 1.5.5 513/540, 1.5.6 465/480, 1.5.7
522/540, 1.5.8 310/330, 1.5.13 763/770.
