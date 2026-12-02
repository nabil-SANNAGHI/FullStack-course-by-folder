# Chapter 1.6 Plan — Asynchronous JavaScript: Event Loop, Promises & Async/Await

Status: approved (automatic, 2026-12-02)

Written 2026-12-02. Binding for sections 1.6.1-1.6.14. Follows course/plans/part-01.md
(approved, binding: term ownership section 3, allowed-before-taught section 4, example
conventions section 5, lab arc section 6 row 1.6, word budget section 7, versions
section 8) and course/decisions.md (default anatomy mapping, 2026-11-17; "Reproducible
error output", 2026-11-18; "Examples must not import acme-orders code" and "Planning
rules from the Chapter 2.2 review", 2026-11-19; "Section budgets are ceilings from
Chapter 2.4", 2026-11-19; Part 01 plan approved, 2026-12-01; the Chapter 1.2 timing
decision (real-timer demos print order only, tests and what-ifs use node:test
`mock.timers`), 2026-12-01; "Section 1.2.11 word budget", 2026-12-01; "Section 1.3.14
answer key", 2026-12-02; the Chapter 1.4 and 1.5 review resolutions, 2026-12-02,
including the check-book rule on prose lines starting "1. "). Shape follows
course/plans/chapter-1.5.md. No deviation from the Part plan.

## 1. Sections

Files live in book/01-javascript-typescript/. Examples live in examples/1.6/, are `.mts`
files run from the repository root with `node examples/1.6/<file>.mts` (Node.js type
stripping; no tsx), and are type-checked by examples/tsconfig.json through
`npm run typecheck:examples` (its include pattern already covers examples/1.6/; `lib`
es2025 is inherited from acme-orders/tsconfig.json since Section 1.5.7, so
`Promise.withResolvers` (es2024) and `Promise.try` (es2025) are typed; no tsconfig
change in this chapter). Example tests are `examples/1.6/*.test.mts` and run with
`node --test <file>`. Files under examples/ never import from acme-orders/ and never
import from another chapter's folder (copy a helper instead). A test file never
imports a module that prints demo output: demo runs live in a separate `*-demo.mts`
file (decision 2026-12-02, 1.3.14), so `node --test` output shows only test lines.

### Toolchain rules (binding)

- Compile errors are produced from examples/1.6/broken/ (excluded from
  typecheck:examples by `*/broken/**`). Its tsconfig.json is a copy of
  examples/1.5/broken/tsconfig.json with the comment naming Chapter 1.6; captured as
  `npx tsc -p examples/1.6/broken | grep '<file-stem>' | fold -s -w 90`, trailing
  spaces removed. The first such command (1.6.4) cites Section 1.5.2 for what broken/,
  `grep` and `fold` do.
- Event-loop ordering is deterministic or it is not shown. Every printed ordering comes
  from a real run on Node.js 26.14.0, run at least five times with identical output
  (the writer logs the count). Orderings that depend only on the queues (synchronous
  code, microtasks, zero-delay timers) are deterministic by specification and need no
  margin. Orderings that depend on how long something takes follow the Chapter 1.2
  rule: real-timer demos print event order only (never a duration, never `Date.now()`
  differences) with delays at least 20 ms apart; what-ifs, the lab's tests and every
  test use node:test `mock.timers` (Section 1.2.7) or `Promise.withResolvers` gates
  that the test settles in a chosen order. No `setImmediate`, `process.nextTick` or
  I/O-callback ordering (Node.js event-loop phases are Chapter 4.1's; `setImmediate`
  versus `setTimeout(0)` order varies between runs in a main module).
- Mock timers: `mock.timers.enable({ apis: ["setTimeout"] })` (add `"Date"` only if the
  example reads the clock) and `tick(ms)` or `runAll()`, then `reset()`, as Section
  1.2.7 taught. They replace the global `setTimeout` and the `node:timers` and
  `node:timers/promises` module objects, but not a destructured import (`import {
  setTimeout } from "node:timers/promises"` is not mocked; nodejs.org/api/test.html,
  "Working with Node.js timers modules", checked 2026-12-02; probe: the lab prototype's
  test waited the real 100 ms with the destructured import). So simulated latency is
  written as `new Promise<void>((resolve) => setTimeout(resolve, ms))` with the global
  `setTimeout`. `runAll()` moves a mocked `Date` straight to the latest timer (probe:
  every timer printed 60), so examples that print the mocked clock step with `tick`.
- Uncaught errors and unhandled rejections print absolute `file:///` paths and
  `node:internal` frames; never paste them. Show an unhandled rejection with two
  commands: `node examples/1.6/<file>.mts 2>&1 | grep -E '^(Error|Node\.js)'` (probe
  printed `Error: feed down` and `Node.js v26.14.0`) and `node examples/1.6/<file>.mts
  > /dev/null 2>&1; echo "exit code: $?"` (probe: `exit code: 1`). Caught errors are
  printed with `String(error)` (stable). Never `console.log` a rejected promise or an
  `allSettled` result holding an `Error`: Node.js prints the stack with paths (probe);
  map results to `status` and `String(reason)` first.
- Promise objects print as `Promise { <pending> }` and `Promise { 1 }` (probes); these
  may be shown. An async generator object prints `Object [AsyncGenerator] {}` (probe).
- node:test output: durations vary (say so); failure output trimmed to the assertion
  message and the `+ actual - expected` lines (say so). Async tests are plain
  `test("...", async () => { ... })`; rejections are asserted with `assert.rejects`
  (glossed at first use, 1.6.4).
- A test that awaits a promise that never settles hangs `node --test` (probe: still
  running after 120 s); every example test file is run with `--test-timeout=5000`
  while writing, and the clinic shows the flag (1.6.9). The book's shown commands stay
  plain `node --test <file>` unless the point is the timeout.
- Entry points: no top-level `await` (part-01.md section 4: Chapter 1.8). An example
  that needs `await` at the top puts its steps in `async function main(): Promise<void>`
  and ends with `main();`. Section 1.6.4 says once why this is right for a script: if
  `main` rejects, nothing handles it, so Node.js reports an unhandled rejection and
  exits with code 1, which is what a failing script should do.
- No timing output at all (the Chapter 1.5 rule): "faster" claims rest on counts
  (requests made, peak in-flight count, items pulled) or on ordering logs.
- TypeScript subset: part-01.md section 4. In this chapter: annotations, `T[]`,
  `readonly T[]`, `interface`/`type` shapes with `readonly` and `?`, string-literal
  unions, `T | undefined`, `as const`, `import type`, function type annotations
  (`(ms: number) => Promise<void>`), `unknown` for rejection reasons and catch
  variables checked with JavaScript checks (`instanceof Error`, `instanceof
  AggregateError`), classes and `#x` (Chapter 1.3), and type arguments to built-in
  generics, read as instantiation: `Promise<number>`, `Promise<void>`,
  `new Promise<number>(...)`, `PromiseWithResolvers<void>`, `PromiseSettledResult`
  read through its `status` check (one line: "TypeScript knows which member you have
  inside the branch; Chapter 1.10", the part-01.md allowance for a two-member union),
  `AsyncIterable<T>`, `AsyncGenerator<T, TReturn, TNext>` (read like Section 1.5.5's
  `Generator`), `AsyncIterator<T>`. `Promise<never>` appears once (1.6.5's timeout
  helper) with the gloss "`never` is the type with no values: this promise can only
  reject; Chapter 1.10". Always annotate a `.catch`/`then` rejection callback
  parameter as `(reason: unknown)`: the lib types it `any` (lib.es5.d.ts), so an
  unannotated parameter turns checking off. Not used: declared generics (`function
  f<T>`), `as` (other than `as const`), `!`, `satisfies`, `keyof`, `typeof` in type
  positions, `Awaited<T>` and other utility types, type predicates, overloads, enums,
  namespaces, `declare`, `@ts-` comments.
- JavaScript outside this chapter's terms: `try`/`catch` only to print a caught error
  or to show where an `await` rethrows a rejection (one clause: "a rejected `await`
  throws, so `try`/`catch` catches it; the statement's full rules are Chapter 1.7");
  no `finally` (neither `try...finally` nor `Promise.prototype.finally`, which 1.6.3
  names in one clause with "Chapter 1.7"); no error subclasses, `cause` or
  `Error.isError` (Chapter 1.7); `AggregateError` only as what `Promise.any` rejects
  with ("an error holding several errors in its `errors` array; Chapter 1.7"); no
  `AbortController`/`AbortSignal` code (Chapter 1.7; 1.6.5 and 1.6.7 say "stopping the
  losing work is cancellation, Chapter 1.7"); no `using`/`await using` (Chapter 1.7);
  no dynamic `import()` or top-level await (Chapter 1.8, named once in 1.6.4); no
  `process.on`, `EventEmitter`, `setImmediate`, `process.nextTick` (Chapters 4.1 and
  4.6, named once in 1.6.2); no worker threads (Chapter 4.2, named once in 1.6.9); no
  memory or GC claims beyond one clause (Chapter 1.9); no `Array.fromAsync` code
  (version box: ES2026, untyped under lib es2025, probe TS2550).
- Errors: `throw new Error(...)` and `throw new RangeError(...)` with the usual gloss;
  rejections always carry an `Error` (opinion with reason in 1.6.3: a stack and a
  `message`; rejecting with a string produced Node.js's `UnhandledPromiseRejection`
  wrapper text, probe).
- Order data in examples: plain objects shaped like Acme Orders' rows (`{ id,
  tenantId, totalMinor }`, integer minor units, Section 1.4.5), defined in each file.
  The lab uses the real `Order` class, money module and order-number source.

Mapping: the default from course/decisions.md (2026-11-17): 1.6.1 combines anatomy
items 1 and 2; six core sections; then one section each for anatomy items 4-10 (14
sections). The Part plan's owned terms fall into six topics, one core section each:
the runtime model (call stack, event loop, task and microtask queues; 1.6.2), promises
(1.6.3), `async`/`await` and unhandled rejections (1.6.4), combining promises (the four
combinators, `Promise.withResolvers`, `Promise.try`, sequential versus parallel
awaits; 1.6.5), async iteration (1.6.6), and race conditions and concurrency limits
(1.6.7). Placement: the event loop comes first because every later section's output
order is explained by it, and because Sections 1.2.2, 1.2.7 and 1.3.9 promised "when
later happens" and "the call stack"; promises before `async`/`await` because `await`
is defined in terms of a promise's `then`; combinators after `await` so examples can
await them; async iteration after combinators because it uses an async generator on
top of all of them; race conditions and limits last because they need parallel
awaits (1.6.5) and an async source (1.6.6), and they set up the lab. Six core sections
fit the 6,600 budget as in Chapter 1.4.

| No. | Title | File | Anatomy item | Words (ceiling) |
| --- | --- | --- | --- | --- |
| 1.6.1 | Why this matters, objectives and prerequisites | 1.6.01-why-this-matters.md | 1, 2 | 400 |
| 1.6.2 | The call stack, the event loop and the task queues | 1.6.02-event-loop.md | 3 (core) | 520 |
| 1.6.3 | Promises: states, then and chaining | 1.6.03-promises.md | 3 (core) | 560 |
| 1.6.4 | async/await and unhandled rejections | 1.6.04-async-await.md | 3 (core) | 500 |
| 1.6.5 | Combining promises: all, allSettled, race and any | 1.6.05-combinators.md | 3 (core) | 540 |
| 1.6.6 | Async iteration: async generators and for await | 1.6.06-async-iteration.md | 3 (core) | 460 |
| 1.6.7 | Race conditions and concurrency limits | 1.6.07-races-concurrency.md | 3 (core) | 520 |
| 1.6.8 | Guided lab: batch order import with bounded concurrency | 1.6.08-lab-batch-import.md | 4 | 540 |
| 1.6.9 | Common mistakes and debugging clinic | 1.6.09-debugging-clinic.md | 5 | 330 |
| 1.6.10 | Exercises | 1.6.10-exercises.md | 6 | 240 |
| 1.6.11 | Interview questions | 1.6.11-interview.md | 7 | 1,000 |
| 1.6.12 | Self-check quiz | 1.6.12-quiz.md | 8 | 140 |
| 1.6.13 | Summary, cheat sheet and further reading | 1.6.13-summary.md | 9 | 200 |
| 1.6.14 | Answer Key | 1.6.14-answer-key.md | 10 | 700 |
| | Total | | | 6,650 |

Budgets are ceilings (course/decisions.md 2026-11-19): aim for 90-100% of each and do
not use a +10% allowance. Leave slack for review fixes: each writer lands 10-20 words
under the ceiling. Headings count as prose words in scripts/word-count.mjs, including
the `### What if we change it?`, `### Common mistakes`, `### Trade-offs` and
`### Performance, security and testing` headings (11 words per core section); budget
for them. The Answer Key is a floor of 700 and a ceiling of 770. 1.6.10 is 240 (four
starter files, as in 1.4 and 1.5); 1.6.12 is 140.

Rules learned from the Part 02 reviews and the Chapter 1.1-1.5 reviews, binding here:

- Every core section (1.6.2-1.6.7) gives steps 6, 7, 8 and 9 of the style guide their
  own `###` subsections (`### What if we change it?` included). Step 7 has broken code
  with real output, symptom, diagnosis and fix. A step that does not apply is stated in
  one sentence. Write them fully the first time.
- At most 25% of a section's lines are bullets or tables (further-reading lists exempt,
  decision 2026-12-02). Defined terms are bold at their definition. One table allowed
  in 1.6.2 (what goes where: synchronous code, `then`/`await` continuations and
  `queueMicrotask` to the microtask queue, `setTimeout` callbacks and I/O completions
  to the task queue), one in 1.6.3 (the three states and what `then`, `catch` and a
  late `then` do in each), one in 1.6.5 (the four combinators: settles when, fulfills
  with, rejects with, empty-input result).
- One figure, in 1.6.2: `Figure 1.6.1: The call stack, the microtask queue and the task
  queue` (fence tag `diagram`, ASCII per style guide section 10, at most 90 characters
  wide): the stack runs one task to completion; when it is empty, every microtask runs
  (including ones queued meanwhile); then the next task is taken.
- No prose line may start with `1. ` or `1) ` while it continues a paragraph
  (check-book.mjs enforces this since the Chapter 1.5 review); re-wrap such a line.
- Every syntax form, built-in API and jargon word gets an inline explanation (a clause
  or a code comment) at its first use in the chapter, unless an earlier section already
  explained it (then cross-reference the section). The list, with where each first
  appears, is in "Inline explanations" below; the writer of each section checks it
  before writing and glosses anything new it introduces that is not in the list (plain
  words included).
- Terms owned by later chapters are not used without an inline explanation and a
  forward reference: `try`/`catch`/`finally` semantics, error classes, `cause`,
  `AggregateError`, `AbortController`/`AbortSignal`, cancellation, retry with backoff,
  `using`/`await using`, locks (1.7); modules beyond `import`/`export`, top-level await,
  dynamic `import()` (1.8); garbage collection, memory leaks through pending promises
  and timers, microbenchmarks (1.9); literal types, narrowing, `never`, discriminated
  unions (1.10); generics, `Awaited` (1.11: 1.6.8 says the lab's `mapWithLimit` works
  on supplier rows and orders only "until Chapter 1.11 makes it work for any item
  type"); `lib` (1.12; no change here). From later Parts: Node.js event-loop phases,
  `process.nextTick`, `setImmediate` (Chapter 4.1); worker threads and the thread pool
  (Chapter 4.2); `EventEmitter`, `AsyncLocalStorage` (Chapter 4.6); retry budgets,
  timeouts as policy, bulkheads (Chapter 9.6); transactions and database locking
  (Part 06, one clause in 1.6.7); API pagination cursors (Chapter 7.2, one clause in
  the lab).
- Exercises that ask the reader to fix or extend existing code name a starter file
  under examples/1.6/exercises/ (review 1.1, item 10); see 1.6.10.
- Solution and lab test files never import modules that print demo output; quiz and
  Answer Key answers cite saved files only, never deleted probes (reviews 1.3 and 1.4).
- Interview answers are sized so ten callouts fit 1,000 words (1.6.11).
- Facts about editions, stages and support are verified on the day against
  tc39/proposals finished-proposals.md and README.md (for stages), tc39.es/ecma262, MDN
  and the TypeScript lib files, and stated with the source; never from memory (review
  1.4, findings 1 and 12). Every results line quoted in prose comes from a saved file's
  real run.
- Behavior claims are backed by runs whose output shows them, or by the ECMAScript
  specification or MDN in the writer's own words when they cannot be shown (say so).
- Part 02 and earlier-chapter consistency (grep of "Chapter 1.6" and "Section 1.6" in
  book/ on 2026-12-02; every promise below is picked up with a back-reference):
  - Section 1.2.2 ("an asynchronous one runs later (`setTimeout`, Section 1.2.7; when
    is Chapter 1.6)") and the glossary row "callback" ("asynchronously, later
    (`setTimeout`; Chapter 1.6)"): 1.6.2 answers "when": after the current task and
    all microtasks finish, when the timer's task reaches the front of the task queue.
    It names asynchronous callbacks as the case 1.2.2 set aside. The 1.6.2 writer
    changes the row's "Chapter 1.6" to "Section 1.6.2" (reference fix).
  - Section 1.2.7 ("`setTimeout(callback, ms)` runs `callback` about `ms` milliseconds
    later ...; `clearTimeout(handle)` cancels it (when "later" happens: Chapter 1.6)")
    and its node:test `mock.timers` tests: 1.6.2 explains "about `ms`" (a minimum
    delay: the callback waits for the stack and the microtasks; probe: a 50,000,000-step
    loop ran before a 0 ms timer); 1.6.5 and the lab reuse `mock.timers` with a
    back-reference to 1.2.7 instead of re-teaching it.
  - Section 1.3.9 ("the call stack (the engine's list of calls still running; Chapter
    1.6) runs out of space"): 1.6.2 defines the call stack and points back to the
    setter recursion's `RangeError: Maximum call stack size exceeded` (probe printed
    the same text for an unbounded recursion).
  - Section 1.5.5 ("Async generators produce values that arrive later (Chapter
    1.6)") and part-01.md section 2 ("async generators extend 1.5's generators"):
    1.6.6 defines async iterables, async generators and `for await...of` as the async
    form of Sections 1.5.4 and 1.5.5, with the same intuition (a cook with a
    bookmark, who now also waits for deliveries).
  - Section 2.4.1 ("promises and timers (Chapter 1.6)"), Section 2.6.1 ("promises and
    `async`/`await` (Chapter 1.6)"), Section 2.7.1 ("promises (Chapter 1.6)") and
    Section 2.8.1 ("promises and async/await (Chapter 1.6)"): 1.6.2-1.6.4 teach
    exactly these; nothing React-specific is added.
  - Section 2.6.5 ("Two clicks handled before that timer fires, here in one event-loop
    task (Chapter 1.6)"): 1.6.2 defines task and may name this case in one clause as
    an example of work that runs before a zero-delay timer.
  - Section 2.7.2 ("a promise (or any thenable, an object with a `then` method)") and
    the glossary row "use(promise)": 1.6.3 defines thenable with the same meaning.
  - Section 2.4.3 and the glossary row "race condition in effects (stale response)":
    1.6.7 defines the general term **race condition** and names the effect case as the
    React instance (part-01.md section 3, contested ownership); the 2.4.3 text and row
    are not changed.
  - Section 2.6.6 ("request waterfall") and the glossary row: 1.6.5's sequential awaits
    are the code-level cause; one clause with a back-reference, no redefinition.

### Inline explanations (first use in the chapter)

| Item | First use | Explanation (gist) |
| --- | --- | --- |
| synchronous vs asynchronous | 1.6.1 | plain words: synchronous code finishes before the next line runs; asynchronous work finishes later and reports back through a callback or a promise |
| latency | 1.6.1 | plain words: the wait between asking (a request) and getting the answer |
| single-threaded | 1.6.2 | plain words: one sequence of instructions runs at a time on the main thread; Node.js does I/O elsewhere and reports back (Chapter 4.1) |
| call stack, stack frame | 1.6.2 | owned (call stack); a frame is one running call with its local bindings; back to Section 1.3.9's `RangeError` |
| run-to-completion | 1.6.2 | the spec: "Once evaluation of a Job starts, it must run to completion before evaluation of any other Job starts" (section 6); nothing interrupts a running function |
| task (macrotask), task queue | 1.6.2 | owned; "macrotask" is the informal name; a timer's callback, an I/O completion, the script itself |
| microtask, microtask queue, `queueMicrotask(fn)` | 1.6.2 | owned; `queueMicrotask` queues `fn` as a microtask (the low-level way; `then` does it for you) |
| event loop | 1.6.2 | owned; HTML defines it for browsers, libuv implements Node.js's (phases: Chapter 4.1); ECMAScript itself only says jobs run one at a time and promise jobs in order |
| host (environment) | 1.6.2 | the program that embeds the engine: a browser or Node.js; it owns timers, I/O and the loop |
| blocking (the event loop) | 1.6.2 | a long synchronous computation keeps the stack busy, so no timer, click or request is handled meanwhile |
| `process.nextTick`, `setImmediate` | 1.6.2 | named only: Node.js-specific queues, Chapter 4.1 |
| promise; pending, fulfilled, rejected; settled | 1.6.3 | owned |
| executor, `resolve`, `reject` | 1.6.3 | the function passed to `new Promise`, run at once (probe: "executor runs now" printed before "after constructor"); calling `resolve` again later does nothing (probe printed `then 1` for `resolve(1); resolve(2)`) |
| reaction (handler) | 1.6.3 | plain words: a callback registered with `then`/`catch`, run as a microtask once the promise settles |
| `then(onFulfilled, onRejected)`, `catch(onRejected)` | 1.6.3 | owned with promise; `then` returns a new promise (probe `false Promise { <pending> }` for `p === p.then(...)`) |
| chaining, flattening (adoption) | 1.6.3 | returning a value from a callback fulfills the next promise; returning a promise makes the next one follow it (probe `flattened`); throwing rejects it and skips to the next `catch` (probe `caught Error: bad 2`, `after catch 0`) |
| thenable | 1.6.3 | owned; any object with a `then` method; `await` and `Promise.resolve` adopt it (probe `then called`, `awaited 42`); same meaning as Section 2.7.2 |
| `Promise.resolve(v)`, `Promise.reject(e)` | 1.6.3 | an already fulfilled or rejected promise; `Promise.resolve` of a promise returns it adopted (probe `Promise { 5 }`) |
| promisifying (wrapping a callback API) | 1.6.3 | plain words: `new Promise((resolve) => setTimeout(resolve, ms))` turns a callback API into a promise |
| `Promise.prototype.finally` | 1.6.3 | named only: runs on either outcome; Chapter 1.7 |
| `async` function | 1.6.4 | owned; always returns a promise (probe `Promise { 1 }` for `async () => 1`); a `throw` inside becomes a rejection |
| `await` | 1.6.4 | owned; pauses the async function until the promise settles; the rest runs as a microtask; the caller continues at once (probe: `A: before await`, `work returned Promise { <pending> }`, `end`, `A: after await`) |
| continuation | 1.6.4 | plain words: the rest of an async function after an `await` |
| `try`/`catch` around `await` | 1.6.4 | one clause: a rejected `await` throws there; full rules Chapter 1.7 |
| unhandled rejection | 1.6.4 | owned; Node.js default mode `throw` since v15.0.0 (nodejs.org/api/cli.html) |
| exit code | 1.6.4 | the number a process returns when it ends; 0 means success; `echo "exit code: $?"` prints it |
| `main();` pattern, top-level await | 1.6.4 | toolchain rules; top-level await named: Chapter 1.8 |
| `assert.rejects(promise, matcher)` | 1.6.4 | node:assert's async form of `assert.throws` (Section 1.1.7); must be awaited |
| TS2801, TS2322 on a promise, TS1308 | 1.6.4 | tsc's errors for a forgotten `await` (probes, section 6) |
| `Promise.all`, `allSettled`, `race`, `any` | 1.6.5 | owned; table |
| `PromiseSettledResult`, `status` check | 1.6.5 | `{ status: "fulfilled", value }` or `{ status: "rejected", reason }`; TypeScript knows which inside an `if` (Chapter 1.10) |
| `AggregateError`, `errors` | 1.6.5 | what `Promise.any` rejects with: `AggregateError: All promises were rejected` (probe); Chapter 1.7 |
| fail fast | 1.6.5 | plain words: `Promise.all` rejects at the first rejection; the other operations keep running (nothing stops them: cancellation, Chapter 1.7) |
| sequential vs parallel (concurrent) awaits | 1.6.5 | awaiting in a loop starts each operation after the last ends; starting all, then awaiting `Promise.all`, overlaps them (probe peaks 1 and 3) |
| concurrency vs parallelism | 1.6.5 | one sentence: the operations overlap in time while one thread runs JavaScript; the waiting happens elsewhere (the network, the OS) |
| timeout via `race` | 1.6.5 | `Promise.race([work, timeout(ms)])` settles first; the slow work still finishes (probe `slow fetch still finished`) |
| `Promise.withResolvers` | 1.6.5 | owned; returns `{ promise, resolve, reject }`, a promise settled from outside (a "deferred", one word); typed `PromiseWithResolvers<T>` |
| `Promise.try` | 1.6.5 | owned; calls a function and always returns a promise, so a synchronous throw becomes a rejection (probe `try Error: sync throw`, `try args 5`) |
| `Promise<never>` | 1.6.5 | toolchain rules gloss (Chapter 1.10) |
| async iterator, `Symbol.asyncIterator` | 1.6.6 | `next()` returns a promise of `{ value, done }`; the well-known symbol (Section 1.4.2) consumers look up |
| async iterable | 1.6.6 | owned (row "async iterable; async generator; `for await...of`") |
| async generator `async function*` | 1.6.6 | owned; may `await` and `yield`; an async generator object prints `Object [AsyncGenerator] {}` |
| `for await...of` | 1.6.6 | owned; also accepts a sync iterable of promises (probe `a`, `b`); `break` calls `return()` (probe: the generator then reports `{ value: undefined, done: true }`) |
| request queueing in async generators | 1.6.6 | `next()` calls made before earlier ones settle wait their turn (probe: four parallel `next()` calls gave `1 2 3 done`) |
| `AsyncGenerator<T, TReturn, TNext>`, `AsyncIterable<T>` | 1.6.6 | read like `Generator` (Section 1.5.5); tsc infers `AsyncGenerator<number, void, unknown>` for an unannotated one (probe) |
| backpressure | 1.6.6 | plain words: a consumer that pulls only when ready makes the producer wait, so nothing piles up |
| `Array.fromAsync` | 1.6.6 | named only (version box): ES2026, runs on Node.js 26.14.0, untyped under the book's `lib` |
| race condition | 1.6.7 | owned (general); the React case is Section 2.4.3 |
| lost update, read-modify-write | 1.6.7 | plain words: two operations read the same value, each writes its own result, one write erases the other (probe: stock 5, two reservations, `after two reserves: 4`) |
| out-of-order completion, stale response | 1.6.7 | responses finish in a different order than requests started; back to Section 2.4.3 |
| critical section | 1.6.7 | plain words: code that must not interleave with another run of itself; JavaScript code between two `await`s is one (run-to-completion) |
| concurrency limit (bounded parallelism) | 1.6.7 | owned |
| in flight | 1.6.7 | plain words: started and not yet settled |
| worker pool | 1.6.7 | plain words: N loops that each take the next item when free |
| lock / mutex | 1.6.7 | named only: a per-key async lock is Chapter 1.7's lab |
| supplier feed, cursor, page | 1.6.8 | plain words: the supplier's API returns orders in pages; the cursor says where the next page starts (API pagination: Chapter 7.2) |
| dependency injection (of `save`, `nextId`) | 1.6.8 | back to Section 1.2.8's injected clock and logger (the 1.2 lab's "at the edge") |
| `--test-timeout` | 1.6.9 | node:test flag that fails a test running longer than the given milliseconds |
| PromiseRejectionHandledWarning | 1.6.9 | Node.js's warning when a rejection gets its handler after being reported unhandled |

### 1.6.1 Why this matters, objectives and prerequisites

- File holds `# Chapter 1.6 — Asynchronous JavaScript: Event Loop, Promises &
  Async/Await`, the `::: version` box (section 5), then `## 1.6.1 Why this matters,
  objectives and prerequisites`.
- Scenario (realistic, no real company named; no code): Acme Orders' first nightly
  import from a supplier. (a) The import script printed "imported 0 orders" and exited
  while the saves were still running (a `forEach` with an async callback). (b) A
  report-rendering loop over 200,000 orders froze the health check: no request was
  answered until the loop ended. (c) Rewritten with one `Promise.all` over every
  order, it opened thousands of requests at once and the supplier's API began
  refusing them. (d) One failed save crashed the process with an unhandled rejection
  in the middle of the night, leaving half the orders imported. (e) Two reservations
  for the last mug both succeeded: each read the stock before the other wrote it.
  Motivates the event loop (1.6.2), promises (1.6.3), `async`/`await` and unhandled
  rejections (1.6.4), combinators and parallel awaits (1.6.5), async iteration (1.6.6),
  race conditions and limits (1.6.7) and the lab (1.6.8). No timing figures.
- Objectives (6, one line each, bare section numbers): predict the order in which
  synchronous code, promise callbacks and timers run, and explain why a long loop
  freezes a server (1.6.2); create, chain and combine promises and read their states
  (1.6.3, 1.6.5); write `async` functions that never leave a rejection unhandled
  (1.6.4); choose between sequential, parallel and limited-concurrency awaits (1.6.5,
  1.6.7); consume and produce asynchronous sequences with async generators and
  `for await` (1.6.6); spot and fix race conditions (1.6.7); build Acme Orders' batch
  import (1.6.8).
- Prerequisites: Chapter 1.1 (closures, Section 1.1.5; node:test, Section 1.1.7),
  Chapter 1.2 (callbacks, Section 1.2.2; `setTimeout` and `mock.timers`, Section 1.2.7;
  injected dependencies, Section 1.2.8), Chapter 1.3 (classes and `#x`, Sections
  1.3.4-1.3.5; the `Order` class, Section 1.3.8), Chapter 1.4 (symbols, Section 1.4.2;
  the money module, Section 1.4.8), Chapter 1.5 (`Map`/`Set`, Section 1.5.3; the
  iterator protocol and generators, Sections 1.5.4-1.5.5; lazy pagination, Section
  1.5.7), Node.js 26 and the repository set up (GUIDE.md).
- Terms defined: none. Examples: none.

### 1.6.2 The call stack, the event loop and the task queues

- Motivation: scenario (b), and three earlier promises: when an asynchronous callback
  runs (Sections 1.2.2 and 1.2.7: `setTimeout` runs "about" `ms` later) and what the
  call stack is (Section 1.3.9). Without the model, output order looks random and a
  CPU-heavy loop looks like a slow network.
- Intuition: one cook (the single thread) with an order spike (the call stack); a
  ticket rail of new orders (the task queue); and a "finish this dish first" tray of
  small follow-ups (the microtask queue). The cook never leaves a dish half-done; after
  each dish, the tray is emptied completely, then the next ticket is taken.
- Definitions and internals:
  - **call stack** (defined here; row "call stack; event loop; task (macrotask) queue;
    microtask queue"): each call pushes a frame, each return pops it; JavaScript runs
    only what is on top. Unbounded recursion overflows it (`RangeError: Maximum call
    stack size exceeded`, Section 1.3.9; probe). Run-to-completion (inline table).
  - **task** and **task queue** (defined here; "macrotask" is the informal name): the
    script itself, each timer callback, each I/O completion. Taken one at a time, only
    when the stack is empty.
  - **microtask** and **microtask queue** (defined here): promise reactions and
    `queueMicrotask` callbacks. After each task the whole microtask queue runs,
    including microtasks queued meanwhile, before the next task (spec: promise jobs run
    "in the same order as the HostEnqueuePromiseJob invocations that scheduled them";
    the browser and Node.js loops drain microtasks between tasks; MDN "JavaScript
    execution model" and "Using microtasks in JavaScript with queueMicrotask()",
    section 6).
  - **event loop** (defined here): the host's loop that takes a task, runs it to
    completion, drains the microtasks, and repeats (sleeping when nothing is queued).
    ECMAScript defines jobs and their order; the host (browser: HTML; Node.js: libuv)
    defines the loop. Node.js's phases, `process.nextTick` and `setImmediate` are
    Chapter 4.1's (one sentence).
  - `setTimeout(fn, ms)` queues a task no earlier than `ms` from now; "about" means "at
    least, then wait for the stack and the microtasks" (answers Section 1.2.7).
  - Figure 1.6.1 (section 1 rules). The table (allowed).
- Smallest example: examples/1.6/event-loop-order.mts: sync log, a zero-delay timer, a
  two-step `then` chain and a `queueMicrotask`, sync log; printed (probe) `1 sync
  start`, `2 sync end`, `3 microtask 1`, `3b queueMicrotask`, `4 microtask 2`,
  `5 timeout` (the writer may relabel; deterministic, run five times). The call-stack
  part: examples/1.6/call-stack.mts logs enter/leave of three nested functions and a
  zero-delay timer that runs after `outer` has long returned (probe: `enter outer`,
  `enter middle`, ..., `leave outer`, then the timer line).
- Realistic: examples/1.6/blocking-loop.mts: a "health check" timer of 0 ms queued
  before a synchronous loop over 50,000,000 steps standing in for rendering a large
  report; prints `loop finished` before `timer callback` (probe); the walkthrough
  says the request would have waited for the whole loop. No duration printed.
- What-ifs: `setTimeout(fn, 0)` versus a resolved promise (`then` first, always);
  a microtask that queues another microtask 1,000 times runs entirely before a
  zero-delay timer queued earlier (probe printed `second timer after microtasks:
  1000`); moving the `then` before the timer changes nothing (the queues decide, not
  source order); the 2.6.5 case (two clicks in one task) named in one clause.
- Mistakes (step 7): "setTimeout 0 makes it run next": a status update scheduled with
  `setTimeout(..., 0)` to run "right after" saving still shows the old status because
  the save's `then` callback ran first, or vice versa; the writer builds the smallest
  honest version (examples/1.6/timeout-zero.mts, a log that shows the zero-delay timer
  after both promise callbacks); diagnosis: timers are tasks, promise callbacks are
  microtasks; fix: chain the follow-up on the promise (`then`) instead of a timer.
- Trade-offs: one thread means no data races between JavaScript statements and no
  locks inside a synchronous block (the reason race conditions only appear across
  `await`s, 1.6.7); the cost is that CPU-heavy work blocks everything; options: split
  work into chunks with a timer between them, or move it off the main thread (worker
  threads, Chapter 4.2, one clause).
- Performance/security/testing: the loop's throughput is the time per task; a request
  handler that does heavy synchronous work delays every other user (scenario b);
  security: an input that makes a synchronous step slow (a huge JSON body, a
  catastrophic regular expression) is a denial of service for the whole process (one
  sentence in plain words: one request starves all others); testing: assert order with a log array, never
  with real delays; `mock.timers` for timers (Section 1.2.7).
- Terms defined: call stack; event loop; task (macrotask) queue; microtask queue.
  Glossary: the 1.2.2 "callback" row's "Chapter 1.6" becomes "Section 1.6.2".
- Examples: event-loop-order.mts, call-stack.mts, blocking-loop.mts, timeout-zero.mts,
  event-loop-what-ifs.mts (writer may fold what-ifs into one file and log).

### 1.6.3 Promises: states, then and chaining

- Motivation: callbacks (Section 1.2.2) nest and each API reports errors its own way;
  the import needs "do this, then that, and stop on the first failure" for a value
  that does not exist yet.
- Intuition: an order receipt with a number: you get it at once, it is either still
  "pending", or later "ready" (with your meal) or "cancelled" (with a reason), and it
  never changes again; you can hand the receipt to someone and they can wait on it too.
- Definitions and internals:
  - **promise** (defined here; row "promise (pending, fulfilled, rejected; settled)"):
    an object standing for a value that may arrive later; states pending, fulfilled
    (with a value), rejected (with a reason); **settled** means fulfilled or rejected;
    a settled promise never changes (probe: second `resolve` ignored). The table
    (allowed). Node.js prints `Promise { <pending> }` and `Promise { 1 }` (probes).
  - `new Promise((resolve, reject) => ...)`: the executor runs synchronously (probe
    order); a `throw` inside it rejects the promise (probe `executor throw became:
    Error: inside executor`). Promisifying `setTimeout` as `wait(ms)`.
  - `then`/`catch`: each returns a new promise; callbacks run as microtasks (1.6.2),
    even on an already settled promise; chaining (return a value, return a promise,
    throw), flattening; `catch` recovers and the chain continues (probes in the inline
    table). `Promise.resolve`/`Promise.reject`. `finally` named (Chapter 1.7).
  - **thenable** (defined here): any object with a `then` method; `await` and
    `Promise.resolve` adopt it (probe); consistent with Section 2.7.2.
  - Reasons are `Error` objects (toolchain rules).
- Smallest example: examples/1.6/promise-basics.mts: the executor order, a settled
  promise ignoring a second `resolve`, printing pending and fulfilled promises, and
  `then` returning a new promise (`false Promise { <pending> }`).
- Realistic: examples/1.6/supplier-chain.mts: a promisified `wait(ms)` and a fake
  `fetchPage(cursor)` that resolves after a short delay (real timer, order only) with
  two rows; a chain that fetches page 1, then page 2 using page 1's cursor, then sums
  totals; a second run whose page 2 rejects shows the chain skipping to `catch`
  (printed with `String(reason)`). Back to Section 1.1.5: each callback is a closure
  over the chain's earlier values only if nested; the walkthrough shows passing values
  down the chain instead.
- What-ifs: forgetting to `return` inside `then` (the next step gets `undefined` and
  runs before the inner promise settles; writer probes); `then` on an already
  fulfilled promise still runs later than the next synchronous line (order log);
  returning a thenable (probe `then called`); a `catch` that rethrows keeps the chain
  rejected.
- Mistakes (step 7): the nested-`then` "pyramid" that loses errors: an inner promise
  created inside a `then` callback without `return`, whose rejection escapes the
  outer `catch` (examples/1.6/lost-rejection.mts; the unhandled rejection is shown
  with the two-command capture of the toolchain rules; the writer probes the exact
  lines); symptom: the `catch` never runs and the process exits with code 1;
  diagnosis: the outer chain never saw the inner promise; fix: `return` it (one flat
  chain).
- Trade-offs: promises over callbacks (one error path, composable, values not
  continuation-passing); callbacks still fit events that repeat (a promise settles
  once; repeated events are `EventTarget`/`EventEmitter`, Chapters 1.7 and 4.6, one
  clause); `then` chains versus `async`/`await` (1.6.4, readability).
- Performance/security/testing: each `then` allocates a promise and a microtask
  (cheap; no timing, Chapter 1.9); a promise that never settles keeps its callbacks
  and everything they capture alive (memory, Chapter 1.9, one clause); security:
  nothing specific (one sentence); testing: return or await the promise in the test,
  otherwise node:test finishes before it settles (writer probes the observable
  symptom, or states it from nodejs.org/api/test.html if it cannot be shown
  deterministically).
- Terms defined: promise (pending, fulfilled, rejected; settled); thenable.
- Examples: promise-basics.mts, supplier-chain.mts, promise-what-ifs.mts,
  lost-rejection.mts.

### 1.6.4 async/await and unhandled rejections

- Motivation: scenario (a) and (d); `then` chains read inside out once there are
  loops and conditions; and a rejection nobody handles takes the whole process down.
- Intuition: `await` is the cook putting a dish in the oven and starting the next
  ticket; when the timer rings, the dish comes back on the "finish first" tray
  (microtask), not by interrupting.
- Definitions and internals:
  - **`async`/`await`** (defined here; row "`async`/`await`"): an `async` function
    always returns a promise; `return v` fulfills it, `throw e` rejects it; `await p`
    suspends the function, the caller continues, and the rest (the continuation) runs
    as a microtask when `p` settles; awaiting a non-promise also waits one microtask
    (probe with `await null`). A rejected `await` throws at that line (`try`/`catch`
    one clause, Chapter 1.7). `await` only inside `async` functions in these chapters
    (TS1308 otherwise; top-level await: Chapter 1.8).
  - **unhandled rejection** (defined here): a rejected promise with no rejection
    handler by the time the microtasks drain; Node.js's default (`throw` mode, since
    v15.0.0) reports it as an uncaught exception and exits with code 1 (probe; the
    `main();` pattern relies on this).
  - Async functions in `forEach`, `map` callbacks: `forEach` ignores the returned
    promises (step 7).
  - `assert.rejects` (inline table); async `test` callbacks.
- Smallest example: examples/1.6/await-order.mts: the probe's `start`, `A: before
  await (sync part)`, `work returned Promise { <pending> }`, `end`, `A: after await`,
  `then`, `timeout` (shows the synchronous part, the pending promise and that the
  continuation is a microtask).
- Realistic: examples/1.6/import-script.mts: Section 1.6.3's chain rewritten as
  `async function importAll()` with a `while` over cursors and an early `return` for an
  empty page; `main();` at the bottom; a second file, examples/1.6/unhandled.mts,
  whose `load()` throws `new Error("feed down")` and is called without a handler:
  `after call` prints, then the two-command capture shows `Error: feed down`,
  `Node.js v26.14.0` and `exit code: 1` (probes).
- What-ifs: removing `await` before a call that returns a promise (the next line sees
  a pending promise; tsc catches many cases: broken/missing-await.mts gives TS2801
  "This condition will always return true since this 'Promise<boolean>' is always
  defined." and TS2322 "Type 'Promise<number>' is not assignable to type 'number'."
  (probes; first broken/ command of the chapter); `await` in a non-async function
  (TS1308 "'await' expressions are only allowed within async functions and at the top
  levels of modules.", probe); rejecting with a string instead of an `Error` (Node.js
  prints its `UnhandledPromiseRejection` wrapper naming the string; probe; shown with
  the same grep capture or described).
- Mistakes (step 7): scenario (a): `orders.forEach(async (o) => { await save(o); })`
  then printing the count: examples/1.6/foreach-await.mts printed `after forEach: 0`
  and the `for...of` version `[ 'A-1', 'A-2', 'B-1', 'B-2' ]` (probe); symptom: the
  report says 0 and the saves finish after it; diagnosis: `forEach` does not await the
  promises its callback returns; tsc is silent (probe: no error); fix: `for...of` with
  `await` (sequential) or `Promise.all(orders.map(save))` (parallel, 1.6.5).
- Trade-offs: `async`/`await` for control flow (loops, conditions, early return) and
  readable stack traces (V8 shows `at async` frames; one clause, no pasted trace);
  plain `then` for a one-step transform or when you must not wait; every promise you
  create must be awaited, returned or given a `catch` (opinion with reason: the
  default crash is better than silent loss, but only if nothing is left unhandled by
  accident).
- Performance/security/testing: an `await` costs a microtask, not a thread (no
  timing); awaiting in a loop serializes work (1.6.5); security: an unhandled
  rejection in a server takes every user's requests down with the process (one
  sentence); testing: `async` test functions, `assert.rejects` (must be awaited, or
  the test passes before it runs; writer probes), and that an async function's
  argument check rejects rather than throws (lab, 1.6.8).
- Terms defined: `async`/`await`; unhandled rejection.
- Examples: await-order.mts, import-script.mts, unhandled.mts, foreach-await.mts,
  broken/missing-await.mts, broken/tsconfig.json.

### 1.6.5 Combining promises: all, allSettled, race and any

- Motivation: scenario (c): the import awaited one stock lookup at a time (three
  lookups, three waits in a row: the code-level cause of Section 2.6.6's request
  waterfall); then someone switched to "start them all", which is right for three and
  wrong for 20,000 (1.6.7).
- Intuition: sending three couriers at once instead of one after another; `all` waits
  for all to return or the first to report a crash, `allSettled` waits for every
  report, `race` takes the first report of any kind, `any` the first success.
- Definitions and internals:
  - **`Promise.all`** (defined here; row "`Promise.all`, `allSettled`, `race`, `any`;
    `Promise.withResolvers`; `Promise.try`"): fulfills with values in input order
    (not completion order), rejects at the first rejection (fail fast; the others keep
    running); `Promise.all([])` fulfills with `[]` (probe).
  - **`Promise.allSettled`**: always fulfills with `{ status, value | reason }` per
    input (ES2020).
  - **`Promise.race`**: settles like the first input to settle; timeouts.
  - **`Promise.any`**: fulfills with the first fulfillment; rejects with an
    `AggregateError` when all reject, also for `[]` (probes; ES2021).
  - The table (allowed).
  - **`Promise.withResolvers`** (ES2024): a promise plus its `resolve`/`reject`,
    settled from outside the executor; used here to build a test gate.
  - **`Promise.try`** (ES2025): `Promise.try(fn, ...args)` (probe with arguments
    printed 5).
  - Sequential versus parallel awaits (inline table): start first, await later.
- Smallest example: examples/1.6/combinators.mts: the four combinators on resolved and
  rejected inputs with `String(...)` printing; `allSettled` mapped to status strings;
  `withResolvers` and `try` lines. Output is microtask-only and deterministic (the
  probe file printed `all [ 1, 2 ]`, `all rejected Error: x`, `any AggregateError: All
  promises were rejected`, `[ 'Error: a', 'Error: b' ]`, `race 7`, ...; the writer
  re-runs its final version).
- Realistic: examples/1.6/stock-lookups.mts: three fake stock lookups (timer delays 30,
  10 and 20 ms, order only) awaited in a `for...of` loop, then started together and
  awaited with `Promise.all`; logs `start`/`end` lines and the peak number in flight
  (probe: sequential `start MUG`, `end MUG`, ... peak 1; parallel three starts, ends in
  order PEN, CAP, MUG, peak 3, values in input order `[ 3, 3, 3 ]`); run five times,
  identical (probe).
- What-ifs: `Promise.race` with a 20 ms timeout against a 60 ms fetch: `race: Error:
  timed out after 20 ms`, then `slow fetch still finished` (probe; stopping it is
  cancellation, Chapter 1.7); the same race under `mock.timers` with `runAll()` in a
  plain script (probe printed `race: fast` and `all: [ 'A', 'B' ]` after `after runAll
  (sync)`); `Promise.any([])` and `Promise.all([])`; `Promise.try` of a function that
  throws synchronously versus calling it directly (a throw at the call).
- Mistakes (step 7): `Promise.all` used for a best-effort batch: one failed
  confirmation email rejects the whole result and the successful sends are lost from
  the report (examples/1.6/all-vs-allsettled.mts, writer probes); diagnosis: `all`
  fails fast; fix: `allSettled` and a summary of fulfilled and rejected (counts
  printed).
- Trade-offs: `all` when every result is needed; `allSettled` for independent
  best-effort work and reports; `race` for timeouts (and know the loser keeps
  running); `any` for redundant sources (mirrors); sequential when each step needs the
  previous result or the other side must not be flooded; unbounded `all` over large
  inputs is scenario (c) (1.6.7).
- Performance/security/testing: parallel awaits cut total waiting to the slowest
  operation, not the sum (stated with the ordering log, no timing); unbounded
  parallelism can exhaust connections or rate limits (1.6.7); security: an attacker
  who controls input size controls how many requests you start (bound it, 1.6.7);
  testing: `Promise.withResolvers` gates to settle promises in a chosen order;
  `mock.timers` for timeouts (Section 1.2.7).
- Terms defined: `Promise.all`, `allSettled`, `race`, `any`; `Promise.withResolvers`;
  `Promise.try`.
- Examples: combinators.mts, stock-lookups.mts, race-timeout.mts (real timers, order
  only), combinator-what-ifs.mts (mock timers), all-vs-allsettled.mts.

### 1.6.6 Async iteration: async generators and for await

- Motivation: the supplier serves orders in pages that each arrive later; Section
  1.5.5's generator cannot `await`, and loading every page into one array first is the
  eager mistake of Section 1.5.5's CSV export again (Section 1.5.5 promised the async
  form).
- Intuition: the cook with a bookmark (Section 1.5.5) who now also waits for
  deliveries: asked for the next dish, the cook may have to wait for the supplier's
  van before handing it over; the diner waits too, so nothing piles up.
- Definitions and internals:
  - **async iterable** (defined here; row "async iterable; async generator; `for
    await...of`"): an object with a `[Symbol.asyncIterator]()` method returning an
    async iterator, whose `next()` returns a promise of `{ value, done }` (Section
    1.5.4's protocol, one level of promise added).
  - **async generator** (defined here): `async function*` may `await` and `yield`;
    calling it runs nothing; each `next()` runs to the next `yield`; requests made
    before earlier ones settle are queued (probe); `return()`.
  - **`for await...of`** (defined here): awaits each `next()`; works in async
    functions; also iterates a sync iterable, awaiting each item (probe); `break`
    calls `return()` (probe). Backpressure (inline table).
  - `Array.fromAsync` named in the version box only.
- Smallest example: examples/1.6/async-generator-basics.mts: an async generator of two
  pages that logs `fetch page 1`/`fetch page 2`/`no more pages`, flattened with
  `yield*` into rows, consumed with `for await` and `break` after the first row
  (probe: `fetch page 1`, `row 1`, `break` and nothing more).
- Realistic: examples/1.6/feed-rows.mts: a fake paged feed (`fetchPage(cursor)` with a
  request counter, copied into the file) and `async function* feedRows(feed)` with a
  `do ... while (cursor !== undefined)` loop (glossed: runs the body once before the
  test) yielding rows with `yield*`; the consumer takes the first three rows and stops;
  prints the rows and `requests: 2` (writer probes the count for page size 2); the
  eager version that collects all pages first prints the full request count.
- What-ifs: four `next()` calls at once (`1 2 3 done`, probe); `for await` over
  `[Promise.resolve("a"), "b"]` (probe); `break` then `next()` gives `{ value:
  undefined, done: true }` (probe); a plain `for...of` over an async generator: tsc
  TS2504 or similar (writer probes the text in broken/ and shows it, or drops it).
- Mistakes (step 7): an async generator that fetches eagerly: `yield* await
  Promise.all(allPageRequests)` or a loop that starts every page request before the
  first `yield`, so a consumer that stops after ten rows still caused every request
  (examples/1.6/eager-pages.mts prints the request count; writer probes); diagnosis:
  work before the first `yield` happens on the first pull, all of it; fix: fetch one
  page per loop step, as in feed-rows.mts.
- Trade-offs: async generators for paged or streamed sources consumed one at a time
  (backpressure for free); an array of promises with `Promise.all` when you need
  everything and the count is small; `for await` is sequential: one item at a time
  (1.6.7 adds a limit for parallel work); async iterator helpers (`map`, `filter` on
  async iterators) are a Stage 2 proposal and not in Node.js 26.14.0 (version box), so
  helpers are written as small async generators.
- Performance/security/testing: memory stays at one page; each item costs at least one
  microtask; security: `break` early (or a page cap) bounds work on a feed an outsider
  controls; testing: count requests (the counting idea of Section 1.5.5) and assert the
  generator stops after `break`.
- Terms defined: async iterable; async generator; `for await...of`.
- Examples: async-generator-basics.mts, feed-rows.mts, async-iteration-what-ifs.mts,
  eager-pages.mts.

### 1.6.7 Race conditions and concurrency limits

- Motivation: scenario (e) (two reservations both succeed) and scenario (c) (20,000
  requests at once). JavaScript runs one statement at a time, yet async code still
  interleaves: at every `await`.
- Intuition: two clerks share one stock card; each reads "1 mug left", walks to the
  shelf (the `await`), comes back and writes "0"; one sale vanished. And a door with
  three turnstiles: everyone gets in, but never more than three at a time.
- Definitions and internals:
  - **race condition** (defined here; row "concurrency limit (bounded parallelism);
    race condition (async, out-of-order completion)"): the result depends on the order
    in which overlapping operations happen to finish. Async forms: lost update across
    an `await` (read-modify-write), out-of-order completion (an older response
    overwrites a newer one: the React case is Section 2.4.3), check-then-act (check
    stock, `await`, then sell). Code between two `await`s cannot be interrupted
    (run-to-completion, 1.6.2): keep each read-modify-write inside one such stretch.
  - Fixes: no `await` between read and write; sequence numbers or "latest request
    wins" for responses; serialize per key (a promise chain per key; a reusable lock
    is Chapter 1.7's lab); in databases, transactions (Part 06, one clause).
  - **concurrency limit** (defined here): at most N operations in flight; a worker pool
    or a "race for a free slot" loop; results kept in input order by index.
- Smallest example: examples/1.6/lost-update.mts: stock 5, two `reserve(sku, 1)`
  calls with `await audit()` between read and write: `after two reserves: 4`; the
  version that reads and writes after the `await` with nothing between: `fixed: 3`
  (probe). Deterministic (microtasks only).
- Realistic: examples/1.6/limited-lookups.mts: 10 fake lookups through a
  `mapLimited(items, limit, fn)` helper written in the file (worker-pool form: `limit`
  async loops sharing an index; concrete types, no generics), printing the peak in
  flight (`peak in flight: 3`) and results in input order although they finish out of
  order (fake latencies with mock timers or delays 20 ms apart; writer probes and
  runs five times). The lab uses the other form (a `for await` loop with
  `Promise.race` over a `Set` of in-flight promises) because its source is async; the
  text says the two are equivalent for arrays.
- What-ifs: limit 1 (sequential, peak 1), limit larger than the item count (peak =
  count); results stored with `push` in completion order instead of by index (output
  order changes; writer probes); a stale-response demo where request A (slow) and B
  (fast) both write the "latest results" and A wins; with a request counter only B's
  result is kept (writer probes; Promise.withResolvers settles B first).
- Mistakes (step 7): the check-then-act oversell: `if (stock >= qty) { await
  reserveRemote(); stock -= qty; }` lets two buyers of the last item through
  (examples/1.6/oversell.mts; writer probes; expected stock `-1`); diagnosis: the check
  and the write are in different stretches; fix: reserve locally before the `await`
  and give it back if the remote call fails, or serialize per SKU (promise chain).
- Trade-offs: choosing the limit (the other side's documented limit, connection pool
  size; measure, Chapter 9.6 for policy); order-preserving versus completion-order
  results (streaming results as they finish); fail fast versus collect errors (the
  lab fails fast; Chapter 1.7 adds the partial-failure report and cancellation); a
  limit inside one process does not limit several processes (Part 09, one clause).
- Performance/security/testing: throughput rises with the limit until the other side
  saturates (no numbers); security: unbounded fan-out driven by user input is a denial
  of service against yourself and your suppliers; testing: count in-flight calls with
  a counter and assert the peak; settle gates in reverse order with
  `Promise.withResolvers` to prove input-order results; never rely on real timing.
- Terms defined: race condition; concurrency limit (bounded parallelism).
- Examples: lost-update.mts, limited-lookups.mts, race-what-ifs.mts, oversell.mts.

### 1.6.8 Guided lab: batch order import with bounded concurrency

- Matches part-01.md section 6 row 1.6: creates acme-orders/src/lib/concurrency.mts,
  src/orders/import-orders.mts, src/orders/supplier-feed.mts and their tests. Needs
  Chapter 1.1's order-number source, Chapter 1.3's `Order`, Chapter 1.4's
  `parseMoney`, and Chapter 1.5's lazy-pagination idea. Nothing under
  acme-orders/web/ is touched; no package.json or tsconfig change.
- Steps (each with code and real output):
  (1) the problem in prose (scenarios a, c, d);
  (2) src/orders/supplier-feed.mts: the simulated supplier (API below);
  (3) src/orders/supplier-feed.test.mts with `mock.timers` (latency is honored: the
  page is not settled after `tick(99)` and is after `tick(1)`);
  (4) src/lib/concurrency.mts (`mapWithLimit`);
  (5) src/lib/concurrency.test.mts with `Promise.withResolvers` gates;
  (6) src/orders/import-orders.mts (`supplierOrders`, `toOrder`, `importOrders`);
  (7) src/orders/import-orders.test.mts;
  (8) `npm test` and `npm run typecheck` in acme-orders/ (real output; the count rises
  from 156, the count after Chapter 1.5, by the new tests; durations vary), and
  `npm run typecheck:examples` at the root.
- API (prototype-verified shape, section 6; the writer may refine names and logs
  changes):
  - src/orders/supplier-feed.mts: `SupplierLine { sku; quantity; unitPrice: string }`
    (decimal text, parsed with `parseMoney`), `SupplierOrder { ref; tenantId;
    currency; lines: readonly SupplierLine[] }`, `FeedPage { orders: readonly
    SupplierOrder[]; nextCursor: string | undefined }`, `SupplierFeed {
    fetchPage(cursor: string | undefined): Promise<FeedPage>; readonly requests:
    number }`, `createSupplierFeed(orders, { pageSize, latencyMs })` returning an
    object literal with an `async fetchPage` (offset cursor as text) and a `requests`
    getter; latency is `await new Promise<void>((resolve) => setTimeout(resolve,
    latencyMs))` with the global `setTimeout` (toolchain rules: mockable). A comment
    says real cursors are opaque and API pagination is Chapter 7.2.
  - src/lib/concurrency.mts: `export async function mapWithLimit(source:
    AsyncIterable<SupplierOrder>, limit: number, worker: (item: SupplierOrder, index:
    number) => Promise<Order>): Promise<Order[]>`. Validates `limit` (safe integer of
    at least 1) first; because the function is `async`, a bad limit is a rejected
    promise, not a throw at the call (the opposite of Section 1.5.5's generator
    check; one sentence, test with `assert.rejects`). Loop: `for await (const item of
    source)`; stop pulling if a task failed (`break` closes the source, 1.6.6); give
    each item its index; start `worker(item, index).then(onFulfilled, onRejected)`
    where both callbacks remove the task from a `Set<Promise<void>>` and the rejection
    callback records the first error, so no task promise can ever reject (the reason:
    clinic item 1, found while prototyping); `if (inFlight.size >= limit) await
    Promise.race(inFlight)`; after the loop `await Promise.all(inFlight)`; then `throw`
    the first error or return results in input order. The text says what it does not
    do: in-flight work after a failure is not stopped (cancellation, Chapter 1.7). It
    imports the `Order` and `SupplierOrder` types; a comment says Chapter 1.11 makes it
    generic and removes those imports (like `paginate`, Section 1.5.7).
  - src/orders/import-orders.mts: `export async function* supplierOrders(feed):
    AsyncGenerator<SupplierOrder, void, undefined>` (one page per step, `yield*
    page.orders`, `do ... while`); `export function toOrder(row: SupplierOrder, id:
    string): Order` (sync: `new Order`, `addLine` with `parseMoney(...).amountMinor`,
    `place()`); `export interface ImportOptions { readonly concurrency: number;
    readonly nextId: (tenantId: string) => string; readonly save: (order: Order) =>
    Promise<void> }`; `export function importOrders(feed, options):
    Promise<Order[]>` calling `mapWithLimit(supplierOrders(feed), concurrency, async
    (row) => { const order = toOrder(row, options.nextId(row.tenantId)); await
    options.save(order); return order; })`. The id is taken before the first
    `await`, so numbers follow feed order (the race-condition lesson of 1.6.7; a
    comment says so). `save` is injected (Section 1.2.8's edge injection): the real
    store is Part 06's.
  - Tests (prototype had 5 in one file; the writer splits them by module, at least):
    supplier-feed: pages and cursors (5 rows, page size 2: sizes 2, 2, 1, last cursor
    `undefined`), `requests` counts, latency under `mock.timers` (not settled after
    `tick(99)`, settled after `tick(1)`); concurrency: a bad limit rejects with
    `RangeError` (`assert.rejects`), at most `limit` in flight (peak counter), results
    in input order when gates are released in the order `A-1002, A-1001, A-1004,
    A-1003, A-1005` (prototype: finished order equal to that list, results
    `A-1001`..`A-1005`, peak 2), the first failure rejects and stops pulling;
    import-orders: pages fetched lazily (a `for await` with `break` after 2 rows
    made 1 request), ids in feed order (`A-1001`...), totals parsed from decimal
    text, a failed save rejects the import with its error and the next row is not
    saved (prototype: saved `["A-1001", "A-1002"]`, `requests` 2). Gates are built
    with two `Map<string, PromiseWithResolvers<void>>` (started, release): the fake
    `save` resolves its "started" gate and awaits its "release" gate; the test awaits
    "started" before releasing (no polling, no `setImmediate`).
- The text says what this lab does not solve (two or three sentences): a failure
  stops the import but neither cancels in-flight saves nor reports which orders were
  saved (Chapter 1.7: cancellation, retry with backoff, partial-failure report);
  orders are not validated beyond what `Order` and `parseMoney` check (Chapter 1.12);
  one process only (Part 09 for distributed limits).
- Terms defined: none.

### 1.6.9 Common mistakes and debugging clinic

- New material only (core sections own: zero-delay timer order, lost nested rejection,
  `forEach(async)`, `all` for best-effort work, eager pages, check-then-act oversell).
  Each with broken code, real output, symptom, diagnosis, fix:
  1. A rejection handled too late: a promise created now and awaited later (the lab
     prototype's first `mapWithLimit` added a task to the set and raced it only when
     the set was full, so a save that rejected while the loop waited for the next page
     had no handler; probe: Node.js reported the rejection, then printed
     `PromiseRejectionHandledWarning: Promise rejection was handled asynchronously
     (rejection id: 2)`, and node:test failed the test with the rejection). The
     clinic's example is a smaller copy: two promises started, the second awaited only
     after the first finishes, the first rejects (examples/1.6/clinic-late-handler.mts;
     writer probes and shows the grep capture). Diagnosis: a handler must exist when
     the microtasks drain after the rejection; fix: attach handlers at creation (start
     and await together with `Promise.all`/`allSettled`, or `.then(ok, fail)` at once,
     as the lab does).
  2. A promise that never settles: a promisified API that calls `resolve` on one branch
     only (examples/1.6/clinic-never-settles.mts printed `USD 1` and the script ended
     with `exit code: 0` without `EUR` or `done`, probe); in a test, `node --test`
     waited forever (probe: still running after 120 s) and `--test-timeout=200`
     reported the test as cancelled (`ℹ cancelled 1`, probe). Diagnosis: every path
     must call `resolve` or `reject`; Node.js exits when nothing is queued, so a
     pending `await` just never resumes. Fix: settle on every branch (here `reject(new
     Error(...))`), and run suites with a timeout.
  3. Microtask starvation: a retry loop written with `queueMicrotask` (or a recursive
     `then` with no timer) that never yields delays a zero-delay timer until it stops
     (probe: 1,000 microtasks ran before the timer); fix: schedule the next round as a
     task (`setTimeout`) or bound it. Ties to blocking (1.6.2).
  4. Debugging method: log with a step counter to see order; print promise state with
     `console.log(promise)` (`<pending>`); `String(reason)` instead of logging the
     error object; tsc's TS2801/TS2322 catch many missing `await`s (1.6.4); count
     in-flight and request totals with counters; `--test-timeout` for hanging tests
     (examples/1.6/clinic-inspect.mts).
- Examples: clinic-late-handler.mts, clinic-never-settles.mts (+ a `.test.mts` used
  only for the timeout demo), clinic-starvation.mts, clinic-inspect.mts (writer may
  rename; logs).
- Terms defined: none.

### 1.6.10 Exercises

- Six exercises, two per tier, in prose inside `::: exercise` callouts (no code or
  output in the section); solutions in 1.6.14, files in examples/1.6/solutions/
  (self-contained; tests run with `node --test`; a solution module exports only, any
  demo in a `*-demo.mts` file). Every exercise that fixes or extends given code names
  its starter file in examples/1.6/exercises/ and tells the reader to copy it into
  solutions/. Starter files are type-checked by typecheck:examples, run, and print the
  buggy behavior the Answer Key shows.
  - Guided 1 (fix): "send confirmations" uses `forEach` with an async callback and
    reports `sent: 0`; fix it twice, sequentially and in parallel, and test that the
    count is right when the function's promise settles. Starter:
    examples/1.6/exercises/ex-send-all.mts; solution ex-send-all.mts + test.
  - Guided 2 (extend): a legacy callback API `loadRate(currency, (error, rate) =>
    ...)` (Node-style "error first" callback, glossed in the exercise); the starter
    prints the nested-callback version. Add `loadRateAsync(currency): Promise<number>`
    with `new Promise` that rejects on error, and test both outcomes with
    `assert.rejects`. Starter: examples/1.6/exercises/ex-promisify.mts; solution
    ex-promisify.mts + test.
  - Independent 1 (write): `withTimeout(work: Promise<number>, ms: number):
    Promise<number>` with `Promise.race`, which clears its timer when the work
    settles first (`then` with both callbacks; no `finally`); tests with
    `mock.timers` for both outcomes (ex-with-timeout.mts + test). No starter.
  - Independent 2 (write): `async function* linesOf(chunks: AsyncIterable<string>)`
    that yields complete lines from text chunks split at arbitrary points (a CSV
    upload arriving in pieces), keeping a partial last line between chunks; tests
    with an async generator source and an early `break` (ex-lines-of.mts + test). No
    starter.
  - Challenge 1 (fix): `reserveStock` with a read-`await`-write lost update; the
    starter prints the wrong stock after two parallel reservations (writer probes,
    expected `stock: 4` instead of 3). Fix it so concurrent calls are correct, and
    serialize per SKU with a promise chain so an audit log keeps call order; tests
    with parallel calls. Starter: examples/1.6/exercises/ex-reserve-stock.mts;
    solution ex-reserve-stock.mts + test.
  - Challenge 2 (extend): an order search where a slow, older request overwrites the
    newer results (the starter settles B then A with `Promise.withResolvers` and
    prints A's results as current). Extend it so only the latest request's response is
    applied (a request counter in a closure, Section 1.1.5), with tests that settle
    responses in both orders. Starter: examples/1.6/exercises/ex-latest-search.mts;
    solution ex-latest-search.mts + test.
- Exercise solution notes for 1.6.14 are recorded in this plan by the 1.6.10 writer
  (each solution probed with a throwaway run; starter files kept). The notes quote only
  output that a saved file (starter, solution, test or demo) prints.

### 1.6.11 Interview questions

- 10 questions in `::: interview` callouts: bold numbered question, model answer, one
  follow-up question; follow-up answers (2-3 sentences) in 1.6.14. Ceiling 1,000 prose
  words including the heading and the "Follow-up notes" line. Length plan (as in 1.5:
  landed 955): question text at most 12 words, model answers 72-78 words, follow-ups
  at most 6 words, so ten callouts total about 940-980 words. Questions:
  1. What is the event loop, and what is run-to-completion?
  2. Do promise callbacks or timers run first, and why?
  3. What are a promise's states, and what does settled mean?
  4. What does `then` return, and how do errors propagate?
  5. What happens to the caller when an async function awaits?
  6. What is an unhandled rejection, and what does Node.js do?
  7. How do `all`, `allSettled`, `race` and `any` differ?
  8. Sequential, parallel or limited: how do you choose?
  9. What is an async generator, and when use `for await`?
  10. How can single-threaded async code have race conditions?
- No new examples; answers cite the chapter's example files by name. Follow-up notes
  for 1.6.14 are recorded in this plan under "Interview follow-up notes".

### 1.6.12 Self-check quiz

- 9 numbered short-answer questions, no answers here. 3 "what does this print"
  questions with code in examples/1.6/quiz/: q1-order.mts (sync logs, an async
  function with one `await`, a zero-delay timer and a `then`; deterministic);
  q4-chain.mts (a `then` chain with a throw, a skipped `then`, a `catch` that returns a
  value, and a final `then`); q7-async-generator.mts (a logging async generator
  consumed with `for await` and `break`, then one more `next()`). Shown without
  output; real output (run five times) and answer notes recorded in this plan under
  "Quiz answer notes". Other questions: why `forEach` with an async callback does not
  wait; what `Promise.all` does to the other operations when one rejects; why a
  `race` timeout does not stop the slow work; why the lab's `mapWithLimit` rejects
  rather than throws for a bad limit; why the lab takes the order number before the
  first `await`; what happens to a zero-delay timer while microtasks keep queueing
  microtasks.

### 1.6.13 Summary, cheat sheet and further reading

- Summary paragraph of 1.6.2-1.6.8.
- Cheat sheet: one runnable, type-checked file examples/1.6/cheat-sheet.mts whose
  comments state the rules (sync, then all microtasks, then the next task; never block
  the loop; a promise settles once and `then` returns a new one; return or await every
  promise, reasons are `Error`s; `async` functions always return promises, a throw
  becomes a rejection; `forEach` does not await; start first, await later for
  parallel work; `all` fails fast, `allSettled` reports all, `race` does not cancel,
  `any` needs one success; async generators pull one page at a time; no `await`
  between a read and its write; bound concurrency and keep results by index), with
  real output, deterministic. It copies (not imports) any helper it needs.
- Further reading (fetch each on the day; list only pages that load; at most eight
  bullets; official docs and primary sources only): MDN "Using promises"; MDN
  "JavaScript execution model"; MDN "Using microtasks in JavaScript with
  queueMicrotask()"; MDN `async function`; MDN `for await...of`; Node.js "The Node.js
  Event Loop" (learn) and "Don't Block the Event Loop"; V8 "Faster async functions
  and promises"; ECMAScript "Promise Objects" (tc39.es/ecma262/#sec-promise-objects).
  URLs in section 6.

### 1.6.14 Answer Key

- 700-770 prose words: 9 quiz answers with explanations (quiz files re-run, output must
  match the plan notes; answers cite saved files only), all six exercise solutions
  with real output (files in examples/1.6/solutions/; the four starters named), 10
  interview follow-up answers of 2-3 sentences each. Insert code and output by script
  from the files and real runs. Show each solution's key lines with a `// excerpt:`
  header that is a verbatim substring of the file, and the filtered `node --test`
  output; say the full files are in examples/1.6/solutions/ (decision 2026-12-02,
  1.3.14).

## 2. Terms

Owned by this chapter (part-01.md section 3), with the defining section:

| Term | Section |
| --- | --- |
| call stack; event loop; task (macrotask) queue; microtask queue | 1.6.2 |
| promise (pending, fulfilled, rejected; settled); thenable | 1.6.3 |
| `async`/`await`; unhandled rejection | 1.6.4 |
| `Promise.all`, `allSettled`, `race`, `any`; `Promise.withResolvers`; `Promise.try` | 1.6.5 |
| async iterable; async generator; `for await...of` | 1.6.6 |
| concurrency limit (bounded parallelism); race condition (async, out-of-order completion) | 1.6.7 |

Glossary rows: the writer may split a combined Part-plan row into one row per term
(log it): for example "call stack" and "event loop" separately, "promise" and
"thenable", "race condition" and "concurrency limit". Additional rows allowed (writer
decides and logs): run-to-completion (1.6.2), blocking the event loop (1.6.2).
Glossed inline, no rows: stack frame, host, executor, reaction, chaining, flattening,
promisifying, continuation, exit code, fail fast, sequential vs parallel awaits,
deferred, async iterator, backpressure, lost update, read-modify-write, critical
section, in flight, worker pool, cursor.

Glossary handling: the 1.2.2 row "callback" ends "(`setTimeout`; Chapter 1.6)"; the
1.6.2 writer changes it to "(`setTimeout`; Section 1.6.2)" (a reference fix, no
meaning change). The rows "race condition in effects (stale response)" (2.4.3),
"use(promise)" (2.7.2), "request waterfall" (2.6.6), "debounce" and "throttle"
(1.2.7), "generator; `yield`" (1.5.5) and "iterable; iterator; iterator protocol"
(1.5.4) are unchanged; the 1.6.7 race-condition row names Section 2.4.3 as the React
case. Book text in earlier sections and in Part 02 is not changed now; the Part 01
review turns "Chapter 1.6" citations in book/ into section references (part-01.md
section 1).

Cross-referenced, not redefined: closure (Section 1.1.5); stale captured values
(Section 1.1.6); node:test, node:assert/strict (Section 1.1.7); the order-number
source (Section 1.1.8); callback, higher-order function (Section 1.2.2); `setTimeout`,
`clearTimeout`, `mock.timers` (Section 1.2.7); injected dependencies at the edge
(Section 1.2.8); the call-stack overflow (Section 1.3.9); classes and `#x` (Sections
1.3.4-1.3.5); the `Order` class (Section 1.3.8); symbols (Section 1.4.2); `parseMoney`
(Section 1.4.8); `Map`, `Set` (Section 1.5.3); iterator protocol, `return()`,
one-shot (Section 1.5.4); generators, `yield*`, lazy evaluation, counting pulls
(Section 1.5.5); `paginate` (Section 1.5.7); race condition in effects (Section
2.4.3); request waterfall (Section 2.6.6); thenable in `use` (Section 2.7.2).
Forward: `try`/`catch`/`finally`, error classes, `AggregateError`, cancellation,
`AbortController`, retry, locks, `await using` (Chapter 1.7); top-level await,
dynamic `import()` (Chapter 1.8); memory held by pending promises, benchmarks (Chapter
1.9); narrowing, `never` (Chapter 1.10); generics (Chapter 1.11); validation (Chapter
1.12); event-loop phases, `nextTick`, `setImmediate` (Chapter 4.1); worker threads
(Chapter 4.2); `EventEmitter` (Chapter 4.6); databases and transactions (Part 06); API
pagination (Chapter 7.2); reliability policy (Chapter 9.6).

Not used at all: `finally` in any form, `using`/`await using`, `AbortController`/
`AbortSignal`, error subclasses, top-level await, dynamic `import()`, `process.on`,
`process.nextTick`, `setImmediate`, worker threads, `Array.fromAsync` (ES2026; lib
esnext only, probe TS2550), async iterator helpers (Stage 2), `util.promisify`, any
generic declaration, `as` (other than `as const`), `!`, `satisfies`, `Awaited`, type
predicates, overloads, enums, namespaces, `declare`, timing output, Zod.

## 3. Lab

Matches part-01.md section 6, row 1.6 (creates src/lib/concurrency.mts,
src/orders/import-orders.mts, src/orders/supplier-feed.mts (simulated latency) +
tests; needs 1.5). Needs from earlier: acme-orders/package.json scripts `test` (tsx;
glob `{src,web}/**/*.test.*` already matches the new files) and `typecheck` (`tsc` over
`src/**/*.mts`, then `tsc -p web`); `lib` es2025 (Section 1.5.7: `Promise.withResolvers`
and `PromiseWithResolvers` are es2024, `Promise.try` es2025); src/orders/order.mts
(`Order`, `addLine`, `place`); src/domain/money.mts (`parseMoney`);
src/orders/order-number.mts (`createOrderNumberSource`, used by the tests to provide
`nextId`). "Needs 1.5": the lazy, one-page-at-a-time source is the async counterpart of
`paginate` (Section 1.5.7), which the text cites; `paginate` itself is not imported.
No install. No package.json, tsconfig or web/ change.

Creates in acme-orders/:
- src/orders/supplier-feed.mts and src/orders/supplier-feed.test.mts.
- src/lib/concurrency.mts and src/lib/concurrency.test.mts.
- src/orders/import-orders.mts and src/orders/import-orders.test.mts.
Header comments `// file: acme-orders/src/...` as in earlier labs.

Clarifications (not deviations):
1. `mapWithLimit` is typed on `SupplierOrder` and `Order` and imports both types into
   src/lib/ (a library depending on the domain), as `paginate` did in Section 1.5.7;
   Chapter 1.11 makes it generic (part-01.md row 1.11: "generic versions of paginate,
   concurrency and lru-cache").
2. Failure policy: fail fast with the first error, after waiting for the tasks already
   in flight; no cancellation, no partial report. Chapter 1.7 changes import-orders.mts
   (part-01.md row 1.7: "import made cancellable with partial-failure report") and may
   change mapWithLimit's policy then.
3. Latency is simulated with the global `setTimeout` inside the feed (mockable), and
   `save` is injected; tests never wait real time.
4. The lab file name is 1.6.08-lab-batch-import.md.

Prototype (section 6) ended with `npm test` 161 tests (156 + 5) and both typecheck
commands passing; the real lab will add more tests (the writer counts them). It was
deleted afterwards and `npm test` returned to 156. `npm test` and `npm run typecheck`
must pass in acme-orders/; `npm run typecheck:examples` and `node
scripts/check-book.mjs` at the root. acme-orders/README.md unchanged unless the writer
adds one line naming the import (logged).

## 4. Word budget

6,650 prose words (part-01.md section 7: 6,600 for 1.6; within 10%: 5,940-7,260, and
the 7,000 cap). Core sections 1.6.2-1.6.7 total 3,100 (520, 560, 500, 540, 460, 520);
1.6.1 400; lab 540; clinic 330; exercises 240; interview 1,000 (10 questions,
72-78-word answers, short questions and follow-ups); quiz 140; summary 200; Answer Key
700 (floor; ceiling 770). Per-section budgets in section 1 are ceilings, with 10-20
words of slack left by each writer, so the chapter should land near 6,450-6,550
(Chapter 1.4, the same shape with six core sections, planned 6,650 and landed 6,517).
The chapter must land within 5,500-7,000 and within 10% of 6,600.

## 5. Versions (`::: version` box in 1.6.1)

From course/versions.md (part-01.md section 8): Node.js 26.14.0, TypeScript 6.0.3,
@types/node 26.6.6, tsx 4.23.15 (acme-orders `npm test` only). No new pinned rows; one
line added under course/versions.md "Runtime facts" by this plan (section 6 facts on
Node.js 26.14.0 and TypeScript 6.0.3).

Version facts for the box (each checked 2026-12-02; the writer checks each source again
on the day and drops a fact it cannot re-verify):

- Editions (tc39/proposals finished-proposals.md, "Expected Publication Year"):
  async functions 2017; asynchronous iteration (async generators, `for await`) and
  `Promise.prototype.finally` 2018; `Promise.allSettled` 2020; `Promise.any` (with
  `AggregateError`) 2021; top-level `await` 2022; `Promise.withResolvers` 2024;
  `Promise.try` 2025; `Array.fromAsync` 2026. Promises arrived with the sixth edition,
  ECMAScript 2015 (the specification's introduction: "promises for asynchronous
  programming"). The specification's introduction also confirms 2017 (async functions),
  2018 (async iteration), 2024 (`Promise.withResolvers`) and 2025 (`Promise.try`).
- Node.js: unhandled rejections crash the process by default since v15.0.0
  (nodejs.org/api/cli.html, `--unhandled-rejections`: "Changed default mode to throw.
  Previously, a warning was emitted."). node:test `mock.timers` are stable since
  v23.1.0 (Section 1.2.7's box; re-check nodejs.org/api/test.html) and do not mock a
  destructured `setTimeout` import (same page).
- TypeScript 6.0.3 with lib es2025 types `Promise.withResolvers`
  (lib.es2024.promise.d.ts) and `Promise.try` (lib.es2025.promise.d.ts), but
  `Array.fromAsync` only in lib.esnext.array.d.ts (TS2550 "... Try changing the 'lib'
  compiler option to 'esnext' or later.", probe), so the book does not use it although
  Node.js 26.14.0 has it (`typeof Array.fromAsync` printed `function`).
- MDN (2026-12-02): `Promise.try` "Baseline 2025, Newly available"; `Promise.
  withResolvers`, `Array.fromAsync`, `Promise.any` and `Promise.allSettled` "Widely
  available". Browsers older than those releases lack them (one clause).
- Not yet in the language: async iterator helpers (`map`, `filter` on async
  iterators; Stage 2 in tc39/proposals README.md) and Await Dictionary (Stage 3).
  "Stage" glossed as in Section 1.4.4 (TC39's process; 4 means finished).

## 6. Verification notes

Checked on 2026-12-02 (Node.js 26.14.0 via `source /opt/nvm/nvm.sh && nvm use 26`,
V8 14.6.202.34-node.58, TypeScript 6.0.3, tsx 4.23.15; probes in a temporary
examples/zz-probe/ (type-checked by examples/tsconfig.json, with a broken/ subfolder
using a copy of examples/1.5/broken/tsconfig.json) and acme-orders/src/, all deleted
afterwards; acme-orders `npm test` back to 156 passing, `npm run typecheck` and
`npm run typecheck:examples` passing; `git status` clean before this plan was
written):

- Event loop: sync, `setTimeout(0)`, a two-step `then` chain and `queueMicrotask`
  printed `1 sync start`, `2 sync end`, `3 microtask 1`, `3b queueMicrotask`,
  `4 microtask 2`, `5 timeout`. A zero-delay timer queued before a 50,000,000-step loop
  printed after `loop finished true`. A microtask re-queuing itself 1,000 times ran
  before a zero-delay timer queued earlier (`second timer after microtasks: 1000`).
  Nested calls logged enter/leave in stack order and a timer ran afterwards;
  unbounded recursion: `RangeError: Maximum call stack size exceeded`.
- Promises: executor ran synchronously (`executor runs now`, `after resolve`, `after
  constructor`); `resolve(1); resolve(2)` gave `then 1`; `console.log` printed
  `Promise { 1 }`, `Promise { <pending> }`, and for a rejected promise
  `Promise { <rejected> Error: boom` plus a stack with absolute paths (not to be
  pasted); an async function returning 1 printed `Promise { 1 }`; `p === p.then(...)`
  `false` and the new promise `Promise { <pending> }`; `Promise.resolve(Promise.
  resolve(5))` `Promise { 5 }`; an executor throw became `Error: inside executor`; a
  thenable: `then called`, `awaited 42`; a chain with a throw: `caught Error: bad 2`,
  `after catch 0`, and the skipped `then` printed nothing; a `then` returning a promise
  gave `flattened`. A rejection handled only in a later timer crashed the script
  (`Error: late`).
- async/await: `start`, `A: before await (sync part)`, `work returned Promise {
  <pending> }`, `end`, `A: after await`, `then`, `timeout`. `forEach(async ...)`:
  `after forEach: 0`; `for...of` with `await`: `after for...of: [ 'A-1', 'A-2', 'B-1',
  'B-2' ]`. Unhandled rejection of `new Error("feed down")`: stdout `after call`;
  stderr's matching lines `Error: feed down` and `Node.js v26.14.0`; exit code 1.
  `Promise.reject("plain string")` printed `UnhandledPromiseRejection: This error
  originated either by throwing inside of an async function without a catch block, or
  by rejecting a promise which was not handled with .catch(). The promise rejected with
  the reason "plain string".` with `code: 'ERR_UNHANDLED_REJECTION'`, exit code 1.
  tsc (broken/): TS2801 `This condition will always return true since this
  'Promise<boolean>' is always defined.`; TS2322 `Type 'Promise<number>' is not
  assignable to type 'number'.`; TS1308 `'await' expressions are only allowed within
  async functions and at the top levels of modules.`; `forEach(async ...)` gave no
  error.
- Combinators: `all [ 1, 2 ]`; `all rejected Error: x`; `all empty []`;
  `allSettled` printed `{ status: 'fulfilled', value: 1 }` and a rejected entry whose
  `reason` printed a stack (map before printing); `any AggregateError: All promises
  were rejected` with `errors` `[ 'Error: a', 'Error: b' ]`; `any empty AggregateError:
  All promises were rejected`; `race 7` (resolved input against a 50 ms timer);
  `withResolvers done`; `try Error: sync throw`; `try args 5`. Race timeout (real
  timers 20 vs 60 ms): `race: Error: timed out after 20 ms`, `slow fetch still
  finished`. Sequential vs parallel lookups (real timers 30/10/20 ms): sequential
  start/end pairs, `sequential peak: 1`; parallel `start MUG`, `start PEN`, `start
  CAP`, `end PEN`, `end CAP`, `end MUG`, `parallel peak: 3 [ 3, 3, 3 ]`. Both demos
  run five times: identical output (md5). Mock timers in a plain script (`setTimeout`
  and `Date`, `runAll()`): timers fired in time order B, fast, A, slow, all with
  `Date.now()` 60, then `after runAll (sync)`, `race: fast`, `all: [ 'A', 'B' ]`.
  Mock timers in a test: `node:timers/promises` used as a namespace and the global
  `setTimeout` are mocked; the destructured `import { setTimeout as delay } from
  "node:timers/promises"` was not (the test waited about 100 ms).
- Async iteration: async generator with `break` after the first row: `fetch page 1`,
  `row 1`, `break`, nothing more; `console.log` of an async generator object
  `Object [AsyncGenerator] {}`, `Symbol.asyncIterator in g` `true`; four parallel
  `next()` calls `1 2 3 done` (each `produce` logged in order); `for await` over
  `[Promise.resolve("a"), "b"]` gave `a`, `b`; after `break`, `next()` gave `{ value:
  undefined, done: true }`. tsc: an annotated `AsyncGenerator<number, void,
  undefined>`; an unannotated `async function* gen() { yield 1; }` inferred
  `AsyncGenerator<number, void, unknown>`; `Promise.withResolvers<number>()` typed
  `PromiseWithResolvers<number>`; `async function f() { return 1; }` typed
  `Promise<number>`. `typeof Array.fromAsync` `function`; under lib es2025 tsc TS2550
  for `Array.fromAsync`. `typeof AsyncIterator` (global) `undefined`.
- Race conditions: stock 5, two `reserve` calls with `await` between read and write:
  `after two reserves: 4`; read-and-write after the `await`: `fixed: 3`.
- Never-settling promise: script printed `USD 1`, then exited with code 0 (no `EUR`,
  no `done`); a test awaiting `new Promise(() => {})` under `node --test` was still
  running after 120 s (stopped); with `--test-timeout=200`: `✖ loads EUR (201...ms)`,
  `ℹ cancelled 1`, `ℹ fail 0`; `node never.test.mts` (no `--test`) also hung (stopped
  by `timeout 20`).
- Lab prototype (acme-orders/src/orders/supplier-feed.mts, src/lib/concurrency.mts,
  src/orders/import-orders.mts and one test file with 5 tests; shapes in section 1,
  1.6.8): first version of `mapWithLimit` (tasks rejected without a handler until
  raced) failed the failing-save test: Node.js reported the rejection as unhandled,
  `PromiseRejectionHandledWarning: Promise rejection was handled asynchronously
  (rejection id: 2)`, node:test failed the test with `Error: store down`. Final
  version (both `then` callbacks handle the outcome; `break` before starting a new
  task once failed): 5/5 pass, three runs identical; out-of-order release
  `A-1002, A-1001, A-1004, A-1003, A-1005` gave results `A-1001`..`A-1005`, finished
  order equal to the release order, peak 2; failing save at `A-1002`: rejects with
  `store down`, saved `["A-1001", "A-1002"]`, `requests` 2 (page 2 was fetched for the
  third row, which was then not saved); lazy feed: `break` after 2 rows, `requests` 1;
  mock-timer latency: not settled after `tick(99)`, settled after `tick(1)`; bad limit
  0: `assert.rejects(..., RangeError)` passes. `npx tsc` passed; `npm test` 161 tests,
  161 pass (baseline 156); `npm run typecheck` passed. Deleted afterwards.
- Specification (tc39.es/ecma262, ECMAScript 2027 draft, 2026-12-02): "Only one Job
  may be actively undergoing evaluation at any point in time in an agent."; "Once
  evaluation of a Job starts, it must run to completion before evaluation of any other
  Job starts in an agent."; "Jobs must run in the same order as the
  HostEnqueuePromiseJob invocations that scheduled them." Introduction: sixth edition
  "promises for asynchronous programming"; "ECMAScript 2017 introduced Async
  Functions"; "ECMAScript 2018 introduced support for asynchronous iteration via the
  async iterator protocol and async generators."; ECMAScript 2024 "introduced the
  Promise.withResolvers convenience method"; ECMAScript 2025 "added the Promise.try
  method". Anchors present: `sec-jobs`, `sec-hostenqueuepromisejob`,
  `sec-promise-objects`, `sec-promise.all`, `sec-promise.allsettled`,
  `sec-promise.any`, `sec-promise.race`, `sec-promise.withResolvers` (capital R),
  `sec-promise.try`, `sec-promise.prototype.then`, `sec-promise.prototype.finally`,
  `sec-newpromisereactionjob`, `sec-newpromiseresolvethenablejob`,
  `sec-host-promise-rejection-tracker`, `sec-async-function-definitions`,
  `sec-asyncgenerator-objects`, `sec-asynciterable-interface`,
  `sec-symbol.asynciterator`, `sec-for-in-and-for-of-statements`,
  `sec-execution-contexts`, `sec-agents`, `sec-array.fromasync`, `await` (no
  `sec-await`).
- Editions and stages: tc39/proposals finished-proposals.md (fetched 2026-12-02):
  Async functions 2017, Asynchronous Iteration 2018, `Promise.prototype.finally` 2018,
  `Promise.allSettled` 2020, `Promise.any` 2021, Top-level `await` 2022,
  `Promise.withResolvers` 2024 (Stage 4 2023-11), `Promise.try` 2025 (Stage 4
  2024-10), `Array.fromAsync` 2026 (Stage 4 2025-05). tc39/proposals README.md: Async
  Iterator helpers under "Stage 2", Await Dictionary under "Stage 3".
- Node.js docs: nodejs.org/api/cli.html `--unhandled-rejections=mode` (added v12.0.0;
  v15.0.0 "Changed default mode to throw"; `throw` "Emit unhandledRejection. If this
  hook is not set, raise the unhandled rejection as an uncaught exception. This is the
  default."). nodejs.org/api/test.html: mocking `setTimeout` covers `node:timers`,
  `node:timers/promises` and the global; "Destructuring functions such as import {
  setTimeout } from 'node:timers' is currently not supported by this API."
- MDN statuses as in section 5.
- URLs that loaded (HTTP 200, 2026-12-02), for further reading:
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises,
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise,
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/async_function,
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Execution_model
  (the old .../Web/JavaScript/Event_loop URL redirects here),
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/for-await...of,
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/async_function*,
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/withResolvers,
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/try,
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/all,
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/fromAsync,
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/AsyncGenerator,
  https://developer.mozilla.org/en-US/docs/Web/API/HTML_DOM_API/Microtask_guide,
  https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick
  (redirects to https://nodejs.org/learn/...),
  https://nodejs.org/en/learn/asynchronous-work/dont-block-the-event-loop (same),
  https://v8.dev/blog/fast-async, https://tc39.es/ecma262/#sec-promise-objects,
  https://nodejs.org/api/test.html, https://nodejs.org/api/cli.html.

Not verified yet (the writer checks on the day and logs; if unverifiable, state it as
unverified or drop it):

- The exact output of every example marked "writer probes" (lost nested rejection,
  forgotten `return` in `then`, eager pages request count, oversell stock, push-order
  results, stale-response demo, `all` vs `allSettled` counts, clinic late handler,
  every starter's buggy output).
- tsc's text for `for...of` over an async generator (1.6.6 what-if) and for
  `Promise<never>` in `race` if a broken/ file shows it.
- Whether node:test reports an un-awaited `assert.rejects` or an un-returned promise in
  a test deterministically (1.6.3 and 1.6.4 testing paragraphs); if not, say it from
  nodejs.org/api/test.html or drop it.
- The V8 blog's publication date and its statement about `await` costs, if cited.

## 7. Notes recorded by section writers

(Section writers append notes here: words, probed outputs later sections may cite,
and choices. Exercise solution notes (1.6.10), interview follow-up notes (1.6.11) and
quiz answer notes (1.6.12) go in subsections at the end.)

- 1.6.1 (2026-12-02): 396 prose words (ceiling 400). Version box keeps the editions of
  promises (ES2015, from the specification's introduction), async functions,
  async iteration, `allSettled`, `any`, `withResolvers` and `Promise.try`, the
  Node.js 15.0.0 unhandled-rejection default and the `Array.fromAsync` note; dropped
  for budget: `finally` and top-level await editions, the Stage 2/3 notes, the
  mock-timers facts (Section 1.2.7 has them). All kept facts re-verified on the day.
  Scenario failures point forward: (a) forEach -> 1.6.4, (b) loop -> 1.6.2, (c)
  unbounded saves -> 1.6.5 and 1.6.7, (d) unhandled failed save -> 1.6.4, (e) last
  mug -> 1.6.7. Glossed: synchronous/asynchronous, latency, health check.
- 1.6.2 (2026-12-02): 512 prose words (ceiling 520). Examples (each run five times,
  identical): call-stack.mts (enter/leave nesting, then `RangeError: Maximum call
  stack size exceeded`, then `timer: outer returned long ago`), event-loop-order.mts
  (relabelled `1 sync start`, `2 sync end`, `3 then 1`, `4 queueMicrotask`,
  `5 then 2`, `6 timeout`), blocking-loop.mts (`report rendered true` before
  `health check answered`), event-loop-what-ifs.mts (`script done`, `then queued
  second`, `timer queued first`, `second timer after microtasks: 1000`),
  timeout-zero.mts (broken: `show: saved A-1001`, `show: saving A-1001...`, final
  screen `saving A-1001...`; fixed: saving, saved, final `saved A-1002`). No table
  (budget). Glossed beyond the list: job, I/O, libuv ("a C library"), denial of
  service (plain words). Later sections may cite "a promise holds a later value" as
  the 1.6.2 preview of promises.
- 1.6.3 (2026-12-02): 551 prose words (ceiling 560). Examples (each run five times,
  identical; test durations vary): promise-basics.mts (`executor runs now`, `after
  constructor`, `Promise { 1 }`, `Promise { <pending> }`, `false Promise { <pending> }`,
  `executor throw became: Error: inside executor`, `next fulfilled with 2`),
  supplier-chain.mts (run 1 `imported 2450 minor units`; run 2 `import stopped: Error:
  supplier error on page p2`), promise-what-ifs.mts (`late then: next line` before
  `late then: callback ran`; `thenable: then called`, `thenable: adopted 42`;
  `rethrow: logged Error: save failed`, `rethrow: still rejected Error: save failed`;
  `no return: next step got undefined` before `no return: inner save done`),
  lost-rejection.mts (`import (fixed) failed: Error: save failed for A-1`, `import
  (broken) finished`, `Error: save failed for A-1`, `Node.js v26.14.0`, `exit code:
  1`), no-return.test.mts (both tests `✔`, `after the test ended`; the file exits 1).
  Glossed: executor, reaction, flattening, promisifying (code comment), exit code
  (first use here; 1.6.4 may cite Section 1.6.3), `Promise<number>` type argument.
  The states table is in. `Promise.resolve(promise)` left out (budget).
- 1.6.4 (2026-12-02): 483 prose words (ceiling 500). Examples (each run five times,
  identical; test durations vary): await-order.mts (`start`, `A: before await (sync
  part)`, `work returned Promise { <pending> }`, `end`, `A: after await`, `then`,
  `timeout`), import-script.mts (run 1 fetches p1, p2, p3 (empty page, early return),
  `imported 2450 minor units`; run 2 `import stopped: Error: supplier error on page
  p2`), unhandled.mts (`after call`, `Error: feed down`, `Node.js v26.14.0`, `exit
  code: 1`), reject-string.mts (added: `UnhandledPromiseRejection`, `the reason "feed
  down"`), foreach-await.mts (`after forEach: 0`, `after for...of: [ 'A-1', 'A-2',
  'B-1', 'B-2' ]`; tsc silent), broken/missing-await.mts (TS2801 line 10, TS2322 line
  11, TS1308 line 16 in one file), rejects.test.mts (added: three tests `✔`; the
  un-awaited `assert.rejects` produced `Missing expected rejection (RangeError)` after
  the test ended and `ℹ fail 1` for the file, five runs identical; the file exits 1).
  Verified on the day: nodejs.org/api/cli.html v15.0.0 "Changed default mode to throw.
  Previously, a warning was emitted." Left out (budget, unverified): V8 `at async`
  stack frames. `assert.throws` misses an async argument check (cited Section 1.1.7).
- 1.6.5 (2026-12-02): 531 prose words (ceiling 540). Examples (each run five times,
  identical): combinators.mts (`all [ 1, 2 ]`, `all rejected Error: x`, `[ 1, 'Error: y' ]`,
  `race 7`, `any 3`, `any AggregateError: All promises were rejected`, `[ 'Error: a',
  'Error: b' ]`, `withResolvers done`, `try Error: sync throw`, `try args 5`),
  stock-lookups.mts (stock values changed from `[ 3, 3, 3 ]` to `[ 4, 9, 2 ]` so input
  order is visible; ends PEN, CAP, MUG; peaks 1 and 3), race-timeout.mts (`Promise<never>`
  helper; `race: Error: timed out after 20 ms`, `slow fetch still finished`),
  combinator-what-ifs.mts (mock timers `race: fast`, `all: [ 'A', 'B' ]`; empty inputs
  moved here, with `allSettled of []: []` and `race of [] at the end: Promise { <pending>
  }` added to back the table; `Promise.try` vs direct throw, both `RangeError: not a
  quantity: two`), all-vs-allsettled.mts (`report lost: Error: mailbox full for B-1`;
  `sent 2`, `failed 1`). Editions re-checked on the day in tc39/proposals
  finished-proposals.md (2020, 2021, 2024, 2025) and MDN (`Promise.try` Baseline 2025;
  `race` with an empty iterable stays pending). No withResolvers test-gate example
  (budget); the gate is named in testing and used by the lab.
- 1.6.6 (2026-12-02): 446 prose words (ceiling 460). Examples (each run five times,
  identical, md5): async-generator-basics.mts (`Object [AsyncGenerator] {} true`,
  `fetch page 1`, `row 1`, `break`), feed-rows.mts (lazy `requests: 2`; the
  collect-everything consumer `requests: 4`; 7 rows, page size 2),
  async-iteration-what-ifs.mts (manual `next()` printed `Promise { <pending> }`, then
  `{ value: 1, done: false }`; four queued calls `1 2 3 done`; `a`, `b`; after `break`
  `{ value: undefined, done: true }`), eager-pages.mts (`eager ... requests: 4`, `lazy
  ... requests: 2`), broken/for-of-async.mts (TS2488 shown, plus the runtime line
  `TypeError: ids is not a function or its return value is not iterable`). Re-checked
  on the day: tc39/proposals finished-proposals.md (Asynchronous Iteration 2018,
  `Array.fromAsync` 2026), README.md (Async Iterator helpers under Stage 2); Node.js
  26.14.0 `typeof g.map` and `typeof AsyncIterator` `undefined`, `typeof
  Array.fromAsync` `function`; TS2550 for `Array.fromAsync` under lib es2025 (probe in
  a temporary examples/zz-probe/, deleted). No test file (budget); testing is named in
  prose. Glossed in code comments: cursor, `do ... while`, `AsyncIterable<T>`.
- 1.6.7 (2026-12-02): 508 prose words (ceiling 520). Examples (each run five times,
  identical, md5): lost-update.mts (`reserve read 5` twice, `after two reserves: 4`,
  `fixed: 3`), map-limited.mts (output-free helper module: worker pool sharing one
  `items.entries()` iterator, results stored by index, `RangeError` for a bad limit),
  limited-lookups.mts (real timers, latencies 20 ms steps chosen so completion times
  differ by at least 20 ms; `finished: P3 P1 P5 P2 P6 P7 P4 P8 P10 P9`, results in
  input order, `peak in flight: 3`), race-what-ifs.mts (`limit 1, peak: 1`, `limit 20,
  peak: 5`, `by index: P1 P2 P3 P4 P5 | pushed: P5 P4 P3 P2 P1` with gates released in
  reverse, `unguarded shows: results for mu`, `latest-only shows: results for mug`),
  oversell.mts (`Ben bought, stock -1`; fixed `Ben: sold out`). Probe (scratchpad,
  not kept): every call rejecting and limit 0 both gave only caught errors, exit code
  0, no unhandled rejection. No test file (budget); testing named in prose.
- 1.6.8 (2026-12-02): 517 prose words (ceiling 540). Created the six planned
  acme-orders files; 8 new tests (supplier-feed 2, concurrency 3, import-orders 3),
  `npm test` 156 -> 164, typecheck and typecheck:examples pass; every test file run
  with `--test-timeout=5000` while writing and the plain `node --test` commands shown
  re-run for the pasted output (results identical across runs, durations vary).
  Results: release order `A-1002, A-1001, A-1004, A-1003, A-1005` finished in that
  order, results `A-1001`..`A-1005`, peak 2; limit 1 failure at A-1002: handled
  `A-1001, A-1002`, pulled 3; import failure: saved `["A-1001", "A-1002"]`, requests
  2; lazy break after 2 rows: requests 1; latency: not settled after `tick(99)`,
  settled after `tick(1)` (the latency-50 mutation failed that test). Scratchpad probe
  (not kept): every call rejecting with limit 3, and a worker throwing synchronously,
  each gave one caught `Error`, exit code 0, no unhandled-rejection report. Worker
  signature `(item)` and `Promise.try` logged in decisions.md. The clinic (1.6.9) owns
  the unhandled-rejection first version that Step 4 forward-references.
- 1.6.9 (2026-12-02): 322 prose words (ceiling 330). Item 1 shows the lab helper's
  first version itself (copied for strings, success-only `then`), as Section 1.6.8
  Step 4 promises, instead of the two-promise copy; the late handler is shown with
  `--unhandled-rejections=warn` (the `catch` runs, then `PromiseRejectionHandledWarning`).
  Item 2's test file holds the broken and the fixed `rateOf`; item 3 is an async
  retry loop (`gave up after 1000 tries` vs `ready after 2 tries`). Plain
  `node --test` on the never-settling test was still running after 20 s (probe).
- 1.6.10 (2026-12-02): 229 prose words (ceiling 240). Four starters kept in
  examples/1.6/exercises/; solutions probed in throwaway files and deleted (notes
  below). Guided 2's tests use `mock.timers` (the legacy API answers through a 10 ms
  `setTimeout`). Challenge 2 uses a closure (`createSearchBox`), as planned; Challenge
  1 uses a class `Inventory` with an injected audit writer so tests need no timers.
- 1.6.11 (2026-12-02): 928 prose words (ceiling 1,000). Ten questions as planned,
  answers 72-78 words, follow-ups at most 6 words. No new examples; every cited file
  re-run on Node.js 26.14.0 with the output quoted unchanged (event-loop-order,
  blocking-loop, event-loop-what-ifs, timeout-zero, promise-basics, supplier-chain,
  lost-rejection, await-order, foreach-await, unhandled (exit code 1), combinators,
  all-vs-allsettled, race-timeout, stock-lookups, limited-lookups, feed-rows,
  lost-update, oversell; also race-what-ifs, async-generator-basics,
  async-iteration-what-ifs, eager-pages, reject-string, clinic-starvation, and
  `node --test --test-timeout=5000` on rejects.test.mts and no-return.test.mts: 5 pass,
  both files fail at file level as Sections 1.6.3 and 1.6.4 show). Follow-up notes
  below. No terms.
- 1.6.12 (2026-12-02): 121 prose words (ceiling 140). Nine questions as planned;
  code in examples/1.6/quiz/ (q1-order.mts, q4-chain.mts, q7-async-generator.mts) plus
  one backing file not shown in the quiz (all-keeps-running.mts, question 3). Each run
  five times, identical md5; typecheck:examples passes. Answer notes in "Quiz answer
  notes (1.6.12)" at the end of this plan. No terms.
- 1.6.14 (2026-12-02): 726 prose words (700-770). Six solutions recreated in
  examples/1.6/solutions/ (modules export only; demos for all but ex-lines-of); 15
  tests pass with `--test-timeout=5000`. The withTimeout first test now spies on
  `clearTimeout` with `mock.method(globalThis, "clearTimeout")` and asserts one call
  after restoring the mocks (probe: without `clearTimeout` it fails, actual 0; the
  other two still pass). Quiz 9's counterfactual is backed by a new saved file,
  examples/1.6/quiz/number-after-await.mts (real timers 40/10 ms, order only, six runs
  identical). Interview 3 says lock-in rests on the specification alone; interview 7
  now cites quiz/all-keeps-running.mts. Fixed that file's comment (question 3, not 2).
  Gloss: spy (Chapter 10.2), connection pool (Chapter 6.9). No glossary terms.

### Exercise solution notes (1.6.10)

Each solution was probed on 2026-12-02 with Node.js 26.14.0 in throwaway files under
examples/1.6/solutions/ (deleted afterwards); `npm run typecheck:examples` passed with
them and with the four starters, every line at most 90 characters, no non-ASCII
characters (`LC_ALL=C grep -P '[^\x00-\x7F]'`). The 1.6.14 writer recreates and reruns
them (each file starts with `// file: examples/1.6/solutions/<name>`; solution modules
only export, demos live in `*-demo.mts`, tests never import a demo; run with
`--test-timeout=5000` while writing). `node --test --test-timeout=5000
examples/1.6/solutions/*.test.mts`: 15 tests, 15 pass, 0 fail, three runs identical
(durations vary). Starters (kept, type-checked, each starts with a "Starter for the
exercise ..." comment; each run five times with identical output, md5):

```text
$ node examples/1.6/exercises/ex-send-all.mts
sent: 0
outbox when sendAll settled: 0
$ node examples/1.6/exercises/ex-promisify.mts
EUR 0.92
failed: Error: no rate for JPY
$ node examples/1.6/exercises/ex-reserve-stock.mts
stock: 4
audit: Ben reserves 1 MUG | Ann reserves 1 MUG
$ node examples/1.6/exercises/ex-latest-search.mts
after mug answered: results for mug
after mu answered: results for mu
```

Starter shapes. ex-send-all.mts: `interface Confirmation { readonly orderId; readonly
email }`, module `outbox: string[]`, `wait(ms)` (global `setTimeout`), `sendEmail`
awaits `wait(10)` then pushes the id; `sendAll(confirmations): Promise<number>` with
`forEach(async ...)` and `sent += 1`; three confirmations A-1001..A-1003.
ex-promisify.mts: `type RateCallback = (error: Error | null, rate?: number) => void`;
`rates` Map EUR 0.92, GBP 0.79; `loadRate(currency, callback)` answers in a 10 ms
`setTimeout` with `callback(new Error(`no rate for ${currency}`))` or `callback(null,
rate)`; nested calls EUR then JPY, each checking `error !== null`.
ex-reserve-stock.mts: `type Audit = (line: string) => Promise<void>`; `class Inventory`
with `#stock: Map<string, number>`, `#audit`, `constructor(stock: Iterable<[string,
number]>, audit)`, `stockOf(sku)` (`?? 0`), and `async reserve(sku, qty, who)`: read,
`RangeError(`not enough ${sku} for ${who}`)` if short, `await this.#audit(`${who}
reserves ${qty} ${sku}`)`, write; the demo's `writeAudit` resolves after a delay by
`who` (Ann 40 ms, Ben 10 ms; real timers, order only) and pushes to `auditLog`.
ex-latest-search.mts: `type Search = (query: string) => Promise<string>`; `interface
SearchBox { readonly type: (query) => Promise<void>; readonly shown: () => string }`;
`createSearchBox(search)` keeps `let shown = "nothing yet"` in the closure; `type`
awaits `search(query)` and assigns; `main` uses one `Promise.withResolvers<string>()`
per query in a Map, calls `type("mu")`, `type("mug")`, resolves mug, then mu.

- Guided 1, ex-send-all.mts + test + demo: exported `Confirmation`, `type Send =
  (confirmation: Confirmation) => Promise<void>`, `sendAllSequential(confirmations,
  send)` (`for...of` with `await send(...)`, `sent += 1`) and
  `sendAllParallel(confirmations, send)` (`await Promise.all(confirmations.map((c) =>
  send(c)))`, returns `confirmations.length`). Demo (starter's data, injected
  `sendEmail`):
  ```text
  sequential sent: 3
  outbox: 3
  parallel sent: 3
  outbox: 6
  ```
  Tests: a `recorder()` (interface `Recorder { log, peak, send }`) whose `send` logs
  `start <id>`, awaits a zero-delay `setTimeout` (ends in a later task, after every
  microtask: deterministic by the queues, no mock needed), logs `end <id>`, and tracks
  the peak running count. Sequential: returns 3, log deep-equals start/end pairs in
  order, peak 1. Parallel: returns 3, three `end` lines, peak 3. 2 passed. Mutation
  probe: the `forEach` version failed both (log only the three `start` lines; ends 0).
- Guided 2, ex-promisify.mts + test + demo: exports `RateCallback`, `loadRate` (copied)
  and `loadRateAsync(currency): Promise<number>` = `new Promise<number>((resolve,
  reject) => loadRate(currency, (error, rate) => { if (error !== null) reject(error);
  else if (rate === undefined) reject(new Error(`empty answer for ${currency}`)); else
  resolve(rate); }))` (the `undefined` branch exists because `rate?` is optional in the
  type). Demo: `try { EUR, then JPY } catch` (gloss as in 1.6.4):
  ```text
  EUR 0.92
  failed: Error: no rate for JPY
  ```
  Tests (`mock.timers.enable({ apis: ["setTimeout"] })`, `tick(10)`, `reset()`):
  "fulfills with the rate" (0.92); "rejects with the callback's error"
  (`assert.rejects(rate, { message: "no rate for JPY" })`). 2 passed.
- Independent 1, ex-with-timeout.mts + test + demo: `withTimeout(work: Promise<number>,
  ms: number): Promise<number>`: `const timeout = Promise.withResolvers<number>()`;
  `const timer = setTimeout(() => timeout.reject(new Error(`timed out after ${ms}
  ms`)), ms)`; `settled = work.then((value) => { clearTimeout(timer); return value; },
  (reason: unknown) => { clearTimeout(timer); throw reason; })`; `return
  Promise.race([settled, timeout.promise])` (no `Promise<never>` needed; the timer's
  type is inferred, no annotation). Tests with `after(ms, value)` (global
  `setTimeout`) under mock timers: work 50 ms vs limit 100, `tick(50)`, value 7; work
  500 vs 100, `tick(100)`, rejects `timed out after 100 ms`; `Promise.reject(new
  Error("rate API down"))` rejects with that message. 3 passed. The tests do not
  detect a missing `clearTimeout` (probe: removing both calls still passed 3/3); the
  demo shows it instead: work resolving after 20 ms (real timer) with a 60,000 ms
  limit prints
  ```text
  result: 7
  no timer left: the script ends now, not in a minute
  ```
  and exits at once (probe: `timeout 10 node ...` exit 0 after about 0.1 s; the
  version without `clearTimeout` printed the same two lines and was stopped by
  `timeout 5`, exit 124). Say this in words; do not paste a duration.
- Independent 2, ex-lines-of.mts + test (no demo): `async function* linesOf(chunks:
  AsyncIterable<string>): AsyncGenerator<string, void, undefined>`: `let rest = ""`;
  `for await (const chunk of chunks) { const parts = (rest + chunk).split("\n"); rest
  = parts.pop() ?? ""; yield* parts; }` then `if (rest !== "") yield rest;`. Tests: an
  `upload(pieces)` helper (interface `Upload { chunks: AsyncGenerator<string, void,
  undefined>; pulled: () => number }`) whose generator awaits `null` before each
  piece and counts pieces handed out; `collect` gathers with `for await`.
  `["id,total\nA-1,10", "00\nA-2,", "500\n"]` gives `["id,total", "A-1,1000",
  "A-2,500"]`; `["A-1,5", "0\nA-2,7"]` gives `["A-1,50", "A-2,7"]` (last line
  without newline); breaking after the first line (`id,total`) leaves `pulled()` 1 of three pieces. 3 passed.
- Challenge 1, ex-reserve-stock.mts + test + demo: `Inventory` as in the starter plus
  `readonly #tails = new Map<string, Promise<void>>()`; `reserve(sku, qty, who):
  Promise<void>` (not async): `previous = this.#tails.get(sku) ?? Promise.resolve()`;
  `run = previous.then(() => this.#reserveNow(sku, qty, who))`;
  `this.#tails.set(sku, run.then(() => undefined, () => undefined))` (the chain goes
  on after a failed reservation; the caller still sees the rejection through `run`);
  `return run`. `async #reserveNow` holds the starter's read, check, audit, write.
  Call it "a promise chain per SKU"; a reusable per-key lock is Chapter 1.7's. Demo
  (starter's `writeAudit`, Ann 40 ms, Ben 10 ms):
  ```text
  stock: 3
  audit: Ann reserves 1 MUG | Ben reserves 1 MUG
  ```
  Tests with an injected `auditInto(log)` audit (logs `start <line>`, awaits `null`,
  logs `end <line>`; no timers): MUG 5, Ann 1 and Ben 2 in parallel give stock 2 and
  log `start Ann.., end Ann.., start Ben.., end Ben..`; MUG 1, Ann 1, Ben 1, Cy 0 via
  `Promise.allSettled` give statuses `["fulfilled", "rejected", "fulfilled"]` and
  stock 0; MUG and PEN in parallel interleave (`start Ann reserves 1 MUG`, `start Ben
  reserves 1 PEN`, `end Ann..`, `end Ben..`): different SKUs do not wait. 3 passed.
  Mutation probe: without the chain, the first two tests failed.
- Challenge 2, ex-latest-search.mts + test + demo: `createSearchBox(search)` adds `let
  latest = 0`; `type` does `latest += 1; const mine = latest;` before the `await`,
  then `if (mine === latest) shown = results;`. Demo (starter's main):
  ```text
  after mug answered: results for mug
  after mu answered: results for mug
  ```
  Tests with a fake `server()` (interface `Server { search; answer(query) }`, one
  `Promise.withResolvers<string>()` per query in a `Map<string,
  PromiseWithResolvers<string>>`, `answer` resolves `results for <query>`): mug then
  mu answered gives `results for mug`; mu answered first leaves `nothing yet` (mu is
  already out of date), then mug gives `results for mug`. 2 passed. Mutation probe:
  applying every response failed both.

### Interview follow-up notes (1.6.11)

Probed on 2026-12-02 with Node.js 26.14.0 in a scratch file outside the repository
(followups.mts, three runs, identical md5). The 1.6.14 writer answers each follow-up
in 2-3 sentences and cites only saved files (named per item) or the specification in
its own words; a scratch-only result must be saved as an example and re-run before it
is quoted, or left unquoted.

1. How do you avoid blocking it? Split CPU-heavy work into chunks with a timer
   between them, so queued tasks run in between, or move it to worker threads
   (Chapter 4.2). An `await null` between chunks does not help: it yields to the
   microtask queue only. Scratch: chunks with `setTimeout(r, 0)` between them logged
   `chunk 0, health, chunk 1, chunk 2`; with `await null`, `chunk 0, chunk 1, chunk 2`
   (the timer only after). Saved backing: blocking-loop.mts (the problem) and
   clinic-starvation.mts (the fixed retry waits for a timer: `fixed: ready after 2
   tries`; broken `gave up after 1000 tries`); Section 1.6.2's trade-offs.
2. Can microtasks starve timers? Yes: the loop drains every microtask, including newly
   queued ones, before the next task, so a microtask that keeps queueing another one
   delays every timer, forever if it never stops. Saved backing:
   event-loop-what-ifs.mts (`second timer after microtasks: 1000`) and
   clinic-starvation.mts. Scratch: a zero-delay timer queued first read a counter of
   1000000 after a self-requeuing microtask chain of 1,000,000 runs.
3. Is resolved the same as fulfilled? No. ECMAScript (tc39.es/ecma262, Promise
   Objects, checked 2026-12-02): "A promise is resolved if it is settled or if it has
   been 'locked in' to match the state of another promise. Attempting to resolve or
   reject a resolved promise has no effect." So `resolve(otherPromise)` leaves the
   promise pending until the other settles, and `resolve(rejectedPromise)` rejects it.
   Scratch: resolving with a never-settling promise printed `Promise { <pending> }`;
   `resolve(Promise.reject(new Error("no")))` gave `Error: no`; a promise resolved
   with a gate, then `resolve(99)`, fulfilled with the gate's 7. Saved backing: only
   the "has no effect" part (promise-basics.mts: `resolve(2)` and `reject` ignored,
   `Promise { 1 }`); lock-in itself is from the specification.
4. Does `catch` end the chain? No: `catch` returns a new promise like `then`;
   returning a value from it fulfills that promise (recovery), rethrowing keeps it
   rejected. Saved backing: promise-what-ifs.mts (`rethrow: still rejected Error: save
   failed`), combinators.mts (`main` continued after `Promise.all(...).catch(...)`,
   printing `all rejected Error: x` and the next lines), promise-basics.mts (`false`
   for `ready === next`). Scratch: `Promise.reject(...).catch(() => 0)` was a new
   promise (`false`) and the next `then` got `0`.
5. Does awaiting a non-promise wait? Yes, one microtask: `await v` wraps `v` with
   `Promise.resolve`, so the continuation still runs later. Saved backing:
   await-order.mts (`await null`; `end` printed before `A: after await`).
6. Why reject with `Error`, not strings? An `Error` carries a message and a stack trace
   that points at the failure; a string carries neither, and Node.js reports it as
   `UnhandledPromiseRejection` with only `the reason "feed down"`. Saved backing:
   reject-string.mts; unhandled.mts for the `Error` case (`Error: feed down`).
7. Does `Promise.all` cancel the others? No: it rejects at the first rejection, but
   the other operations keep running and their results are dropped; stopping them is
   cancellation (`AbortController`, Chapter 1.7). Scratch: `Promise.all` over a 30 ms
   lookup and an already rejected promise printed `all rejected: Error: fast fail`,
   then `slow lookup still finished`. Saved backing: race-timeout.mts shows the same
   for `race` (`slow fetch still finished`); no saved file shows it for `all`
   (Section 1.6.5 states it, Section 1.6.7's trade-offs repeat it for `mapLimited`).
8. How do you pick the limit? From the other side's documented limits (requests per
   second, connections) or your connection pool, then measure throughput and errors;
   limit 1 is sequential and a limit above the item count acts like `Promise.all`.
   Saved backing: race-what-ifs.mts (`limit 1, peak: 1`, `limit 20, peak: 5`),
   limited-lookups.mts (`peak in flight: 3`); Section 1.6.7's trade-offs (policy:
   Chapter 9.6).
9. What does `break` do to it? `for await` calls the generator's `return()`, which
   closes it: the rest of the body does not run, so no further page is fetched, and
   later `next()` calls give `{ value: undefined, done: true }`. Saved backing:
   async-generator-basics.mts (`fetch page 1`, `row 1`, `break`; page 2 never
   requested), async-iteration-what-ifs.mts (`{ value: undefined, done: true }` after
   `break`). Cleanup on `break` goes in `finally` (Chapter 1.7).
10. How do you serialize per key? Keep a `Map` from key (SKU) to the promise of
    the last call for that key and chain each new call onto it (`prev.then(job,
    job)`), storing a version that cannot reject so one failure does not block the
    key; different keys still run in parallel. A reusable lock is Chapter 1.7's lab;
    databases use transactions (Part 06). Scratch: two buyers of a one-mug stock
    serialized on `MUG` printed `Ana bought, stock 0`, `Ben: sold out`. Saved backing:
    the Challenge 1 solution of Section 1.6.10 (examples/1.6/solutions/
    ex-reserve-stock.mts, recreated by the 1.6.14 writer; notes above: MUG and PEN
    interleave, the same SKU waits); oversell.mts shows the alternative fix (reserve
    before the `await`).

### Quiz answer notes (1.6.12)

Recorded 2026-12-02 for the 1.6.14 writer. Every file run from the repository root with
Node.js 26.14.0; the four quiz files five times each with identical output (md5);
`npm run typecheck:examples` passes with examples/1.6/quiz/. Every answer cites a saved
file whose real run on 2026-12-02 shows it; no probes. Re-run all before quoting.
Question 2 and question 5 must explain why only; their fixes are exercise solutions
(Guided 1, Independent 1) already in the Answer Key.

1. Code: examples/1.6/quiz/q1-order.mts. Real output:
   ```text
   $ node examples/1.6/quiz/q1-order.mts
   load: start
   end of script
   then
   load: after await
   timer
   ```
   The script is one task: `setTimeout` queues a task, the `then` on an already
   fulfilled promise queues a microtask at once, `load()` runs synchronously up to its
   `await`, which queues its continuation as a second microtask, and the script logs
   `end of script`. With the stack empty, both microtasks run in queue order (`then`
   was queued first), and only then the timer's task. Source order of the timer does
   not matter (Section 1.6.2).
2. `forEach` calls the async callback, which returns a promise at its first `await`;
   `forEach` ignores return values, so nothing waits for the saves and the line after
   it runs at once. Saved file: examples/1.6/foreach-await.mts prints `after forEach:
   0`, then `after for...of: [ 'A-1', 'A-2', 'B-1', 'B-2' ]` (Section 1.6.4).
3. `Promise.all` rejects at the first rejection (fail fast), but nothing stops the
   other operations: they keep running and their results are dropped (stopping them is
   cancellation, Chapter 1.7). Saved file: examples/1.6/quiz/all-keeps-running.mts
   (save A-1 fails after 20 ms, A-2 succeeds after 60 ms):
   ```text
   $ node examples/1.6/quiz/all-keeps-running.mts
   all rejected: Error: save failed for A-1
   main continues
   saved A-2
   ```
   Also examples/1.6/all-vs-allsettled.mts (`report lost:` for the `all` version).
4. Code: examples/1.6/quiz/q4-chain.mts. Real output:
   ```text
   $ node examples/1.6/quiz/q4-chain.mts
   sync done
   first 1
   caught Error: bad 2
   last 0
   ```
   Callbacks are microtasks, so `sync done` comes first. The throw rejects the promise
   `then` returned; the second `then` has no rejection callback, so it passes the
   rejection on (`second` never prints); `catch` handles it and returns 0, which
   fulfills the next promise, so the last `then` gets 0 (Section 1.6.3).
5. `Promise.race` only settles its own promise with the first result; it has no way to
   stop the other promises' work, which keeps running (cancellation: Chapter 1.7).
   Saved file: examples/1.6/race-timeout.mts prints `race: Error: timed out after 20
   ms`, then `slow fetch still finished` (Section 1.6.5).
6. It waits: the loop runs every microtask, including ones queued meanwhile, before it
   takes the next task, so a chain of microtasks that keeps queueing more starves the
   timer until the chain stops. Saved file: examples/1.6/clinic-starvation.mts prints
   `broken: gave up after 1000 tries` (the timer that sets `ready` never ran between
   tries), then `fixed: ready after 2 tries` (a zero-delay timer between tries lets the
   queued task run) (Sections 1.6.2, 1.6.9).
7. Code: examples/1.6/quiz/q7-async-generator.mts. Real output:
   ```text
   $ node examples/1.6/quiz/q7-async-generator.mts
   fetch page 1
   rows of page 1
   fetch page 2
   rows of page 2
   { value: undefined, done: true }
   ```
   The body runs only when `for await` pulls, so page 3 is never fetched. `break`
   calls the generator's `return()`, which closes it: `no more pages` never prints, and
   the later `next()` gives `{ value: undefined, done: true }` (Section 1.6.6).
8. `mapWithLimit` is an `async` function, so the `throw new RangeError(...)` of its
   check becomes a rejection of the promise it returns; callers see it with `await` or
   `assert.rejects`, not with `try` around the call alone, and `assert.throws` misses
   it. The opposite of `paginate`'s check outside the generator (Section 1.5.7).
   Saved file: acme-orders/src/lib/concurrency.test.mts, test `a bad limit rejects with
   RangeError and pulls nothing` (passes; `node --test src/lib/concurrency.test.mts
   src/orders/import-orders.test.mts` in acme-orders: 6 pass); also
   examples/1.6/rejects.test.mts (Section 1.6.4).
9. Code between two `await`s runs without interruption, so taking the number before
   the first `await` assigns numbers in the order rows are pulled from the feed; taken
   after `await options.save(...)`, the numbers would follow the order the saves
   finish (a read separated from its use by an `await`, Section 1.6.7; this half is
   reasoning, not shown by a saved run: state it as such or leave it out).
   Saved files: acme-orders/src/orders/import-orders.test.mts, test `imports placed
   orders numbered in feed order, prices parsed` (concurrency 2, ids `A-1001` to
   `A-1005`, passes); examples/1.6/oversell.mts shows the same rule for stock
   (`Ben bought, stock -1` broken, `Ben: sold out` after reserving before the
   `await`).
