# Review — Chapter 5.5 The Request Pipeline: Middleware, Guards, Interceptors, Pipes & Filters

Reviewed 2026-12-30 on branch `claude/part-05` (HEAD 9ad87a9, "Section 5.5.16"),
Node.js 26.14.0 (`source /opt/nvm/nvm.sh && nvm use 26`; `node -v` printed `v26.14.0`),
`@nestjs/common`, `core`, `platform-express`, `testing` 12.8.0, `rxjs` 7.8.2, `zod` 4.6.7,
`express` 5.3.0 from the repository's own `node_modules`, Linux, root. The reviewer edited no
book, example, acme-orders or course file; the only file written in the repository is this
one (`git status --short` was empty before this file and after every probe). All scratch
work lives in the session scratchpad (`.../scratchpad/r55`: probe programs, saved runs, a
`git archive` of c9231b8 for the F-1 type check; `.../scratchpad/laba` and `labb`: `git
archive` copies of the Lab A commit 4f306e4 and the Lab B commit 8bb763f, with `node_modules`
linked, for the lab runs; `laba2`: Lab A plus Lab B's suite, for the "seven of 13" block;
filtered copies of the author's two mutant probes with an id filter). Everything that binds
a port ran one thing at a time (port 0, or 3745 to 3747 through the chapter's own demo
scripts); the mutant samples ran one mutant after the other; the busy loops of the load
repeat were started by me and ended by pid; nothing was started with `pkill`.

Verdict: **ready after fixes** (no blocker, three major, fifteen minor, nine nit). The
evidence base is strong: all 19 example outputs of `examples/5.5/` re-ran byte for byte
(18 Nest and rxjs examples plus the quiz), the six exercises (`run-all.sh`, equal), the
full exercise mutant probe (183 candidates, equal in output and in the detail file), both
lab demos, the Lab A and Lab B hang and survivor probes, 29 of the lab mutants re-run one at
a time (all 26 verdicts equal), `npm test` 669 then 97, 10 idle and 10 loaded runs of the
Lab B suite, and no printed output is a compile error (the 5.4 blocker class is absent;
`check-blocks` guard intact). What is open: **F-1, a closed section (5.4.12) now prints
code from this chapter's Lab B that does not compile beside its own sibling block and
contradicts its own prose** (the D126 against D169 contradiction, made worse by an edit
D169 said would not happen); **F-2, the plan's deliverable "the 5.4.12 table again, three DIFF
rows" (O11, D177) was dropped and the closed 5.4.12 sentence about the DIFF rows is now
false for two rows**; and **F-3, the book and the key say "fail closed" catches a missing
role rule, while the chapter's own run shows a role-less route open to any known token**.
F-1 is a template re-target plus one chapter-state file; F-2 is one script copy, two saved
runs and about 35 words; F-3 is two sentences. Nothing blocks Chapter 5.6, but F-1 to F-3
must be settled before the chapter is marked complete.

Counts: blocker 0, major 3, minor 15, nit 9 (27 findings).

Word budget (state for the fix pass): `node scripts/word-count.mjs --sections` gives
**5,945** prose words for Chapter 5.5 (rule: at or below 6,300 before review: met; cap 7,000;
at or below 6,950 after the fix pass): **1,055 free** under the cap, **1,005** under the
post-fix limit. Applying every text fix below adds about 140 words (F-2 +35, F-3 +14, F-4
-6, F-6 +4, F-7 +4, F-8 +18, F-9 +12, F-10 +30, F-14 +12, F-16 +6, key notes +10, others 0),
ending near 6,085. Section ceilings: 5.5.12 is 382 of 421 and **about 417 with F-2** (4 free:
take the shorter F-2 wording or cut a sentence of Step 4); 5.5.7 is 335 of 400 and about 357
with F-8 and F-9; 5.5.11 is 399 of 432 and about 429 with F-10 (3 free); 5.5.4 is 342 of 400;
5.5.2 is 366 of 410. **5.4.2 is 345 of its 367 ceiling**: the D183 sentence must be 20 words
or fewer. **5.5.16 is 1,397 of its 1,450 hard stop (53 free)**; the key fixes (F-3, F-8, F-13,
N-6) add about 10. 5.5.1 to 5.5.16 are generated files: every text fix is made in
`examples/5.5/templates/` or `examples/5.5/key-template.md` and `build-section.mjs` /
`build-key.mjs` re-run (`--check`); a printed example is fixed in its own file, never in the
book. Line numbers below are of the generated book files unless a template or another file
is named.

## Checks run and results

1. **Gates.** `node scripts/check-book.mjs`: "726 files checked, no problems".
   `node scripts/check-refs.mjs`: "4475 reference(s), 0 broken, 153 forward" (the two 5.5
   forward notes are Chapters 5.9 and 5.10, both in `course/outline.md`). `npm run
   typecheck:examples`: all three tsconfigs "ok". Builders: `build-section.mjs --check`
   "equal" for all 16 sections of 5.5 and for 5.1 to 5.4 (no line that is not "equal"),
   `build-key.mjs --check` "equal", `examples/5.5/check-blocks.mjs` "16 sections, 46 code
   blocks, 51 text blocks, 1524 text lines; 0 problems" and the same tool of 5.1 to 5.4
   "0 problems" (it proves a printed block equals its saved file; it did **not** catch F-1,
   because the 5.4.12 block equals the live file). `acme-orders`: `npm test` prints **669**
   then **97** (`tests 97, pass 97, fail 0, skipped 0`, two summaries); `npm run typecheck`
   exit 0; `node --test server/test/` **287**; `node --test api-express/test/` **76**; the
   site's `npm test` **14** pass. `git status --short` empty after every probe.
2. **Re-runs under Node 26.14.0, one at a time, diffed against the saved output.** After one
   `tsc -p examples/tsconfig.nest.build.json` (what `run-nest-example.mjs` does), each
   compiled example run and compared with its `*-output.txt` (the saved files start with the
   `$ node scripts/run-nest-example.mjs ...` line, which the runner does not print; every
   other line equal): **equal** for adapter, binding, clinic, execution-context,
   filter-order, filters, guards, handler-observable, interceptors, metadata,
   middleware-errors, middleware, multiple, order, pipes, route-options, unhandled and
   `quiz/quiz.mts` (nine lines); `rxjs-minimum.mts` (plain `node`) equal. The saved
   `-run1.txt` twins equal their `-output.txt` (36 pairs, `cmp`). `exercises/run-all.sh`:
   the whole saved file equal (six FAIL, six PASS, `children left alive: 0`; `examples/dist`
   removed by the script). `lab-a-demo.sh` (from a `git archive` of 4f306e4, ports 3745 to
   3747) and `lab-b-demo.sh` (at HEAD, ports 3745 and 3746) equal; `probe-lab-a-hang.sh`,
   `probe-lab-a-survivors.sh`, `probe-lab-b-hang.sh`, `probe-lab-b-survivors.sh` equal;
   `probe-reading.sh` equal (two 200, two 000, both 000 are proxy 403). No text block of 5.5
   starts with a run command and contains `error TS` (the survivor reports print `error TS`
   lines as typecheck evidence, as the 5.4 review allowed).
3. **Lab numbers.** Lab A at 4f306e4 (`git archive`): `npm run test:nest` **90 tests, 77
   pass, 0 fail, 13 skipped**, `tsc -p api-nest` exit 0, three further runs `pass 77 fail 0
   skipped 13`; the demo prints the saved text. Lab A's 13 new tests are guard 4, filter 4,
   pipe 2, interceptors 3 (the `node --test` block lists exactly 13). The "old test files
   against the new sources: 21 fail" block is the saved `lab-a-before-output.txt` (not
   re-run). Lab B at HEAD: **97** pass, 0 skipped; the block "seven of the 13 skipped cases
   fail against Lab A's sources" **reproduced** (Lab A sources plus Lab B's suite and
   `contract.test.mts`: 29 tests, 22 pass, 7 fail, the seven names printed). Repeats: **10 of
   10 idle** (`pass 97 fail 0 skipped 0` each) and **10 of 10 under eight busy loops on four
   CPUs** (`nproc` is 4) for Lab B at HEAD; Lab A: three idle runs only (77 / 0 / 13), not the
   twenty. `npm test` 669 + 97 = 766 total, as D197 says. The shared suite counts: Part 04
   21 (not run separately), Express 24, Nest 29 (the Lab B survivor probe prints them).
4. **Mutants.** Arithmetic: Lab A 159 generated, 26 skipped, 133 run = 113 own + 2 other + 4
   hung + 14 survived; the 14 survivors add up by reason (6 + 1 + 1 + 2 + 1 + 1 + 1 + 1) and
   by class (condition 1, deadline 1, guard binding 1, interceptors swapped 1, metadata key
   1, number 2, optional chain 1, statement deleted 6); the closing paragraph's "six, five,
   one, one, one" is 14. Lab B 125 generated, 18 skipped (4 + 4 + 10), 107 run = 90 + 2 + 4
   hung + 11 survived (the detail file: 92 killed, 4 hung, 11 survived, 18 skipped); the 11
   add up (2 + 2 + 1 + 1 + 1 + 1 + 1 + 1 + 1). Exercises 183 listed, 29 skipped, 154 run
   (77 + 77) = 132 + 5 killed, 0 hung, 17 survived; the per-exercise lines add to 137 of 154.
   **Re-run one at a time, all verdicts equal the saved ones**: Lab A, 13 mutants (g14, g57,
   m7, m33, m60 killed; m44 hung, exit 124; g45, g54, g74, m20, m43, m63, m64 survived), Lab B,
   13 mutants (g10, g25, g44, g70, m3, m22 killed; g39 hung with 2 temp folders left, as
   saved; g4, g50, m8, m15, m20, m32 survived); the **full** exercise probe, equal in output
   and detail. Survivor reasons read against the sources and found true: Lab A g45
   (`?.` removed: `tsc` TS2531 kills it, no test throws `HttpException(null, 400)`), g74
   (10001 against 10000: every test overrides the deadline), m20 (the key `isPublic` is read
   and written through one constant), m43 (a 1 ms deadline), m63 (the two interceptors do
   not read each other; Lab B's recording test kills the swap: Lab B detail `m31 killed
   (other tests)`), m64 (`overrideProvider` does not reach a second guard built by
   `useClass`; run: 404 against 401); Lab B m32 ("Nest runs guards before interceptors
   whatever the provider order": true, and confirmed by 5.5.2's run: guards before
   interceptors), m15 (a missing `implements` is type-level), g50 (a case that is not
   registered is not a failed case: 24 tests instead of 29, see F-17); exercise survivors
   `deadline.mts:35`, `:39` (the value of a handler the deadline cut is never sent),
   `:33`, `:38` (150 and 60 ms against a 30 ms deadline), `order.mts:58` (the check reads the
   recording, not the status), `envelope.mts:28` (counters reset before reading).
5. **Claims against runs and sources.** My own scratch programs (not saved in the
   repository): (a) `forRoutes("*")` and `forRoutes("{*splat}")` with Nest's **default
   logger**: no warning line for either, the middleware runs (5.5.3's "ran with no warning"
   is true, but see F-5); (b) `APP_INTERCEPTOR` and `APP_PIPE` against `useGlobalInterceptors`
   and `useGlobalPipes`: `mw > APP in > global in > pipe APP > pipe global > global out > APP
   out`, so D168 holds for all three tokens and 5.5.2's "not run" hedge is unnecessary (F-4);
   (c) typings: `CanActivate.canActivate` returns `boolean | Promise<boolean> |
   Observable<boolean>` (F-7), `ArgumentMetadata.schema` exists (5.5.8), `routeResolutionStrategy`
   "Defaults to `'declaration'`" and `routeConflictPolicy` "Each kind defaults to `'off'`"
   (`nest-application-options.interface.d.ts:41-50`: D183); (d) `toKnownNestError` on
   uncoded exceptions: `ForbiddenException` 403 `BAD_REQUEST`, `UnauthorizedException` 401
   `BAD_REQUEST`, `HttpException("x", 409)` 409 `BAD_REQUEST`, `ServiceUnavailableException`
   503 `BAD_REQUEST` (F-11); (e) the 5.4.12 differences script at HEAD (F-2): without a
   token the four guarded rows print `401 UNAUTHENTICATED` and DIFF; with `Bearer tok-ana`
   on the Nest requests (a two-line copy) it prints exactly D177's three DIFF rows.
6. **Versions.** `::: version` boxes: Node.js 26.14.0, TypeScript 6.0.3, NestJS 12.8.0, RxJS
   7.8.2, Express 5.3.0, Zod 4.6.7 agree with `course/versions.md` rows 10, 33, 537, 541,
   542 and `probe-versions-output.txt`; installed versions printed by `node -p` match. The
   facts only seen on 12.8.0 are flagged where used (`schema` key, `Reflector.createDecorator`,
   the two route options, `APP_*` order). No new dependency (RxJS is a dependency of
   `@nestjs/core`).
7. **Format.** Longest code line 90 (limit 90: 0 over); lists and tables are 0 to 18% of the
   non-code lines in every section except 5.5.15 (28%, nine quiz items: nit N-3); the two
   tables (5.5.2, 5.5.3) are decision tables, allowed. Prose lines over 90 columns exist in
   six sections (N-1). Every generated file starts with the generator comment.
8. **Words.** Per section (prose, headings and `::: version` included; plan ceiling):
   189 (205), 366 (410), 348 (389), 342 (400), 327 (378), 276 (324), 335 (400), 312 (367),
   373 (432), 306 (367), 399 (432), 382 (421), 216 (248), 128 (140), 249 (270), 1,397
   (1,450). Sum **5,945**; every section under its ceiling; the key **1,397** (hard stop
   1,450); the ten interview notes count 100, 104, 100, 101, 100, 104, 102, 101, 102, 103 by
   the D44 rule (whitespace split, bold heading included).
9. **Closed chapters touched by this chapter.** `git diff c9231b8 HEAD -- book/05-express-nestjs/5.[1234].*`
   shows two files changed: `5.1.12` (one `// excerpt:` header re-targeted to
   `examples/5.5/chapter-state/before-lab-b-suite.mts.txt`: correct) and `5.4.12` (two
   re-targets of the same kind, correct, **and three changed lines of the printed
   `nest-host.mts` plus two new comment lines: F-1**). The templates differ in 8 files (the
   `check-blocks.mjs` copies, 5.1.12, 5.3.12, 5.4.11, 5.4.12).
10. **Processes and files.** `pgrep -af 'serve-nest|examples/dist|probe-lab|run-nest|busy'`
    printed nothing after every probe and prints nothing now; no `examples/dist` (removed by
    `run-all.sh` and not rebuilt since); no heap snapshot or profile file; no `leak-*` folder.
    `acme-orders/api-nest/dist/` (git-ignored, existed before this session, rebuilt by my
    `npm test`) and `acme-orders/dist/`, `web/dist/`, `build/` (git-ignored, older, not
    touched) remain. **Scratch cleanup:** at the start I ran `rm -rf` on the scratchpad
    folders `laba` and `labb`, which held an earlier review's copies; they were scratch only
    and I rebuilt them for this review. My scratch (`r55`, `laba`, `labb`, `laba2`) is
    outside the repository and listed here only so the author knows it is not a repository
    artifact.

## Findings

### Blocker

None. (The class that blocked 5.4, a printed compile error, was searched for in every
printed output and in the saved files: none.)

### Major

**F-1. The closed 5.4.12 now prints `nest-host.mts` from Lab B of this chapter, which does
not compile beside the `app.module.mts` printed 30 lines below it and contradicts the
section's own prose: the D126 against D169 contradiction, reader-visible.** Location:
5.4.12:376-381 (two new comment lines: "Nest's own body parser is off: AppModule mounts the
JSON parser on POST /orders only (Section 5.5.12)..."), :400-401 (`bodyLimit` destructured and
passed to `AppModule.register`, and the line `created.useBodyParser("json", { limit:
bodyLimit })` deleted), against :243 ("the body limit needs `useBodyParser` before `init()`"),
:308-309 and :332-346 (`body-parser.mts`, the whole demonstration), :436-455 (the printed
`app.module.mts`, Lab A's state, whose `AppOptions` has no `bodyLimit`), :1081 and :1115
(mutant reasons that talk about `useBodyParser` running before `init()`) and :963 (the demo
prints Nest's own `{"statusCode":413,"message":"request entity too large"}`). Evidence: `git diff
c9231b8 HEAD -- book/05-express-nestjs/5.4.12-lab-export-contract.md` (the three changed code
lines, the two comment lines); `git diff c9231b8 4f306e4 -- acme-orders/api-nest/src/nest-host.mts`
is empty (Lab A did not touch it, so the right "before" copy is c9231b8's); my type check:
`git archive c9231b8 acme-orders` in a scratch folder, `nest-host.mts` replaced by HEAD's, `npx
tsc -p api-nest --noEmit` prints `api-nest/src/nest-host.mts(29,74): error TS2353: Object literal
may only specify known properties, and 'bodyLimit' does not exist in type 'AppOptions'.` So a
reader who assembles 5.4.12's two printed blocks gets a compile error, and the section teaches
a global `useBodyParser` that its own host no longer calls. Cause: D169 and the plan say "5.4.12
is closed and not edited (its chapter-state copy keeps the old `nest-host.mts`)", and D176
retargets the "four printing sections", but `examples/5.4/templates/5.4.12-lab-export-contract.md`
retargets `orders.controller`, `app.module`, the suite excerpt, `contract.test` and
`host-settings.test` to `chapter-state/before-lab-*` copies and **leaves `nest-host.mts` on the
live path** (there is no `before-lab-b-nest-host.mts.txt` in `examples/5.5/chapter-state/`); the
5.5.12 build then rewrote the block to the live file, and `check-blocks` is satisfied by
equality with the live file, so no gate noticed. Fix (no prose change): `git show
4f306e4:acme-orders/api-nest/src/nest-host.mts > examples/5.5/chapter-state/before-lab-b-nest-host.mts.txt`;
in `examples/5.4/templates/5.4.12-lab-export-contract.md` change
`@@code ts acme-orders/api-nest/src/nest-host.mts@@` to
`@@code ts examples/5.5/chapter-state/before-lab-b-nest-host.mts.txt@@`; `node
examples/5.4/build-section.mjs 5.4.12`, `--check`, `check-blocks` of 5.4 and 5.5. Then 5.5.12's
Step 1 should say once that the Lab A host of Section 5.4.12 set `useBodyParser` globally and Lab B
removes it (about +20 words, 5.5.12 at 382 of 421; see F-2 for the shared budget). Also add
a tooling guard so this cannot recur: `check-blocks.mjs` (5.1 to 5.5) should fail when a closed
chapter's printed `acme-orders/` path is not found under `chapter-state` **and** the file
differs between the chapter's last commit and HEAD (or, simpler, a list of the closed sections
that print live files). **Needs author decision** only for the guard (recommended: add it;
it is the second gap, after the 5.4 B-1, that let a closed chapter print wrong evidence through
four gates); the re-target is not a decision.

**F-2. The plan's deliverable "the 5.4.12 table again, with 3 DIFF rows, all explained" (O11,
D177, plan line 695) is not in the book, the closed 5.4.12 sentence about the DIFF rows is now
false for two rows, and the script that printed the table no longer reproduces.** Location:
5.5.12 (no table anywhere in Step 4; `grep -n -i 'differences\|DIFF' 5.5.1[12]*.md` finds
nothing), 5.4.12:876-877 ("each DIFF is a case Chapter 5.5 closes, except `GET /orders`, a route
only Nest has"), `examples/5.4/lab-b-differences.mts:1-8` (header: "reads the LIVE tree"), D197
(5) ("not written: the 5.5.12 budget is 390 words and the table needs its own section; D177's
three remaining DIFF rows stay a plan fact, not a run"). Evidence: running `node
examples/5.4/lab-b-differences.mts` at HEAD (compiled tree rebuilt by `npm test`) prints
**four different rows** from the saved table (`GET /orders`, `DELETE /orders`, `POST /orders/PO-1`
and `POST /orders/export` all `401 UNAUTHENTICATED` and DIFF, because the script sends no
token and the routes are now guarded) and `POST /health`, `/health/`, `/HEALTH`, `/nope`,
`/orders/` are `same`; a two-line copy that sends `Bearer tok-ana` on the Nest requests prints
```
HEAD /health         405 Allow GET          200                                DIFF
GET /orders          405 Allow POST         200 keys:items                     DIFF
DELETE /orders       405 Allow POST         405 Allow GET, POST                DIFF
```
and `same` for the other eight rows (so D177 is true, as a run of mine, not of the book). The
consequence for the reader: Lab B's headline ("closes all three" gaps, "the suite passes in full")
is shown by the suite, but the **other** acceptance test the course promised since 5.3.12 (the
side-by-side table with the Part 04 server) is neither printed nor re-runnable, and 5.4.12 tells
the reader that two more rows (`HEAD /health`, `DELETE /orders`) are closed when they are not:
Express answers `HEAD` from `GET`, and the Part 04 server's `Allow` for `/orders` is `POST` where
Nest says `GET, POST`. Fix: (a) copy `examples/5.4/lab-b-differences.mts` to
`examples/5.5/lab-b-differences.mts` with the token on the Nest side (the plan's design: "the
Part 04 requests send none, said once") and a header that says it reads the Lab B tree; save two
runs (`probe-lab-b.sh` or a three-line probe); (b) print the 11-row table in 5.5.12 Step 4 after
the demo with two sentences (+35 words: "Three rows still differ, each on purpose: ...");
5.5.12 would be about 417 of 421, so take the shorter wording or trim the 5.5.12 "Limits"
sentence; (c) 5.4.12:876-877: the closed text cannot be edited, so the 5.5.12 sentence in (b)
names the correction ("Section 5.4.12 expected every row but one to close; `HEAD /health` and
`DELETE /orders` also stay"); (d) the header of `examples/5.4/lab-b-differences.mts` gains
"reproduces only at the Lab A tree (commit a9aa099 plus 5.4.12)" as D45(b), D80 did for 5.1
and 5.2. **Needs author decision**: (a) to (c) as written (recommended), or the cheaper option
of dropping the table from the chapter and saying in 5.5.12 "the 5.4.12 table is not re-run"
(plus (c) and (d)); the recommended option costs about 35 words and one example file.

**F-3. "Fail closed catches it" is not what the chapter's guards do for a role-less route; the
book's own run shows it open to any known token.** Location: 5.5.5:161-164 ("A guard that
reads the wrong target and treats `undefined` as 'no rule' allows everyone; fail closed
(Section 5.5.4) is the rule that catches it"), the key note 5 at 5.5.16:553-555 ("a guard that
treats `undefined` as 'no rule' allows everyone, which fail closed catches"), the cheat sheet
and 5.5.4:17-19 (the definition: "a missing rule refuses"). Evidence: 5.5.5's printed guard
(5.5.5:62-63) returns `roles === undefined || roles.includes(principal.role)`, so a route with
no `@Roles` is open to any known token; the run prints `/orders/who tok-bo -> 200 caller bo`
(5.5.5:138) and `/orders tok-bo -> 200 list` (5.5.4:140); the lab's `BearerGuard`
(5.5.11:80-84, `roles !== undefined && !roles.includes(session.role)`) is the same. What the
global guard fails closed on is **authentication** (no token: 401), not **authorisation**: a
new route that forgets its `@Roles` is served to a shopper. The definition in 5.5.4:17 ("a
missing rule refuses") is true of the `@Public()` rule only. A reader who repeats the
sentence in an interview is told by the interviewer that the lab's export would be open to a
shopper if its `@Roles(["staff"])` were deleted (the survivor reports even test that case:
Lab A role mutants die). Fix (template 5.5.5 and `key-template.md`, +14 words): 5.5.5:161-164
-> "A guard that reads the wrong target and treats `undefined` as 'no rule' lets every known
caller through: fail closed (Section 5.5.4) covers the missing token, not the missing role."
(+8); note 5: "...allows every known token; the global guard refuses only a stranger" (+6);
5.5.4:17: "Fail closed means a missing **login** refuses" (0). Optional and **needs author
decision**: make the lab's guard refuse a route with no `@Roles` and no `@Public()` (a
one-line change plus one test; it would make "fail closed" true for roles); recommended: no
code change, the wording fix only (the lab's design is a legitimate "authenticate by default,
authorise by exception").

### Minor

**F-4. 5.5.2:168-175 leaks planning language into reader text and hedges a fact that was run.**
"an erratum candidate for Section 5.4.2 (closed, not edited here)" is author process, not a fact
for a reader; and "the same order for the other `APP_*` tokens is not run (recalled, verify at
...)" is hedged although D168 and the plan probe P1 ran it and my own program reproduces it
(`mw > APP in > global in > pipe APP > pipe global > global out > APP out`). Fix (template 5.5.2,
-6 words): replace the box's middle sentence by "They change the rule of Section 5.4.2 (declaration
order picks the route): both are off by default, so that rule holds unless you turn them on"
(see D183 in the author-decision list), and either cite `examples/5.5/plan-probes/01-order-output.txt`
for interceptors and pipes or add the two tokens to `order.mts` (two lines, `useValue`); keep the
"recalled" mark only for what stays unrun. **Not an author decision.**

**F-5. 5.5.3:258-259 "`forRoutes("{*splat}")` ran with no warning" is unobservable in the
saved run.** Every program of 5.5.3 starts Nest with `logger: false` (5.5.3:82), so a deprecation
warning could not have been printed. My run with the default logger confirms the claim (no
warning for `"*"` or for `"{*splat}"`), so the sentence is true but its evidence is not in the
repository. Fix: either "no warning with Nest's default logger (reviewer run, not saved)" or run
one of the two bindings with the logger on in `middleware.mts` and print one extra line; the
first costs +6 words. Also "the older `"*"` form is not run here" is wrong in effect: it works
(my run). **Not an author decision** (take the first).

**F-6. 5.5.4:235-236 ends with a garbled sentence: "That 11 shares this interface is recalled,
verify at ...".** Template 5.5.4:49. The meaning (RPC and WebSocket contexts share the
interface, Chapter 5.9) is lost, and "every claim above is the saved run" is false for the
WebSocket half (only a hand-built RPC context ran, 5.5.4:210-224). Fix: "NestJS 12.8.0: the HTTP
claims above are the saved run and the RPC data is a hand-built context. That a WebSocket context
has the same interface is recalled, verify at `https://docs.nestjs.com/fundamentals/execution-context`."
(+4). **Not an author decision.**

**F-7. 5.5.4:7-8 "returns a boolean or a promise of one" omits `Observable<boolean>`, and the
guard code uses `SetMetadata` and `Reflector` before their section.** The typings say
`boolean | Promise<boolean> | Observable<boolean>` (`can-activate.interface.d.ts:21`); the chapter
teaches Observables two sections later. And 5.5.4's printed code (24, 39, 48) calls `SetMetadata`
and `getAllAndOverride` while the plan's rule (plan "Terms avoided before their owner": "no
`Reflector` before 5.5.5") says the guard of 5.5.4 reads the principal only; the prose does
cross-reference 5.5.5 (5.5.4:17-19), so this is the cross-reference rule satisfied and the plan rule
broken (D188 records it). Fix (+4): "returns a boolean, a promise or an Observable of one
(Section 5.5.6)"; no other change. **Not an author decision.**

**F-8. The key and 5.5.15 ask "does an interceptor see a guard's refusal?" and cite 5.5.7, but
5.5.7 never says it.** Location: 5.5.15:24-25 (question 7 cites "(5.5.7)"), the key note 7 at
5.5.16:567-569 ("It never sees the guard's refusal (5.5.7)"). The evidence is the third run of
5.5.2 (no interceptor line after the refusing guard) and Lab A's code comment (5.5.11:~163 "A
refusal by the guard or a thrown error never reaches `tap`"); 5.5.7:162-169 does not mention it
and the plan's P5 fact ("a guard refusal and an unknown path are not seen by an `APP_INTERCEPTOR`")
is nowhere in 5.5.7. A reader who studies 5.5.7 for that question finds nothing. Fix (template
5.5.7, +18 words, 335 to 353 of 400): after "A pipe's `BadRequestException` reached the error path
too." add "A guard's refusal did not: guards run first (third run of Section 5.5.2), so a logging
interceptor never sees a refused request." and change the key note 7's "(5.5.7)" to "(5.5.2,
5.5.7)". **Not an author decision.**

**F-9. Three terms are used with no definition or cross-reference.** (a) `@Res()` and
`passthrough` in 5.5.7:103-109 and :167-169 (no "Section 5.4.5" anywhere in 5.5.7; `@Res` is
5.4.5's); (b) `StreamableFile` and an async-generator body in 5.5.9:18, :65-70, :144-145 (no
"Section 5.4.5"; the glossary owner is 5.4.5); (c) `toKnownError` in 5.5.9:26, :37 and the prose
at :140 that names `mapError` (never imported) instead (defined in 5.2.2:158-165; the code imports
`handleError`, `HttpError`, `toKnownError`). Also 5.5.1's prerequisite list (5.5.1:24-25) omits the
sections that define them (5.4.5, 5.3.5, 5.2.2). Fix (+12 words in total): "(Section 5.4.5)" at the
first `@Res()` in 5.5.7:167 and at the first `StreamableFile` in 5.5.9:144; in 5.5.9:140 "`handleError`
and `toKnownError` of Section 5.2.2 (a cut of Section 4.8.8's `mapError`)"; add 5.2.2, 5.3.5 and
5.4.5 to the 5.5.1 prerequisites. **Not an author decision.**

**F-10. The Lab A blocks print Lab A's state, and the section does not say so (the 5.1 F-3, 5.2
F-5, 5.3 F-4 and 5.4 F-9 finding, fifth time).** Location: 5.5.11:6-7 (`test:nest` goes from 64 to
77), :972-976 (`ℹ tests 90, pass 77, skipped 13`), :1025-1032 (the two `npm test` summaries), :1044-1070
(`git diff --stat 24f0be9 -- acme-orders`, 27 files; at HEAD it lists Lab B's ten more), :1080-1107
(the repeats: 77 and 13), :1181-1330 (mutant report; line numbers one or more lower than at HEAD),
and the scripts' own headers: "after Lab B the live tree is Lab B's, so this script no longer
reproduces its saved output" (`probe-lab-a-mutants.sh:3-4`, `lab-a-demo.sh:3-4`). At HEAD `npm run
test:nest` prints 97 and 0 skipped, `git diff --stat 24f0be9` has 37 files, and the demo equals the
Lab A text only from `git archive 4f306e4` (which I used, and it reproduced). The reader who runs
the printed commands at the end of the book sees different numbers. Fix (template 5.5.11, +30 words,
399 to 429 of 432, take the short form): at the start of Step 4 "The blocks below print Lab A's
state; at the end of Lab B (Section 5.5.12) `test:nest` is 97. To rerun them, unpack the Lab A
commit: `git archive 4f306e4 acme-orders | tar -x -C /tmp/laba`." **Not an author decision.**

**F-11. The lab's error default says `BAD_REQUEST` for every uncoded exception except 404,
including 401, 403, 409 and 5xx.** Location: 5.5.11:258 (`status === 404 ? "NOT_FOUND" :
"BAD_REQUEST"`), the test that asserts it at :812 (`teapot` 418 with `BAD_REQUEST`), the survivor
report at :1364-1367 (`HttpException(text, 418): 418 BAD_REQUEST`). Evidence: my run of
`toKnownNestError` over the compiled lab: `ForbiddenException()` 403 `BAD_REQUEST`,
`UnauthorizedException()` 401 `BAD_REQUEST`, `HttpException("x", 409)` 409 `BAD_REQUEST`,
`ServiceUnavailableException()` 503 `BAD_REQUEST`. No route of the lab reaches it (guards, pipes
and controllers all throw coded bodies), so no test fails, but 5.5.4 and 5.5.9 teach exactly the
uncoded forms (`return false` is a bare 403; a bare `UnauthorizedException()`), and a second guard
added in Chapter 5.6 or Part 08 answers `{ error: { code: "BAD_REQUEST" } }` with status 401. The
Express server's `mapError` has an `INTERNAL` default for a 5xx. **Needs author decision**:
(a) map by class (`401 UNAUTHENTICATED`, `403 FORBIDDEN`, `405 METHOD_NOT_ALLOWED`, other 4xx
`BAD_REQUEST`, 5xx `INTERNAL`) with three test lines (recommended; about 8 lines of code and two
tests in `app-exception-filter.test.mts`, no prose), or (b) keep it and add one sentence to
5.5.11 Step 2 saying the default is a 400-class label (about +20 words, 5.5.11 would pass its
ceiling with F-10: take (a)).

**F-12. Two plan terms have no glossary row and four rows are out of order.** `AppExceptionFilter`
(plan term of 5.5.11) and `stub token (Bearer, Nest use)` (plan term of 5.5.4) are not in
`course/glossary.md` (`grep` finds the words only inside other rows). Misplaced rows of this
chapter: `interceptor (Nest sense)` (glossary line 82, between `--max-old-space-size-percentage`
and `leaking field`), `public metadata` (line 107, before `Reflector`... in the `R` block),
`@SetMetadata(key, value)` (line 111, after `route-scoped body parser`) and `role metadata` (line
109, after `retry`). The site's `npm test` passes (no duplicate id). Fix (no prose): add the two
rows (each with the saved evidence: `5.5.11` and `5.5.4`) and move the four rows. **Not an author
decision.**

**F-13. Two key notes state more than the saved run shows.** (a) Note 1 (5.5.16:511-512): "Within a
kind, global ran before controller before method" is true of guards, interceptors and pipes and
false for filters, where the method filter answered before the global one (5.5.2's second run;
5.5.9's last row). Fix (+2): "Within guards, interceptors and pipes, ...". (b) Note 9 (5.5.16, "a guard
set in `main.ts` vanished (200)") rests on `binding.mts`'s row "guard set in main.ts (not run),
testing module -> 200" (5.5.10:122, :144), which is a module with **no guard at all**: the 200 is
what any unguarded module answers, so the row proves nothing about `main.ts` (the label even
says "not run"). The point is true by construction (a test does not run `main.ts`) and
`clinic.mts` shows it properly (the same module, 403 in the real app, 200 in the testing app,
5.5.13:116-117). Fix: drop the row from `binding.mts` and print the pair of `clinic` rows in
5.5.10, or change the key note to cite `clinic-output.txt` (cheaper, +0); and in 5.5.10:154-155
say "a testing module does not run `main.ts`, so a guard set there is absent" (+0).
**Not an author decision.**

**F-14. Step 9 (performance, security and testing) never mentions performance in sections
5.5.2 to 5.5.10, and no section says it was not measured.** `grep -n -i 'perform\|timed\|measured\|
overhead' 5.5.0[2-9]*.md 5.5.10*.md` finds only "cheap" in 5.5.8:185. The style guide (section 2)
says a step "may be short, but may not be skipped silently; if a step does not apply, say so in one
sentence" (5.4.2 did: "nothing here was timed"). The performance facts a senior interviewer expects
are in reach and already run: a global pipe or guard runs on every request (5.5.2, 5.5.8), an
interceptor's `tap` runs per request (5.5.7), `retry` multiplies work (5.5.7 shows 3 calls),
`timeout` frees the connection but not the work. Fix (+12 words in total, one sentence in 5.5.2 and
one in 5.5.7): "Global elements run on every request, so each one adds its cost to all of them; none
was timed here." and in 5.5.7 "`retry(2)` tripled the handler's work." Steps 7 and 5.5.13: each
core section's "common mistakes" is one or two sentences and the clinic carries five symptoms, as in
5.4; acceptable. **Not an author decision.**

**F-15. 5.5.7:186 "Several interceptors and `StreamableFile` are not run here" reads as a
contradiction.** The section runs `Logging` and `Envelope` together (5.5.7:88) and 5.5.10 runs
several under one token. Fix (0 words): "Interceptors on a `StreamableFile` are not run here
(Section 5.5.10 runs several providers under one token)". The same phrase is repeated in the key
("What we did not verify": "several interceptors on `StreamableFile`", correct as written).
**Not an author decision.**

**F-16. 5.5.9:13 and the cheat sheet say a global filter "applies to every route", but the runs
show it answers the router's own 404 and the body parser's errors, which are not routes.**
Location: 5.5.9:13 and :142-143 (`/nowhere` reached the filter as `HTTP_404`: the section says so),
5.5.2:165 ("Global means every route, not every request: `guard:global` never saw `/nowhere`": true
of guards and interceptors, but a global filter did answer `/nowhere` in the same listing). Fix (+6 words, template 5.5.9): "A **global
filter** applies to every failure, including the router's 404 (`APP_FILTER`, Section 5.5.10)", and one
clause in 5.5.2:165 ("...; a global filter did answer it"). **Not an author decision.**

**F-17. Nothing protects the headline claim "29 registered, 0 skipped", and the Lab B survivor
that says so is left as is.** The Lab B survivor `order-api.suite.mts:300 features.auth => false`
passes with 24 tests instead of 29 (saved report and my re-run: `survived (other tests)`); the
section's "Limits" (5.5.12:927-928, "No test counts the registered cases") says so. A future edit of
the suite can silently drop the five auth cases or re-add a skip. Fix, **needs author decision**:
add one test in `contract.test.mts` that asserts the number of registered cases (for example,
`describeOrderApi` returns the count, or `contract.test.mts` compares it with 29) (recommended: a
5-line test; the mutant then dies and the survivor table is 10), or keep the survivor and the
sentence (no change). 

**F-18. D183: 5.4.2 says "Route order is declaration order" with no qualifier, and Nest 12.8.0 has
two switches that change it.** 5.4.2:12-13 ("**Route order** is declaration order: Express,
underneath, takes the first match"), the glossary row `route order (Nest sense)` (glossary line
729) and the key's "the first matching route wins" (5.4.16:478). Verified: the typings say
`routeResolutionStrategy` "Defaults to `'declaration'`" and `routeConflictPolicy` "Each kind
defaults to `'off'`" (`nest-application-options.interface.d.ts:41-50`), and 5.5.2's saved run
(`route-options-output.txt`, equal on re-run): default `/t/export -> 200 ref`, `specificity`
`-> 200 export`, `shadow: 'error'` fails the boot ("Conflicting HTTP routes detected:"). So the
5.4.2 claim is **true by default** and has no wrong example, but it is a version-sensitive fact
(CLAUDE.md: flag version-sensitive facts with a `::: version` callout) and the book's own opening
story of 5.4.2 ("the app booted without an error") is the situation `routeConflictPolicy` was made
for. **Needs author decision (D183)**. Recommended: **add one sentence to the existing `::: version`
box of 5.4.2** (5.4.2:191-194), in its template `examples/5.4/templates/5.4.02-controllers-routes.md`:
"Declaration order is the default: 12.8.0 also has `routeResolutionStrategy` and
`routeConflictPolicy`, off by default (Section 5.5.2)." (19 words; 5.4.2 is 345 of 367, so it
lands at 364). It is a closed section, so the edit is a fix-pass edit like the 5.4 F-1 to F-9 fixes
of the previous chapter, not a rewrite; the glossary row and the key need no change. Alternative:
leave 5.4.2 as is and rely on 5.5.2's box (cost 0; the risk is a reader who sets
`routeResolutionStrategy` and finds 5.4.2 wrong, and the interview note "the first matching route
wins" is unqualified).

### Nit

**N-1. Eleven prose lines are over 90 columns** (they were pasted into a wrapped paragraph by a
fix, not re-wrapped): 5.5.4:4 (123), :231 (151), :232 (124); 5.5.6:93 (93), :94 (119); 5.5.7:165
(123); 5.5.9:143 (125), :380 (107); 5.5.10:156 (108); 5.5.13:127 (94), :134 (117). The style guide
only limits code; fix by re-wrapping in the templates (0 words).

**N-2. 5.5.7:41 `timed ${Date.now() - started >= 0}` always prints `true`.** The expression cannot
be false, so the printed "timed true" teaches nothing (the prose, :162, says "a flag, not a
duration"). Replace by `Number.isInteger(Date.now() - started)` or print nothing and say "a duration
would vary, so the run prints only its name". 0 words.

**N-3. 5.5.15 is 28% list lines** (nine numbered quiz items, 9 of 32 non-code lines). Inherent to a
quiz and equal to 5.4.15; no fix.

**N-4. 5.5.16:35 "`PipelineModule` (5.5.10)"** is defined in 5.5.11 (glossary row, section 5.5.11);
5.5.10 only declares its own sample. Change to "(5.5.11)".

**N-5. 5.5.16:44-46 the further-reading link `[RxJS](` + newline + `https://...)` is split across
lines**; it renders (the site test passes) but the pandoc PDF and a plain-text reader show a
broken link. Put the URL on the same line as the text. "Further reading" is two READMEs; the
only readable pages of the two projects were blocked, which the section says: acceptable, but the
list could name `rxjs.dev/guide/overview` and the Nest guide pages as plain URLs "recalled, verify".

**N-6. 5.5.14:4-5, :87-110: each exercise is one line** ("Guided: `ex-public`: fail closed with
`getAllAndOverride` (Sections 5.5.4, 5.5.5)"). What a passing solution must do lives only in the
starter file and its check (`check-public.mts`); the book gives no acceptance criteria and no
hint for the two guided tiers. Equal to 5.4.14 and within the 128-word budget; a reader who only
has the book cannot attempt them. Optional (+25 words, 5.5.14 is 128 of 140 so 12 free: one extra
clause on each guided exercise): "Guided: ... (six checks: the 401 code, the Bearer prefix, a
class mark, a method mark)".

**N-7. 5.5.10:122/:144 row label "guard set in main.ts (not run), testing module"** (see F-13(b)).

**N-8. The 5.5.12:927-928 and 5.5.11:1331-1338 closing sentences** are the only place the three
"Limits" are stated; they are fine but 5.5.16's "What we did not verify" omits two things the
chapter does not run: a global filter or interceptor in a testing module, and the `HEAD` and
`OPTIONS` rows (D194, D200 record both). Add them to the key's list (+10 words, the key has 53 free).

**N-9. The quiz's `quiz.mts` prints 200 lines of code for nine one-line answers** (5.5.15:38-237):
by the 5.4 model, accepted. If budget for 5.5.15 matters, items 2 to 4 could share one `Shut`
module run; no change needed.

## Needs author decision

1. **F-1 guard** (add a `check-blocks` rule for closed sections that print live `acme-orders` files
   at HEAD): recommended yes. The re-target itself is not a decision.
2. **F-2 (a) to (d)**: copy the differences script with the token, print the 11-row table and
   the correction in 5.5.12 (about +35 words; 5.5.12 at 417 of 421), or drop the table and only
   correct the claim: recommended the first.
3. **F-3 optional**: make the lab guard refuse a route with neither `@Roles` nor `@Public()`:
   recommended no (wording fix only).
4. **F-11**: map uncoded 401, 403, 405, 5xx by class (recommended, no prose) or document the
   400-class default.
5. **F-17**: a test that counts registered suite cases (recommended) or keep the survivor.
6. **F-18 (D183)**: one sentence in 5.4.2's `::: version` box (recommended, 19 words, 5.4.2 at
   364 of 367) or leave 5.4.2 unchanged and rely on 5.5.2's box.

## Fix order for the fix pass

F-1 (re-target, rebuild 5.4.12, all `check-blocks`), F-2, F-3, F-18 (if accepted), then the minors
in section order, then the nits; after the template edits run `node examples/5.5/build-section.mjs`,
`node examples/5.5/build-key.mjs`, `--check` on both, `check-blocks` of 5.1 to 5.5, `node
scripts/check-book.mjs`, `node scripts/check-refs.mjs`, `cd site && npm test`; only F-2 and F-11
and F-17 change code or a saved output (re-save twice and compare), the rest are template text.

## Resolutions

Fix pass 2026-12-30 on `claude/part-05` (Node.js 26.14.0). All 27 findings are fixed (3
major, 15 minor, 9 nit), none declined. The author's standing delegation took the
reviewer's recommended option on every "Needs author decision" item (D205 to D211).
Every changed example was run twice and re-saved; generated sections were edited only in
their templates.

- **F-1** fixed. `examples/5.5/chapter-state/before-lab-b-nest-host.mts.txt` (Lab A's
  file, `git show 4f306e4`); `examples/5.4/templates/5.4.12-lab-export-contract.md` prints
  it and 5.4.12 is rebuilt (no prose change in 5.4.12). 5.5.12 Step 1 says once that the
  host of Section 5.4.12 set `useBodyParser` globally and Lab B drops it. Guard (decision
  taken): all five `check-blocks.mjs` (5.1 to 5.5) have `closedAt`, the last commit of the
  chapter (`cea71b8`, `6b9712a`, `26849b0`, `c9231b8`; `null` for 5.5 while it is open):
  a printed `acme-orders/` file in a closed chapter must equal the file at that commit (or
  a chapter-state copy). Proof: with the old 5.4.12 text put back the 5.4 checker prints
  "5.4.12-lab-export-contract.md:373: prints acme-orders/api-nest/src/nest-host.mts as it
  is now, not as it was at c9231b8" (1 problem); with the fix 0 problems in all five.
- **F-2** fixed (option (a) to (d)). `examples/5.5/lab-b-differences.mts` (Bearer token on
  the Nest side), two saved runs (`lab-b-differences-output.txt`, `-run1`, equal);
  5.5.12 Step 4 prints the 11-row table and says: three rows differ (`HEAD /health`,
  `GET /orders`, `DELETE /orders`), and that 5.4.12 expected the first and third to close.
  The header of `examples/5.4/lab-b-differences.mts` says it reproduces only at the Lab A
  tree. `examples/tsconfig.nest.json` excludes the new file like its 5.3 and 5.4 twins.
- **F-3** fixed, wording only (no guard code): 5.5.5, key note 5 ("allows every known
  token; the global guard refuses only a stranger"), 5.5.4 ("a missing **login** refuses"),
  key note 4 and the glossary row `fail closed`.
- **F-4** fixed: the box of 5.5.2 says the typings' two options are off by default so
  Section 5.4.2's rule holds, and cites `plan-probes/01-order-output.txt` for
  `APP_INTERCEPTOR` and `APP_PIPE`; no erratum language.
- **F-5** fixed with a run, not a hedge: `middleware.mts` ends with two lines that boot
  `forRoutes("*")` and `forRoutes("{*splat}")` under a `ConsoleLogger` subclass that counts
  `warn` (checked once: a direct `Logger.warn` counted 1): both `ran`, `0 warnings`. Saved
  twice, equal.
- **F-6** fixed (box of 5.5.4). **F-7** fixed ("a boolean, a promise or an Observable of
  one (Section 5.5.6)"). **F-8** fixed (5.5.7 says a guard's refusal never reaches an
  interceptor; key note 7 and quiz question 7 cite 5.5.2 and 5.5.7).
- **F-9** fixed: `@Res()` (5.5.7) and `StreamableFile` (5.5.9) cite Section 5.4.5;
  `handleError` and `toKnownError` of Section 5.2.2 (a cut of `mapError`); prerequisites of
  5.5.1 gain 5.3.5 and 5.4.5.
- **F-10** fixed (5.5.11 Step 4: Lab A's state, `test:nest` is 100 after Lab B, the
  `git archive 4f306e4` command). **F-11** fixed, see the deviation below. **F-12** fixed:
  rows `AppExceptionFilter` and `stub token (Bearer, Nest use)` added; `fail closed` and
  `global filter` reworded; the two rows that really were out of order (`interceptor (Nest
  sense)`, `public metadata`) moved. `role metadata` and `@SetMetadata(key, value)` were
  already in order ("ro" and "se" follow "re"); nothing to move.
- **F-13** fixed: key note 1 ("Within guards, interceptors and pipes"); the
  `main.ts` row (it was an unguarded module) is removed from `binding.mts` (re-saved
  twice), 5.5.10 says a testing module does not run `main.ts` and cites the clinic's 403
  and 200, and key note 9 cites `clinic-output.txt`.
- **F-14** fixed (5.5.2 and 5.5.7: "none was timed here", "`retry(2)` tripled the handler's
  work"). **F-15** fixed (box of 5.5.7). **F-16** fixed (5.5.9 definition, 5.5.2 "the
  global filter answered it").
- **F-17** fixed: `contract.test.mts` counts the suite's starts (one app per case) and its
  last test asserts 29. The mutant `features.auth => false` is now killed by the Nest
  tests; the survivor row is removed from `lab-b-mutant-reasons.tsv`; 5.5.12 no longer says
  "No test counts the registered cases".
- **F-18** fixed (D183 option): one sentence of 16 words in the version box of 5.4.2 (361
  of 367); no erratum.
- **N-1** fixed (every prose line re-wrapped to 90 columns in the templates). **N-2**
  fixed: `interceptors.mts` no longer prints the always-true `timed true`; the prose says a
  duration would vary. **N-3**, **N-9**: no change, as the reviewer said. **N-4** fixed
  (`PipelineModule` is 5.5.11). **N-5** fixed (the link on one line; `rxjs.dev/guide/overview`
  named as recalled). **N-6** fixed for the two-line budget: `ex-public` says what its six
  checks are (5.5.14 is 140 of 140); `ex-order` unchanged. **N-7** fixed with F-13.
  **N-8** fixed (the key lists a global filter or interceptor in a testing module and
  the `HEAD` and `OPTIONS` rows).

**Deviation on F-11.** The finding says "the lab's `toKnownNestError`". Lab A's commit
`4f306e4` is the state that 5.5.11 prints and that its saved outputs (90 tests, 133
mutants) describe, and the reader is told to rebuild it with `git archive 4f306e4`.
Changing the file in Lab A would have made those outputs unreproducible, so the class
mapping is **Lab B's** change: `known-error.mts` has `defaultCode(status)` (401
`UNAUTHENTICATED`, 403 `FORBIDDEN`, 404 `NOT_FOUND`, 405 `METHOD_NOT_ALLOWED`, 5xx
`INTERNAL`, else `BAD_REQUEST`); `app-exception-filter.test.mts` gains two tests (a bare
401 and 403; a bare 405, 499, 500 and 503); 5.5.11 prints Lab A's two files from
`chapter-state/before-lab-b-known-error.mts.txt` and
`before-lab-b-app-exception-filter.test.mts.txt`; 5.5.12 says it in one sentence and its
`git diff -U0` block lists both files (nine, not seven). README: 100 tests.

**Numbers after the fix pass.** `test:nest` 100 tests, 100 pass, 0 skipped (was 97; +2
filter tests, +1 count test); `npm test` 669 then 100; `contract.test.mts` 30. Lab B again:
tests twice, scratch twice, demo twice, ten idle and ten loaded runs (100 each), the
"seven of the 13 fail against Lab A's sources" block (30 tests, 23 pass, 7 fail, the
`known-error.mts` of Lab A restored in that scratch copy). Mutants, run one at a time,
twice, verdicts equal: 150 generated (125 + 25 for `defaultCode` and two hand-written
call-site mutants), 18 skipped, 132 run: 116 killed by own tests, 2 by another file, 4
hung (exit 124), **10 survived** (was 11), each with its reason; the 499 and 500 cases
were added to the test after a first run left three survivors at the 500 boundary.
Survivor and hang probes twice, equal. Lab A's saved outputs are untouched.

**Words.** Chapter prose 6,170 (cap 7,000; limit after the fix pass 6,950); key 1,430
(hard stop 1,450). 5.5.11 is 425 of 432, 5.5.12 is 418 of 421, 5.5.14 140 of 140, 5.5.4 358,
5.5.2 381; every section is under its ceiling.

**Gates.** `check-book` (726 files), `check-refs` (4,483 references, 0 broken),
`typecheck:examples`, `build-section --check` and `build-key --check` for 5.1 to 5.5, all
five `check-blocks` (0 problems), `acme-orders` `npm run typecheck` (0) and `npm test`,
`server/test` 287, `api-express/test` 76, the site's `npm test` 14. A failed first compile
of `middleware.mts` left emitted `.mjs` files in `acme-orders`; they were removed (untracked,
mine) before the final Lab B runs, and `examples/dist` is removed. No stray process, no
`.heapsnapshot`.
