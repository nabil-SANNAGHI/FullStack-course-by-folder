# Review — Chapter 5.4 Controllers, DTOs & Validation with Standard Schema

Reviewed 2026-12-30 on branch `claude/part-05` (HEAD 9573f73, "Section 5.4.16"),
Node.js 26.14.0 (`source /opt/nvm/nvm.sh && nvm use 26`; `node -v` printed `v26.14.0`),
`@nestjs/common`, `core`, `platform-express`, `testing` 12.8.0, `zod` 4.6.7,
`class-validator` 0.15.1, `class-transformer` 0.5.1, `@nestjs/mapped-types` 12.0.2,
`reflect-metadata` 0.2.2 and `rxjs` 7.8.2 from the repository's own `node_modules`, Linux,
root. The reviewer edited no book, example, acme-orders or course file; the only file
written in the repository is this one (`git status --short` was empty before this file and
after every probe). All scratch work lives in the session scratchpad
(`.../scratchpad/r54`: a copy of `scripts/`, `examples/`, `course/`, `book/`, `site/` and
`acme-orders` with `web` and `web-next` copied for `npm test`; `.../scratchpad/laba`: a `git
archive` of commit a9aa099, Lab A, for the Lab A runs; filtered copies of the author's
three mutant probes with an id filter; four tiny scratch Nest programs, deleted after the
run). Everything that binds a port ran one thing at a time (port 0, or 3725 to 3730 through
the chapter's own demo scripts); the mutant samples ran one mutant after the other, never
two probes in parallel; nothing was started with `pkill`.

Verdict: **ready after fixes** (one blocker, three major, thirteen minor, seven nit). The
evidence base is mostly strong: every saved output I re-ran byte for byte printed again
(27 of 29 example outputs, the quiz, the six exercise checks, both lab demos, both lab test
runs, the Lab B differences table); `npm test` gives 669 then 77 registered (64 pass, 13
skipped), `typecheck` exits 0, `server` 287, `api-express` 76, the site's `npm test` 14;
59 of the mutants I re-ran, one at a time, gave the saved verdict; every number in the
prose named in the review brief matches its saved report; every Nest claim I checked
against the 12.8.0 source says what the text says, with the three exceptions below. What is
open: **B-1, the book prints a TypeScript compile error as the output of two Lab B
examples** (the saved files are not program output), and **three teaching errors in the
text and the key** that a senior interviewer would catch (`@Res()` "loses the interceptors";
the key says `transform` and `whitelist` both drop an unknown key, and that a
`StreamableFile` turned objects into NDJSON). B-1 is a re-save of two files and a rebuild;
the three majors are one sentence each. Nothing blocks 5.5, but B-1 and F-1 to F-3 must be
settled before the chapter is marked complete.

Counts: blocker 1, major 3, minor 13, nit 7 (24 findings).

Word budget (state for the fix pass): `node scripts/word-count.mjs --sections` gives
**5,939** prose words for Chapter 5.4 (D121 rule: at or below 6,300 before review: met;
cap 7,000; at or below 6,950 after the fix pass): **1,061 free** under the cap. Applying every
text fix below adds about 150 words outside the key (F-1 +25, F-4 +10, F-8 +12, F-9 +30, F-15
+4, F-16 0, N-1 +25, N-2 +12, N-5 +5, N-6 +8, N-7 +6, others 0), ending near 6,090, so about
860 stay free. No section passes its plan ceiling: 5.4.5 is 312 of 367 now and about 349 with
F-1 and N-2 (take the shorter N-2 option if it passes 360); 5.4.11 is 382 of 443 and about
412 with F-9; 5.4.12 is 362 of 421. **5.4.16 is 1,446 of its 1,450 hard stop (4 free)**:
F-2 (+3), F-3 (+6) and F-5 (0) are the only text changes to the key and together add 9, so
**the key fix must also cut at least 5 words** (candidates named in F-3); F-14 touches the key
and is word-neutral. 5.4.2 to 5.4.15 and 5.4.16 are generated files: every text fix is made
in `examples/5.4/templates/` or `examples/5.4/key-template.md` (named per finding) and
`build-section.mjs` / `build-key.mjs` re-run (`--check`); a printed example is fixed in its
own file, never in the book. Line numbers below are of the generated book files unless a
template or another file is named.

## Checks run and results

1. **Gates.** `node scripts/check-book.mjs`: "710 files checked, no problems".
   `node scripts/check-refs.mjs`: "4400 reference(s), 0 broken, 167 forward" (the forward
   notes of 5.4 are Chapter 5.5, 7.4 and Part 08, all planned in `course/outline.md`).
   `npm run typecheck:examples`: all three tsconfigs "ok". Builders:
   `build-section.mjs --check` prints "equal" for all sections of 5.1, 5.2, 5.3 and 5.4,
   `build-key.mjs --check` "equal" for the four keys, `examples/5.4/check-blocks.mjs` "16
   sections, 55 code blocks, 57 text blocks, 1028 text lines; 0 problems" (**which does
   not catch B-1**: it proves a printed block equals its saved file, not that the saved file
   is program output). In a scratch copy of `acme-orders` (HEAD): `npm test` prints **669**
   pass, then `tests 77, pass 64, fail 0, skipped 13` (two summaries); `npm run typecheck`
   exit 0; `node --test server/test/` **287**; `node --test api-express/test/` **76**; in a
   scratch copy of `site/`, `npm test` **14** pass (the duplicate glossary ids of D160 are
   gone).
2. **Re-runs under Node 26.14.0, one at a time, diffed against the saved output.** After one
   `tsc -p examples/tsconfig.nest.build.json` (what `run-nest-example.mjs` does), each
   compiled example run and compared with its `*-output.txt`: **equal** for abort,
   bad-input, bind-guard, body-parser, class-dto, class-serializer, clinic, coded-pipe,
   error-shapes, import-type, leak, limit-compare, mapped, params, parse-pipes, paths,
   response, routes, schema-or-class, schema-pipe, serializer, shapes, status,
   streamable, streaming-body, versioning and `lab-b-differences.mts` (nine rows, DIFF
   rows as saved). **Different: `express-settings-output.txt` and
   `dto-comparison-output.txt`** (B-1). Also equal: `quiz/quiz.mts` (nine lines),
   `exercises/run-all.sh` (the whole file: six FAIL, six PASS, `children left alive: 0`),
   `lab-b-demo.sh` (ports 3728-3730; the script prints its own `$` line), `lab-a-demo.sh`
   (ports 3725-3727, from a `git archive` of a9aa099 and also at HEAD: the demo does not
   touch the export), `lab-a-tests-output.txt` (46 from the Lab A archive),
   `lab-b-tests-output.txt` (the `fold` pipeline), `probe-reading.sh` (zod.dev and three
   READMEs 200; standardschema.dev 000, proxy 403). Not re-run: the repeat blocks (ten runs
   idle and under load; I ran the suite once through `npm test`), `probe-lab-a-hang.sh`,
   `probe-lab-b-hang.sh`, `probe-lab-a-survivors.sh`, `probe-lab-b-survivors.sh`, the
   whole mutant reports (sampled, see 5 to 7), the exercise mutant report (sampled), the
   guard `sed` block of 5.4.11 and `plan-probes/`.
3. **Claims against saved outputs and the 12.8.0 source (46 checked).** Every `file:line`
   citation of the chapter is exact: `route-params.decorator.js:21-28` (the stored
   `{ index, data, pipes, schema }`), `standard-schema-validation.pipe.js:85` (`transform`
   returns `result.value` or the input) and `:75-86`, `router-execution-context.js:232-235`
   (`getParamValue`: no pipes, value untouched), `standard-schema-validation.pipe.d.ts:45`
   (`maxErrorMessagesLength` default `1_000_000`), `parse-int.pipe.js:45-48` (`/^-?\d+$/` and
   `isFinite`, then `parseInt`), `default-value.pipe.js:22-26` (null, undefined **and NaN**,
   see N-5), `base-exception-filter.js:25-37` (an object response is sent as is),
   `http.exception.js:128`, `standard-schema-serializer.interceptor.js:154-156` and `:176`
   (`Serialization failed: ...`), `class-serializer.interceptor.js:82-87` (no `type`:
   `classToPlain` of whatever arrives). The source also confirms the 5.4.5 failure rows:
   `common/file-stream/streamable-file.js:15-36` (before the first byte: `statusCode = 400`,
   `res.send('Bad Request')`, error logged not sent; after headers: `res.destroy()`), the
   `type` default `application/octet-stream` and, in
   `core/router/streaming-body.js:142-148`, the content type from the first chunk (string
   `text/plain`, bytes `application/octet-stream`, anything else NDJSON). Versions agree
   with `course/versions.md` rows 14, 33, 541, 548 (Nest 12.8.0, Zod 4.6.7, class-validator
   0.15.1 and class-transformer 0.5.1) and `probe-versions-output.txt`; `@nestjs/mapped-types`
   12.0.2 is installed exactly but has no `versions.md` row (F-11).
4. **Numbers.** Lab A 34 -> 46 tests (controller 8 + binding 3 + service net +1 = 12;
   5.4.11:7); Lab B 46 -> 64 with 13 skipped (18 new: `store-exports` 2, `host-settings` 5,
   `contract` 11; 77 registered); the first `npm test` summary 669 in 5.4.11 and 5.4.12. Lab A
   mutants **89** candidates, 14 skipped (10 do not parse, 4 type position), **75** run = 63 +
   1 + 1 hung + **10 survived** (the saved tsv: 64 killed, 1 hung, 10 survived, 14 skipped);
   Lab B **122** candidates, 16 skipped, **106** run = 79 + 4 + 1 hung + **22 survived** (83
   killed + 1 + 22; I counted the 22 survivor rows one by one against the report: 3 Lab A
   fields, `StoreCloser.store`, the form-body `bodyParser` (generated and manual: 3), the
   join, the slice, `@HttpCode`, the decorator order, `@Injectable()`, `.pause()`, the skip
   reason, 3 cases moved, `list: true`, 3 cleanups, 1 limit argument = 22); "two of Lab A's
   ten survivors died here, eight live" is right (g7 `await` and m36 `toUpperCase()` died,
   the other eight live: g1, g14, g15, m13, m14, m15, m17, m38); exercises **103** candidates,
   12 skipped, **91** run = 87 killed + **4 survived** (routes.mts:13, leak.mts:54 twice and
   :63; `exercise-mutants-detail.txt` and the per-exercise lines 5 + 9 + 22 + 18 + 6 + 27 =
   87 of 6 + 9 + 22 + 18 + 6 + 30 = 91). Word counts: **5,939** = the sum of the 16 rows of
   `word-count.mjs --sections` (189, 326, 320, 313, 312, 328, 408, 359, 313, 294, 382, 362,
   214, 128, 245, 1,446); each section is under its plan ceiling; the key is **1,446** of
   1,450 (the brief's figure); the ten interview notes count 107, 100, 100, 100, 100, 102,
   101, 100, 100, 100 by the D44 rule (whitespace split, bold heading included).
5. **Lab A mutants, 16 re-run one at a time** (the author's `probe-lab-a-mutants.sh` with an
   id filter, over the a9aa099 archive): g1, g7, g14, m13, m15, m17, m36, m38 survived; g13,
   g17, m1, m5, m21, m37 and m58 (only another file) killed; m59 hung (exit 124), all as saved.
   At HEAD (Lab B tree) g7, m1 and m36 give the same verdicts with the line numbers moved by
   one (F-9). **All equal.**
6. **Lab B mutants, 26 re-run one at a time** (same harness over the HEAD tree): g1, g14,
   g27, g48, m6, m9, m10, m12, m13, m32, m44 survived, m48 and m52 survived as "counts only
   (pass 11 -> 10, skipped 13 -> 14; pass 11 -> 8)", m56 survived; g31, g34, g44, g46, g53,
   m16, m20, m24, m25, m34, m43 killed; g3 hung (exit 124, 2 folders left). **All 26 equal the
   saved verdict**, including the hang and the two "counts only" rows.
7. **Exercise mutants, 17 re-run** (the author's probe with an id filter): g2, g3, g14, g19,
   g23, g39, g45, m1, m10, m20, m30, m40, m50 killed; g1, g46, g48, m48 survived (the four
   survivors). **All equal.** The survivor reasons read against `solutions/` ("Unreachable",
   "Not observable") are true.
8. **Interview, quiz, key.** Ten interview questions each with a follow-up (8-12 allowed),
   nine quiz items (8-10), answers only in 5.4.16 (5.4.15 prints the program and says "Predict
   first"); six exercises (two guided, two independent, two challenge), six full solutions
   printed from `solutions/` (`check-blocks` equal). The quiz answers equal the saved
   `quiz-output.txt` and my re-run line by line (201, `text/html; charset=utf-8`, `one
   export`, `string`, 201, 7, `limit 101`, `ref,extra`, `{"id":"u1","passwordHash":"s3"}`);
   the **explanations** of 8 (F-2) and of the matching interview notes 5 and 8 (F-3, F-2) and 9
   (F-5) carry the issues below; notes 1 to 4, 6, 7 and 10 trace to their named output
   files. The grep block in the key (eight `grep -E` lines) prints exactly the saved lines.
9. **Plan facts that did not reproduce (D121-D160).** (a) class-transformer 0.5.1 date: the
   registry says `time["0.5.1"]` = 2021-11-22T19:04:09Z and `modified` = 2022-12-09 (my own
   `npm view class-transformer time --json` through the proxy, today; class-validator 0.14.0
   is 2022-12-09T18:06Z, which explains the `modified`); **the book is right** (5.4.8:236 "no
   release since 2021-11-22", glossary row, `versions.md:548`), and the Part plan is not (F-12).
   (b) D126 against D150-D154: the plan and D126 say settings made after `NestFactory.create`
   do nothing for `case sensitive routing`, `strict routing`, `x-powered-by` and `etag`;
   D150 found that `x-powered-by` is off either way. **The book says what happened**
   (5.4.12:241-244; glossary row; `nest-host.mts` hands an `express()`), and my re-run of
   `express-settings.mts` prints it (`after create /echo 200, x-powered-by null, /Echo 200,
   /echo/ 200` and `on the express() handed over /echo 200, x-powered-by null, /Echo 404,
   /echo/ 404`); **but the saved output the book prints for that example is a compile error**
   (B-1), and the plan still carries the superseded claim (F-13). (c) D145: `?limit=abc` with
   `Number(limit)` is `200` and `null`, not a 500: the book says so (5.4.9:169). (d) D127:
   11 pass and 13 skipped, not "the suite passes": the book, the glossary row and the key say
   11 and 13. (e) D129 (a bare `Readable` and async generators stream) is in the 5.4.5
   version box with its run. (f) D141's "headers already sent" cause is stated as the status
   being 200 in the run; confirmed by the source (`streamable-file.js:21-30`).
10. **Processes and files.** `pgrep -af 'serve-nest|examples/dist|api-nest|run-nest-example|
    probe-'` printed nothing after every probe and prints nothing now; no `examples/dist` in
    the repository; no `leak-*` folder in `/tmp`; `git status --short` is empty before this
    file. `acme-orders/dist/` and `acme-orders/api-nest/dist/` exist and are git-ignored (made
    by the authors' runs; I built only in scratch copies).

## Findings

### Blocker

**B-1. 5.4.12 prints a TypeScript compile error, twice, as the "output" of two examples.**
Location: 5.4.12:300-304 (`$ node scripts/run-nest-example.mjs examples/5.4/express-settings.mts`)
and 5.4.12:840-844 (`$ ... examples/5.4/dto-comparison/dto-comparison.mts`); both print
```
examples/5.4/body-parser.mts(44,23): error TS2300: Duplicate identifier 'type'.
examples/5.4/body-parser.mts(49,13): error TS2300: Duplicate identifier 'type'.
run-nest-example: tsc exited 2
```
Source files: `examples/5.4/express-settings-output.txt`, `express-settings-output-run1.txt`,
`dto-comparison-output.txt`, `dto-comparison-output-run1.txt` (mtime 08:06; `body-parser.mts` was
fixed at 08:10, and only its own output was re-saved: `probe-lab-b.sh:31-35` runs the three
examples together, so the three files were once saved from the same broken tree and the
probe's own "identical" check cannot see that both runs failed the same way). Why it matters:
the section teaches from these two runs. Step 2's first paragraph (5.4.12:241-244: "Case and
slash sensitivity do nothing after `create`, while `x-powered-by` is off either way") and
Step 5's ("Messages differ by library; only `transform` returns an instance", 5.4.12:732-733)
have no printed evidence; the reader sees a compiler error that contradicts the prose, which
is also the rule "never guess output" broken in the other direction (D150 and D154 cite these
files as "(two runs equal)" evidence). Evidence: my re-run (compile once, run the compiled
file) prints the two real outputs, twice identical for `express-settings`:
```
after create                   /echo 200, x-powered-by null, /Echo 200, /echo/ 200
on the express() handed over   /echo 200, x-powered-by null, /Echo 404, /echo/ 404
```
and for `dto-comparison` four bodies (`empty object`: schema 4 messages with a `path:` prefix
against class 6 messages; `ref is a number`: `ref: Invalid input: expected string, received
number` against two class messages; `bad line`: `lines.0.sku: Too small: expected string to
have >=1 characters` and `lines.0.quantity: Too small: expected number to be >0` against `lines.0.sku
must be longer than or equal to 1 characters` and `lines.0.quantity must not be less than
1`; `extra key`: both 201, `{"keys":["ref","tenantId","currency","lines"],"instance":false}`
for the schema and `"instance":true` for the class). Longest line 85 columns, so the 90-column
rule holds. Fix: re-run both commands twice (`node scripts/run-nest-example.mjs ...`), save
`-output.txt` and `-run1.txt` for each, check they are identical, rebuild with
`node examples/5.4/build-section.mjs 5.4.12` and `--check`. No prose change is needed; Step 5
should still say once what the run shows (the schema's messages carry the path, the class's do
not; only the class route returns an instance), about +0 to +15 words. Add a tooling guard so
this cannot recur: in `examples/5.4/check-blocks.mjs` (and the 5.1 to 5.3 copies), fail a
`text` block whose first line is a `run-nest-example` command and which contains `error TS` or
`tsc exited` (the survivor reports legitimately print `typecheck exit 2`, so match
`: error TS` only on the lines straight after the `$` line). **Needs author decision** only
for the guard (recommended: add it; it is the one gap that let a printed compile error
through four gates); the re-save is not a decision.

### Major

**F-1. 5.4.5:198-199 says `@Res()` "loses the interceptors"; in 12.8.0 the interceptors
still run, they just cannot change what the handler already sent.** Location: 5.4.5:198-199
("`@Res()` with `pipeline` (Section 4.4.7) gives full control and loses the interceptors",
unhedged) and 5.4.4:166-168 ("recalled and not run, loses interceptors (Chapter 5.5; verify at
docs.nestjs.com/controllers)", hedged). Evidence, source: `core/router/router-execution-context.js:134`
wraps the handler call in `interceptorsConsumer.intercept(...)` whatever the parameters are;
`:162` and `:568-571` define `isResponseHandled` (`@Res()` or `@Next()` without `passthrough`),
which only decides whether Nest sends the return value (`:379`). Evidence, run (scratch program,
not saved: an interceptor that records "before" and "after" and maps the result to
`{ wrapped }`, on a controller with three routes): the plain route answers 200
`{"wrapped":{"a":1}}` and the log reads `before,after`; the route with `@Res()` and
`@HttpCode(202)` that calls `res.json({ own: true })` answers **202** `{"own":true}` with the
log `before,after` (the interceptor ran, its mapping was discarded, and `@HttpCode` was honoured);
the route with `@Res({ passthrough: true })` answers 202 `{"wrapped":{"a":1}}`. So the
sentence teaches a wrong cause for a point an interviewer asks about ("does `@Res()` skip
interceptors?"), and a reader who believes it may drop an audit interceptor from a streaming
route. Fix, option A (recommended): save the probe as `examples/5.4/res-interceptor.mts` (the
program above, port 0, run twice by `probe-streaming.sh` or a small `probe-res.sh`) and print it
in 5.4.4 or in the 5.4.5 trade-off paragraph, with: "`@Res()` with `pipeline` (Section 4.4.7)
gives full control; interceptors still run around the handler, but the reply is already sent, so
they cannot change it." (+25 words in the template of 5.4.5, 312 -> 337 of 367) and in 5.4.4:166
"loses interceptors" -> "an interceptor cannot change the reply (run in Section 5.4.5)" (0).
Option B: keep the docs' wording but mark both occurrences "recalled, not run; the 12.8.0
source runs interceptors either way (`router-execution-context.js:134`)". **Needs author
decision**; recommended: A.

**F-2. The key says `transform` and `whitelist` together strip an unknown key; `transform`
alone keeps it (the chapter's own `class-dto-output.txt`), and `whitelist` alone strips.**
Location: 5.4.16:541-544 (interview note 8: "the default pipe kept `extra` in a plain object,
`transform` made an instance, both dropped the key") and 5.4.16:100 (quiz answer 8: "Without
`transform` and `whitelist` an unknown key stays"); the cheat sheet line "Class ValidationPipe:
transform + whitelist" (5.4.16:28) and the summary ("class-validator needs `transform` and
`whitelist`", 5.4.16:11) are the same idea. Evidence: `class-dto-output.txt` rows `transform ->
201 {"instance":true,"keys":["ref","qty","extra"]}` and `transform+whitelist -> ... "keys":["ref","qty"]`
(and 5.4.8:103-104 says "only `whitelist` stripped it"); my scratch run of one `ValidationPipe`
per option set on `{ ref, qty, extra }`: `whitelist` only -> `ref,qty` (plain object), none ->
`ref,qty,extra`, `transform` only -> `ref,qty,extra` (instance), both -> `ref,qty` (instance).
"Both dropped the key" reads as "`transform` and `whitelist` each dropped it", which is false
for `transform` and is a mass-assignment error (the very risk 5.4.6 teaches). Fix (template
`examples/5.4/key-template.md`, word-neutral to +3): note 8 -> "the default pipe kept `extra` in a
plain object, `transform` made an instance that kept it, `whitelist` dropped it" (+2); answer 8
-> "Without `whitelist` an unknown key stays, `transform` or not (5.4.8)." (+1). Keep the cheat sheet
and the summary line: they say what to turn on, not what strips. **Not an author decision.**

**F-3. Interview note 5 says "Return a `StreamableFile`; objects became NDJSON lines"; objects
became NDJSON only as a bare async generator, and a `StreamableFile` of objects answers 400
`Bad Request`.** Location: 5.4.16:513-520 (note 5; the "normal 400" at :515 also disagrees with
5.4.5:86-88, which says "a plain-text 400 `Bad Request`, a shape no other failure has").
Evidence: `streaming-body-output.txt` (`objects -> 200 application/x-ndjson`) comes from a
handler that returns an **async generator** with no `StreamableFile` (the version box, 5.4.5:144-195); the
`StreamableFile` runs of `streamable-output.txt` all use string or `Buffer` chunks. My scratch run
of `new StreamableFile(Readable.from([{ n: 1 }, { n: 2 }]), { type: "application/x-ndjson" })`:
**400 `text/plain; charset=utf-8` `"Bad Request"`**; the source says why:
`platform-express/adapters/express-adapter.js:772` rejects a non-string, non-bytes chunk
(`A StreamableFile can only send string and Uint8Array chunks`, logged, not sent) and
`streamable-file.js:35-36` answers `Bad Request`. A reader who follows the model answer for the
interview question "how do you stream an export" builds a route that fails. Fix (key template,
+6): "Return a `StreamableFile` of strings (objects became NDJSON only as a bare generator,
`streaming-body-output.txt`, 5.4.5)" and "a normal 400" -> "a plain-text 400" (0). Cut at least 5
words elsewhere in the key to stay at or under 1,450 with F-2: for example "Obligations paid"
("A controller over a provider (5.4.2, 5.4.11)" -> "A controller over a provider (5.4.11)": -1) and
"(said, not measured)" in notes 5 and 6 (-3 each; the Trade-off sentences keep their "said, not
measured" in the other eight notes). **Not an author decision.**

### Minor

**F-4. "A query value becomes a number only with `@Type`" (5.4.8:105-106; glossary row
`class-transformer`, `course/glossary.md:12`) is not the whole truth.** Evidence: my scratch
run of a `ValidationPipe` over `Page` without `@Type` for `{ limit: "5" }`: with `transform: true`
alone 400 (`limit must be an integer number`, as the book implies); with `transform: true,
transformOptions: { enableImplicitConversion: true }` **200 `{"limit":5}`, number**. The chapter
runs only the `@Type` case, so "only" is an untested negative. Fix (5.4.8 template, +10 words):
"`limit` became 5 with `@Type(() => Number)`; `enableImplicitConversion` also converts (a reviewer
run, not saved here)" or, if the author prefers no unsaved claim, "became 5 here because of
`@Type(() => Number)`" (0 words); glossary row "only with `@Type`" -> "with `@Type`". **Needs
author decision**; recommended: the second, hedged-free wording (no new run, no new claim).

**F-5. Interview note 9 reads as if `errorHttpStatusCode` changed the `limit=1&limit=2` answer.**
Location: 5.4.16:557-558 ("`limit=1&limit=2` was 400 for the pipe, and the option
`errorHttpStatusCode` made it 422"). The saved 422 is `code/x` in `parse-pipes-output.txt` (a
different route with its own pipe instance). Fix (word-neutral): "... was 400 for the pipe; the
option `errorHttpStatusCode` gave 422 on its own route". **Not an author decision.**

**F-6. 5.4.5:10 cites Section 5.1.9 for "the contract's export is NDJSON"; 5.1.9 is "Express 4
versus Express 5" and never mentions the export.** `check-refs` cannot see it (the id exists).
The export contract case is 5.1.11 (`GET /orders/export is NDJSON of every order`, 5.1.11:167-173)
and the term is defined in 3.7.6 (glossary row `NDJSON`). Fix: "(Section 5.1.11)" (0 words; the
5.4.5 template). **Not an author decision.**

**F-7. The `patch` exercise cites 5.4.9 for a partial schema, a `coded` pipe and a guard test.**
Location: 5.4.14:179-180 and 5.4.16:205 (heading "**3. `patch`** (5.4.9)"); D159 says "5.4.14 does
the same". `coded()` and the guard test are 5.4.7 (5.4.7:160-222, :99-158); the partial schema is
Zod's `.partial()` (not taught in 5.4) or `PartialType` (5.4.8). Fix (templates `5.4.14` and the key,
0 words): "(Section 5.4.7)". **Not an author decision.**

**F-8. 5.4.12:848-849 says "each DIFF is a case Chapter 5.5 closes"; one DIFF row is not.**
`GET /orders` (Part 04 server `405 Allow POST`, Nest `200 keys:items`) differs because the Part 04
server has no list route and Nest does; the script's own header (`lab-b-differences.mts:5-7`) says
"or a route only Nest has". Fix (+12 words, 5.4.12 template): "each DIFF is a case Chapter 5.5 closes,
except `GET /orders`, a route only Nest has". **Not an author decision.**

**F-9. The Lab A blocks printed in 5.4.11 are Lab A's state and the book does not say so (the 5.1
F-3, 5.2 F-5 and 5.3 F-4 finding again, now milder).** Location: 5.4.11:541 and :588 (`npm run
test:nest`: 46), :655 (`git diff --stat 6f059d5 -- acme-orders`), :676-:700 (ten runs: `pass 46`),
and the mutant report line numbers (:741-). At HEAD, after Lab B, `npm run test:nest` prints 64 and
13 skipped, `git diff --stat 6f059d5` includes Lab B's twelve files, and the same mutants sit one
line lower (g7 is `orders.controller.mts:38` at HEAD against :37 printed). What does reproduce at HEAD: the demo
(`lab-a-demo.sh` equal), the verdicts of the three mutants I tried at HEAD (g7, m1, m36). Fix
(5.4.11 template, one sentence before the first block, +30 words): "The blocks below print Lab A's
state; at HEAD Lab B has replaced it (Section 5.4.12). To rerun them, unpack the Lab A commit
(`git archive a9aa099 acme-orders`) and run the scripts there." **Needs author decision** only if
the author prefers `chapter-state` copies to the sentence; recommended: the sentence (D118's choice
for 5.3).

**F-10. 13 glossary rows of 5.4.6, 5.4.7 and 5.4.11 are not in alphabetical order.** The
glossary header says "Keep rows sorted alphabetically by term". `course/glossary.md:687-699`
(`DTO class (Nest sense)`, `the three shapes ...`, `DTO versus entity ...`, `mapper`, `mass
assignment`, `pipe (Nest sense)`, `StandardSchemaValidationPipe`, `schema option and pipes option`,
`transform (pipe option)`, `exceptionFactory`, `binding level (parameter)`, `guard test`,
`route-order guard`) were appended as one block after `StreamableFile` and before
`structured logging`. The two renamed rows of D160 (`@Redirect`
decorator at :647, `route order (Nest sense)` at :664) are in place and the site test passes (no
duplicate id). Fix: move the 13 rows to their alphabetical places (0 words in the book).
**Needs author decision**; recommended: move them (the file's own rule).

**F-11. `@nestjs/mapped-types` 12.0.2 has no row in `course/versions.md`.** The 5.4.1 and 5.4.8 boxes
name it, `package.json:24` pins it, and `course/plans/part-05.md:542` lists it ("Named in 5.4"), but
`versions.md` (which CLAUDE.md names as the source of versions) has rows only for class-validator and
class-transformer (:548). Fix: add `| @nestjs/mapped-types | 12.0.2 | root devDependencies, examples
only (D130); run once in 5.4.8 | npm view @nestjs/mapped-types version |` after :548. **Needs author
decision**; recommended: add the row.

**F-12. `course/plans/part-05.md:541` still says class-transformer 0.5.1 was published 2022-12-09
(twice on that line: "0.5.1 (2022-12-09)" and "no release since 2022-12-09").** The registry says
2021-11-22 (see check 9a; my `npm view class-transformer time --json`: `"0.5.1":
"2021-11-22T19:04:09.677Z"`, `"modified": "2022-12-09T18:09:10.473Z"`). D132 corrected only the
`versions.md` cell and D144 recorded that the Part plan line was left; the book, the glossary and
`versions.md:548` are right, so this is a document-consistency finding only. Fix: edit that one
cell to "0.5.1 (2021-11-22)" and "no release since 2021-11-22" (0 words in the book). Also
`course/decisions.md:11265` (an earlier decision) repeats "last published 2022-12-09": leave it,
the log is append-only, and D132 supersedes it. **Needs author decision**; recommended: edit the
Part plan cell, since the plan is binding for later chapters (5.10 may quote it).

**F-13. The chapter plan and D126 still say settings made after `create` do nothing for
`x-powered-by` and `etag`; D150 found `x-powered-by` is off either way.** Location:
`course/plans/chapter-5.4.md:118` (P10: "`x-powered-by` off and `etag` false work the same way"),
:666-667 ("P10: settings after `create` do nothing"), :875 (D126 as copied), and
`course/decisions.md:11686` (D126); the superseding D150 says "D126 stands for them" (the two
routing settings) but nothing in the plan or D126 points forward to it. The book and the
glossary are right. Fix: append one line under P10 in the plan ("Erratum, D150: after `create`,
`x-powered-by` is off either way; only the two routing settings need the handed `express()`;
`etag` was not run after `create`") and leave D126 as it is (append-only). **Needs author
decision**; recommended: the plan erratum only.

**F-14. The further-reading paragraph says the docs pages are "blocked here", but the probe never
tried them, and "What we did not verify" is far thinner than the "not run" lists in the version
boxes.** Location: 5.4.16:53-58 (standardschema.dev and seven `docs.nestjs.com` pages "not fetched
(blocked here)"); `examples/5.4/probe-reading.sh` tries five URLs, none on `docs.nestjs.com` (its
saved output shows only standardschema.dev as `000`). I confirmed today, once, that
`docs.nestjs.com` is refused by the proxy (HTTP 403), so the sentence is true but unsupported by a
saved run. And 5.4.16:65-67 lists three items ("Fastify; guards and global pipes (5.5); a body
streamed in") while the sections name more as "Not run": `@Ip`, `@Session`, whole-object
`@Headers()` (5.4.3), `@Redirect` with a computed status and `@Header` on a failing route
(5.4.4), `ReadableStream` bodies and `@Sse` (5.4.5), `ParseFilePipe` (5.4.9), Valibot and ArkType,
`validateCustomDecorators` and `validateOptions` (5.4.7), nested DTOs and groups (5.4.8),
`@Controller` with `host` and `@HostParam` (5.4.2). Fix (word-neutral in the key): add one
`docs.nestjs.com/controllers` URL to `probe-reading.sh` (its 000 is then evidence) and re-save the
two outputs; in the key replace the three-item list by "Fastify; guards and global pipes (5.5);
`ParseFilePipe`; `@Sse`; nested DTOs; other Not-run lists in the version boxes" if words allow (the
key has 4 free, see the budget). **Needs author decision** on how much of the list to carry;
recommended: the probe line and the short list above (net 0 words).

**F-15. 5.4.3:177-178 presents `bodyLimit` as a Nest option.** "`bodyLimit` caps body size (Section
5.4.12)": `bodyLimit` is this lab's host option (`nest-host.mts:26`, `bodyLimit = 1_048_576`,
passed to `useBodyParser("json", { limit })`); Nest's own option is the parser's `limit`, and
`bodyLimit` is Fastify's name, which a reader may search for. Fix (+4 words, 5.4.3 template): "the
lab host's `bodyLimit` option caps body size (Section 5.4.12)". **Not an author decision.**

**F-16. 5.4.7:224-226 contradicts 5.4.1:12-13 about the middleware.** "A global pipe is one place
(Chapter 5.5), as is the middleware of Section 5.2.5, and a forgotten route fails the same way":
5.4.1 says "The Express app validates in a middleware **each route must remember** (Section
5.2.5)", and 5.2.5's middleware is mounted per route. The sentence reads as "the middleware is one
place" and "a forgotten route fails" in the same breath. Fix (0 words): "per-parameter pipes are
explicit but repeated, like the per-route middleware of Section 5.2.5: a forgotten one fails
silently; a global pipe is one place (Chapter 5.5)". **Not an author decision.**

### Nit

**N-1. Step 9 (performance, security, testing) is skipped without the one-sentence "does not apply"
in four core sections.** 5.4.2 (no security or performance sentence; testing is one clause),
5.4.4 (no testing sentence), 5.4.5 (no testing sentence; the memory and `Part 08` lines are there),
5.4.10 (no performance or testing sentence). The style guide (section 2) allows a short step but not
a silent skip. Fix: one sentence each (+25 words in total, for example 5.4.5: "A test reads the
response headers and the first chunk with `fetch`, as `streamable.mts` does"). All other core
sections (5.4.3, 5.4.6 to 5.4.9) carry the three.

**N-2. 5.4.5 never says that Nest logs a failing stream's error and does not send it, or that
`StreamableFile` has an error hook.** `streamable-file.js:15-36` logs the error, answers `Bad
Request` before the first byte and destroys the response after it; `setErrorHandler`
(`streamable-file.js:77-79`) exists, so the "ending the body with an error line the client can read
is the usual fix (named, not run)" of 5.4.5:90-91 has a named hook. Add (+12 words): "The error is
logged, not sent; `setErrorHandler` on the `StreamableFile` replaces this default (read in
`streamable-file.js`, not run)." If 5.4.5 passes 360 with F-1, drop this one.

**N-3. Interview note 7 cites the guard run as "(`bind-guard-output.txt`, 5.4.13)".**
5.4.16:536-537: the guard is 5.4.7's (`bind-guard.mts`, 5.4.7:105-158); 5.4.13 prints the
`ROUTE_ARGS_METADATA` row. Fix: "(5.4.7)" (0 words).

**N-4. 5.4.4:171 "Do not cache error answers (named)".** "(named)" points at nothing: no run and
no cross-reference. Cut the sentence (-6) or write "(recalled; no run)".

**N-5. 5.4.9:168 "`DefaultValuePipe` fills an absent value" omits `NaN`.** The source
(`default-value.pipe.js:22-26`) and the glossary row replace `null`, `undefined` and `NaN`; the
prose and `limit-compare.mts` only show the absent case. Fix (+5): "fills an absent or `NaN` value".

**N-6. 5.4.10:174-175 "The guard test of Section 5.4.7 extends to the serializer" has no run and no
description of how.** The guard of 5.4.7 reads `ROUTE_ARGS_METADATA`; a serializer check would read
`@SerializeOptions` metadata, which the chapter never prints. Fix (+8): "A similar test could read
the `@SerializeOptions` metadata (not run)" or cut the sentence.

**N-7. 5.4.7:227 "Unknown keys are stripped, which refuses mass assignment" omits the condition
the section itself shows.** `transform: false` kept `extra` (5.4.7:88, 94-97). Fix (+6): "Unknown keys are
stripped while `transform` is on (the default), which refuses mass assignment."

## Not checked / limits of this review

- The repeat blocks (ten runs idle and under eight busy loops, in 5.4.11 and 5.4.12) were checked as
  saved files and against one `npm test` run, not as 40 runs; the two hang probes, the two survivor
  probes and `plan-probes/` were read, not re-run; the whole Lab A, Lab B and exercise mutant reports
  were sampled (16, 26 and 17 mutants) and their counts re-added, not re-run (about 59 of 270).
- The `sed` guard block of 5.4.11:594-633 (remove the body's pipe in a scratch copy) was read, not
  re-run; the Lab A mutant m1 (the same change) died as saved.
- Fastify, `ParseFilePipe`, `@Sse`, `ReadableStream` bodies, `@HostParam`, `validateCustomDecorators`,
  header and media-type versioning, Valibot and ArkType: not run, and the text says so.
- `docs.nestjs.com` (403) and `standardschema.dev` (403): not reachable; every statement the text
  attributes to the Nest docs is marked "recalled, verify". The `@Res()` and `@Redirect` claims in
  F-1 are the exception that matters.
- The four scratch programs behind F-1, F-2, F-3 and F-4 are not saved in the repository; the
  findings state what each printed. A fix that adds a claim to the book needs a saved, twice-run
  example (F-1 option A).

## Process hygiene

No process, file or temp directory of mine is left in the repository: `pgrep` for `serve-nest`,
`examples/dist`, `api-nest`, `run-nest-example` and `probe-` printed nothing after the last probe;
`git status --short` showed nothing but this file; no `examples/dist` in the repository. The
scratchpad (`r54`, `laba`, filtered probe copies, outputs of the runs) remains outside the
repository; none of it binds a port. The mutant harnesses ran inside `mktemp -d` scratch folders
that their own traps removed.

## Resolution

Fix pass 2026-12-30, branch `claude/part-05`. All 24 findings are fixed, none declined
(one blocker, three major, thirteen minor, seven nit); the standing delegation took the
reviewer's recommended option for every author decision (D161 to D165).

- **B-1** fixed: `express-settings` and `dto-comparison` re-run twice with the same
  command, saved with `-run1` twins (identical), 5.4.12 rebuilt (it now prints the real
  outputs); Step 5 says the schema's messages carry the path, the class's do not, and only
  the class route returned an instance. Guard added to `check-blocks.mjs` of 5.1 to 5.4
  (a `run-nest-example` text block with `: error TS` or `tsc exited` fails); all four pass.
- **F-1** fixed, option A: `examples/5.4/res-interceptor.mts` + `probe-res.sh`, two runs
  identical (`before,after` on all three routes; `@Res()` 202 `{"own":true}`); 5.4.5 prints
  it and says interceptors still run but cannot change the sent reply; 5.4.4 reworded.
- **F-2** fixed in the key (note 8 and quiz answer 8 now say `whitelist` strips, `transform`
  alone keeps). **F-3** fixed (a `StreamableFile` of strings; "plain-text 400"; key cut to stay
  at 1,443). **F-5** fixed (note 9). **F-6** fixed (5.4.5 cites 5.1.11). **F-7** fixed (5.4.7,
  in 5.4.14 and the key). **F-8** fixed (`GET /orders` excepted in 5.4.12).
- **F-4** fixed: "became 5 here because of `@Type(() => Number)`"; glossary "only" dropped.
- **F-9** fixed: one sentence at the start of 5.4.11 Step 1 with `git archive a9aa099`.
- **F-10** fixed: the 13 glossary rows moved to their alphabetical places.
- **F-11** fixed: `@nestjs/mapped-types` 12.0.2 row in `course/versions.md`.
- **F-12** fixed: `course/plans/part-05.md` line 541 says 2021-11-22; the older decision
  entries stay (append-only).
- **F-13** fixed: P10 erratum paragraph in `course/plans/chapter-5.4.md`; D126 as written.
- **F-14** fixed: `probe-reading.sh` tries `docs.nestjs.com/controllers` (saved `000`, run
  twice); the key's "What we did not verify" lists Fastify, global pipes, `ParseFilePipe`,
  `@Sse`, nested DTOs and the version boxes' "Not run" lists.
- **F-15** fixed ("the lab host's `bodyLimit` option"). **F-16** fixed (5.4.7 trade-off).
- **N-1** fixed: one Step 9 sentence each in 5.4.2, 5.4.4, 5.4.5 and 5.4.10. **N-2** fixed
  (5.4.5, `setErrorHandler`, not run). **N-3** fixed (note 7 cites 5.4.7). **N-4** fixed (the
  unsupported cache sentence replaced by the testing sentence). **N-5** fixed (`NaN`).
  **N-6** fixed (a `@SerializeOptions` metadata test is possible, not run). **N-7** fixed
  (stripped while `transform` is on).
- Words: chapter prose 6,101 (cap 7,000); 5.4.5 367 of 367, 5.4.11 415 of 443, 5.4.12 381
  of 421, key 1,443 of 1,450.
- Gates: `check-book`, `check-refs` (0 broken), `typecheck:examples`, `build-section --check`
  and `build-key --check` for 5.1 to 5.4, `check-blocks` 5.1 to 5.4 (0 problems), in
  `acme-orders` `npm run typecheck` and `npm test` (669, then 77 registered: 64 pass, 13
  skipped), `server/test` 287, `api-express/test` 76, the site's `npm test` 14. `server/src`
  and `api-express/src` are untouched; no stray process, no `.heapsnapshot`.
