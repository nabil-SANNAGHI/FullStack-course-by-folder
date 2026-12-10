# Chapter 1.12 Plan — TypeScript in Practice: tsconfig, Declaration Files & Runtime Validation

Status: approved (automatic, 2026-12-09)

Written 2026-12-09. Binding for sections 1.12.1-1.12.15. Follows course/plans/part-01.md
(approved, binding: term ownership section 3, allowed-before-taught section 4, example
conventions section 5, lab arc section 6 row 1.12, word budget section 7 (6,600),
versions section 8) and course/decisions.md (default anatomy mapping, 2026-11-17;
"Reproducible error output", 2026-11-18; "Examples must not import acme-orders code" and
"Planning rules from the Chapter 2.2 review", 2026-11-19; "Section budgets are
ceilings", 2026-11-19; Part 01 plan approved, 2026-12-01; "Section 1.3.14 answer key",
2026-12-02; the Chapter 1.4-1.11 review resolutions, 2026-12-02 to 2026-12-09, including
the check-book rule on prose lines starting "1. ", GUIDE.md section 3 "Shell notation
used in the book" and "every pasted output is reproducible from the finished tree"; the
1.8 note "when Zod enters src/, decide whether build:core bundles it" (2026-12-03); the
Chapter 1.10 and 1.11 plans and reviews; the usage-limits rule in CLAUDE.md). Shape
follows course/plans/chapter-1.11.md. No deviation from the Part plan; the clarifications
(lab files beyond the Part plan's change list, options chosen after probes) are in
section 3.

This is the last chapter of Part 01 and its subject is the tooling around the compiler
and the line between typed code and untyped data. Two kinds of claim are made here that
the earlier chapters could avoid: claims about what configuration options do (they are
easy to state from memory and wrong in detail, and TypeScript 6.0 changed several
defaults) and claims about library behavior (Zod 4). So every option claim is shown by a
real `tsc` run on 6.0.3 (an option has an effect that a small file proves), every Zod
claim by a real run on 4.6.7, and both are verified on typescriptlang.org and zod.dev on
the day (section 5). `tsc --showConfig` prints only the options a config sets, not their
defaults (probe 2026-12-09: an empty config prints `"compilerOptions": {}`), so a
default is proved by its effect, as listed in section 6.

## 1. Sections

Files live in book/01-javascript-typescript/. Examples live in examples/1.12/, are run
from the repository root, and are type-checked by examples/tsconfig.json through
`npm run typecheck:examples` (its `include` covers `**/*.mts`, so declaration files
`*.d.mts` under examples/1.12/ are covered too; its `exclude` skips `*/broken/**`,
`*/exercises/broken/**`, `*/quiz/broken/**` and `*/solutions/broken/**`). This chapter
adds one entry, `*/configs/**`, for folders that carry their own tsconfig.json because
the point of the example is a different option set (see "Config folders" below; the
1.12.2 writer makes the one-line change and checks that `npm run typecheck:examples`
still passes and that `npx tsc -p examples/1.12/configs/<name>` passes for each folder).
Example tests are `examples/1.12/**/*.test.mts` and run with `node --test <file>`.
Files under examples/ never import from acme-orders/ and never import from another
chapter's folder (copy a helper instead). A test file never imports a module that prints
demo output (decision 2026-12-02, 1.3.14).

### Determinism rules (binding)

Nothing in this chapter depends on time, memory or the machine, so every pasted output
must be identical on every run. Each writer runs every example and every capture command
twice and logs it (a changed line is a bug in the capture). Paths: compiler output holds
repository-relative paths because commands run from the repository root; a capture that
prints an absolute path (TS7016 and `--traceResolution` do) is piped through
`sed "s|$PWD/||g"` (glossed once: a `sed` substitution that deletes the repository
prefix, with `|` as the separator because paths contain `/`). `tsc --explainFiles` and
`--listFiles` print hundreds of library files: filter with `grep -v node_modules`. No
timing, no `--extendedDiagnostics` numbers. Bundle sizes in the lab (`vite build`
prints kB) are deterministic for a fixed input and Vite version and are pasted from the
real run; `npm test` prints durations, so they are filtered out as in earlier labs.

### Toolchain rules (binding)

- Run-time examples run with `node examples/1.12/<file>.mts` (type stripping, Section
  1.1.1). Declaration files are not run; the JavaScript they describe is (`.mjs`,
  `.cjs`), imported from `.mts` files, which Node.js runs (probe 2026-12-09).
- Compile errors come from examples/1.12/broken/ (its tsconfig.json is a copy of
  examples/1.11/broken/tsconfig.json with the comment naming Chapter 1.12; the files
  that need different options live in config folders instead). The capture is
  `npx tsc -p examples/1.12/broken | grep -A <n> '<file-stem>.mts(.*TS<code>' | fold -s
  -w 90`, exactly as Chapters 1.10 and 1.11 explained it: the first use (1.12.2) cites
  Section 1.10.3 and GUIDE.md section 3 in one clause and does not re-teach it. `n` is
  the number of indented lines of that message; each writer checks that the line after
  the pasted block is not part of the message. Messages come from a real run; the
  2026-12-09 probe lists the first line of each in section 6.
- Config folders: `examples/1.12/configs/<name>/` holds a `tsconfig.json` (comment first
  line naming the section), the files it checks and, where useful, a `package.json`
  with `"type": "module"` (a `.ts` file follows the nearest package.json, Section
  1.8.2; probe: without it `noext.ts` was treated as CommonJS and the nodenext
  extension error did not appear). Reproducible command from the repository root:
  `npx tsc -p examples/1.12/configs/<name>` (add `| sed "s|$PWD/||g"` where a path is
  printed). A folder that is meant to fail names that in its comment and lives under
  `broken/` instead (`examples/1.12/broken/<name>/`, also excluded by `*/broken/**`).
- Types are shown with the reveal tool: examples/1.12/tools/reveal.mts is a copy of
  examples/1.11/tools/reveal.mts (its header comment now cites Section 1.12.2, where
  `ts.readConfigFile` is explained as "what `tsc -p` does to find its options"); probe
  2026-12-09: it works unchanged on a file that imports Zod (`z.infer` of an object
  with `.readonly()` printed `{ readonly ref: string; ... }`). Command:
  `node examples/1.12/tools/reveal.mts examples/1.12/<file>.mts`. Type tests use the
  `Equal<A, B>` helper of Section 1.11.5 (copied into the file that needs it, with a
  comment citing the section) and `@ts-expect-error` (Section 1.10.8).
- TypeScript subset: this chapter teaches `declare`, `.d.mts` files, type predicates and
  assertion functions, which earlier chapters avoided. Still not used anywhere: enums,
  namespaces with values, parameter properties and decorators (they appear only as the
  broken input of 1.12.4, never as code the book relies on), `unique symbol`,
  `/// <reference>` directives, `export =` outside the one `.d.cts` of 1.12.5, `as`
  nowhere (the lying guard of 1.12.7 takes `unknown`, so it needs none; the probes used
  `as unknown` to build inputs and the files must use `JSON.parse` or a typed `unknown`
  variable instead), `!` nowhere, `any` only where a library returns it (`JSON.parse`),
  `@ts-ignore` nowhere.
- Zod: `import * as z from "zod"` (the form zod.dev's Basic usage page shows;
  Part 02 uses `import { z } from "zod"`; both exist, the 1.12.8 writer probes `{ z }`
  once and says so in a clause). Pinned 4.6.7 (course/versions.md). Zod is already a
  dependency of the repository root (devDependencies, Section 2.8.6) and of
  acme-orders/ (`dependencies`, probe 2026-12-09: `acme-orders/node_modules/zod` is
  4.6.7), so no install, package.json dependency or lockfile change is planned and
  `npm ci` is unaffected. Examples under examples/ resolve it from the root
  node_modules. Every Zod fact in the text was read on zod.dev (pages: Basic usage,
  Defining schemas, Formatting errors; section 5) and shown by a run.
- No new package is named except: `@types/node` (installed, pinned), `@types/react`
  (installed in acme-orders and root; used only as a name example) and
  `@types/lodash` as the Handbook's own example name (page "Consumption", read
  2026-12-09; not installed, not run). `npm view @types/node@26.6.6 version` returned
  26.6.6 and `npm view @types/react version` 19.3.3 on 2026-12-09. DefinitelyTyped's
  own site (github.com) returned HTTP 403 in the planning session, so the text names
  it as the TypeScript Handbook does ("the DefinitelyTyped contribution guidelines",
  Consumption page) and links only the Handbook page. "Parse, don't validate" (Alexis
  King, 2019): lexi-lambda.github.io is blocked in the planning session (HTTP 403), so
  the writer tries to fetch it, and if it fails names the essay by title and author
  with no link and says that the link was not verified (never a guessed URL).
- Shell notation: only what GUIDE.md section 3 explains plus `grep -A n` (Section
  1.10.3), `sed "s|$PWD/||g"` (glossed above), `grep -c` (counts matching lines: glossed
  where first used, 1.12.9) and `mv` (renames a file; used once in the lab to reproduce
  TS7016).

### Exercise starters (binding)

Review 1.1, item 10, as in Chapters 1.10 and 1.11: every exercise that fixes or extends
code names its starter under examples/1.12/exercises/. Two kinds:

- A starter that type-checks and runs (the code is too loose): the solution's test file
  holds the `@ts-expect-error` and `Equal` type tests that go red against the starter;
  `npm run typecheck:examples` stays green because the type tests live under solutions/.
  The exercise text names the lines to add and the command; the starter file is never
  edited in place (the exercise says "copy it to solutions/").
- A starter that does not compile (the compile error is the exercise): it lives in
  examples/1.12/exercises/broken/<name>/ with its own tsconfig.json (extends
  `../../../../tsconfig.json`, that is examples/tsconfig.json, `include` `["*.mts"]`,
  `exclude` `[]`, plus the options the exercise is about), excluded by the existing
  entry `*/exercises/broken/**` (added in 1.11.11). Reproducible command:
  `npx tsc -p examples/1.12/exercises/broken/<name>` from the repository root. Exercises
  that write new code say "no starter".

### Section list

Mapping: the default from course/decisions.md (2026-11-17): 1.12.1 combines anatomy
items 1 and 2; then core sections; then one section each for anatomy items 4-10. The
Part plan's owned terms fall into seven topics, one core section each (15 sections, as in
Chapters 1.10 and 1.11). Placement, by dependency: the config file and the strict
checks first (every later option is one more line in it, and the strict family is what
the reader's own `npm run typecheck` already enforces); how modules and the target are
described second (module/moduleResolution, target/lib; needs Chapter 1.8); what Node.js
runs and what tsc only checks third (type stripping, erasable syntax,
`verbatimModuleSyntax`, `isolatedModules`, `paths`: the line between the two tools);
declaration files fourth (the compiler's view of code it did not compile); declaration
emit fifth (writing those files from TypeScript instead of by hand, so it needs the
fourth); trust boundaries with type guards and assertion functions sixth (the
hand-written way to check data, and the limit that motivates the last); runtime
validation with Zod seventh (the schema way, which uses generics from Chapter 1.11 and
the Result type of Section 1.11.9). This is the order of the Part plan's rows except
that "tsconfig" is split in two sections; every owned term is still defined exactly
once.

| No. | Title | File | Anatomy item | Words (ceiling) |
| --- | --- | --- | --- | --- |
| 1.12.1 | Why this matters, objectives and prerequisites | 1.12.01-why-this-matters.md | 1, 2 | 330 |
| 1.12.2 | tsconfig and the strict family | 1.12.02-tsconfig-strict.md | 3 (core) | 430 |
| 1.12.3 | Modules, target and lib | 1.12.03-module-target-lib.md | 3 (core) | 420 |
| 1.12.4 | Type stripping, erasable syntax and isolated modules | 1.12.04-type-stripping-erasable.md | 3 (core) | 410 |
| 1.12.5 | Declaration files and DefinitelyTyped | 1.12.05-declaration-files.md | 3 (core) | 440 |
| 1.12.6 | Declaration emit and isolatedDeclarations | 1.12.06-declaration-emit.md | 3 (core) | 380 |
| 1.12.7 | Trust boundaries, type guards and assertion functions | 1.12.07-type-guards-trust-boundary.md | 3 (core) | 450 |
| 1.12.8 | Runtime validation with Zod schemas | 1.12.08-zod-schemas.md | 3 (core) | 530 |
| 1.12.9 | Guided lab: validated order input, a legacy tax module and declaration emit | 1.12.09-lab-validated-order-input.md | 4 | 560 |
| 1.12.10 | Common mistakes and debugging clinic | 1.12.10-debugging-clinic.md | 5 | 300 |
| 1.12.11 | Exercises | 1.12.11-exercises.md | 6 | 230 |
| 1.12.12 | Interview questions | 1.12.12-interview.md | 7 | 990 |
| 1.12.13 | Self-check quiz | 1.12.13-quiz.md | 8 | 130 |
| 1.12.14 | Summary, cheat sheet and further reading | 1.12.14-summary.md | 9 | 190 |
| 1.12.15 | Answer Key | 1.12.15-answer-key.md | 10 | 700 |
| | Total | | | 6,490 |

Budgets are ceilings (course/decisions.md 2026-11-19): aim for 90-100% of each and do
not use a +10% allowance. Leave slack for review fixes: each writer lands 10-20 words
under the ceiling, so the chapter lands near 6,250-6,350. Headings count as prose words
in scripts/word-count.mjs, including the `### What if we change it?`, `### Common
mistakes`, `### Trade-offs` and `### Performance, security and testing` headings (11
words per core section); budget for them (a core section has about 380-520 words of real
prose, so each step is two to four sentences). The Answer Key is a floor of 700 and a
ceiling of 770 (6,560 total at the ceiling, still under 7,000). Exercises 230 (six
exercises in prose, as 1.11.11); quiz 130.

Rules learned from the Part 02 reviews and the Chapter 1.1-1.11 reviews, binding here:

- Every core section (1.12.2-1.12.8) gives steps 6, 7, 8 and 9 of the style guide their
  own `###` subsections (`### What if we change it?` included; review 1.10, finding 5).
  Step 7 has broken code with the real tsc (or run-time) output, symptom, diagnosis and
  fix. A step that does not apply is stated in one sentence. Write them fully the first
  time.
- At most 25% of a section's lines are bullets or tables (further-reading lists exempt).
  Defined terms are bold at their definition. One table is allowed in 1.12.2 (the strict
  family: flag, what it stops, the TS code of the pasted run) and one in 1.12.3 (the
  three or four `module`/`moduleResolution` pairs) if the writer judges it fits the
  ceiling; otherwise prose only.
- Figures: none required. One optional ASCII figure (fence tag `diagram`, at most 90
  characters, style guide section 10), if the writer judges it helps: `Figure 1.12.1:
  What runs and what checks` (1.12.4: a `.mts` file going to Node.js (types removed, no
  check) and to tsc (checked, nothing written)). Logged by the writer.
- Prose lines at most 90 characters (review 1.6, finding 5). No prose line may start
  with `1. ` or `1) ` while it continues a paragraph (check-book enforces this).
- Every syntax form, built-in API, CLI flag, compiler option, tsc message and jargon word
  gets an inline explanation (a clause or a code comment) at its first use in the
  chapter, unless an earlier section already explained it (then cross-reference the
  section). The list, with where each first appears, is in "Inline explanations" below;
  the writer of each section checks it before writing and glosses anything new it
  introduces that is not in the list (plain words included, also inside code comments:
  review 1.6, finding 3; review 1.10, finding 7 caught three unglossed later-chapter
  words, so the writers grep their section for the words in the "Not used" list of
  section 2 before committing). Every compiler error shown is explained line by line the
  first time its code appears (what the first line says, what each indented line adds),
  and the code gets one line in the error-code table below. Zod words (`schema`,
  `issue`, `path`, `parse`) follow the same rule.
- Terms owned by Part 02 are cross-referenced, not redefined: Standard Schema, issue
  (Zod), coercion (schema sense), schema validation in forms (Section 2.8.6); controlled
  inputs, FormData, hooks (Part 02). Terms owned by later chapters are named once with
  their chapter: DTO validation in NestJS (Chapter 5.4), Vitest (Chapter 10.5),
  typescript-eslint (Chapter 10.8), monorepos and project references (Chapter 9.10),
  publishing (Chapter 10.10), environment-variable validation (Chapter 4.x only if the
  writer finds the chapter number in course/outline.md; otherwise unnamed).
- Exercises that fix or extend existing code name a starter file or folder under
  examples/1.12/exercises/ (review 1.1, item 10); see 1.12.11.
- Solution and lab test files never import modules that print demo output; quiz and
  Answer Key answers cite saved files only, never deleted probes (reviews 1.3 and 1.4).
- Interview answers are sized so ten callouts fit 1,000 words (1.12.12).
- Every pasted command output is reproducible from the finished tree at any later point
  and deterministic: grep patterns are specific to the file and line they show. Every run
  is on Node.js 26.14.0 and TypeScript 6.0.3. A mid-lab output that cannot be reproduced
  from the finished tree (the single compile error after `FeedPage.orders` becomes
  `unknown`, lab step 2) says so and gives the scratch-copy recipe as Section 1.10.9
  step 6 did (`git checkout <lab commit>~1 -- <paths>` in a scratch clone); the writer
  verifies the recipe. The TS7016 capture of lab step 4 IS reproducible at any point
  (`mv` the `.d.mts` aside, run `tsc`, move it back) and the text gives those three
  commands.
- TypeScript facts are verified on the day against typescriptlang.org (the pages in
  section 5) and stated with the page and its date; never from memory (review 1.4,
  findings 1 and 12). Facts below marked "checked 2026-12-09" were read on that day (the
  pages show "Last updated: Dec 09, 2026"; the 6.0 release notes and the tsconfig
  reference carry no date line in the extract); the writer re-reads the page for each
  fact it uses and drops a fact it cannot re-verify. Behavior claims are backed by runs
  whose output shows them, or by the official page in the writer's own words when they
  cannot be shown (say so).
- Do not touch acme-orders/web/ or acme-orders/web-next/ (Part 02 and Part 03 code):
  options that would need a change there are taught with counts and examples only (lab
  step 5).

### Promises: every "Chapter 1.12" / "Section 1.12" citation, mapped (grep of book/,
acme-orders/src, examples/ and course/ on 2026-12-09 including decisions.md and reviews)

Every promise below is picked up with a back-reference (the section named does it, in
one sentence that cites the earlier section by number). Line numbers are those of the
files on 2026-12-09.

| Promise (file) | Picked up in | How |
| --- | --- | --- |
| 1.1.1:53-54 ("type stripping (Chapter 1.12)"), 1.1.8:102 (`--input-type=module -e` imports a `.mts`); 1.3.5:182-183 (Node.js "rejects syntax that would need rewriting"); 1.10.2:193 (enums not used) | 1.12.4 | **type stripping** and **erasable syntax** defined with nodejs.org/api/typescript.html (Stability 2 stable since v25.2.0 and v24.12.0; "replaces TypeScript syntax with whitespace"; ignores tsconfig.json); enum and parameter property run through `node` give `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX` (probe: "TypeScript enum is not supported in strip-only mode") and through `tsc --erasableSyntaxOnly` give TS1294 (probe); cites 1.3.5's capture instead of re-running it for the parameter property |
| 1.2.3:253-255 (`noImplicitThis`, "part of `strict`, Chapter 1.12") | 1.12.2 | the strict-family run: `this` in a plain function is TS2683 (probe), the one flag that Section 1.2.3 showed with its error |
| 1.3.8:386 and acme-orders/src/orders/run-plugin.test.mts:30 ("possibly undefined to TypeScript (Chapter 1.12)"); 1.4.5:126 and examples/1.4/money-round.mts:35 ("tsc types an index read as possibly undefined"); 1.11.6:139 (`noUncheckedIndexedAccess` glossed) | 1.12.2 | `noUncheckedIndexedAccess` defined; probe `const x0: string = xs[0]` is TS2322 "Type 'string \| undefined' is not assignable to type 'string'." and `Record<string, number>` lookup `number \| undefined`; known keys of `Record<Status, string>` stay `string` (Section 1.11.6); the repository's own tsconfig sets it |
| 1.5.1:9-10, 1.5.7:377-378, 1.6.1:9-10 ("`Array.fromAsync` untyped under the book's `lib`"), 1.7.2:250-251 and 1.7.8:117 (`lib` lists the APIs TypeScript knows; `Error.isError`) | 1.12.3 | **`target`** and **`lib`** defined; probe: under the default config `Array.fromAsync` is TS2550 "Property 'fromAsync' does not exist on type 'ArrayConstructor'. Do you need to change your target library? Try changing the 'lib' compiler option to 'esnext' or later."; default `lib` includes `dom` (probe: `document.title` compiles with no `lib`, is TS2584 with `lib: ["es2025"]`); the acme-orders `lib` list read entry by entry (es2025, esnext.temporal, esnext.disposable, esnext.error) with the section that added each (1.4, 1.7) |
| 1.7.2:250-251 ("inside an `if`, TypeScript treats `value` as an `Error` (how: Chapter 1.12)") | 1.12.7 | `Error.isError(error: unknown): error is Error` is a type predicate in lib.esnext.error.d.ts line 21 (grep 2026-12-09); the book's own first example of a predicate written by someone else |
| 1.8.5:86 and examples/1.8/cjs/esm-imports-cjs.mts:7 ("real types: declaration files, Chapter 1.12") | 1.12.5 | the same price list as a `.cjs` file plus a hand-written `.d.cts` with `export =` (probe 2026-12-09: `priceList.priceOf("CUP")` is TS2345 and the file runs, `TEE: 1200`); examples/1.12/price-list/ copies the 1.8 data, imports nothing from 1.8 |
| 1.8.6:137 (`types` condition), 1.8.6:173 (`imports` replaces tsconfig `paths`), 1.8.6:278-281 (tsconfig makes TypeScript check Node.js's rules; "Chapter 1.12 also explains the `.mjs` hint"), glossary rows "package.json `exports`" and "module resolution (runtime)" | 1.12.3 (nodenext, the `.mjs` hint), 1.12.4 (`paths`), 1.12.6 (`types` condition) | 1.12.3: TS2835 "Did you mean './helper.js'?" for a `.ts` file and `.mjs` for a `.mts` file (probe): TypeScript suggests the extension of the file Node.js will run, and `allowImportingTsExtensions` lets you write the source extension; 1.12.4: `paths` aliases are checked by tsc and ignored by Node.js (probe: `tsc` exit 0, `node` `ERR_MODULE_NOT_FOUND`), `imports` (Section 1.8.6) is the alias both understand; 1.12.6: the emit example's package.json `exports` has a `types` condition and a consumer resolves the emitted `.d.mts` through it (probe) |
| 1.8.8:261 ("`include` lists the files `tsc` checks (Chapter 1.12)"), 1.8.8:290 (`external`), 1.8.8:376 ("No type declarations ship with the bundle") and decisions 2026-12-03 ("when Zod enters src/, decide whether `build:core` bundles it or lists it in `external`") | 1.12.2, 1.12.9 | 1.12.2: `include`, `exclude`, `files`, `extends`; 1.12.9: `build:types` and `rolldownOptions.external: ["zod"]` (decision: external; probe 2026-12-09: the bundle grew from 15.77 kB to 182.19 kB with 114 modules when Zod was bundled, and is 16.62 kB with `external`; the writer re-measures) |
| 1.10.1:22-26 ("Chapter 1.12 covers tooling"; the third failure needs a check at the boundary), 1.10.2:197-198 (types are no security boundary), 1.10.3:208-209 (a JSON body with `isAdmin: true` is still an `OrderRow`), 1.10.5:153 (`assertNever` and validate at the boundary), 1.11.3:229, 1.11.6:222, 1.11.7:183-184, 1.11.14:133, 1.11.15:67 ("Chapter 1.12 checks data on entry") | 1.12.1, 1.12.7, 1.12.8 | 1.12.1's scenario is the third failure of 1.10.1 (a number printed as `undefined` or a body with an extra flag); **trust boundary** and **runtime validation** defined in 1.12.7; the `isAdmin` row is the what-if of 1.12.8 (`z.object` strips it, `z.strictObject` rejects it: probe) |
| 1.10.4:32 and glossary "type guard"; 2.4.7 line 168 and 2.4.6:258, 2.6.7:438, 2.6.3:370-371 (Part 02: "a type guard (Chapter 1.12) is a function returning `value is CartState`") | 1.12.7 | **type guard** (user-defined), **type predicate** (`value is T`), **assertion function** (`asserts value is T`, `asserts condition`) defined; the glossary row "type guard" gains the section; Part 02 text unchanged (the Part 01 review adds "Section 1.12.7") |
| 1.10.6:109-111 (the `supplier-row.mts` row "replaces them with a schema"), examples/1.10/supplier-row.mts, 1.10.12:97-98, 1.10.15:29 | 1.12.7, 1.12.8 | the same three texts (`{"sku":"pen","quantity":12}`, `{"sku":"pen","quantity":"12"}`, `7`) go through a hand-written guard (1.12.7, examples/1.12/supplier-row-guard.mts) and a Zod schema (1.12.8, examples/1.12/supplier-row-schema.mts); both files copy the 1.10 type, neither imports it; outputs side by side |
| 1.10.7:172-173 ("declaration files use [overloads and generics] (Chapter 1.12)") | 1.12.5 | a `.d.mts` with an overload list for a legacy `rateFor` (probe-run by the writer: overloads are allowed in declarations, the body is not) |
| 1.10.3 (glossary: "declaration merging; `declare module`", "named only; Chapter 1.12", and "interfaces merge") and the 1.10 plan note "merging, used in Chapter 1.12" | 1.12.5 | **module augmentation** (`declare module "./x.mts" { interface Row { ... } }`) and `declare global { interface Array<T> { last(): T \| undefined } }`; probe 2026-12-09: both compile, `r.note` prints `hi`, and `[1, 2].last()` is `TypeError: [1,2].last is not a function` at run time (an augmentation adds a type, never code) |
| 1.10.8:12-13, :20, :138 (brand checks are plain; "Zod offers `.brand()` (zod.dev/api, read 2026-12-09)") and examples/1.10/brand.mts:5; 1.10.9:15-16, :24-26, :345-346, acme-orders/src/domain/ids.mts:8 ("format rules belong to a schema at the boundary (Chapter 1.12)") | 1.12.8, 1.12.9 | 1.12.8: `.brand<"Sku">()` (zod.dev/api "Branded types", lines 1274-1292 of the extract: static only, "branded types do not affect the runtime result of `.parse`"; probe: `z.infer` is `string & $brand<"Sku">`); how it differs from the lab's `Brand<Base, Name>` (Zod's brand is attached to a schema's output, the lab's is made by `makeId`); 1.12.9: the schema adds format rules the loose ids avoid (currency `^[A-Z]{3}$`, unit price decimal text) and leaves ids loose with the reason (existing tests use ids such as `A-1 "rush"`, Section 1.10.9) |
| 1.4.2:187-188 (`typeof` checks begin input validation), 1.4.3:305-307 (`z.coerce.number()` turns `""` into 0; validate at the boundary), 1.4.5:345-347 (never `parseFloat`; validate and parse), 1.4.7:305 (validate date input), 1.3.3:278-279 (prototype pollution: validate input at the boundary), 1.6.8:524 ("rows are checked only by `Order` and `parseMoney` (validation: Chapter 1.12)") | 1.12.7 (`typeof`), 1.12.8 (coerce, `__proto__`, `z.iso.date()` named once), 1.12.9 (unit price) | 1.12.8's what-ifs by real runs (probe 2026-12-09): `z.coerce.number().safeParse("")` gives data `0`, `"abc"` gives the issue "Invalid input: expected number, received NaN"; a parsed `{"name":"x","isAdmin":true,"__proto__":{"polluted":true}}` has the single key `name` and `({})["polluted"]` stays `undefined`; the lab's unit price is decimal text checked by the schema and then by `parseMoney` (Section 1.4.8), never a float |
| 1.7.4:54 ("Trust boundaries and 'parse, don't validate': Chapter 1.12"), glossary "Result type" | 1.12.7, 1.12.9 | **parse, don't validate** defined (check once at the edge and return a new, more precise value, the Result of Section 1.7.4 / 1.11.9, so inner code cannot hold an unchecked value); the lab's `parseSupplierOrder` returns `Result<SupplierOrder, ValidationError>` |
| examples/1.10/tools/reveal.mts:11 and examples/1.11/tools/reveal.mts:12 ("reading a config file is Chapter 1.12's subject") | 1.12.2 | one sentence: the tool calls `ts.readConfigFile` and `ts.parseJsonConfigFileContent` on examples/tsconfig.json, which is what `tsc -p examples` does to find its options |
| Part 02: 2.8.6 (schema refresher; `z.output` "alias `z.infer`"; "see Chapter 1.12"), 2.8.1:49-50, 2.4.1:47-48, 2.6.1:46-47 (chapter-level prerequisites) | 1.12.8 (cross-reference only) | the schema row moves (below); `z.output` and the alias `z.infer`, `safeParse` and the issue shape are shown by runs; Standard Schema and "issue (Zod)" stay with 2.8.6 and are cited by section number; the Part 01 review turns the chapter-level citations into section numbers |

Not changed now: book text in earlier sections and in Part 02, acme-orders/src
comments and examples comments (they keep saying "Chapter 1.12" until the lab or the
Part 01 review changes them). The lab rewrites the header comments of the acme-orders
files it changes (`ids.mts` keeps its sentence "Format rules belong to a schema at the
boundary (Chapter 1.12)" only if the lab leaves ids loose, which it does: the sentence
gains "(Section 1.12.9)"; `vite.core.config.mts`'s comment "Chapter 1.12 may add
`external` here" is rewritten when the lab adds it; `order-state.test.mts:62` and
`run-plugin.test.mts:30` keep their comments, the Part 01 review turns the citations
into sections). The Part 01 review turns every "Chapter 1.12" citation in the table
above into a section reference (part-01.md section 1) and logs the list in
course/decisions.md.

Glossary: the row "schema" (2.8.6) moves to 1.12.8: the 1.12.8 writer changes its
section cell to `1.12.8`, keeps its meaning and appends "(refresher: Section 2.8.6)"
(the text of 2.8.6 is unchanged). Rows "Standard Schema", "issue (Zod)" and "schema
validation in forms" stay at 2.8.6; the row "coercion" (2.8.6) is renamed "coercion
(schema sense)" with a pointer to "type coercion (JavaScript sense)" (1.4.3) by the
Part 01 review (Part plan section 3). The row "type guard" (1.10.4) says "writing your
own (`value is T`) is Chapter 1.12": the 1.12.7 writer changes the sentence to the
section number and keeps the rest. Rows "interop", "module resolution (runtime)",
"package.json `exports`" and "TS `private`/`protected`/`readonly` vs `#x`" cite Chapter
1.12 and stay (the Part 01 review adds section numbers).

### Inline explanations (first use in the chapter)

| Item | First use | Explanation (gist) |
| --- | --- | --- |
| `tsconfig.json`; `compilerOptions`; `extends`; `include`; `exclude`; `files` | 1.12.2 | owned; the file `tsc` reads to learn which files to check and with which options; `extends` copies another config and overrides (acme-orders/web/tsconfig.json extends the root one: Section 1.8.8 and GUIDE.md); `include` globs, `exclude` removes, `files` lists exactly; comments and trailing commas are allowed (it is JSONC, "JSON with comments", the `tsc --init` output uses them: probe) |
| `tsc -p <folder-or-file>`; `tsc --init`; `tsc --showConfig`; `--ignoreConfig`; TS5112 | 1.12.2 | `-p` names the config (cited, Section 1.1.3); `--init` writes a starter (6.0.3 prints `module: nodenext`, `target: esnext`, `types: []`, strict, `verbatimModuleSyntax`, `isolatedModules`, `skipLibCheck`... probe); `--showConfig` prints the options that are set, not the defaults (probe); `--ignoreConfig` (new in 6.0, release notes) compiles files named on the command line with defaults; without it TS5112 "tsconfig.json is present but will not be loaded if files are specified on commandline" (probe) |
| compiler option; flag | 1.12.2 | one named setting (`strict`), written in `compilerOptions` or as `--strict` on the command line; a command-line flag overrides the file (the book uses this for one-off probes) |
| `strict`; strict family; `strictNullChecks`, `noImplicitAny`, `strictFunctionTypes`, `strictBindCallApply`, `strictPropertyInitialization`, `noImplicitThis`, `useUnknownInCatchVariables`, `alwaysStrict`, `strictBuiltinIteratorReturn` | 1.12.2 | owned; `strict` switches on a group (tsconfig reference lists these nine; TypeScript 6.0 made `strict` true by default: release notes, and probe: an empty config reports TS7006); each flag's pasted error: TS2322 (null/undefined), TS7006, TS2322 (function parameter direction), TS2345 (`bind`), TS2564, TS2683, TS18046; `alwaysStrict` emits "use strict" and `strictBuiltinIteratorReturn` has no one-line demo (the writer finds a real one or names it without a demo) |
| `noUncheckedIndexedAccess` | 1.12.2 | owned; reading `xs[i]` or `record[key]` adds `undefined` to the type because the key may be missing (TS2322 on `const x0: string = xs[0]`: probe); the repository sets it (acme-orders/tsconfig.json) and Section 1.11.6 glossed it |
| `exactOptionalPropertyTypes` | 1.12.2 | owned; `theme?: "dark" \| "light"` means "absent or one of these", not "may hold `undefined`"; assignment of `undefined` is TS2412 and an object literal with `theme: undefined` is TS2375 (probe); not enabled in the repository: it costs 5 errors in acme-orders/web (lab step 5) |
| `noUnusedLocals`; TS6133 | 1.12.2 | cited as already set (Section 1.10.2 explained the reveal files' exports); one clause |
| `module`; `moduleResolution`; `nodenext`; `bundler`; `esnext`; `preserve` (named) | 1.12.3 | owned; `module` says what module syntax the output (or the checked rules) uses; `moduleResolution` says how a specifier is mapped to a file; `nodenext` copies Node.js (extensions required, package.json `type` decides `.ts` files); `bundler` models what Vite and esbuild accept (extensionless `./helper`); TypeScript 6.0 defaults (release notes: `module` esnext; probe: an empty config accepts `./helper` for `helper.ts`, so the default resolution is `bundler`-like) and deprecates `node10` (`--moduleResolution node`); the repository's `module: nodenext` and web's `esnext` + `bundler` (web/tsconfig.json) are read |
| TS2835; TS2307; TS5097 | 1.12.3 | TS2835 "Relative import paths need explicit file extensions in ECMAScript imports when '--moduleResolution' is 'node16' or 'nodenext'. Did you mean './helper.js'?"; TS2307 "Cannot find module './helper' or its corresponding type declarations." (a `.mts` target under `bundler`: bundler resolution tries `.ts`, `.tsx` and `.d.ts`, probe); TS5097 "An import path can only end with a '.mts' extension when 'allowImportingTsExtensions' is enabled." |
| `allowImportingTsExtensions`; `noEmit` | 1.12.3 | the repository sets both; allowed only when nothing is emitted (or only declarations) because `.mts` in an import would be wrong in output JavaScript; `rewriteRelativeImportExtensions` (TypeScript 5.7; named once: rewrites `.mts` to `.mjs` in emitted JavaScript, which Node.js's own docs recommend for type-stripping projects; not set here because nothing is emitted) |
| `target`; `lib`; default `lib`; `dom` | 1.12.3 | owned; `target` is the syntax level of emitted JavaScript (downleveling: `a ?? b` becomes `a !== null && a !== void 0 ? a : b` at es2017 and stays at es2022: probe) and also picks the default `lib`; `lib` lists the built-in API typings; neither adds code at run time (no polyfill); with no `lib`, `dom` is included, so `document` type-checks in a Node project (probe) |
| TS2550; TS2584 | 1.12.3 | "Property 'fromAsync' does not exist on type 'ArrayConstructor'. Do you need to change your target library?..." and "Cannot find name 'document'. Do you need to change your target library? Try changing the 'lib' compiler option to include 'dom'." |
| `types`; default `types: []`; `@types/node`; TS2591 | 1.12.5 (with DefinitelyTyped) | TypeScript 6.0 changed `types` to default to `[]` (release notes), so global packages like `@types/node` must be listed (`"types": ["node"]`, as acme-orders does); probe: `process.argv` is TS2591 "Cannot find name 'process'. Do you need to install type definitions for node? Try `npm i --save-dev @types/node` and then add 'node' to the types field in your tsconfig." |
| type stripping; transpile; single-file transpiler; import elision | 1.12.4 | owned; **type stripping** is Node.js removing the type syntax (replacing it with spaces) before running, with no type check and no tsconfig.json; a transpiler converts source to other source one file at a time (tsx, esbuild, Babel, Vite all do), so it cannot know whether `Row` in `import { Row }` is a type; TypeScript's default is to drop (elide) imports it finds unused as values, which a single-file tool cannot do |
| `erasableSyntaxOnly`; TS1294; `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX` | 1.12.4 | owned; TypeScript 5.8; makes tsc refuse the syntax that needs code (enum, namespace with values, parameter properties, `import x = require()`, `<T>x` casts), which is exactly what type stripping cannot erase; TS1294 "This syntax is not allowed when 'erasableSyntaxOnly' is enabled." (probe: enum and parameter property); Node.js `SyntaxError [ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX]: TypeScript enum is not supported in strip-only mode` (probe); `--experimental-transform-types` was removed in Node.js 26.0.0 (nodejs.org history table: so there is no flag that rescues an enum) |
| `verbatimModuleSyntax`; TS1484; TS1205 | 1.12.4 | owned; TypeScript 5.0; an `import` or `export` without `type` is kept as written and one with `type` is dropped, so the file means the same to tsc, Node.js and a one-file tool; importing a type without `type` is TS1484 "'Row' is a type and must be imported using a type-only import when 'verbatimModuleSyntax' is enabled." and re-exporting one is TS1205 "Re-exporting a type when 'verbatimModuleSyntax' is enabled requires using 'export type'." (probe); Node's own page says without the keyword the import "will result in a runtime error" |
| `isolatedModules` | 1.12.4 | owned; TypeScript warns about code that a one-file transpiler cannot handle; changes no emit (tsconfig reference); probe: re-exporting a type is TS1205 "...when 'isolatedModules' is enabled..." and importing a type without `type` is not an error under `isolatedModules` alone (so `verbatimModuleSyntax` is stricter); the repository adds it in lab step 5 because `npm test` runs through tsx (Section 2.1.2), a one-file transpiler |
| `paths` | 1.12.4 | owned; a tsconfig map from an alias such as `@lib/*` to folders; tsc resolves it, Node.js ignores tsconfig.json (nodejs.org: "tsconfig 'paths' won't be transformed and will therefore produce an error"; probe: `tsc` exit 0, `node` `ERR_MODULE_NOT_FOUND`); a bundler may read it; the alias both understand is package.json `imports` (Section 1.8.6) |
| declaration file; `.d.ts`; `.d.mts`; `.d.cts`; ambient declaration; `declare`; sidecar | 1.12.5 | owned; a file with only types (no run-time code) that tells the compiler what a JavaScript file or global exports; `.d.mts` describes `.mjs`, `.d.cts` describes `.cjs`; declarations with `declare` (or inside a `.d.*` file) are **ambient**: they describe something that exists elsewhere and emit nothing; placed beside the JavaScript file (a sidecar) with the same name, the compiler finds it; TS7016 "Could not find a declaration file for module './legacy/rates.mjs'. '<path>' implicitly has an 'any' type." without it (probe; the path is stripped with `sed`) |
| `export =`; `import x = require()` | 1.12.5 | `export =` is the declaration-file form of `module.exports = value` (TS1294 in `.mts` source files, fine in the `.d.cts`: probe); named once, forward-pointer: erasable syntax (1.12.4) is why source files do not use it |
| global script vs module file; `declare global`; `declare module "x"`; module augmentation; declaration merging | 1.12.5 | a file with no top-level `import`/`export` is a global script whose declarations are visible everywhere; with one it is a module; `declare module "./x.mts" { ... }` inside a module merges new members into the named module's types (augmentation; interfaces merge: Section 1.10.3); `declare global { ... }` adds to the global scope; both change what the compiler believes, never what runs (probe: `[1, 2].last()` compiles and throws at run time); `declare module "name"` with no body (shorthand) types the whole module `any` (named, not run: the Handbook's declaration reference page, read 2026-12-09, if it says so) |
| DefinitelyTyped; `@types/*` | 1.12.5 | owned; a community repository whose packages are published to npm as `@types/<name>` (`@types/node`, `@types/react`) so untyped JavaScript packages get types without their authors; not needed when a package ships its own (Handbook "Consumption", read 2026-12-09); the version of `@types/x` follows the package's version; the book pins `@types/node` 26.6.6 |
| `skipLibCheck`; TS2304; TS2846 | 1.12.5 | `skipLibCheck` stops tsc checking inside every `.d.ts`, yours included (probe: with it, `Missing` in `broken.d.mts` is no longer reported); faster, and hides your own declaration errors; the repository leaves it off (web-next, a Part 03 scaffold, turns it on); TS2846 "A declaration file cannot be imported without 'import type'. Did you mean to import an implementation file './broken.mts' instead?"; TS2304 "Cannot find name 'Missing'." |
| declaration emit; `declaration`; `emitDeclarationOnly`; `outDir`; `rootDir`; `rootDir` default | 1.12.6 | owned; `tsc` writing the `.d.mts` for each module it compiled: the public types without bodies; `emitDeclarationOnly` writes no JavaScript (the repository's JavaScript is the Vite bundle or the `.mts` source itself); `outDir` is where, `rootDir` the folder that maps to the top of `outDir` (6.0: defaults to the tsconfig's folder: release notes); emitted specifiers are copied as written (`./orders/order.mts`, `#lib/result.mts`: probe; a consumer resolves `./helper.mts` to `helper.d.mts` through the package's `types` condition: probe) |
| `isolatedDeclarations`; TS9010; TS9007; TS9017 | 1.12.6 | owned; TypeScript 5.5; requires every exported value, function return and array to have an explicit type so another tool can write the `.d.ts` without a type checker; messages (probe): TS9010 "Variable must have an explicit type annotation with --isolatedDeclarations.", TS9007 "Function must have an explicit return type annotation with --isolatedDeclarations.", TS9017 "Only const arrays can be inferred with --isolatedDeclarations."; a Zod schema export is TS9010 and the fix is `z.ZodType<Line>` (probe) |
| `types` condition of package.json `exports` | 1.12.6 | cited (Section 1.8.6) and shown: `"types": "./dist/index.d.mts"` before `default`; first matching condition wins |
| type guard; type predicate; `value is T`; assertion function; `asserts value is T`; `asserts condition`; TS2775 | 1.12.7 | owned; a function whose return type `value is T` tells the compiler that a `true` result means `value` is a `T` (the compiler believes it: a lying guard compiles, probe `NaN`); `asserts value is T` means the call returns only if the claim holds, so the code after it is narrowed; `asserts condition` narrows by a boolean expression; TS2775 "Assertions require every name in the call target to be declared with an explicit type annotation." (an arrow function in a `const` without a type annotation: probe, with TS18046 after it); TypeScript 5.5 infers predicates for simple arrow callbacks (`list.filter((n) => n !== undefined)` is `number[]`; `filter((n) => n)` is not: probe) |
| trust boundary; runtime validation; parse, don't validate | 1.12.7 | owned; the place where data enters the program from outside (HTTP bodies, files, `JSON.parse`, `localStorage`, a supplier feed, an environment variable) and so cannot be believed; runtime validation is checking it while the program runs; "parse, don't validate" (Alexis King): turn the unchecked value into a new value of a more precise type at the edge, instead of returning a boolean and keeping the old type |
| `isRecord` helper (`Record<string, unknown>` guard) | 1.12.7 | `typeof value === "object" && value !== null && !Array.isArray(value)` (Section 1.4.2's checks); the probe read keys with brackets (`value["sku"]`), which works with or without `noPropertyAccessFromIndexSignature`; the writer probes dot access under the repository's config and writes whichever form compiles, with one clause on why a record's keys are `unknown` |
| schema; Zod; `z.object`; `z.string`; `z.int`; `z.array`; `.min`; `.regex`; `.readonly()`; `.optional()` | 1.12.8 | owned; a **schema** is a value that describes a data shape and checks unknown input at run time (the 2.8.6 refresher's meaning); Zod is a library for schemas (zod.dev: "TypeScript-first"); `z.int()` is a safe integer (probe: 1.5 is an `invalid_type` issue with `format: 'safeint'`); `.readonly()` makes the inferred object type `Readonly` (probe) |
| `safeParse`; `parse`; `ZodError`; `issues`; issue `path`, `code`, `message`; `z.prettifyError` | 1.12.8 | `safeParse(input)` returns `{ success: true, data }` or `{ success: false, error }` without throwing; `parse` returns the data or throws a `ZodError`; `error.issues` is a list of `{ code, path, message, ... }` (shape shown by a real run, probe); `z.prettifyError(error)` formats them for people (zod.dev "Formatting errors": prints "✖ message" and "→ at lines[0].quantity"); the result is a deep clone, not the input (probe: `parsed === raw` is `false`) |
| `z.infer`; `z.input`; `z.output` | 1.12.8 | `z.infer<typeof schema>` is the type of the parsed data (alias of `z.output`); `z.input` is what goes in when a transform or default makes them differ (probe: `string \| undefined` in, `number` out); one definition gives the check and the type, so they cannot drift (cited from Section 2.8.6) |
| `z.coerce`; `z.strictObject`; `z.looseObject`; `z.discriminatedUnion`; `.brand()`; `z.ZodType<T>`; `z.iso.date()` | 1.12.8 (one clause each; what-ifs run) | `z.object` strips unknown keys by default (zod.dev "Defining schemas": "unrecognized keys are stripped"; probe), `z.strictObject` reports them as `unrecognized_keys`, `z.looseObject` keeps them; `z.coerce.number()` is `Number(input)` (Section 2.8.6 owns it); `z.discriminatedUnion("kind", [...])` picks the member by one field (probe: a wrong `kind` is `invalid_union` with `note: 'No matching discriminator'`); `.brand<"Sku">()`; `z.ZodType<T>` is the schema type for output `T` (the 1.12.6 fix); `z.iso.date()` named once |
| Standard Schema | 1.12.8 | cross-reference only (Section 2.8.6): Zod implements it, so libraries that accept any Standard Schema accept a Zod schema |
| TS error codes TS7006, TS2564, TS2683, TS18046, TS2322, TS2345, TS2412, TS2375, TS2835, TS2307, TS5097, TS1484, TS1205, TS1294, TS2550, TS2584, TS2591, TS7016, TS2846, TS2304, TS9010, TS9007, TS9017, TS2775, TS5112, TS6133 | where first shown | each explained line by line at first use (messages probed 2026-12-09, section 6); TS2322, TS2345 and TS18046 were explained in 1.10/1.11 (cite the section, add only what is new); TS2322 for the strict-family and index lines is cited, not re-taught |

### 1.12.1 Why this matters, objectives and prerequisites

- File holds `# Chapter 1.12 — TypeScript in Practice: tsconfig, Declaration Files &
  Runtime Validation`, the `::: version` box (section 5), then `## 1.12.1 Why this
  matters, objectives and prerequisites`.
- Scenario (realistic, no real company named; no code; no numbers that pretend to be
  measured): the nightly supplier import compiles with no error, and one morning a
  supplier sends `"quantity": "12"` (a string) and `"currency": "usd"`. The type of the
  row says `number` and `"USD"`-style text, because the row type was written by a person
  who believed the supplier (Section 1.10.1's third failure: the compiler could not have
  known). The order is saved with a wrong total. Second failure: a newcomer adds a
  strict option to one config and 140 errors appear in a folder nobody owns; third: an
  untyped JavaScript tax module imports as `any`, so nothing the import does with a rate
  is checked. All three have the same shape, the compiler's picture of the program and
  the program's real input disagree, and this chapter teaches how to make the picture
  accurate (config, declaration files) and how to make the input match it (validation).
- Says honestly what the chapter is not: not a tour of every option (the tsconfig
  reference has more than a hundred); not a Zod manual (2.8.6 and zod.dev have more); the
  rule is "configure for the runtime you have, check data where it enters, and trust the
  types only after that". Types remain erased (Section 1.10.2), so a schema is the only
  thing that stops bad data at run time.
- Corrects nothing in earlier chapters, but picks up the promises of the table above and
  says that the lab touches code written in 1.6-1.11 (feed, import, ids stay loose).
- Objectives (7, one line each, bare section numbers): read and write a tsconfig.json and
  say what the strict family stops (1.12.2); choose `module`, `moduleResolution`,
  `target` and `lib` for a runtime (1.12.3); explain what Node.js runs and what tsc only
  checks (1.12.4); write a declaration file for untyped JavaScript and know what
  DefinitelyTyped is (1.12.5); emit declarations and satisfy `isolatedDeclarations`
  (1.12.6); write type guards and assertion functions and name the trust boundary
  (1.12.7); validate unknown data with a Zod schema and derive its type with `z.infer`
  (1.12.8); the lab applies it (1.12.9).
- Prerequisites: Chapter 1.8 (ES modules, specifiers, package.json `exports` and
  `imports`, Sections 1.8.2 and 1.8.6), Chapter 1.10 (narrowing and `unknown`, Sections
  1.10.4 and 1.10.6; structural typing, Section 1.10.3), Chapter 1.11 (generics and
  `Result<T, E>`, Sections 1.11.2, 1.11.3 and 1.11.9; `Equal`, Section 1.11.5), Chapter
  1.7 (errors and the Result type, Sections 1.7.2 and 1.7.4), the repository set up
  (GUIDE.md) and TypeScript 6.0.3 and Zod 4.6.7 (installed).
- Terms defined: none. Examples: none.

### 1.12.2 tsconfig and the strict family

- Motivation: the compiler can only check what it is told to check, in the way it is told
  to check it; a team needs one file that says which files and which rules, so
  `npm run typecheck`, the editor and CI agree (and `tsc` with files on the command line
  ignores the file, which TypeScript 6.0 turned into the error TS5112 unless
  `--ignoreConfig` says so). The strict checks are the ones that find real bugs (an `undefined` where a
  string was promised).
- Intuition: a building inspection checklist. The tsconfig is the checklist, `include`
  is which rooms, `strict` is the standard set of checks, and each option is one more
  line you can tick. A new line (an option) can fail rooms that passed yesterday.
- Definitions and internals: **tsconfig.json** (`compilerOptions`, `extends`,
  `include`/`exclude`/`files`; `-p`; JSONC), reading acme-orders/tsconfig.json line by
  line (strict, noUncheckedIndexedAccess, noUnusedLocals, erasableSyntaxOnly,
  verbatimModuleSyntax, allowImportingTsExtensions, noEmit, module, target, lib,
  types, include) with a forward pointer from each line to its section; and
  web/tsconfig.json as `extends` plus overrides. **`strict`** and the **strict family**
  with the nine flags; the 6.0 default (release notes; probe: empty config gives
  TS7006; `tsc --init` output pasted: real run, trimmed to the options lines);
  `--showConfig` prints only what is set. **`noUncheckedIndexedAccess`** and
  **`exactOptionalPropertyTypes`** as the two famous options outside `strict`. The
  reveal tool's own use of `readConfigFile` (one sentence).
- Smallest example: examples/1.12/configs/strict-family/{tsconfig.json,family.mts}: one
  small file with seven errors, one per flag (probe 2026-12-09, `tsc` 6.0.3, `strict`
  on: line 2 TS2322 `string | undefined` into `string` (strictNullChecks), line 4
  TS7006 (noImplicitAny), line 7 TS2322 `'(a: string) => void'` not assignable to
  `Handler` (strictFunctionTypes), line 10 TS2345 (strictBindCallApply: `add.bind(null,
  "1")`), line 12 TS2564 (strictPropertyInitialization), line 14 TS2683 (noImplicitThis),
  line 16 TS18046 (useUnknownInCatchVariables)); the writer pastes the seven lines, then
  one run with `--noImplicitAny false` showing the TS7006 line gone and the other six
  intact (probe: exactly that), and `--strict false` printing nothing (probe: zero
  lines). The pasted run uses the config folder's tsconfig (nodenext, strict, types
  node) so it does not depend on examples/tsconfig.json. The probe's file also had a
  `strictBuiltinIteratorReturn` line that produced NO error (my example was wrong): the
  writer writes a real one (Handbook 5.6 release notes, "--strictBuiltinIteratorReturn"
  heading, if it exists) or leaves the flag as "named in the reference, no demo".
- Realistic: examples/1.12/unchecked-index.mts (runs under examples/tsconfig.json, which
  sets `noUncheckedIndexedAccess`): reveal lines (`xs[0]` is `string | undefined`;
  `prices["mug"]` on `Record<string, number>` is `number | undefined`; a
  `Record<Status, string>` lookup stays `string`) and the pickup sentences for 1.3.8,
  1.4.5 and 1.11.6; configs/exact-optional/{tsconfig.json,exact.mts} (broken kind, so
  examples/1.12/broken/exact-optional/): probe TS2412 for `settings.theme = undefined`
  (one indented line absent: the message is one line, the writer counts) and TS2375 for
  `{ theme: undefined }` with two indented lines ("Types of property 'theme' are
  incompatible." and "Type 'undefined' is not assignable to type '"dark" | "light"'.").
- What-ifs (each with real output): (a) one flag off, as above; (b) `extends`: a
  two-line child config that extends configs/strict-family and sets `noImplicitAny`
  false, with `--showConfig` printing the merged options (a `files` list printed: the
  writer shows only the `compilerOptions` part with `grep -A 8`; probe: `--showConfig`
  prints `files` too); (c) `include` that matches nothing (probe-run by the writer:
  `tsc` reports TS18003 "No inputs were found in config file"; the writer captures the
  exact text) and `exclude` of a folder; (d) the repository's own option cost table is
  lab step 5, forward-referenced.
- Mistake (step 7): "I set `strict` in `tsconfig.json` but my editor and CI disagree":
  two configs (the editor reads the nearest tsconfig.json, `tsc -p web` another) or a
  file outside `include` (a test file nobody checks); symptom, diagnosis with
  `tsc --listFilesOnly | grep -c <name>` (counts matching lines; glossed), fix. A second
  mistake: turning on a strict option with `// @ts-nocheck`-style escapes instead of
  fixing; the rule is "fix or narrow the scope, never mute". (Writer picks the one that
  fits the ceiling and logs the other.)
- Trade-offs: turn the checks on at the start (cost grows with code); in an old codebase
  turn them on one at a time and count (`grep -c "error TS"`, lab step 5); `strict` is
  the default now but still written explicitly in this repository so the file documents
  itself; per-folder configs with `extends` for different runtimes (web and src).
- Performance/security/testing: checking cost is compile time only; the strict flags
  remove whole classes of `undefined` crashes (a security-adjacent defect when a missing
  value skips an authorization check); testing: `npm run typecheck` is the test of the
  configuration, and a type test (`@ts-expect-error`, Section 1.10.8) proves an option is
  on.
- Terms defined: tsconfig; strict family; `noUncheckedIndexedAccess`;
  `exactOptionalPropertyTypes`.
- Examples: tools/reveal.mts, configs/strict-family/, unchecked-index.mts,
  broken/exact-optional/ (own tsconfig), the `tsc --init` run in a scratch folder
  (command: `mkdir -p build/init && cd build/init && npx tsc --init`; the writer checks
  that `npx` finds the repository's `tsc` from there: the planning probe used the
  absolute path of the binary).

### 1.12.3 Modules, target and lib

- Motivation: the same source file is imported differently by Node.js, by Vite and by
  Jest-like tools; if tsc checks by the wrong rules, "it compiles" does not mean "it
  runs" (Section 1.8.6's `./target` error), and a typed `Array.fromAsync` that Node.js
  26 runs but TypeScript does not know (Section 1.6.1).
- Intuition: three questions about the machine that will run the code: how do you find
  files (`moduleResolution`), what module syntax do you speak (`module`), and what words
  does your runtime already know (`target` for syntax, `lib` for built-in objects).
- Definitions and internals: **`module`**, **`moduleResolution`** (`nodenext`: extensions
  required, `.mts` always ESM, `.ts` follows package.json `type`; `bundler`:
  extensionless allowed; `node10` deprecated in 6.0), the pairs in this repository
  (src: nodenext; web: esnext + bundler: web/tsconfig.json), **`target`** (syntax
  downlevel), **`lib`** (typings), the default `lib` including `dom`; why `target` does
  not polyfill. The TS2835 `.mjs`/`.js` hint explained (pick-up of 1.8.6:281).
- Smallest example: configs/nodenext/ and configs/bundler/ (two folders, same
  `helper.ts` and `noext.ts` importing `./helper` without an extension, each with
  `package.json` `"type": "module"`): probe: nodenext reports TS2835 with "Did you mean
  './helper.js'?"; bundler reports nothing; the empty-config probe also reported
  nothing (default `moduleResolution` accepts the extensionless path); the writer pastes
  the three runs. A `.mts` source importing `./helper.mjs` is the form the book's `.mts`
  files use (probe: with `allowImportingTsExtensions` the book writes `./helper.mts`,
  as 1.8 did).
- Realistic: acme-orders/tsconfig.json and web/tsconfig.json read side by side (the
  actual lines are quoted from the files by script, `// excerpt:` header), with the
  reason for each difference; examples/1.12/target-emit.mts is not a run: the capture is
  `npx tsc --ignoreConfig --target es2017 --module esnext --outDir build/t17
  examples/1.12/target-sample.mts` then `cat build/t17/target-sample.mjs` (probe: es2017
  output has `a !== null && a !== void 0 ? a : b` and the `WeakMap` private-field helper;
  es2022 output is `a ?? b` and `#p`; the writer shows the `??` line and one more).
- What-ifs: (a) `lib` too small: `Array.fromAsync` TS2550 under the default; adding
  `"lib": ["esnext.array"]`-style entry (the writer finds the exact lib file name in
  node_modules/typescript/lib: section 6 notes `esnext.array` per course/versions.md)
  fixes it; (b) `lib` without `dom`: `document` TS2584, with it nothing; (c) `module:
  nodenext` with a `.ts` file and no package.json `type` treats it as CommonJS (probe:
  no TS2835 at all, a quiet surprise); (d) `moduleResolution: node` (the deprecated
  `node10`) is named only with the release-notes sentence.
- Mistake (step 7): "`tsc` is green and Node.js says `ERR_MODULE_NOT_FOUND`" (a
  bundler-resolution config for a Node.js program: extensionless imports pass the
  checker and fail at run time); symptom (real Node.js error), diagnosis
  (`--traceResolution | grep` shows what tsc tried: probe output pasted for the
  `./lib/a.mts` case, `Module name './lib/a.mts' was successfully resolved to
  'lib/a.mts'`), fix (`nodenext`). The writer prefers a case from examples/1.8/broken
  (cited, not re-run) plus one new run.
- Trade-offs: nodenext for Node.js programs and libraries, bundler for code only a
  bundler reads; a browser app that also runs tests in Node.js needs the stricter rule
  or a bundler in the test runner; `target` as old as the oldest runtime that executes
  the output, not older; `lib` from the runtime's real API list.
- Performance/security/testing: a wrong `lib` lets a missing API through (a run-time
  `TypeError`); a too-old `target` makes bigger, slower output; test the config by
  running one file the way production does.
- Terms defined: `module`/`moduleResolution` (nodenext vs bundler); `target`/`lib`.
- Examples: configs/nodenext/, configs/bundler/, target-sample.mts (emit capture),
  broken/lib-missing/ (own tsconfig; Array.fromAsync TS2550; `document` TS2584), the
  trace capture.

### 1.12.4 Type stripping, erasable syntax and isolated modules

- Motivation: `node file.mts` runs TypeScript with no compile step (Section 1.1.1), and
  `npm test` runs it through tsx; two tools that run code and one that checks it must
  agree on what a file means, or a green `tsc` hides a crash (an `enum` that runs in the
  editor and not in Node.js).
- Intuition: a stencil laid over the file. Type stripping cuts out the type syntax and
  leaves the rest exactly where it was (spaces for characters, so line numbers match);
  if the stencil would have to move code around (an enum becomes an object), Node.js
  refuses.
- Definitions and internals: **type stripping** (Node.js 26.14.0: Stability 2 - Stable
  since v25.2.0 and v24.12.0; whitespace replacement; no type check; ignores
  tsconfig.json; refuses files under `node_modules`; `.mts` always ESM; `.tsx`
  unsupported; `--experimental-transform-types` removed in v26.0.0: all from
  nodejs.org/api/typescript.html, read 2026-12-09), **erasable syntax** and
  **`erasableSyntaxOnly`** (TypeScript 5.8, the list from the tsconfig reference),
  **`verbatimModuleSyntax`** (5.0; the `import type` rule), **`isolatedModules`** (one-
  file transpilers), **`paths`** (tsc-only aliases). The repository sets
  `erasableSyntaxOnly` and `verbatimModuleSyntax` for exactly this reason, and adds
  `isolatedModules` in the lab. Decorators: not erasable and not run by Node.js (Part 5,
  Chapter 5.3, named).
- Smallest example: broken/enum.mts and broken/param-prop.mts (compile: TS1294 each,
  `grep -A 0` since the message has no indented lines: probe; and run: `node` prints
  `SyntaxError [ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX]` with the strip-only wording: probe
  lines); fixed forms examples/1.12/erasable-fixed.mts (an `as const` object plus a
  union for the enum; an explicit field and constructor assignment for the parameter
  property; Section 1.10.2/1.3.5 cited) with run output.
- Realistic: the lab's own tsconfig line "erasableSyntaxOnly": the repository passes it
  because every `.mts` in src/ must run under `node` unchanged (Sections 1.1.1 and
  1.8.8's CommonJS check); examples/1.12/configs/imports-types/ (broken kind:
  broken/import-type/): probe `typeimport.ts` TS1484 and `reexport.ts` TS1205 under
  `verbatimModuleSyntax`, only TS1205 under `isolatedModules`; the Node.js wording from
  the page for what happens without `type` ("will result in a runtime error": the
  writer runs the three-line import and pastes Node.js's real error, as 1.8 did).
- What-ifs: (a) `paths`: configs/paths/ (tsc exit 0, `node` `ERR_MODULE_NOT_FOUND`;
  probe) and the fix with package.json `imports` (`#lib/*`, as Section 1.8.6), which
  both tools read; (b) a namespace that holds only types is erasable and compiles under
  `erasableSyntaxOnly` (nodejs.org page: "namespaces that do not contain runtime code
  are supported"): the writer probes it before claiming it; (c) `isolatedModules` on a
  file with no import or export (TS1208 in older TypeScript; the writer probes 6.0.3 and
  states what it prints, or drops the item).
- Mistake (step 7): "it ran in the editor, Node.js says unsupported syntax" (an enum
  copied from a tutorial); symptom (real Node.js error), diagnosis (type stripping only
  removes), fix (the erasable forms); plus "my alias works in the IDE and nowhere else"
  (paths). One of the two, the writer logs the other.
- Trade-offs: erasable-only code runs anywhere type stripping runs, with no build step,
  and costs a few conveniences (no enums, no parameter properties); tsx or a bundler
  gives full TypeScript when you need it (Node.js's own page recommends a third-party
  package for that); `isolatedModules` is free in this repository.
- Performance/security/testing: stripping costs a parse at start-up, not type
  checking; types are never a check at run time; a decorator-using framework (Chapter
  5.3) cannot use stripping; test by running the same file with `node` and `tsx`.
- Terms defined: type stripping; erasable syntax (`erasableSyntaxOnly`);
  `verbatimModuleSyntax`; `isolatedModules`; (`paths`, a tsconfig option listed in the
  Part plan's row).
- Examples: broken/enum.mts, broken/param-prop.mts, erasable-fixed.mts,
  broken/import-type/, configs/paths/ (own tsconfig, excluded by `*/configs/**`; its
  failing Node.js run is a capture only).

### 1.12.5 Declaration files and DefinitelyTyped

- Motivation: the supplier-tax JavaScript module of Acme's old system has no types; the
  import is `any` (TS7016 under `strict`), so a typo in a region code reaches the
  customer; an `@types` package exists for most public libraries and the compiler must
  find it.
- Intuition: a menu card in front of a kitchen. The card (the declaration file) lists
  what you can order and what you get back; it never cooks. If the card says "soup" and
  the kitchen has none, you only find out when you order.
- Definitions and internals: **declaration file** (`.d.ts`, `.d.mts`, `.d.cts`; types
  only), **ambient declaration** (`declare`; describes something that exists elsewhere),
  sidecar lookup (`tax-rates.d.mts` beside `tax-rates.mjs`), the shapes inside
  (functions with overloads and generics: pick-up of 1.10.7:172; type predicates and
  assertion functions: forward to 1.12.7; `export =` for `module.exports`), **global
  script vs module file**, **`declare module`** and **module augmentation**,
  **`declare global`**, **DefinitelyTyped** and `@types/*`, the 6.0 `types: []` default
  and `types: ["node"]`, **`skipLibCheck`**. Honest caveat: a declaration is a promise
  nobody checks against the JavaScript (the same direction as a lying guard).
- Smallest example: examples/1.12/legacy/{rates.mjs,rates.d.mts,use-rates.mts} (copy of
  the lab's idea, self-contained): the `.d.mts` declares `Region`, `rateBps`, `isRegion(text:
  string): text is Region`, `assertRegion(text: string): asserts text is Region`;
  `use-rates.mts` runs and prints; probe 2026-12-09: without the `.d.mts` TS7016 (the
  path is stripped with `sed`), with it clean, `rateBps(text)` with a plain `string` is
  TS2345 "Argument of type 'string' is not assignable to parameter of type 'Region'.",
  and the `node` run prints. The writer notes that `.d.mts` declarations can drop
  `declare` (the file is already ambient: probe compiled `export function f(...):
  T;` without it) and says so.
- Realistic: examples/1.12/price-list/{price-list.cjs,price-list.d.cts,use.mts}: pick-up
  of 1.8.5:86: a CommonJS module with `module.exports = { priceOf }` typed by `declare
  const priceList: { priceOf(sku: "TEE" | "MUG"): number }; export = priceList;`
  (probe: `priceOf("CUP")` is TS2345, the cleaned file runs `TEE: 1200`; the `.d.cts`
  with `export =` passes `erasableSyntaxOnly`: probe). A `.cts` source file is typed as
  an empty module (Section 1.8.5), so the `.cjs` + `.d.cts` pair is how a real untyped
  CommonJS module is described.
- What-ifs: (a) module augmentation: examples/1.12/augment.mts: `declare module
  "./aug-base.mts" { interface Row { readonly note?: string } }` and `declare global {
  interface Array<T> { last(): T | undefined } }`, probe: compiles, `r.note` prints
  `hi`, `[1, 2].last()` throws `TypeError: [1,2].last is not a function` (types without
  code; the fix is to ship the code, or not to augment built-ins); (b) `skipLibCheck`:
  configs/skip-lib-check/ (probe: `Missing` in a `.d.mts` is TS2304 without the flag and
  silent with it; the file must be imported with `import type`, else TS2846); (c) `types`
  without `node`: `process` is TS2591 (probe) and the fix `"types": ["node"]` with the
  `@types/node` package named (pinned 26.6.6); (d) a wrong declaration (`rateBps`
  declared to return `string`): compiles, prints a number at run time (the promise is
  unchecked) with the real output.
- Mistake (step 7): "TS7016 on a package that works": the package ships JavaScript only;
  symptom, diagnosis (`npm view @types/<name>` exists or not; the package's own
  `types` field), fix (install `@types/<name>`, or write a small `.d.mts` for what you
  use); and "my global declaration is not seen" (the file is a module because it has an
  `import`; use `declare global` or remove the import: the writer probes and logs).
- Trade-offs: write the smallest declaration that covers what you call (not the whole
  library); prefer the package's own types, then `@types`, then your own; `declare
  module "x"` shorthand (`any`) removes the error and all the checking (named only);
  augmentation is a last resort.
- Performance/security/testing: declarations cost nothing at run time and prove nothing
  about it; a wrong declaration is a silent bug; test by calling the real JavaScript
  with the cases the declaration claims (the lab's contract test); `skipLibCheck`
  trades safety of your own `.d.ts` for speed.
- Terms defined: declaration file (`.d.ts`, `.d.mts`); ambient declaration;
  `declare module`; `declare global`; module augmentation; DefinitelyTyped (`@types/*`);
  `skipLibCheck`; `types`.
- Examples: legacy/, price-list/, augment.mts (+ aug-base.mts), configs/skip-lib-check/,
  broken/no-types-node/ (own tsconfig with `types: []`), broken/wrong-declaration.mts
  is a RUN example (not broken: it compiles), so it is examples/1.12/wrong-declaration.mts.

### 1.12.6 Declaration emit and isolatedDeclarations

- Motivation: the bundle of Section 1.8.8 ships JavaScript only ("No type declarations
  ship with the bundle"); a consumer written in TypeScript gets `any` or has to import
  your source. Writing `.d.mts` by hand for your own code would drift from the code.
- Intuition: the printed menu. You write the kitchen once; the compiler prints the
  card. `isolatedDeclarations` is the rule that every dish names its price on the
  recipe, so the printing can be done by a clerk who never tastes (another tool).
- Definitions and internals: **declaration emit** (`declaration`, `emitDeclarationOnly`,
  `outDir`, `rootDir`; one `.d.mts` per module; type aliases and interfaces copied,
  function bodies dropped, inferred types written out, non-exported helpers kept as
  `declare const` when an exported type refers to them: probe output of the lab's
  order-input), specifiers copied as written (so `#lib/*` must also resolve for the
  consumer: honest caveat, the lab's output is for this repository and its tests; an
  installed package must map `#lib/*` too: Chapter 10.10 owns publishing), the `types`
  condition of package.json `exports` (Section 1.8.6), **`isolatedDeclarations`**
  (TypeScript 5.5; requires explicit annotations on exports; TS9010, TS9007, TS9017;
  its purpose: tools other than tsc can emit declarations fast; Zod schema exports are
  the usual casualty). Project references and `composite` are named once (Chapter 9.10).
- Smallest example: examples/1.12/configs/emit/lib/{package.json,tsconfig.json,
  src/index.mts,src/helper.mts} and configs/emit/consumer/{tsconfig.json,main.mts}
  (probe 2026-12-09, in a scratch copy): lib's tsconfig `declaration`,
  `emitDeclarationOnly`, `isolatedDeclarations`, `outDir: dist`, `rootDir: src`,
  `allowImportingTsExtensions`; emitted `dist/index.d.mts` pasted (4 lines: `import
  type { Box } from "./helper.mts"; export { double } from "./helper.mts"; export
  declare function box<T>(value: T): Box<T>; export declare const label = "x";`);
  `exports` has `"types": "./dist/index.d.mts"` before `"default"`; the consumer imports
  the package and `const n: string = b.value` is TS2322 "Type 'number' is not
  assignable to type 'string'." (probe), proving it read the emitted types. The consumer
  reaches the package through `paths` (`"lib": ["../lib/dist/index.d.mts"]`) or a
  `package.json` dependency by relative path; the writer picks the one that resolves in
  a clean checkout (the probe used a symlink under node_modules, which git does not
  keep, so it is NOT used) and re-runs the consumer check.
- Realistic: the lab's `build:types` (forward to 1.12.9) and the emitted
  `dist/types/orders/order-input.d.mts` excerpt: `declare const supplierOrderSchema:
  z.ZodReadonly<z.ZodObject<...>>; export type SupplierOrder = z.infer<typeof
  supplierOrderSchema>; export declare function parseSupplierOrder(input: unknown):
  Result<SupplierOrder, ValidationError>;` (probe: the writer pastes the real lines).
  Then examples/1.12/broken/isolated-declarations/ (own tsconfig with
  `isolatedDeclarations`, `declaration`, `emitDeclarationOnly`, `outDir` under build/):
  `bad.mts` (exported Zod schema, an exported function without a return type, an
  exported `string[]` array) gives TS9010, TS9007, TS9017 with one line each (probe
  2026-12-09); the fixed `good.mts` uses an `interface Line`, `z.ZodType<Line>`, a
  return type and `: string[]` and emits clean (probe, output pasted).
- What-ifs: (a) `declaration` without `emitDeclarationOnly` writes `.js` too (the
  writer runs it to a build/ folder and lists the files); (b) TS2742 ("The inferred
  type of ... cannot be named without a reference to ... This is likely not
  portable.") is NOT shown unless the writer reproduces it; leave it unnamed otherwise;
  (c) the same file with `isolatedDeclarations` off compiles and emits a long inferred
  type (the point of the rule: you read the inferred type in the output, so write it
  down once).
- Mistake (step 7): "I turned `isolatedDeclarations` on and my Zod schemas broke"
  (TS9010 on `export const schema = z.object(...)`, and on a non-exported schema that an
  exported `z.infer` type refers to: probe on the lab's order-input.mts): diagnosis (the
  rule needs the type written, a schema's type is a large generic), fix (a hand-written
  `interface` plus `const schema: z.ZodType<Line> = ...`, which flips the direction:
  the interface is the source and the compiler checks the schema against it; or leave
  the option off, as the lab does, with the reason).
- Trade-offs: emit declarations when others compile against your code; skip them for an
  application nobody imports; `isolatedDeclarations` buys tool speed and forces
  annotations (good API hygiene) at the price of noise on schema-heavy modules.
- Performance/security/testing: declaration emit adds a compile pass; a declaration file
  is public API, so exporting an internal type by accident publishes it; test by
  type-checking a consumer against the emitted output (the emit example does).
- Terms defined: declaration emit; `isolatedDeclarations`.
- Examples: configs/emit/lib, configs/emit/consumer, broken/isolated-declarations/.

### 1.12.7 Trust boundaries, type guards and assertion functions

- Motivation: types are erased (Section 1.10.2); a value from `JSON.parse`, a request,
  `localStorage` or a supplier feed is whatever the sender made it, and the compiler
  only knows what you tell it; Section 1.10.6's `checkRow` returned a Result by hand
  with `typeof` and `in`; the checks need a name, a place and a way to tell the
  compiler what they proved.
- Intuition: a customs desk. Inside the border everything has a passport (a precise
  type); at the desk you inspect the stranger and either stamp them or turn them away.
  A guard function is the officer who says "this person is a Line" and the compiler
  believes the officer.
- Definitions and internals: **trust boundary** (where data enters), **runtime
  validation**, **"parse, don't validate"** (return the precise value or an error, keep
  nothing of the unchecked input; the Result of Section 1.11.9), **type guard** (user-
  defined function with a **type predicate** `value is T`), **assertion function**
  (`asserts value is T` and `asserts condition`; throws if the claim fails; TS2775's
  rule that the function must be declared with an explicit type), TS 5.5 inferred
  predicates (`filter((n) => n !== undefined)`; the 5.5 release notes heading "Inferred
  Type Predicates", read 2026-12-09), built-in guards (`Error.isError` in lib.esnext
  .error.d.ts line 21: pick-up of 1.7.2:251), and the central risk: the compiler
  trusts the predicate (a guard that checks only `sku` makes `quantity` a `number`).
- Smallest example: examples/1.12/guards.mts (probe 2026-12-09, printed): `isRecord`,
  `isLine` (two typeof checks), `useIt(input: unknown)` with reveal lines (`input: Line`
  inside the `if`, `unknown` after), an `assertLine` assertion function (reveal `Line`
  after the call), `assertCond(cond, message): asserts cond` narrowing `n` to `number`
  (probe: reveal `number`), the 5.5 inference (`defined: number[]`; `tiny:
  (number | undefined)[]`). The lying guard `isLineLoose` (sku only) is a separate file
  examples/1.12/lying-guard.mts, whose run prints `NaN` (probe: `{ sku: "MUG" }` then
  `loose.quantity * 2`): output pasted.
- Realistic: examples/1.12/supplier-row-guard.mts: the three texts of Section 1.10.6's
  `supplier-row.mts` (copied type, not imported) through `isSupplierRow(value: unknown):
  value is SupplierRow` and a `parseRow(text: string): Result<SupplierRow, string>` that
  returns the failing reason; same three results as 1.10.6 (the writer runs 1.10.6's
  file once to read the expected output and pastes this file's own run; the two outputs
  are compared in a sentence).
- What-ifs: (a) the lying guard above; (b) the arrow-function assertion without a type
  annotation: broken/assert-arrow.mts, TS2775 plus TS18046 (probe: two lines, the second
  at a different column; the writer counts indented lines, probe: none); (c) a guard
  that narrows to a subtype in the false branch: `isString(x): x is string` returning
  true for numbers, only if the budget allows; (d) why a guard cannot check a generic
  `T` (a predicate to `T` has no run-time test; forward to the Zod section).
- Mistake (step 7): "my guard passes and the program still crashes": the lying guard;
  diagnosis (the compiler checks the guard's callers, never its body against its
  predicate; a unit test of each missing field catches it; a schema derives the check
  from the type's description instead); fix (check every field, add a test with a row
  missing each field, or move to a schema).
- Trade-offs: hand-written guards for one or two fields and for built-in shapes; a
  schema when the shape is large, nested or shared with a server; assertion functions
  for invariants (`assertCond`), not for user input errors (they throw; Section 1.7.4's
  Result is for expected failures); keep a guard next to the type it guards.
- Performance/security/testing: a guard is a few comparisons; a guard that trusts a
  field it did not check is a security bug (`isAdmin` read from a body); test each
  guard with one case per field missing and per wrong type (the lab's tests do), and
  check that the type test still fails when the guard is weakened.
- Terms defined: type guard (type predicate `value is T`); assertion function
  (`asserts value is T`); trust boundary; runtime validation; "parse, don't validate".
- Examples: guards.mts, lying-guard.mts, supplier-row-guard.mts, broken/assert-arrow.mts.

### 1.12.8 Runtime validation with Zod schemas

- Motivation: the guard of 1.12.7 says the same thing twice (once as a type, once as
  `typeof` checks) and the two drift; every new field is two edits and a test; error
  messages are one string; nested data needs a recursive guard. A schema says it once
  and derives the type and the check.
- Intuition: the form with printed rules from Section 2.8.6's customs picture, now
  used on the way in to the program as well as on a form; the schema is the rule sheet,
  the parsed value the stamped passport.
- Definitions and internals: **schema** (a value that describes a shape and checks
  unknown input; the 2.8.6 meaning), **Zod** (`z.object`, `z.string`, `z.int`,
  `z.array`; `.min`, `.regex`, `.optional`, `.readonly`), `parse` and `safeParse`
  (never throws vs throws; a deep clone), **`z.infer`** (alias of `z.output`) and
  `z.input`, issues (`code`, `path`, `message`; `z.prettifyError`), unknown keys stripped
  by default (`z.strictObject`, `z.looseObject`), coercion cited (Section 2.8.6),
  `z.discriminatedUnion`, `.brand()`, Standard Schema cited. Why a schema is a trust-
  boundary tool and not a type annotation: the compiler never sees the inputs.
- Smallest example: examples/1.12/zod-basics.mts (probe 2026-12-09 on Zod 4.6.7, run):
  `line` and `order` schemas for the supplier row (ref, tenantId, currency, lines of
  sku/quantity/unitPrice); a good row `safeParse` prints `success: true` and data without
  the extra key; a bad row prints the five issues (`too_small` for `ref` with `origin:
  'string'`, `invalid_type` for the missing `tenantId`, `too_small` for the 2-letter
  currency, `invalid_type` with `expected: 'int'` for 1.5, `invalid_format` for the
  regex); and `z.prettifyError` prints five "✖ message / → at path" pairs (probe).
  reveal lines for `z.infer` (probe: `{ readonly ref: string; readonly lines: readonly
  Readonly<{ sku: string; quantity: number; unitPrice: string; }>[]; ... }` with
  `.readonly()`), a type test `Equal<z.infer<typeof order>, SupplierOrder>` against a
  hand-written interface (the writer probes whether it is `true`; with `.readonly()` the
  probe printed readonly props, so it should be), and `z.input` vs `z.output` of a
  `transform` plus `default` (`string | undefined` in, `number` out: probe).
- Realistic: examples/1.12/supplier-row-schema.mts: the same three texts as 1.12.7 and
  1.10.6 through `safeParse`, results printed beside the guard's; the point (and the
  contrast): the schema reports every problem of a row, the guard the first; the
  writer shows both outputs for `{"sku":"pen","quantity":"12"}`.
- What-ifs (each run): (a) the `isAdmin` row of Section 1.10.3: `{ name: "x", isAdmin:
  true }` parses to `{ name: 'x' }` (stripped), `z.strictObject` fails with
  `unrecognized_keys` (probe); and `JSON.parse` of a `__proto__` key: the parsed value
  has one key, `({})["polluted"]` is `undefined` (probe; cites Section 1.3.3's
  pollution); the writer does not use `as` in the file (the probe used one for the
  input: use `JSON.parse`'s `any` assigned to `unknown`); (b) `z.coerce.number()`:
  `""` becomes `0`, `"abc"` is the `NaN` issue (probe; Section 1.4.3 pick-up; "this is
  why money is text and a regex, Section 1.12.9"); (c) `.brand<"Sku">()` and the
  inferred `string & $brand<"Sku">` (probe), and why the lab does not use it (ids are
  made by `makeId`, Section 1.11.9: one source of brands); (d) `discriminatedUnion`
  with a wrong discriminator (`invalid_union`, `note: 'No matching discriminator'`,
  probe); keep (c) and (d) to a sentence each if the ceiling is tight.
- Mistake (step 7): "I parsed it and then used the original": using `raw` after
  `schema.safeParse(raw)` (the parsed value is a clone with unknown keys stripped, so
  `raw.isAdmin` still exists in the original: run output); "z.infer gives me
  `string | undefined`" for `.optional()` (it does, `theme?: string | undefined`, and
  under `exactOptionalPropertyTypes` the distinction matters; probe); one of them is
  the written one, the writer logs the other.
- Trade-offs: a schema at every trust boundary and none inside; one schema per boundary
  shape; keep the schema next to the code that parses (the lab's order-input.mts);
  derive types from schemas at the boundary and use plain interfaces inside; a hand
  guard for two fields beats a library import; Zod has a cost at bundle size (the lab
  measures it: 182.19 kB bundled against 16.62 kB external, 1.12.9) and parse time
  (never quoted as a number here).
- Performance/security/testing: `parse` walks the data once; large untrusted input costs
  time, and zod.dev's Basic usage page says `.validate()` stops at the first failure and
  `.safeParse()` reports all (the writer repeats only what it reads on the day); never
  parse to "sanitize" HTML or SQL (a schema checks shape, not meaning); test each rule
  with one failing input and the whole issue list once; keep error messages for people
  but never trust them for control flow (use `issue.code` and `path`).
- Terms defined: schema (moved from 2.8.6); Zod (`z.object`, `safeParse`, `z.infer`).
- Examples: zod-basics.mts, supplier-row-schema.mts, zod-what-ifs.mts (strip, coerce,
  brand, discriminated union, `__proto__`), zod-types.mts (reveal and Equal).

### 1.12.9 Guided lab: validated order input, a legacy tax module and declaration emit

- Matches part-01.md section 6 row 1.12 (creates src/orders/order-input.mts, the legacy
  module and its `.d.mts`, tsconfig.build.json + tests; changes import-orders.mts,
  tsconfig.json, package.json (`build:types`); needs 1.7, 1.8, 1.10, 1.11) and its
  clarifications (section 3). Nothing under acme-orders/web/ or web-next/ is touched;
  no install (Zod 4.6.7 is already in acme-orders/package.json `dependencies`); no
  lockfile change; no dependency change.
- Steps (each with code and real output):
  (1) the problem in prose: the feed types its rows but the wire does not (Sections
  1.6.8 and 1.10.9: "rows are checked only by `Order` and `parseMoney`", ids loose); an
  untyped legacy module; options and declarations not yet written down;
  (2) src/orders/order-input.mts and its test: `supplierLineSchema`,
  `supplierOrderSchema` with `.readonly()`, exported types `SupplierLine` and
  `SupplierOrder` as `z.infer`, `parseSupplierOrder(input: unknown):
  Result<SupplierOrder, ValidationError>` (issues joined as `path: message`, `cause` the
  `ZodError`); supplier-feed.mts re-exports the two types and its `FeedPage.orders` and
  `createSupplierFeed(orders)` become `readonly unknown[]` ("what the wire sent"); the
  compiler lists the one place that changes (mid-lab output: `tsc` reports exactly one
  error, in import-orders.mts, TS2322 "Type 'unknown' is not assignable to type
  'Readonly<{ ref: string; ... }>'", probe 2026-12-09; not reproducible from the
  finished tree: the text says so and gives the scratch-copy recipe);
  (3) import-orders.mts: `supplierOrders` parses each row (`parseSupplierOrder(raw)`,
  `throw row.error` on failure, `yield row.value`), so a bad row stops the import with
  a `ValidationError` carrying its issue list, as the first failure always did (Section
  1.7.8); two new import tests (a row with a string quantity stops the import after the
  rows already saved; the message names `lines.0.quantity`); every existing test passes
  unchanged (probe: 231 pass);
  (4) the legacy module: src/legacy/tax-rates.mjs (plain JavaScript, no types:
  `REGIONS`, `rateBps`, `isRegion`, `assertRegion`, rates in basis points) and
  src/legacy/tax-rates.d.mts (probe: compiles, `isRegion` is a type predicate and
  `assertRegion` an assertion function); TS7016 reproduced with the three-command recipe
  (`mv`, `npx tsc | sed`, `mv`); src/orders/regional-tax.mts: `taxForRegion(net:
  Money, region: string): Result<Money, ValidationError>` narrowing `string` to
  `Region` with the guard and calling `taxOf` (Section 1.4.5); tests (a known region,
  an unknown region, the legacy contract: every `REGIONS` entry has a rate and passes
  `isRegion`, so the declaration's claim is tested against the real JavaScript);
  (5) tsconfig.json: adds `isolatedModules` and `noFallthroughCasesInSwitch`, the two
  options that cost nothing in any project (probe 2026-12-09: zero errors in `tsc`,
  `tsc -p web`, `examples/tsconfig.json` and `examples/tsconfig.react.json`); the cost
  of the others is measured with a command the reader can repeat from acme-orders/:
  `npx tsc -p web --exactOptionalPropertyTypes 2>&1 | grep -c "error TS"` (probe: 5,
  all in web/src/api/client.ts; 14 in the React examples), `--noImplicitOverride` (3 in
  src, 3 in web), `--noImplicitReturns` (3 in the React examples), and
  `--noPropertyAccessFromIndexSignature` (28 in web): so these are not enabled, because
  they would need a change under web/ or in Part 02 examples (Part plan section 6),
  and the text says what the next owner would change; the writer re-measures on the
  finished tree and pastes the counts;
  (6) tsconfig.build.json and `build:types`: `extends: ./tsconfig.json`, `declaration`,
  `emitDeclarationOnly`, `noEmit: false`, `rootDir: src`, `outDir: dist/types`, `include:
  ["src/index.mts"]`; package.json script `"build:types": "tsc -p tsconfig.build.json"`;
  vite.core.config.mts gains `external: ["zod"]` in `rolldownOptions` with the measured
  sizes (probe: 15.77 kB before Zod, 182.19 kB with it bundled (114 modules), 16.62 kB
  with `external`); the writer lists `find dist/types -name '*.d.mts' | sort | head`
  (probe: 20 files) and excerpts dist/types/orders/order-input.d.mts; says
  `isolatedDeclarations` is NOT enabled here and why (probe: 3 errors in ids.mts plus
  2 for the Zod schemas: the clinic and Section 1.12.6 show them), says that the
  emitted files keep `#lib/...mts` specifiers (not portable outside the repository; no
  `types` condition added to `exports`, because `npm run typecheck` would then need the
  build to have run);
  (7) src/index.mts exports `parseSupplierOrder` and the types `SupplierOrder` and
  `SupplierLine`; src/index.test.mts gains them in sorted position (the writer checks
  that `npm run build:core` and the CommonJS consumer check, `node src/cjs-consumer.cts`,
  still pass: probe 2026-12-09 passed with the schema and `external`); then `npm test`
  and `npm run typecheck` in acme-orders/ (real output; the count rises from 231), and
  `npm run build:types`, `npm run build:core`, `npm run build:web` and `npm run
  typecheck:examples` at the root.
- API (prototype-verified 2026-12-09 and deleted; the writer may refine names and logs
  the changes): see steps. The prototype's schema:
  `ref: z.string().min(1)`, `tenantId: z.string().min(1)`, `currency:
  z.string().regex(/^[A-Z]{3}$/)`, `lines: z.array(line).readonly()` with `sku:
  z.string().min(1)`, `quantity: z.int().positive()`, `unitPrice:
  z.string().regex(/^-?\d+(\.\d+)?$/)`. `lines` may be empty (an existing import test
  sends an order with no lines and expects the domain's own rule to refuse it); ids stay
  loose (`makeId`). The prototype's bad-row message (probe, one real run): `supplier
  row is invalid: currency: Invalid string: must match pattern /^[A-Z]{3}$/;
  lines.0.sku: Too small: expected string to have >=1 characters; lines.0.quantity:
  Invalid input: expected int, received number; lines.0.unitPrice: Invalid string: must
  match pattern /^-?\d+(\.\d+)?$/`.
- Tests (about 18 new; baseline 231 after Chapter 1.11): order-input (valid row;
  unknown keys stripped; null and non-object; each rule once: empty ref, 2-letter and
  lower-case currency, fractional quantity, zero quantity, non-decimal unit price;
  several issues at once with their paths; `cause` is a `ZodError`; type test
  `Equal<SupplierOrder, ...>` against the expected readonly shape), import-orders
  (two: bad row stops the import after the saved rows; message names the path),
  tax-rates (the contract: every `REGIONS` entry has a rate and passes `isRegion`;
  `assertRegion` throws `RangeError` for `XX`), regional-tax (known, unknown, rounding
  half-even through `taxOf`), index (export list). A type-test line must be harmless to
  run.
- The text says what this lab does not solve: Zod validates shape, not meaning (a
  well-formed unit price can still be wrong; Part 06's stores and Chapter 5.4's DTO
  validation are separate); ids stay loose; the legacy declaration is a promise the
  contract test checks only for the listed cases; declaration emit here is for this
  repository (`#lib/*` specifiers, no `types` condition; publishing is Chapter 10.10);
  `exactOptionalPropertyTypes` and `noImplicitOverride` wait for Part 02's code.
- Terms defined: none.

### 1.12.10 Common mistakes and debugging clinic

- New material only (the core sections own: lying guards, TS7016, the `.mjs` hint, TS2835
  and extensionless paths, `paths` not working in Node.js, `skipLibCheck` hiding errors,
  the TS9010 on schemas, the stripped unknown keys, `""` becoming `0`). Each with
  broken code, real output, symptom, diagnosis, fix:
  1. "My schema's type and my interface disagree and nothing complains": examples/1.12/
     clinic-infer-drift.mts: a `z.infer` type used where an older hand-written interface
     is expected, with `Equal` type tests that go red when the schema gains a field
     (probe the exact red line in a broken/ copy with its own tsconfig); diagnosis:
     two sources of truth; fix: delete the interface, export the inferred type.
  2. "`z.infer` types it as `string | undefined` but the key must be absent":
     examples/1.12/configs/exact-optional-zod/: `exactOptionalPropertyTypes` on, a schema
     with `.optional()`, an object type with `theme?: string` receiving it (probe the
     exact error: the writer captures TS2375/TS2379 text); diagnosis: Zod's optional adds
     `undefined` explicitly (probe: `readonly note?: string | undefined`); fix:
     `exactOptionalPropertyTypes` off, or `.exactOptional()` (the writer checks zod.dev
     for the exact name before writing it: not verified in planning; drop the fix if it
     does not exist).
  3. "`isolatedDeclarations` cannot emit my Zod module": cited from 1.12.6 (TS9010), so
     only the fix by `z.ZodType<T>` re-appears as a one-line cross-reference, not a
     third copy of the capture.
  4. Debugging method (one paragraph): ask whether the problem is the program (a type
     error), the config (which file, which options: `tsc --showConfig`, `--listFilesOnly
     | grep`, `--traceResolution | grep`), the runtime (what Node.js actually runs) or
     the data (log the unknown value and the issue list); reduce to one file and one
     option; compare `tsc -p` with the editor's nearest tsconfig.
- Examples: clinic-infer-drift.mts (+ broken copy), configs/exact-optional-zod/.
- Terms defined: none.

### 1.12.11 Exercises

- Six exercises, two per tier, in prose inside `::: exercise` callouts (no code or output
  in the section); solutions in 1.12.15, files in examples/1.12/solutions/
  (self-contained; run-time tests with `node --test`; type tests with
  `@ts-expect-error` and `Equal` live in the solution's test file and are checked by
  `npm run typecheck:examples`; every exercise that fixes or extends given code names its
  starter). Starters are of the two kinds in "Exercise starters".
  - Guided 1 (fix): examples/1.12/exercises/broken/ex-strict-flags/ (own tsconfig with
    `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes` on; `src.mts` has six
    spots that now fail: an index read used as a string, an optional property set to
    `undefined`, a `catch` that reads `.message`, an implicit `any`, an uninitialized
    field, a `bind` with the wrong argument); `npx tsc -p
    examples/1.12/exercises/broken/ex-strict-flags` prints the errors (the writer pastes
    the list and count). Fix the code without turning any option off and without `as`
    or `!`. Solution in solutions/ex-strict-flags/ (clean `tsc -p`, same output when run).
    Starter folder named.
  - Guided 2 (write): examples/1.12/exercises/broken/ex-legacy-types/: `inventory.mjs`
    (plain JavaScript: `stockOf(sku)`, `isSku(text)`, `reserve(sku, n)` that throws) and
    `main.mts` using it; `npx tsc -p ...` prints TS7016. Write `inventory.d.mts` (a
    predicate and an assertion function included) so `main.mts` compiles, and add a
    contract test that runs the real module for the claimed cases. Solution folder
    solutions/ex-legacy-types/ (its tsconfig differs from the starter's only by the file
    existing). Starter folder named.
  - Independent 1 (write): solutions/ex-guards.mts: write `isLine`, `isOrderRow` (nested
    lines array) and `assertOrderRow` for a given `OrderRow` shape, plus tests that
    would catch a lying guard (one case per missing field and per wrong type) and a
    type test that `useRow(input: unknown)` sees `OrderRow` after the assertion. No
    starter (new code).
  - Independent 2 (write): solutions/ex-checkout-schema.mts: a Zod schema for a checkout
    request (customer name, quantity as text from a form, e-mail, optional note), its
    `z.infer`, a function mapping the issues to `{ field, message }[]` using `path`, and
    tests including `""` for quantity and an extra key; type test with `Equal`. No
    starter (new code).
  - Challenge 1 (fix): examples/1.12/exercises/broken/ex-isolated/: `index.mts` with five
    exports that fail `isolatedDeclarations` (a Zod schema, two functions without return
    types, an array, an exported arrow function constant) and its own tsconfig;
    `npx tsc -p examples/1.12/exercises/broken/ex-isolated` prints the errors (the writer
    pastes the real list and count). Fix without `any` and without `as`, then run the
    same command to see `.d.mts` files appear under build/. Solution folder
    solutions/ex-isolated/. Starter folder named.
  - Challenge 2 (extend): examples/1.12/exercises/ex-parse-dont-validate.mts:
    `validateOrder(input: unknown): boolean` followed by a use that has to cast;
    type-checks and runs (the type is too loose). Replace it with `parseOrder(input:
    unknown): Result<Order, ValidationError>` over a Zod schema, so no cast remains,
    and have the type tests prove that the unchecked value cannot reach `ship`.
    Starter named; solution solutions/ex-parse-dont-validate.mts and its test file hold
    the type tests that go red against the starter.
- Exercise solution notes for 1.12.15 are recorded in this plan by the 1.12.11 writer
  (each solution probed with a throwaway run; starters kept). The notes quote only output
  that a saved file (starter, solution, test or demo) prints.

### 1.12.12 Interview questions

- 10 questions in `::: interview` callouts: bold numbered question, model answer, one
  follow-up question; follow-up answers (2-3 sentences) in 1.12.15. Ceiling 990 prose
  words including the heading and the "Follow-up notes" line. Length plan (as in
  1.5-1.11): question text at most 12 words, model answers 72-78 words, follow-ups at
  most 6 words. Questions:
  1. What does `strict` turn on, and what would you add?
  2. What do `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes` change?
  3. `nodenext` or `bundler`: how do you choose `module` settings?
  4. What does Node.js do with TypeScript, and what is erasable syntax?
  5. What do `target` and `lib` each control?
  6. What is a declaration file, and what is DefinitelyTyped?
  7. When would you augment a module, and what can go wrong?
  8. What does `isolatedDeclarations` require, and why?
  9. Type guard, assertion function or schema: what does the compiler trust?
  10. Why validate at the boundary, and what does `z.infer` buy?
- No new examples; answers cite the chapter's example files by name. Follow-up notes for
  1.12.15 are recorded in this plan under "Interview follow-up notes".

### 1.12.13 Self-check quiz

- 9 numbered short-answer questions, no answers here. 3 questions with code in
  examples/1.12/quiz/ (and examples/1.12/quiz/broken/ with its own tsconfig.json for the
  one whose answer is a compiler error; `*/quiz/broken/**` is already excluded):
  q1-guard.mts (a guard that checks one field: "what does the last line print?",
  answered with a run); q4-schema-types.mts (four `revealType` aliases of `z.infer`
  and `z.input` including `.optional()`, a default and a brand; answered with the
  tool); q7-config (quiz/broken/q7-nodenext/ with its own tsconfig.json: "which line
  fails and with which code?"). Shown without output; real output and answer notes
  recorded in this plan under "Quiz answer notes". Other questions: why `strict` is not
  a guarantee about data; which option makes `xs[0]` possibly `undefined`; what Node.js
  does with an enum; why `paths` works in tsc and not in Node.js; what a `.d.mts`
  beside a `.mjs` does; what `skipLibCheck` skips.

### 1.12.14 Summary, cheat sheet and further reading

- Summary paragraph of 1.12.2-1.12.9.
- Cheat sheet: one runnable, type-checked file examples/1.12/cheat-sheet.mts whose
  comments state the rules (configure `strict` plus the two extras for new code;
  `nodenext` for Node.js, `bundler` for bundlers; `target` is syntax, `lib` is
  typings; erasable syntax and `type` imports so `node` and tsc agree; a `.d.mts`
  beside untyped JavaScript, the smallest that covers what you call; declaration emit
  for what others import, explicit annotations for `isolatedDeclarations`; a guard is a
  promise the compiler believes; parse at the boundary and use the parsed value; one
  schema gives check and type; types are erased, so data needs a check), with real
  output of run-time facts (a guard result, a schema result, the `z.infer` type test via
  `Equal`), deterministic, and the type-level facts as `Equal` checks that compile (five
  `@ts-expect-error` lines at most, harmless to run).
- Further reading (fetch each on the day; list only pages that load; at most eight
  bullets; official docs and primary sources only): TypeScript "TSConfig Reference"
  (typescriptlang.org/tsconfig, HTTP 200 on 2026-12-09), "What is a tsconfig.json",
  "Modules - Reference" and "Modules - Theory" (handbook/modules/...), the Declaration
  Files pages ("Introduction", "Do's and Don'ts", "Publishing", "Consumption"),
  "Declaration Merging", release notes 5.5 (inferred predicates, isolated
  declarations), 5.8 (`erasableSyntaxOnly`) and 6.0 (defaults); Node.js "Modules:
  TypeScript" (nodejs.org/api/typescript.html); Zod "Basic usage", "Defining schemas" and
  "Formatting errors" (zod.dev); "Parse, don't validate" if the link loads. Every page
  named here returned HTTP 200 on 2026-12-09 except the essay (blocked); the writer drops
  any that fails. At most eight bullets: group related pages into one bullet.

### 1.12.15 Answer Key

- 700-770 prose words: 9 quiz answers with explanations (quiz files re-run, output must
  match the plan notes; answers cite saved files only), all six exercise solutions with
  real output (files in examples/1.12/solutions/; the four starters and the two
  starter folders named), 10 interview follow-up answers of 2-3 sentences each. Insert
  code and output by script from the files and real runs. Show each solution's key lines
  with a `// excerpt:` header that is a verbatim substring of the file, and the filtered
  `node --test` output; say the full files are in examples/1.12/solutions/ (decision
  2026-12-02, 1.3.14). Type tests: show the compiler's red result for a starter plus type
  tests (a short capture, from a throwaway copy kept as examples/1.12/solutions/broken/
  with its own tsconfig.json, as examples/1.11/solutions/broken/) and the green
  `npm run typecheck:examples` line. The compile-error starters (Guided 1, Guided 2,
  Challenge 1) show the red `tsc -p examples/1.12/exercises/broken/<name>` output of the
  starter itself (the folder stays unchanged) and the green solution command.

## 2. Terms

Owned by this chapter (part-01.md section 3), with the defining section:

| Term | Section |
| --- | --- |
| tsconfig; strict family; `noUncheckedIndexedAccess`; `exactOptionalPropertyTypes` | 1.12.2 |
| `module`/`moduleResolution` (nodenext vs bundler); `target`/`lib` | 1.12.3 |
| type stripping; erasable syntax (`erasableSyntaxOnly`); `verbatimModuleSyntax`; `isolatedModules` (and `paths`, which the Part plan lists among the options) | 1.12.4 |
| declaration file (`.d.ts`, `.d.mts`); ambient declaration; `declare module`; `declare global`; DefinitelyTyped (`@types/*`); (`skipLibCheck`, `types`) | 1.12.5 |
| declaration emit; `isolatedDeclarations` | 1.12.6 |
| type guard (type predicate `value is T`); assertion function (`asserts value is T`); trust boundary; runtime validation; "parse, don't validate" | 1.12.7 |
| schema (moved from 2.8.6); Zod (`z.object`, `safeParse`, `z.infer`) | 1.12.8 |

Glossary rows: the writer may split a combined Part-plan row into one row per term (log
it), for example "tsconfig.json", "strict family", "`noUncheckedIndexedAccess`",
"`exactOptionalPropertyTypes`", "`module` and `moduleResolution`", "`target` and `lib`",
"type stripping", "erasable syntax (`erasableSyntaxOnly`)", "`verbatimModuleSyntax`",
"`isolatedModules`", "`paths` (tsconfig)", "declaration file", "ambient declaration",
"module augmentation", "`declare global`", "DefinitelyTyped (`@types/*`)",
"`skipLibCheck`", "declaration emit", "`isolatedDeclarations`", "type predicate", "assertion
function", "trust boundary", "runtime validation", "parse, don't validate", "Zod" (rows
sorted alphabetically by term). The existing "type guard" row (1.10.4) is updated, the
existing "schema" row moves (above). Glossed inline, no rows: sidecar file, global
script vs module file, JSONC, single-file transpiler, import elision, `export =`,
downleveling, `rewriteRelativeImportExtensions`, `--ignoreConfig`, `z.input`/`z.output`,
`z.prettifyError`, `z.strictObject`/`z.looseObject`, `.brand()`, `z.ZodType<T>`.

Cross-referenced, not redefined: `import type` and `export type` (Section 1.1.1's box),
ES modules and specifiers (Section 1.8.2), package.json `exports` and `imports` (Section
1.8.6), `lib` additions of Chapters 1.5 and 1.7, structural typing and narrowing
(Sections 1.10.3 and 1.10.4), `unknown` and `as` (Section 1.10.6), overloads (Section
1.10.7), brands and `@ts-expect-error` (Section 1.10.8), `Result` (Sections 1.7.4,
1.11.3 and 1.11.9), `Equal` (Section 1.11.5), generics (Section 1.11.2), prototype
pollution (Section 1.3.3), `typeof` (Section 1.4.2), money (Sections 1.4.5 and 1.4.8),
Standard Schema, issue (Zod), coercion (schema sense) (Section 2.8.6). Forward:
publishing (Chapter 10.10), monorepos and project references (Chapter 9.10), decorators
(Chapter 5.3), DTO validation in NestJS (Chapter 5.4), Vitest (Chapter 10.5),
typescript-eslint (Chapter 10.8).

Not used at all: enums, namespaces with values, parameter properties, decorators (as
runnable code), `unique symbol`, `/// <reference>`, `@ts-ignore`, `@ts-nocheck`, `!`
(non-null assertion), `as` outside what-ifs that show a lie, `any` outside `JSON.parse`
results, `declare module "x"` shorthand (named only), `typesVersions` (named at most
once, with the Handbook page), project references.

## 3. Lab

Matches part-01.md section 6, row 1.12 (creates src/orders/order-input.mts, the legacy
module and its `.d.mts`, tsconfig.build.json + tests; changes import-orders.mts,
tsconfig.json, package.json (`build:types`); needs 1.7, 1.8, 1.10, 1.11). Needs from
earlier: acme-orders/package.json (`#lib/*` imports from Section 1.8.8; scripts `test`,
`typecheck`, `build:core`; `zod` 4.6.7 in `dependencies`), tsconfig.json (`include`
`src/**/*.mts`, `src/**/*.cts`, `vite.core.config.mts`; already sets strict,
noUncheckedIndexedAccess, erasableSyntaxOnly, verbatimModuleSyntax,
allowImportingTsExtensions, nodenext, es2024, the lib list and `types: ["node"]`),
`ValidationError`, `AppError` and `errorMessage` (src/lib/errors.mts), `Result`, `ok`,
`err` (src/lib/result.mts, Section 1.11.9), `taxOf` and `money` (src/domain/money.mts),
`importOrders`, `supplierOrders`, `toOrder` (src/orders/import-orders.mts),
`createSupplierFeed`, `FeedPage` (src/orders/supplier-feed.mts).

Creates in acme-orders/: src/orders/order-input.mts, order-input.test.mts,
src/legacy/tax-rates.mjs, src/legacy/tax-rates.d.mts, src/legacy/tax-rates.test.mts,
src/orders/regional-tax.mts, regional-tax.test.mts, tsconfig.build.json. Changes:
src/orders/import-orders.mts and import-orders.test.mts (Part plan), tsconfig.json and
package.json (`build:types`; Part plan), plus the pick-ups and the compile-driven ripple,
all probed in the 2026-12-09 prototype: src/orders/supplier-feed.mts (the two types now
come from order-input.mts and are re-exported; `FeedPage.orders` and the
`createSupplierFeed` parameter are `readonly unknown[]`; supplier-feed.test.mts and
every other test pass unchanged), vite.core.config.mts (`external: ["zod"]` and its
comment), src/index.mts and src/index.test.mts (exports). No dependency change, no
lockfile change, nothing under web/ or web-next/. Header comments `// file:
acme-orders/...` as in earlier labs; the comment "Chapter 1.12 may add `external` here"
in vite.core.config.mts is rewritten; src/domain/ids.mts's header sentence gains
"(Section 1.12.9)". acme-orders/README.md and GUIDE.md: the writer checks both for a
list of scripts or modules and adds `build:types` and the legacy folder if one exists.

Clarifications (not deviations; the Part plan's change list says "changes
import-orders.mts, tsconfig.json, package.json"):

1. supplier-feed.mts changes because the trust boundary is the feed's return value: a
   type that says `SupplierOrder[]` for data the wire controls is exactly the lie the
   chapter is about. The one compile error that results (import-orders.mts) is the
   lab's compile-driven step; `FeedPage` is exported publicly (src/index.mts), so its
   `orders` type changing to `readonly unknown[]` is an API change the text names.
2. regional-tax.mts exists so the legacy module has a consumer in src/ (the Part plan
   lists only the module and its `.d.mts`); it is internal (not exported from index.mts,
   so the bundle and the declaration emit do not reach the `.mjs`; probe 2026-12-09:
   `build:core` and `build:types` pass).
3. tsconfig.json gains only options with zero errors in all four type-check projects
   (probe, section 6). `exactOptionalPropertyTypes` and `noImplicitOverride` are not
   added: the Part plan allows no change under web/, and acme-orders/web/tsconfig.json
   extends this file, so the options would fail web (5 and 3 errors). They are taught in
   examples (1.12.2) and measured in the lab.
4. `isolatedDeclarations` is not enabled in tsconfig.build.json: probe 2026-12-09: 3
   TS9010 errors in ids.mts (`export const tenantId = makeId<"TenantId">(...)`) and 2
   in order-input.mts (schema constants), i.e. the Zod design of this lab conflicts with
   the option. The text shows the errors (1.12.6, clinic) rather than rewriting the
   schemas with `z.ZodType` annotations; the Part plan lists `isolatedDeclarations` as
   an owned term, not as a lab requirement.
5. `external: ["zod"]` resolves the 1.8 decision note: Zod is in `dependencies`, a
   consumer installs it, the bundle stays small (182.19 kB bundled against 16.62 kB:
   probe), and two copies of Zod would make `instanceof ZodError` fail across them (the
   text states this as reasoning, not as a run, unless the writer runs it).
6. Ids stay loose (1.10.9): the schema adds format rules only for currency and unit
   price and keeps `tenantId` and `sku` as non-empty strings (existing tests use ids with
   spaces and quotes); `lines` may be empty (an existing test sends an order with no
   lines).
7. The lab file name is 1.12.09-lab-validated-order-input.md.

Prototype 2026-12-09 (deleted; `git status` clean afterwards; examples/zz-probe/
removed): with order-input.mts, the supplier-feed.mts and import-orders.mts edits,
src/legacy/tax-rates.mjs and its `.d.mts`, regional-tax.mts, tsconfig.json (two options),
tsconfig.build.json and the `build:types` script applied, plus four throwaway tests:
`npm test` 235 pass (231 + 4), `npm run typecheck` (includes web and web-next) passed,
`npm run build:types` emitted 20 `.d.mts` files, `npm run build:core` passed (16.62 kB
with `external`), `node src/cjs-consumer.cts` printed its three lines, `npm run
build:web` passed, `npm run typecheck:examples` was green for tsconfig.react.json and
failed only on the probe folder in examples/zz-probe (since removed). The 1.12.9 writer
runs the same set on the finished tree.

## 4. Word budget

6,490 prose words (part-01.md section 7: 6,600 for 1.12; within 10%: 5,940-7,260, and
the 7,000 cap). Core sections 1.12.2-1.12.8 total 3,060 (430, 420, 410, 440, 380, 450,
530); 1.12.1 330; lab 560; clinic 300; exercises 230; interview 990 (10 questions,
72-78-word answers, short questions and follow-ups); quiz 130; summary 190; Answer Key
700 (floor; ceiling 770). Per-section budgets in section 1 are ceilings, with 10-20
words of slack left by each writer, so the chapter should land near 6,250-6,350. The
chapter must land within 5,500-7,000 and within 10% of 6,600. Risk: this chapter has
more option names and error codes than any earlier one, and seven core sections at about
440 words are tight for nine steps: each core section shows its facts as pasted runs
(code and output do not count) and keeps prose to the claim, the reason and the fix. If a
writer cannot fit a core section, the order of cuts is: the "Performance, security and
testing" step to two sentences, then the "Trade-offs" step to three, then the second
what-if; never the broken-code step. 1.12.8 (Zod) has the largest ceiling and cuts the
`.brand()` and `discriminatedUnion` what-ifs to one sentence each before anything else.
The lab ceiling 560 is the largest of the labs and its text shows excerpts
(order-input.mts, the `.d.mts`, tsconfig.build.json) and the counts, not every changed
file (the finished files are in the repository). The Answer Key's six solutions are
shown by excerpt, not in full.

## 5. Versions (`::: version` box in 1.12.1)

From course/versions.md (part-01.md section 8): Node.js 26.14.0 (type stripping is
Stability 2 - Stable; nodejs.org/api/typescript.html), TypeScript 6.0.3, Zod 4.6.7,
@types/node 26.6.6, tsx 4.23.15 (acme-orders `npm test` only), Vite 8.3.8 (the `external`
build). No new pinned rows (npm checked 2026-12-09: `typescript` latest is 7.0.2, 6.0.3
stays the newest 6.0 release per versions.md; `zod` latest is 4.6.7; `@types/node` latest
is 26.6.11, pin 26.6.6 kept as in the Part plan). One bullet is added under
course/versions.md "Runtime facts" by this plan (TypeScript and Node.js facts below).

Version facts for the box and for the sections' version notes (each read 2026-12-09 on
typescriptlang.org and nodejs.org; the writer checks each source again on the day and
drops a fact it cannot re-verify):

- TypeScript 6.0 release notes ("Simple Default Changes"): `strict` is true by default;
  `module` defaults to `esnext`; `target` defaults to the current-year ES version
  (es2025 at the time of the note); `noUncheckedSideEffectImports` is true by default;
  `libReplacement` false; `rootDir` defaults to the folder of the tsconfig; `types`
  defaults to `[]` ("you will likely need to add `"types": ["node"]`"). Deprecated:
  `target: es5`, `--downlevelIteration`, `--moduleResolution node` (node10),
  `--baseUrl`, `--moduleResolution classic`, `amd`/`umd`/`systemjs`, `--esModuleInterop
  false`, `--alwaysStrict false`, `outFile`, `module` namespaces, `asserts` on imports;
  `"ignoreDeprecations": "6.0"` silences them and 7.0 will not support them. New:
  `--ignoreConfig`, `#/` subpath imports under nodenext and bundler, `--module commonjs
  --moduleResolution bundler`, `--stableTypeOrdering` (not used). The book's version
  box says which of these a reader meets; the defaults are proved by effect (section
  6), not by `--showConfig`.
- `tsc --init` on 6.0.3 writes `module: nodenext`, `target: esnext`, `types: []`,
  `sourceMap`, `declaration`, `declarationMap`, `noUncheckedIndexedAccess`,
  `exactOptionalPropertyTypes`, `strict`, `jsx: react-jsx`, `verbatimModuleSyntax`,
  `isolatedModules`, `noUncheckedSideEffectImports`, `moduleDetection: force`,
  `skipLibCheck` (probe 2026-12-09, comments removed): so the generated starter is
  stricter than the defaults, and the box says "the starter file is not the default".
- `verbatimModuleSyntax`: TypeScript 5.0 (release notes 5.0, heading
  "--verbatimModuleSyntax"). `isolatedDeclarations` and inferred type predicates:
  TypeScript 5.5. `rewriteRelativeImportExtensions`: 5.7. `erasableSyntaxOnly`: 5.8
  (headings in the release notes pages, fetched 2026-12-09, HTTP 200).
- Node.js (nodejs.org/api/typescript.html, read 2026-12-09): type stripping is "Stability:
  2 - Stable" since v25.2.0 and v24.12.0; no experimental warning since v24.3.0 and
  v22.18.0; `--experimental-transform-types` was removed in v26.0.0; Node.js ignores
  tsconfig.json (`paths` unsupported); `.mts` is always ES module, `.cts` CommonJS,
  `.ts` follows package.json; `.tsx` unsupported; files under `node_modules` are
  refused (a flag relaxes it for private workspace packages only); the page recommends
  `erasableSyntaxOnly` and `verbatimModuleSyntax`; enums, namespaces with values,
  parameter properties and import aliases fail with `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX`.
- Zod 4.6.7 on zod.dev (read 2026-12-09): `z.object` strips unrecognized keys by default;
  `z.strictObject` and `z.looseObject`; `z.int()` "restricts to safe integer range";
  `z.coerce.number()` is `Number(input)`; `z.discriminatedUnion`; `.brand<"Cat">()`
  "do[es] not affect the runtime result of .parse. It is a static-only construct";
  `z.treeifyError`, `z.prettifyError`, `z.flattenError` (`z.formatError` deprecated);
  `.parse` "returns a strongly-typed deep clone of the input"; `z.infer` and
  `z.output`/`z.input`. The home page says "Zod 4.6 is out!". Version note says the
  book's 2.8 sections import `{ z }` and this chapter `* as z`.
- Compiler messages are TypeScript 6.0.3's wording; the code number is usually the
  stable part (the 1.10 sentence, an observation not a guarantee).
- TypeScript 7.0.2 is npm's `latest` and has no stable `createProgram` for the reveal
  tool (versions.md "TypeScript 6.0 vs 7.x"; the 1.10.2 version note, cited, not
  repeated); this book stays on 6.0.3.

## 6. Verification notes

Checked on 2026-12-09 (Node.js 26.14.0 via `source /opt/nvm/nvm.sh && nvm use 26`,
TypeScript 6.0.3, Zod 4.6.7, tsx 4.23.15; probes in scratch folders outside the
repository, in a temporary examples/zz-probe/ and in acme-orders/ (the lab prototype),
all deleted/reverted afterwards; `git status` clean after the plan's probes; acme-orders
baseline `npm test` 231 pass and `npm run typecheck` passing before the prototype):

- Sources fetched (HTTP 200): typescriptlang.org/docs/handbook/release-notes/
  typescript-6-0.html, -5-0, -4-9, -5-4, -5-5, -5-7, -5-8; /tsconfig (the
  reference); /docs/handbook/declaration-files/{introduction,by-example,do-s-and-don-ts,
  publishing,consumption,deep-dive}.html; /docs/handbook/declaration-merging.html;
  /docs/handbook/modules/{reference,theory}.html, /modules/guides/choosing-compiler-
  options.html; /docs/handbook/tsconfig-json.html; nodejs.org/api/typescript.html;
  zod.dev/{api,basics,error-customization,error-formatting,library-authors};
  registry.npmjs.org/@types/node/latest. Blocked in the planning session (HTTP 403 by
  the network proxy): github.com (DefinitelyTyped), lexi-lambda.github.io. The
  typescriptlang.org handbook URL `docs/handbook/tsconfig` returned 404; the reference
  is at `/tsconfig`.
- Defaults and options proved by effect (tsc 6.0.3; `--showConfig` prints only options
  that are set: an empty config printed `"compilerOptions": {}`):
  - `strict` default true: an empty config reports TS7006 for an untyped parameter;
    `noUncheckedIndexedAccess` default off: `const w: string = xs[0]` compiled with no
    errors; default `moduleResolution` accepts the extensionless `./helper` for
    `helper.ts` (no error with `{ "noEmit": true }`); `Array.fromAsync` is TS2550 under
    the default `target` (es2025 lib) and `Promise.try` is accepted; default `lib` includes
    `dom` (`document.title` compiles; with `lib: ["es2025"]` it is TS2584); default
    `types` is `[]` (`process` is TS2591).
  - Strict family, one error per flag (file with seven constructs): TS2322, TS7006,
    TS2322 (function types), TS2345 (`bind`), TS2564, TS2683, TS18046; turning one flag
    off removes exactly its line; `--strict false` prints nothing. The
    `strictBuiltinIteratorReturn` line in the probe printed no error (the example was
    wrong; see 1.12.2).
  - `exactOptionalPropertyTypes` + `noUncheckedIndexedAccess`: TS2412 ("Type 'undefined'
    is not assignable to type '"dark" | "light"' with 'exactOptionalPropertyTypes: true'.
    Consider adding 'undefined' to the type of the target."), TS2375 (with two indented
    lines), TS2322 for `prices["mug"]` and `xs[0]` (one indented line each).
  - Modules: with package.json `"type": "module"` and `module: nodenext`, `./helper` is
    TS2835 "Did you mean './helper.js'?" (for a `.mts` file the hint is `.mjs`: probe),
    `bundler` and the empty config accept it; without `"type": "module"` a `.ts` file is
    CommonJS and the error does not appear; a `.mts` target under `bundler` is TS2307
    (bundler resolution does not try `.mts`); a `.mts` extension in an import is TS5097
    unless `allowImportingTsExtensions` is set.
  - `verbatimModuleSyntax`: TS1484 (import of a type without `type`) and TS1205
    (re-export of a type); `isolatedModules` alone: only TS1205 ("...when
    'isolatedModules' is enabled..."). `verbatimModuleSyntax` without package.json
    `type: module` also gave TS1295 and TS1287 for `.ts` files (a CommonJS file with ESM
    syntax): the examples use `.mts`.
  - `erasableSyntaxOnly`: TS1294 for an enum and for a parameter property; `node` on the
    same files: `SyntaxError [ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX]: TypeScript enum is not
    supported in strip-only mode` and `... TypeScript parameter property is not
    supported in strip-only mode`. `paths`: `tsc` exit 0, `node` `Error
    [ERR_MODULE_NOT_FOUND]: Cannot find package '@lib/hello.mts' imported from ...`.
  - `skipLibCheck`: a `.d.mts` with an unknown name reports TS2304 without the flag and
    nothing with it; importing a `.d.mts` without `import type` is TS2846.
  - Target emit: `--ignoreConfig --target es2017` turns `a ?? b` into `a !== null && a
    !== void 0 ? a : b` and `#p` into a `WeakMap` helper; es2022 emits both unchanged;
    `tsc` with files on the command line and a tsconfig.json present is TS5112.
  - Declaration files: a `.mjs` imported with no `.d.mts` is TS7016 (absolute path in
    the message); with a sidecar `.d.mts` (type, `REGIONS`, `rateBps`, `isRegion(text):
    text is Region`, `assertRegion(text): asserts text is Region`) it compiles and runs;
    passing a `string` where `Region` is expected is TS2345; a `.cjs` file with a
    `.d.cts` using `export =` type-checks under `erasableSyntaxOnly` and runs; module
    augmentation and `declare global` compile and `[1, 2].last()` is a run-time
    `TypeError`.
  - Declaration emit: acme-orders `tsc -p tsconfig.build.json` (declaration +
    emitDeclarationOnly) wrote 20 `.d.mts` files; the emitted index keeps `.mts` and
    `#lib/...mts` specifiers verbatim; `rewriteRelativeImportExtensions` gives TS2877
    for the `#lib/` imports and does not change declaration specifiers; with
    `isolatedDeclarations`: TS9010 x3 in ids.mts and x2 in order-input.mts (the schema
    constants, even the non-exported ones, because an exported type refers to them);
    the small emit example (lib with `isolatedDeclarations`, consumer through a
    `types` condition) compiled and the consumer's `const n: string = b.value` was
    TS2322; examples with `bad.mts` gave TS9010, TS9007, TS9017 and `good.mts` (an
    interface, `z.ZodType<Line>`, return types) emitted clean.
  - Type guards: a two-field guard narrows to `Line` (reveal); a lying guard (sku only)
    compiles and `loose.quantity * 2` printed `NaN`; `filter((n) => n !== undefined)` is
    `number[]` and `filter((n) => n)` stays `(number | undefined)[]`; an arrow-function
    assertion in a `const` without an annotation is TS2775 (and TS18046 after it);
    `asserts cond` narrowed `n` to `number`.
  - Zod 4.6.7 runs: `z.object` safeParse with an extra key returned data without it;
    the issue list for a bad row (five issues, shapes in 1.12.8); `z.prettifyError`
    output; `z.strictObject` gives `unrecognized_keys`; `z.coerce.number()` of `""` is
    `0`, of `"abc"` an issue with `received: 'NaN'`; `.brand<"Sku">()` infers `string &
    $brand<"Sku">`; `z.discriminatedUnion` with a wrong tag gives `invalid_union` with
    `note: 'No matching discriminator'`; `z.input`/`z.output` of `transform().default()`
    are `string | undefined` and `number`; `.parse` of a non-object throws `ZodError`
    (`e instanceof z.ZodError` true); `parsed === raw` is `false`; `JSON.parse` of a
    `__proto__` key leaves one key and no pollution.
  - Lab prototype: see section 3. `npm test` 235 (231 + 4), typecheck and builds green.
    Costs of other options (counts of `error TS` lines): `exactOptionalPropertyTypes`
    src 0, web 5, React examples 14; `noImplicitOverride` src 3, web 3, examples 15-17 and
    11 (the examples/tsconfig.json counts were taken while probe folders existed: the
    writer re-measures on the finished tree); `noImplicitReturns` web
    0, React examples 3; `noFallthroughCasesInSwitch` and `isolatedModules` 0
    everywhere; `noPropertyAccessFromIndexSignature` web 28.
- Not yet probed (the writer runs each before writing the claim, and drops or rewords it
  if the result differs): `strictBuiltinIteratorReturn` demo; TS18003 text for an
  `include` that matches nothing; `isolatedModules` on a file with no import or export;
  a type-only namespace under `erasableSyntaxOnly`; overloads in a `.d.mts`;
  `declare module "x"` shorthand typing everything `any`; the Node.js error for an
  import of a type without `type` (the page says "runtime error"; run it); the lib file
  name that declares `Array.fromAsync` (course/versions.md says esnext.array); a
  `.exactOptional()` method in Zod 4.6.7 (zod.dev, not verified); `import { z } from
  "zod"` vs `import * as z`; TS2742; the consumer resolving the emitted `.d.mts`
  without a symlink (via `paths`); `npx tsc --init` from build/init in a clean clone;
  that `Equal<z.infer<typeof order>, SupplierOrder>` is `true` against a readonly
  interface; whether `tsc -p examples/1.12/configs/<name>` passes for every config
  folder and `npm run typecheck:examples` stays green after the `*/configs/**` entry.

## 7. Notes recorded by section writers

(Empty until the sections are written. Each section writer appends the examples it ran,
the counts of runs, the probes that disagreed with this plan, and the glossary rows it
added or changed. The lists "Exercise solution notes (1.12.11)", "Interview follow-up
notes" and "Quiz answer notes" are filled by the 1.12.11, 1.12.12 and 1.12.13 writers.)

- 1.12.1 (2026-12-10): no examples, no terms. Box facts re-read the same day: TypeScript
  6.0 notes (`strict` true by default, `types` default `[]`, TS5112 and `--ignoreConfig`),
  nodejs.org/api/typescript.html (Stability 2 - Stable, v25.2.0 and v24.12.0), zod.dev
  ("Zod 4.6 is out"), all HTTP 200. The `types` default is left to 1.12.5; the box names
  only `strict`. Scenario shortened to meet the 330-word ceiling (the lower-case currency
  and the 140-error number were dropped).
- 1.12.2 (2026-12-10): 420 prose words (ceiling 430). Examples run twice with identical
  output: configs/strict-family (8 errors; `--noImplicitAny false` leaves 7 codes without
  TS7006; `--strict false` not pasted, replaced by the one-option-off runs), configs/
  extends-child (`--showConfig`), broken/exact-optional (TS2375 three lines, TS2412 one),
  broken/unchecked.mts (TS2322), unchecked-index.mts. All TS reference facts re-read on
  typescriptlang.org/tsconfig and the 6.0 notes on 2026-12-10 (HTTP 200). Probes that
  agreed: `strictBuiltinIteratorReturn` demo, `tsc --init` from build/init (npx finds the
  root tsc; options: module nodenext, target esnext, types [], strict, exact optional,
  noUncheckedIndexedAccess, verbatimModuleSyntax), TS18003 text, TS5112. `tsc -p`
  without `*/configs/**` in the exclude would have checked config folders: entry added.
  `--showConfig` of a child also lists implied `moduleResolution` and `moduleDetection`.
  Glossary rows added: tsconfig.json, strict family, `noUncheckedIndexedAccess`,
  `exactOptionalPropertyTypes`; row `strict` points to 1.12.2.

- 1.12.6 (2026-12-10): 356 prose words (ceiling 380). Ran: configs/emit/lib (emit, then
  consumer by self-reference through `exports`, which works in a clean checkout and needs
  no symlink; `--traceResolution` shows the `types` condition), broken/isolated-declarations
  (bad.mts TS9010/TS9007/TS9017; tsconfig.good.json clean; `--isolatedDeclarations false`
  emits the long inferred type; a mismatched schema is TS2322 against `z.ZodType<Line>`,
  run, not pasted). Disagreed with plan: the base tsconfig has `noEmit`, so the folder sets
  `noEmit: false`; `--emitDeclarationOnly false` gives TS5096 (allowImportingTsExtensions)
  and JS that keeps `.mts` specifiers, so what-if (a) was dropped; `declarationMap` run
  (two maps). Left out (unrun): the lab's order-input.d.mts excerpt, `#lib/*` caveat,
  non-exported schema TS9010, TS2742. Glossary rows added: three.

- 1.12.9 (2026-12-10): 536 prose words (ceiling 560). Ran all lab checks on the finished
  tree: npm test 253, typecheck, build:web/core/types, bench, typecheck:examples,
  check-refs, check-book. Bundle 16.65 kB external vs 182.22 kB bundled (not 16.62).
  Tests: 22 new. Terms: none. Mid-lab recipe tested in a fresh clone.

### Notes by the 1.12.11 writer

Exercise solution notes (1.12.11). Kept: the starters under examples/1.12/exercises/
(`broken/ex-strict-flags/`, `broken/ex-legacy-types/`, `broken/ex-isolated/`, and the
compiling `ex-parse-dont-validate/` with a silent `order.mts` plus `order-demo.mts`). The
existing exclude entry `*/exercises/broken/**` already covered the starters (no change to
examples/tsconfig.json). Solutions and tests were throwaway and deleted; the 1.12.15 writer
re-creates them from the sources below under examples/1.12/solutions/ (module/test pairs
and folders), runs them, and keeps them. Solution folders sit one level shallower than the
starters, so their tsconfig.json uses `"extends": "../../../tsconfig.json"` and (ex-isolated)
`"outDir": "../../../../build/ex-isolated"`; the starters use four and five levels
(`extends` four, `outDir` five). Test files import with `.mts` extensions and use `type Equal`
(1.11.5) inline. Deviations from the plan: Challenge 2 is a folder (module + demo, no
printing in the module); the legacy module gained `assertSku` so the declaration can carry
an assertion function; ex-isolated has five failing exports (`lineSchema`, `subtotal`,
`label` [returns `[sku, quantity].join(" x")`, because a template literal return is
inferred as `string` and does not fail], `statuses`, `shout`); Guided 1 and 2 carry the
type stripping, `erasableSyntaxOnly` (TS1294), `moduleResolution` (TS2835) and
`verbatimModuleSyntax` (TS1484) follow-ups so the chapter's flags are all exercised.

Starter outputs (re-run from the finished tree, identical; `fold -s -w 90`, paths relative):

```text
$ npx tsc -p examples/1.12/exercises/broken/ex-strict-flags   (6 errors)
src.mts(9,3) TS2322 string | undefined not assignable to string   [noUncheckedIndexedAccess]
src.mts(12,14) TS2375 { theme: undefined } to Settings with exactOptionalPropertyTypes
src.mts(19,12) TS18046 'error' is of type 'unknown'               [catch, useUnknownInCatchVariables]
src.mts(23,24) TS7006 Parameter 'n' implicitly has an 'any' type
src.mts(28,3) TS2564 Property 'owner' has no initializer ...       [strictPropertyInitialization]
src.mts(35,48) TS2345 number not assignable to string              [strictBindCallApply]
$ npx tsc -p examples/1.12/exercises/broken/ex-legacy-types   (3 errors)
main.mts(3,52) TS7016 Could not find a declaration file for module './inventory.mjs'. (the message
  embeds an absolute path; use sed "s|$PWD/||g")
main.mts(7,15) TS18046 'input' is of type 'unknown'     (isSku is any: no narrowing)
main.mts(15,15) TS18046 'other' is of type 'unknown'    (assertSku is any: no narrowing)
$ npx tsc -p examples/1.12/exercises/broken/ex-isolated   (5 errors; nothing is emitted)
index.mts(6,14) TS9010   index.mts(8,17) TS9007   index.mts(12,17) TS9007
index.mts(16,25) TS9017 (Only const arrays can be inferred)   index.mts(18,22) TS9007
$ node examples/1.12/exercises/ex-parse-dont-validate/order-demo.mts
shipped A-1 x2
rejected
$ node examples/1.12/exercises/broken/ex-legacy-types/main.mts   (starter runs on Node.js)
mug-1 5
3
not a sku: mug
```

Solution 1 (ex-strict-flags/src.mts, `tsc -p` exit 0 under the starter's tsconfig, test 1/1
pass; the same test against the starter: runtime fail on `deepEqual(settings, {})`, 7 tsc
errors): `firstSku(skus: string[]): string | undefined { return skus[0]; }`;
`settings: Settings = {}`; `errorText` returns `error instanceof Error ? error.message :
String(error)`; `double(n: number): number`; `Cart` with `readonly owner: string;
items: string[] = [];` and `constructor(owner: string) { this.owner = owner; }` (no
parameter property: erasableSyntaxOnly); `label.bind({ name: "Ada" }, "Dr.")` so
`ada()` is "Dr. Ada". Test (`src.test.mts`): firstSku([]) undefined and ["A"] "A";
settings deepEqual {}; errorText of a thrown Error "boom" and of `throw "text"` "text";
double(4) 8; `new Cart("Ada").owner`; `ada()`. Appending `enum Color { Red }` gives
`error TS1294: This syntax is not allowed when 'erasableSyntaxOnly' is enabled.` from tsc
and from `node src.mts`: `SyntaxError [ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX]: TypeScript enum
is not supported in strip-only mode`. Fixed file with a `console.log(double(4))` runs: `8`.

Solution 2 (ex-legacy-types: copy inventory.mjs and main.mts, add inventory.d.mts and
inventory.test.mts; `tsc -p` exit 0, main prints `mug-1 5`, `3`, `not a sku: mug`, test
1/1 pass): inventory.mjs exports `stockOf(sku)` (Map: MUG-1 5, PEN-2 0), `isSku(text)`
(`/^[A-Z]{3}-\d$/`), `assertSku(text)` (TypeError `not a sku: ...`), `reserve(sku, quantity)`
(RangeError `unknown sku` / `only N of SKU`). Declaration:
`export function stockOf(sku: string): number | undefined;`
`export function isSku(text: unknown): text is string;`
`export function assertSku(text: unknown): asserts text is string;`
`export function reserve(sku: string, quantity: number): void;`. The test imports
`./inventory.mjs` and checks `stockOf("MUG-1")` 5, unknown undefined, `isSku` true/false/false
for "MUG-1", "mug", 7, `assertSku("mug")` throws TypeError and the good one returns
undefined, `reserve("PEN-2", 0)` undefined, `reserve("PEN-2", 1)` and an unknown sku throw
RangeError, `reserve("MUG-1", 2)` leaves stock 3 (the test mutates module state: keep it
last). Import `"./inventory"` gives TS2835 ("Relative import paths need explicit file
extensions in ECMAScript imports when '--moduleResolution' is 'node16' or 'nodenext'. Did
you mean './inventory.mjs'?") plus the two TS18046 again. The test only compiles once the
declaration exists (no declaration: TS7016); a runtime-only run passes on the real module,
so the red is the compile error. Honest limit: the test checks the JavaScript's behaviour,
not that the `.d.mts` was written correctly; a wrong declaration (e.g. `number` instead
of `number | undefined`) is caught only by the type use in main.mts.

Solution 3 (ex-guards.mts + ex-guards.test.mts, tsc 0, 3/3 pass): `Line`, `OrderRow`,
private `isRecord`, `isLine` (record, string sku, `typeof quantity === "number"` and
`Number.isInteger`), `isOrderRow` (record, string id, `Array.isArray(lines)` and
`lines.every(isLine)`), `assertOrderRow(value): asserts value is OrderRow` throwing
`TypeError("not an order row")`. Test: good row and `{ id, lines: [] }` pass; 15 bad
values (null, "text", [], {}, missing id, missing lines, id 7, lines "none", `[null]`, line
without sku, without quantity, sku 5, quantity "2", NaN, 1.5) make `isOrderRow` false and
the assertion throw; `useRow(input: unknown)` asserts and checks `Equal<typeof input,
OrderRow>` is true. Probes: dropping the `Number.isInteger` line makes the bad-values test
fail (message shows `"quantity":null`, the JSON form of NaN); changing `asserts value is
OrderRow` to `void` gives TS2322 (true not assignable to false) and TS18046 at the use.

Solution 4 (ex-checkout-schema.mts + test, tsc 0, 3/3 pass): `checkoutSchema = z.object({
name: z.string().min(1), quantity: z.coerce.number().int().positive(), email: z.email(),
note: z.string().optional() })`, `Checkout = z.infer`, `fieldErrors(error: z.ZodError)`
mapping `{ field: issue.path.join("."), message: issue.message }`, `parseCheckout(input)`
returning `{ ok: true, value } | { ok: false, errors }`. Test: `{ name: "Ada", quantity: "3",
email: "ada@example.com", coupon: "FREE" }` parses to the same without `coupon` and with
`quantity: 3` (extra key stripped); `quantity: ""` gives exactly one error field `quantity`
(`""` coerces to 0, so the message is `Too small: expected number to be >0`, not a
"required" message; say so in the answer); `{ name: "", quantity: "1.5", email: "nope" }`
gives fields `["name", "quantity", "email"]` (messages `Too small: expected string to
have >=1 characters`, an integer message for 1.5, `Invalid email address`); `"text"` is
`ok: false`; `Equal<Checkout, { name: string; quantity: number; email: string; note?: string
| undefined }>` is true. Without exactOptionalPropertyTypes in the examples config the
`note?: string | undefined` form is what `Equal` accepts (as 1.12.10 case 2).

Solution 5 (ex-isolated/index.mts with a tsconfig like the starter's, `tsc -p` exit 0,
emits build/ex-isolated/index.d.mts): `export interface Line { sku: string; quantity:
number }`; `lineSchema: z.ZodType<Line> = z.object({ sku: z.string(), quantity: z.int() })`;
`subtotal(quantity: number, unitMinor: number): number`; `label(...): string`;
`statuses: string[]`; `shout = (text: string): string => text.toUpperCase()`. Emitted file:
`import * as z from "zod";`, `export interface Line`, `export declare const lineSchema:
z.ZodType<Line>;`, the two `export declare function` lines with the written types,
`export declare const statuses: string[];`, `export declare const shout: (text: string) =>
string;`. Alternative accepted fix for `statuses`: `as const` (`readonly ["draft", ...]`).
The starter emits nothing while it has errors (checked: no build/ex-isolated). Delete
build/ex-isolated after the run (build/ is git-ignored).

Solution 6 (ex-parse-dont-validate/order.mts + order.test.mts, tsc 0, 3/3 pass; the test
against the starter: TS2305 twice (`parseOrder`, `shipInput` not exported), TS2578 unused
`@ts-expect-error`, and at run time `SyntaxError: The requested module './order.mts' does
not provide an export named 'parseOrder'`): the starter's schema, `Order`, `Result`,
`ValidationError` (a class with `readonly issues: string[]`, explicit field assignment)
kept; `parseOrder(input: unknown): Result<Order, ValidationError>` using `safeParse` and
issues mapped to `` `${i.path.join(".")}: ${i.message}` ``; `ship(order: Order)`;
`shipInput(input)` returning `ship(parsed.value)` or `rejected: ${parsed.error.message}`;
no `as Order` anywhere (`grep " as Order"` finds nothing). Tests: good order parses to
`{ ok: true, value }` and `shipInput` gives `shipped A-1 x2`; `{ id: "A-1", quantity: "2"
}` is `ok: false` with issues `["quantity: Invalid input: expected number, received
string"]` and `instanceof ValidationError`; `shipInput(null)` matches `/^rejected: /`;
type tests: `ship(raw)` with `raw: unknown` is `@ts-expect-error`,
`Equal<ReturnType<typeof parseOrder>, Result<Order, ValidationError>>` true, inside
`if (parsed.ok)` `Equal<typeof parsed.value, Order>` true and `ship(parsed.value)`
compiles, reading `parsed.value` before the check is `@ts-expect-error`. Importing the types
without `type` (`import { Order, Result }`) gives TS1484 twice (`'Order' is a type and must
be imported using a type-only import when 'verbatimModuleSyntax' is enabled.`) and a Node.js
`SyntaxError: The requested module './order.mts' does not provide an export named 'Order'`.

Not verified: the validation message texts come from Zod 4.6.7 as run; no zod.dev page was
re-read for them in this section.

### Notes by the 1.12.12 writer

Interview follow-up notes (1.12.12), for the 1.12.15 writer. Each claim was run twice on
2026-12-10 (TypeScript 6.0.3, Node.js 26.14.0, Zod 4.6.7, identical output). Answer each
follow-up in 2-3 sentences, re-run the named command and quote only its output. Three
folders and two files were added to back claims; the other claims use existing files.
1. Is `noUncheckedIndexedAccess` part of `strict`? No. Backing (new):
   `npx tsc -p examples/1.12/configs/strict-index` (`"strict": true`, `const first:
   string = skus[0]`) prints nothing, and `npx tsc -p examples/1.12/configs/strict-index
   --noUncheckedIndexedAccess` gives `index.mts(4,7): error TS2322: Type 'string |
   undefined' is not assignable to type 'string'.`
2. Why is `labels.draft` not optional? `labels` is a `Record<Status, string>` and
   `draft` is a listed key, so nothing can be missing. Backing: `node examples/1.12/
   tools/reveal.mts examples/1.12/unchecked-index.mts` line 17 `labels.draft: string`
   (lines 15 and 16 show `string | undefined` for `skus[0]` and `prices["MUG"]`).
3. What does `tsc` add to `./helper`? Under `bundler` it adds `.ts`; Node.js adds
   nothing. Backing: `npx tsc -p examples/1.12/configs/bundler --traceResolution | grep
   "Module name './helper'" | sed "s|$PWD/||g"` prints `Module name './helper' was
   successfully resolved to 'examples/1.12/configs/bundler/helper.ts'.`; `node
   examples/1.12/configs/bundler/noext.ts` gives ERR_MODULE_NOT_FOUND.
4. Does Node.js apply tsconfig `paths`? No (this is the only tsconfig option probed).
   Backing: `npx tsc -p examples/1.12/configs/paths` is clean, `node examples/1.12/
   configs/paths/alias.mts` gives `Error [ERR_MODULE_NOT_FOUND]: Cannot find package
   '@lib/hello.mts'`, and `node examples/1.12/configs/paths/subpath.mts` prints `hello`
   (package.json `imports` works in both).
5. Does `target` polyfill `String.at`? No: it rewrites syntax only. Backing (new):
   `npx tsc --ignoreConfig --target es2017 --lib es2022 --module esnext --outDir
   build/api examples/1.12/api-sample.mts` then `grep return build/api/api-sample.mjs`
   prints `    return text.at(-1);` (the call is kept; es2017 has no `at`, so it fails at
   run time on an old runtime). Delete build/api afterwards (git-ignored). Not run on
   an old runtime; the claim is only that the call is emitted unchanged.
6. What does `types` default to? `[]` in TypeScript 6.0 (release notes), proved by
   effect. Backing (new): `npx tsc -p examples/1.12/configs/types-default` (no `types`
   line, uses `process`) gives `use.mts(3,13): error TS2591: Cannot find name
   'process'. ...`; adding `--types node` removes it; `node examples/1.12/configs/
   types-default/use.mts` prints `true`.
7. Does augmentation emit run-time code? No. Backing: `node examples/1.12/augment.mts
   2>&1 | grep -E "^(hi|TypeError)"` prints `hi` and `TypeError: [1,2].last is not a
   function` (the `declare module` and `declare global` blocks are erased).
8. Which annotation fixes an exported schema? An interface plus `z.ZodType<Line>`.
   Backing: `npx tsc -p examples/1.12/broken/isolated-declarations/tsconfig.good.json
   && echo clean` prints `clean`; the default config prints TS9010, TS9007, TS9017.
9. Why must `asserts` use `function`? The compiler needs a written type for every name
   in the call target; an unannotated `const` arrow gives TS2775, the assertion is
   ignored, and TS18046 follows. Backing: `npx tsc -p examples/1.12/broken | grep
   'assert-arrow.mts(.*TS'`. Syntax-error cases: none used.
10. Is `z.infer` the input type? No, it is the output type (alias of `z.output`).
    Backing (new): `node examples/1.12/zod-infer-output.mts` prints `true false 4`
    (`Equal<z.infer, z.output>` true, `Equal<z.infer, z.input>` false, `parse("1200")`
    is `4`); type-checked by `npm run typecheck:examples`. Also examples/1.12/
    zod-types.mts: `z.input` is `number | undefined`, `z.output` is `string`.

Answer facts re-run for 1.12.12 (all identical twice): strict-family 8 errors;
unchecked-index reveal; broken/unchecked TS2322; exact-optional TS2375 + TS2412;
nodenext TS2835 x2; bundler clean and ERR_MODULE_NOT_FOUND; enum TS1294 and
ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX; target es2017 `??` rewrite; lib-missing TS2550 +
TS2584; rates-typo TS2345 then `undefined`; wrong-declaration clean then TypeError;
no-types-node TS2591; no-declaration TS7016; isolated-declarations TS9010/9007/9017;
lying-guard `NaN NaN`; supplier-row-schema output; zod-what-ifs. Section: 823 prose words
(ceiling 990).

### Notes by the 1.12.13 writer

Quiz answer notes (1.12.13), for the 1.12.15 writer. 9 questions; 118 prose words
(ceiling 130). Every command below was run twice from the repository root with Node.js
26.14.0, TypeScript 6.0.3, Zod 4.6.7, with identical output (a diff of two full runs).
Saved files: examples/1.12/quiz/q1-guard.mts, q4-schema-types.mts and
quiz/broken/q7-nodenext/ (tsconfig.json, q7.mts, price.mts, stock.json; the folder is
under `*/quiz/broken/**`, already excluded). Plan deviations: q1 is a new guard over
`cents` (the plan's `lying-guard` shape already is a section example); q5 (enum) was
replaced by "what does node do about a type error", because Guided 1 appends an enum;
q7 uses a JSON import and `./price.js` (TS2835 is the Guided 2 follow-up). Paste output
with `fold -s -w 90` (it leaves a trailing space on wrapped lines).

1. `node examples/1.12/quiz/q1-guard.mts` prints `2501 string` then `undefined`. The
   guard checks only that a `cents` key exists; the compiler trusts the predicate, so
   `cents` is `number` and `currency` is `string`. `+ 1` concatenates ("250" + 1).
   Lesson: a guard must check every field it promises (cf. examples/1.12/lying-guard.mts
   prints `NaN NaN` then `24 121`).
2. `strict` checks code against declared types; `JSON.parse` returns `any` and
   `input.json()` data never passes through the checker, so types are promises, not
   facts. Backing: q1-guard.mts (typechecks cleanly under `npm run typecheck:examples`,
   yet misbehaves) and lying-guard.mts. Fix: guard or schema at the boundary.
3. `noUncheckedIndexedAccess`; not in `strict` (strict-family folder has it as a
   separate flag; acme-orders/tsconfig.json sets it explicitly). Backing:
   `node examples/1.12/unchecked-index.mts` prints `no price Draft`; and
   `npx tsc -p examples/1.12/broken | grep unchecked.mts` prints
   `examples/1.12/broken/unchecked.mts(4,7): error TS2322: Type 'string | undefined' is
   not assignable to type 'string'.`
4. `node examples/1.12/tools/reveal.mts examples/1.12/quiz/q4-schema-types.mts`:
   ```text
   line 12: z.input<typeof item> = { sku: string; note?: string | undefined; quantity?: number | undefined; }
   line 13: z.infer<typeof item> = { quantity: number; sku: string & $brand<"Sku">; note?: string | undefined; }
   line 14: z.input<typeof item>["quantity"] = number | undefined
   line 15: z.infer<typeof item>["sku"] = string & $brand<"Sku">
   ```
   (Lines are longer than 90 characters: split them in the answer key.) Points: a
   default makes the key optional on input and required on output; `.optional()` stays
   optional; `z.infer` is the output type; a brand adds a phantom `$brand<"Sku">` tag,
   input stays plain `string`. Brand rejection of a plain string: examples/1.12/broken/
   zod-brand.mts.
5. Nothing: type stripping removes the annotations and runs; Node.js checks no types and
   ignores tsconfig.json. Backing: `node examples/1.12/broken/unchecked.mts` prints `MUG`
   while `tsc -p examples/1.12/broken` reports TS2322 for the same file (see 3).
6. `paths` is a `tsc` setting that Node.js never reads. Backing:
   `npx tsc -p examples/1.12/configs/paths && echo ok` prints `ok`;
   `node examples/1.12/configs/paths/alias.mts 2>&1 | grep '^Error' | sed "s|$PWD/||g"`
   prints `Error [ERR_MODULE_NOT_FOUND]: Cannot find package '@lib/hello.mts' imported
   from examples/1.12/configs/paths/alias.mts`; `node examples/1.12/configs/paths/
   subpath.mts` prints `hello` (package.json `imports` works in both).
7. Lines 2 and 5 of q7.mts (line 1 is the title comment). Output:
   ```text
   $ npx tsc -p examples/1.12/quiz/broken/q7-nodenext | fold -s -w 90
   examples/1.12/quiz/broken/q7-nodenext/q7.mts(2,19): error TS1543: Importing a JSON file
   into an ECMAScript module requires a 'type: "json"' import attribute when 'module' is set
   to 'NodeNext'.
   examples/1.12/quiz/broken/q7-nodenext/q7.mts(5,32): error TS2307: Cannot find module
   './price.js' or its corresponding type declarations.
   ```
   Line 3 is fine (it carries `with { type: "json" }`), line 4 is fine (`.mjs` names the compiled `price.mts`), line
   5 fails because `price.mts` compiles to `.mjs`, so `.js` finds nothing. JSON imports
   are Section 1.8 material (TS1543 first appears in the book here; cite 1.8.4).
8. `rates.d.mts` is the type card tsc reads for `rates.mjs`; Node.js runs only the
   `.mjs` and never reads the card; the card can lie (wrong-declaration). Without it:
   TS7016. Backing: `npx tsc -p examples/1.12/broken/no-declaration | sed "s|$PWD/||g"`
   prints `use.mts(2,25): error TS7016: Could not find a declaration file for module
   './rates.mjs'. 'examples/1.12/broken/no-declaration/rates.mjs' implicitly has an 'any'
   type.`; `node examples/1.12/legacy/use-rates.mts` prints `FR 2000`. `declaration`
   writes a `.d.mts` per `.mts`: `npx tsc -p examples/1.12/configs/emit/lib` then
   `cat examples/1.12/configs/emit/lib/dist/index.d.mts` prints four lines
   (`import type { Box } from "./helper.mts";`, `export { double } from
   "./helper.mts";`, `export declare function box<T>(value: T): Box<T>;`,
   `export declare const label = "x";`).
9. Type errors inside `.d.ts`/`.d.mts` files (yours and node_modules), not your `.mts`
   code. Backing: `npx tsc -p examples/1.12/configs/skip-lib-check` prints
   `types.d.mts(3,28): error TS2304: Cannot find name 'Missing'.`; with `--skipLibCheck`
   it prints `no errors`. The risk: a wrong declaration goes unnoticed.

### Notes by the 1.12.15 writer

- 1.12.15 (2026-12-10): 766 prose words (ceiling 770); chapter total 6,084. Solutions
  created under examples/1.12/solutions/ from the 1.12.11 notes; all tests run with
  `--test-timeout=5000`; red checks done (see progress.md row). Answer text is generated
  from real runs by a throwaway script (not kept). Disagreement with the plan notes:
  none; the Challenge 2 red result gives TS2305 x2 and one TS2578. No terms added.
