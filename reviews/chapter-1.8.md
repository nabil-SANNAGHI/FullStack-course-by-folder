# Review — Chapter 1.8 Modules: ESM, CommonJS & Bundling

Reviewed 2026-12-03 (Node.js 26.14.0, TypeScript 6.0.3, Vite 8.3.8, Rolldown 1.2.19)
against course/brief.md, course/style-guide.md, course/plans/chapter-1.8.md and
course/plans/part-01.md, applying .claude/skills/review-section/SKILL.md to all 14
sections. Review only: no book, example or acme-orders file was changed; nothing
committed. Temporary probe folders (examples/1.8/zz-review-probe/, a scratch madge
install) were deleted.

Verdict: ready after fixes. No finding changes a run, an output or a test count.

## Chapter-level checks

- check-book: 255 files, no problems. check-refs: 1,720 references, 0 broken (159
  forward). typecheck:examples: ok (both configs). But check-book does not measure
  prose line length at all (only code lines), so it missed finding 1.
- Prose words (`node scripts/word-count.mjs --sections`): 6,431, within 5,500-7,000.
  Every section at or under its ceiling: 1.8.1 390/400, 1.8.2 489/500, 1.8.3 528/540,
  1.8.4 433/460, 1.8.5 539/560, 1.8.6 509/520, 1.8.7 508/520, 1.8.8 511/540, 1.8.9
  294/320, 1.8.10 230/240, 1.8.11 934/1,000, 1.8.12 134/140, 1.8.13 188/200, 1.8.14
  744 (floor 700, ceiling 770). Pass.
- Anatomy: all ten items present and in order (1.8.1 = items 1-2 with the chapter
  heading and `::: version` box; 1.8.2-1.8.7 core; 1.8.8 lab; 1.8.9 clinic; 1.8.10
  exercises; 1.8.11 interview; 1.8.12 quiz; 1.8.13 summary/cheat sheet/further reading;
  1.8.14 Answer Key). Each core section has motivation, an intuition picture (shop
  window, flat-pack furniture, restaurant, plug adapters, reception desk, packing for a
  trip), bold definitions, smallest and realistic examples with real output, and the
  four `###` subsections; every step 7 has broken code, real output, symptom, diagnosis
  and fix. Pass.
- Interview: 10 `::: interview` callouts (8-12), each with a model answer citing saved
  files and one follow-up; 10 follow-up notes in 1.8.14. Pass, except finding 3.
- Quiz: 9 questions (8-10; 3 code questions from examples/1.8/quiz/), no answers in
  1.8.12; all 9 answered in 1.8.14, each citing a saved file (q1-order/,
  quiz/extension-search/, cjs/require-settings.cts and import-settings.cts, q4-live,
  quiz/type-module/, split/ and variable-import/, q7-dynamic, shaking-false/,
  acme-orders/src/index.test.mts). Pass.
- Exercises: 6 (2 per tier). The four fix/extend exercises name existing starters in
  examples/1.8/exercises/ (ex-esm-config.mts, ex-lazy-invoice/, ex-cycle/, ex-shake/);
  each runs and shows the bug described (`failed: ReferenceError: __dirname is not
  defined`; `before any invoice: [ 'invoice module loaded' ]`; `startup failed:
  ReferenceError: Cannot access 'DEFAULT_COUNTRY' ...`; the starter bundle keeps all
  seven functions, `grep -o "function [a-zA-Z]*"`). The two independent exercises are
  "write" tasks (no starter needed). Every exercise has a full solution in
  examples/1.8/solutions/ with a verbatim `// excerpt:` and real demo/test output in
  1.8.14; all solution tests pass (1 + 2 + 3 + 2 + 3 + 1). Pass.
- Lists/tables: 1.8.1 26% (11 of 43 lines; finding 6), 1.8.2 22% (the allowed forms
  table), 1.8.5 10% and 1.8.6 14% (the allowed tables), 1.8.13 46% (further-reading
  links, exempt), all others 0%. Tables are comparisons only. Prose lines over 90
  characters: 1.8.4:147 (finding 1) and 1.8.13's link lines (exempt).
- Lab: matches plan 1.8.8 and part-01.md row 1.8. `git diff --stat bfdb3c0 HEAD` over
  acme-orders/, GUIDE.md, package.json and examples/tsconfig.json shows exactly
  src/index.mts (+ test), src/orders/export-csv.mts (+ test), src/cjs-consumer.cts,
  vite.core.config.mts, package.json (`exports`, `imports`, `build:core`), tsconfig.json
  `include` (+ `src/**/*.cts`, `vite.core.config.mts`), the 8 `../lib/` -> `#lib/`
  lines in import-orders/order/pricing, one README line, one GUIDE.md line, and
  examples/tsconfig.json `include` (+ `1.8/**/*.cts`, `1.8/**/*.ts`); no web/ change.
  `npm test` 184 pass / 0 fail (178 + 6); `npm run typecheck` exit 0; `npm run
  build:web` exit 0; `npm run build:core` builds dist/core/{index,export-csv}.js(.map)
  with the pasted sizes. Refinements are logged in decisions.md (1.8.8 choices). Pass,
  except findings 7 and 9.
- Term ownership (part-01.md): GC/memory only as the allowed line "a loaded module
  stays in memory for the life of the process (Chapter 1.9)" (1.8.3:331); `any`
  forward-referenced to Chapter 1.10 (1.8.4:56); no narrowing or discriminated-union
  vocabulary; no generics; declaration files, `types` condition, tsconfig options and
  the `.mjs` hint all point to Chapter 1.12 (1.8.5:86, 1.8.6:137, :278, 1.8.8:261,
  :290, :375), except `paths` (finding 4); no schema/Zod; code splitting and `lazy`
  point to Section 2.7.6 (1.8.4:239, 1.8.7:10-11); Vite to Section 2.1.7; tsx to
  Section 2.1.2 (1.8.5:358; the 1.8.1 version box names it first, acceptable for a
  version list). Grep of examples/1.8 and the lab files: no `as` other than `as const`,
  import/export renaming and the `"module.exports"` export name; no `!`, `satisfies`,
  `keyof`, enums, `declare`, `@ts-`, declared generics, `export =` outside broken/.
  Pass.
- Glossary: rows "bundle" and "chunk" now say "Defined in section" 1.8.7, keep every
  claim of the 2.7.6 rows and add "Moved from 2.7.6"; `async`/`await` and "explicit
  resource management" rows now cite Section 1.8.3; no "Chapter 1.8" left in the
  glossary. `git diff 74d3385 HEAD -- book/02-react` is empty: Part 02 text unchanged.
  Pass (nit in finding 10).
- Inline explanations: the plan's table was checked item by item; glossed at or before
  first use (module system, bundler, minified, module, ESM, specifier, live binding,
  namespace object, `import.meta`, entry module, module graph, module map, top-level
  `await`, `$PWD`/`sed`, `import()`, lazy loading, host, import attributes, JSON module,
  CommonJS, module wrapper, `"type"`, syntax detection, interop, `Math.hypot`, dual
  package hazard, `createRequire`, specifier kinds, bare specifier, `node_modules`,
  `exports`/`imports`, subpath pattern, self-reference, conditional exports,
  typo-squatting, package maps, bundler/bundle/chunk, `defineConfig`, `npx`, `grep
  -n`/`-c`/`-o`, content hash, tree shaking, `sideEffects`, source map,
  `--enable-source-maps`, flags overriding config, lowering, `process.argv`, `ls`, dead
  code, `'hidden'`, CSV, public API, `--test-timeout`, `execFileSync`,
  `process.execPath`, `include`, `outDir`, `rolldownOptions`, `--config`, `node -e`,
  `git check-ignore -v`, `NAME=value command`, `NODE_OPTIONS`, `require.resolve`,
  `--trace-require-module`, `--experimental-print-required-tla`; polyfill is glossed
  in Section 1.4.7). Exceptions: findings 4 and 11.
- Version facts re-checked 2026-12-03: tc39/proposals finished-proposals.md (`import()`
  2020, `import.meta` 2020, top-level `await` 2022, Import Attributes 2025, JSON
  Modules 2025); nodejs.org/api modules.md "Loading ECMAScript modules using
  `require()`" (unflagged v23.0.0/v22.12.0/v20.19.0, no warning v23.5.0, "no longer
  experimental" v25.4.0, `'module.exports'` interop v23.0.0/v22.12.0); esm.md (import
  attributes and JSON modules no longer experimental v23.1.0/v22.12.0, import
  assertions dropped v22.0.0, `import.meta.dirname`/`filename` stable v24.0.0,
  `import.meta.resolve` Stability 1.2); packages.md (syntax detection default v22.7.0,
  Stability 1.2; `#/` imports v25.4.0/v24.14.0); cli.md (`--experimental-package-map`
  added v26.4.0, Experimental; `--trace-require-module=mode` with `all`);
  typescript.md ("Type stripping in dependencies"; `paths` not transformed);
  vite.dev/config/build-options (default target `'baseline-widely-available'` =
  chrome111, edge111, firefox114, safari16.4, ios16.4; lib `es` keeps whitespace;
  `sourcemap` `'hidden'`); vite.dev/guide/build (library mode "browser-oriented",
  tsdown or Rolldown for non-browser libraries); TypeScript 6.0.3 diagnostic 2823
  ("... esnext, node18, node20, nodenext or preserve"). All six boxes (1.8.1, 1.8.2,
  1.8.4, 1.8.5, 1.8.6, 1.8.7) hold; wording and layout: finding 1; one version fact
  outside a box: finding 8.
- Further reading: all thirteen URLs return 200. Pass.
- Forward references kept: every "Chapter 1.8" citation outside the chapter (16,
  including wrapped ones; no "Section 1.8.x" exists outside it) is picked up:
  1.1.1:18 module, 1.1.3:16 import binding, 1.1.4:14 and :110 module scope and
  `import`/`export` (all 1.8.2); 1.1.8:32 and 1.1.11:99 "runs once" (1.8.3:57-61,
  once per module map), 1.6.4:16 top-level `await` and 1.7.7:15 top-level `await
  using` (1.8.3 startup.mts); 2.1.1:52 ES modules (1.8.2, bare `"react"` in 1.8.6);
  2.1.7:13 `vite build` bundles (1.8.7, partly: finding 5); 2.7.1:51 dynamic `import()`
  (1.8.4); 2.7.6:13 and :15 bundle, chunk, `import()` target (1.8.7, 1.8.4);
  2.11.1:50, 2.11.6:284, 2.11.14:547 static graph loads first (1.8.3:4-14, `--import`).
- Tools named: madge exists (`npm view madge`: 8.0.0, "Create graphs from module
  dependencies.", last publish 2024-08-05) but does not find this chapter's cycle
  (finding 2). Vite 8.3.8 prints no cycle warning for examples/1.8/cycle/ (probe).

## Outputs re-run

All 127 `$ ` commands re-run in book order by script (lab commands from acme-orders/,
the rest from the root): 127 match after removing the trailing spaces `fold` leaves
(the plan's capture rule) and the `built in` time of `npm run build:core`. tla/main.mts
and cjs/import-settings.cts ran ten times each under four busy CPU loops: identical.
Every `// file:` block (133 blocks with headers) is byte-identical to its file and
every `// excerpt:` is a verbatim substring, except the first package.json excerpt in
1.8.8 (finding 9). Outputs are machine-independent: absolute paths are removed with
`sed "s|$PWD/||g"`, and Vite's sizes and hashes are stable (decisions.md 1.8.7).

## Findings

Meaning-preserving fixes:

1. 1.8.4:146-150 (version box): line 147 is 123 characters, and "Node.js 22.0.0
   removed ... in 22.0.0" says the version twice. Re-wrap at 90 as: "Import attributes
   and JSON modules are ECMAScript 2025. They are no longer experimental since Node.js
   23.1.0 (also 22.12.0); Node.js 22.0.0 removed the older `assert { type: "json" }`
   syntax (import assertions). TypeScript supports `with` since 5.3, ..." (-2 words).
2. 1.8.3:278 "The npm package madge finds cycles." and 1.8.11:56-57 "; the npm package
   madge lists cycles". Probe: madge 8.0.0 with typescript 6.0.3 on a copy of
   examples/1.8/cycle/ printed "No circular dependency found!" (with and without
   `--extensions mts`); the same files renamed to `.mjs` gave "Found 1 circular
   dependency! 1) orders.mjs > pricing.mjs". So the claim is false for this book's
   `.mts` files. Delete both (1.8.3 528 -> 522; Q5 79 -> 73 words, inside the plan's
   72-78). Q5 keeps "The stack trace names the reading module".
3. 1.8.8:316 "`allocate` (never exported) was tree-shaken": `allocate` is exported by
   src/domain/money.mts:100; it is not re-exported by src/index.mts. Change to
   "`allocate` (not in the public API)" (+1).
4. 1.8.6:173 "`imports` replaces tsconfig `paths`, which type stripping never
   rewrites": `paths` is a tsconfig option owned by Chapter 1.12 and not glossed. Change
   to "... replaces tsconfig `paths` (TypeScript's own aliases, Chapter 1.12), which
   type stripping never rewrites" (+5; 509 -> 514/520).
5. 1.8.7:108-109, plan consistency item for Section 2.1.7: "names web/dist/'s hashed
   files from Section 2.1.7 as a browser build of the same idea (the name changes when
   the content does)". The text says only "the same input and Vite version give the
   same name, so browsers may cache it forever". Change to "... give the same name and
   new content a new one, so browsers may cache it forever (web/dist/, Section
   2.1.7)" (+9; 508 -> 517/520, or 513 if finding 12 is not applied).
6. 1.8.1:41-42: the objectives list is 11 of 43 lines (26%, over 25%). Write the
   second objective on one line: "- predict module evaluation order, use top-level
   `await` and break circular dependencies (1.8.3);" (89 characters; 10 of 42 lines,
   24%; -3 words).
7. Wrong cross-references: 1.8.2:167 and 1.8.6:65 cite Section 1.4.8 (the lab) for
   half-even rounding; it is defined in Section 1.4.5 (glossary "rounding policy").
   1.8.3:125 cites Section 1.7.8 for `AsyncDisposable`; it is introduced in Section
   1.7.7:15. Fix the three numbers (code comments; outputs unchanged).
8. 1.8.6:285-286 "Package maps (Node.js 26.4.0, Experimental)" is a version fact
   outside the `::: version` box. Move "Package maps (`--experimental-package-map`) are
   Experimental since Node.js 26.4.0." into the box at 1.8.6:175-178 and keep "Package
   maps steer bare specifiers from one JSON file" in the trade-offs (word count about
   unchanged).
9. 1.8.8:17-25 (`// excerpt: acme-orders/package.json`): the excerpt lost the file's
   two-space indentation, so it is not a verbatim substring (every other excerpt is).
   Indent the eight lines by two spaces, as in the file.
10. Small accuracy and consistency fixes:
    - 1.8.5:61 (table): the row for `.js`/`.ts` with no `"type"` gives only the ESM
      case. Change "ES module if it has ESM syntax (syntax detection)" to "ES module if
      it has ESM syntax (syntax detection), else CommonJS" (+2).
    - 1.8.5:18 code comment "(1.4.5)" -> "(Section 1.4.5)", the book's reference form.
    - course/glossary.md row "bundle": "Moved from 2.7.6 (bundling: Section 1.8.7)"
      cites the row's own section; write "Moved from 2.7.6." as the chunk row does.
11. Glosses at first use (nits): 1.8.8:65 "RFC 4180" -> "RFC 4180 (the CSV
    standard)"; 1.8.13:54 cheat sheet `path.basename` -> add "// basename: the last
    path segment" (code words); 1.8.7:255 "For `node22` and the default target" ->
    "For `node22` and the default target (`baseline-widely-available`)" (+1), so the
    flag value at :249 is named as the default.
12. Nits (the author may decline):
    - 1.8.7:109 "Gzip size is roughly what a browser downloads" -> "Gzip size, the
      compressed size, is roughly ..." (+3).
    - `catch (error)` (dynamic-missing.mts, money-kit/deep-import.mts, hash-outside.mts,
      variable-import/main.mts, sourcemap/main.mts) versus `catch (error: unknown)`
      elsewhere in the chapter; pick one form.
    - 1.8.2:363 "refactoring internals breaks none" overstates; "breaks fewer tests".
    - The plan forbids hand-written `.js` sources; examples/1.8/quiz/extension-search/
      vat.js is logged in decisions.md (1.8.12) but quiz/type-module/where.js is not.
      Add it to that log entry.

Needs author decision: none left (A and B resolved below).

## Resolved

Decided 2026-12-03 by the orchestrator (delegated by the author; course/decisions.md
2026-12-03 "Chapter 1.8 review"). A: `::: version` callout in Section 1.8.7 backed by
examples/1.8/top-level-using/ (node26 only; 1.8.7 ceiling raised from 520 to 560). B: one
sentence in 1.8.7's testing paragraph backed by examples/1.8/cycle-bundled/.

A. Vite 8.3.8 drops top-level `using`/`await using` disposal (decisions.md, 1.8.7
   choices). Reproduced: examples/1.8/startup.mts bundled with library mode and
   `--target node26` (also node24, esnext) prints only `module body runs`; the source
   prints `released at module end`. With an initializer that has a side effect, the
   bundle contains `var lease = openLease();` (the `await using` became `var`; no
   disposal); with startup.mts's side-effect-free `openLease` the declaration vanishes
   entirely. A non-entry module's top-level `await using` behaves the same (`lib body`,
   no `lib released`). The same happens for a plain `.mjs` entry. `node22` and the
   default target lower it with `usingCtx` and release it. Rolldown 1.2.19 called
   directly (`rolldown({ input })`) keeps `await using`, so the loss is in Vite's
   pipeline. The lab is not affected (its only `await using` is inside
   `importFromSupplier`; the bundle keeps and disposes it, decisions.md 1.8.8).
   Recommendation: the warning belongs in Section 1.8.7, not 1.8.3. 1.8.3 teaches
   Node.js semantics and runs startup.mts correctly; bundlers, targets and lowering are
   1.8.7's, and lowering/main.mts already keeps `await using` inside a function for this
   reason without saying so. Add a short `::: version` callout after the lowering
   what-if, backed by a saved example (for example examples/1.8/top-level-using/ with
   startup.mts's body and a `node26` config; pasted output `module body runs` only):
   "Vite 8.3.8 drops a module-top-level `using` or `await using` when the target keeps
   the syntax: the resource is never released. Keep them inside functions, as
   lowering/ does." About 30 words: 1.8.7 has 12 words of slack (fewer after finding 5),
   so trim elsewhere or raise the ceiling by decision. Optionally a four-word clause at
   1.8.3:134's comment ("bundled: Section 1.8.7"). Re-check on any Vite upgrade.
B. Bundling hides this chapter's cycle bug. A copy of examples/1.8/cycle/ built with
   Vite 8.3.8 (node26, lib mode) runs and prints `order total 42.50 EUR`, while `node
   cycle/main.mts` throws the TDZ `ReferenceError`; Vite printed no warning. Decide
   whether 1.8.3's or 1.8.7's trade-offs say "a bundle can reorder or inline modules, so
   test the unbundled entry too" (it supports 1.8.7's "unit-test the source").

All findings 1-12 above were applied on 2026-12-03 (see course/decisions.md).

## Part 02 and Part 01 reference fixes for the Part 01 review

Not changed now (plan section 1); turn "Chapter 1.8" into section references:

- 2.1.1:52 "ES modules from Chapter 1.8" -> "Sections 1.8.2 and 1.8.6".
- 2.1.7:13 "(see Chapter 1.8)" -> "(see Section 1.8.7)".
- 2.7.1:51 "dynamic `import()` (Chapter 1.8)" -> "(Section 1.8.4)".
- 2.7.6:13 "(bundling: Chapter 1.8)" -> "(bundling: Section 1.8.7)", and since the
  glossary now defines bundle and chunk in 1.8.7, the bold **bundle**/**chunks** there
  become refreshers: add "(see Section 1.8.7)" after the definitions (or un-bold, per
  the style guide's bold-at-definition rule; decision 2026-12-01 "side effect"
  precedent).
- 2.7.6:15 "`import()` target (Chapter 1.8)" -> "(Section 1.8.4)".
- 2.11.1:50 "Chapter 1.8 (ES module loading)" -> "Section 1.8.3"; 2.11.6:284 and
  2.11.14:547 "(Chapter 1.8)" -> "(Section 1.8.3)".
- Part 01: 1.1.1:18, 1.1.3:16, 1.1.4:14 and :110 -> Section 1.8.2; 1.1.8:32, 1.1.11:99,
  1.6.4:16, 1.7.7:15 -> Section 1.8.3.
