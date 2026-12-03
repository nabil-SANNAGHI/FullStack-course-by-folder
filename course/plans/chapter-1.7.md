# Chapter 1.7 Plan — Error Handling, Cancellation & Resource Management

Status: approved (automatic, 2026-12-02)

Written 2026-12-02. Binding for sections 1.7.1-1.7.14. Follows course/plans/part-01.md
(approved, binding: term ownership section 3, allowed-before-taught section 4, example
conventions section 5, lab arc section 6 row 1.7, word budget section 7, versions
section 8) and course/decisions.md (default anatomy mapping, 2026-11-17; "Reproducible
error output", 2026-11-18; "Examples must not import acme-orders code" and "Planning
rules from the Chapter 2.2 review", 2026-11-19; "Section budgets are ceilings from
Chapter 2.4", 2026-11-19; Part 01 plan approved, 2026-12-01; the Chapter 1.2 timing
decision, 2026-12-01; "Section 1.3.14 answer key", 2026-12-02; the Chapter 1.4, 1.5 and
1.6 review resolutions, 2026-12-02, including the check-book rule on prose lines
starting "1. ", the 20 ms timing rule and GUIDE.md section 3 "Shell notation used in
the book"). Shape follows course/plans/chapter-1.6.md. No deviation from the Part
plan; clarifications are listed in section 3.

## 1. Sections

Files live in book/01-javascript-typescript/. Examples live in examples/1.7/, are `.mts`
files run from the repository root with `node examples/1.7/<file>.mts` (Node.js type
stripping; no tsx), and are type-checked by examples/tsconfig.json through
`npm run typecheck:examples`. Example tests are `examples/1.7/*.test.mts` and run with
`node --test <file>`. Files under examples/ never import from acme-orders/ and never
import from another chapter's folder (copy a helper instead). A test file never
imports a module that prints demo output: demo runs live in a separate `*-demo.mts`
file (decision 2026-12-02, 1.3.14), so `node --test` output shows only test lines.

### Toolchain rules (binding)

- Compile errors are produced from examples/1.7/broken/ (excluded from
  typecheck:examples by `*/broken/**`). Its tsconfig.json is a copy of
  examples/1.6/broken/tsconfig.json with the comment naming Chapter 1.7; captured as
  `npx tsc -p examples/1.7/broken | grep '<file-stem>' | fold -s -w 90`, trailing
  spaces removed. The first such command (1.7.3) cites Section 1.5.2 for what broken/,
  `grep` and `fold` do and GUIDE.md section 3 for the shell notation.
- `lib` before the lab (same pattern as Chapter 1.5, decision 2026-12-02): examples
  that call `Error.isError` need lib esnext.error, which acme-orders/tsconfig.json
  gets only in the lab (1.7.8). The 1.7.2 writer adds a temporary override to
  examples/tsconfig.json: `"compilerOptions": { "lib": ["es2025", "esnext.temporal",
  "esnext.disposable", "esnext.error"] }` (the list the lab will set); the lab sets the
  same list in acme-orders/tsconfig.json and removes the override, so the end state is
  the Part plan's (one `lib` line in acme-orders, inherited by examples; web/ and
  examples/tsconfig.react.json keep their own lists). `using`, `Symbol.dispose`,
  `Disposable` and `DisposableStack` already type-check today without any change,
  because @types/node 26.6.6's index.d.ts contains `/// <reference lib=
  "esnext.disposable" />` (probe, section 6); the lab still names esnext.disposable
  explicitly (reason in 1.7.8). Probed 2026-12-02: with the full list, every
  examples/1.*/broken/ tsc output is byte-identical to today's.
- Timing (the Chapter 1.2 and 1.6 rules): real-timer demos print event order only
  (never a duration, never `Date.now()` differences) with delays at least 20 ms apart,
  each run at least five times with identical output (writer logs the count);
  tests and what-ifs that depend on time use node:test `mock.timers` (Section 1.2.7)
  with `apis: ["setTimeout"]`, or `Promise.withResolvers` gates. Simulated latency and
  every sleep or timeout use the global `setTimeout`, so mock timers replace it.
  `AbortSignal.timeout(ms)` is NOT advanced by mock timers (probe: `aborted after
  tick(100): false`), so tests never use it: they build a timeout from an
  `AbortController` and a global `setTimeout` (probe: mockable). Demos of
  `AbortSignal.timeout` use real timers, order only, gaps of 20 ms or more.
- Every example test file is run with `--test-timeout=5000` while writing (an
  un-aborted wait hangs a test). The book's shown commands stay plain `node --test
  <file>` unless the point is the timeout.
- Uncaught errors and unhandled rejections print absolute `file:///` paths and
  `node:internal` frames; never paste them. Show an uncaught error with the 1.6
  two-command capture: `node <file> 2>&1 | grep -E '^(Error|[A-Za-z]+Error|Node\.js)'`
  (writer probes the exact pattern per file) and `node <file> > /dev/null 2>&1; echo
  "exit code: $?"`. Caught errors are printed with `String(error)` (stable). Never
  `console.log` an `Error` object, an error with a `cause`, or an `AggregateError`:
  Node.js prints stacks with paths and `[cause]` blocks (probe). Print `String(error)`,
  `error.name`, `error.code`, `String(error.cause)`, or a cause chain built from those.
- No stack traces in book output except the first line (`error.stack?.split("\n")[0]`
  printed `ValidationError: order has no lines`, probe); frames contain paths.
- Entry points: no top-level `await` and no top-level `await using` (Chapter 1.8). An
  example that needs `await` puts its steps in `async function main(): Promise<void>`
  and ends with `main();` (Section 1.6.4). Plain `using` at module top level is legal
  in a module but not used (scope of a whole module is confusing; use blocks).
- `noUnusedLocals` (acme-orders/tsconfig.json) reports a `using`/`await using` binding
  that is never read: TS6133 "'lease2' is declared but its value is never read." (probe).
  A name starting with `_` is exempt (probe: `_lease` passes). Convention: name a lease
  that is held only for its disposal `_lease`, with a code comment the first time
  (1.7.7) and in the lab.
- TypeScript subset: part-01.md section 4. In this chapter: annotations, `T[]`,
  `readonly T[]`, `interface`/`type` shapes with `readonly` and `?`, string-literal
  unions (error codes), `T | undefined`, `as const`, `import type`, function type
  annotations, classes, `#x`, TS `readonly` fields (Chapter 1.3), type arguments to
  built-in generics (`Promise<void>`, `Map<string, Promise<void>>`,
  `PromiseWithResolvers<void>`), the built-in interfaces `ErrorOptions`, `Disposable`,
  `AsyncDisposable`, `DisposableStack`, `AbortSignal`, `EventTarget` (read as names of
  shapes). `unknown` for catch variables and rejection reasons, checked with
  `instanceof`, `typeof`, `in` and `===`. The Result type is a two-member object union
  of concrete types checked with `if (result.ok)` (part-01.md allowance: "TypeScript
  knows which member you have inside the branch; Chapter 1.10"). `Error.isError(x)`
  narrows like `Array.isArray` (one clause: "inside the `if`, TypeScript treats `x` as
  an `Error`; how a function can tell it that is Chapter 1.12"). Not used: declared
  generics (`function f<T>`, `Result<T, E>`: Chapter 1.11), `as` (other than `as
  const`), `!`, `satisfies`, `keyof`, `typeof` in type positions, utility types
  (`Omit`, `Partial`, `Awaited`), type predicates, `asserts`, overloads, enums,
  namespaces, `declare`, `@ts-` comments, `override` (TS's override modifier; not
  needed without `noImplicitOverride`, avoid it to keep the subset small).
- Tests narrow with plain JavaScript, not with assertion functions: in an
  `assert.rejects`/`assert.throws` validation function, write `if (!(error instanceof
  ImportError)) return false;` then assert fields, or use an object matcher
  (`{ name: "ValidationError", code: "INVALID_INPUT" }`). Do not rely on `assert.ok(x
  instanceof C)` narrowing (an assertion function, Chapter 1.12).
- JavaScript outside this chapter's terms: no `process.on("uncaughtException")` or
  `unhandledRejection` handlers (Chapter 4.8, named once in 1.7.3); no `EventEmitter`
  (Chapter 4.6, named once in 1.7.5); no streams (`stream.destroy`, Chapter 4.4); file
  system only in 1.7.7's realistic example (`node:fs/promises` `open` and
  `node:fs` `mkdtempDisposableSync`, glossed: "Node.js's file API; Chapter 4.5");
  `fetch` only with an already-aborted signal (no network; probe: rejects with
  `AbortError: This operation was aborted`), glossed: "the built-in HTTP client;
  Chapter 4.7"; no `WeakRef`/`FinalizationRegistry` code (Chapter 1.9, named in 1.7.7's
  trade-offs); no top-level await or dynamic `import()` (Chapter 1.8); no Zod (Chapter
  1.12).
- Order data in examples: plain objects shaped like Acme Orders' rows (`{ ref, sku,
  quantity, unitPrice }`, integer minor units, Section 1.4.5), defined in each file.
  Error classes in examples are copies (examples never import acme-orders/): each file
  that needs `AppError` declares a small local version, or imports it from a shared
  examples/1.7/app-error.mts created in 1.7.2 (writer decides and logs; the shared file
  must not print anything).

Mapping: the default from course/decisions.md (2026-11-17): 1.7.1 combines anatomy
items 1 and 2; six core sections; then one section each for anatomy items 4-10 (14
sections). The Part plan's owned terms fall into six topics, one core section each:
errors and error classes (`Error`, subclasses, `cause`, `AggregateError`,
`Error.isError`; 1.7.2), `try`/`catch`/`finally` semantics and `unknown` in catch
(1.7.3), the Result type and error-handling strategy (1.7.4), cancellation with
`EventTarget`, `AbortController` and `AbortSignal` (1.7.5), retry with exponential
backoff (1.7.6), and explicit resource management (1.7.7). Placement: error objects
first, because `try`/`catch` needs something to catch and to inspect; `finally` before
the Result type so that 1.7.4 can contrast both ways of handling failure; cancellation
after them because an abort reason is an error and an abortable function cleans up its
listener and timer on every path; retry after cancellation because a retry's wait must
be abortable and its decision uses the error classes; `using` last, because it
generalizes `finally` (1.7.3), its error case needs `SuppressedError` next to
`AggregateError` (1.7.2), and its realistic case (an async lease) sets up the lab's
lock. Six core sections fit the 6,600 budget as in Chapters 1.4 and 1.6.

| No. | Title | File | Anatomy item | Words (ceiling) |
| --- | --- | --- | --- | --- |
| 1.7.1 | Why this matters, objectives and prerequisites | 1.7.01-why-this-matters.md | 1, 2 | 400 |
| 1.7.2 | Errors: throw, Error objects and error classes | 1.7.02-errors-error-classes.md | 3 (core) | 540 |
| 1.7.3 | try, catch and finally | 1.7.03-try-catch-finally.md | 3 (core) | 520 |
| 1.7.4 | Expected failures as values: the Result type | 1.7.04-result-type.md | 3 (core) | 440 |
| 1.7.5 | Cancellation: AbortController, AbortSignal and EventTarget | 1.7.05-cancellation.md | 3 (core) | 560 |
| 1.7.6 | Retry with exponential backoff | 1.7.06-retry-backoff.md | 3 (core) | 480 |
| 1.7.7 | Explicit resource management: using and await using | 1.7.07-using-resources.md | 3 (core) | 560 |
| 1.7.8 | Guided lab: a cancellable, retrying supplier import with a lock | 1.7.08-lab-reliable-import.md | 4 | 540 |
| 1.7.9 | Common mistakes and debugging clinic | 1.7.09-debugging-clinic.md | 5 | 330 |
| 1.7.10 | Exercises | 1.7.10-exercises.md | 6 | 240 |
| 1.7.11 | Interview questions | 1.7.11-interview.md | 7 | 1,000 |
| 1.7.12 | Self-check quiz | 1.7.12-quiz.md | 8 | 140 |
| 1.7.13 | Summary, cheat sheet and further reading | 1.7.13-summary.md | 9 | 200 |
| 1.7.14 | Answer Key | 1.7.14-answer-key.md | 10 | 700 |
| | Total | | | 6,650 |

Budgets are ceilings (course/decisions.md 2026-11-19): aim for 90-100% of each and do
not use a +10% allowance. Leave slack for review fixes: each writer lands 10-20 words
under the ceiling. Headings count as prose words in scripts/word-count.mjs, including
the `### What if we change it?`, `### Common mistakes`, `### Trade-offs` and
`### Performance, security and testing` headings (11 words per core section); budget
for them. The Answer Key is a floor of 700 and a ceiling of 770. 1.7.10 is 240 (four
starter files, as in 1.4-1.6); 1.7.12 is 140.

Rules learned from the Part 02 reviews and the Chapter 1.1-1.6 reviews, binding here:

- Every core section (1.7.2-1.7.7) gives steps 6, 7, 8 and 9 of the style guide their
  own `###` subsections (`### What if we change it?` included). Step 7 has broken code
  with real output, symptom, diagnosis and fix. A step that does not apply is stated in
  one sentence. Write them fully the first time.
- At most 25% of a section's lines are bullets or tables (further-reading lists exempt,
  decision 2026-12-02). Defined terms are bold at their definition. One table allowed
  in 1.7.2 (built-in error types: which situation throws each, with the book's earlier
  example: `TypeError` Section 1.2.2, `RangeError` the labs, `ReferenceError` Section
  1.1.3, `SyntaxError` from `JSON.parse`, `AggregateError` Section 1.6.5), one in 1.7.3
  (what `finally` does when the `try` block returns, throws, or `finally` itself
  returns or throws), one in 1.7.5 (`abort()`, `AbortSignal.abort()`,
  `AbortSignal.timeout()`, `AbortSignal.any()`: when the signal aborts and its
  `reason`).
- One figure, in 1.7.5: `Figure 1.7.1: One AbortController, many listeners` (fence tag
  `diagram`, ASCII per style guide section 10, at most 90 characters wide): a caller's
  controller and a timeout combined with `AbortSignal.any`, the combined signal passed
  down to a fetch-like call, a sleep and an `addEventListener`; `abort()` fires one
  `abort` event that each of them handles; an arrow to "server work already done:
  not undone".
- Prose lines are at most 90 characters too (review 1.6, finding 5; check-book checks
  code lines only): wrap prose at 90. No prose line may start with `1. ` or `1) ` while
  it continues a paragraph (check-book enforces this); re-wrap such a line.
- Every syntax form, built-in API and jargon word gets an inline explanation (a clause
  or a code comment) at its first use in the chapter, unless an earlier section already
  explained it (then cross-reference the section). The list, with where each first
  appears, is in "Inline explanations" below; the writer of each section checks it
  before writing and glosses anything new it introduces that is not in the list (plain
  words included, also inside code comments: review 1.6, finding 3).
- Terms owned by later chapters are not used without an inline explanation and a
  forward reference: modules beyond `import`/`export`, top-level `await` and top-level
  `await using` (1.8); garbage collection, memory leaks through listeners and maps,
  `WeakRef`/`FinalizationRegistry`, benchmarks (1.9); literal types, narrowing,
  discriminated unions, `never` (1.10: the Result type's `if (result.ok)` is the one
  allowed line); generics, `Result<T, E>`, utility types (1.11: the lab's `retry` and
  the examples' Result types are concrete "until Chapter 1.11 makes them generic");
  type guards, assertion functions, trust boundary, runtime validation, "parse, don't
  validate", `lib`/tsconfig (1.12: one line each; `lib` one line in the lab, as in
  1.5.7). From later Parts: event-loop phases (4.1); streams (4.4); file system (4.5);
  `EventEmitter`, `AsyncLocalStorage` (4.6); `fetch` and HTTP clients (4.7);
  process-level error handlers, logging and error strategy (4.8); graceful shutdown
  on signals such as Ctrl+C (4.11); Express and NestJS error handling (5.2, 5.5);
  connection pools (6.9); database locks and idempotency (6.7); Redis locks (6.12);
  HTTP status codes and `Retry-After` (7.1); error responses, idempotency keys (7.3);
  reliability policy: timeouts, retry budgets, jitter policy, circuit breakers (9.6);
  observability (9.7); test doubles and spies (10.2).
- Exercises that ask the reader to fix or extend existing code name a starter file
  under examples/1.7/exercises/ (review 1.1, item 10); see 1.7.10.
- Solution and lab test files never import modules that print demo output; quiz and
  Answer Key answers cite saved files only, never deleted probes (reviews 1.3 and 1.4).
- Interview answers are sized so ten callouts fit 1,000 words (1.7.11).
- Facts about editions, stages and support are verified on the day against
  tc39/proposals finished-proposals.md and README.md, tc39.es/ecma262 (draft and
  introduction), MDN (including Baseline), nodejs.org/api (history tables) and the
  TypeScript lib files and release notes, and stated with the source; never from
  memory (review 1.4, findings 1 and 12). Every results line quoted in prose comes from
  a saved file's real run.
- Behavior claims are backed by runs whose output shows them, or by the ECMAScript
  specification, the DOM Standard (through MDN) or nodejs.org in the writer's own words
  when they cannot be shown (say so). Shell commands follow GUIDE.md section 3.
- Earlier-chapter and Part 02 consistency (grep of "Chapter 1.7" and "Section 1.7" in
  book/ on 2026-12-02, including references wrapped across lines: none found wrapped;
  every promise below is picked up with a back-reference):
  - "`throw` stops the function; Chapter 1.7" and "error classes are Chapter 1.7"
    (Sections 1.1.7, 1.1.8, 1.2.8, 1.3.2, 1.3.4, 1.3.5, 1.3.7, 1.3.8, 1.4.3, 1.4.8 lab
    comment, 1.5.5, 1.5.12): 1.7.2 defines `throw` (any value; unwinds the call stack,
    Section 1.6.2, to the nearest `catch`; uncaught, it ends the script with exit code
    1) and error classes; it names those labs' `RangeError`s as the pattern being
    generalized.
  - Section 1.2.2 ("a `TypeError`, the error for using a value the wrong way (Chapter
    1.7)"): 1.7.2's table row for `TypeError` cites the `reduce` example.
  - Section 1.3.4 ("Error subclasses (`extends Error`) are Chapter 1.7's") and the
    glossary row `extends`/`super` ("error subclasses are Chapter 1.7's"): 1.7.2 writes
    `class AppError extends Error` with `super(message, options)` and back-references
    Section 1.3.4. The 1.7.2 writer changes the row's "Chapter 1.7's" to "Section
    1.7.2's" (reference fix).
  - Section 1.3.8 (order.mts header comment "Plain Error and RangeError become coded
    error classes in Chapter 1.7." and the closing paragraph "Plain errors become coded
    error classes in Chapter 1.7"): the lab meets this at the boundary: `toOrder`
    wraps whatever `Order` and `parseMoney` throw in a coded `ValidationError` with the
    original as `cause`; order.mts keeps built-in `RangeError`/`Error` (the right types
    for a bad argument and a wrong state; its tests and callers stay unchanged). The
    lab text says this in one sentence with a back-reference to Section 1.3.8. The
    Part 01 review rewords the 1.3.8 comment and paragraph to "are wrapped in coded
    error classes at the import boundary (Section 1.7.8)" (logged for the review in
    course/decisions.md; not changed now).
  - Sections 1.1.3 ("`try`/`catch` runs the `catch` block when code throws; Chapter
    1.7"), 1.6.2 (code comment "full rules Chapter 1.7") and 1.6.4 ("the statement's
    full rules: Chapter 1.7") and the glossary row `async`/`await` ("`try`/`catch`,
    Chapter 1.7"): 1.7.3 gives the full rules, including `await` inside `try` and
    `return await`. The 1.7.3 writer changes that row's "Chapter 1.7" to "Section
    1.7.3".
  - Sections 1.5.5 and 1.5.10 ("A generator that must release something on early exit
    uses `finally`, a block that runs however its code exits (Chapter 1.7)"): 1.7.3
    shows a generator's `finally` running on `break` (probe: `got 1`, `sync generator
    cleanup`; the async generator printed `async generator cleanup`); 1.7.7 adds that
    iterators are disposable (probe: `using it = g` ran the generator's `finally`).
  - Section 1.3.14 (Answer Key: `runPlugin` with `try`/`finally`, "errors: Chapter
    1.7"): 1.7.3 cites it as an earlier `finally` the reader has seen; 1.7.7's
    trade-offs name it as a `DisposableStack` candidate (one clause).
  - Section 1.6.3 ("`finally`, run on either outcome, is Chapter 1.7's"): 1.7.3
    defines `Promise.prototype.finally` (passes the value or rejection through; probe
    `finally keeps value 1`, `still rejected Error: p`).
  - Sections 1.6.5, 1.6.13 and 1.6.14 and the glossary row `Promise.all` ...
    ("stopping them is cancellation, Chapter 1.7"; "`AggregateError` ... (its `errors`
    array; Chapter 1.7)"; "race ... does not stop the loser (Chapter 1.7)"): 1.7.2
    defines `AggregateError` (back to `Promise.any`, Section 1.6.5); 1.7.5 defines
    cancellation and shows a timeout that stops the slow work when the work honors a
    signal, unlike the `race` timeout of Section 1.6.5. The 1.7.5 writer changes the
    row's "cancellation, Chapter 1.7" to "Section 1.7.5" and the 1.7.2 writer its
    "`errors` array; Chapter 1.7" to "Section 1.7.2".
  - Section 1.6.7 ("A reusable lock (one caller at a time) is Chapter 1.7's lab";
    "stopping them is cancellation (Chapter 1.7)"), Section 1.6.14 (same two promises)
    and the glossary row "race condition" ("a lock is Chapter 1.7"): the lab's
    `KeyedLock` is that lock (per key, promise chain as in the 1.6.10 reserve-stock
    solution, released with `await using`). The lab writer changes the row's
    "Chapter 1.7" to "Section 1.7.8".
  - Section 1.6.8 ("A failure stops the import but neither cancels the saves in flight
    nor reports which orders were saved; cancellation, retry and a partial-failure
    report are Chapter 1.7's"): the lab delivers exactly these three.
  - Section 1.2.9 ("The browser's `addEventListener` (Chapter 1.7) has the same trap
    with `removeEventListener`"): 1.7.5 defines `EventTarget`/`addEventListener`,
    states the same-reference rule with a back-reference, and shows the `signal`
    option as the way around it.
  - Section 2.4.2 ("Passing an `AbortSignal` (see Chapter 1.7) to `addEventListener`
    lets one `abort()` remove every listener tied to it"): 1.7.5 shows exactly this
    (probe: two listeners, `dispatch after abort` printed no listener output).
  - Section 2.4.3 ("`AbortPanel` uses an `AbortController` (see Chapter 1.7): setup
    passes its `signal` to the API, cleanup calls `abort()`, and the API rejects with
    an `AbortError`"): 1.7.5 defines the default reason as a `DOMException` named
    `AbortError` (probe `AbortError: This operation was aborted`, `name` `AbortError`).
  - Section 2.6.3 ("pass `signal` on so abandoned requests abort (Chapter 1.7)"):
    1.7.5's "cancellation is cooperative: pass the signal down" is the rule; one
    clause names TanStack Query's `signal` as an instance.
  - Section 2.8.3 ("react.dev's `AbortController` pattern (Chapter 1.7), which warns
    that aborting does not undo a server-side change"): 1.7.5 shows it with a fake
    server (examples/1.7/abort-not-undo.mts: the client prints its `AbortError`, then
    the server logs the order it created anyway).
  - Section 2.6.3 ("By default a failed query retries three times in the browser ...
    with growing delays") and the glossary row "mutation" ("not retried by default"):
    1.7.6 names both as the library form of backoff and of "retry only idempotent
    operations", with back-references; no redefinition.
  - Sections 2.4.1, 2.6.1, 2.7.1 and 2.8.1 (prerequisites: "errors (Chapter 1.7)",
    "`AbortController` (Chapter 1.7)"): 1.7.2-1.7.5 teach these; nothing
    React-specific is added. Error boundaries (Section 2.7.3) are named once in 1.7.3's
    trade-offs as React's catch at a boundary.

### Inline explanations (first use in the chapter)

| Item | First use | Explanation (gist) |
| --- | --- | --- |
| operational failure vs bug | 1.7.1 | plain words: a failure the program should expect (the supplier is down, a row is malformed) versus a mistake in the code (a typo, reading `undefined`); defined in 1.7.4 |
| transient failure | 1.7.1 | plain words: one that may succeed if tried again (a timeout, a 503); 1.7.6 |
| `throw` | 1.7.2 | owned (with Error): throws any value; unwinds the call stack (Section 1.6.2) to the nearest `catch` |
| unwinding | 1.7.2 | plain words: each function on the stack stops in turn, from the top, until one has a `catch` |
| uncaught exception | 1.7.2 | plain words: a throw no `catch` handles; Node.js prints it and exits with code 1 (two-command capture); process-level handlers Chapter 4.8 |
| Error object: `name`, `message`, `stack` | 1.7.2 | owned; `stack` is not in ECMAScript but every engine has it; its first line is `name: message` |
| `Error.captureStackTrace`, `Error.stackTraceLimit` | 1.7.2 | named only: V8 extras (`typeof` printed `function`, limit `10`); not standard (TC39 lists `Error.captureStackTrace` as a proposal, README.md) |
| built-in error types | 1.7.2 | the table (section 1 rules) |
| error class (subclass), `name` field | 1.7.2 | owned; a `name = "ValidationError"` field makes `String(error)` print the class name (without it: `Error: x`, probe) |
| error code | 1.7.2 | plain words: a stable string such as `"INVALID_INPUT"` that code checks instead of the message, which may change; a string-literal union (part-01.md section 4) |
| `cause`, `ErrorOptions` | 1.7.2 | owned; `new Error(message, { cause })`; an own, non-enumerable property (probe: `Object.keys` `[]`); `ErrorOptions` is lib's name for `{ cause?: unknown }` |
| error chain (cause chain) | 1.7.2 | plain words: each wrapper keeps the error it wraps in `cause`, so a log can walk from the symptom to the root |
| `AggregateError`, `errors` | 1.7.2 | owned; `new AggregateError(errors, message)`; `String` printed `AggregateError: 2 failed`; back to `Promise.any` (Section 1.6.5) |
| `Error.isError` | 1.7.2 | owned; true for real error objects, also from another realm (probe: a `vm` context's error: `Error.isError` `true`, `instanceof Error` `false`); false for look-alikes |
| realm | 1.7.2 | plain words: a separate set of built-ins (another `vm` context, an iframe); its `Error` is a different class |
| `node:vm` `runInNewContext` | 1.7.2 | named only if the realm what-if is shown: "runs code with its own built-ins"; otherwise state the realm case from MDN |
| `DOMException` | 1.7.2 | named in the table: the Web platform's error class; `abort()`'s default reason (1.7.5); `instanceof Error` is `true` in Node.js 26 (probe) |
| `try`/`catch`/`finally` | 1.7.3 | owned |
| catch binding `unknown`, `useUnknownInCatchVariables` | 1.7.3 | owned ("`unknown` in catch"); part of `strict` since TypeScript 4.4 (tsconfig reference); TS18046 "'error' is of type 'unknown'." (probe) |
| optional catch binding `catch { ... }` | 1.7.3 | ES2019 (specification introduction): no variable when the error is not used |
| rethrow | 1.7.3 | plain words: `throw error` inside `catch` passes on what this code cannot handle |
| `Promise.prototype.finally` | 1.7.3 | owned with `finally`; probes in the 1.7.3 entry |
| `return await` | 1.7.3 | inside `try`, `return promise` leaves before the promise settles, so `catch` and `finally` miss its rejection; `return await promise` waits there (probe) |
| completion (normal, return, throw, break, continue) | 1.7.3 | plain words: the ways a block can end; `finally` runs for each (probe: `loop finally 2` after `continue`) |
| error boundary | 1.7.3 | back to Section 2.7.3 (React's catch at a boundary), one clause |
| fail open vs fail closed | 1.7.3 | plain words: when a check itself fails, allowing the action (open) or refusing it (closed); security paragraph |
| Result type, `ok` | 1.7.4 | owned; a concrete two-member union; `if (result.ok)` one line (Chapter 1.10); generic form Chapter 1.11 |
| errors as values | 1.7.4 | owned with Result type |
| boundary (error translation) | 1.7.4 | plain words: the edge where your code meets another system or layer; translate errors there (wrap with `cause`) |
| trust boundary, "parse, don't validate" | 1.7.4 | named only, Chapter 1.12 |
| `safeParse` | 1.7.4 | named only: Zod's Result-like return (Section 2.8.6; Chapter 1.12) |
| `EventTarget`, `Event`, `addEventListener`, `removeEventListener`, `dispatchEvent` | 1.7.5 | owned (row "EventTarget and `addEventListener`"); the DOM Standard's event API, global in Node.js since v15 |
| listener options `once`, `signal` | 1.7.5 | owned with `addEventListener`; `{ signal }` removes the listener when the signal aborts (probe) |
| `AbortController`, `abort(reason?)` | 1.7.5 | owned; second `abort()` does nothing (probe: one event) |
| `AbortSignal`: `aborted`, `reason`, `throwIfAborted()`, `abort` event | 1.7.5 | owned |
| `AbortSignal.abort()`, `.timeout(ms)`, `.any(signals)` | 1.7.5 | owned; the table |
| `TimeoutError` | 1.7.5 | the `DOMException` name `AbortSignal.timeout` uses: `TimeoutError: The operation was aborted due to timeout` (probe) |
| cancellation, cooperative cancellation | 1.7.5 | owned (cancellation); plain words: nothing is stopped from outside; each function checks the signal or passes it on |
| `fetch(url, { signal })` | 1.7.5 | the built-in HTTP client (Chapter 4.7); with an aborted signal it rejects at once (probe) |
| `getEventListeners` (node:events) | 1.7.9 | Node.js helper that lists an event target's listeners (Chapter 4.6), used to count them |
| retry, exponential backoff | 1.7.6 | owned (row "retry with exponential backoff (code level)") |
| permanent failure | 1.7.6 | plain words: one that fails the same way every time (invalid input, 401/403) |
| idempotent | 1.7.6 | back to Section 1.2.5; idempotency key named: Chapter 7.3 |
| backoff cap, attempt limit | 1.7.6 | plain words: the longest wait allowed; the most tries allowed |
| jitter, thundering herd | 1.7.6 | plain words: a random part of each delay, so clients that failed together do not retry together (the herd); policy Chapter 9.6 |
| amplification (retry storm) | 1.7.6 | plain words: retries at several layers multiply (3 layers x 3 tries = 27 calls) |
| `Retry-After`, circuit breaker, retry budget | 1.7.6 | named only: Chapters 7.1 and 9.6 |
| resource (to release) | 1.7.7 | plain words: something held that must be given back: an open file, a connection, a lock, a listener, a timer |
| explicit resource management, `using`, `await using` | 1.7.7 | owned |
| disposable, `Symbol.dispose`, `Symbol.asyncDispose`, `Disposable`, `AsyncDisposable` | 1.7.7 | owned with the row; well-known symbols as in Section 1.4.2 |
| dispose order (reverse) | 1.7.7 | probe: `open a`, `open b`, `work`, `close b`, `close a` |
| `SuppressedError`, `error`, `suppressed` | 1.7.7 | the error that keeps both: `error` is the disposal error, `suppressed` the body's (probe) |
| `DisposableStack` (`use`, `defer`, `adopt`, `move`, `dispose`), `AsyncDisposableStack` | 1.7.7 | owned (`DisposableStack`); `move()` hands resources to a new stack (probe: `stack disposed after move: true`, then `deferred 2`, `deferred 1`) |
| `FileHandle`, `open` (node:fs/promises), `mkdtempDisposableSync` (node:fs) | 1.7.7 | Node.js file API (Chapter 4.5); `FileHandle` has `[Symbol.asyncDispose]` (added v20.4.0, stable since v24.2.0), `mkdtempDisposableSync` (v24.4.0) removes its folder on dispose (nodejs.org/api/fs.html) |
| `os.tmpdir()`, `path.join` | 1.7.7 | one clause each: the system's temporary folder; joins path parts |
| lease | 1.7.7 | plain words: proof that you hold something for now; giving it back releases it |
| lock (mutex), per-key lock | 1.7.8 | plain words: one holder at a time; per key: one holder per key, other keys run in parallel; back to Section 1.6.7 |
| supplier id | 1.7.8 | the key for the import lock (one run per supplier at a time) |
| `--test-timeout` | 1.7.9 | back to Section 1.6.9 |

### 1.7.1 Why this matters, objectives and prerequisites

- File holds `# Chapter 1.7 — Error Handling, Cancellation & Resource Management`, the
  `::: version` box (section 5), then `## 1.7.1 Why this matters, objectives and
  prerequisites`.
- Scenario (realistic, no real company named; no code): Acme Orders' nightly supplier
  import from Chapter 1.6, in its second week. (a) The supplier's API was down for a
  minute; the import failed on page 3 and the whole night's orders waited until a
  person ran it again by hand, though a retry a few seconds later would have worked.
  (b) The on-call log said only `Error: import failed`: the wrapper had dropped the
  original error, so nobody knew which order or what went wrong. (c) A `catch` that
  returned "no orders" for any error hid a typo bug for three days. (d) An operator
  stopped a run that was going wrong, yet its saves kept going for minutes, and the
  next scheduled run started while the first was still saving, so the two runs
  overlapped. (e) After a failed export, a temporary file and a database connection
  stayed open, because the cleanup line came after the failing line. Motivates error
  classes and `cause` (1.7.2), `try`/`catch`/`finally` (1.7.3), errors as values and
  where to catch (1.7.4), cancellation (1.7.5), retry with backoff (1.7.6), `using`
  (1.7.7) and the lab (1.7.8). Operational failure and transient failure glossed in
  plain words (table). No timing figures.
- Objectives (7, one line each, bare section numbers): throw and design error classes
  with codes and causes (1.7.2); predict what `try`/`catch`/`finally` do on every exit
  path and handle `unknown` catch values (1.7.3); choose between throwing and
  returning a Result, and translate errors at boundaries (1.7.4); make async work
  cancellable with `AbortController` and `AbortSignal` (1.7.5); retry transient
  failures with capped exponential backoff, safely (1.7.6); release resources on every
  path with `using`, `await using` and `DisposableStack` (1.7.7); make Acme Orders'
  import cancellable, retrying and locked per supplier (1.7.8).
- Prerequisites: Chapter 1.1 (closures, Section 1.1.5; node:test, Section 1.1.7),
  Chapter 1.2 (callbacks, Section 1.2.2; idempotent and side effects, Section 1.2.5;
  `setTimeout` and `mock.timers`, Section 1.2.7; injected dependencies, Section
  1.2.8), Chapter 1.3 (classes and `extends`/`super`, Section 1.3.4; `#x`, Section
  1.3.5; the `Order` class, Section 1.3.8), Chapter 1.4 (symbols, Section 1.4.2),
  Chapter 1.5 (iterator protocol and `return()`, Section 1.5.4; generators, Section
  1.5.5), Chapter 1.6 (the event loop, Section 1.6.2; promises, Section 1.6.3;
  `async`/`await` and unhandled rejections, Section 1.6.4; combinators, Section 1.6.5;
  race conditions, Section 1.6.7; the batch import, Section 1.6.8), Node.js 26 and the
  repository set up (GUIDE.md).
- Terms defined: none. Examples: none.

### 1.7.2 Errors: throw, Error objects and error classes

- Motivation: scenario (b) and (c); every lab so far has thrown `RangeError` with a
  one-line gloss ("`throw` stops the function; Chapter 1.7") and Section 1.3.4 left
  error subclasses here. A caller cannot react well to "something went wrong": it needs
  to know what kind of failure, whether retrying helps, and what caused it.
- Intuition: an incident report form: a category box (the class and the code), a
  description (the message), where it happened (the stack), and "see attached report"
  stapled to it (the cause).
- Definitions and internals:
  - `throw` (defined with the row "`Error` and subclasses ..."): any value can be
    thrown; it unwinds the call stack (Section 1.6.2) to the nearest `catch`;
    uncaught, Node.js prints it and exits with code 1 (examples/1.7/uncaught.mts, the
    two-command capture; the writer probes the grep pattern). Inside an `async`
    function a throw becomes a rejection (back to Section 1.6.4).
  - **Error** objects: `name`, `message`, `stack` (first line only printed); built-in
    error types (the table); `DOMException` named.
  - **error class** (subclass): `class AppError extends Error` with a `name` field, a
    `readonly code` from a string-literal union and `super(message, options)` (back to
    Section 1.3.4); `instanceof` works along the prototype chain (probe `true true
    true` for `ValidationError`/`AppError`/`Error`).
  - **`cause`** (defined here): `new Error(message, { cause })` records the error that
    caused this one; non-enumerable own property; `"cause" in error` is `false` when no
    options are passed (probe) but `true` for `{ cause: undefined }` (probe: own
    property with value `undefined`), so a wrapper passes options only when it has a
    cause.
  - **`AggregateError`** (defined here): several errors in one, `errors` array;
    `Promise.any` uses it (Section 1.6.5); probe `AggregateError: 2 failed 2 [ 'Error:
    a', 'TypeError: b' ]`.
  - **`Error.isError(value)`** (defined here): ES2026; true for genuine error objects,
    including ones from another realm, false for look-alike plain objects (probe:
    `true false true false` for `new Error()`, a `{ name, message }` object, a `vm`
    context's error, and that error's `instanceof Error`). Needs lib esnext.error
    (toolchain rules: temporary examples override from this section).
  - Throwing non-errors: allowed, but there is no stack and `instanceof Error` fails
    (probe `string false plain string`); opinion with reason: always throw `Error`
    objects.
- Smallest example: examples/1.7/error-basics.mts: a built-in `RangeError`, its `name`,
  `message` and first stack line, a thrown string caught and inspected, an
  `AggregateError` (probe outputs in section 6).
- Realistic: examples/1.7/error-classes.mts: `AppError` (code, `retryable`) and
  `ValidationError`; `parseUnitPrice(text)` throws `RangeError` (as Chapter 1.4's
  `parseMoney` does); `parseSupplierLine` wraps it in `ValidationError("line 3 of
  S-1002 is invalid", { cause })`; the caller prints a cause chain (`ValidationError:
  ... <- RangeError: ...`) by walking `cause` with an `instanceof Error` check, and
  branches on `error.code`. Plus `Error.isError` on a look-alike object.
- What-ifs: a subclass without the `name` field prints `Error: x` (probe); throwing a
  string (no stack); `instanceof` versus `Error.isError` across realms (probe, or state
  from MDN if `vm` needs too much explanation; writer decides and logs); `new
  Error("x", { cause: undefined })` creates `cause` (probe).
- Mistake (step 7): scenario (b): a wrapper that drops the original:
  `catch (error) { throw new Error("import failed"); }`; examples/1.7/lost-cause.mts
  prints only `Error: import failed` and `cause: undefined`; diagnosis: the new error
  replaced the old one and nothing kept it; fix: `{ cause: error }` and print the
  chain (`Error: import failed <- RangeError: not a decimal amount: "12,50"`; the
  writer probes the exact text with the copied `parseMoney`-like parser).
- Trade-offs: a class per kind of failure (instanceof, extra fields) versus one class
  with a `code` (codes survive JSON, logs and process boundaries; subclasses do not);
  the book uses both: a few classes, each with a code; keep the hierarchy shallow;
  messages for humans, codes for code.
- Performance/security/testing: creating an `Error` records a stack (do not use
  exceptions as ordinary control flow in hot loops; no timing, Chapter 1.9); security:
  never send `stack`, `cause` or internal messages to clients (paths and internals
  leak; error responses: Chapter 7.3); testing: `assert.throws(fn, { name, code })`
  object matchers test the code, not the message text.
- Terms defined: `Error` and subclasses (error class); `cause`; `AggregateError`;
  `Error.isError`. Glossary: `extends`/`super` row reference fix; `Promise.all` row
  ("`errors` array; Chapter 1.7" -> "Section 1.7.2").
- Examples: error-basics.mts, uncaught.mts, error-classes.mts, error-what-ifs.mts,
  lost-cause.mts (writer may merge and log); examples/tsconfig.json temporary `lib`
  override.

### 1.7.3 try, catch and finally

- Motivation: scenario (c) and (e); the promises of Sections 1.1.3, 1.5.5, 1.6.3 and
  1.6.4; cleanup that must run whether the work succeeded or failed.
- Intuition: a kitchen rule: whatever happens to the dish (served, burnt, sent back),
  the stove is turned off before the cook leaves the station (`finally`); only someone
  who can fix the dish should take the complaint (`catch`).
- Definitions and internals:
  - **`try`/`catch`/`finally`** (defined here; row "`try`/`catch`/`finally`
    semantics; `unknown` in catch"): `catch` runs if the `try` block throws (or an
    awaited promise rejects, Section 1.6.4); `finally` runs on every completion:
    normal end, `return`, `throw`, `break`, `continue` (probes: `f: finally runs before
    the caller gets the value` then `from try`; `loop finally 2` after `continue`);
    the table (section 1 rules): a `return` in `finally` replaces the returned value
    (probe `from finally`; tsc accepts it, linters flag it), a `throw` in `finally`
    replaces the original error (probe `Error: cleanup failed`; sets up
    `SuppressedError` in 1.7.7), changing a returned variable in `finally` does not
    change the value already returned (probe `n changed to 2` then `1`).
  - **`unknown` in catch** (defined here): under `strict` the catch variable is
    `unknown` (TypeScript 4.4's `useUnknownInCatchVariables`); reading `.message`
    directly is TS18046 (broken/catch-unknown.mts, the chapter's first broken/
    command); inspect with `instanceof` (subclasses first), then `String(error)` for
    the rest; rethrow what you do not handle; optional catch binding.
  - `Promise.prototype.finally(fn)` (ES2018): runs on either outcome, passes the value
    or the rejection through, ignores `fn`'s return value (probes `promise finally`,
    `still rejected Error: p`, `finally keeps value 1`).
  - `try`/`catch` around `await` (back to Section 1.6.4) and `return await` (step 7).
  - Generators: `finally` runs when a consumer stops early (probes for sync and async
    generators; back to Sections 1.5.5 and 1.6.6); Section 1.3.14's `runPlugin` named
    as a `finally` the reader has seen.
- Smallest example: examples/1.7/finally-order.mts: the probe's `f`, `g`, `counter`
  and loop cases (order log, deterministic).
- Realistic: examples/1.7/export-cleanup.mts: an export that opens a fake connection
  (a counter of open connections, printed), writes rows, and closes it in `finally`;
  run once successfully and once with a row that throws: both runs end with `open
  connections: 0`; the failing run's `catch` at the caller prints the wrapped error
  (`cause`, 1.7.2). A second function shows `Promise.prototype.finally` resetting a
  "busy" flag.
- What-ifs: `return` in `finally`; `throw` in `finally` (original lost); `catch`
  without a binding; a generator's `finally` on `break` (probe).
- Mistake (step 7): `return promise` inside `try` without `await`: examples/1.7/
  return-without-await.mts: an `async` function whose `catch` should turn a failed
  lookup into a default; the probe printed `try without await: Error: escaped` (the
  rejection escaped the `catch`); symptom: the fallback never runs and the caller sees
  the raw error; diagnosis: `return promise` leaves the `try` before the promise
  settles; fix: `return await promise` (writer probes the fixed output). tsc is silent
  (probe: no error).
- Trade-offs: catch where you can act (retry, default, translate), otherwise let it
  propagate to a boundary that logs and reports (a request handler, a job runner;
  Express/NestJS error handling Chapters 5.2 and 5.5; process-level handlers Chapter
  4.8; React's error boundaries Section 2.7.3); a catch-all is a bug magnet (scenario
  c); `finally` versus `using` (1.7.7).
- Performance/security/testing: no timing claims (Chapter 1.9); security: a catch that
  turns any failure into "allowed" fails open (example: a permission check that
  returns `true` when the permission service throws); fail closed; testing: test the
  failure path (`assert.throws`/`assert.rejects` with matchers) and that cleanup ran
  (a counter back to 0).
- Terms defined: `try`/`catch`/`finally` semantics; `unknown` in catch. Glossary:
  `async`/`await` row reference fix ("Chapter 1.7" -> "Section 1.7.3").
- Examples: finally-order.mts, export-cleanup.mts, finally-what-ifs.mts,
  return-without-await.mts, broken/catch-unknown.mts, broken/tsconfig.json.

### 1.7.4 Expected failures as values: the Result type

- Motivation: scenario (a) and (c); a CSV upload of 500 order lines should report
  every bad line, not stop at the first; some failures are part of the normal flow
  and callers must not forget them.
- Intuition: a delivery slip: "delivered" or "not delivered: nobody home", handed to
  you every time, versus a fire alarm that interrupts everyone (an exception).
- Definitions and internals:
  - operational failure versus bug (plain words, from 1.7.1, now defined in prose, no
    glossary row unless the writer adds one and logs it): expected failures are part of
    the result; bugs should crash loudly.
  - **Result type** (defined here; row "Result type (errors as values)"): a two-member
    object union with concrete types, for example `type LineResult = { readonly ok:
    true; readonly line: OrderLine } | { readonly ok: false; readonly error:
    ValidationError }`; `if (result.ok)` (one line: TypeScript knows which member you
    have inside the branch; Chapter 1.10); generic `Result<T, E>` is Chapter 1.11's.
    `Promise.allSettled`'s `{ status }` objects (Section 1.6.5) are a built-in Result
    shape; Zod's `safeParse` (Section 2.8.6) another (Chapter 1.12).
  - When to throw and when to return: throw for bugs and for failures the immediate
    caller cannot handle; return a Result for expected outcomes the caller must
    decide on; collect many failures and, when the caller wants an exception, throw
    one `AggregateError` (1.7.2).
  - Translate at boundaries: wrap a lower layer's error in your own class with `cause`
    (1.7.2) where your code meets another system; trust boundary and "parse, don't
    validate" named (Chapter 1.12).
- Smallest example: examples/1.7/result-basics.mts: `parseQuantity(text): QuantityResult`
  printing both branches (`ok 3`, `error ValidationError: quantity must be a positive
  integer, got "-1"`; writer probes).
- Realistic: examples/1.7/csv-lines.mts: parses five CSV lines (`sku,quantity,price`),
  returns one Result per line, prints a report (`3 ok, 2 failed: line 2 ..., line 5
  ...`), then `requireAll(results)` throws an `AggregateError` with the two
  `ValidationError`s when a caller needs all-or-nothing (printed with `String` and
  `errors.length`).
- What-ifs: reading `result.line` without checking `ok` (broken/result-unchecked.mts;
  writer probes the tsc code and message, expected TS2339); throwing instead (only the
  first bad line is reported); returning `undefined` for failure (the reason is lost).
- Mistake (step 7): an ignored Result: `markShipped(order)` returns a Result and the
  caller does not look at it; examples/1.7/ignored-result.mts prints `shipped: 2` while
  one of the two failed; tsc is silent about an unused return value (probe); fix: check
  `ok`, or throw when every caller must stop (the choice rule above).
- Trade-offs: exceptions (propagate automatically, invisible in the signature, carry a
  stack) versus Results (visible in the type, force a decision at each step, more
  code, no stack unless the error inside is an `Error`); mixing them: a Result's error
  is an `Error` instance with a code, so it can be thrown later unchanged.
- Performance/security/testing: expected failures need no stack walk (a Result can
  still hold an `Error`; no timing claims); security: separate the message for users
  from internal details (codes; Chapter 7.3); testing: Results are plain data,
  `assert.deepEqual` on the whole object, and one test per branch.
- Terms defined: Result type (errors as values).
- Examples: result-basics.mts, csv-lines.mts, ignored-result.mts,
  broken/result-unchecked.mts.

### 1.7.5 Cancellation: AbortController, AbortSignal and EventTarget

- Motivation: scenario (d); Sections 1.6.5 and 1.6.7 left work running after
  `Promise.all` rejected and after a `race` timeout; Part 02 already passed signals
  (Sections 2.4.2, 2.4.3, 2.6.3, 2.8.3) and promised this section; Section 1.2.9's
  `removeEventListener` trap.
- Intuition: the stop cord on a bus: anyone given the cord (the controller) can pull
  it; everyone listening for the bell (the signal) stops what they are doing; a parcel
  already delivered is not taken back (the server's work is not undone).
- Definitions and internals:
  - **EventTarget** and **`addEventListener`** (defined here; row "EventTarget and
    `addEventListener` (incl. the `signal` option)"): an object that delivers named
    events to listeners; `dispatchEvent(new Event("ping"))`; `removeEventListener`
    needs the same function reference (Section 1.2.9); options `{ once: true }` and
    `{ signal }` (probe: `ping 1`, `ping 2`, `once`, then nothing after abort). From
    the DOM Standard, not ECMAScript; global in Node.js (since v15.0.0, stable since
    v15.4.0, nodejs.org/api/globals.html). `EventEmitter` is Node's older API (Chapter
    4.6), one clause.
  - **`AbortController`** and **`AbortSignal`** (defined here; row "`AbortController`;
    `AbortSignal` (`timeout`, `any`); cancellation"): the controller owns `abort(reason?)`;
    the signal is the read side passed to others: `aborted`, `reason`,
    `throwIfAborted()`, the `abort` event (fires once; second `abort()` ignored,
    probe). Default reason: `DOMException` `AbortError: This operation was aborted`
    (probe; matches Section 2.4.3); a custom reason is kept as given (probe `Error: user
    cancelled`). Static `AbortSignal.abort()`, `AbortSignal.timeout(ms)` (reason
    `TimeoutError: The operation was aborted due to timeout`, probe) and
    `AbortSignal.any([a, b])` (aborts with the first reason, probe). The table.
  - **cancellation** (defined here): asking work to stop early; cooperative: a
    function honors a signal only if it checks it or passes it on (`fetch` does:
    probe; TanStack Query's `signal`, Section 2.6.3). Writing an abortable function:
    check `throwIfAborted()` first, listen with `{ once: true }`, on abort clear the
    timer and reject with `signal.reason`, and remove the listener when the work
    finishes (clinic item 3). Aborting does not undo work already done elsewhere
    (Section 2.8.3; examples/1.7/abort-not-undo.mts).
  - Figure 1.7.1 (section 1 rules). The table (allowed).
- Smallest example: examples/1.7/abort-basics.mts: controller, listener, `abort()`
  twice, reason printed, custom reason, `throwIfAborted`, `EventTarget` with `{ signal
  }` and `{ once }` (probe output in section 6).
- Realistic: examples/1.7/cancel-import.mts: an abortable `sleep(ms, signal)` and a
  fake `fetchPage(page, signal)` (40 ms each, global `setTimeout`); a loop over 5
  pages; the user's controller aborts at 100 ms; prints `page 1`, `page 2`, `stopped:
  AbortError: This operation was aborted` (order only; pages 40 ms apart and the abort
  20 ms from the nearest page end; run five times); then `AbortSignal.any([user,
  AbortSignal.timeout(60)])` for a per-call timeout that prints `TimeoutError` (real
  timers, order only). examples/1.7/abort-not-undo.mts: the fake server creates
  `A-1001` after 40 ms; the client aborts at 20 ms; prints `client: AbortError ...`
  then `server: created A-1001` (order only).
- What-ifs: `AbortSignal.timeout` under `mock.timers` does not abort (probe; tests use
  a controller plus the global `setTimeout`, examples/1.7/abort-timeout.test.mts with
  both cases); aborting before the call starts (`throwIfAborted` rejects at once);
  `fetch` with an aborted signal (probe, no network); `any` keeps the first reason.
- Mistake (step 7): a function that checks the signal once at the start and then
  ignores it: examples/1.7/ignored-signal.mts prints `page 3 fetched` after `aborted`
  (writer probes; order only); symptom: Ctrl+C-style stop does nothing; diagnosis:
  cancellation is cooperative and nothing listened; fix: pass the signal to every wait
  and check it between steps.
- Trade-offs: a `signal` parameter (the platform convention, composes with
  `AbortSignal.any`) versus returning a `cancel()` function; choose reason types
  callers can tell apart (`AbortError`, `TimeoutError`, your own); a timeout is a
  policy choice (Chapter 9.6); aborting a write that may have succeeded needs
  idempotency (Chapter 7.3).
- Performance/security/testing: every listener on a long-lived signal stays until
  removed (clinic item 3; memory: Chapter 1.9); security: timeouts bound how long a
  slow peer can hold your resources (denial of service, one sentence); testing: drive
  aborts with a controller you hold, and time with `mock.timers`.
- Terms defined: EventTarget and `addEventListener` (incl. the `signal` option);
  `AbortController`; `AbortSignal` (`timeout`, `any`); cancellation. Glossary:
  `Promise.all` row reference fix ("cancellation, Chapter 1.7" -> "Section 1.7.5").
- Examples: abort-basics.mts, cancel-import.mts, abort-not-undo.mts,
  abort-timeout.test.mts, ignored-signal.mts.

### 1.7.6 Retry with exponential backoff

- Motivation: scenario (a); a one-minute outage should cost a few retries, not a
  night's orders; but blind retries can double-charge or hammer a struggling service.
- Intuition: calling a busy shop: wait a little, then longer each time, stop after a
  few tries, and never re-send a payment you are not sure failed.
- Definitions and internals:
  - **retry with exponential backoff** (defined here; row "retry with exponential
    backoff (code level)"): try again after delays that double (`base * 2 ** (n -
    1)`), capped at a maximum, for at most N attempts; examples/1.7/backoff.mts prints
    `100 200 400 800 1000` for retries 1-5 with base 100 and cap 1000 (probe of the
    lab's `backoffDelay`).
  - What to retry: transient failures only (a flag on the error, 1.7.2's
    `retryable`), never permanent ones (invalid input, 401/403); only idempotent
    operations (Section 1.2.5), or ones made idempotent with a key (Chapter 7.3).
    Section 2.6.3's query retries and 2.6.5's unretried mutations are this rule in a
    library.
  - Jitter (plain words, one formula: the delay times a random factor between 0.5
    and 1; the random source injected so tests are exact; jitter policy Chapter 9.6).
  - Cancellable: the wait is the abortable `sleep` of 1.7.5; no new attempt starts
    after an abort; an abort during an attempt is not retried.
  - Giving up: after the last attempt, reject with an `AggregateError` of every
    attempt's error (`failed 3 times`, 3 errors; prototype) so the log keeps the
    history; a non-retryable error is rethrown unchanged at once.
  - `return await operation()` inside the `try` (1.7.3).
- Smallest example: examples/1.7/backoff.mts: `backoffDelay` for retries 1-5 and the
  same with jitter at `random() = 0.5` (writer probes).
- Realistic: examples/1.7/retry-page.mts (exports `retryPage`, no output) with a
  `Page` interface defined in the file; examples/1.7/retry-page.test.mts with
  `mock.timers`: a flaky fake that fails twice with a retryable error then succeeds:
  1 call before any tick, 2 after `tick(100)`, still 2 after `tick(199)`, 3 after
  `tick(1)`; a `ValidationError` is not retried (1 call); abort during the wait rejects
  with `AbortError` and makes no new call; exhaustion rejects with `AggregateError`.
  examples/1.7/retry-page-demo.mts with real timers (base 20 ms, `random` fixed to 1)
  prints `attempt 1 failed: 503`, `attempt 2 failed: 503`, `attempt 3 ok` (order only).
  Microtask flushing in tests: the writer uses a `Promise.withResolvers` gate per call
  (the fake resolves a "called" promise the test awaits) rather than loops of
  `await Promise.resolve()` (the prototype's loops worked but are fragile).
- What-ifs: retrying a permanent error (3 identical failures versus 1 with
  classification); no cap (computed, not waited: the 20th retry would wait
  `100 * 2 ** 19` ms, printed as minutes/hours by the file); no attempt limit.
- Mistake (step 7): retrying a non-idempotent call after a timeout: the fake payment
  service records the charge, then answers too late; the client times out and
  retries; examples/1.7/retry-duplicate.mts prints `charges recorded: 2` for one
  checkout (writer probes); diagnosis: the first try succeeded on the server
  (cancellation does not undo, 1.7.5); fix: retry only idempotent calls, or send an
  idempotency key the server deduplicates (the fake keeps a `Set` of keys: `charges
  recorded: 1`; Chapter 7.3 for real APIs).
- Trade-offs: retry at one layer only (3 layers x 3 tries = 27 calls: amplification);
  honor a server's `Retry-After` (Chapter 7.1); fail fast for user-facing requests,
  retry longer in background jobs (Chapter 5.8); circuit breakers and retry budgets
  (Chapter 9.6).
- Performance/security/testing: retries add load exactly when a service is struggling
  (jitter and caps limit it); security: never retry authentication failures
  (lockouts, credential stuffing look-alikes) (one sentence); testing: `mock.timers`
  and an injected `random`; count calls, not time.
- Terms defined: retry with exponential backoff (code level).
- Examples: backoff.mts, retry-page.mts, retry-page.test.mts, retry-page-demo.mts,
  retry-what-ifs.mts, retry-duplicate.mts.

### 1.7.7 Explicit resource management: using and await using

- Motivation: scenario (e); `finally` needs one block per resource, nests badly, runs
  cleanups in the order you remember to write them, and a throwing cleanup hides the
  original error (1.7.3 what-if).
- Intuition: library books with an automatic return slip: when you leave the reading
  room (the block), every book you took goes back, last taken first, even if you leave
  in a hurry.
- Definitions and internals:
  - **explicit resource management** (defined here; row "explicit resource
    management: `using`, `await using`, `Symbol.dispose`, `DisposableStack`"): a
    resource is anything to release (table gloss); a disposable object has a
    `[Symbol.dispose]()` method (`Symbol.asyncDispose` for async release; well-known
    symbols, Section 1.4.2). `using x = expr` calls `x[Symbol.dispose]()` when the
    block ends, on every path (normal, `return`, `throw`, `break`), in reverse order of
    declaration (probe `open a`, `open b`, `work with a b`, `close b`, `close a`);
    `null` and `undefined` are allowed (nothing to dispose); a non-disposable value is
    TS2850 (broken/using-not-disposable.mts, probe message) and a `TypeError` at run
    time (writer probes the text). `await using` awaits `[Symbol.asyncDispose]()` at
    block end (probe: `holding object`, `async release`, `after block`), also accepts
    a sync disposable (probe), only inside `async` functions in this book (top level:
    Chapter 1.8). A `return` inside the block disposes before the caller gets the value
    (probe `open e`, `close e`, `returning e`).
  - `SuppressedError`: when the block throws and a disposal throws too, the result is
    a `SuppressedError` whose `error` is the disposal error and `suppressed` the
    body's (probe); nothing is lost, unlike `finally` (1.7.3).
  - **`DisposableStack`**: collect resources acquired in a loop or conditionally:
    `use(resource)`, `defer(fn)`, `adopt(value, fn)`, `move()` to hand them on when a
    constructor succeeds, `dispose()` in reverse order (probe `deferred 2`, `deferred
    1`); `AsyncDisposableStack` named.
  - Built-in disposables: iterators and generators (`using it = generator` runs its
    `finally`, probe; back to Section 1.5.4's `return()`), Node.js `FileHandle`
    (`[Symbol.asyncDispose]`) and `mkdtempDisposableSync` (inline table).
  - The `_lease` naming rule for `noUnusedLocals` (toolchain rules).
- Smallest example: examples/1.7/using-basics.mts: the probe's `open`/`close` order,
  the throwing body, the `SuppressedError` case, `DisposableStack.move()`.
- Realistic: examples/1.7/export-file.mts: a CSV export written into a temporary
  folder from `mkdtempDisposableSync(join(tmpdir(), "acme-export-"))` with `await
  using file = await open(path, "w")`; prints the file's contents and `temp folder
  exists after the block: false` (probe; paths never printed). Then
  examples/1.7/lease.mts: an in-memory `AsyncDisposable` lease whose release logs, used
  with `await using _lease`, setting up the lab's lock (probe shapes in section 6).
- What-ifs: a non-disposable value (TS2850); `return` inside the block; `null`;
  `await using` with a sync disposable; `using` a generator.
- Mistake (step 7): `try`/`finally` whose cleanup throws masks the original failure:
  examples/1.7/masked-error.mts prints only `Error: close failed` (probe `Error:
  cleanup failed` shape); fix with `using`: `SuppressedError: An error was suppressed
  during disposal`, `error: Error: close d failed | suppressed: Error: body failed`
  (probe wording; writer re-labels).
- Trade-offs: `using` versus `finally` (one line per resource, reverse order, both
  errors kept) versus support: Node.js 24.0.0+ (V8 13.6), not Baseline in browsers
  (MDN), TypeScript 5.2+ with lib esnext.disposable (version box); finalizers
  (`FinalizationRegistry`) are not cleanup you can count on (Chapter 1.9, one clause);
  a scope must match the resource's life (a lease held across `await`s needs `await
  using` in the function that awaits, not in a helper that returns early: clinic
  item 1).
- Performance/security/testing: file descriptors and pooled connections run out when
  not released (connection pools, Chapter 6.9); security: release locks and
  credentials on every path; testing: count disposals in a fake and test the throw
  path.
- Terms defined: explicit resource management: `using`, `await using`,
  `Symbol.dispose`, `DisposableStack` (the writer may split into rows "`using` /
  `await using`", "`Symbol.dispose` / `Symbol.asyncDispose` (disposable)",
  "`DisposableStack`", "`SuppressedError`" and logs it).
- Examples: using-basics.mts, export-file.mts, lease.mts, using-what-ifs.mts,
  masked-error.mts, broken/using-not-disposable.mts.

### 1.7.8 Guided lab: a cancellable, retrying supplier import with a lock

- Matches part-01.md section 6 row 1.7: creates acme-orders/src/lib/errors.mts,
  src/lib/retry.mts, src/lib/lock.mts and their tests; changes
  src/orders/import-orders.mts (and its test file); changes acme-orders/tsconfig.json
  `lib` (adds esnext.disposable and esnext.error). Needs Chapter 1.6's import
  (`supplierOrders`, `toOrder`, `importOrders`, `mapWithLimit`, the simulated
  supplier feed). Nothing under acme-orders/web/ is touched; no package.json change.
- Steps (each with code and real output):
  (1) the problem in prose (scenarios a, b, d; Section 1.6.8's "does not solve" list);
  (2) src/lib/errors.mts and src/lib/errors.test.mts;
  (3) `npm run typecheck` fails with TS2550 for `Error.isError` (real output, trimmed
  with grep as in Section 1.5.7); change `"lib"` to `["es2025", "esnext.temporal",
  "esnext.disposable", "esnext.error"]` (one line: "`lib` lists the built-in APIs
  TypeScript knows; Chapter 1.12"); say why esnext.disposable is listed although
  @types/node already pulls it in: the language feature should not depend on a
  runtime's type package (a config with `types: []` lost `Disposable` and
  `Symbol.dispose`, TS2304/TS2550, probe); remove the examples/tsconfig.json override;
  typecheck passes;
  (4) src/lib/retry.mts and src/lib/retry.test.mts;
  (5) src/lib/lock.mts and src/lib/lock.test.mts;
  (6) the changed src/orders/import-orders.mts;
  (7) the changed and new tests in src/orders/import-orders.test.mts;
  (8) `npm test` and `npm run typecheck` in acme-orders/ (real output; the count rises
  from 164, the count after Chapter 1.6, by the new tests; durations vary), and
  `npm run typecheck:examples` at the root.
- API (prototype-verified shape, section 6; the writer may refine names and logs
  changes):
  - src/lib/errors.mts: `export type ErrorCode = "INVALID_INPUT" |
    "SUPPLIER_UNAVAILABLE" | "SAVE_FAILED" | "IMPORT_STOPPED"`; `AppErrorOptions {
    readonly cause?: unknown; readonly retryable?: boolean }`; `export class AppError
    extends Error { name = "AppError"; readonly code: ErrorCode; readonly retryable:
    boolean; constructor(code, message, options = {}) }` passing `{ cause }` to
    `super` only when `"cause" in options` (1.7.2's `cause: undefined` what-if);
    `export class ValidationError extends AppError` (code `INVALID_INPUT`, never
    retryable; Chapter 1.12 maps schema issues to it, part-01.md row 1.12);
    `isRetryable(error: unknown): boolean` (`instanceof AppError && retryable`);
    `errorMessage(error: unknown): string` (`Error.isError(error) ? error.message :
    String(error)`). Comment: Chapter 1.11 changes this file (part-01.md row 1.11).
  - src/lib/retry.mts: `RetryOptions { readonly attempts; readonly baseDelayMs;
    readonly maxDelayMs; readonly signal?: AbortSignal | undefined; readonly random?:
    () => number; readonly shouldRetry?: (error: unknown) => boolean }`;
    `backoffDelay(retryNumber, baseMs, maxMs)`; `sleep(ms, signal?)` (global
    `setTimeout`; rejects with `signal.reason`; clears its timer and removes its
    listener on both paths); `retry(operation: (attempt: number) => Promise<FeedPage>,
    options): Promise<FeedPage>`: validates `attempts` (rejects with `RangeError`, an
    `async` function), `throwIfAborted` before each attempt, `return await
    operation(attempt)`, rethrows a non-retryable error or any error after an abort,
    otherwise waits `Math.round(backoffDelay(...) * (0.5 + random() / 2))` and tries
    again; after the last attempt rejects with `AggregateError(errors, "failed N
    times")`. Typed on `FeedPage` and importing it into src/lib/ like
    concurrency.mts; a comment says Chapter 1.11 makes it generic.
  - src/lib/lock.mts: `export interface LockLease extends AsyncDisposable { readonly
    key: string }`; `export class KeyedLock { #tails = new Map<string,
    Promise<void>>(); isLocked(key): boolean; async acquire(key, signal?):
    Promise<LockLease> }`: a promise chain per key (the 1.6.10 reserve-stock idea,
    Section 1.6.14): each acquirer waits for the previous tail, its release resolves
    the next; the map entry is deleted when the last holder releases (no unbounded
    growth; memory: Chapter 1.9); an aborted waiter rejects with `signal.reason` and
    still passes its turn on when the previous holder releases (so the next waiter is
    not blocked); the lease's `[Symbol.asyncDispose]` releases once (a second call does
    nothing). Why async although release is synchronous here (one or two sentences):
    a real lock lives in a database or Redis (Chapters 6.7 and 6.12) and releasing it
    is a network call, so callers write `await using` from the start.
  - src/orders/import-orders.mts: `supplierOrders(feed, retryOptions = NO_RETRY)`
    fetches each page through `retry(() => feed.fetchPage(from), retryOptions)` (the
    cursor copied into a `const` per page so the closure reads the right one, Section
    1.1.5); `toOrder` wraps anything thrown while building the order in
    `ValidationError("supplier row S-9 is invalid", { cause })` (meets Section 1.3.8's
    promise at the boundary; order.mts unchanged); `export class ImportError extends
    AppError` (code `IMPORT_STOPPED`, `readonly saved: readonly Order[]`, `cause` the
    first failure): the partial-failure report; `ImportOptions` gains `readonly
    signal?: AbortSignal` and `readonly retry?: RetryOptions`, and `save` becomes
    `(order: Order, signal: AbortSignal) => Promise<void>` (one-parameter fakes still
    type-check); `importOrders` creates its own `AbortController` (`stop`), combines it
    with the caller's signal through `AbortSignal.any`, passes the combined signal to
    the page retries and every `save`, and on the first failure inside a worker calls
    `stop.abort(error)` so in-flight saves and the next page fetch stop with that error
    as the reason; a failed `save` that was not aborted is wrapped as `AppError
    ("SAVE_FAILED", "could not save A-1002", { cause })`; on any rejection
    `importOrders` throws `ImportError("import stopped after N saved orders: ...", {
    cause, saved })`; `export async function importFromSupplier(supplierId, feed,
    locks: KeyedLock, options)` holds `await using _lease = await
    locks.acquire(supplierId, options.signal)` and `return await importOrders(feed,
    options)` (the `await` matters: clinic item 1). `mapWithLimit` is unchanged (its
    fail-fast policy is kept; the import adds cancellation and the report around it).
  - Tests (prototype: 13 new or changed tests; the writer may add, at least):
    errors: subclass chain, `String`, code, `cause` kept, no own `cause` without
    options, `isRetryable`, `errorMessage` of a string; retry: `backoffDelay` sequence
    `[100, 200, 400, 800, 1000]`, exhaustion rejects with `AggregateError` (`failed 3
    times`, 3 errors, 3 calls), non-retryable `ValidationError` makes 1 call, abort
    during the wait rejects with `AbortError` after 1 call, a bad `attempts` rejects
    with `RangeError`; lock: same key waits while other keys do not (log order),
    `await using` releases on throw, an aborted waiter does not block the next one,
    `isLocked` false after the last release; import-orders: the 1.6 test "a failed save
    rejects the import" now expects an `ImportError` with `code` `IMPORT_STOPPED`,
    `saved` `["A-1001"]`, `cause` an `AppError` `SAVE_FAILED` whose `cause` prints
    `Error: store down`, and `feed.requests` 1 (was 2: the abort stops the page 2
    fetch; prototype); a bad row becomes a `ValidationError` whose cause prints `Error:
    order A-1 has no lines`; the first failure aborts the save still in flight
    (aborted `["A-1001"]`); a caller's abort ends the import with an `AbortError` cause
    and the saved orders listed; page fetches retried with backoff under `mock.timers`
    (requests 1, 2 after `tick(100)`, 2 after `tick(199)`, 3 after `tick(1)`, with
    `random: () => 1`), using a fake `SupplierFeed` object built in the test (the
    simulated feed has no failure mode; supplier-feed.mts unchanged); one supplier's
    imports never overlap (`importFromSupplier` twice for `sup-1`: every `A` save
    before any `B` save, `isLocked("sup-1")` false at the end). Validation callbacks
    narrow with `if (!(error instanceof ImportError)) return false;` (toolchain rules).
- The text says what this lab does not solve (two or three sentences): a page request
  already sent is not cancelled because the simulated feed takes no signal (a real
  client passes it to `fetch`, Chapter 4.7); the lock holds within one process only
  (several processes need a database or Redis lock, Chapters 6.7 and 6.12); saves are
  not idempotent, so a retried save could duplicate (idempotency keys, Chapter 7.3,
  which is why saves are not retried here).
- Terms defined: none (lock glossed; "race condition" row reference fix).

### 1.7.9 Common mistakes and debugging clinic

- New material only (core sections own: lost cause, `return` without `await` in `try`,
  ignored Result, ignored signal, retrying a non-idempotent call, cleanup that masks
  the error). Each with broken code, real output, symptom, diagnosis, fix:
  1. A lease released too early: `return importOrders(...)` without `await` inside an
     `await using` block (the lab's `importFromSupplier` without the `await`):
     examples/1.7/clinic-early-release.mts printed `no await: acquired`, `no await:
     released`, `no await: work done` versus `await: acquired`, `await: work done`,
     `await: released` (probe, deterministic, run five times). Diagnosis: the block ends
     when the function returns the promise, not when it settles (Section 1.7.3's rule,
     new symptom: a second import could start while the first still saves). Fix:
     `return await`.
  2. Errors that vanish from logs: `JSON.stringify(error)` printed `{}` for a plain
     `Error` and `{"name":"ValidationError","code":"INVALID_ORDER"}` for a subclass
     whose `name` is a class field (an own, enumerable property) but no `message`,
     `stack` or `cause` (probes); `console.log(error)` prints paths and `[cause]`
     blocks (not pasted). examples/1.7/clinic-serialize.mts; fix: a
     `toLogEntry(error: unknown)` that copies `name`, `message`, `code` and the cause
     chain into plain data (structured logging: Chapter 4.8; never sent to clients).
  3. Listener pile-up on a long-lived signal: a `sleep` that adds an `abort` listener
     and never removes it, called 12 times with one controller's signal:
     examples/1.7/clinic-listeners.mts printed `abort listeners: 12` with
     `getEventListeners` from node:events (probe; glossed, Chapter 4.6); the fixed
     version printed 0 (writer probes). Diagnosis: each listener keeps its closure
     alive as long as the signal lives (memory: Chapter 1.9). Fix: remove the listener
     when the work settles (`{ once: true }` covers only the abort path).
  4. Debugging method: print `String(error)` and walk `cause`; check `error.code` and
     `instanceof` (subclasses first); look at `signal.aborted` and `signal.reason` when
     work "stops for no reason"; count listeners; `--test-timeout` for a test stuck on
     an un-aborted wait (Section 1.6.9); `Error.stackTraceLimit` named for deep stacks
     (V8 extra, value 10, probe). examples/1.7/clinic-inspect.mts.
- Examples: clinic-early-release.mts, clinic-serialize.mts, clinic-listeners.mts,
  clinic-inspect.mts (writer may rename; logs).
- Terms defined: none.

### 1.7.10 Exercises

- Six exercises, two per tier, in prose inside `::: exercise` callouts (no code or
  output in the section); solutions in 1.7.14, files in examples/1.7/solutions/
  (self-contained; tests run with `node --test --test-timeout=5000` while writing; a
  solution module exports only, any demo in a `*-demo.mts` file). Every exercise that
  fixes or extends given code names its starter file in examples/1.7/exercises/ and
  tells the reader to copy it into solutions/. Starter files are type-checked by
  typecheck:examples, run, and print the buggy behavior the Answer Key shows.
  - Guided 1 (fix): `loadTenantSettings(json)` catches every error and returns default
    settings, which hides a typo bug (a `TypeError` from reading a property of
    `undefined`) along with the malformed-JSON case it was meant for; the starter
    prints default settings for both inputs. Fix it so only `SyntaxError` from
    `JSON.parse` is handled (wrapped in a `ValidationError` with `cause`) and anything
    else is rethrown; test both with `assert.throws` matchers. Starter:
    examples/1.7/exercises/ex-swallowed-error.mts; solution ex-swallowed-error.mts +
    test.
  - Guided 2 (extend): a fake `fetchQuote(sku)` (global `setTimeout`, 50 ms) that
    cannot be stopped; the starter shows a `Promise.race` timeout (Section 1.6.5)
    whose slow quote still finishes (`quote finished anyway`). Extend it to take a
    `signal` (reject with `signal.reason`, clear the timer, remove the listener), and
    add `quoteWithin(sku, ms, signal?)` combining a caller's signal with a timeout
    controller via `AbortSignal.any`; tests with `mock.timers` for "on time", "timed
    out" and "caller aborted" (no `AbortSignal.timeout` in tests, toolchain rules).
    Starter: examples/1.7/exercises/ex-abortable-quote.mts; solution
    ex-abortable-quote.mts + test.
  - Independent 1 (write): `parseOrderLines(csv: string): LineResult[]` returning one
    Result per line (concrete union, `ok` flag), and `requireAll(results)` that
    returns the lines or throws one `AggregateError` of `ValidationError`s with line
    numbers; tests for an all-good file, two bad lines, and an empty file
    (ex-order-lines.mts + test). No starter.
  - Independent 2 (write): `openReportSources(names, open)` that opens several fake
    connections with a `DisposableStack` and returns one `Disposable` owning them all;
    if opening the third fails, the first two are closed at once (`move()` only on
    success); tests count opens and closes and check reverse close order
    (ex-report-sources.mts + test). No starter.
  - Challenge 1 (fix): a retry helper with four bugs: no cap, retries every error
    (including a `ValidationError`), retries after an abort, and `return
    operation()` without `await` inside `try` (so it never retries a rejection); the
    starter prints `calls: 1` for a flaky operation that should have succeeded on the
    third call and `calls: 1` then a raw rejection (writer probes exact lines). Fix it
    and test each bug with `mock.timers` and an injected `random`. Starter:
    examples/1.7/exercises/ex-retry-bugs.mts; solution ex-retry-bugs.mts + test.
  - Challenge 2 (extend): `withConnection(work)` uses `try`/`finally` around a fake
    async connection whose `close()` can fail, and loses the original error when it
    does (starter prints only `Error: close failed`). Extend the connection to be
    `AsyncDisposable`, rewrite with `await using`, and show that both errors survive
    in a `SuppressedError`; tests for success, work failure, close failure, and both.
    Starter: examples/1.7/exercises/ex-connection-leak.mts; solution
    ex-connection-leak.mts + test.
- Exercise solution notes for 1.7.14 are recorded in this plan by the 1.7.10 writer
  (each solution probed with a throwaway run; starter files kept). The notes quote only
  output that a saved file (starter, solution, test or demo) prints.

### 1.7.11 Interview questions

- 10 questions in `::: interview` callouts: bold numbered question, model answer, one
  follow-up question; follow-up answers (2-3 sentences) in 1.7.14. Ceiling 1,000 prose
  words including the heading and the "Follow-up notes" line. Length plan (as in 1.5
  and 1.6): question text at most 12 words, model answers 72-78 words, follow-ups at
  most 6 words, so ten callouts total about 940-980 words. Questions:
  1. Why throw Error objects, and what does `cause` add?
  2. How do you design an error hierarchy for an application?
  3. What does `finally` guarantee, and how can it go wrong?
  4. Why is a catch variable `unknown`, and how is it handled?
  5. Exceptions or Result values: how do you choose?
  6. How does cancellation with AbortController work end to end?
  7. Does aborting a request undo the work on the server?
  8. How do you implement retries safely?
  9. What do `using` and `await using` give over `finally`?
  10. How would you make a batch import cancellable, reporting partial failures?
- No new examples; answers cite the chapter's example files by name. Follow-up notes
  for 1.7.14 are recorded in this plan under "Interview follow-up notes".

### 1.7.12 Self-check quiz

- 9 numbered short-answer questions, no answers here. 3 "what does this print"
  questions with code in examples/1.7/quiz/: q1-finally.mts (a function returning from
  `try` with a `finally` that logs and changes the returned variable, then one whose
  `finally` returns; deterministic); q4-cause.mts (a three-level wrap with `cause`,
  printed as a chain, plus `"cause" in` for an error without options);
  q7-using-order.mts (two `using` declarations and a `DisposableStack.defer` in one
  block that throws, caught outside; prints acquire, dispose and catch order). Shown
  without output; real output (run five times) and answer notes recorded in this plan
  under "Quiz answer notes". Other questions: why `return await` matters inside `try`;
  which of three failures (503, invalid row, 401) to retry and why; what reason a
  signal from `AbortSignal.timeout` carries; why aborting a `fetch` cannot undo an
  order; why the lab's lease is named `_lease`; what happens to the saves in flight
  when one save fails in the lab.

### 1.7.13 Summary, cheat sheet and further reading

- Summary paragraph of 1.7.2-1.7.8.
- Cheat sheet: one runnable, type-checked file examples/1.7/cheat-sheet.mts whose
  comments state the rules (throw `Error` objects with a `name`, a `code` and a
  `cause`; catch only what you can handle, rethrow the rest; `catch` gives `unknown`,
  check with `instanceof`; `finally` runs on every exit but must not return or throw;
  `return await` inside `try` and `using` blocks; Results for expected failures,
  exceptions for bugs; cancellation is cooperative: pass the signal down, clean up
  listeners and timers; aborting does not undo server work; retry only transient,
  idempotent work with capped, jittered backoff and an attempt limit, abortable;
  `using`/`await using` release in reverse order and keep both errors), with real
  output, deterministic (real timers 20 ms or more apart, order only). It copies (not
  imports) any helper it needs.
- Further reading (fetch each on the day; list only pages that load; at most eight
  bullets; official docs and primary sources only): MDN "Error" and "Error: cause";
  MDN "try...catch"; MDN "AbortController" and "AbortSignal"; MDN "EventTarget:
  addEventListener() method"; MDN "using" (statement) or "JavaScript resource
  management" guide (the writer checks which exists); the TC39 proposal repository
  github.com/tc39/proposal-explicit-resource-management; Node.js "Globals"
  (AbortController/AbortSignal section); TypeScript 5.2 release notes ("using
  Declarations and Explicit Resource Management"). URLs in section 6.

### 1.7.14 Answer Key

- 700-770 prose words: 9 quiz answers with explanations (quiz files re-run, output must
  match the plan notes; answers cite saved files only), all six exercise solutions
  with real output (files in examples/1.7/solutions/; the four starters named), 10
  interview follow-up answers of 2-3 sentences each. Insert code and output by script
  from the files and real runs. Show each solution's key lines with a `// excerpt:`
  header that is a verbatim substring of the file, and the filtered `node --test`
  output; say the full files are in examples/1.7/solutions/ (decision 2026-12-02,
  1.3.14).

## 2. Terms

Owned by this chapter (part-01.md section 3), with the defining section:

| Term | Section |
| --- | --- |
| `Error` and subclasses; `cause`; `AggregateError`; `Error.isError` | 1.7.2 |
| `try`/`catch`/`finally` semantics; `unknown` in catch | 1.7.3 |
| Result type (errors as values) | 1.7.4 |
| EventTarget and `addEventListener` (incl. the `signal` option) | 1.7.5 |
| `AbortController`; `AbortSignal` (`timeout`, `any`); cancellation | 1.7.5 |
| retry with exponential backoff (code level) | 1.7.6 |
| explicit resource management: `using`, `await using`, `Symbol.dispose`, `DisposableStack` | 1.7.7 |

Glossary rows: the writer may split a combined Part-plan row into one row per term
(log it): for example "error class (Error subclass)", "`cause` (error cause)",
"`AggregateError`", "`Error.isError`"; "`AbortController`", "`AbortSignal`",
"cancellation"; "`using` / `await using`", "`DisposableStack`". Additional rows
allowed (writer decides and logs): `SuppressedError` (1.7.7), error code (1.7.2),
jitter (1.7.6; policy stays Chapter 9.6's), lock (per-key) (1.7.8). Glossed inline, no
rows: unwinding, uncaught exception, error chain, realm, rethrow, completion, fail
open/closed, operational failure, transient/permanent failure, boundary, cooperative
cancellation, `TimeoutError`, backoff cap, thundering herd, amplification, resource,
disposable, lease.

Glossary handling (reference fixes, no meaning change): `extends`/`super` row
("error subclasses are Chapter 1.7's" -> "Section 1.7.2's"; 1.7.2 writer); `async`/
`await` row ("`try`/`catch`, Chapter 1.7" -> "Section 1.7.3"; 1.7.3 writer);
`Promise.all` ... row ("`errors` array; Chapter 1.7" -> "Section 1.7.2", 1.7.2 writer;
"cancellation, Chapter 1.7" -> "Section 1.7.5", 1.7.5 writer); "race condition" row
("a lock is Chapter 1.7" -> "Section 1.7.8"; lab writer). The rows "cleanup (cleanup
function)" (2.4.2), "race condition in effects (stale response)" (2.4.3), "error
boundary" (2.7.3), "useQuery" (2.6.3), "mutation" (2.6.5), "idempotent"-related text
in 1.2.5 and "callback" (1.2.2) are unchanged. Book text in earlier sections and in
Part 02 is not changed now; the Part 01 review turns "Chapter 1.7" citations in book/
into section references (part-01.md section 1) and rewords Section 1.3.8's two
sentences (section 1, consistency list).

Cross-referenced, not redefined: closure (Section 1.1.5); node:test,
node:assert/strict (Section 1.1.7); the order-number source (Section 1.1.8); callback
(Section 1.2.2); idempotent, side effect (Section 1.2.5); `setTimeout`,
`clearTimeout`, `mock.timers` (Section 1.2.7); injected dependencies (Section 1.2.8);
the `removeEventListener` trap (Section 1.2.9); classes, `extends`/`super` (Section
1.3.4); `#x` (Section 1.3.5); the `Order` class (Section 1.3.8); `runPlugin`'s
`finally` (Section 1.3.14); symbols and well-known symbols (Section 1.4.2);
`parseMoney` (Section 1.4.8); `Map` (Section 1.5.3); `return()` (Section 1.5.4);
generators (Section 1.5.5); call stack (Section 1.6.2); promises (Section 1.6.3);
`async`/`await`, unhandled rejection, `assert.rejects` (Section 1.6.4); combinators,
`Promise.any`, `Promise.withResolvers`, `race` timeout (Section 1.6.5); async
generators (Section 1.6.6); race condition, critical section (Section 1.6.7); the batch
import, `mapWithLimit` (Section 1.6.8); `--test-timeout` (Section 1.6.9); the
reserve-stock promise chain (Section 1.6.14); effects' cleanup and `AbortController` in
effects (Sections 2.4.2, 2.4.3); query retries and `signal` (Section 2.6.3); mutations
(Section 2.6.5); error boundaries (Section 2.7.3); Zod `safeParse` (Section 2.8.6).
Forward: top-level `await`/`await using` (Chapter 1.8); memory held by listeners,
`WeakRef`/`FinalizationRegistry` (Chapter 1.9); narrowing, discriminated unions
(Chapter 1.10); generics, `Result<T, E>` (Chapter 1.11); type guards, assertion
functions, trust boundary, validation, `lib` (Chapter 1.12); streams (4.4); file
system (4.5); `EventEmitter` (4.6); `fetch` (4.7); process-level errors and logging
(4.8); graceful shutdown (4.11); Express/NestJS errors (5.2, 5.5); background jobs
(5.8); database locks, idempotency (6.7); connection pools (6.9); Redis (6.12);
`Retry-After` (7.1); error responses, idempotency keys (7.3); reliability policy
(9.6); observability (9.7); test doubles (10.2).

Not used at all: `process.on`, `EventEmitter` code, streams, top-level `await` or
`await using`, dynamic `import()`, `WeakRef`, `FinalizationRegistry`,
`Error.captureStackTrace` calls (named only), `AbortSignal.timeout` inside tests,
`setImmediate`, `process.nextTick`, any generic declaration, `as` (other than `as
const`), `!`, `satisfies`, `override`, utility types, type predicates, `asserts`,
overloads, enums, namespaces, `declare`, timing output, Zod, third-party retry or
error libraries.

## 3. Lab

Matches part-01.md section 6, row 1.7 (creates src/lib/errors.mts, src/lib/retry.mts,
src/lib/lock.mts + tests; changes import-orders.mts; changes tsconfig.json `lib` (adds
esnext.disposable; esnext.error because `Error.isError` is used); needs 1.6). Needs
from earlier: acme-orders/package.json scripts `test` (tsx; glob `{src,web}/**/*.test.*`
already matches the new files; tsx 4.23.15 runs `await using` in tests, prototype)
and `typecheck` (`tsc` over `src/**/*.mts`, then `tsc -p web`); `lib` es2025 with
esnext.temporal (Sections 1.4.8 and 1.5.7); src/orders/import-orders.mts,
src/lib/concurrency.mts, src/orders/supplier-feed.mts (Section 1.6.8);
src/orders/order.mts (`Order`), src/domain/money.mts (`parseMoney`),
src/orders/order-number.mts (`createTenantOrderNumbers`, used by tests). No install. No
package.json or web/ change.

Creates in acme-orders/:
- src/lib/errors.mts and src/lib/errors.test.mts.
- src/lib/retry.mts and src/lib/retry.test.mts.
- src/lib/lock.mts and src/lib/lock.test.mts.
Changes: src/orders/import-orders.mts and src/orders/import-orders.test.mts;
acme-orders/tsconfig.json (`"lib": ["es2025", "esnext.temporal", "esnext.disposable",
"esnext.error"]`), and examples/tsconfig.json (the temporary override added in 1.7.2 is
removed; the examples inherit the list from acme-orders/tsconfig.json from then on).
Header comments `// file: acme-orders/src/...` as in earlier labs.

Clarifications (not deviations):
1. `mapWithLimit` (src/lib/concurrency.mts) is not changed. Section 1.6.8's plan
   allowed 1.7 to change its policy; it is not needed: the import keeps fail-fast and
   adds cancellation (its own `AbortController`, combined with the caller's signal)
   and the partial-failure report (`ImportError.saved` plus `cause`) around it.
2. `retry` is typed on `FeedPage` and imports that type into src/lib/, as
   concurrency.mts imports `SupplierOrder` and `Order` (no generics before Chapter
   1.11). Note for the Chapter 1.11 plan: part-01.md row 1.11 lists paginate,
   concurrency, lru-cache and errors; retry.mts must join that list (logged in
   course/decisions.md; the 1.11 plan decides).
3. order.mts is not changed (section 1, consistency list, Section 1.3.8 item):
   `toOrder` wraps its errors in `ValidationError` with `cause`.
4. supplier-feed.mts is not changed: `fetchPage` takes no signal, so an abort stops
   the waits between retries and any further page request, not a request already in
   flight (the lab text says so). Retry tests use a fake `SupplierFeed` object that
   fails a chosen number of times (the interface is two members).
5. The 1.6 test "a failed save rejects the import; later rows are not saved" changes
   its expectations (an `ImportError` with the cause chain; `feed.requests` 1 instead
   of 2, because the abort now stops the page 2 fetch). The lab text points this out
   as the visible effect of cancellation.
6. The lab file name is 1.7.08-lab-reliable-import.md.

Prototype (section 6) ended with `npm test` 177 tests (164 + 13) and both typecheck
commands and typecheck:examples passing with the `lib` change; it was deleted
afterwards and `npm test` returned to 164. `npm test` and `npm run typecheck` must pass
in acme-orders/; `npm run typecheck:examples` and `node scripts/check-book.mjs` at the
root. acme-orders/README.md unchanged unless the writer adds one line naming the
import's options (logged).

## 4. Word budget

6,650 prose words (part-01.md section 7: 6,600 for 1.7; within 10%: 5,940-7,260, and
the 7,000 cap). Core sections 1.7.2-1.7.7 total 3,100 (540, 520, 440, 560, 480, 560);
1.7.1 400; lab 540; clinic 330; exercises 240; interview 1,000 (10 questions,
72-78-word answers, short questions and follow-ups); quiz 140; summary 200; Answer Key
700 (floor; ceiling 770). Per-section budgets in section 1 are ceilings, with 10-20
words of slack left by each writer, so the chapter should land near 6,450-6,550
(Chapter 1.6, the same shape, planned 6,650). The chapter must land within 5,500-7,000
and within 10% of 6,600.

## 5. Versions (`::: version` box in 1.7.1)

From course/versions.md (part-01.md section 8): Node.js 26.14.0, TypeScript 6.0.3,
@types/node 26.6.6, tsx 4.23.15 (acme-orders `npm test` only). No new pinned rows; one
line added under course/versions.md "Runtime facts" by this plan (section 6 facts on
Node.js 26.14.0 and TypeScript 6.0.3).

Version facts for the box (each checked 2026-12-02; the writer checks each source again
on the day and drops a fact it cannot re-verify):

- ECMAScript editions (tc39/proposals finished-proposals.md "Expected Publication
  Year", and the introduction of the ECMAScript draft at tc39.es/ecma262, "Draft
  ECMA-262 / November 24, 2026", which describes the 2027 edition): `try`/`catch`
  arrived with the third edition (1999: "try/catch exception handling");
  `Promise.prototype.finally` 2018; optional catch binding 2019; `AggregateError` with
  `Promise.any` 2021; Error `cause` 2022; `Error.isError` 2026.
- Explicit resource management (`using`, `await using`, `DisposableStack`,
  `SuppressedError`): finished (Stage 4) and listed with expected publication year
  2027 in finished-proposals.md (notes link "Explicit Resource Management for Stage
  4", May 2025, and later "conditional Stage 4" and "Stage 4 progress" updates in
  March and May 2026); the current draft specification contains `DisposableStack` and
  `SuppressedError`. So it is in the language draft but not yet in a published edition
  (ES2027 is due mid-2027). "Stage" glossed as in Section 1.4.4.
- Node.js: explicit resource management and `Error.isError` are on since Node.js
  24.0.0 (V8 13.6; release notes nodejs.org/en/blog/release/v24.0.0: "src: enable
  explicit resource management"); both run on 26.14.0 (probes). `AbortController` and
  `AbortSignal` are globals since v15.0.0/v14.17.0 (stable since v15.4.0);
  `AbortSignal.timeout` since v17.3.0/v16.14.0; `AbortSignal.any` since
  v20.3.0/v18.17.0; `throwIfAborted` since v17.3.0/v16.17.0 (nodejs.org/api/globals,
  history tables). `FileHandle[Symbol.asyncDispose]` added v20.4.0, stable since
  v24.2.0; `fs.mkdtempDisposableSync` added v24.4.0 (nodejs.org/api/fs). node:test
  `mock.timers` do not drive `AbortSignal.timeout` (probe).
- Browsers (MDN Baseline, 2026-12-02): Error `cause`, `AggregateError`,
  `AbortController`, `AbortSignal.timeout` and `AbortSignal.any` are "widely
  available"; `using`, `await using`, `DisposableStack`, `SuppressedError` and
  `Error.isError` are not Baseline (v8.dev's feature page, May 2025, lists Chrome 134
  and Firefox 134 support and no Safari support; the writer re-checks MDN's compat
  table and states only what it shows).
- TypeScript: `using` and `await using` since 5.2 (release notes); their types live in
  lib esnext.disposable and `Error.isError` in lib esnext.error (TypeScript 6.0.3 lib
  files; under lib es2025 `Error.isError` is TS2550, probe); @types/node 26.6.6
  references esnext.disposable itself (index.d.ts), so `using` type-checked before the
  lab's `lib` change (probe). `useUnknownInCatchVariables` (catch variables are
  `unknown`) is part of `strict` since TypeScript 4.4 (tsconfig reference).
- `AbortController`, `AbortSignal` and `EventTarget` come from the DOM Standard (MDN),
  not from ECMAScript (the draft has no `AbortController`, probe of the HTML).

## 6. Verification notes

Checked on 2026-12-02 (Node.js 26.14.0 via `source /opt/nvm/nvm.sh && nvm use 26`,
TypeScript 6.0.3, tsx 4.23.15; probes in a temporary examples/zz-probe/ (type-checked
by examples/tsconfig.json, with a broken/ subfolder using a copy of
examples/1.6/broken/tsconfig.json), in the session's scratch folder, and in
acme-orders/src/, all deleted afterwards; acme-orders `npm test` back to 164 passing,
`npm run typecheck` and `npm run typecheck:examples` passing; `git status` clean
before this plan was written):

- Errors: `String(new Error("save failed", { cause: new RangeError("bad price") }))`
  `Error: save failed`; cause `RangeError: bad price true` (instanceof). A
  `ValidationError extends AppError extends Error` with `name` fields printed
  `ValidationError: order has no lines true true true`, `INVALID_ORDER [object Error]
  ValidationError`; a subclass without `name` printed `Error: x`. `Object.keys(e)`
  `[]` and `JSON.stringify(e)` `{}` for a plain error with a cause;
  `JSON.stringify(subclass)` `{"name":"ValidationError","code":"INVALID_ORDER"}`
  (the `name` class field is an own enumerable property; `message` is not
  serialized). `"cause" in new Error("x")` `false`; `new Error("x", { cause:
  undefined })` has an own non-enumerable `cause` (`"cause" in e` `true`).
  `AggregateError: 2 failed 2 [ 'Error: a', 'TypeError: b' ] AggregateError`.
  Reading a property of `undefined`: `true TypeError: Cannot read properties of
  undefined (reading 'y')`. A thrown string: `string false plain string`. First stack
  line `ValidationError: order has no lines`. `typeof Error.captureStackTrace`
  `function`, `Error.stackTraceLimit` `10`. `Error.isError`: `true false true false`
  for `new Error()`, a `{ name, message }` object, a `vm.runInNewContext("Error")`
  instance, and that instance's `instanceof Error`. Under lib es2025 tsc reported
  TS2550 "Property 'isError' does not exist on type 'ErrorConstructor'. Do you need to
  change your target library? Try changing the 'lib' compiler option to 'esnext' or
  later."
- try/catch/finally: `f: finally runs before the caller gets the value`, `from try`;
  `g: cleanup`, `from catch`; a `return` in `finally` gave `from finally` (tsc 6.0.3
  accepts it, no error); a `throw` in `finally` gave `Error: cleanup failed` (original
  lost); `n changed to 2` then `1`; loop with `continue`: `loop 1`, `loop finally 1`,
  `loop finally 2`, `loop 3`, `loop finally 3`; async `try`/`await`/`catch`/`finally`
  gave `af finally` then `caught Error: rejected`; `Promise.reject(...).finally(...)`
  printed `promise finally` then `still rejected Error: p`; `Promise.resolve(1)
  .finally(() => 99)` gave `finally keeps value 1`. `return Promise.reject(...)`
  inside `try` without `await`: `try without await: Error: escaped` (the `catch` did
  not run). broken/: `catch (error) { error.message }` TS18046 "'error' is of type
  'unknown'."
- Generators: `for...of` with `break` over a generator with `finally`: `got 1`, `sync
  generator cleanup`; the async generator with `for await`: `got async 1`, `async
  generator cleanup`; a generator is disposable (`typeof g[Symbol.dispose]`
  `function`) and `using it = g` ran its `finally` (`sync generator cleanup`, then
  `after using: true` for `done`).
- using/await using: `open a`, `open b`, `work with a b`, `close b`, `close a`; a
  throwing body still closed (`open c`, `close c`, `caught Error: body failed`); body
  and disposal both throwing: `SuppressedError: An error was suppressed during
  disposal`, `error: Error: close d failed | suppressed: Error: body failed`; `using
  nothing = null` allowed; `DisposableStack`: after `move()` `stack disposed after
  move: true`, the moved stack disposed `deferred 2`, `deferred 1`; `return` inside
  the block: `open e`, `close e`, `returning e`; `await using` an async disposable:
  `holding object`, `async release` (after a 20 ms wait), `after block`; `await using`
  a sync disposable: `open ...`, `body ...`, `close ...`. tsc: a non-disposable
  initializer TS2850 "The initializer of a 'using' declaration must be either an
  object with a '[Symbol.dispose]()' method, or be 'null' or 'undefined'." (also for
  an object with only `[Symbol.asyncDispose]` under plain `using`); an unread `using`
  binding TS6133 "'c' is declared but its value is never read." under
  `noUnusedLocals`; `_lease` is exempt. Without @types/node (`types: []`, lib es2025):
  TS2318 "Cannot find global type 'Disposable'.", TS2304 "Cannot find name
  'Disposable'.", TS2550 for `Symbol.dispose`; adding esnext.disposable fixed all.
  @types/node 26.6.6 index.d.ts has `/// <reference lib="esnext.disposable" />`, so
  today's acme-orders config already types `using` (probe: no error).
- `return` without `await` in an `await using` block (examples-to-be
  clinic-early-release): `no await: acquired`, `no await: released`, `no await: work
  done`, `await: acquired`, `await: work done`, `await: released` (identical in three
  runs; the writer re-runs five times).
- Files: `await using file = await open(path, "w")` inside a
  `mkdtempDisposableSync(join(tmpdir(), "acme-export-"))` block wrote and read back
  `id,total` / `A-1001,2500`; after the block `temp dir exists after block: false`.
- Abort: `before false undefined`; listener `abort event, aborted = true`; second
  `abort()` fired no second event; default reason `AbortError: This operation was
  aborted true true` (`instanceof DOMException`, `instanceof Error`), `name`
  `AbortError`, legacy `code` 20; custom reason `Error: user cancelled`;
  `throwIfAborted: Error: user cancelled`; `AbortSignal.abort()` reason `AbortError:
  This operation was aborted`; EventTarget: `ping 1`, `ping 2`, `once`, and after
  aborting the listeners' signal `dispatch after abort: true` with no listener output;
  `AbortSignal.timeout(20)` checked at 40 ms: `timeout: true TimeoutError: The
  operation was aborted due to timeout TimeoutError`; `AbortSignal.any([user,
  AbortSignal.timeout(60)])` checked at 80 ms after the timeout: `TimeoutError` (first
  reason kept); `fetch(url, { signal: AbortSignal.abort() })` rejected with `AbortError:
  This operation was aborted` without a network request, and with a custom reason
  `Error: mine`. tsc accepted all of it under the current config.
- Mock timers: `AbortSignal.timeout(100)` then `tick(100)`: `aborted after tick(100):
  false`; a controller aborted by a global `setTimeout` is mockable (not aborted after
  `tick(99)`, aborted after `tick(1)`); an abortable sleep rejected with `AbortError`
  and called the mocked `clearTimeout` once (`mock.method(globalThis,
  "clearTimeout")`).
- Listener pile-up: 12 sleeps with one signal and no removal: `abort listeners: 12`
  (`getEventListeners` from node:events); no warning was printed.
- Lab prototype (acme-orders/src/, deleted): errors.mts, retry.mts, lock.mts and the
  changed import-orders.mts as in section 1 (1.7.8 API), with tests: errors 1, retry
  4, lock 3, import-orders 5 new plus 1 changed: `npm test` 177 passing (baseline
  164); `npm run typecheck` (both configs) passed with the `lib` change; tsx 4.23.15
  ran `await using` in tests. The changed 1.6 test's `feed.requests` went from 2 to 1.
  Retry tests used loops of `await Promise.resolve()` to let the retry reach its
  `sleep` before `tick`; the writer replaces them with call gates (1.7.6 entry).
- tsconfig `lib` probe: with `["es2025", "esnext.temporal", "esnext.disposable",
  "esnext.error"]`, `npm run typecheck` (src and web) and typecheck:examples passed,
  and `tsc -p` on every examples/1.*/broken/ folder produced byte-identical output
  before and after (38 lines).
- Sources fetched on 2026-12-02: tc39/proposals finished-proposals.md and README.md
  (raw.githubusercontent.com); https://tc39.es/ecma262/ (draft dated November 24, 2026;
  introduction text for ES3, 2018, 2019, 2021, 2022, 2026; `DisposableStack`,
  `SuppressedError`, `Error.isError` present); MDN JSON for Error/cause,
  AggregateError, Error/isError, try...catch, Statements/using, Statements/await_using,
  DisposableStack, SuppressedError, AbortSignal/timeout_static, AbortSignal/any_static,
  AbortController, AbortSignal/throwIfAborted, EventTarget/addEventListener (Baseline
  fields as in section 5); https://nodejs.org/api/globals.json and
  https://nodejs.org/api/fs.json (history tables); https://nodejs.org/en/blog/release/
  v24.0.0; https://v8.dev/features/explicit-resource-management (May 2025);
  https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-2.html;
  https://www.typescriptlang.org/tsconfig/ (useUnknownInCatchVariables: "Released:
  4.4", default true if strict).

Not verified yet (the writer checks on the day and logs; if unverifiable, state it as
unverified or drop it):

- The exact output of every example marked "writer probes" (lost cause chain text,
  Result outputs, ignored Result, ignored signal, cancel-import order, abort-not-undo
  order, retry duplicate counts, masked-error wording, starter outputs).
- The grep pattern that keeps only stable lines of an uncaught custom error (1.7.2);
  the run-time `TypeError` text for `using` a non-disposable value.
- tsc's code and message for reading a Result's success field without checking `ok`
  (expected TS2339).
- MDN's compat table details for `using` (which browsers), and whether MDN has a
  "JavaScript resource management" guide page (further reading).

## 7. Notes recorded by section writers

(Empty. Section writers append dated notes here: exercise solution notes (1.7.10),
interview follow-up notes (1.7.11), quiz answer notes (1.7.12), and any choice a later
section relies on.)

- 2026-12-02 (1.7.2): examples/1.7/app-error.mts is the shared, silent module for
  `ErrorCode`, `AppError(message, code, retryable, options?)` and
  `ValidationError(message, options?)` (code `INVALID_INPUT`); later sections import
  it. examples/1.7/supplier-line.mts holds `parseUnitPrice` and `parseSupplierLine`
  (silent). The temporary `lib` override is in examples/tsconfig.json (removed in
  1.7.8).
- 2026-12-02 (1.7.3): examples/1.7/broken/ exists (tsconfig.json extends
  ../../tsconfig.json); later broken examples add files there. finally-order.mts,
  finally-what-ifs.mts, export-cleanup.mts and return-without-await.mts are the saved
  files the quiz (q1-finally) and Answer Key may cite for `finally` behavior
  (`from finally`, `Error: cleanup failed`, `n changed to 2` then `1`).
- 2026-12-02 (1.7.4): saved files for citations: result-basics.mts (`ok 3`,
  `error ValidationError: quantity must be a positive integer, got "-1"`),
  csv-lines.mts (`3 ok, 2 failed:`, `AggregateError: 2 of 5 lines invalid
  (errors.length: 2)`), ignored-result.mts (`broken: shipped: 2`, `fixed: shipped: 1`),
  broken/result-unchecked.mts (TS2339 "Property 'quantity' does not exist on type
  'QuantityResult'.").
- 2026-12-02 (1.7.5): examples/1.7/abortable.mts exports the abortable
  `sleep(ms, signal)` (silent; rejects with `signal.reason`, clears its timer, removes
  its listener); 1.7.6 may import it. Saved files for citations: abort-basics.mts
  (`ping 1`, `ping 2`, `once`, `abort event: true`, `reason: AbortError: This operation
  was aborted true`, `throwIfAborted: Error: user cancelled`), cancel-import.mts
  (`page 1`, `page 2`, `stopped: AbortError: ...`, `slow page: TimeoutError: The
  operation was aborted due to timeout`), abort-not-undo.mts (`client: AbortError`
  then `server: created A-1001`), abort-what-ifs.mts (`fetch: AbortError: ...`,
  `any: Error: first`), abort-timeout.test.mts (mock timers vs
  `AbortSignal.timeout`), ignored-signal.mts (`broken: aborted`, then `broken: page 3
  fetched`, `broken: finished`).
- 2026-12-02 (1.7.6): examples/1.7/retry-page.mts is silent and exports `Page`,
  `RetryOptions` (`attempts`, `baseMs`, `maxMs`, required `signal`, required `random`,
  optional `onRetry(attempt, error, delayMs)`), `backoffDelay`, `jittered`,
  `isRetryable`, `retryPage`. Saved files for citations: backoff.mts (`no jitter:  100
  200 400 800 1000`, `random 0.5: 75 150 300 600 750`, `random 0:   50 100 200 400
  500`), retry-page-demo.mts (`attempt 1 failed: AppError: 503 from supplier; wait 20
  ms`, `attempt 2 ... wait 40 ms`, `attempt 3 ok`), retry-page.test.mts (4 tests:
  delays `[100, 200]`, ValidationError 1 call, abort -> AbortError 1 call,
  `AggregateError` `failed 3 times` with 3 errors), retry-what-ifs.mts (`retry
  everything: 3 calls`, `classified: 1 call`, `retry 20, no cap: 52428800 ms = 14.6
  h`, `3600 calls per hour`), retry-duplicate.mts (`no key: charges recorded: 2`,
  `idempotency key: charges recorded: 1`).
- 2026-12-02 (1.7.7): saved files for citations: using-basics.mts (`open a`, `open
  b`, `work with a b`, `close b`, `close a`; `open c`, `close c`, `caught Error: body
  failed`; `SuppressedError: An error was suppressed during disposal`, `error: Error:
  close d failed | suppressed: Error: body failed`; `open e`, `stack disposed after
  move: true`, `work with a pair, disposed: false`, `deferred cleanup`, `close e`),
  export-file.mts (`id,total`, `A-1001,2500`, `good: temp folder exists after the
  block: false`, `bad: ValidationError: negative total in A-1002`, `bad: temp folder
  exists after the block: false`), lease.mts (`acquired S-1`, `importing S-1`,
  `released S-1`, `saved 2`; S-9 released before `caught Error: feed S-9 is down`),
  using-what-ifs.mts (`open e`, `close e`, `returning e`; `no handle, no error`; `first
  page 1`, `generator cleanup`; `open g`, `body g`, `close g`), masked-error.mts
  (`brokenSave: Error: close failed`; `fixedSave: SuppressedError: ...` with `error:
  Error: close failed`, `suppressed: Error: save failed`),
  broken/using-not-disposable.mts (TS2850; run: `TypeError: Symbol(Symbol.dispose) is
  not a function`). Section 1.7.9's clinic item 1 (early release without `return
  await`) is forward-referenced from the trade-offs.
- 2026-12-03 (1.7.8): lab files for citations: acme-orders/src/lib/errors.mts,
  retry.mts (`RetryOptions` adds `onRetry`), lock.mts (`KeyedLock`, `LockLease`) and
  src/orders/import-orders.mts (`ImportError(message, cause, saved)`, message `import
  stopped (1 saved): could not save A-1002`; `importFromSupplier` with `await using
  _lease` and `return await`). Test names quoted in the section's outputs; `npm test`
  178. Clinic item 1 (early release without `return await`) is cited from Step 6.
- 2026-12-03 (1.7.10): 219 prose words (ceiling 240). Exercise titles: "Guided: a
  catch that hides bugs", "Guided: a cancellable quote", "Independent: order lines",
  "Independent: report sources", "Challenge: retry bugs", "Challenge: keep both
  errors". Four starters kept in examples/1.7/exercises/; solutions probed in
  throwaway files and deleted (notes below). Deviations from the 1.7.10 plan bullet:
  `withConnection(connect, work)` takes an injected `connect` so tests choose a failing
  close; the retry starter has no `ValidationError` class (noUnusedLocals), the
  solution adds it; Independent 1 overlaps Section 1.7.4's csv-lines.mts (which has a
  `requireAll`), so it parses a whole `sku,quantity` file, skips blank lines and
  handles an empty file; solutions are self-contained (own small error classes, no
  import of ../app-error.mts).
- 2026-12-03 (1.7.11): 976 prose words (ceiling 1,000; answers 73-82 words, questions
  6-11 words, follow-ups 5-7 words). Ten questions as listed in 1.7.11, wording as
  planned. Every example an answer cites was re-run on Node.js 26.14.0 (outputs match
  the notes above); tests re-run with `--test-timeout=5000` (error-classes 1,
  abort-timeout 2, retry-page 4; acme-orders errors, retry, lock and import-orders test
  files 17, all pass). Two small examples added to back follow-ups (not shown in
  1.7.11): examples/1.7/finally-never.mts and examples/1.7/broken/catch-annotated.mts
  (see "Interview follow-up notes (1.7.11)"). No terms.
- 2026-12-03 (1.7.12): 129 prose words (ceiling 140). Nine questions as planned;
  three code files in examples/1.7/quiz/ (q1-finally.mts, q4-cause.mts,
  q7-using-order.mts). Two backing files added, not shown in 1.7.12:
  examples/1.7/quiz/which-to-retry.mts (question 3) and
  examples/1.7/broken/lease-unread.mts (question 8, TS6133). See "Quiz answer notes
  (1.7.12)". No terms.
- 2026-12-03 (1.7.13): 181 prose words (ceiling 200). examples/1.7/cheat-sheet.mts
  (eight rules, output identical over six runs). Further reading: seven bullets, all
  HTTP 200; the TC39 bullet links tc39.es/proposal-explicit-resource-management/
  instead of the github.com repository (not fetchable from the session; decision
  2026-12-03). No terms.
- 2026-12-03 (1.7.14): 726 prose words (floor 700, ceiling 770). Solutions saved in
  examples/1.7/solutions/ (six modules, six tests, four demos; 19 tests pass). The
  retry-abort test asserts the rejection without a timer tick (fails fast); the
  guided-1 demo prints the cause's name only. No terms. Chapter drafted.

### Exercise solution notes (1.7.10)

Each solution was probed on 2026-12-03 with Node.js 26.14.0 in throwaway files under
examples/1.7/solutions/ (deleted afterwards); `npm run typecheck:examples` passed with
them and with the four starters, every line at most 90 characters, no non-ASCII
characters. The 1.7.14 writer recreates and reruns them (each file starts with
`// file: examples/1.7/solutions/<name>`; solution modules only export, demos live in
`*-demo.mts` and wrap their work in `async function main()` (no top-level `await`,
Chapter 1.8); tests never import a demo). `node --test --test-timeout=5000
examples/1.7/solutions/*.test.mts`: 19 tests, 19 pass, 0 fail, three runs identical
(durations vary). Each demo run five times, identical md5. Starters (kept,
type-checked, each starts with `// file:` then a "Starter for the exercise ..."
comment; each run five times with identical output):

```text
$ node examples/1.7/exercises/ex-swallowed-error.mts
malformed: { currency: 'EUR', taxRate: 0.2 }
valid:     { currency: 'EUR', taxRate: 0.2 }
$ node examples/1.7/exercises/ex-abortable-quote.mts
Error: quote for MUG-1 timed out after 20 ms
quote finished anyway: MUG-1
$ node examples/1.7/exercises/ex-retry-bugs.mts
delays: 100 200 400 800 1600 (maxMs 1000)
failed: TransientError: supplier busy (call 1)
calls: 1
$ node examples/1.7/exercises/ex-connection-leak.mts
Error: close failed
```

Starter shapes. ex-swallowed-error.mts: `interface TenantSettings { readonly currency:
string; readonly taxRate: number }`, `defaults` EUR 0.2; `loadTenantSettings(json)`
does `const raw = JSON.parse(json)` (comment glosses `any`, Chapter 1.10) and returns
`{ currency: raw.currency, taxRate: raw.taxes.rate }` (typo: the field is `tax`) inside
`try`, with `catch { return defaults; }`; inputs `'{"currency": "USD",'` and
`'{"currency": "USD", "tax": {"rate": 0.07}}'`. ex-abortable-quote.mts: `prices` Map
MUG-1 1250 (cents); `fetchQuote(sku)` resolves in a 50 ms global `setTimeout` after
logging `quote finished anyway: ${sku}`; `quoteWithin(sku, ms)` races it against a
`new Promise<number>((_resolve, reject) => ...)` timer (Section 1.6.5); `main` uses
20 ms. ex-retry-bugs.mts: `TransientError` (own `name`); `RetryOptions { attempts,
baseMs, maxMs, signal, random }`; non-abortable `sleep(ms)`; `retryDelay(retry,
options)` = `Math.round(baseMs * 2 ** (retry - 1) * (0.5 + random() / 2))` (bug 1: no
`Math.min` with `maxMs`); `retry(operation: () => Promise<string>, options)` loops
with `try { return operation(); }` (bug 4: no `await`), `catch` stores `lastError`
and sleeps for every error (bug 2), never checks the signal and sleeps without it
(bug 3), then `throw lastError`; `main`: attempts 5, base 100, max 1000, random `() =>
1`, `flaky` throws `TransientError(`supplier busy (call ${calls})`)` on calls 1-2.
Bugs 2 and 3 show only once bug 4 is fixed. ex-connection-leak.mts: `class
FakeConnection` with `#closeFails`, `query(sql)` (throws `Error("query failed")` for
`""`, else 3), `close()` (throws `Error("close failed")` when `#closeFails`);
`withConnection(connect, work)` = `const connection = await connect(); try { return
await work(connection); } finally { await connection.close(); }`.

- Guided 1, ex-swallowed-error.mts + test + demo: own `ValidationError extends Error`
  (`name`); same `try`, typo fixed (`raw.tax.rate`); `catch (error: unknown)`: `if
  (error instanceof SyntaxError) throw new ValidationError("tenant settings are not
  valid JSON", { cause: error }); throw error;`. Demo (starter inputs; prints
  `String(error)` and `  cause:` with `String(error.cause)` when `error instanceof
  Error`):
  ```text
  ValidationError: tenant settings are not valid JSON
    cause: SyntaxError: Expected double-quoted property name in JSON at position 19 (line 1 column 20)
  settings: { currency: 'USD', taxRate: 0.07 }
  ```
  (the cause line is 99 characters: fold it or print `error.cause.name` only if the
  Answer Key pastes it.) Tests: "reads valid settings" (deepEqual USD 0.07);
  "malformed JSON becomes a ValidationError with the SyntaxError as cause"
  (`assert.throws` with a predicate `error instanceof ValidationError && error.cause
  instanceof SyntaxError`); "any other error is rethrown unchanged" (input `"null"`,
  valid JSON, so reading `null.currency` throws; `assert.throws(..., TypeError)`). 3
  pass. Mutation probes: the starter's catch-all (typo fixed) fails tests 2 and 3;
  the typo kept fails test 1.
- Guided 2, ex-abortable-quote.mts + test + demo: `fetchQuote(sku, signal:
  AbortSignal)` has the shape of abortable.mts's `sleep` (reject at once if
  `signal.aborted`; `onAbort` clears the timer and rejects with `signal.reason`; the
  timer removes the listener, then resolves the price; `addEventListener("abort",
  onAbort, { once: true })`). `quoteWithin(sku, ms, signal?)`: `const timeout = new
  AbortController()`; a global `setTimeout` aborts it after `ms` with `new
  Error(`quote for ${sku} timed out after ${ms} ms`)`; `signals = signal ===
  undefined ? [timeout.signal] : [signal, timeout.signal]`; `try { return await
  fetchQuote(sku, AbortSignal.any(signals)); } finally { clearTimeout(timer); }`. Demo
  (limits 20 then 100 ms, real timers, order only):
  ```text
  Error: quote for MUG-1 timed out after 20 ms
  price: 1250
  ```
  (no `quote finished anyway` line). Tests, each with `t.mock.timers.enable({ apis:
  ["setTimeout"] })`: "on time: the price, and no listener left on the signal"
  (`fetchQuote` with a controller's signal, `tick(50)`, 1250, then
  `getEventListeners(caller.signal, "abort").length` 0, from node:events, Section
  1.7.9); "timed out: rejects, and the supplier's timer is cleared" (spy `const clear
  = t.mock.method(globalThis, "clearTimeout")` created after `enable`, gloss spy
  Chapter 10.2; `quoteWithin("MUG-1", 20)`, `tick(20)`, rejects with the message,
  `clear.mock.callCount()` 2: fetchQuote's timer, then quoteWithin's); "caller
  aborted: rejects with the caller's reason" (limit 100, `tick(10)`,
  `abort(new Error("user left the page"))`). 3 pass. Mutation probes: without
  `removeEventListener` test 1 fails (actual 1, expected 0); without either
  `clearTimeout` test 2 fails (actual 1, expected 2). The tests alone could not see the
  leaked timer or listener; the listener count and the spy are what catch them.
- Independent 1, ex-order-lines.mts + test (no demo): own `ValidationError`;
  `interface OrderLine { readonly sku; readonly quantity }`; `type LineResult` = `{ ok:
  true; line } | { ok: false; error: ValidationError }` (readonly, comment "concrete
  until Chapter 1.11 makes it generic"); `parseOrderLines(csv)`: `for (const [index,
  text] of csv.split("\n").entries())`, skip `text.trim() === ""`, `lineNo = index +
  1`, `const [sku = "", quantityText = ""] = text.split(",")`; errors `line ${lineNo}:
  no SKU` and `line ${lineNo}: bad quantity "${quantityText}"` (not a positive
  integer). `requireAll(results)` as csv-lines.mts: `AggregateError(errors, `${n} of
  ${total} lines invalid`)`. Tests: "an all-good file gives every line"
  (`"MUG-1,3\nTEE-2,1\n"`); "two bad lines: one AggregateError naming both"
  (`"MUG-1,3\nTEE-2,-1\n,2\nCAP-4,1"`: message `2 of 4 lines invalid`, errors
  `ValidationError: line 2: bad quantity "-1"` and `ValidationError: line 3: no SKU`);
  "an empty file gives no lines and no error" (`[]` both). 3 pass.
- Independent 2, ex-report-sources.mts + test (no demo): `interface Source extends
  Disposable { readonly name: string }`; `type Open = (name: string) => Source`;
  `openReportSources(names, open): DisposableStack` = `using stack = new
  DisposableStack(); for (const name of names) stack.use(open(name)); return
  stack.move();`. Tests with `recorder(log)` (throws `cannot open ${name}` for
  "bad", logs `open <name>`, dispose logs `close <name>`): "success: all open until
  the caller disposes, then closed in reverse" (inside a `{ using _sources = ... }`
  block: three opens; after it `close prices`, `close stock`, `close orders`); "the
  third open fails: the first two are closed at once" (`assert.throws` message
  `cannot open bad`; log `open orders`, `open stock`, `close stock`, `close orders`).
  2 pass. Mutation probe: `return stack` without `move()` fails test 1.
- Challenge 1, ex-retry-bugs.mts + test + demo: own `TransientError` and
  `ValidationError`; `sleep(ms, signal)` copied from abortable.mts; fix 1
  `Math.min(baseMs * 2 ** (retry - 1), maxMs)`; loop starts with
  `options.signal.throwIfAborted()` (fix 3); `return await operation()` (fix 4);
  `catch`: `if (!(error instanceof TransientError) || options.signal.aborted) throw
  error;` (fixes 2, 3); sleeps only `if (attempt < options.attempts)`, with the signal
  (fix 3). Demo (baseMs 20 so the real waits are 20 and 40 ms; delays line computed
  with base 100):
  ```text
  delays: 100 200 400 800 1000 (maxMs 1000)
  result: page 1
  calls: 3
  ```
  Tests: options attempts 5, base 100, max 1000, random `() => 1`; `failing(...errors)`
  (throws each error in turn, then `"page 1"`, counts `calls`); `settle()` awaits
  `Promise.resolve()` five times so the retry reaches its next `setTimeout` before a
  tick (the 1.7.14 writer may use retry-page.test.mts's gate instead if it adds an
  `onRetry`). "waits are capped at maxMs" (100 200 400 800 1000); "a rejection is
  retried until the third call succeeds" (mock timers, ticks 100 and 200, 3 calls);
  "a ValidationError is not retried" (1 call); "an abort during the wait stops the
  retries" (mock timers, abort `new Error("import cancelled")` during the first wait,
  rejects with it, `tick(1000)`, 1 call). 4 pass. Mutation probes, one bug at a time:
  bug 1 fails test 1; bug 2 fails test 3 (it then sleeps a real 100 ms); bug 3
  (no signal checks, non-abortable sleep) fails test 4 only by the 5,000 ms test
  timeout; bug 4 fails tests 2 and 4.
- Challenge 2, ex-connection-leak.mts + test + demo: `FakeConnection` gains `#log:
  string[]` (constructor `(closeFails, log)`; `close()` pushes `"close"` first) and
  `async [Symbol.asyncDispose]() { await this.close(); }`; `withConnection` = `await
  using connection = await connect(); return await work(connection);`. Demo (both
  fail; prints `String(error)` and, for a `SuppressedError`, `  error:` and
  `  suppressed:`):
  ```text
  SuppressedError: An error was suppressed during disposal
    error: Error: close failed
    suppressed: Error: query failed
  ```
  Tests via `run(closeFails, sql, log)` (work logs `"work"`): "success: the result,
  then close" (3; log `work`, `close`); "work fails: its error, and the connection is
  still closed"; "close fails: the close error"; "both fail: a SuppressedError keeps
  both" (`error.error` close failed, `error.suppressed` query failed). 4 pass.
  Mutation probe: the starter's `try`/`finally` fails test 4 only.

### Interview follow-up notes (1.7.11)

Each claim was tested on 2026-12-03 with Node.js 26.14.0 by running the saved file
named in the item (no scratch files). The 1.7.14 writer answers each follow-up in 2-3
sentences, re-runs the named files and quotes only their output.

1. What does `JSON.stringify` do to errors? It copies own enumerable properties only;
   `message`, `stack` and `cause` are own but non-enumerable, so a plain `Error` becomes
   `{}`, and an error class keeps only its class fields. Fix: copy the fields into
   plain data (`toLogEntry`). Backing: error-what-ifs.mts (`[] {}` for
   `Object.keys(caused)` and `JSON.stringify(caused)`), clinic-serialize.mts (`plain:
   {}`; `coded: {"name":"ValidationError","code":"INVALID_INPUT","retryable":false}`;
   the `toLogEntry` JSON with `message` and a nested `cause`).
2. When does `instanceof Error` fail? For errors from another realm (a separate set of
   built-ins, such as a `node:vm` context or an iframe), whose `Error` is a different
   class; also for thrown non-errors. `Error.isError` (ES2026) recognizes real errors
   from any realm and rejects look-alike objects. Backing: error-what-ifs.mts
   (`true false`: `Error.isError(foreign)`, `foreign instanceof Error`),
   error-classes.mts (`true false`: real error vs look-alike).
3. What if an awaited promise never settles? The function stays suspended at that
   `await`, so neither the rest of `try` nor `finally` ever runs; when nothing else is
   queued, Node.js simply exits (code 0) with the cleanup never done. Fix: make every
   wait settle, with an abort signal or a timeout (Section 1.7.5); then `finally`
   runs. Backing (new): examples/1.7/finally-never.mts, run five times, identical:
   ```text
   $ node examples/1.7/finally-never.mts; echo "exit code: $?"
   abortable: finally
   abortable: Error: gave up after 20 ms
   main done; nothing else is queued, so Node.js exits
   exit code: 0
   ```
   (`forever: finally` never prints.) It aborts with a controller and `setTimeout`.
4. Can you write `catch (error: Error)`? No: tsc allows only `unknown` or `any` as a
   catch annotation (TS1196), because the compiler cannot know what was thrown; type
   stripping removes the annotation, so Node.js runs the file anyway, which is why the
   check belongs in code (`instanceof`). Backing (new):
   examples/1.7/broken/catch-annotated.mts:
   ```text
   $ npx tsc -p examples/1.7/broken | grep catch-annotated | fold -s -w 90
   examples/1.7/broken/catch-annotated.mts(5,19): error TS1196: Catch clause variable type 
   annotation must be 'any' or 'unknown' if specified.
   ```
   `node examples/1.7/broken/catch-annotated.mts` printed the `SyntaxError` message
   `Expected property name or '}' in JSON at position 1 (line 1 column 2)` and `0`,
   exit code 0 (the 1.7.14 writer may quote this only after re-running it).
5. Can Results and exceptions be mixed? Yes, at boundaries: csv-lines.mts's
   `parseLine` catches `parseUnitPrice`'s throw and returns a Result whose error keeps
   it as `cause`, and `requireAll` turns the failures back into one thrown
   `AggregateError` for all-or-nothing callers. Backing: csv-lines.mts (`line 5: bad
   price <- RangeError: not a decimal amount: "12"`, `AggregateError: 2 of 5 lines
   invalid (errors.length: 2)`).
6. How do you add a timeout? Combine the caller's signal with `AbortSignal.timeout(ms)`
   through `AbortSignal.any`; whichever aborts first wins and its reason is kept, so a
   timeout reads `TimeoutError`. In tests use a controller and `setTimeout` instead
   (mock timers do not advance `AbortSignal.timeout`). Backing: cancel-import.mts
   (`slow page: TimeoutError: The operation was aborted due to timeout`),
   abort-what-ifs.mts (`any: Error: first`), abort-timeout.test.mts (2 pass).
7. Then how do you retry safely? Send the same idempotency key on every try so the
   server ignores repeats (Chapter 7.3), or retry only operations that are idempotent
   anyway. Backing: retry-duplicate.mts (`no key: charges recorded: 2`, `idempotency
   key: charges recorded: 1`).
8. Why cap and limit retries? Without a cap, doubling waits grow without bound; without
   an attempt limit, a dead service is called forever and the retries add load exactly
   when it struggles. Backing: retry-what-ifs.mts (`retry 20, no cap: 52428800 ms =
   14.6 h`, `retry 20, cap 1000: 1000 ms`, `no attempt limit: 3600 calls per hour,
   forever`).
9. Why `return await` inside `await using`? `return promise` ends the block, and so
   disposes the resource, when the promise is returned, not when it settles; the lease
   is released while the work still runs, and tsc is silent. Backing:
   clinic-early-release.mts (`no await: acquired`, `no await: released`, `no await:
   work done`; `await: acquired`, `await: work done`, `await: released`).
10. How do you test the cancel path? Hold the controller in the test, start the import
    with a save that hangs until its signal aborts, wait on a gate
    (`Promise.withResolvers`) until the save has started, abort, then assert the
    rejection: an `ImportError` whose cause is named `AbortError` and whose `saved` is
    `["A-1001"]`; a second test checks that the first failure aborts the save in
    flight. Backing: acme-orders/src/orders/import-orders.test.mts, tests "the caller's
    abort ends the import with an AbortError cause" and "the first failure aborts the
    save still in flight" (both pass with `--test-timeout=5000`).

### Quiz answer notes (1.7.12)

Recorded 2026-12-03 for the 1.7.14 writer. Every file run from the repository root with
Node.js 26.14.0; the three quiz files and which-to-retry.mts five times each with
identical output (md5); `npm run typecheck:examples` passes with examples/1.7/quiz/.
Every answer cites a saved file whose real run on 2026-12-03 shows it; no probes.
Re-run all before quoting. Questions 2 and 3 must explain why only: the fixes
(`return await`, classifying errors) are Challenge 1's solution (retry bugs 4 and 2),
already in the Answer Key; do not repeat that solution's code here.

1. Code: examples/1.7/quiz/q1-finally.mts. Real output:
   ```text
   $ node examples/1.7/quiz/q1-finally.mts
   finally: sum is 99
   10
   fallback
   ```
   `return sum` fixes the return value (10) before `finally` runs; assigning 99 to the
   variable changes the variable, not that value. In `label`, the `return` inside
   `finally` replaces the pending throw, so the error is lost and `caught ...` never
   prints (Section 1.7.3's table; finally-order.mts `n changed to 2` then `1`,
   finally-what-ifs.mts `from finally`). tsc and Node.js are silent about it.
2. `return promise` leaves the `try` as soon as the promise is returned, so a later
   rejection settles outside it and the `catch` (and its fallback) never sees it;
   `return await` waits inside `try`, so the rejection is thrown there. Backing:
   examples/1.7/return-without-await.mts (`priceBroken: escaped Error: no price for
   MUG-1`, `priceFixed: 0`); same mechanism for `await using`: clinic-early-release.mts
   (lease released before `work done`).
3. Retry only the 503: it is transient (the service may be back in a moment) and the
   page fetch is idempotent. The invalid row and the 401 are permanent: the same row
   and the same refused key fail the same way every time, so retries only add load and
   delay the real fix (a corrected row, a new key). Backing (new):
   examples/1.7/quiz/which-to-retry.mts (uses retry-page.mts; not shown in 1.7.12):
   ```text
   $ node examples/1.7/quiz/which-to-retry.mts
   503 answer: 2 calls, got page 1
   invalid row: 1 call, ValidationError: row 7: quantity is -1
   401 answer: 1 call, Error: 401 from supplier: key refused
   ```
   The 401 is a plain `Error`, so `isRetryable` (only `AppError` with `retryable`
   true) does not retry it; retry-what-ifs.mts shows the cost of retrying a permanent
   error (`retry everything: 3 calls`, `classified: 1 call`).
4. Code: examples/1.7/quiz/q4-cause.mts. Real output:
   ```text
   $ node examples/1.7/quiz/q4-cause.mts
   ImportFailed: import stopped
     Error: row "CUP-2,abc" is invalid
       RangeError: not a number: "abc"
   false undefined
   ```
   Each layer wraps the one below with `{ cause }`, so walking `.cause` goes from the
   outermost (most general) error to the root cause; the first row parses, `map`
   stops at the second. The loop ends when `cause` is `undefined` (not an `Error`).
   An error created without options has no own `cause` property at all (`"cause" in`
   is `false`) and reading it gives `undefined` (Section 1.7.2).
5. A `DOMException` whose `name` is `TimeoutError` (message `The operation was aborted
   due to timeout`), not the `AbortError` that a plain `abort()` gives; so code can
   tell a timeout from a user's cancel. Backing: examples/1.7/cancel-import.mts
   (`stopped: AbortError: This operation was aborted`, `slow page: TimeoutError: The
   operation was aborted due to timeout`).
6. Abort is client-side only: it rejects the client's promise and stops waiting, but
   the request already reached the server, which never sees the signal and finishes
   the work. Make the operation idempotent (key, Chapter 7.3) or check afterwards.
   Backing: examples/1.7/abort-not-undo.mts (`client: AbortError: This operation was
   aborted`, then `server: created A-1001`).
7. Code: examples/1.7/quiz/q7-using-order.mts. Real output:
   ```text
   $ node examples/1.7/quiz/q7-using-order.mts
   acquire a
   acquire b
   working with a and b
   dispose b
   deferred cleanup
   dispose a
   caught Error: work failed
   ```
   Disposal runs in reverse order of declaration (b, then the stack, whose `defer`
   callback runs when the stack is disposed, then a), all before the error reaches
   the outer `catch`; no disposer throws, so the error stays `Error: work failed` (no
   `SuppressedError`). Compare using-basics.mts (`close b`, `close a`; `deferred
   cleanup`, `close e`). Do not reveal more of Independent 2's (report sources)
   solution than this order.
8. The lease is held only so that `await using` releases it at the end of the block;
   the code never reads it, and the project's `noUnusedLocals` check reports an unread
   binding (TS6133). The `_` prefix tells tsc (and readers) it is unread on purpose.
   Backing (new): examples/1.7/broken/lease-unread.mts:
   ```text
   $ npx tsc -p examples/1.7/broken | grep lease-unread | fold -s -w 90
   examples/1.7/broken/lease-unread.mts(12,15): error TS6133: 'lease' is declared but its 
   value is never read.
   ```
   (only `lease`; `_lease` in the same file is not reported). `node
   examples/1.7/broken/lease-unread.mts` runs both (type stripping ignores the
   check): `importing S-1`, `released S-1`, `importing S-2`, `released S-2`. Also
   using-basics.mts's comment and Section 1.7.7.
9. The failing save calls `stop.abort(error)` on the import's own controller; the
   combined signal passed to every `save` aborts, so a store that honors it stops the
   saves in flight; their rejections are passed on unchanged (`signal.aborted`), no
   new page is fetched, and the import rejects with one `ImportError` whose `saved`
   lists only the orders finished before the stop and whose cause is the first
   failure. Backing: acme-orders/src/orders/import-orders.mts and its tests "the first
   failure aborts the save still in flight" (`aborted` is `["A-1001"]`) and "a failed
   save stops the import; the error lists what was saved" (`import stopped (1 saved):
   could not save A-1002`, `feed.requests` 1); both pass with
   `node --test --test-timeout=5000 src/orders/import-orders.test.mts` in acme-orders.
