# Review — Chapter 5.7 Data Access in NestJS: Repositories, Adapters, Unit of Work

Reviewed 2026-12-31 on branch `claude/part-05` (HEAD c3fbbae, "Section 5.7.16"), Node.js
26.14.0 (`source /opt/nvm/nvm.sh && nvm use 26`; `node -v` printed `v26.14.0`; the shell's
default was v22.23.5), `@nestjs/*` 12.8.0, `rxjs` 7.8.2, `zod` 4.6.7 and `node:sqlite`
(SQLite 3.54.1, built in) from the repository's own `node_modules`, Linux, root. The
reviewer edited no book, example, acme-orders or course file; the only file written in the
repository is this one (`git status --short` was empty before and after every probe). All
scratch work lives in the session scratchpad (`.../scratchpad/r57`: fresh run outputs in
`runs/`, a `git archive` of `16fc600` (the Lab A commit) in `laba/` for the Lab A mutant
re-run, scratch copies `r1` to `r4` for the "old tests" and one-line-mutation claims, and
small probes in `p/`). Everything that binds a port ran one thing at a time (port 0, the
chapter's own demos on 3745 to 3747, my two probes on 3748 and 3749); the three mutant
probes ran serially, alone, and nothing else ran beside them; nothing was started with
`pkill` (my eight CPU burners were `timeout`-bounded and stopped by pid). Ports 3745 to 3750
answered `000` and no `node` process of mine was left after the last run. Four
`/tmp/order-api-*` folders were already there and were not touched.

Verdict: **ready after fixes** (no blocker, three major, fourteen minor, seven nit). The
evidence base is strong: **every printed output re-ran equal to its saved file and the
book** (21 examples and probes, twice where saved), `npm test` is **669 then 187, none
failed, none skipped**, 20 further runs of the 187 (10 idle, 10 under eight burners) all
passed, **all three mutation probes re-ran byte-identical to the saved detail files** (Lab A
156 run / 7 survived, Lab B 144 / 1 hung / 16, exercises 189 / 163 killed / 26 survived),
every starter fails and every solution passes, and every gate is green. What is open:
**F-1, the running example type `SupplierOrder`, the factory `makeOrder` and the stub
`tenantOf` come from `examples/5.7/order-cut.mts`, which no section prints or mentions, so
the examples of 5.7.2 to 5.7.9, the clinic and the quiz cannot be rebuilt from the book;
F-2, a ref named `batch` is accepted by `POST /orders` and its `Location` header then
leads to a 405 (the chapter's route order, D300 knew it, the book never says so, no test
holds it); F-3, a batch with a repeated ref answers `{"stored":2}` and stores one order.**
The minors are an undocumented driver property taught as the error contract (F-4), a lab
design whose headline interceptor is inert on its only route (F-5), claims that run past a
run (F-6, F-7, F-12, F-13), undefined terms (F-8, F-9, F-11), carry-overs not paid (F-14) and
thin steps (F-15). Nothing blocks Chapter 5.8, but F-1 to F-3 must be settled before the
chapter is marked complete.

Counts: blocker 0, major 3, minor 14, nit 7 (24 findings).

Word budget (state for the fix pass): `node scripts/word-count.mjs --sections` gives
**5,922** prose words for Chapter 5.7 (rule: at or below 6,300 before review: met; cap
7,000; at or below 6,950 after the fix pass): **1,078 free** under the cap, **1,028** under
the post-fix limit. Applying every text fix below adds about 300 words (F-1 +25, F-2 +30,
F-3 +15, F-5 +25, F-6 +25, F-7 +15, F-8 +30, F-11 +20, F-13 +20, F-14 +45, F-15 +40,
F-16 +10, others about 0), ending near 6,220. Section words / ceiling (plan table): 5.7.1
190 / 205, 5.7.2 352 / 400 (about 377 with F-1), 5.7.3 340 / 389, 5.7.4 300 / 346 (about 350
with F-15, F-16: **raise the ceiling or cut a sentence**), 5.7.5 378 / 421, 5.7.6 354 / 410
(about 374 with F-14), 5.7.7 302 / 346, **5.7.8 388 / 432 (F-6, F-14, F-12 would bring it to
about 440: 8 over; cut "A `run` inside a unit joins it..." which the paragraph states twice,
or raise the ceiling)**, 5.7.9 304 / 346 (about 334 with F-4, F-7), 5.7.10 317 / 367 (about
347 with F-8), 5.7.11 314 / 421, **5.7.12 370 / 400 (F-2 and F-5 would bring it to about
425: raise the ceiling to 430; the section is half the prose of its lab)**, 5.7.13 213 / 248,
5.7.14 129 / 140, 5.7.15 240 / 270. **5.7.16 is 1,431 of its 1,450 hard stop (19 free)**: the
key fixes (F-9, F-10) are rewrites of equal length (cut "In an interview I say what each
owns." in note 1, 9 words, to pay for the DAO sentence). 5.7.1 to 5.7.16 are generated
files: every text fix is made in `examples/5.7/templates/` or `examples/5.7/key-template.md`
and `build-section.mjs` / `build-key.mjs` re-run (`--check`); a printed example is fixed in
its own file, never in the book. Line numbers below are of the generated book files unless a
template, a source or another file is named.

## Checks run and results

1. **Gates.** `node scripts/check-book.mjs`: "758 files checked, no problems".
   `node scripts/check-refs.mjs`: "4643 reference(s), 0 broken, 159 forward" (the two 5.7
   forward notes, 5.7.8:363 and 5.7.10:10, are Chapters 6.6 and 6.9, both in the outline).
   `npm run typecheck:examples`: three tsconfigs "ok". `cd acme-orders && npm run
   typecheck`: exit 0 (six projects). `node examples/5.7/build-section.mjs --check` and
   `build-key.mjs --check`: "equal" for all 15 sections and the key. `node
   examples/5.7/check-blocks.mjs`: "16 sections, 62 code blocks, 52 text blocks, 1499 text
   lines; 0 problems"; `examples/5.1` to `5.6/check-blocks.mjs`: "0 problems" each, 5.6's
   `closedAt` is `cbe29a5` (D283), so 5.7's rewrite of `orders.service.mts` and deletion of
   `tenant-orders.mts` leave the 5.6 sections' printed files untouched. `cd site && npm
   test`: 14 pass, 0 fail. `acme-orders`: `npm test` **669 pass / 0 fail / 0 skipped** then
   **187 pass / 0 fail / 0 skipped** (`done 0`); `npm run typecheck` 0; the book's 5.7.11
   and 5.7.12 counts (166 after Lab A, 187 after Lab B) are the run's. The tree was clean
   after every step.
2. **Re-runs under Node 26.14.0, each twice, diffed against the saved `-output.txt` (header
   line included).** Equal, both runs: `port-feature`, `data-module-run`, `token-mixup`,
   `file-adapter-run`, `sqlite-adapter-run`, `sqlite-hazards`, `row-mapper-run`,
   `unit-of-work-run`, `unit-of-work-nest`, `interleave-run`, `driver-errors-run`, `quiz`,
   `contract-traps`, `contract-run.test` (27 tests, durations cut as the probe cuts them),
   `candidates.test` (five `VARIANT`s: 7/2, 9/0, 2/7, 10/0, 9/1 pass/fail), `clinic` (my
   run lacks the two `tsc` lines the probe appends; those lines equal
   `sync-interface-output.txt`), the two `tsc` compile errors (`sync-interface`,
   `unknown-adapter`: equal to the saved text), `probe-sqlite-names.sh` (re-fetched the
   v26.14.0 pages: equal) and `probe-orm-versions.sh` (re-queried the registry: equal).
   `lab-a-demo.sh` and `lab-b-demo.sh` (3745 to 3747, on the **live HEAD tree**) equal their
   saved outputs, both runs, ports `000` after. `exercises/run-all.sh`: the whole 155-line
   saved file equal, both runs (six FAIL starters, six PASS solutions, `children left alive:
   0`). `probe-reading.sh` was not re-run (its seven URLs are statuses of 2026-12-31 04:43;
   the two Node pages I re-fetched answered 200).
3. **Lab claims.** (a) "The old test files against the new sources" **reproduces for both
   labs**: Lab A (79304bd's `api-nest/test` against 16fc600's sources, `tsc --noCheck`
   build) printed `tests 115, pass 98, fail 17` with the same 15 failing names and two files
   that fail to load, as 5.7.11:652-672 prints; Lab B (16fc600's tests against HEAD sources)
   printed `tests 166, pass 165, fail 1` ("the build kept the constructor metadata"), as
   5.7.12:651-655. (b) The two one-line mutations reproduce: Lab A's dropped colon (`sed`
   leaves 0 separators, `tsc` exit 0, build exit 0, `tests 27, pass 26, fail 1`, the
   "a tenant id that starts with another's" case); Lab B's `Timeout` before `Transaction`
   (`tsc` 0, build 0, `tests 187, pass 185, fail 2`, the six-elements order test and the
   late-write test). (c) The 10 repeated runs: 10 of 10 at 187 idle and 10 of 10 under eight
   `for(;;)` burners on 4 CPUs. (d) The "two identical runs" of both labs are the saved
   `-run1` twins, equal to the main files.
4. **Mutation claims, re-run.** **Lab A**, on a `git archive` of the Lab A commit
   (`bash examples/5.7/probe-lab-a-mutants.sh <detail>`, about 14 minutes): "scratch
   baseline: pass 166 fail 0", "generated 181: skipped 25 (23 does not parse, 2 type
   position)", "run 156: killed by the module's own test file 149, killed only by another
   test file 0, hung 0, survived 7"; my detail file is **byte-identical** to
   `examples/5.7/lab-a-mutants-detail.txt` (181 verdicts) and the report equals the saved
   output up to the closing integrity lines (those lines call `git` in the scratch copy,
   which is not a repository). **Lab B**, on the live tree (about 30 minutes): baseline
   pass 187; "generated 174: skipped 30", "run 144: killed 127, hung 1, survived 16"; detail
   and output **byte-identical** to the saved files. **Exercises** (about 25 minutes):
   "listed 229: skipped 40", "run 189 (91 generated, 98 hand-written): killed by a check
   154, by the type check only 9, hung 0, survived 26", per-exercise counts 43/47, 18/19,
   23/23, 35/50, 29/32, 15/18; detail and output byte-identical. Arithmetic of the
   printed blocks: Lab A 181 = 116 + 65 and 25 + 156 = 181; 149 + 7 = 156; by-file counts
   sum to 156 (4+13+18+20+6+16+1+37+25+16) and survivors 7 (0+2+0+1+0+0+0+3+1+0); the 7
   survivor groups are 1+1+2+1+1+1. Lab B: 174 = 119 + 55; 30 + 144; 127 + 1 + 16 = 144;
   by-file sums 144, survivors 16 (2+2+4+6+2); groups 10+1+1+1+1+1+1. Exercises: 229 - 40 =
   189; 154 + 9 = 163; 43+18+23+35+29+15 = 163 and 47+19+23+50+32+18 = 189; the 16 survivor
   groups sum to 26 (2+1+1+1+2+2+2+4+1+2+1+1+2+1+1+2). "The first draft left 23 / 29 / 47 alive" are the saved first-draft files
   (not re-run; the final trees' runs are). The survivor reasons of Lab A and Lab B were
   checked against the probe output printed with them (5.7.11:1712-1766, 5.7.12:1415-1493)
   and against my reading of the code: the three equivalences (first position 2, cursor
   check `1 => 2`, `isOpen => true`) and the ten field declarations are as stated; the one
   that is **not** as harmless as stated is the `@Transactional()` survivor (F-5).
5. **Claims against runs, sources and pages.** (a) `injector.js` line 107 of Nest 12.8.0 is
   `throw new CircularDependencyException(`"${wrapper.name}"`)`: 5.7.3:349 is true.
   (b) The Node v26.14.0 `sqlite.md` I re-fetched documents `timeout`, `isOpen`,
   `isTransaction` and `iterate()` but contains **no** `errcode`, `errstr`,
   `ERR_SQLITE_ERROR` or result-code table (its only "result codes" heading is the
   authorizer's): F-4. (c) `POST /orders/batch` probes (compiled tree, memory adapter, port
   3748/3749, my scratch programs `p/batchref.mjs` and `p/dups.mjs`): ref `batch` and ref
   `export` are both accepted by `POST /orders` (201, `Location: /orders/batch`); then `GET
   /orders/batch` is `405 METHOD_NOT_ALLOWED` and `GET /orders/export` is the staff export
   (F-2); a batch of `[D-1 q1, D-1 q5]` answers `201 {"stored":2}`, the list holds one
   `D-1` with quantity 5 and the log row says `count: 2` (F-3); 101 orders are 400 and 100
   orders are 201 `{"stored":100}` (as stated). (d) `GET /orders/batch` 405 in the demos is
   the route order of `orders.controller.mts` (`@All("batch")` before `:ref`). (e) The Lab
   demos show a 65-character ref accepted by the file and memory adapters and refused by SQL
   (201, 201, 400): stated at 5.7.12:1226-1227, not at 5.7.11 (F-13).
6. **Exercises.** Every starter fails and every solution passes (`run-all.sh`, twice);
   `examples/5.7/exercises/repeat.sh` was not re-run (the saved 10 of 10 idle and under load
   is D308's; the compiled solution checks passed in both `run-all.sh` runs of this review).
   Strictness: no `any`, `@ts-ignore`, `@ts-expect-error` or `eslint-disable` in
   `examples/5.7`, `solutions`, `exercises`, `acme-orders/api-nest/src/{data,orders}` or the
   new test files; `acme-orders/tsconfig.json` has `erasableSyntaxOnly`.
7. **Quiz and key.** The nine quiz lines of 5.7.16:61-69 equal `quiz.mts`'s output (two
   runs). Each answer (5.7.16:72-88) follows from its line: 1 `null`, 2 `AssertionError`, 3
   `0`, 4 `false`, 5 `EUR`, 6 `1 2 4` (A, B, update A, C: the update used number 3), 7 `19`
   (2067 = 0x813), 8 `UnitEndedError`, 9 `0 stored, 0 logged`. The six solution blocks and
   their `check-*.mjs` runs are the saved files (checked by `check-blocks`, and the
   `run-all.sh` re-run). The ten interview notes quote only saved outputs; two of them
   over-reach or point at the wrong thing (F-9, F-10).
8. **Word counts** as above (5,922 / 7,000; key 1,431 / 1,450); every section is within its
   plan ceiling today. Lists and tables: no section over 25% of its non-code lines except
   5.7.15 at 31% (its nine numbered quiz items, which the anatomy requires: not a finding).
9. **Chapter-state and decisions.** The 20 `examples/5.7/chapter-state` files equal `git
   show` of their path at the commit before their lab (16 at 79304bd, four at 16fc600), as
   5.7.11:17 ("the sixteen files") and 5.7.12:17 ("Four files") say. `course/decisions.md`
   has D263 to D310 with no gap; `course/progress.md` says "Next: Chapter 5.7 review" and
   the chapter row "drafted"; the glossary has rows for the 5.7 terms (gaps in F-11);
   `course/versions.md` rows for `node:sqlite` and "Named, not installed" match the
   `::: version` boxes and the registry probe. D300's text records the route-order
   consequence that the book omits (F-2).
10. **Processes and files.** After the last probe: ports 3745 to 3750 `000`, no `node` of
    mine alive, no `examples/dist` (removed by the scripts), `acme-orders/api-nest/dist/`
    (git-ignored) rebuilt by my `npm test` and scratch builds, `git status --short` empty.

## Findings

### Blocker

None.

### Major

**F-1. The running example's type, factory and stub tenant live in a file the book never
shows or names, so nine sections of examples cannot be rebuilt from the text.** Location:
`import ... from "./order-cut.mts"` at 5.7.2:22-23 and :53, 5.7.3:21, 5.7.6:18 and :70,
5.7.8:24, 5.7.13:18, 5.7.15:44-45 and the examples they print (`SupplierOrder`,
`makeOrder`, `tenantOf`); `grep -n order-cut book/05-express-nestjs/5.7.*.md` finds only
`import` lines, no prose and no code block of the file. The file
(`examples/5.7/order-cut.mts`, 17 lines) holds the `SupplierOrder` interface, `tenantOf =
() => "acme"` (a stub tenant) and `makeOrder(ref)` (one line of quantity 2 at `"9.50"`).
Why it matters: CLAUDE.md ("Code is complete, runnable"; "readers can learn from with no
other resource") and every earlier chapter that cuts a type down prints the cut (5.2.2:163,
5.2.5:35, 5.2.6:159 each print a "CUT COPY"). Here the reader meets `makeOrder("PO-2")`
printing `19.00 EUR` (5.7.2:141) with no way to see why (2 x 9.50), and `tenantOf()` as the
"tenant read on every call" (5.7.2:188) without learning that it is a constant. D285 says the
file exists; no section says so. Fix: print `order-cut.mts` in 5.7.2 as its first block (it
is 17 lines, one `// file:` block; template `examples/5.7/templates/5.7.02-repository-port.md`)
with two sentences: it is a cut copy of the real Zod-typed `SupplierOrder` (Section 1.12.8),
`tenantOf` is a fixed stub and `makeOrder` a three-line factory; later sections then
cross-reference "(Section 5.7.2)" in their first comment instead of silence. About +25
prose words in 5.7.2 (code is free of the cap).

**F-2. A ref named `batch` is accepted and then cannot be read: `POST /orders` answers 201
with `Location: /orders/batch`, and `GET /orders/batch` is a 405. The book prints the 405
and never says what it costs; nothing tests it.** Location: 5.7.12:424-436 (the route order:
`@Post("batch")` and `@All("batch")` before `@Get(":ref")`, the comment at :448 explains
only `export`), the demo rows at 5.7.12:1238, :1247, :1256 (`GET /orders/batch 405`), the
goal at 5.7.12:6-9, the cheat sheet and the glossary row for `POST /orders/batch`
(course/glossary.md:733). D300 states it ("a ref named `batch` cannot be read by `GET
/orders/batch` (not tested apart from the 405 test)") but the decision never reached the
book. Evidence (my probe `p/batchref.mjs`, compiled tree, memory adapter): `POST /orders`
with `ref: "batch"` 201, `Location: /orders/batch`; `GET /orders/batch` 405
`METHOD_NOT_ALLOWED`; the same order is in `GET /orders`'s list. `ref: "export"` (the
pre-existing 5.4 case) also posts 201, and `GET /orders/export` answers with the staff
export, not the order. So the chapter's one new route turns a valid ref into an
unreachable order and a `Location` header that lies, and the "fixed route before a param
route" rule of 5.4.2 now has a second casualty. The same set of tests that kills 144
mutants has no case for it. Fix (needs decision D-1 below): at least one sentence in Step 4
of 5.7.12 after the demo ("A ref named `batch` or `export` is shadowed by the fixed route:
`POST /orders` stores it and `GET /orders/<ref>` cannot reach it; the schema should refuse
both names, Chapter 5.4's route-order rule") and one test in `orders-batch.test.mts`
that pins the behaviour either way (a 400 on the reserved refs, or the 405 on the read).
About +30 prose words.

**F-3. `POST /orders/batch` answers `{"stored":N}` with the length of the request, not the
number of orders stored; a repeated ref gives a false count and a false log row.**
Location: `acme-orders/api-nest/src/orders/orders.controller.mts:50` (printed at
5.7.12:429-430: `return { stored: body.orders.length };`), `transaction.mts:22` (`writes` is a
`Map` by ref: "a second put of the same ref inside one unit replaces the first", which
5.7.8:35 also says), `orders.service.mts:47` (`logger.info("orders placed", { count:
orders.length })`), and the claims at 5.7.12:6-7 ("stores up to 100 orders or none") and the
glossary row "answers 201 `{ stored: n }`". Evidence (my probe `p/dups.mjs`, memory
adapter): `POST /orders/batch` with `[D-1 quantity 1, D-1 quantity 5]` answers `201
{"stored":2}`; `GET /orders` then lists exactly one `D-1` with quantity 5; the logged
`orders placed` row has `count: 2`. The test that exists for the count ("a batch stores
every order and says how many", three adapters) uses distinct refs, and the mutant "batch
answers the request count" is killed because the test expects 3 for 3. A client that
retries on `stored !== sent` would loop on a correct batch. Fix (decision D-2): either
refuse a repeated ref in `batchBody` (a 400 `INVALID_ORDER` with the key, like the bounds
test) or count what the unit holds (`new Set(refs).size`, passed from `placeMany`, and the
same number in the log); add a duplicate-ref case to `orders-batch.test.mts`; one sentence
in 5.7.12 Step 2 ("a ref twice in one batch is one order"). About +15 words.

### Minor

**F-4. The error contract of 5.7.9 rests on `errcode`, a property that the Node page the
chapter cites does not document, and the version box sends the reader to that page to
verify it.** Location: 5.7.9:10-13 (`errcode & 0xff` is 19 for a constraint), 5.7.9:165-168
(box: "verify at the `node:sqlite` page of nodejs.org/api/sqlite.html"), 5.7.5:202 and :261
(`ERR_SQLITE_ERROR 275`, `1299 NOT NULL constraint failed: orders.currency`), the lab's
`sqlite-errors.mts:12-15`. Evidence: the v26.14.0 `sqlite.md` I fetched (the page
`probe-sqlite-names.sh` fetches) has no `errcode`, `errstr` or `ERR_SQLITE_ERROR`, and its
only "result codes" heading is the authorizer's; the meaning of 19 (`SQLITE_CONSTRAINT`)
and of the extended codes 275, 1299, 2067 (low byte 19) is SQLite's own table, which the
chapter lists elsewhere as blocked and "recalled" (5.7.16:41-44, `sqlite.org/rescode.html`).
The run proves the values on this Node; it does not show the property is supported. Fix:
rewrite the box: "`errcode` and `errstr` are properties this chapter read from the thrown
error; the v26.14.0 page does not list them (read 2026-12-31); the meaning of the numbers
is SQLite's result-code table, recalled, verify at sqlite.org/rescode.html"; keep
"engine's numbers". About +25 words (5.7.9 has room, see the budget).

**F-5. The lab's headline `@Transactional()` interceptor does nothing on its only route,
and 5.7.12 tells the interceptor story in the goal and the redundancy only as a survivor
reason.** Location: 5.7.12:6-8 ("a unit of work keeps the writes; an interceptor opens it
and one `putAll` stores them"), :166-169 (Step 2), :424-436 (`createBatch` marked
`@Transactional()` and calling `placeMany`), :1269-1270 and :1397-1403 (the survivor "batch
route not transactional": "`placeMany` opens its own unit ... only the mark differs").
`TransactionManager.run` (`transaction.mts:93-105`) joins an open unit, so the interceptor's
unit and `placeMany`'s are one when the mark is present, and `placeMany`'s own when it is
absent: the route behaves identically, and the only thing that fails the mutant is the
unused-import error TS6133 (the probe prints `true` against `undefined` for the mark
alone). The interceptor is exercised by `transactional.test.mts` on a probe controller, so
the unit of the chapter is tested, but the lab never shows the interceptor opening a unit
the service would not have opened. A reader will believe the route's atomicity comes from
the mark. Fix (decision D-3): keep `placeMany`'s `run` and say so in Step 2 ("`placeMany`
opens a unit itself, so the mark on the route is the HTTP-edge form of the same thing; the
single-write route of 5.7.8 is where the mark matters"), or make the interceptor the only
opener by calling `repository.put` in a loop without `run` and let a test with the mark
removed fail. About +25 prose words.

**F-6. "A read inside a unit sees the unit's own writes" is true of `get` only; `list` and
`exportLines` read committed data, and 5.7.8 never says so (plan fact 5 promised it).**
Location: 5.7.8:47-48 (comment in `createUnitRepository`: "A read inside a unit sees the
unit's own writes first"), the glossary rows for `current unit` ("a read inside it sees the
unit's own writes first") against the row for `UnitRepository` ("`list` and the export read
committed data"), `transaction.mts:65` (`list`: "committed orders only"), and 5.7.8:171
("the handler read its own write"). Evidence: the printed `createUnitRepository` forwards
`list` and `exportLines` unchanged (`...adapter`); the run reads `get` only. A handler that
puts an order and then lists will not see it. Plan fact 5 (chapter-5.7.md) said "Honest
limit stated in 5.7.8: reads inside a unit see the unit's own writes, other readers see
committed data only, and a unit does not protect read-then-write races (6.6)"; the book
states the third part (5.7.8:362-363) and not the first two. Fix: "`get` sees the unit's
own writes; `list` and the export see committed data, as another request does" in 5.7.8,
and change the comment and the glossary row of `current unit`. About +25 words.

**F-7. 5.7.9's `mapDriverErrors` does not map `exportLines`, while the section's rule is
"no driver text reaches the filter"; the lab maps it, and the book never says the two
differ.** Location: 5.7.9:42-51 (`exportLines: inner.exportLines`), :8-9 (the definition),
against `sqlite-adapter.mts:84-97` (the lab wraps the generator's `iterate` in a `try`
and rethrows `toDataError`). A stream that fails mid-way (a closed database) in the
section's decorator would surface a raw driver error to the consumer; the lab's survivor
list has the mutant "export error not translated", killed. Fix: one sentence in 5.7.9
("`exportLines` is not wrapped here: a stream fails later, inside the generator; Lab A
(Section 5.7.11) maps it there") or wrap it as a `Readable` that maps its error. About +15
words.

**F-8. 5.7.10 uses "ORM", "object-relational mapper" and "query builder" without a
definition, and says Prisma 7.10.1 "pairs with" `prisma` 7.10.1 on a registry read that
shows only equal version numbers.** Location: 5.7.10:7-8 ("a package that wires one
object-relational mapper into Nest's container"), :55-57 ("A query builder trims the SQL
strings. An ORM trims the most code and hides the most."), :59-62 (box: "`@prisma/client`
7.10.1 pairs with `prisma` 7.10.1, not 8.0.1"). Neither term has a glossary row or an
earlier section (`grep -ri object-relational book` finds only 5.7.10); Chapter 6.9 owns
them (Part plan row), so a one-line gloss and a cross-reference are enough. The "pairs"
claim: the probe prints `prisma` dist-tags (`prev` 7.10.1, `latest` 8.0.1), `@prisma/client`
latest 7.10.1 and an E404 for `@prisma/client@8.0.1`; it does not read a dependency or peer
range that ties the two, so "pairs" is an inference. Fix: "An **ORM** (object-relational
mapper) maps classes to tables and builds the queries; a **query builder** builds SQL from
method calls and returns rows (both Chapter 6.9)"; box: "`@prisma/client` 7.10.1 is the
latest `@prisma/client` and equals `prisma`'s `prev` tag; `@prisma/client@8.0.1` answers
E404 (peer ranges not read)". About +30 words, and two glossary rows.

**F-9. "DAO" is never defined, and note 1 of the key does not answer the question it
asks.** Location: 5.7.15:9 ("Repository, DAO or active record (5.7.2, 5.7.7)?"),
5.7.16:510-517 (note 1). No section defines DAO (`grep -w DAO book` finds only these two
lines); 5.7.7:127 defines the active record; the note spends its words on the port, the
mapper and `TS2739`, and "DAO" appears only in the heading. An interview answer that never
says what a DAO is, or how it differs from a repository, is the one thing a reader could
not reuse. Fix: in note 1, one sentence ("A DAO is one object per table whose methods
mirror its queries; a repository speaks the domain's words and may sit over several
tables, as `put(order)` does over `orders` and `order_lines`") by rewriting the sentence
"In an interview I say what each owns." (9 words) and trimming one clause; the key is at
1,431 of 1,450, so the net must be zero.

**F-10. The "nine cases" of 5.7.6 and the nine of Lab A are different suites with the same
name, and note 9 counts one of them as "the contract".** Location: 5.7.6:105-195 (the
cases: "a page that is exactly full says more: false", "the same ref in two tenants"),
`acme-orders/api-nest/test/order-repository.suite.mts:51-153` (nine tests, no separate
exact-fill case, "list and export hold only my orders, and are not empty" in its place),
5.7.11:1404-1445 (the lab's nine per adapter), 5.7.16:580-586 (note 9: "`ex-latency`
wrapped a fake and 13 checks passed, nine of them the contract") and the cheat sheet line
13 ("9 cases x 3 adapters = 27"), the glossary row for the contract suite. Both counts are
true (27 each), but the book never says Lab A's suite folds the exact-fill check into the
paging case and merges two cases, so a reader who matches names between 5.7.6's output and
5.7.11's finds three that do not exist. Fix: one sentence in 5.7.11 Step 3 ("the lab's
suite is 5.7.6's with the exact-fill check inside the paging case and the list and export
checks in one case; still nine per adapter") and "the lab's contract suite" in note 9.
About +20 words.

**F-11. Terms used before they are defined, and glossary gaps.** (a) "write set" at
5.7.8:13 ("Rollback, here, drops the write set") is not defined in prose: the `Unit`
class's `writes` map follows in code; add "the writes the unit keeps until the commit (its
**write set**)" to 5.7.8:8-9. (b) "upsert" at 5.7.5:124 is glossed only by the clause
"inserts or updates"; define it once ("an **upsert** inserts a row or, when its key exists,
updates it"). (c) The glossary has no rows for **write set**, **upsert**, **foreign key**
(5.7.5:122-123), **active record** (defined at 5.7.7:127), **DAO**, **ORM** and **query
builder** (F-8, F-9). (d) The row for `DataModule.register({ adapter })` names Section
5.7.11 (course/glossary.md:306) though 5.7.3:10-11 defines it, so a cross-reference check
from the glossary points a reader at a lab; set the section to 5.7.3 and mention the lab.
About +20 words.

**F-12. 5.7.8:361-362 cites "the last run" for a timeout scenario no run in the section
shows.** Location: 5.7.8:361-364 ("a handler that outlives its 503 meets an ended unit, as
the last run showed ... Test with a gate, not a sleep, as run 4 did"). The last run before
the sentence is `interleave-run` (a held `BEGIN`); the late write is run 4 of
`unit-of-work-run` (a gate, no 503, no timeout interceptor); the 503 case is Lab B's test
("a handler that outlives its 503 cannot store its late write", 5.7.12:987 and :1124). Fix: "as run
4 showed for a write after the unit ended, and as Lab B's test shows for a 503".

**F-13. Lab A's goal says the service "cannot tell which runs" and its demo prints a
difference without a word.** Location: 5.7.11:6-8 (goal), :1560-1583 (demo: `POST a
65-character ref 201 / 201 / 400`), against the explanation that exists only at 5.7.5:122-123
("a rule the DTO lacks"), 5.7.6:315-316 and 5.7.12:1226-1227. A reader of Lab A who runs the
demo sees the same request answered differently by the adapter and no explanation in the lab
that promised they cannot be told apart. Fix: after the demo, "The 65-character ref is the
one visible difference: the SQL table refuses it, the file and memory adapters do not,
because the DTO has no limit (Section 5.7.6); the contract cannot state a rule one adapter
has" and a sentence in the goal ("one rule excepted"). If D-4 is taken (a `max(64)` in the
DTO) the demo changes instead. About +20 words.

**F-14. Carry-overs and forward pointers promised by the plan and the closed chapters are
not all paid in the prose.** Location: course/plans/chapter-5.7.md "Obligations" O3 (5.6.10
:193-194 and 5.6.16:562: "a cache, a log line or a queue message ... Chapters 5.7 and 6.8
return") and O4 (5.6.11:1744: "the prefix is not storage isolation"), the plan's forward
list (5.8 job carries the tenant and calls `manager.run`; 5.9 a unit does not cross a
process; 5.10 the host decides the adapter; 6.8 isolation strategies; 7.x), D267 ("the
reliable form is an outbox (5.8 names it)"). The book pays the cache (5.7.6:273-274, the
`cache-ref` run, quiz 5) and nothing else: `grep -n "Chapter [57]\.[0-9]" 5.7.*.md` finds
Chapters 6.2, 6.6, 6.9 and two `Chapter 5.8` mentions inside code comments
(5.7.12:106, :325) only; 5.7.8 never states that `afterCommit` loses the event when the
process dies between the commit and the callback, and that a callback that throws fails the
request after the commit (the lab's own comment at `transaction.mts:83-86` says both);
5.7.16's "Obligations paid" lists two of the five. Fix: one sentence each in 5.7.8 ("a crash
between the commit and the callback loses the event; the reliable form is an outbox,
Chapter 5.8") and 5.7.6 ("a log line or a queue message leaks the same way; Chapters 5.8 and
6.8"), and name the O3/O4 pay-offs in 5.7.16 ("Obligations paid"). About +45 words (5.7.8
is near its ceiling: see the budget).

**F-15. Teaching steps are thin in three core sections with no one-line "does not apply".**
(Style guide section 2: "may not be skipped silently".) 5.7.4: step 6 (what if) and step 7
(a mistake with broken code, symptom, diagnosis, fix) are absent; the "limit" paragraph
(5.7.4:187-188) is a limit, not a mistake. 5.7.9: step 6 absent (what if the adapter did
not map: run, but not framed as a variation) and step 9 (testing: one line only, "the
unmapped route"). 5.7.3, 5.7.4 and 5.7.7: step 9 (performance, security, testing) is
implied (the bound filter, the fake) but never marked, and 5.7.3 has no security sentence
(the token mix-up is the only "mistake"). Fix: one sentence each in 5.7.4 (a mistake: a
store opened for the export before anyone iterates, which 5.7.4:11 and the comment at :49
mention and do not run; use the existing Section 5.6.9 run as the cited evidence), 5.7.9 and
5.7.3. About +40 words across the three.

**F-16. Two "recalled" statements name no page to verify.** Location: 5.7.4:187-188 ("a
write-ahead record would fix that (recalled, verify)") and 5.7.3:355 ("`register` is a
naming convention (Section 5.3.7, recalled)"). CLAUDE.md: "If unsure, say so and name the
official page to verify." Fix: name the page where the book already names pages, or drop
the clause: SQLite's write-ahead logging page (sqlite.org/wal.html, recalled, not
reachable here) for the first; for the second, the docs.nestjs.com page
`/fundamentals/dynamic-modules` (blocked, "recalled, verify at"). About +10 words.

**F-17. 5.7.14's `run-all.sh` block is an excerpt of 13 of 155 saved lines under the full
command.** Location: 5.7.14:7-22 (the `$ bash examples/5.7/exercises/run-all.sh` block holds
six `FAIL:` lines, six `PASS:` lines and the child count), against `exercises-output.txt`
(155 lines: the node version, each starter's failing checks, each solution's passing
checks). `check-blocks` accepts it because every line is a line of a saved file, and 5.7.16
shows the honest form (`$ grep -E ...`). A reader who runs the script sees 155 lines and
looks for the 13. Fix: head the block `$ bash examples/5.7/exercises/run-all.sh | grep -E
'^(FAIL:|PASS:|children)'` (the same lines, and true), or add "(the summary lines of the
155)". Also say that `bash run-all.sh solutions` runs the second half, since 5.7.14:4-5
names `SOLUTION=1`, the variable of the checks, not the script's argument.

### Nit

**N-1. Overlong or badly wrapped prose lines (no rule limits prose, but these are the
generated files' only irregularities).** 5.7.2:189 (123 characters; lines 187-190 rewrapped
badly in the middle of a paragraph), 5.7.3:289 (101; "Four boots follow." sits after the
output it introduces), 5.7.4:184 and :191 (93), 5.7.10:40-42 (table rows 92 to 120),
5.7.11:631 (132) and :1587 (93), 5.7.12:1266 and :1269 (92) and :1267 (138; a sentence glued
onto the previous line), 5.7.5:272-273 (a two-line stub "Every value is bound and no / identifier
comes from input"). Fix in the templates.

**N-2. Cross-references split over a line break:** 5.7.7:122-123 ("(Section / 5.7.5)"),
5.7.14:142-143 and :147-148 ("(Section / 5.7.8)"). `check-refs.mjs` resolves them, the
site's linker may not; join them.

**N-3. 5.7.3:67 `putAll: async (orders) => void orders.forEach((o) => void put(o))`
discards each `put`'s promise**, so a rejection is unhandled and the "all or none" the port
comment promises is not kept; it is a stand-in (the section says so), but it is the line a
reader copies. Replace with `for (const o of orders) await put(o)` (still not atomic; the
comment says "stand-in").

**N-4. 5.7.10:60 "Registry reads of 2026-12-31 as printed":** the printed block carries no
date (it is the file's mtime, 2026-12-31 00:40 UTC). Add `date -u +%F` as the probe's first
line or drop "of 2026-12-31".

**N-5. 5.7.10:57 states opinion as fact:** "An ORM trims the most code and hides the most."
Prefix "Usually" or say "In this chapter's comparison", or cut.

**N-6. 5.7.1:16-18's question list reads oddly** ("What can a file store be (5.7.4)?"): "What
does a file adapter give and lack (5.7.4)?".

**N-7. Grammar:** 5.7.8:8 "A unit of work is the writes of one business operation" ("is the
set of writes"); 5.7.12:17-18 "`examples/5.7/chapter-state/before-lab-b-*` saved copies"
(missing "has"); 5.7.9:11-12 ("with the fixed message "the order breaks a storage rule"" is a
quote inside a sentence with no comma).

## Needs author decision

- **D-1 (F-2).** Reserve `batch` and `export` as order refs (a `refine` on the shared
  `orderBody`, which `api-express` also uses and which is closed, or a Nest-only schema),
  **or** document that they are shadowed and test the 405. Recommendation: document and
  test (no change to the shared schema, which Chapter 5.4 closed), with the sentence the
  fix gives.
- **D-2 (F-3).** Refuse a repeated ref in one batch (400) **or** report the number of
  distinct orders stored. Recommendation: refuse it in `batchBody` (a retrying client then
  learns of the duplicate) and test it; the count is then always the length.
- **D-3 (F-5).** Keep `placeMany`'s own `run` and explain the mark **or** make the
  interceptor the only opener. Recommendation: keep both and say so; the interceptor is
  exercised on a probe controller and is what the 5.7.8 single-write mistake needs.
- **D-4 (F-13).** Add `.max(64)` to the Nest DTO so that all three adapters refuse a
  65-character ref (the SQL `CHECK` becomes a backstop, the contract gains the case) **or**
  keep the visible difference and explain it. Recommendation: explain it; the divergence
  is the chapter's best demonstration that a contract cannot hold a one-adapter rule
  (5.7.6:315-316), and the Express app's schema would not change.
- **D-5 (F-14).** Whether the forward pointers to Chapters 5.8, 5.9, 5.10, 6.8 and 7.x of
  the plan are wanted as one sentence each (about 60 words, 5.7.8 and 5.7.16 to be trimmed
  to pay) **or** left to those chapters. Recommendation: the 5.8 outbox and the 6.8 pointers
  only; leave 5.9, 5.10 and 7.x.

## Fix order for the fix pass

1. F-1 (print `order-cut.mts`), then re-run `build-section.mjs` and `check-blocks.mjs`.
2. F-3 and F-2 (code first: `batchBody`/`placeMany`, tests, `lab-b-*` outputs and the
   mutation probes of 5.7.12, which change: re-run `probe-lab-b-mutants.sh` and the
   demo, update the counts, the survivor groups and the key's cheat-sheet line).
3. F-4 to F-7, F-12, F-13 (text in templates), then F-8 to F-11, F-14 to F-17 and the nits.
4. Gates: `check-book`, `check-refs`, `typecheck:examples`, `npm run typecheck` and `npm
   test` in `acme-orders`, `build-section --check`, `build-key --check`, `check-blocks`,
   `site npm test`, `word-count --sections` (at or below 6,950; key at or below 1,450).

## Resolutions

Fix pass 2026-12-31 on `claude/part-05` (Node.js 26.14.0). All 24 findings are fixed (3
major, 14 minor, 7 nit), none declined. The author's standing delegation took the
reviewer's recommended option on the five "Needs author decision" items (D311 to D315);
the rest follow the proposed fixes (D316). Generated sections were edited only in
`examples/5.7/templates/` and `examples/5.7/key-template.md`, then rebuilt (`--check`
equal). Code changed in `acme-orders/api-nest` only (`src/orders/orders.dto.mts`, comments
in `orders.controller.mts` and `data/transaction.mts`, `test/orders-batch.test.mts`) and in
two examples (`three-adapters.mts`, `unit-of-work.mts` comment); `server/src` and
`api-express/src` are untouched. Re-run and re-saved: `probe-lab-b.sh` (tests, demo, diff,
before, guard, repeats idle and loaded, checkpoint), `probe-lab-b-mutants.sh` twice
(identical output, detail and `.tsv`), `probe-lab-b-survivors.sh` twice (identical),
`probe-data-module.sh` and `probe-unit-of-work.sh` (outputs unchanged),
`exercises/run-all.sh` (equal to its saved file). `test:nest` 187 to **189**; `npm test`
669 then 189, none skipped; Lab B mutants 176 candidates (119 generated, 57 by hand), 30
skipped, 146 run, 129 killed, 1 hung, 16 survived; chapter prose 6,465 (cap 7,000), key
1,443 (hard stop 1,450).

- **F-1** fixed: 5.7.2 prints `examples/5.7/order-cut.mts` as its first block with a
  sentence on the cut `SupplierOrder`, the stub `tenantOf` and the two-unit factory
  (hence `19.00 EUR`).
- **F-2** fixed (D311): documented and tested. 5.7.12 Step 4 says `batch` and `export`
  refs are shadowed; a new test posts both, lists both, and pins the 405 on `GET
  /orders/batch` and the NDJSON export on `GET /orders/export`; controller comment,
  glossary and README follow. The shared schema is unchanged.
- **F-3** fixed (D312): `batchBody` refuses a repeated ref with a 400 `INVALID_ORDER`;
  test added (`test:nest` 189); two mutants added and killed; 5.7.12 Step 2 says why.
- **F-4** fixed: the 5.7.9 version box says `errcode` and `errstr` are not on the v26.14.0
  page and the numbers are SQLite's table, recalled (sqlite.org/rescode.html).
- **F-5** fixed (D313): 5.7.12 Step 2 and the controller comment say that `placeMany`
  opens a unit itself and the mark is the HTTP-edge form of the same thing.
- **F-6** fixed: 5.7.8 says `get` sees the unit's own writes and `list` and the export
  see committed data; the comments in `unit-of-work.mts` and `transaction.mts` and the
  `current unit` row follow.
- **F-7** fixed: 5.7.9 says `exportLines` is not wrapped there and Lab A (5.7.11) maps it.
- **F-8** fixed: ORM and query builder defined in 5.7.10 (Chapter 6.9 owns them); the
  Prisma box states only what the probe printed (latest, `prev` tag, E404, peer ranges
  not read); two glossary rows.
- **F-9** fixed: DAO defined in key note 1 (net words paid by trims); 5.7.15's question
  points at it; glossary row.
- **F-10** fixed: 5.7.11 Step 3 says how Lab A's suite differs from 5.7.6's cases (still
  nine per adapter); key note 9 says "the lab's contract suite"; glossary row.
- **F-11** fixed: write set (5.7.8), upsert and foreign key (5.7.5) defined; glossary rows
  for write set, upsert, foreign key, active record, DAO, ORM, query builder; the
  `DataModule.register` row names Section 5.7.3.
- **F-12** fixed: 5.7.8 cites run 4 for the write after the unit ended and Lab B's test
  for the 503.
- **F-13** fixed (D314): the Lab A goal says "one rule excepted" and a paragraph after
  its demo explains the 65-character ref; no `.max(64)`.
- **F-14** fixed (D315): one sentence each in 5.7.8 (outbox, Chapter 5.8) and 5.7.6
  (Chapters 5.8 and 6.8); 5.7.16 "Obligations paid" names O3 and O4; no pointers to 5.9,
  5.10 or 7.x.
- **F-15** fixed: 5.7.4 gets a what-if and a mistake (the store opened before the first
  read, Section 5.6.9's run); 5.7.9 a what-if and a testing sentence; 5.7.3 a security
  sentence.
- **F-16** fixed: sqlite.org/wal.html (5.7.4) and docs.nestjs.com
  `/fundamentals/dynamic-modules` (5.7.3), each "recalled, verify".
- **F-17** fixed: 5.7.14 says the block shows the summary lines of the 155 saved and that
  the script's argument `solutions` runs the second half (`SOLUTION=1` is the checks').
- **N-1** fixed: prose lines at most 90 columns in the generated files (table rows and
  generator comments excepted), "Four boots follow." now sits before its output.
  **N-2** fixed (cross-references kept whole by the reflow). **N-3** fixed
  (`three-adapters.mts`, outputs unchanged). **N-4** fixed (the date dropped from the
  5.7.10 box). **N-5** fixed ("In this comparison an ORM ..."). **N-6** fixed. **N-7**
  fixed (three places).

Deviations: the plan's section ceilings of 5.7.4, 5.7.8, 5.7.9, 5.7.12 and 5.7.14 are
raised (D316); the exercise mutant probe was not re-run (no exercise or solution file
changed and `run-all.sh` re-ran equal).
