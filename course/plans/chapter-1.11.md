# Chapter 1.11 Plan — Generics & Type-Level Programming

Status: approved (automatic, 2026-12-09)

Written 2026-12-09. Binding for sections 1.11.1-1.11.15. Follows course/plans/part-01.md
(approved, binding: term ownership section 3, allowed-before-taught section 4, example
conventions section 5, lab arc section 6 row 1.11, word budget section 7 (6,600),
versions section 8) and course/decisions.md (default anatomy mapping, 2026-11-17;
"Reproducible error output", 2026-11-18; "Examples must not import acme-orders code" and
"Planning rules from the Chapter 2.2 review", 2026-11-19; "Section budgets are
ceilings", 2026-11-19; Part 01 plan approved, 2026-12-01; "Section 1.3.14 answer key",
2026-12-02; the Chapter 1.4-1.10 review resolutions, 2026-12-02 to 2026-12-09, including
the check-book rule on prose lines starting "1. ", GUIDE.md section 3 "Shell notation
used in the book" and "every pasted output is reproducible from the finished tree"; the
Chapter 1.10 plan and review notes for the 1.11 planner; the usage-limits rule in
CLAUDE.md). Shape follows course/plans/chapter-1.10.md. No deviation from the Part plan;
the clarifications (lab files beyond the Part plan's change list) are in section 3.

This chapter teaches the type system as a small programming language, and its subject
is again the compiler's own output. Every inferred type, every type-level result and
every error message pasted in the book therefore comes from a real run of TypeScript
6.0.3 (section 1, "Toolchain rules"), and every claim about type-level behavior is run
before it is written: type-level code invites confident statements that are false
(for example about unions and `Omit`, or about recursion limits), so the plan lists
the probes already run and the writers run the rest.

## 1. Sections

Files live in book/01-javascript-typescript/. Examples live in examples/1.11/, are run
from the repository root, and are type-checked by examples/tsconfig.json through
`npm run typecheck:examples` (its `include` already covers `**/*.mts`; its `exclude`
skips `*/broken/**`, `*/quiz/broken/**` and `*/solutions/broken/**`; this chapter adds
one entry, `*/exercises/broken/**`, see "Exercise starters" below; probed 2026-12-09:
with the entry the root check ignores a deliberately broken file in
examples/zz-probe/exercises/broken/, without it the root check fails). Example tests
are `examples/1.11/**/*.test.mts` and run with `node --test <file>`. Files under
examples/ never import from acme-orders/ and never import from another chapter's
folder (copy a helper instead; the generic helpers of the lab are copied into examples,
not imported). A test file never imports a module that prints demo output: demo runs
live in separate files (decision 2026-12-02, 1.3.14), so `node --test` output shows
only test lines.

### Determinism rules (binding)

Nothing in this chapter depends on time, memory or the machine, so every pasted output
must be identical on every run. Each writer still runs every example and every capture
command twice and logs it (a changed line is a bug in the capture, not a reason to paste
one of the two). Paths: compiler output holds repository-relative paths because the
commands run from the repository root; a capture that prints an absolute path is piped
through `sed "s|$PWD/||g"`. No timing, no `--extendedDiagnostics` numbers and no
"checking took N ms" claims anywhere: the chapter says that deep type-level code costs
compile time and names TS2589 as the visible limit, and does not quote durations.

### Toolchain rules (binding)

- Run-time examples run with `node examples/1.11/<file>.mts` (type stripping, Section
  1.1.1). Probe 2026-12-09 on Node.js 26.14.0: a file using generic functions and
  classes (`<T>`, `<T extends object>`, a defaulted `<T = number>`), an arrow generic
  `<T,>(v: T) => v` (the trailing comma is only needed in `.tsx` files), a `const` type
  parameter, `in out` variance annotations, an overload list, an instantiation
  expression (`id<number>`), conditional, mapped and template literal type aliases
  and `satisfies` runs and prints its values: type stripping erases all of it (so the
  text says that generics, like every type, do not exist at run time, Section 1.10.2).
- Compile errors come from examples/1.11/broken/. Its tsconfig.json is a copy of
  examples/1.10/broken/tsconfig.json with the comment naming Chapter 1.11 and `include`
  `["*.mts"]` (a syntax-error file goes in examples/1.11/broken/syntax/ as in
  examples/1.10/broken/syntax/, with its own capture note). Each file is small, uses
  every variable it declares (the root config sets `noUnusedLocals`, which adds a TS6133
  line per unused name, so the files `export` what they declare or use it) and
  produces the one error the text shows. The capture is
  `npx tsc -p examples/1.11/broken | grep -A <n> '<file-stem>.mts(.*TS<code>' | fold -s
  -w 90`, trailing spaces removed, exactly as Chapter 1.10 explained `-A n`: the first
  use (1.11.2) cites Section 1.10.2 and GUIDE.md section 3 in one clause and does not
  re-teach it. `n` is exactly the number of indented explanation lines of that message
  (the 2026-12-09 probe below lists them), and each writer checks that the line after
  the pasted block is not part of the message. The text names the code (TS2345 and so
  on) and says it is a compiler-assigned number; it cites a typescriptlang.org page
  for a code only if the writer finds one.
- Types are shown with a tool, not with editor tooltips: examples/1.11/tools/reveal.mts,
  a copy of examples/1.10/tools/reveal.mts (Section 1.10.2) extended in two ways, both
  prototype-verified 2026-12-09 (the writer re-types it from the plan): (1) it formats
  with `checker.typeToString(type, undefined, ts.TypeFormatFlags.NoTruncation |
  ts.TypeFormatFlags.InTypeAlias)`, which expands one level of type alias, so
  `Partial<O>` prints `{ id?: string | undefined; n?: number | undefined; }` instead of
  its name (without the flag the tool prints `Partial<O>`, which shows nothing); (2) it
  also reports every call `revealType<SomeType>()` as `<SomeType text> = <type>` using
  `node.typeArguments`, `checker.getTypeFromTypeNode`, so a type alias can be inspected
  without a value. The demo file declares its own no-op `function revealType<T>():
  void {}` (its first use shows a generic function with a type parameter that is never
  used, which is the point of the helper; it is read after Section 1.11.2). Command:
  `node examples/1.11/tools/reveal.mts examples/1.11/<file>.mts`. The names
  (`getTypeFromTypeNode`, `getTypeAtLocation`, `typeToString`, `NoTruncation`,
  `InTypeAlias`, `typeArguments`) are in `node_modules/typescript/lib/typescript.d.ts`
  (grep 2026-12-09); typescriptlang.org does not document the compiler API, so the text
  says "the TypeScript package's own typings", as Section 1.10.2 did. A long expanded
  type is one line; the writer keeps examples small so the pasted line is at most 90
  characters, otherwise the text shows it wrapped with `fold -s -w 90` (a `text` block
  line limit is 90 like code).
- Type tests: Section 1.10.8 defined `// @ts-expect-error` and type tests; this chapter
  adds an `Equal<A, B>` helper for type-level results (it is itself conditional types
  and tuple wrapping, introduced in 1.11.5, used from 1.11.6 on and by the lab and the
  exercises): `type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) :
  false` (the brackets stop distribution, Section 1.11.5), and `function expectType<T>(
  _value: T): void {}` for "this expression has exactly this type" checks written as
  `const check: Equal<typeof result, number[]> = true;` (a `true` that does not
  compile when the types differ; the writer probes a deliberate mismatch and saves it
  in broken/). `npm run typecheck` (acme-orders) and `npm run typecheck:examples`
  type-check type tests; `node --test` and `npm test` never see them (the text says so,
  as 1.10.8 did). At run time a type-test line must be harmless to run.
- TypeScript subset: this chapter teaches everything the Part plan assigns to 1.11.
  Still not used, each with the inline line and forward reference named in "Inline
  explanations": declaration files and `declare` (the examples avoid `declare` by
  using function parameters and `revealType`; the probe files used `declare const`
  and the writers must not), type predicates (`value is T`) and assertion functions
  (Chapter 1.12; a generic type guard is named in a one-line forward reference only),
  tsconfig options beyond naming `noUncheckedIndexedAccess` where a pasted type
  depends on it (one gloss in 1.11.6, Chapter 1.12), `unique symbol`, enums,
  namespaces, parameter properties, decorators, `ThisType`, `InstanceType` and
  `ConstructorParameters` (named once as "more in the Handbook's Utility Types page").
- `as` appears only in the brand constructor of the lab (one assertion, in `makeId`),
  and in what-ifs that show a lie; no `any` except where a library returns it
  (`JSON.parse`) and in one what-if; `!` nowhere; `@ts-ignore` nowhere.
- Generic syntax in code that Node.js runs: generic parameter lists, constraints,
  defaults, `const`, `in`/`out` and overload signatures are erased (probe above);
  type-only declarations (`type`, `interface`) that nothing runs are fine. Code lines
  stay at most 90 characters: long conditional and mapped types are broken after `=`,
  `?` and `:` with two-space indentation (the style of the probes).

### Exercise starters (binding)

Review 1.1, item 10, adapted as in Chapter 1.10: every exercise that fixes or extends
code names its starter under examples/1.11/exercises/. Two kinds:

- A starter that type-checks and runs (the type is too loose): the solution's test
  file holds the `@ts-expect-error` and `Equal` type tests that go red against the
  starter; `npx tsc -p examples` (or `npm run typecheck:examples`) stays green because
  the type tests live under solutions/. The exercise text names the lines to add and the
  command, which stays reproducible at any later point because the starter file is
  never edited in place (the exercise says "copy it to solutions/").
- A starter that does not compile (the compile error is the exercise): it lives in
  examples/1.11/exercises/broken/<name>/ with its own tsconfig.json (extends
  `../../../../tsconfig.json`, that is examples/tsconfig.json, `include` `["*.mts"]`,
  `exclude` `[]`), excluded from `npm run typecheck:examples` by the new entry
  `"*/exercises/broken/**"` in examples/tsconfig.json (the 1.11.11 writer makes this
  one-line change and checks that `npm run typecheck:examples` still passes and that
  `npx tsc -p examples/1.11/exercises/broken/ex-deep-types` still prints the errors the
  Answer Key pastes). The reproducible command is
  `npx tsc -p examples/1.11/exercises/broken/<name>` from the repository root.

### Section list

Mapping: the default from course/decisions.md (2026-11-17): 1.11.1 combines anatomy
items 1 and 2; then core sections; then one section each for anatomy items 4-10. The
Part plan's owned terms fall into seven topics, one core section each (15 sections, as
Chapter 1.10: the chapter owns eleven term rows). Placement, by dependency: generic
functions and inference first, because every later section reads or writes
`<T>`; constraints, defaults and generic types second (they need inference and apply it
to type aliases, interfaces and classes, including the `Result` type); `keyof`, `typeof`
and indexed access third (they take apart types that exist, and `K extends keyof T` is
the best-known constraint); conditional types and `infer` fourth (they give the first
real "type-level program" and define `Exclude`, `Extract`, `NonNullable`, `ReturnType`,
`Parameters` and `Awaited`); mapped types and the object utility types fifth, after
conditional types, because `Omit` is built from `Pick` and `Exclude` and key filtering
in a mapped type uses a conditional; template literal and recursive types sixth (key
remapping uses a template literal; recursion combines mapped and conditional types);
variance, `const` type parameters and `NoInfer` last, because they refine inference and
assignability of everything before and lead into the lab. This differs from the order
of the rows in part-01.md section 3 (mapped before conditional) only in sequence;
every owned term is still defined exactly once.

| No. | Title | File | Anatomy item | Words (ceiling) |
| --- | --- | --- | --- | --- |
| 1.11.1 | Why this matters, objectives and prerequisites | 1.11.01-why-this-matters.md | 1, 2 | 330 |
| 1.11.2 | Generic functions: type parameters and inference | 1.11.02-generic-functions.md | 3 (core) | 470 |
| 1.11.3 | Constraints, defaults and generic types | 1.11.03-constraints-generic-types.md | 3 (core) | 450 |
| 1.11.4 | keyof, typeof and indexed access types | 1.11.04-keyof-typeof-indexed-access.md | 3 (core) | 430 |
| 1.11.5 | Conditional types, infer and the type-extraction utilities | 1.11.05-conditional-types-infer.md | 3 (core) | 470 |
| 1.11.6 | Mapped types and the object utility types | 1.11.06-mapped-utility-types.md | 3 (core) | 460 |
| 1.11.7 | Template literal and recursive types | 1.11.07-template-literal-recursive.md | 3 (core) | 430 |
| 1.11.8 | Variance, const type parameters and NoInfer | 1.11.08-variance-const-noinfer.md | 3 (core) | 400 |
| 1.11.9 | Guided lab: Result, a typed event bus and generic utilities | 1.11.09-lab-result-event-bus.md | 4 | 540 |
| 1.11.10 | Common mistakes and debugging clinic | 1.11.10-debugging-clinic.md | 5 | 300 |
| 1.11.11 | Exercises | 1.11.11-exercises.md | 6 | 230 |
| 1.11.12 | Interview questions | 1.11.12-interview.md | 7 | 990 |
| 1.11.13 | Self-check quiz | 1.11.13-quiz.md | 8 | 130 |
| 1.11.14 | Summary, cheat sheet and further reading | 1.11.14-summary.md | 9 | 190 |
| 1.11.15 | Answer Key | 1.11.15-answer-key.md | 10 | 700 |
| | Total | | | 6,520 |

Budgets are ceilings (course/decisions.md 2026-11-19): aim for 90-100% of each and do
not use a +10% allowance. Leave slack for review fixes: each writer lands 10-20 words
under the ceiling, so the chapter lands near 6,300-6,400. Headings count as prose words
in scripts/word-count.mjs, including the `### What if we change it?`, `### Common
mistakes`, `### Trade-offs` and `### Performance, security and testing` headings (11
words per core section); budget for them (a core section has about 400-460 words of
real prose, so each step is two to four sentences). The Answer Key is a floor of 700
and a ceiling of 770 (6,590 total at the ceiling, still under 7,000). Exercises 230
(six exercises in prose, as 1.10.11); quiz 130.

Rules learned from the Part 02 reviews and the Chapter 1.1-1.10 reviews, binding here:

- Every core section (1.11.2-1.11.8) gives steps 6, 7, 8 and 9 of the style guide their
  own `###` subsections (`### What if we change it?` included; review 1.10, finding 5
  found one section that merged them). Step 7 has broken code with the real tsc (or
  run-time) output, symptom, diagnosis and fix. A step that does not apply is stated in
  one sentence. Write them fully the first time.
- At most 25% of a section's lines are bullets or tables (further-reading lists exempt).
  Defined terms are bold at their definition. One table is allowed in 1.11.6 (the
  utility types: what it builds, how it is built from the mapped and conditional types
  you know, one result from reveal) and one in 1.11.5 (the same for the extraction
  utilities) if the writer judges it fits the ceiling; otherwise prose only.
- Figures: none required. One optional ASCII figure (fence tag `diagram`, at most 90
  characters, style guide section 10), if the writer judges it helps: `Figure 1.11.1: A
  conditional type tests a type like an if expression` (1.11.5: the union `string |
  number` fanning out through `T extends string ? A : B` and joining again). Logged by
  the writer.
- Prose lines at most 90 characters (review 1.6, finding 5). No prose line may start
  with `1. ` or `1) ` while it continues a paragraph (check-book enforces this).
- Every syntax form, built-in API, CLI flag, compiler option, tsc message and jargon
  word gets an inline explanation (a clause or a code comment) at its first use in the
  chapter, unless an earlier section already explained it (then cross-reference the
  section). The list, with where each first appears, is in "Inline explanations" below;
  the writer of each section checks it before writing and glosses anything new it
  introduces that is not in the list (plain words included, also inside code comments:
  review 1.6, finding 3; review 1.10, finding 7 caught three unglossed later-chapter
  words, so the writers grep their section for the words in the "Not used" list of
  section 2 before committing). Every compiler error shown is explained line by line the
  first time its code appears (what the first line says, what each indented line adds),
  and the code gets one line in the error-code table below.
- Terms owned by later chapters are not used without an inline explanation and a
  forward reference: declaration files (`.d.ts` files that describe JavaScript to the
  compiler), `declare`, type predicates (`value is T`), assertion functions, tsconfig
  options, `noUncheckedIndexedAccess` (the lab's tsconfig sets it, pasted types depend
  on it in 1.11.6), `exactOptionalPropertyTypes`, `isolatedModules`, schemas and runtime
  validation (Chapter 1.12). Part 02 terms (props, state, hook, reducer) appear only as
  cross-references to their sections. Part 03 and later libraries (Zod `z.infer`,
  Express and NestJS types) are named once at most, with their chapter.
- Exercises that ask the reader to fix or extend existing code name a starter file or
  folder under examples/1.11/exercises/ (review 1.1, item 10); see 1.11.11.
- Solution and lab test files never import modules that print demo output; quiz and
  Answer Key answers cite saved files only, never deleted probes (reviews 1.3 and 1.4).
- Interview answers are sized so ten callouts fit 1,000 words (1.11.12).
- Every pasted command output is reproducible from the finished tree at any later point
  and deterministic: grep patterns are specific to the file and line they show. Every
  run is on Node.js 26.14.0 and TypeScript 6.0.3. A mid-lab output that cannot be
  reproduced from the finished tree (the compile errors of "change the signature, then
  let the compiler list the call sites") says so and gives the scratch-copy recipe as
  Section 1.10.9 step 6 did (`git checkout <lab commit>~1 -- <paths>` in a scratch
  clone); the writer verifies the recipe.
- TypeScript facts are verified on the day against typescriptlang.org (the Handbook
  pages "Generics", "Keyof Type Operator", "Typeof Type Operator", "Indexed Access
  Types", "Conditional Types", "Mapped Types", "Template Literal Types", "Utility
  Types", and the release notes 4.1, 4.5, 4.7, 5.0, 5.4 and 6.0) and stated with the page
  and its date; never from memory (review 1.4, findings 1 and 12). Facts below marked
  "checked 2026-12-09" were read on that day (the pages show "Last updated: Dec 07,
  2026"); the writer re-reads the page for each fact it uses and drops a fact it cannot
  re-verify. Behavior claims are backed by runs whose output shows them, or by
  typescriptlang.org in the writer's own words when they cannot be shown (say so).
- Every tool or package named exists: `typescript` (installed), the compiler API names
  above (typings grep), `node:test` and `node:assert/strict` (installed with Node.js).
  No other package is named, except in one-line forward references: Zod's `z.infer`
  (Chapter 1.12; the writer checks zod.dev before naming it and drops it if the page
  does not say so), typescript-eslint (Chapter 10.8, pinned in versions.md, not
  installed here). The Handbook's `ThisType` and `InstanceType` are named only if the
  Utility Types page lists them (it did on 2026-12-09).
- Shell commands follow GUIDE.md section 3; no new shell notation beyond `grep -A n`
  (glossed in Section 1.10.3, cited) and `sed "s|$PWD/||g"` (a `sed` substitution
  with `|` as the separator, glossed once where first used, if used at all).

### Promises: every "Chapter 1.11" citation, mapped (grep of book/, acme-orders/src,
examples/ and course/glossary.md on 2026-12-09, including lines wrapped across two lines;
133 raw hits, of which the 1.11 citations are listed below; the other hits are
package-lock.json version strings under examples/3.1/ and test names that contain
"1.11" as part of a timing such as "21.113ms")

Every promise below is picked up with a back-reference (the section named does it, in
one sentence that cites the earlier section by number).

| Promise (file) | Picked up in | How |
| --- | --- | --- |
| 1.2.6 line 21-22 ("any-type versions need generics (Chapter 1.11)"); examples/1.2/pipe.mts:2; examples/1.2/solutions/ex-sku-pipeline.mts:2; 1.2.8 line 23 and acme-orders/src/lib/pipe.mts:3 (the generic `pipe`; `AmountStep` is number-only) | 1.11.2, 1.11.9 | 1.11.2's realistic example is a two-step `pipe2<A, B, C>` whose steps type each other (reveal shows the parameter of the second step inferred as `string`); the lab makes `pipe` generic with three heterogeneous overloads and a rest fallback `pipe<T>(...steps: readonly Step<T>[])` (the spread in pricing.mts needs the rest form: probe 2026-12-09, TS2556 otherwise), keeps `AmountStep` as `Step<number>` (a default type argument, `Out = In`), and moves it to pricing.mts |
| 1.3.3 line 73 and examples/1.3/prototype-chain.mts:31 (`Record<string, string>` for a prototype-less dictionary) | 1.11.6 | `Record<K, V>` defined; a one-line back-reference |
| 1.3.7 line 92; 1.3.8 lines 285 and 348; 1.3.14 line 212; acme-orders/src/orders/order.mts:127; read-only-view.test.mts:13; examples/1.3/validated-settings.mts:24; examples/1.3/exercises/ex-revocable-view.mts:36 and solutions copy; examples/1.9/exercises/ex-read-only-cache/main.mts:11 and its solution (`new Proxy<OrderSnapshot>(...)`, `Proxy.revocable<OrderView>(...)`: "the type argument tells TypeScript what the proxy looks like") | 1.11.3, 1.11.8 | 1.11.3: the `ProxyConstructor` signature from lib.es2015.proxy.d.ts (`revocable<T extends object>(target: T, handler: ProxyHandler<T>)`), what `T` is (the target's own type, which is also the proxy's), the constraint `extends object` (probe: `new Proxy(5, {})` is TS2345 "Argument of type 'number' is not assignable to parameter of type 'object'." and `new Proxy<string>("a", {})` is TS2344 "Type 'string' does not satisfy the constraint 'object'."); 1.11.8: why `readOnlyHandler: ProxyHandler<object>` is accepted where a `ProxyHandler<OrderSnapshot>` is expected (the writer probes the assignability both ways and explains the result with the `in`/`out` words; if the probe contradicts the explanation the writer drops the claim) |
| 1.4.5 line 309-311 and 1.4.8 line 173; 1.10.8 line 61 (the "string pattern type" of `Intl.NumberFormat.format`) | 1.11.7 | `StringNumericLiteral`, in lib.es2023.intl.d.ts line 54: `` `${number}` | "Infinity" | "-Infinity" | "+Infinity" `` is a template literal type; the reader sees why a literal `"12.5"` passes and a computed `string` does not (TS2345 as in examples/1.10/broken/computed-string.mts, cited by name), and that the check belongs to a type guard or a schema (Chapter 1.12) |
| 1.5.7 lines 202, 259, 440 (paginate typed on Order; "the index needs refreshing by hand; Chapter 1.11's typed event bus can notify it") | 1.11.9 | `paginate<T>`, `pageAt<T>`, `Page<T>`; `keepIndexFresh` connects the bus to `OrderIndex.refresh` |
| 1.6.3 line 32, 171; examples/1.6/promise-basics.mts:3; promise-what-ifs.mts:21 (`Promise<number>`; the thenable typed `unknown`) | 1.11.2, 1.11.3 | 1.11.2 reads `Promise<T>` and `Map<K, V>` as generic types with type parameters and shows `new Promise<number>` with reveal; 1.11.3's what-if writes a generic `Thenable<T>` whose `then<U>` matches `PromiseLike<T>` (decision 2026-12-02: the non-generic form was TS2345), and an `await` of it prints the value |
| 1.6.7 line 73, 1.6.8 line 175; examples/1.6/map-limited.mts:4; acme-orders/src/lib/concurrency.mts:4 (`mapWithLimit` typed on SupplierOrder/Order) | 1.11.9 | `mapWithLimit<T, R>(source: AsyncIterable<T>, limit, worker: (item: T) => Promise<R>): Promise<R[]>`; the two imports are dropped (probe: no error elsewhere; `importOrders` infers `T = SupplierOrder`, `R = Order`) |
| 1.7.4 lines 13, 68; examples/1.7/csv-lines.mts:11, solutions/ex-order-lines.mts:13; glossary row "Result type (errors as values)" ("concrete types until Chapter 1.11's generic `Result<T, E>`") | 1.11.3 (generic type alias), 1.11.9 | `Result<T, E = Error> = Ok<T> | Err<E>` is the section's realistic example of a generic type with a default (reveal output); the lab replaces `Transition` with `Result<OrderState, ValidationError>` (the Section 1.10.9 / part-01.md note) and changes the glossary row's reference to the section numbers |
| 1.7.8 line 18 and acme-orders/src/lib/errors.mts:3 ("Chapter 1.11 changes this file"); the Part plan's lab row (`errors.mts`) | 1.11.4, 1.11.9 | the code list becomes `as const` data, `ErrorCode = (typeof ERROR_CODES)[number]` (the `typeof` and indexed-access forms of 1.11.4), and `AppError<Code extends ErrorCode = ErrorCode>` is generic over its code, so `ValidationError extends AppError<"INVALID_INPUT">` and `ImportError extends AppError<"IMPORT_STOPPED">` carry their code in the type (probe 2026-12-09: only import-orders.mts needs the one-line ripple; npm test 206 passes) |
| 1.7 retry (decisions 2026-12-02: "retry.mts should join that list"): acme-orders/src/lib/retry.mts:3, `retry(operation: (attempt) => Promise<FeedPage>)` | 1.11.9 | `retry<T>(operation: (attempt: number) => Promise<T>, options): Promise<T>`; the `FeedPage` import is dropped; `supplierOrders` still infers `FeedPage` (probe: no caller change) |
| 1.9.3 line 184, 1.9.4 line 29 (`WeakMap<K, V>`), 1.9.7 lines 17, 23; examples/1.9/lru.mts:3, ex-lru-peek.mts:6 and its solution; acme-orders/src/lib/lru-cache.mts:4 and decisions 2026-12-03 ("the generic `LruCache` may move `PriceList` to the pricing module") | 1.11.2 (`WeakMap<K, V>` read), 1.11.9 | `LruCache<K, V>`; `PriceList` stays exported from lru-cache.mts (it is the old test and bench vocabulary; moving it would only add churn: decision recorded in section 3); the compile-driven ripple is `new LruCache(2)`: K and V cannot be inferred from a capacity (reveal `unknown`), tsc reports TS2339/TS2345 at the uses (probe), and the fix is `new LruCache<string, PriceList>(2)` in lru-cache.test.mts and bench-pricing.mts |
| 1.10.4 line 85 and 1.10.6 line 163; examples/1.10/satisfies.mts:7, cheat-sheet.mts:97; glossary and 1.10.14 (`Record<K, V>` "Chapter 1.11 builds it") | 1.11.6 | `Record<K, V>` defined as a mapped type; the `labels: Record<Status, string>` lookup (reveal: `string`, all keys known) against `Record<string, number>` (reveal: `number | undefined`, with the `noUncheckedIndexedAccess` gloss); decision 2026-12-04 ("`satisfies Record<Status, string>` cannot catch a typo under `noUncheckedIndexedAccess`") is answered: with all keys known the lookup is `string` and a missing key is TS2741 |
| 1.10.7 line 102 and examples/1.10/find-orders.mts:6 (`Map<string, Order>`) | 1.11.2 | the type parameters of `Map` named (`K`, `V`), read from lib.es2015.collection.d.ts |
| 1.10.7 line 171 ("generics replace many overloads") | 1.11.2 | the overloads of Section 1.10.7 against one generic signature, with a back-reference sentence; overloads stay right when the return type depends on the argument's shape |
| 1.10.9 line 25, 105, 228, 347 and order-state.mts:4, ids.mts:7, order.mts:16 (`Transition` concrete; three near-identical brands; `OrderStatus` written by hand) | 1.11.4, 1.11.9 | 1.11.4: `OrderState["status"]` is an indexed access type, so `OrderStatus = OrderState["status"]` and the "drift" what-if of 1.10.9 disappears (the lab removes the hand-written union and the comment); 1.11.9: `Brand<Base, Name extends string>` and `makeId<Name>(label)` (one `as` in the project); `Transition = Result<OrderState, ValidationError>` |
| 1.2.14 line 165 (`ex-sku-pipeline`) and 2.3.12 line 314 / 2.3.8 line 33 (`ex-undoable.ts`, "a generic reducer wrapper (generics: Chapter 1.11)") | 1.11.3 | a generic function taking and returning a generic function (`withHistory<S, A>(reduce: (state: S, action: A) => S)`) appears as 1.11.3's what-if (written as a plain function over `S` and `A`, no React) |
| Part 02: 2.4.1 line 47-48, 2.5.1 line 47-48, 2.6.1 line 46 (chapter-level prerequisite lists), 2.4.6 line 87 (`T` of a generic hook), 2.5.5 line 249 (`Select<T>` and static properties), 2.5.6 lines 49 and 118 (`T` inferred from `items`; `Omit<P, "tenant">`), 2.3.4 lines 286-312 (TS2558 "Expected 2 type arguments" on a hook) | 1.11.2 (inference from arguments), 1.11.3 (generic components are generic functions; TS2558 explained), 1.11.6 (`Omit`) | the Part 01 review turns the chapter-level citations into section numbers (list in the decisions entry) |
| Part 02 uses of utility types without a Part 01 definition: `ReturnType<typeof ...>` (2.9.4, 2.9.5, 2.9.6, 2.9.7, 2.10.4, 2.10.8, 2.6.13), `Parameters<typeof ...>` (2.4.13), `Partial`, `Pick`, `Omit`, `Record`, `Partial<Record<keyof Values, string>>` (2.8.3, 2.11.3, 2.10.4, 2.10.8, 2.9.13, 2.6.6), `ComponentProps<"a">` (2.1.4, 2.4.4, 2.11.7, 2.11.8) | 1.11.4-1.11.6 | defined; the Part 01 review adds "(Section 1.11.x)" at each first use (listed in the decisions entry); `ComponentProps` is a React type built from these (named in 1.11.5's trade-offs as an example of an `infer`-based library type, no definition) |

Not changed now: book text in earlier sections and in Part 02, acme-orders/src comments
and examples comments (they keep saying "Chapter 1.11" until the lab changes the file;
the lab rewrites the header comment of every acme-orders file it changes so it no longer
promises Chapter 1.11). The Part 01 review turns "Chapter 1.11" citations into section
references (part-01.md section 1) and logs the list above in course/decisions.md.
Glossary: no Part 02 row defines a 1.11 term (checked 2026-12-09: no row for generic,
type parameter, utility type, `keyof`, mapped or conditional type, `Awaited`,
`ReturnType`, `Omit` or `Record`; the rows "higher-order component (HOC)" and "render
props (render prop)" only use the words `Omit`, `ComponentType<P>` and "generic
components"), so no row moves; the Part 02 text keeps its meaning. Rows that cite
Chapter 1.11 and are updated by the lab writer: "LRU cache (bounded cache)" (1.9.3:
"examples/1.9/lru.mts (string keys, number values; Chapter 1.11 makes it generic)" gets
"; Section 1.11.9 makes it generic") and "Result type (errors as values)" (1.7.4:
"concrete types until Chapter 1.11's generic `Result<T, E>`" gets the section
numbers 1.11.3 and 1.11.9).

### Inline explanations (first use in the chapter)

| Item | First use | Explanation (gist) |
| --- | --- | --- |
| generic; type parameter (`<T>`); type argument | 1.11.2 | owned; a function, type or class written once for a family of types: the type parameter is a placeholder name in angle brackets after the name (`function first<T>(...)`), a type argument is the concrete type that replaces it for one use (`Map<string, number>` already used since Section 1.5.3); like a function parameter, but for types, and erased at run time (probe above) |
| `T`, `K`, `V`, `E` | 1.11.2 | a convention only: single capital letters for parameters whose meaning the signature shows (`K`ey, `V`alue, `E`rror); a readable name (`Item`, `Events`) is better when the letter says nothing; the book uses both and says so |
| type-argument inference | 1.11.2 | owned; the compiler works out `T` from the arguments of a call (`first([1, 2])` gives `T = number`), reading the call left to right; if no argument mentions `T` it falls back to the constraint or `unknown` (the `new LruCache(2)` and `first([])` cases) |
| built-in generics | 1.11.2 | `Promise<T>`, `Map<K, V>`, `Set<T>`, `WeakMap<K, V>`, `Iterable<T>`, `Generator<T, TReturn, TNext>` (three parameters: the yielded type, the returned type and what `next(value)` accepts: Section 1.5.5), `ReadonlyArray<T>`/`readonly T[]` (Section 1.10.3) |
| declared vs inferred type argument; explicit type argument (`first<string>(x)`) | 1.11.2 | writing the argument yourself: use it when nothing in the call lets the compiler infer it (an empty array, a constructor with no value, a function that only returns `T`) |
| `tsc -p <folder>`; `-A n`; `fold -s -w 90` | 1.11.2 | cited, not re-taught: Sections 1.1.3 and 1.10.3, GUIDE.md section 3 |
| `reveal` / `revealType<T>()` | 1.11.2 | cited (Section 1.10.2); `revealType` is new: a function with one type parameter and no use of it, called only so the tool can read its type argument |
| constraint (`T extends X`) | 1.11.3 | owned; an upper bound: `T` must be assignable to X, so inside the function you may use what X has (`length`), and callers pass anything with that shape; `extends` here means "is assignable to" (Section 1.10.3), not class inheritance |
| default type argument (`<T = string>`) | 1.11.3 | owned; used when the caller writes no argument and the compiler infers none; `Result<T, E = Error>`; parameters with defaults come after those without |
| generic type alias; generic interface; generic class | 1.11.3 | the same `<T>` after a type name or class name: `type Result<T, E = Error> = ...`, `interface Box<T>`, `class Stack<T>`; the type arguments belong to the type (written at use: `Box<number>`), not to its methods unless the method adds its own `<U>` |
| TS2314 | 1.11.3 | "Generic type 'Box<T>' requires 1 type argument(s)." (a generic type used without its arguments and no default); the Part 02 TS2558 "Expected 2 type arguments, but got 1" (Section 2.3.4) is the call-site form |
| `ProxyConstructor`; `T extends object` | 1.11.3 | the lib type of `Proxy`; `object` is "any non-primitive value" |
| instantiation expression (`id<number>`) | 1.11.5 (named once), probe-run | a generic function with its type arguments but no call; named in one clause as the way to write `ReturnType<typeof first<number>>`; probe 2026-12-09 printed `number | undefined`; TypeScript 4.7 |
| `keyof T` | 1.11.4 | owned; the union of the property names (string literal types) of `T`: `keyof { MUG: number }` is `"MUG"`; `keyof Record<string, number>` is `string`; for arrays and strings it lists their methods too (shown once with reveal) |
| `typeof` in a type position (type query) | 1.11.4 | owned; the type of a value: `typeof prices`; only legal on a name or property access (a call such as `typeof f(x)` is a syntax error: broken/syntax/typeof-call.mts, TS1005 and TS1109, probe 2026-12-09), so a function's return type is asked with `ReturnType<typeof f>` (1.11.5); two different operators with one name: the run-time `typeof` of Section 1.4.2 returns a string, the type operator is erased |
| indexed access type `T[K]`; `T[number]` | 1.11.4 | owned; the type of the property `K` of `T`; `Row["lines"][number]` is the element type of an array property; `(typeof STATUSES)[number]` is the union of the elements of a `readonly` tuple made with `as const` (Section 1.10.2); `T[K | L]` is a union |
| lookup type confusion: value `o[k]` vs type `T[K]` | 1.11.4 | same bracket shape, different languages: value position runs, type position is erased |
| TS2536 | 1.11.4 | "Type 'K' cannot be used to index type 'T'." (`K` is not known to be a key of `T`; add `K extends keyof T`) |
| conditional type (`T extends U ? X : Y`) | 1.11.5 | owned; a type-level `if`: if `T` is assignable to `U` the type is `X`, otherwise `Y`; evaluated when `T` is known |
| `infer` | 1.11.5 | owned; inside the `extends` part, introduces a new type variable the compiler fills in from what it matches (`T extends (infer E)[] ? E : never`: the element type); only usable in the true branch |
| distributive conditional type | 1.11.5 | owned; when the checked type is a bare type parameter and a union is given, the conditional is applied to each member and the results are joined (`IsString<string | number>` is `boolean`, `true | false`; `IsString<never>` is `never`: empty union); `[T] extends [U]` stops it; Handbook "Distributive Conditional Types" |
| `Exclude`, `Extract`, `NonNullable` | 1.11.5 | utility types: remove from a union the members assignable to X, keep only those, remove `null` and `undefined`; each is one distributive conditional (the writer shows `Exclude` written out) |
| `ReturnType<F>`, `Parameters<F>`, `Awaited<T>` | 1.11.5 | utility types built with `infer`: the return type of a function type, its parameter list as a tuple with labels (`[o: O, key: "id"]`), the type a promise (also nested, also a union with plain values) resolves to (TypeScript 4.5; used by `Promise.all` typings); `Awaited<ReturnType<typeof load>>` for an async function |
| utility type | 1.11.5, 1.11.6 | owned; a generic type alias shipped with TypeScript, built from the features of this chapter; list: the Handbook's Utility Types page (named once) |
| `never` in conditionals | 1.11.5 | cited (Section 1.10.5); a branch that produces no values, so it vanishes from a union |
| `Equal<A, B>` | 1.11.5 (shown), 1.11.6 (used) | owned inline; see Toolchain rules; two mutual `extends` tests in brackets |
| mapped type (`{ [K in keyof T]: ... }`) | 1.11.6 | owned; a type made by looping over keys: for each key `K` of `T` (or of any union of keys) one property; the loop variable names the key; homomorphic mapped types (`keyof T`) keep the optional and `readonly` marks of `T` and map arrays and tuples element-wise (reveal for `[number, string]`) |
| mapping modifiers `?`, `-?`, `readonly`, `-readonly` | 1.11.6 | add or remove optional and `readonly` marks (`Required` is `-?`, `Mutable` is `-readonly`) |
| key remapping (`as` clause) | 1.11.6 (filter), 1.11.7 (template) | owned; `[K in keyof T as NewKey]`; `as never` drops a key (the `OnlyStrings` example); TypeScript 4.1 |
| `Partial`, `Required`, `Readonly`, `Pick`, `Omit`, `Record` | 1.11.6 | owned; `Pick<T, K>` is `{ [P in K]: T[P] }`; `Omit<T, K>` is `Pick<T, Exclude<keyof T, K>>`; `Record<K, V>` is `{ [P in K]: V }`; `Omit` on a union collapses it to the common keys (probe 2026-12-09: `Omit<St, "id">` printed `{ status: "a" \| "b"; }`, the `x` property of one member vanished) |
| `noUncheckedIndexedAccess` | 1.11.6 | named once: a tsconfig option (Chapter 1.12) set in acme-orders and in examples/tsconfig.json that adds `undefined` to reads by an index signature; known keys are unaffected (probe: `Record<Status, string>` lookup is `string`) |
| index signature | 1.11.6 | cited (Section 1.10.10); `Record<string, V>` is one |
| template literal type | 1.11.7 | owned; a string type built like a template string: `` `order.${Status}` `` is the union of `order.draft`, ... for every member (a union inside multiplies the result: 3 x 2 = 6, probe); `${number}` accepts any numeric text; TypeScript 4.1 |
| `Uppercase`, `Lowercase`, `Capitalize`, `Uncapitalize` | 1.11.7 | intrinsic string types built into the compiler (not written in TypeScript); each maps over a union of literals |
| `infer` inside a template literal (`` `${infer H}.${infer R}` ``) | 1.11.7 | pattern matching on a string type (Section 1.11.5's `infer`, applied to text) |
| recursive type; recursion depth; tail recursion | 1.11.7 | owned; a type alias that mentions itself (`Json`, `DeepReadonly`, `Paths`); a recursive conditional type with the recursive call in tail position (accumulator form) is run as a loop and allowed more iterations (TypeScript 4.5 notes, "Tail-Recursion Elimination on Conditional Types"); too deep is TS2589 (probe 2026-12-09: `Count<999>` compiles, `Count<1000>` is TS2589; the writer re-runs both and reports exactly what 6.0.3 does) |
| TS2589 | 1.11.7 | "Type instantiation is excessively deep and possibly infinite." |
| variance; covariant; contravariant; invariant; `out T`, `in T`, `in out T` | 1.11.8 | owned; whether `Box<Dog>` may stand in for `Box<Animal>` (covariant: same direction, `out`: producers), the other way (contravariant: `in`: consumers, handlers), or neither (invariant: both); TypeScript 4.7 annotations; the compiler normally works it out from the members, so annotations document intent and speed checking, and TS2636 reports a conflict between an annotation and the members |
| array covariance | 1.11.8 | `Dog[]` is accepted where `Animal[]` is expected although writing an `Animal` into it would be unsound (probe: compiles); `strictFunctionTypes` (Section 1.10.7) checks function type parameters contravariantly, method syntax stays bivariant (probe: `put(value: T)` with `out T` is not flagged, `put: (value: T) => void` is TS2636) |
| `const` type parameter (`<const T>`) | 1.11.8 | owned; infers like `as const` (Section 1.10.2) for arguments written inline: `tuple("a", 1)` is `readonly ["a", 1]` (probe) instead of `[string, number]`; TypeScript 5.0; the constraint must allow `readonly` (a mutable `string[]` constraint rejects the readonly result: 5.0 notes) |
| `NoInfer<T>` | 1.11.8 | owned; blocks inference from one argument position, so a default value cannot widen `T`; TypeScript 5.4; the Handbook example (colors and default color) and the probe `setStatus(["draft", "placed"], "shipped")` |
| `PropertyKey` | 1.11.6 (first use in `DistOmit`) | the built-in union `string | number | symbol` of what may be a key |
| TS error codes TS2345, TS2344, TS2322, TS2339, TS2536, TS2314, TS2589, TS2636, TS2741, TS2353, TS1005/TS1109 | where first shown | each explained line by line at first use (messages probed 2026-12-09, section 6); TS2345, TS2322, TS2353 and TS2741 were explained in 1.10 (cite the section, add only what is new, for example the extra elaboration line `'T' could be instantiated with an arbitrary type...`) |

### 1.11.1 Why this matters, objectives and prerequisites

- File holds `# Chapter 1.11 — Generics & Type-Level Programming`, the `::: version`
  box (section 5), then `## 1.11.1 Why this matters, objectives and prerequisites`.
- Scenario (realistic, no real company named; no code; no numbers that pretend to be
  measured): Acme Orders has three nearly identical helpers. A `retry` and a
  `mapWithLimit` and a `paginate` were each written for one type (`FeedPage`,
  `SupplierOrder`, `Order`), because the type system could not be asked for "any
  type"; a developer copies `mapWithLimit` for invoices and the two copies drift (one
  keeps results in input order, the other does not). The usual escape, typing the copy
  as `any`, hides a real bug: an invoice total is read as an order's `lines.length` and
  a number prints as `undefined` at run time. Second failure: an event bus typed
  `(name: string, payload: unknown)` lets a subscriber for "order.shiped" (a typo)
  register and never fire. The fix in both cases is the same idea, a type that is a
  parameter, which is what this chapter teaches. Motivates generic functions (1.11.2),
  constraints (1.11.3), `keyof` (1.11.4), derived types (1.11.5-1.11.7), the lab
  (1.11.9).
- Says honestly what the chapter is not: not a tour of clever types; type-level code
  is checked by the compiler and erased before Node.js runs the file (probe above), it
  costs compile time and readability, and the rule of the chapter is "the simplest
  generic that makes the call sites checked" (the trade-offs of every section repeat it
  with a reason). Runtime validation of untrusted data is Chapter 1.12.
- Corrects nothing in 1.10, but cites its promises: the sentence "Chapter 1.11 builds
  `Record`" of Sections 1.10.4 and 1.10.6 is picked up in 1.11.6, the concrete
  `Transition` and brand constructors of Section 1.10.9 in 1.11.9.
- Objectives (7, one line each, bare section numbers): write a generic function and say
  how `T` is inferred (1.11.2); constrain `T` and give type parameters defaults, in
  functions, types and classes (1.11.3); take types apart with `keyof`, `typeof` and
  indexed access (1.11.4); read and write conditional types and `infer`, and use
  `ReturnType`, `Parameters` and `Awaited` (1.11.5); build types with mapped types and
  use `Partial`, `Pick`, `Omit` and `Record` (1.11.6); build string types and
  recursive types and know their limits (1.11.7); say what variance, `const` type
  parameters and `NoInfer` change (1.11.8); the lab applies it (1.11.9).
- Prerequisites: Chapter 1.10 (structural typing and assignability, Section 1.10.3;
  unions and narrowing, Section 1.10.4; `never` and discriminated unions, Section
  1.10.5; function types and overloads, Section 1.10.7; brands, Section 1.10.8), Chapter
  1.5 (`Map`, `Set`), Chapter 1.6 (promises), Chapter 1.7 (the Result type, Section
  1.7.4), the repository set up (GUIDE.md) and TypeScript 6.0.3 (installed).
- Terms defined: none. Examples: none.

### 1.11.2 Generic functions: type parameters and inference

- Motivation: three helpers for three types versus one helper typed `unknown`/`any`:
  `any` loses the link between input and output (the Section 1.10.6 trade-off), and a
  copy per type drifts. The link needed is "the result has the type of the elements I
  gave you".
- Intuition: a stencil. The function body is cut once; at each call the compiler
  traces the shape of your argument through it (`first([1, 2])`: `number | undefined`).
  Like a function parameter that carries a type, not a value.
- Definitions and internals: **generic**, **type parameter**, **type argument**,
  **type-argument inference** (left to right over the arguments; candidates from every
  place the parameter appears; `first([])` has none, so `T` becomes `never` and the
  result `undefined`: reveal, probe), explicit type arguments. Reading built-in
  generics: `Promise<number>`, `Map<string, Order>`, `WeakMap<K, V>`, `Generator<T,
  TReturn, TNext>` (lib files named by path; the Part 01 "reading" allowance now
  becomes understanding). `T` is not a run-time value: it cannot be `typeof`'d, used
  in `new T()` or `T.name` (one sentence; the compiler's error, if quoted, is probed).
- Smallest example: examples/1.11/generic-basics.mts: `first`, `identity`, `pair`
  with reveal lines (probe 2026-12-09: `first([1, 2])` is `number | undefined`,
  `first(["a"])` `string | undefined`, `first([])` `undefined`, `first<string>([])`
  `string | undefined`, `identity("draft")` `"draft"` and a `let` copy `string`,
  `identity({ a: 1 })` `{ a: number; }`). Also built-in readings in
  examples/1.11/builtin-generics.mts (reveal of `new Map([["pen", 40]])`,
  `Promise.resolve(1)`, `new WeakMap<object, string>()`, a generator's type).
- Realistic: examples/1.11/pipe-infer.mts: `function pipe2<A, B, C>(f: (a: A) => B, g:
  (b: B) => C): (a: A) => C`; `pipe2((n: number) => String(n), (s) => s.length)`: the
  parameter `s` is inferred as `string` from the first step's result (contextual
  typing, glossed: a function written where a function type is expected gets its
  parameter types from there; Section 1.10 did not need the term, so it is glossed
  here); reveal `(a: number) => number`; run output; the lab's full `pipe` is in
  1.11.9; the sentence that picks up Section 1.2.6.
- What-ifs: (a) two arguments pull `T` in two directions: `pair("a", 1)` fails
  (broken/pair.mts, TS2345 "Argument of type 'number' is not assignable to parameter
  of type 'string'.", probe: the first argument fixes `T`; the fix is two type
  parameters `<A, B>`); (b) an explicit `first<string>([1])`; (c) the same function
  with `unknown` instead of `T` (reveal: `unknown`, the caller must narrow: Section
  1.10.6); (d) generics versus overloads (Section 1.10.7's `find` with an `id` or an
  array): one generic signature covers "any element type" and overloads cover "the
  return type depends on the argument's shape", the back-reference to 1.10.7 line 171.
- Mistake (step 7): "I added `<T>` and the compiler still says `unknown`": `new
  Map()` / `first([])` with nothing to infer from (reveal `unknown`/`never`, probe);
  symptom, diagnosis (inference needs an argument that mentions `T`), fix (an
  annotation on the variable, or an explicit type argument). Also the over-generic
  signature `function size<T>(value: T): number` where T appears once (a type parameter
  that is used once could be the type itself: the rule "each type parameter should
  appear at least twice" is the Handbook's guideline: page /2/functions.html, section
  "Guidelines for Writing Good Generic Functions", subsection "Type Parameters Should
  Appear Twice", which says a type parameter used once in a signature "is not relating
  anything"; fetched 2026-12-09, HTTP 200; the writer re-reads it and quotes only its
  own paraphrase).
- Trade-offs: generic over concrete: when two or more places must agree on a type; do
  not make a function generic to look reusable; a type parameter used once is noise.
- Performance/security/testing: no run-time cost (erased; probe); the generic body is
  checked once against `T`, so it cannot assume anything about `T` (1.11.3); testing: a
  type test with `Equal` on the result of a call, or `@ts-expect-error` for a mismatch
  (Section 1.10.8); a unit test of one instantiation proves the behavior only, the
  type test proves the link.
- Terms defined: generic; type parameter; type argument; type-argument inference.
- Examples: tools/reveal.mts, generic-basics.mts, builtin-generics.mts, pipe-infer.mts,
  broken/pair.mts, broken/explicit-arg.mts (`first<string>([1])`: TS2322 or TS2345,
  writer captures).

### 1.11.3 Constraints, defaults and generic types

- Motivation: `size<T>(value: T)` cannot read `value.length` (TS2339 "Property
  'length' does not exist on type 'T'.": the compiler checks the body for every
  possible `T`); a `Result` type needs the success type as a parameter; a `Box`
  that usually holds text should not force every caller to write `<string>`.
- Intuition: a job advertisement. A constraint states what every candidate must be
  able to do ("must have a length"); a default is the standard candidate when none
  applies.
- Definitions and internals: **constraint** (`T extends { length: number }`; the
  result type keeps the caller's precise type: `longest("ab", "c")` is `"ab" | "c"`,
  `longest([1], [2, 3])` is `number[]`: probe, which is the point of a constraint
  against a plain parameter type that would return `{ length: number }`), `extends`
  as "assignable to" (Section 1.10.3), **default type argument**, generic type aliases,
  interfaces and classes (`Result<T, E = Error>`; `class Stack<T = number>`), generic
  methods versus generic classes (type arguments belong to the type), constraints that
  mention other parameters (`K extends keyof T`, forward reference to 1.11.4, shown in
  one sentence), `Proxy` as the built-in example (see Promises: the `ProxyConstructor`
  signature, `T extends object`, the two probed errors), and why TS2314 happens.
- Smallest example: examples/1.11/constraints.mts: `longest` with reveal lines, a
  `Box<T = string>` (reveal `Box<string>` when no argument is given), a `Stack<T>`
  class (run output). Constraint failures: broken/constraint.mts (probe: the inferred
  form is TS2345 "Argument of type 'number' is not assignable to parameter of type '{
  length: number; }'." and the explicit form `longest<number>(1, 2)` is TS2344 "Type
  'number' does not satisfy the constraint '{ length: number; }'."; the writer shows
  both and explains why the same mistake has two codes: "argument" versus "type
  argument").
- Realistic: examples/1.11/result.mts: `type Ok<T>`, `type Err<E>`, `type Result<T, E
  = Error> = Ok<T> | Err<E>`, `ok`, `err`, `map`, a use with `if (result.ok)`
  narrowing (Section 1.10.5, the `ok` discriminant): the `value` field is `T` inside
  the branch; run output; this file is the sketch of the lab's src/lib/result.mts
  (the lab file is the finished version and adds `andThen`, `unwrapOr`, `attempt`);
  picks up Section 1.7.4's "Chapter 1.11 writes one generic Result".
- What-ifs: (a) remove the default: `const b: Box = ...` fails (broken/arity.mts,
  TS2314 "Generic type 'Box<T>' requires 1 type argument(s).", probe); (b) the `Proxy`
  constraint (broken/proxy.mts, TS2345 and TS2344 as in Promises, probe); (c) a
  generic thenable: `interface Thenable<T> { then<U>(onFulfilled: (value: T) => U |
  PromiseLike<U>): ... }` shown only as far as it compiles and `await`s to the value
  (the 1.6.3 what-if; examples/1.11/thenable.mts, run output; the writer probes the
  exact signature against `PromiseLike<T>` and drops the example if it needs more than
  the 90-line budget); (d) a function that takes and returns a generic function
  (`withHistory`, the 2.3.12 promise) only if the word budget allows, otherwise left to
  the Answer Key of exercise Guided 2.
- Mistake (step 7): unconstrained body: broken/unconstrained.mts (TS2339 on
  `value.length`; TS2322 "Type 'string' is not assignable to type 'T'." with the
  elaboration `'T' could be instantiated with an arbitrary type which could be
  unrelated to 'string'.", the classic "I returned a string from a generic function"
  mistake; `grep -A 1` for the second; probe: the message has exactly one indented
  line); diagnosis: the body must hold for every `T`, the caller chooses `T`, not the
  function; fix: constrain `T`, or drop the type parameter. Also a returned object
  literal where `T extends { id: string }`: TS2322 "'{ id: string; }' is assignable to
  the constraint of type 'T', but 'T' could be instantiated with a different subtype
  of constraint '{ id: string; }'." (probe in mapped-key.mts; the writer may move it
  here from 1.11.6).
- Trade-offs: constrain as little as the body needs (a structural constraint such as
  `{ length: number }` beats a class); defaults for the common case only; a generic
  class makes every instance pick its types, a generic method per call.
- Performance/security/testing: still erased; a constraint is a compile-time check
  only, so data from outside is still unchecked (Chapter 1.12 for validation: one
  sentence); a type test on a rejected call.
- Terms defined: constraint; default type argument; (generic type alias, interface and
  class are forms of the owned "generic").
- Examples: constraints.mts, result.mts, thenable.mts, broken/constraint.mts,
  broken/unconstrained.mts, broken/arity.mts, broken/proxy.mts.

### 1.11.4 keyof, typeof and indexed access types

- Motivation: `get(order, "totl")` must fail; the list of status names exists once, as
  an array of values (`STATUSES`), and the type `Status` should come from it, not be
  typed a second time (the drift of Section 1.10.9: `OrderStatus` written by hand next
  to `OrderState`).
- Intuition: a card index. `keyof T` is the list of drawer labels; `T[K]` is what is in
  drawer `K`; `typeof x` is the label on a thing you already hold.
- Definitions and internals: **`keyof`** (property names as a union of literals;
  `keyof Record<string, number>` is `string`: reveal; `keyof` an array type lists its
  methods: reveal, one line, probe printed the alias, so the writer uses an expanded
  form or drops it); **`typeof` (type operator)** against the run-time `typeof` of
  Section 1.4.2; **indexed access types** (`Row["lines"][number]["sku"]` is `string`;
  `Row["id" | "lines"]` is a union; `St["status"]` on a union of objects is the union
  of the literals: probe `"a" | "b"`); `(typeof STATUSES)[number]` from an `as const`
  tuple; the generic getter `get<T, K extends keyof T>(o: T, key: K): T[K]` (reveal
  `get(prices, "MUG")` is `number`, `get({ id: "a", n: 1 }, "id")` is `string`: probe).
- Smallest example: examples/1.11/keyof-typeof.mts (the probe lines above with reveal
  and run output; `STATUSES`, `Status`, `prices`, `get`).
- Realistic: the Acme Orders pick-up of Section 1.10.9: `OrderStatus = OrderState[
  "status"]` (reveal prints the four literals; examples/1.11/order-status.mts has its
  own `OrderState` copy), and `ErrorCode = (typeof ERROR_CODES)[number]` from the
  lab's `errors.mts` (the code list is data, the type follows; a test iterates
  `ERROR_CODES`, which was impossible when the union was types only). Both change in
  the lab (1.11.9).
- What-ifs: (a) a misspelled key: `get(prices, "PEN")` fails with TS2345 "Argument of
  type '"PEN"' is not assignable to parameter of type '"MUG"'." (probe by analogy with
  the bus error; the writer captures the real message in broken/get-bad-key.mts); (b)
  `keyof typeof prices` as a constraint source (`type Sku = keyof typeof prices`); (c)
  `typeof` of a function and of a class (`typeof Order` is the constructor type, the
  instance type is `Order`: one sentence and a reveal); (d) `keyof` on a union of
  objects gives only the common keys (reveal; the link to 1.11.6's `Omit` pitfall).
- Mistake (step 7): `K` not tied to `T`: broken/keyof-missing.mts (TS2536 "Type 'K'
  cannot be used to index type 'T'.", probe); fix: `K extends keyof T`. Also `typeof
  f(x)`: broken/syntax/typeof-call.mts (TS1005 and TS1109, the writer shows the first
  line, notes that a syntax error stops all other checking in the file, as Section
  1.10 did for broken/syntax), fix: `ReturnType<typeof f>` (1.11.5).
- Trade-offs: derive types from values (`as const` arrays and objects) when the value
  is the source of truth, and write the union by hand when the type is: neither is
  free; indexed access keeps two declarations in sync but makes error messages point at
  the source; do not use `keyof` on a type with an index signature expecting names.
- Performance/security/testing: compile time only; a "typo guard" is a type test with
  `@ts-expect-error`; `Object.keys(o)` still returns `string[]` (Section 1.10.10): the
  type is about names the compiler knows, not the run-time keys of a value.
- Terms defined: `keyof`; `typeof` (type operator); indexed access type.
- Examples: keyof-typeof.mts, order-status.mts, broken/get-bad-key.mts,
  broken/keyof-missing.mts, broken/syntax/typeof-call.mts.

### 1.11.5 Conditional types, infer and the type-extraction utilities

- Motivation: the return type of a function depends on its argument type (a type that
  says "if this is a list, its element, otherwise itself"); `Parameters` and
  `ReturnType` already appeared, unexplained, in Part 02 (`ReturnType<typeof
  createCartStore>`, Section 2.9.7); a union cannot be "filtered" without them
  (`Exclude<Status, "draft">`).
- Intuition: a sorting desk. Each type arrives at a desk with a rule; if it matches the
  rule it goes to the left tray, otherwise the right; for a union, every member is
  handled separately (distribution) and the trays are merged.
- Definitions and internals: **conditional type** (`T extends U ? X : Y`),
  **`infer`** (`ElementOf<T> = T extends readonly (infer E)[] ? E : never`: reveal
  `string` for `string[]`), **distributive conditional type** (`ToArray<string |
  number>` is `string[] | number[]` while `[T] extends [unknown]` gives `(string |
  number)[]`: probe; `IsString<string | number>` is `boolean`, `IsString<never>` is
  `never`: probe), the utility types **`Exclude`**, **`Extract`**, **`NonNullable`**
  (each reveal; `Exclude` written out in one line), **`ReturnType`**, **`Parameters`**
  (`[o: O, key: "id"]` with labels), **`Awaited`** (`Awaited<Promise<Promise<number>>>`
  `number`; `Awaited<Promise<number> | string>` `string | number`; why `Promise.all`
  typing uses it; TypeScript 4.5 notes) and `Awaited<ReturnType<typeof load>>` for an
  async function (reveal `{ id: string; }`; `ReturnType` alone is `Promise<{ id:
  string; }>`). `FirstArg<F>` with `infer` in a parameter position (probe: `number`).
  The `Equal` helper is introduced here (two non-distributive tests; used from 1.11.6)
  and a `Count`-style recursion is only named (1.11.7).
- Smallest example: examples/1.11/conditional.mts (the probe lines above through
  `revealType`, with the run-time note that the file prints nothing at type level,
  or one line proving erasure).
- Realistic: types derived from a function: `type Loaded = Awaited<ReturnType<typeof
  loadOrder>>` for an async `loadOrder` in examples/1.11/derive-from-function.mts
  (run output of the function plus the reveal line), and a `Handler<F>` wrapper that
  takes `Parameters<F>` (a `logged` higher-order function in the Section 1.2.2 style:
  `function logged<F extends (...args: never[]) => unknown>(f: F, log: (m: string)
  => void): (...args: Parameters<F>) => ReturnType<F>`; the constraint `never[]` for
  parameters is explained in one clause as "any parameter list" (parameter types are
  contravariant, 1.11.8); the writer probes it and keeps it only if it compiles; the
  call site infers the wrapped function's exact signature: reveal).
- What-ifs: (a) remove the brackets from `[T] extends [U]`; (b) `never` as the
  argument; (c) `ReturnType` of an overloaded function takes the last overload (the
  writer probes `overload-order.mts`-style input; if it does not hold, no claim); (d)
  `Exclude<Status, "draft">` result used as a parameter type, and the error when
  `"draft"` is passed (TS2345, probe by analogy; writer captures).
- Mistake (step 7): "my conditional returns `boolean` instead of `true` or `false`":
  distribution over a union (reveal; fix: wrap in tuples); and "my conditional type is
  `never` for `never`" (same cause). A real error is not needed; the output is the
  symptom (the section states that a wrong type-level result is a silent bug: no
  error, a wrong type, which is why type tests exist, 1.11.9).
- Trade-offs: conditional types are for library-style helpers; in application code
  prefer a function overload (Section 1.10.7) or a discriminated union (Section 1.10.5)
  when the cases are few and known; deep `infer` chains are write-only code (opinion
  with reason: the error messages show the expanded result, not the intent);
  `ComponentProps<"a">` (Section 2.1.4) is an `infer`-based library type, named once.
- Performance/security/testing: conditional types are evaluated per use and cached by
  the compiler; no number quoted; no run-time effect; type-test every conditional you
  write with `Equal`, both a positive and a negative case; `any` and `never` are
  special in conditionals (one sentence, probed if shown).
- Terms defined: conditional type; `infer`; distributive conditional type; utility types
  `Exclude`, `Extract`, `NonNullable`, `ReturnType`, `Parameters`, `Awaited` (rows).
- Examples: conditional.mts, derive-from-function.mts, equal.mts (the helper with
  three type tests; run prints nothing; the writer adds one line `console.log("type
  tests compile")` only if the file otherwise prints nothing), broken/equal-mismatch.mts
  (a `const check: Equal<number, string> = true;`: TS2322 "Type 'true' is not assignable
  to type 'false'.", writer captures), broken/exclude-arg.mts.

### 1.11.6 Mapped types and the object utility types

- Motivation: an `OrderDraft` is an `Order` without `id` and `status`; an update patch
  is an order with every field optional; hand-writing each copy drifts when `Order`
  changes. A label table must have one entry per `Status`, no more and no fewer
  (`Record<Status, string>`, promised in 1.10.4 and 1.10.6).
- Intuition: a photocopier with settings: copy every property of the original, and
  optionally lighten it (`?`), lock it (`readonly`), rename it (`as`) or drop it.
- Definitions and internals: **mapped type** (`{ [K in keyof T]: T[K] }`; the loop
  variable; homomorphic mapping keeps modifiers and maps tuples element-wise:
  `Boxed<[number, string]>` prints `[{ v: number; }, { v: string; }]`, probe),
  modifiers `?`, `-?`, `readonly`, `-readonly`, **key remapping** with `as` for
  filtering (`OnlyStrings`: probe `{ id: string; name: string; }`), then the utility
  types **`Partial`**, **`Required`**, **`Readonly`**, **`Pick`**, **`Omit`**,
  **`Record`** with each one's definition (`Pick<T, K> = { [P in K]: T[P] }`; `Omit<T,
  K> = Pick<T, Exclude<keyof T, K>>`; `Record<K, V> = { [P in K]: V }`), each with one
  reveal line (probe: `Partial<O>` prints `{ id?: string | undefined; n?: number |
  undefined; }`, `Required<{ a?: number }>` prints `{ a: number; }`). `Record<Status,
  string>` against `Record<string, number>`: lookups `labels.draft` and `labels[s]`
  are `string`; `dict["x"]` is `number | undefined` (the `noUncheckedIndexedAccess`
  gloss, probe 2026-12-09).
- Smallest example: examples/1.11/mapped.mts (hand-written `Opt<T>`, `RO<T>`,
  `Mutable<T>` and the built-ins side by side, reveal lines and a short run).
- Realistic: examples/1.11/order-types.mts: `type Order = {...}` with `id`, `tenantId`,
  `status`, `note?`, `lines`; `OrderDraft = Omit<Order, "id" | "status">`; `OrderPatch =
  Partial<Omit<Order, "id">>`; `OrderSummary = Pick<Order, "id" | "status">`; `statusLabels:
  Record<Status, string>` and a function `label(status)` (run output). The Part 02
  uses of `Partial<Record<keyof Values, string>>` (a field-errors table) and
  `Omit<P, "tenant">` are named with their sections (2.8.3, 2.5.6).
- What-ifs: (a) add a member to `Status`: the label table fails to compile until the
  new key is added (broken/mapped-key.mts: TS2741 "Property 'shipped' is missing in
  type '{ draft: string; placed: string; }' but required in type 'Record<Status,
  string>'." probe); an extra key is TS2353 (the 1.10.3 code, cited); (b) `Omit`
  on a union collapses it (probe: `Omit<St, "id">` is `{ status: "a" | "b"; }`) and the
  distributive version `DistOmit<T, K extends PropertyKey> = T extends unknown ?
  Omit<T, K> : never` keeps the union (probe: prints `Omit<{...}, "id"> | Omit<...>`:
  the reveal flag expands one level only; the writer chooses an `Equal` check against
  the two expected object types instead of a printed line); (c) `Pick` with a key that
  does not exist (TS2344, the code of 1.11.3, cited; writer captures); (d)
  `Readonly` is shallow, like `Object.freeze` (Section 1.3.6) and `readonly` of Section
  1.10.3: a reveal of a nested field shows it still mutable (a recursive version is
  1.11.7's `DeepReadonly`).
- Mistake (step 7): "`Omit` on my union dropped a property" (the what-if (b) probe as
  symptom, diagnosis: `keyof` of a union is the common keys, 1.11.4), fix:
  distribute. And a wrong label table that compiles with `Record<string, string>`
  (loses the key check: the reveal of a lookup with a typo is `string | undefined`
  under the project's setting, and `string` where the key set is closed).
- Trade-offs: derive a type from another only when they must change together; a
  hand-written small type is clearer than three nested utilities (opinion: stop at two
  levels, give the third a name); `Partial` for patch inputs, not for domain objects
  (a `Partial<Order>` is a different, weaker type and hides required fields).
- Performance/security/testing: compile-time cost; no run-time check, so a patch from
  a request body still needs validation (Chapter 1.12); `Record<string, V>` allows
  any key, so a typo is not an error: say so; type tests for the label table (the
  `@ts-expect-error` of a missing key).
- Terms defined: mapped type; key remapping (filter use; template use in 1.11.7);
  `Partial`, `Required`, `Readonly`, `Pick`, `Omit`, `Record` (rows).
- Examples: mapped.mts, order-types.mts, omit-union.mts (the collapse and the fix with
  `Equal`), broken/mapped-key.mts, broken/pick-missing.mts.

### 1.11.7 Template literal and recursive types

- Motivation: event names such as `order.shipped` are a convention in strings; a
  typo is a silent bug unless the type knows the convention; the same section cannot
  describe a JSON value (a type that contains itself) or a dotted path through a
  nested object without recursion; and the "string pattern type" `${number}` of
  `Intl.NumberFormat.format` (Sections 1.4.5, 1.4.8 and 1.10.8) has no name yet.
- Intuition: a stamp with blanks. `` `order.${Status}` `` stamps one string for every
  member of `Status`; a type that refers to itself is a stamp that stamps its own
  output until nothing is left.
- Definitions and internals: **template literal type** (`` `${Status}-${"a" | "b"}` ``
  is the six-member union: probe), the four intrinsic string types `Uppercase`,
  `Lowercase`, `Capitalize`, `Uncapitalize` (`Uppercase<"order">` is `"ORDER"`),
  `${number}` and `StringNumericLiteral` (see Promises), `infer` inside a template
  literal (`Namespace<"order.placed">` is `"order"`; `Split<"a.b.c">` is `["a", "b",
  "c"]`: probe), key remapping with a template (`Getters<{ id: string; total:
  number }>` prints `{ getId: () => string; getTotal: () => number; }`: probe);
  **recursive type** (`type Json = string | number | boolean | null | Json[] | {
  [key: string]: Json }`; `DeepReadonly<T>`; `Paths<T>` prints `"a" | "e" | "a.b" |
  "a.c" | "a.c.d"`: probes), tail-recursive conditional types and the depth limit
  (TS2589; `Count<999>` compiles and `Count<1000>` fails: probes, the writer re-runs
  the pair and states the 6.0.3 result; Handbook release notes 4.5 for the tail
  recursion fact).
- Smallest example: examples/1.11/template.mts and examples/1.11/recursive.mts (the
  probe lines through `revealType`, plus a small run so the file prints the Json value).
- Realistic: the lab's event names: `OrderEventName` from `OrderEventMap` (mapped type
  with an `as` clause and a template: `{ [S in OrderState as `order.${S["status"]}`]:
  S }`, probed in the lab prototype 2026-12-09: keys `"order.draft" | "order.placed" |
  "order.shipped" | "order.cancelled"`) shown here in a smaller copy, and
  `Namespace<Name>` read from `"order.placed"`; `` `order.${state.status}` `` as an
  argument is checked against the real event names (the `announce` function of 1.11.9).
- What-ifs: (a) a union in a template multiplies (3 x 2 = 6; a 10 x 10 x 10 template is
  1,000 members: say that very large unions are slow and have their own error
  ("Expression produces a union type that is too complex to represent", TS2590); the
  writer only states the error if a probe prints it); (b) `${number}` accepts `"12.5"`
  and rejects `"abc"` and a computed `string` (the 1.4.8 pick-up, TS2345 as in
  examples/1.10/broken/computed-string.mts, cited); (c) a value of the `Json` type
  rejects `undefined` (broken/json-undefined.mts: TS2322 with the elaboration; the
  writer counts the indented lines); (d) `DeepReadonly` on a `Map` or `Date`
  (the writer probes; if the result is wrong or odd, the sentence says recursive
  mapped types treat them as plain objects and the fix is a conditional for built-ins,
  not shown).
- Mistake (step 7): runaway recursion: broken/deep.mts (TS2589 "Type instantiation is
  excessively deep and possibly infinite.", probe: one line); diagnosis: a recursive
  conditional that does not shrink or counts too high; fix: an accumulator that makes
  the call a tail call, a bound, or a different design (a function that computes the
  value at run time).
- Trade-offs: use template literal types for conventions you control (event names,
  route patterns, CSS units), not to parse real grammars (that belongs to a parser at
  run time); recursive types for data of unknown depth (JSON); every extra clever type
  taxes every error message and every future reader (opinion with the reason).
- Performance/security/testing: type-level work is compile time and can make the editor
  slow; no timings quoted; a type that "validates" a string at compile time protects
  nothing at run time (an untrusted string is `string` again; Chapter 1.12); type
  tests with `Equal` for every result, including the case that must fail.
- Terms defined: template literal type; recursive type (rows; intrinsic string types
  and `${number}` glossed inline, no rows).
- Examples: template.mts, recursive.mts, broken/deep.mts, broken/json-undefined.mts.

### 1.11.8 Variance, const type parameters and NoInfer

- Motivation: three small puzzles with one cause: why a handler for `Animal` may stand
  in for a handler for `Dog` and not the reverse (1.10.7's callbacks, now with a
  name); why `["a", "b"]` passed to a generic becomes `string[]` and loses the literals
  a route table needs; why a default value silently widens `T`.
- Intuition: producers and consumers. A box you only take things out of (`out`) can be
  replaced by a box of something more specific; a slot you only put things into (`in`)
  can be replaced by a slot that accepts something more general; a box you do both with
  cannot be replaced either way.
- Definitions and internals: **variance** (covariant, contravariant, invariant),
  **`in` / `out` / `in out` annotations** (`Source<out T>`, `Sink<in T>`, TypeScript 4.7
  notes), the compiler's own computation from the members and the two uses of the
  annotation (documents intent; catches a member that breaks it: TS2636 "Type
  'BadProp<sub-T>' is not assignable to type 'BadProp<super-T>' as implied by variance
  annotation.", probe; method syntax is not flagged because methods are bivariant,
  `put: (value: T) => void` property syntax is: probe), array covariance
  (`Dog[]` to `Animal[]` compiles: probe), `strictFunctionTypes` back to Section
  1.10.7; the `ProxyHandler<object>` pick-up from Promises; **`const` type parameter**
  (`tuple("a", 1)`: `readonly ["a", 1]` against `[string, number]` without the
  modifier; `routes({ home: "/", cart: "/cart" })` prints `{ readonly home: "/";
  readonly cart: "/cart"; }`: probes; the 5.0 caveat that the constraint must be
  `readonly`); **`NoInfer<T>`** (`setStatus(["draft", "placed"], "shipped")` compiles
  without it and is TS2345 with it: "Argument of type '"shipped"' is not assignable to
  parameter of type '"draft" | "placed"'.", probes 2026-12-09; TypeScript 5.4).
- Smallest example: examples/1.11/variance.mts (`Sink<in T>`, `Source<out T>`,
  assignments that compile, run output showing the unsound array push), examples/1.11/
  const-param.mts (reveal lines of `tuple` and `plain`), examples/1.11/no-infer.mts.
- Realistic: the lab's `unwrapOr<T, E>(result: Result<T, E>, fallback: NoInfer<T>): T`
  (so `unwrapOr(result, "x")` on a `Result<number, string>` is an error instead of
  `T = string | number`; the writer probes both forms) and a route table `defineRoutes`
  with a `const` type parameter (examples/1.11/route-table.mts; the Challenge 2
  exercise starts from a loose version).
- What-ifs: (a) a handler assigned the wrong way (broken/variance-assign.mts: TS2322
  "Type 'Sink<Dog>' is not assignable to type 'Sink<Animal>'." with the elaboration
  `Property 'bark' is missing in type 'Animal' but required in type 'Dog'.`, probe,
  one indented line); (b) `in out` for a read-write cell; (c) `<const T extends
  string[]>` still gives `string[]` (the 5.0 note's `fnBad` case; probe it).
- Mistake (step 7): the wrong annotation: `interface BadProp<out T> { put: (value: T)
  => void }` (broken/variance-annotation.mts, TS2636, probe) and the fix (`in`); the
  second mistake: "my literal types vanished" (reveal, fix with `const`).
- Trade-offs: leave variance to the compiler unless you publish a library type or
  measure a slow check (no measurement is made here: say that the 4.7 notes motivate
  the annotations with checking speed and that this book does not measure it);
  `NoInfer` only where a default or second argument must not take part; `const` type
  parameters only for "I want the exact literal" helpers.
- Performance/security/testing: annotations speed checking in some cases (4.7 notes,
  stated as the notes' claim); no run-time effect; test with an assignment that must
  compile and one that must fail (`@ts-expect-error`).
- Terms defined: variance (`in`/`out` annotations); `const` type parameter; `NoInfer`
  (rows).
- Examples: variance.mts, const-param.mts, no-infer.mts, route-table.mts,
  broken/variance-assign.mts, broken/variance-annotation.mts, broken/no-infer.mts.

### 1.11.9 Guided lab: Result, a typed event bus and generic utilities

- Matches part-01.md section 6 row 1.11 (creates src/lib/result.mts, src/lib/
  event-bus.mts, src/orders/order-events.mts + tests; changes paginate.mts,
  concurrency.mts, lru-cache.mts, errors.mts; needs 1.5-1.10) and its clarifications
  (section 3). Nothing under acme-orders/web/ or web-next/ is touched; no install; no
  tsconfig change; no package.json change.
- Steps (each with code and real output):
  (1) the problem in prose: three helpers typed on one type each and a `Transition`
  that re-implements Result (Sections 1.5.7, 1.6.8, 1.7.8, 1.9.7, 1.10.9), and an index
  that nobody tells about changes;
  (2) src/lib/result.mts and its test (`node --test src/lib/result.test.mts` from
  acme-orders/ for run-time tests; `npm run typecheck` for the type tests);
  (3) `Transition = Result<OrderState, ValidationError>` in order-state.mts, the one
  test change (`result.state` becomes `result.value`; prototype: `tsc` reports exactly
  that one error), `OrderStatus = OrderState["status"]` in order.mts;
  (4) src/lib/event-bus.mts and src/orders/order-events.mts with tests;
  (5) the generic helpers: change paginate.mts, concurrency.mts, retry.mts, pipe.mts
  and lru-cache.mts, with the compiler listing the call sites (prototype below), errors
  .mts and ids.mts (`Brand`);
  (6) `npm test` and `npm run typecheck` in acme-orders/ (real output; the count rises
  from 206, the count after Chapter 1.10) and `npm run typecheck:examples` at the root.
- API (prototype-verified 2026-12-09, then deleted; the writer may refine names and logs
  the changes):
  - src/lib/result.mts: `Ok<T>` (`{ readonly ok: true; readonly value: T }`),
    `Err<E>` (`{ readonly ok: false; readonly error: E }`), `Result<T, E = Error> =
    Ok<T> | Err<E>`; `ok<T>(value: T): Ok<T>`, `err<E>(error: E): Err<E>`, `map<T, U,
    E>(result: Result<T, E>, change: (value: T) => U): Result<U, E>`, `andThen<T, U, E>`,
    `unwrapOr<T, E>(result: Result<T, E>, fallback: NoInfer<T>): T`, `attempt<T>(run: ()
    => T): Result<T, unknown>`, and a type `ValueOf<R> = R extends Ok<infer T> ? T :
    never` only if a test uses it. Inference facts shown with reveal (probe): `map(r,
    ...)` where `r` was declared `Result<number, string>` and then assigned `ok(1)`
    infers `E = unknown` (assignment narrowing to `Ok<number>`: a clinic item, so the
    tests pass the result through a function parameter).
  - src/lib/event-bus.mts: `type Handler<Payload> = (payload: Payload) => void`; `class
    EventBus<Events extends object>` with a private registry typed as a mapped type
    `{ [K in keyof Events]?: Set<Handler<Events[K]>> }` (probe: compiles without
    `as`), `on<K extends keyof Events>(name: K, handler: Handler<Events[K]>): () =>
    void` (returns an unsubscribe function, Section 1.7.7's style) and `emit<K extends
    keyof Events>(name: K, payload: Events[K]): number` (the number of handlers called;
    iterates a copy so a handler may unsubscribe; a throwing handler stops the emit and
    propagates: said in a sentence, with `EventEmitter` named as Chapter 4.6's). The
    constraint is `object`, not `Record<string, unknown>`: an `interface` of events is
    TS2344 against `Record<string, unknown>` (probe: "Index signature for type
    'string' is missing in type 'Events'."), which is clinic item 2.
  - src/orders/order-events.mts: `OrderEventMap = { [S in OrderState as
    `order.${S["status"]}`]: S }`; `OrderEventName = keyof OrderEventMap`;
    `createOrderEvents(): EventBus<OrderEventMap>`; `announce(bus, order): number`
    emits `` `order.${state.status}` `` with the order's state (probe: compiles; the
    pairing of name and payload is not checked when the name is a union, which is clinic
    item 3: probe `announceBad` emitting a draft payload under a computed name
    compiles); `keepIndexFresh(bus, index): () => void` subscribes
    `index.refresh(state.id)` for `order.placed`, `order.shipped` and `order.cancelled`
    (the 1.5.7 pick-up; a `as const` array of names and `map` over it, probe: compiles)
    and returns one function that unsubscribes all. The `draft` event exists in the map
    and nothing emits it unless the caller does.
  - Generic helpers (all probed 2026-12-09, `npx tsc` clean after the edits below plus
    the listed ripple): `paginate<T>(source: Iterable<T>, pageSize)`, `pageAt<T>`,
    `Page<T>` (paginate.mts drops its `Order` import); `mapWithLimit<T, R>(source:
    AsyncIterable<T>, limit, worker: (item: T) => Promise<R>): Promise<R[]>` (drops two
    imports; `importOrders` needs no edit); `retry<T>(operation: (attempt: number) =>
    Promise<T>, options): Promise<T>` (drops the `FeedPage` import; no caller edit);
    `LruCache<K, V>` (the ripple: `new LruCache(2)` in lru-cache.test.mts and
    bench-pricing.mts now fails because K and V cannot be inferred; fix:
    `new LruCache<string, PriceList>(2)` at the five sites; the file keeps `PriceList`
    and its comment); `pipe` (`Step<In, Out = In> = (input: In) => Out`; overloads for
    one to three steps over `A, B, C, D`, then `pipe<T>(...steps: readonly Step<T>[]):
    Step<T>`; implementation signature over `readonly Step<unknown, unknown>[]`, no
    assertion needed, probed; `AmountStep` moves to pricing.mts as `Step<number>`; the
    `pipe()` with no steps stays valid through the rest overload; pipe.test.mts gains
    heterogeneous steps and a type test).
  - src/lib/errors.mts: `ERROR_CODES` (`as const` array with the four comments kept),
    `ErrorCode = (typeof ERROR_CODES)[number]`, `AppError<Code extends ErrorCode =
    ErrorCode>` with `readonly code: Code`, `ValidationError extends
    AppError<"INVALID_INPUT">`; import-orders.mts: `ImportError extends
    AppError<"IMPORT_STOPPED">`; header comment no longer says "Chapter 1.11 changes
    this file". src/domain/ids.mts: `Brand<Base, Name extends string> = Base & {
    readonly __brand: Name }`, the three id types as `Brand<string, "TenantId">` and so
    on, one private `makeId<Name extends string>(label: string): (raw: string) =>
    Brand<string, Name>` containing the project's only `as`, and `export const tenantId
    = makeId<"TenantId">("tenant id")` (and `orderId`, `sku`): the exported names and
    behavior are unchanged (probe: `npx tsc` clean, 206 tests pass).
  - order.mts: `OrderStatus = OrderState["status"]`, `result.value` in `#apply`, the
    "written by hand" comment removed; order-state.mts: `Transition = Result<OrderState,
    ValidationError>`, `accept` returns `ok(state)`, `refuse` returns `err(...)`.
  - src/index.mts: adds the type exports `Brand`, `Result`, `Ok`, `Err`,
    `OrderEventMap` and the values `ok`, `err`, `createOrderEvents`, with the tested
    export list in src/index.test.mts gaining them in sorted position (the writer
    checks that `npm run build:core` and the CommonJS consumer test still pass, as
    Section 1.10.9 did; if exporting values proves noisy the writer exports types only
    and logs it).
  - Tests (the writer brings them to about 22 new tests; baseline 206): result (ok and
    err, `map`, `andThen`, `unwrapOr`, `attempt` of a throwing and a returning
    function; type tests: `Equal` on `map`'s result, `@ts-expect-error` for `unwrapOr`
    with a fallback of another type, `@ts-expect-error` for reading `.value` before
    checking `ok`), event-bus (handlers called in order, unsubscribe, emit with no
    handlers returns 0, a throwing handler propagates, unsubscribing during emit;
    type tests: unknown event name, wrong payload, handler parameter typed from the
    map), order-events (announce, keepIndexFresh refreshing the index after
    `place`/`ship`/`cancel`, unsubscribe stops it), generic helpers (paginate over
    strings, mapWithLimit over numbers, LruCache of numbers, retry of a number, pipe of
    mixed types, each with one `Equal` type test), errors (`ERROR_CODES` lists the four
    codes; `ValidationError#code` is the literal; `@ts-expect-error` for an
    `AppError<"SAVE_FAILED">` made from a `ValidationError`). A type-test line must be
    harmless to run.
  - Compile-driven ripple (prototype 2026-12-09, the exact set after the edits above):
    `npx tsc` reported errors only in lru-cache.test.mts (TS2339 "Property 'get' does
    not exist on type '{}'", TS2345 for the loader, TS2571), bench-pricing.mts
    (TS2322, TS2345) and, before the `pipe` rewrite, pipe.test.mts and pricing.mts (an
    unexported `AmountStep`, an implicit-`any` parameter, TS2556 for a spread into
    overloads only, which is why the rest overload exists); after the edits listed,
    `tsc` is clean except order-state.test.mts (`.state` missing on `Ok<OrderState>`,
    the one-line fix). The writer shows the grouped error list of the intermediate stage
    (not reproducible from the finished tree: the text says so and gives the scratch
    recipe, as 1.10.9 did) and the clean run of the finished tree.
- The text says what this lab does not solve (two or three sentences): the bus is
  in-process and synchronous (Node's `EventEmitter` is Chapter 4.6's; a durable
  queue is Part 8's); `emit` with a union-typed name is not checked pair by pair
  (clinic item 3); the compile-time pairing protects only code that uses the bus: the
  web app keeps its own state (Part 02) and the Part 01 review's refactor note.
- Terms defined: none.

### 1.11.10 Common mistakes and debugging clinic

- New material only (core sections own: `first([])` giving `unknown`/`never`, the
  unconstrained body, `K` not tied to `T`, the distributive surprise, the `Omit`
  collapse, runaway recursion, the wrong variance annotation). Each with broken code,
  real output, symptom, diagnosis, fix:
  1. "`map` returns `Err<unknown>`": examples/1.11/clinic-narrowed-result.mts:
     `const r: Result<number, string> = ok(1); map(r, ...)` reveals `Err<unknown> |
     Ok<string>` (probe 2026-12-09); diagnosis: the declared type is replaced by the
     narrower `Ok<number>` on assignment (Section 1.10.4's narrowing) so `E` has no
     candidate; fix: take the value from a function parameter (the declared type is
     kept), or annotate the call `map<number, string, string>`; reveal shows `Result<
     string, string>`.
  2. "My `interface` of events does not satisfy `Record<string, unknown>`":
     examples/1.11/broken/interface-record.mts (TS2344 "Type 'Events' does not satisfy
     the constraint 'Record<string, unknown>'." with `grep -A 1`; probe: one indented
     line "Index signature for type 'string' is missing in type 'Events'."); diagnosis:
     a type alias gets an implicit index signature, an interface does not (the writer
     states it as the observed behavior and reads the Handbook sentence if there is one,
     else says "TypeScript allows an implicit index signature only for type aliases of
     object literal types", marked as an observation of the probe: the type alias
     `EventsT` compiled); fix: constrain with `object`, as the lab's `EventBus`.
  3. "The bus accepted the wrong payload": examples/1.11/clinic-union-name.mts:
     `bus.emit(`order.${order.status}`, draftState)` compiles because the name is a
     union and `Events[K]` becomes the union of payloads (probe: `announceBad`
     compiled); diagnosis: `K` is the whole union, the pairing is lost; fix: pass the
     order's own `state` (as `announce` does), or `switch` on the status so each `emit`
     has a literal name; run output shows the wrong payload reaching a handler.
  4. Debugging method (one paragraph): replace `T` by one concrete type and see whether
     the code compiles; reveal the type at every step; reduce until one line; read the
     last indented line of a long message first; the phrase "could be instantiated with
     a different subtype" means the body must work for every `T`; when the cure looks
     like `as`, ask what the compiler cannot see (Section 1.10.10); write the type test
     you wish you had.
- Examples: clinic-narrowed-result.mts, broken/interface-record.mts,
  clinic-union-name.mts (+ fixed forms in the same files).
- Terms defined: none.

### 1.11.11 Exercises

- Six exercises, two per tier, in prose inside `::: exercise` callouts (no code or
  output in the section); solutions in 1.11.15, files in examples/1.11/solutions/
  (self-contained; run-time tests with `node --test`; a solution module exports only,
  any demo in a `*-demo.mts` file; type tests with `@ts-expect-error` and `Equal` live
  in the solution's test file and are checked by `npm run typecheck:examples`; every
  exercise that fixes or extends given code names its starter and tells the reader to
  copy it into solutions/). Starters are of the two kinds in "Exercise starters".
  - Guided 1 (fix): examples/1.11/exercises/ex-pluck.mts: `pluck(rows, key)` over
    `readonly Record<string, unknown>[]` returns `unknown[]` (type-checks and runs;
    prints the plucked values). Make it generic (`T`, `K extends keyof T`, result
    `T[K][]`); the solution test holds type tests (`Equal<typeof ids, string[]>`, a
    misspelled key is `@ts-expect-error`) that fail against the starter. Starter named.
  - Guided 2 (extend): examples/1.11/exercises/ex-result-helpers.mts: a copy of the
    lab's `Result`, `ok`, `err`, `map`; add `mapError<T, E, F>` and `all<T,
    E>(results: readonly Result<T, E>[]): Result<T[], E>` (the first error wins);
    tests check run time and types. Starter named.
  - Independent 1 (write): solutions/ex-order-types.mts: from a given `Order` type derive
    `OrderDraft`, `OrderPatch`, `OrderSummary` and a `Record<Status, string>`
    table with utility types only (no property is written twice); the test uses `Equal`
    against the hand-written expected shapes and `@ts-expect-error` for a patch that
    sets `id`. No starter.
  - Independent 2 (write): solutions/ex-event-names.mts: `EventName<Entity, Action>`
    (template literal), `Handlers<Events>` (a mapped type with key remapping giving
    `onPlaced` and so on from `placed`) and a `Namespace<N>` with `infer`; type tests for
    each. No starter.
  - Challenge 1 (fix): examples/1.11/exercises/broken/ex-deep-types/: `types.mts` has
    a `DeepPartial<T>` written so that arrays become objects with numeric keys and
    nested unions distribute wrongly, plus a use that hits TS2589 through a bad
    recursive helper; `npx tsc -p examples/1.11/exercises/broken/ex-deep-types` prints
    the errors (the writer pastes the real list and count). Fix it without `as` or
    `any`; the solution folder solutions/ex-deep-types/ has the corrected types and a
    test file whose type tests the Answer Key shows green. The folder has its own
    tsconfig.json and is excluded from `npm run typecheck:examples`. Starter folder
    named.
  - Challenge 2 (extend): examples/1.11/exercises/ex-route-table.mts: `defineRoutes`
    typed `(routes: Record<string, string>): Record<string, string>` (type-checks, runs,
    prints paths). Extend it with a `const` type parameter so `routes.home` is `"/"`,
    add `pathFor<R>(routes: R, name: keyof R, ...)` and a `defaultRoute: NoInfer<keyof
    R>` parameter so a typo in the default is an error; type tests in the solution.
    Starter named; solution solutions/ex-route-table.mts.
- Exercise solution notes for 1.11.15 are recorded in this plan by the 1.11.11 writer
  (each solution probed with a throwaway run; starters kept). The notes quote only
  output that a saved file (starter, solution, test or demo) prints.

### 1.11.12 Interview questions

- 10 questions in `::: interview` callouts: bold numbered question, model answer, one
  follow-up question; follow-up answers (2-3 sentences) in 1.11.15. Ceiling 990 prose
  words including the heading and the "Follow-up notes" line. Length plan (as in
  1.5-1.10): question text at most 12 words, model answers 72-78 words, follow-ups at
  most 6 words. Questions:
  1. What is a generic, and why not use `any` or `unknown`?
  2. How does TypeScript infer a type argument; when write one?
  3. What is a constraint? Explain `K extends keyof T`.
  4. What do `keyof`, `typeof` and `T[K]` each do?
  5. What is a mapped type? Implement `Partial` and `Readonly`.
  6. What is a conditional type; what does `infer` do?
  7. What makes a conditional type distributive; how stop it?
  8. How would you type event names and payloads of an event bus?
  9. Explain covariance and contravariance, and `in`/`out`.
  10. When are advanced types a bad idea?
- No new examples; answers cite the chapter's example files by name. Follow-up notes
  for 1.11.15 are recorded in this plan under "Interview follow-up notes".

### 1.11.13 Self-check quiz

- 9 numbered short-answer questions, no answers here. 3 questions with code in
  examples/1.11/quiz/ (and examples/1.11/quiz/broken/ with its own tsconfig.json for
  the one whose answer is a compiler error; `*/quiz/broken/**` is already excluded):
  q1-inference.mts (six generic calls; "what type does the compiler give each?"
  answered with the reveal tool, including `first([])` and a literal `identity`);
  q5-conditional.mts (four `revealType` aliases including a distributive, a tuple-
  wrapped and a `never` case; answered with the tool); q8-variance (quiz/broken/
  q8-variance.mts: three assignments, "which lines fail to compile?"). Shown without
  output; real output and answer notes recorded in this plan under "Quiz answer notes".
  Other questions: why `size<T>(value: T)` cannot read `.length`; what `K extends keyof
  T` guarantees; what `Omit<A | B, "id">` returns; why a template literal event name
  catches typos but not wrong data at run time; what a `const` type parameter changes;
  what TS2589 means and two ways out.

### 1.11.14 Summary, cheat sheet and further reading

- Summary paragraph of 1.11.2-1.11.9.
- Cheat sheet: one runnable, type-checked file examples/1.11/cheat-sheet.mts whose
  comments state the rules (generic when two places must agree; infer from arguments,
  write the argument when there is nothing to infer from; constrain with `extends`,
  default with `=`; `K extends keyof T` and `T[K]`; derive types from values with
  `typeof` and `as const`; conditional types distribute over unions, brackets stop
  it; `infer` extracts; mapped types loop over keys and the utility types are named
  mapped and conditional types; template literal types make string conventions
  checkable; recursion has a depth limit; `in`/`out` document variance; `const` type
  parameter keeps literals; `NoInfer` keeps a default from widening; every type here is
  erased, so run-time data still needs checking), with real output of run-time facts
  (types do not exist at run time: a generic function's `length` and name, an
  `EventBus` run, a `Result` use), deterministic, and the type-level facts as
  `Equal` checks that compile (five `@ts-expect-error` lines at most, harmless to run).
- Further reading (fetch each on the day; list only pages that load; at most eight
  bullets; official docs and primary sources only): TypeScript Handbook "Generics",
  "Keyof Type Operator", "Typeof Type Operator", "Indexed Access Types", "Conditional
  Types", "Mapped Types", "Template Literal Types" (typescriptlang.org/docs/handbook/
  2/...) and "Utility Types" (handbook/utility-types.html); release notes 4.1, 4.5,
  4.7, 5.0 and 5.4. Every page named here returned HTTP 200 on 2026-12-09 (checked: the
  seven handbook pages, utility-types, the release notes 4.1, 4.5, 4.7, 4.9, 5.0, 5.4
  and 6.0); the writer drops any that fails. At most eight bullets: group the release
  notes into one bullet.

### 1.11.15 Answer Key

- 700-770 prose words: 9 quiz answers with explanations (quiz files re-run, output must
  match the plan notes; answers cite saved files only), all six exercise solutions with
  real output (files in examples/1.11/solutions/; the four starters named), 10
  interview follow-up answers of 2-3 sentences each. Insert code and output by script
  from the files and real runs. Show each solution's key lines with a `// excerpt:`
  header that is a verbatim substring of the file, and the filtered `node --test`
  output; say the full files are in examples/1.11/solutions/ (decision 2026-12-02,
  1.3.14). Type tests: show the compiler's red result for a starter plus type tests
  (a short capture, from a throwaway copy kept as examples/1.11/solutions/broken/ with
  its own tsconfig.json, as examples/1.10/solutions/broken/) and the green
  `npm run typecheck:examples` line for the solution. Challenge 1 shows the red
  `tsc -p examples/1.11/exercises/broken/ex-deep-types` output (the starter's, not a
  scratch copy: the folder stays unchanged) and the green solution check.

## 2. Terms

Owned by this chapter (part-01.md section 3), with the defining section:

| Term | Section |
| --- | --- |
| generic; type parameter; type-argument inference | 1.11.2 |
| constraint (`extends`); default type argument | 1.11.3 |
| `keyof`; `typeof` (type operator); indexed access type | 1.11.4 |
| conditional type; `infer`; distributive conditional type | 1.11.5 |
| utility types `Exclude`, `Extract`, `NonNullable`, `ReturnType`, `Parameters`, `Awaited` | 1.11.5 |
| mapped type | 1.11.6 |
| utility types `Partial`, `Required`, `Readonly`, `Pick`, `Omit`, `Record` | 1.11.6 |
| template literal type; recursive type | 1.11.7 |
| variance (`in`/`out` annotations); `const` type parameter; utility type `NoInfer` | 1.11.8 |

Glossary rows: the writer may split a combined Part-plan row into one row per term (log
it), for example "generic (type parameter, type argument)", "type-argument inference",
"constraint", "default type argument", "`keyof`", "`typeof` (type operator)", "indexed
access type", "conditional type", "`infer`", "distributive conditional type", "mapped
type", "key remapping", "template literal type", "recursive type", "variance",
"`const` type parameter", "`NoInfer`", and one row per utility type
(`Exclude`/`Extract`/`NonNullable`, `ReturnType`/`Parameters`, `Awaited`, `Partial`/
`Required`/`Readonly`, `Pick`/`Omit`, `Record`; rows are sorted alphabetically by term).
Additional rows allowed (writer decides and logs): "`Equal` (type test)", "type test"
if not already a row (the 1.10.8 writer added "`@ts-expect-error`"), "built-in generic
type". Glossed inline, no rows: contextual typing, `T`/`K`/`V` naming, `ProxyConstructor`,
instantiation expression, `PropertyKey`, intrinsic string types, `StringNumericLiteral`,
tail recursion, array covariance, `noUncheckedIndexedAccess` (Chapter 1.12 owns it).

Glossary handling (no meaning change):

- Rows "Result type (errors as values)" (1.7.4) and "LRU cache (bounded cache)" (1.9.3)
  say "Chapter 1.11": the lab writer changes the sentence to the section numbers (see
  Promises) and keeps the rest of the row; the "`unknown` in catch", "branded type",
  "function composition (`pipe`)" (1.2.6; the sentence about steps typed on numbers
  gains "(generic version: Section 1.11.9)") and every Part 02 row stay with their
  owners.
- No row moves from Part 02 to Part 01 (checked 2026-12-09: none defines a 1.11 term).
- Not 1.11's (forward references only): declaration files, `declare`, type predicates,
  assertion functions, tsconfig options, `noUncheckedIndexedAccess`, schemas and
  runtime validation, `z.infer` (Chapter 1.12); `EventEmitter` (Chapter 4.6); retry
  policy beyond Section 1.7.6 (Chapter 9.6).

Cross-referenced, not redefined: `Map`, `Set` (Section 1.5.3); `Generator<T, TReturn,
TNext>` (Section 1.5.5); promises (Section 1.6.3); `Promise.allSettled` (Section
1.6.5); `AsyncIterable` (Section 1.6.6); the Result type (Section 1.7.4); `await using`
and unsubscribe functions (Section 1.7.7); structural typing and assignability (Section
1.10.3); narrowing (Section 1.10.4); discriminated unions and `never` (Section
1.10.5); `any`, `unknown`, `as`, `satisfies` (Section 1.10.6); function types and
overloads (Section 1.10.7); brands and type tests (Section 1.10.8); `readonly` at
compile time (Section 1.3.6); `Proxy` (Section 1.3.7); higher-order functions (Section
1.2.2). Forward: tsconfig, declaration files, type guards, schemas (Chapter 1.12);
typescript-eslint (Chapter 10.8).

Not used at all: enums, namespaces, parameter properties, decorators, `declare`, `unique
symbol`, type predicates, assertion functions, `ThisType`, `@ts-ignore`, `@ts-nocheck`,
tsconfig edits (the one `exclude` entry of examples/tsconfig.json is a repository
convention change, explained where it is first mentioned with the sentence "a
tsconfig.json file lists which files a compile covers (Chapter 1.12)"), `!` (non-null
assertion), `as` outside `makeId` and what-ifs that show a lie, `any` outside `JSON.parse`
results.

## 3. Lab

Matches part-01.md section 6, row 1.11 (creates src/lib/result.mts, src/lib/
event-bus.mts, src/orders/order-events.mts + tests; changes paginate.mts,
concurrency.mts, lru-cache.mts, errors.mts; needs 1.5-1.10). Needs from earlier:
acme-orders/package.json (`#lib/*` imports from Section 1.8.8; scripts `test` and
`typecheck`), tsconfig.json `include` `src/**/*.mts` (covers the new files and their
tests), `ValidationError` and `AppError` (src/lib/errors.mts, Section 1.7.2), `Order`,
`OrderState`, `OrderIndex` (`refresh`), `createTenantOrderNumbers`, `importOrders`,
`PricedLine`, `LruCache`, `mapWithLimit`, `paginate`, `retry`, `pipe`.

Creates in acme-orders/: src/lib/result.mts, src/lib/result.test.mts, src/lib/
event-bus.mts, src/lib/event-bus.test.mts, src/orders/order-events.mts, src/orders/
order-events.test.mts. Changes: src/lib/paginate.mts, concurrency.mts, lru-cache.mts,
errors.mts (the Part plan's list), plus the pick-ups the Chapter 1.10 plan and the
Chapter 1.2, 1.7 and 1.9 notes requested and the compile-driven ripple, all probed in
the 2026-12-09 prototype: src/lib/retry.mts (`retry<T>`), src/lib/pipe.mts and
pipe.test.mts, src/orders/pricing.mts (`AmountStep` now `Step<number>`), src/orders/
order-state.mts (`Transition` as `Result`) and order-state.test.mts (`.value`),
src/orders/order.mts (`OrderStatus` derived, `result.value`), src/domain/ids.mts
(`Brand`, `makeId`), src/orders/import-orders.mts (`ImportError` extends
`AppError<"IMPORT_STOPPED">`), lru-cache.test.mts and src/perf/bench-pricing.mts (type
arguments on `new LruCache<string, PriceList>(...)`), src/index.mts and
src/index.test.mts (exports). No package.json change, no tsconfig change, nothing under
web/ or web-next/ (web-next is Part 03's; `tsc -p web-next` is unaffected). Header
comments `// file: acme-orders/...` as in earlier labs; header comments that promised
"Chapter 1.11" are rewritten. acme-orders/README.md and GUIDE.md need no new command (no
new script); the writer checks both for a list of modules and updates it if one exists.

Clarifications (not deviations; the Part plan row lists three generic helpers and
errors.mts, and says "generic versions of earlier utilities"):

1. retry.mts and pipe.mts join the list because the Chapter 1.2 and 1.7 writers recorded
   that generics were deferred for them (decisions 2026-12-01 and 2026-12-02); ids.mts
   and order-state.mts change because the Chapter 1.10 plan and review recorded "a
   `Brand` helper" and "`Transition` becomes `Result`".
2. `pipe` keeps working for `pipe(...steps)` with a spread (pricing.mts): the rest
   overload `pipe<T>(...steps: readonly Step<T>[])` is last; the three heterogeneous
   overloads come first because overload resolution takes the first match (Section
   1.10.7).
3. `PriceList` stays exported from lru-cache.mts: moving it to pricing.mts (the
   2026-12-03 note) would add an import cycle risk and churn with no teaching value;
   recorded in the decisions entry.
4. The bus constraint is `object`, not `Record<string, unknown>` (clinic item 2).
5. `Order.state` is unchanged (still `OrderState`); `OrderSnapshot.status` is now
   derived (`OrderState["status"]`), so adding a state updates both lists at once.
6. The lab file name is 1.11.09-lab-result-event-bus.md.

Prototype 2026-12-09 (deleted; `git status` clean afterwards; examples/zz-probe/ removed):
`npx tsc` clean and `npm test` 206 pass, 0 fail, `npm run typecheck` (includes web and
web-next) passes with every change above applied and no new tests; the full 22-test
set is the writer's work. The mid-lab error lists are listed above under "Compile-
driven ripple".

## 4. Word budget

6,520 prose words (part-01.md section 7: 6,600 for 1.11; within 10%: 5,940-7,260, and
the 7,000 cap). Core sections 1.11.2-1.11.8 total 3,110 (470, 450, 430, 470, 460, 430,
400); 1.11.1 330; lab 540; clinic 300; exercises 230; interview 990 (10 questions,
72-78-word answers, short questions and follow-ups); quiz 130; summary 190; Answer Key
700 (floor; ceiling 770). Per-section budgets in section 1 are ceilings, with 10-20
words of slack left by each writer, so the chapter should land near 6,300-6,400. The
chapter must land within 5,500-7,000 and within 10% of 6,600. Risk: seven core
sections at about 440 words are tight for nine steps, and this chapter's subject
(type-level programming) needs more code and fewer words than 1.10: each core section
shows the type-level result with reveal (code, not prose). If a writer cannot fit a core
section, the order of cuts is: the "Performance, security and testing" step to two
sentences, then the "Trade-offs" step to three, then the second what-if; never the
broken-code step. The lab ceiling 540 is the largest of the labs and its text shows
excerpts (result.mts, event-bus.mts, order-events.mts) and the ripple list, not every
changed file (the finished files are in the repository). The Answer Key's six
solutions are shown by excerpt, not in full.

## 5. Versions (`::: version` box in 1.11.1)

From course/versions.md (part-01.md section 8): Node.js 26.14.0 (type stripping erases
all type-level syntax: probe 2026-12-09; nodejs.org/api/typescript.html), TypeScript
6.0.3, @types/node 26.6.6, tsx 4.23.15 (acme-orders `npm test` only). No new pinned
rows. One bullet added under course/versions.md "Runtime facts" by this plan
(TypeScript feature versions below).

Version facts for the box and for the sections' version notes (each checked
2026-12-09 on typescriptlang.org, pages "Last updated: Dec 07, 2026"; the writer
checks each source again on the day and drops a fact it cannot re-verify):

- Template literal types, key remapping in mapped types (`as`), recursive conditional
  types: TypeScript 4.1 (release notes 4.1, headings "Template Literal Types", "Key
  Remapping in Mapped Types", "Recursive Conditional Types").
- `Awaited<T>`: TypeScript 4.5 (release notes 4.5, "The Awaited Type and Promise
  Improvements"); tail-recursion elimination on conditional types: 4.5 (heading
  "Tail-Recursion Elimination on Conditional Types").
- `in`/`out` variance annotations, instantiation expressions, `extends` constraints on
  `infer`: TypeScript 4.7 (headings "Optional Variance Annotations for Type
  Parameters", "Instantiation Expressions", "extends Constraints on infer Type
  Variables"; the last is named only if used).
- `const` type parameters: TypeScript 5.0 (heading "const Type Parameters"; the note
  that `const` does not reject mutable values and that a mutable constraint keeps the
  type mutable).
- `NoInfer<T>`: TypeScript 5.4 (heading "The NoInfer Utility Type"; the Handbook
  Utility Types page lists it).
- Handbook Utility Types page, listed names (2026-12-09): Awaited, Partial, Required,
  Readonly, Record, Pick, Omit, Exclude, Extract, NonNullable, Parameters,
  ConstructorParameters, ReturnType, InstanceType, NoInfer, ThisParameterType,
  OmitThisParameter, ThisType, Uppercase, Lowercase, Capitalize, Uncapitalize.
- TypeScript 6.0: `strict` default and the other changes of Section 1.10.1's box are
  unchanged and not repeated; nothing in the 6.0 notes changes generics or utility
  types (the writer reads the 6.0 notes again for "generic" and "utility" and states
  what the page says; the 6.0 page also mentions `Map.prototype.getOrInsert` typings,
  which Section 1.5.7 already covers).
- Compiler messages are TypeScript 6.0.3's wording; the code number is usually the
  stable part (the 1.10 sentence, an observation not a guarantee).
- TypeScript 7.0.2 is npm's `latest` and has no stable `createProgram` for the reveal
  tool (versions.md "TypeScript 6.0 vs 7.x"; the 1.10.2 version note, cited, not
  repeated); this book stays on 6.0.3.

## 6. Verification notes

Checked on 2026-12-09 (Node.js 26.14.0 via `source /opt/nvm/nvm.sh && nvm use 26`,
TypeScript 6.0.3, tsx 4.23.15; probes in a temporary examples/zz-probe/ (type-checked
by its own tsconfig extending the root one, with a broken/ subfolder) and in
acme-orders/ (the lab prototype), all deleted/reverted afterwards; `git status` clean
after the plan's probes; acme-orders baseline `npm test` 206 pass and `npm run
typecheck` passing before the prototype, and both again with the prototype applied):

- Sources fetched (HTTP 200, pages say "Last updated: Dec 07, 2026"):
  typescriptlang.org/docs/handbook/2/generics.html (headings include "Generic Parameter
  Defaults", "Variance Annotations"), /2/keyof-types.html, /2/typeof-types.html,
  /2/indexed-access-types.html, /2/conditional-types.html (Distributive Conditional
  Types), /2/mapped-types.html (mapping modifiers, "Key Remapping via as"),
  /2/template-literal-types.html, /utility-types.html (the list above),
  /release-notes/typescript-4-1.html, -4-5.html, -4-7.html, -4-9.html, -5-0.html,
  -5-4.html, -6-0.html, /2/types-from-types.html. Also fetched: /2/functions.html (headings "Guidelines for Writing Good
  Generic Functions": "Push Type Parameters Down", "Use Fewer Type Parameters", "Type
  Parameters Should Appear Twice").
- Compiler messages probed (tsc 6.0.3; each as printed, `fold -s -w 90` only):
  TS2345 `pair("a", 1)`: "Argument of type 'number' is not assignable to parameter of
  type 'string'." (one line); TS2345 `longest(1, 2)`: "... parameter of type '{ length:
  number; }'." and TS2344 `longest<number>(1, 2)`: "Type 'number' does not satisfy the
  constraint '{ length: number; }'."; TS2339 "Property 'length' does not exist on
  type 'T'."; TS2322 "Type 'string' is not assignable to type 'T'." with one indented
  line "'T' could be instantiated with an arbitrary type which could be unrelated to
  'string'."; TS2322 "Type '{ id: string; }' is not assignable to type 'T'." with
  one indented line "'{ id: string; }' is assignable to the constraint of type 'T',
  but 'T' could be instantiated with a different subtype of constraint '{ id: string;
  }'."; TS2536 "Type 'K' cannot be used to index type 'T'."; TS7053 for `o[key]`
  with `key: string` and unconstrained `T` (not planned for the text); TS2314 "Generic
  type 'Box<T>' requires 1 type argument(s)."; TS2743 for `new Map<string>()` (not
  planned for the text); TS2589 "Type instantiation is excessively deep and possibly
  infinite."; TS2636 "Type 'BadProp<sub-T>' is not assignable to type
  'BadProp<super-T>' as implied by variance annotation."; TS2322 "Type 'Sink<Dog>' is
  not assignable to type 'Sink<Animal>'." with one indented line "Property 'bark' is
  missing in type 'Animal' but required in type 'Dog'."; TS2345 for an unknown event
  name ("Argument of type '"order.lost"' is not assignable to parameter of type
  '"order.placed" | "order.shipped"'.") and for a payload missing a property (one
  indented line "Property 'tracking' is missing in type '{ id: string; }' but required
  in type '{ id: string; tracking: string; }'."); TS2741 "Property 'shipped' is missing
  in type '{ draft: string; placed: string; }' but required in type 'Record<Status,
  string>'." and TS2353 "Object literal may only specify known properties, and 'lost'
  does not exist in type 'Record<Status, string>'."; TS2322 "Type 'number' is not
  assignable to type 'string'." for `Partial<{ id: string }>` given `{ id: 1 }`;
  TS2345 for `setStatus2` ("... '"shipped"' is not assignable to parameter of type
  '"draft" | "placed"'."); TS2345 `new Proxy(5, {})` ("... parameter of type 'object'.")
  and TS2344 `new Proxy<string>("a", {})` ("Type 'string' does not satisfy the
  constraint 'object'."); TS2322 for `Json` given `{ a: undefined }` with one indented
  line "Type '{ a: undefined; }' is not assignable to type 'null'." (the compiler lists
  one member of the union: the writer re-captures and counts); TS2344 `Bus<Events>` with
  an interface: "Type 'Events' does not satisfy the constraint 'Record<string,
  unknown>'." with one indented line "Index signature for type 'string' is missing in
  type 'Events'."; TS1005 and TS1109 for `typeof first([1])` in a type position (a
  syntax error: no semantic errors are reported for that file). The writers re-capture
  each message from the saved broken/ file and check the indented-line count of the
  one they paste.
- Type-level results probed (reveal tool, expanded form): see the lines quoted in
  sections 1.11.2-1.11.8. In particular: `first([])` is `undefined`; `identity("draft")`
  is `"draft"` and a `let` copy is `string`; `Pick<O, "id">` prints `{ id: string; }`;
  `Omit<St, "id">` on a two-member union prints `{ status: "a" | "b"; }`;
  `Partial<St>` prints a union of two `Partial` objects (alias not expanded at the
  second level); `Record<Status, string>` lookup is `string`, `Record<string, number>`
  lookup is `number | undefined` (acme-orders and examples tsconfig set
  `noUncheckedIndexedAccess`); `IsString<string | number>` is `boolean`; `IsString<never>`
  is `never`; `[T] extends [string]` form gives `false`; `Awaited<Promise<number> |
  string>` is `string | number`; `Parameters<typeof reveal>` is `[_v: unknown]`;
  `ConstructorParameters<typeof Map<string, number>>` printed
  `[iterable?: Iterable<readonly [string, number]> | null | undefined]`;
  `Getters<{ id: string; total: number }>` is `{ getId: () => string; getTotal: () =>
  number; }`; `Boxed<[number, string]>` is a tuple of boxes; `keyof Record<string,
  number>` is `string` and `keyof { [k: string]: number }` is `string | number`;
  `Paths<...>` lists `"a" | "e" | "a.b" | "a.c" | "a.c.d"`; `Split<"a.b.c">` is
  `["a", "b", "c"]`; `DeepReadonly<Cart>` prints readonly nested properties and arrays;
  `Count<999>` compiles and `Count<1000>` is TS2589 (tail-recursive accumulator form).
- Run-time probe: a `.mts` file with generic functions, a generic class, an arrow
  generic, `<const T>`, `in out`, an overload list, an instantiation expression and
  conditional, mapped and template literal type aliases ran under `node` on 26.14.0.
- Lab prototype (acme-orders, reverted): result.mts, event-bus.mts, order-events.mts
  compiled with the API above; the generic `paginate`, `mapWithLimit`, `retry`
  needed no caller edits; `LruCache<K, V>` needed the type-argument edit at the sites
  listed; `pipe` needed the rest overload (TS2556 without it); `AppError<Code>`
  needed one edit in import-orders.mts; `makeId` removed two of the three `as`
  assertions and kept one; `OrderStatus = OrderState["status"]` compiled and the
  `status` getter needs no drift check any more. `emit` with a union-typed name compiles
  with a mismatched payload (clinic item 3).
- Exclusion probe: with `"*/exercises/broken/**"` added to examples/tsconfig.json the
  root check ignored examples/zz-probe/exercises/broken/a.mts; without it the file
  was reported (the entry was reverted after the probe; the 1.11.11 writer adds it).
- Not yet probed (the writer runs each before writing the claim, and drops or rewords
  the claim if the result differs): `ReturnType` of an overloaded function; the
  generic `Thenable<T>` signature; `Readonly` shallow what-if; `DeepReadonly` on `Map`
  and `Date`; `<const T extends string[]>` giving `string[]`; TS2590; the `ProxyHandler`
  assignability in both directions; a `logged<F>` wrapper with `never[]`; `Exclude`
  misuse error text; the `explicit-arg` and `get-bad-key` messages; `keyof` on an array
  type (alias printed unexpanded in the probe).

## 7. Notes recorded by section writers

(Empty until the sections are written. Each section writer appends the examples it
ran, the counts of runs, the probes that disagreed with this plan, and the glossary
rows it added or changed. The three lists "Exercise solution notes (1.11.11)",
"Interview follow-up notes (1.11.12)" and "Quiz answer notes (1.11.13)" are added here
by the writers of those sections.)

### Notes by the 1.11.7 writer

- Ran template.mts and recursive.mts (each twice, identical output), the reveal tool on
  both, and four captures from broken/ (event-name, json-undefined, deep-readonly,
  deep). Probes that differed from the plan: `EventName` prints in the compiler's
  order; TS2590 printed but is not shown (ceiling); `DeepReadonly<Date>` breaks methods.
- Glossary rows added: template literal type; recursive type (tail position,
  accumulator); `Uppercase`, `Lowercase`, `Capitalize`, `Uncapitalize`.

### Notes by the 1.11.9 writer

- Probes: `unwrapOr` with a `number` result and fallback `"none"` fails without
  `NoInfer`; with a `Result<"draft" | "placed", string>` and `"shipped"` it compiles
  without `NoInfer` and fails with it, so the type test uses the literal union.
  `PriceList` stays; `new LruCache(2)` errors at four test sites and two benchmark
  sites (K and V are `unknown`): 12 errors in 4 files in all, with `pipe.test.mts` (TS2305,
  TS7006 x2) and `order-state.test.mts` (TS2339). 25 new tests (231 in all).
- The lab cites the clinic (1.11.10) once, for item 3 (`announce` with a computed name).
  Item 2 (the `object` constraint against `Record<string, unknown>`) is explained in
  one clause in Step 4 and left to the clinic for the error text.

### Notes by the 1.11.11 writer

Exercise solution notes (1.11.11). Files kept: the starters under examples/1.11/exercises/
and the new exclude entry `"*/exercises/broken/**"` in examples/tsconfig.json
(`npm run typecheck:examples` passes with it). The solutions and their tests were
throwaway (the task said delete them); the 1.11.15 writer re-creates them from the
sources below under examples/1.11/solutions/ (module and test pairs, the folder layout
below), runs them, and keeps them. Deviations from the plan, all in the starters: Guided
1, Guided 2 and Challenge 2 are folders (`ex-pluck/`, `ex-result-helpers/`,
`ex-route-table/`) with a print-free module and a `*-demo.mts`, so a test never imports a
module that prints; Challenge 2 uses a separate `menu(names, active)` for `NoInfer`
because probing showed `pathFor(routes, name: keyof R, default: keyof R)` rejects a typo
even without `NoInfer` (R is fixed by `routes`); `menu` with `Name` inferred from the list
and the default accepts "hme" without `NoInfer` (verified red/green below). Independent 1
uses `OrderLine` and `StatusCount` besides draft and patch, because the plan's four types
would only repeat Section 1.11.6's order-types.mts. Starter demos (run twice, identical):
ex-pluck `[ 'A-1', 'A-2' ]` then `[ undefined, undefined ]`; ex-result-helpers
`{ ok: true, value: 20 }` then `{ ok: false, error: '3 is odd' }`; ex-route-table `/ /orders`,
`undefined`, `{ names: [ 'home', 'orders' ], active: 'hme' }`. Probes: `DeepPartial` with
`[K in keyof T]?` alone turns array elements into `X | undefined` (reveal), so the fix has
an array branch; `Extract<keyof T, string>` (the starter's form) is not homomorphic, so
it does not distribute over `| null` (TS2322) and `lines` compiles silently as an object
with array-method keys; `Ancestors` on a self-referencing `Folder` is TS2589 (one error,
at uses.mts line 8); without `const` the `routes.home` type test fails, without
`NoInfer` the `menu(..., "hme")` `@ts-expect-error` is unused (TS2578).

Starter errors, reproducible from the finished tree (`npx tsc -p
examples/1.11/exercises/broken/ex-deep-types | fold -s -w 90`, 2 lines of 2 errors):

```text
examples/1.11/exercises/broken/ex-deep-types/uses.mts(5,48): error TS2322: Type 'null' is
not assignable to type 'DeepPartial<{ city: string; zip: string; } | null> | undefined'.
examples/1.11/exercises/broken/ex-deep-types/uses.mts(8,21): error TS2589: Type
instantiation is excessively deep and possibly infinite.
```

Red recipe for the others: `mkdir examples/1.11/solutions/broken/<n>` with a tsconfig.json
(`extends ../../../../tsconfig.json`, include `*.mts`, exclude `[]`; the folder is already
excluded from the root check by `*/solutions/broken/**`), copy the starter module and the
solution test into it, `npx tsc -p` it. Real output (line numbers of the tests below):

    -- pluck
    examples/1.11/solutions/broken/pluck/pluck.test.mts(21,9): error TS2322: Type 'true' is
    not assignable to type 'false'.
    examples/1.11/solutions/broken/pluck/pluck.test.mts(22,9): error TS2322: Type 'true' is
    not assignable to type 'false'.
    examples/1.11/solutions/broken/pluck/pluck.test.mts(23,3): error TS2578: Unused
    '@ts-expect-error' directive.
    -- deep
    examples/1.11/solutions/broken/deep/types.test.mts(9,9): error TS2322: Type 'true' is not
    assignable to type 'false'.
    examples/1.11/solutions/broken/deep/types.test.mts(17,43): error TS2322: Type 'null' is
    not assignable to type 'DeepPartial<{ city: string; zip: string; } | null> | undefined'.
    examples/1.11/solutions/broken/deep/types.test.mts(23,9): error TS2322: Type 'true' is
    not assignable to type 'false'.
    examples/1.11/solutions/broken/deep/types.test.mts(27,17): error TS2589: Type
    instantiation is excessively deep and possibly infinite.
    -- rh
    examples/1.11/solutions/broken/rh/helpers.test.mts(4,10): error TS2305: Module
    '"./helpers.mts"' has no exported member 'all'.
    examples/1.11/solutions/broken/rh/helpers.test.mts(4,20): error TS2305: Module
    '"./helpers.mts"' has no exported member 'mapError'.
    examples/1.11/solutions/broken/rh/helpers.test.mts(14,40): error TS7006: Parameter 'e'
    implicitly has an 'any' type.
    examples/1.11/solutions/broken/rh/helpers.test.mts(26,36): error TS7006: Parameter 'e'
    implicitly has an 'any' type.
    -- route
    examples/1.11/solutions/broken/route/routes.test.mts(18,9): error TS2322: Type 'true' is
    not assignable to type 'false'.
    examples/1.11/solutions/broken/route/routes.test.mts(20,9): error TS2322: Type 'true' is
    not assignable to type 'false'.
    examples/1.11/solutions/broken/route/routes.test.mts(21,3): error TS2578: Unused
    '@ts-expect-error' directive.
    examples/1.11/solutions/broken/route/routes.test.mts(23,3): error TS2578: Unused
    '@ts-expect-error' directive.

Green: all six test files pass twice (pluck 2, helpers 3, routes 2, deep types 2, order types 1, event names 1 tests); `npm run typecheck:examples` ok. Solution sources (top comment is the file header):

```ts
// file: examples/1.11/solutions/ex-pluck/pluck.mts
export function pluck<T, K extends keyof T>(rows: readonly T[], key: K): T[K][] {
  return rows.map((row) => row[key]);
}
```

```ts
// file: examples/1.11/solutions/ex-pluck/pluck.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { pluck } from "./pluck.mts";

type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

const orders = [
  { id: "A-1", total: 1250 },
  { id: "A-2", total: 400 },
];

test("pluck returns one property of every row", () => {
  assert.deepEqual(pluck(orders, "id"), ["A-1", "A-2"]);
  assert.deepEqual(pluck(orders, "total"), [1250, 400]);
});

test("type tests: the result type follows the key", () => {
  const ids = pluck(orders, "id");
  const totals = pluck(orders, "total");
  const idsAreStrings: Equal<typeof ids, string[]> = true;
  const totalsAreNumbers: Equal<typeof totals, number[]> = true;
  // @ts-expect-error "totl" is not a key of the rows
  const typo = pluck(orders, "totl");
  assert.equal([idsAreStrings, totalsAreNumbers, typo].length, 3);
});
```

```ts
// file: examples/1.11/solutions/ex-result-helpers/helpers.mts
export type Ok<T> = { readonly ok: true; readonly value: T };
export type Err<E> = { readonly ok: false; readonly error: E };
export type Result<T, E = Error> = Ok<T> | Err<E>;

export function ok<T>(value: T): Ok<T> {
  return { ok: true, value };
}

export function err<E>(error: E): Err<E> {
  return { ok: false, error };
}

export function map<T, U, E>(
  result: Result<T, E>,
  change: (value: T) => U,
): Result<U, E> {
  return result.ok ? ok(change(result.value)) : result;
}

// Changes the error of an Err; an Ok passes through untouched.
export function mapError<T, E, F>(
  result: Result<T, E>,
  change: (error: E) => F,
): Result<T, F> {
  return result.ok ? result : err(change(result.error));
}

// All values, or the first error.
export function all<T, E>(results: readonly Result<T, E>[]): Result<T[], E> {
  const values: T[] = [];
  for (const result of results) {
    if (!result.ok) return result;
    values.push(result.value);
  }
  return ok(values);
}
```

```ts
// file: examples/1.11/solutions/ex-result-helpers/helpers.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { all, err, mapError, ok } from "./helpers.mts";
import type { Result } from "./helpers.mts";

type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

function parse(text: string): Result<number, string> {
  return text === "1" ? ok(1) : err("bad");
}

test("mapError changes only an error", () => {
  assert.deepEqual(mapError(err("x"), (e) => e.length), err(1));
  assert.deepEqual(mapError(ok(5), (e: string) => e.length), ok(5));
});

test("all collects values and the first error wins", () => {
  assert.deepEqual(all([ok(1), ok(2)]), ok([1, 2]));
  assert.deepEqual(all([ok(1), err("a"), err("b")]), err("a"));
  assert.deepEqual(all([]), ok([]));
});

test("type tests: the error and value types move", () => {
  const input = parse("1");
  const lengths = mapError(input, (e) => e.length);
  const together = all([input, input]);
  const f: Equal<typeof lengths, Result<number, number>> = true;
  const g: Equal<typeof together, Result<number[], string>> = true;
  assert.equal([f, g].length, 2);
});
```

```ts
// file: examples/1.11/solutions/ex-order-types.mts
export type Status = "draft" | "placed" | "shipped";
export type Order = {
  id: string;
  tenantId: string;
  status: Status;
  note?: string;
  lines: { sku: string; quantity: number }[];
};

export type OrderDraft = Omit<Order, "id" | "status">;
export type OrderPatch = Partial<Omit<Order, "id">>;
export type OrderLine = Order["lines"][number];
export type StatusCount = Record<Status, number>;
```

```ts
// file: examples/1.11/solutions/ex-order-types.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import type { OrderDraft, OrderLine, OrderPatch, StatusCount } from "./ex-order-types.mts";

type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

test("type tests: each type has the expected shape", () => {
  const draft: Equal<
    OrderDraft,
    { tenantId: string; note?: string; lines: { sku: string; quantity: number }[] }
  > = true;
  const line: Equal<OrderLine, { sku: string; quantity: number }> = true;
  const counts: Equal<
    StatusCount,
    { draft: number; placed: number; shipped: number }
  > = true;
  const patch: OrderPatch = { status: "placed" };
  // @ts-expect-error a patch may not change the id
  const withId: OrderPatch = { id: "A-2" };
  // @ts-expect-error every status needs a count
  const partial: StatusCount = { draft: 1, placed: 0 };
  assert.equal([draft, line, counts, patch, withId, partial].length, 6);
});
```

```ts
// file: examples/1.11/solutions/ex-event-names.mts
export type EventName<Entity extends string, Action extends string> =
  `${Entity}.${Action}`;

export type Handlers<Actions extends string> = {
  [A in Actions as `on${Capitalize<A>}`]: () => void;
};

export type Namespace<N extends string> = N extends `${infer Head}.${string}`
  ? Head
  : N;
```

```ts
// file: examples/1.11/solutions/ex-event-names.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import type { EventName, Handlers, Namespace } from "./ex-event-names.mts";

type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

test("type tests: names, handlers and namespaces", () => {
  const names: Equal<
    EventName<"order", "placed" | "shipped">,
    "order.placed" | "order.shipped"
  > = true;
  const handlers: Equal<
    Handlers<"placed" | "shipped">,
    { onPlaced: () => void; onShipped: () => void }
  > = true;
  const one: Equal<Namespace<"order.placed">, "order"> = true;
  const many: Equal<Namespace<"order.placed" | "invoice.paid">, "order" | "invoice"> = true;
  const plain: Equal<Namespace<"plain">, "plain"> = true;
  // @ts-expect-error "shiped" is a typo
  const typo: EventName<"order", "placed" | "shipped"> = "order.shiped";
  assert.equal([names, handlers, one, many, plain, typo].length, 6);
});
```

```ts
// file: examples/1.11/solutions/ex-deep-types/types.mts
export type Order = {
  id: string;
  lines: { sku: string; quantity: number }[];
  shipTo: { city: string; zip: string } | null;
};

// A conditional on a bare T is checked per union member, so `| null` survives.
// Arrays are handled first: an optional mark on array elements would add `undefined`.
export type DeepPartial<T> = T extends (infer E)[]
  ? DeepPartial<E>[]
  : T extends object
    ? { [K in keyof T]?: DeepPartial<T[K]> }
    : T;

export type Folder = { name: string; parent: Folder };

// Seen counts the steps taken; the recursion stops after three.
export type Ancestors<T, Seen extends unknown[] = []> = Seen["length"] extends 3
  ? []
  : T extends { parent: infer P }
    ? [T, ...Ancestors<P, [...Seen, 0]>]
    : [];
```

```ts
// file: examples/1.11/solutions/ex-deep-types/types.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Ancestors, DeepPartial, Folder, Order } from "./types.mts";

type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

test("type tests: partial at every depth", () => {
  const whole: Equal<
    DeepPartial<Order>,
    {
      id?: string;
      lines?: { sku?: string; quantity?: number }[];
      shipTo?: { city?: string; zip?: string } | null;
    }
  > = true;
  const noAddress: DeepPartial<Order> = { shipTo: null };
  const oneLine: DeepPartial<Order> = { lines: [{ sku: "MUG" }] };
  assert.equal([whole, noAddress, oneLine].length, 3);
});

test("type tests: the chain stops", () => {
  const chain: Equal<Ancestors<Folder>, [Folder, Folder, Folder]> = true;
  const leaf: Equal<Ancestors<{ name: string; parent: { name: string } }>, [
    { name: string; parent: { name: string } },
  ]> = true;
  assert.equal([chain, leaf].length, 2);
});
```

```ts
// file: examples/1.11/solutions/ex-route-table/routes.mts
export function defineRoutes<const R extends Record<string, string>>(routes: R): R {
  return routes;
}

export function menu<Name extends string>(
  names: readonly Name[],
  active: NoInfer<Name>,
): { names: readonly Name[]; active: Name } {
  return { names, active };
}
```

```ts
// file: examples/1.11/solutions/ex-route-table/routes.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { defineRoutes, menu } from "./routes.mts";

type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

const routes = defineRoutes({ home: "/", orders: "/orders" });

test("menu keeps the names and the active one", () => {
  assert.deepEqual(menu(["home", "orders"], "orders"), {
    names: ["home", "orders"],
    active: "orders",
  });
});

test("type tests: names and paths are literal types", () => {
  const home: Equal<typeof routes.home, "/"> = true;
  const bar = menu(["home", "orders"], "orders");
  const active: Equal<typeof bar.active, "home" | "orders"> = true;
  // @ts-expect-error "ordrs" is not a route name
  const missing = routes.ordrs;
  // @ts-expect-error the active name must be in the list
  const typo = menu(["home", "orders"], "hme");
  assert.equal([home, active, missing, typo].length, 4);
});
```

### Notes by the 1.11.12 writer

Section 1.11.12 (written 2026-12-09, Node.js 26.14.0, TypeScript 6.0.3): 773 prose words
(ceiling 990). Ran twice with identical output: `node` on generic-basics.mts,
constraints.mts, keyof-typeof.mts, mapped.mts, conditional.mts, omit-union.mts,
variance.mts, clinic-union-name.mts, interview-empty.mts; reveal.mts on generic-basics,
keyof-typeof, conditional, mapped, interview-empty; `npx tsc -p examples/1.11/broken`
(the errors cited are TS2345 pair, TS2322 explicit-arg, TS2339 unconstrained, TS2345
get-bad-key, TS2345 x2 bus-wrong-pair, TS2322 variance-assign, TS2589 deep, TS2349
deep-readonly). Two files added: examples/1.11/interview-empty.mts (type-checked by
`npm run typecheck:examples`, passes) and examples/1.11/broken/bus-wrong-pair.mts
(excluded from the root check; its capture is `npx tsc -p examples/1.11/broken | grep -A 1
bus-wrong-pair | fold -s -w 90`: TS2345 `"order.lost"` against `keyof Events`, then
TS2345 `Draft` against `Placed` with the indented line "Property 'total' is missing in
type 'Draft' but required in type 'Placed'."). Probe that differed from the plan's
section 6 note: the TS2322 of variance-assign.mts has three indented lines ending
"Property 'bark' is missing in type 'Animal' but required in type '{ bark(): string; }'."
(not "... in type 'Dog'"). No NoInfer claim is made in any answer.

Interview follow-up notes (1.11.12), for the 1.11.15 writer. Each claim was run on
2026-12-09; answer each follow-up in 2-3 sentences, re-run the named file and quote only
its output.
1. Do type parameters exist at run time? No: types are erased (Section 1.1.1). Backing:
   `node examples/1.11/generic-basics.mts` runs with type stripping and prints `4000 MUG
   undefined undefined draft placed { a: 1 } 4000`; `revealType<Promise<number>>()` is an
   ordinary call that does nothing.
2. What does `first([])` infer? `T` has no candidate, so it becomes `never` and the
   result is `undefined` (`never | undefined`). Backing: `node examples/1.11/tools/
   reveal.mts examples/1.11/generic-basics.mts` line 32 `nothing: undefined`;
   interview-empty.mts reveal: `same([]): readonly never[]` and `same<string>([]):
   readonly string[]`.
3. Why does `longest<number>(1, 2)` fail? The explicit argument is checked against the
   constraint: TS2344 `Type 'number' does not satisfy the constraint '{ length: number;
   }'.` (the inferred call `longest(1, 2)` gives TS2345 on the argument). Backing:
   broken/constraint.mts, `npx tsc -p examples/1.11/broken | grep constraint.mts`.
4. What is `keyof` of a union? Only the keys every member has. Backing: keyof-typeof.mts
   reveal line 30: `keyof ({ a: 1; b: 2 } | { a: 3; c: 4 }) = "a"`.
5. Is `Readonly` deep? No, top level only. Backing: omit-union.mts compiles with
   `cart.lines[0] = { sku: "TEE" }` on a `Readonly<Cart>` and prints `true true [ {
   sku: 'TEE' } ]`.
6. What does `Parameters<typeof load>` print? A labelled tuple `[id: string, retries:
   number]`. Backing: conditional.mts reveal line 34.
7. What is `IsString<never>`? `never`: with no members, the distributed conditional has
   nothing to test and the union of zero results is `never`; the bracket form
   `IsStringAll` is the one to use when `never` must be tested as a whole. Backing:
   conditional.mts reveal line 24 only (`IsStringAll<never>` was not run: say no more).
8. Why `object`, not `Record<string, unknown>`? An `interface` has no index signature,
   so it fails that constraint: TS2344 `Type 'Events' does not satisfy the constraint
   'Record<string, unknown>'.` plus the line "Index signature for type 'string' is
   missing in type 'Events'."; the same shape as a type alias compiles. Backing:
   broken/interface-record.mts (also Section 1.11.10, Case 2).
9. Is array covariance sound? No: `animals.push({ name: "Tom" })` through an
   `Animal[]` view of a `Dog[]` compiles, and `dogs[1]?.bark === undefined` prints
   `true` (length `2`). Backing: `node examples/1.11/variance.mts` prints `2 true`.
10. Which error reports runaway recursion? TS2589 `Type instantiation is excessively
   deep and possibly infinite.` Backing: broken/deep.mts (`Count<1000>`); the
   non-error alternative is a plain function (Section 1.11.10, debugging method).

### Notes by the 1.11.13 writer

Section 1.11.13 (written 2026-12-09, Node.js 26.14.0, TypeScript 6.0.3): 102 prose words
(ceiling 130). Files added: examples/1.11/quiz/q1-inference.mts, q5-conditional.mts,
q6-typo-at-runtime.mts (answer backing only, not shown in the section) and
examples/1.11/quiz/broken/q8-variance.mts with its own tsconfig.json (already excluded by
`*/quiz/broken/**`; `npm run typecheck:examples` passes). Every command below was run
twice with identical output. No NoInfer claim is made. No term defined.

Quiz answer notes (1.11.13), for the 1.11.15 writer. Re-run each command and quote only
its output; answers cite these saved files.
1. `node examples/1.11/tools/reveal.mts examples/1.11/quiz/q1-inference.mts`:

   ```text
   line 16: first([1, 2]): number | undefined
   line 17: first([]): undefined
   line 18: identity("draft"): "draft"
   line 19: copy: string
   line 20: pair("a", 1): [string, number]
   line 21: identity({ a: 1 }): { a: number; }
   ```
   Explain: `T` comes from the arguments; `[]` gives no candidate, so `never` and the
   result is `undefined`; a `const` keeps the literal `"draft"`, the `let` copy widens to
   `string` (Section 1.10.2); `pair` has two parameters, so two independent inferences.
2. Body is checked for every possible `T`, and `T` could be a number: TS2339 `Property
   'length' does not exist on type 'T'.` Backing: `npx tsc -p examples/1.11/broken |
   grep -A 1 'unconstrained.mts('` (line `unconstrained.mts(3,16)`; the second error,
   line 7, is TS2322 on `label` and is not part of the answer). Fix: `T extends
   { length: number }` (Section 1.11.3).
3. `key` is one of the property names of `T`, so `T[K]` is a valid type and a typo is
   refused at the call: `get(prices, "PEN")` is TS2345 `Argument of type '"PEN"' is not
   assignable to parameter of type '"MUG" | "TEE"'.` Backing: broken/get-bad-key.mts,
   `npx tsc -p examples/1.11/broken | grep -A 1 'get-bad-key.mts('`.
4. `Omit` works on `keyof` of the union, which is only the keys every member has, so
   the result collapses to the common keys: `Collapsed = { kind: "box" | "dot"; }`
   (the `width` of one member vanishes). Backing: `node examples/1.11/tools/reveal.mts
   examples/1.11/omit-union.mts` line 16; the fix `DistOmit` (a distributive conditional)
   is in the same file and its `Equal` check compiles.
5. `node examples/1.11/tools/reveal.mts examples/1.11/quiz/q5-conditional.mts`:

   ```text
   line 7: Each<"a" | 1> = "text" | "other"
   line 8: Whole<"a" | 1> = "other"
   line 9: Each<never> = never
   line 10: Whole<never> = "text"
   ```
   Explain: a bare `T` distributes over each member (and an empty union gives `never`);
   `[T] extends [string]` tests the whole at once; `[never] extends [string]` is true
   (`never` is assignable to everything), so `Whole<never>` is `"text"`.
6. The compiler checks the literal at compile time, but types are erased (Section
   1.1.1), so a name that arrives as text at run time is only as good as its check.
   Backing: `node examples/1.11/quiz/q6-typo-at-runtime.mts` prints `announced
   order.shiped` (JSON.parse returns `any`, which is assignable to anything); the
   compile-time catch is broken/event-name.mts (computed `string` is refused) and
   examples/1.11/template.mts. Runtime validation is Chapter 1.12.
7. It infers an argument written inline like `as const`: `tuple("a", 1)` is `readonly
   ["a", 1]`, while `plain(["a", 1])` is `(string | number)[]`; a mutable constraint
   (`string[]`) gives no effect. Backing: `node examples/1.11/tools/reveal.mts
   examples/1.11/const-param.mts` lines 20-23.
8. `npx tsc -p examples/1.11/quiz/broken | fold -s -w 90`: lines 19 and 20 fail, both
   TS2322; lines 18 and 21 compile:

   ```text
   examples/1.11/quiz/broken/q8-variance.mts(19,9): error TS2322: Type 'Writer<Dog>' is
   not assignable to type 'Writer<Animal>'.
     Type 'Animal' is not assignable to type 'Dog'.
       Property 'bark' is missing in type 'Animal' but required in type '{ bark(): string;
   }'.
   examples/1.11/quiz/broken/q8-variance.mts(20,9): error TS2322: Type 'Reader<Animal>'
   is not assignable to type 'Reader<Dog>'.
     Type 'Animal' is not assignable to type 'Dog'.
       Property 'bark' is missing in type 'Animal' but required in type '{ bark(): string;
   }'.
   ```
   (the raw capture wraps at 90 columns with trailing spaces: strip them with `sed 's/
   *$//'` when pasting). Explain: a `Reader<Dog>` only produces Dogs, so it can stand in
   for `Reader<Animal>` (covariant, `out`); a `Writer<Animal>` accepts any Animal, so it
   can stand in for `Writer<Dog>` (contravariant, `in`); the other two directions would
   hand out or accept the wrong type.
9. TS2589 `Type instantiation is excessively deep and possibly infinite.`: the
   compiler stops expanding one type after a fixed number of steps. Backing:
   `npx tsc -p examples/1.11/broken | grep -A 1 'deep.mts('` (`Count<1000>`, line 6) and
   `node examples/1.11/tools/reveal.mts examples/1.11/recursive.mts` line 24 `Count<999> =
   999`. Ways out (as Section 1.11.7 says): a smaller bound, or compute the value at run
   time with an ordinary function (Section 1.11.10's debugging method). Claim nothing
   else about limits.
