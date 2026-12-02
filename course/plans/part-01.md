# Part 01 Plan — JavaScript & TypeScript

Status: approved (2026-12-01; author delegated approval, see course/decisions.md)

Written 2026-12-01. Binding for every chapter plan in Part 01 once approved. A chapter
plan that needs to deviate stops for the author.

## 1. Writing order and Part 02

Part 02 (React) was written first and is complete; readers read Part 01 first. So:

- Part 01 must teach everything Part 02 cites at chapter level. The citations found in
  book/02-react/ (grep of "Chapter 1.") are binding content for these chapters:
  closures and stale captured values (1.1); immutability, `Object.freeze`, classes and
  proxies (1.3); `Object.is` (1.4); `Map` and the non-mutating array methods `map`,
  `filter`, `with`, `toSorted` (1.5); promises and timers (1.6); errors,
  `AbortController`, `AbortSignal` passed to `addEventListener`, and "aborting does not
  undo work the server already did" (1.7); ES module loading order (imports run before
  the importing module's body), `vite build` bundling and chunks (1.8); memory leaks
  through closures (1.9); object types, discriminated unions with a `never` check and
  structural typing (1.10); generics, inference of type arguments and `Omit`-style
  utility types (1.11); type guards (`value is T`) and runtime validation at the
  boundary (1.12).
- Terms Part 02 defined but Part 01 owns move here (section 3). The Part 01 review adds
  section references ("see Section 1.2.x") to the Part 02 refresher text and turns
  Part 02's chapter-level references to Part 01 into section-level ones.
- Part 01 labs create no files under acme-orders/web/ and change none there. If Part 01
  adds shared domain modules in acme-orders/src/ (it does: money in 1.4), the Part 01
  review adds a refactor note pointing web/src/domain/ at them; Part 01 does not do the
  refactor.

## 2. Chapter order and dependencies

The outline order works; no changes. TypeScript chapters stay last: chapters 1.1-1.9
use the small TypeScript subset in section 4, which the acme-orders tsconfig (strict)
requires anyway.

| Chapter | Relies on (this Part) | Why |
| --- | --- | --- |
| 1.1 Values, scope, closures | none | Foundation: values vs references, scope, closures |
| 1.2 Functions, `this`, functional techniques | 1.1 | Higher-order functions return closures; `this` is per call, unlike scope |
| 1.3 Objects, prototypes, classes, proxies | 1.1, 1.2 | Methods and `this`; references and copying; getters before proxies |
| 1.4 Types, coercion, numbers, strings, dates | 1.3 | Coercion of objects calls `valueOf`/`toString`/`Symbol.toPrimitive` (methods on prototypes) |
| 1.5 Collections, iterators, generators | 1.3, 1.4 | Iterators are objects with a well-known symbol; `Map` keys use SameValueZero (1.4) |
| 1.6 Event loop, promises, async/await | 1.1, 1.5 | Callbacks are closures; async generators extend 1.5's generators |
| 1.7 Errors, cancellation, resources | 1.3, 1.6 | Error subclasses are classes; cancellation and `await using` are async |
| 1.8 Modules, CommonJS, bundling | 1.6, 1.7 | Top-level await, dynamic `import()` returns a promise; side-effect imports need 1.2 |
| 1.9 Memory, GC, runtime performance | 1.1, 1.3, 1.5, 1.6 | Leaks through closures, timers and maps; object shapes; benchmarks need async timing |
| 1.10 TS foundations | 1.1-1.9 | Formalizes the subset already used; narrowing explains checks readers have written |
| 1.11 Generics, type-level programming | 1.10 | Generics build on inference and structural typing |
| 1.12 tsconfig, declaration files, validation | 1.8, 1.10, 1.11 | Module options need 1.8; schemas infer types with generics |

Boundaries with later Parts (owned there; Part 01 names them with a forward reference
only): Node's libuv event-loop phases and `process.nextTick` (Chapter 4.1); heap
snapshots and production leak hunting (Chapter 4.10); `EventEmitter` (Chapter 4.6);
retry budgets, jitter policy and circuit breakers (Chapter 9.6); decorators (Chapter
5.3, NestJS; Node type stripping cannot run them); Vitest (Chapter 10.5); monorepos
(Chapter 9.10); DTO validation in NestJS (Chapter 5.4).

## 3. Term ownership

Each term is defined in exactly one chapter. Earlier mentions may name the term with a
forward reference ("see Chapter 1.6") and at most one plain-language sentence; they may
not teach it.

| Term | Owning chapter | May be mentioned earlier in (with forward reference) |
| --- | --- | --- |
| primitive value vs object (reference) value; copy by value vs copy of a reference | 1.1 | none |
| binding (`let`, `const`, `var`); hoisting; temporal dead zone | 1.1 | none |
| scope (global, module, function, block); lexical scope; scope chain | 1.1 | none |
| closure; stale closure (captured value that no longer matches current data) | 1.1 | none |
| node:test and node:assert/strict (test runner basics) | 1.1 | none (Chapter 10.2 extends) |
| first-class function; higher-order function; callback | 1.2 | 1.1 |
| `this` binding rules (default, implicit, explicit, `new`); arrow functions and lexical `this` | 1.2 | 1.1 |
| `call`, `apply`, `bind` | 1.2 | none |
| pure function; side effect (moved from 2.1.6) | 1.2 | 1.1 |
| function composition (`pipe`); currying; partial application | 1.2 | none |
| debounce; throttle | 1.2 | none (Section 2.4.6 uses debounce in a hook) |
| property descriptor; getter/setter; `Object.defineProperty` | 1.3 | 1.2 |
| prototype; prototype chain; `Object.create` | 1.3 | 1.2 |
| class; `extends`/`super`; static members; private fields (`#x`); TS `private`/`protected`/`readonly` vs `#x` | 1.3 | 1.2 |
| immutability; `Object.freeze` (shallow); shallow vs deep copy; `structuredClone` | 1.3 | 1.1 |
| Proxy; Reflect; trap | 1.3 | none |
| the seven primitive types in depth (number, bigint, string, boolean, symbol, null, undefined) | 1.4 | 1.1 (names only) |
| `typeof`; type coercion (implicit conversion: ToPrimitive, ToNumber, ToString); `Symbol.toPrimitive` | 1.4 | 1.3 |
| equality: `==`, `===`, `Object.is`, SameValueZero | 1.4 | 1.1 (`===` used) |
| IEEE 754 doubles; `Number.isSafeInteger`; BigInt | 1.4 | none |
| minor units; rounding policy (half-even and others) | 1.4 | 1.2 (integer amounts only) |
| UTF-16 code unit, code point, grapheme cluster; `Intl.Segmenter`; normalization | 1.4 | none |
| `Intl.NumberFormat`; `Intl.DateTimeFormat` | 1.4 | none |
| Temporal (Instant, PlainDate, ZonedDateTime); instant vs calendar value; time zone | 1.4 | none |
| `Map`; `Set`; ES2025 Set methods; `Object.groupBy`/`Map.groupBy` | 1.5 | 1.1-1.4 (one line each) |
| change-by-copy array methods (`toSorted`, `toReversed`, `toSpliced`, `with`); sort stability | 1.5 | 1.3 |
| iterable; iterator; iterator protocol; `Symbol.iterator` | 1.5 | 1.4 (`Symbol` itself) |
| generator; `yield`; lazy evaluation | 1.5 | none |
| iterator helpers (`Iterator.prototype.map`, `filter`, `take`, `drop`, `toArray`) | 1.5 | none |
| call stack; event loop; task (macrotask) queue; microtask queue | 1.6 | 1.2 (timers) |
| promise (pending, fulfilled, rejected; settled); thenable | 1.6 | none |
| `async`/`await`; unhandled rejection | 1.6 | none |
| `Promise.all`, `allSettled`, `race`, `any`; `Promise.withResolvers`; `Promise.try` | 1.6 | none |
| async iterable; async generator; `for await...of` | 1.6 | 1.5 |
| concurrency limit (bounded parallelism); race condition (async, out-of-order completion) | 1.6 | none (2.4.3 owns the effect-specific "race condition in effects") |
| `Error` and subclasses; `cause`; `AggregateError`; `Error.isError` | 1.7 | 1.1-1.6 (`throw` used) |
| `try`/`catch`/`finally` semantics; `unknown` in catch | 1.7 | none |
| Result type (errors as values) | 1.7 | none (1.11 makes it generic) |
| EventTarget and `addEventListener` (incl. the `signal` option) | 1.7 | none |
| `AbortController`; `AbortSignal` (`timeout`, `any`); cancellation | 1.7 | 1.6 |
| retry with exponential backoff (code level) | 1.7 | none (Chapter 9.6 extends) |
| explicit resource management: `using`, `await using`, `Symbol.dispose`, `DisposableStack` | 1.7 | none |
| module; ES module (ESM); `import`/`export`; live binding; module evaluation order | 1.8 | 1.1 (one line: each file is a module) |
| CommonJS; `require`; `require(esm)`; interop | 1.8 | none |
| module specifier; module resolution (runtime); package.json `exports` and `imports` | 1.8 | none |
| top-level await; dynamic `import()`; import attributes (`with { type: "json" }`) | 1.8 | 1.6 |
| circular dependency (modules) | 1.8 | none |
| bundler; bundle; chunk (bundle and chunk moved from 2.7.6) | 1.8 | none |
| tree shaking; `sideEffects` field; source map | 1.8 | none |
| garbage collection; reachability; mark-and-sweep; generational GC | 1.9 | 1.5 |
| memory leak (closures, timers, listeners, unbounded maps) | 1.9 | 1.1, 1.7 |
| `WeakMap`, `WeakSet`, `WeakRef`, `FinalizationRegistry` | 1.9 | 1.5 |
| JIT tiers; hidden class (shape); inline cache; deoptimization | 1.9 | 1.3 |
| microbenchmark; `performance.now`; warm-up | 1.9 | none |
| LRU cache (bounded cache) | 1.9 | none |
| static type; type annotation; type inference; widening; literal type | 1.10 | 1.1-1.9 (see section 4) |
| structural typing; excess property check | 1.10 | none |
| object type; `interface` vs `type` alias; optional and `readonly` properties; tuple | 1.10 | 1.1-1.9 (used per section 4) |
| union and intersection types | 1.10 | 1.1-1.9 (literal unions per section 4) |
| narrowing; control-flow analysis; discriminated union; exhaustiveness check (`never`) | 1.10 | 1.7 (if on `ok`, one line) |
| `any` vs `unknown`; type assertion (`as`); non-null assertion; `satisfies`; `as const` | 1.10 | 1.1-1.9 (`as const` and `unknown` per section 4) |
| branded type (nominal typing by intersection) | 1.10 | none |
| function types; overloads | 1.10 | 1.2 (function type annotations) |
| generic; type parameter; constraint (`extends`); default type argument; type-argument inference | 1.11 | 1.5, 1.6 (reading `Map<K, V>`, `Promise<T>` only) |
| `keyof`; `typeof` (type operator); indexed access type | 1.11 | none |
| mapped type; conditional type; `infer`; distributive conditional type | 1.11 | none |
| template literal type; recursive type | 1.11 | none |
| utility types (`Partial`, `Required`, `Pick`, `Omit`, `Record`, `ReturnType`, `Awaited`, `NoInfer`) | 1.11 | 1.1-1.10 (`Record` and `ReadonlyArray` read only) |
| variance (`in`/`out` annotations); `const` type parameter | 1.11 | none |
| tsconfig; strict family; `noUncheckedIndexedAccess`; `exactOptionalPropertyTypes` | 1.12 | 1.1 (one line on why examples are strict) |
| `module`/`moduleResolution` (nodenext vs bundler); `target`/`lib`; `verbatimModuleSyntax`; `isolatedModules` | 1.12 | 1.5, 1.7 (the lib changes in their labs, one line each) |
| type stripping; erasable syntax (`erasableSyntaxOnly`) | 1.12 | 1.1 (one line on how `node file.mts` runs), 1.3 (no parameter properties) |
| declaration file (`.d.ts`, `.d.mts`); ambient declaration; `declare module`; `declare global`; DefinitelyTyped (`@types/*`) | 1.12 | none |
| declaration emit; `isolatedDeclarations` | 1.12 | none |
| type guard (type predicate `value is T`); assertion function (`asserts value is T`) | 1.12 | 1.10 (named only) |
| trust boundary; runtime validation; "parse, don't validate" | 1.12 | 1.7 |
| schema (moved from 2.8.6); Zod (`z.object`, `safeParse`, `z.infer`) | 1.12 | none |

Contested ownership decisions:

- side effect, bundle, chunk, schema: moved to 1.2, 1.8, 1.8 and 1.12 as the Part 02
  review required (course/decisions.md, 2026-11-26). Each owning section moves the
  glossary row and keeps a definition compatible with the Part 02 refresher (side
  effect: a change visible outside the function: module-level variable, received
  object, DOM, logging, requests).
- type guard: Section 2.4.7 says "A type guard (Chapter 1.12)", so 1.12 owns type
  predicates and assertion functions (as the hand-written alternative to a schema);
  1.10 owns narrowing by built-in checks and names type guards with a forward
  reference.
- coercion: the glossary row "coercion" (2.8.6) is the schema sense
  (`z.coerce.number()`). 1.4 owns the JavaScript sense as a separate row, "type
  coercion"; the Part 01 review renames the 2.8.6 row "coercion (schema sense)" and
  adds a reference to 1.4. No text changes meaning.
- race condition: 1.6 owns the general async term; 2.4.3 keeps "race condition in
  effects (stale response)" as its React-specific case.

Owned outside Part 01 and only mentioned here (not re-owned): memoization and shallow
comparison (2.10.3; 1.2 may name memoization with a forward reference but does not
teach a `memoize` helper), immutable update and structural sharing (2.3.4), code
splitting (2.7.6; 1.8 may say a dynamic `import()` target becomes its own chunk and
name code splitting with a forward reference), Vite (2.1.7; 1.8 uses `vite build`
with a one-line explanation), tsx (2.1.2; 1.1 says `npm test` runs through it, one
line), Standard Schema, issue (Zod) and coercion (schema sense) (2.8.6), Immer (2.9.6;
1.3 may name it as a Proxy user), external system (2.4.2), FormData (2.8.2), React
event handler (2.3.2).

## 4. Allowed before taught

### TypeScript in chapters 1.1-1.9

Every example compiles under the strict acme-orders tsconfig, so some TypeScript is
unavoidable before 1.10. Chapter 1.1 gives a half-page "TypeScript you will see" box
listing the features below with one line each and the forward reference to Chapter 1.10.

| May use, with a one-line explanation | Reason |
| --- | --- |
| Annotations on variables, parameters and return types (`: number`, `: string`, `: void`) | Strict mode needs parameter types; the annotation reads like a comment |
| Primitive type names, `T[]` and `readonly T[]` | Same reason; arrays are everywhere from 1.1 |
| Object shapes as `type X = { ... }` or `interface X { ... }`, with `readonly` and optional `?` properties | Readers need named shapes for orders and money from the first lab; Part 02 cites 1.10 for the full treatment |
| Union types of string literals (`"draft" \| "placed"`) and `T \| undefined` / `T \| null` | Statuses and missing values appear in every lab |
| `as const` | Freezes literal types of lookup tables; one line, formal in 1.10 |
| `import type` / `export type` | Required by `verbatimModuleSyntax`; Node type stripping fails without it |
| Type arguments to built-in generics (`Map<string, number>`, `Promise<void>`, `Set<string>`, `Generator<number>`, `Record<string, number>`, `ReadonlyArray<T>` when reading a library signature) | Collections and promises need them; this is instantiating, not declaring, a generic |
| Function type annotations (`(n: number) => number`) | Higher-order functions in 1.2 need them |
| `unknown` for a value from outside (catch variable, `JSON.parse`), checked with `typeof`, `instanceof`, `Array.isArray`, `in` or `===` | These are JavaScript checks the reader already reasons about; the TypeScript view (narrowing) is 1.10 |
| `if (result.ok)` on a two-member object union (the Result type in 1.7) | One line: TypeScript knows which member you have inside the branch; formal discriminated unions are 1.10 |
| TS `private`/`protected`/`readonly` class modifiers (1.3 owns them, comparing with `#x`) | Classes are taught in 1.3; the modifiers belong next to `#x` |

| Must avoid until the owning chapter | Owner | Reason |
| --- | --- | --- |
| Declaring generic functions or types (`function f<T>`), constraints | 1.11 | Needs inference and constraints; labs in 1.1-1.9 use concrete domain types (Order, Money) and 1.11 generalizes them |
| Conditional, mapped, template literal and indexed access types; `keyof`, `typeof` in type positions | 1.11 | Type-level programming is the point of 1.11 |
| Utility types beyond reading `Record` and `ReadonlyArray` (`Partial`, `Omit`, ...) | 1.11 | They are mapped and conditional types |
| Type predicates (`x is T`), assertion functions | 1.12 | Owned with runtime validation (Part 02 cites 1.12) |
| Exhaustiveness checks with `never`, `satisfies`, `as` assertions (other than `as const`), non-null `!` | 1.10 | Each needs the narrowing and assignability model |
| Branded types, overloads, tuples beyond a fixed pair | 1.10 | Structural typing must come first |
| Declaration files, `declare`, ambient types | 1.12 | Need modules (1.8) and the compiler's view of files |
| Enums, namespaces with values, parameter properties, decorators | never in runnable code | `erasableSyntaxOnly`; Node type stripping rejects them (1.12 explains why; decorators are Chapter 5.3) |

### JavaScript within Part 01

Syntax the audience knows (`let`/`const`, arrow syntax, template literals,
destructuring, spread, optional chaining, `??`) may be used from 1.1; its semantics are
taught where they matter (spread as a shallow copy in 1.1 and 1.3, arrow `this` in 1.2).

| Concept | May be used before its owner | Must be avoided before its owner |
| --- | --- | --- |
| `throw new RangeError(...)`, `assert.throws` | from 1.1, one line ("stops the function; Chapter 1.7") | custom error classes, `cause`, `finally` subtleties before 1.7 |
| `Map`, `Set` | 1.1-1.4, one line each ("a key-value collection; Chapter 1.5") | Set methods, `groupBy`, iteration order details before 1.5 |
| `setTimeout` | 1.2 (debounce), one line ("runs a function later; Chapter 1.6") | promises, `async`/`await` before 1.6 |
| `import`/`export` | from 1.1, one line ("each file is a module; Chapter 1.8") | dynamic `import()`, top-level await, CommonJS before 1.8 |
| classes | none | before 1.3 (use object literals and factory functions) |
| `Object.is` | none | before 1.4 (use `===`) |
| generators, iterator helpers | `for...of` over arrays and maps from 1.1 | generator functions and iterator helpers before 1.5 |
| `AbortController` | 1.6 may name cancellation with a forward reference | any signal code before 1.7 |
| `WeakMap`, `WeakRef` | 1.5 may name them, one line | any use before 1.9 |
| Temporal, BigInt, `Intl` | none | before 1.4 (1.1-1.3 use integer minor units without formatting) |
| Zod | none | before 1.12 |

## 5. Example conventions

- Examples are `examples/1.X/*.mts`, run from the repository root with
  `node examples/1.1/closures.mts` (Node type stripping; no tsx), type-checked by
  `examples/tsconfig.json` through `npm run typecheck:examples`. Compile-error examples
  live in `examples/1.X/broken/` (excluded from that config) and their errors are
  produced as in the 2026-11-18 "Reproducible error output" decision.
- Examples never import acme-orders code (2026-11-19 rule).
- Tests stay on node:test. Lab tests are `src/**/*.test.mts` and run through
  `npm test` (tsx, as set up in 2.1.7); examples' tests run with `node --test`.
- Behavior that depends on V8 internals (GC timing, JIT tiers, hidden classes) is shown
  only through observable, repeatable output (`--expose-gc`, `process.memoryUsage()`;
  no V8 natives syntax such as `%OptimizeFunctionOnNextCall`); where output varies between runs, the text says so and shows one real
  run. No invented numbers.

## 6. Lab arc (acme-orders/src/)

Part 01 builds the framework-free domain core of Acme Orders in acme-orders/src/: plain
`.mts` modules that later Parts' servers (Part 04 on) import. Nothing under
acme-orders/web/ is created or changed. Every chapter ends with `npm test` and
`npm run typecheck` passing in acme-orders/ (`tsc` checks `src/**/*.mts`; `tsc -p web`
is unaffected because web/tsconfig.json sets its own `lib`; probe on 2026-12-01 with
the 1.5 and 1.7 lib changes applied: both typecheck commands and typecheck:examples
pass).

| Chapter | Lab adds | Creates / changes | Needs from earlier |
| --- | --- | --- | --- |
| 1.1 | Per-tenant order numbers from a closure-held counter (no module-level mutable state) | creates src/orders/order-number.mts + test | health.mts only |
| 1.2 | Pricing rules as pure, composable functions; clock and logger injected at the edge | creates src/lib/pipe.mts, src/orders/pricing.mts + tests (integer minor units, fixed-amount rules only) | 1.1 |
| 1.3 | `Order` class with private fields and invariants; a deep read-only Proxy view for tenant plugins | creates src/orders/order.mts, src/lib/read-only-view.mts + tests | 1.1, 1.2 |
| 1.4 | Shared money module (parse decimal strings without floats, BigInt, half-even rounding, largest-remainder allocation, `Intl` formatting compatible with web/src/domain/money.ts) and business dates (Temporal, order cut-off in the tenant's time zone) | creates src/domain/money.mts, src/domain/business-date.mts + tests; changes pricing.mts and order.mts to use Money (percentage discounts now possible) | 1.2, 1.3 |
| 1.5 | In-memory order index (`Map` by id, `Map` of `Set`s by status, `groupBy` tenant) and lazy pagination with a generator and iterator helpers | creates src/orders/order-index.mts, src/lib/paginate.mts + tests; changes tsconfig.json `lib` from es2024 to es2025 | 1.3, 1.4 |
| 1.6 | Batch order import from a simulated supplier feed: async generator over pages, bounded concurrency, ordered results | creates src/lib/concurrency.mts, src/orders/import-orders.mts, src/orders/supplier-feed.mts (simulated latency) + tests | 1.5 |
| 1.7 | Error hierarchy with codes and `cause`; cancellable retry with backoff; per-key async lock released with `await using`; import made cancellable with partial-failure report | creates src/lib/errors.mts, src/lib/retry.mts, src/lib/lock.mts + tests; changes import-orders.mts; changes tsconfig.json `lib` (adds esnext.disposable; esnext.error if `Error.isError` is used) | 1.6 |
| 1.8 | Public API of the core and its bundle: entry module, package.json `exports` (self-reference) and `imports` (`#lib/*`), a `build:core` script with `vite build` producing one bundle plus a lazily imported CSV-export chunk, a CommonJS consumer check (`require(esm)`) | creates src/index.mts, src/orders/export-csv.mts, the core build config + tests; changes package.json (exports, imports, script), .gitignore (build output) | 1.1-1.7 |
| 1.9 | Bounded LRU cache for per-tenant price lists; `WeakMap` cache of computed totals keyed by `Order`; a repeatable benchmark script | creates src/lib/lru-cache.mts, src/orders/total-cache.mts + tests, src/perf/bench-pricing.mts; changes package.json (`bench` script) | 1.3, 1.4, 1.5 |
| 1.10 | Branded ids (`TenantId`, `OrderId`, `Sku`) and the order lifecycle as a discriminated union with an exhaustive transition function | creates src/domain/ids.mts, src/orders/order-state.mts + tests (with `@ts-expect-error` type tests checked by `npm run typecheck`); changes order.mts, order-index.mts, order-number.mts | 1.3, 1.5, 1.7 |
| 1.11 | Generic `Result<T, E>`; typed domain-event bus over an event map (mapped and template literal types); generic versions of paginate, concurrency and lru-cache | creates src/lib/result.mts, src/lib/event-bus.mts, src/orders/order-events.mts + tests; changes paginate.mts, concurrency.mts, lru-cache.mts, errors.mts | 1.5-1.10 |
| 1.12 | Validated order input at the trust boundary (Zod schema, `z.infer`, issues mapped to `ValidationError`, used by the import); a hand-written declaration file for an untyped legacy tax module; declaration emit for the public API; stricter compiler options that keep web/ passing | creates src/orders/order-input.mts, the legacy module and its `.d.mts`, tsconfig.build.json + tests; changes import-orders.mts, tsconfig.json, package.json (`build:types`) | 1.7, 1.8, 1.10, 1.11 |

Constraints:

- tsconfig.json changes (1.5, 1.7, 1.12) also apply to web/tsconfig.json and
  examples/tsconfig.json, which extend it. Each change is probed with `npm run
  typecheck`, `npm test` in acme-orders/ and `npm run typecheck:examples` at the root
  before the lab text is written; an option that would need a change under web/ is
  taught in examples only.
- The 1.8 build config must itself be type-checked by `npm run typecheck` (location
  chosen and probed in the 1.8 chapter plan); build output is gitignored and never
  imported by tests.
- src/domain/money.mts keeps the semantics of web/src/domain/money.ts (integer minor
  units, half-even `roundHalfEven`, `taxOf` in basis points, `formatMoney`), so the
  Part 01 review's refactor note can point web/ at it.

## 7. Word budget (prose words)

Planning rules applied (course/decisions.md, 2026-11-19): chapters target about 6,600
prose words, leaving review headroom under the 7,000 cap; section budgets are ceilings;
interview sections have 10 questions with 80-100-word answers (about 1,000 words).
Default section mapping (2026-11-17): X.Y.1 why this matters with objectives and
prerequisites, one section per core concept, then lab, clinic, exercises, interview,
quiz, summary, Answer Key.

| Chapter | Budget | Note |
| --- | --- | --- |
| 1.1 | 6,600 | includes the "TypeScript you will see" box |
| 1.2 | 6,600 | |
| 1.3 | 6,600 | |
| 1.4 | 6,600 | five topics; core sections must stay tight (dates and strings share one each) |
| 1.5 | 6,300 | |
| 1.6 | 6,600 | |
| 1.7 | 6,600 | |
| 1.8 | 6,600 | |
| 1.9 | 6,300 | |
| 1.10 | 6,600 | |
| 1.11 | 6,600 | |
| 1.12 | 6,600 | |
| Total | 78,600 | |

Each chapter must land within 5,500-7,000 and within 10% of its budget.

## 8. Versions

Rows Part 01 relies on, from course/versions.md: Node.js 26.14.0 (pin moved 2026-12-01), TypeScript 6.0.3,
@types/node 26.6.6 (verified 2026-11-17), tsx 4.23.15 (2026-11-18, npm test only),
Vite 8.3.8 (re-checked 2026-11-25; 1.8 bundling), Zod 4.6.7 (2026-11-24; 1.12). Every
row is under 30 days old on 2026-12-01, so step a.2 required no re-verification and no
row was changed.

Checked anyway on 2026-12-01 (recorded in course/versions.md, pins unchanged):

- Node.js 26.14.0 was released on 2026-11-30 (LTS "Lithium", same V8 14.6.202.34 as
  26.13.1; https://nodejs.org/dist/index.json). The cloud session runs 26.14.0, so
  pasted output would come from a newer patch than the pin. Decided 2026-12-01 (author
  delegated decisions): the pin moves to 26.14.0 and Part 01 version boxes say 26.14.0.
  Part 02 boxes keep 26.13.1, the version their output was produced with.
- TypeScript: npm `latest` is 7.0.2 and 7.1.0 is still beta; 6.0.3 is the newest 6.0
  release (npm registry). Pin stands.
- @types/node: latest 26.x is 26.6.11 (2026-11-26); pin 26.6.6 kept (no Part 01 need
  found for the newer typings).
- Runtime probes on Node 26.14.0: `Iterator.prototype.map`, `Symbol.dispose`, `using`
  declarations, `Promise.try`, `RegExp.escape`, `Map.groupBy`, `Array.fromAsync`,
  `Float16Array`, `Error.isError`, `Uint8Array.fromBase64` and `Temporal` exist;
  `Math.sumPrecise` does not. TypeScript 6.0.3 ships `lib` es2025 (collection,
  iterator, promise, regexp, float16, intl) and esnext.disposable/esnext.error.

To verify at chapter time (not confirmed today):

- ECMAScript edition of each newer feature (iterator helpers, Set methods, `Promise.try`
  in ES2025; explicit resource management and `Error.isError` in ES2026?) against
  tc39.es and the TC39 finished-proposals list, before 1.5 and 1.7.
- Node 26 status of `require(esm)` and type stripping (stability index) on
  nodejs.org/api, before 1.8 and 1.12.
- V8's current JIT tier names and pipeline on v8.dev, before 1.9.
- Vite 8 library-mode configuration (Rolldown-based) on vite.dev, before 1.8.
- TypeScript 6.0 deprecations and new defaults (release notes), before 1.12.
