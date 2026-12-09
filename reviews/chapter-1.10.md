# Review — Chapter 1.10 TypeScript Foundations: Structural Typing, Inference & Narrowing

Reviewed 2026-12-09 (Node.js 26.14.0, TypeScript 6.0.3) against course/brief.md,
course/style-guide.md, course/plans/chapter-1.10.md and course/plans/part-01.md,
applying .claude/skills/review-section/SKILL.md to all 15 sections. Review only: no
book, example or acme-orders file was changed; nothing committed. Probe copies lived
in the session scratchpad.

Verdict: ready after fixes. No pasted tsc output is wrong except one line-number
mismatch (finding 1); the rest are line length, a citation, a stray `!`, missing
glosses and two plan promises not kept.

## Chapter-level checks

- check-book: 296 files, no problems. check-refs: 1,968 references, 0 broken.
  `npm run typecheck:examples`: both configs ok. 23 of 23 tests in
  examples/1.10/solutions pass.
- Prose words (`node scripts/word-count.mjs --sections`): 6,162, within 5,500-7,000
  (6% under the 6,560 plan total). Every section is under its ceiling: 1.10.1 329/340,
  .2 464/480, .3 441/480, .4 420/460, .5 423/440, .6 448/460, .7 380/420, .8 381/420,
  .9 519/520, .10 251/300, .11 226/230, .12 851/990, .13 111/130, .14 171/190,
  .15 747 (floor 700, ceiling 770). Pass.
- Prose lines over 90 characters: 1.10.4:85 (91) and 1.10.4:205 (101) (finding 2); the
  other hits, 1.10.14:186-195, are further-reading links (exempt).
- Anatomy: all ten items present and in order (1.10.1 = items 1-2; 1.10.2-8 core; .9
  lab; .10 clinic; .11 exercises; .12 interview; .13 quiz; .14 summary and cheat sheet;
  .15 Answer Key). Core sections 1.10.2-6 and 1.10.8 have the four `###` subsections;
  1.10.7 does not (finding 5).
- Interview: 10 `::: interview` callouts, each citing saved files and with a follow-up;
  10 follow-up notes in 1.10.15. Pass.
- Quiz: 9 questions, no answers in 1.10.13; all 9 answered in 1.10.15, each citing a
  saved file. Pass, except finding 9.
- Exercises: 6 (2 per tier). The four fix/extend exercises name starters that exist and
  run (ex-parse-order.mts, ex-refund-state.mts, ex-narrowing-bugs/,
  ex-satisfies-config/); the two independent ones need none. Every exercise has a full
  solution in examples/1.10/solutions/ and an excerpt plus real test output in 1.10.15.
  The two items earlier writers listed as unverified are now covered: the third overload
  (ex-overloads-union, 1 test passing) and the `!` check (a test in
  ex-satisfies-config). Pass.
- Lists/tables: only 1.10.1's objectives list (about 25% of its non-code lines, at the
  limit) and the exempt further-reading list. No tables.
- Lab: matches the plan (ids.mts, order-state.mts, order.mts, order-index.mts,
  order-number.mts plus the named ripple; no web/ change). In acme-orders/: `npm test`
  206 pass / 0 fail; `npm run typecheck` (includes web-next) no error; `npm run
  build:web`, `npm run build:core` and `npm run bench` exit 0 and the bench prints
  `true` for the 10x claim. At the repository root `npm run typecheck:examples` ok. The
  only `as` in non-test source are the three brand constructors; the `status` getter
  drift claim holds (dropping `"shipped"` from `OrderStatus` gives TS2322 at
  order.mts(48,5) and (101,7)). New tests: ids 5, order-state 6, order 3 = 14. Pass.
- Version facts, read on typescriptlang.org 2026-12-09: `strict` true by default in 6.0
  (release notes 6.0 show the default and "If you were already using "strict": true,
  nothing changes"); anchor `#the-satisfies-operator` exists in 4.9; headings "Preserved
  Narrowing in Closures Following Last Assignments" (5.4) and "Control Flow Analysis of
  Aliased Conditions and Discriminants" (4.4) exist, and both examples compile as
  claimed; 3.9 notes say `@ts-expect-error` is reported when unnecessary. `npm view
  typescript` gives dist-tag latest 7.0.2. Zod `.brand()` appears on zod.dev/api.
  `erasableSyntaxOnly` is not mentioned in the chapter. Pass, except findings 3 and 10.
- Term ownership: no `keyof`, mapped/conditional types, utility types, type predicates,
  `asserts`, `declare`, `.d.ts` or tsconfig options used; `Record`, `Map<..>` and
  `Promise<never>` carry inline glosses. `contextual typing` does not appear anywhere in
  the chapter, and the `Pricer` parameters are explained in plain words (1.10.7).
  Unglossed later-chapter words: finding 7.
- Cross-Part items in course/decisions.md (2026-12-09, "Promises"): still listed in the
  Chapter 1.10 plan entry: turn each "Chapter 1.10" citation into a section number; add
  "(Section 1.10.6)" at the first use of `satisfies` in 2.2.4, 2.2.6, 2.3.6, 2.7.8,
  2.8.3, 2.8.7, 2.11.6 and of `as unknown as` in 2.1.2, 2.8.4; the `[]` is `never[]`
  check. The last is now settled: `reveal([])` prints `never[]` (never-where.mts,
  quoted in 1.10.5), so 1.4.3 stays. No entry was lost; the 1.10.x writer entries add
  none. The Part 01 review must still do them.

## Pasted output re-run

Every `$` command in the 15 sections that runs `tsc`, `node`, `node --test` or the
reveal tool was extracted and re-run from the repository root (every such command in the chapter;
continuation lines joined; test durations cut as the text does): all identical to the
pasted text except finding 1. Not re-run by that script and checked by hand:

- 1.10.9 step 6 (56 errors in 11 files, first four lines) and step 4 (two TS2345
  errors, lines 53 and 66): both reproduce exactly in a scratch copy. Step 6: finished
  tree with the 11 test/bench files restored from `da75008` (the commit before the lab).
  Step 4: finished order-state.mts with the `ship` case, the `shipped` case of
  `describeState` and the shipped line of `cancel` removed. So both outputs are real,
  only not reproducible from the finished tree (see decision A).
- Cited but unpasted: TS2322 in exhaustive-never-var.mts (8,13) and TS2394 in
  overload-no-impl.mts are real and worded as quoted. overload-order.mts prints
  `"any"`, `"text"`, `"any"` under reveal as 1.10.7 says; impossible-states.mts,
  settled-status.mts, find-orders-union.mts and clinic-readonly-param.mts print what the
  text says.
- Every tsc command that uses examples/1.10/broken, quiz/broken or solutions/broken
  depends on nothing but those folders, so it is reproducible at any point in the
  repository.
- "Not run here" claim (1.10.3, `readonly` and compatibility): true for properties, run
  2026-12-09: `const a: RO = ...; const b: RW = a; b.id = "y"` compiles. For arrays it
  is false: `readonly string[]` to `string[]` is TS4104. See finding 3.

## Forward references kept

All 62 mapped citations resolve to a section that exists and says the promised thing,
except the three below. Kept: 1.1.1 box (1.10.1/2), 1.3.3 `Object.create` and
`JSON.parse` as `any` (1.10.6), 1.3.8 lifecycle (1.10.5, 1.10.9), 1.4.2/1.4.3
(`typeof` narrowing, `never[]`), 1.4.8 brand (1.10.8), 1.5.3 tuple (1.10.3), 1.5.8
aliased condition (1.10.4), 1.6.5 `allSettled` and `Promise<never>` (1.10.5), 1.7.x
Result and `any` (1.10.4-6), Part 02 object types, structural typing, `never` check,
union on `status`, `satisfies`, `as unknown as`. Not kept: finding 6 and decision C.

## Findings

Meaning-preserving fixes (all 11 applied 2026-12-09; see "Resolved"):

1. 1.10.2:137-139: the reveal output for widening-fixed.mts says `line 12/13/14`; a real
   run prints `line 15/16/17` (the file begins with the `// file:` header and three
   lines of the listing came before). Change the three numbers.
2. 1.10.4:85 (91 characters) and 1.10.4:205 (101): re-wrap to 90. Line 205 is
   "narrow values. A discriminant (a property holding a different literal in each
   member; Section 1.10.5) beats `in`..." (break before "(Section 1.10.5)"); line 85
   ends "`any[]`".
3. 1.10.3:148-149: the claim "the Handbook says `readonly` does not affect
   compatibility (Type Compatibility page; not run here)" cites the wrong page. The
   sentence is on the Object Types page ("TypeScript doesn't factor in whether
   properties on two types are readonly when checking whether those types are
   compatible, so readonly properties can also change via aliasing"; the Type
   Compatibility page has no `readonly`). Cite Object Types, drop "not run here" and
   say it was probed (or save the six-line probe as examples/1.10/readonly-compat.mts
   and cite it). Arrays differ: `readonly string[]` to `string[]` is refused (TS4104), as
   1.10.10 shows with `as const`.
4. 1.10.7:42 (function-types.mts) uses postfix `!` three times (`orders[0]!`,
   `orders[1]!`) with no gloss. The plan reserves `!` for 1.10.6's mistake and the
   Challenge 2 starter, and the reason (the project's `noUncheckedIndexedAccess` makes
   `orders[0]` possibly `undefined`) is a Chapter 1.12 term. Rewrite the example to name
   two `const` orders and pass them (same output), and update the listing.
5. 1.10.7 has no `### What if we change it?` and joins steps 8-9 as `### Trade-offs,
   performance, testing` (line 158). Plan rule (binding): every core section has the
   four `###` subsections. Rename the existing "The reverse is refused" block (lines
   64-78) into `### What if we change it?`, or move it under that heading, and split
   line 158 into `### Trade-offs` and `### Performance, security and testing`. About
   10 words; 1.10.7 has 40 words of slack.
6. 1.10.7 never mentions the `this` parameter that 1.2.3:78 promised ("Node.js removes
   it with the other annotations (Chapter 1.10)"). The plan said one clause in 1.10.7,
   for example: "a `this` parameter, written first and named `this`, types the receiver
   and is erased with the other annotations (Section 1.2.3)". Verify with a probe before
   writing it.
7. Later-chapter words used without a gloss: 1.10.2:192 "Enums" (add "(a TypeScript
   construct that type stripping cannot erase)"); 1.10.7:161-162 "generics" and
   "declaration files" (add "(functions with a type parameter)" and "(`.d.ts` files that
   describe JavaScript to the compiler)" with the existing chapter references).
8. 1.10.15:348-351: the command `npx tsc --noEmit --ignoreConfig --strict <file>` uses
   three flags no earlier section explains. Add one clause: `--noEmit` checks without
   writing files, `--strict` turns on the strict group, `--ignoreConfig` skips
   tsconfig.json (tsc 6.0 otherwise refuses with TS5112 when files are named).
9. 1.10.15:26 (answer to quiz question 2): the question is about a variable annotated
   `Order` that receives JSON, but the cited file is assertions.mts (`as Row`). Cite
   any-unknown.mts as well: its annotated `row` accepts the `any` and prints
   `pen string`.
10. 1.10.2:202-203: "TypeScript 7.0.2, which has no compiler API for `reveal`" is true
    of `ts.createProgram`, but the package's `exports` list `./unstable/*` API entries.
    Say "no stable `createProgram`" (npm view typescript@7.0.2 exports, 2026-12-09).
11. course/glossary.md has no row for `strict` / `strictNullChecks` (defined 1.10.2),
    `index signature` (1.10.10), or the reveal tool; add them with the section.

## Resolved

Decided 2026-12-09 by the orchestrator (the author delegated these decisions); logged
in course/decisions.md ("Chapter 1.10 review resolutions").

A. Mid-lab outputs: kept; 1.10.9 step 6 has a verified scratch-copy recipe
   (`git checkout 10e2a42~1 -- ':(glob)src/**/*.test.mts' src/perf/bench-pricing.mts`).
B. First-use error explanations: one-line trailing comments in the six example files
   (TS2322, TS2345, TS7006, TS7034/TS7005, TS18048, TS18047); no ceiling raised.
C. Computed-string assertion promise kept in 1.10.8 (computed-string.mts and its broken
   twin); the 1.9.x `gc` example is a cross-Part item for the Part 01 review.
D. 1.10.1 objectives list: no change (1.10.1 did not grow).
