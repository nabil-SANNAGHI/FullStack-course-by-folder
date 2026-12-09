# Review — Chapter 1.11 Generics & Type-Level Programming

Reviewed 2026-12-09 (Node.js 26.14.0, TypeScript 6.0.3) against course/brief.md,
course/style-guide.md, course/plans/chapter-1.11.md and course/plans/part-01.md,
applying .claude/skills/review-section/SKILL.md to all 15 sections. Review only: no
book, example, acme-orders or course file other than this one was changed; nothing
committed. Probes lived in the session scratchpad.

Verdict: ready after fixes. Every pasted compiler output and test result reproduces
except two (findings 1 and 2); the rest are three over-long lines, a volatile "last
updated" date, and one unfulfilled plan item (TS2590 never shown).

## Chapter-level checks

- check-book: 311 files, no problems. check-refs: 2,078 references, 0 broken.
- Prose words (`node scripts/word-count.mjs --sections`): 6,058, within 5,500-7,000
  (8% under the 6,520 plan total). Every section is under its ceiling: 1.11.1 328/330,
  .2 452/470, .3 442/450, .4 355/430, .5 464/470, .6 439/460, .7 421/430, .8 392/400,
  .9 530/540, .10 257/300, .11 225/230, .12 773/990, .13 102/130, .14 148/190, .15 730
  (floor 700, ceiling 770). Pass.
- Prose lines over 90 characters (checked here, check-book does not): 1.11.3:75 (130),
  1.11.9:163 (157), 1.11.14:182 (105): finding 3. The other hits, 1.11.14:201-214, are
  further-reading links (exempt). No code or `text` line exceeds 90.
- Anatomy: all ten items present and in order (1.11.1 = items 1-2 with the chapter
  title and `::: version`; .2-.8 core; .9 lab; .10 clinic; .11 exercises; .12
  interview; .13 quiz; .14 summary, cheat sheet and further reading; .15 Answer Key).
  Core sections 1.11.2-8 each have the four `###` subsections.
- Interview: 10 `::: interview` callouts, each with a follow-up and each naming a
  saved file; 10 follow-up answers in 1.11.15, each with real output. Pass.
- Quiz: 9 questions, no answers in 1.11.13; all 9 answered in 1.11.15 and each answer
  cites a saved file or a real run (Q2/Q3/Q9 reuse broken/ files). Pass.
- Exercises: 6 (2 guided, 2 independent, 2 challenge), all with a full solution in
  examples/1.11/solutions/ and an excerpt plus real test or tsc output in 1.11.15. The
  four fix/extend exercises name starters that exist (ex-pluck, ex-result-helpers,
  broken/ex-deep-types, ex-route-table). Independent 1 and 2 have no starter, and that
  is justified: both write new types from nothing (Independent 1 copies `Status` and
  `Order` from the existing order-types.mts, named in the text), so there is no loose
  or broken code to fix or extend. The Answer Key says "no starter" for both.
- Lists/tables: only 1.11.1's objectives (22% of non-code lines) and the exempt
  further-reading links. No tables.
- Lab: `npm test` 231 pass / 0 fail (206 + 25 new); `npm run typecheck` (includes
  web-next, node_modules present), `build:web`, `build:core` and `bench` all exit 0;
  at the repository root `npm run typecheck:examples` ok. The lab matches the plan: the
  change list in 1.11.9 agrees with `git diff --stat 437a5a3 HEAD` (28 files; none under
  web/ or web-next/, no package.json or tsconfig change).
- Mid-lab recipe (1.11.9 step 6): in a scratch clone of HEAD, `git checkout 437a5a3 --
  <four test files>` gives exactly 12 errors, the per-file counts 4/3/1/4, the per-code
  counts and the `order-state.test.mts(17,29)` line the book pastes. Reproducible.
  Step 4: the `sed '/@ts-expect-error/d'` copy gives the three errors pasted
  (scratch.test.mts 73,12 / 74,26 / 75,45).
- Version facts, read on typescriptlang.org 2026-12-09: release-notes anchors
  `#optional-variance-annotations-for-type-parameters` (4.7), `#const-type-parameters`
  (5.0) and `#the-noinfer-utility-type` (5.4) exist; 4.1 (template literal types, key
  remapping), 4.5 (Awaited, Tail-Recursion Elimination on Conditional Types) and 4.7
  (annotations; "an optimization ... much faster", so the "this book does not measure
  it" wording is right) say what the text says. The 4.7 TS2636 wording ("as implied by
  variance annotation") matches variance-annotation.mts. See finding 4 for the "last
  updated" dates.
- Term ownership: no `.d.ts`/`declare` teaching (one inline gloss of
  `lib.es2015.proxy.d.ts` in 1.11.3), no type predicates, `asserts`, schema/validation
  (named only as Chapter 1.12), no enum/namespace/decorator/`ThisType`/`unique symbol`.
  `noUncheckedIndexedAccess` is glossed once (1.11.6, Chapter 1.12). `as` appears only in
  `makeId` and in `as const`. Pass.
- Cross-Part items in course/decisions.md for the Part 01 review: still listed, in the
  "Chapter 1.10 review resolutions" entry (2026-12-09: turn each "Chapter 1.10" citation
  into a section number; `satisfies` and `as unknown as` notes in 2.x) and in the
  "Chapter 1.11 plan" entry (section numbers for the Part 02 citations 2.4.6, 2.5.5,
  2.5.6, 2.3.12, 2.3.8, 2.3.4, and the "(Section 1.11.x)" additions in 2.x; the list of
  Chapter 1 sections citing "Chapter 1.11"). No 1.11.x writer entry removed any. The
  Part 01 review must still do them; the earlier chapters' "until Chapter 1.11" lab
  comments are in that list and are still unchanged, as intended.

## Pasted output re-run

All 99 `$` commands of the 15 sections were extracted and re-run from the repository
root (continuation lines joined; whitespace at line ends ignored). 78 `tsc`, `node` and
reveal commands are identical to the pasted text except findings 1 and 2. The rest were
run by hand: the six `node --test` commands of 1.11.15 (pass counts and test names
identical; durations cut as the text does); `npm run typecheck:examples` (`ok`); the
five commands of 1.11.9 step 7; the `npx tsc` commands of 1.11.9 steps 4 and 6 (above);
the mid-lab recipe (above). Every tsc command that uses examples/1.11/broken,
quiz/broken, exercises/broken or solutions/broken depends only on those folders and the
root tsconfig, so it is reproducible at any point in the repository (the 1.11.9 ones
need the stated rewind). Cited but unpasted: variance-annotation.mts prints the TS2636
message 1.11.8 describes (`-A 4` shows exactly four indented lines).

Claims the writers flagged:

1. `unwrapOr` and `NoInfer`. The text of 1.11.8, 1.11.9 and the glossary contain NO
   claim that `unwrapOr` needs no `NoInfer` (grep). The claim is only in
   course/decisions.md, "Section 1.11.8", note (2) ("rejects `unwrapOr(failed, "none")`
   even without `NoInfer`"). Probed on 6.0.3: with `Result<number>` and `"none"` both
   `fallback: T` and `fallback: NoInfer<T>` give TS2345; with `Result<"draft" |
   "placed", string>` and `"shipped"` the plain `T` compiles (T widens) and `NoInfer<T>`
   gives TS2345 (`'"shipped"' is not assignable to '"draft" | "placed"'`). The 1.11.9
   lab text (line 14: "a fallback outside the result's literal type is an error,
   not a wider `T`") and the 1.11.9 decision entry are correct. Fix: append to
   decisions.md (it is append-only) one line saying that note (2) holds only for the
   `Result<number>`/`"none"` case and that the literal-union case needs `NoInfer`.
2. `<const T extends string[]>`: reproduced, `bad(["a", "b"])` is `["a", "b"]` (a
   mutable tuple) on 6.0.3. The live 5.0 notes still say "'T' is still 'string[]'". The
   1.11.8 callout states both facts correctly. I could not find the release that
   changed it in the 5.1-6.0 release notes (none mentions const type parameters), so the
   text must not name one.
3. Clinic: see decision A below.
4. TS2590: never shown in the book (grep). See decision A.

## Forward references kept

Every forward reference found by grep ("Chapter 1.11", "Section 1.11." and the 1.11
notes in decisions.md) is kept by the right section: generic `pipe` 1.2.6/1.2.8/1.2.14
(1.11.2 `pipe2`, lab `pipe.mts`); `Result` 1.7.4/1.10.5 (1.11.3, lab; `Transition` is a
`Result`); generic `retry` 1.7.6/1.7.8 (lab, `retry<T>`, the `FeedPage` import is gone);
`mapWithLimit` and `paginate` 1.5.7/1.6.7/1.6.8 and `LruCache<K, V>` 1.9.3/1.9.7 (lab
step 6); `Proxy<T>` 1.3.3/1.3.7/1.3.8 (1.11.3 constraint, 1.11.8 variance);
`Record<Status, string>` 1.10.4/1.10.6/1.10.14 (1.11.6); `ReturnType`/`Parameters`
1.10.7 and Part 02 (1.11.5); `WeakMap<K, V>`/`Map<K, V>`/`Promise<T>`/`Generator`
readings (1.11.2); "string pattern type" 1.4.5/1.4.8/1.10.8 (1.11.7); brands and
`OrderStatus` 1.10.9 (lab steps 3 and 6); event bus notifying `OrderIndex` 1.5.7
(`keepIndexFresh`). 1.10.1 and 1.10.7's "declaration files ... Chapter 1.12" still
points forward correctly.

## Findings

Meaning-preserving fixes:

1. 1.11.2:117-118: `grep 'pair.mts('` also matches `bus-wrong-pair.mts(`, so a real
   run prints two extra TS2345 lines (bus-wrong-pair.mts 13,37 and 14,51) before the
   pasted one. Change the command to `grep 'broken/pair.mts(' | fold -s -w 90` (the
   output stays as pasted). Interview 2 and the Answer Key do not repeat the command.
2. 1.11.2:63-72: the pasted `reveal` output of generic-basics.mts stops at line 37; a
   real run prints two more lines, `line 38: Promise<number> = Promise<number>` and
   `line 39: Map<string, number> = Map<string, number>` (the calls at lines 38-39 of the
   file, shown in the listing). Add both lines to the block.
3. Re-wrap to 90 characters: 1.11.3:74-75 (the line 75 "`longest` keeps ... each
   `Stack` picks its" is 130 characters; break after "`{ length: number }`."); 1.11.9:162-
   163 (157 characters; break after "the finished tree is silent." and put "`grep -c`
   counts ..." on its own lines); 1.11.14:182 (105; break before "(GUIDE.md section 3").
4. 1.11.4 version callout: "(last updated Dec 07, 2026)" for Keyof, Typeof and Indexed
   Access. The live pages say "Last updated: Dec 09, 2026" (the date is the site build
   date and changes). Drop the "last updated" parentheticals in 1.11.4, 1.11.5 and
   1.11.6 and keep "read 2026-12-09".
5. 1.11.8:40: "I probed both directions and both compile" is first-person process talk;
   write "both directions compile (run 2026-12-09)". (1.11.6:211 "I stop at two nested
   utilities" is a marked opinion and is allowed by style-guide line 11.)
6. course/decisions.md: append the clarification of finding 1 above (do not rewrite the
   2026-12-09 1.11.8 note).

Needs author decision: none left (A, B and C moved to Resolved).

## Resolved

Fixes 1-6 applied 2026-12-09. Decisions (logged in course/decisions.md, "Chapter 1.11
review resolutions"):

- A: TS2590 added as Case 4 in 1.11.10 (examples/1.11/broken/union-too-big.mts).
- B: `keyof { [k: string]: number }` = `string | number` added to 1.11.4 (reveal line 35).
- C: 1.11.8 callout keeps the observed 6.0.3 result and says no release note naming the
  change was found.
