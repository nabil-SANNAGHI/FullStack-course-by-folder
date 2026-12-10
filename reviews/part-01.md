# Part 01 Review — JavaScript & TypeScript

Date: 2026-12-10. Scope: book/01-javascript-typescript (chapters 1.1-1.12, 169 section
files), acme-orders/, examples/1.*, course/glossary.md and the Part 02 references to
Part 01, against course/plans/part-01.md and the cross-Part items logged in
course/decisions.md. Fully automatic mode (author delegated decisions): every finding
was decided here and logged in course/decisions.md ("Part 01 review"). Node.js 26.14.0,
TypeScript 6.0.3. The PDF step was skipped (no Pandoc or LaTeX in this environment).

## Summary

- All required checks pass after the fixes: `node scripts/check-book.mjs` (326 files, no
  problems), `node scripts/check-refs.mjs` (2,162 references, 0 broken, 118 forward),
  `npm run typecheck:examples` (both tsconfigs ok), site `npm test` (14 pass), and in
  acme-orders `npm test` (253 pass, 0 fail) and `npm run typecheck` (after
  `npm --prefix web-next ci`).
- Term ownership matches the Part plan; no glossary term is defined in two rows; no
  term sampled is used before its owner without a forward reference.
- Every cross-Part item logged for the Part 01 review is resolved (list below).
- Lab arc matches the plan; Part 01 created or changed nothing under acme-orders/web/.
- Version boxes agree with course/versions.md.
- Words: 76,390 prose words against the 78,600 budget (-2.8%); every chapter is within
  5,500-7,000 and within 10% of its budget.
- Open problems: none blocking; see "Needs author decision".

## 1. Terms

Method: the term table of the Part plan (section 3) was matched against the glossary
(a script listing each owned term's rows and their "Defined in" sections), the glossary
was scanned for terms with two rows, and the first appearance of 33 owned terms was
searched in earlier sections (script over book/01-javascript-typescript/).

- Every owned term has its glossary row in the owning chapter's section (side effect
  1.2.5; bundle, bundler, chunk, tree shaking, source map 1.8.7; schema and Zod
  1.12.8; type guard 1.10.4 with 1.12.7 for writing your own; type coercion 1.4.3).
  Rows the Part plan lists as one row are split across several glossary rows (for
  example `module`/`moduleResolution` in one row at 1.12.3); ownership is unchanged.
- No duplicate glossary term. The moved rows (side effect, bundle, chunk, schema) exist
  once, at their Part 01 section.
- Earlier mentions of owned terms all carry a forward reference or use the everyday
  sense: "side effect" in 1.2.1 (objectives list cites 1.2.5), "bundle" and "chunk" in
  1.4.9, 1.6.x (bundled versions, chunks of text) and 1.8.1 (defined in 1.8.7),
  "schema" in 1.10.x (cites Chapter 1.12 or, now, Sections 1.12.7-1.12.8),
  "narrowing" in 1.5.8 (cites 1.10), "discriminated union" in 1.3.8 (glossed in place,
  now cites 1.10.5 through the chapter reference), "generator" in 1.1.10 and 1.1.14
  (`createIdGenerator`, not the JavaScript term), "Temporal" in 1.1.x (temporal dead
  zone). None teaches the term.
- Bold definitions of the same word in both Parts (side effect, bundle, schema) are the
  Part 02 refreshers the plan requires; Part 02 now points to the Part 01 section.

## 2. Cross-references and cross-Part items

`check-refs` is clean (0 broken, 118 forward references to Parts that are not written).

Resolved from course/decisions.md:

| Item | Resolution |
| --- | --- |
| 1.9.x text expecting the Section 1.9.2 `gc` example as the narrowing example ("inside the if TypeScript knows") | The four mentions in 1.9.2, 1.9.3, 1.9.7 and 1.9.13 and the five matching example files now cite Section 1.10.4, which owns narrowing; the `gc` example stays. |
| 2.7.6 bundle and chunk references | 2.7.6 now says "bundling: Section 1.8.7", "(see Section 1.8.7)" after the chunk definition and "`import()` target (Section 1.8.4)"; 2.1.7 says "(see Section 1.8.7)". |
| 2.1.6 side effect | 2.1.6 gains "(see Section 1.2.5)" after the definition (paragraph re-wrapped). |
| 2.8.6 schema | 2.8.6 "(see Chapter 1.12)" became "(see Section 1.12.8)"; the glossary row already sits at 1.12.8. |
| "coercion" row | Renamed "coercion (schema sense)" (2.8.6) with a pointer to "type coercion (JavaScript sense)" (1.4.3). |
| 1.3.8 coded-errors wording | The 1.3.8 header comment of order.mts, the closing paragraph and acme-orders/src/orders/order.mts now say plain errors "are wrapped in coded error classes at the import boundary (Section 1.7.8)". |
| read-only-view.mts "WeakMap, Chapter 1.9" | Now "Section 1.9.4" (file and the 1.3.8 listing). |
| Chapter-level "Chapter 1.12" and "Chapter 1.11" citations inside Part 01 | Converted to section numbers in about 80 places (prose, code comments, matching examples files, glossary rows). Mapping follows the logged lists; where the log was ambiguous the nearest owning section was used (for example the "validate input at the boundary" citations in 1.3.3 and 1.4.7 go to 1.12.8 as logged, "type argument tells TypeScript what the proxy looks like" to 1.11.3). |
| Glossary rows citing a chapter | Nine rows now cite sections (interop, module resolution, `Object.create`, package.json `exports`, prototype pollution, scope chain, symbol, TS `private`, `typeof`). |
| Part 02 chapter-level citations of 1.11 and 1.12 | 2.4.6, 2.5.5, 2.5.6 (two), 2.3.12 (and examples/2.3/solutions/ex-undoable.ts) now cite Sections 1.11.2, 1.11.3 or 1.11.6; 2.4.1, 2.4.6, 2.4.7, 2.6.1, 2.6.3, 2.6.7 and 2.8.1 cite 1.12.7 or 1.12.8. Prerequisite lists keep "Chapter 1.11" as logged. Reference-only edits; prose word counts changed only in 2.1 (+3) and 2.7 (+3). |
| Refactor note for web/src/domain/ | Added to acme-orders/README.md (what is shared, what the shared module adds). Part 01 did not do the refactor. |
| 1.7.6 / 1.11 plan notes (retry.mts joins the generic list, `Result`, LRU) | Already done in the 1.11 lab; glossary rows for Result type, LRU cache and function composition carry section numbers. |

Left as chapter-level citations on purpose (valid forward references that name the
whole chapter, such as "Chapter 1.11 covers type-level programming", the chapter
titles and the self-references in the cheat-sheet headers). About 290 such
"Chapter 1.N" mentions remain in Part 01; each resolves.

## 3. Lab arc

- Every file of the plan's lab arc exists with a test where the plan asks for one
  (order-number, pipe, pricing, order, read-only-view, money, business-date,
  order-index, paginate, concurrency, import-orders, errors, retry, lock, export-csv,
  lru-cache, total-cache, ids, order-state, result, event-bus, order-events,
  order-input, plus src/legacy/regional-tax.mts and its `.d.mts`, bench-pricing.mts,
  tsconfig.build.json, vite.core.config.mts).
- `npm test` in acme-orders: 253 tests, 253 pass. `npm run typecheck` (tsc, tsc -p web,
  tsc -p web-next): no errors, after `npm --prefix web-next ci`.
- `git diff 90baa67..HEAD -- acme-orders/web` (Part 01 plan approval to now) is empty:
  Part 01 created and changed no file under acme-orders/web/. web-next/ is Part 03.
- tsconfig.json: `lib` is es2025 plus `esnext.temporal`, `esnext.disposable` and
  `esnext.error`; `isolatedModules` and `noFallthroughCasesInSwitch` were added in 1.12.
  `esnext.temporal` was already in the lib before Part 01 (decisions.md, early
  entries); the plan's lab arc lists only the es2025, disposable and error changes.
- `dist/` is gitignored (`.gitignore:3:dist/`), as Section 1.8.8 shows.

## 4. Versions

Every `::: version` box in Part 01 uses Node.js 26.14.0 (the pin moved on 2026-12-01),
TypeScript 6.0.3, @types/node 26.6.6, tsx 4.23.15, Vite 8.3.8 and Zod 4.6.7, matching
course/versions.md. The other version numbers in the boxes and text are historical
facts (when a feature arrived, for example Node.js 22.4.0, 23.1.0, 25.4.0, 26.4.0 for
`--experimental-package-map`; TypeScript 3.9, 4.x, 5.5; ECMAScript editions) and are
not pins. Part 02 boxes keep Node.js 26.13.1 by the 2026-12-01 decision.

## 5. Words (node scripts/word-count.mjs)

| Chapter | Prose words | Budget | Difference |
| --- | --- | --- | --- |
| 1.1 | 6,577 | 6,600 | -0.3% |
| 1.2 | 6,610 | 6,600 | +0.2% |
| 1.3 | 6,456 | 6,600 | -2.2% |
| 1.4 | 6,517 | 6,600 | -1.3% |
| 1.5 | 6,128 | 6,300 | -2.7% |
| 1.6 | 6,469 | 6,600 | -2.0% |
| 1.7 | 6,500 | 6,600 | -1.5% |
| 1.8 | 6,473 | 6,600 | -1.9% |
| 1.9 | 6,131 | 6,300 | -2.7% |
| 1.10 | 6,297 | 6,600 | -4.6% |
| 1.11 | 6,108 | 6,600 | -7.5% |
| 1.12 | 6,124 | 6,600 | -7.2% |
| Total | 76,390 | 78,600 | -2.8% |

All chapters are within 5,500-7,000 and within 10% of budget. Code words: 83,512 (not
budgeted). Part 02 chapters touched by reference fixes: 2.1 is 6,983 (+3) and 2.7 is
6,863 (+3); both are under the 7,000 cap.

## 6. Other checks

- Reviews of the twelve chapters (reviews/chapter-1.1.md to 1.12.md) are all resolved;
  none has an open "Needs author decision" item left (1.12's list was resolved in
  "Chapter 1.12 review resolutions", 2026-12-10).
- Examples: type-checked (`npm run typecheck:examples`); only comments changed in this
  review, so no pasted output changed. Book listings that mirror example files were
  edited together with the file (check-book verifies them).

## Needs author decision

1. Part 02 "add (Section 1.11.x) at the first use" list (decisions.md, "Chapter 1.11
   plan": `ReturnType<typeof ...>` in 2.9.4-2.9.7, 2.10.4, 2.10.8, 2.6.13;
   `Parameters` in 2.4.13; `Partial`, `Pick`, `Omit`, `Record` in 2.8.3, 2.11.3,
   2.10.4, 2.10.8, 2.9.13, 2.6.6; `ComponentProps` in 2.1.4, 2.4.4, 2.11.7, 2.11.8) and
   the 2.3.4 / 2.3.8 TS2558 citations were not applied. They add words to Part 02
   chapters that sit at 6,950-7,000 prose words (cap 7,000), and 2.3.4 and 2.3.8 contain
   no "Chapter 1.11" text to convert. Option: apply them as parenthetical section
   numbers in code comments (not counted as prose) when Part 02 is next revised.
2. 2.4.1, 2.5.1 and 2.6.1 prerequisite lists keep "Chapter 1.11" (as the 1.11 plan
   said); decide whether to turn them into sections.
3. "type guard" has two glossary sections (1.10.4 names the term, 1.12.7 teaches writing
   one). This follows the Part plan; say if a single owner is preferred.
4. About 290 chapter-level "Chapter 1.N" citations remain inside Part 01 (valid, but not
   section-level). Converting them all is mechanical but touches most sections.
5. Part 02 still uses Node.js 26.13.1 in its boxes while Part 01 says 26.14.0;
   re-running Part 02 output on 26.14.0 would unify them.
