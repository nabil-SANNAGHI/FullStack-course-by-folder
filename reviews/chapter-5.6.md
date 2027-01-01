# Review — Chapter 5.6 Configuration, Request Context & Multi-Tenancy in NestJS

Reviewed 2026-12-30 on branch `claude/part-05` (HEAD 0018f2f, "Section 5.6.16"),
Node.js 26.14.0 (`source /opt/nvm/nvm.sh && nvm use 26`; `node -v` printed `v26.14.0`),
`@nestjs/common`, `core`, `platform-express`, `testing` 12.8.0, `@nestjs/config` 12.1.2,
`rxjs` 7.8.2, `zod` 4.6.7 from the repository's own `node_modules` (the root one for
`examples/`, `acme-orders/node_modules` for the lab), Linux, root. The reviewer edited no
book, example, acme-orders or course file; the only file written in the repository is this
one (`git status --short` was empty before every probe and after the last one). All scratch
work lives in the session scratchpad (`.../scratchpad/r56`: fresh run outputs in `runs/`, a
`git archive` of HEAD with the six pre-lab test files in `old/`, small probe programs in
`p/`, the Lab A mutant re-run in `lab-a-final-*`). Everything that binds a port ran one
thing at a time (port 0, or the chapter's own demo scripts on 3745 to 3749, or 3750 for my
one `serve-nest` probe); the mutant re-run ran alone; nothing was started with `pkill`.
Four `/tmp/order-api-*` folders were already there (mtimes 2026-12-29 20:15 to 2026-12-30
07:26, before this session) and were not touched.

Verdict: **ready after fixes** (no blocker, one major, sixteen minor, ten nit). The
evidence base is strong: every one of the 11 example outputs of `examples/5.6/` plus the
quiz re-ran and matches the saved file and the book; the six exercises (`run-all.sh`) are
equal; both lab demos, the Lab A hang and survivor probes and the Lab B survivor probe are
equal; `npm test` prints 669 then 125 with 0 failed and 0 skipped; **the full Lab A mutant
probe, re-run on the final tree (Lab A plus Lab B, 125 tests), printed a detail file
byte-identical to the saved one (219 verdicts), so D246's deviation is closed by a run**.
What is open: **F-1, a malformed `TENANTS_JSON` ends the Nest server with exit code 1, an
unhandled rejection and a log line that quotes the value; the chapter's headline contract
("a bad value stops the start with exit 2, naming the key, never the value") is true for
every case its tests cover and false for this one, and no test or mutant looks at it.** The
rest are claims that overreach a run in the same section (the "mistake shows at boot"
table cell, `enterWith` leaking, the header "helping the logs", a request-scoped provider
"cannot use the principal"), three terms used before they are defined (`current`,
`hermetic`, `property test`), and wording. F-1 is about six lines of code plus a case in an
existing test; the minors are template text. Nothing blocks Chapter 5.7, but F-1 must be
settled before the chapter is marked complete.

Counts: blocker 0, major 1, minor 16, nit 10 (27 findings).

Word budget (state for the fix pass): `node scripts/word-count.mjs --sections` gives
**5,991** prose words for Chapter 5.6 (rule: at or below 6,300 before review: met; cap
7,000; at or below 6,950 after the fix pass): **1,009 free** under the cap, **959** under
the post-fix limit. Applying every text fix below adds about 165 words (F-1 +12, F-2 +0, F-3
+14, F-5 +4, F-6 +21, F-7 +16, F-8 +4, F-9 +22, F-10 -2, F-12 +12, F-13 +4, F-14 +10, F-15
+10, F-17 +25, N-9 +2, others 0), ending near 6,155. Section ceilings (plan table; words /
ceiling): 5.6.1 190 / 205, 5.6.2 365 / 410 (about 394 with F-13 and F-17), 5.6.3 319 / 378,
5.6.4 295 / 346, 5.6.5 368 / 410 (about 378 with F-14), 5.6.6 319 / 356 (**about 339 with
F-7, F-8: 17 free**), 5.6.7 329 / 389 (about 362 with F-3, F-6, F-15), 5.6.8 371 / 410, 5.6.9
349 / 378 (about 363 with F-12, N-9: 15 free), 5.6.10 336 / 389, 5.6.11 384 / 421 (about 396
with F-1), 5.6.12 348 / 400 (about 370 with F-9), 5.6.13 210 / 248, 5.6.14 125 / 140, 5.6.15
242 / 270. **5.6.16 is 1,441 of its 1,450 hard stop (9 free; target 1,400 is exceeded by
41, which the plan allows up to 1,450)**; the key fixes (F-2, F-4, F-9, F-10) are rewrites
of the same length or deletions ("Cost stays flat." three times, -9 words), so the key ends
at or below 1,441. 5.6.1 to 5.6.16 are generated files: every text fix is made in
`examples/5.6/templates/` or `examples/5.6/key-template.md` and `build-section.mjs` /
`build-key.mjs` re-run (`--check`); a printed example is fixed in its own file, never in the
book. Line numbers below are of the generated book files unless a template, a source or
another file is named.

## Checks run and results

1. **Gates.** `node scripts/check-book.mjs`: "742 files checked, no problems".
   `node scripts/check-refs.mjs`: "4566 reference(s), 0 broken, 160 forward" (the nine 5.6
   forward notes are Chapters 5.7, 5.8, 6.8, all in `course/outline.md`'s plan).
   `npm run typecheck:examples`: three tsconfigs "ok". `cd acme-orders && npm run typecheck`:
   exit 0. `build-section.mjs --check` and `build-key.mjs --check` of 5.6: all "equal".
   `check-blocks.mjs` of 5.6: "16 sections, 41 code blocks, 42 text blocks, 1083 text lines;
   0 problems", and of 5.1 to 5.5: "0 problems" each. `git diff --stat 66e3a9b HEAD --
   book/05-express-nestjs/5.[1-5].*`: one file, `5.4.12`, one line (the excerpt title,
   D243), so no closed section prints a live file that changed (the 5.5 F-1 class is absent;
   the five older `check-blocks` stay green because the book files are unchanged).
   `acme-orders`: `npm test` (log in `r56/npm-test.txt`) **669 pass / 0 fail / 0 skipped**
   then **125 pass / 0 fail / 0 skipped**; `git diff --stat 214c941 HEAD -- acme-orders` is
   exactly the four Lab B files (`README.md`, `scoped-fixture.mts`, `scoped-variant.test.mts`,
   `serve-variant.mts`), which is what 5.6.12:464-469 prints.
2. **Re-runs under Node 26.14.0, one at a time, diffed against the saved output.**
   `node scripts/run-nest-example.mjs examples/5.6/<f>.mts`: **equal** (every line after the
   `$` header the runner does not print) for config-module, register-as, layers,
   request-context, als-in-nest, resolving-the-tenant, tenant-provider-config,
   isolation-tests and clinic; `config-refuse` prints `invalid configuration: API_TOKEN` and
   exits 2 (the saved `exit 2` line is appended by the probe script); `quiz/quiz.mts` equal
   to `quiz/quiz-output.txt` (nine lines). `scope-cost.mts`: **the only example whose output
   is not reproducible line for line, by design**: three fresh runs printed the same counts
   (0, 0, 3, 7, 22) and the same order `request-1 < request-5 < request-20`, but the order of
   the first two was `als < baseline` once (identical to the saved run, 2 of 5 rounds) and
   `baseline < als` twice (4 of 5 rounds each time): see F-7. `exercises/run-all.sh`: the
   whole saved file equal (six FAIL, six PASS, `children left alive: 0`, `examples/dist`
   removed by the script). `lab-a-demo.sh`, `lab-b-demo.sh` (the printed 3745 to 3749
   tables) equal; `examples/5.5/lab-b-demo.sh` still equals its saved output on the 5.6 tree.
   `probe-lab-a-hang.sh`, `probe-lab-a-survivors.sh`, `probe-lab-b-survivors.sh` equal.
   `examples/5.6/lab-b-scope-cost.mts` (23 s): order `lab < request-1 < request-5 <
   request-20`, ratios 1.2, 1.2, 1.3 (printed runs: 1.1, 1.1, 1.2 and 1.2, 1.1, 1.2), load
   2.6 x: the order and the load range hold, the ratios drift by 0.1 (F-9). The saved `-run1`
   twins equal their `-output.txt` for the examples checked by `check-blocks`.
3. **Lab A claims.** The "old tests against the new sources" block (5.6.11:581-630)
   **reproduces**: a `git archive` of HEAD with the 19 test files of `b0e9d73` and a
   `tsc --noCheck` build printed `tests 100, pass 86, fail 14` with the same 14 names. Lab A
   numbers: 123 then 125 (`npm run test:nest` inside `npm test`), the 23 listed lab-test
   names are in the test files, `config-module.test.mts:29-36` proves the `CONFIG` alias
   (`moduleRef.get(getConfigToken("core")) === config`, frozen), which settles the
   "no run" flag on 5.6.3's `useExisting` sentence (it is run, in Lab A, and 5.6.3:190-191 says
   the lab uses it). **Lab A mutant probe re-run on the final tree** (`bash
   examples/5.6/probe-lab-a-mutants.sh <detail-in-scratch>`, about 14 minutes): "scratch
   baseline: pass 125 fail 0", "generated 219: skipped 34 (6 type position, 28 does not
   parse)", "run 185: killed by the module's own test file 163, killed only by another test
   file 1, hung 4, survived 17"; `diff` of my detail file against
   `examples/5.6/lab-a-mutants-detail.txt`: **identical, byte for byte** (the only difference
   in the summary is the baseline line, 125 against 123). Lab B's added tests killed no
   additional Lab A mutant and broke none. Conclusion on D246: the evidence is enough, and it
   is now also a run; the book's "Lab A's mutants were not run again" (5.6.12:651) is true
   and harmless, and could say "re-run once at the end of the chapter, equal" (N-3).
4. **Arithmetic of the mutation blocks.** 5.6.11: 219 = 137 + 82; 34 + 185 = 219; 163 + 1 + 4
   + 17 = 185; the by-class and by-file tables each sum to run 185 (168 killed or hung, 17
   survived: 168 = 163 + 1 + 4); the 17 survivors are 16 + 1. 5.6.12: 74 = 56 + 18; 12 + 62 =
   74; 47 + 15 = 62 (the by-class and by-file tables sum to 62, 47 / 15); the 15 survivors
   are 6 + 5 + 1 + 1 + 1 + 1. 5.6.14: 233 = 200 + 33; 119 + 81 = 200; 161 + 9 = 170; the six
   per-exercise counts (26 + 25 + 26 + 24 + 43 + 26) sum to 170; the 17 survivor groups sum
   to 30.
5. **Claims against runs, sources and typings.** My own scratch programs (not saved in the
   repository): (a) `ConfigModule.forRoot()` with no options and a `.env` in the working
   directory loads that file into `process.env` (F-13); (b) a `tenantSettings` namespace
   with a dotted tenant id: `get("tenants.acme.corp.timeoutMs")` and
   `get("tenantSettings.tenants.acme.corp.timeoutMs")` both `undefined`, while
   `get("tenantSettings.tenants.t-a.timeoutMs")` is 6: 5.6.9's claim holds (N-9 is about the
   path as printed); (c) `namespaces({ TENANTS_JSON: ... })` and the compiled `serve-nest`
   on port 3750 (F-1, F-11); (d) typings of `@nestjs/config` 12.1.2: `forRoot(options?):
   Promise<DynamicModule>`, `forFeature(config)`, `validationSchema?: StandardSchemaV1`,
   `ignoreEnvVars` `@deprecated`, `skipProcessEnv` ("With a `validate` function, whatever
   it returns is served"), dotenv 18.0.10 and dotenv-expand 13.0.0 in `package.json`: every
   version-box claim of 5.6.2 and 5.6.4 holds; **there is no `forRootAsync`** in the typings
   (the plan's "Leads not probed" names `forRootAsync`/`useFactory`; the book rightly never
   uses it, and the fix pass must not add it from the plan).
6. **Versions.** `::: version` boxes: Node.js 26.14.0, TypeScript 6.0.3, NestJS 12.8.0,
   RxJS 7.8.2, Zod 4.6.7, `@nestjs/config` 12.1.2, `nestjs-cls` 7.1.0 agree with
   `course/versions.md` rows 9, 10, 14, 33, 543, 544 and `probe-versions-output.txt`; 5.6.13's
   box (not rechecked by its writer) names "Nest 12.8.0's and `@nestjs/config` 12.1.2's" and
   agrees. Boxes exist in 5.6.1 to 5.6.13 and 5.6.16; 5.6.14 and 5.6.15 have none and state
   no version fact. No new dependency except `@nestjs/config` (D215).
7. **Format.** Longest code line 90 (limit 90: 0 over). Lists and tables are 0 to 19% of the
   non-code lines in every section except 5.6.15 (32%, N-2); the four tables (5.6.2 to 5.6.5)
   are comparison tables. Prose lines over 90 columns: N-1. Every generated file starts with
   the generator comment.
8. **Words.** Per section (prose, headings and `::: version` included; plan ceiling): 190
   (205), 365 (410), 319 (378), 295 (346), 368 (410), 319 (356), 329 (389), 371 (410), 349
   (378), 336 (389), 384 (421), 348 (400), 210 (248), 125 (140), 242 (270), 1,441 (1,450).
   Sum **5,991**; every section is under its ceiling. The ten interview notes count 108,
   107, 101, 102, 101, 102, 103, 103, 101 and 102 by the D44 rule (whitespace split, bold
   heading included): all at or above 100.
9. **Teaching steps (the nine of `course/style-guide.md` section 2), per core section.** All
   nine sections have motivation (an opening symptom), intuition (a "Think of ..."
   analogy), a bold definition, an example with its real output, a walkthrough paragraph
   and a trade-off paragraph (or table) with a recommendation. **Thin**: step 7 (a debugging
   walkthrough: broken code, symptom, diagnosis, fix) in 5.6.2 (the typo gets two lines, no
   diagnosis) and 5.6.5 (the "mistake" is never named; the constructor-before-guard finding
   carries it); step 6 (what-if) in 5.6.3 beyond `forFeature` and the frozen result;
   step 9 performance in 5.6.8 to 5.6.10 (security and testing are strong, performance is
   absent without the one-sentence "does not apply" the style guide asks for). See F-17.
10. **Processes and files.** `pgrep -af 'serve-nest|serve-variant|api-nest/dist|probe-'`
    printed nothing after the last probe; no `examples/dist` (removed by `run-all.sh`); no
    heap snapshot; `acme-orders/api-nest/dist/` (git-ignored) was rebuilt by my `npm test`
    and by the scratch builds; the scratch copies are outside the repository.

## Findings

### Blocker

None.

### Major

**F-1. A malformed or empty `TENANTS_JSON` stops the Nest server with exit code 1 and an
unhandled-rejection log line that quotes the value, which contradicts the chapter's own
contract; nothing tests it.** Location: `acme-orders/api-nest/src/config/namespaces.mts:69`
(printed at 5.6.11:69: `const raw: unknown = text === undefined ? DEFAULT_TENANTS :
JSON.parse(text);`), against 5.6.2:13-14 ("Failing at start ... stops `NestFactory.create`,
before any request"), 5.6.2:206 ("Messages name keys, never values"), 5.6.2:190-191 (the
original class keeps exit code 2), 5.6.11:1442-1443 and :1477-1479 (the demo: "refuses a bad
`HANDLER_TIMEOUT_MS` before it listens ... exit code 2 ... never the value"), 5.6.16:4-5 and
the cheat sheet line 13 ("validate throws at boot, naming keys"), key note 1 (5.6.16:498-506)
and the lab's own comment at `serve-nest.mts:25` ("A configuration error names variables,
never a value; the process ends with exit 2"). Evidence (my runs, compiled tree, port 3750,
`--dir` a scratch folder): `API_TOKEN=<24 x> PORT=3750 TENANTS_JSON='not json s3cr3t' node
api-nest/dist/api-nest/bin/serve-nest.mjs --dir $D` prints one line of JSON
`{"level":"error","msg":"process failing","origin":"unhandledRejection","error":{"name":
"SyntaxError","message":"Unexpected token 'o', \"not json s3cr3t\" is not valid JSON","stack":
"...` (the value is in the message and again in the stack) and the shell sees **exit 1**;
`TENANTS_JSON=''` (an empty variable, the usual compose mistake) prints `SyntaxError ...
"Unexpected end of JSON input"` and exit 1; `TENANTS_JSON='{"tenants":[]}'` prints
`invalid configuration: tenants` and exit 2 (as taught). `namespaces({ ... TENANTS_JSON: '{"tenants": {"t-acme": {}, secret-token' })`
throws a plain `SyntaxError` (`Expected double-quoted property name in JSON at position 27`),
not `ConfigError`. Cause: `refuse` rethrows anything that is not a `ConfigError`
(`serve-nest.mts:26-29`), and `JSON.parse` throws `SyntaxError`. Why the evidence did not
see it: `config-module.test.mts:52-76` has three `bad` cases (`HANDLER_TIMEOUT_MS: "soon"`,
a dotted id, a timeout over the cap) and eleven `refused` ones, all well-formed JSON; the
219 mutants change code, none adds the missing handler, and the re-run (check 3) kills and
spares exactly the same 219. The rest of the chapter is not affected (the Zod paths are
right, the saved demo and tests are true), but the headline guarantee is wrong at its edge,
and `TENANTS_JSON` is exactly the kind of structured value an operator mis-types. Fix (code,
no prose of substance): in `namespaces.mts`, replace line 69 with a parse that maps a
`SyntaxError` to `new ConfigError(["TENANTS_JSON"])` (a `try`/`catch` around `JSON.parse`,
nothing from the error forwarded); add `[{ TENANTS_JSON: "not json" }, "TENANTS_JSON"]` and
`[{ TENANTS_JSON: "" }, "TENANTS_JSON"]` to the `bad` list of the existing test at
`config-module.test.mts:52` (the same assertions: a `ConfigError`, `names` equal, the value
absent from the message), so **`test:nest` stays 125 and no count in README, 5.6.11, 5.6.12,
5.6.16 or progress changes**; add a hand mutant for the new handler to
`examples/5.6/lab-a-manual-mutants.mjs` if the author wants the 219 to stay honest (then
`probe-lab-a-mutants.sh` is re-saved twice; the new total is 220 and a survivor count that
must be checked), and re-save the lab files that print `namespaces.mts` (5.6.11:61-73 grows
by about six lines; the 5.6.11 prose gains one clause: "a malformed `TENANTS_JSON` is a
`ConfigError` too"). **Needs author decision**: fold into the existing test (recommended:
no count changes) or a new test (then 126 everywhere).

### Minor

**F-2. "A mistake shows at boot" for request scope is contradicted by the same section's
run.** Location: 5.6.5:249 (table, row "request scope": "at boot"), 5.6.6:205 ("a mistake
fails at boot against at run time"), 5.6.16:538 ("a mistake shows at run time as an empty
box, not at boot"), the cheat sheet line 17-18. Evidence: only the global-enhancer case
fails at boot (5.6.5:230-233); the other mistake of the same section, a request-scoped
constructor that reads what a guard sets, printed `C constructor sees who=-; guard sets
who=t-acme; handler reads who=t-acme` with status 200 (5.6.5:235), a silent run-time error;
and a request-scoped provider built wrongly in Lab B boots and serves (5.6.12:211-212). Fix:
the cell becomes "at boot for a global enhancer, else at run time" (+6 words) and
5.6.6:205 and key note 5 say "a global enhancer fails at boot, a constructor that reads too
early fails at run time"; no run needed (the runs are the evidence).

**F-3. 5.6.7:236-237 says Section 4.7.10 "saw a leak between requests" with `enterWith`;
4.7.10 saw none by default.** Location: 5.6.7:236-237 ("`enterWith` in a guard is the
footgun: it changes the current async chain for later code (Section 4.7.10 saw a leak between
requests)"). Evidence: `book/04-*/4.7.10-context-http.md:183` ("`enterWith` did not leak to
the next requests by default") and :188-195 (the leak, `E1 E1 E1`, appeared only with
`--no-async-context-frame`, "this flag is for the experiment only"); the 5.6.7 version box
(:244-245) names both as "Section 4.7.10's, not run here". The sentence is stale advice
written as a run result and a reader on Node 26 who tries `enterWith` will not see the leak.
Fix (+14 words): "Section 4.7.10 saw it leak between requests only with
`--no-async-context-frame`; by default on Node 26 it did not, so the footgun is the older
runtime and the unclear scope, not a failure I can show."

**F-4. The header "helps the logs" is false of this chapter's code.** Location: 5.6.8:195
("The `x-tenant-id` header still helps the logs and a test of the mismatch path"), key note
6 (5.6.16:549, "Trade-off: the header still helps logs"). Evidence: `grep -rn x-tenant-id
acme-orders/api-nest/src` finds one use, the claim check at `tenant.guard.mts:39`; the filter
logs `this.tenant.peek() ?? "unresolved"` (`app-exception.filter.mts`, printed 5.6.11:570),
which is the principal's tenant; the demo's log rows (5.6.11:1456-1475) carry that value,
never the header. (The Part 04 server does log the header, glossary row "request id at the
edge", but that is not what the sentence is about.) Fix (rewrite, same length): "the header
still lets a client say which tenant it meant, and a mismatch is then visible (403), which is
what the test uses"; key note 6: "Trade-off: the header is a claim the guard can check."

**F-5. 5.6.8:189 says a request-scoped provider "cannot use the principal either", while
5.6.12 and `ex-principal` do.** Location: 5.6.8:188-189 ("A request-scoped provider (Section
5.6.5) builds before the guard, so it cannot use the principal either"), against
5.6.12:17-19 (`ScopedTenant` "reads `request.principal` only when asked"), the
`ex-principal` exercise (5.6.14:11) and 5.6.16:545-546 (note 6 repeats "neither can use
it"). Evidence: 5.6.12:211 (test 1 passes, answers `t-acme` and `t-globex` from a
request-scoped provider). Cause: the true statement is "cannot use it in its constructor".
Fix (+4 words): "so it cannot use the principal in its constructor; it can read it later,
as Lab B does", in 5.6.8 and note 6 (note 6: "neither can use it at build time").

**F-6. Three terms are used before they are defined or point to a section that does not
define them, and none has a glossary row.** (a) **`current`**: 5.6.7:240 ("fail closed with
`current`") and 5.6.8:196 use it; 5.6.9:12 cites "`current()` (Section 5.6.7)" as its
definition, but 5.6.7:11-12 defines only `peek` and the stand-in `ctx`, so the first
definition is the code of 5.6.9 (`const current = ...`, :54-58) and the lab's
`tenant-context.mts` (5.6.11:178-182). Fix (+9 words, 5.6.7:12): "`current` returns the
tenant or throws, the fail-closed read of Section 5.6.9." and make 5.6.9:12 cite 5.6.9's own
example. (b) **`hermetic`**: 5.6.11:19 ("The module is hermetic (Section 5.6.4)"), the cheat
sheet ("Hermetic ignoreEnvFile + skipProcessEnv + a load closure", 5.6.16:16) and interview
question 9 use it; 5.6.4 never uses the word (`grep -n -i hermetic 5.6.0*` finds nothing; D214
is the only definition). Fix (+12 words, 5.6.4:103): "That is a **hermetic** configuration:
it reads only the environment the host passes in" and a glossary row. (c) **`property
test`**: 5.6.10:189 ("generating tenant ids is a property test (Section 4.2.15 mutants
measure the suite)") and key note 7 (5.6.16:557) use it; no section defines it (`grep -rn -i
"property test" book` finds only 5.6.10 and 5.6.16), and the parenthetical cites 4.2.15
(where `mutant` is defined, glossary row) for a different idea. Fix (+8 words): "(a test that
generates many ids and states a rule they must all satisfy; not taught in this book)" and
make the 4.2.15 citation a separate sentence or remove it.

**F-7. The printed order of `als` and `baseline` is not reproducible, and 5.6.6 builds a
paragraph on "in both runs".** Location: 5.6.6:201-203 ("`als` came out ahead of `baseline`
in both runs, `baseline` winning only 2 rounds of 5"), the printed line 5.6.6:187, key note 5
(5.6.16:540-541), the evidence block (5.6.16:600-601). Evidence: three fresh runs of
`node scripts/run-nest-example.mjs examples/5.6/scope-cost.mts`: run 1 `als < baseline <
request-1 < ...` with "baseline beat als: 2" (identical to the saved output), runs 2 and 3
`baseline < als < ...` with "baseline beat als: 4" each; counts and the request-1/5/20 order
held in all three. The book's conclusion (noise, choose by the table) is right and the run
confirms it harder than the saved pair does, but a reader who repeats the run will see
`baseline` first about as often as not and may think the book is wrong. Fix (+16 words,
5.6.6:204): "Run it again and `baseline` may come first, as it did in two of three
repeats: the order of these two is not stable, which is the point." (the review's repeats are
not saved; the author may save a third and fourth run as `-run2`, `-run3` instead).

**F-8. "The median per request" is the median of five round means, and 5.6.6 cites a box
5.6.5 does not contain.** Location: 5.6.6:8-9 ("600 requests after a warm-up, five rounds,
the variant order alternated, the median per request"), `scope-cost.mts` header and glossary
row "measurement shape", 5.6.6:10 ("`als` (Section 5.6.5's box, filled by a middleware)").
Evidence: `scope-cost.mts` (5.6.6:157-167) pushes `(performance.now() - start) / REQUESTS`
per round (a mean over 600 requests) and `median()` sorts the five round values; 5.6.5 has
no `AsyncLocalStorage` code, the box is built in 5.6.7 (:8-12). Fix (+4 words): "the mean
time per request in each round, and the median of the five rounds" and "(the box of Section
5.6.7, filled by a middleware)"; the glossary row text follows.

**F-9. 5.6.12 prints ratios (1.1 x to 1.2 x) beside a throughput ratio of 2.5 x to 2.6 x
without saying why they differ, and the plan said never to print a ratio as a fact.**
Location: 5.6.12:381-409; plan `course/plans/chapter-5.6.md` "Measurements" ("State the order
... never a duration or a ratio as a fact (D221)"); D244 records that the book states "the
load ratio range"; key note 4 (5.6.16:532) says "a ratio never claimed (5.6.6)". Evidence:
my fresh run printed 1.2 x, 1.2 x, 1.3 x and `2.6 x` where the saved runs printed 1.1, 1.1,
1.2 / 1.2, 1.1, 1.2 and 2.5, 2.6 (so the first decimal drifts by 0.1 between runs of one
machine, which is the "ratios move" 5.6.6:11-13 warns about). A reader sees "request-20
costs 1.2 x" and "lab serves 2.5 x as many requests" two lines apart. Fix: keep the order
and the sentence at 5.6.12:407-409, add one (+22 words): "The sequential loop is dominated by
the client and the network; `load.mts` keeps 16 requests in flight and so shows the CPU
cost the chain adds. Neither ratio is a claim: they moved by 0.1 between runs." and, in key
note 4, "5.6.12 prints ratios of two runs on one machine". **Needs author decision**: keep
the ratios with this sentence (recommended) or print the order only (D221's rule, 5.6.12
loses about 25 lines of output).

**F-10. "ALS cost is flat" is stated five times and shown nowhere.** Location: 5.6.5:250
(table "flat"), 5.6.6:205 ("cost grows with the chain against flat"), 5.6.7:241 ("Cost stays
flat (Section 5.6.6)"), 5.6.16:543 and :588 ("Cost stays flat."). Evidence: the `als` variant
of `scope-cost.mts` has no chain (one reader class, no links), so the run measures ALS
against nothing that grows; its only data are `als` building 0 objects and timing within
noise of `baseline` (F-7); 5.6.12 measures the lab with ALS (`lab`) against the scoped
variants, which shows ALS cheaper, not flat. "Flat" is a claim about growth with a chain
length no run varies for ALS. Fix: say what the run shows, "ALS builds no per-request object
and measured within noise of no context", and delete "Cost stays flat." in 5.6.7 and in
key notes 5 and 10 (-9 words in the key).

**F-11. The lab's registry schema silently drops a mistyped key, the exact symptom 5.6.2
teaches to refuse.** Location: `acme-orders/api-nest/src/config/namespaces.mts:38-42`
(printed 5.6.11:38-42: `const settings = z.object({ timeoutMs: ... })`, used as
`settings.partial()` inside `z.record`). Evidence: `namespaces({ ..., TENANTS_JSON:
'{"tenants":{"t-acme":{"timeoutMS":5}}}' })` returns `{"tenants":{"t-acme":{}}}`: the
tenant keeps the default deadline and nothing says so, while `{"tenantz":{"t-acme":{}}}`
(a top-level typo) is refused (`invalid configuration: tenants`). Zod objects strip unknown
keys by default; the Part 04 `.strict()` note (4.8.3:115) is about the process environment,
which has many variables nobody owns, and does not apply to a registry the operator writes.
Fix: `settings.partial().strict()` inside the record, a `{ timeoutMS: 5 }` case in the
`bad` list of the same test (no count change), and one clause in 5.6.9 or 5.6.11 ("an
unknown key in a tenant's settings is refused too, the typo of Section 5.6.2"); the lab's
mutants and the book's printed `namespaces.mts` (5.6.11:38-42) change by one call.

**F-12. Interview question 8 and key note 8 ask "prefix, schema or database per tenant",
and the chapter never teaches or answers "schema".** Location: 5.6.15:24, 5.6.16:563-571.
Evidence: 5.6.9:246-247 compares a prefix with "a directory or a database per tenant"
(Chapter 6.8); the word "schema" in this chapter means a Zod schema everywhere else
(5.6.2, 5.6.9:141). The answer discusses a prefix, a directory and a database, so the
question's middle term is unanswered and ambiguous for a reader who has just met Zod
schemas. Fix (+12 words in 5.6.9:247, key unchanged but for the question text): "A
schema per tenant (a database schema, not a Zod one) sits between the two and is compared in
Chapter 6.8", or change the question to "prefix, directory or database".

**F-13. The first example calls `ConfigModule.forRoot()` with no options, which loads a
`.env` from the working directory and the `finally` does not undo it.** Location:
5.6.2:106 (`ConfigModule.forRoot() instanceof Promise`), the file header 5.6.2:19-21 ("Validated
values are copied into process.env ...: the run removes them"), `finally` at :122-124
(deletes only the keys of `configSchema.shape`). Evidence: a scratch program in a folder
with a `.env` containing `STRAY_FROM_DOTENV=1`: `ConfigModule.forRoot()` returned a
promise, and 50 ms later `process.env.STRAY_FROM_DOTENV` was `1` (before: `undefined`). The
run in the book is unaffected (no `.env` in the repository root) but the example leaks in
any folder that has one, which is the 5.6.4 hazard in the chapter's own first example. Fix
(+4 words, in the example file): `ConfigModule.forRoot({ ignoreEnvFile: true })`.

**F-14. 5.6.5:12-14 cites "one saved probe run" without a path.** Location: 5.6.5:13-14
("named here, not installed; one saved probe run had 30 concurrent requests each see their
own tenant"), 5.6.1:6-7, 5.6.16:60. Evidence: the run is
`examples/5.6/plan-probes/11-nestjs-cls-output.txt` ("30 concurrent requests through
ClsService: 30 saw their own tenant"; `nestjs-cls` 7.1.0, installed in a temporary folder,
`course/versions.md` row 544); the book gives no file a reader can open, so the claim reads
as "recalled". Fix (+10 words): "(`examples/5.6/plan-probes/11-nestjs-cls-output.txt`, a
temporary install, not a dependency of the book)" and, since nothing in the book runs
`nestjs-cls`, keep "named, not installed".

**F-15. 5.6.7's table row for an unknown path prints `500` with no explanation.** Location:
5.6.7:219 (`middleware+guard: /nowhere  500 filter=-`) and the prose at :225-228. Evidence:
the example's `Filter` (5.6.7:60-66) answers `.status(500)` for every exception it catches
(`@Catch()`), a `NotFoundException` included, so an unknown path is a 500 here; the lab's
real filter answers 404 `NOT_FOUND` for it (5.6.11 demo, 5.6.12 demo for `GET /orders/PO-1`
of another tenant: 404). A reader will take "unknown path is 500" for a Nest rule. Fix (+10
words, 5.6.7:227): "(the example's filter answers 500 for everything it catches; the lab's
filter keeps the 404)".

**F-16. The glossary rows of 5.6.2 to 5.6.9 are appended after "Zustand", not sorted.**
Location: `course/glossary.md:1155-1176` (22 rows) against the header rule "Keep rows sorted
alphabetically by term" (line 3); the 5.6.10 rows (lines 34, 79, 115, 1115) are sorted in
place. This is the 5.5 F-12 class. Fix: move the 22 rows into place; add rows for `hermetic`
(F-6b) and `property test` (F-6c, or a pointer to "not taught"); `fail closed` already has a
row (5.5.4).

**F-17. Step 7 and step 9 are thin in three core sections, with no one-line "does not
apply".** Location: 5.6.2:193-194 (the typo, two lines: no broken line, no diagnosis), 5.6.5
(no mistake named; the constructor-before-guard finding is taught as a result), 5.6.8 to
5.6.10 (no performance implication, no "performance does not apply here"). Evidence: check 9.
Fix (+25 words in all): 5.6.2: "A typo `config.get("PROT")` returns `undefined`; diagnose with
`getOrThrow`, which names the key" (the run is in the same example); 5.6.5: label the constructor
finding "The common mistake"; 5.6.8 to 5.6.10: one sentence each ("Performance: a guard and a map
lookup per request; the cost is not measured here").

### Nit

**N-1. Nine prose lines are over 90 columns** (pasted into wrapped paragraphs): 5.6.3:5
(110), :175 (114), :198 (118); 5.6.4:10 (92), :99 (137), :114 (120); 5.6.5:256 (102);
5.6.10:182 (196); 5.6.15:22 (92) (`awk` over the non-code lines of the generated files,
generator comment excluded). `check-book.mjs` does not flag prose width; re-wrap in the
templates.

**N-2. 5.6.15 is 32% list lines** (the nine numbered quiz items, 9 of 28 non-code lines): the
same inherent case as 5.5.15 (N-3 of that review); accept or fold the quiz into one
paragraph (no recommendation to change).

**N-3. D245 says the `seen.length = 0` inconsistency is "not explained"; it can be, and D246
is closed by a run.** Evidence: `grep -rn scoped-fixture acme-orders --include=*.mts` finds
two importers, `scoped-variant.test.mts` and `serve-variant.mts`; the harness's "other
tests" stage (`probe-lab-b-mutants.sh:92-97`) runs every compiled test file except the
module's own, and none of those imports the fixture, so a mutant of `scoped-fixture.mts`
cannot be killed by another file; the one run of the first draft that did kill it there is
therefore **a transient failure of an unrelated test, not a property of the mutant**. The same
harness printed exactly one "killed (other tests)" in three Lab A runs (the saved run, its
`-run1` twin and mine: `m73`, the timeout source, a legitimate kill by another file), so the
stage is not flaky in the final tree; the first-draft run itself is not saved and cannot be
replayed. Fix (course file, append-only): a new decision "D256: the Lab B first-draft kill of
`seen.length = 0` by 'other tests' is explained by construction (no other file imports the
fixture), cause of the transient failure unidentified; Lab A's 219 mutants re-run on the
final tree, byte-identical (review of Chapter 5.6, check 3)"; and 5.6.12:651 may say "re-run
once at the end of the chapter: equal" (+7 words).

**N-4. "Verified principal" with stub tokens.** 5.6.16:8-9, 5.6.8:8-13 ("the verified
principal"). The tokens are a static table (5.6.8:13-14 and 5.6.11:1722 say "none is a
credential" and "tokens are stubs"); a reader who stops at the summary may read "verified" as
real authentication. Fix (+3 words in the summary): "the principal a guard verified (a
stub in this chapter)". Tenant isolation is not overclaimed anywhere else: 5.6.9:246 and
5.6.10:191-192 say one failure domain and name the untested cache, log and queue paths;
5.6.11:1722 says "The prefix is not storage isolation".

**N-5. 5.6.3:193 cites Section 4.8.7 for "One namespace per concern keeps secrets out of
objects that get logged".** 4.8.7 teaches redaction (`grep` of its first lines: "Redaction
replaces the value of a sensitive field"), not namespaces; the sentence is the writer's
advice and no run shows it. Fix: "(advice; redaction itself is Section 4.8.7)".

**N-6. 5.6.1 prerequisites and objectives are incomplete.** 5.6.1:26-27 lists 3.8.8 to 3.8.10,
3.11.4, 3.11.5, 4.6.7, 4.8.2, 4.8.3, 5.3.5 to 5.3.8, 5.3.10, 5.5.10 and 5.5.12; the chapter
also cites 4.8.7, 4.7.10, 4.2.15, 5.3.2, 5.5.2 and 5.5.4 (all resolve, `check-refs` clean),
and the objectives sentence (5.6.1:23-24) does not mention the two labs. Fix (+10 words): add
the six sections and "two labs".

**N-7. The filter's log literal changed from `unknown` to `unresolved` without a sentence.**
5.6.1:13-14 says the filter logs `tenantId: "unknown"`; the lab's filter logs `"unresolved"`
(5.6.11:570, :1026, demo lines :1457, :1475) and 5.6.11's prose does not say the word
changed. Fix (+6 words in 5.6.11 Step 3): "a request that never reached the tenant guard
logs `unresolved` (it was `unknown`)".

**N-8. `failure domain` is used without a definition** (5.6.9:246, 5.6.16:567). Define in half
a sentence ("the set of things one bug can break") or write "one place where one bug leaks
across tenants".

**N-9. 5.6.9:238 prints the path `get("tenants.acme.corp.timeoutMs")`, which omits the
namespace of its own example.** The example's namespace is `tenantSettings` (:148), so the
path a reader would type is `tenantSettings.tenants.acme.corp.timeoutMs`; the result
(`undefined`) is true for both (my run, check 5), and 5.6.3's `register-as.mts` (:164) is
the run behind the claim. Fix (+2 words): the full path, as in `config-module.test.mts`'s
`tenants.tenants.t-globex.timeoutMs`.

**N-10. "An interceptor is too late for the filter" is a cause; key note 10 says the cause is
not claimed.** 5.6.7:234-236 ("an interceptor is too late for the filter"), 5.6.16:586-587
(same), against 5.6.16:584 ("the cause is not claimed, only the result") and D236. The run
shows the result (the filter read `-`) and the plan has no probe of the cause. Fix (no
words): "an interceptor's `run` did not reach the filter (the run)" in both places.

## Needs author decision

1. **F-1**: fold the malformed-JSON cases into the existing `bad` list (recommended: `test:nest`
   stays 125, no count changes anywhere) or add a new test (126 everywhere); and whether to add
   a hand mutant for the new handler to the 219 (recommended yes; re-save the Lab A probe
   twice).
2. **F-9**: keep the ratios with the explaining sentence (recommended, +22 words) or print the
   order only (D221's wording; drops the 1.1 x lines and the 2.5 x line from 5.6.12).
3. **F-11**: `.strict()` on the per-tenant settings (recommended; one call, one case).
4. **F-7**: save two more runs of `scope-cost.mts` as `-run2` and `-run3` so the sentence "as
   it did in two of three repeats" has files behind it (recommended), or word it without a
   count ("may come first").

## Fix order for the fix pass

F-1 (code, the existing test, the printed block, re-save `lab-a-*` files that print
`namespaces.mts`; run `npm test`, `npm run typecheck`, the mutant probe twice if a mutant is
added), F-11 (same files), F-13 (example file; re-run `config-module.mts` twice), then the
minors in section order (F-2, F-3, F-4, F-5, F-6, F-7 to F-10, F-12, F-14, F-15, F-17) and
the nits; F-16 and the glossary rows with the section edits; after the template edits run
`node examples/5.6/build-section.mjs`, `node examples/5.6/build-key.mjs`, `--check` on both,
`node examples/5.6/check-blocks.mjs` and the five older ones, `node scripts/check-book.mjs`,
`node scripts/check-refs.mjs`, `cd site && npm test`; only F-1, F-11, F-13 (and F-7 if two
runs are saved) change code or a saved output (re-save twice and compare), the rest is
template text. Budget: about +165 prose words, ending near 6,155 of 6,950.

## Resolutions

Fix pass 2026-12-30 on `claude/part-05` (Node.js 26.14.0). All 27 findings are fixed (1
major, 16 minor, 10 nit), none declined. The author's standing delegation took the
reviewer's recommended option on the four "Needs author decision" items (D257 to D260);
the rest follow the proposed fixes (D261). Every changed example was run twice and
re-saved; generated sections were edited only in `examples/5.6/templates/` and
`examples/5.6/key-template.md`, then rebuilt.

- **F-1** fixed (D257). `readTenants` in `namespaces.mts` maps the `SyntaxError` to
  `ConfigError(["TENANTS_JSON"])`; the cases (`"not json s3cr3t"`, `""`) are in the
  `bad` list of `config-module.test.mts` with a value fragment the message must not hold;
  `test:nest` stays 125. Proof on the real process: the lab demo has a fourth stage,
  `TENANTS_JSON=not json s3cr3t` on 3747: `ended, exit code 2`, `invalid configuration:
  TENANTS_JSON`. Hand mutants added: handler removed, handler names the text,
  `.strict()` removed (the last is F-11). Lab A's mutant probe, run twice on the fixed
  tree (scratch copy without Lab B's files, baseline 123): 224 candidates (139
  generated, 85 by hand), 34 skipped, 190 run, 168 killed by own tests, 1 by another
  file, 4 hung, 17 survived; the survivors are the same 17 (sixteen `readonly` fields
  that only `tsc` rejects, one `useClass`); the five new mutants all die, each by the
  new `bad` cases; the two runs are byte-identical (output, detail and `.tsv`). Re-saved:
  mutants, survivors (ids shifted by two), demo, and the two diff stats; the hang probe
  re-ran equal. 5.6.11 prints the new file and says so in Step 1; the summary's cheat
  sheet line `Registry` names bad JSON and the unknown key. No closed section prints a
  changed live file (`check-blocks` 5.1 to 5.5 clean).
- **F-2** fixed: table cell "at boot for a global enhancer, else at run time"; 5.6.6 and
  key note 5 say the two cases apart.
- **F-3** fixed: 5.6.7 says 4.7.10 saw the leak only with `--no-async-context-frame`.
- **F-4** fixed: 5.6.8 and key note 6.
- **F-5** fixed: "in its constructor; it can read it later, as Lab B does" (5.6.8), "at
  build time" (note 6).
- **F-6** fixed: `current` defined in 5.6.7 (5.6.9's citation now holds); **hermetic**
  defined in 5.6.4; `property test` explained in 5.6.10 and the 4.2.15 citation made a
  separate sentence about mutants. Glossary rows added for all three.
- **F-7** fixed (D260): `scope-cost-output-run2.txt` and `-run3.txt` saved; all four
  saved runs have `als` first and `baseline` winning 2 rounds; the sentence is "in all
  four saved runs" and says the order can reverse (the review's unsaved repeats did).
- **F-8** fixed: "the mean time per request in each round and the median of the five
  rounds"; "the box of Section 5.6.7"; the glossary row follows.
- **F-9** fixed (D259): ratios kept with the explaining sentence; key note 4.
- **F-10** fixed: "no object per request" (5.6.5 table, 5.6.6), "Cost stays flat."
  removed from 5.6.7 and key notes 5 and 10.
- **F-11** fixed (D258): `.strict()` on the per-tenant settings, a `timeoutMS` case in
  the `bad` list, a clause in 5.6.11; the mutant dies.
- **F-12** fixed: 5.6.9 names "a schema per tenant (a database one, not Zod)"; key note
  8 follows; the question stays.
- **F-13** fixed: `ConfigModule.forRoot({ ignoreEnvFile: true })` in `config-module.mts`;
  `probe-config-module.sh` twice, outputs unchanged.
- **F-14** fixed: the path `examples/5.6/plan-probes/11-nestjs-cls-output.txt` and "a
  temporary install, not a dependency of the book" in 5.6.5.
- **F-15** fixed: one sentence in 5.6.7 (the example's filter answers 500 for everything
  it catches; the lab's filter keeps the 404).
- **F-16** fixed: the 22 glossary rows sorted into place, plus `current()`, `hermetic
  configuration`, `property test` and `failure domain`.
- **F-17** fixed: 5.6.2 (the typo and its diagnosis), 5.6.5 ("the common mistake"),
  5.6.8, 5.6.9 and 5.6.10 (one performance sentence each).
- **N-1** fixed: every prose line of the generated files is at most 90 columns (the
  generator comment on line 1 and table rows excepted). **N-2** accepted as is.
  **N-3** fixed (D256). **N-4** fixed in the summary. **N-5** fixed. **N-6** fixed.
  **N-7** fixed. **N-8** fixed (defined in 5.6.9, glossary row). **N-9** fixed.
  **N-10** fixed in 5.6.7 and key note 10.

**Numbers after the fix pass.** `test:nest` 125 pass, 0 skipped (unchanged); `npm test`
669 then 125; `server/test` 287; `api-express/test` 76; site `npm test` 14. Chapter prose
6,344 (limit 6,950); key 1,440 (hard stop 1,450), interview notes 100 to 107 by the D44
count; 5.6.11 is 428 of its plan ceiling 421 (the one section over), every other section
is at or under its ceiling. **Gates:** `check-book` (742 files), `check-refs` (0 broken),
`typecheck:examples` (three ok), acme-orders `npm run typecheck` (0), `build-section
--check` and `build-key --check` 5.1 to 5.6 equal, `check-blocks` 5.1 to 5.6 (0 problems).
`closedAt` of 5.6 stays `null` until the first commit of Chapter 5.7 (D262).
