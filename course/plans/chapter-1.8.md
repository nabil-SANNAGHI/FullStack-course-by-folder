# Chapter 1.8 Plan — Modules: ESM, CommonJS & Bundling

Status: approved (automatic, 2026-12-03)

Written 2026-12-03. Binding for sections 1.8.1-1.8.14. Follows course/plans/part-01.md
(approved, binding: term ownership section 3, allowed-before-taught section 4, example
conventions section 5, lab arc section 6 row 1.8 and its constraint on the build
config, word budget section 7, versions section 8) and course/decisions.md (default
anatomy mapping, 2026-11-17; "Reproducible error output", 2026-11-18; "Examples must
not import acme-orders code" and "Planning rules from the Chapter 2.2 review",
2026-11-19; "Section budgets are ceilings from Chapter 2.4", 2026-11-19; the Part 02
review's ownership moves, 2026-11-26 (bundle and chunk to 1.8); Part 01 plan approved,
2026-12-01; the Chapter 1.2 timing decision, 2026-12-01; "Section 1.3.14 answer key",
2026-12-02; the Chapter 1.4, 1.5, 1.6 and 1.7 review resolutions, 2026-12-02 and
2026-12-03, including the check-book rule on prose lines starting "1. ", the 20 ms
timing rule, GUIDE.md section 3 "Shell notation used in the book" and "every pasted
output is reproducible from the finished tree"). Shape follows
course/plans/chapter-1.7.md. No deviation from the Part plan; clarifications are
listed in section 3.

## 1. Sections

Files live in book/01-javascript-typescript/. Examples live in examples/1.8/, are run
from the repository root, and are type-checked by examples/tsconfig.json through
`npm run typecheck:examples`. Example tests are `examples/1.8/**/*.test.mts` and run
with `node --test <file>`. Files under examples/ never import from acme-orders/ and
never import from another chapter's folder (copy a helper instead). A test file never
imports a module that prints demo output: demo runs live in separate files (decision
2026-12-02, 1.3.14), so `node --test` output shows only test lines. Many demos in this
chapter are small folders of modules (a module graph); each folder has a `main.mts`
the reader runs.

### Toolchain rules (binding)

- File kinds. ES modules are `.mts` (always ESM, like `.mjs`; nodejs.org/api/
  typescript.html "Determining module system"). CommonJS examples are `.cts` (always
  CommonJS, like `.cjs`), run with `node file.cts` (type stripping). Only the
  `"type"`-field demo (1.8.5) uses `.ts` files, inside two folders that each have a
  package.json with `"type"`, because `.ts` follows the nearest `"type"` exactly like
  `.js` (probe: one `where.ts` printed `CommonJS` in a `"type": "commonjs"` folder and
  `ES module` in a `"type": "module"` folder). No plain `.js`/`.cjs`/`.mjs` source files
  are written by hand; `.js` files appear only as build output in `dist/` folders
  (gitignored by the root `.gitignore` line `dist/`, probe `git check-ignore -v`).
- examples/tsconfig.json covers only `**/*.mts` today. The 1.8.5 writer changes its
  `include` to `["**/*.mts", "1.8/**/*.cts", "1.8/**/*.ts"]` (probed 2026-12-03 with
  the same patterns on a probe folder: typecheck:examples passes and every
  examples/1.*/broken/ tsc output is byte-identical). scripts/typecheck-examples.mjs is
  unchanged (its glob only decides whether to skip a config).
- TypeScript and CommonJS (probes, binding for every writer):
  - In a `.cts` file, ESM `import`/`export` is TS1286 ("ECMAScript imports and exports
    cannot be written in a CommonJS file under 'verbatimModuleSyntax'"); TypeScript's
    own CommonJS syntax `import x = require("...")` and `export = value` is TS1294
    ("This syntax is not allowed when 'erasableSyntaxOnly' is enabled"), and Node.js
    rejects `export =` with `SyntaxError [ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX]: TypeScript
    export assignment is not supported in strip-only mode`. So `.cts` files use plain
    `require(...)`, `module.exports = ...` and `exports.name = ...`, and `import type`
    (allowed, erased).
  - `require(...)` returns `any` in TypeScript (the `require` that @types/node
    declares). Annotate the result `unknown` and check it with `typeof`, `in` and
    `===` (part-01.md section 4). `typeof x.f === "function"` narrows to `Function`:
    calling it is allowed, `new` on it is TS2351 "This expression is not
    constructable" (probe); so demos never construct a class obtained through
    `unknown`: export a factory function or compare identities instead.
  - TypeScript does not read `module.exports = ...` in a `.cts` file: an ESM default
    import of it type-checks as an empty module (`typeof import(".../legacy")`), and
    reading a property is TS2339 (probe). ESM-imports-CommonJS demos therefore assign
    the default import to an `unknown` variable and check it (probe: `2000` printed).
    The fix that gives real types, a declaration file, is Chapter 1.12 (one clause).
  - A `.mts` file that calls `require` or reads `__dirname` type-checks (the globals
    come from @types/node) but fails at run time (probes: `ReferenceError: require is
    not defined in ES module scope, you can use import instead`; `ReferenceError:
    __dirname is not defined in ES module scope`); clinic item 1.
- Compile errors are produced from examples/1.8/broken/ (excluded from
  typecheck:examples by `*/broken/**`). Its tsconfig.json is a copy of
  examples/1.7/broken/tsconfig.json with the comment naming Chapter 1.8 and `include`
  `["*.mts", "*.cts"]`; captured as `npx tsc -p examples/1.8/broken | grep
  '<file-stem>' | fold -s -w 90`, trailing spaces removed. The first such command
  (1.8.2) cites Section 1.5.2 for what broken/, `grep` and `fold` do and GUIDE.md
  section 3 for the shell notation. Some tsc messages contain absolute paths (TS2322
  for a namespace object printed `typeof import("/home/.../counter2", { with: {
  "resolution-mode": "import" } })`, probe): pick a different error, or rewrite the
  path with `sed "s|$PWD/||g"` (gloss once: "`$PWD` is the folder you run the command
  from; this `sed` deletes it from the paths"), so the output is the same on every
  machine.
- Run-time errors print absolute `file:///` paths and `node:internal` frames; never
  paste them raw. Use the 1.6/1.7 two-command capture: `node <file> 2>&1 | grep -E
  '^([A-Za-z]+Error|Error \[)' | sed "s|$PWD/||g"` (writer probes the exact pattern
  per file) and `node <file> > /dev/null 2>&1; echo "exit code: $?"`. Caught errors are
  printed with `String(error)` and `error.code` (stable). Never `console.log` an error
  object.
- Bundler demos (1.8.7, clinic, exercises): each demo is a folder
  examples/1.8/<name>/ with its own `vite.config.mts` (type-checked by
  typecheck:examples; probe: a config with `build.lib` type-checks under the examples
  config), built from the repository root with `npx vite build examples/1.8/<name>`
  (Vite finds the folder's config; the folder is Vite's root; output goes to
  `examples/1.8/<name>/dist/`). Gloss `npx` once ("runs a tool installed in
  node_modules"; Vite is a root devDependency since Section 2.11.6). Vite prints a
  time (`built in 27ms`) that varies: pasted build output keeps only the file lines
  with `| grep dist/` (sizes and hashes of a fixed input are stable: two builds of the
  same folder printed the same `heavy-7WBghemX.js` name and sizes, probe), and the text
  says the time line was removed. Configs set `build.target` explicitly and
  `minify: false` so the output is readable; the default target and minification are
  what-ifs. A demo shows its output with `cat` (small files) or `grep -n` (named lines).
- Lab build output (1.8.8): the core grows in Chapters 1.9-1.12, so sizes in `npm run
  build:core` output will change; the lab pastes that output once with the sentence
  "sizes and time vary as the core grows" and backs every claim with commands whose
  output does not depend on size: `ls dist/core`, `grep -c` and `grep -n` with
  patterns specific to this chapter's code (for example `grep -c "function allocate"`
  must be 0; `grep -n 'await import("./export-csv.js")'`). Chunk names in the lab are
  hash-free (`chunkFileNames: "[name].js"`, reason in 1.8.8).
- Timing (the Chapter 1.2 and 1.6 rules): top-level-await demos print order only,
  with delays 20 ms or more apart, each run at least five times with identical output
  (writer logs the count). No durations, no `Date.now()` differences.
- Module identity: a module is evaluated once per resolved URL; a demo that needs a
  fresh copy uses a query string (`import("./counter.mts?copy=2")`, probe: a second
  evaluation and a different namespace), stated as a demo technique, not a pattern.
- Entry points may use top-level `await` from 1.8.3 on (this chapter owns it); before
  1.8.3, examples use `async function main()` as in Chapter 1.7. The lab's src/
  modules never use top-level `await` (the CommonJS check requires the core; reason in
  1.8.5 and 1.8.8).
- TypeScript subset: part-01.md section 4. In this chapter: annotations, `T[]`,
  `readonly T[]`, `interface`/`type` shapes with `readonly` and `?`, string-literal
  unions, `T | undefined`, `as const`, `import type` and `export type` (now explained
  fully: erased before run time, so they never load a module, 1.8.2), function type
  annotations, classes (Chapter 1.3), type arguments to built-in generics
  (`Promise<void>`, `Record<string, number>`), `unknown` checked with `typeof`, `in`,
  `instanceof`, `===`. Not used: declared generics, `as` (other than `as const`), `!`,
  `satisfies`, `keyof`, `typeof` in type positions (so no `typeof import(...)` types in
  code; the phrase appears only inside quoted tsc messages), utility types, type
  predicates, `asserts`, overloads, enums, namespaces, `declare`, `@ts-` comments,
  `export =`, `import x = require()`.
- Tests narrow with plain JavaScript (`if (!(error instanceof X)) return false;`, or
  object matchers such as `{ code: "ERR_PACKAGE_PATH_NOT_EXPORTED" }`).
- JavaScript outside this chapter's terms: Node.js customization hooks
  (`module.register`, `module.registerHooks`) are named only, with Section 2.11.6's
  `--import` hook as the reader's earlier encounter; `node:fs` only for
  `readFileSync` in one what-if, glossed (Chapter 4.5); `node:child_process`
  `execFileSync` only in the lab test, the clinic and one exercise test, glossed ("runs
  another program and returns its output; Chapter 4.9"); no `EventEmitter`, no
  streams, no workers (a worker thread has its own module map: one clause, Chapter
  4.2), no `vm` modules, no package maps (`--experimental-package-map`, Node.js 26.4.0,
  Experimental: named once in 1.8.6's trade-offs at most), no `import.meta.main`
  (Stability 1.0, early development), no `import defer` or source-phase imports
  (TC39 proposals, not finished: named once in 1.8.4's trade-offs at most), no
  bundler other than Vite (Rolldown, Oxc, esbuild, webpack, tsdown named once each at
  most), no `npm publish`, no monorepo workspaces (Chapter 9.10).
- Order data in examples: plain objects shaped like Acme Orders' rows (integer minor
  units, Section 1.4.5), defined in each file or in a small module of the demo folder.

Mapping: the default from course/decisions.md (2026-11-17): 1.8.1 combines anatomy
items 1 and 2; six core sections; then one section each for anatomy items 4-10 (14
sections). The Part plan's owned terms fall into six topics, one core section each:
ES modules, `import`/`export` and live bindings (1.8.2); loading and evaluation order,
top-level `await` and circular dependencies (1.8.3); dynamic `import()` and import
attributes (1.8.4); CommonJS, `require(esm)` and interop, with the `"type"` field
(1.8.5); specifiers, module resolution and package.json `exports`/`imports` (1.8.6);
bundlers, bundles, chunks, tree shaking, `sideEffects` and source maps (1.8.7).
Placement: the static syntax first, because everything else loads it; evaluation
order next, because top-level `await` and cycles are about when bodies run, and
because Part 02 cites "the whole static import graph loads before any module runs"
(2.11.6); dynamic `import()` third, as the escape from the static graph (and the
reason a bundler makes chunks); CommonJS fourth, contrasted with the three ESM
sections, including `require(esm)` whose limit is top-level `await` (1.8.3);
resolution fifth, because `exports` conditions (`import`/`require`) need both module
systems; bundling last, because a bundler walks the resolved graph, follows dynamic
imports into chunks and needs `sideEffects` (ESM's static structure, 1.8.2). Six core
sections fit the 6,600 budget as in Chapters 1.6 and 1.7.

| No. | Title | File | Anatomy item | Words (ceiling) |
| --- | --- | --- | --- | --- |
| 1.8.1 | Why this matters, objectives and prerequisites | 1.8.01-why-this-matters.md | 1, 2 | 400 |
| 1.8.2 | ES modules: import, export and live bindings | 1.8.02-es-modules.md | 3 (core) | 500 |
| 1.8.3 | Loading and evaluation order, top-level await and cycles | 1.8.03-module-loading.md | 3 (core) | 540 |
| 1.8.4 | Dynamic import() and import attributes | 1.8.04-dynamic-import.md | 3 (core) | 460 |
| 1.8.5 | CommonJS, require(esm) and interop | 1.8.05-commonjs-interop.md | 3 (core) | 560 |
| 1.8.6 | Module resolution and package.json exports and imports | 1.8.06-module-resolution.md | 3 (core) | 520 |
| 1.8.7 | Bundling: bundles, chunks, tree shaking and source maps | 1.8.07-bundling.md | 3 (core) | 560 |
| 1.8.8 | Guided lab: the core's public API, package entry points and bundle | 1.8.08-lab-core-package.md | 4 | 540 |
| 1.8.9 | Common mistakes and debugging clinic | 1.8.09-debugging-clinic.md | 5 | 320 |
| 1.8.10 | Exercises | 1.8.10-exercises.md | 6 | 240 |
| 1.8.11 | Interview questions | 1.8.11-interview.md | 7 | 1,000 |
| 1.8.12 | Self-check quiz | 1.8.12-quiz.md | 8 | 140 |
| 1.8.13 | Summary, cheat sheet and further reading | 1.8.13-summary.md | 9 | 200 |
| 1.8.14 | Answer Key | 1.8.14-answer-key.md | 10 | 700 |
| | Total | | | 6,680 |

Budgets are ceilings (course/decisions.md 2026-11-19): aim for 90-100% of each and do
not use a +10% allowance. Leave slack for review fixes: each writer lands 10-20 words
under the ceiling. Headings count as prose words in scripts/word-count.mjs, including
the `### What if we change it?`, `### Common mistakes`, `### Trade-offs` and
`### Performance, security and testing` headings (11 words per core section); budget
for them. The Answer Key is a floor of 700 and a ceiling of 770. 1.8.10 is 240 (four
starter files, as in 1.4-1.7); 1.8.12 is 140.

Rules learned from the Part 02 reviews and the Chapter 1.1-1.7 reviews, binding here:

- Every core section (1.8.2-1.8.7) gives steps 6, 7, 8 and 9 of the style guide their
  own `###` subsections (`### What if we change it?` included). Step 7 has broken code
  with real output, symptom, diagnosis and fix. A step that does not apply is stated in
  one sentence. Write them fully the first time.
- At most 25% of a section's lines are bullets or tables (further-reading lists exempt,
  decision 2026-12-02). Defined terms are bold at their definition. One table allowed
  in 1.8.2 (the forms of `import` and `export`, each with what it binds), one in 1.8.5
  (how Node.js decides a file's module system: `.mjs`/`.mts` ESM; `.cjs`/`.cts`
  CommonJS; `.js`/`.ts` by the nearest package.json `"type"`; no `"type"`: syntax
  detection), one in 1.8.6 (specifier kinds: relative, absolute URL, bare package
  name, package subpath, `node:` built-in, `#` subpath import; how each resolves).
- Two figures (fence tag `diagram`, ASCII per style guide section 10, at most 90
  characters wide):
  - In 1.8.3: `Figure 1.8.1: Loading a module graph: construct, link, evaluate`: the
    demo graph (main imports a and b, both import shared) with the three phases as
    columns, and the evaluation order numbered (shared, a, b, main), plus a note that a
    module with top-level `await` pauses its importers, not its siblings.
  - In 1.8.7: `Figure 1.8.2: From module graph to bundle and chunk`: entry module,
    static imports merged into one bundle file, an unused export crossed out (tree
    shaking), and the dynamic `import()` target split into its own chunk loaded later.
- Prose lines are at most 90 characters too (review 1.6, finding 5): wrap prose at 90.
  No prose line may start with `1. ` or `1) ` while it continues a paragraph
  (check-book enforces this); re-wrap such a line.
- Every syntax form, built-in API, CLI flag, config option and jargon word gets an
  inline explanation (a clause or a code comment) at its first use in the chapter,
  unless an earlier section already explained it (then cross-reference the section).
  The list, with where each first appears, is in "Inline explanations" below; the
  writer of each section checks it before writing and glosses anything new it
  introduces that is not in the list (plain words included, also inside code comments:
  review 1.6, finding 3).
- Terms owned by later chapters are not used without an inline explanation and a
  forward reference: garbage collection, memory held by a module cache or by the
  module map (1.9: "a loaded module stays in memory for the life of the process" is
  the one allowed line); literal types, narrowing, discriminated unions, `never`
  (1.10); generics, `typeof`/`keyof` in types, utility types (1.11); declaration files,
  declaration emit, `types` condition targets that are `.d.mts` files, `tsconfig`
  options (`module`, `moduleResolution`, `allowImportingTsExtensions`,
  `rewriteRelativeImportExtensions`, `verbatimModuleSyntax`, `include`), type
  stripping in depth, schemas (1.12: "TypeScript checks the same rule because the
  project's tsconfig says so; Chapter 1.12" is the allowed line, and the lab's one-line
  `include` change gets one clause). From later Parts: code splitting and `lazy`
  (Section 2.7.6, already written: forward reference "Section 2.7.6"); Vite dev
  server (Section 2.1.7); file system (4.5); `EventEmitter`
  (4.6); worker threads (4.2); child processes (4.9); HTTP caching (7.1) and CDNs for
  hashed files (9.3); release pipelines (10.10); monorepos and workspaces (9.10);
  supply-chain security (8.12); injection, including CSV formula injection (8.2).
  npm publishing, semver ranges and lockfiles have no later chapter (outline checked
  2026-12-03): the text says "outside this book" instead of a forward reference.
- Exercises that ask the reader to fix or extend existing code name a starter file
  under examples/1.8/exercises/ (review 1.1, item 10); see 1.8.10.
- Solution and lab test files never import modules that print demo output; quiz and
  Answer Key answers cite saved files only, never deleted probes (reviews 1.3 and 1.4).
- Interview answers are sized so ten callouts fit 1,000 words (1.8.11).
- Every pasted command output is reproducible from the finished tree at any later
  point and deterministic (review 1.7, item A): grep patterns are specific to the
  file and error they show (for example `grep 'json-no-attr.mts.*TS1543'`, not
  `grep TS1543`), no output depends on the size of a growing file, the time a build
  took, or the machine's path. Every run is on Node.js 26.14.0.
- Facts about editions, stages, stability and support are verified on the day against
  tc39/proposals finished-proposals.md and README.md, tc39.es/ecma262 (introduction),
  MDN (including Baseline), nodejs.org/api (history tables and stability indexes:
  esm, modules, packages, typescript, cli), vite.dev (guide/build, config/
  build-options) and the TypeScript release notes, and stated with the source; never
  from memory (review 1.4, findings 1 and 12). Every results line quoted in prose comes
  from a saved file's real run.
- Behavior claims are backed by runs whose output shows them, or by the ECMAScript
  specification or nodejs.org in the writer's own words when they cannot be shown (say
  so). Shell commands follow GUIDE.md section 3; new shell notation (`$PWD`, `ls`,
  `cat`, `grep -c`, `grep -n`, `node -e`, `npx`) is glossed at first use.
- Earlier-chapter and Part 02 consistency (multi-line grep of "Chapter 1.8" and
  "Section 1.8" in book/ on 2026-12-03, including references wrapped across lines;
  none in examples/, acme-orders/ or GUIDE.md; two in course/glossary.md). Every
  promise below is picked up with a back-reference:
  - Section 1.1.1 ("The counter was one `let` at the top of a module (a file of code;
    Chapter 1.8), shared by every tenant"): 1.8.2 defines module (one file, its own
    scope, evaluated once and shared by every importer) and cites the counter.
  - Section 1.1.3 ("so does `import` (Chapter 1.8)", in the definition of binding):
    1.8.2 states that an import creates a binding in the importing module's scope that
    is read-only there and live (TypeError on assignment, TS2632; probes).
  - Section 1.1.4 line 14 ("each file is a module (Chapter 1.8) whose top-level
    bindings are private unless exported, and every importer shares them") and line
    110 ("`import` and `export` are Chapter 1.8's"): 1.8.2 defines `import`/`export`
    and module scope, and back-references examples/1.1/module-state-counter.mts.
  - Section 1.1.8 ("A module's top-level code runs once (Chapter 1.8)") and Section
    1.1.11 interview answer 9 ("A module runs once per process (Chapter 1.8)"): 1.8.3
    states the precise rule: once per module map, keyed by the resolved URL (probe: a
    second `import()` of the same URL returns the same namespace, `true`; a URL with a
    query string is a second module, `false`); one process normally has one module map
    for its main thread (workers have their own: Chapter 4.2); `node --test` runs each
    test file in its own process (Section 1.1.7), which is why Section 1.1.8's shared
    counter leaked between tests only inside one file.
  - Section 1.6.4 ("top-level `await` belongs to modules (Chapter 1.8)") and the
    glossary row `async`/`await` ("top-level `await`: Chapter 1.8"): 1.8.3 defines
    top-level `await`; the 1.8.3 writer changes the row's reference to "Section 1.8.3".
  - Section 1.7.7 ("`await using` ... inside `async` functions (top level: Chapter
    1.8)") and the glossary row "explicit resource management; `using` / `await
    using`" ("top level: Chapter 1.8"): 1.8.3 shows `await using` at a module's top
    level (probe: `module body runs`, then `released at module end`; tsc accepts it)
    and says the resource is released when the module body finishes, so it suits a
    script, not a library module. The 1.8.3 writer changes the row's reference to
    "Section 1.8.3".
  - Section 2.1.1 ("You need ES modules from Chapter 1.8, because every example
    imports React as a module"): 1.8.2 (forms) and 1.8.6 (bare specifiers such as
    `"react"` resolve through node_modules and the package's `exports`) cover it;
    nothing React-specific is added.
  - Section 2.1.7 ("`vite build` bundles the app (see Chapter 1.8) into a few optimized
    files in `web/dist/`"): 1.8.7 defines bundling and names web/dist/'s hashed files
    from Section 2.1.7 as a browser build of the same idea (content hash: the name
    changes when the content does, so a browser may cache a file forever).
  - Section 2.7.1 (prerequisite "dynamic `import()` (Chapter 1.8)"): 1.8.4.
  - Section 2.7.6 ("A **bundle** is the file a build tool such as Vite (Section 2.1.7)
    makes from your modules (bundling: Chapter 1.8); several files are **chunks**. ...
    Vite makes each dynamic `import()` target (Chapter 1.8) a chunk") and the glossary
    rows "bundle" and "chunk" (both "Defined in section" 2.7.6, refreshers): 1.8.4
    defines dynamic `import()` and 1.8.7 defines bundler, bundle and chunk with
    definitions compatible with 2.7.6 (bundle: the file or files a build tool makes
    from your modules; chunk: one of several output files; a dynamic `import()` target
    becomes its own chunk, loaded on first use). The 1.8.7 writer moves both glossary
    rows to 1.8.7 (section 2, "Glossary handling"). Code splitting stays Section
    2.7.6's term: 1.8.7 names it with a forward reference and does not define it.
  - Sections 2.11.1 ("Chapter 1.8 (ES module loading)"), 2.11.6 and 2.11.14 answer 8
    ("ES modules load the whole static import graph before any module runs (Chapter
    1.8), so the hook registers too late"): 1.8.3 states this rule with the
    construct/link/evaluate phases (Figure 1.8.1) and the probe that a module body's
    first line prints after its imports' bodies (`counter: evaluating` before `a:
    body`), and names `--import` (Section 2.11.6) as the way to run code before the
    graph loads (one clause).
  - Not changed now: book text in earlier sections and in Part 02. The Part 01 review
    turns "Chapter 1.8" citations into section references (part-01.md section 1).

### Inline explanations (first use in the chapter)

| Item | First use | Explanation (gist) |
| --- | --- | --- |
| module system | 1.8.1 | plain words: the rules for how files name, load and share code with each other; JavaScript has two in use: ES modules and CommonJS |
| bundler, bundle | 1.8.1 | plain words in the scenario; defined in 1.8.7 |
| module | 1.8.2 | owned; one file of code with its own top-level scope, evaluated once, sharing only what it exports (back to Section 1.1.4) |
| ES module (ESM) | 1.8.2 | owned; the standard module system in ECMAScript since ES2015; `import`/`export`; always strict (Section 1.1.4) |
| `export` (named, `export default`, `export { a as b }`, `export * from`, `export { x } from`) | 1.8.2 | owned; the table |
| `import` (named, default, namespace `* as`, renaming `as`, side-effect `import "./x.mts"`) | 1.8.2 | owned; the table |
| `import type` / `export type` | 1.8.2 | back to Section 1.1.1's box; now: erased before run time, so they never load or run the module |
| specifier | 1.8.2 | plain words here (the string after `from`); defined in 1.8.6 |
| live binding | 1.8.2 | owned; an import is a read-only view of the exporter's binding, not a copy: when the exporter changes it, importers see the new value |
| namespace object | 1.8.2 | the object `import * as ns` gives: one property per export, keys sorted (probe `Alpha,count,default,...`), read-only, `[object Module]` |
| default export as a snapshot | 1.8.2 | `export default count` exports the value at that moment; `export { count as default }` stays live (probe `0 1`) |
| `import.meta`, `import.meta.url`, `.dirname`, `.filename` | 1.8.2 | owned with ESM; information about the current module; `url` is a `file:` URL (plain words: a path written as a web address); `dirname`/`filename` stable since Node.js 24.0.0 |
| module scope | 1.8.2 | back to Section 1.1.4 |
| construct (parse, resolve, fetch), link, evaluate | 1.8.3 | plain words for the three loading phases (MDN's "construction, instantiation, evaluation"; the writer checks MDN's wording); Figure 1.8.1 |
| module graph | 1.8.3 | plain words: the modules and their imports as a graph, starting at the entry module |
| entry module (entry point) | 1.8.3 | plain words: the file you run or the bundler starts from |
| module evaluation order | 1.8.3 | owned; depth first, in import order, each module after its imports (post-order), once |
| hoisting of imports | 1.8.3 | back to Section 1.1.3's hoisting: `import` declarations take effect before any line of the body, wherever they are written |
| module map (module cache) | 1.8.3 | plain words: the runtime's table from resolved URL to module; a second import of the same URL reuses the entry |
| top-level `await` | 1.8.3 | owned; `await` in a module body outside functions; the module becomes asynchronous (async module) |
| async module | 1.8.3 | plain words: a module whose evaluation waits; its importers wait for it, siblings that do not import it run meanwhile (probe) |
| exit code 13 | 1.8.3 | Node.js's exit code for a top-level `await` that never settles, with the warning "Detected unsettled top-level await" (probe; nodejs.org/api/esm "Top-level await") |
| circular dependency | 1.8.3 | owned; modules that import each other directly or through others |
| TDZ in a cycle | 1.8.3 | back to Section 1.1.3: the import is linked but its `const` has not run yet: `ReferenceError: Cannot access 'a' before initialization` (probe) |
| dynamic `import()` | 1.8.4 | owned; an expression that loads a module at run time and returns a promise of its namespace object |
| lazy loading | 1.8.4 | plain words: loading code only when it is first needed |
| import attributes, `with { type: "json" }` | 1.8.4 | owned; extra information for the host about how to load a module; Node.js supports only `type` (`"json"`, and `"text"` as Stability 1.0) |
| JSON module | 1.8.4 | a JSON file imported as a module: one `default` export, no named exports (TS1544), attribute required (`ERR_IMPORT_ATTRIBUTE_MISSING`, TS1543) |
| import assertions (`assert`) | 1.8.4 | named only: the earlier syntax, removed in Node.js 22.0.0 |
| CommonJS (CJS) | 1.8.5 | owned; Node.js's original module system: `require`, `module.exports`, `exports` |
| `require()` | 1.8.5 | owned; loads a module synchronously and returns its `module.exports`; caches by resolved file name |
| `module.exports`, `exports` | 1.8.5 | the object `require` returns; `exports` starts as the same object, so reassigning `exports` breaks the link (what-if) |
| module wrapper | 1.8.5 | plain words: Node.js runs each CommonJS file inside a function whose five parameters are `exports`, `require`, `module`, `__filename`, `__dirname` (probe `arguments.length` `5`) |
| `__filename`, `__dirname` | 1.8.5 | CommonJS-only; ESM uses `import.meta.filename`/`dirname` |
| `require.cache`, `require.resolve` | 1.8.5 | named: the cache of loaded CommonJS modules; returns the file a specifier resolves to |
| `createRequire` (node:module) | 1.8.5 | makes a `require` inside an ES module |
| `require(esm)` | 1.8.5 | owned; `require()` of an ES module returns its namespace object, synchronously; stable since Node.js 25.4.0; fails with `ERR_REQUIRE_ASYNC_MODULE` on a graph with top-level `await` |
| `"module.exports"` export name, `__esModule` | 1.8.5 | an ES module can export a value under the string name `"module.exports"` to choose what `require` returns (probe `[class Point] undefined`); `__esModule: true` is added for tools (named only) |
| interop | 1.8.5 | owned; plain words: the rules for using one module system from the other |
| ESM importing CommonJS | 1.8.5 | default import is `module.exports`; named imports work only for names Node.js finds by static analysis (`cjs-module-lexer`, named only); the namespace has a `'module.exports'` key (probe) |
| `"type"` field, `.mjs`/`.cjs`/`.mts`/`.cts` | 1.8.5 | owned with the row "module" (Part plan: interop); the table |
| syntax detection | 1.8.5 | a `.js` (or `.ts`) file with no `"type"` above it runs as ESM if it contains ESM syntax (on by default since 22.7.0; Stability 1.2, release candidate) |
| dual package hazard | 1.8.5 | plain words: a package that ships an ESM copy and a CommonJS copy can be loaded twice, so two copies of a class exist and `instanceof` fails (clinic item 2) |
| `process.features.require_module` | 1.8.5 | named: `true` where `require(esm)` is supported (probe `true`) |
| module specifier | 1.8.6 | owned; the string that names a module: relative, absolute URL, bare, `node:`, `#` |
| bare specifier | 1.8.6 | a package name without a path (`"react"`, `"acme-orders"`), found through `node_modules` |
| module resolution (runtime) | 1.8.6 | owned; turning a specifier into a file URL; Node.js's ESM resolver does not add extensions or find `index` files (CommonJS does) |
| `node_modules` lookup | 1.8.6 | plain words: Node.js looks in `node_modules` folders from the importing file's folder up to the root |
| package.json `main` | 1.8.6 | named: the older single entry point; `exports` takes precedence when present |
| package.json `exports` | 1.8.6 | owned; the package's public entry points; anything not listed is unreachable from outside (`ERR_PACKAGE_PATH_NOT_EXPORTED`) |
| subpath export, subpath pattern (`*`) | 1.8.6 | `"./format": "./src/format.mts"`; `"#lib/*": "./src/lib/*"` maps every name under the prefix |
| conditional exports (`import`, `require`, `node`, `default`, `types`) | 1.8.6 | a map of conditions to targets; the first matching key wins, so `default` goes last; `types` named for TypeScript, Chapter 1.12 |
| package.json `imports`, `#` specifiers | 1.8.6 | owned; private import aliases that start with `#` and work only inside the package; Node.js's replacement for tsconfig `paths` (nodejs.org/api/typescript "Path aliases") |
| self-reference | 1.8.6 | a package importing itself by its own name through its `exports` |
| type stripping and `node_modules` | 1.8.6 | Node.js refuses to strip types under `node_modules` (`ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING`, scratch probe); stated from nodejs.org/api/typescript "Type stripping in dependencies" |
| `import.meta.resolve` | 1.8.6 | returns the URL a specifier resolves to, without loading it (Stability 1.2, release candidate) |
| bundler | 1.8.7 | owned; a build tool that reads a module graph from an entry and writes fewer, transformed files |
| bundle, chunk | 1.8.7 | owned (moved from 2.7.6) |
| Rolldown, Oxc | 1.8.7 | named: Vite 8's bundler and the transformer and minifier it uses (vite.dev) |
| library mode (`build.lib`: `entry`, `formats`, `fileName`) | 1.8.7 | Vite's preset for building a library instead of a web page (no index.html) |
| `build.outDir`, `build.rolldownOptions` (`output.chunkFileNames`) | 1.8.7 | where files go; options passed to Rolldown (`build.rollupOptions` is the deprecated alias) |
| `build.target` | 1.8.7 | which runtimes the output must run on; newer syntax is rewritten (lowered) for older targets; APIs such as `Temporal` are not added |
| syntax lowering | 1.8.7 | plain words: rewriting new syntax into older equivalent code (probe: `target: "node22"` turned `await using` into an Oxc helper, `usingCtx`) |
| minify | 1.8.7 | plain words: shortening code (names, whitespace) without changing behavior; lib mode with `es` keeps whitespace (vite.dev) |
| content hash | 1.8.7 | plain words: a short code computed from a file's content, added to its name |
| tree shaking | 1.8.7 | owned; removing exports nothing uses, possible because ESM imports and exports are static |
| dead code | 1.8.7 | plain words: code that can never run or whose result is never used |
| `sideEffects` field | 1.8.7 | owned; package.json promise that a package's modules do nothing on import except define exports (`false`), or a list of files that do |
| `/* @__PURE__ */` annotation | 1.8.7 | named: a comment telling the bundler a call has no side effects (seen in bundler output) |
| source map, `.map` file, `sourceMappingURL` | 1.8.7 | owned; a file that maps positions in generated code back to the source |
| `--enable-source-maps` | 1.8.7 | Node.js flag that uses source maps in stack traces (probe: `dist/core/index.js:28:28` became `src/domain/money.mts:44:29`) |
| gzip size | 1.8.7 | plain words: the size after compression, roughly what a browser downloads |
| public API (of a package) | 1.8.8 | plain words: what other code may import and rely on; everything else may change |
| CSV, field quoting | 1.8.8 | comma-separated values; a field with a comma, quote or line break is wrapped in double quotes and inner quotes doubled (RFC 4180) |
| CSV (formula) injection | 1.8.8 | named in one sentence: a cell starting with `=`, `+`, `-` or `@` may run as a spreadsheet formula (OWASP); exports for spreadsheets neutralize them (Chapter 8.2) |
| `execFileSync`, `process.execPath` | 1.8.8 | runs a program and returns its output; the path of the running `node` (Chapter 4.9) |
| `ls`, `cat`, `grep -c`, `grep -n`, `node -e`, `git check-ignore -v` | 1.8.7 / 1.8.8 | one clause each at first use: list a folder; print a file; count matching lines; show matching lines with numbers; run code given on the command line; show which ignore rule matches a path |

### 1.8.1 Why this matters, objectives and prerequisites

- File holds `# Chapter 1.8 — Modules: ESM, CommonJS & Bundling`, the `::: version`
  box (section 5), then `## 1.8.1 Why this matters, objectives and prerequisites`.
- Scenario (realistic, no real company named; no code): Acme Orders' domain core
  (Chapters 1.1-1.7) is about to be used by a second team's reporting service. In one
  week: (a) the reporting team imported `acme-orders/src/lib/retry.mts` directly, and a
  refactor that renamed an internal helper broke their build: nothing said which files
  were public; (b) their older service is CommonJS and its `require` of the core
  crashed with an error about top-level `await` that someone had added for a config
  file; (c) a startup crash, "Cannot access 'pricing' before initialization", appeared
  after two modules started importing each other; (d) the CSV export pulled a large
  library into every process that loaded the core, though most never export; (e) the
  production stack trace pointed at line 1 of a minified file, not at the source.
  Motivates ESM and live bindings (1.8.2), evaluation order and cycles (1.8.3), lazy
  loading (1.8.4), CommonJS and `require(esm)` (1.8.5), `exports` and `imports`
  (1.8.6), bundles, chunks, tree shaking and source maps (1.8.7) and the lab (1.8.8).
  Module system, bundler and bundle glossed in plain words (table). No timing or size
  figures.
- Objectives (7, one line each, bare section numbers): write and read every form of
  `import`/`export` and predict live bindings (1.8.2); predict the order modules
  evaluate in, use top-level `await` and break circular dependencies (1.8.3); load
  code lazily with `import()` and import JSON with import attributes (1.8.4); combine
  CommonJS and ES modules, including `require(esm)` and its limits (1.8.5); define a
  package's public entry points with `exports` and private aliases with `imports`
  (1.8.6); build a bundle with a lazy chunk, tree shaking and source maps, and read
  what the bundler did (1.8.7); give Acme Orders' core a public API, entry points, a
  bundle and a CommonJS check (1.8.8).
- Prerequisites: Chapter 1.1 (bindings, hoisting and TDZ, Section 1.1.3; module scope
  and the shared counter, Sections 1.1.4 and 1.1.8; node:test, Section 1.1.7),
  Chapter 1.2 (side effects, Section 1.2.5), Chapter 1.3 (classes, Section 1.3.4),
  Chapter 1.6 (promises, Section 1.6.3; `async`/`await`, Section 1.6.4), Chapter 1.7
  (errors and `code`, Section 1.7.2; `await using`, Section 1.7.7), the npm basics of
  GUIDE.md (installing, `npm run`), Node.js 26 and the repository set up (GUIDE.md).
- Terms defined: none. Examples: none.

### 1.8.2 ES modules: import, export and live bindings

- Motivation: scenario (a); every example so far has used `import`/`export` with the
  one-line gloss "each file is a module; Chapter 1.8" (Sections 1.1.1, 1.1.3, 1.1.4);
  the shared counter of Section 1.1.8 was module state.
- Intuition: a shop window: a module shows only what it puts in the window (exports);
  passers-by see the actual items, not photos of them (live bindings), and they cannot
  rearrange the window from the street (read-only imports).
- Definitions and internals:
  - **module** and **ES module (ESM)** (defined here): one file, its own top-level
    scope (Section 1.1.4), always strict, evaluated once, sharing only its exports; ESM
    is ECMAScript's module system (ES2015; writer verifies against the specification's
    introduction); Node.js treats `.mts` files as ESM (the full rule is 1.8.5's table).
  - **`import`/`export`** (defined here, row "module; ES module (ESM);
    `import`/`export`; ..."): the table of forms (section 1 rules): named, default,
    renamed, namespace, side-effect import, re-export, `export *`; `import type` and
    `export type` are erased (back to Section 1.1.1); declarations are static: only at
    the top level, specifiers are string literals (so tools can read the graph without
    running it, which 1.8.7 needs).
  - **live binding** (defined here): an import is a read-only, live view of the
    exporter's binding (examples/1.8/live-binding.mts: `count` printed `0`, then `1`
    after `increment()`, namespace and named import agree; assigning to the import
    throws `TypeError: Assignment to constant variable.` at run time, probe). The
    namespace object (`import * as`): keys sorted, `[object Module]`, read-only.
  - `export default count` exports the value at that moment, `export { count as
    default }` stays live (probe `0 1`); the book prefers named exports (reason in
    trade-offs).
  - `import.meta.url`, `import.meta.dirname`, `import.meta.filename` (owned with ESM
    as module metadata): printed as booleans or relative strings, never absolute paths
    (probe: `true true` for `dirname.endsWith(...)`, `filename.endsWith(...)`).
- Smallest example: examples/1.8/counter.mts (silent: `export let count`, `export
  function increment`) and examples/1.8/live-binding.mts (imports it by name and as a
  namespace, prints the live values and the sorted namespace keys, catches the
  assignment TypeError and prints `String(error)`).
- Realistic: examples/1.8/catalog/ (a small module graph: `prices.mts` with named
  exports and a private helper, `format.mts`, `index.mts` re-exporting a chosen subset
  with `export { ... } from` and `export type { ... } from`, and `main.mts` importing
  only from `index.mts`); main prints a formatted price list; a line shows that the
  private helper is not reachable (`"roundToCents" in catalog` is `false`). This is the
  pattern the lab's src/index.mts uses (1.8.8).
- What-ifs: `export default` snapshot versus live (examples/1.8/default-snapshot.mts,
  with its own small exporter, probe `0 1`); `export *` with two modules exporting the
  same name (writer probes: the conflicting name is left out of the namespace without
  an error at run time, or tsc reports it; state what the run shows); a side-effect
  import runs the module body once even when imported twice (probe pattern from
  1.8.3).
- Mistake (step 7): assigning to an imported binding ("reset the counter from a
  test"): examples/1.8/broken/assign-import.mts gives TS2632 "Cannot assign to 'count'
  because it is an import." (probe; the same file also gives TS6133 for the unread
  import: grep the TS2632 line only, or read it in the file so only TS2632 appears;
  writer probes); the runtime TypeError (live-binding.mts) is the symptom when the
  check is skipped. Diagnosis: imports are read-only views. Fix: the exporting module
  offers a function (`reset()`), or better, no module-level mutable state (back to
  Section 1.1.8's closure-held counter).
- Trade-offs: named exports (rename-safe, greppable, tree-shakable, one spelling
  everywhere) versus default exports (one main thing; importers name it freely, which
  breaks search and refactoring); `export *` is convenient but hides what a module
  re-exports and can collide; a barrel file (an index that re-exports a folder) is
  fine as a package's public API (the lab), costly inside an app (it loads every
  re-exported module; bundlers can tree-shake it, Node.js cannot); no mutable exported
  state.
- Performance/security/testing: every static import is loaded before the importer
  runs (1.8.3), so import only what the module uses (no timing claims, Chapter 1.9);
  security: a module's private bindings are not reachable from outside (no
  `require.cache`-style access to ESM internals; but anything exported can be read by
  any importer, so never export secrets); testing: tests import the public module, not
  internals, so refactoring does not break them (sets up the lab's API test).
- Terms defined: module; ES module (ESM); `import`/`export`; live binding (module
  evaluation order is 1.8.3's).
- Examples: counter.mts, live-binding.mts, catalog/ (prices.mts, format.mts,
  index.mts, main.mts), default-snapshot.mts (and its exporter), broken/tsconfig.json,
  broken/assign-import.mts.

### 1.8.3 Loading and evaluation order, top-level await and cycles

- Motivation: scenarios (b) and (c); the promises of Sections 1.1.8, 1.1.11, 1.6.4,
  1.7.7, 2.11.6 and 2.11.14 (section 1, consistency list).
- Intuition: assembling flat-pack furniture: first gather every part listed in every
  instruction sheet (construct), then check that every screw has a hole (link), then
  build each piece, the parts a piece needs before the piece itself (evaluate).
- Definitions and internals:
  - The three phases (construct: parse, resolve and fetch every static import
    recursively; link: connect each import to its export binding, no code runs;
    evaluate: run bodies) and Figure 1.8.1. Consequences: a syntax error or a missing
    module anywhere stops the whole graph before any body runs; code at the top of a
    body cannot run before its imports (the 2.11.6 hook case, `--import` named).
  - **module evaluation order** (defined here): depth first, in the order imports are
    written, each module after its dependencies, each module once (examples/1.8/order/:
    `main.mts` imports `a.mts` and `b.mts`, both import `shared.mts`; probe-style output
    `shared: evaluating`, `a: evaluating`, `b: evaluating`, `main: body`; the writer
    runs it and pastes; `main.mts`'s first line is a `console.log` written above its
    imports and still prints last). Once per module map, keyed by resolved URL (what-if
    with a query string). Back to Sections 1.1.8 and 1.1.11 with the precise wording.
  - **top-level `await`** (defined here): `await` in a module body; the module becomes
    asynchronous; modules that import it wait; siblings that do not import it run
    while it waits (examples/1.8/tla/: probe `slow-config: start`, `sibling: runs`,
    `slow-config: ready`, `main: rate 2000`, same output in repeated runs, delay 30 ms;
    five runs logged). `await using` at top level (probe in section 6; back to Section
    1.7.7). A top-level `await` that never settles: exit code 13 and the warning
    (what-if). Cost: it delays every importer; a library module should not use it
    (and `require(esm)` refuses it, 1.8.5).
  - **circular dependency** (defined here): ESM links bindings first, so a cycle loads,
    but a module may run before the binding it reads is initialized
    (examples/1.8/cycle/: `orders.mts` and `customers.mts` import each other; probe-
    style output: the second module's top-level read throws `ReferenceError: Cannot
    access 'a' before initialization`, back to the TDZ, Section 1.1.3). Reads inside
    functions called later work (probe: `readA()` after loading). CommonJS cycles
    differ (partial `module.exports`, `A-early`, probe; shown in 1.8.5's what-ifs, not
    here).
- Smallest example: examples/1.8/order/ (four tiny modules that log their evaluation).
- Realistic: examples/1.8/tla/ reworked as a config loader: `config.mts` awaits a
  simulated settings read (global `setTimeout`, 30 ms) and exports `taxRateBps`;
  `audit-log.mts` (no dependency on it) logs that it is ready; `main.mts` imports both
  and prints; the output shows who waited. Plus `startup.mts`: `await using` at top
  level for a script-scoped resource (prints `module body runs`, then `released at
  module end`).
- What-ifs: import order swapped in main (order changes, still deterministic); a
  query-string import creates a second instance (examples/1.8/instances.mts, probe
  `counter: evaluating` twice, `true false`); a top-level `await` that never settles
  (examples/1.8/stuck.mts: warning line `Warning: Detected unsettled top-level await
  at file://examples/1.8/stuck.mts:1` after `sed "s|$PWD/||g"`, then `exit code: 13`;
  write the awaited promise without a type argument: with `<void>` Node.js's
  warning shows the stripped source as `new Promise      (`, probe); top-level `await`
  in a `.cts` file (writer probes: a syntax error, or TS error; state what the run and
  tsc show).
- Mistake (step 7): scenario (c): examples/1.8/cycle/ as above (writer names modules
  after Acme Orders: `pricing.mts` reads `DEFAULT_CURRENCY` from `orders.mts` at top
  level while `orders.mts` imports `pricing.mts`); symptom: the crash at startup,
  only when the entry imports one of the two first (the other order works: show
  both runs); diagnosis: evaluation order (Figure 1.8.1) and the TDZ; fix
  (examples/1.8/cycle-fixed/): move the shared constant to a third module both import
  (no cycle), or read it inside a function; detect cycles with a graph tool (named
  only: madge or the bundler's warning; the writer checks whether Vite 8 warns on
  cycles and states it only if shown).
- Trade-offs: top-level `await` for scripts and app entry points (a config needed
  before anything runs) versus an `async` init function for libraries (callers choose
  when to wait; `require(esm)` still works); cycles are a design smell: the fix is
  usually a missing module; module-level side effects make order matter, so keep
  bodies to declarations.
- Performance/security/testing: every static import is loaded and evaluated at
  startup even if unused on this run (1.8.4's lazy loading is the remedy; no timing
  claims); a loaded module stays in memory for the life of the process (Chapter 1.9,
  one line); security: importing a module runs its body: a dependency's top-level
  code runs with your process's permissions the moment you import it (supply-chain
  risk; Chapter 8.12); testing: each `node --test` file runs in
  its own process (Section 1.1.7), so module state resets between files but not
  between tests in one file (Section 1.1.8).
- Terms defined: module evaluation order; top-level `await`; circular dependency
  (modules). Glossary: `async`/`await` row and "explicit resource management" row
  reference fixes ("Chapter 1.8" -> "Section 1.8.3").
- Examples: order/ (main.mts, a.mts, b.mts, shared.mts), tla/ (config.mts,
  audit-log.mts, main.mts), startup.mts, instances.mts, stuck.mts, cycle/ (orders.mts,
  pricing.mts, main.mts, main-other-order.mts), cycle-fixed/ (writer may merge and
  log).

### 1.8.4 Dynamic import() and import attributes

- Motivation: scenario (d); Section 2.7.1 and 2.7.6 cite dynamic `import()`; a
  module that only some runs need should not load in every run.
- Intuition: a restaurant's menu lists every dish (static imports: the kitchen stocks
  all of them before opening); a special order is cooked on request (dynamic
  `import()`): the first order takes longer, later ones reuse the prepared base.
- Definitions and internals:
  - **dynamic `import()`** (defined here, row "top-level await; dynamic `import()`;
    import attributes"): an expression, allowed anywhere (in functions, in CommonJS),
    with any string expression as specifier; returns a promise of the namespace object
    (so a default export is `.default`); the module is loaded, linked and evaluated
    then, once: later calls return the same namespace (probe pattern from 1.8.3); a
    failed load rejects (missing module: `ERR_MODULE_NOT_FOUND`, writer probes the
    `code` printed from a caught error); TypeScript types the result from the module
    when the specifier is a literal, and as `any` when it is a variable (so annotate
    `unknown`).
  - Lazy loading: examples/1.8/lazy/report.mts logs `report module loaded` in its
    body; main.mts prints `start`, calls `exportReport()` twice; the module loads once,
    at the first call (writer probes the exact lines).
  - **import attributes** (defined here): `import data from "./tax-rates.json" with {
    type: "json" }` and `import("./x.json", { with: { type: "json" } })`; the host
    decides what attributes mean; Node.js supports `type` only. JSON modules: only a
    default export; the attribute is required (run time
    `ERR_IMPORT_ATTRIBUTE_MISSING`, probe; tsc TS1543, probe); named imports from JSON
    are TS1544 (probe). Why an attribute: a server's `.json` URL could return
    JavaScript; the attribute tells the host to refuse to run it (writer states it
    from MDN or the proposal README, in its own words). TypeScript types JSON imports
    from the file's content (probe: `tax.rateBps + 1` type-checked; "the project's
    tsconfig allows this; Chapter 1.12").
  - Older syntax `assert { type: "json" }` (import assertions) named only: removed in
    Node.js 22.0.0 (esm.md history).
- Smallest example: examples/1.8/lazy/ (main.mts, report.mts).
- Realistic: examples/1.8/tax-rates.json (per-currency VAT rates in basis points) and
  examples/1.8/tax-table.mts: imports it with `with { type: "json" }`, computes tax
  on two order totals in minor units (Section 1.4.5; half-even rounding copied, not
  imported), and loads an optional per-tenant override file with dynamic `import()`
  and the attribute only when a tenant is given (prints both paths).
- What-ifs: forgetting the attribute (run time and tsc; examples/1.8/broken/
  json-no-attr.mts for TS1543; the runtime message contains an absolute path: `sed`
  it); a named import from JSON (broken/json-named.mts, TS1544); the import is
  cached: changing the JSON file while the process runs is not seen (state from
  nodejs.org/api/esm "JSON modules" plus the 1.8.3 caching probe; no file-writing
  demo); a variable specifier (`import(name)`): works in Node.js, a bundler cannot
  know the file (1.8.7 and clinic).
- Mistake (step 7): treating the namespace as the default export:
  `const loadReport = await import("./report.mts"); loadReport()` (writer probes:
  expected TS2349 "This expression is not callable" or similar, and at run time
  `TypeError: ... is not a function`); fix: destructure the named export
  (`const { exportReport } = await import(...)`) or read `.default`.
  examples/1.8/broken/namespace-call.mts and examples/1.8/namespace-call.mts.
- Trade-offs: lazy loading moves cost from startup to first use (the first call is
  slower; errors appear later, at that call, so a missing file is found by a test of
  that path, not at startup); keep specifiers literal so tools can follow them;
  `import defer` and source-phase imports named once as TC39 proposals (README, not
  finished; writer verifies stage on the day) at most; in React the same idea is
  `lazy` (Section 2.7.6, forward reference).
- Performance/security/testing: no timing claims (Chapter 1.9); security: never build
  a specifier from user input (`import(\`./plugins/${name}.mts\`)` can load any module
  the process can read; use an allowlist `Map` of names to loaders); import attributes
  stop a JSON URL from running code; testing: test the lazy path itself (the first
  call), because static analysis and startup do not load it.
- Terms defined: dynamic `import()`; import attributes (with JSON modules); top-level
  `await` is 1.8.3's.
- Examples: lazy/ (main.mts, report.mts), tax-rates.json, tax-table.mts (and a tenant
  override JSON file), namespace-call.mts, broken/json-no-attr.mts,
  broken/json-named.mts, broken/namespace-call.mts.

### 1.8.5 CommonJS, require(esm) and interop

- Motivation: scenario (b); most of npm and many older services are CommonJS; Node.js
  26 lets CommonJS `require` an ES module, with one limit.
- Intuition: two power-plug standards in one building: an adapter works one way
  without trouble (ESM imports CommonJS), the other way now works too
  (`require(esm)`), but only for devices that do not need to warm up first (no
  top-level `await`).
- Definitions and internals:
  - **CommonJS** and **`require`** (defined here, row "CommonJS; `require`;
    `require(esm)`; interop"): `require(specifier)` loads, runs and caches a module
    synchronously and returns `module.exports`; the module wrapper (probe `object
    function object string string` and `5`); cache by resolved file name (two
    `require` calls return the same object, probe pattern); extensions mandatory in
    `require` for `.cts`/`.ts` files (nodejs.org/api/typescript). examples/1.8/cjs/
    price-list.cts and use-price-list.cts.
  - The table (section 1 rules): how Node.js decides a file's module system; **`"type"`**
    field; syntax detection (Stability 1.2). examples/1.8/type-field/commonjs/where.ts
    and type-field/module/where.ts (same content, different output: probe `CommonJS`,
    `ES module`), each folder with a package.json holding only `"type"`.
  - ESM importing CommonJS: default import is `module.exports`; named imports only for
    names found by static analysis (probe: `import { make } from "./dyn.cjs"` failed
    with `SyntaxError: Named export 'make' not found. ...` for a `module.exports =
    function`; writer reproduces with `.cts` files and checks whether the TS side
    allows the named import, else shows it in broken/ or states it); namespace keys
    include `'module.exports'` (probe `[ 'add', 'default', 'later', 'module.exports',
    'name' ]`). TypeScript's view (toolchain rules): the default import is typed as an
    empty module, so the demo goes through `unknown` (probe `2000`).
  - **`require(esm)`** (defined here): returns the namespace object synchronously
    (probe: `[Module: null prototype] { __esModule: true, default: 'def', hello:
    [Function: hello] }`); same object as `import` gives (probe `same object on the
    second require: true` and identity with the ESM namespace, run under plain Node.js);
    `"module.exports"` string export name (probe `[class Point] undefined`); fails with
    `ERR_REQUIRE_ASYNC_MODULE` when the graph has top-level `await` (step 7). Stable
    since 25.4.0; unflagged in 23.0.0/22.12.0/20.19.0 (version box). `createRequire`
    for `require` inside ESM (named; used in clinic item 2).
  - **interop** (defined here): the rules above, summarized; the **dual package
    hazard** (plain words; clinic item 2 shows it).
  - TypeScript and CommonJS (toolchain rules, one paragraph): `.cts` files use
    `require`/`module.exports`; TypeScript's `import x = require()`/`export =` are not
    erasable (broken/export-assign.cts: TS1294, probe; and Node.js's
    `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX`, probe); real types for CommonJS come from
    declaration files (Chapter 1.12).
- Smallest example: examples/1.8/cjs/price-list.cts (exports a function and a table
  with `module.exports`) and use-price-list.cts (requires it twice, prints a price,
  `same object: true`, and the wrapper's five parameters).
- Realistic: examples/1.8/cjs/legacy-report.cts: an "older reporting service" in
  CommonJS that `require`s an ES module examples/1.8/cjs/order-totals.mts (no
  top-level `await`) and prints totals; plus examples/1.8/cjs/esm-imports-cjs.mts: an
  ES module that imports price-list.cts (default import through `unknown`, namespace
  keys printed).
- What-ifs: reassigning `exports` instead of `module.exports` (writer probes: the
  importer sees `{}`); a CommonJS cycle returns a partial `module.exports` (probe
  `xb: a.a is A-early`, `xa: b.b is B`; copied as `.cts` files and re-run); a `.ts`
  file with ESM syntax in a `"type": "commonjs"` folder (writer probes: expected
  `SyntaxError` about `export`/`import`; paste the `grep`ped error line); the
  `"module.exports"` export name hiding named exports from `require` (probe
  `undefined`).
- Mistake (step 7): scenario (b): examples/1.8/cjs/settings.mts uses top-level
  `await` (simulated settings read), cjs/require-settings.cts requires it: probe
  `Error [ERR_REQUIRE_ASYNC_MODULE]: require() cannot be used on an ESM graph with
  top-level await. Use import() instead. To see where the top-level await comes from,
  use --experimental-print-required-tla.` (wrap with `fold -s -w 90`); symptom: the
  CommonJS service crashes when the ESM library gains a top-level `await` deep in its
  graph; diagnosis: `require` is synchronous and cannot wait; fix: remove the
  top-level `await` from library modules (export an `async` init function), or use
  `await import()` in the CommonJS caller (allowed in CommonJS, returns a promise).
- Trade-offs: ESM for new code (standard, static, works in browsers and bundlers,
  top-level `await`); CommonJS remains for legacy code and tools; publishing: ESM-only
  plus `require(esm)` (one copy, no hazard; needs Node.js 20.19+/22.12+, version box)
  versus dual builds with `import`/`require` conditions (1.8.6; two copies, the
  hazard); `createRequire` as a bridge, not a habit.
- Performance/security/testing: `require` is synchronous: a large CommonJS graph
  blocks the event loop while it loads (Section 1.6.2; acceptable at startup, not
  inside a request); security: `require.cache` lets any code replace a loaded
  CommonJS module's exports (ESM has no such table; named only, no demo); testing:
  test CommonJS consumers under plain Node.js: tsx, which runs `npm test` in
  acme-orders (Section 2.1.2), handles `require` itself and produced a second copy of
  the module in a prototype (`same?` `false` under tsx, `true` under `node`), which is
  why the lab's check runs `node` in a child process (1.8.8).
- Terms defined: CommonJS; `require`; `require(esm)`; interop. ("module" and the
  `"type"` field are part of this section's table; no separate row unless the writer
  adds one and logs it.)
- Examples: cjs/ (price-list.cts, use-price-list.cts, legacy-report.cts,
  order-totals.mts, esm-imports-cjs.mts, point.mts and require-point.cts,
  settings.mts, require-settings.cts, cycle-a.cts and cycle-b.cts, exports-reassign
  files), type-field/ (commonjs/package.json, commonjs/where.ts, module/package.json,
  module/where.ts), broken/export-assign.cts; examples/tsconfig.json `include` change
  (toolchain rules).

### 1.8.6 Module resolution and package.json exports and imports

- Motivation: scenario (a); every specifier the reader has written resolved without
  them thinking about it (`"./money.mts"`, `"node:test"`, `"react"`); a package must
  decide what is public.
- Intuition: a building's reception desk: visitors ask for a department by name
  (bare specifier) and reception sends them only to public floors (`exports`); staff
  use internal extension numbers that mean nothing outside (`imports`, `#`).
- Definitions and internals:
  - **module specifier** (defined here, row "module specifier; module resolution
    (runtime); package.json `exports` and `imports`") and the table of kinds (section 1
    rules).
  - **module resolution (runtime)** (defined here): Node.js's ESM resolver turns a
    specifier and the importing file's URL into a file URL: relative and absolute as
    written (no extension added, no `index` lookup: TS2835 and
    `ERR_MODULE_NOT_FOUND`, step 7); `node:` built-ins; `#` through the nearest
    package.json `imports`; bare names through `node_modules` folders upward, then
    the package's `exports` (or `main`). TypeScript checks the same rules for the
    project's tsconfig (Chapter 1.12, one clause). `import.meta.resolve` shows the
    result without loading (paths printed relative to the repository with
    `path.relative`, glossed, or with `sed`).
  - **`exports`** (defined here): `"."` and subpaths, subpath patterns, conditional
    exports (`import`, `require`, `node`, `default`; `types` named, Chapter 1.12),
    first match wins; encapsulation: anything not listed fails with
    `ERR_PACKAGE_PATH_NOT_EXPORTED` (probe in the lab prototype; writer reproduces in
    examples); tsc reports a literal deep import as TS2307 (probe), so the runtime test
    uses a variable specifier.
  - **`imports`** (defined here): `#` aliases, private to the package, may map to
    external packages and use conditions; the Node.js replacement for tsconfig
    `paths`, which type stripping does not rewrite (nodejs.org/api/typescript "Path
    aliases"); `#/` prefixes allowed since 25.4.0/24.14.0 (version box; the book uses
    `#lib/*`).
  - Self-reference: inside a package with `exports`, its own name resolves through
    `exports` (nodejs.org/api/packages "Self-referencing a package using its name").
  - Type stripping refuses files under `node_modules`
    (`ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING`; probed in a scratch folder because
    node_modules is gitignored; stated from nodejs.org/api/typescript "Type stripping
    in dependencies"; `--experimental-strip-private-modules` named): a package that
    others install must ship JavaScript, which is one reason the lab builds a bundle.
- Smallest example: examples/1.8/money-kit/ (its own package.json: `"name":
  "money-kit"`, `"type": "module"`, `"exports": { ".": "./src/index.mts", "./format":
  "./src/format.mts" }`, `"imports": { "#internal/*": "./src/internal/*" }`), with
  src/index.mts, src/format.mts, src/internal/round.mts; money-kit/demo.mts imports
  `"money-kit"` and `"money-kit/format"` by self-reference and prints; resolve.mts
  prints where three specifiers resolve.
- Realistic: money-kit/deep-import.mts: a consumer reaching for
  `money-kit/src/internal/round.mts` (variable specifier) gets
  `ERR_PACKAGE_PATH_NOT_EXPORTED` (printed from the caught error's `code`); and a
  conditional `exports` entry (`"./legacy": { "import": "./src/legacy.mts",
  "require": "./src/legacy.cts" }`) shows which file each system gets (sets up clinic
  item 2; writer may move it there and log).
- What-ifs: removing the extension (step 7); `exports` without `"./package.json"`
  blocks tools that read it (one clause; the lab lists it); condition order with
  `default` first (writer probes: `default` wins for both systems); a `#` specifier
  used from outside the package (writer probes the error code, expected
  `ERR_PACKAGE_IMPORT_NOT_DEFINED`; state what the run shows).
- Mistake (step 7): a relative import without the file extension (habit from
  CommonJS and bundlers): examples/1.8/broken/no-extension.mts gives TS2835
  "Relative import paths need explicit file extensions in ECMAScript imports when
  '--moduleResolution' is 'node16' or 'nodenext'. Did you mean './target.mjs'?"
  (probe; the suggestion says `.mjs` although the book writes `.mts`: one sentence,
  Chapter 1.12) and at run time `Error [ERR_MODULE_NOT_FOUND]: Cannot find module
  '<path>/target' imported from <path>/no-extension.mts` (sed'ed; a runnable copy
  the runtime half runs the broken/ file itself with `node`, which strips types and
  does not type-check);
  fix: write the extension (`./target.mts`).
- Trade-offs: an explicit `exports` map makes every unlisted file private (good for
  refactoring, breaking for consumers who reached in: adding `exports` is a
  breaking change for them); a few subpath entries versus one `"."` (tree shaking
  makes one entry cheap for bundled consumers, 1.8.7); `imports` aliases versus
  relative paths (shorter, stable when files move, but one more indirection to read);
  package maps (Node.js 26.4.0, Experimental) named at most.
- Performance/security/testing: resolution walks folders and reads package.json files
  (cached; no timing claims); security: `exports` hides internals from honest
  consumers but is not access control (code can read any file it can open); a
  dependency's name can be typo-squatted (supply-chain risk named; Chapter
  8.12); testing: a test that imports the package by name tests the
  public entry points as consumers will (the lab).
- Terms defined: module specifier; module resolution (runtime); package.json `exports`
  and `imports`.
- Examples: money-kit/ (package.json, src/index.mts, src/format.mts,
  src/internal/round.mts, src/legacy.mts, src/legacy.cts, demo.mts, resolve.mts,
  deep-import.mts), broken/no-extension.mts and its target.

### 1.8.7 Bundling: bundles, chunks, tree shaking and source maps

- Motivation: scenarios (d) and (e); Section 2.1.7 ran `vite build` for the web app;
  the core needs JavaScript output that other services can install (1.8.6), with only
  the code they use, and stack traces that point at the source.
- Intuition: packing for a trip: the bundler reads your list of outfits (the module
  graph from the entry), packs only what the outfits use (tree shaking), puts the
  ski gear in a separate bag you fetch only on a ski day (a chunk), and keeps a packing
  list that says which item came from which drawer (the source map).
- Definitions and internals:
  - **bundler**, **bundle**, **chunk** (defined here; rows moved from 2.7.6): the
    bundler starts at the entry module, follows static imports into one output file
    (the bundle) and makes each dynamic `import()` target its own file (a chunk)
    loaded on first use (code splitting: Section 2.7.6, forward reference). Vite 8
    bundles with Rolldown and transforms and minifies with Oxc (named; vite.dev).
    Figure 1.8.2. Why bundle for Node.js at all: ship JavaScript (no type stripping
    under node_modules), one file to load, dead code removed, syntax lowered for an
    older target; why not: debugging the output, a build step; for browsers the reasons
    are stronger (request count, size; Section 2.1.7).
  - Library mode: `build.lib` (`entry`, `formats: ["es"]`, `fileName`), `outDir`,
    `target`, `minify`, `sourcemap`, `rolldownOptions.output.chunkFileNames`
    (vite.dev/config/build-options; `rollupOptions` is the deprecated alias). Vite's
    docs call library mode browser-oriented and point to tsdown or Rolldown for
    non-browser libraries (vite.dev/guide/build "Library Mode", "Advanced Usage"): one
    sentence; the book uses Vite because the project already has it (Part plan) and
    the output runs in Node.js (probes).
  - `build.target`: lowers syntax, does not add APIs (probe: `node22` lowered `await
    using` into an Oxc helper, `usingCtx` 6 matches; `node24` kept it; default
    `baseline-widely-available` is `chrome111, edge111, firefox114, safari16.4,
    ios16.4` for Vite 8, docs); `Temporal` or `Error.isError` are not polyfilled.
  - **tree shaking** (defined here): unused exports are left out, possible because
    ESM imports and exports are static (1.8.2); examples/1.8/shaking/ (main imports one
    of two functions from `lib/format.mts`; the bundle has only the used one; probe
    pattern).
  - **`sideEffects`** (defined here): a module whose body does something on import
    (registers a plugin, logs, patches a global) must be kept even if none of its
    exports is used; `"sideEffects": false` in a package.json lets the bundler drop
    such imports (probe: `register: plugin registered` was in the bundle and printed
    by `node dist/main.js`, and was gone with `{ "sideEffects": false }` in
    `lib/package.json`); an array lists the files that do have side effects;
    `/* @__PURE__ */` named (it appears in minified output).
  - **source map** (defined here): `build.sourcemap: true` writes `.map` files and a
    `//# sourceMappingURL=` comment; Node.js uses them with `--enable-source-maps`
    (probe on the lab bundle: `at parseMoney (file://dist/core/index.js:28:28)` became
    `at parseMoney (src/domain/money.mts:44:29)` after `sed`; the examples version
    is shaking/ or a small `sourcemap/` folder, writer probes); browsers' dev tools
    read them too (one clause); shipping maps publicly exposes source (security).
  - Content hash in file names (probe: `heavy-7WBghemX.js`, stable across rebuilds of
    the same input): browsers cache hashed files forever because a change gives a new
    name (Section 2.1.7's web/dist/); a Node.js library does not need it (the lab
    uses `[name].js`).
- Smallest example: examples/1.8/shaking/ (vite.config.mts, main.mts,
  lib/format.mts, lib/register.mts, lib/package.json added in the what-if or in a
  copy folder `shaking-pure/`, writer decides and logs); build, `cat` the output, run
  it with `node`.
- Realistic: examples/1.8/split/ (an entry with a dynamic `import()` of a heavy
  report module): `npx vite build examples/1.8/split | grep dist/` (probe: `split/
  dist/heavy-7WBghemX.js 0.09 kB ...`, `split/dist/main.js 0.18 kB ...`; the writer's
  own folder will have its own hash: paste the real one) and `grep -n "import("` on
  the entry output showing the chunk's file name; `node` runs the bundle.
- What-ifs: default target (the `usingCtx` helper appears: `grep -c usingCtx`, writer
  probes on an example that uses `await using`); `minify: true` (names shortened,
  whitespace kept in lib `es` format: a two-line `head` of the output); no
  `sourcemap` (stack trace points at the bundle); a variable dynamic import (writer
  probes what Vite 8 does with `import(name)`: a warning or left as-is; the file is not
  copied to dist; state only what the run shows); `sideEffects: false` (step 7).
- Mistake (step 7): `"sideEffects": false` drops a side-effect import that mattered:
  examples/1.8/shaking/ with `import "./lib/register.mts";` and `lib/package.json`
  `{ "sideEffects": false }`: the bundle no longer prints `register: plugin
  registered` (probe); symptom: works with `node main.mts`, a plugin is missing in the
  bundled build (same class of bug: a CSS or polyfill import dropped); diagnosis: the
  field promised "no side effects"; fix: `"sideEffects": ["./register.mts"]` (writer
  probes the exact path form Rolldown accepts and pastes the run) or keep the module
  out of the `false` promise.
- Trade-offs: bundle a library or not (Node.js consumers can run plain ESM; bundling
  helps when you ship TypeScript sources, want one file or must lower syntax; it hides
  module boundaries and makes debugging need maps); one bundle versus chunks (startup
  cost versus an extra load on first use); `minify` for libraries usually off (consumers
  minify their app; readable stack traces); hashed names for browsers, stable names
  for packages; Vite library mode versus a dedicated library bundler (tsdown/Rolldown
  named, vite.dev).
- Performance/security/testing: sizes only from Vite's own report, and only for fixed
  example inputs (no timing claims; gzip size glossed); security: source maps
  published with a web app reveal the source (choose `hidden` maps or keep them
  private: `'hidden'` named from vite.dev); a bundle includes its dependencies' code,
  so their vulnerabilities ship inside it (supply chain, Chapter 8.12); testing: test the
  source with node:test and smoke-test the built output once (the lab runs the bundle
  with `node -e`), never import build output in unit tests (Part plan constraint).
- Terms defined: bundler; bundle; chunk; tree shaking; `sideEffects` field; source
  map. Glossary: rows "bundle" and "chunk" move from 2.7.6 to 1.8.7 (section 2).
- Examples: shaking/ (vite.config.mts, main.mts, lib/format.mts, lib/register.mts,
  lib/package.json), split/ (vite.config.mts, main.mts, report.mts), a folder for the
  target and source-map what-ifs (writer names it, for example lowering/); built
  output stays in each folder's dist/ (gitignored).

### 1.8.8 Guided lab: the core's public API, package entry points and bundle

- Matches part-01.md section 6 row 1.8: creates acme-orders/src/index.mts,
  src/orders/export-csv.mts, the core build config acme-orders/vite.core.config.mts
  and tests; changes acme-orders/package.json (`exports`, `imports`, `build:core`
  script). Clarifications in section 3: no .gitignore change (the root rule `dist/`
  already ignores acme-orders/dist/); acme-orders/tsconfig.json `include` gains
  `"src/**/*.cts"` and `"vite.core.config.mts"` so `npm run typecheck` checks the build
  config (Part plan constraint) and the CommonJS consumer; three src/orders/ modules
  switch their `../lib/` imports to `#lib/`; a CommonJS consumer file
  src/cjs-consumer.cts. Needs Chapters 1.1-1.7's modules (money.mts, pricing.mts,
  order.mts, errors.mts, lock.mts, import-orders.mts). Nothing under acme-orders/web/
  is touched; no install (Vite 8.3.8 is already an acme-orders devDependency).
- Steps (each with code and real output):
  (1) the problem in prose (scenarios a, b, d; Section 1.8.6's "type stripping does not
  run under node_modules");
  (2) package.json: `exports` (`"."` -> `"./src/index.mts"`, `"./package.json"`) and
  `imports` (`"#lib/*": "./src/lib/*"`); why `exports` points at the TypeScript source
  (consumers inside this repository run it with type stripping; installed consumers get
  the bundle, step 6); switch the 8 `../lib/` import lines in import-orders.mts,
  order.mts and pricing.mts to `#lib/` (one `grep -n "#lib/" src/orders/*.mts` output);
  `npm test` still passes (count unchanged at that point: 178);
  (3) src/orders/export-csv.mts (`ordersToCsv(orders: readonly Order[]): string`, header
  `id,tenant,status,currency,subtotal_minor`, RFC 4180 quoting of a field that contains
  a comma, a quote or a line break) and src/orders/export-csv.test.mts;
  (4) src/index.mts: the public API (explicit named re-exports, `export type` for
  types) and `exportOrdersCsv`, which loads export-csv.mts with `await import()` on
  first use; src/index.test.mts imports `"acme-orders"` by self-reference;
  (5) src/cjs-consumer.cts and the test that runs it with plain `node`; tsconfig.json
  `include` change (one clause: "the files `tsc` checks; Chapter 1.12");
  (6) vite.core.config.mts and `build:core`; `npm run build:core` (output pasted with
  "sizes and time vary as the core grows"), `ls dist/core` (`export-csv.js`,
  `export-csv.js.map`, `index.js`, `index.js.map`), `grep -n 'await
  import("./export-csv.js")' dist/core/index.js` (the chunk is loaded lazily), `grep -c
  "function allocate" dist/core/index.js` -> `0` (tree-shaken: `allocate` is not
  exported by index.mts), `grep -c "await using" dist/core/index.js` -> `1` (target
  `node26` kept the syntax); `node -e "..."` requiring the bundle (CommonJS loads the
  built ESM through `require(esm)`, no type stripping involved; prints `typeof
  core.exportOrdersCsv`, expected `function`; the prototype printed the key count,
  `13`, which later chapters may change, so the writer prints the type instead);
  `git check-ignore -v dist/core/index.js` (the root rule; writer pastes the real line,
  expected `../.gitignore:3:dist/	dist/core/index.js`);
  (7) `npm test` and `npm run typecheck` in acme-orders/ (real output; the count rises
  from 178, the count after Chapter 1.7, by the new tests; durations vary),
  `npm run build:web` still builds (web/ untouched; one line), and `npm run
  typecheck:examples` at the root.
- API (prototype-verified shape, section 6; the writer may refine names and logs
  changes):
  - src/index.mts: header comment (the public API of the domain core; everything not
    exported here is internal and may change). Re-exports, named: `Order` and types
    `OrderSnapshot`, `OrderStatus` (order.mts); `money`, `parseMoney`, `addMoney`,
    `formatMoney` and type `Money` (money.mts); `createPricer` (pricing.mts; plus the
    types its callers need, writer checks with tsc: `PricingPolicy`, `PricerDeps`,
    `Pricer`, `Quote`, `PricedLine`); `importOrders`, `importFromSupplier`,
    `ImportError` and type `ImportOptions` (import-orders.mts); `AppError`,
    `ValidationError` and type `ErrorCode` (`#lib/errors.mts`); `KeyedLock`
    (`#lib/lock.mts`); types `SupplierFeed`, `FeedPage` (supplier-feed.mts) as needed
    by `importOrders`' signature. Own function: `export async function
    exportOrdersCsv(orders: readonly Order[]): Promise<string>` with
    `const { ordersToCsv } = await import("./orders/export-csv.mts");`. Runtime exports
    in the prototype: 13 (`AppError`, `ImportError`, `KeyedLock`, `Order`,
    `ValidationError`, `addMoney`, `createPricer`, `exportOrdersCsv`, `formatMoney`,
    `importFromSupplier`, `importOrders`, `money`, `parseMoney`; namespace keys in this
    sorted order, probe). The writer may add exports a Part 04 server will clearly need
    (for example `createTenantOrderNumbers`, `createSupplierFeed`) and logs the list.
    No top-level `await` anywhere in the graph (comment says why: `require(esm)`).
  - src/orders/export-csv.mts: `ordersToCsv` (prototype: a `field(value)` helper that
    quotes when `/[",\n]/` matches, doubling quotes; rows joined with `\n`, final
    newline). Writer adds `\r` to the quoting pattern if it follows RFC 4180 exactly
    and logs. CSV formula injection named in one sentence (inline explanations).
  - src/cjs-consumer.cts: `const core: unknown = require("acme-orders");` twice; checks
    with `typeof`/`in` (no `as`); prints lines that do not depend on how many exports
    the core has (later chapters may add some): `same object on the second require:
    true`, `exportOrdersCsv is a function`, and one CSV line produced through the
    required API if the writer can do it without constructing a class through
    `unknown` (toolchain rules: TS2351), otherwise the two lines.
  - vite.core.config.mts (prototype):
    `build: { outDir: "dist/core", target: "node26", minify: false, sourcemap: true,
    lib: { entry: "src/index.mts", formats: ["es"], fileName: "index" },
    rolldownOptions: { output: { chunkFileNames: "[name].js" } } }` with comments
    (target: Node.js 26 runs `await using` natively, so nothing is lowered; no minify:
    consumers minify their apps and stack traces stay readable; `[name].js`: a
    library's files are not cached by browsers, so no hash). Vite prints `building
    client environment for production...` (library mode is browser-oriented; one
    clause from vite.dev). The bundle has no `node:` imports (the core uses none), so
    no externals are needed; a comment names `rolldownOptions.external` for when
    Chapter 1.12 adds Zod (part-01.md row 1.12; the 1.12 plan decides whether to
    bundle or externalize it: note logged in course/decisions.md).
  - package.json: `"exports": { ".": "./src/index.mts", "./package.json":
    "./package.json" }`, `"imports": { "#lib/*": "./src/lib/*" }` (placed after
    `"type"`), script `"build:core": "vite build --config vite.core.config.mts"`
    (`--config` glossed).
  - Tests (prototype: 4 in src/index.test.mts; the writer adds export-csv tests, at
    least 2): the public API's runtime export names equal the expected sorted list
    (a contract: adding or removing an export is a deliberate change that updates this
    test); `exportOrdersCsv` of one order with a SKU containing a comma returns the
    exact CSV (prototype: `id,tenant,status,currency,subtotal_minor\nA-1,t1,draft,EUR,
    300\n`); a deep import `acme-orders/src/lib/retry.mts` (variable specifier, because
    tsc rejects the literal with TS2307) rejects with `{ code:
    "ERR_PACKAGE_PATH_NOT_EXPORTED" }`; the CommonJS consumer: `execFileSync(
    process.execPath, [join(import.meta.dirname, "cjs-consumer.cts")], { encoding:
    "utf8" })` returns the exact lines (prototype passed under `npm test`; tsx is not
    passed to the child, probe: the child printed `same object ... true`;
    `import.meta.dirname` works under tsx, probe); export-csv: quoting of comma, quote
    and line break; header only for no orders.
- Prototype result: `npm test` 182 (178 + 4) and `npm run test:compiled` 182,
  `npm run typecheck`, `npm run build:web`, `npm run build:web:profiling` and
  `npm run typecheck:examples` passed; deleted afterwards (section 6).
- The text says what this lab does not solve (two or three sentences): the package is
  not published (npm publishing, versioning and lockfiles are outside this book;
  release pipelines: Chapter 10.10); no type declarations ship with the bundle
  (declaration emit: Chapter 1.12, part-01.md row 1.12 `build:types`); the web app
  still has its own copies of money helpers (the Part 01 review's refactor note,
  part-01.md section 1).
- Terms defined: none (public API glossed).

### 1.8.9 Common mistakes and debugging clinic

- New material only (core sections own: assigning to an import, the TDZ cycle,
  namespace-as-default, `ERR_REQUIRE_ASYNC_MODULE`, the missing extension, the dropped
  side-effect import). Each with broken code, real output, symptom, diagnosis, fix:
  1. CommonJS habits in an ES module: examples/1.8/clinic-commonjs-habits.mts uses
     `__dirname` and `require` to read a JSON file; tsc is silent (the globals come
     from @types/node, probe), Node.js stops at the first one: `ReferenceError:
     __dirname is not defined in ES module scope` (probe; grep the line). Diagnosis:
     ESM has no module wrapper (1.8.5). Fix (clinic-commonjs-habits-fixed.mts):
     `import.meta.dirname`, and an `import ... with { type: "json" }` or
     `createRequire(import.meta.url)` when a CommonJS-only package must be required.
  2. Two copies of one module (dual package hazard): examples/1.8/dual/ (package.json
     `"name": "dual-demo"` with `exports` `{ ".": { "import": "./errors.mts",
     "require": "./errors.cts" } }`; hazard.mts imports `AppError` and `createRequire`s
     the same package): probe printed `false false` (an error made by the CommonJS copy
     is not `instanceof` the ESM class; the two classes differ). Writer builds the
     error through an exported factory function, not `new` on an `unknown` value
     (TS2351). Symptom: `instanceof AppError` checks fail only for errors from the
     CommonJS consumer. Diagnosis: two files, two module records. Fix: one
     implementation: point both conditions at the ESM file (`require(esm)` loads it,
     probe `true true` expected; writer runs it) or make the CommonJS file a thin
     re-export of the ESM one; test with `Error.isError`/`code` instead of
     `instanceof` across boundaries (back to Section 1.7.2). One clause: the lab's
     CommonJS check runs plain `node` because tsx's own `require` produced exactly
     this second copy in the prototype.
  3. "The stack trace points into the bundle": examples/1.8/sourcemap/ (or the 1.8.7
     what-if folder): an error thrown from bundled code, printed with `error.stack`'s
     first two lines and `sed "s|$PWD/||g"`: without `--enable-source-maps` the frame
     is `dist/...js:<line>:<col>`, with it the source file and line (probe on the lab
     bundle in section 6; writer reproduces in examples). Diagnosis: the output is
     generated code; the map translates. Fix: `sourcemap: true` and
     `--enable-source-maps` (or `NODE_OPTIONS`, named) in production; keep maps out of
     public web roots.
  4. Debugging method: print the namespace keys (`Object.keys(ns)`) to see what a
     module really exports; `import.meta.resolve(specifier)` and
     `require.resolve(specifier)` to see which file a specifier picks; `node
     --trace-require-module=all` (writer checks the flag's accepted values in
     nodejs.org/api/cli and probes it) and `--experimental-print-required-tla` for
     `require(esm)` problems; `grep` the bundle for a function name to check tree
     shaking; read the bundler's warnings. examples/1.8/clinic-inspect.mts.
- Examples: clinic-commonjs-habits.mts (+ fixed), dual/ (package.json, errors.mts,
  errors.cts, hazard.mts, and the fixed variant), sourcemap/ (vite.config.mts,
  main.mts, the module that throws), clinic-inspect.mts (writer may rename; logs).
- Terms defined: none.

### 1.8.10 Exercises

- Six exercises, two per tier, in prose inside `::: exercise` callouts (no code or
  output in the section); solutions in 1.8.14, files in examples/1.8/solutions/
  (self-contained; tests run with `node --test`; a solution module exports only, any
  demo in a `*-demo.mts` file). Every exercise that fixes or extends given code names
  its starter file or folder in examples/1.8/exercises/ and tells the reader to copy
  it into solutions/. Starter files are type-checked by typecheck:examples (or are in
  a broken/-style folder if they cannot be, writer logs), run, and print the buggy
  behavior the Answer Key shows.
  - Guided 1 (fix): examples/1.8/exercises/ex-esm-config.mts reads
    `exercises/tenant-defaults.json` with `require` and builds the path from
    `__dirname`; it type-checks and crashes (`ReferenceError: __dirname is not defined
    in ES module scope`, captured with grep). Fix it with an import attribute (or
    `import.meta.dirname` plus `readFileSync`, glossed), export `tenantDefaults()`, and
    test the values (solutions/ex-esm-config.mts + test). Starter named.
  - Guided 2 (extend): examples/1.8/exercises/ex-lazy-invoice/ (main.mts and a
    `pdf-invoice.mts` module whose body records `invoice module loaded` in a shared
    `load-log.mts` array and prints it): the starter imports it statically, so the
    log shows it loaded before any invoice was requested. Extend `renderInvoice(order)`
    to load it with `import()` on first use; tests check that the log is empty after
    importing main and has one entry after two calls (solutions/ex-lazy-invoice/ +
    test). Starter named.
  - Independent 1 (write): a small package folder `solutions/ex-units-pkg/` with
    package.json `name`, `type`, `exports` (`"."` and `"./format"`), `imports`
    (`#internal/*`); a test that imports it by self-reference, checks both entry
    points, and checks that a deep import rejects with
    `ERR_PACKAGE_PATH_NOT_EXPORTED` (variable specifier). No starter.
  - Independent 2 (write): an ES module `solutions/ex-discount.mts` that exports a
    function under the `"module.exports"` name (with the function also carrying its
    helpers as properties), and a CommonJS consumer `ex-discount-consumer.cts` that
    `require`s it and prints the result; the test runs the consumer with
    `execFileSync(process.execPath, ...)` and checks the output; a second check: a
    variant module with top-level `await` makes the consumer fail with
    `ERR_REQUIRE_ASYNC_MODULE` (stderr checked with `assert.throws` on
    `execFileSync`). No starter.
  - Challenge 1 (fix): examples/1.8/exercises/ex-cycle/ (orders.mts, customers.mts,
    tax.mts, main.mts in a cycle of three that crashes with a TDZ `ReferenceError` at
    startup only when main imports customers first; the starter prints the grep'ed
    error line and, for the other entry order, a working run). Break the cycle by
    moving the shared values to a new module, keep every export working, and add a
    test that imports each module first in its own child process or in separate test
    files (writer decides; each `node --test` file is its own process, Section 1.1.7).
    Starter named; solution folder solutions/ex-cycle/.
  - Challenge 2 (extend): examples/1.8/exercises/ex-shake/ (a "utils" library folder
    whose index exports one `default` object holding six helpers and has a top-level
    `registerFormats()` call, an app entry using one helper, and a vite.config.mts):
    the starter's bundle keeps all six helpers and the registration (the Answer Key
    shows `grep -c` counts). Extend it so the bundle keeps only the used helper: named
    exports, the registration moved into an explicit `init()` the app calls, and
    `sideEffects` set correctly; the solution's check is a node:test file that runs
    Vite's `build()` API (writer probes the API shape: `import { build } from "vite"`,
    `build({ root, logLevel: "silent" })` returning output) or reads the built file
    after `npx vite build` (writer decides and logs; tests must not import build
    output, so it reads it as text). Starter named; solution solutions/ex-shake/.
- Exercise solution notes for 1.8.14 are recorded in this plan by the 1.8.10 writer
  (each solution probed with a throwaway run; starter files kept). The notes quote only
  output that a saved file (starter, solution, test or demo) prints.

### 1.8.11 Interview questions

- 10 questions in `::: interview` callouts: bold numbered question, model answer, one
  follow-up question; follow-up answers (2-3 sentences) in 1.8.14. Ceiling 1,000 prose
  words including the heading and the "Follow-up notes" line. Length plan (as in
  1.5-1.7): question text at most 12 words, model answers 72-78 words, follow-ups at
  most 6 words, so ten callouts total about 940-980 words. Questions:
  1. How do ES modules and CommonJS differ?
  2. What is a live binding, and when does it matter?
  3. In what order do modules evaluate, and how often?
  4. What does top-level `await` change for importers?
  5. How do you find and break a circular dependency?
  6. Can CommonJS code load an ES module in Node.js today?
  7. What do package.json `exports` and `imports` do?
  8. What does a bundler do for a Node.js library?
  9. How does tree shaking work, and what defeats it?
  10. How would you publish a package for ESM and CommonJS users?
- No new examples; answers cite the chapter's example files by name. Follow-up notes
  for 1.8.14 are recorded in this plan under "Interview follow-up notes".

### 1.8.12 Self-check quiz

- 9 numbered short-answer questions, no answers here. 3 "what does this print"
  questions with code in examples/1.8/quiz/: q1-order/ (three modules plus main with
  logs, one import repeated; deterministic evaluation order); q4-live.mts with a small
  exporter (a named live binding, a `export default` snapshot and a namespace read
  after an increment); q7-dynamic.mts (a dynamic `import()` called twice plus a
  static import of the same module: how many times the body runs, and whether the two
  namespaces are `===`). Shown without output; real output (run five times) and answer
  notes recorded in this plan under "Quiz answer notes". Other questions: why
  `import "./x"` fails in Node.js ESM but worked with `require`; what `require` of a
  module with top-level `await` does; what `"type": "module"` changes for `.js` and
  `.ts` files and what it does not change for `.mts`/`.cts`; when Vite makes a chunk;
  why `"sideEffects": false` can break a plugin registration; why the lab's tests
  cannot import `acme-orders/src/lib/retry.mts`.

### 1.8.13 Summary, cheat sheet and further reading

- Summary paragraph of 1.8.2-1.8.8.
- Cheat sheet: one runnable, type-checked file examples/1.8/cheat-sheet.mts (plus a
  tiny silent helper module it imports, for example cheat-sheet-lib.mts, and the
  JSON file it imports) whose comments state the rules (named exports, imports are
  live and read-only; static imports load and evaluate before the body, depth first,
  once per URL; top-level `await` pauses importers, keep it out of libraries; break
  cycles with a third module; `import()` returns a promise of the namespace, use it
  for rarely used code, literal specifiers only; JSON needs `with { type: "json" }`;
  `.mts` is ESM, `.cts` is CommonJS, `.js`/`.ts` follow `"type"`; `require(esm)` works
  without top-level `await`; ESM has no `require`/`__dirname`: use
  `import.meta.dirname`/`createRequire`; write file extensions; `exports` defines the
  public API, `imports` the private `#` aliases; a bundler follows static imports into
  a bundle and dynamic ones into chunks, removes unused exports unless side effects
  forbid it, lowers syntax to the target, and writes source maps), with real output,
  deterministic. It copies (not imports) any helper from other example files.
- Further reading (fetch each on the day; list only pages that load; at most eight
  bullets; official docs and primary sources only): Node.js "Modules: ECMAScript
  modules" (nodejs.org/api/esm.html), "Modules: CommonJS modules" (including "Loading
  ECMAScript modules using require()", nodejs.org/api/modules.html), "Modules:
  Packages" (nodejs.org/api/packages.html); MDN "JavaScript modules" guide; MDN
  "import attributes" (or the `import` statement page's attributes section, writer
  checks which exists); ECMAScript specification, "Modules" section
  (tc39.es/ecma262, writer finds the section anchor); Vite "Building for Production"
  (vite.dev/guide/build, library mode); TypeScript handbook "Modules - Reference" or
  "Modules - Theory" (writer checks which page covers module formats; it is also
  Chapter 1.12's reading, so the writer may leave it to 1.12 and log). URLs in section
  6.

### 1.8.14 Answer Key

- 700-770 prose words: 9 quiz answers with explanations (quiz files re-run, output must
  match the plan notes; answers cite saved files only), all six exercise solutions
  with real output (files in examples/1.8/solutions/; the four starters named), 10
  interview follow-up answers of 2-3 sentences each. Insert code and output by script
  from the files and real runs. Show each solution's key lines with a `// excerpt:`
  header that is a verbatim substring of the file, and the filtered `node --test`
  output; say the full files are in examples/1.8/solutions/ (decision 2026-12-02,
  1.3.14).

## 2. Terms

Owned by this chapter (part-01.md section 3), with the defining section:

| Term | Section |
| --- | --- |
| module; ES module (ESM); `import`/`export`; live binding | 1.8.2 |
| module evaluation order | 1.8.3 |
| top-level `await` | 1.8.3 |
| circular dependency (modules) | 1.8.3 |
| dynamic `import()`; import attributes (`with { type: "json" }`) | 1.8.4 |
| CommonJS; `require`; `require(esm)`; interop | 1.8.5 |
| module specifier; module resolution (runtime); package.json `exports` and `imports` | 1.8.6 |
| bundler; bundle; chunk (bundle and chunk moved from 2.7.6) | 1.8.7 |
| tree shaking; `sideEffects` field; source map | 1.8.7 |

Glossary rows: the writer may split a combined Part-plan row into one row per term
(log it), for example "module", "ES module (ESM)", "`import` / `export`", "live
binding"; "CommonJS (CJS); `require`", "`require(esm)`", "interop (ESM and
CommonJS)"; "module specifier", "module resolution (runtime)", "package.json
`exports`", "package.json `imports` (`#` specifiers)"; "bundler", "tree shaking",
"`sideEffects` field", "source map". Additional rows allowed (writer decides and
logs): `import.meta` (1.8.2), JSON module (1.8.4), `"type"` field (1.8.5), dual package
hazard (1.8.9 glossed in 1.8.5; one row at 1.8.5), self-reference (1.8.6), library mode
(1.8.7). Glossed inline, no rows: module system, namespace object, entry module,
module graph, module map, async module, lazy loading, module wrapper, syntax detection,
bare specifier, subpath pattern, conditional exports (in the `exports` row), syntax
lowering, minify, content hash, dead code, public API, CSV injection.

Glossary handling (no meaning change):

- "bundle" and "chunk" (both "Defined in section" 2.7.6 today, refreshers that say
  "bundling is owned by Chapter 1.8"): the 1.8.7 writer rewrites both rows as the
  owning definitions with "Defined in section" 1.8.7, keeping every claim of the 2.7.6
  rows (bundle: the file or files a build tool such as Vite makes from your modules;
  chunk: one of several output files; Vite makes each dynamic `import()` target its own
  chunk, downloaded or loaded on first use; code splitting: Section 2.7.6) and adding
  what 1.8.7 teaches (static imports merged; tree shaking; content-hashed names for
  browsers). The text of Section 2.7.6 is not changed; the Part 01 review adds "(see
  Section 1.8.7)" to it and turns its two "Chapter 1.8" references into "Section
  1.8.7" and "Section 1.8.4" (logged in course/decisions.md now). This is the same
  procedure as "side effect" (decision 2026-12-01, Section 1.2.5).
- "code splitting" (2.7.6), "lazy (code-split components)" (2.7.6), "Vite (dev server,
  build)" (2.1.7) and "tsx" (2.1.2) stay with their owners and are not changed.
- Reference fixes ("Chapter 1.8" -> "Section 1.8.3"): `async`/`await` row (1.8.3
  writer); "explicit resource management; `using` / `await using`" row (1.8.3 writer).
- Rows that mention modules and stay as they are: "binding (`let`, `const`, `var`)"
  (imports create bindings), "scope (global, module, function, block)", "strict mode
  (JavaScript)" (always on in modules), "node:test" (each file in its own process).

Cross-referenced, not redefined: binding, hoisting, TDZ (Section 1.1.3); module scope
(Section 1.1.4); node:test, one process per file (Section 1.1.7); the shared counter and
module state (Sections 1.1.8, 1.1.11); side effect (Section 1.2.5); `setTimeout`
(Section 1.2.7); classes (Section 1.3.4); integer minor units and half-even rounding
(Sections 1.4.5, 1.4.8); `Map` (Section 1.5.3); the event loop and blocking (Section
1.6.2); promises (Section 1.6.3); `async`/`await` (Section 1.6.4); `code` on errors and
`Error.isError` (Section 1.7.2); `await using` (Section 1.7.7); the Chapter 1.7 lab's
modules (Section 1.7.8); tsx (Section 2.1.2); Vite and web/dist/ (Section 2.1.7); code
splitting and `lazy` (Section 2.7.6); the `--import` CSS hook (Section 2.11.6).
Forward: memory held by loaded modules (Chapter 1.9); narrowing (Chapter 1.10);
generics and type operators (Chapter 1.11); tsconfig module options, declaration files,
declaration emit, the `types` condition, type stripping in depth (Chapter 1.12); worker
threads (4.2); file system (4.5); child processes (4.9); HTTP caching (7.1); injection
(8.2); supply chain (8.12); CDNs (9.3); monorepos (9.10); release pipelines (10.10).
npm publishing and versioning are outside this book.

Not used at all: `export =`, `import x = require()`, declaration files, `declare`,
`@ts-` comments, `as` (other than `as const`), `!`, `satisfies`, generics, utility
types, `typeof` in types, module customization hooks (named only), `vm` modules,
`import.meta.main`, `import defer`, source-phase imports, package maps (named at most),
`--experimental-strip-private-modules` (named only), webpack/esbuild/tsdown/Rolldown
APIs (named only), npm publishing, workspaces, timing output, sizes of growing files.

## 3. Lab

Matches part-01.md section 6, row 1.8 (creates src/index.mts, src/orders/export-csv.mts,
the core build config + tests; changes package.json (exports, imports, script),
.gitignore (build output); needs 1.1-1.7). Needs from earlier:
acme-orders/package.json (`"type": "module"`, scripts `test` (tsx; glob
`{src,web}/**/*.test.*` matches the new tests), `typecheck` (`tsc && tsc -p web`),
`build:web`), Vite 8.3.8 in devDependencies (Section 2.1.7), the root `.gitignore`
(`dist/`), and src/ modules from Chapters 1.1-1.7 (money.mts, pricing.mts, order.mts,
import-orders.mts, supplier-feed.mts, errors.mts, lock.mts, retry.mts,
concurrency.mts, pipe.mts, read-only-view.mts).

Creates in acme-orders/:
- src/index.mts and src/index.test.mts.
- src/orders/export-csv.mts and src/orders/export-csv.test.mts.
- src/cjs-consumer.cts (run by a test with plain `node`).
- vite.core.config.mts (the core build config).
Changes: package.json (`exports`, `imports`, `build:core`); tsconfig.json (`include`
becomes `["src/**/*.mts", "src/**/*.cts", "vite.core.config.mts"]`);
src/orders/import-orders.mts, src/orders/order.mts, src/orders/pricing.mts (`../lib/`
-> `#lib/` in 8 import lines). Header comments `// file: acme-orders/...` as in earlier
labs. Build output dist/core/ is not committed.

Clarifications (not deviations):
1. .gitignore: no change. The root .gitignore already has `dist/`, which matches
   acme-orders/dist/ (probe: `git check-ignore -v` printed `.gitignore:3:dist/` for
   acme-orders/dist/core/index.js). The Part plan's ".gitignore (build output)" is met
   by showing that rule in the lab; adding a duplicate line would be noise.
2. The build config's location: acme-orders/vite.core.config.mts, next to package.json
   (where Vite configs normally live; acme-orders/build/ would be ignored by the root
   `build/` rule), added to tsconfig.json `include` so `npm run typecheck` checks it
   (Part plan constraint "must itself be type-checked by `npm run typecheck`", probed:
   passes with `vite` types under the root config). web/tsconfig.json and
   examples/tsconfig.json set their own `include`, so the change does not reach them
   (probed: `tsc -p web` and typecheck:examples pass). This is an `include` change,
   not a compiler-option change, so part-01.md's tsconfig constraint (options probed
   against web/ and examples/) is satisfied by the same probes.
3. `src/**/*.cts` in `include` and src/cjs-consumer.cts: the CommonJS consumer check
   is a `.cts` file (TypeScript, CommonJS, run by Node.js type stripping) executed by
   a test in a child process with plain `node`, because tsx's `require` hook loaded a
   second copy of the module in the prototype (`same? false`), which would test tsx,
   not `require(esm)`.
4. `#lib/*` is used by the three src/orders/ modules that import from src/lib/ and by
   src/index.mts; src/lib/ modules keep their relative `../orders/` type imports and
   tests keep relative imports (both forms work; the lab says when to prefer which).
5. `exports` points at the TypeScript source, not at dist/: inside this repository
   (later Parts' servers, tests) Node.js runs the source with type stripping; the
   bundle in dist/core/ is the artifact for consumers that install the package, which
   cannot run TypeScript from node_modules (1.8.6). Conditional exports for that case
   are taught in 1.8.6 and not added to acme-orders now (no consumer installs it yet).
6. The Part plan lists "a `build:core` script with `vite build` producing one bundle
   plus a lazily imported CSV-export chunk": the prototype's dist/core/ holds
   index.js (the bundle) and export-csv.js (the chunk) plus two `.map` files.
7. Tests never import dist/ (Part plan constraint): the bundle is smoke-tested in the
   lab text with `node -e` and `grep`, not in `npm test`.
8. The lab file name is 1.8.08-lab-core-package.md.

Prototype (section 6) ended with `npm test` 182 tests (178 + 4), `npm run
test:compiled` 182, `npm run typecheck`, `npm run build:web`, `npm run
build:web:profiling` and `npm run typecheck:examples` passing; it was deleted
afterwards and `npm test` returned to 178. `npm test` and `npm run typecheck` must pass
in acme-orders/; `npm run typecheck:examples` and `node scripts/check-book.mjs` at the
root; `npm run build:web` must still pass (package.json changed). acme-orders/README.md
gains one line for `npm run build:core` (writer adds it and logs); GUIDE.md section 3's
acme-orders command list gains the same line (writer adds it and logs).

## 4. Word budget

6,680 prose words (part-01.md section 7: 6,600 for 1.8; within 10%: 5,940-7,260, and
the 7,000 cap). Core sections 1.8.2-1.8.7 total 3,140 (500, 540, 460, 560, 520, 560;
1.8.7 raised from 520 by the chapter review, decisions.md 2026-12-03);
1.8.1 400; lab 540; clinic 320; exercises 240; interview 1,000 (10 questions,
72-78-word answers, short questions and follow-ups); quiz 140; summary 200; Answer Key
700 (floor; ceiling 770). Per-section budgets in section 1 are ceilings, with 10-20
words of slack left by each writer, so the chapter should land near 6,450-6,550
(Chapter 1.7, the same shape, planned 6,650). The chapter must land within 5,500-7,000
and within 10% of 6,600.

## 5. Versions (`::: version` box in 1.8.1)

From course/versions.md (part-01.md section 8): Node.js 26.14.0, TypeScript 6.0.3,
@types/node 26.6.6, tsx 4.23.15 (acme-orders `npm test` only), Vite 8.3.8 (pinned
2026-11-18, re-checked 2026-11-25: under 30 days old on 2026-12-03; installed in the
root and in acme-orders). No new pinned rows; one line added under course/versions.md
"Runtime facts" by this plan (module facts on Node.js 26.14.0, TypeScript 6.0.3 and
Vite 8.3.8).

Version facts for the box (each checked 2026-12-03; the writer checks each source again
on the day and drops a fact it cannot re-verify):

- ECMAScript editions (tc39/proposals finished-proposals.md "Expected Publication
  Year"): `import()` 2020, `import.meta` 2020, top-level `await` 2022, import
  attributes and JSON modules 2025 (both reached Stage 4 in October 2024). Modules
  themselves: ES2015 (the writer verifies the wording against the specification's
  introduction at tc39.es/ecma262). Import text, `import defer` and source-phase
  imports are not in a published edition (finished-proposals.md and README.md; writer
  re-checks if named).
- Node.js (nodejs.org/api history tables and stability indexes, fetched 2026-12-03):
  ES modules Stability 2 (stabilized in v15.3.0/v14.17.0/v12.22.0); top-level `await`
  unflagged in v14.8.0; import attributes and JSON modules no longer experimental in
  v23.1.0/v22.12.0/v20.18.3/v18.20.5, import assertions dropped in v22.0.0;
  `require(esm)` unflagged in v23.0.0/v22.12.0/v20.19.0, without warning since
  v23.5.0/v22.13.0/v20.19.0, "no longer experimental" since v25.4.0 (modules.md),
  `"module.exports"` interop export since v23.0.0/v22.12.0; syntax detection on by
  default since v22.7.0/v20.19.0, Stability 1.2 (release candidate); `#/` subpath
  imports since v25.4.0/v24.14.0; `import.meta.dirname`/`filename` added
  v21.2.0/v20.11.0, no longer experimental since v24.0.0/v22.16.0;
  `import.meta.resolve` Stability 1.2; `import.meta.main` added v24.2.0, Stability
  1.0; package maps added v26.4.0, Experimental; type stripping stable since
  v25.2.0/v24.12.0 and refuses files under node_modules (typescript.md). On 26.14.0:
  `process.features.require_module` is `true` (probe); a never-settling top-level
  `await` exits with code 13 (probe and esm.md).
- Vite 8.3.8 (vite.dev/guide/build "Library Mode" and vite.dev/config/build-options,
  fetched 2026-12-03; the pages document the current major, re-checked against 8.3.8
  runs): `build.lib` (`entry`, `formats`, `fileName`); `build.rolldownOptions`, with
  `build.rollupOptions` a deprecated alias; default `build.target`
  `'baseline-widely-available'` (`chrome111`, `edge111`, `firefox114`, `safari16.4`,
  `ios16.4` for Vite 8), transformed with Oxc; `build.minify` default `'oxc'` for
  client builds, and lib mode's `es` format keeps whitespace; `build.sourcemap` default
  `false`; library mode is described as browser-oriented, with tsdown or Rolldown
  suggested for non-browser libraries. Probes on 8.3.8: `target: "node22"` lowered
  `await using`, `"node24"` and `"node26"` kept it.
- TypeScript (release notes): import attributes 5.3; arbitrary module namespace
  identifiers (`export { x as "module.exports" }`) 5.6; `require()` of ES modules
  under `--module nodenext` 5.8. Probes with 6.0.3 under the acme-orders tsconfig:
  TS2835 (missing extension), TS1543/TS1544 (JSON imports), TS1286 and TS1294
  (CommonJS syntax), TS2632 (assigning to an import), TS2307 (a deep import outside
  `exports`).
- Browsers (MDN Baseline; the writer checks on the day and states only what the pages
  show): JavaScript modules and dynamic `import()` (expected widely available); import
  attributes and JSON modules (expected newly available, 2025); no claims from memory.

## 6. Verification notes

Checked on 2026-12-03 (Node.js 26.14.0 via `source /opt/nvm/nvm.sh && nvm use 26`,
TypeScript 6.0.3, tsx 4.23.15, Vite 8.3.8; probes in a temporary examples/zz-probe/
(type-checked by examples/tsconfig.json and by probe tsconfigs, with a broken/
subfolder using a copy of examples/1.7/broken/tsconfig.json), in the session's scratch
folder, and in acme-orders/, all deleted afterwards; acme-orders `npm test` back to
178 passing, `npm run typecheck` and `npm run typecheck:examples` passing; `git status`
clean before this plan was written):

- ESM basics: a module that imports a counter printed `counter: evaluating` before
  `a: body` although the `console.log` was written above the imports; `a: count 0`,
  `a: count after increment 1 1` (named import and namespace agree); assigning the
  import threw `TypeError: Assignment to constant variable.`;
  `Object.prototype.toString.call(ns)` `[object Module]`, prototype `null`.
  `export default count` versus `export { count as liveCount }` after `increment()`:
  `0 1`; namespace keys `Alpha,count,default,increment,liveCount,zeta` (sorted, capital
  first). tsc: TS2632 "Cannot assign to 'count' because it is an import." (plus TS6133
  for the unread import in the same file). `import.meta.dirname.endsWith(...)` and
  `import.meta.filename.endsWith(...)` `true true`, `typeof import.meta.url` `string`.
  A string export name (`export { Point as "module.exports" }`) type-checks.
- Loading: two static imports and two `import()` calls of one URL evaluated it once;
  `m1 === (await import(same))` `true`; a `?v=2` URL evaluated it again, `false`.
  Top-level `await` (30 ms timer) with a non-dependent sibling: `slow-config: start`,
  `sibling: runs`, `slow-config: ready`, `main: rate 2000`, identical in repeated runs.
  Never-settling top-level `await`: `Warning: Detected unsettled top-level await at
  file://examples/zz-probe/tla/stuck.mts:1` (after `sed "s|$PWD/||g"`), source line
  echoed, `exit code: 13`. Top-level `await using`: `module body runs`, `released at
  module end`; tsc accepts it. ESM cycle: `cb: start`, `cb: ReferenceError: Cannot
  access 'a' before initialization`, `ca: start`, `ca: b is B`. CommonJS cycle: `xb:
  a.a is A-early`, `xa: b.b is B`. Top-level `this`: `undefined` in ESM, `module.exports`
  in CommonJS.
- Dynamic import and attributes: `import tax from "./tax.json" with { type: "json" }`
  ran (`2001` for `rateBps + 1`); without the attribute: `TypeError
  [ERR_IMPORT_ATTRIBUTE_MISSING]: Module "file:///.../tax.json" needs an import
  attribute of "type: json"`; tsc TS1543 "Importing a JSON file into an ECMAScript
  module requires a 'type: "json"' import attribute when 'module' is set to
  'NodeNext'." and TS1544 "Named imports from a JSON file into an ECMAScript module are
  not allowed when 'module' is set to 'NodeNext'." Assigning a namespace from
  `await import(...)` to `number`: TS2322 with an absolute path in the message.
- CommonJS and interop: `require("./esm.mjs")` returned `[Module: null prototype] {
  __esModule: true, default: 'def', hello: [Function: hello] }`; in CommonJS `typeof
  exports, require, module, __filename, __dirname` `object function object string
  string`, `arguments.length` `5`. `require` of a module with top-level `await`:
  `Error [ERR_REQUIRE_ASYNC_MODULE]: require() cannot be used on an ESM graph with
  top-level await. Use import() instead. To see where the top-level await comes from,
  use --experimental-print-required-tla.` and `code: 'ERR_REQUIRE_ASYNC_MODULE'`.
  `"module.exports"` export: `[class Point] undefined`. ESM importing CommonJS
  (`exports.add`, `exports.name`, `module.exports.later`): `3 legacy { add: ..., name:
  'legacy', later: 1 } [ 'add', 'default', 'later', 'module.exports', 'name' ]`; named
  import of a `module.exports = function`: `SyntaxError: Named export 'make' not found.
  The requested module './dyn.cjs' is a CommonJS module, which may not support all
  module.exports as named exports.` ESM syntax in a `.js` file under `"type":
  "commonjs"`: `SyntaxError: Unexpected token 'export'`; a `.js` file with ESM syntax
  and no package.json: ran as ESM. `require` of an `.mts` file worked (type stripping
  plus `require(esm)`); an `.mts` importing a `.cts` (`module.exports = {...}`) got the
  object as default. `.ts` with the same content: `CommonJS` under `"type":
  "commonjs"`, `ES module` under `"type": "module"`; tsc agrees (no errors). TypeScript:
  `.cts` with `import x = require()` TS1294, with `import { x } from` TS1286, with
  `export =` TS1294 and Node.js `SyntaxError [ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX]:
  TypeScript export assignment is not supported in strip-only mode`; `import type` +
  `require` passes; an ESM default import of a `.cts` is typed as an empty module
  (TS2322/TS2339 on use); through `unknown` with `typeof`/`in` checks it printed `2000`.
  `typeof x.AppError === "function"` then `new x.AppError()`: TS2351. Dual package
  (`import`/`require` conditions to two files): `false false`. A `.mts` file using
  `require` or `__dirname`: tsc silent; `ReferenceError: require is not defined in ES
  module scope, you can use import instead`; `ReferenceError: __dirname is not defined
  in ES module scope`. A `.mts` package under node_modules: `Error
  [ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING]: Stripping types is currently
  unsupported for files under node_modules, for "file:///.../i.mts"`.
- Resolution: a relative import without extension: tsc TS2835 "... Did you mean
  './target.mjs'?"; Node.js `Error [ERR_MODULE_NOT_FOUND]: Cannot find module
  '<path>/target' imported from <path>/noext.mts`. Self-reference `"acme-orders"` and
  `#lib/*` (pattern `./src/lib/*`, specifiers ending in `.mts`) resolve in Node.js,
  tsx, tsc (nodenext) and Vite; a deep import `acme-orders/src/lib/retry.mts`: tsc
  TS2307, run time `ERR_PACKAGE_PATH_NOT_EXPORTED`. A nested package.json with `name`
  and conditional `exports` in an examples folder resolved by self-reference in Node.js
  and tsc.
- Bundling (Vite 8.3.8): lib mode with `formats: ["es"]` from the repository root with
  `npx vite build examples/zz-probe/split` (config found in the folder): `vite v8.3.8
  building client environment for production...`, `✓ 3 modules transformed.`,
  `examples/zz-probe/split/dist/heavy-7WBghemX.js  0.09 kB │ gzip: 0.10 kB`,
  `examples/zz-probe/split/dist/main.js  0.18 kB │ gzip: 0.16 kB`, `✓ built in 27ms`;
  a second build printed the same names and sizes; `node dist/main.js` printed `heavy
  ran` (top-level `await` in the entry, target `esnext`). Tree shaking: the unused
  export was absent; a side-effect module's `console.log` stayed and ran (`register:
  plugin registered`, `12.50`); with `{ "sideEffects": false }` in the lib folder's
  package.json it was gone. Vite's output separates columns with `│`, a box-drawing
  character; the style guide forbids those only in diagrams, and Sections 2.1.7 and
  2.8.7 already paste Vite output with it, so pasted output keeps it.
- Lab prototype (acme-orders, deleted): package.json `exports`/`imports`/`build:core`,
  `#lib/` in import-orders.mts, order.mts, pricing.mts; src/index.mts (13 runtime
  exports), src/orders/export-csv.mts, src/index.test.mts (4 tests), src/
  cjs-consumer.cts, vite.core.config.mts, tsconfig.json `include` with `src/**/*.cts`
  and `vite.core.config.mts`. `npm run build:core` with the first config (no target,
  minify default): `dist/core/export-csv-BAcCU-fA.js 0.41 kB`, `dist/core/index.js
  11.01 kB`, identifiers shortened (`function t(t, n)`), and the Oxc `usingCtx` helper
  inlined for `await using`. With `target: "node26"`, `minify: false`, `sourcemap:
  true`, `chunkFileNames: "[name].js"`: `✓ 13 modules transformed.`,
  `dist/core/export-csv.js 0.48 kB │ gzip: 0.30 kB │ map: 1.05 kB`, `dist/core/index.js
  13.31 kB │ gzip: 4.43 kB │ map: 43.15 kB`; `ls dist/core`: `export-csv.js
  export-csv.js.map index.js index.js.map`; `await using _lease = ...` kept;
  `const { ordersToCsv } = await import("./export-csv.js");` at line 398; module
  comments `// src/domain/money.mts` ... `// src/index.mts` (11 modules);
  `function allocate`, `taxOf`, `nextBusinessDay`, `getHealth`, `class OrderIndex`
  absent (count 0). `node -e "const core = require('./dist/core/index.js');
  console.log(Object.keys(core).length)"` printed `13`; an ESM one-liner imported
  `Order` and `exportOrdersCsv` from the bundle and printed the CSV. `node
  --enable-source-maps` on a script calling the bundle's `parseMoney("12,50", "EUR")`:
  `at parseMoney (file://dist/core/index.js:28:28)` without, `at parseMoney
  (src/domain/money.mts:44:29)` with (paths after `sed`). Under tsx (npm test), a
  `createRequire` of `"acme-orders"` returned a different `Order` than the ESM import
  (`same? false`; assertion "same structure but are not reference-equal"); under plain
  `node --test` `same? true`. A child `node` started with `execFileSync(
  process.execPath, ...)` from a tsx test does not get tsx's `--import` (it is in
  `execArgv`, not `NODE_OPTIONS`); the consumer printed `same object on the second
  require: true`. `import.meta.dirname` under tsx: correct. Results: `npm test` 182,
  `npm run test:compiled` 182, typecheck, `build:web` (4 assets) and
  `build:web:profiling` passed; typecheck:examples passed; `git check-ignore -v
  acme-orders/dist/core/index.js` printed `.gitignore:3:dist/` (from the root).
- examples/tsconfig.json `include` with `.cts` and `.ts` patterns for one folder:
  typecheck:examples passed; every examples/1.*/broken/ tsc output unchanged.

Not verified yet (the writer checks on the day and logs; if unverifiable, state it as
unverified or drop it):

- The exact output of every example marked "writer probes" (export-star conflict,
  namespace-call TS code and runtime text, `exports` reassignment, `.ts` ESM syntax
  under `"type": "commonjs"`, `default`-first condition order, `#` specifier from
  outside the package, variable dynamic import in Vite, `sideEffects` array path form,
  `--trace-require-module` values, top-level `await` in a `.cts`, Vite's `build()` API
  shape for Challenge 2).
- Whether Vite 8 warns about circular imports during a build.
- MDN page names and Baseline statuses for modules, dynamic import and import
  attributes; the ECMAScript specification's introduction wording for ES2015 modules.

URLs (fetched 2026-12-03): https://nodejs.org/api/esm.md, https://nodejs.org/api/
modules.md, https://nodejs.org/api/packages.md, https://nodejs.org/api/typescript.md,
https://vite.dev/guide/build, https://vite.dev/config/build-options,
https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-3.html (and
5-6, 5-8), https://raw.githubusercontent.com/tc39/proposals/HEAD/finished-proposals.md
and README.md. The further-reading list uses the `.html` forms of the nodejs.org pages.

## 7. Notes recorded by section writers

(Empty. Section writers append dated notes here: exercise solution notes (1.8.10),
interview follow-up notes (1.8.11), quiz answer notes (1.8.12), and any choice a later
section relies on.)

- 2026-12-03 (1.8.2): examples/1.8/broken/tsconfig.json exists (include `*.mts`,
  `*.cts`); 1.8.2 already cited Section 1.5.2 and GUIDE.md section 3 for broken/, `grep`
  and `fold`. examples/1.8/counter.mts exports `count`, `increment`, `reset` and prints
  nothing. The runtime TypeError for assigning an import comes from running
  broken/assign-import.mts (see course/decisions.md, "Section 1.8.2 choices").
- 2026-12-03 (1.8.3): demo folders examples/1.8/order/ (shared.mts logs `shared:
  evaluating` and exports `label`), tla/, cycle/ (orders.mts exports `DEFAULT_CURRENCY`
  and `describeOrder`; pricing.mts reads it at top level; main.mts crashes with
  `ReferenceError: Cannot access 'DEFAULT_CURRENCY' before initialization`, exit code
  1; main-other-order.mts prints `order total 42.50 EUR`) and cycle-fixed/ (currency.mts
  holds the constant). examples/1.8/broken/tla.cts exists (TS1309). 1.8.3 glossed
  module map, module graph, entry module and `$PWD` (sed deletes it from paths), and
  named madge once; `import()` was glossed in an instances.mts comment (Section 1.8.4).
- 2026-12-03 (1.8.4): examples/1.8/lazy/ (report.mts logs `report module loaded` and
  exports `exportReport(orderIds)`, returning `id` plus one id per line; main.mts),
  dynamic-missing.mts (`load failed: ERR_MODULE_NOT_FOUND`), tax-rates.json (`EUR`
  2100, `GBP` 2000 bps), tax-overrides/acme-books.json (`EUR` 700), tax-table.mts
  (allowlist `Map` of `import()` loaders with `{ with: { type: "json" } }`; prints
  `default: 2100 bps, tax 420 and 525 cents`), namespace-call.mts and broken/
  json-no-attr.mts (TS1543), json-named.mts (TS1544), namespace-call.mts (TS2349,
  `TypeError: loadReport is not a function`). 1.8.4 cross-references Section 1.8.7 for
  chunks and variable specifiers in bundlers, Section 2.7.6 for code splitting and
  `lazy`. `import defer` and source-phase imports were not named.
- 2026-12-03 (1.8.5): examples/1.8/cjs/ (price-list.cts logs `price-list: evaluating`
  and exports `{ PRICES, priceOf }`; order-totals.mts exports `OrderRow` and
  `sumCents`; legacy-report.cts, esm-imports-cjs.mts, point.mts and require-point.cts,
  settings.mts (top-level `await`) with require-settings.cts (ERR_REQUIRE_ASYNC_MODULE,
  exit code 1) and import-settings.cts (fix), cycle-a.cts/cycle-b.cts,
  exports-reassign.cts/use-exports-reassign.cts), type-field/{commonjs,module}/where.ts,
  broken/export-assign.cts (TS1294), broken/make-order.cts and named-from-cjs.mts
  (TS2305), broken/type-commonjs/esm-syntax.ts. examples/tsconfig.json includes
  `1.8/**/*.cts` and `1.8/**/*.ts`. 1.8.5 names the dual package hazard and
  `createRequire` and points to Section 1.8.9 for the demo, and to Section 1.8.8 for
  the tsx second-copy problem. Not named: `process.features.require_module`,
  `require.resolve`, `__esModule`, `cjs-module-lexer`.
- 2026-12-03 (1.8.6): examples/1.8/money-kit/ (package.json with `"."`, `"./format"`,
  `"./legacy"` (`import` -> src/legacy.mts `builtFor = "import"`, `require` ->
  src/legacy.cts `{ builtFor: "require" }`) and `imports` `"#internal/*"`; src/index.mts
  exports `taxCents(netCents, rateBps)` using `#internal/round.mts`'s `divideHalfEven`;
  src/format.mts exports `formatCents`; demo.mts prints `tax: 4.20 EUR`; resolve.mts;
  deep-import.mts prints `deep import failed: ERR_PACKAGE_PATH_NOT_EXPORTED`;
  conditions.mts), examples/1.8/condition-order/ (`default` first: both systems get
  `default`), examples/1.8/hash-outside.mts (`ERR_PACKAGE_IMPORT_NOT_DEFINED`),
  broken/no-extension.mts and broken/target.mts (TS2835, ERR_MODULE_NOT_FOUND). 1.8.6
  glossed `node_modules`, bare specifier, subpath pattern, conditional exports,
  self-reference and typo-squatting; named package maps once; points to Section 1.8.8
  for shipping JavaScript and testing by package name, Section 1.8.7 for tree shaking.
- 2026-12-03 (1.8.7): examples/1.8/split/ (main.mts, totals.mts with unused
  `averageCents`, report.mts; chunk `report-A01vjwUN.js`, minified `report-BPvTkCqZ.js`),
  shaking/ (main.mts, lib/format.mts, lib/register.mts logs `register: plugin
  registered`), shaking-false/ (lib/package.json `{ "sideEffects": false }`),
  shaking-listed/ (`["./register.mts"]`), sourcemap/ (money.mts `parseCents("12,50")`
  throws `not an amount: 12,50`; main.mts prints `String(error)` and `frames[1]`:
  `dist/main.js:4:28` without, `examples/1.8/sourcemap/money.mts:6:11` with
  `--enable-source-maps`; the clinic may reuse it), lowering/ (`await using` inside a
  function; `usingCtx` 0 for node26, 6 for node22 and the default target),
  variable-import/ (`import failed: ERR_MODULE_NOT_FOUND`). Every config sets
  `target: "node26"`, `minify: false`. 1.8.7 glossed `npx`, `ls`, `grep -n`, `grep -c`,
  content hash, gzip size, lowering, dead code; did not name `outDir`,
  `rolldownOptions`, `chunkFileNames` or `@__PURE__` (the lab names what it uses).
  Top-level `using` in a bundle becomes `var` on Vite 8.3.8 (course/decisions.md,
  "Section 1.8.7 choices"): keep `using` inside functions in bundled code.
- 2026-12-03 (1.8.8): acme-orders/src/index.mts (13 runtime exports, lazy
  `exportOrdersCsv`), src/orders/export-csv.mts (`ordersToCsv`), src/cjs-consumer.cts,
  vite.core.config.mts (`outDir`, `rolldownOptions.output.chunkFileNames` named in
  comments); npm test 184. The lab glossed public API, CSV and quoting, `--config`,
  `node -e`, `git check-ignore -v`, `execFileSync`/`process.execPath` (test comments),
  `grep -o` (GUIDE.md); named CSV injection (Chapter 8.2). The clinic and exercises may
  reuse `node src/cjs-consumer.cts` and the `dist/core` checks.

- 2026-12-03 (1.8.9): examples/1.8/clinic-commonjs-habits.mts (+ -fixed.mts, which
  `createRequire`s cjs/price-list.cts), dual/ (package.json `dual-demo`, errors.mts,
  errors.cts, hazard.mts `false false`, inspect.mts), dual-fixed/ (both conditions ->
  errors.mts; `true true`). The clinic glossed `NAME=value command`, `NODE_OPTIONS` and
  `require.resolve`; showed `--trace-require-module=all` on cjs/legacy-report.cts (its
  warning still says "experimental"). The tsx second-copy clause points to Section
  1.8.8. Exercises may reuse dual/ (for example, a re-export fix in errors.cts).

- 2026-12-03 (1.8.10): 230 prose words (ceiling 240). Exercise titles: "Guided:
  CommonJS habits", "Guided: a lazy invoice", "Independent: a units package",
  "Independent: a CommonJS caller", "Challenge: a cycle of three", "Challenge: shake
  the utils". Four starters kept in examples/1.8/exercises/ (plus the data file
  tenant-defaults.json); solutions probed in throwaway files and deleted (notes
  below). Deviations from the 1.8.10 plan bullet: the lazy-invoice folder has
  `invoices.mts` (exports `renderInvoice`, no output) besides `main.mts` (the demo the
  reader runs), so the tests import `invoices.mts`, not main; the cycle starter's
  `main.mts` enters through `await import("./customers.mts")` inside `try`/`catch` and
  prints `String(error)`, so the starter prints its bug without a stack trace (no
  grep needed); `main-orders-first.mts` is the working order; the cycle tests are
  three test files (one process each, Section 1.1.7); the shake test uses Vite's
  `build()` with `write: false` (nothing written to dist/), not `npx vite build`; the
  test command uses `--test-timeout=20000` (the Vite build test takes about 70 ms, the
  child-process tests about 100 ms each).

- 2026-12-03 (1.8.11): 934 prose words (ceiling 1,000). Ten questions as planned
  (question texts at most 12 words, answers 71-79 words, follow-ups 5-6 words). Answers
  cite saved files only; every cited run was repeated on Node.js 26.14.0, including the
  Vite builds of split/, shaking/, shaking-false/, sourcemap/, lowering/ (`--target
  node22`, then the default config again) and exercises/ex-shake/ (its dist/ deleted
  afterwards), and the lab's `npm run build:core`. Question 9 cites the ex-shake
  starter's bundle (7 functions, registration kept). No new examples, no terms. Notes
  for 1.8.14 below.

- 2026-12-03 (1.8.12): 134 prose words (ceiling 140). Nine questions as planned, in
  the 1.7.12 shape (code questions 1, 4, 7 show every file; no output). New saved
  files in examples/1.8/quiz/: q1-order/ (config, prices, audit, main), q4-counter.mts
  and q4-live.mts, q7-tax.mts and q7-dynamic.mts (shown), plus two backing folders not
  shown in 1.8.12: extension-search/ (package.json `"type": "commonjs"`, vat.js,
  require-vat.cts, import-vat.mts) and type-module/ (package.json `"type": "module"`,
  where.js, where.ts, where.mts, where.cts: same code). Notes below.

### Exercise solution notes (1.8.10)

Each solution was probed on 2026-12-03 with Node.js 26.14.0 in throwaway files under
examples/1.8/solutions/ (deleted afterwards); `npm run typecheck:examples` passed with
them and with the starters, every line at most 90 characters, no non-ASCII
characters. The 1.8.14 writer recreates and reruns them (each file starts with
`// file: examples/1.8/solutions/<path>`; solution modules only export; demos are
`*-demo.mts` or a folder's `main.mts`; tests never import a module that prints).
`node --test --test-timeout=20000 $(find examples/1.8/solutions -name '*.test.mts' |
sort)`: 12 tests, 12 pass, 0 fail; filtered output (`grep -E '^(✔|✖|ℹ (tests|pass|
fail))' | sed 's/ ([0-9.]*ms)//'`) identical in three runs. Every demo run five times
with identical output. After any `npx vite build`, delete the `dist/` folder (it is
gitignored, never committed).

Starters (kept, type-checked, each run five times with identical output):

```text
$ node examples/1.8/exercises/ex-esm-config.mts
failed: ReferenceError: __dirname is not defined
$ node examples/1.8/exercises/ex-lazy-invoice/main.mts
before any invoice: [ 'invoice module loaded' ]
PDF invoice A-1001: 42.50 EUR
after one invoice:  [ 'invoice module loaded' ]
$ node examples/1.8/exercises/ex-cycle/main.mts
startup failed: ReferenceError: Cannot access 'DEFAULT_COUNTRY' before initialization
$ node examples/1.8/exercises/ex-cycle/main-orders-first.mts
A-1001: 4250 cents in EUR, ships to DE
Ada (DE, VAT 19% on EUR)
$ node examples/1.8/exercises/ex-shake/main.mts
utils: formats registered
12.50 EUR
$ npx vite build examples/1.8/exercises/ex-shake | grep dist/
examples/1.8/exercises/ex-shake/dist/main.js  0.94 kB │ gzip: 0.51 kB
$ grep -c "^function" examples/1.8/exercises/ex-shake/dist/main.js
7
$ grep -c "formats registered" examples/1.8/exercises/ex-shake/dist/main.js
1
```

(String(error) of a caught ESM `__dirname` error has no "in ES module scope" suffix;
Node.js adds it only when the error is uncaught, as in Section 1.8.9.) The starter's
bundle keeps all six helpers plus `registerFormats` (7 functions) and the top-level
`registerFormats();` call, and the app calls `{ formatCents, ... }.formatCents(...)`.

Starter shapes. ex-esm-config.mts: `interface TenantDefaults { readonly currency:
string; readonly taxRateBps: number }`; `tenantDefaults()` does `const file =
__dirname + "/tenant-defaults.json"; const raw: unknown = require(file);` then checks
`raw` with `typeof`/`in` and returns `{ currency, taxRateBps }`; a bottom `try {
console.log(tenantDefaults()); } catch (error) { console.log("failed:",
String(error)); }`. tenant-defaults.json: `{ "currency": "EUR", "taxRateBps": 1900,
"locale": "de-DE" }`. ex-lazy-invoice/: load-log.mts `export const loadLog: string[]
= []`; pdf-invoice.mts pushes `"invoice module loaded"` at top level and exports
`interface InvoiceOrder { readonly id; readonly totalCents }` and `renderPdf(order)`
-> `PDF invoice ${id}: ${units}.${rest} EUR`; invoices.mts `import { renderPdf, type
InvoiceOrder } from "./pdf-invoice.mts"` and a synchronous `renderInvoice`; main.mts
prints the log, one invoice (A-1001, 4250), the log. ex-cycle/: customers.mts imports
`taxLabel` from tax.mts, exports `DEFAULT_COUNTRY = "DE"` and `describeCustomer(name,
country = DEFAULT_COUNTRY)` -> `${name} (${country}, ${taxLabel(country)})`; tax.mts
imports `ORDER_CURRENCY` from orders.mts, has a `Map` DE 1900, FR 2000, exports
`taxRateBps(country)` (`?? 0`) and `taxLabel(country)` -> `VAT ${bps / 100}% on
${ORDER_CURRENCY}` (read when called); orders.mts imports `DEFAULT_COUNTRY` from
customers.mts, exports `ORDER_CURRENCY = "EUR"`, has `const homeCountry =
DEFAULT_COUNTRY` (top-level read) and exports `describeOrder(id, totalCents)` ->
`${id}: ${totalCents} cents in ${ORDER_CURRENCY}, ships to ${homeCountry}`. Entered
through customers, the evaluation order is orders, tax, customers, so orders reads
`DEFAULT_COUNTRY` in its TDZ; entered through orders or tax, it works. ex-shake/:
utils/index.mts has six unexported functions (`formatCents`, `formatPercent`,
`parseCents`, `sumCents`, `padOrderId`, `slugify`), `registerFormats()` logging
`utils: formats registered`, a top-level `registerFormats();` and `export default {
...six }`; main.mts `import utils from "./utils/index.mts"` and logs
`utils.formatCents(1250, "EUR")`; vite.config.mts as Section 1.8.7's (`lib` entry
main.mts, `formats: ["es"]`, `fileName: "main"`, `target: "node26"`, `minify:
false`).

- Guided 1, solutions/ex-esm-config.mts + test + ex-esm-config-demo.mts: `import
  defaults from "../exercises/tenant-defaults.json" with { type: "json" };` (the data
  file stays in exercises/; the type comes from the JSON), exports `interface
  TenantDefaults` and `tenantDefaults()` returning `{ currency: defaults.currency,
  taxRateBps: defaults.taxRateBps }`. Demo prints `{ currency: 'EUR', taxRateBps: 1900
  }`. Test: "reads the tenant defaults from the JSON file" (deepEqual). 1 pass.
- Guided 2, solutions/ex-lazy-invoice/ (load-log.mts and pdf-invoice.mts copied,
  `// file:` paths changed; invoices.mts, main.mts, invoices.test.mts): invoices.mts
  `import type { InvoiceOrder } from "./pdf-invoice.mts";` (comment: erased, never
  loads the module, Section 1.8.2) and `export async function renderInvoice(order):
  Promise<string> { const { renderPdf } = await import("./pdf-invoice.mts"); return
  renderPdf(order); }`; main.mts awaits it (top-level `await`). Demo:
  ```text
  before any invoice: []
  PDF invoice A-1001: 42.50 EUR
  after one invoice:  [ 'invoice module loaded' ]
  ```
  Tests: "importing invoices.mts does not load the PDF module" (`deepEqual(loadLog,
  [])`); "the first invoice loads it once; the second reuses it" (A-1001 4250 ->
  `PDF invoice A-1001: 42.50 EUR`, A-1002 999 -> `PDF invoice A-1002: 9.99 EUR`, log
  `["invoice module loaded"]`). 2 pass. Mutation probe: the starter's static
  invoices.mts fails test 1 only.
- Independent 1, solutions/ex-units-pkg/ (no demo): package.json `{ "name":
  "units-kit", "type": "module", "exports": { ".": "./src/index.mts", "./format":
  "./src/format.mts" }, "imports": { "#internal/*": "./src/internal/*" } }`;
  src/internal/factors.mts `export const gramsPer = new Map([["g", 1], ["kg", 1000],
  ["lb", 453.59237]])`; src/index.mts imports it as `"#internal/factors.mts"` and
  exports `toGrams(value, unit)` (`RangeError` `unknown unit: ${unit}`;
  `Math.round(value * factor)`); src/format.mts exports `formatGrams(grams)` (`>= 1000`
  -> `${grams / 1000} kg`, else `${grams} g`). units.test.mts (inside the package,
  imports `"units-kit"` and `"units-kit/format"` by self-reference): "the main entry
  point converts to grams" (2.5 kg 2500, 1 lb 454, `oz` throws `RangeError`); "the
  format subpath formats grams" (`2.5 kg`, `250 g`); "a deep import past exports is
  rejected" (`const deepPath = "units-kit/src/internal/factors.mts"`, `await
  assert.rejects(import(deepPath), { code: "ERR_PACKAGE_PATH_NOT_EXPORTED" })`). 3
  pass.
- Independent 2, solutions/ex-discount.mts, ex-discount-async.mts,
  ex-discount-consumer.cts, ex-discount.test.mts (no separate demo; the consumer is
  the program): ex-discount.mts exports `discountCents(cents, percent)` =
  `Math.round((cents * percent) / 100)` and `applyDiscount(cents, percent)` = `cents -
  discountCents(...)`, then `applyDiscount.discountCents = discountCents;` (a property
  on the function object; tsc accepts it on a function declaration) and `export {
  applyDiscount as "module.exports" };`. ex-discount-async.mts: `await new
  Promise((resolve) => setTimeout(resolve, 20));` then its own `applyDiscount` and the
  same `"module.exports"` export. The consumer: `const target = process.argv[2] ??
  "./ex-discount.mts"; const applyDiscount: unknown = require(target);` checks
  `typeof applyDiscount !== "function" || !("discountCents" in applyDiscount)`
  (TypeError), destructures `discountCents`, checks it is a function, and prints
  `console.log("discount:", discountCents(4250, 10), "to pay:", applyDiscount(4250,
  10))`:
  ```text
  $ node examples/1.8/solutions/ex-discount-consumer.cts
  discount: 425 to pay: 3825
  $ node examples/1.8/solutions/ex-discount-consumer.cts ./ex-discount-async.mts 2>&1 | grep -E '^([A-Za-z]+Error|Error \[)'
  Error [ERR_REQUIRE_ASYNC_MODULE]: require() cannot be used on an ESM graph with top-level await. Use import() instead. To see where the top-level await comes from, use --experimental-print-required-tla.
  ```
  (the second line is long: fold it with `fold -s -w 90` if pasted.) Test (comment
  glosses `execFileSync` and `process.execPath` as in Section 1.8.8; `const consumer
  = `${import.meta.dirname}/ex-discount-consumer.cts``): "CommonJS require() gets the
  function and its helper" (`execFileSync(process.execPath, [consumer], { encoding:
  "utf8" })` equals `"discount: 425 to pay: 3825\n"`); "require() of a module with
  top-level await fails" (`assert.throws(() => execFileSync(process.execPath,
  [consumer, "./ex-discount-async.mts"], { encoding: "utf8", stdio: "pipe" }), (error:
  unknown) => error instanceof Error && "stderr" in error &&
  String(error.stderr).includes("ERR_REQUIRE_ASYNC_MODULE"))`). 2 pass. No
  ExperimentalWarning is printed on 26.14.0.
- Challenge 1, solutions/ex-cycle/ (tax.mts, main.mts and main-orders-first.mts
  copied; tax.mts now imports `ORDER_CURRENCY` from `./defaults.mts`): new
  defaults.mts (imports nothing) exports `DEFAULT_COUNTRY = "DE"` and `ORDER_CURRENCY =
  "EUR"`; customers.mts imports `DEFAULT_COUNTRY` from defaults and `taxLabel` from tax
  and re-exports with `export { DEFAULT_COUNTRY };`; orders.mts imports both constants
  from defaults, `export { ORDER_CURRENCY };`, keeps `const homeCountry =
  DEFAULT_COUNTRY` (safe now). The graph is customers -> tax -> defaults, customers ->
  defaults, orders -> defaults: no cycle. Demos: main.mts prints `Ada (DE, VAT 19% on
  EUR)`; main-orders-first.mts prints the starter's two lines. Tests:
  customers-first.test.mts, orders-first.test.mts, tax-first.test.mts, each importing
  its module first, then the other two, and one test "every export works when
  <name>.mts loads first" checking `DEFAULT_COUNTRY` "DE", `ORDER_CURRENCY` "EUR",
  `taxLabel("FR")` `VAT 20% on EUR`, `describeCustomer("Ada")`, `describeOrder("A-1001",
  4250)`. 3 pass. Mutation probe: with the starter's three modules,
  customers-first.test.mts fails at load (`ReferenceError: Cannot access
  'DEFAULT_COUNTRY' before initialization`), the other two pass: the test that loads
  customers first is the one that catches the bug.
- Challenge 2, solutions/ex-shake/ (vite.config.mts copied): utils/index.mts exports
  the six helpers by name and `export function init(): void` logging `utils: formats
  registered` (no top-level call, no default export); utils/package.json `{
  "sideEffects": false }` (true now: importing utils does nothing but define exports);
  main.mts `import { formatCents, init } from "./utils/index.mts"; init();
  console.log(formatCents(1250, "EUR"));` prints the starter's two lines. Built with
  `npx vite build examples/1.8/solutions/ex-shake`: `grep -c "^function"` 2 and the
  whole bundle is formatCents, init, `init();` and the log. bundle.test.mts: `import {
  build } from "vite"`; `bundleText()` calls `build({ root: import.meta.dirname,
  logLevel: "silent", build: { write: false } })`, wraps a non-array result in an
  array, skips items without `"output"` (a watcher), and joins `file.code` of every
  `file.type === "chunk"`; one test "the bundle keeps formatCents and init, and drops
  the other helpers" (`assert.match(text, /function formatCents\(/)`, `formats
  registered` appears once, and each of the five other names is absent:
  `assert.equal(text.includes(name), false, `${name} should be shaken out`)`). 1 pass.
  Mutation probes: the starter's utils and main fail it (`formatPercent should be
  shaken out`); removing utils/package.json still passes (one used module: the field
  matters when a whole module is imported only for exports nobody uses, Section 1.8.7;
  the Answer Key says so); `"sideEffects": false` on the starter does not drop its
  registration (the module is included for `utils`, so its top-level call stays).

### Interview follow-up notes (1.8.11)

Each claim was tested on 2026-12-03 with Node.js 26.14.0 by running the saved file
named in the item (no scratch files, no new examples). The 1.8.14 writer answers each
follow-up in 2-3 sentences, re-runs the named files and quotes only their output. Run
Vite builds before reading dist/ files and keep the `sed "s|$PWD/||g"` filters.

1. What does reassigning `exports` do? `exports` is only a variable that starts out
   pointing at `module.exports`; reassigning it breaks the link, and `require` returns
   `module.exports`, so the caller gets an empty object. Assign properties
   (`exports.a = ...`) or replace `module.exports` itself. Backing:
   examples/1.8/cjs/use-exports-reassign.cts (prints `{}`; exports-reassign.cts holds
   the mistake).
2. Can an importer assign to it? No: an import is read-only. tsc reports TS2632
   (`Cannot assign to 'count' because it is an import.`), and at run time the
   assignment throws `TypeError: Assignment to constant variable.`; writing through the
   namespace object throws too. Call an exported function instead. Backing:
   examples/1.8/broken/assign-import.mts (`TypeError: Assignment to constant
   variable.`, `count is still 1`; `npx tsc -p examples/1.8/broken | grep
   'assign-import.mts.*TS2632'`), examples/1.8/live-binding.mts (`TypeError: Cannot
   assign to property 'count' of [object Module]`).
3. Can one module ever run twice? Yes, when it is reached under two module map keys:
   a different URL (a query string) is a second module, and two files with the same
   code (a dual package's ESM and CommonJS builds) are two modules with two classes.
   Each `node --test` file also runs in its own process (Section 1.1.7; prose only, no
   output). Backing: examples/1.8/instances.mts (`shared: evaluating` twice, then
   `true false`), examples/1.8/dual/hazard.mts (`instanceof AppError: false`, `same
   class: false`). Do not mention worker threads beyond Section 1.8.3's clause
   (Chapter 4.2).
4. What if the promise never settles? Node.js finds nothing left to run, prints
   `Warning: Detected unsettled top-level await at ...` and exits with code 13; its
   importers never run. Backing: examples/1.8/stuck.mts (`node examples/1.8/stuck.mts
   2>&1 | grep -E '^Warning' | sed "s|$PWD/||g"` prints `Warning: Detected unsettled
   top-level await at file://examples/1.8/stuck.mts:2`; `exit code: 13`).
5. How does a CommonJS cycle behave? It does not throw: `require` of a module that is
   still running returns its unfinished `module.exports`, so the other module sees
   whatever was assigned so far. Backing: examples/1.8/cjs/cycle-a.cts (`b sees a.a:
   A-early`, `a sees b.b: B`).
6. And ES modules importing CommonJS? The default import is `module.exports`; named
   imports work only for names Node.js finds by scanning the CommonJS source without
   running it, so a replaced `module.exports` (a function) has none and the import
   fails with a `SyntaxError` before any line runs. The namespace also has a
   `'module.exports'` key. Backing: examples/1.8/cjs/esm-imports-cjs.mts (`TEE: 2000`,
   `[ 'PRICES', 'default', 'module.exports', 'priceOf' ]`),
   examples/1.8/broken/named-from-cjs.mts (`SyntaxError: The requested module
   './make-order.cts' does not provide an export named 'makeOrder'`, filter with
   `grep -E '^SyntaxError' | fold -s -w 90`; stdout is empty and the exit code 1).
7. Why must `default` come last? Conditions are tried in the order written and the
   first match wins; `default` matches every caller, so placed first it shadows
   `import` and `require` (`require(esm)` then gets the ES module's namespace).
   Backing: examples/1.8/condition-order/main.mts (`import gets: default`, `require
   gets: [Module: null prototype] { builtFor: 'default' }`); compare
   examples/1.8/money-kit/conditions.mts (`import gets: import`, `require gets: {
   builtFor: 'require' }`).
8. How do you debug bundle traces? Build with `sourcemap: true` and run Node.js with
   `--enable-source-maps` (or `NODE_OPTIONS=--enable-source-maps`, leaving the start
   command unchanged); the frame then names the source file and line. Backing:
   examples/1.8/sourcemap/ after `npx vite build examples/1.8/sourcemap` (without the
   flag `at parseCents (file://examples/1.8/sourcemap/dist/main.js:4:28)`, with it `at
   parseCents (examples/1.8/sourcemap/money.mts:6:11)`; the `NODE_OPTIONS` form prints
   the same second frame).
9. How do you verify tree shaking? Build, then search the output for a name that
   should be gone and one that should stay, by hand with `grep -c` or in a test that
   reads the build output as text (Exercise "Challenge: shake the utils"). Backing:
   examples/1.8/split/ (`grep -c averageCents examples/1.8/split/dist/main.js` prints
   0), the lab (`grep -c "function allocate" dist/core/index.js` prints 0 in
   acme-orders/ after `npm run build:core`), examples/1.8/exercises/ex-shake/ starter
   (`grep -c "^function"` prints 7: nothing shaken). The solution's bundle.test.mts is
   recreated by 1.8.14 from the exercise solution notes; cite it only after it exists.
10. How do you detect two copies? Ask the resolver what each module system gets:
    `import.meta.resolve` and `require.resolve` naming two different files reveal two
    builds; `--trace-require-module=all` reports each `require(esm)`. Backing:
    examples/1.8/dual/inspect.mts (`import  -> file://examples/1.8/dual/errors.mts`,
    `require -> examples/1.8/dual/errors.cts`, `exports: [ 'AppError', 'invalidOrder'
    ]`; filter with `sed "s|$PWD/||g"`), examples/1.8/dual/hazard.mts (`same class:
    false`), examples/1.8/cjs/legacy-report.cts with `--trace-require-module=all`
    (Section 1.8.9's command: `ExperimentalWarning: CommonJS module
    examples/1.8/cjs/legacy-report.cts is loading ES Module
    examples/1.8/cjs/order-totals.mts using require().`).

### Quiz answer notes (1.8.12)

Recorded 2026-12-03 for the 1.8.14 writer. Every file run from the repository root
with Node.js 26.14.0, five times each, identical output (md5); the three code
questions also gave the same md5 when run from /tmp (no paths printed).
`npm run typecheck:examples` passes with examples/1.8/quiz/ (vat.js and where.js are
not type-checked: the tsconfig includes no `.js`). Every answer cites a saved file
whose real run on 2026-12-03 shows it; no probes. Re-run all before quoting.
Question 3 overlaps Exercise "Independent: a CommonJS caller" (its second check): the
answer states the error and the `import()` fix from cjs/ files only and must not show
that solution's code.

1. Code: examples/1.8/quiz/q1-order/. Real output:
   ```text
   $ node examples/1.8/quiz/q1-order/main.mts
   config: evaluating
   prices: evaluating
   audit: evaluating
   main: body starts
   12.50 EUR
   ```
   Imports are hoisted: the whole static graph is evaluated before main's first line,
   so `main: body starts` comes after every dependency although it is written first.
   Depth first, in the order the imports are written: prices.mts needs config.mts, so
   config runs first, then prices; audit.mts imports config.mts again, but config has
   already run (once per module map, keyed by resolved URL); the repeated
   `import "./prices.mts"` runs nothing. Section 1.8.3 (order/main.mts).
2. The ESM resolver uses a relative specifier exactly as written: it adds no file
   extension and looks for no `index` file, so `./vat` names a file that does not
   exist (`ERR_MODULE_NOT_FOUND`; tsc TS2835 for a literal). CommonJS `require` tries
   the name, then adds `.js`, `.json` and `.node` (and folder `index` files), so it
   finds vat.js. Fix: write the extension. Backing (new):
   ```text
   $ node examples/1.8/quiz/extension-search/require-vat.cts
   require found: { vatBps: 2100 }
   $ node examples/1.8/quiz/extension-search/import-vat.mts
   import failed: ERR_MODULE_NOT_FOUND
   import with .js found: { vatBps: 2100 }
   ```
   Probe fact (not in a saved file, do not quote as output): `require("./t")` does not
   find `t.cts` (Node.js adds only `.js`, `.json`, `.node`); that is why vat.js is a
   `.js` file under a `"type": "commonjs"` package.json. Also
   examples/1.8/broken/no-extension.mts (Section 1.8.6: TS2835, ERR_MODULE_NOT_FOUND).
3. It throws synchronously: `require` cannot wait, so Node.js refuses an ES module
   graph with top-level `await` with `ERR_REQUIRE_ASYNC_MODULE` (exit code 1); a module
   without it would load through `require(esm)`. Fix: `await import()` in the caller,
   or no top-level `await` in library modules. Backing: examples/1.8/cjs/
   require-settings.cts (`node ... 2>&1 | grep -E "^Error|code"` prints `Error
   [ERR_REQUIRE_ASYNC_MODULE]: require() cannot be used on an ESM graph with top-level
   await. Use import() instead. To see where the top-level await comes from, use
   --experimental-print-required-tla.` and `  code: 'ERR_REQUIRE_ASYNC_MODULE'`),
   import-settings.cts (`currency: EUR`).
4. Code: examples/1.8/quiz/q4-live.mts. Real output:
   ```text
   $ node examples/1.8/quiz/q4-live.mts
   0 0 0
   2 0 2 0
   ```
   The named import `visits` and `counter.visits` are live bindings to the exporter's
   `let`, so both show 2 after two `visit()` calls. `export default visits` exports
   the value of an expression at evaluation time (a snapshot, 0), so `first` and
   `counter.default` stay 0. `export { visits as default }` would be live (Section
   1.8.2, what-ifs.mts `0 1`).
5. `.js`, `.ts` and `.mts` run as ES modules; `.cts` runs as CommonJS. `"type"`
   decides only for `.js` and `.ts`; `.mts`/`.mjs` are always ESM and `.cts`/`.cjs`
   always CommonJS, whatever `"type"` says. Backing (new):
   ```text
   $ node examples/1.8/quiz/type-module/where.js
   ES module
   $ node examples/1.8/quiz/type-module/where.ts
   ES module
   $ node examples/1.8/quiz/type-module/where.mts
   ES module
   $ node examples/1.8/quiz/type-module/where.cts
   CommonJS
   ```
   Also examples/1.8/type-field/{commonjs,module}/where.ts (Section 1.8.5).
6. For each dynamic `import()` with a literal specifier: the bundler merges static
   imports into the entry's file and makes each `import()` target its own chunk,
   loaded on first use. A variable specifier is left as written and gets no chunk.
   Backing: examples/1.8/split/ (`npx vite build examples/1.8/split | grep dist/`
   printed `examples/1.8/split/dist/report-A01vjwUN.js  0.16 kB │ gzip: 0.14 kB` and
   `examples/1.8/split/dist/main.js             0.41 kB │ gzip: 0.26 kB`; totals.mts
   merged into main.js); examples/1.8/variable-import/ (Section 1.8.7,
   `import failed: ERR_MODULE_NOT_FOUND`).
7. Code: examples/1.8/quiz/q7-dynamic.mts. Real output:
   ```text
   $ node examples/1.8/quiz/q7-dynamic.mts
   tax: evaluating
   main: body starts
   true true
   rate: 2100 bps
   ```
   The static import evaluates q7-tax.mts before main's body; both `import()` calls
   find it in the module map, so the body runs once, and every form returns the same
   namespace object (`===` is true for both comparisons). Section 1.8.4
   (lazy/main.mts, instances.mts).
8. The bundler removes an import whose bindings nothing uses when `sideEffects`
   promises the module does nothing on import; a registration runs only for its body
   (it exports nothing the app reads), so it is dropped silently, with no warning.
   Fix: list such files, `["./register.mts"]`. Backing: examples/1.8/shaking-false/
   (`node examples/1.8/shaking-false/dist/main.js` prints only `12.50 EUR`;
   `node examples/1.8/shaking-false/main.mts` prints `register: plugin registered`
   then `12.50 EUR`), shaking/ (no field: both lines kept), shaking-listed/.
9. `acme-orders/src/lib/retry.mts` goes through the package's `exports`, which list
   only `"."` and `"./package.json"`, so Node.js refuses every other subpath with
   `ERR_PACKAGE_PATH_NOT_EXPORTED`: `exports` is the public API. `#lib/retry.mts` is a
   package.json `imports` alias, resolved through the nearest package.json, so it
   works only inside the package. Backing: acme-orders/package.json, acme-orders/src/
   index.test.mts (`cd acme-orders && node --test src/index.test.mts` shows
   `✔ a deep import outside exports is refused` and `ℹ pass 4`),
   src/orders/import-orders.mts lines 9-10; examples/1.8/money-kit/deep-import.mts.

- 2026-12-03 (1.8.13): 190 prose words (ceiling 200). examples/1.8/cheat-sheet.mts
  (ten numbered rules), cheat-sheet-lib.mts (silent: `count`, `increment`,
  `formatCents`) and cheat-sheet-rates.json. Further reading has seven bullets; the
  TypeScript modules handbook is left to Chapter 1.12 (course/decisions.md).
