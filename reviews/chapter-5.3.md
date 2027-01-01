# Review — Chapter 5.3 NestJS Architecture: Modules, Providers & Dependency Injection

Reviewed 2026-12-30 on branch `claude/part-05` (HEAD 2e8f4c5, "Section 5.3.16"),
Node.js 26.14.0 (`source /opt/nvm/nvm.sh && nvm use 26`; `node -v` printed `v26.14.0`),
`@nestjs/common`, `core`, `platform-express`, `testing` 12.8.0, `reflect-metadata` 0.2.2,
`rxjs` 7.8.2 from the repository's own `node_modules`, Linux, root. The reviewer edited no
book, example, acme-orders or course file; the only file written in the repository is this
one (`git status --short` was empty before this file and after every probe). All scratch
work lives in the session scratchpad: a copy of `scripts/`, `examples/5.3` and
`acme-orders` without `web`/`web-next` (HEAD, for the Lab B runs), a copy of the whole
`acme-orders` (for `npm test`), a `git archive` of commit 55c1339 (Lab A, for the Lab A
runs), a mutant-sample harness (the author's probe scripts with an id filter), three tiny
scratch programs and one CommonJS emit probe. Everything that binds a port ran one thing
at a time (port 0, or 3713 to 3718 through the chapter's own demo scripts); the mutant
samples ran one mutant after the other, never two probes in parallel.

Verdict: **ready after fixes.** The evidence base is strong: every one of the 37 examples
whose saved output I re-ran printed it again byte for byte (the `$` line aside), including
the CLI scaffold (network), the quiz, the six exercise checks (six FAIL, six PASS,
`children left alive: 0`), both lab demos and the Lab B differences table; `npm test` gives
669 + 34, `typecheck` exits 0, `server` 287, `api-express` 76; 47 of the mutants I re-ran
(20 Lab B, 14 Lab A, 13 exercise, run one at a time) gave the saved verdict, hung ones
included; every number in the prose that is named in the review brief (34; 136/124/109/2/13;
137/123/111/12; 6,458) matches the saved reports; every Nest-internals claim I checked in
the 12.8.0 source says what the text says (`nest-application-context.js:257`, ESM-only,
`engines.node >= 20`, strict defaults, `listen()` calling `init()`); `docs.nestjs.com` is
written as "recalled, verify" everywhere and quoted nowhere. What is open: **two major
findings, both teaching errors a senior interviewer would catch** (the chapter says
`@Injectable()` is what makes `tsc` emit `design:paramtypes`, and that `listen()` runs no
hook; the source and two scratch runs show both are wrong as written), eleven minor, four
nit. Nothing blocks 5.4; F-1 and F-2 should be settled before the chapter is marked
complete.

Counts: blocker 0, major 2, minor 11, nit 4 (17 findings).

Word budget (state for the fix pass): `node scripts/word-count.mjs --sections` gives
**6,458** prose words for Chapter 5.3 (cap 7,000): **542 free**. Applying every fix below
adds about 230 words (F-1 +38, F-2 +24, F-4 +35, F-6 +15, F-7 +8, F-8 +35, F-9 +30, F-10
+4, F-11 -1, F-12 +25, F-13 +12, N-2 +7, N-4 -2, key +7), ending near 6,690, so about 310 stay free. Two
sections get close to their plan ceilings (5.3.3: 435 now, about 473 with F-6, F-7 and
F-12, ceiling 475; 5.3.11: 437, about 472 with F-4, ceiling 475). **5.3.16 is at 1,436 of
its 1,450 hard stop (14 free), so every change to the key must be word-neutral to +7**: F-2
(note 9 and the cheat-sheet line), F-5 (the SWC sentence of note 3) and F-8 (title of note
8) are the only ones that touch it, and F-2 and F-5 name where to cut. 5.3.2 to 5.3.15 and
5.3.16 are generated files: every text fix is made in `examples/5.3/templates/` or
`examples/5.3/key-template.md` (named per finding) and `build-section.mjs` /
`build-key.mjs` re-run (`--check`); a printed example is fixed in its own file, never in
the book. Line numbers below are of the generated book files unless a template is named.

## Checks run and results

1. **Gates.** `node scripts/check-book.mjs`: "694 files checked, no problems".
   `node scripts/check-refs.mjs`: "4308 reference(s), 0 broken, 158 forward" (the two 5.3
   forward notes: Chapter 5.10 at 5.3.16:13 and :573 is a planned chapter, as the checker
   says). `npm run typecheck:examples`: all three tsconfigs "ok" (the Nest one included).
   Builders: `examples/5.3/build-section.mjs --check` prints "equal" for all 15 sections,
   `build-key.mjs --check` "equal" for 5.3.16, `check-blocks.mjs` "16 sections, 84 code
   blocks, 70 text blocks, 1105 text lines; 0 problems". In a full scratch copy of
   `acme-orders` (HEAD): `npm test` prints **669** pass then **34** pass (two summaries,
   0 fail); `npm run typecheck` exit 0; `node --test server/test/` **287**; `node --test
   api-express/test/` **76**. I did not run the site's `npm test` (no book convention
   changed in 5.3).
2. **Re-runs under Node 26.14.0, one at a time, diffed against the saved output.** Every
   `*-output.txt` of `examples/5.3` whose command is a plain `node scripts/run-nest-example.mjs
   examples/5.3/<x>.mts` (31 files) equal. The six whose printed command is a pipe or a
   multi-command block were re-run through the author's own probe scripts in a scratch copy
   (`probe-decorators.sh`, `probe-nest-application.sh`, `probe-testing.sh`; each runs its
   examples twice and prints "two runs identical") and compared with the repository's
   files: all equal, including `build-output`, `tsx-output`, `node-fails-output`,
   `boot-log-output`, `abort-default-output`, `cli-scaffold-output` (the scaffold really
   gives 18 files, 45 `AGENTS.md` lines and the `@nestjs/observe` wiring today),
   `testing-module-output` and `real-store-leak-output`. Also equal: the quiz
   (`quiz/quiz.mts`, nine lines), `probe-reading.sh` (five pages 200 today),
   `lab-b-demo.sh` (ports 3716-3718), `lab-a-demo.sh` (ports 3713-3715, run from the Lab A
   commit, see F-4), `lab-b-differences.mts` (nine rows, eight DIFF), `exercises/run-all.sh`
   (six FAIL, six PASS, `children left alive: 0`). The `toy`, `broken/` and `plan-probes`
   outputs were not separately re-run beyond `toy-fails`, `toy-container`, `toy-swap`,
   `by-hand` (all equal).
3. **Claims against saved outputs and the 12.8.0 source (36 checked).** The 5.3.3 rows
   (`SyntaxError: Invalid or unexpected token`, `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX`,
   TS1241/TS1270, TS5011, `reading 'value'` and `reading 'greet'`); 5.3.4 (`listening`
   false, false, true; Express 5.3.0; five boot lines); 5.3.5 (`built: 2` and `built: 1`,
   string tokens collide, `@Optional()` hides a typo); 5.3.6 (the five wirings, `Prices
   built: 1`, injected `ModuleRef` strict by default: `injector/module.js:439`
   `strict: options.strict ?? true`; `app.get` not strict: `nest-application-context.js:88`);
   5.3.7 (`built 2`/`2`/`1`); 5.3.8 (`3,3,3`, `transient 2`, `resolves 3, built 2`);
   5.3.9 (`nest-application-context.js:257` is `process.kill(process.pid, signal)`, the
   `else` of `useProcessExit` at 249-257; ESM-only and `engines.node >= 20` in
   `@nestjs/core/package.json`); 5.3.10 (the four tests, `RootTestModule`, the
   `true !== false` leak); 5.3.14 (137 listed, 14 skipped, 123 run = 97 + 13 + 1 + 12; the
   per-exercise lines 11 + 10 + 14 + 26 + 26 + 24 = 111 killed or hung and 11 + 13 + 15 +
   33 + 27 + 24 = 123 run; 111/123 = 90.2%; the eight survivor groups 2 + 1 + 1 + 3 + 2 + 1
   + 1 + 1 = 12). Versions agree with `course/versions.md` rows 10, 14, 15, 28, 541, 542
   (TypeScript 6.0.3, Nest 12.8.0, CLI 12.1.0, tsx 4.23.15, `reflect-metadata` 0.2.2, rxjs
   7.8.2, `latest` published 2026-12-29, `legacy` 11.2.16). `docs.nestjs.com` answers 403
   through the proxy (confirmed once, not retried); it is quoted nowhere (only "recalled,
   verify at" in 5.3.7:24, 5.3.8:276, 5.3.9:40, 5.3.10:448 and 5.3.16:57-62).
4. **Numbers.** Tests 34 = Lab A 14 (4 `providers.test.mts` tests replaced) -> 10 kept + 24
   new (5.3.12:367); `npm test` 669 + 14 = 683 (5.3.11) and 669 + 34 = 703 (re-run).
   Lab A mutants 74 generated, 9 skipped, 65 run = 48 + 3 killed, 1 hung, 13 survived;
   "nine behave differently, four alike": the `.tsv` gives 9 observable and 4 same-behaviour
   (g1, g13, m42, m43); "typecheck rejects nine of the 13": TS2339 for g1/g11/g12/g13 and
   TS6133 for m12/m25/m27/m42/m43 = 9, correct. Lab B mutants 136 generated, 12 skipped, 124
   run = 100 + 9 killed, 2 hung, 13 survived: equal. **One mismatch: "the nine that live on,
   and five new ones" (F-3).** Word count 6,458 = the sum of the 16 sections of
   `word-count.mjs --sections`; the key is 1,436.
5. **Lab A mutants, 14 re-run one at a time** (my harness: the author's
   `probe-lab-a-mutants.sh` with an id filter, over a `git archive` of 55c1339; apply, `tsc
   --noCheck` build, the area's own test file, then the others, `timeout -k`): g1, g6, g13,
   m1, m12, m25, m42, m47 survived and m48 hung, as saved; g14, m4, m17, m31, m46 killed, as
   saved. **All 14 equal.** The survivor reasons read against the code: `store.module.mts`
   `readonly store` (typecheck TS2339) and the two `@Injectable()` rows are true; the claim
   that removing `@Injectable()` leaves every test passing because the `@Inject` decorators
   make `tsc` emit the types is true, and is the evidence for F-1.
6. **Lab B mutants, 20 re-run one at a time** (same harness over the HEAD tree): g6, g33,
   g11, g55, m5, m16, m27, m38, m49, m60 killed; m23 and m56 hung (exit 124); g7, g15, g60,
   m19, m37, m68, m71, m75 survived. **All 20 equal the saved verdict.** The survivor
   classes add up to 13 (1 await, 1 build, 2 + 2 decorator, 3 field, 2 statement, 2
   token), of which 8 are Lab A rows retried (the `(Lab A)` classes) and 5 are Lab B's own
   rows; but g7 (the `StoreCloser` field) is the counterpart of Lab A's g1 (F-3).
7. **Exercise mutants, 13 re-run** (the author's probe with an id filter): g1 (typed), g2,
   g3, g50, g75, m42 killed; g9, g10, g33, g46, m24, m28 survived; g39 hung. All equal. The
   survivor reasons ("Cleanup only", "Equivalent", "Gap by design") are true by reading
   `solutions/`.
8. **Interview, quiz, key.** Ten interview questions each with a follow-up (8-12 allowed);
   nine quiz items (8-10), answers only in 5.3.16 (5.3.15 prints the program and says
   "Predict first"); six exercises (two guided, two independent, two challenge), six full
   solutions printed byte-equal from `solutions/` (`check-blocks` equal). Note word counts
   by the D44 rule (whitespace split, bold heading included; without it in brackets): 100
   [91], 100 [92], 100 [90], 102 [95], 102 [97], 100 [96], 105 [99], 101 [93], 105 [98], 100
   [90]: all at least 100. Teaching accuracy of each note read against the runs: notes 1, 2,
   4, 5, 6, 7, 10 trace to the named output files; notes 3, 8 and 9 carry the issues F-5, F-8
   and F-2. Quiz answers equal `quiz-output.txt` and my re-run.
9. **Processes and files.** `pgrep -f '^[^ ]*node .*(examples/5\.3|api-nest|run-nest-example)'`
   printed nothing after every probe and prints nothing now; no `examples/dist` in the
   repository; `ls /tmp | grep leak-` finds nothing; `git status --short` is empty before
   this file. `acme-orders/api-nest/dist/` exists and is git-ignored (made by the authors'
   runs; I built only in scratch copies).

## Findings

### Major

**F-1. 5.3.4 and 5.3.13 say `@Injectable()` is what makes `tsc` emit `design:paramtypes`;
`tsc` emits it for any class that has any decorator, and `@Injectable()` only records two
flags.** Location: 5.3.4:11-12 ("**`@Injectable()`** makes `tsc` emit the class's
`design:paramtypes`, so constructor injection by class type works"), 5.3.13:212 ("No
`@Injectable()` means no metadata"), glossary row `@Injectable()` (course/glossary.md:25,
"marks a class so `tsc` emits its `design:paramtypes`"); the same idea sits under 5.3.4:184
("`tsc` emitted no metadata", true there only because that class has no decorator at all).
Evidence, source: `@nestjs/common/decorators/core/injectable.decorator.js:31-35`:
`Injectable(options)` returns a function that only calls `Reflect.defineMetadata` for
`__injectable__` and `SCOPE_OPTIONS_METADATA`; the emission of `design:paramtypes` is the
compiler's, triggered by the presence of a decorator (`emitDecoratorMetadata`), which the
text itself says in 5.3.3:90-92. Nest's scanner reads `__injectable__` only to recognise a
class as injectable (`@nestjs/core/scanner.js:509-511`, used at 114); the injector reads
`design:paramtypes` (`injector/injector.js:328, 386, 406`). Evidence, runs: (a) the book's
own Lab A and Lab B survivors: removing `@Injectable()` from `OrderParser` and
`OrdersService` (Lab A m25 and Lab B m19 and m37, re-run by me: survived) leaves all 14 and all
34 tests passing, "the `@Inject` decorators make `tsc` emit `design:paramtypes` anyway"
(5.3.11 and 5.3.12 mutant reasons); (b) my scratch program (in the Nest runner, not saved in
the repository): a class with a no-op `@marked` decorator, **no `@Injectable()`**, provided
in a module: `design:paramtypes` is `['Clock']`, `Reflect.getMetadata("__injectable__")` is
`undefined`, and `app.get(Billing).clock === app.get(Clock)` is `true`. So the sentence
teaches a wrong cause, and an interviewer's "does a class need `@Injectable()` to be
injected?" gets the book's answer wrong (the right one: it needs *a* decorator for the
metadata; `@Injectable()` is the conventional one, it also carries the scope, and the
class is not recognised as injectable without it). Fix (5.3.4 template): "**`@Injectable()`**
marks a class as managed by the container. Any decorator on a class makes `tsc` emit its
`design:paramtypes` (Section 5.3.3), so `@Injectable()` is the one that is always there:
**constructor injection by class type** works with it." (+30 words; 5.3.4 is 438 of a 486
ceiling). 5.3.13:212 (`templates/5.3.13-common-mistakes.md`): "No decorator on the class means
no metadata (`@Injectable()` is the one Nest expects): the parameter is `undefined`" (+8).
Glossary row: replace "marks a class so `tsc` emits its `design:paramtypes`" by "marks a
class as injectable; any class decorator makes `tsc` emit `design:paramtypes`". Optionally
one line in the 5.3.4 version box: "Source: `injectable.decorator.js` 31-35". The key does not
repeat the claim (note 2 says "`tsc` with `emitDecoratorMetadata`"). **No saved output
changes.** Not an author decision.

**F-2. "`listen()` ran no hook" (5.3.9:39, cheat sheet 5.3.16:27, note 9 at 5.3.16:624,
glossary row "lifecycle hooks") is true only after `init()`; `listen()` on its own runs the
start hooks.** Location as listed. Evidence, source: `nest-application.js:393-398`
(`async listen(...)`: `if (!this.isInitialized) { ... await this.init(); ...`), and the
chapter's own 5.3.4:127 ("fits `listen()` calling it first") and glossary row `app.init()`
versus `app.listen()`. Evidence, run (scratch program, not saved): `NestFactory.create`, then
`await app.listen(0, "127.0.0.1")` with no `init()`: after create `none`, after listen
`onModuleInit,onApplicationBootstrap`. The saved `lifecycle.mts` calls `init()` first, so its
"after listen: no hook" is correct, but the shortened forms in the cheat sheet ("listen()
runs none") and note 9 read as a general rule, and `listen()` alone is how almost every Nest
`main.ts` starts. A reader who learns "listen() runs no hook" will wrongly think an
`onModuleInit` is skipped in production. Fix: 5.3.9 template, sentence at line 39: "`listen()`
ran no hook because `init()` had run; `listen()` alone calls `init()` first
(`nest-application.js:393-398`), so the start hooks run then" (+24 words; 5.3.9 is 309 of a
356 ceiling). Key, word-neutral: cheat sheet "listen() runs none" -> "listen(): none after
init()" (+1); note 9 "`listen()` ran no hook" -> "`listen()` after `init()` ran no hook" (+2),
and cut 3 words in the same note (for example "A shell reports that SIGTERM end as 143"
-> "A shell reports that end as 143": -2, and "the server was still not" -> "the server not":
-2). Glossary row `lifecycle hooks`: "`listen()` ran none" -> "`listen()` after `init()` ran
none". **No saved output changes** (a one-line probe in `lifecycle.mts` is optional, not
needed: the source cite carries it). Not an author decision.

### Minor

**F-3. 5.3.12:1393-1396 "Four of Lab A's 13 survivors now die ...; the nine that live on,
and five new ones" adds to 14, but 13 survived.** Evidence: `lab-b-mutants-output.txt`: 13
survivors, of which 8 are the `(Lab A)` rows retried (m68-m75) and 5 are not, but one of
those five, g7 (`store.module.mts:23`, the `StoreCloser` field), is the counterpart of Lab
A's g1 (`store.module.mts:25`): Lab A's 13 = 4 that die in Lab B (g6 the slow `close()`, m12
the default sink, m42 and m43 the imports) + 9 that live on (g1 as g7, g11, g12, g13, m1, m2,
m25, m27, m47); so the new ones are **four** (g15, g60, m19, m37). Fix
(`templates/5.3.12-lab-modules-host.md`): "five new ones" -> "four new ones" (0 words). The
key's "13 alive" is right.

**F-4. The three Lab A commands printed in 5.3.11 do not reproduce at HEAD and the book does
not say so (the 5.1 F-3 and 5.2 F-5 finding again).** Location: 5.3.11:698 (`$ bash
examples/5.3/lab-a-demo.sh`), :726 (`probe-lab-a-mutants.sh`), :841
(`probe-lab-a-survivors.sh`). Evidence: the scripts' headers say "It reads the LIVE tree";
D107 records that they "no longer run on the Lab B tree", but no sentence in the book says it
(`grep -n "live tree\|55c1339\|git archive" 5.3.11` finds nothing). I ran `lab-a-demo.sh` at
HEAD in a scratch copy: every request answers `000` and the log shows `UnknownElementException`
(`instance-links-host.js:47`), because Lab B made `CoreModule` dynamic; from a `git archive` of
55c1339 the demo equals its saved output. The `npm run test:nest` blocks (14 tests, ten runs)
likewise print the Lab A state, while HEAD prints 34, which a lab reader expects but the GUIDE
does not say. Fix (`templates/5.3.11-lab-first-module.md`, one sentence before the demo
block, +35 words): "The commands below print Lab A's state: at HEAD Lab B has replaced it
(Section 5.3.12). To rerun them, unpack the Lab A commit (`git archive 55c1339 acme-orders`)
and run the scripts there." **Needs author decision** only if the author prefers to point the
three scripts at `chapter-state` copies instead (the 5.2 review offered the same choice).

**F-5. Interview note 3 and 5.3.3:259-260 say "SWC and the Nest CLI's build wait for Chapter
5.10"; the Part plan gives 5.10 only "SWC named", not the CLI build.** (The key writer asked
for this double-check.) Evidence: `course/plans/part-05.md:165` ("build for production
(`tsc`, SWC named) | 5.10"), :427 (5.10 Lab B: "a `Dockerfile` for `api-nest` (build with
`tsc`, run `node dist`)"), :505 ("building and shipping"), `course/plans/chapter-5.3.md:327-328`
("SWC and the Nest CLI's build (named; 5.10 names SWC)"), Part plan
:543 (`@swc/core` 1.16.32, `unplugin-swc` 2.0.0 "named only, not installed"). No plan
line gives `nest build` or `nest start` to any chapter, and 5.3.4:248 lists both as "Not
run". There is no 5.10 chapter plan yet (outline only lists the title), so "wait for Chapter
5.10" is a promise nobody has taken for the CLI build. Fix, key (word-neutral +1):
"SWC and the Nest CLI build wait for Chapter 5.10." -> "SWC is named in Chapter 5.10;
`nest build` is not run here." In 5.3.3:259-260 (`templates/5.3.03-...`): "SWC and the Nest
CLI's build are Chapter 5.10." -> "SWC is Chapter 5.10's; `nest build` is not run here." (0
words). **Needs author decision**: either this wording, or add `nest build` to the 5.10 plan
(then the sentence can stay).

**F-6. The 5.3.3 correction of 1.12.4 is right for the run it covers, and over-reaches in
three places.** Location: 5.3.3:5, :252-253, and the closed 1.12.4:86 ("Decorators are not
erasable (Chapter 5.3); use tsx or a bundler for them"). (a) 5.3.3:5 "under `tsx` it starts,
then answers 500 with no boot error" is true only with the two options; the section's own
first `tsx` run (no flags, root tsconfig) fails loudly with `TypeError: Cannot read
properties of undefined (reading 'value')`, and D104 found the same for the lab (loud under
the root tsconfig, silent with `--tsconfig api-nest/tsconfig.json`). Fix (+7): "under `tsx`
with the two options it starts, ...". (b) 5.3.3:252 "Section 1.12.4's 'use tsx or a bundler'
therefore holds only when every parameter carries `@Inject`" covers "a bundler" with a run of
`tsx` only; SWC is "Not run" in the version box, and a bundler that emits decorator
metadata (SWC's `decoratorMetadata`, recalled, verify) would not need `@Inject`. Fix (+8):
"therefore holds for `tsx` only when every parameter carries `@Inject` (a bundler was not
run)". (c) 1.12.4 itself still says "use tsx or a bundler" with no pointer (D84: closed, not
edited). **Needs author decision**: leave as is (the correction lives in 5.3.3, as D84
chose), or add "(Section 5.3.3 qualifies this)" to the 1.12.4 template (+5 words there;
recommended, it is the only way a reader who stops at 1.12.4 learns it).

**F-7. 5.3.3:183 "Without `rootDir`, emit fails" is too strong.** Evidence: the saved
`build-output.txt` shows `error TS5011`; I removed `rootDir` from a scratch copy of
`examples/tsconfig.nest.build.json` and ran `npx tsc -p`: exit 2 with TS5011 ("The common
source directory ... is './5.3'"), **and 59 `.mjs` files were still written** (under
`dist-nr/5.3/`, a different layout). That is what 5.3.11:104-105 says of another error
("exits 2 yet still writes every file"); `run-nest-example.mjs` stops on the exit code.
Fix (+8): "Without `rootDir`, `tsc` exits 2 with TS5011 and lays the output out under another
root." **No saved output changes.**

**F-8. Interview Q8 / note 8 and 5.3.15:26 title the cycle "in ESM"; the error is the class
temporal dead zone of an ES2015+ target, not a module-system fact, and the chapter shows one
file only.** Location: 5.3.15:26, 5.3.16:614 (note 8), 5.3.8:60-75 and the version box. Evidence:
my scratch CommonJS emit (`module node16`, package type `commonjs`, `target ES2024`,
`experimentalDecorators` + `emitDecoratorMetadata`, the same two `@Injectable()` classes):
`node out/cyc.js` prints `ReferenceError Cannot access 'Invoices' before initialization`
(the `TS1479` type error about importing an ES module from CommonJS did not stop the emit),
so ESM is not what causes it. The chapter plan's probe P7 also ran "across two files" (same
error); the book shows neither the target nor the two-file case, which is the cycle readers
actually meet (two files importing each other). Fix: title "What is a circular dependency in
Nest (5.3.8)?" (key note 8 and 5.3.15, -1 word each); in `templates/5.3.08-scopes-cycles.md`
after the `ReferenceError` block add "It is the `let`-like binding of a class at an ES2015+
target (`ES2024` here), so a CommonJS emit gives the same error; two files that import each
other give it too (probe P7 of the plan, `plan-probes/06-circular-output.txt`)" (+35; do it
only if the section has room, 377 of 432). The version box's "Recalled docs show `forwardRef`
on class-typed parameters" already hedges the other side. Not an author decision.

**F-9. 5.3.7 states "a registration owns its providers" as the reason equal options give two
instances; the source gives the actual cause and a switch the text does not mention.**
Location: 5.3.7:50-52 and key note 6 ("a registration owns its providers"). Evidence:
`@nestjs/core/injector/container.js:29-36` (the default key factory is
`ByReferenceModuleOpaqueKeyFactory` unless `moduleIdGeneratorAlgorithm === 'deep-hash'`);
`injector/opaque-key-factory/by-reference-module-opaque-key-factory.js:20-33` (the module id
is stored on the object the static method returned, `originalRef[K_MODULE_ID]`, so a new
object means a new id however equal its content); `common/interfaces/nest-application-context-options.interface.d.ts:42-48`
(`moduleIdGeneratorAlgorithm?: 'deep-hash' | 'reference'`, `@default 'reference'`). That is
why "one object imported twice is one" and "equal content is two", and it is version
sensitive (the typings name the option; older behaviour is recalled only). The text gives the
observation (`built 2`) as the cause, against the section brief ("give a cause only if a run
or the shipped source shows it"; here the source shows a better one). Fix
(`templates/5.3.07-dynamic-modules.md`, after "(`built 1`)", +30 words): "Nest 12.8.0 keys a
dynamic module by the reference of the object `register` returns
(`injector/container.js` 29-36), so equal content is two modules; the option
`moduleIdGeneratorAlgorithm: 'deep-hash'` (typings; not run) keys by content." and the same
as a clause of note 6 (key-neutral: replace "a registration owns its providers, so equal
options are still two registrations" by "Nest keys a dynamic module by the returned object").
**Needs author decision**: cite only (recommended), or add a short run of `deep-hash`
(one new example and a saved output, about +20 words more).

**F-10. 5.3.6:219-221 ("The first run is the broken one. The error names the module that
asked (`HiddenApp`) ...") sits after the `ModuleRef` run, where "the first run" reads as
`moduleRef.get(Prices)` and `HiddenApp` is not in scope.** Evidence: it explains
`encapsulation.mts`'s first boot (5.3.6:131-135 area); the template ordering put it after the
`module-ref.mts` block. Fix (`templates/5.3.06-...`): move the paragraph to follow the
`encapsulation.mts` output (before "`HiddenPricesModule` lists `Prices` and no `exports`")
and start it "The first boot is the broken one." (+4; the paragraph exists once, nothing
else moves).

**F-11. Five cross-references point at something that is not there.** (a) 5.3.8:60 "Section
5.3.2 guessed this failure; here it is run": 5.3.2 contains no guess about the cyclic
failure any more (D95 said so, then D101 (3) did not run it; `grep -n -i guess 5.3.02` is
empty). Fix: "Here is the real failure, with both parameters typed by class:" (-3). (b)
5.3.8:38 "`ModuleRef.resolve` (Section 5.3.6)": 5.3.6 shows `get`, not `resolve`; write
"`ModuleRef` (Section 5.3.6) and its `resolve`" (+2). (c) 5.3.7:137 "so a bad value stops boot
(Section 3.11.4)": 3.11.4 is "Configuration at build time and at run time" and has no
validation (`grep -i validat` is empty); the section that validates configuration at start is
4.8.3 (already in 5.3.1's prerequisites). (d) 5.3.9:111 and 5.3.16:627 "(Section 4.11.7)" for
"a shell reports that as 143": 4.11.7 is "PID 1, init processes and zombies" (it shows 143
once, in a table); the section that teaches 143 is 4.11.2 ("Signals and exit codes: 143 and
137"), whose line 208 even says "the re-raise keeps 143", which is exactly Nest's
`process.kill(process.pid, signal)`. Fix: 4.11.2 in both (key: same word count). All five are
zero or near-zero words.

**F-12. Two terms are used before they are defined or cross-referenced.** (a) 5.3.2:166
"`Ledger` is shared (a singleton)": "singleton" in the DI sense is defined nowhere before
5.3.8's DEFAULT scope (the glossary's "shared singleton" is 3.7.8's `globalThis` sense). Fix
(+10): "one instance for the whole container, a singleton (scopes: Section 5.3.8)". (b)
5.3.3's first example uses `@Module`, `@Controller`, `@Get`, `abortOnError`, `app.listen`,
`getHttpServer` and `app.close` before 5.3.4 and 5.3.6; line 7 points only at `@Injectable()`,
`NestFactory` and the controller. Fix (+15): extend the parenthesis in 5.3.3:7-8 to "(Section
5.3.4 defines `@Injectable()`, `@Module()`, `NestFactory`, `abortOnError` and `listen()`;
Chapter 5.4 the controller)".

**F-13. 5.3.1:25-26 lists nine prerequisites but the chapter relies on more.** Location:
5.3.1:25-26. The chapter plan's prerequisites (chapter-5.3.md:12-22) include 4.11.4, 4.11.12
and 4.5, and the sections cite 4.11.12 (5.3.9, 5.3.12), 4.11.2 or 4.11.7 (5.3.9), 4.2.15
(5.3.11, 5.3.12), 5.2.6 (5.3.6) and 5.2.9 (5.3.10). Fix (+12): add "4.2.15, 4.11.2, 4.11.12,
5.2.6 and 5.2.9" to the list (and 4.5 if the author wants the plan's list exactly).

### Nit

**N-1.** Eleven prose lines are longer than 90 characters, the brief's width rule for prose
(`check-book` does not flag it): 5.3.2:241 (91), 5.3.3:90 (107) and :242 (93), 5.3.4:130 (121),
5.3.9:112 (96), 5.3.11:16 (91), :32 (93), :33 (91), :905 (92), 5.3.13:229 (91) and :230 (92).
Re-wrap in the named templates (0 words).

**N-2.** 5.3.14:243-257 prints `$ bash examples/5.3/exercises/run-all.sh` followed by the 15
lines that start `FAIL:`/`PASS:` or say `children left alive`; the command itself prints 89
lines (the saved `exercises-output.txt`). Add "(only the summary lines are kept)" to the
sentence before the block (+7), as the brief's "runnable as printed" rule asks for a note
when output is cut.

**N-3.** Key note 7 (5.3.16:610) says "REQUEST isolates and rebuilds the graph each request";
the saved `scopes-output.txt` shows only the request-scoped provider and what bubbles up to
the controller are rebuilt (`shared 1` stays 1). Fix (word-neutral): "rebuilds the request-scoped
part of the graph each request".

**N-4.** 5.3.16:52-55: "the READMEs of reflect-metadata [README](...) and the Nest [README](...)"
repeats the word README three times in one sentence. Re-word to "the READMEs of
[reflect-metadata](...) and [Nest](...)" (-2). Also optional: cite `exceptions-zone.js:3`
(`DEFAULT_TEARDOWN = () => process.exit(1)`) in 5.3.4's version box as the source of "Nest
exits the process" (5.3.4:185-186, the saved `exit 1`), and `common/index.js:7` /
`core/index.js:7` (`import 'reflect-metadata'`) for "Nest loads it" (5.3.3:90); both are true
today but carry no citation, unlike the `nest-application-context.js:257` one.

## Teaching quality (check 2 of the review-section skill)

Step 1 (a real symptom) opens every core section: 5.3.2 (a root that must know the order),
5.3.3 (a `SyntaxError`, then a silent 500), 5.3.4 (the smallest program), 5.3.5 (an interface
that cannot boot), 5.3.6 (works in its module, fails next door), 5.3.7 (a fixed folder),
5.3.8 (a counter that counts once, a cycle that kills the process), 5.3.9 (a connection not
ready), 5.3.10 (a test that writes a folder). Step 2 (analogy) is present in all nine (hotel,
recipe card, house with a door list, template, two people waiting, bells, bench), thin in
5.3.3 (the side table). Step 7 is a saved broken run in all nine (`toy-fails`, `tsx`,
`notifier-fails`/`abort-default`, `token-errors`, `encapsulation`, `dynamic-fails`,
`cycle-class`, `failing-init`/`shutdown-signal`, `real-store-leak`). Step 6 (what if we
change X) is a run in each. Step 9 appears as a trade-off paragraph in each, with testing
(5.3.2 swap, 5.3.3 metadata test, 5.3.4 `init()`, 5.3.10) and security (5.3.4 attack
surface, 5.3.5 secrets in a factory, 5.3.8 request data in a shared instance) named where
they apply. Bullets and tables are 0 to 2% of the core sections' lines (the cheat sheet is a
`text` block, the key's checklist and further reading are exempt). `::: version` is kept in
every core section and both labs, the opposite of 5.2's F-1. No API is invented: every
method I did not read in the source was run, and `forRoot`/`register`/`forFeature` naming
is "recalled, verify". Plan consistency: the plan's seven prerequisites and ten out-of-scope
items are respected (Fastify, `Logger`, Terminus, `helmet`, SWC, guards, `ConfigService`
named once and owned by a later chapter); `ModuleRef.create`, `durable` and
`registerRequestByContextId` are "not run". The three corrections of earlier text (D84:
decorator error code, 1.12.4, TS1484 vs TS1272) are honest in 5.3.3; see F-6 for their limits.

## Summary table

| ID | Sev | Section / file to fix | Problem | Words |
| --- | --- | --- | --- | --- |
| F-1 | major | templates 5.3.04, 5.3.13, glossary | `@Injectable()` named as the cause of `design:paramtypes`; any decorator does it | +38 |
| F-2 | major | template 5.3.09, key-template, glossary | "listen() ran no hook" true only after `init()`; `listen()` alone calls it | +24 (+0 key) |
| F-3 | minor | template 5.3.12 | "nine ... and five new ones" = 14, survivors are 13 (four new) | 0 |
| F-4 | minor | template 5.3.11 | Lab A commands do not reproduce at HEAD; book silent | +35 |
| F-5 | minor | key-template note 3, template 5.3.03 | "Nest CLI build waits for 5.10": plan gives 5.10 only "SWC named" | 0 (key +1) |
| F-6 | minor | template 5.3.03, 1.12.4 template | 1.12.4 correction over-reaches (flags, bundler); no pointer in 1.12.4 | +15 |
| F-7 | minor | template 5.3.03 | "Without rootDir, emit fails": exits 2 but still writes | +8 |
| F-8 | minor | templates 5.3.08, 5.3.15, key-template note 8 | cycle titled "in ESM"; CJS gives the same error; one file shown | +35 |
| F-9 | minor | template 5.3.07, key-template note 6 | cause of equal options = two modules is by-reference keying (source) | +30 |
| F-10 | minor | template 5.3.06 | "first run is the broken one" paragraph after the wrong run | +4 |
| F-11 | minor | templates 5.3.07, .08, .09, key-template | five wrong or dangling cross-references | -1 |
| F-12 | minor | templates 5.3.02, 5.3.03 | "singleton" and five Nest names used before definition | +25 |
| F-13 | minor | template 5.3.01 | prerequisites incomplete | +12 |
| N-1 | nit | six templates | eleven prose lines over 90 characters | 0 |
| N-2 | nit | template 5.3.14 | printed `run-all.sh` output is cut without a note | +7 |
| N-3 | nit | key-template note 7 | "rebuilds the graph each request" overstates | 0 |
| N-4 | nit | key-template, template 5.3.04 | README repeated; two optional source cites | -2 |

## Needs author decision

(The standing delegation applies: the recommended option is taken unless the author says
otherwise.)

1. **F-5.** Recommended: reword to "SWC is Chapter 5.10's; `nest build` is not run here"
   (no plan change). Alternative: add `nest build` to the 5.10 plan and keep the sentence.
2. **F-6 (c).** Recommended: add "(Section 5.3.3 qualifies this)" to the 1.12.4 template,
   rebuild 1.12.4 and re-check the 1.12.x gates. Alternative: leave 1.12.4 closed (D84).
3. **F-9.** Recommended: cite the source and the typings option, name the older behaviour
   as recalled (+30). Alternative: add a run of `moduleIdGeneratorAlgorithm: 'deep-hash'`
   (one new example, two saved outputs, +20 more words).
4. **F-4.** Recommended: one sentence in 5.3.11 (as D45(b) did for 5.1.11). Alternative:
   point the three Lab A scripts at `chapter-state` copies of the Lab A tree.

## Not verified

- The full Lab A table (74 generated, 65 run), the full Lab B table (136, 124) and the full
  exercise-mutant table (137, 123) were not re-run; I re-ran 14, 20 and 13 and all equal. The
  survivor reasons of the rest were read, not re-run, apart from the 13 + 8 + 12 rows above.
- The ten-run repeat blocks (`pass 14`, `pass 34`, idle and under eight busy loops) were
  checked as saved files and as one run each, not as 40 runs.
- Fastify, `createApplicationContext`, `nest start`, `nest build`, `durable` and the other
  "not run" items of the version boxes: not run, and the text says so.
- The Nest guides (`docs.nestjs.com`, 403): only the "recalled, verify at" lines exist, and
  I did not try to verify them. The older Nest behaviour (deep-hash default) in F-9 and the
  SWC `decoratorMetadata` option in F-6 are recalled, not read.
- The site's `npm test` was not run.

## Process hygiene

No process, file or temp directory of mine is left in the repository: the strict `pgrep`
above printed nothing after the last probe; `git status --short` showed nothing but this file;
no `examples/dist` and no `leak-*` folder in `/tmp`. The scratchpad (the copies of `scripts/`,
`examples/5.3` and `acme-orders`, a `git archive` of 55c1339, the filtered probe harnesses,
three scratch Nest programs and a CommonJS emit probe, plus symlinks to the repository's
`node_modules`) remains outside the repository; none of it binds a port.

## Resolution

Fix pass 2026-12-30, branch `claude/part-05`. All 17 findings are fixed, none declined (two
major, eleven minor, four nit); the four author decisions took the recommended option
(D115 F-5, D116 F-6(c), D117 F-9, D118 F-4; D119 and D120 log the probes and choices).

- **F-1, F-2, F-7, F-8** have saved, twice-run probes: `examples/5.3/injectable-probe.mts`,
  `listen-probe.mts`, `no-rootdir-output.txt` and `cycle-cjs/cycle.cts` (all by
  `probe-review-fixes.sh`; outputs equal across two runs). The text of 5.3.3, 5.3.4, 5.3.8,
  5.3.9 and 5.3.13, the glossary rows and key notes 8 and 9 say what the probes show. The
  review's two-file cycle claim is not repeated: no saved run shows it (D119).
- **F-3, F-10, F-11, F-12, F-13, N-1 to N-4** are text fixes in the templates; the book files
  were rebuilt by `build-section.mjs` and `build-key.mjs`; the five wrong references now point
  at 4.8.3, 4.11.2 and the real text.
- **F-4, F-5, F-6, F-9** follow D118, D115, D116 and D117; Section 1.12.4 gained one clause.
- Chapter prose is 6,667 words (cap 7,000); 5.3.16 is 1,440 (hard stop 1,450); 5.3.4 is 486 of
  its 486 ceiling, 5.3.11 is 470 of 475.
- Gates: `check-book`, `check-refs` (0 broken), `typecheck:examples`, `build-section --check`
  for 5.1, 5.2 and 5.3, `build-key --check` for the three, `check-blocks`, the site's `npm test`
  (14 pass), and in `acme-orders` `npm run typecheck`, `npm test` (669 then 34), `server/test`
  (287) and `api-express/test` (76) all pass. `server/src` and `api-express/src` are untouched.
