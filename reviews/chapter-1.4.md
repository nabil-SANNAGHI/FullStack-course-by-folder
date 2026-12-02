# Review — Chapter 1.4 Types, Coercion, Numbers, Strings & Dates

Reviewed 2026-12-02 (Node.js 26.14.0, TypeScript 6.0.3, @types/node 26.6.6, tsx 4.23.15;
ICU 78.3, CLDR 48.0, Unicode 17.0, tz 2026e from `process.versions`) against
course/brief.md, course/style-guide.md, course/plans/chapter-1.4.md and
course/plans/part-01.md (term ownership section 3, allowed-before-taught section 4, lab
arc section 6), applying .claude/skills/review-section/SKILL.md to all 14 sections.
Review only: no book, example or acme-orders file was changed; nothing committed.

Verdict: ready after fixes. No finding changes a run, an output or a test count.

## Chapter-level checks

- Anatomy: all ten items present and in order (1.4.1 = items 1-2 with the chapter
  heading and `::: version` box, 1.4.2-1.4.7 core, 1.4.8 lab, 1.4.9 clinic, 1.4.10
  exercises, 1.4.11 interview, 1.4.12 quiz, 1.4.13 summary/cheat sheet/further reading,
  1.4.14 Answer Key). Pass.
- Core sections 1.4.2-1.4.7: each has motivation, intuition (its own subsection in
  1.4.4-1.4.7; folded into "The problem" in 1.4.2 and 1.4.3), definitions, a smallest
  and a realistic example with real output, and `### What if we change it?`,
  `### Common mistakes`, `### Trade-offs`, `### Performance, security and testing` as
  their own subsections. Every step 7 has broken code, real output, symptom, diagnosis
  and fix. 1.4.2 says "No performance point applies" in one sentence. Pass.
- Interview: 10 questions in `::: interview` callouts; counted as
  scripts/word-count.mjs counts (tokens with a letter or digit): questions 7-11 words,
  model answers 73-78 (plan: 72-78), one follow-up each (at most 6 words after
  "Follow-up:"); 10 follow-up notes of 1-3 sentences in 1.4.14. Pass.
- Quiz: 9 questions, no answers in 1.4.12; all 9 answered in 1.4.14, the three code
  questions (q1, q4, q8) with real output that matches a re-run. Pass, apart from
  findings 2 and 3.
- Exercises: 6 (2 per tier). The four fix/extend exercises name existing starters in
  examples/1.4/exercises/; each type-checks and prints the bug the text describes
  (`ordering 21 mugs`, `2.51 mugs`, `1 mugs`; `tax 4.13` / `total 54.13`;
  `Mar 10, 2026, 6:00 PM` under any `TZ`; `line discounts [ 200, 200, 125 ] sum 525`).
  The two "write" exercises need no starter. Every exercise has a full solution file in
  examples/1.4/solutions/ (plus demo files for five of them) and key-line excerpts with
  real demo and filtered test output in 1.4.14, as the plan allows. Pass.
- Prose words (`node scripts/word-count.mjs --sections`): 6,493, within 5,500-7,000 and
  the plan's 5,940-7,000. Every section at or under its ceiling: 1.4.1 406/420, 1.4.2
  449/460, 1.4.3 549/560, 1.4.4 470/480, 1.4.5 524/540, 1.4.6 459/470, 1.4.7 550/560,
  1.4.8 521/540, 1.4.9 321/340, 1.4.10 230/240, 1.4.11 937/1,000, 1.4.12 123/140,
  1.4.13 186/200, 1.4.14 768 (floor 700, ceiling 770). Pass; 1.4.14 has 2 words of
  headroom, so its fixes (findings 2 and 3) are written to be word-neutral or shorter.
- Lists/tables (item lines over non-code lines, blank lines included as in the 1.3
  review): 1.4.1 20% (objectives), 1.4.2 11%, 1.4.3 7%, 1.4.7 6% (the allowed comparison
  tables), 1.4.13 44% (further-reading links, exempt by decision 2026-12-02), all
  others 0%. 1.4.5's rounding-modes comparison is printed by rounding.mts instead of a
  Markdown table (better: the values are a real run). Pass.
- Lab: matches plan section 3, plan 1.4.8 and part-01.md row 1.4. `git diff --stat
  28b22eb HEAD -- acme-orders` shows exactly the four created files (money.mts,
  money.test.mts, business-date.mts, business-date.test.mts) and the five changed ones
  (pricing.mts, pricing.test.mts, order.mts, order.test.mts, run-plugin.test.mts);
  nothing under web/, no package.json, tsconfig or README change. API, test values,
  "does not solve" paragraph and the logged choices agree with the plan. Re-run:
  `npm test` 146 pass / 0 fail (136 + 10), `npm run typecheck` exit 0. The two
  intermediate `npx tsc | fold` outputs (1.4.8:471, 1.4.8:625) were reproduced in a
  scratch copy of acme-orders/ with the pre-lab pricing.test.mts and order files from
  commit 28b22eb: both identical. The claim at 1.4.8:483 (after `percentOffBps: 0`,
  tsc reports the missing `currency`) was reproduced too (TS2741 on `PricingPolicy`).
  Pass.
- Term ownership (part-01.md section 3): iterable/`Symbol.iterator`/spread over
  strings (Chapter 1.5, glossed in code-points.mts, cheat sheet and solution), `Map`
  (lab cache, one line, Chapter 1.5), `Set` (one use, Chapter 1.5), the default array
  sort (named only, Chapter 1.5), error classes (Chapter 1.7, "throw stops the
  function"), `any` (Section 1.3.3 / Chapter 1.10), narrowing (one clause, Chapter
  1.10), brands (Chapter 1.10), template literal types (Chapter 1.11), validation at the
  boundary (Chapter 1.12), `z.coerce.number()` (Section 2.8.6) all carry an inline
  explanation and a reference. No promises, `async`, `finally`, generators, iterator
  helpers, `sort`/`toSorted` in code, `WeakMap`, `class X extends Error` or declared
  generics. Exception: `never[]` in tsc output (finding 7).
- Allowed-before-taught TypeScript: grep of examples/1.4 and the nine lab files finds
  no `as` other than `as const` (only the English word in comments), no `!`,
  `satisfies`, `keyof`, generic declarations, utility types, enums, `declare` or
  `@ts-` comments. Type arguments `Map<string, Intl.NumberFormat>` and the Temporal/Intl
  lib types only. Pass.
- Inline explanations (plan table): every row is glossed at or before first use
  (`typeof`, wrapper object, `Symbol.for`, `description`, well-known symbols,
  `Object.getOwnPropertySymbols`, ToPrimitive and its hints, truthy/falsy,
  `URLSearchParams`, `??`, `Number.isNaN`, `Object.is`, SameValueZero, `-0`,
  `assert.equal`, IEEE 754 layout, `Number.EPSILON`, `toFixed`, `**`, BigInt, ISO 4217,
  basis point, half-even, `Math.round`, largest remainder, locale, `Intl`, ICU, CLDR,
  `resolvedOptions`, `formatToParts`, `roundingMode`, the regular expression and `exec`,
  destructuring with holes, `padEnd`/`padStart`, code unit, code point, surrogate pair,
  grapheme, combining mark, ZWJ, regional indicator, normalization, `isWellFormed`,
  `toWellFormed`, UTF-8, byte, `TextEncoder`, `Buffer`, `encodeURIComponent`,
  `localeCompare`, `Intl.Collator`, Turkish lowercasing, `codePoints`, epoch, UTC,
  ISO 8601, IANA, offset, DST, `Date` methods, `TZ=` prefix, the Temporal types and
  methods, Duration text, disambiguation, overflow, `Intl.DateTimeFormat`,
  `fromEpochMilliseconds`, `Temporal.Now`, `flatMap`, business day, cut-off).
  Exceptions: findings 4-9.
- ISO 4217 digits: 1.4.5 states only what Intl reports ("Digits come from CLDR";
  "HUF prints 0, which may not match your payment provider"); the lab and interview
  quote Intl output. One exception states ISO digits as fact (finding 2).
- Results table 1.4.3:93-98 (`==`, `===`, `Object.is`, SameValueZero against `NaN`,
  `0`/`-0`, `null`/`undefined`, `"1"`/`1`): re-run by a scratch script (not kept);
  all 16 cells match (`==` false true true true; `===` false true false false;
  `Object.is` true false false false; SameValueZero via `[a].includes(b)` true true
  false false). "Used by" re-checked: `indexOf` -1 for `NaN`, `Map` key `-0` read with
  `0`, `new Set([NaN, NaN]).size` 1, strict `assert.equal` fails `-0`/`0` and passes
  `NaN`/`NaN`. Pass.
- `\u` escapes on disk: all 59 `// file:` and `// excerpt:` blocks are byte-identical
  to (or verbatim inside) their files, so every escape the book shows
  (` `, ` `, `€`, `‍`, `́`, `̈`, `\u{1F44D}`, `\u{1F381}`,
  `ﬁ`, ...) is an escape on disk. A grep for non-ASCII characters in examples/1.4
  finds none; in the lab only `¥` and `€` in money.test.mts, which the book shows raw
  and the plan allows. Pass.
- Facts re-checked 2026-12-02: all nine further-reading URLs return 200 (MDN String has
  the `utf-16_characters_unicode_code_points_and_grapheme_clusters` anchor). MDN BigInt
  says BigInt operations "are not constant-time and are thus open to timing attacks"
  (1.4.4:206 holds). MDN typeof says a fix "was proposed ... but was rejected" (1.4.14
  interview note 1 holds). tc39/proposals finished-proposals.md: Temporal 2027 (Stage 4
  notes 2026-03), BigInt 2020, Well-Formed Unicode Strings 2024; ecma402
  finished-proposals.md: Intl.NumberFormat V3 2023, Intl.Segmenter 2022. MDN Temporal
  shows "Limited availability". nodejs.org v26.0.0 release notes name the Temporal API
  enabled by default. TypeScript 6.0.3 probe (scratch, not kept): TS2345 for
  `format(plainDate)` and TS2550 for `toTemporalInstant` (1.4.7 version box holds).
  Exception: the Decimal proposal's stage (finding 1).
- check-book: 200 files, no problems. check-refs: 0 broken (145 forward).
  typecheck:examples: ok (both configs).

## Outputs re-run

Every `$ ` command in the chapter (59) was re-run: 57 by script from the repository
root (lab commands from acme-orders/), twice, with test durations and `duration_ms`
normalized and trailing spaces ignored, all 57 matching, including the `TZ=` runs, the
two `tsc | grep | fold` outputs from broken/, the `sed | grep` clinic run, the five
filtered solution test runs, the `node --input-type=module -e` run, `npm test` (146)
and `npm run typecheck`. The two remaining lab `npx tsc | fold` outputs were
reproduced from the pre-lab files as described under "Lab": both match.

## Findings

Meaning-preserving fixes:

1. Accuracy, 1.4.4:201. "The TC39 Decimal proposal was at Stage 2 on 2026-12-02
   (github.com/tc39/proposals)" is wrong on the day: tc39/proposals lists Decimal in
   stage-1-proposals.md (meeting notes up to 2026-07), it is absent from the README's
   Stage 2/2.7/3 tables, and the proposal's own README says "Stage: Stage 1". Change to
   "was at Stage 1 on 2026-12-02 (github.com/tc39/proposal-decimal)" (word-neutral), and
   append a dated correction to course/decisions.md (the 1.4.4 entry at line 4346 says
   "listed under Stage 2"; append, do not rewrite).
2. ISO 4217 stated as fact, 1.4.14:38-39. "ISO 4217 sets the digits and CLDR supplies
   them to Intl" asserts ISO's digits, which the chapter could not verify (plan section
   6). Change to "Intl reads them from CLDR data" (-5 words). The same answer quotes
   BHD's `1,234.500` from a deleted run; see finding 3 for a saved replacement
   (`minor-units.mts printed JPY:0 BHD:3`).
3. Outputs from an unsaved run, 1.4.14:17, 1.4.14:38, 1.4.14:41-43, 1.4.14:56-58. Quiz
   answers 2, 6, 7 and 9 quote "a quick run" from examples/zz-probe/, deleted
   (decisions 2026-12-02, Section 1.4.14), against CLAUDE.md "every example that
   produces output is saved". Saved files already print each fact; word-neutral or
   shorter rewrites:
   - q2 (17): "a quick run printed `{"id":"A-1"}`" -> "cheat-sheet.mts printed
     `{"id":"A-1"}`" (-2).
   - q6 (38): "Zero for JPY (`¥1,235`) and three for BHD (`1,234.500`)" -> "Zero for JPY
     and three for BHD (minor-units.mts printed `JPY:0 BHD:3`)" (-1; with finding 2).
   - q7 (41-43): "a quick run printed `5 4` for the lengths before and after, and only
     the NFC form equaled the precomposed word" -> "string-units.mts printed 5 and 4
     code units, and string-compare.mts showed only NFC forms equal" (-4).
   - q9 (56-58): "New York printed `-05:00` in January and `-04:00` in July" ->
     "dst-what-ifs.mts printed New York at `-05:00` before 2026-03-08's change and
     `-04:00` after" (+4). Net about -8 words (768 -> about 760/770). Update the
     1.4.14 decisions entry ("a quick run printed") in a new dated line.
4. Jargon without a reference, 1.4.3:26. "always pass `parseInt` its radix, 10":
   radix is explained in Section 1.2.9. Change to "its radix (number base, Section
   1.2.9), 10" (+4; 1.4.3 549 -> 553/560).
5. Term before its definition, 1.4.3:89 and 1.4.3:111 (equality.mts comment). "the
   zero whose sign bit is set" uses the IEEE 754 layout defined in Section 1.4.4. Add
   "(Section 1.4.4)" after "set" at 89 (+2; 555/560); the code comment can stay.
6. Undefined jargon, 1.4.3:297. "many lint configurations allow it": lint/linter is
   not defined in Part 01. Change to "many automatic style checkers (linters) allow it"
   (+2; 557/560).
7. Owned term in tsc output, 1.4.3:246. `'never[]'` (Chapter 1.10 owns `never`)
   appears unexplained. Add a code comment to examples/1.4/broken/coercion-ops.mts line
   6 and 1.4.3:233, at the end of the line so the column stays 13:
   `console.log([] + {}); // tsc types an empty [] as never[] here (Chapter 1.10)`.
   Re-run the tsc command; output unchanged (code words only).
8. Unglossed APIs and syntax, examples/1.4/money-parse.mts / money-round.mts (1.4.5),
   code comments only (outputs unchanged):
   - 1.4.5:23 comment "(CLDR data)" precedes the gloss at 1.4.5:81-82: change to
     "(CLDR, Unicode's locale data)".
   - 1.4.5:114 `weights.every(Number.isSafeInteger)`: first `every` in Part 01. Add
     "// every: true when the test passes for each weight" above it.
   - 1.4.5:125 and 127 `rests[i] ?? 0n`, `shares[best] ?? 0`: say why: "// tsc types an
     index read as possibly undefined (Chapter 1.12), so ?? gives a default". The lab
     copy (1.4.8:134-136) and cheat sheet (1.4.13:66-68) then rely on it.
9. Undefined jargon in prose (each within headroom):
   - 1.4.7:300-301 "need a polyfill": "need a polyfill (a library that adds the missing
     API)" (+7; 1.4.7 550 -> 557/560).
   - 1.4.6:264 "tenant slugs": "tenant slugs (short names used in URLs)" (+5; 464/470).
   - 1.4.4:105 and 201: TC39 and "Stage" are not defined before (Chapters 1.1-1.3 only
     cite tc39.es). Box at 105: "(finished proposals of TC39, the committee that writes
     ECMAScript)" (+6); 201: "at Stage 1 of 4" (+2); 1.4.4 470 -> 478/480.
10. Nits (the author may decline for budget): 1.4.4:33 and 1.4.5:292 exponent
    notation (`1e308`, `9007199254740991e-2`) unexplained: comment "1e308 is 1 times 10
    to the 308th"; 1.4.4:65 `-7n % 2n`: "% is the remainder; its sign follows the left
    side"; 1.4.7:6 "19:00 UTC" before UTC is defined at 1.4.7:17 (move "UTC" gloss up
    or write "19:00 UTC (see below)"); 1.4.1:6 version box names ICU, CLDR and Unicode
    before 1.4.5 glosses them (add "(Section 1.4.5)"); 1.4.1:23 "the JSON API (Section
    1.3.1)": 1.3.1 defines JSON, not an API, so "an API that returns JSON (Section
    1.3.1)"; 1.4.13:84 `for (const _ of ...)`: comment "_ names a value we do not use";
    re-wrap prose line 1.4.8:10 (113 characters; renders the same).

Resolved (decided by the orchestrator for the author, 2026-12-02):

11. Finding 3 overrides a logged choice (decisions 2026-12-02, Section 1.4.14: quiz
    answers quote a throwaway run as "a quick run printed"). Options: (a) cite the
    saved files as in finding 3 (recommended: no new files, net shorter); (b) save the
    probe as examples/1.4/quiz/answers-probe.mts and cite it (adds a file and a
    command block, which 1.4.14's 2-word headroom cannot hold); (c) keep and log an
    exception to the CLAUDE.md rule. Recommendation: (a).
12. Finding 1 also affects the plan's "Not verified yet" item and the 1.4.4 decision
    entry: the writer's 2026-12-02 check said Stage 2 and today's sources say Stage 1.
    Options: (a) correct to Stage 1 as in finding 1; (b) drop the Decimal sentence and
    its `::: version` box (saves 12 words; "JavaScript has no decimal type" already
    carries the point). Recommendation: (a), with the decisions.md correction.

Resolution of 11 and 12 (applied 2026-12-02): 11 (a): answers 2, 6, 7, 9 cite saved
files (cheat-sheet.mts, minor-units.mts, string-units.mts, string-compare.mts,
dst-what-ifs.mts), each re-run twice. 12 (a): Stage 1 verified on tc39/proposals
stage-1-proposals.md and the proposal's README; text corrected, decisions.md logged.
Findings 1-10 applied, nits included. Nothing remains open.
