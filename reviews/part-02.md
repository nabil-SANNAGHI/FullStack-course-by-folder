# Part 02 Review — React

Date: 2026-11-26. Scope: book/02-react (chapters 2.1-2.11, 144 section files),
acme-orders/, examples/2.*, course/glossary.md, against course/plans/part-02.md.
Fully automatic mode (course/decisions.md, 2026-11-18): every finding was decided here
and logged in course/decisions.md ("Part 02 review").

## Summary

- All required checks pass after the fixes: check-book (144 files, no problems),
  check-refs (913 references, 0 broken, 94 forward), typecheck:examples, and in
  acme-orders `npm test` (112 pass), `npm run test:compiled` (112 pass),
  `npm run typecheck` and `npm run build:web`.
- Term ownership matches the Part plan: every table term is defined (bold first use,
  glossary row) in its owning chapter, and no term is defined in two chapters.
- Fixed: 13 terms defined in the book had no glossary row; the glossary was not fully
  alphabetical; three earlier mentions lacked a forward reference; the two
  examples/2.1/solutions files that imported acme-orders/ are now self-contained.
- Lab arc: every planned file exists; final state matches the plan.
- Version boxes: consistent across all 11 chapters and with course/versions.md.
- Words: 76,602 prose words, every chapter within 5,500-7,000; above the plan's
  70,600 target, as allowed by the 2026-11-18 decision (targets, not ceilings).
- Open problems: none.

## Terms

Method: every bolded first-use definition in book/02-react was extracted and grouped by
normalized term; each table row was checked against the glossary's "Defined in
section" column; a script listed every mention of a table term in a chapter before its
owner without a "Section/Chapter 2.x" reference on the same or adjacent line, and the
hits were read by hand.

- Every row of the ownership table is defined in its owning chapter (glossary column
  agrees). The only term bolded in two chapters is "action": the reducer action (2.3.4)
  and the React Action (2.8.2), two separate table rows whose glossary rows point at
  each other. Not a duplicate.
- Glossary rows outside the table (side effect 2.1.6, fiber 2.2.2, mount/unmount/remount
  2.2.3, event handler 2.3.2, useId 2.11.3, inert 2.11.5, scoped store 2.9.5 and the
  rest) are each bolded once, in the section the glossary names, and their glossary
  text agrees with the book.
- Fixed: 13 terms are bolded definitions in the book but had no glossary row; rows
  added: tsx (2.1.2), bundle and chunk (2.7.6), FormData and submitter (2.8.2), schema,
  coercion and issue (Zod) (2.8.6), shallow comparison and memoization (2.10.3), Rules
  of React (2.10.5), focus ring (2.11.4), top layer (2.11.5).
- Fixed: the glossary table was re-sorted alphabetically (case-insensitive, leading
  quote or backtick ignored); rows such as "CSS Modules", "form action prop",
  "memo", "React Compiler" and "useShallow" were out of order. No row text changed.
- Fixed: 2.1.6 and the 2.1.13 Answer Key said "event handlers" before 2.3.2 defines
  the term; both now carry "(Section 2.3.2)".
- Fixed: 2.2.2 is the first code using `aria-label` (an ARIA attribute, owned by 2.11)
  with no explanation; one sentence with "(Chapter 2.11)" added, words traded in the
  same section (chapter stays at 7,000).
- Fixed: 2.7.6 defines "bundle", which Chapter 1.8 (ESM and bundling) owns per the
  Part plan; the definition now reads as a refresher with "(bundling: Chapter 1.8)".
- Accepted as is: 2.8.6 "A Zod refresher" bolds "schema" and cites Chapter 1.12 (owner
  of runtime validation); it is a refresher, as the Part plan allows.
- Accepted as is: 2.2.2 says "mounted component" one section before 2.2.3 defines
  mount; plain-English use, the definition follows immediately, and the chapter is at
  the 7,000-word cap.
- Accepted as is: `aria-expanded` in 2.5.5 is explained in its own section's
  "Performance, security and testing" paragraph with "Chapter 2.11".
- Part 01 ownership: side effect (2.1.6), bundle/chunk (2.7.6) and schema (2.8.6) are
  defined here although Part 01 chapters would naturally own them. See "Leftover
  items" for what the Part 01 plan must do.

## Cross-references

`node scripts/check-refs.mjs`: 913 references, 0 broken, 94 forward. All forward
references point to chapters of other Parts that are planned but not written; they are
expected (Part 02 cites Part 01 at chapter level, per the Part plan section 1).

| Target | Count | Target | Count |
| --- | --- | --- | --- |
| Chapter 1.1 | 6 | Chapter 1.12 | 8 |
| Chapter 1.3 | 7 | Chapter 3.2 | 1 |
| Chapter 1.4 | 4 | Chapter 3.6 | 7 |
| Chapter 1.5 | 2 | Chapter 3.10 | 2 |
| Chapter 1.6 | 5 | Chapter 6.11 | 1 |
| Chapter 1.7 | 8 | Chapter 7.2 | 1 |
| Chapter 1.8 | 8 | Chapter 8.3 | 7 |
| Chapter 1.9 | 3 | Chapter 9.10 | 2 |
| Chapter 1.10 | 6 | Chapter 10.5 | 4 |
| Chapter 1.11 | 7 | Chapter 10.6 | 5 |

(Chapter 1.8 includes the reference added in 2.7.6 by this review.) The Part 01 review
should turn the Part 01 chapter references into section references where useful
(Part plan section 1).

## Lab arc

Compared `git ls-files acme-orders` with the Part plan section 6, row by row.

| Chapter | Planned files | Result |
| --- | --- | --- |
| 2.1 | index.html, vite.config.ts, tsconfig.json, main.tsx, App.tsx, domain/money.ts, catalog/ProductCard.tsx, ProductList.tsx, test/render.tsx; scripts dev:web, build:web, test, typecheck | present |
| 2.2 | cart/CartLines.tsx + test | present (+ test/before/ failing version, per the 2.2 review) |
| 2.3 | cart/cartReducer.ts + test, cart/Cart.tsx | present |
| 2.4 | hooks/useLocalStorageState.ts + test | present |
| 2.5 | tenant/TenantContext.tsx, orders/OrderTable.tsx + tests | present (+ test/tenant.tsx) |
| 2.6 | api/fake-server.ts, client.ts, queries.ts + tests | present (+ api/ApiContext.tsx, test/query.tsx) |
| 2.7 | orders/OrderHistory.tsx, ui/ErrorBoundary.tsx + tests | present (+ lazy OrderDetails.tsx, order-details.css) |
| 2.8 | checkout/CheckoutForm.tsx, checkout/schema.ts + tests | present (+ checkout/validate.ts) |
| 2.9 | store/cartStore.ts + test; reducer kept as the store's pure core | present; cartStore.ts imports cartReducer, no useReducer left in web/src (+ preferencesStore, CartStoreProvider, storage.ts) |
| 2.10 | orders/VirtualOrderTable.tsx + test, perf/measure.tsx; vite.config.ts changed | present; vite.config.ts runs React Compiler via @rolldown/plugin-babel (+ perf helpers, test/react-compiler.mts, test:compiled script) |
| 2.11 | ui/Button, Field, Dialog (.tsx, .module.css, tests), ui/tokens.css | present; catalog, cart and checkout import the primitives (+ contrast.ts, tokens test, a11y.test.tsx, test/a11y.ts, test/css-modules.mts) |

Extra files are additions logged in the chapter decisions; none contradicts the plan.
Final runs in acme-orders (Node 26.13.1): `npm test` 112 tests, 112 pass;
`npm run test:compiled` 112 pass; `npm run typecheck` (tsc && tsc -p web) passes;
`npm run build:web` builds (index JS 375.18 kB, lazy OrderDetails chunk 1.59 kB).

## Version boxes

All 11 opening `::: version` boxes give Node.js 26.13.1, TypeScript 6.0.3, React and
react-dom 19.3.1, @types/react and @types/react-dom 19.3.0, tsx 4.23.15 and
@happy-dom/global-registrator 21.0.4; chapters that use them add Vite 8.3.8,
@vitejs/plugin-react 6.3.0, @tanstack/react-query 5.108.0, Zod 4.6.7, Zustand 5.1.0,
Redux Toolkit 2.14.0 / react-redux 9.3.1, babel-plugin-react-compiler 1.0.0,
@rolldown/plugin-babel 0.3.1, @babel/* 7.29.x and dom-accessibility-api 0.7.1. Every
number matches course/versions.md and acme-orders/package.json. Other version boxes
inside sections (React 19.2 for useEffectEvent and Activity stability, Redux Toolkit
2.15.0 published but not used, react-redux 9.1 for `.withTypes()`, Vite's Node.js
range) state history, not pins, and agree with versions.md. No fixes needed.

## Word counts

`node scripts/word-count.mjs` after the fixes (prose words; code in brackets).

| Chapter | Prose | Budget | Code |
| --- | --- | --- | --- |
| 2.1 | 6,980 | 6,000 | 3,602 |
| 2.2 | 7,000 | 5,800 | 5,988 |
| 2.3 | 6,994 | 6,500 | 9,390 |
| 2.4 | 6,973 | 7,000 | 9,275 |
| 2.5 | 6,975 | 6,000 | 9,478 |
| 2.6 | 6,914 | 6,800 | 13,690 |
| 2.7 | 6,860 | 6,800 | 11,053 |
| 2.8 | 6,972 | 6,500 | 11,129 |
| 2.9 | 6,951 | 6,200 | 12,474 |
| 2.10 | 6,995 | 6,500 | 12,872 |
| 2.11 | 6,988 | 6,500 | 12,592 |
| Total | 76,602 | 70,600 | 111,543 |

Every chapter is within 5,500-7,000. The total is 8.5% above the plan's 70,600, and
2.1, 2.2, 2.5 and 2.9 exceed the plan's "within 10% of budget" line; both follow the
2026-11-18 decision that per-chapter budgets are targets and a chapter may use the full
range. Accepted.

## Leftover items

(a) examples/2.1/solutions/ex-order-summary.tsx and ex-pure.test.tsx imported
`Money`/`formatMoney` from acme-orders/web/src/domain/money.ts, breaking the
2026-11-19 rule. Fixed: both now carry the same self-contained copy of `Money` and
`formatMoney` that examples/2.2/solutions/ex-order-summary-dl.tsx uses (copied from
Section 2.1.7). Both re-run: ex-order-summary.tsx output is byte-identical to before;
ex-pure.test.tsx passes 4/4 with the same diagnostics, only durations differ. The
2.1.13 Answer Key code blocks were replaced with the files byte for byte and the
outputs with the real runs. The 2.1.9 exercise text now says to copy the two
definitions instead of reusing the lab file. `grep` finds no import of acme-orders/
under examples/.

(b) "side effect" is defined in 2.1.6. Recorded in course/decisions.md for the Part 01
plan: Chapter 1.2 (functional techniques) takes ownership of "side effect" and moves
the glossary row to its section; 2.1.6's sentence stays as a refresher and gets a
"(see Section 1.2.x)" reference during the Part 01 review; Chapter 1.2 must not
contradict 2.1.6's wording (any change visible outside the function: writing a
module-level variable, changing a received object, touching the DOM, logging, sending
a request). The same applies to bundle/chunk (Chapter 1.8) and schema (Chapter 1.12).

(c) Other items logged "for the Part 02 review": none besides (a). The only other
Part-level notes are the Part 01 constraints in the Part plan section 1 (no files under
acme-orders/web/; refactor note if Part 01 adds shared domain modules), which belong to
the Part 01 plan and review and are restated in decisions.md.

## Decided automatically

1. Glossary: add 13 missing rows for terms defined in the book. Applied.
2. Glossary: re-sort alphabetically. Applied (meaning-preserving).
3. 2.1.6 and 2.1.13: forward reference for "event handlers" (Section 2.3.2). Applied.
4. 2.2.2: one-sentence `aria-label` explanation with Chapter 2.11; words traded in the
   same paragraph to keep 2.2 at 7,000. Applied.
5. 2.7.6: mark "bundle" as a refresher of Chapter 1.8. Applied.
6. 2.2.2 "mounted" before 2.2.3: no change (plain English, defined next section,
   chapter at cap). Declined.
7. 2.8.6 schema refresher: no change (already cites Chapter 1.12). Declined.
8. Word total above the 70,600 target: accepted under the 2026-11-18 decision.
9. Leftover (a): make the 2.1 solutions self-contained, re-run, update 2.1.9 and
   2.1.13. Applied.
10. Leftover (b): Part 01 plan instructions for side effect, bundle/chunk and schema
    recorded in decisions.md. Applied.
11. Version boxes: no change needed.
