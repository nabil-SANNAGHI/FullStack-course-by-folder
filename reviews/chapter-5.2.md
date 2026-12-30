# Review — Chapter 5.2 Express Error Handling, Validation & Project Structure

Reviewed 2026-12-30 on branch `claude/part-05` (HEAD 8230949, "Section 5.2.16"),
Node.js 26.14.0 (`source /opt/nvm/nvm.sh && nvm use 26`; `node -v` printed `v26.14.0`),
Express 5.3.0 / `router` 2.3.0 / `finalhandler` 2.1.1 / `body-parser` 2.4.0 / `qs` 6.17.2 /
Zod 4.6.7 from the repository's own `node_modules`, Linux, root. The reviewer edited no
book, example, acme-orders or course file; the only file written in the repository is this
one (`git status` was clean after every probe). All scratch work (a mutant harness `run.sh`,
a scratch copy of `acme-orders` for the Lab B mutants, a `git archive` of commit 586876d for
one Lab A mutant, a scratch copy of `examples/5.2` for the `createApp` probes, three small
probe scripts) lives in the session scratchpad. Everything that binds a port ran one thing
at a time (port 0, or 3704 to 3709 through the chapter's own demo scripts); the Lab B
mutant sample ran one mutant after the other, never two probes in parallel.

Verdict: **ready after fixes.** The evidence base is strong: every one of the 28 example
scripts I re-ran printed its saved output (the `$` command line aside); the quiz, the 12
exercise checks and both lab demos reproduce; all 17 Lab B mutants I re-ran gave the
saved verdict; the numbers in the prose (217 = 187 + 10 + 20, 166 = 155 + 5 + 6, 138 = 122 +
16, 88.4%, 656, 669, 287, the six survivors, the 20 survivors) add up and match the saved
reports; every source line the chapter cites (`router/lib/layer.js` 107-113, `router/index.js`
353, `finalhandler/index.js` 160 and 181-193, `body-parser/lib/read.js` 156 and 244-251,
`express/lib/utils.js`, `qs` README `arrayLimit`) says what the text says; the five gates
pass (see check 3). What is open: **four major findings** (the `::: version` rule is kept in 4
of 16 sections, as in 5.1 F-1; closed 5.2.7 still prints and teaches `createApp` with
`strict routing`, which the chapter's own runs show does nothing; five of the nine Lab A
survivors labelled "equivalent" (three reason rows) are exposed by an input nobody tested,
each shown by a run I made; Zod `.transform`, `.pipe`, `.default`, `z.NEVER` and `ctx.issues.push` are used
before any section defines them), eleven minor, five nit. Nothing blocks 5.3; F-1 to F-4
should be settled before the chapter is marked complete; F-3 and F-6 have a recommended
option below.

Counts: blocker 0, major 4, minor 11, nit 5 (20 findings).

Word budget (state for the fix pass): `node scripts/word-count.mjs --sections` gives **5,653**
prose words for Chapter 5.2 (cap 7,000): **1,347 free**; the fix pass may add about 1,350
words. Applying every fix below adds about 385 words (F-1 +150, F-2 +65, F-4 +60, F-5 +35,
F-6 +25, F-7 +8, F-8 +20, F-9 +0, F-11 +20, F-12 +10, F-13 +10, F-14 -9), ending near
6,040. **5.2.16 is at 1,410 of its 1,450 hard stop, so every fix to the key must be
word-neutral**: only F-9 (one clause of note 4 and one cheat-sheet line) and F-10 (note 5
gains 3 words, so remove 3 elsewhere in the same note or in note 4) touch it. 5.2.2 to
5.2.15 and 5.2.16 are generated files: every text fix is made in `examples/5.2/templates/`
or `examples/5.2/key-template.md` (named per finding) and `build-section.mjs` /
`build-key.mjs` re-run (`--check`); a printed example is fixed in its own file, never in the
book.

## Checks run and results

1. **Gates.** `node scripts/check-book.mjs`: "678 files checked, no problems".
   `node scripts/check-refs.mjs`: "4189 reference(s), 0 broken, 141 forward" (the five 5.2
   forward notes: 7.3 at 5.2.8:188, 10.4 at 5.2.9:294, 5.3 at 5.2.10:145, 5.2.12:265,
   5.2.16:535). `npm run typecheck:examples`: both tsconfigs "ok". `acme-orders`
   `npm run typecheck`: exit 0. `npm test`: **669** pass, 0 fail. `node --test server/test/`:
   **287** pass. `node --test api-express/test/`: 76 pass (D72). Builders: `examples/5.1`
   and `examples/5.2` `build-section.mjs --check` print "equal" for every section (0 not
   equal), `build-key.mjs --check` "equal" for 5.1.16 and 5.2.16; `check-blocks.mjs`: 5.1 "16
   sections, 58 code blocks, 59 text blocks, 931 text lines; 0 problems", 5.2 "16 sections,
   89 code blocks, 61 text blocks, 1062 text lines; 0 problems". I did not run the site's
   `npm test` (no book convention changed in 5.2).
2. **Closed 5.1.** `git diff --name-only cea71b8..HEAD` outside the 5.2 paths: only
   `book/05-express-nestjs/5.1.07-body-parsing.md` (the D63 sentence, 2 lines replaced by 2:
   "A run with our own handler (Section 5.2.3) shows the wait is in `body-parser`, not
   here"), its template, the 5.1.11 and 5.1.12 templates (code paths now point into
   `examples/5.2/chapter-state/`; the generated book files are unchanged because the copies
   are byte-equal), `examples/5.1/check-blocks.mjs`, and `course/` files. The chapter-state
   copies are correct: `app.mts.txt`, `orders-router.test.mts.txt`,
   `express-contract.test.mts.txt`, `server-contract.test.mts.txt` and
   `store-fixture.mts.txt` equal `git show 11379ad:` of the real files, `router.mts.txt` equals
   `11379ad:acme-orders/api-express/src/orders/router.mts`, and the four `lab-a-*` copies equal
   `586876d:` (`diff` silent). D63 is sound: `read.js` calls `dump(req, ...)` at 156 before
   `next(createError(400, ...))`; `dump` is `onFinished(req, callback); req.resume()`.
3. **Re-runs under Node 26.14.0, one at a time**, diffed against the saved output (the
   `$ ...` line aside): `error-arity`, `throw-or-next`, `error-layer`, `final-handler`
   (unset and `NODE_ENV=production`), `headers-swallowed`, `callback-throw`,
   `declared-length`, `query-parser`, `query-coerce`, `broken-limit`, `validate-basic`,
   `replace-query`, `typed-request`, `generics-lie`, `same-answers`, `grow`,
   `service-reads-req`, `shared-store`, `compose`, `real-vs-fake`, `bad-prefix`, `prefix`,
   `two-versions`, `no-socket`, `forgot-validate`, `unvalidated-routes`, `clinic`, `quiz/quiz.mts`
   (`env -u NODE_OPTIONS`): all equal. `node --test` of `no-server.test.mts` (5 pass),
   `with-server.test.mts` (3 pass), `broken/stub-lies.test.mts` (3 pass, 2 fail, the
   failures the book prints); `npx tsc --noEmit -p examples/5.2/broken/tsconfig.broken.json`
   gives the two errors the book prints (folded, N-2). `exercises/run-all.sh`: six FAIL,
   six PASS, `children left alive: 0`, equal. `lab-a-demo.sh` and `lab-b-demo.sh` (ports
   3704-3709): equal, exit 0, nothing listens afterwards. `lab-a-differences.mts` at HEAD:
   equal to the saved Lab A output (F-5). The two repeat commands: `pass 71` and `pass 63`.
4. **Claims against saved outputs and source (31 checked).** 5.2.1 (the 5.1.11 table rows:
   `html` at `GET /nope`, `POST {`, 413; `no bytes in 1500 ms`); 5.2.2 (the five arity rows, the
   seven `/sync` ... `/next-null` rows); 5.2.3 (`finalhandler` lines, `statusCode 503` kept,
   `status: 200` becomes 500, `nosniff`, the declared-length rows, the exit codes); 5.2.4
   (the 1,000-of-1,100 key cap, `a[]` as an object past `arrayLimit` 20 (qs README line
   332), `allowPrototypes: true` at `utils.js` 269, the table rows); 5.2.5 (the Zod
   `@deprecated` lines in `errors.d.ts`, `req.query` getter at `request.js` 230, the assignment
   message); 5.2.6 (six equal answers); 5.2.7 (200/404 cross table, the `RangeError`
   text); 5.2.8 (every cell of the `prefix` table); 5.2.9 (5 and 3 tests, `ERR_HTTP_HEADERS_SENT`
   in `thrown`); 5.2.10 (one route took garbage, none after `validate`); 5.2.11 and 5.2.12 (the
   test counts, 217/187/10/20 and 166/155/5/6, the survivors by class, the repeat lines);
   5.2.14 (138/121/1/16, per-exercise sums 7+17+15+21+23+39 = 122, 88.4%); 5.2.16 (the nine
   quiz lines equal `quiz-output.txt` and my re-run; notes 2, 3, 5, 6, 7, 8, 9 trace to
   the named output files; note 2's Express 4 claim equals
   `examples/5.1/async-handlers-v4-output.txt`: `/async no answer in 1000 ms`). Versions
   agree with `course/versions.md` rows 537-540 and `probe-versions-output.txt`.
   `expressjs.com` answers 403 through the proxy (still blocked); it is quoted nowhere
   (only "recalled, verify at" in 5.2.16:54-55); `nodejs.org/api/http.html`, `zod.dev` and
   the `qs` README answered 200 today, as the section says.
5. **Lab B mutants, 17 re-run one at a time in a scratch copy** (my harness `run.sh`: apply
   with `mutate.mjs` / `lab-b-manual-mutants.mjs apply`, the Express contract suite, then
   the unit tests, `timeout -k 3 60`, restore the file). Killed by the suite: g10, g50, g98,
   m17, m44; killed only by the unit tests: g7, g12, g24, g32; hung (exit 124): g72, g99;
   survived the suite and the unit tests: g31, m15, m41, m50, m63, m70 (all six of the
   table's survivors). **All 17 equal the saved verdict.** Survivor reasons read against the
   code and, where an input could expose them, run: m41 (the `.all` removed from
   `/orders/export`): 21 requests (7 methods x 3 paths) answer identically on the real
   tree and the mutant (`diff` empty): the reason is true. m63 (`strict routing` added): true,
   `router/index.js` line 414 gives the mount layer `strict: false` and line 444 gives
   `this.strict` only to routes the router declares; `create-app.mts` declares none. g31/m15
   (the check asks for 1 entry, mutant for 2): true by reading `service.mts`. m50 and m70:
   true by reading. **Lab A survivors: five of the nine "equivalent" mutants (three reason rows) are
   observable** (F-3). Lab
   A was not re-run in full (259 generated, about 10 minutes, and it needs the Lab A commit);
   the one mutant I ran there came from a `git archive` of 586876d.
6. **Exercise mutants.** Numbers only, from `exercise-mutants-detail.txt`: `awk` gives killed
   121, hung 1, survived 16, skipped 15 (listed 153); the per-exercise lines add up; the
   survivor reasons read against `solutions/`: `Gap by design` for the constants, `Cleanup
   only` for the `close` lines, `Equivalent` for `typed.mts` (`lines: true` against
   `Array.isArray`, after `validate` always an array) are true. The report was not re-run.
7. **Interview, quiz, key.** Ten interview questions each with a follow-up (8-12 allowed);
   nine quiz items (8-10), answers only in 5.2.16 (5.2.15 prints the program and says
   "Predict first"); six exercises with six full solutions. Note word counts by the D44
   rule (whitespace split, bold heading included; without the heading in brackets): 100
   [92], 100 [96], 101 [91], 100 [90], **97 [89]**, 103 [98], 100 [94], 104 [99], 101 [92],
   106 [100]: note 5 is under 100 (F-10). `word-count.mjs`: 5.2.16 = 1,410 (hard stop
   1,450); chapter 5,653.
8. **Processes and files.** `pgrep -f '^[^ ]*node .*examples/5.2/'` printed nothing after
   every probe and now; no `.heapsnapshot` file; `git status --short` is empty before this
   file; the one background mutant run (12 mutants) finished and left no process (I checked
   `pgrep` after). `/tmp/tsx-0` (the tsx cache of `npm test`)
   is the same cache 5.1's review noted; the other 2,891 entries of `/tmp` are older than
   this session and not mine. My loose files under `/tmp/claude-0/` were removed at the end;
   the scratchpad copies stay (symlinks into the repository's `node_modules`, no ports).

## Findings

### Major

**F-1. The `::: version` rule is kept in 4 of 16 sections; five core sections state
version-sensitive facts with no box.** Location: 5.2.2:10-15 (the `fn.length !== 4` rule is
`router` 2.3.0 `lib/layer.js` 107-113; "in Express 5 ... a rejected promise" and "`next(null)`
means no error" are Express 5 / `router` 2.x facts, line 353), 5.2.3:9-11 and :215-217
(`finalhandler` 2.1.1 lines 160 and 181-193; `body-parser` 2.4.0 `read.js` 156 and 244-251),
5.2.4:8-11 and :76-79 (Express 5's default `simple`; `qs` 6.17.2 `arrayLimit` 20 and the
1,000-key cap; Express 5.3.0's `allowPrototypes: true`), 5.2.8:114-117 (mount strictness is
`router` 2.3.0 lines 414 and 444), 5.2.10:75-76 (`listRoutes()` needs `router` 2.3.0).
Evidence: `grep -c '^::: version' book/05-express-nestjs/5.2.*.md` gives 1 for 5.2.01,
5.2.05, 5.2.11 and 5.2.12 and 0 for the other twelve; CLAUDE.md: "Flag version-sensitive
facts with a `::: version` callout"; style guide section 7. D65 gave 5.2.5 a box for the
same reason and left 5.2.4 "closed"; 5.1 review F-1 was the same finding. The facts are
stated with versions in the text, so nothing is wrong; the flag is missing. Fix: five boxes
of 25-30 words in `examples/5.2/templates/5.2.02-error-middleware.md` (Express 5.3.0,
`router` 2.3.0: error handler by `fn.length`; Express 4.22.3 does not forward a rejected
promise, Section 5.1.9), `5.2.03-failure-paths.md` (`finalhandler` 2.1.1, `body-parser`
2.4.0; line numbers are of these versions), `5.2.04-query-string.md` (Express 5 default
`simple`; `qs` 6.17.2 README: `arrayLimit` 20, `parameterLimit` 1,000; Express 5.3.0
`allowPrototypes: true`), `5.2.08-prefix-versioned-mount.md` (`router` 2.3.0 lines 414 and
444: a mount is never strict) and `5.2.10-where-express-stops.md` (`listRoutes()`, `router`
2.3.0). +150 words. **Needs author decision** (see list; recommended: all five).

**F-2. Closed 5.2.7 prints and teaches `createApp` with `app.enable("strict routing")`;
the chapter's own runs show it does nothing, and the case setting reaches the mount path
only.** Location: 5.2.7:195-196 (the printed `examples/5.2/compose/create-app.mts`, lines 32-33),
5.2.7:205-208 ("`app.enable` sets options on this app only"); contradicted by 5.2.8:105-108 and
:115 ("The strict setting left the trailing slash at 200"), 5.2.12:261-263 ("Unlike Section
5.2.7's example it leaves `strict routing` off"), 5.2.12:1112-1114 (the survivor reason) and
the cheat sheet 5.2.16:30 ("strict did not"). D55 and D67 say the app "enables `case
sensitive routing` and `strict routing`"; D72 recorded the deviation; closed 5.2.7 was never
corrected (D76: "the chapter fix pass corrects 5.2.7"). Evidence: `router/index.js` line 414:
`use()` builds its layer with `strict: false`; line 444: `strict: this.strict` only for
`router.route()`. `createApp` declares no route, so the line is dead code. I ran the shipped
`createApp` with `prefix: "/v1"` over a fake: `/v1/orders/A-1` 200, `/V1/orders/A-1` 404,
**`/v1/ORDERS/A-1` 200, `/v1/orders/A-1/` 200**: the case setting made the mount path (the
prefix) case sensitive and nothing inside it; the routes inside use the router's own options
(default: insensitive, not strict). I also removed the `strict routing` line from a scratch
copy of `compose/create-app.mts` and re-ran `compose.mts`, `real-vs-fake.mts`, `no-socket.mts`
and `with-server.test.mts`: all four equal their saved outputs. Recommended fix: (1) delete
`app.enable("strict routing");` from `examples/5.2/compose/create-app.mts` and put Lab B's
two-line comment there ("The mount path is matched with this setting; routers carry their
own strict and caseSensitive options"); (2) in `examples/5.2/templates/5.2.07-composition-root.md`
after "`app.enable` sets options on this app only" add one sentence: "It makes the mount
path case sensitive and nothing inside it (`/v1/ORDERS/A-1` still answers 200); routes need
the router's own options (Section 5.2.8, Lab B)." (+45 words); (3) 5.2.8: add the source
reason D72 found ("`router` 2.3.0 builds a mount layer with `strict: false`", line 414) to
the sentence at 115-116 in `templates/5.2.08-prefix-versioned-mount.md` (+20 words); the
version box of F-1 can carry it instead; (4) optional but cheap: a fifth path
`/v1/ORDERS/A-1` in `prefix.mts` (then regenerate `prefix-output.txt` and
`prefix-output-run1.txt` by `node examples/5.2/prefix.mts` twice, `probe-prefix.sh`) so a run
shows the truth; (5) append a new decision (never rewrite D55/D67) saying `createApp` of 5.2.7
no longer enables `strict routing`. **No saved output changes for (1) and (2)** (verified); the
only generated file to rebuild is 5.2.7 (`build-section.mjs`); `check-blocks` then equals.
Other places that say "strict routing": 5.2.8 (a run, correct), 5.2.11:282-284 and 5.2.12 (router
options, correct), `quiz-answers.md` (correct), the key (correct). Nothing else needs a change.

**F-3. Five of Lab A's nine survivors labelled "equivalent" (three reason rows) are
exposed by an input nobody tested; the book's "nine equivalents, four untested inputs"
is wrong.** Location: 5.2.11:1512-1519 (`schemas.mts:22`: `number: 1 => 0`, `regex: {1,3} =>
{0,3}`, `number: 3 => 4`, `regex: {1,3} => {1,4}`), 5.2.11:1524-1526 (`router.mts:47 number: 1 =>
2`), 5.2.11:1433 (the sentence "nine equivalents, four untested inputs, two default sizes,
five cleanup lines"), and the source of the text `examples/5.2/lab-a-mutant-reasons.tsv`.
Evidence, `schemas.mts:22` (run: the real `listQuery` against the two mutant regexes, in the
scratchpad): `limit=""` answers `limit must be a whole number` on the real schema and `Too
small: expected number to be >=1` on the `{0,3}` mutant; `limit="1000"` answers `limit must
be a whole number` on the real schema and `Too big: expected number to be <=100` on the
`{1,4}` mutant. The 400 body carries `message` (5.2.5's `validate-basic` run prints it), so
a test that asserts the message for `?limit=` or `?limit=1000` kills all four; the reason
says "the same 400", true of status and code, false of the answer. `router.mts:47`
(`byRef.size + 1` => `+ 2`; run in a `git archive` of 586876d, the Lab A router over three
orders): `?limit=1` then the cursor the server issued: `PO-2` on both; **a client-built
cursor `{ createdAtMs: 1, id: "PO-1" }` with `limit=2` answers `PO-2,PO-3` on the real
router and `PO-1,PO-2` on the mutant**. The reason ("only the cursor's bytes change, and no
test reads them") is true of cursors the server issued and false of the public API: a
cursor is an input (Lab B's own tests build cursors with `encodeCursor`). Of the nine
"equivalent" rows, `validate.mts:28`, `schemas.mts:15`, `app.mts:24` (layer order) and
`known-errors.mts:8` (passthrough) read true against the code. Result after the fix: four
equivalents, nine observable but untested, two default sizes, five cleanup lines (still
20). Recommended fix: relabel the five rows in `examples/5.2/lab-a-mutant-reasons.tsv`
("observable but untested: the status and code stay 400, the message differs (`Too small`
or `Too big`); a test of `?limit=` or `?limit=1000` that reads the message kills it"; "...
a hand-built cursor `{ createdAtMs: 1, ... }` pages differently; no test sends one"),
regenerate the report **without re-running any mutant**: `node examples/5.2/mutants-report.mjs
examples/5.2/lab-a-mutants-detail.txt.tsv examples/5.2/lab-a-mutant-reasons.tsv` (the
`.tsv` holds every verdict) and splice its output into the saved `lab-a-mutants-output.txt`,
do the same for the `-run1` twin, rebuild 5.2.11
(`@@text@@` pulls `lab-a-mutants-output.txt`) and change line 1433 of
`templates/5.2.11-lab-errors-validation.md` to "(four equivalents, nine untested inputs, two
default sizes, five cleanup lines)" (word-neutral). Do **not** add tests: that would move
`npm test` from 656/669 and every number in the key. Alternative if the author prefers
tests: add the three inputs to the Lab A suite (+3 tests, 659/672), re-run the Lab A
probes from the Lab A commit and update 5.2.12, 5.2.16 and the glossary. **Needs author
decision** (recommended: relabel).

**F-4. Zod `.transform`, `.pipe`, `.default`, `z.NEVER` and `ctx.issues.push` are used
before any section defines or cross-references them.** Location: 5.2.4:101-111 and :162-164
(`z.string().regex(...).transform(Number).pipe(z.int().min(1).max(100)).default(20)`: the
sentence says "The regex, `transform(Number)` and `pipe` accept digits only" and nothing
says what `pipe` or `default` does), 5.2.5:135-140 and :207-209 (`z.unknown().transform((input,
ctx) => { ctx.issues.push(...); return z.NEVER; })`: "transform reports the core's message
as one issue"). Evidence: `grep -n 'NEVER\|\.pipe\|\.transform\|\.default('
course/glossary.md` finds no Zod row (the 1.12.8 row lists `z.object`, `z.string`, `z.int`,
`.min`, `safeParse`, `z.coerce`); `grep` in `book/01-javascript-typescript/1.12.0*.md` finds
`transform` once, in a sentence about types. CLAUDE.md: "Never use a term before it is
defined or cross-referenced". The reader cannot predict why `limit=0x10` is rejected
without knowing what `pipe` does. Fix: in `examples/5.2/templates/5.2.04-query-string.md`
after the `query-coerce` output, one sentence: "`.transform(Number)` runs after the regex
passes and turns the text into a number; `.pipe(schema)` checks that number with a second
schema; `.default(20)` supplies the value when the key is absent." (+35 words), and in
`templates/5.2.05-validation-middleware.md` after the `validate-basic` output: "`ctx.issues.push`
records a failure from inside `transform`, and `z.NEVER` is the value returned after it, so
no result is produced." (+25 words); add glossary rows (Zod `.transform` / `.pipe` /
`.default`; `z.NEVER` / `ctx.issues.push`, 5.2.4 and 5.2.5). Verify the wording against the
Zod typings (`node_modules/zod/v4/core`), not from memory.

### Minor

**F-5. Lab A's mutant and survivor commands cannot reproduce at HEAD and the book does not
say so; the differences script's header says the opposite of what it does.** Location:
5.2.11:1417-1430 (`$ bash examples/5.2/probe-lab-a-survivor.sh`) and :1436-1563 (`$ bash
examples/5.2/probe-lab-a-mutants.sh`); `examples/5.2/lab-a-differences.mts` header lines 6-9.
Evidence: the headers of `probe-lab-a-survivor.sh` and `probe-lab-a-mutants.sh` say they read
the live tree and no longer reproduce (true); the book prints both as plain commands with
no sentence about the Lab A commit (only Step 6 says "It reads the live tree, so this is the
Lab A state"). At HEAD `probe-lab-a-survivor.sh` prints `the line in router.mts:` (empty:
its `sed` finds nothing, the export handler moved to `orders/controller.mts`) and `mutant:
pass 24 / fail 0` against the book's `fail 1`. In contrast `lab-a-differences.mts` **does**
print the saved table at HEAD (my re-run is equal; the Lab B output `lab-b-differences-output.txt`
is identical), yet its header says "it does not reproduce the Lab A state any more". 5.1 F-3
was the same problem; D45(b) decided to say it in the book. Fix: one sentence in
`templates/5.2.11-lab-errors-validation.md` before the survivor block: "The two scripts
below read the live tree: run them from `git archive 586876d` to get these outputs; after
Lab B they print different results (Section 5.2.12)." (+35 words); in
`lab-a-differences.mts` replace the last sentence of the header with "At the Lab B tree it
prints the same table (lab-b-differences-output.txt)".

**F-6. 5.2.8 says an access log label "is `baseUrl` plus `route.path`"; Lab B's `accessLog`
logs `route.path` alone.** Location: 5.2.8:52 and :116-117; `acme-orders/api-express/src/
middleware/access-log.mts:17` (`const route: unknown = req.route?.path`). Evidence: I ran Lab
B's `createApp` with `prefix: "/v1"` and a capturing logger: `GET /v1/orders/PO-1`,
`GET /v1/orders?limit=1` and `GET /health` log `route` `"/orders/:ref"`, `"/orders"` and
`"/health"` (no `/v1`). The statement in 5.2.8 is true as a design (its `prefix.mts` run prints
`{"label":"/v1/orders"}` for `req.baseUrl + req.route.path`), but it is phrased as what Acme
does, and with the lab's code a `/v1` and a `/v2` mount (5.2.8's own `two-versions.mts`) share
one label. The prose is the claim to change: the lab is 5.1's file, and changing it moves
tests and mutant tables. Fix: in `templates/5.2.08-prefix-versioned-mount.md` replace the
last sentence of the paragraph with "An access log label can be `baseUrl` plus `route.path`,
two patterns, so it has few distinct values; Lab B's `accessLog` (Section 5.1.11) logs
`route.path` alone, so a `/v1` and a `/v2` mount would share a label." (+25 words). **Needs
author decision** (recommended: prose; the alternative is to prepend `req.baseUrl` in
`access-log.mts`, add a test, and re-run Lab B's mutants).

**F-7. 5.2.4 says `+["1","2"]` is `NaN` next to an output that prints `null`.** Location:
5.2.4:224-225 beside the `/broken?limit=1&limit=2  200 {"limit":null,"refs":[]}` rows; the
key (5.2.16:507) already says "`NaN` (`null` in JSON)". Evidence: `broken-limit-output.txt`;
`JSON.stringify(NaN)` is `"null"`. Fix: `templates/5.2.04-query-string.md`, add "(JSON writes
`NaN` as `null`)" after "is `NaN`" (+6 words). The same clause is already in the key;
5.2.13:166 prints `Number(...)` of the array as `NaN` with a run that shows an array: fine.

**F-8. 5.2.4 has no "Not run" line; the plan lists three items and two README-sourced claims
are unmarked.** Location: 5.2.4 (whole section; the last paragraph is "Trade-off ... Testing
..."). Evidence: plan 5.2.4: "Not run: `qs` `depth`, `strictDepth` (named from the README),
`throwOnLimitExceeded` (named)"; D64 repeats it ("`allowPrototypes: true` is quoted from
`express/lib/utils.js` 5.3.0, its meaning from the qs README, not run"); the book names none
of the three and says "(`qs` sets `arrayLimit` to 20, its README)" without "not run". The
chapter's own convention elsewhere (5.2.8, 5.2.9, 5.2.10, 5.2.13) is a "Not run" sentence.
Fix: `templates/5.2.04-query-string.md`, final paragraph: "Not run: `qs` `depth`,
`strictDepth` and `throwOnLimitExceeded` (named in its README); the `arrayLimit` default of
20 is read there, and the run above shows its effect." (+20 words).

**F-9. "A handler that answers anyway throws `ERR_HTTP_HEADERS_SENT`" is stated for every
answer; the runs show it for a body or a header, not for every call. D69's "a second
`res.json` raised nothing" is itself wrong.** Location: 5.2.3:82; 5.2.16:20 (cheat sheet
"answering again: ERR_HTTP_HEADERS_SENT"), :39 (checklist), :476 (note 4); `decisions.md` D69
(and plan 5.2.9's lead, not reproduced). Evidence (Express 5.3.0, my probe): after
`res.status(404).json({a:1})`, a second `res.json({b:2})` threw `ERR_HTTP_HEADERS_SENT`
(also `res.send("x")` and `res.set(...)`; `res.status(500)` did not throw), while
`res.json(undefined)` raised nothing. D69's test called `res.json(order)` with `order`
undefined, which is why it saw no error and `res.set("cache-control", ...)` first. 5.1.8's
saved run (`second res.json threw ERR_HTTP_HEADERS_SENT`) is right. **No section claims a
second `res.json` raises at the error handler** (checked with `grep`; 5.2.9 uses the header
set, correctly), so (d) of the brief is clean; but the four unconditional statements are
broader than any run. Fix (word-neutral): 5.2.3 template "A handler that sends a header or
a body anyway throws `ERR_HTTP_HEADERS_SENT`", `key-template.md` cheat sheet "answering
again with a body or header: ERR_HTTP_HEADERS_SENT" and note 4 "A handler that sends a body or
header anyway throws" (same length: remove 3 words elsewhere in the note); and append a decision
correcting D69's sentence.

**F-10. Interview note 5 is 97 words by the rule the chapter claims (D76: "100 to 106").**
Location: 5.2.16:482-489 (note 5, "How do you avoid leaking a stack?"). Evidence: whitespace
split of the whole paragraph with its bold heading: 97 (89 without); notes 1-4 and 6-10:
100, 100, 101, 100, 103, 100, 104, 101, 106. The 5.1 review accepted 100-107 under D44. Fix:
`examples/5.2/key-template.md`: add three words to note 5 (for example "and `status:
200` became 500 under both settings") and remove three from note 5's last sentence or from
note 4, so the key stays at 1,410.

**F-11. "Stub" is used in 5.2.9 and the key with no definition or glossary row.** Location:
5.2.9:78-82 ("a stub request, response and `next` stand in for Express ... A stub proves the
function; a fake proves the rule"), 5.2.9:142 and :240-243 (the "loose" and "strict" stub),
5.2.16 notes 1 and 9. Evidence: glossary has `fake` (3.7.13) and says "Test doubles are Chapter
10.2"; `grep -w stub course/glossary.md` finds only 3.6-3.8 session stubs (a different
sense: a fixture). The contrast "stub against fake" is the section's point. Fix:
`templates/5.2.09-testing-express.md` line 78: "A **stub** is a hand-made object that
records the calls it receives (here `req`, `res` and `next`) and answers nothing of its own;
a **fake** (Section 3.7.13) ..." (+20 words), plus a glossary row (stub (test sense), 5.2.9;
test doubles in general are Chapter 10.2).

**F-12. The 5.2.1 prerequisites omit sections the chapter relies on.** Location: 5.2.1:24
("Sections 1.7.3, 1.12.8, 4.8.8, 5.1.4, 5.1.7 and 5.1.8"). Evidence: the chapter cites 5.1.3
(`req.query` getter), 5.1.5 (router options), 5.1.10 (`listRoutes()`, used by 5.2.10 and
5.2.13), 4.11.12 (the process root, 5.2.7 and 5.2.12), 1.2.5 (passing dependencies), 1.7.2
(`AppError`), 4.2.15 (mutants), 3.7.13 (fake) and 4.8.10 (process handlers). Fix:
`templates/5.2.01-why-this-matters.md`: add 5.1.3, 5.1.5, 5.1.10, 1.2.5, 4.11.12 (+10 words);
the others are cited where used.

**F-13. "Hides the stack only when `NODE_ENV` is `production`" names the environment variable,
not the setting.** Location: 5.2.3:9-11 (and :76-78, :311). Evidence: `express/lib/application.js`
lines 91-96 set `app.set('env', process.env.NODE_ENV || 'development')` and line 155 passes
`env: this.get('env')` to `finalhandler` (whose `index.js` line 160 reads it); the chapter's
own `headers-swallowed.mts` uses `app.set("env", "test")` to silence the log. Both runs set
`NODE_ENV` only, so they are right; the sentence is a shortcut. Fix:
`templates/5.2.03-failure-paths.md`: "hides the stack only when the app's `env` setting, which
starts as `NODE_ENV`, is `production` (line 160)" (+8 words).

**F-14. "A framework resolves these for you (Chapter 5.3)" appears three times; the Part plan
allows it once per chapter.** Location: 5.2.7:48-49, 5.2.10:144-145, 5.2.12:265. Evidence:
Part plan section 4 ("5.1 and 5.2 may say ... once each") and the chapter plan's O16 ("once in
this chapter (in 5.2.7); 5.2.10 forwards to 5.3 by name"). Two sentences remain a by-name
pointer; the third repeats the sentence. Fix: delete "; a framework resolves them for you
(Chapter 5.3)" from `templates/5.2.12-lab-structure-root.md` (-9 words).

**F-15. The Lab B mutant table prints a mutation that looks identical to the original.**
Location: 5.2.12:1115-1116 (`create-app.mts:40 setting: app.enable("case sensitive routing");
=> app.enable("case sensitive routing");...`). Evidence: the generated `to` of the hand-written
mutant m63 is two lines (the second adds `app.enable("strict routing");`) and the report
cuts a multi-line change to its first line plus `...`; the saved row in
`lab-b-mutants-detail.txt.tsv` line 180 carries the cut text; the only other multi-line row
(`layer order`) has a `show` pair and prints correctly. The reason sentence is right (verified,
F-2/check 5) but the reader sees an unchanged line. Fix: give m63 a `show: [original, "adds
app.enable(\"strict routing\");"]` pair in `examples/5.2/lab-b-manual-mutants.mjs` and
regenerate the table from the saved verdicts: edit the `to` cell in
`lab-b-mutants-detail.txt.tsv` (and its `-run1`) and run `mutants-report.mjs` on them; no
mutant needs re-running; rebuild 5.2.12.

### Nit

**N-1.** Six prose lines are longer than 90 characters, the rest of the chapter wraps at 90:
5.2.2:85 (98), 5.2.4:163 (109), 5.2.6:59 (92), 5.2.10:71 (91) and :72 (129), 5.2.13:6 (91).
Re-wrap in the named templates (`check-book` does not flag prose width).

**N-2.** 5.2.5:345-350 prints `tsc` output folded at 86 characters (`typed-request-wrong-output.txt`)
without saying so; a reader running the command sees two long lines. Add "(lines folded)" to
the command line comment or to the sentence before it (+2 words).

**N-3.** 5.2.6:274 says "All six answers equal: status, type and body", but the content type
is compared and not printed (the example's header says so). Say "status and body printed;
the content type was compared too".

**N-4.** The six exercise boxes (5.2.14:89-111) are one line each ("`ex-v2/`: `/v2` beside
`/v1`, `{ data, next }`"): the task statement lives in the starter file. Name the file and the
check command in each box ("edit `examples/5.2/exercises/ex-v2/versions.mts`; run `bash
examples/5.2/exercises/run-all.sh`"); the intro sentence already gives the command, so +0
words if the file names replace the section references.

**N-5.** `examples/5.2/lab-a-differences.mts` line 58 is 98 characters (the rule is 90 for
code; `check-book` checks book blocks only). The other long lines in `examples/5.2` are in
tooling (`*-mutants.mjs`, `probe-*.sh`, `plan-probes/`), not printed code.

## Teaching quality (check 1)

Steps 1 and 7 (the 5.1 review's F-4) are met in every core section: step 1 is a symptom in
5.2.2 (the HTML stack page), 5.2.3 (a client waits, a socket closes, a process exits), 5.2.4
(`?limit=0x10` becomes 16), 5.2.5 (`qty + 1` is `"21"`), 5.2.6 (a test needs a server), 5.2.7
(the second app answers the first one's order), 5.2.8 (every route 404s), 5.2.9 (slow, or
blind to the wiring), 5.2.10 (a route without `validate` accepts anything); step 7 is a saved
broken run in all nine (`error-arity`, `headers-swallowed`, `broken-limit`, `generics-lie`,
`service-reads-req`, `shared-store`, `bad-prefix`, `stub-lies.test.mts`, `forgot-validate`). Step 6
is present in 5.2.2, 5.2.3, 5.2.4, 5.2.8; thin in 5.2.6 and 5.2.9. Step 9 appears as one
"Trade-off / Testing / Security" paragraph in each; 5.2.8 and 5.2.7 have trade-off only.
Bullets and tables are under 4% of the core sections' lines. The forward references are
marked as sections ("Section 5.2.8" in 5.2.7:207) and listed by check-refs. No API is
invented: every method I did not read in the source was run (`listRoutes()` 5.1.10;
`req.query` setter; `res.destroy`; `app.router.stack` is flagged internal). Terms:
F-4 and F-11 are the gaps. Part 05 plan consistency: Nest is a pointer only (5.2.15 Q10, 5.2.16:13
and :534); no DTO, decorator, provider or pipe is taught; 5.4, 5.5 and 5.7 are named once or
not at all; `expressjs.com` and `docs.nestjs.com` are quoted nowhere. The plan's obligations
O1-O16 are paid where the plan says (O1: 5.2.2/5.2.3 and exercise 6's row with `requestId`
`ex-6`; O4 and the correction of the cause in 5.2.3; O6 5.2.4; O7 5.2.5; O8 5.2.6/7; O9/O10/
O11 Lab A and `probe-lab-a-survivor.sh`; O12/O13/O15 Lab B; O14 Lab B `service.mts`); O16 is
over-paid (F-14).

## Summary table

| ID | Sev | Section / file to fix | Problem | Words |
| --- | --- | --- | --- | --- |
| F-1 | major | templates 5.2.02, .03, .04, .08, .10 | `::: version` boxes missing in five core sections | +150 |
| F-2 | major | `compose/create-app.mts`, template 5.2.07 (and 5.2.08) | `createApp` enables a no-op `strict routing`; case setting reaches the mount only | +65 |
| F-3 | major | `lab-a-mutant-reasons.tsv`, template 5.2.11 line 1433 | 5 of 9 "equivalent" Lab A survivors are observable (message; client cursor) | 0 |
| F-4 | major | templates 5.2.04, 5.2.05, glossary | Zod `.transform`/`.pipe`/`.default`/`z.NEVER`/`ctx.issues.push` undefined | +60 |
| F-5 | minor | template 5.2.11, `lab-a-differences.mts` header | Lab A survivor and mutant commands do not reproduce at HEAD; book silent | +35 |
| F-6 | minor | template 5.2.08 | label "baseUrl + route.path" vs Lab B `accessLog` (`route.path` only) | +25 |
| F-7 | minor | template 5.2.04 | `NaN` beside `"limit":null` | +6 |
| F-8 | minor | template 5.2.04 | no "Not run" line (qs depth, strictDepth, throwOnLimitExceeded) | +20 |
| F-9 | minor | template 5.2.03, `key-template.md` | "answers anyway throws" too broad; D69 wrong | 0 |
| F-10 | minor | `key-template.md` note 5 | 97 words (< 100) | 0 (key) |
| F-11 | minor | template 5.2.09, glossary | "stub" undefined | +20 |
| F-12 | minor | template 5.2.01 | prerequisites incomplete | +10 |
| F-13 | minor | template 5.2.03 | `NODE_ENV` named for the `env` setting | +8 |
| F-14 | minor | template 5.2.12 | "a framework resolves these" three times (O16: once) | -9 |
| F-15 | minor | `lab-b-manual-mutants.mjs`, `lab-b-mutants-detail.txt.tsv` | m63 row prints an unchanged-looking mutation | 0 |
| N-1 | nit | templates 5.2.02, .04, .06, .10, .13 | six prose lines over 90 characters | 0 |
| N-2 | nit | template 5.2.05 | folded `tsc` output not disclosed | +2 |
| N-3 | nit | template 5.2.06 | "type" compared, not printed | +3 |
| N-4 | nit | template 5.2.14 | exercise boxes name no file | 0 |
| N-5 | nit | `lab-a-differences.mts:58` | 98-character code line | 0 |

## Needs author decision

(The standing delegation applies: the recommended option is taken unless the author says
otherwise.)

1. **F-1 scope.** Recommended: all five boxes (+150 words). Cheaper: 5.2.2, 5.2.3, 5.2.4
   only (+90).
2. **F-3.** Recommended: relabel five rows from the saved `.tsv` and change the sentence to
   "four equivalents, nine untested inputs" (no test changes, no number in the key moves).
   Alternative: add three Lab A tests (message of `?limit=` and `?limit=1000`; a hand-built
   cursor), which moves `npm test` to 659/672 and needs the Lab A probes re-run from commit
   586876d.
3. **F-6.** Recommended: change the 5.2.8 sentence (the lab file is 5.1's). Alternative:
   `access-log.mts` logs `${req.baseUrl}${req.route.path}`, one more test, Lab B mutants
   re-run (about 7 minutes).
4. **F-5.** Recommended: one sentence in 5.2.11 (as D45(b) did for 5.1.11). Alternative:
   point the two scripts at `chapter-state` copies, as 5.1's review suggested.

## Not verified

- Lab A's mutant table (259 generated, 217 run) was not re-run in full: it needs the Lab A
  commit and about 10 minutes; I ran one Lab A mutant from `git archive 586876d` and read the
  survivors against the code. The exercise-mutant report (153 listed) and Lab B's full
  table were not re-run; 17 Lab B mutants were, all equal.
- 5.2.12:1040-1041 ("A first pass, not saved, left 14; eight were untested inputs") and D71's
  "32 survivors" first pass are not saved and cannot be checked; the book says "not saved".
- The ten-run repeat blocks (`pass 71`, `pass 63`, idle and under load) were checked as one run
  each plus the saved files, not as 20 runs.
- The Express guides and Nest docs (blocked, 403): only the "recalled, verify at" lines exist.
- The site's `npm test` was not run.

## Process hygiene

No process, file or temp directory of mine is left in the repository: `pgrep -f
'^[^ ]*node .*examples/5.2/'` printed nothing after the last probe; no `.heapsnapshot`; `git
status --short` showed nothing but this file. Loose files I made under `/tmp/claude-0/` were
removed; the scratchpad (a copy of `acme-orders` pieces, a copy of `examples/5.2`, a `git
archive` of 586876d, and symlinks to `node_modules`) remains outside the repository.

## Resolution

Fix pass 2026-12-30 on `claude/part-05` (Node.js 26.14.0). All 20 findings fixed, none
declined. The four "needs author decision" items were taken at the recommended option under
the standing delegation (F-1 all five boxes, F-3 relabel, F-5 one sentence, F-6 prose). Every
text fix was made in `examples/5.2/templates/` or `examples/5.2/key-template.md` and the
sections rebuilt with `build-section.mjs` and `build-key.mjs`; closed 5.1 sections are
byte-identical. Decisions D77 to D82 in `course/decisions.md` record the pass and correct D55,
D67, D69, D71 and D72 (never rewritten). Chapter prose 5,976 words (cap 7,000); 5.2.16 stays
at 1,410 (hard stop 1,450). 5.2.4 (370) and 5.2.8 (300) pass their plan ceilings (335, 281)
because the review's own fixes land there (D77).

| Finding | Status | Where | What changed |
| --- | --- | --- | --- |
| F-1 | fixed | templates 5.2.02, .03, .04, .08, .10 | Five `::: version` boxes: Express 5.3.0 / `router` 2.3.0 `fn.length` rule and Express 4.22.3 (5.2.2); `finalhandler` 2.1.1 and `body-parser` 2.4.0 line numbers (5.2.3); Express 5 `simple` default, `qs` 6.17.2 `arrayLimit` 20 and `parameterLimit` 1,000 (README), `allowPrototypes: true` (5.2.4); `router` 2.3.0 lines 414 and 444, a mount is never strict (5.2.8); `listRoutes()` (5.2.10). |
| F-2 | fixed | `compose/create-app.mts`, `prefix.mts` (+ output twice), templates 5.2.07, .08, .12 | `app.enable("strict routing")` removed from the printed `createApp` and replaced by a two-line comment; 5.2.7 says the case setting makes the mount path case sensitive and nothing inside it; `prefix.mts` has a fifth path `/v1/ORDERS/A-1` (200 under all three settings, saved twice, identical); 5.2.8 carries the `router` 2.3.0 reason in its box; 5.2.12 now says "Like Section 5.2.7's example". Ten dependents re-run twice, outputs equal to the saved ones (`compose`, `real-vs-fake`, `no-socket`, `with-server`, `no-server`, `stub-lies`, `clinic`, `bad-prefix`, `two-versions`, `shared-store`). D78. |
| F-3 | fixed | `lab-a-mutant-reasons.tsv`, `lab-a-mutants-output.txt` (+ run1), template 5.2.11, D71 correction | Five rows relabelled "observable but untested" (message differs for `?limit=` and `?limit=1000`: `Too small` / `Too big`; a hand-built cursor pages differently, read from the code); both reports regenerated from the saved `.tsv` verdicts with no mutant re-run; 5.2.11 says "four equivalents, nine untested inputs, two default sizes, five cleanup lines". No test added; no number in the key moves. The old split appeared only in 5.2.11's template and D71 (grep). D79. |
| F-4 | fixed | templates 5.2.04, .05, glossary | Sentences after `query-coerce` (`.transform(Number)`, `.pipe(schema)`, `.default(20)`) and after `validate-basic` (`ctx.issues.push`, `z.NEVER`), checked against Zod 4.6.7's typings and the saved run; two glossary rows. |
| F-5 | fixed | template 5.2.11, headers of `probe-lab-a.sh`, `probe-lab-a-survivor.sh`, `probe-lab-a-mutants.sh`, `lab-a-differences.mts` | 5.2.11 says the two scripts read the live tree and reproduce only from `git archive 586876d`; headers name the commit and what HEAD prints; `lab-a-differences.mts` now says it reproduces at HEAD (checked: `diff` empty). D80. |
| F-6 | fixed | template 5.2.08 | Prose changed (the review's option): Lab B's `accessLog` (Section 5.1.12) logs `route.path` alone, so a `/v1` and a `/v2` mount would share a label. The lab file and its tests are unchanged. The review cited Section 5.1.11; the file is printed in 5.1.12 (checked with grep). |
| F-7 | fixed | template 5.2.04 | "(JSON writes `NaN` as `null`)". |
| F-8 | fixed | template 5.2.04 | "Not run: `qs` `depth`, `strictDepth` and `throwOnLimitExceeded` ...; the `arrayLimit` default of 20 is read there". |
| F-9 | fixed | templates 5.2.03, `key-template.md`, D81 | "sends a header or a body anyway throws" (5.2.3); cheat sheet "body or header again", checklist "never a second body", note 4 "sends a body or header anyway throws", all word-neutral; D69 corrected by a dated entry. |
| F-10 | fixed | `key-template.md` | Note 5 gains "under both settings" (true: `status: 200` is 500 with `NODE_ENV` unset and `production`); four words dropped from notes 4 and 10. By the D44 count the ten notes are 100, 100, 101, 100, 100, 103, 100, 104, 101, 102; 5.2.16 stays at 1,410. |
| F-11 | fixed | template 5.2.09, glossary | "stub" defined at first use (records calls, little logic; a fake has working logic; test doubles are Chapter 10.2); glossary row. |
| F-12 | fixed | template 5.2.01 | Prerequisites add 5.1.3, 5.1.5, 5.1.10, 1.2.5 and 4.11.12. |
| F-13 | fixed | template 5.2.03 | "the app's `env` setting, which starts as `NODE_ENV`, is `production` (line 160)". |
| F-14 | fixed | template 5.2.12 | "a framework resolves them for you (Chapter 5.3)" removed; 5.2.7 says it, 5.2.10 forwards by name. |
| F-15 | fixed | `lab-b-manual-mutants.mjs`, `lab-b-mutants-detail.txt(.tsv)` and run1 twins, `lab-b-mutants-output*.txt` | m63 has a `show` pair, so the table prints "adds `app.enable("strict routing");`"; the saved verdict files changed in that one cell, both reports regenerated; no mutant re-run; `list` prints the same text. |
| N-1 | fixed | templates 5.2.02, .04, .06, .10, .13 | The six prose lines re-wrapped; a script over the built sections finds none over 90 characters outside code. |
| N-2 | fixed | template 5.2.05 | "fails `tsc` (output lines folded)". |
| N-3 | fixed | template 5.2.06 | "status and body are printed, and the content type was compared too". |
| N-4 | fixed | template 5.2.14 | Each exercise box names its starter file; the intro names the `check-*.mjs` beside it. 137 words (ceiling 140). |
| N-5 | fixed | `lab-a-differences.mts` | The 98-character line re-wrapped (output unchanged). |

Gates after the fixes: `check-book` 678 files, no problems; `check-refs` 4194 references, 0
broken; `npm run typecheck:examples` both ok; acme-orders `npm run typecheck` exit 0; `npm
test` 669 pass; `node --test server/test/` 287; `node --test api-express/test/` 76; both
`build-section.mjs --check` (5.1, 5.2) 0 not equal and both `build-key.mjs --check` equal;
both `check-blocks.mjs` 0 problems (5.2: 16 sections, 89 code blocks, 61 text blocks, 1065
text lines); site `npm test` 14 pass.
