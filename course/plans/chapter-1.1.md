# Chapter 1.1 Plan — Values, Scope & Closures

Status: approved (automatic, 2026-12-01)

Written 2026-12-01. Binding for sections 1.1.1-1.1.14. First chapter of Part 01 and of
the book in reading order. Follows course/plans/part-01.md (approved, binding: term
ownership section 3, allowed-before-taught section 4, example conventions section 5,
lab arc section 6 row 1.1, word budget section 7, versions section 8) and
course/decisions.md (default anatomy mapping, 2026-11-17; "Reproducible error output",
2026-11-18; "Examples must not import acme-orders code" and "Planning rules from the
Chapter 2.2 review", 2026-11-19; "Section budgets are ceilings from Chapter 2.4",
2026-11-19; Part 01 plan approved, 2026-12-01). No deviation from the Part plan.

## 1. Sections

Files live in book/01-javascript-typescript/. Examples live in examples/1.1/, are `.mts`
files run from the repository root with `node examples/1.1/<file>.mts` (Node.js type
stripping; no tsx), and are type-checked by examples/tsconfig.json through
`npm run typecheck:examples` (the `examples/!(2.*)/**/*.mts` pattern of
scripts/typecheck-examples.mjs already covers examples/1.1/). Example tests are
`examples/1.1/*.test.mts` and run with `node --test <file>`. Files under examples/ never
import from acme-orders/ and never import from another chapter's folder.

### Toolchain rules (binding)

- Compile errors are produced from examples/1.1/broken/ (excluded from
  typecheck:examples by `*/broken/**`). Its tsconfig.json is
  `{ "//": "<comment naming Chapter 1.1>", "extends": "../../tsconfig.json",
  "include": ["*.mts"], "exclude": [] }`; captured as
  `npx tsc -p examples/1.1/broken | grep '<file-stem>' | fold -s -w 90` (probe
  2026-12-01, section 6: this config resolves `types: ["node"]` from the repository's
  node_modules; a config outside the repository does not).
- Runtime errors are real. An uncaught error prints a stack trace with absolute
  `file:///...` paths and `node:internal` frames (probe). The text shows the first
  lines (location, source line, caret, error line) and says the rest of the trace is
  trimmed; or the example catches the error and prints `String(error)`, which is the
  preferred form for "what happens" demonstrations (stable output).
- node:test output contains durations (`(0.79ms)`, `duration_ms`) that vary between
  runs, and failure reports contain absolute paths. The text says durations vary; failure
  output is trimmed to the assertion message and `actual`/`expected` lines, saying so.
- Output pasted only if identical across two runs (apart from the durations above).
- No V8-internal claims (context allocation, how engines store closures): the spec
  model (environment records, a function's [[Environment]]) is taught in plain words;
  engine memory behavior is Chapter 1.9's.
- TypeScript subset: only part-01.md section 4. In this chapter that means annotations,
  primitive type names, `T[]`/`readonly T[]`, `interface`/`type` object shapes with
  `readonly` and `?`, string-literal unions, `T | undefined`, `as const`, `import type`,
  `Map<string, X>` (one line: "a key-value collection; Chapter 1.5"), function type
  annotations. No generics declared, no `as` (except `as const`), no `!`, no
  `satisfies`, no classes, no `Object.is`, no promises or timers, no regex-heavy code.
- Errors: `throw new RangeError(...)` and `assert.throws` allowed, one line ("stops the
  function; Chapter 1.7").

Mapping: the default from course/decisions.md (2026-11-17): 1.1.1 combines anatomy items
1 and 2; six core sections; then one section each for anatomy items 4-10 (14 sections,
as in Chapters 2.7, 2.10 and 2.11). Placement: values first (everything later talks
about what a binding holds), then bindings and their lifecycle (declaration, hoisting,
TDZ), then where bindings are visible (scope, scope chain), then closures, which need all
three, then stale closures, which need closures plus references; node:test last among
the core sections because the lab and exercises need it and its examples test the
closures just taught.

| No. | Title | File | Anatomy item | Words (ceiling) |
| --- | --- | --- | --- | --- |
| 1.1.1 | Why this matters, objectives and prerequisites | 1.1.01-why-this-matters.md | 1, 2 | 500 |
| 1.1.2 | Values: primitives and references | 1.1.02-values-primitives-references.md | 3 (core) | 550 |
| 1.1.3 | Bindings: let, const, var, hoisting and the temporal dead zone | 1.1.03-bindings-hoisting-tdz.md | 3 (core) | 550 |
| 1.1.4 | Scope, lexical scope and the scope chain | 1.1.04-scope-and-scope-chain.md | 3 (core) | 500 |
| 1.1.5 | Closures | 1.1.05-closures.md | 3 (core) | 600 |
| 1.1.6 | Stale closures | 1.1.06-stale-closures.md | 3 (core) | 450 |
| 1.1.7 | Testing with node:test and node:assert/strict | 1.1.07-node-test.md | 3 (core) | 350 |
| 1.1.8 | Guided lab: per-tenant order numbers | 1.1.08-lab-order-numbers.md | 4 | 500 |
| 1.1.9 | Common mistakes and debugging clinic | 1.1.09-debugging-clinic.md | 5 | 350 |
| 1.1.10 | Exercises | 1.1.10-exercises.md | 6 | 220 |
| 1.1.11 | Interview questions | 1.1.11-interview.md | 7 | 1,000 |
| 1.1.12 | Self-check quiz | 1.1.12-quiz.md | 8 | 150 |
| 1.1.13 | Summary, cheat sheet and further reading | 1.1.13-summary.md | 9 | 200 |
| 1.1.14 | Answer Key | 1.1.14-answer-key.md | 10 | 700 |
| | Total | | | 6,620 |

Budgets are ceilings (course/decisions.md 2026-11-19): aim for 90-100% of each; do not
use a +10% allowance. The Answer Key is a floor of 700 and a ceiling of 770. The 1.1.10
ceiling rose from 200 to 220 on 2026-12-01 (chapter review item 10: starter files in
examples/1.1/exercises/; course/decisions.md).

Rules learned from the Part 02 reviews, binding here:

- Every core section (1.1.2-1.1.7) gives steps 7, 8 and 9 of the style guide their own
  `###` subsections. Step 7 has broken code with real output, symptom, diagnosis and
  fix. A step that does not apply is stated in one sentence. Write them fully the first
  time.
- At most 25% of a section's lines are bullets or tables. Defined terms are bold at
  their definition. One comparison table is allowed in 1.1.3 (`var` / `let` / `const`:
  scope, hoisting/TDZ, redeclaration, reassignment, top-level global property).
- Gloss a word at first use if no earlier section defined it (this is the first
  chapter, so almost nothing is defined yet): value, variable, identifier, expression
  vs statement (one sentence, only if used), mutation, identity, strict mode (modules
  are always strict), global object / `globalThis`, module (one line, Chapter 1.8),
  type stripping (one line, Chapter 1.12), tsx (cross-reference Section 2.1.2, one line:
  `npm test` in acme-orders runs through it), `Map` (one line, Chapter 1.5), `throw` and
  `RangeError` (one line, Chapter 1.7), callback and higher-order function (forward
  reference to Chapter 1.2, at most one sentence), `this` (forward reference to Chapter
  1.2: "unlike scope, `this` is decided per call"), garbage collection (one sentence,
  Chapter 1.9).
- Behavior claims are backed by runs whose output shows them, or by the ECMAScript
  specification (tc39.es/ecma262) or MDN in the writer's own words when they cannot be
  shown (say so).
- Part 02 citations to honor (part-01.md section 1): "closures and stale captured
  values". Part 02 says components "capture values from the scope around them" (2.1.1),
  handlers "are closures ... they keep the values that existed when they were created"
  (2.3.3), and `StaleTicker` "closes over the first render's `count`" (2.4.3). 1.1.5 and
  1.1.6 must give definitions those sentences are true under: a closure keeps the
  *bindings* of its scope; a React render's `const count` is a new binding per render,
  so a closure created in render 1 sees render 1's binding forever. 1.1.6 names this
  React case in one paragraph with forward references to Sections 2.3.3 and 2.4.3 (no
  React code).

### 1.1.1 Why this matters, objectives and prerequisites

- File holds `# Chapter 1.1 — Values, Scope & Closures`, the `::: version` box (section
  5), then `## 1.1.1 Why this matters, objectives and prerequisites`.
- Scenario (realistic, no real company named): on Acme Orders' first multi-tenant
  release, two tenants received the same order number sequence interleaved ("A-1041"
  went to one tenant, "A-1042" to another) because the order-number counter was one
  module-level `let` shared by every tenant; the integration tests passed alone but
  failed when run together; a "copy" of a tenant's default settings object was edited
  and changed the defaults for every tenant (two bindings, one object); and after the
  finance team changed the VAT rate, one pricing function kept charging the old rate
  until a restart because it had captured the rate once at startup. Motivates values vs
  references (1.1.2), bindings and when they exist (1.1.3), where state lives (1.1.4),
  closures as private state (1.1.5), stale captured values (1.1.6), tests that catch
  shared state (1.1.7), and the lab's fix (1.1.8). No code in the scenario.
- Objectives (6-7, one line each, bare section numbers): predict what assignment and
  `===` do with primitives and objects (1.1.2); choose `const`, `let` or `var` and
  explain hoisting and the TDZ (1.1.3); resolve any identifier through the scope chain
  (1.1.4); use closures to hold private state (1.1.5); find and fix stale closures
  (1.1.6); write and run tests with node:test (1.1.7); build per-tenant order numbers
  without module-level mutable state (1.1.8).
- Prerequisites: basic programming in any language (variables, functions, `if`,
  loops); Node.js 26 installed and the repository set up (GUIDE.md). No earlier chapter.
  The syntax the audience already knows (`let`/`const` as keywords, arrow syntax,
  template literals, destructuring, spread, `?.`, `??`) is used without teaching; its
  meaning is taught where it matters (spread as a copy in 1.1.2).
- "TypeScript you will see" box (part-01.md section 4; inside the 500-word ceiling,
  about 180 words), as a `::: tip` callout after the prerequisites: how examples run
  (`node examples/1.1/x.mts`: Node.js removes the type annotations and runs the
  JavaScript, called type stripping, Chapter 1.12; acme-orders' `npm test` runs through
  tsx, Section 2.1.2) and why every file is strict TypeScript (one line: the course's
  compiler settings reject unchecked code; Chapter 1.12 explains each setting). Then
  the features with one line each: annotations (`: number`, `: string`, `: void`),
  `T[]` and `readonly T[]`, object shapes with `type`/`interface`, `readonly`, `?`;
  string-literal unions and `T | undefined`; `as const`; `import type`; type arguments
  such as `Map<string, number>`; function types `(n: number) => number`; `unknown`
  checked with `typeof`/`Array.isArray`. Ends: "Chapter 1.10 teaches all of this
  properly; until then, read annotations as comments the compiler checks." The box
  contains no code block (a list inside the callout is allowed; it counts toward the
  25% rule as bullet lines, so keep the rest prose).
- Terms defined: none. Examples: none.

### 1.1.2 Values: primitives and references

- Motivation: the scenario's settings "copy" that changed every tenant's defaults;
  assignment and `===` behave differently for numbers and objects, and code that
  assumes otherwise corrupts shared data.
- Intuition: a binding holds either a value itself (a number written on a card) or a
  way to reach an object (an address card pointing at one house). Copying the card
  copies the address, not the house.
- Definitions and internals:
  - **primitive value** (defined here): one of seven kinds, named only (number, bigint,
    string, boolean, symbol, null, undefined; "Chapter 1.4 covers each in depth");
    immutable: operations produce new values; `===` compares the values.
  - **object value (reference)** (defined here): objects, arrays and functions; a
    binding holds a reference to the object; `===` compares identity (same object),
    not contents (`{ id: "A-1" } === { id: "A-1" }` is false, probe).
  - **copy by value vs copy of a reference** (defined here): assignment and argument
    passing always copy what the binding holds; for a primitive that is the value, for
    an object it is the reference, so mutation through either binding is visible
    through both. State plainly that JavaScript passes arguments the same way
    (sometimes called "call by sharing"; the writer uses that name only as "sometimes
    called", without attributing it to the spec); reassigning a parameter never changes
    the caller's binding.
  - Spread (`{ ...order }`, `[...lines]`) creates a new outer object but copies nested
    references (shallow copy; "Chapter 1.3 defines shallow vs deep copy and
    `structuredClone`"; do not teach either).
  - Mutation and identity glossed.
- Figure 1.1.1 (diagram): two bindings `order` and `alias` pointing to one object; `n`
  and `m` each holding their own number.
- Smallest example: examples/1.1/values.mts: `let n = 1; let m = n; m++` prints `1 2`;
  `const alias = order; alias.total = 200` prints `200 true`; two equal-looking literals
  `===` prints `false` (probe output in section 6).
- Realistic: examples/1.1/tenant-defaults.mts: `defaultSettings` object; a function
  `settingsFor(tenantId)` returns it and a caller changes `currency`; every tenant now
  sees it; fixed by returning `{ ...defaultSettings }`; then a nested `lines`/`flags`
  array shows the shallow-copy limit (probe: pushing into the copy's array changes the
  original, `[ 1, 2 ]`).
- What-ifs: reassigning a parameter vs mutating it (examples/1.1/arguments.mts: the
  caller's object changes only in the second case); `const` with an object (the
  binding cannot be reassigned, the object can still change; forward to 1.1.3 for
  `const` and Chapter 1.3 for `Object.freeze`).
- Mistakes (step 7): comparing objects with `===` to check "same contents"
  (examples/1.1/same-contents.mts: a cart check that never matches); diagnosis: print
  `a === b` and the two objects; fix: compare the fields that define equality (order
  id); deep equality in tests via `assert.deepEqual` (named, taught in 1.1.7).
- Trade-offs: sharing references is cheap and how JavaScript works; copying costs
  allocation; choose by ownership (who may change the object). Immutability as a design
  choice is Chapter 1.3's; immutable updates in React are Section 2.3.4's (named).
- Performance/security/testing: copying large objects on every call costs time and
  memory (no numbers); shared mutable objects across tenants are a data-isolation risk
  (security); tests compare with `deepEqual` for contents and `equal` for identity.
- Terms defined: primitive value; object value (reference); copy by value vs copy of a
  reference. Glossed: mutation, identity.
- Examples: values.mts, tenant-defaults.mts, arguments.mts, same-contents.mts.

### 1.1.3 Bindings: let, const, var, hoisting and the temporal dead zone

- Motivation: a configuration read before it was initialized crashed checkout only on
  one code path; `var` in a loop gave every handler the same index.
- Intuition: entering a scope, JavaScript first reserves a labeled slot for every
  declaration (the names exist from the start); `var` slots are pre-filled with
  `undefined`, `let`/`const` slots are locked until their declaration line runs.
- Definitions and internals:
  - **binding** (defined here): the association of a name (identifier, glossed) with a
    storage slot in a scope; created by `let`, `const`, `var`, function declarations,
    parameters and imports (imports named only; Chapter 1.8).
  - **let, const, var** (defined here; one glossary row "binding (`let`, `const`,
    `var`)" per part-01.md): `const` cannot be reassigned (TypeError at runtime,
    TS2588 at compile time, probe); `let` can; both block-scoped; `var` is
    function-scoped (or module-scoped at the top of a module), may be redeclared, and at
    the top level of a classic script becomes a property of the global object (in a
    module it does not: probe prints `false`, section 6).
  - **hoisting** (defined here): the binding exists from the start of its scope;
    function declarations are hoisted with their value (callable before their line);
    `var` is initialized to `undefined`; `let`, `const` (and classes, named only,
    Chapter 1.3) are not initialized.
  - **temporal dead zone (TDZ)** (defined here): the time from entering the scope to
    the declaration's evaluation, during which reading or writing a `let`/`const`
    binding throws `ReferenceError: Cannot access 'x' before initialization` (probe).
    It is about time, not text position: a function declared above the `let` may read
    it if it is called after the declaration ran.
  - The comparison table (the one allowed table).
- Smallest example: examples/1.1/hoisting.mts: function called before its declaration
  (works), `var` read before assignment (`undefined`), `let` read before declaration
  (caught ReferenceError printed with `String(error)`), arrow function in a `const`
  called too early (ReferenceError).
- Realistic: examples/1.1/checkout-config.mts: `validateCheckout()` declared at the top
  reads `const maxLines` declared further down; called before the declaration runs it
  throws, called after it works (the "time, not position" point).
- What-ifs: `const` reassignment at runtime (TypeError caught and printed) and at
  compile time (examples/1.1/broken/const-reassign.mts: TS2588 "Cannot assign to
  'limit' because it is a constant."); TDZ read caught by tsc
  (examples/1.1/broken/tdz-read.mts: TS2448 "Block-scoped variable 'total' used before
  its declaration." plus TS2454, probe) versus checkout-config.mts, whose read happens
  inside a function: tsc accepts it (typecheck:examples passes) and only the run throws,
  so the TDZ is a runtime rule the compiler checks only in the simple case.
- Mistakes: `var` in a `for` loop collecting closures (examples/1.1/var-loop.mts prints
  `[ 3, 3, 3 ]`; with `let` `[ 0, 1, 2 ]`, probe): explain here only as "one binding vs
  one binding per iteration", with the closure explanation deferred to 1.1.5 (which
  reuses this file's output, not a new run); diagnosis: log the index inside and after
  the loop; fix: `let`.
- Trade-offs: opinion with reason: `const` by default, `let` when reassignment is the
  point, `var` never in new code (kept for reading legacy code and for the table).
- Performance/security/testing: no runtime performance difference worth choosing on
  (state as opinion, no numbers); TDZ errors surface only on the code path that runs,
  so tests must exercise each path; security: none specific (one sentence).
- Terms defined: binding (`let`, `const`, `var`); hoisting; temporal dead zone.
  Glossed: identifier, global object / `globalThis` (if not already in 1.1.2).
- Examples: hoisting.mts, checkout-config.mts, var-loop.mts, broken/const-reassign.mts,
  broken/tdz-read.mts, broken/tsconfig.json.

### 1.1.4 Scope, lexical scope and the scope chain

- Motivation: the scenario's module-level counter: state placed in the widest scope is
  shared by everything that can see it; and a name shadowed by a parameter made a
  function read the wrong tax rate.
- Intuition: nested rooms with one-way windows: code in an inner room can see out into
  every enclosing room, never in; looking up a name means checking the current room,
  then each enclosing room, out to the building's lobby (global).
- Definitions and internals:
  - **scope** (defined here, one row covering global, module, function and block
    scope): the region of code where a binding is visible. Global scope (glossed with
    `globalThis`), module scope (each file is a module: one line, Chapter 1.8; its
    top-level bindings are private to the file unless exported and shared by every
    importer, one sentence, evaluation details Chapter 1.8), function scope, block
    scope (`{}`, `if`, `for`, `switch`, `catch`).
  - **lexical scope** (defined here): scope is decided by where code is written, not
    where it is called from. Show with a function defined in one place and called from
    another that has its own `rate` binding (examples/1.1/lexical-scope.mts).
  - **scope chain** (defined here): the chain of environments (spec: environment
    records, named once, in plain words; https://tc39.es/ecma262/ "Environment Records")
    searched from inner to outer; first match wins (shadowing, glossed, may get a row:
    writer decides and logs); no match: `ReferenceError: x is not defined` when reading;
    when assigning, modules and strict mode throw instead of creating a global (probe:
    `ReferenceError: undeclared is not defined`). Strict mode glossed (modules are
    always strict; may get a glossary row, writer decides and logs).
  - `this` is not part of the scope chain: one sentence, Chapter 1.2.
- Figure 1.1.2 (diagram): the scope chain while an inner function runs: block -> function
  -> module -> global, with the lookup path of one name.
- Smallest example: examples/1.1/scope-chain.mts: nested functions, each printing names
  found at different levels, plus one shadowed name.
- Realistic: examples/1.1/module-state.mts plus examples/1.1/module-state-user-a.mts /
  user-b.mts (or a single file importing a helper module twice: writer chooses and
  logs) showing that two importers share one module-level `let` counter (same numbers
  continue); the fix (moving state into a function scope) is deferred to 1.1.5 and the
  lab. Keep module-loading explanation to one sentence plus the Chapter 1.8 reference.
- What-ifs: shadowing a parameter (`rate` inside vs outside); a `let` inside a block is
  invisible after it (ReferenceError caught); a top-level `var` in a module is not on
  `globalThis` (`false`, probe).
- Mistakes: accidental shadowing of an outer binding with a typo-free same name that
  hides an update (examples/1.1/shadowed-rate.mts: the function always uses its own
  default); diagnosis: follow the chain by hand from the use to the first declaration;
  fix: rename or remove the inner declaration. (The implicit-global case is shown under
  definitions, not again here.)
- Trade-offs: narrowest scope that works (opinion with reason: fewer readers and
  writers of a binding, easier tests); module scope for constants and functions, not
  for mutable per-request or per-tenant state.
- Performance/security/testing: lookups are resolved by where code is written, so
  engines can optimize them (one sentence, no internals; Chapter 1.9); module-level
  mutable state leaks between tenants and between tests (security and testing; the lab
  and 1.1.7 show it).
- Terms defined: scope (global, module, function, block); lexical scope; scope chain.
  Optional rows: shadowing, strict mode.
- Examples: scope-chain.mts, lexical-scope.mts, module-state.mts (+ helper files),
  shadowed-rate.mts.

### 1.1.5 Closures

- Motivation: the module-level counter must become per-tenant, private and impossible
  to change from outside, without a class (classes are Chapter 1.3).
- Intuition: a function carries a backpack: when it is created it keeps a link to the
  scope it was written in, and every call can reach into it, even after the outer
  function returned.
- Definitions and internals:
  - **closure** (defined here): a function together with the bindings of the scope in
    which it was created; in the spec model every function object keeps a reference to
    its creating environment (the [[Environment]] slot, named once, in plain words), and
    calling it creates a new environment whose outer link is that one. Closures keep
    bindings, not copies of values: if the binding changes, the closure sees the change
    (examples/1.1/closure-binding.mts). Every function in JavaScript is a closure in
    this sense; the word matters when the function outlives its scope.
  - Each call of the outer function creates new bindings, so two counters are
    independent (`makeCounter()` twice).
  - Loops: `let` in a `for` head creates one binding per iteration, so each closure
    keeps its own (explains the 1.1.3 `[ 0, 1, 2 ]` result); `var` gives one shared
    binding (`[ 3, 3, 3 ]`).
  - The outer bindings stay alive as long as a closure that can reach them is
    reachable (one sentence; garbage collection and leaks through closures, Chapter
    1.9).
- Figure 1.1.3 (diagram): two counters, each closure pointing to its own environment
  with `count`.
- Smallest example: examples/1.1/counter.mts: `makeCounter()` returning `increment` and
  `current` functions in an object; two counters print independent values;
  `count` is not reachable from outside (a `console.log("count" in counter)` false).
- Realistic: examples/1.1/order-sequence.mts: `createOrderSequence(prefix, start)`
  returning `{ next, peek }` (the lab's shape in miniature; the lab adds validation,
  per-tenant map and tests).
- What-ifs: two closures from the same call share one binding (`increment` and
  `current`); calling the factory again gives fresh state; changing a captured `let`
  from outside the closure after creation is seen by the closure.
- Mistakes: a factory that keeps its state in a module-level `let` instead of inside
  the function (all "independent" counters share it; examples/1.1/fake-private.mts);
  diagnosis: create two and see the second continue the first's numbers; fix: move the
  binding inside the factory.
- Trade-offs: closures vs module-level state (closures win for per-tenant or per-test
  state); closures vs classes with `#private` fields (named, Chapter 1.3: classes share
  methods through a prototype; closures create new functions per instance); closures
  vs plain objects (no privacy). Callbacks and functions returning functions are
  higher-order functions: one sentence forward reference to Chapter 1.2.
- Performance/security/testing: each factory call allocates new function objects (no
  numbers; Chapter 1.9 for memory); private state is not readable by other code in the
  process through the returned object (security: encapsulation, not a security
  boundary: say so); tests create a fresh instance per test (1.1.7).
- `::: interview` callout: the loop puzzle (`var` vs `let`), with the answer in prose
  right after (not a quiz; interviewers ask it).
- Terms defined: closure.
- Examples: closure-binding.mts, counter.mts, order-sequence.mts, fake-private.mts
  (and reuses var-loop.mts output from 1.1.3 by reference to its section, not
  re-pasted).

### 1.1.6 Stale closures

- Motivation: the scenario's VAT bug: a pricing function captured the rate at startup
  and kept using it after the configuration changed.
- Intuition: a closure that copied a value into its own binding holds a photograph; a
  closure that reads the shared binding (or calls a getter) looks through a window.
  Stale closures are photographs mistaken for windows. (Same "photograph" image as
  Section 2.3.3 uses for renders; consistent by design.)
- Definitions and internals:
  - **stale closure** (defined here): a closure whose captured binding still holds a
    value that no longer matches the current data, because the closure captured a
    binding that never changes (a `const` copy, a parameter, an older object) while the
    current data lives elsewhere (a reassigned binding or a newer object).
  - Three causes: copying a field into a local `const` at creation
    (`const vat = config.vatBps`); capturing an object reference and then replacing the
    object (`config = { ... }`) instead of mutating it, while the closure holds the old
    reference; capturing a parameter of a call that later calls replaced
    (the React case: each render's `count` is a new binding; Sections 2.3.3 and 2.4.3,
    one paragraph, no React code).
  - Fixes: read the current value at call time (through the shared binding or a
    getter function `() => config.vatBps`), pass the value as an argument, or recreate
    the closure when the data changes; each has a cost.
- Smallest example: examples/1.1/stale-vat.mts: amounts in minor units and VAT in basis
  points (integer arithmetic only, part-01.md section 4: no money formatting); probe:
  `stale(10000)` prints 2000 and the live version 2100 after `config` changes from
  2000 to 2100 bps.
- Realistic: examples/1.1/price-quoter.mts: `createQuoter(getRates: () => Rates)`
  (window) vs `createQuoter(rates: Rates)` (photograph), with a config reload in between;
  prints both quotes.
- What-ifs: mutating the captured object instead of replacing it (the closure sees the
  change: shows it is about bindings and references, 1.1.2); passing the rate per call.
- Mistakes: debugging walkthrough: symptom (old rate after reload), diagnosis (log the
  captured value and the current value at call time; ask "which binding does this
  function read, and when was it created?"), fix (function returning the current value; the book does not say "getter" before Chapter 1.3).
- Trade-offs: capturing on purpose is right when a value must stay fixed for the
  lifetime of a unit of work (an order priced at the rate in force when it was placed:
  opinion with reason; the domain decides); reading live is right for configuration.
  Both are legitimate; the bug is an unintended choice.
- Performance/security/testing: getters cost a call (negligible; no numbers);
  security: a stale permission or tenant id captured at startup is an authorization bug
  (one sentence, Part 08 named only); testing: a test that changes configuration
  between two calls catches stale closures (written in 1.1.7's style later, or here
  without node:test, plain output).
- Terms defined: stale closure.
- Examples: stale-vat.mts, price-quoter.mts.

### 1.1.7 Testing with node:test and node:assert/strict

- Motivation: the scenario's tests passed one by one and failed together: shared
  module-level state; tests must be fast, isolated and repeatable, and Node.js ships a
  test runner, so no install is needed.
- Intuition: each test is a small experiment with its own fresh equipment; an
  assertion is the expected reading written down beforehand.
- Definitions and internals:
  - **node:test** (defined here): Node.js's built-in test runner: `test(name, fn)`
    registers a test; `node --test <files>` runs files in separate processes (verify on
    nodejs.org/api/test.html, section 6) and reports pass/fail, counts and durations;
    a test fails if its function throws. `describe`/`it` named only (one sentence);
    hooks (`beforeEach`), mocks and coverage: Chapter 10.2.
  - **node:assert/strict** (defined here): the assertion module in strict mode:
    `assert.equal` (`===`-style comparison per the strict mode's rules; writer verifies
    the exact comparison, `Object.is` semantics, on nodejs.org/api/assert.html and
    words it without teaching `Object.is`, which is Chapter 1.4's), `assert.deepEqual`
    (structure and values), `assert.throws(fn, RangeError)`. Why the `/strict` import
    (non-strict legacy mode uses loose comparison; one sentence, Chapter 1.4 for
    coercion).
  - One line on `npm test` in acme-orders (runs every `src/**/*.test.*` file through
    tsx, Section 2.1.2), vs `node --test` for examples.
- Smallest example: examples/1.1/counter.test.mts testing `makeCounter` (a copy of
  counter.mts's factory in examples/1.1/counter-lib.mts, or the test imports
  counter.mts if that file only exports: writer decides and logs; examples must not
  print on import if imported by a test).
- Realistic: examples/1.1/shared-state.test.mts: two tests against a module-level
  counter: the second fails (probe output, section 6: `'A-1002' !== 'A-1001'`); the
  fixed version creates a fresh source per test and passes. Failure output trimmed
  (toolchain rules).
- What-ifs: running only one of the two tests (`--test-name-pattern`, writer verifies
  the flag on the API page) passes, which is exactly how shared state hides; changing
  test order changes which test fails.
- Mistakes: asserting objects with `assert.equal` (fails: different identity; 1.1.2)
  vs `assert.deepEqual`; diagnosis from the failure message; fix.
- Trade-offs: node:test vs Vitest/Jest (opinion with reason: no dependency, enough
  for this Part; Vitest is Chapter 10.5's); one behavior per test.
- Performance/security/testing: test files run in parallel processes (if verified);
  fresh instances keep tests independent of order.
- Terms defined: node:test; node:assert/strict (two glossary rows).
- Examples: counter.test.mts (+ counter-lib.mts if needed), shared-state.test.mts,
  shared-state-fixed.test.mts (or one file with both variants and a flag: writer decides
  and logs; a deliberately failing test file must not be picked up by any `npm` script
  (examples have none)).

### 1.1.8 Guided lab: per-tenant order numbers

- Matches part-01.md section 6 row 1.1: creates acme-orders/src/orders/order-number.mts
  and src/orders/order-number.test.mts; needs src/health.mts only (the existing
  `npm test` and `npm run typecheck`). No module-level mutable state. Nothing under
  acme-orders/web/ is touched.
- Steps (each with code and real output): (1) the naive module-level counter and why it
  fails (reference the 1.1.7 run; do not add it to src/); (2) `createOrderNumberSource`
  with a closure-held counter; (3) per-tenant numbering with `createTenantOrderNumbers`
  holding a `Map<string, OrderNumberSource>` in its closure; (4) tests; (5) run
  `npm test` and `npm run typecheck` in acme-orders/ (real output; the test count
  rises from 112 to 112 + the new tests, probe 2026-12-01; durations vary).
- API (probe-verified shape, section 6; the writer may refine names and logs changes):

  - `interface OrderNumberSource { readonly next: () => string; readonly peek: () =>
    number }` — `next()` returns `${prefix}-${n}` and advances; `peek()` returns the
    number the next call will use.
  - `interface OrderNumberOptions { readonly prefix: string; readonly start?: number }`
    with `start` defaulting to 1001 (matches the web app's "A-1001" ids); `start` that
    is not a positive integer throws `RangeError` (`Number.isInteger`; no
    `isSafeInteger`, which is Chapter 1.4's).
  - `createOrderNumberSource(options): OrderNumberSource`.
  - `createTenantOrderNumbers(prefixFor: (tenantId: string) => string):
    (tenantId: string) => string` — lazily creates one source per tenant id.
  - Tests: numbers start at 1001 and increase, `peek`; two sources are independent;
    tenants do not share counters (interleaved calls for "acme-demo" and a second
    tenant); a custom `start` (for example restoring from 2000); `RangeError` for 0,
    -1 and 1.5; each test creates its own instances.
- The text says what this lab does not solve: numbers restart when the process
  restarts and two processes would collide; durable, unique numbers need the database
  (sequences, Part 06) and idempotent creation (Part 07); named in two sentences.
- Terms defined: none.

### 1.1.9 Common mistakes and debugging clinic

- New material only (core sections own: object `===` for contents, shared defaults,
  shallow spread, `var` loop, const reassignment, simple TDZ, shadowing, implicit
  global, fake-private factory, stale VAT, `assert.equal` on objects, shared test
  state, the function-call TDZ). Each with broken code, real output, symptom,
  diagnosis, fix:
  1. `let` declared in one `case` of a `switch` and assigned in another: all cases
     share one block, so the second case hits the TDZ (examples/1.1/clinic-switch-tdz.mts;
     tsc accepts it, the run prints `Draft` then `ReferenceError: Cannot access 'text'
     before initialization`, probe in section 6); fix: braces around each case's body
     (one block per case) or a separate binding per case.
  2. A default parameter object shared by reference: `const DEFAULTS = {...}` used as
     `options = DEFAULTS` then mutated (`options.retries++`), so later calls see changed
     defaults (examples/1.1/clinic-shared-default.mts); fix: never mutate inputs; copy
     (`{ ...DEFAULTS, ...options }`).
  3. A closure that captures a loop variable declared outside the loop with `let`
     (one binding for all iterations, even with `let`), e.g. `let i; for (i = 0; ...)`
     (examples/1.1/clinic-outer-let.mts); fix: declare in the `for` head.
  4. Debugging method: read the error type and location (line:column) of a
     ReferenceError/TypeError; print identity with `===`; ask "which binding, which
     scope, created when?"; optional: `node --inspect-brk` with Chrome DevTools' Scope
     pane shows Local, Closure, Module and Global scopes (only if the writer verifies
     the Node debugging guide on nodejs.org on the day and states the pane names from
     a source; otherwise describe generically, no pane names).
- Examples: clinic-switch-tdz.mts, clinic-shared-default.mts, clinic-outer-let.mts
  (writer may rename; logs).
- Terms defined: none.

### 1.1.10 Exercises

- Six exercises, two per tier, in prose inside `::: exercise` callouts (no code or
  output in the section); solutions in 1.1.14, files in examples/1.1/solutions/
  (self-contained; tests run with `node --test`):
  - Guided 1: fix a cart "duplicate" function that shares its `lines` array with the
    original; print both carts before and after a change (ex-copy-cart.mts).
  - Guided 2: a list of per-line "remove" functions built in a loop that all remove the
    last line; fix and print (ex-loop-handlers.mts).
  - Independent 1: `createIdGenerator(prefix)` with `next()` and `reset()`, plus
    node:test tests proving independence of two generators (ex-id-generator.mts +
    ex-id-generator.test.mts).
  - Independent 2: a discount function that goes stale after a promotion changes;
    rewrite with a getter and add a test that changes configuration between calls
    (ex-promo.mts + ex-promo.test.mts; integer minor units, fixed-amount discounts).
  - Challenge 1: extend the lab's idea in a self-contained file: per-tenant sources
    that can be restored from a last-issued number and reset for one tenant only,
    without exposing the internal map (ex-tenant-numbers.mts + test).
  - Challenge 2: a scope-chain simulator: `resolve(name, chain)` over an array of
    `Map<string, Slot>` scopes (innermost first) where a slot is initialized or in its
    TDZ; returns the value of the first match, throws `ReferenceError` with the same
    messages as JavaScript for "not defined" and "before initialization"; tests for
    shadowing, TDZ and missing names (ex-scope-sim.mts + test).
- Exercise solution notes for 1.1.14 are recorded in this plan by the 1.1.10 writer
  (each solution probed with a throwaway run).

### 1.1.11 Interview questions

- 10 questions in `::: interview` callouts: a bold numbered question, a model answer of
  80-100 words, and one follow-up question; follow-up answers (2-3 sentences) in
  1.1.14. Ceiling 1,000 prose words. Questions:
  1. What is the difference between primitive and object values in assignment,
     comparison and argument passing? Is JavaScript pass-by-reference?
  2. When do you use `const`, `let` and `var`, and why?
  3. What is hoisting, and what is the temporal dead zone?
  4. What is lexical scope, and how is an identifier resolved?
  5. What is a closure? Give a production use.
  6. Explain the `var`-in-a-loop closure puzzle and its fix.
  7. What is a stale closure, how do you find it, and how do you fix it?
  8. How do closures give you private state, and how does that compare with a class
     with `#private` fields? (answer names Chapter 1.3)
  9. Why is module-level mutable state risky in a multi-tenant server, and how do you
     test for it?
  10. What does a closure keep alive, and when can that become a problem? (answer
      stays at "reachable bindings stay in memory"; leaks are Chapter 1.9's)
- No new examples; answers cite the chapter's example files by name. Follow-up notes for
  1.1.14 are recorded in this plan under "Interview follow-up notes".

### 1.1.12 Self-check quiz

- 9 numbered short-answer questions, no answers here. 3 "what does this print"
  questions with code in examples/1.1/quiz/ (assignment and mutation through two
  bindings plus `===`; hoisting of a function, a `var` and a `let` read inside
  `try`/`catch` printing `String(error)`; two counters and a shared closure binding),
  shown without output; real output and answer notes recorded in this plan under "Quiz
  answer notes".

### 1.1.13 Summary, cheat sheet and further reading

- Summary paragraph of 1.1.2-1.1.8.
- Cheat sheet: one runnable, type-checked file examples/1.1/cheat-sheet.mts whose
  comments state the rules (primitives copy values, objects copy references; `===` on
  objects is identity; spread is shallow; `const` by default; TDZ is about time;
  lexical scope; closures keep bindings; stale closure fixes; fresh instances per test),
  with real output.
- Further reading (fetch each on the day of writing; list only pages that load; at
  most eight bullets; official docs and primary sources only): ECMAScript specification
  (Environment Records; `let`/`const` declarations), MDN pages on closures,
  `let`, `const`, `var`, hoisting (glossary page), scope (glossary page), Node.js test
  runner and assert API pages. URLs in section 6.

### 1.1.14 Answer Key

- 700-770 prose words: 9 quiz answers with explanations (quiz files re-run, output must
  match the plan notes), all six exercise solutions with real output (files in
  examples/1.1/solutions/), 10 interview follow-up answers of 2-3 sentences each.
  Insert code and output by script from the files and real runs.

## 2. Terms

Owned by this chapter (part-01.md section 3), with the defining section:

| Term | Section |
| --- | --- |
| primitive value | 1.1.2 |
| object value (reference) | 1.1.2 |
| copy by value vs copy of a reference | 1.1.2 |
| binding (`let`, `const`, `var`) | 1.1.3 |
| hoisting | 1.1.3 |
| temporal dead zone | 1.1.3 |
| scope (global, module, function, block) | 1.1.4 |
| lexical scope | 1.1.4 |
| scope chain | 1.1.4 |
| closure | 1.1.5 |
| stale closure | 1.1.6 |
| node:test | 1.1.7 |
| node:assert/strict | 1.1.7 |

Additional glossary rows allowed (writer decides and logs): shadowing (1.1.4), strict
mode (1.1.4), environment record (1.1.4, only if the text uses the term beyond one
mention). Glossed inline, no rows: value, identifier, mutation, identity, global object
/ `globalThis`, call by sharing.

Cross-referenced, not redefined (forward references, at most one plain sentence each,
never taught here): the seven primitive types in depth, `typeof`, `===` vs `==` and
`Object.is` (Chapter 1.4); first-class and higher-order functions, callback, `this`
(Chapter 1.2); immutability, `Object.freeze`, shallow vs deep copy, `structuredClone`,
classes and `#private` fields (Chapter 1.3); `Map` (Chapter 1.5); `throw`, `RangeError`
and errors (Chapter 1.7); module, `import`/`export`, module evaluation (Chapter 1.8);
garbage collection and memory leaks through closures (Chapter 1.9); TypeScript types
(Chapter 1.10); type stripping and tsconfig (Chapter 1.12); tsx (Section 2.1.2, earlier
Part, existing glossary row); immutable update (Section 2.3.4); state as a snapshot and
stale values in effects (Sections 2.3.3 and 2.4.3); Vitest (Chapter 10.5); test
doubles, hooks and coverage (Chapter 10.2); database sequences (Part 06), idempotency
(Part 07), authorization (Part 08).

Not used at all: classes, `Object.is`, promises, `async`/`await`, timers
(`setTimeout`), generators, `AbortController`, `WeakMap`/`WeakRef`, Temporal, BigInt,
`Intl`, Zod, any generic declaration, `as` assertions (other than `as const`), `!`,
`satisfies`, enums, namespaces, decorators.

## 3. Lab

Matches part-01.md section 6, row 1.1 (creates src/orders/order-number.mts + test; needs
health.mts only). Needs from earlier: acme-orders/package.json scripts `test` (tsx,
glob `{src,web}/**/*.test.*`, which already matches `src/orders/*.test.mts`) and
`typecheck` (`tsc` over `src/**/*.mts`, then `tsc -p web`); src/health.mts and its test.
No install. No package.json, tsconfig.json or web/ change.

Creates in acme-orders/:
- src/orders/order-number.mts: `OrderNumberSource`, `OrderNumberOptions`,
  `createOrderNumberSource`, `createTenantOrderNumbers` (section 1, 1.1.8). Header
  comment `// file: acme-orders/src/orders/order-number.mts`. No module-level `let`;
  the only module-level bindings are the exported functions and types (and at most a
  `const DEFAULT_START = 1001`).
- src/orders/order-number.test.mts: the tests listed in 1.1.8, node:test +
  node:assert/strict, importing `./order-number.mts`.

`npm test` and `npm run typecheck` must pass in acme-orders/; `npm run
typecheck:examples` and `node scripts/check-book.mjs` at the root. acme-orders/README.md
gains one line naming src/orders/ (writer's choice; logged) or stays unchanged.

## 4. Word budget

6,600 prose words (part-01.md section 7: 6,600 for 1.1, "includes the 'TypeScript you
will see' box"). Core sections 1.1.2-1.1.7 total 3,000; 1.1.1 500 including the box
(about 180 words); interview 1,000 (10 questions, 80-100-word answers); Answer Key 700
(floor; ceiling 770). Per-section budgets in section 1; they are ceilings. The chapter
must land within 5,500-7,000 and within 10% of 6,600 (5,940-7,000).

## 5. Versions (`::: version` box in 1.1.1)

From course/versions.md (part-01.md section 8): Node.js 26.14.0, TypeScript 6.0.3,
@types/node 26.6.6, tsx 4.23.15 (acme-orders `npm test` only). The box also states that
the language features of this chapter (`let`/`const`, block scope, TDZ) date from
ECMAScript 2015 and are not version-sensitive in Node 26; that sentence needs no source
beyond the spec's edition history (writer cites tc39.es/ecma262 or MDN's browser
compatibility only if stated; otherwise drop it).

Version notes inside sections: node:test details that changed across Node releases, if
the writer uses any (for example default file patterns of `node --test` and whether
they include `.mts` under type stripping; stability of `--test-name-pattern`), checked
on https://nodejs.org/api/test.html for v26 and flagged with `::: version` (1.1.7). Type
stripping is on by default in Node 26 (`process.features.typescript === "strip"`,
course/versions.md runtime facts), one version note in the 1.1.1 box at most.

No new rows in course/versions.md.

## 6. Verification notes

Checked on 2026-12-01 (Node.js 26.14.0 via `source /opt/nvm/nvm.sh && nvm use 26`,
TypeScript 6.0.3, tsx 4.23.15; scratch files in the session scratchpad and a temporary
examples/zz-probe/ and acme-orders/src/orders/, all deleted after the probe):

- `try { console.log(total) } catch (e) { console.log(String(e)) }; let total = 5`
  prints `ReferenceError: Cannot access 'total' before initialization`. An arrow
  function in a `const` called before its line: `ReferenceError: Cannot access
  'sayLater' before initialization`. `var hoisted` read early: `undefined undefined`
  for `typeof hoisted, hoisted`. A function declaration called before its line works.
- `const` reassignment at runtime: `TypeError: Assignment to constant variable.`
  Uncaught, Node prints the file URL with line, the source line, a caret, the error and
  a stack with `node:internal/modules/esm/...` frames (so the text trims it).
- `for (var i ...)` pushing `() => i` three times then calling: `[ 3, 3, 3 ]`; with
  `let`: `[ 0, 1, 2 ]`.
- In an `.mts` module: top-level `var moduleVar` gives `"moduleVar" in globalThis` ===
  `false`; assigning an undeclared name throws `ReferenceError: undeclared is not
  defined`; a function declared in a block is not on `globalThis` (`undefined`).
- References: `alias.total = 200` changes `order.total` (`200 true`);
  `{ id: "A-1" } === { id: "A-1" }` is `false`; `let m = n; m++` leaves `n` at 1;
  spread copy shares nested arrays (`[ 1, 2 ]`).
- Stale capture: `const vat = config.vatBps` (2000) then `config = { vatBps: 2100 }`:
  stale closure gives 2000 for 10000 minor units, live closure 2100.
- `switch` with `let text` declared in `case "draft"` and assigned in `case "placed"`:
  tsc 6.0.3 reports nothing (exit 0); `label("draft")` prints `Draft`, `label("placed")`
  throws `ReferenceError: Cannot access 'text' before initialization`. A function that
  reads a later `const` is accepted by tsc (the read is inside a function body).
- tsc (TypeScript 6.0.3, examples/tsconfig.json options via a temporary
  examples/zz-probe/tsconfig.json extending ../tsconfig.json): TDZ read at top level
  gives `TS2448: Block-scoped variable 'total' used before its declaration.` and
  `TS2454: Variable 'total' is used before being assigned.`; const reassignment gives
  `TS2588: Cannot assign to 'limit' because it is a constant.` (plus TS6133 unused if
  the const is never read: the broken file must read it, or the writer shows both); a
  `var` used after its `for` loop is accepted. A config placed outside the repository
  fails with TS2688 (cannot find `node` types), hence broken/ lives in examples/1.1/.
- node:test: a module-level counter with two tests expecting "A-1001" each: first
  passes, second fails with `AssertionError [ERR_ASSERTION]: Expected values to be
  strictly equal:` / `'A-1002' !== 'A-1001'`, followed by a stack with absolute paths
  and `actual`/`expected`/`operator` fields. Passing output lines look like
  `✔ name (0.79ms)` plus `ℹ tests 3 ... ℹ duration_ms ...` (durations vary).
- Lab prototype (the API in section 1, 1.1.8) in acme-orders/src/orders/ with three
  tests: `npm test` passed with 115 tests (so the baseline is 112), `npm run typecheck`
  passed, `node --test src/orders/order-number.test.mts` passed 3. Prototype deleted;
  the 1.1.8 writer writes the lab from scratch.

Not verified yet (the writer checks on the day and logs; if unverifiable, state it as
unverified or drop it):

- Exact semantics of `assert.equal` in strict mode (nodejs.org/api/assert.html), and how
  to word it before Chapter 1.4 defines `Object.is`.
- `node --test` behavior: whether files run in separate processes by default
  (`--experimental-test-isolation` / isolation mode naming in v26), default file
  patterns (do they include `.mts`/`.ts` with type stripping?), `--test-name-pattern`
  status (nodejs.org/api/test.html and nodejs.org/api/cli.html).
- ECMAScript spec section names: "Environment Records", the function object's
  [[Environment]] internal slot, `CreatePerIterationEnvironment` for `for (let ...)`
  (https://tc39.es/ecma262/). Name them only as verified.
- Chrome DevTools Scope pane labels when debugging Node (1.1.9 item 4).
- MDN URLs for further reading: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Closures,
  .../Reference/Statements/let, .../Reference/Statements/const,
  .../Reference/Statements/var, https://developer.mozilla.org/en-US/docs/Glossary/Hoisting,
  https://developer.mozilla.org/en-US/docs/Glossary/Scope; Node:
  https://nodejs.org/api/test.html, https://nodejs.org/api/assert.html; spec:
  https://tc39.es/ecma262/.
- The phrase "call by sharing": used only as "sometimes called", never attributed.

## 7. Notes recorded by section writers

(Interview follow-up notes (1.1.11) and quiz answer notes (1.1.12) are added here by
their writers.)

### Exercise solution notes (1.1.10)

Each solution was probed on 2026-12-01 with Node.js 26.14.0 using throwaway files under
examples/1.1/solutions/ (deleted afterwards); `npm run typecheck:examples` passed with
them in place. The 1.1.14 writer recreates and reruns them. Stay inside the chapter's
TypeScript subset: no discriminated unions, no `@ts-expect-error`.

- Guided 1, ex-copy-cart.mts: `interface Line { sku; quantity }`, `interface Cart { id;
  lines: Line[] }`; broken `{ ...cart, id }`, fixed `{ ...cart, id, lines:
  [...cart.lines] }`. Printed `broken: 2 2`, `before: 1 1`, `after: 1 2`,
  `same array: false`.
- Guided 2, ex-loop-handlers.mts: lines `["MUG", "TEA", "PEN"]`; broken version uses
  `let i;` declared before `for (i = 0; ...)` (the 1.1.9 clinic case, so the exercise
  points to 1.1.9); fixed version declares `let i` in the `for` head. Printed
  `[ 'remove line 3', 'remove line 3', 'remove line 3' ]` then
  `[ 'remove line 0 (MUG)', 'remove line 1 (TEA)', 'remove line 2 (PEN)' ]`.
- Independent 1, ex-id-generator.mts + test: `let count = 0` inside the factory;
  `next()` returns `${prefix}-${count}` after incrementing; `reset()` sets 0. Tests:
  counts up "CUS-1", "CUS-2"; two generators independent (INV-1 after two CUS ids, then
  CUS-3); reset affects only its own (CUS-1 again, INV-2). 3 tests passed.
- Independent 2, ex-promo.mts + test: `interface Promo { readonly discountMinor }`;
  `createStaleDiscounter(promo)` copies `const discount = promo.discountMinor`;
  `createDiscounter(getPromo: () => Promo)` reads at call time; both return
  `Math.max(0, totalMinor - discount)`. Tests with `let promo` replaced 500 -> 1500:
  getter 9500 then 8500; stale stays 9500; floor at 0 (1000 - 1500 -> 0). 3 passed.
- Challenge 1, ex-tenant-numbers.mts + test: `createTenantNumbers(prefixFor)` returns
  `{ next, restore, reset }` closing over `new Map<string, number>()` (tenant -> next
  number, default 1001); `restore` sets `lastIssued + 1` and throws `RangeError` unless
  a positive integer (`Number.isInteger`); `reset` deletes the tenant's entry. Tests:
  restore 2000 -> "A-2001" while "beta" gets "B-1001"; reset of acme-demo gives
  "A-1001" while beta continues "B-1002"; `assert.throws` for 0 and 1.5;
  `Object.keys(...)` deepEqual `["next", "restore", "reset"]`. 4 passed.
- Challenge 2, ex-scope-sim.mts + test: `interface Slot { readonly initialized:
  boolean; readonly value: unknown }`, `type Scope = Map<string, Slot>`;
  `resolve(name, chain: readonly Scope[])` loops innermost first, skips scopes without
  the name, throws `new ReferenceError(`Cannot access '${name}' before
  initialization`)` for an uninitialized slot, else returns its value; after the loop
  throws `${name} is not defined`. Tests (assert.throws with `{ name, message }`):
  inner `rate` 2100 shadows module 2000 and `tenant` resolves outward; an inner TDZ
  slot throws even though an outer `rate` exists; missing name throws
  "missing is not defined". 3 passed, identical across two runs. The messages match
  Node's own (`ReferenceError: x is not defined` checked with `node -e`; the TDZ
  message is the one shown in Section 1.1.3).

### Interview follow-up notes (1.1.11)

Recorded 2026-12-01 for the 1.1.14 writer (2-3 sentences each there). Cited example
outputs re-run with Node.js 26.14.0 on 2026-12-01, unchanged; item 6 checked with a
throwaway `node -e` run (factory parameter `[ 0, 1, 2 ]`; `for (const t of ...)` gives
`[ 'x', 'y', 'z' ]`; `map` index parameter `[ 0, 1, 2 ]`).

1. Change a copy safely: copy before changing, `{ ...obj }` gives a new outer object,
   but nested arrays and objects are still shared (tenant-defaults.mts: `default
   channels [ 'email', 'sms' ]`), so copy each level you change; deep copies are
   Chapter 1.3's. Or never mutate an input (clinic-shared-default.mts).
2. Top-level `var` in a module: it stays in module scope, so hoisting.mts printed
   `on globalThis: false`; only at the top of a classic script does it become a
   property of the global object.
3. tsc and the TDZ: a direct top-level read is reported (broken/tdz-read.mts: TS2448
   and TS2454), but a read inside a function depends on when the function is called,
   which tsc does not track; checkout-config.mts passes typecheck:examples and throws
   at run time.
4. Assigning an undeclared name: modules run in strict mode, so it throws
   `ReferenceError: undeclared is not defined` (broken/out-of-scope.mts) and tsc reports
   TS2304; outside strict mode it would create a global property (not run in this
   chapter).
5. Every function a closure: yes in the specification's sense, since every function
   object stores the environment it was created in; the word matters when the function
   outlives that scope, as when a factory returns it.
6. Other ways to give each function its own index: pass the index as an argument to a
   function that returns the closure (each call creates a new parameter binding), or
   use the index parameter of a `map` callback (Chapter 1.2); `for (const x of ...)`
   also gets a binding per iteration.
7. Capturing on purpose: when a value must stay fixed for a unit of work, such as
   pricing a placed order at the rate in force when it was placed (Section 1.1.6), or
   the lab's `prefix` read once as a deliberate snapshot (Section 1.1.8); name it and
   comment it so the choice is visible.
8. Testing private state: test through the public functions (`next` and `peek` in the
   lab tests; counter.test.mts checks `current()` after increments); do not export the
   internals for tests, because the test then pins the implementation.
9. Two processes: no; each process has its own closures and `Map`, so two processes
   issue the same numbers and a restart starts again at 1001 unless restored (`start`);
   durable unique numbers need a database sequence (Part 06).
10. What releases the memory: once nothing reachable refers to the closure (removed
    from the `Map`, its binding reassigned), its environment becomes unreachable and
    garbage collection may free it; when that happens is the engine's choice (Chapter
    1.9).

### Quiz answer notes (1.1.12)

Recorded 2026-12-01 for the 1.1.14 writer. Code questions run from the repository root
with Node.js 26.14.0, each twice with identical output; `npm run typecheck:examples`
passes with examples/1.1/quiz/. Paste the output below with its command line.

1. Code: examples/1.1/quiz/q1-aliases.mts. Real output:
   ```text
   $ node examples/1.1/quiz/q1-aliases.mts
   3 2 10
   true false
   ```
   `alias` holds the same reference as `line`, so `alias.qty = 3` changes the one
   object; the spread made a separate object (copied when `qty` was 1, so 2); `qty`
   copied the primitive 1, and reassigning it leaves the object alone. `===` on objects
   compares identity: same object `true`, copy `false` (1.1.2).
2. `const` fixes the binding, not the object: mutating a property changes the object
   the binding refers to; assigning a new object rebinds, which throws
   `TypeError: Assignment to constant variable.` at run time (tsc reports TS2588 first)
   (1.1.3).
3. The binding exists from the start of its scope but is uninitialized until its
   declaration runs; a read inside a function written above the declaration is fine if
   the function is called after the declaration ran, and throws if called before
   (checkout-config.mts, clinic-switch-tdz.mts) (1.1.3).
4. Code: examples/1.1/quiz/q4-hoisting.mts. Real output:
   ```text
   $ node examples/1.1/quiz/q4-hoisting.mts
   order A-1001
   undefined
   ReferenceError: Cannot access 'currency' before initialization
   order A-1001
   eu
   EUR
   ```
   First call: the function declaration is initialized with its function at the start
   of the scope; `var region` exists and holds `undefined`; `let currency` is in its
   TDZ, so the read throws and `catch` prints `String(error)`. Second call: all three
   declarations have run (1.1.3).
5. 2000: lexical scope; `vatFor` resolves `rate` from where it is written (its own
   scope, then module scope), never from its caller (lexical-scope.mts) (1.1.4).
6. It keeps the binding (the variable itself), not a copy of its value: later
   assignments to that binding are visible to the closure (closure-binding.mts); a new
   binding per call or per `let` loop iteration gives each closure its own (1.1.5).
7. Code: examples/1.1/quiz/q7-shared-binding.mts. Real output:
   ```text
   $ node examples/1.1/quiz/q7-shared-binding.mts
   A-1 B-2
   ```
   Each call of `makeTickets` creates a new `last` binding; `next` and `reset` from
   the same call share it. `a.reset()` sets `a`'s `last` to 0, so `a.next()` gives
   `A-1`; `b`'s `last` was 1, so `b.next()` gives `B-2` (1.1.5).
8. The old value: the `const` copied the number once, and replacing `config` does not
   change it (stale-vat.mts: `changed: 2000 2100`). Fixes (1.1.6): read the current
   value at call time, pass it as an argument, or recreate the closure when the data
   changes; any two.
9. Module-level state shared by both tests: the first test advanced the counter to
   1002. Fix: create fresh state per test, by calling the factory inside each test
   (shared-state-fixed.test.mts) (1.1.7).
