# Review — Chapter 1.12 TypeScript in Practice: tsconfig, Declaration Files & Runtime Validation

Reviewed 2026-12-10 (Node.js 26.14.0, TypeScript 6.0.3, Zod 4.6.7) against
course/brief.md, course/style-guide.md and course/plans/chapter-1.12.md, applying the
review checklist to all 15 sections. Review only: no book, example, acme-orders or
course file other than this one was changed; nothing committed. Probes and scratch
clones lived in the session scratchpad (r112/).

Status: RESOLVED 2026-12-10. Findings 1-10 and the author decisions are applied (see
course/decisions.md, "Chapter 1.12 review resolutions"); Chapter 1.12 is complete.

Verdict: ready after fixes. 87 pasted `$` blocks (every section except the 1.12.9 lab)
were re-run by script in a scratch clone of HEAD and compared line by line (trailing
spaces from `fold -s` ignored); 81 match exactly. Of the 6 differences, 4 are artifacts
of the comparison (blank line for a command with no output; the clone's symlinked
node_modules path in a `--traceResolution` line) and 2 are real (findings 1 and 2). The
lab was run step by step in a fresh clone (all matched). Two claims are wrong or
overstated (findings 3 and 4); the rest is wrapping and one missing anatomy subsection.

## Chapter-level checks

- check-book: 326 files, no problems. check-refs: 2,159 references, 0 broken (118
  forward). `npm run typecheck:examples`: both tsconfigs ok.
- Prose words (`node scripts/word-count.mjs --sections`): chapter 6,084, within
  5,500-7,000. Every section is under its ceiling (headings included): 1.12.1 325/330,
  .2 420/430, .3 405/420, .4 330/410, .5 422/440, .6 356/380, .7 440/450, .8 501/530,
  .9 536/560, .10 226/300, .11 229/230, .12 823/990, .13 118/130, .14 187/190, .15
  766 (floor 700, ceiling 770). Pass.
- Lines: no code or `text` line exceeds 90 characters (counted in characters, not
  bytes). No wrapped prose line starts with `1. ` or any `N. `/`N) `. Prose lines over
  90: finding 5. Bullets/tables are at most 23% of any section (1.12.1 22%, 1.12.2 21%
  with its one table, 1.12.14 23% counting further reading). Pass.
- Anatomy: all ten items present and in order. Core sections 1.12.2-1.12.8 have the
  four `###` subsections except 1.12.6 (finding 6). 10 interview callouts, each with a
  follow-up and each answered in 1.12.15 (10 follow-up answers, real output). Quiz: 9
  questions, no answers in 1.12.13, 9 answers in 1.12.15. Exercises: 6, all with a full
  solution under examples/1.12/solutions/.
- Every `examples/1.12/...` and `acme-orders/...` path named in the sections exists
  (the one miss, `examples/1.12/configs/bundler/helper`, is the extensionless
  specifier the text is about). Quiz and interview answers cite only saved files or
  real runs. Pass.
- Answer key: the solutions pass their tests and `typecheck:examples`; starters fail
  as claimed: ex-strict-flags starter + solution test = 0 pass / 1 fail;
  ex-parse-dont-validate starter + solution test = SyntaxError (no `parseOrder`
  export), 0 pass / 1 fail; ex-isolated starter emits no `build/ex-isolated`; the
  starter tsc counts (6 / 3 / 5 errors) and `solutions/broken/parse-dont-validate`
  (TS2305 x2, TS2578) match. ex-guards test has the 15 bad values the answer states.
  One answer sentence is wrong (finding 3).
- Lab (1.12.9), fresh clone of HEAD: `git checkout a57c1d8 -- src/orders/import-orders.mts`
  then `npx tsc` prints exactly the one TS2322 the book pastes (a57c1d8 is the
  1.12.8 commit, the last one before the lab changed the file; `git status` then shows
  `M  src/orders/import-orders.mts`). The `node -e` bad-row output, the TS7016
  rename check, the four option counts (5, 3, 3, 28), `build:types` (20 files, same
  `tail -3`), `--isolatedDeclarations` (5), bundle sizes (16.65 kB / 182.22 kB), `npm
  test` (253 / 253 / 0), `build:types`, `build:web`, `build:core`, `bench` and root
  `typecheck:examples` all reproduce. `git diff --stat a57c1d8 HEAD -- acme-orders` is
  18 files, none under web/ or web-next/ (matches the lab text). `npm run typecheck`
  exits 2 in a fresh clone until `acme-orders/web-next` has its own `npm ci` (see
  finding 7); with web-next/node_modules present it exits 0.
- Version/Zod/TypeScript facts, read 2026-12-10 on typescriptlang.org, zod.dev and
  nodejs.org: TS 6.0 notes: `strict` default true, `module` default `esnext`, `target`
  default `es2025`, `types` default `[]`, `--moduleResolution node` deprecated; TSConfig
  reference: `strict` family list (eight flags plus `alwaysStrict` = nine), `types`
  default `[]`, TS5.0 `allowImportingTsExtensions` (see finding 4), `noFallthrough...`
  (TS7029 confirmed by a probe). Node.js docs: type stripping stable in 25.2.0/24.12.0,
  `--experimental-transform-types` removed in 26.0.0. Zod: `.exactOptional()` exists
  (Defining schemas, "Exact optionals"), `z.int()` "restricts to safe integer range",
  and the advice "Bound such inputs with .max() or a request body limit, or use
  .validate()" backs the 1.12.8 trade-off sentence. All 16 further-reading links in
  1.12.14 return HTTP 200. Alexis King's page returned 403 here too, so "not verified"
  in 1.12.7 and the glossary is accurate. `npm view @types/lodash version` = 4.17.28
  (matches 1.12.5).
- Terms: assertion function / type guard / type predicate / trust boundary / runtime
  validation / parse, don't validate are defined in 1.12.7 (glossary rows 21, 226,
  237, 359, 372, 374); `type predicate` is used once earlier in 1.12.5 with a gloss
  and "(Section 1.12.7 writes them)", which is acceptable. `schema` is defined in
  1.12.8 (row 302 carries the plan's "refresher: Section 2.8.6" note, decision 1
  below). `paths` is owned by 1.12.4 as the plan says, with glossary row 437 and the
  `imports` alternative; quiz answer 6 cites the wrong section (finding 8). No
  glossary row is missing for a bold term. Earlier sections' "Chapter 1.12" citations
  are left for the Part 01 review, as decided.

## Findings

1. **[Medium] Pasted output does not reproduce: 1.12.2:222-227.** The block says
   `npx tsc -p examples/1.12/broken --noUncheckedIndexedAccess false | grep -c "error
   TS"` prints `0`. It prints `9`: the broken/ folder holds 11 errors in all, and
   turning the option off removes only two (`unchecked.mts` and `cheat-errors.mts(4,7)`,
   which is also an index read); nine unrelated errors stay (the sentence "One option
   off removes exactly its errors" is right; the count is wrong).
   Fix: filter to the file, `... | grep -c "unchecked.mts("` (prints 0), or point at a
   folder that holds only that file; re-run twice and paste.
2. **[Low] Pasted output differs: 1.12.6:50-57.** The `--traceResolution | grep
   "successfully resolved to"` command prints a second line the book omits:
   `======== Module name './helper.mts' was successfully resolved to
   'examples/1.12/configs/emit/lib/dist/helper.d.mts'. ========`. Also the first
   command's `fold -s -w 90` keeps `is not` on the first line (89 characters plus the
   space); the book breaks before `not`. Fix: add `| grep "'emit-lib'"` (or `-A1`) so
   the output is the single `emit-lib` line, and paste the first TS2322 line as the
   real run wraps it. Re-run twice.
3. **[Medium] Wrong claim in the Answer Key: 1.12.15 (Guided 2, last sentence
   before "Independent 1").** "A wrong card (`number` for `number | undefined`) fails
   only where `main.mts` uses it." Probe: with `inventory.d.mts` changed to `number`,
   `npx tsc -p examples/1.12/solutions/ex-legacy-types` exits 0 and the test passes
   (1 pass, 0 fail): the narrower card compiles and nothing notices. Fix: say so
   ("a card that is too narrow compiles cleanly and the test still passes, since it
   never compares the card with the run-time result; only a test that calls
   `stockOf` with an unknown SKU and checks `undefined` would notice"), or add that
   test and cite it.
4. **[Low] Inaccurate option rule: 1.12.3 ("which `tsc` allows only with
   `noEmit`").** TSConfig reference: `allowImportingTsExtensions` "is only allowed when
   --noEmit or --emitDeclarationOnly is enabled" (also default true with
   `rewriteRelativeImportExtensions`). The chapter itself relies on the second case in
   1.12.6 (`emitDeclarationOnly` plus `allowImportingTsExtensions`) and in the lab's
   tsconfig.build.json. Fix: "only with `noEmit` or `emitDeclarationOnly`".
5. **[Low] Prose lines over 90 characters (check-book does not catch them).**
   1.12.7:127 (132; two sentences joined, "...it is erased. A guard is a few
   comparisons; ..."), 1.12.10:75 (114; "(zod.dev, read 2026-12-10); `settings-fixed.mts`
   ..."), and 91-92-character lines at 1.12.4:11 and :46, 1.12.5:4, :18, :57, :73,
   :117 and 1.12.8:9. The 1.12.14 link-list lines are exempt. Fix: re-wrap at 90; the
   word counts do not change.
6. **[Low] 1.12.6 lacks its "Performance, security and testing" subsection** (style
   guide step 9, plan item "Performance/security/testing"); "Common mistake" is
   singular where the other sections say "Common mistakes". The security and testing
   half is folded into Trade-offs ("A card is public API ... check a consumer"). Fix:
   add `### Performance, security and testing` with two sentences (declaration emit
   adds a compile pass; an accidental export is published, so type-check a consumer
   against the emitted card, as above) and trim the same sentence from Trade-offs;
   1.12.6 has 24 words of room (356/380).
7. **[Low] Lab claim not reproducible from GUIDE.md: 1.12.9 Step 7
   ("typecheck exit code: 0").** In a fresh clone set up as GUIDE.md section 1
   describes (`npm install` at the root and in `acme-orders/`), `npm run typecheck`
   exits 2 because `tsc -p web-next` needs `acme-orders/web-next/node_modules`. It was
   already true for the Chapter 1.11 lab. Fix (either): add one sentence to the lab
   intro or GUIDE.md ("`npm --prefix web-next ci` once, for `typecheck`"), or say in
   Step 7 that `typecheck` needs web-next's dependencies.
8. **[Low] Wrong cross-reference: 1.12.15 quiz answer 1.12.13.6** ends "(Section
   1.12.3)"; `paths` and the `imports` alternative are owned by Section 1.12.4 (the
   answer's own commands are the 1.12.4 configs/paths examples). Fix: "Section
   1.12.4".
9. **[Low] Slight inaccuracy: 1.12.2 Common mistakes** says acme-orders/tsconfig.json
   "includes only `src`"; its `include` also lists `vite.core.config.mts`. Fix:
   "includes `src` and one Vite config".
10. **[Low] 1.12.6:** `z.ZodType<Line>` and "The Zod schema" appear before Zod is
    taught; the sentence cites Section 1.12.8 for the schema but does not say that
    `z.ZodType<T>` is "the Zod type of a schema whose output is `T`". Fix: add that
    clause (about 12 words; 1.12.6 has room only if finding 6 stays within 24 words,
    so trim elsewhere).

## Needs author decision

- Finding 1: choose between filtering the command to `unchecked.mts` and a one-file
  folder (the filter is cheaper and keeps the examples as they are).
- Finding 3: reword only, or add the missing run-time test to
  `examples/1.12/solutions/ex-legacy-types/` (more work, stronger lesson). If a test is
  added, the answer key excerpt and word count (766/770) must be re-checked.
- Findings 6 and 10 compete for 24 spare words in 1.12.6; pick which to keep, or move
  the cost to Trade-offs.
- Finding 7: fix GUIDE.md (affects every lab since 1.11) or only the lab text.
- "refresher: Section 2.8.6" in 1.12.8 and glossary row 302 points a Part 01 reader
  forward to Part 02 as a "refresher". It follows the binding chapter plan, so it was
  not counted as a defect; consider "(Part 02 revisits it in Section 2.8.6)".
- The Part 01 review still owns the cross-Part items in course/decisions.md
  ("Chapter 1.10 review resolutions", "Chapter 1.11 plan" entries: section numbers for
  the "Chapter 1.12" citations in earlier sections and the 2.x citations); none was
  removed by the 1.12.x writers.

## Counts

Critical 0, High 0, Medium 2 (findings 1, 3), Low 8 (findings 2, 4-10). Nothing
blocking: every compiler message, `node` output, test result and lab command in the
chapter reproduces except the items listed above.
