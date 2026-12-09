# Chapter 1.10 Plan — TypeScript Foundations: Structural Typing, Inference & Narrowing

Status: approved (automatic, 2026-12-09)

Written 2026-12-09. Binding for sections 1.10.1-1.10.15. Follows course/plans/part-01.md
(approved, binding: term ownership section 3 including its contested-ownership notes,
allowed-before-taught section 4, example conventions section 5, lab arc section 6 row
1.10, word budget section 7 (6,600), versions section 8) and course/decisions.md
(default anatomy mapping, 2026-11-17; "Reproducible error output", 2026-11-18;
"Examples must not import acme-orders code" and "Planning rules from the Chapter 2.2
review", 2026-11-19; "Section budgets are ceilings", 2026-11-19; Part 01 plan approved,
2026-12-01; "Section 1.3.14 answer key", 2026-12-02; the Chapter 1.4-1.9 review
resolutions, 2026-12-02 to 2026-12-04, including the check-book rule on prose lines
starting "1. ", GUIDE.md section 3 "Shell notation used in the book" and "every pasted
output is reproducible from the finished tree"; the usage-limits rule in CLAUDE.md).
Shape follows course/plans/chapter-1.9.md. No deviation from the Part plan; the
clarifications are listed in section 3.

This is the first chapter that teaches `as`, `!`, `satisfies`, narrowing,
discriminated unions and `never` checks, and its subject is the compiler's own output.
Every TypeScript error message and every inferred type pasted in the book therefore
comes from a real run of TypeScript 6.0.3 (section 1, "Toolchain rules").

## 1. Sections

Files live in book/01-javascript-typescript/. Examples live in examples/1.10/, are run
from the repository root, and are type-checked by examples/tsconfig.json through
`npm run typecheck:examples` (its `include` already covers `**/*.mts`; its `exclude`
already skips `*/broken/**`; no change). Example tests are
`examples/1.10/**/*.test.mts` and run with `node --test <file>`. Files under examples/
never import from acme-orders/ and never import from another chapter's folder (copy a
helper instead). A test file never imports a module that prints demo output: demo runs
live in separate files (decision 2026-12-02, 1.3.14), so `node --test` output shows
only test lines.

### Determinism rules (binding)

Nothing in this chapter depends on time, memory or the machine, so every pasted output
must be identical on every run. Each writer still runs every example and every capture
command twice and logs it (a changed line is a bug in the capture, not a reason to
paste one of the two). Paths: compiler output holds repository-relative paths because
the commands run from the repository root (as in Sections 2.3.4 and 1.8.x); a capture
that prints an absolute path is piped through `sed "s|$PWD/||g"`.

### Toolchain rules (binding)

- Run-time examples run with `node examples/1.10/<file>.mts` (type stripping, Section
  1.1.1). Node.js replaces the TypeScript syntax with whitespace (nodejs.org/api/
  typescript.html, "Type stripping", stable since v25.2.0 / v24.12.0), which is the
  fact Section 1.10.2 builds on. Probe 2026-12-09 on Node.js 26.14.0: a file using
  `as`, `as const satisfies`, overload signatures, a branded `as` assertion, postfix
  `!` and `// @ts-expect-error` runs and prints its values.
- Compile errors come from examples/1.10/broken/. Its tsconfig.json is a copy of
  examples/1.9/broken/tsconfig.json with the comment naming Chapter 1.10 and `include`
  `["*.mts"]`. Each file is small, uses every variable it declares (the root config
  sets `noUnusedLocals`, which adds a TS6133 line per unused name) and produces the
  one error the text shows. The capture is
  `npx tsc -p examples/1.10/broken | grep -A <n> '<file-stem>.mts(.*TS<code>' | fold -s
  -w 90`, trailing spaces removed. `grep -A <n>` also prints the next n lines; tsc
  indents the extra lines of one message ("elaboration" lines: why the types differ) by
  two spaces, and n is exactly their count for that message, so the capture holds the
  whole message and nothing from the next error. Each writer checks that the line after
  the pasted block is not part of the message. The first use (1.10.2) explains `-A n`
  with one clause, cites Section 1.1.3 (where the `tsc | grep | fold` capture was
  first explained) and GUIDE.md section 3 for the other notation, and says tsc
  prints `file(line,column): error TScode: message`.
  Messages are pasted exactly as tsc 6.0.3 prints them; the text names the code (for
  example TS2345) and the page where it is documented only if the writer finds one on
  typescriptlang.org (otherwise the text says the code is a compiler-assigned number).
- Inferred types and narrowed types are shown with a small tool, not with editor
  tooltips: examples/1.10/tools/reveal.mts (prototype-verified 2026-12-09; the writer
  re-types it). It imports the TypeScript package (`import ts from "typescript"`, a
  CommonJS package: Section 1.8.5), builds a `ts.createProgram` for the file given as
  its argument with the strict options of examples/tsconfig.json, and for every call
  `reveal(expression)` prints `line N: <expression text>: <type>` using
  `checker.getTypeAtLocation(argument)` and `checker.typeToString(type)`. The demo file
  declares its own no-op `function reveal(_value: unknown): void {}` (the underscore
  says the parameter is unused), so it also runs under plain `node`. Command:
  `node examples/1.10/tools/reveal.mts examples/1.10/inference.mts`. These four API
  names are in `node_modules/typescript/lib/typescript.d.ts` (grep 2026-12-09: 14
  matching lines); typescriptlang.org does not document the compiler API, so the text
  says "the TypeScript package's own typings" and names that file. Probe output
  (identical on two runs): `line 8: a: "draft"`, `b: string`, `c: string[]`,
  `d: readonly ["a", "b"]`, `e: { status: string; n: number; }`, `f: any[]`; narrowed
  forms inside branches (`x: string`, `x: number | undefined`; `x: any[]` after
  `Array.isArray` on `unknown`; `x: object & Record<"id", unknown>` after an `in`
  check). The tool uses no `!` and no `as` (it checks for `undefined` and throws), as
  it is shown before Section 1.10.6; a probe version with `!` type-checks too, which
  the writer does not rely on.
- Type tests: a test file may contain `// @ts-expect-error` lines (Section 1.10.8
  defines it); `npm run typecheck` (acme-orders) and `npm run typecheck:examples`
  type-check them, so a type test fails when the line stops being an error (TS2578,
  probed). At run time the lines execute like any other (the types are gone), so each
  must be harmless to run. `node --test` and `npm test` never see the type tests; the
  text says which command checks which part of a test file.
- TypeScript subset: this chapter teaches everything in part-01.md section 4's "may
  use" list and the 1.10 rows of its "Must avoid" list. Still not used (owned by
  1.11 or 1.12; each gets the inline line and forward reference named in "Inline
  explanations"): declared generics (`function f<T>`), constraints, `keyof`, `typeof`
  and indexed access in type positions, mapped, conditional and template literal
  types, utility types other than reading `Record<K, V>` and `ReadonlyArray<T>` (the
  `satisfies Record<Status, string>` examples gloss `Record` as "an object type with
  one property per member of K, each of type V; Chapter 1.11 builds it"), type
  predicates (`value is T`) and assertion functions (`asserts`), `declare`, `unique
  symbol`, `.d.ts`, tsconfig options beyond naming the strict family, enums,
  namespaces, parameter properties and decorators (never; `erasableSyntaxOnly`, Section
  1.12). Reading built-in generic types is allowed as in the Part plan:
  `Promise<never>`, `PromiseSettledResult<number>`, `Map<OrderId, Order>`,
  `ReadonlySet<OrderId>`, `Array<T>` only in a quoted message.
- `any` appears only where a library returns it or a what-if shows it; `as` appears
  only after Section 1.10.6 and in the three brand constructors of the lab; `!` appears
  only in 1.10.6's mistake, the starter of Challenge 2 and its answer notes.
  `satisfies` is first used in 1.10.6 (Part 02 already uses it, without explanation,
  from Section 2.2.4 on; see "Promises" below).
- No `@ts-ignore` (it hides errors without checking that one exists; named once in
  1.10.8 with the reason to prefer `@ts-expect-error`; writer verifies the sentence
  against typescriptlang.org/docs/handbook/ release notes 3.9, where
  `@ts-expect-error` was added).

### Section list

Mapping: the default from course/decisions.md (2026-11-17): 1.10.1 combines anatomy
items 1 and 2; then core sections; then one section each for anatomy items 4-10. The
Part plan's owned terms fall into seven topics, one core section each (15 sections
in all, two more than Chapter 1.9: seven core sections instead of five, because the
chapter owns ten term rows; the core ceilings are lowered to fit the 6,600 budget; each
core section still follows the nine teaching steps, and a step that does not apply is
stated in one sentence). Placement: inference first, because every later
section reads inferred types; structural typing and object types second, because
assignability is the one idea behind every error message of the chapter; unions and
narrowing third; discriminated unions and `never` fourth, because they combine
unions with narrowing; `any`, `unknown`, assertions and `satisfies` fifth, because they
are the ways to leave or bend the checks and need narrowing to be understood; function
types and overloads sixth (the same assignability rules applied to functions);
branded types last, because they combine structural typing, intersections and an
assertion and lead directly into the lab.

| No. | Title | File | Anatomy item | Words (ceiling) |
| --- | --- | --- | --- | --- |
| 1.10.1 | Why this matters, objectives and prerequisites | 1.10.01-why-this-matters.md | 1, 2 | 340 |
| 1.10.2 | Static types, annotations and inference | 1.10.02-types-and-inference.md | 3 (core) | 480 |
| 1.10.3 | Structural typing, object types and tuples | 1.10.03-structural-typing.md | 3 (core) | 480 |
| 1.10.4 | Unions, intersections and narrowing | 1.10.04-unions-and-narrowing.md | 3 (core) | 460 |
| 1.10.5 | Discriminated unions and exhaustiveness checks | 1.10.05-discriminated-unions.md | 3 (core) | 440 |
| 1.10.6 | any, unknown, assertions and satisfies | 1.10.06-any-unknown-assertions.md | 3 (core) | 460 |
| 1.10.7 | Function types and overloads | 1.10.07-function-types-overloads.md | 3 (core) | 420 |
| 1.10.8 | Branded types: nominal typing by intersection | 1.10.08-branded-types.md | 3 (core) | 420 |
| 1.10.9 | Guided lab: branded ids and the order lifecycle | 1.10.09-lab-ids-order-state.md | 4 | 520 |
| 1.10.10 | Common mistakes and debugging clinic | 1.10.10-debugging-clinic.md | 5 | 300 |
| 1.10.11 | Exercises | 1.10.11-exercises.md | 6 | 230 |
| 1.10.12 | Interview questions | 1.10.12-interview.md | 7 | 990 |
| 1.10.13 | Self-check quiz | 1.10.13-quiz.md | 8 | 130 |
| 1.10.14 | Summary, cheat sheet and further reading | 1.10.14-summary.md | 9 | 190 |
| 1.10.15 | Answer Key | 1.10.15-answer-key.md | 10 | 700 |
| | Total | | | 6,560 |

Budgets are ceilings (course/decisions.md 2026-11-19): aim for 90-100% of each and do
not use a +10% allowance. Leave slack for review fixes: each writer lands 10-20 words
under the ceiling, so the chapter lands near 6,350-6,450. Headings count as prose words
in scripts/word-count.mjs, including the `### What if we change it?`, `### Common
mistakes`, `### Trade-offs` and `### Performance, security and testing` headings (11
words per core section); budget for them (a core section has about 420-470 words of
real prose, so each step is two to four sentences). The Answer Key is a floor of 700
and a ceiling of 770. Exercises 230 (six starter-or-folder-less descriptions in prose,
as 1.9.9); quiz 130.

Rules learned from the Part 02 reviews and the Chapter 1.1-1.9 reviews, binding here:

- Every core section (1.10.2-1.10.8) gives steps 6, 7, 8 and 9 of the style guide their
  own `###` subsections (`### What if we change it?` included). Step 7 has broken code
  with the real tsc (or run-time) output, symptom, diagnosis and fix. A step that does
  not apply is stated in one sentence. Write them fully the first time.
- At most 25% of a section's lines are bullets or tables (further-reading lists exempt,
  decision 2026-12-02). Defined terms are bold at their definition. One table is
  allowed in 1.10.4 (the narrowing forms: check, what it narrows, example) and one in
  1.10.6 (`any`, `unknown`, `as`, `!`, `satisfies`: what each does to the checks, what
  happens at run time when it is wrong).
- Figures: none required. Two optional ASCII figures (fence tag `diagram`, at most 90
  characters wide, style guide section 10), if the writer judges they help:
  `Figure 1.10.1: Assignability is a one-way arrow between shapes` (1.10.3: boxes
  for `{ id; total }` and `{ id; total; note }`, arrow from the wider to the narrower)
  and `Figure 1.10.2: Control flow narrows a union branch by branch` (1.10.4: a
  `string | number | undefined` flowing through `typeof` branches). Logged by the
  writer.
- Prose lines are at most 90 characters (review 1.6, finding 5). No prose line may
  start with `1. ` or `1) ` while it continues a paragraph (check-book enforces this).
- Every syntax form, built-in API, CLI flag, compiler option, tsc message and jargon
  word gets an inline explanation (a clause or a code comment) at its first use in the
  chapter, unless an earlier section already explained it (then cross-reference the
  section). The list, with where each first appears, is in "Inline explanations"
  below; the writer of each section checks it before writing and glosses anything new
  it introduces that is not in the list (plain words included, also inside code
  comments: review 1.6, finding 3). Every compiler error shown is explained line by
  line the first time its code appears (what the first line says, what each indented
  line adds).
- Terms owned by later chapters are not used without an inline explanation and a
  forward reference: generics, type parameters, `Record`, `Readonly`, `Partial` and the
  other utility types, `keyof`, `typeof` in a type position, mapped, conditional and
  template literal types (Chapter 1.11); type predicates, assertion functions,
  `declare`, declaration files, tsconfig options, `exactOptionalPropertyTypes`,
  `noUncheckedIndexedAccess`, `erasableSyntaxOnly`, schemas and runtime validation
  (Chapter 1.12). Part 02 terms (reducer, action, props, state) appear only as
  cross-references to their sections.
- Exercises that ask the reader to fix or extend existing code name a starter file or
  folder under examples/1.10/exercises/ (review 1.1, item 10); see 1.10.11. Every
  starter type-checks and runs (the solutions' type tests are what turns red or
  green; see 1.10.11).
- Solution and lab test files never import modules that print demo output; quiz and
  Answer Key answers cite saved files only, never deleted probes (reviews 1.3 and 1.4).
- Interview answers are sized so ten callouts fit 1,000 words (1.10.12).
- Every pasted command output is reproducible from the finished tree at any later
  point and deterministic: grep patterns are specific to the file and line they show.
  Every run is on Node.js 26.14.0 and TypeScript 6.0.3.
- TypeScript facts are verified on the day against typescriptlang.org (the Handbook
  pages "Everyday Types", "Narrowing", "More on Functions", "Object Types", "Type
  Compatibility", "Type Inference", the TSConfig reference and the release notes
  4.9, 5.4, 5.5, 5.8 and 6.0) and nodejs.org/api/typescript.html, and stated with the
  page and its date; never from memory (review 1.4, findings 1 and 12). Facts below
  marked "checked 2026-12-09" were read on that day (the pages show "Last updated:
  Dec 07, 2026"); the writer re-reads the page for each fact it uses and drops a fact
  it cannot re-verify.
- Every tool or package named exists: `typescript` (installed), the compiler API names
  above (typings grep), `node:test` and `node:assert/strict` (installed with Node.js).
  No other package is named, except Zod (Chapter 1.12, forward reference only; the
  1.10.8 writer checks Zod's `.brand()` on zod.dev before naming it and drops it if the
  page does not load or does not say so).
- Behavior claims are backed by runs whose output shows them, or by typescriptlang.org
  in the writer's own words when they cannot be shown (say so). Shell commands follow
  GUIDE.md section 3; new shell notation (`grep -A n`) is glossed at first use.

### Promises: every "Chapter 1.10" citation, mapped (grep of book/, acme-orders/src,
examples/ and course/glossary.md on 2026-12-09, including references wrapped across
lines: 62 hits in 52 files, plus two wrapped hits in Section 2.3.4; none in GUIDE.md)

Every promise below is picked up with a back-reference (the section named does it, in
one sentence that cites the earlier section by number).

| Promise (file) | Picked up in | How |
| --- | --- | --- |
| 1.1.1 "TypeScript you will see" box: annotations read "as comments the compiler checks" | 1.10.1, 1.10.2 | 1.10.1 says the box was a simplification; 1.10.2 defines static type and annotation and says the compiler checks them while Node.js erases them |
| 1.2.3 line 78: Node.js removes the `this` parameter with the other annotations | 1.10.2 (erasure), 1.10.7 | erasure sentence cites Section 1.2.3; 1.10.7 repeats the `this` parameter as a function-type feature in one clause |
| 1.3.3 lines 56, 118, 156, 261; 1.3.9 line 174; 1.3.13 line 44 (`Object.create` and `JSON.parse` give `any`) | 1.10.6 | `any` defined; the reveal tool shows `Object.create(...)` and `JSON.parse(...)` as `any` and explains why an annotation such as `const order: Order = Object.create(proto)` is accepted (`any` is assignable to everything) |
| 1.3.8 line 460 (lifecycle as a discriminated union) | 1.10.5, 1.10.9 | defined in 1.10.5; built in the lab |
| 1.4.2 lines 13, 51 (static type vs run-time kind; `typeof` narrows) | 1.10.2, 1.10.4 | 1.10.2 defines static type against Section 1.4.2's run-time type; 1.10.4 shows `typeof` narrowing |
| 1.4.3 line 235 (`[]` is `never[]`) | 1.10.5 | `never` defined; the writer probes `reveal([])` and states the result (if the output is `never[]`, the sentence says so; otherwise the 1.4.3 claim goes to the Part 01 review list) |
| 1.4.4 line 74, 1.4.4 `JSON.parse` unchecked | 1.10.6 | `any` |
| 1.4.5 line 311, 1.4.8 line 173 (a computed string needs a type assertion) | 1.10.6 | `as` defined; the cost shown (a lie the compiler cannot check); the string pattern type stays Chapter 1.11's |
| 1.4.8 line 671 (a brand for currency codes) | 1.10.8, 1.10.11 | what-if names `CurrencyCode`; Independent exercise 1 builds it |
| 1.5.3 line 15 (`[string, number]`) | 1.10.3 | tuple defined; `Map` entries typed as a tuple |
| 1.5.8 line 178 and examples/1.5/clinic-inspect.mts (a `typeof`/`!== null` check stored in a constant, then `in`) | 1.10.4 | what-if: control-flow analysis follows a condition stored in a `const` ("aliased condition"; writer probes and checks the release notes 4.4 page; version note if exact) |
| 1.6.5 lines 49, 178 (`allSettled` result `status` check); examples/1.6/combinators.mts line 14 | 1.10.5 | `PromiseSettledResult` is a discriminated union on `status` (the writer reads lib.es2020.promise.d.ts typings); one run-time output |
| examples/1.6/race-timeout.mts line 3 (`Promise<never>`) | 1.10.5 | `never` as "no values": a promise that can only reject |
| 1.7.4 lines 12, 20; 1.7.13 line 149; examples/1.7/result-basics.mts, cheat-sheet.mts; 1.9.6 line 190, examples/1.9/throw-vs-return.mts (the `|` of a Result) | 1.10.4, 1.10.5 | union read in 1.10.4; the `ok` discriminant (boolean literal types) in 1.10.5; glossary row "Result type" reference changed to Section 1.10.5 |
| 1.7.14 line 93; 1.8.4 line 56; examples/1.7/exercises/ex-swallowed-error.mts, solutions/ex-swallowed-error.mts, examples/1.8/dynamic-missing.mts (`any`) | 1.10.6 | `any` vs `unknown` |
| 1.9.2 line 35, 1.9.3 line 235, 1.9.7 line 73, 1.9.13 line 143; acme-orders/src/lib/lru-cache.mts line 54; examples/1.9/gc-helper.mts and four more 1.9 files ("inside the if TypeScript knows") | 1.10.4 | narrowing by `typeof` and by early `return`/`throw` (control-flow analysis); one example is the `gc` check of Section 1.9.2 (`typeof gc !== "function"` then use) |
| Part 02: 2.1.1 line 53 ("TypeScript basics from Chapter 1.10") | the whole chapter | 1.10.1 lists what Part 02 relies on |
| Part 02: 2.1.4 line 19 (object types for props) | 1.10.3 | object types, optional and `readonly` properties |
| Part 02: 2.3.1 line 53, 2.3.4 lines 196-276 (action union, `never` check, TS2322 'not assignable to type never'), 2.3.5 line 113 (a status union cannot express impossible states), 2.8.3 line 115 (union on `status`) | 1.10.5 | discriminated union and exhaustiveness; the reducer's `never` check is cited by section; impossible states shown with a record of booleans against a union |
| Part 02: 2.5.1 line 47 (structural typing) | 1.10.3 | structural typing |
| Part 02 uses of `satisfies` (2.2.4, 2.2.6, 2.3.6, 2.7.8, 2.8.3, 2.8.7, 2.11.6) and `as unknown as` (2.1.2, 2.8.4) without a Part 01 definition | 1.10.6 | defined; the Part 01 review adds "(Section 1.10.6)" at each first use (listed in the decisions entry) |
| glossary: `Object.create` row and Result type row | 1.10.6, 1.10.5 | the writers change "Chapter 1.10" to the section number |

Not changed now: book text in earlier sections and in Part 02, acme-orders/src
comments, examples comments. The Part 01 review turns "Chapter 1.10" citations into
section references (part-01.md section 1) and logs the list above in
course/decisions.md. No glossary row defining a 1.10 term exists in Part 02 (checked
2026-12-09: only the row "action (reducer sense)" uses the words "discriminated
union"; there is no row for type guard, narrowing, `never` or structural typing), so
no row moves; Section 2.4.7's prose definition of "type guard" and Section 2.3.4's
two-sentence explanation of the `never` check keep their text and meaning (the Part
plan's contested ownership: 1.10 owns narrowing by built-in checks and names type
guards with a forward reference; 1.12 owns type predicates and assertion functions).
The glossary row "`unknown` in catch" (1.7.3) stays; the new `unknown` row says "the
catch variable of Section 1.7.3 is this type".

### Inline explanations (first use in the chapter)

| Item | First use | Explanation (gist) |
| --- | --- | --- |
| static type; run-time type | 1.10.2 | a static type is what the compiler can prove about a value before the program runs; the run-time kind is what `typeof` reports (Section 1.4.2); they usually agree, and a mismatch is a bug in the type |
| `tsc`; type-check; `--noEmit` | 1.10.2 | the TypeScript compiler (first run in Section 1.1.3); type-checking reads the code and reports errors without running it; `npm run typecheck` runs it for acme-orders |
| `file(line,col): error TSnnnn: message` | 1.10.2 | the shape of one compiler message; the number is the error's code (the same number always means the same kind of problem); indented lines below it explain why |
| `grep -A n` | 1.10.2 | prints each match and the n lines after it (here the message's explanation lines) |
| type annotation | 1.10.2 | owned; `: Type` after a name, parameter or before a function body; erased at run time |
| type inference | 1.10.2 | owned; the compiler works out a type from the code when you wrote none |
| type erasure | 1.10.2 | plain words: Node.js replaces type syntax with whitespace before running (nodejs.org/api/typescript.html); types have no run-time effect, so no check happens in a running program |
| widening | 1.10.2 | owned; a mutable place (`let`, a non-`readonly` property) gets the general type (`string`), not the literal type (`"draft"`), because it may later hold another value |
| literal type; `const` vs `let` inference | 1.10.2 | owned; a type with one value (`"draft"`, `42`, `true`); `const` of a primitive keeps it |
| `as const` | 1.10.2 | owned; after an expression: freezes the inferred type (literal types, `readonly` properties and tuples) at compile time only; erased (Section 1.3.6's "compile time only") |
| contextual typing | 1.10.2 | plain words: a function written where a function type is expected gets its parameter types from there (`orders.map((o) => o.id)`) |
| `reveal` | 1.10.2 | the book's tool (section 1 "Toolchain rules") that prints the type the compiler holds at a point |
| implicit `any`; `noImplicitAny` | 1.10.2 | a name the compiler cannot type becomes `any`; `strict` turns this into error TS7006/TS7005 (TypeScript docs, "noImplicitAny") |
| `strict`; strict family | 1.10.2 | one setting turning on a group of checks (`noImplicitAny`, `strictNullChecks`, `strictFunctionTypes`, `useUnknownInCatchVariables`, ...); acme-orders sets it explicitly; TypeScript 6.0 made it the default (version note); the options are Chapter 1.12's |
| `strictNullChecks` | 1.10.2 | `null` and `undefined` are types of their own; `string` does not include them; without it they are accepted anywhere |
| assignable (to) | 1.10.3 | owned (inline, with structural typing); a value of type S may be used where T is expected when S has everything T asks for |
| excess property check | 1.10.3 | owned; an object literal written directly where a type is expected may not have properties the type lacks |
| weak type | 1.10.3 | plain words: an object type whose properties are all optional; assigning a value that shares none of them is error TS2559 |
| `interface`; `type` alias; `extends` for interfaces; `&` | 1.10.3 | owned; `interface X { ... }` names an object shape and can extend others and be reopened by a later declaration of the same name ("merging", used in Chapter 1.12); `type X = ...` names any type; `interface` for shapes that classes `implement` or that others extend, `type` for unions and everything else (opinion with reason) |
| optional property `?`; `readonly` property | 1.10.3 | owned; `note?: string` may be missing, so reading gives `string | undefined`; `readonly` forbids assignment through that name, shallowly, compile time only (Section 1.3.6) |
| index signature `{ [key: string]: number }` | 1.10.3 | plain words: any string key reads a number; mentioned once as what `Record<string, number>` is |
| tuple; labeled tuple element | 1.10.3 | owned; an array type with a fixed length and a type per position: `[sku: string, quantity: number]`; `readonly` tuple from `as const` |
| union type `A | B`; leading `|` | 1.10.4 | owned; a value of either type; only what both have may be used until narrowed (Section 1.7.4's `|` was read as "either") |
| intersection type `A & B` | 1.10.4 | owned; a value that is both; of object types: all properties of both; of conflicting property types: that property becomes `never` |
| narrowing; control-flow analysis | 1.10.4 | owned; the compiler follows `if`, `switch`, `&&`, `?:`, early `return`/`throw` and assignment and gives a name a narrower type in the code that follows each check |
| truthiness check; equality check; `typeof`, `instanceof`, `in`, `Array.isArray` checks | 1.10.4 | the JavaScript checks of Sections 1.4.2, 1.3.3 and 1.4.3 and what each narrows (table); `Array.isArray(x)` narrows `unknown` to `any[]`, with `any` elements (reveal output shown) |
| type guard (named only) | 1.10.4 | a check the compiler understands as narrowing; the ones above are built in; writing your own (`value is T`) is Chapter 1.12 |
| discriminant; discriminated union (tagged union) | 1.10.5 | owned; a union of object types that share a property whose type is a different literal in each member (`status`, `type`, `ok`); checking it narrows to one member |
| `never`; exhaustiveness check; `assertNever` | 1.10.5 | owned; the type with no values; what is left of a union after every member is handled; assigning it to a `never` variable (or passing it to a `never` parameter) fails to compile if a member was missed; a function returning `never` never returns (it throws) |
| `switch` with `default` | 1.10.5 | JavaScript's `switch` (used in Section 1.1.9); `default` handles every value no `case` named |
| `PromiseSettledResult<T>` | 1.10.5 | the built-in type of one `Promise.allSettled` result (Section 1.6.5): a discriminated union on `status` (reading a built-in generic, allowed by the Part plan) |
| `any` | 1.10.6 | owned; switches checking off for that value and spreads: anything read from it is `any`; implicit `any` is `noImplicitAny`'s error |
| `unknown` | 1.10.6 | owned (general case; `unknown` in catch is Section 1.7.3's); a value of any kind that may be used only after narrowing |
| type assertion `value as T` | 1.10.6 | owned; tells the compiler to treat a value as `T`; no check, no conversion, erased; allowed only when the two types overlap (TS2352 otherwise); `as unknown as T` is the escape hatch past that error (named; Part 02 uses it) |
| non-null assertion `x!` | 1.10.6 | owned; asserts `x` is not `null` or `undefined`; erased; a wrong one fails at run time with a `TypeError` |
| `satisfies` | 1.10.6 | owned; `expression satisfies T` checks the expression against `T` and keeps the expression's own, narrower type (TypeScript 4.9) |
| function type; call signature compatibility; parameter bivariance (not used) | 1.10.7 | owned (function types); a function type is assignable when it accepts everything callers may pass and returns what callers expect (`strictFunctionTypes`); variance as a word is Chapter 1.11's |
| `void` return type | 1.10.7 | a callback typed to return `void` may be given a function that returns a value; the result is ignored (probe: `forEach`) |
| optional, default and rest parameters | 1.10.7 | `(a: number, b?: number)`, `(a: number, b = 1)`, `(...parts: string[])` (rest gathers the remaining arguments into an array; Section 1.2.2) |
| overload; overload signature; implementation signature | 1.10.7 | owned; several declarations of one function's call shapes, then one implementation that must accept them all and is not visible to callers; TS2769 when none matches |
| branded type (nominal typing by intersection); brand | 1.10.8 | owned; `string & { readonly __brand: "OrderId" }`: a string that only a constructor function may create; the `__brand` property does not exist at run time |
| `// @ts-expect-error`; type test | 1.10.8 | owned; a comment that suppresses the error on the next line and itself errors (TS2578) if there is none; a type test asserts that something does not compile |
| `// @ts-ignore` | 1.10.8 | named only: suppresses any error, even none; prefer `@ts-expect-error` |
| nominal vs structural typing | 1.10.3 (structural), 1.10.8 (nominal) | nominal: types are compatible only if declared the same; classes with `#private` or `private` members behave this way (Section 1.3.4; TS2741 probe) |
| `Record<K, V>` (read only) | 1.10.6 | see Toolchain rules |
| `ReadonlyArray<T>`/`readonly T[]` | 1.10.3 | back to the one-line gloss of Section 1.1.1 |
| declaration merging; `declare module` | 1.10.3 | named only (interfaces merge); Chapter 1.12 |
| enum | 1.10.2 | named once: not used in this book (erased-syntax rule, Section 1.12; `as const` objects and unions do the job) |
| `Object.keys` returns `string[]` | 1.10.10 | clinic: a type may have more properties than it names (structural typing), so the compiler cannot give the keys a narrower type |
| TS error codes TS2322, TS2345, TS2339, TS2353, TS2352, TS2741, TS2769, TS1360, TS2578, TS7006, TS18046, TS18047, TS18048 | where first shown | each explained line by line at first use (messages probed 2026-12-09, section 6) |

### 1.10.1 Why this matters, objectives and prerequisites

- File holds `# Chapter 1.10 — TypeScript Foundations: Structural Typing, Inference &
  Narrowing`, the `::: version` box (section 5), then `## 1.10.1 Why this matters,
  objectives and prerequisites`.
- Scenario (realistic, no real company named; no code; no numbers that pretend to be
  measured): Acme Orders' import ships on a Friday. A refactor swapped two arguments
  of `reserveStock(tenantId, orderId, ...)`; both are strings, so the compiler said
  nothing and the reservation went to a tenant named `A-1043`. The same week a state
  field added "shipped" to an order's status and three `switch` statements silently
  fell into `default`, so the dashboard showed shipped orders as "unknown". A third
  failure: a supplier's JSON had `quantity` as text, a cast (`as Row`) had made the
  compiler believe the field was a number, and the total became text concatenation.
  The compiler could have caught the first two and the third needs a check at the
  boundary (Chapter 1.12). Motivates structural typing and brands (1.10.3, 1.10.8),
  discriminated unions and `never` (1.10.5), `unknown` against `as` (1.10.6), and the
  lab (1.10.9).
- Says honestly what the chapter is not: TypeScript checks the program before it runs
  and nothing at run time (Section 1.10.2), the tooling Chapter 1.12 covers, and the
  type-level programming of Chapter 1.11.
- Corrects the 1.1.1 box: "read annotations as comments the compiler checks" was a
  simplification; here annotations become the subject.
- Objectives (7, one line each, bare section numbers): read an inferred type and know
  when to write an annotation (1.10.2); predict assignability from shapes, not names
  (1.10.3); model "either/or" with unions and narrow them with the JavaScript checks
  you already know (1.10.4); model a state machine as a discriminated union with an
  exhaustive `never` check (1.10.5); choose between `unknown`, `as`, `!` and
  `satisfies` and say what each does to the checks (1.10.6); type callbacks and
  overloads (1.10.7); make `OrderId` and `TenantId` incompatible with a brand and test
  it with `@ts-expect-error` (1.10.8); the lab applies it to Acme Orders (1.10.9).
- Prerequisites: Chapter 1.1 (the TypeScript box, Section 1.1.1; `node:test`, Section
  1.1.7), Chapter 1.3 (classes and `#private`, Section 1.3.4), Chapter 1.4 (`typeof`,
  Section 1.4.2; coercion), Chapter 1.5 (`Map`, Section 1.5.3), Chapter 1.6 (promises,
  Section 1.6.5), Chapter 1.7 (Result type, Section 1.7.4; `unknown` in catch, Section
  1.7.3), the repository set up (GUIDE.md) and TypeScript 6.0.3 (installed).
- Terms defined: none. Examples: none.

### 1.10.2 Static types, annotations and inference

- Motivation: the 1.1.1 box said "read annotations as comments"; the Friday failures
  show what a type does that a comment does not. Also a quick answer to "why not
  write JavaScript": the compiler reads the whole program in seconds.
- Intuition: a customs form filled in before travel: the checker at the departure gate
  (tsc) reads the form against the rules; on the plane (run time) nobody reads it
  again, and Node.js tears the form off (replaces the syntax with whitespace).
- Definitions and internals:
  - **static type** against Section 1.4.2's run-time type; `tsc` and "type-check"
    explained; message anatomy (first use of a compiler message: `TS2322` from
    examples/1.10/broken/let-literal.mts: `let status = "draft"; status = 5` gives
    "Type 'number' is not assignable to type 'string'.", probe).
  - **type erasure**: examples/1.10/broken/erased-types.mts has a wrong annotation
    (`const total: number = "12"`), runs under `node` and prints `12`, and fails
    under tsc (TS2322 'Type 'string' is not assignable to type 'number'.'): the same
    file, two verdicts. Cites nodejs.org/api/typescript.html ("replace TypeScript
    syntax with whitespace") and Section 1.2.3.
  - **type annotation** and **type inference**; where annotations are required
    (parameters: otherwise TS7006 'Parameter 'items' implicitly has an 'any' type.',
    probe) and where they are noise (a `const` initialized with a literal). Rule of
    thumb (opinion with reason): annotate function parameters and exported return
    types (they are the contract and the error messages point at them), let locals be
    inferred.
  - **literal type**, `const` against `let`, **widening**, and **`as const`**
    (examples/1.10/inference.mts, shown with the reveal tool: `"draft"` for a `const`,
    `string` for a `let`, `string[]` for `["a", "b"]`, `readonly ["a", "b"]` with `as
    const`, `{ status: string; n: number; }` for an object literal; probe).
    **contextual typing** in one clause. Return types inferred.
- Smallest example: examples/1.10/inference.mts (reveal output above; the file also
  runs and prints the run-time values so the reader sees both views).
- Realistic: examples/1.10/widening-status.mts: a `Status` literal union and a
  function `setStatus(status: Status)`; an object built as `{ status: "draft" }` has
  `status: string`, so passing `draft.status` fails (broken/widening-object.mts, TS2345
  'Argument of type 'string' is not assignable to parameter of type 'Status'.',
  probe); fixed three ways in widening-fixed.mts, each with its reveal line: annotate
  the variable (`const draft: { status: Status } = ...`), `as const`, or build the
  value where the type is expected.
- What-ifs: `let` to `const` (reveal); `as const` on an array gives a `readonly`
  tuple that a function taking `string[]` refuses (probe in 1.10.10's clinic; here one
  sentence); an empty array `const found = []` is `any[]` that "evolves" and under
  `noImplicitAny` an error where its type cannot be determined (broken/empty-array.mts:
  TS7034 and TS7005, probe: "Variable 'f' implicitly has type 'any[]' in some
  locations where its type cannot be determined."; writer captures both lines); an
  unneeded annotation `const n: number = 5` widens the literal (reveal `number`).
- Mistake (step 7): "TypeScript will catch this at run time" - the erased-types
  file; plus the widened object property (above) with symptom, diagnosis and fix.
- Trade-offs: annotate boundaries, infer inside; over-annotation hides literal types
  and creates drift; under-annotation makes errors surface far from the cause; no
  enums (named, 1.12); `any` as the loss of all of it (1.10.6).
- Performance/security/testing: type-checking costs build time, not run time; types
  are no security boundary (data from outside is not checked; Chapter 1.12); testing:
  `npm run typecheck` is the test of the types; a type test (1.10.8) is a test of what
  must not compile.
- Version note: TypeScript 6.0 made `strict` default to true (release notes 6.0,
  "Simple Default Changes", checked 2026-12-09); acme-orders sets it explicitly, so
  nothing changes for the lab. TypeScript 7.0.2 is npm's `latest` and does not expose
  the compiler API the reveal tool uses (versions.md "TypeScript 6.0 vs 7.x"); this
  book stays on 6.0.3.
- Terms defined: static type; type annotation; type inference; widening; literal
  type; `as const` (Part plan row: "`any` vs `unknown`; type assertion; non-null
  assertion; `satisfies`; `as const`" is split by section).
- Examples: tools/reveal.mts, inference.mts, widening-status.mts, widening-fixed.mts,
  broken/let-literal.mts, broken/erased-types.mts (+ erased-demo run), broken/
  implicit-any.mts, broken/widening-object.mts, broken/empty-array.mts.

### 1.10.3 Structural typing, object types and tuples

- Motivation: Part 02's props and every lab type; why `Order` needs no `implements`
  and why a plain object can stand in for an `Order` snapshot in tests; the question
  readers have: "why did this compile?" and "why did this not?".
- Intuition: a plug and a socket: what matters is the shape of the pins, not the
  maker's name; an extra pin on the plug does not stop it fitting, but a directly
  written spec (an object literal) is checked for extras as a typo guard.
- Definitions and internals:
  - **structural typing**: a type's compatibility depends on its members, not on its
    name; **assignable** (S to T: S has every property T requires with compatible
    types); compared with nominal typing (Java classes: by name) and with Section
    1.3.4's classes that have `#private` fields: assignable only from instances
    (probe: broken/nominal-class.mts, TS2741 "Property '#secret' is missing in type
    '{ get: () => number; }' but required in type 'Box'."; the real example uses
    `Order`'s shape with a `#status`-like field).
  - **object type**, **`interface` against `type` alias** (differences: merging,
    `extends` against `&`, aliases can name unions; opinion), **optional** and
    **`readonly`** properties (probes: TS2540 "Cannot assign to 'id' because it is a
    read-only property."; `readonly string[]` to `string[]` gives TS4104; `readonly`
    is shallow, erased and not `Object.freeze`, Section 1.3.6).
  - **excess property check**: only for fresh object literals (probe: TS2353 "Object
    literal may only specify known properties, and 'note' does not exist in type
    'Order'."); the same value through a variable passes (examples/1.10/structural.mts
    run: prints both); **weak type** check TS2559 ("Type '{ colour: string; }' has no
    properties in common with type 'Opts'.", probe; only when every property is
    optional).
  - **tuple**: fixed length, a type per position, optional and labeled elements;
    `Map` entries as `[string, number]` (back to Section 1.5.3); `as const` tuples are
    `readonly`; TS2322 "Type '[string, number, number]' is not assignable to type
    '[string, number]'." with "Source has 3 element(s) but target allows only 2."
    (probe). Index signatures named once with `Record<string, number>` read only.
- Smallest example: examples/1.10/structural.mts: `Money` and `Price` with the same
  shape assignable both ways; an object with an extra property passes through a
  variable (prints its keys), fails as a literal (broken/excess-property.mts).
- Realistic: examples/1.10/order-shapes.mts: `OrderRow` (`readonly id`, `note?`,
  `lines: readonly Line[]`), a test fixture built as a smaller object type, a function
  taking `Pick`-free narrower parameter types (`{ id: string }` - a parameter that
  asks for less accepts more), a tuple return `[total, count]` and its destructuring.
- What-ifs: add a required property to the target (error appears at each use);
  `interface` against `type` for the same shape (assignable both ways, reveal
  identical); a class instance against its structural twin object (works without
  `#private`, fails with it); `readonly` removed from a copied property (allowed:
  `readonly` does not make a type incompatible, probe; writer checks and states, with
  the handbook's Type Compatibility page).
- Mistake (step 7): "my test double has extra fields and TypeScript did not complain,
  then my literal did": excess property check surprise; and the misread of `readonly
  string[]` (TS4104 broken/readonly-array.mts). Diagnosis by the rule "fresh literal
  or not"; fix: build the value first or type the parameter wider.
- Trade-offs: structural typing makes refactors and tests easy and mixes up values
  that share a shape (ids: 1.10.8); `interface` or `type`: use `interface` for object
  shapes other code extends or classes implement and `type` for unions, tuples and
  aliases (my rule, reason: the two differ in only these ways); tuples against small
  objects: use a tuple for two related values returned together, an object once there
  are three or names matter.
- Performance/security/testing: assignability is checked at compile time only; extra
  properties exist at run time (a JSON body with `isAdmin: true` is still an
  `OrderRow` to the checker; Chapter 1.12); tests may pass narrower fixtures.
- Terms defined: structural typing; excess property check; object type; `interface`
  vs `type` alias; optional and `readonly` properties; tuple (assignable inline).
- Examples: structural.mts, order-shapes.mts, broken/excess-property.mts,
  broken/weak-type.mts, broken/nominal-class.mts, broken/readonly-property.mts,
  broken/readonly-array.mts, broken/tuple-length.mts.

### 1.10.4 Unions, intersections and narrowing

- Motivation: statuses, `T | undefined`, a value that may be a string or a number
  (query parameters); every `if` the reader wrote to guard a `.length` is already
  half of a type system; Sections 1.9.x's "inside the `if`, TypeScript knows".
- Intuition: a train junction: a value arrives on a track labeled with several
  possible types; each check is a switch that sends it down a track where fewer
  types remain.
- Definitions and internals:
  - **union type**: members; only shared members usable (probe: TS2339 "Property
    'toUpperCase' does not exist on type 'string | number'." with the second line
    "Property 'toUpperCase' does not exist on type 'number'."; `grep -A 1`).
  - **narrowing** and **control-flow analysis**: table of the built-in checks (one
    table): `typeof x === "string"` (also `"number"`, `"function"`; and `"object"`
    leaves `null`), `x === undefined`/`!== null`, truthiness (`if (x)`; removes
    `undefined`, `null`, but for `number | undefined` also `0`), `x instanceof Date`,
    `"id" in x` (narrows to members that may have `id`; for `object` it adds
    `Record<"id", unknown>`: reveal output), `Array.isArray(x)` (gives `any[]` for
    `unknown`: reveal output), `===` between two names, assignment; plus early
    `return`/`throw`, `switch`, `&&`, `||`, `??`, `?.`, `?:`. Reveal output for each
    (examples/1.10/narrowing.mts, probe above).
  - **intersection type** `A & B`: object types combine; conflicting literal
    property types give `never` for that property (broken/intersection-conflict.mts:
    TS2322 "Type 'string' is not assignable to type 'never'." for `{ kind: "a" } &
    { kind: "b" }`, probe: reports at the property); `string & number` is `never`;
    primitive & object is how brands work (1.10.8); the lab-style use: `OrderRow &
    Audited`.
  - **type guard** named only (Chapter 1.12).
- Smallest example: narrowing.mts with a function `describe(x: string | number |
  undefined)`: reveal lines inside each branch (`string`, `number | undefined`,
  `string | number`).
- Realistic: examples/1.10/query-params.mts: parse `string | string[] | undefined`
  query values with `Array.isArray` and `typeof`, run with real output; the `gc`
  check of Section 1.9.2 re-read as narrowing (`typeof gc !== "function"` then use).
- What-ifs: a condition stored in a `const` still narrows (the 1.5.8 case; TypeScript
  4.4 "control flow analysis of aliased conditions"; writer probes and checks release
  notes 4.4); narrowing inside a callback: a `const` or a parameter keeps it, a `let`
  that is reassigned later loses it (broken/narrowing-closure.mts: TS18048 "'name' is
  possibly 'undefined'.", probe) while a `let` never reassigned keeps it (probe: no
  error) - version note TypeScript 5.4 "Preserved Narrowing in Closures Following Last
  Assignments" (checked 2026-12-09; the writer re-probes the exact rule and states it
  as observed on 6.0.3); a function call between check and use does not reset a
  property's narrowing (the compiler assumes the call does not change it: trade-off,
  one sentence).
- Mistake (step 7): `typeof value === "object"` and then `value.id` (broken/
  typeof-object-null.mts, TS18047 "'value' is possibly 'null'.", probe pattern; the
  writer captures the real text), because `typeof null` is `"object"` (Section 1.4.2);
  fix: `value !== null` first.
- Trade-offs: unions over optional-property bags; narrow at the edge and pass narrow
  values; `in` against a discriminant (1.10.5); `unknown` + narrowing against `as`
  (1.10.6); built-in checks against your own guard functions (Chapter 1.12).
- Performance/security/testing: narrowing is compile-time; the run-time check is the
  JavaScript check you wrote, so make it the right one (`typeof null`, `NaN` is a
  number, `[] instanceof Object`); test each branch.
- Terms defined: union type; intersection type; narrowing; control-flow analysis.
- Examples: narrowing.mts, query-params.mts, narrowing-aliased.mts, broken/
  union-member.mts, broken/intersection-conflict.mts, broken/narrowing-closure.mts,
  broken/typeof-object-null.mts.

### 1.10.5 Discriminated unions and exhaustiveness checks

- Motivation: the Friday status failure; Part 02's reducer actions; Result (Section
  1.7.4); impossible states (a record `{ loading: boolean; error?: string; data?: ...
  }` can say loading with an error); the lifecycle of the lab.
- Intuition: a set of labeled forms: the label in the corner (`status`) says which
  other fields the form has; a clerk (the compiler) refuses to read a field before
  looking at the label, and refuses to close the counter while a form type has no
  handler.
- Definitions and internals:
  - **discriminated union** and **discriminant** (a property with a different
    literal type in each member: strings, numbers, `true`/`false`, `null`,
    `undefined`); narrowing by `===`, `switch`, destructured checks; `ok: true |
    false` (Section 1.7.4) and `PromiseSettledResult` `status` (Section 1.6.5, run
    output). If the discriminant is typed `string` narrowing fails (what-if, reveal).
  - **`never`**: the type with no values; where it arises (narrowing removes every
    member; a function that always throws returns `never`; `[]` in an expression
    context, Section 1.4.3, writer probes; `Promise<never>`, examples/1.6/race-
    timeout.mts; `string & number`), and its assignability rules (assignable to
    everything, nothing assignable to it except itself; TypeScript docs "The never
    type"/"Exhaustiveness checking", checked 2026-12-09).
  - **exhaustiveness check**: `default: return assertNever(x)` with `function
    assertNever(value: never): never { throw new Error(...) }`; real error after
    adding a member (broken/exhaustive-missing-case.mts: TS2345 "Argument of type
    '{ status: "shipped"; ... }' is not assignable to parameter of type 'never'." with
    `assertNever`, or TS2322 "Type '{ kind: "c"; }' is not assignable to type 'never'."
    with a `const _x: never = x` variable, as in Section 2.3.4; probe: the latter
    verified 2026-12-09, the writer captures both); a second method: with no
    `default` and a declared return type the compiler reports TS2366 "Function lacks
    ending return statement and return type does not include 'undefined'." (writer
    probes; the book recommends the explicit `never` check because it also fails when
    a function has no return type, and why: opinion with reason).
- Smallest example: examples/1.10/discriminated.mts: `Shape` circle/square/rectangle
  (or a three-member `Payment`: card, transfer, invoice) with `area`-style function;
  reveal in each `case`.
- Realistic: examples/1.10/order-lifecycle.mts: the lab's union in its final form
  (draft, placed, shipped, cancelled) and `transition(state, event)` returning a
  Result-shaped value; run with a short script of events and real output; the lab
  (1.10.9) builds the same inside acme-orders. Also examples/1.10/impossible-states.mts:
  the boolean record against the union (the record admits four states of which two are
  nonsense; reveal and a run).
- What-ifs: add `"shipped"` to the union and watch the real error appear in each
  `switch`; give `status` the type `string` (narrowing stops); two discriminants
  (`kind` then `status`); a `default` that returns a string (hides the error: the
  mistake); `if (res.ok)` against `switch`.
- Mistake (step 7): `default: return "unknown"` hides the new state: the dashboard
  prints "unknown" for shipped orders (examples/1.10/clinic-default-hides.mts run
  output) - fix: `assertNever`; with the real compile error on the next change.
- Trade-offs: discriminated unions against class hierarchies (Section 1.3.4: a union
  is data, serializable, exhaustive; a class carries behavior); against optional
  fields (impossible states); a lookup object `Record<Status, string>` for labels
  (1.10.6 `satisfies`); when `default` is right (a union you do not own, such as
  external statuses: handle unknowns at the boundary).
- Performance/security/testing: no run-time cost (a string comparison); a run-time
  value outside the union (from JSON) gets through the compiler and hits `default`:
  that is why `assertNever` throws; validate at the boundary (Chapter 1.12); test the
  `default` branch by a cast in the one test that needs it (named only).
- Terms defined: discriminated union; `never`; exhaustiveness check.
- Examples: discriminated.mts, order-lifecycle.mts, impossible-states.mts,
  settled-status.mts (the `allSettled` narrowing), clinic-default-hides.mts,
  broken/exhaustive-missing-case.mts, broken/exhaustive-never-var.mts, broken/
  missing-return.mts.

### 1.10.6 any, unknown, assertions and satisfies

- Motivation: `JSON.parse`, `Object.create`, a caught error, a supplier's row; the
  ways code leaves the type system and the ways it asks for a more specific type;
  the third Friday failure (`as Row`); `satisfies` already in Part 02 snippets.
- Intuition: `any` is a door left unlocked and unmonitored; `unknown` is a sealed
  parcel you must open and inspect before use; `as` is writing "contents: books" on
  the parcel without opening it; `!` is a sticker "not empty"; `satisfies` is a
  checklist stapled to a form that does not change the form.
- Definitions and internals (one table of the five: effect on checking, what happens
  at run time if you are wrong):
  - **`any`**: assignable to and from everything, so checking stops and spreads (reveal
    of `JSON.parse(...)`, `Object.create(...)`, a property read from an `any`);
    implicit against explicit (Section 1.10.2's TS7006); where `any` still comes from
    (library signatures; `JSON.parse`).
  - **`unknown`**: the safe version; nothing can be done with it until narrowed
    (probe: TS18046 "'u' is of type 'unknown'."); `catch (e)` is `unknown` (Section
    1.7.3); the narrowing checks of 1.10.4 open it.
  - **type assertion `as`**: no check, no conversion, erased; allowed only between
    overlapping types (broken/assert-wrong.mts: TS2352 "Conversion of type 'string' to
    type 'number' may be a mistake because neither type sufficiently overlaps with the
    other. If this was intentional, convert the expression to 'unknown' first.",
    probe); `as unknown as T` is the double assertion (named; cites Section 2.1.2's
    `$$typeof` read); legitimate uses (a DOM lookup you know, a brand constructor
    1.10.8, the formatting case of Section 1.4.8) against the illegitimate (the
    `JSON.parse(text) as Order` of the clinic).
  - **non-null assertion `!`**: removes `null`/`undefined` in the compiler's view
    only (run-time `TypeError` when wrong; real output with `String(error)`).
  - **`satisfies`** (TypeScript 4.9, release notes checked 2026-12-09): validates
    against a type and keeps the narrow inferred type; examples/1.10/satisfies.mts:
    the same label table three ways with reveal lines - annotation (`Record<Status,
    string>`: loses which keys exist), `as` (hides a missing key), `satisfies` (checks
    and keeps `{ draft: string; placed: string; }`); error when a key is missing:
    broken/satisfies-missing-key.mts TS1360 "Type '{ draft: string; placed: string; }'
    does not satisfy the expected type 'Record<Status, string>'." with the line
    "Property 'cancelled' is missing in type '{ draft: string; placed: string; }' but
    required in type 'Record<Status, string>'." (probe); `as const satisfies` for a
    literal table (Part 02 style, cites Section 2.2.4).
  - `as const` was defined in 1.10.2; here it combines with `satisfies`.
- Smallest example: examples/1.10/any-unknown.mts: the same function written with
  `any` (compiles, crashes on bad input, run output) and with `unknown` (narrows,
  returns a message).
- Realistic: examples/1.10/supplier-row.mts: a supplier row arrives as `unknown`
  (`JSON.parse`), checked with `typeof` and `in` into a typed row (hand-written
  checks, no type predicate function: the helper returns a Result-shaped object, so
  1.12's guard functions are not used) - and a note that Chapter 1.12 replaces the
  hand checks with a schema.
- What-ifs: `as unknown as number` makes the earlier TS2352 go away and the program
  wrong (run output); `!` on a `Map.get` result (the clinic's real `TypeError`); an
  `any` parameter silently accepting anything; `Object.create(proto)` typed with an
  annotation (accepted because `any` is assignable; Section 1.3.3's promise).
- Mistake (step 7): the `!` on `Map.get`: `orders.get(id)!.total` throws `TypeError:
  Cannot read properties of undefined (reading 'total')` (examples/1.10/non-null-
  crash.mts, `String(error)` capture); diagnosis: the assertion silences the compiler,
  not the missing key; fix: narrow (`if (order === undefined) return ...`) or throw a
  named error.
- Trade-offs: prefer `unknown` + narrowing; `as` only where you know more than the
  compiler and can say why (a comment); `!` rarely, and never where a clear error
  message would help; `satisfies` when you want both checking and precision; `any`
  where the cost of typing is higher than the risk, and say so (rare, local).
- Performance/security/testing: no run-time cost and no run-time protection (an
  assertion on untrusted data is a vulnerability: the compiler "knows" a property is
  there); testing: type tests with `@ts-expect-error` (1.10.8); lint rules that ban
  `any` and `!` exist (named: typescript-eslint, Chapter 10.8; pinned 8.73.0 in
  versions.md; not installed here).
- Terms defined: `any`; `unknown`; type assertion (`as`); non-null assertion (`!`);
  `satisfies`.
- Examples: any-unknown.mts, assertions.mts, satisfies.mts, supplier-row.mts,
  non-null-crash.mts, broken/assert-wrong.mts, broken/unknown-use.mts, broken/
  satisfies-missing-key.mts.

### 1.10.7 Function types and overloads

- Motivation: higher-order functions of Chapter 1.2 and callbacks of Chapter 1.6 were
  typed with one-line explanations; here the rules: why a callback may ignore
  arguments or return a value; why a handler for a narrower input is refused; the
  `find` that returns one order for an id and a list for several ids.
- Intuition: a job description: a function type is a promise about what the
  function accepts and returns; a function that accepts more than asked and returns
  at least what is promised can replace one that accepts less (a generalist can do a
  specialist's counter job, never the reverse).
- Definitions and internals:
  - **function type** `(a: A) => R`; parameters named in the type are documentation;
    **optional**, default and **rest** parameters; `void` return (a callback typed
    `=> void` may be passed a function that returns a value: examples/1.10/function-
    types.mts shows `forEach` with an arrow returning a number; reveal); fewer
    parameters are allowed (a callback may ignore arguments); `this` parameter
    (Section 1.2.3, one clause).
  - **assignability of functions** under `strictFunctionTypes` (TypeScript docs
    "strictFunctionTypes", checked 2026-12-09): the parameter side is checked
    "backwards" - a handler for `PlacedOrder` is not assignable to a callback type
    that receives any `Order` (broken/function-param.mts: TS2322, writer captures the
    real message and explains the nested lines in plain words; the word "contravariant"
    is not used: variance is Chapter 1.11).
  - **overloads**: overload signatures (no body) then one implementation signature
    that must be compatible and is not callable from outside (broken/
    overload-no-match.mts: TS2769 "No overload matches this call." with the lines
    "Overload 1 of 2, '(x: string): string', gave the following error." etc., probe;
    the grep needs `-A 4`); resolution top to bottom (order matters: specific first);
    when to choose them: only when the return type depends on the arguments' types.
    Alternatives: a union parameter, an optional parameter, separate functions;
    generics (Chapter 1.11) replace many overloads.
- Smallest example: function-types.mts (with reveal).
- Realistic: examples/1.10/find-orders.mts: `findOrders(id: OrderId): Order |
  undefined; findOrders(ids: readonly OrderId[]): Order[]` over a `Map<OrderId,
  Order>` of plain row objects, implementation narrowing with `typeof ids === "string"`
  (a branded string is a string at run time, so the check is plain JavaScript; the
  lab's brands are previewed here by a local `OrderId`, fully explained in 1.10.8, or
  the example uses `string` and the lab's version gets the brand: writer decides and
  logs); reveal of the two call results. Reason `typeof` and not `Array.isArray`: a
  `readonly T[]` is not narrowed out by `Array.isArray` in the else branch (writer
  probes; if the probe disagrees the sentence is dropped).
- What-ifs: swap the overload order; add an overload the implementation does not
  cover (error at the implementation signature, writer probes the message); a union
  parameter instead (returns the union: callers must narrow).
- Mistake (step 7): calling an overloaded function with a union argument
  (`findOrders(idOrIds)`): TS2769, since no single overload takes the union
  (writer probes) - fix: add a third overload for the union or narrow before the
  call.
- Trade-offs: overloads against unions against generics; overloads for library
  APIs with several call shapes; declaration files (Chapter 1.12) use them heavily.
- Performance/security/testing: erased; the implementation still needs its run-time
  checks (a caller from JavaScript can pass anything); test each overload.
- Terms defined: function type; overload (signature, implementation signature).
- Examples: function-types.mts, find-orders.mts, broken/function-param.mts, broken/
  overload-no-match.mts, broken/overload-union-arg.mts.

### 1.10.8 Branded types: nominal typing by intersection

- Motivation: the swapped-arguments failure of 1.10.1 (a `tenantId` and an `orderId`
  are both strings), the free-string currency of Section 1.4.8, prices in minor units
  against display units; structural typing (1.10.3) is the reason.
- Intuition: a rubber stamp on a ticket: the paper is the same, but only a booth with
  the stamp may stamp it; the gate only accepts stamped tickets; the stamp leaves no
  mark on what is printed (erased at run time).
- Definitions and internals:
  - **branded type**: `type OrderId = string & { readonly __brand: "OrderId" }`:
    an intersection (1.10.4) of `string` and an object type with a unique literal
    property; assignable to `string`, not the other way, not to another brand
    (examples/1.10/brand.mts; real error from broken/brand-mixup.mts: TS2345 "Argument
    of type 'Brand2' is not assignable to parameter of type 'Brand'." with the three
    indented lines about `__brand` ("Type '"OrderId"' is not assignable to type
    '"TenantId"'."), probe; `grep -A 3`); the only way to make one is a constructor
    function that validates and asserts (`as`: the single legitimate assertion);
    erased: `typeof id` is `"string"`, `JSON.stringify` is unchanged and `"__brand" in
    Object(id)` is `false` (run output) - the `__brand` property is a fiction that
    exists only for the compiler.
  - **`// @ts-expect-error`** and **type tests**: define; real TS2578 "Unused
    '@ts-expect-error' directive." (broken/unused-expect-error.mts, probe); why it
    beats `@ts-ignore` (named); how a test file mixes run-time and type tests (the
    text: `node --test` runs the first, `tsc` checks the second).
  - `unique symbol` brands need `declare` (Chapter 1.12) and a generic helper
    `Brand<T, B>` needs type parameters (Chapter 1.11): both named, not used.
    Zod's `.brand()` named with Chapter 1.12 only if the writer verifies it on zod.dev.
- Smallest example: brand.mts (two brands, the mix-up, the constructors, the erased
  run output).
- Realistic: examples/1.10/brand-boundary.mts: ids arrive as strings from a supplier
  row; one function `parseRow` makes the brands and everything after it takes
  brands only; a what-if: the currency code brand (Section 1.4.8's promise) with a
  three-letter check (the full version is Independent exercise 1).
- What-ifs: a function accepting `string` still accepts a brand (assignability one
  way); `Array<OrderId>` of constructor results; an object spread of a branded value
  keeps the brand; the constructor without validation (`as` alone) gives a brand
  that means nothing (trade-off); a `Set<OrderId>.has("A-1")` with a plain string is
  an error (probe) - this is the ergonomic cost.
- Mistake (step 7): "the brand is a lie": casting a raw string everywhere
  (`"x" as OrderId`) defeats the point; diagnosis with a grep for ` as OrderId`
  (`grep -rn " as OrderId" examples/1.10/ | wc -l` is not pasted; the text says: one
  constructor, one `as`); fix: the constructor validates and is the only place.
- Trade-offs: brands against type aliases (`type OrderId = string`: documentation
  only), against wrapper objects (`{ value: string }`: allocates, changes run-time
  shape and JSON), against classes with `#private` (Section 1.3.4: truly nominal,
  run-time cost); when worth it: values of the same primitive type that must never be
  mixed (ids, currencies, units); when not: local variables.
- Performance/security/testing: zero run-time cost; no protection against a wrong
  string that passes the constructor's check (validation quality is the security,
  Chapter 1.12); test constructors at run time and mix-ups as type tests.
- Terms defined: branded type; `@ts-expect-error` and type test.
- Examples: brand.mts, brand-boundary.mts, brand-erased.mts (run output), broken/
  brand-mixup.mts, broken/unused-expect-error.mts, broken/brand-set-has.mts.

### 1.10.9 Guided lab: branded ids and the order lifecycle

- Matches part-01.md section 6 row 1.10: creates acme-orders/src/domain/ids.mts and
  src/orders/order-state.mts + tests (with `@ts-expect-error` type tests checked by
  `npm run typecheck`); changes order.mts, order-index.mts and order-number.mts. Needs
  Chapters 1.3 (`Order`), 1.5 (`OrderIndex`), 1.7 (`ValidationError`). Nothing under
  acme-orders/web/ is touched; no install; no tsconfig change.
- Steps (each with code and real output):
  (1) the problem in prose (the Friday failures; today `new Order(tenantId, orderId,
  "USD")` compiles, as the first run shows with a short `npm test`-style demo or
  prose only: the writer decides);
  (2) src/domain/ids.mts and its test; `node --test src/domain/ids.test.mts` from
  acme-orders/ (run-time tests) and `npm run typecheck` (the type tests);
  (3) src/orders/order-state.mts (the union, the events, `transition`) and its test;
  (4) change order.mts, order-index.mts and order-number.mts: let the compiler list
  every call site (`npx tsc | grep -oE "^src[^(]*" | sort | uniq -c`: prototype
  2026-12-09 listed 56 errors in 11 files after the three modules changed; the
  writer shows the real list) and apply the one edit each needs (a constructor call
  or a type); the boundary (import-orders.mts `toOrder`) is where raw strings become
  brands;
  (5) `npm test` and `npm run typecheck` in acme-orders/ (real output; the count
  rises from 192, the count after Chapter 1.9) and `npm run typecheck:examples` at
  the root.
- API (prototype-verified shape on 2026-12-09, then deleted; the writer may refine
  names and logs the changes):
  - src/domain/ids.mts: `export type TenantId = string & { readonly __brand:
    "TenantId" }`, the same for `OrderId` and `Sku`; one private `checked(label, raw)`
    helper (non-empty, at most 64 characters, no leading or trailing whitespace;
    throws `ValidationError` from #lib/errors.mts, code INVALID_INPUT, with the label
    and the JSON-quoted value); `tenantId(raw: string): TenantId`, `orderId(raw)`,
    `sku(raw)`: each `return checked(...) as TenantId` (the only assertions of the
    lab: the header comment says why; Chapter 1.11 generalizes them with a `Brand`
    helper). Why loose rules: existing tests use ids such as `A-1 "rush"` and the
    tenant `line\nbreak` (export-csv.test.mts), and format rules belong to a
    schema at the boundary (Chapter 1.12); a strict pattern (`^[A-Z]{1,4}-[0-9]{1,9}$`)
    was tried in the prototype and rejected for that reason. Formats are stated in
    the lab's comment, not invented elsewhere.
  - src/orders/order-state.mts: `OrderState` (discriminated on `status`: `draft`,
    `placed`, `shipped` with `trackingNumber`, `cancelled` with `reason`; each with
    `readonly id: OrderId`), `OrderEvent` (discriminated on `type`: `place`,
    `ship` with `trackingNumber`, `cancel` with `reason`), `Transition` (`{ ok: true;
    state } | { ok: false; error: ValidationError }`, the Result of Section 1.7.4,
    concrete until 1.11), `transition(state, event): Transition` (a `switch` on
    `event.type`, narrowing on `state.status` inside; `default` calls a local
    `assertNever(value: never): never`), `describeState(state): string` (a `switch`
    on `state.status` with the same `never` check; used by the tests and by a
    "shipped" what-if: the lab first writes three states and adds `shipped` as step
    (3b), pasting the real compile errors that list the unhandled switches).
    Transitions: draft to placed (`place`), placed to shipped (`ship`), draft or
    placed to cancelled (`cancel`), cancelled to cancelled (idempotent, Section
    1.2.5); everything else is refused with a `ValidationError` whose message keeps
    the form of Section 1.3.8's `cannot place: order A-1002 is placed` (the existing
    order tests assert such messages; the writer re-reads order.test.mts).
  - order.mts: `OrderSnapshot.id: OrderId`, `tenantId: TenantId`; `OrderStatus` gains
    `"shipped"` (still a hand-written literal union: `OrderState["status"]` is an
    indexed access type, Chapter 1.11); `Order` holds `#state: OrderState` instead of
    `#status`; `get status(): OrderStatus { return this.#state.status; }` (a compile
    error if the two unions drift: shown as a what-if); `place()`, `cancel(reason =
    "cancelled")` and a new `ship(trackingNumber: string)` call a private `#apply`
    that runs `transition` and throws the Result's error (narrowing on `ok`);
    `addLine` keeps its checks (`#assertDraft` narrows on `status`); new getter
    `state: OrderState`. `constructor(id: OrderId, tenantId: TenantId, currency:
    string)`.
  - order-index.mts: keys and sets of `OrderId`, `byTenant(): Map<TenantId,
    Order[]>`, `reconcile(shippedIds: ReadonlySet<OrderId>)`.
  - order-number.mts: `next: () => OrderId` (builds `orderId(`${prefix}-${n}`)`),
    `createTenantOrderNumbers(prefixFor: (tenantId: TenantId) => string):
    (tenantId: TenantId) => OrderId`.
  - Ripple edits (compile-driven, mechanical; the Part plan's change list names three
    files, but the types flow further; listed here so the lab text can say so): 
    pricing.mts (`PricedLine.sku: Sku`); import-orders.mts (`toOrder(row, id:
    OrderId)` brands `row.tenantId` and each line's `sku`; `ImportOptions.nextId:
    (tenantId: TenantId) => OrderId`); src/perf/bench-pricing.mts; src/index.mts
    (exports `orderId`, `sku`, `tenantId` and the three types: `new core.Order(...)`
    needs them; the tested export list in src/index.test.mts gains the three names in
    sorted position); and the tests that build orders or lines: order.test.mts,
    order-index.test.mts, order-number.test.mts, pricing.test.mts,
    total-cache.test.mts, run-plugin.test.mts, export-csv.test.mts,
    import-orders.test.mts, supplier-feed.test.mts if affected, index.test.mts,
    src/lib/concurrency.test.mts, src/lib/paginate.test.mts. Prototype (2026-12-09,
    reverted): after changing order.mts, pricing.mts, order-index.mts, order-number.mts
    and import-orders.mts, `tsc` reported 56 errors in 11 test/bench files and none in
    other source files. The lab text shows the grouped error list, one fix, and says
    the other files get the same two edits (wrap a literal in `orderId(...)`,
    `tenantId(...)` or `sku(...)`); the finished files are in the repository.
  - Tests (the writer brings them to about 14 new tests): ids (a valid id; blank,
    over-long and padded input throw `ValidationError` with code INVALID_INPUT; the
    brand is erased: `typeof` and `JSON.stringify`; type tests: `@ts-expect-error` for
    an `OrderId` where a `TenantId` is expected, for a plain string, for a `Sku` in
    `orderId`'s result position); order-state (each legal transition; each refused
    transition's message; idempotent cancel; `describeState` for each state; a
    run-time value outside the union reaches `assertNever`, which throws, via the one
    justified `as` in the test, named in a comment); order (ship, a shipped order
    cannot be cancelled or have lines added, `status` and `state` agree).
    A type-test line must be harmless to run (each calls a function that returns).
  - web/ is unaffected: `tsc -p web` has no import of src/ other than web/test/before
    (checked 2026-12-09: only `money.ts` in a "before" fixture).
- Prototype result: `ids.mts` and `order-state.mts` type-check; with a draft
  `ids.test.mts` containing two `@ts-expect-error` type tests, `npm test` 194 (192
  baseline + 2 new) and `npm run typecheck` passed; all prototype files were deleted
  and the tree restored (`git status` clean, `npm test` 192, typecheck and
  typecheck:examples pass). The full ripple (56 errors) was measured, not fixed:
  the lab writer does it.
- The text says what this lab does not solve (two or three sentences): the brand
  constructors check only that a string is plausible, so a wrong but well-formed id
  passes (schemas and validated input: Chapter 1.12); the union describes states but
  the store that persists them is Part 06's; `Result`/`Transition` stays concrete
  until Chapter 1.11; the web app keeps its own string ids (the Part 01 review's
  refactor note).
- Terms defined: none.

### 1.10.10 Common mistakes and debugging clinic

- New material only (core sections own: widened objects and erased annotations;
  excess property and `readonly` array; `typeof` and `null`; the hiding `default`;
  the `!` crash; the brand lie; the union argument to an overload). Each with broken
  code, real output, symptom, diagnosis, fix:
  1. "`if (quantity)` treats 0 as missing": examples/1.10/clinic-truthiness.mts:
     `discountMinor?: number` checked with `if (!line.discountMinor)`; a 0 discount
     is treated as absent (run output); diagnosis: truthiness narrowing removes `0`
     (Section 1.4.3's falsy values); fix: `=== undefined` or `??`.
  2. "`Object.keys` gives me `string`, so `prices[key]` is an error": examples/1.10/
     broken/object-keys.mts (TS7053 "Element implicitly has an 'any' type because
     expression of type 'string' can't be used to index type ..." - writer captures
     the real message); diagnosis: structural typing - a value of that type may have
     more keys; fix: iterate `Object.entries`, or a `Map`, or a typed list of keys
     (the reason is stated; no assertion `as keyof ...`, which is Chapter 1.11).
  3. "A `readonly` tuple from `as const` will not go into `string[]`": examples/1.10/
     broken/const-array-param.mts (TS2345 'The type 'readonly ["MUG", "PEN"]' is
     'readonly' and cannot be assigned to the mutable type 'string[]'.", writer
     captures); fix: parameters take `readonly string[]` (Section 1.1.1's rule).
  4. Debugging method (one paragraph): read the last line of a long message first
     (it names the actual mismatch), then the first (where); reveal the types on both
     sides; reduce the code until the error is one line; `npx tsc --noEmit` and the
     editor agree (same compiler); when the cure looks like `as`, ask what the
     compiler knows that you do not.
- Examples: clinic-truthiness.mts (+ fixed), broken/object-keys.mts (+ fixed form
  clinic-object-entries.mts), broken/const-array-param.mts (+ fixed).
- Terms defined: none.

### 1.10.11 Exercises

- Six exercises, two per tier, in prose inside `::: exercise` callouts (no code or
  output in the section); solutions in 1.10.15, files in examples/1.10/solutions/
  (self-contained; run-time tests with `node --test`; a solution module exports only,
  any demo in a `*-demo.mts` file; type tests with `@ts-expect-error` live in the
  solution's test file and are checked by `npm run typecheck:examples`). Every
  exercise that fixes or extends given code names its starter file or folder in
  examples/1.10/exercises/ and tells the reader to copy it into solutions/. Every
  starter type-checks (so `npm run typecheck:examples` stays green) and runs, and
  shows the behavior or the looseness the Answer Key fixes; where the "bug" is a type
  that is too loose, the exercise text tells the reader which `@ts-expect-error`
  lines to add and that `npx tsc -p examples` (or the root typecheck script) turns red
  until the types are tight.
  - Guided 1 (fix): examples/1.10/exercises/ex-parse-order.mts: `parseOrder(text)`
    uses `JSON.parse` (type `any`) and reads `total` and `lines.length`; the starter
    prints a TypeError for `{}` and `NaN` for `{"total":"12"}` (deterministic). Fix:
    hold the parsed value as `unknown`, narrow with `typeof`, `in` and `Array.isArray`,
    return a Result-shaped object (`{ ok: true, ... } | { ok: false, message }`);
    solutions/ex-parse-order.mts + test (no `any`, no `as`; the test also checks
    that the file contains neither word, by reading it with `node:fs`: stated in the
    Answer Key). Starter named.
  - Guided 2 (extend): examples/1.10/exercises/ex-refund-state.mts: a four-state
    lifecycle with `transition` and `describeState`, both with `never` checks. Add a
    `refunded` state (from `shipped`, event `refund` with an amount), let tsc list the
    unhandled switches, fix each; tests check every transition
    (solutions/ex-refund-state.mts + test). Starter named.
  - Independent 1 (write): solutions/ex-currency-code.mts: a branded `CurrencyCode`
    (three uppercase letters; throws `RangeError` otherwise; Section 1.4.8's promise)
    and `Price { amountMinor: number; currency: CurrencyCode }`; the test checks the
    run-time rules and holds `@ts-expect-error` type tests (a plain string, an
    `OrderId`-like brand, mixed currencies in `addPrice`). No starter.
  - Independent 2 (write): solutions/ex-overloads.mts: `lookup` with two overloads
    (one id gives `Row | undefined`, an array gives `Row[]`) over a `Map`, plus a
    union-argument overload; the test checks the results and holds type tests that
    each call's result is assignable to the right type and not to the other (assigning
    the array result to `Row | undefined` is `@ts-expect-error`). No starter.
  - Challenge 1 (fix): examples/1.10/exercises/ex-narrowing-bugs/: `bugs.mts` has
    four narrowing bugs that compile and run wrongly (a truthiness check on a numeric
    field, `typeof x === "object"` without a `null` check, `in` on a union where both
    members have the key, an `Array.isArray` on `unknown` whose `any[]` result hides a
    wrong element type); the starter prints the wrong answers. Fix them so the given
    test file passes; the Answer Key explains each with a reveal line. Starter folder
    named; solution folder solutions/ex-narrowing-bugs/.
  - Challenge 2 (fix): examples/1.10/exercises/ex-satisfies-config/: a per-tenant
    feature table annotated `Record<string, Feature>` whose uses need `!` and `as`
    (starter runs and prints values). Replace the annotation with `satisfies`
    (`as const satisfies` where useful) so no `!` remains, make a missing tenant key
    a compile error, and keep the run-time output. Starter folder named; solution
    folder solutions/ex-satisfies-config/ with a test that reads the source and
    counts `!` characters used as assertions (a regular expression stated in the
    Answer Key; writer probes) and type tests.
- Exercise solution notes for 1.10.15 are recorded in this plan by the 1.10.11 writer
  (each solution probed with a throwaway run; starters kept). The notes quote only
  output that a saved file (starter, solution, test or demo) prints.

### 1.10.12 Interview questions

- 10 questions in `::: interview` callouts: bold numbered question, model answer, one
  follow-up question; follow-up answers (2-3 sentences) in 1.10.15. Ceiling 990 prose
  words including the heading and the "Follow-up notes" line. Length plan (as in
  1.5-1.9): question text at most 12 words, model answers 72-78 words, follow-ups at
  most 6 words. Questions:
  1. What is structural typing, and how does it differ from nominal typing?
  2. How do `interface` and `type` differ, and which do you use?
  3. What do `any`, `unknown` and `never` mean?
  4. How does TypeScript narrow a union?
  5. What is a discriminated union, and what is an exhaustiveness check for?
  6. When is `as` or `!` acceptable, and what does `satisfies` do differently?
  7. What do widening and `as const` do to inferred types?
  8. How do you stop two string ids being mixed up?
  9. What does TypeScript not check at run time, and what do you do about it?
  10. When would you use function overloads?
- No new examples; answers cite the chapter's example files by name. Follow-up notes
  for 1.10.15 are recorded in this plan under "Interview follow-up notes".

### 1.10.13 Self-check quiz

- 9 numbered short-answer questions, no answers here. 3 questions with code in
  examples/1.10/quiz/ (and examples/1.10/broken/quiz-*.mts for the ones whose answer is
  a compiler error), each deterministic and run twice: q1-inference.mts (seven
  declarations; "what type does the compiler give each?" answered with the reveal
  tool); q4-narrowing.mts (a function over `string | number | null | undefined`;
  "which line fails to compile?" answered by a broken/quiz-q4.mts capture, and "what
  does it print for these four inputs?" by a run); q7-brand.mts (two brands and a
  swapped call: "does it compile; what does it print?"). Shown without output; real
  output and answer notes recorded in this plan under "Quiz answer notes". Other
  questions: why a declared type does not stop bad JSON at run time; why `readonly`
  arrays are not assignable to mutable parameters; what makes a union
  "discriminated"; why `satisfies` keeps more information than an annotation; why
  `Object.keys` returns `string[]`; what a `never` check fails on.

### 1.10.14 Summary, cheat sheet and further reading

- Summary paragraph of 1.10.2-1.10.9.
- Cheat sheet: one runnable, type-checked file examples/1.10/cheat-sheet.mts whose
  comments state the rules (annotate boundaries, infer locals; a `const` keeps
  literals, `as const` freezes a literal; assignability is by shape and fresh object
  literals are checked for extras; narrow with `typeof`, `instanceof`, `in`, `===`,
  truthiness (watch `0` and `""`), `Array.isArray` (gives `any[]`); discriminate with
  a literal property and end the switch with `assertNever`; `unknown` over `any`; `as`
  and `!` are promises the compiler cannot check; `satisfies` checks and keeps the
  narrow type; brand ids with a validating constructor; overloads only when the
  return type depends on the argument), with real output (run-time facts: erased
  types, brands erased, `assertNever` throwing for a value outside the union),
  deterministic.
- Further reading (fetch each on the day; list only pages that load; at most eight
  bullets; official docs and primary sources only): TypeScript Handbook "Everyday
  Types", "Narrowing", "More on Functions", "Object Types" (typescriptlang.org/docs/
  handbook/2/...), "Type Compatibility" (handbook/type-compatibility.html), "Type
  Inference" (handbook/type-inference.html); TSConfig reference, "strict"
  (typescriptlang.org/tsconfig/); TypeScript release notes 4.9 (`satisfies`), 5.4
  (closures) and 6.0; Node.js "Modules: TypeScript" (nodejs.org/api/typescript.html).
  Every page named here returned HTTP 200 on 2026-12-09 (the Handbook pages, the
  release notes 4.9, 5.4, 5.5, 5.8 and 6.0, the TSConfig reference and
  nodejs.org/api/typescript.html); the writer drops any that fails.

### 1.10.15 Answer Key

- 700-770 prose words: 9 quiz answers with explanations (quiz files re-run, output must
  match the plan notes; answers cite saved files only), all six exercise solutions with
  real output (files in examples/1.10/solutions/; the three starters named), 10
  interview follow-up answers of 2-3 sentences each. Insert code and output by script
  from the files and real runs. Show each solution's key lines with a `// excerpt:`
  header that is a verbatim substring of the file, and the filtered `node --test`
  output; say the full files are in examples/1.10/solutions/ (decision 2026-12-02,
  1.3.14). Type tests: show the compiler's red result for the starter plus type tests
  (a short capture) and the green `npm run typecheck:examples` line for the solution.

## 2. Terms

Owned by this chapter (part-01.md section 3), with the defining section:

| Term | Section |
| --- | --- |
| static type; type annotation; type inference; widening; literal type | 1.10.2 |
| `as const` | 1.10.2 |
| structural typing; excess property check | 1.10.3 |
| object type; `interface` vs `type` alias; optional and `readonly` properties; tuple | 1.10.3 |
| union and intersection types | 1.10.4 |
| narrowing; control-flow analysis | 1.10.4 |
| discriminated union; exhaustiveness check (`never`) | 1.10.5 |
| `any` vs `unknown`; type assertion (`as`); non-null assertion; `satisfies` | 1.10.6 |
| function types; overloads | 1.10.7 |
| branded type (nominal typing by intersection) | 1.10.8 |

Glossary rows: the writer may split a combined Part-plan row into one row per term
(log it), for example "static type", "type annotation", "type inference", "widening
and literal types", "`as const`"; "structural typing", "excess property check",
"`interface` vs `type`", "optional and `readonly` properties", "tuple"; "union type",
"intersection type", "narrowing (control-flow analysis)"; "discriminated union",
"`never` and the exhaustiveness check"; "`any`", "`unknown`", "type assertion (`as`)",
"non-null assertion (`!`)", "`satisfies`"; "function type", "overload"; "branded
type", "`// @ts-expect-error` (type test)". Additional rows allowed (writer decides and
logs): "type erasure" (1.10.2), "assignable" (1.10.3). Glossed inline, no rows:
`tsc`, type-check, error code, contextual typing, implicit `any`, `strict`,
`strictNullChecks`, weak type, index signature, labeled tuple element, discriminant,
`assertNever`, `PromiseSettledResult`, call signature compatibility, `void` return,
optional/default/rest parameters, implementation signature, brand, `@ts-ignore`,
nominal typing, declaration merging, enum.

Glossary handling (no meaning change):

- "Result type (errors as values)" row (1.7.4: "narrowing: Chapter 1.10"): the 1.10.5
  writer changes the reference to "Section 1.10.5".
- "`Object.create`" row and any row that says "type is any (Chapter 1.10)": the 1.10.6
  writer changes the reference to "Section 1.10.6" (writer greps `Chapter 1.10` in
  course/glossary.md: two rows on 2026-12-09, Result type and `Object.create`).
- "`unknown` in catch" (1.7.3), "`this` parameter (TypeScript)" (1.2.3), "action
  (reducer sense)" (2.3.4) and every Part 02 row stay with their owners and are not
  changed; the new "`unknown`" row says the catch variable of Section 1.7.3 is this
  type. No row moves from Part 02 to Part 01 (none defines a 1.10 term).
- Not 1.10's (forward references only): generics, type parameters, `keyof`, `typeof`
  types, mapped, conditional and template literal types, utility types, variance
  (Chapter 1.11); type predicates, assertion functions, declaration files, `declare`,
  tsconfig options, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`,
  `erasableSyntaxOnly`, schemas (Chapter 1.12).

Cross-referenced, not redefined: `typeof` and run-time types (Section 1.4.2);
coercion and falsy values (Section 1.4.3); `Map` (Section 1.5.3); `Promise.allSettled`
(Section 1.6.5); `Error`, `unknown` in catch (Section 1.7.3); the Result type (Section
1.7.4); modules and `import type` (Section 1.8.2); classes and `#private` (Section
1.3.4); copies and `readonly` at compile time (Section 1.3.6); `this` parameter
(Section 1.2.3); idempotence (Section 1.2.5); node:test (Section 1.1.7); the reducer
and its `never` check (Section 2.3.4). Forward: generics (Chapter 1.11); type guards,
schemas, tsconfig, declaration files, `erasableSyntaxOnly` (Chapter 1.12); typescript-
eslint (Chapter 10.8).

Not used at all: enums, namespaces, parameter properties, decorators, `declare`,
`unique symbol`, declared generics, `keyof`, `typeof` types, mapped, conditional and
template literal types, utility types other than reading `Record`, type predicates,
assertion functions, `@ts-ignore` (named only), `@ts-nocheck`, tsconfig edits,
`// @ts-expect-error` outside type tests and the 1.10.8 demonstration.

## 3. Lab

Matches part-01.md section 6, row 1.10 (creates src/domain/ids.mts, src/orders/
order-state.mts + tests with `@ts-expect-error` type tests; changes order.mts,
order-index.mts, order-number.mts; needs 1.3, 1.5, 1.7). Needs from earlier:
acme-orders/package.json (`#lib/*` imports from Section 1.8.8; scripts `test` and
`typecheck`), tsconfig.json `include` `src/**/*.mts` (covers the new files and their
tests), `ValidationError` (src/lib/errors.mts, Section 1.7.2), `Order`, `OrderIndex`,
`createTenantOrderNumbers`, `PricedLine`, `importOrders`.

Creates in acme-orders/: src/domain/ids.mts, src/domain/ids.test.mts,
src/orders/order-state.mts, src/orders/order-state.test.mts. Changes: src/orders/
order.mts, order-index.mts, order-number.mts (the Part plan's list), plus the
compile-driven ripple listed in 1.10.9 (pricing.mts, import-orders.mts, src/index.mts,
src/perf/bench-pricing.mts and the tests that build orders). No package.json change,
no tsconfig change, nothing under web/. Header comments `// file: acme-orders/...` as
in earlier labs. acme-orders/README.md and GUIDE.md need no new command (no new
script); the writer checks both for a list of modules and updates it if one exists.

Clarifications (not deviations):

1. The Part plan's change list (order.mts, order-index.mts, order-number.mts) is the
   core of the change; branding `Sku` on `PricedLine` and branding at the import
   boundary make the compiler report the ripple files in 1.10.9, which is the lesson
   (the compiler lists every call site). The public API gains the three constructors
   and types because `new Order(...)` needs them; src/index.test.mts's export list
   (a tested contract, Section 1.8.8) is updated by the lab, and `npm run build:core`
   (part of the test suite since 1.8.8) must still pass.
2. The brand constructors validate loosely (non-blank, at most 64 characters, no
   surrounding whitespace) because existing tests use ids with spaces and quotes and
   because format rules are schema work (Chapter 1.12).
3. `Order` now holds an `OrderState` and delegates `place`, `cancel` and the new
   `ship` to `transition`; `cancel()` keeps its old meaning (idempotent, allowed from
   draft and placed) and gains an optional reason. The existing tests of messages
   (`cannot place: order A-1002 is placed`) must keep passing; if a message cannot
   be kept, the writer changes the test and logs the change in course/decisions.md.
4. `Transition` is the concrete Result shape of Section 1.7.4; Chapter 1.11's generic
   `Result<T, E>` replaces it (part-01.md row 1.11); the 1.11 plan should note that
   `transition`, `ids.mts`'s three constructors (a `Brand` helper) and `Order.state`
   change.
5. The lab file name is 1.10.09-lab-ids-order-state.md.

Prototype (section 6) ended with the tree restored. `npm test` and `npm run typecheck`
must pass in acme-orders/; `npm run typecheck:examples` and `node scripts/check-book.mjs`
at the root.

## 4. Word budget

6,560 prose words (part-01.md section 7: 6,600 for 1.10; within 10%: 5,940-7,260, and
the 7,000 cap). Core sections 1.10.2-1.10.8 total 3,160 (480, 480, 460, 440, 460, 420,
420); 1.10.1 340; lab 520; clinic 300; exercises 230; interview 990 (10 questions,
72-78-word answers, short questions and follow-ups); quiz 130; summary 190; Answer Key
700 (floor; ceiling 770). Per-section budgets in section 1 are ceilings, with 10-20
words of slack left by each writer, so the chapter should land near 6,350-6,450. The
chapter must land within 5,500-7,000 and within 10% of 6,600. Risk: seven core
sections at about 440 words are tight for nine steps; if a writer cannot fit a core
section, the order of cuts is: the "Performance, security and testing" step to two
sentences, then the "Trade-offs" step to three; never the broken-code step. The
Answer Key's six solutions are shown by excerpt, not in full.

## 5. Versions (`::: version` box in 1.10.1)

From course/versions.md (part-01.md section 8): Node.js 26.14.0 (type stripping is
stable and on by default: versions.md "Runtime facts"; nodejs.org/api/typescript.html
says stable since v25.2.0 and v24.12.0, checked 2026-12-09), TypeScript 6.0.3,
@types/node 26.6.6, tsx 4.23.15 (acme-orders `npm test` only). No new pinned rows.
One bullet added under course/versions.md "Runtime facts" by this plan (TypeScript
feature versions below).

Version facts for the box and for the sections' version notes (each checked
2026-12-09 on typescriptlang.org; the writer checks each source again on the day and
drops a fact it cannot re-verify):

- TypeScript 6.0 (release notes 6.0, "Simple Default Changes"): `strict` is now true
  by default; `types` defaults to `[]`; `module` defaults to `esnext`; target defaults
  to the current year's ES version. acme-orders sets `strict` explicitly. TypeScript
  6.0 is a transition release before the native 7.0; npm `latest` is 7.0.2 and 7.1.0
  is beta (versions.md): output in this chapter is from 6.0.3.
- `satisfies`: TypeScript 4.9 (release notes 4.9, "The satisfies Operator").
- Preserved narrowing in closures after the last assignment: TypeScript 5.4 (release
  notes 5.4).
- Inferred type predicates (so `arr.filter((x) => x !== undefined)` narrows): TypeScript
  5.5 (release notes 5.5 heading "Inferred Type Predicates"); named in 1.10.4 only if
  the writer probes it on 6.0.3 (an expected result `number[]`); a type guard function
  you write is Chapter 1.12.
- `erasableSyntaxOnly`: TypeScript 5.8 (release notes 5.8); named in 1.10.2 with the
  forward reference.
- Aliased conditions: TypeScript 4.4 (the writer finds the release notes 4.4 sentence
  or drops the version claim and keeps the probe).
- `useUnknownInCatchVariables`: TypeScript 4.4 (already in the glossary, Section 1.7.3).
- Node.js type stripping handles `as`, `satisfies`, `!`, overload signatures,
  `import type` and comments (probe 2026-12-09) and rejects enums and parameter
  properties (Section 1.12).
- Compiler messages are TypeScript 6.0.3's wording; the text says other versions may
  word a message differently and the code number is the stable part (the writer
  states this as an observation, not a guarantee: TypeScript documents no such
  guarantee, so the sentence says "usually").

## 6. Verification notes

Checked on 2026-12-09 (Node.js 26.14.0 via `source /opt/nvm/nvm.sh && nvm use 26`,
TypeScript 6.0.3, tsx 4.23.15; probes in a temporary examples/zz-probe/ (type-checked
by examples/tsconfig.json, with a broken/ subfolder compiled by its own tsconfig) and
in acme-orders/, all deleted afterwards; `git status` clean after the plan's probes;
acme-orders `npm test` 192 passing, `npm run typecheck` passing, `npm run
typecheck:examples` passing at the end):

- Sources fetched (HTTP 200, pages say "Last updated: Dec 07, 2026"):
  typescriptlang.org/docs/handbook/2/everyday-types.html (type annotations, type
  assertions, literal types, non-null assertion, `strictNullChecks`),
  /2/narrowing.html (typeof, truthiness, equality, `in`, `instanceof`, assignments,
  control flow analysis, type predicates, assertion functions, discriminated unions,
  "The never type", "Exhaustiveness checking"), /2/functions.html, /2/objects.html,
  /type-compatibility.html, /type-inference.html, /release-notes/typescript-4-9.html
  (`satisfies`), typescript-5-4.html ("Preserved Narrowing in Closures Following Last
  Assignments"), typescript-5-5.html ("Inferred Type Predicates"), typescript-5-8.html
  (`erasableSyntaxOnly`), typescript-6-0.html ("strict is now true by default",
  `types` defaults to `[]`, stableTypeOrdering, es2025 lib), /tsconfig (noImplicitAny,
  strictNullChecks, strictFunctionTypes, useUnknownInCatchVariables, strict,
  noUncheckedIndexedAccess, exactOptionalPropertyTypes); nodejs.org/api/typescript.html
  ("Type stripping ... replace TypeScript syntax with whitespace", stable v25.2.0 /
  v24.12.0). Not fetched: the 4.4 and 3.9 release notes (the writer does).
- Compiler messages probed (tsc 6.0.3, `noUnusedLocals` on, so each line below came
  with its own TS6133 lines, which the grep filters): TS2353 "Object literal may only
  specify known properties, and 'note' does not exist in type 'Order'."; TS2322
  "Type 'number' is not assignable to type 'string'." (`let status = "draft"`
  assigned 5); TS2322 "Type '[string, number, number]' is not assignable to type
  '[string, number]'." + "Source has 3 element(s) but target allows only 2.";
  TS2339 "Property 'toUpperCase' does not exist on type 'string | number'." + "Property
  'toUpperCase' does not exist on type 'number'."; TS18046 "'u' is of type
  'unknown'."; TS2322 "Type 'string' is not assignable to type 'never'."; TS2345
  brand mix-up (four lines: "Argument of type 'Brand2' is not assignable to parameter
  of type 'Brand'." / "Type 'Brand2' is not assignable to type '{ readonly __brand:
  "TenantId"; }'." / "Types of property '__brand' are incompatible." / "Type '"OrderId"'
  is not assignable to type '"TenantId"'."); TS2345 plain string to brand (two lines);
  TS2322 "Type '{ kind: "c"; }' is not assignable to type 'never'." (`never` variable
  in a `default`); TS1360 for `satisfies` with a missing key (two lines, text above);
  TS2584 "Cannot find name 'document'. Do you need to change your target library? Try
  changing the 'lib' compiler option to include 'dom'." (a `dom`-less lib: useful as an
  example of a message that names an option, if the writer needs one); TS18048 "'m' is
  possibly 'undefined'."; TS7006; TS2352 (text above); TS2578 "Unused
  '@ts-expect-error' directive."; TS2769 with two "Overload n of 2" blocks (five
  lines); TS2540; TS4104; TS2559; TS2741 for a class with a `#` field. TS7034 and
  TS7005 for `const f = []`. A `const`-versus-`let` narrowing in closures probe: a
  `let` reassigned after the closure was created reports TS18048 in the closure; a
  `let` never reassigned does not; a closure created after a reassignment inside the
  same `if` still reported TS18048 on 6.0.3 in the prototype (the writer re-probes
  and states exactly what holds). `Array.isArray` on `unknown` gives `any[]`: the
  element read `const first: string = u[0]` compiled without error (the `any` hole).
- Not verified yet (the writer checks on the day and logs; if unverifiable, state it
  as unverified or drop it): the exact text of TS7053 (`Object.keys` index), TS2322 or
  TS2345 for a `readonly` tuple against `string[]`, the `strictFunctionTypes` handler
  error, TS2366 for a missing return, the overload-implementation mismatch error, the
  TS2345 with `assertNever`, `reveal([])` (`never[]`?), `filter(x => x !== undefined)`
  on 6.0.3, whether `Array.isArray` narrows `readonly T[]` as the overload example
  needs, whether Node strips `// @ts-expect-error` lines identically (probe: yes,
  they are comments), `grep -A n` counts for every pasted message, the release notes
  4.4 and 3.9 sentences, Zod's `.brand()`.
- Prototype lab (acme-orders, deleted; tree restored): src/domain/ids.mts and
  src/orders/order-state.mts type-checked; `npm test` 194 with a two-test draft of
  ids.test.mts (192 baseline), the two `@ts-expect-error` lines passed
  `npm run typecheck`; branding `Order.id`, `Order.tenantId` and `PricedLine.sku`
  alone produced 29 errors in 10 files, and after `order-index.mts`, `order-number.mts`
  and `import-orders.mts` followed, 56 errors in 11 test/bench files and none in other
  source files.
- reveal tool prototype (examples/zz-probe, deleted): printed the lines quoted in
  section 1; `npm run typecheck:examples` reported only the intentional `any[]`
  errors of the probe file, none in the tool.

URLs (fetched 2026-12-09): https://www.typescriptlang.org/docs/handbook/2/everyday-
types.html, .../2/narrowing.html, .../2/functions.html, .../2/objects.html,
.../type-compatibility.html, .../type-inference.html, .../release-notes/
typescript-4-9.html, typescript-5-4.html, typescript-5-5.html, typescript-5-8.html,
typescript-6-0.html, https://www.typescriptlang.org/tsconfig/,
https://nodejs.org/api/typescript.html (the further-reading list uses the `.html`
forms).

## 7. Notes recorded by section writers

(Empty until the sections are written. Each section writer appends the examples it
ran, the counts of runs, the probes that disagreed with this plan, and the glossary
rows it added or changed. The three lists "Exercise solution notes (1.10.11)",
"Interview follow-up notes (1.10.12)" and "Quiz answer notes (1.10.13)" are added here
by the writers of those sections.)

Section 1.10.2 (written 2026-12-09, Node.js 26.14.0, TypeScript 6.0.3): examples run
twice with identical output: tools/reveal.mts on inference.mts and widening-fixed.mts,
inference.mts, widening-fixed.mts, broken/erased-types.mts (node), and `tsc -p
examples/1.10/broken` piped as shown for let-literal, erased-types, implicit-any,
widening-object, empty-array. Deviations from this plan: (1) widening-status.mts was
dropped (widening-fixed.mts holds the working calls); (2) every message of 1.10.2 is
one line, so no `grep -A n` is used and its first-use gloss moves to the first section
that needs it (1.10.3, TS2322 with an elaboration line); (3) broken/empty-array.mts
uses `const found = []; console.log(found);` because the planned push-in-a-closure
form produced no error on 6.0.3 (TS7034/TS7005 appear only when the array is read
without a push); (4) reveal.mts uses a `const visit` arrow, since a hoisted function
loses the `source` narrowing (TS18048); (5) `const f = []` is not shown with reveal.
Left out of 1.10.2 for the 480-word ceiling: the contextual typing gloss (the first
section that uses the term must gloss it), the `as const` array refused by `string[]` (1.10.10), the
version facts for `erasableSyntaxOnly`. Facts re-read 2026-12-09: release notes 6.0
("strict is now true by default"), nodejs.org/api/typescript.html ("replace TypeScript
syntax with whitespace"; the page shows v26.15.0). Glossary rows added: `as const`,
literal type, static type, type annotation, type erasure, type inference, widening.

Section 1.10.3 (written 2026-12-09, Node.js 26.14.0, TypeScript 6.0.3): examples run
twice with identical output: structural.mts, order-shapes.mts, tools/reveal.mts on
order-shapes.mts, and `tsc -p examples/1.10/broken` piped as shown for excess-property
(TS2353), tuple-length (TS2322 + one elaboration line, `grep -A 1`; the next line is
another file's error), readonly-property (TS2540), nominal-class (TS2741). Handbook
pages "Object Types" and "Type Compatibility" re-read 2026-12-09 (excess property
checks, `readonly` and compatibility; "Last updated: Dec 07, 2026"). Deviations: the
`grep -A n` gloss is placed here (as 1.10.2's notes foresaw); left out for the 480-word
ceiling: weak type (TS2559), `readonly string[]` to `string[]` (TS4104), index
signature, interface-vs-type reveal, Figure 1.10.1, the `#private` real-example variant
(the class is a small `Box`), a run showing `readonly` compatibility (stated from the
Handbook and marked "not run here"); `Map<string, number>` replaced by an inferred
`new Map([["pen", 40]])` to avoid type-argument syntax. Contextual typing is not used.
Glossary rows added: assignable, excess property check, `interface` vs `type` alias,
nominal typing, object type, optional and `readonly` properties, structural typing,
tuple.

Section 1.10.4 (written 2026-12-09, Node.js 26.14.0, TypeScript 6.0.3): examples run twice with identical output: narrowing.mts, narrowing-aliased.mts, query-params.mts, tools/reveal.mts on narrowing.mts, and `tsc -p examples/1.10/broken` piped as shown for union-member (TS2339, `grep -A 1`), narrowing-closure (TS18048), intersection-conflict (TS2322, one line: the property is reported as 'string' against 'never'), typeof-object-null (TS18047). Release notes 4.4 and 5.4 headings re-read 2026-12-09; the closure rule is stated as observed (a never-reassigned `let` keeps narrowing, a `let` assigned after the closure does not). Deviations: the narrowing table, Figure 1.10.2, the `gc` re-read and the property-call trade-off sentence were left out for the 460-word ceiling; the plan's `later` closure variant was dropped (the simple form errors). Glossary rows added: intersection type, narrowing (control-flow analysis), type guard, union type.

Section 1.10.5 (written 2026-12-09, Node.js 26.14.0, TypeScript 6.0.3): examples run: discriminated.mts (+ tools/reveal.mts), never-where.mts (reveal: `[]` is `never[]`, so the 1.4.3 claim holds), settled-status.mts (reveal prints `PromiseFulfilledResult<number> | PromiseFulfilledResult<never>` because `Promise.reject` is `Promise<never>`; not pasted), order-lifecycle.mts, impossible-states.mts, clinic-default-hides.mts, and `tsc -p examples/1.10/broken` for exhaustive-missing-case (TS2345), exhaustive-never-var (TS2322), missing-return (TS2366); all messages one line. Deviations for the 440-word ceiling: the `status: string` what-if, the two-discriminant what-if, `if (res.ok)` against `switch`, the class-hierarchy detail beyond one sentence and the `Record<Status, string>` lookup were left out; the lifecycle, settled-status and impossible-states sources are referenced by path, not pasted. Glossary rows added: discriminated union, exhaustiveness check, `never`; the Result type row now cites Section 1.10.5.

Section 1.10.6 (written 2026-12-09, Node.js 26.14.0, TypeScript 6.0.3): examples run twice with identical output: any-unknown.mts (+ tools/reveal.mts: `parsed`, `parsed.quantity` and `Object.create(proto)` are `any`), assertions.mts (`string 121` twice), satisfies.mts (+ reveal: `Width`, `number`, `{ draft: number; placed: string; cancelled: number; }`, `120`), supplier-row.mts, non-null-crash.mts, and `tsc -p examples/1.10/broken` piped as shown for assert-wrong (TS2352), unknown-use (TS18046), satisfies-missing-key (TS1360, `grep -A 1`; two lines). Re-read 2026-12-09: release notes 4.9 ("The satisfies Operator": validate "without changing the resulting type") and Handbook Everyday Types (`!` "is effectively a type assertion that the value isn't null or undefined"; quoted only in the notes, dropped from the text). Deviations for the 460-word ceiling: no comparison table; `as const satisfies` appears in satisfies.mts only (cites nothing in prose); the plan's "annotation loses which keys exist" claim is false for `Record<Status, string>`, so the example uses `Width`; `as` legitimate-use examples are left to 1.10.8; the Section 2.2.4 citation was dropped. Glossary rows added: `any`, `unknown`, type assertion (`as`), non-null assertion (`x!`), `satisfies`.

Section 1.10.7 (written 2026-12-09, Node.js 26.14.0, TypeScript 6.0.3): examples run: function-types.mts, find-orders.mts, overload-order.mts, find-orders-union.mts (+ tools/reveal.mts) and `tsc -p examples/1.10/broken` piped as shown for function-param (TS2322, `grep -A 3`), overload-union-arg (TS2769, `grep -A 6`), overload-no-impl (TS2394, one line). Deviations: ids are plain `string` (brands belong to 1.10.8); the plan's `const query: string | readonly string[] = ["o-1"]` compiles because declaration narrowing makes it `string[]`, so the broken file takes the union as a function parameter; broken/overload-no-match.mts was replaced by overload-no-impl.mts (TS2394); the `Array.isArray` probe sentence was dropped; trailing spaces of fold output were stripped in the pasted blocks. Left out for the 420-word ceiling: `this` parameter clause, the union-parameter what-if run, `strictFunctionTypes` docs re-read (`strictFunctionTypes` is in the strict family and described as checking function parameters "more correctly" on typescriptlang.org/tsconfig, read 2026-12-09). Glossary rows added: function type, optional/default/rest parameters, overload (signature, implementation signature), `void` return type.

Section 1.10.10 (written 2026-12-09, Node.js 26.14.0, TypeScript 6.0.3): examples run: clinic-truthiness.mts, clinic-object-entries.mts, clinic-readonly-param.mts, and `tsc -p examples/1.10/broken` piped as shown for object-keys (TS7053, `grep -A 1`; two lines) and const-array-param (TS2345, `grep -A 1`; two lines); broken/object-keys.mts runs fine under node (tsc-only error). No terms defined (index signature glossed inline; truthy/falsy cites 1.4.3). The `reveal` tool is cited, not run.

Section 1.10.11 (written 2026-12-09, Node.js 26.14.0, TypeScript 6.0.3): 226 prose words
(ceiling 230). Starters saved and run (all type-check; `npm run typecheck:examples` ok):
examples/1.10/exercises/ex-parse-order.mts, ex-refund-state.mts, ex-narrowing-bugs/
(bugs.mts, bugs-demo.mts, bugs.test.mts), ex-satisfies-config/ (config.mts,
config-demo.mts). No compile-error starter was needed, so no new tsconfig. Deviations
from the plan: (1) ex-parse-order prints `TypeError for {}` and `{ total: NaN,
lineCount: 0 }` for `{"total":"twelve","lines":[]}` (the plan's `{"total":"12"}`
would throw, not give NaN); (2) the Challenge 2 starter annotates with the index
signature `{ [tenant: string]: Feature }`, not `Record` (Record is Chapter 1.11); (3)
starter bug files are split: bugs.mts only exports, bugs-demo.mts prints, bugs.test.mts
is the given test (fails 4 of 4 on the starter); (4) Challenge 2 starter has the
tests-free form: config.mts + config-demo.mts, the reader writes config.test.mts.

Exercise solution notes (1.10.11), for the 1.10.15 writer. Every solution below was
written and run in throwaway files under examples/1.10/solutions/ (6 test files, 20
tests pass, `npx tsc -p examples` exit 0) and then deleted; the 1.10.15 writer
recreates them from these shapes and re-runs them. Starter outputs (re-run from the
saved starters):
- ex-parse-order.mts prints: `{ total: 12.5, lineCount: 2 }`, `TypeError for {}`,
  `{ total: NaN, lineCount: 0 }`.
  Solution shape: `type ParsedOrder = { ok: true; total: number; lineCount: number }
  | { ok: false; message: string }`; `let data: unknown` assigned in try/catch around
  JSON.parse; `typeof data !== "object" || data === null`; `!("total" in data) ||
  typeof data.total !== "number"`; `!("lines" in data) || !Array.isArray(data.lines)`
  (data.lines is any[] only after the guard and only its length is read). Test (3
  tests): good order; `{}` gives `{ ok: false, message: "total must be a number" }`,
  `{"total":"12","lines":[]}`, `null` and `{` give ok false; readFileSync of the
  solution, `/\bany\b/` and `/\bas\b/` both false (the solution has no comment with
  either word).
- ex-refund-state.mts prints `placed with 2 lines`, `a shipped order is final`.
  Reader step 1 (add only the `refunded` state to the union; probed): tsc reports
  TS2345 `Argument of type '{ status: "refunded"; amountMinor: number; }' is not
  assignable to parameter of type 'never'.` at both `assertNever(order)` calls
  (transition and describeState), which is the "list each unhandled switch" result.
  Solution: add event `{ type: "refund"; amountMinor: number }`; in `transition`
  split `shipped` (refund gives refunded, other events `a shipped order cannot
  ${event.type}`) from `cancelled`/`refunded` (final); `describeState` adds `refunded
  ${order.amountMinor}`; draft error becomes `a draft cannot ${event.type}`; export
  types Order and Event. Test (4 tests): shipped plus refund 500 gives `{ ok: true,
  order: { status: "refunded", amountMinor: 500 } }`; refund from draft, placed,
  cancelled, refunded gives ok false; refunded is final and describes as `refunded
  500`; draft plus place still gives `placed with 2 lines`.
- Independent 1 (ex-currency-code.mts): `type CurrencyCode = string & { readonly
  __brand: "CurrencyCode" }`; `currencyCode(raw)` tests `/^[A-Z]{3}$/`, else throws
  `RangeError`; `addPrice` throws RangeError when currencies differ. Test (3): `eur`,
  `EU`, `EURO`, `E1R`, empty throw; sum 100 + 250 = 350; mixed throws; type tests with
  three `@ts-expect-error` (plain string literal, a local `OrderId` brand, a `Price`
  with a plain "EUR") plus `const okay: string = eur` (allowed).
- Independent 2 (ex-overloads.mts): overloads `lookup(id: string): Row | undefined`
  and `lookup(ids: readonly string[]): Row[]`, one implementation signature over a
  `Map<string, Row>` (the `Map<string, Row>` is a built-in type argument). Test (3):
  `lookup("a")` is Mug, `lookup("zzz")` undefined, `lookup(["a","zzz","b"])` names
  `["Mug","Pen"]`; type tests: `Row | undefined = lookup("a")` and `Row[] =
  lookup(["a"])` compile; each swapped assignment carries `@ts-expect-error`.
  The plan's third (union-argument) overload was not probed; leave it out or probe it.
- Challenge 1 (ex-narrowing-bugs): starter bugs-demo.mts prints `unknown`, `true
  true`, `bank transfer R-7`, `012`; `node --test bugs.test.mts` on the starter: pass
  0, fail 4. Fixes (probed, 4 pass): `stock === undefined`; `typeof value ===
  "object" && value !== null && !Array.isArray(value)`; `"iban" in payment`
  (the key only Transfer has); `if (!Array.isArray(value)) return 0; const items:
  unknown[] = value;` then a `typeof item !== "number"` loop that returns 0.
- Challenge 2 (ex-satisfies-config): starter prints `acme: on, limit 50`, `globex:
  off, limit 0`, `initech: on, limit 10`. Solution: `export const tenants = {...} as
  const satisfies { acme: Feature; globex: Feature; initech: Feature }`; summary()
  destructures `{ acme, globex, initech } = tenants`. Test (3): summary equals the
  three lines; `/[\w\])]!(?!=)/.test(source)` is false for the solution source;
  type tests `const limit: number = tenants.acme.limit` and `// @ts-expect-error`
  on `tenants.umbrella`. Red with the starter's config.mts and this test: TS18048
  `'tenants.acme' is possibly 'undefined'.` (line 18) and TS2578 `Unused
  '@ts-expect-error' directive.` (line 19). Deleting the globex entry from the
  solution: TS1360 `... does not satisfy the expected type '{ acme: Feature; globex:
  Feature; initech: Feature; }'.` at the `satisfies` line plus TS2339 `Property
  'globex' does not exist` in summary(). Both outputs were probed in throwaways; the
  Answer Key writer re-captures them. Note: the starter's regex hit count was not
  run on the starter source (it has `!` and ` as `); probe before quoting.

Section 1.10.12 (written 2026-12-09, Node.js 26.14.0, TypeScript 6.0.3): 851 prose words
(ceiling 990; answers are 60-70 words, so the 1.10.15 writer has room). Cited files all
run or compiled this session: structural, any-unknown, assertions, satisfies,
widening-fixed, brand, supplier-row, find-orders, overload-order, non-null-crash,
clinic-default-hides, tools/reveal on narrowing/satisfies/widening-fixed, broken/erased-
types (node: `12 string`), and `npx tsc -p examples/1.10/broken` for nominal-class,
exhaustive-missing-case, typeof-object-null, widening-object, brand-set-has,
brand-mixup, satisfies-missing-key. New files: examples/1.10/assert-never-runtime.mts,
as-const-runtime.mts, broken/as-const-assign.mts, broken/overload-impl-call.mts,
broken/syntax/interface-union.mts. No terms defined.

Interview follow-up notes (1.10.12), for the 1.10.15 writer. Each claim was tested on
2026-12-09 (Node.js 26.14.0, TypeScript 6.0.3); the 1.10.15 writer answers each
follow-up in 2-3 sentences, re-runs the named files and quotes only their output.
1. Why did the extra property pass? The excess property check applies only to a fresh
   object literal written where the type is expected; a variable is checked by
   assignability, which allows extra properties. Backing: examples/1.10/structural.mts
   (`Object.keys(asMoney)` lists `note`) and broken/excess-property.mts (`npx tsc -p
   examples/1.10/broken | grep excess-property`: TS2353 `Object literal may only
   specify known properties, and 'note' does not exist in type 'Money'.`).
2. Can an `interface` name a union? No: `interface Status = "draft" | "placed";` is a
   syntax error; a `type` alias names it (examples/1.10/widening-fixed.mts). Backing:
   examples/1.10/broken/syntax/interface-union.mts, command `npx tsc --noEmit
   --ignoreConfig --strict examples/1.10/broken/syntax/interface-union.mts`: TS1005
   `'{' expected.` (a syntax error stops all other tsc checks, which is why the file
   lives in broken/syntax/, outside `tsc -p examples/1.10/broken`).
3. Can you read properties of `unknown`? No, not before narrowing: TS18046 `'u' is
   of type 'unknown'.` Backing: broken/unknown-use.mts (grep unknown-use); narrowing
   with typeof/in/Array.isArray works in any-unknown.mts (`2 items`, `not an order`).
4. Does narrowing survive a callback? Yes if the `let` is never reassigned (TS 5.4):
   narrowing-aliased.mts prints `3 2` then `3`. No if it is reassigned after the
   closure: broken/narrowing-closure.mts, TS18048 `'name' is possibly 'undefined'.`
5. Why must `assertNever` also throw? Its `never` parameter is only a compile-time
   promise; a value that came from outside can still arrive (here a cast over JSON).
   Backing: examples/1.10/assert-never-runtime.mts prints `Error: unhandled member:
   {"kind":"wire"}`, identical across two runs. Throwing turns silent wrong behaviour
   into a named failure; validate at the boundary (Chapter 1.12).
6. Can `as` assert any type? No: when neither type is assignable to the other, tsc
   refuses (broken/assert-wrong.mts, TS2352 `Conversion of type 'string' to type
   'number' may be a mistake ...`); `as unknown as number` always passes and the value
   stays text (assertions.mts: `string 121`).
7. Does `as const` freeze the object? No, compile time only. Backing: examples/1.10/
   as-const-runtime.mts prints `false` (`Object.isFrozen`) then `4` after a write
   through a widened view; broken/as-const-assign.mts: TS2540 `Cannot assign to
   'retries' because it is a read-only property.` Use `Object.freeze` for run time
   (Section 1.3.6).
8. Does the brand exist at run time? No: brand.mts prints `string {"order":"o-1"}
   false` (typeof, JSON.stringify, `"__brand" in Object(order)`).
9. Why not simply write `as Row`? It checks nothing: assertions.mts prints `string 121`
   (quantity stays text, `+ 1` concatenates). Narrow an `unknown` instead:
   supplier-row.mts prints `{"ok":false,"reason":"quantity must be a number"}`.
10. Can callers use the implementation signature? No: only overload signatures are
   visible. broken/overload-impl-call.mts: `size(value)` with `string | readonly
   string[]` gives TS2769 `No overload matches this call.` (indented lines: neither
   overload accepts the union); fix: a third overload taking the union
   (find-orders-union.mts) or narrowing first.

Section 1.10.13 (written 2026-12-09, Node.js 26.14.0, TypeScript 6.0.3): 111 prose words
(ceiling 130). New files: examples/1.10/quiz/q1-inference.mts (type-checked by
`npm run typecheck:examples`), examples/1.10/quiz/broken/{tsconfig.json, q4-narrowing.mts,
q7-brand.mts} (compile-error questions; the folder is excluded by the new
`"*/quiz/broken/**"` entry of examples/tsconfig.json; also compile together with
`npx tsc -p examples/1.10/quiz/broken`, 2 errors). Deviations: the plan's separate
broken/quiz-q4.mts was merged into one file (node strips types, so the same file is both
"which line fails" and "what does it print"); q4's parameter is `string | number | null`
(no `undefined`, to avoid a truthiness question that overlaps Challenge 1); `as` appears
only in q7's two brand constructors. All commands below were run twice with identical
output.

Quiz answer notes (1.10.13), for the 1.10.15 writer. Answers cite saved files only.
1. `node examples/1.10/tools/reveal.mts examples/1.10/quiz/q1-inference.mts` prints:
   `line 12: a: "draft"`, `line 13: b: string`, `line 14: c: string[]`, `line 15: d:
   readonly ["draft", "placed"]`, `line 16: e: { status: string; lines: number; }`,
   `line 17: f: { readonly status: "draft"; }`, `line 18: g: 0 | "many"`. Why: const
   of a primitive keeps the literal; let widens; array and object properties are mutable
   so widen; `as const` freezes (readonly); the conditional expression gives a union of
   two literals (0 | "many"; the compiler orders the members itself). The file also
   runs under node (no output).
2. Types are erased; the compiler never sees the JSON. Backing: examples/1.10/
   assertions.mts prints `string 121` twice (`as Row` made quantity text, `+ 1`
   concatenated); examples/1.10/supplier-row.mts checks an `unknown` instead; Chapter 1.12
   validates at the boundary.
3. `readonly` forbids mutation, so allowing it into a mutable parameter would let the
   callee push. Backing: `npx tsc -p examples/1.10/broken | grep -A 1 'const-array-param.mts('`
   gives `const-array-param.mts(8,23): error TS2345: Argument of type 'readonly ["MUG",
   "PEN"]' is not assignable to parameter of type 'string[]'.` and the line `The type
   'readonly ["MUG", "PEN"]' is 'readonly' and cannot be assigned to the mutable type
   'string[]'.` (output above is folded at 90 columns by `fold -s -w 90`). Fix: type the
   parameter `readonly string[]`.
4. `npx tsc -p examples/1.10/quiz/broken | grep -A 1 'q4-narrowing.mts('` gives
   `examples/1.10/quiz/broken/q4-narrowing.mts(4,22): error TS2339: Property 'length'
   does not exist on type 'string | number'.` then `  Property 'length' does not exist
   on type 'number'.` (line 4 is `const size = value.length;`, before the `typeof`
   check). `node examples/1.10/quiz/broken/q4-narrowing.mts` prints `text of 2`,
   `number 7 has length undefined`, `null`, `text of 0`: types are erased, so reading
   `.length` of a number gives `undefined` at run time, not an error.
5. A shared property whose type is a different literal in each member; checking it
   narrows. Backing: examples/1.10/discriminated.mts prints `card ending 4242` and
   `invoice due in 30 days` (first two lines of its output).
6. `satisfies` checks against the type and keeps the expression's own type; an
   annotation replaces it. `node examples/1.10/tools/reveal.mts
   examples/1.10/satisfies.mts`: `line 15: annotated.draft: Width`, `line 16:
   checked.draft: number`, `line 17: checked: { draft: number; placed: string; cancelled:
   number; }`, `line 18: frozen.draft: 120`.
7. Does not compile: `npx tsc -p examples/1.10/quiz/broken | grep -A 3 'q7-brand.mts('
   | fold -s -w 90` gives TS2345 at (19,21): `Argument of type 'OrderId' is not
   assignable to parameter of type 'TenantId'.` with three indented lines (Type 'OrderId'
   is not assignable to type '{ readonly __brand: "TenantId"; }'. / Types of property
   '__brand' are incompatible. / Type '"OrderId"' is not assignable to type
   '"TenantId"'.). Under node it prints `o-9/t-1` (swapped arguments, brands erased).
8. A type may have more properties than it names (structural typing), so the keys at
   run time may exceed the known ones. Backing: examples/1.10/clinic-object-entries.mts
   prints `MUG 1200` and `PEN 150`; `npx tsc -p examples/1.10/broken | grep -A 1
   'object-keys.mts('` gives TS7053 `Element implicitly has an 'any' type because
   expression of type 'string' can't be used to index type '{ MUG: number; PEN: number;
   }'.` plus `No index signature with a parameter of type 'string' was found on type
   '{ MUG: number; PEN: number; }'.` (the clinic, Section 1.10.10, explains it).
9. A `never` check fails to compile when a union member is not handled (and the value
   reaching it is not `never`); at run time `assertNever` throws if a value outside the
   union arrives. Backing: `npx tsc -p examples/1.10/broken | grep
   'exhaustive-missing-case.mts('` gives `exhaustive-missing-case.mts(14,26): error
   TS2345: Argument of type '"shipped"' is not assignable to parameter of type 'never'.`;
   examples/1.10/assert-never-runtime.mts prints `Error: unhandled member:
   {"kind":"wire"}`.

Section 1.10.15 (written 2026-12-09, Node.js 26.14.0, TypeScript 6.0.3): 747 prose words
(ceiling 770). Solutions recreated from the notes above and run: 23 tests pass in 7
test files, `npm run typecheck:examples` ok. Deviations: test counts differ from the
notes (currency 4, refund 4, parse 4, overloads 3, bugs 4, config 3, union overload 1);
the Challenge 2 red results use examples/1.10/solutions/broken/ (TS18048 at line 21
and TS2578 at line 22 of config.test.mts); the third (union) overload was probed:
two overloads give TS2769 (broken/lookup-union-arg.mts), a third signature taking the
union compiles and passes (ex-overloads-union.mts); the starter's `!` regex matches
`e!` and `]!` (test run on the starter copy: pass 2, fail 1). No glossary rows.
