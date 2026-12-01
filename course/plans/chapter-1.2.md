# Chapter 1.2 Plan — Functions, "this" & Functional Techniques

Status: approved (automatic, 2026-12-01)

Written 2026-12-01. Binding for sections 1.2.1-1.2.14. Follows course/plans/part-01.md
(approved, binding: term ownership section 3, allowed-before-taught section 4, example
conventions section 5, lab arc section 6 row 1.2, word budget section 7, versions
section 8) and course/decisions.md (default anatomy mapping, 2026-11-17; "Reproducible
error output", 2026-11-18; "Examples must not import acme-orders code" and "Planning
rules from the Chapter 2.2 review", 2026-11-19; "Section budgets are ceilings from
Chapter 2.4", 2026-11-19; Part 01 plan approved, 2026-12-01; Chapter 1.1 review
decisions, 2026-12-01). Shape follows course/plans/chapter-1.1.md. No deviation from
the Part plan (one clarification on the lab's `pipe` typing, section 3).

## 1. Sections

Files live in book/01-javascript-typescript/. Examples live in examples/1.2/, are `.mts`
files run from the repository root with `node examples/1.2/<file>.mts` (Node.js type
stripping; no tsx), and are type-checked by examples/tsconfig.json through
`npm run typecheck:examples` (the `examples/!(2.*)/**/*.mts` pattern already covers
examples/1.2/). Example tests are `examples/1.2/*.test.mts` and run with
`node --test <file>`. Files under examples/ never import from acme-orders/ and never
import from another chapter's folder (copy a helper instead).

### Toolchain rules (binding)

- Compile errors are produced from examples/1.2/broken/ (excluded from
  typecheck:examples by `*/broken/**`). Its tsconfig.json is a copy of
  examples/1.1/broken/tsconfig.json with the comment naming Chapter 1.2; captured as
  `npx tsc -p examples/1.2/broken | grep '<file-stem>' | fold -s -w 90`, trailing
  spaces removed. At the first such command in the chapter (1.2.2), the text says in
  one sentence what broken/ is, that `grep` keeps one file's errors and that `fold`
  only wraps lines, citing Section 1.1.3 (lesson of review 1.1, item 1).
- Runtime errors are real. Prefer catching and printing `String(error)` (stable). An
  uncaught error prints a trace with absolute `file:///` paths, `node:internal` frames
  and, under type stripping, the source line with its type annotations replaced by
  spaces (probe, section 6); if an uncaught trace is shown, trim it to the error line
  and say so.
- node:test output: durations vary (say so); failure output trimmed to the assertion
  message and `actual`/`expected` lines (say so).
- Timer output: examples that use real `setTimeout` print only the order of events,
  never timestamps, and space calls far from the wait boundaries (at least 30 ms
  margin) so the order is the same on every run; each such output is run three times
  and pasted only if identical. Tests of timing use node:test mock timers (section 5),
  never real waits.
- Output pasted only if identical across two runs (apart from the durations above).
- TypeScript subset: only part-01.md section 4. In this chapter: annotations, primitive
  type names, `T[]`/`readonly T[]`, `interface`/`type` shapes with `readonly` and `?`,
  string-literal unions, `T | undefined`, `as const`, `import type`, function type
  annotations (`(n: number) => number`, `() => void`) including rest parameters
  (`...steps: readonly AmountStep[]`) and the `this` parameter (`this: Product`; one
  line at first use in 1.2.3: "a fake first parameter that only declares the type of
  `this`; Node.js removes it with the other annotations; Chapter 1.10"), reading
  `NodeJS.Timeout` (one line in 1.2.7: "the type of the handle Node's `setTimeout`
  returns"), type arguments such as `Set<() => void>`. No generic declarations (so no
  generic `pipe`/`compose`/`curry`), no `as` except `as const`, no `!`, no
  `satisfies`, no overloads, no `ReturnType`/`Parameters`, no classes, no `Object.is`,
  no promises, no `async`/`await`, no `Reflect`, no getters/setters, no
  `Object.defineProperty`, no `Object.freeze`, no `Date` objects (only `Date.now()`
  numbers), no Temporal, BigInt or `Intl`.
- Errors: `throw new RangeError(...)`, `TypeError` named in output, `try`/`catch`
  printing `String(error)`: one line each at first use ("stops the function; Chapter
  1.7"), as in Chapter 1.1.

Mapping: the default from course/decisions.md (2026-11-17): 1.2.1 combines anatomy
items 1 and 2; six core sections; then one section each for anatomy items 4-10 (14
sections, as in Chapter 1.1). Placement: functions as values first (everything else
passes or returns functions), then `this` rules with `call`/`apply`/`bind` (the
explicit rule is these three methods, so they share a section; one glossary row each
for the rules and for the methods), then arrow functions (lexical `this` only makes
sense against the four rules), then pure functions and side effects (the lab's design
principle), then composition, currying and partial application (they build pure
functions into pipelines; partial application reuses `bind` from 1.2.3 and closures
from 1.1.5), then debounce and throttle last (higher-order functions with closure-held
state and timers; the only core section that needs `setTimeout`).

| No. | Title | File | Anatomy item | Words (ceiling) |
| --- | --- | --- | --- | --- |
| 1.2.1 | Why this matters, objectives and prerequisites | 1.2.01-why-this-matters.md | 1, 2 | 450 |
| 1.2.2 | Functions as values: first-class functions, higher-order functions and callbacks | 1.2.02-functions-as-values.md | 3 (core) | 550 |
| 1.2.3 | How "this" is decided: the binding rules, call, apply and bind | 1.2.03-this-binding-rules.md | 3 (core) | 600 |
| 1.2.4 | Arrow functions and lexical "this" | 1.2.04-arrow-functions-lexical-this.md | 3 (core) | 450 |
| 1.2.5 | Pure functions and side effects | 1.2.05-pure-functions-side-effects.md | 3 (core) | 500 |
| 1.2.6 | Composition, currying and partial application | 1.2.06-composition-currying.md | 3 (core) | 500 |
| 1.2.7 | Debounce and throttle | 1.2.07-debounce-throttle.md | 3 (core) | 450 |
| 1.2.8 | Guided lab: pure pricing rules | 1.2.08-lab-pricing-rules.md | 4 | 500 |
| 1.2.9 | Common mistakes and debugging clinic | 1.2.09-debugging-clinic.md | 5 | 350 |
| 1.2.10 | Exercises | 1.2.10-exercises.md | 6 | 220 |
| 1.2.11 | Interview questions | 1.2.11-interview.md | 7 | 1,000 |
| 1.2.12 | Self-check quiz | 1.2.12-quiz.md | 8 | 150 |
| 1.2.13 | Summary, cheat sheet and further reading | 1.2.13-summary.md | 9 | 200 |
| 1.2.14 | Answer Key | 1.2.14-answer-key.md | 10 | 700 |
| | Total | | | 6,620 |

Budgets are ceilings (course/decisions.md 2026-11-19): aim for 90-100% of each; do not
use a +10% allowance. The Answer Key is a floor of 700 and a ceiling of 770. 1.2.10
starts at 220 (Chapter 1.1's ceiling after its review added starter files).

Rules learned from the Part 02 reviews and the Chapter 1.1 review, binding here:

- Every core section (1.2.2-1.2.7) gives steps 7, 8 and 9 of the style guide their own
  `###` subsections. Step 7 has broken code with real output, symptom, diagnosis and
  fix. A step that does not apply is stated in one sentence. Write them fully the first
  time.
- At most 25% of a section's lines are bullets or tables. Defined terms are bold at
  their definition. One comparison table is allowed in 1.2.4 (regular function vs
  arrow function: `this`, `arguments`, `new`, use as a method, use as a callback) and
  one in 1.2.7 (debounce vs throttle: when it runs, what it drops, typical use).
- Every syntax form and built-in API gets an inline explanation (a clause or a code
  comment) at its first use in the chapter, unless Chapter 1.1 already explained it
  (then cross-reference the section). The list, with where each first appears, is in
  "Inline explanations" below; the writer of each section checks it before writing.
- Terms owned by later chapters are not used without an inline explanation and a
  forward reference (review 1.1, items 6 and 9): "prototype" (1.3: needed only if the
  text names `Function.prototype.call`; prefer "the `call` method every function
  has"), "getter" (1.3: say "a function that returns the current value"), "class"
  and "constructor" (1.3), "minor units" (1.4: "integer minor units, the smallest unit
  of a currency such as cents (Section 1.1.6; Chapter 1.4)"), "event loop" and "task
  queue" (1.6), "memoization" (Section 2.10.3, earlier Part: may be named with a
  cross-reference, never taught; no `memoize` helper), "dependency injection" (Chapter
  5.3: the text says "pass dependencies in as parameters" and may add "often called
  dependency injection (Chapter 5.3)" once), "test double"/"mock" (Chapter 10.2),
  "immutability" and `Object.freeze` (1.3), `Map`/`Set` and array-method families
  (1.5), "rounding policy" (1.4; this chapter uses fixed amounts only).
- Exercises that ask the reader to fix or extend existing code name a starter file
  under examples/1.2/exercises/ (review 1.1, item 10); see 1.2.10.
- Behavior claims are backed by runs whose output shows them, or by the ECMAScript
  specification (tc39.es/ecma262) or MDN in the writer's own words when they cannot be
  shown (say so). Sloppy-mode `this` substitution (`undefined` becomes `globalThis`)
  cannot run in an `.mts` module (always strict, Section 1.1.4): state it from MDN's
  `this` page ("this substitution") and say it is not shown.
- Part 02 consistency: Section 2.1.6 defines side effect as "any change a function
  makes that is visible outside it: writing a module-level variable, changing an object
  it received, touching the DOM, logging, sending a request". 1.2.5's definition must
  keep that meaning (it may add reading hidden inputs such as the clock under "pure
  function"). Section 2.4.6 builds `useDebouncedValue` on `setTimeout`; Section 2.7.5
  says `useDeferredValue` is "not a debounce"; 1.2.7 cross-references both in one
  sentence each (no React code). Section 2.5.6's higher-order component is named in
  1.2.2 as a React relative of higher-order functions (one clause).

### Inline explanations (first use in the chapter)

| Item | First use | Explanation (gist) |
| --- | --- | --- |
| function declaration vs function expression vs arrow | 1.2.2 | three ways to make a function; declarations are hoisted (Section 1.1.3) |
| default parameter (`= 1001`), rest parameter (`...steps`) | 1.2.2 | default used when the argument is `undefined`; rest collects the remaining arguments into an array |
| `map`, `filter`, `reduce` (accumulator, initial value), `forEach` | 1.2.2 | the callback each receives and what each returns; families and copying variants: Chapter 1.5 (`map` was glossed in Section 1.1.3) |
| `void` return type of a callback | 1.2.2 | "returns nothing useful" |
| `fn.name`, `fn.length` (only if shown) | 1.2.2 | properties every function has |
| `this` parameter (`this: Product`) | 1.2.3 | see toolchain rules |
| `TypeError` | 1.2.3 | the error type for using a value the wrong way; Chapter 1.7 |
| `Math.max` | 1.2.3 | returns the largest of its arguments (for the `apply` example) |
| `Function.prototype` (only if named) | 1.2.3 | the shared object every function gets `call`, `apply`, `bind` from; prototypes: Chapter 1.3 |
| `arguments` object | 1.2.4 | array-like list of a regular function's arguments; arrows have none; use rest parameters |
| `new` on a plain function | 1.2.3 | creates a fresh object as `this`; classes replace this pattern (Chapter 1.3) |
| `Array.prototype.sort` mutates | 1.2.5 | sorts in place; `toSorted` copies (Chapter 1.5) |
| `Date.now()` | 1.2.5 | milliseconds since 1970-01-01 UTC as a number; dates: Chapter 1.4 |
| `Math.random()` (only if used) | 1.2.5 | a different number on every call |
| `Number.isInteger` | 1.2.8 | cross-reference Section 1.1.7/1.1.8 |
| `parseInt(text, radix)` | 1.2.9 | parses text as an integer in base `radix` |
| `Set` | 1.2.9 | a collection of unique values with `add`/`delete`/`size`; Chapter 1.5 |
| `setTimeout`, `clearTimeout`, `NodeJS.Timeout` | 1.2.7 | runs a function later and returns a handle; `clearTimeout(handle)` cancels it; when "later" happens is Chapter 1.6 |
| `mock.timers` from node:test (`enable`, `tick`, `reset`) | 1.2.7 | replaces the real timers (and `Date`) with a fake clock the test advances by hand; test doubles in general: Chapter 10.2 |
| `-Infinity` (only if throttle uses it) | 1.2.7 | a number smaller than every other number |

### 1.2.1 Why this matters, objectives and prerequisites

- File holds `# Chapter 1.2 — Functions, "this" & Functional Techniques`, the
  `::: version` box (section 5), then
  `## 1.2.1 Why this matters, objectives and prerequisites`.
- Scenario (realistic, no real company named; no code): a week of Acme Orders checkout
  incidents after the order numbers of Chapter 1.1 shipped. (a) The "Recalculate"
  button passed `pricer.price` to a list of callbacks; on that path only, checkout
  threw "Cannot read properties of undefined", because the method lost its object.
  (b) A promotion test passed on Friday and failed on Monday: the pricing function read
  the clock itself, and it also sorted the caller's cart lines in place, so the cart
  page changed order after every price check. (c) The product search box sent one
  request per keystroke and the supplier's search API started refusing requests.
  (d) Pricing rules lived in one long `if` chain; adding a rule in the wrong place
  charged shipping on orders that should ship free. Motivates first-class functions
  and callbacks (1.2.2), `this` (1.2.3, 1.2.4), purity (1.2.5), composition (1.2.6),
  debounce/throttle (1.2.7), and the lab (1.2.8).
- Objectives (7, one line each, bare section numbers): pass, store and return
  functions and write higher-order functions (1.2.2); predict `this` for any call and
  set it with `call`, `apply` and `bind` (1.2.3); choose between arrow and regular
  functions (1.2.4); separate pure logic from side effects and inject the clock and
  logger (1.2.5); build pipelines with `pipe`, currying and partial application
  (1.2.6); implement and test debounce and throttle (1.2.7); build composable pricing
  rules in Acme Orders (1.2.8).
- Prerequisites: Chapter 1.1 (bindings, scope, closures, node:test; cross-reference
  Sections 1.1.3, 1.1.5, 1.1.7), the "TypeScript you will see" box of Section 1.1.1
  (one sentence; plus: this chapter adds function type annotations with the `this`
  parameter, introduced where used), Node.js 26 and the repository set up (GUIDE.md).
- Terms defined: none. Examples: none.

### 1.2.2 Functions as values: first-class functions, higher-order functions and callbacks

- Motivation: the scenario's `if` chain and copy-pasted loops: when behavior can only
  be written, not passed around, every variation becomes another branch.
- Intuition: a function is a recipe card you can hand to someone else; a higher-order
  function is a cook who takes recipe cards (or writes new ones) instead of fixed
  instructions; a callback is the card you hand over, to be used when the cook decides.
- Definitions and internals:
  - Three ways to create a function (declaration, expression, arrow; one paragraph;
    declarations hoisted, Section 1.1.3; arrows differ in `this`, Section 1.2.4).
    Default and rest parameters (glossed).
  - **first-class function** (defined here): functions are values: stored in bindings,
    arrays and object properties, passed as arguments, returned from functions, and
    compared by identity like any object (Section 1.1.2).
  - **higher-order function** (defined here): a function that takes a function as an
    argument or returns one (or both). Returning one makes a closure (Section 1.1.5).
    Built-in examples: `map`, `filter`, `reduce`, `forEach` (each glossed with its
    callback contract). One clause naming React's higher-order component as a relative
    (Section 2.5.6).
  - **callback** (defined here): a function passed to another function to be called by
    it; synchronous (called before the receiver returns: `map`) or asynchronous
    (called later: `setTimeout`, Section 1.2.7; when "later" happens is Chapter 1.6).
    The receiver decides the arguments the callback gets (sets up the 1.2.9 `parseInt`
    clinic item).
- Smallest example: examples/1.2/first-class.mts: a function stored in a `const`, in an
  array of steps, in an object property, passed to `applyTwice`, returned from
  `makeAdder`; prints each result.
- Realistic: examples/1.2/order-filters.mts: Acme Orders lines (integer minor units,
  glossed as in the rules above) filtered with predicate callbacks
  (`isBackordered`, `costsAtLeast(5000)` returned by a higher-order function), totals
  with `reduce`; replaces a hand-written loop with branches.
- What-ifs: `reduce` without its initial value on an empty array (TypeError caught:
  writer probes the exact message and words it; then the fix of passing `0`); passing
  a named function vs an inline arrow (same behavior; the name appears in stack traces,
  one sentence).
- Mistakes (step 7): calling instead of passing: `onPriced(logTotal(1))`; tsc catches
  it (examples/1.2/broken/call-not-pass.mts: `TS2345: Argument of type 'void' is not
  assignable to parameter of type '(totalMinor: number) => void'.`, probe); running the
  same file with Node prints `total 1`, then `TypeError: callback is not a function`
  (probe, shown via the file in broken/ run with `node`, trace trimmed); diagnosis:
  "is there a `()` after the name I meant to hand over?"; fix: pass `logTotal`, or
  wrap: `(t) => logTotal(t)`. First broken/ use in the chapter: explain broken/, grep
  and fold (toolchain rules).
- Trade-offs: higher-order functions vs loops (opinion with reason: callbacks name the
  intent and compose; a plain `for` loop is clearer when there is early exit or
  several accumulators); inline arrows vs named functions (names for reuse and stack
  traces).
- Performance/security/testing: creating a function per call is an allocation (no
  numbers; Chapter 1.9); callbacks run with the caller's privileges, so a callback from
  a plugin or tenant configuration is code you trust (security, one sentence); testing:
  a higher-order function is tested by passing a recording callback (an array the
  callback pushes into).
- Terms defined: first-class function; higher-order function; callback.
- Examples: first-class.mts, order-filters.mts, broken/call-not-pass.mts,
  broken/tsconfig.json.

### 1.2.3 How "this" is decided: the binding rules, call, apply and bind

- Motivation: the scenario's lost `this`: the same method works as `pricer.price()`
  and throws when passed as a callback.
- Intuition: `this` is an extra, hidden argument filled in at the call site, not where
  the function is written: "look left of the dot at the moment of the call." Contrast
  in one sentence with lexical scope (Section 1.1.4: decided where code is written).
- Definitions and internals:
  - **`this` binding rules** (defined here; one glossary row covering default,
    implicit, explicit and `new`): for a regular (non-arrow) function, `this` is set
    per call: (1) `new f()` binds a fresh object; (2) explicit: `f.call(x)`,
    `f.apply(x)`, or a function made by `bind` uses `x`; (3) implicit: `obj.f()` uses
    `obj`; (4) default: a plain call `f()` gets `undefined` in strict code (modules are
    strict, Section 1.1.4; sloppy scripts substitute `globalThis`, stated from MDN, not
    shown). Precedence in that order (`new` beats `bind`, writer probes and shows one
    line or drops the claim). Spec: OrdinaryCallBindThis (anchor
    `sec-ordinarycallbindthis` verified 2026-12-01), named once in plain words. Top-level
    `this` in a module is `undefined` (probe: `module this: undefined`).
  - **`call`, `apply`, `bind`** (defined here; one row): `f.call(thisArg, ...args)`
    calls now; `f.apply(thisArg, argsArray)` calls now with an array (`Math.max.apply`
    vs spread: `9 9`, probe); `f.bind(thisArg, ...args)` returns a new bound function
    that always uses `thisArg` and the pre-filled arguments (name `bound total`,
    probe). A bound function cannot be re-bound and ignores `call`'s `thisArg` (probe:
    `rebind: 20 20`): the "what if" here, the trap in the clinic.
  - `new` on a plain function: shown only from examples/1.2/broken/new-function.mts:
    Node runs it and prints `Line { sku: 'MUG' }` (probe), while tsc rejects it
    (`TS7009: 'new' expression, whose target lacks a construct signature, implicitly
    has an 'any' type.`, probe), because TypeScript expects constructors to be classes
    (Chapter 1.3). No other `new`-on-function code in the chapter.
  - TypeScript's `this` parameter (glossed): declaring `describe(this: Product)` turns
    the detached call into a compile error (`TS2684: The 'this' context of type 'void'
    is not assignable to method's 'this' of type 'Product'.`, probe), but not when the
    method is passed to `map` (probe: no error, runtime TypeError). `noImplicitThis`
    (part of `strict`, Chapter 1.12) rejects `this` in a plain function without the
    annotation (`TS2683`, probe), named in one sentence.
- Figure 1.2.1 (diagram): one function object, four call sites (`new f()`,
  `f.call(x)`, `obj.f()`, `f()`), each arrow labeled with the `this` it receives;
  precedence top to bottom.
- Smallest example: examples/1.2/this-rules.mts: `mug.describe()` prints
  `I am Mug`; the detached call caught prints
  `TypeError: Cannot read properties of undefined (reading 'name')`;
  `describe.call(tea)` prints `I am Tea`; `call`/`apply` with arguments (`6`, `9`);
  module-level `this` prints `undefined` (all probed).
- Realistic: examples/1.2/pricer-callback.mts: an Acme Orders `pricer` object literal
  with a `rateBps` property and a `price(this: Pricer, totalMinor)` method handed to a
  `recalculateAll(callback)` helper: fails as `recalculateAll(pricer.price)`; works
  with `pricer.price.bind(pricer)` and with `(t) => pricer.price(t)` (the arrow form
  previews 1.2.4). Probe: the failing call prints `TypeError: Cannot read properties
  of undefined (reading 'rateBps')`, both fixes `[ 1200, 2400 ]`, and tsc accepts the
  failing call even with the `this` parameter (passing as a callback is not checked).
  this-rules.mts uses object-literal methods without a `this` parameter, so its
  detached call compiles (probe) and only fails at run time.
- What-ifs: `bind` with pre-filled arguments (`partial(5)` prints `105`, `length` 1,
  probe; named as partial application, defined in 1.2.6); re-binding a bound function
  (`20 20`); `map(fn, thisArg)` second argument (probe: `[ 'Mug' ]`).
- Mistakes: method extraction (`const count = cart.count; count()`): symptom
  `TypeError: Cannot read properties of undefined (reading 'lines')` (probe);
  diagnosis: find the call site, ask "what is left of the dot?", print `this` at the
  top of the method; fix: call through the object, `bind`, or an arrow wrapper; then
  prevent with a `this` parameter (TS2684).
- Trade-offs: `bind` (one stable function, usable as a key to remove later) vs arrow
  wrapper (shorter, new function each time it is created) vs avoiding `this`
  altogether in plain objects by closing over state (Section 1.1.5) (opinion with
  reason: in this Part's factory-function style, prefer closures over `this`; classes
  in Chapter 1.3 bring `this` back).
- Performance/security/testing: `bind` allocates a new function per call (no numbers);
  security: none specific (one sentence); testing: test the call path that detaches the
  method (the scenario's bug lived on one path only).
- Terms defined: `this` binding rules (default, implicit, explicit, `new`); `call`,
  `apply`, `bind`.
- Examples: this-rules.mts, pricer-callback.mts, broken/new-function.mts,
  broken/detached-this.mts (TS2684), broken/implicit-this.mts (TS2683).

### 1.2.4 Arrow functions and lexical "this"

- Motivation: a nested callback inside a method (`lines.forEach(function (line) {
  this.total += ... })`) lost `this` again; arrows exist to make that case work.
- Intuition: an arrow function has no `this` of its own; it looks `this` up like any
  other name, in the scope where it was written (Section 1.1.4), so it borrows the
  enclosing function's `this`.
- Definitions and internals:
  - **arrow function and lexical `this`** (defined here; one row): an arrow function
    takes `this` (and `arguments`, glossed, and `new.target`, named only if verified)
    from its enclosing scope; `call`/`apply`/`bind` cannot change it (their first
    argument is ignored, writer probes); arrows cannot be called with `new` (runtime
    `TypeError: ... is not a constructor`; writer probes the exact message with a
    broken/ file, tsc also rejects it, writer captures the code). Spec: arrow function
    definitions have lexical `this` (anchor `sec-arrow-function-definitions`).
  - The comparison table (regular vs arrow), the one allowed table in this section.
  - Arrows are right for callbacks inside methods and for short pure functions; wrong
    for object methods that need the object.
- Smallest example: examples/1.2/arrow-this.mts: `counter.start()` with an inner arrow
  `tick` incrementing `this.count` twice prints `2` (probe); the same with an inner
  regular function (caught TypeError, writer probes the message).
- Realistic: examples/1.2/cart-totals.mts: a cart object whose `addAll(lines)` method
  uses `lines.forEach((line) => this.add(line))`; prints the total in minor units.
- What-ifs: `arrow.call(other)` ignores `other` (prints the original); the inner
  regular function fixed with `const self = this` (named as the pre-2015 pattern, one
  sentence) or `forEach(fn, this)`.
- Mistakes: an arrow used as an object method: `label: () => \`cart ${this.name}\``.
  tsc reports `TS2532: Object is possibly 'undefined'.` because module-level `this` is
  `undefined` (probe, examples/1.2/broken/arrow-method.mts); Node prints
  `TypeError: Cannot read properties of undefined (reading 'name')` (probe);
  diagnosis: arrows take `this` from where they are written (here the module); fix:
  method shorthand `label() { ... }`.
- Trade-offs: arrows by default for callbacks; method shorthand for methods; neither
  matters in closure-based factories that never use `this` (opinion with reason).
- Performance/security/testing: no meaningful runtime difference (one sentence, no
  numbers); security: none specific; testing: a test that calls the method through a
  detached reference catches the wrong choice in either direction.
- Terms defined: arrow functions and lexical `this`.
- Examples: arrow-this.mts, cart-totals.mts, broken/arrow-method.mts,
  broken/arrow-new.mts.

### 1.2.5 Pure functions and side effects

- Motivation: the scenario's Friday/Monday test and the re-sorted cart: a function that
  reads the clock and changes its input cannot be trusted or tested by its signature.
- Intuition: a pure function is a calculator: same keys in, same number out, and
  nothing else in the room changes. A side effect is anything the calculator does to
  the room (prints, writes, phones someone); a hidden input is anything it reads from
  the room (the clock on the wall).
- Definitions and internals:
  - **pure function** (defined here): its result depends only on its arguments (no
    hidden inputs: clock, random numbers, module-level `let`, environment), and it has
    no side effects; so calling it again with equal arguments gives an equal result
    and can be replaced by that result (the property often called referential
    transparency: glossed, no row).
  - **side effect** (defined here; the glossary row moves from 2.1.6 to 1.2.5 with a
    compatible definition, part-01.md section 3): a change a function makes that is
    visible outside it: writing a module-level variable, mutating an object it
    received, the DOM, logging, sending a request, writing a file. Local mutation of
    objects the function created itself is not a side effect (same point as Section
    2.1.6, cross-referenced).
  - Pushing effects to the edge: keep calculation pure; pass the clock and the logger
    in as parameters (`now: () => number`, `log: (message: string) => void`) at the
    one place that talks to the world (opinion with reason, the style sometimes called
    "functional core, imperative shell"; "dependency injection" named once with
    Chapter 5.3).
  - Idempotent (glossed; Section 2.1.6 uses it): calling twice has the same effect as
    once; pure implies it, not the reverse.
  - Memoization: one sentence, pure functions are what make caching results safe;
    defined in Section 2.10.3 (cross-reference; no helper here).
- Smallest example: examples/1.2/pure-vs-impure.mts: `addShipping(totalMinor,
  feeMinor)` (pure) vs a version reading a module-level `let shippingMinor` and
  logging; calling each twice around a change of the module binding prints equal vs
  different results.
- Realistic: examples/1.2/promo-clock.mts: `isPromoActive(promo)` reading `Date.now()`
  (impure; output depends on the day, so the text shows the code and explains, the
  printed value is from the fixed-clock version only) refactored to
  `isPromoActive(promo, nowMs)` plus an edge function `createPromoChecker({ now })`;
  prints results for fixed times before, during and after the promotion.
- What-ifs: a hidden mutation: `lines.sort(...)` inside a "pure" `sortedSkus`
  changes the caller's array (probe: `[ 'A', 'B' ] A`); fix by copying first
  (`[...lines].sort(...)`; `toSorted` named with Chapter 1.5).
- Mistakes: a "pure" pricing helper that logs and increments a module-level counter of
  priced orders; symptom: tests pass alone and fail together (Section 1.1.7);
  diagnosis: list every name the function reads or writes that is not a parameter or
  local; fix: return the data, let the caller log and count.
- Trade-offs: a program must have effects; the goal is to isolate them, not remove
  them; injecting every dependency adds parameters (opinion: inject what varies
  between environments or tests: time, randomness, I/O; not `Math.max`).
- Performance/security/testing: pure functions are safe to cache and to run in
  parallel (one sentence each; no numbers); security: hidden inputs such as a
  module-level tenant id are a data-leak risk (Section 1.1.4); testing: pure functions
  need no setup; inject a fixed clock and a recording logger (a stand-in, "test double"
  named with Chapter 10.2).
- Terms defined: pure function; side effect (row moved).
- Examples: pure-vs-impure.mts, promo-clock.mts, hidden-mutation.mts,
  impure-counter.mts (writer may merge; logs).

### 1.2.6 Composition, currying and partial application

- Motivation: the scenario's `if` chain of pricing rules: rules should be small
  functions combined in an explicit order, so adding one is adding a line.
- Intuition: an assembly line: each station takes the item, does one thing, hands it
  on; the order of stations is the program. Currying is a machine with one input slot
  per setting, configured one setting at a time; partial application pre-sets some
  settings and leaves the rest.
- Definitions and internals:
  - **function composition** (defined here; row "function composition (`pipe`)"):
    combining functions so the output of one is the input of the next;
    `pipe(f, g)(x) === g(f(x))` (left to right), `compose(f, g)(x) === f(g(x))` (right
    to left, named and shown once). Written with `reduce` over a rest parameter,
    typed concretely on numbers: `type AmountStep = (amountMinor: number) => number`
    (generic version: Chapter 1.11; one sentence). Empty `pipe()` is the identity.
  - **currying** (defined here): turning a function of several arguments into a chain
    of one-argument functions: `amountOff(500)(5000)(6000)`; each call returns a
    closure (Section 1.1.5).
  - **partial application** (defined here): fixing some arguments of a function to get
    a function of the rest, with a closure or `bind` (Section 1.2.3, `partial(5)`).
    Currying makes partial application free; they are not the same thing (one
    paragraph; interviewers ask).
- Smallest example: examples/1.2/pipe.mts: `pipe(double, addOne)(5)` vs
  `compose(double, addOne)(5)` (writer probes: 11 vs 12); `pipe()` returns its input.
- Realistic: examples/1.2/pricing-pipeline.mts: subtotal 6000 minor units through
  `amountOff(500)(5000)` then `shipping(499, 7500)`; prints `5999` (lab prototype
  value, section 6); the same steps in the other order print a different total (writer
  probes; the threshold sees the undiscounted amount).
- What-ifs: adding a rule is one more argument to `pipe`; partially applied
  `bind(null, ...)` vs arrow closure (same result, prints both).
- Mistakes: wrong order in the pipeline (shipping before discount), the realistic
  example's second run as the broken code; symptom: free shipping granted (or charged)
  against policy; diagnosis: print the value after each step (a `tap` step that logs
  and returns its input; named as a debugging aid, it is a side effect on purpose);
  fix: order the steps to match the written policy and pin it with a test.
- Trade-offs: point-free pipelines read well for short, same-type steps; for branching
  logic a plain function is clearer; deep currying hurts readability and stack traces
  (opinion with reason). Libraries (named only, no install): none needed.
- Performance/security/testing: each step is a call (negligible; no numbers);
  security: none specific; testing: test each step alone and the pipeline's order once.
- Terms defined: function composition (`pipe`); currying; partial application.
- Examples: pipe.mts, pricing-pipeline.mts (writer may add tap.mts; logs).

### 1.2.7 Debounce and throttle

- Motivation: the scenario's search box: one request per keystroke; and a scroll or
  resize handler that runs hundreds of times per second.
- Intuition: debounce is a lift door that waits until people stop arriving before it
  closes; throttle is a turnstile that lets one person through per interval.
- Definitions and internals:
  - `setTimeout`/`clearTimeout`/`NodeJS.Timeout` glossed (one line each; Chapter 1.6
    for when the callback actually runs).
  - **debounce** (defined here): a higher-order function returning a wrapper that
    delays calling `fn` until `waitMs` have passed without another call; each call
    cancels the pending timer and starts a new one; the last arguments win (trailing
    edge; leading edge named in one sentence). State lives in the closure.
  - **throttle** (defined here): a wrapper that calls `fn` at most once per
    `intervalMs`, dropping calls in between (leading edge, the simple version; trailing
    call is Challenge-level, not taught). Uses `Date.now()` so mock timers can drive it.
  - The comparison table (allowed).
  - React connections, one sentence each: `useDebouncedValue` (Section 2.4.6) and
    `useDeferredValue` is not a debounce (Section 2.7.5).
- Smallest example: examples/1.2/debounce.mts (exports `debounce`, no top-level
  output) and examples/1.2/debounce-demo.mts: calls at 0, 10, 20 ms with a 50 ms wait
  and one at 200 ms print `search mug` then `search tea` (probe, three runs identical).
- Realistic: examples/1.2/throttle.mts (exports `throttle`) and
  examples/1.2/timing.test.mts: node:test with `mock.timers` (glossed): debounce calls
  once with the last value after `tick(300)`; throttle with `apis: ["Date"]`, `now: 0`,
  five calls 30 ms apart gives `[0, 4]` (probe: 2 tests pass). The real-time throttle
  demo is optional; if shown, margins of at least 30 ms (probe: calls at 0, 30, 60,
  90, 120 with 100 ms interval printed `scroll 0`, `scroll 4`, but 90/120 are close
  to the boundary: the writer widens them).
- What-ifs: a shorter wait lets an intermediate value through (writer probes);
  `mock.timers.tick` by less than the wait shows nothing called yet.
- Mistakes: creating the debounced function inside the handler, so every input gets a
  fresh closure and nothing is debounced (probe: `search m`, `search mu`,
  `search mug`); diagnosis: count wrappers created (log in `debounce`); fix: create
  the wrapper once, outside the handler (the closure must be shared; Section 1.1.5).
- Trade-offs: debounce for "act when the user stops" (search, autosave, validation);
  throttle for "act regularly while it continues" (scroll position, progress); both
  drop work, so never use them for actions that must each happen (payment clicks:
  disable the button, Section 2.6.5, idempotency Part 07).
- Performance/security/testing: fewer calls is the point (no numbers); security: a
  client-side debounce is not rate limiting; servers must limit requests themselves
  (Chapter 9.11 names a rate limiter; one sentence); testing: never sleep in tests, use
  mock timers or inject the clock.
- `::: version` callout: `MockTimers` stable since Node.js v23.1.0 (nodejs.org/api/
  test.html history, checked 2026-12-01); `Date` mocking via `apis: ["Date"]`.
- Terms defined: debounce; throttle.
- Examples: debounce.mts, debounce-demo.mts, throttle.mts, timing.test.mts,
  debounce-per-call.mts.

### 1.2.8 Guided lab: pure pricing rules

- Matches part-01.md section 6 row 1.2: creates acme-orders/src/lib/pipe.mts,
  src/orders/pricing.mts and their tests; integer minor units; fixed-amount rules
  only; clock and logger injected at the edge; needs Chapter 1.1's setup (node:test,
  `npm test`, `npm run typecheck`; order-number.mts is not imported). Nothing under
  acme-orders/web/ is touched; no package.json or tsconfig change.
- Steps (each with code and real output): (1) the impure starting point described in
  prose (rules in one function that reads `Date.now()` and logs; not added to src/);
  (2) src/lib/pipe.mts and its test; (3) pure rules in pricing.mts: `subtotalOf`,
  `amountOff` (curried), `shipping`, `isActive`, `priceOrder`; (4) the edge:
  `createPricer(policy, { now, log })`; (5) tests with a fixed clock and a recording
  logger; (6) `npm test` and `npm run typecheck` in acme-orders/ (real output; count
  rises from 117, the count after Chapter 1.1, by the new tests; durations vary).
- API (prototype-verified shape, section 6; the writer may refine names and logs
  changes):
  - src/lib/pipe.mts: `export type AmountStep = (amountMinor: number) => number;`
    `export function pipe(...steps: readonly AmountStep[]): AmountStep` (left to right
    with `reduce`; `pipe()` is the identity).
  - src/orders/pricing.mts: `interface PricedLine { readonly sku; readonly quantity;
    readonly unitPriceMinor }`; `interface Promotion { readonly code; readonly
    minSubtotalMinor; readonly amountOffMinor; readonly startsAtMs; readonly endsAtMs
    }` (times as epoch milliseconds, glossed with `Date.now()`; Chapter 1.4 replaces
    them with real date types only if its plan says so); `interface PricingPolicy {
    readonly promotions: readonly Promotion[]; readonly shippingMinor; readonly
    freeShippingFromMinor }`; `interface Quote { readonly subtotalMinor; readonly
    totalMinor; readonly applied: readonly string[] }`.
  - `subtotalOf(lines)` with `reduce`; throws `RangeError` when a quantity or unit
    price is not an integer or is negative (`Number.isInteger`, Section 1.1.8).
  - `amountOff(offMinor)(minMinor): AmountStep` (curried; never below 0);
    `shipping(feeMinor, freeFromMinor): AmountStep`; `isActive(promotion, nowMs)`
    (`startsAtMs <= nowMs < endsAtMs`).
  - `priceOrder(lines, policy, nowMs): Quote`: pure; active promotions whose minimum
    the subtotal meets, applied in policy order, then shipping; the written policy is
    "discounts first, then shipping; the free-shipping threshold applies to the
    discounted amount" (a business decision, stated as such).
  - `type Pricer = (lines: readonly PricedLine[]) => Quote`;
    `createPricer(policy, deps: { readonly now: () => number; readonly log: (message:
    string) => void }): Pricer` (the only impure function: reads `deps.now()` once per
    quote, logs one line). The text shows production wiring in one snippet,
    `createPricer(policy, { now: () => Date.now(), log: (m) => console.log(m) })`
    (arrow wrappers, so no `this` question arises; one sentence linking to 1.2.3).
  - Tests (pipe.test.mts): identity, left-to-right order. Tests (pricing.test.mts):
    same input same output and input lines unchanged (`deepEqual` against a literal,
    no `Object.freeze`, which is Chapter 1.3's); 3 x 2000 with SAVE5 active gives
    `{ subtotalMinor: 6000, totalMinor: 5999, applied: ["SAVE5"] }`; expired promotion
    gives 6499; free shipping at or above 7500 after discount; `RangeError` for 1.5 and
    -1 quantities; `createPricer` with a fixed clock logs exactly one line.
- The text says what this lab does not solve: percentage discounts and tax need
  rounding (Chapter 1.4, which changes pricing.mts to `Money`); stacking rules beyond
  "apply in order" is a product decision; named in two sentences.
- Terms defined: none.

### 1.2.9 Common mistakes and debugging clinic

- New material only (core sections own: calling instead of passing, method extraction,
  arrow as a method, hidden mutation via `sort`, impure counter, wrong pipeline order,
  debounce per call). Each with broken code, real output, symptom, diagnosis, fix:
  1. `["1", "2", "3"].map(parseInt)` prints `[ 1, NaN, NaN ]` (probe): `map` passes
     `(value, index, array)` and `parseInt` reads the index as the radix; fix: wrap
     `(s) => parseInt(s, 10)` prints `[ 1, 2, 3 ]` (examples/1.2/clinic-map-parseint.mts;
     NaN glossed "not a number", Chapter 1.4).
  2. Unsubscribing a bound function: a small listener registry on a `Set` (glossed);
     `add(panel.refresh.bind(panel))` then `delete(panel.refresh.bind(panel))` leaves
     size `1`, because each `bind` returns a new function (`false` for identity,
     probe); fix: bind once and keep the reference (examples/1.2/clinic-unsubscribe.mts;
     `addEventListener` is Chapter 1.7, named once).
  3. A bound function passed where the receiver sets `this` (e.g. `call` with another
     object or `forEach(fn, thisArg)`) silently keeps its bound `this` (probe `20 20`);
     symptom: a "configurable" callback ignores the configuration; fix: pass the
     context as an argument instead of through `this` (examples/1.2/clinic-bound-twice.mts).
  4. Debugging method: read the error's location; for `this` errors print `this` at
     the top of the function and read the call site ("left of the dot?"); for
     pipelines insert a logging step; for timers, use mock timers and `tick` in a test
     instead of guessing; add a `this` parameter to turn the next one into a compile
     error.
- Examples: clinic-map-parseint.mts, clinic-unsubscribe.mts, clinic-bound-twice.mts
  (writer may rename; logs).
- Terms defined: none.

### 1.2.10 Exercises

- Six exercises, two per tier, in prose inside `::: exercise` callouts (no code or
  output in the section); solutions in 1.2.14, files in examples/1.2/solutions/
  (self-contained; tests run with `node --test`). Every exercise that fixes or extends
  given code names its starter file in examples/1.2/exercises/ and tells the reader to
  copy it into solutions/ (Chapter 1.1 review, item 10). Starter files are type-checked
  by typecheck:examples, run, and print the buggy behavior the Answer Key shows.
  - Guided 1 (fix): a cart object's `addAll` passes `this.add` to `forEach` and throws;
    fix it two ways (arrow wrapper, `bind`) and print the total. Starter:
    examples/1.2/exercises/ex-lost-this.mts; solution ex-lost-this.mts.
  - Guided 2 (fix): an `applyCoupon(order, coupon)` that mutates the order, reads
    `Date.now()` and logs; make it pure (returns a new order object, takes `nowMs`) and
    move the log to the caller; print before/after to show the input is unchanged.
    Starter: examples/1.2/exercises/ex-impure-coupon.mts; solution
    ex-impure-coupon.mts.
  - Independent 1 (write): SKU normalization with string steps: `trim`, uppercase,
    prefix with a tenant code, written as a string `pipe` (concrete
    `(text: string) => string` steps) plus tests for order and identity
    (ex-sku-pipeline.mts + ex-sku-pipeline.test.mts). No starter (nothing to fix);
    `trim` and `toUpperCase` glossed in the exercise text.
  - Independent 2 (write): `once(fn)` for a `(orderId: string) => void` confirmation
    sender: the first call runs, later calls return without calling; tests with a
    recording callback (ex-once.mts + test). No starter.
  - Challenge 1 (extend): add `cancel()` and `flush()` to debounce (the wrapper becomes
    an object with `call`, `cancel`, `flush`, or a function with properties: writer
    chooses the shape that type-checks without `as`; logs), tested with mock timers.
    Starter: examples/1.2/exercises/ex-debounce-plus.mts (a copy of 1.2.7's debounce
    with a failing usage note in comments; runs and prints the base behavior);
    solution ex-debounce-plus.mts + test.
  - Challenge 2 (write): `bindThis(fn, thisArg, ...preset)` implemented with `apply`
    (concrete types: `fn: (this: { rateBps: number }, ...amounts: number[]) => number`;
    no generics), with tests comparing it to the built-in `bind` on three calls,
    including that a later `call` cannot change `this`. No starter.
- Exercise solution notes for 1.2.14 are recorded in this plan by the 1.2.10 writer
  (each solution probed with a throwaway run; starter files kept).

### 1.2.11 Interview questions

- 10 questions in `::: interview` callouts: bold numbered question, model answer of
  80-100 words, one follow-up question; follow-up answers (2-3 sentences) in 1.2.14.
  Ceiling 1,000 prose words. Questions:
  1. What does "functions are first-class" mean in JavaScript, and what is a
     higher-order function? Give a production example.
  2. How is `this` decided for a regular function call? Give the rules and their
     precedence.
  3. Why does `const f = obj.method; f()` fail, and what are three ways to fix it?
  4. What is the difference between `call`, `apply` and `bind`?
  5. How do arrow functions differ from regular functions, and when should you not use
     one?
  6. What is a pure function, and how do you keep code that needs the time, random
     numbers or logging testable?
  7. What is the difference between currying and partial application?
  8. What is function composition? `pipe` vs `compose`, and why does order matter?
  9. Debounce vs throttle: what does each do, when do you use which, and how would you
     implement debounce?
  10. How do you test time-based code such as debounce without slowing the test suite?
- No new examples; answers cite the chapter's example files by name. Follow-up notes
  for 1.2.14 are recorded in this plan under "Interview follow-up notes".

### 1.2.12 Self-check quiz

- 9 numbered short-answer questions, no answers here. 3 "what does this print"
  questions with code in examples/1.2/quiz/: q1-this-calls.mts (a method called on its
  object, through a detached reference inside `try`/`catch`, and with `call`);
  q4-bind-twice.mts (a bound function re-bound and called with `call`);
  q7-pipe-order.mts (the same two steps in `pipe` and in `compose`). Shown without
  output; real output and answer notes recorded in this plan under "Quiz answer
  notes". Other questions cover callback vs higher-order function, arrow `this`,
  purity of a given function, currying vs partial application, debounce vs throttle
  choice, and the side effect in a given snippet.

### 1.2.13 Summary, cheat sheet and further reading

- Summary paragraph of 1.2.2-1.2.8.
- Cheat sheet: one runnable, type-checked file examples/1.2/cheat-sheet.mts whose
  comments state the rules (functions are values; HOFs take or return functions;
  `this` per call: `new` > explicit > implicit > default; `bind` once, cannot re-bind;
  arrows borrow `this`; pure = arguments only, no side effects; effects at the edge;
  `pipe` left to right; currying vs partial application; debounce waits for quiet,
  throttle limits the rate), with real output. It copies (not imports) any helper it
  needs from earlier files.
- Further reading (fetch each on the day; list only pages that load; at most eight
  bullets; official docs and primary sources only): MDN `this`, Arrow function
  expressions, `Function.prototype.bind` (and call/apply pages if room), First-class
  Function and Callback function glossary pages, Debounce and Throttle glossary pages;
  ECMAScript OrdinaryCallBindThis; Node.js test runner MockTimers; TypeScript handbook
  "More on Functions" (Declaring `this` in a Function). URLs in section 6. MDN has no
  "Pure function" glossary page (404 on 2026-12-01); do not list one.

### 1.2.14 Answer Key

- 700-770 prose words: 9 quiz answers with explanations (quiz files re-run, output
  must match the plan notes), all six exercise solutions with real output (files in
  examples/1.2/solutions/; the three starters named), 10 interview follow-up answers of
  2-3 sentences each. Insert code and output by script from the files and real runs.

## 2. Terms

Owned by this chapter (part-01.md section 3), with the defining section:

| Term | Section |
| --- | --- |
| first-class function | 1.2.2 |
| higher-order function | 1.2.2 |
| callback | 1.2.2 |
| `this` binding rules (default, implicit, explicit, `new`) | 1.2.3 |
| `call`, `apply`, `bind` | 1.2.3 |
| arrow functions and lexical `this` | 1.2.4 |
| pure function | 1.2.5 |
| side effect (row moved from 2.1.6; definition kept compatible) | 1.2.5 |
| function composition (`pipe`) | 1.2.6 |
| currying | 1.2.6 |
| partial application | 1.2.6 |
| debounce | 1.2.7 |
| throttle | 1.2.7 |

Glossary handling of the moved row: 1.2.5's writer changes the existing "side effect"
row's section from 2.1.6 to 1.2.5 and rewrites its definition to the 1.2.5 wording
(still including writing outer variables, mutating inputs, DOM, logging, requests; the
"forbidden during render" clause moves to a cross-reference "(rendering: Section
2.1.6)"). Book text of 2.1.6 is not changed now; the Part 01 review adds "see Section
1.2.5" to it (part-01.md section 1).

Additional glossary rows allowed (writer decides and logs): `this` parameter
(TypeScript) (1.2.3), function composition's `compose` inside the `pipe` row (no
separate row). Glossed inline, no rows: function declaration/expression, default and
rest parameters, `arguments`, referential transparency, idempotent, functional core /
imperative shell, leading/trailing edge, `tap`.

Cross-referenced, not redefined: binding, hoisting (Section 1.1.3); scope, lexical
scope, strict mode (Section 1.1.4); closure (Section 1.1.5); stale closure (Section
1.1.6); node:test, node:assert/strict (Section 1.1.7); higher-order component (Section
2.5.6); pure rendering, idempotent components (Section 2.1.6); event handler (Section
2.3.2); custom hook `useDebouncedValue` (Section 2.4.6); useDeferredValue (Section
2.7.5); memoization (Section 2.10.3); double submit (Section 2.6.5). Forward:
prototypes, classes, getters, `Object.freeze` (Chapter 1.3); minor units, rounding,
`NaN`, dates (Chapter 1.4); `Set`, `toSorted`, array-method families (Chapter 1.5);
event loop, when timers run (Chapter 1.6); errors, `TypeError`, `addEventListener`
(Chapter 1.7); memory cost of closures (Chapter 1.9); function types, overloads
(Chapter 1.10); generics (Chapter 1.11); `noImplicitThis` and the strict family
(Chapter 1.12); dependency injection (Chapter 5.3); rate limiting (Chapter 9.11); test
doubles (Chapter 10.2); idempotency keys (Part 07).

Not used at all: classes, `Object.is`, promises, `async`/`await`, generators,
`AbortController`, `WeakMap`/`WeakRef`, Temporal, `Date` objects, BigInt, `Intl`, Zod,
`Reflect`, `Proxy`, getters/setters, `Object.defineProperty`, `Object.freeze`, any
generic declaration, `as` (other than `as const`), `!`, `satisfies`, overloads, enums,
namespaces, decorators, a `memoize` helper.

## 3. Lab

Matches part-01.md section 6, row 1.2 (creates src/lib/pipe.mts, src/orders/pricing.mts
+ tests; integer minor units, fixed-amount rules only; needs 1.1). Needs from earlier:
acme-orders/package.json scripts `test` (tsx; glob `{src,web}/**/*.test.*` already
matches `src/lib/*.test.mts` and `src/orders/*.test.mts`) and `typecheck` (`tsc` over
`src/**/*.mts`, then `tsc -p web`); the node:test conventions of Section 1.1.7. No
install. No package.json, tsconfig.json or web/ change.

Creates in acme-orders/:
- src/lib/pipe.mts: `AmountStep`, `pipe` (section 1, 1.2.8). Header comment
  `// file: acme-orders/src/lib/pipe.mts`. First file in src/lib/.
- src/lib/pipe.test.mts: identity and order tests.
- src/orders/pricing.mts: `PricedLine`, `Promotion`, `PricingPolicy`, `Quote`,
  `Pricer`, `subtotalOf`, `amountOff`, `shipping`, `isActive`, `priceOrder`,
  `createPricer`. No module-level mutable state; no `Date.now()` or `console` outside
  the injected `deps`.
- src/orders/pricing.test.mts: the tests listed in 1.2.8.

Clarification (not a deviation): `pipe` is typed concretely on numbers
(`AmountStep`) because part-01.md section 4 forbids declaring generics before 1.11.
When Chapter 1.4 switches pricing.mts to `Money`, steps can keep operating on
`amountMinor` numbers, so pipe.mts need not change; generalizing `pipe` is left to the
Chapter 1.11 plan (its Part-plan row lists other generic utilities; this note is for
that planner, and part-01.md is unchanged).

`npm test` and `npm run typecheck` must pass in acme-orders/; `npm run
typecheck:examples` and `node scripts/check-book.mjs` at the root. acme-orders/README.md
unchanged unless the writer adds one line naming src/lib/ (logged).

## 4. Word budget

6,620 prose words (part-01.md section 7: 6,600 for 1.2; within 10%). Core sections
1.2.2-1.2.7 total 3,050 (550, 600, 450, 500, 500, 450); 1.2.1 450 (no TypeScript box
this time); lab 500; clinic 350; exercises 220; interview 1,000 (10 questions,
80-100-word answers); quiz 150; summary 200; Answer Key 700 (floor; ceiling 770).
Per-section budgets in section 1 are ceilings. The chapter must land within
5,500-7,000 and within 10% of 6,600 (5,940-7,000).

## 5. Versions (`::: version` box in 1.2.1)

From course/versions.md (part-01.md section 8): Node.js 26.14.0, TypeScript 6.0.3,
@types/node 26.6.6, tsx 4.23.15 (acme-orders `npm test` only). The box states that the
language features of this chapter are long-standing (arrow functions from ECMAScript
2015, `bind` from ECMAScript 5) only if the writer confirms the editions on MDN's
browser-compatibility data or the spec's history; otherwise drop the sentence.

Version notes inside sections: node:test `MockTimers` (stable since v23.1.0, with
`Date` mocking; https://nodejs.org/api/test.html, history checked 2026-12-01) in
1.2.7. No new rows in course/versions.md.

## 6. Verification notes

Checked on 2026-12-01 (Node.js 26.14.0 via `source /opt/nvm/nvm.sh && nvm use 26`,
TypeScript 6.0.3, tsx 4.23.15; probes in a temporary examples/zz-probe/ (tsconfig
extending ../tsconfig.json) and acme-orders/src/, all deleted afterwards):

- Module top-level `this` prints `undefined`. `mug.describe()` prints `I am Mug`;
  calling the detached method (via `call(undefined)`) throws
  `TypeError: Cannot read properties of undefined (reading 'name')`;
  `mug.describe.call(tea)` prints `I am Tea`. `total.call({ taxBps: 2 }, 1, 2)` 6,
  `total.apply({ taxBps: 3 }, [1, 2])` 9. `total.bind({ taxBps: 10 })` gives 20;
  re-binding it to `{ taxBps: 100 }` and calling with `call({ taxBps: 5 })` both still
  give 20. `bound.name` is `bound total`, `total.length` 2, `bound.length` 2;
  `total.bind({ taxBps: 1 }, 100)` called with 5 gives 105, `length` 1. Inner arrow
  `tick` in `counter.start()` increments `this.count` to 2. Arrow property in an
  object literal: `typeof this` is `undefined`. `Math.max.apply(null, [3, 9, 2])` and
  `Math.max(...[3, 9, 2])` both 9.
- An uncaught detached call (`const f = cart.count; f()`) prints the file URL with
  line, the source line, a caret, `TypeError: Cannot read properties of undefined
  (reading 'lines')` and `node:internal/modules/esm/module_job` frames. Under type
  stripping the printed source line shows type annotations replaced by spaces.
- `function Line(this: { sku: string }, sku: string) { this.sku = sku }` with
  `new Line("MUG")` prints `Line { sku: 'MUG' }`; tsc: `TS7009: 'new' expression,
  whose target lacks a construct signature, implicitly has an 'any' type.`
  `function show() { return this; }` in a module: `TS2683: 'this' implicitly has type
  'any' because it does not have a type annotation.`
- Interface method `describe(this: Product)`: `const d = mug.describe; d()` gives
  `TS2684: The 'this' context of type 'void' is not assignable to method's 'this' of
  type 'Product'.`; `["a"].map(mug.describe)` gives no compile error and throws
  `TypeError: Cannot read properties of undefined (reading 'name')` at run time;
  `["a"].map(mug.describe, mug)` prints `[ 'Mug' ]`. An object-literal method without
  a `this` parameter, extracted and called, is not reported by tsc.
- Arrow as object method `label: () => \`cart ${this.name}\``: tsc `TS2532: Object is
  possibly 'undefined'.`; Node: `TypeError: Cannot read properties of undefined
  (reading 'name')`. An arrow passed to `Reflect.construct` threw
  `TypeError: () => {} is not a constructor` (Reflect is not used in the book; the
  writer probes `new` on an arrow from broken/ for the book's message).
- `onPriced(logTotal(1))`: Node prints `total 1` then
  `TypeError: callback is not a function`; tsc `TS2345: Argument of type 'void' is
  not assignable to parameter of type '(totalMinor: number) => void'.`
- `recalculateAll(pricer.price)` where `price(this: Pricer, totalMinor)` and the
  parameter is `(totalMinor: number) => number`: tsc exit 0; run time
  `TypeError: Cannot read properties of undefined (reading 'rateBps')`; with `bind`
  and with an arrow wrapper `[ 1200, 2400 ]` (rate 2000 bps). An arrow's
  `arrow.call({})` returning `typeof this` printed `undefined` (the `thisArg` is
  ignored; module-level `this` is `undefined`).
- `["1", "2", "3"].map(parseInt)` prints `[ 1, NaN, NaN ]`; with
  `(s) => parseInt(s, 10)` `[ 1, 2, 3 ]`. `[1, 2, 3].reduce((sum, n) => sum + n, 0)`
  6; `[5, 15].filter((n) => n > 10)` `[ 15 ]`.
- `Set` registry: adding `panel.refresh.bind(panel)` then deleting a second
  `panel.refresh.bind(panel)` leaves size 1; the two bound functions are not `===`.
- In-place sort inside a "pure" `sortedSkus` over `[{ sku: "B" }, { sku: "A" }]`
  returns `[ 'A', 'B' ]` and leaves the caller's `lines[0].sku` as `A`.
- Debounce (real timers, 50 ms wait, calls at 0/10/20 ms and 200 ms) and throttle
  (100 ms, calls every 30 ms from 0 to 120) in one file printed
  `scroll 0`, `search mug`, `scroll 4`, `search tea` on two runs. Debounce created
  inside the handler printed `search m`, `search mu`, `search mug`.
- `let timer: NodeJS.Timeout | undefined` accepted by tsc and holds the handle;
  `clearTimeout(undefined)` is accepted.
- node:test `mock.timers`: `enable({ apis: ["setTimeout"] })`, `tick(100)` twice
  between calls, then `tick(300)`, debounce saw `[]` then `["mug"]`;
  `enable({ apis: ["Date"], now: 0 })` with a `Date.now()` throttle and `tick(30)`
  between five calls saw `[0, 4]`; 2 tests passed; `reset()` after each. The API page
  lists MockTimers "Added in: v20.4.0, v18.19.0", history "v23.1.0 The Mock Timers is
  now stable", and `apis` values `setInterval`, `setTimeout`, `setImmediate`, `Date`.
- Lab prototype (the API in 1.2.8, minus input validation) with 2 tests in
  acme-orders/src/: `npm test` 119 tests passed (baseline 117 after Chapter 1.1),
  `npm run typecheck` exit 0; `priceOrder` for 3 x 2000 with SAVE5 (500 off from 5000)
  and shipping 499 free from 7500 gave `{ subtotalMinor: 6000, totalMinor: 5999,
  applied: ["SAVE5"] }`, and 6499 with the promotion expired. Prototype deleted; the
  1.2.8 writer writes the lab from scratch.
- Sources fetched (HTTP 200): MDN `this`
  (https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/this;
  states "this substitution" to `globalThis` in non-strict mode), Arrow functions
  (.../Reference/Functions/Arrow_functions), `bind`
  (.../Reference/Global_Objects/Function/bind), glossary First-class_Function,
  Callback_function, Debounce, Throttle
  (https://developer.mozilla.org/en-US/docs/Glossary/...); TypeScript handbook
  https://www.typescriptlang.org/docs/handbook/2/functions.html (section "Declaring
  this in a Function"); https://nodejs.org/api/timers.html;
  https://nodejs.org/api/test.html. Glossary/Pure_function returned 404. The spec
  (https://tc39.es/ecma262/, ECMAScript 2027 draft) has anchors
  `sec-ordinarycallbindthis`, `sec-function.prototype.call`,
  `sec-function.prototype.apply`, `sec-function.prototype.bind`,
  `sec-arrow-function-definitions`.

Not verified yet (the writer checks on the day and logs; if unverifiable, state it as
unverified or drop it):

- `new` beats `bind` (precedence claim): probe `new` on a bound plain function from
  broken/; if TypeScript cannot express it, state it from MDN's `bind` page or drop it.
- Exact TypeError message for `reduce` on an empty array without an initial value, and
  for `new` on an arrow function.
- `bind` and `apply` on an arrow ignoring the `thisArg` (`call` probed above; MDN
  Arrow functions page).
- Editions (ES2015 arrows, ES5 `bind`) if the version box mentions them.
- `pipe(double, addOne)(5)` 11 vs `compose(double, addOne)(5)` 12, and the reversed
  pricing pipeline's total (run them).

## 7. Notes recorded by section writers

(Exercise solution notes (1.2.10), interview follow-up notes (1.2.11) and quiz answer
notes (1.2.12) are added here by their writers.)

### Exercise solution notes (1.2.10)

Each solution was probed on 2026-12-01 with Node.js 26.14.0 using throwaway files under
examples/1.2/solutions/ (deleted afterwards); `npm run typecheck:examples` passed with
them and with the three starters in place. The 1.2.14 writer recreates and reruns them.
Starters (kept, type-checked, run twice, identical): ex-lost-this.mts prints
`TypeError: Cannot read properties of undefined (reading 'totalMinor')` then
`total: 0`; ex-impure-coupon.mts prints `log: SAVE5 applied to A-1001`,
`input: 4500 result: 4500`, `same object: true` (expiresAtMs 4102444800000 is
2100-01-01 UTC, checked with `new Date(...).toISOString()` outside the book);
ex-debounce-plus.mts (copy of 1.2.7's debounce, calls at 0 and 10 ms, 50 ms wait)
prints `search mug` (three runs identical). Its comment "does not compile yet" was
probed: `search.cancel()` gives `TS2339: Property 'cancel' does not exist on type
'(query: string) => void'.`

- Guided 1, ex-lost-this.mts: same `Cart` interface with `this: Cart` parameters;
  `createCart(fix: "arrow" | "bind")` returns the object literal; `addAll` uses
  `pricesMinor.forEach((priceMinor) => this.add(priceMinor))` or
  `pricesMinor.forEach(this.add.bind(this))`; loop over `["arrow", "bind"] as const`
  with `addAll([1200, 800])` printed `arrow: total 2000`, `bind: total 2000`.
- Guided 2, ex-impure-coupon.mts: `readonly` fields on `Order`; exported
  `applyCoupon(order, coupon, nowMs)` returns `order` if `nowMs >= expiresAtMs`, else
  `{ ...order, totalMinor: Math.max(0, order.totalMinor - coupon.discountMinor) }`;
  the caller passes `Date.now()` and logs. Printed `log: SAVE5 applied to A-1001`,
  `input: 5000 result: 4500`, `same object: false`, `expired: 5000` (nowMs equal to
  expiresAtMs).
- Independent 1, ex-sku-pipeline.mts + test: `type TextStep = (text: string) =>
  string`; `pipe` with `reduce` as in pipe.mts; `trim`, `toUpper`,
  `withPrefix(tenantCode)` returning `${tenantCode}-${text}`; `normalizeSku = pipe(trim,
  toUpper, withPrefix("ACME"))`; the file prints `"ACME-MUG-01"` for `"  mug-01 "`
  (via `JSON.stringify`). Tests: normalize; order (`pipe(withPrefix("acme"),
  toUpper)("mug")` is "ACME-MUG", reversed is "acme-MUG"); `pipe()(" mug ")` returns
  " mug ". 3 passed.
- Independent 2, ex-once.mts + test: `once(fn: (orderId: string) => void)` with
  `let called = false`. Tests: three calls record `["A-1001"]`; two wrappers keep
  separate state (`["first A-1001", "second A-1002"]`). 2 passed.
- Challenge 1, ex-debounce-plus.mts + test: shape chosen: `interface Debounced {
  call(query: string): void; cancel(): void; flush(): void }` returned as an object
  literal (no `as` needed; a function with properties was not used). State: `timer`,
  `pending` boolean, `lastQuery`; inner `run()` clears `pending` and calls `fn`;
  `cancel` clears the timer and `pending`; `flush` clears the timer and runs if
  pending. The solution file only exports. Tests with `mock.timers.enable({ apis:
  ["setTimeout"] })`, 300 ms: call debounces (`["mug"]`); cancel then tick gives `[]`;
  flush runs at once (`["mug"]`) and not again after tick or a second flush. 3 passed.
- Challenge 2, ex-bind-this.mts + test: `interface Rate { readonly rateBps }`,
  `type RateFn = (this: Rate, ...amountsMinor: number[]) => number`;
  `bindThis(fn, thisArg, ...preset)` returns
  `(...amountsMinor) => fn.apply(thisArg, [...preset, ...amountsMinor])` (an arrow, so
  a later `call` cannot change `this`). Test: `taxOf(this: Rate, ...amounts)` returns
  `sum * rateBps / 10000`; vat 2000 bps, zero 0 bps; `mine = bindThis(taxOf, vat,
  1000)` vs `taxOf.bind(vat, 1000)`: equal for `()`, `(4000)` and `.call(zero, 4000)`,
  and the last is 1000. 1 test (four assertions) passed.

### Interview follow-up notes (1.2.11)

Recorded 2026-12-01 for the 1.2.14 writer (2-3 sentences each there). Every example
cited in 1.2.11 was re-run with Node.js 26.14.0 on 2026-12-01, output unchanged; no new
examples. Budget note: the plan's 80-100-word answers plus the ten question texts left
too little room under the 1,000-word ceiling, so the questions were shortened slightly
(same content) and each follow-up is a short phrase; every model answer is 80 words
and the section counts 1,000.

1. `map(parseInt)`: `map` calls its callback with the value, the index and the array,
   and `parseInt` reads the index as the radix, so clinic-map-parseint.mts printed
   `[ 1, NaN, NaN ]`; wrap it, `(text) => parseInt(text, 10)`, to pass exactly the
   arguments you mean (Section 1.2.9).
2. Top-level `this` in modules: `undefined` (this-rules.mts printed
   `module this: undefined`), which is why the arrow method in arrow-method.mts threw;
   in a non-module script without strict mode it is `globalThis` (MDN's `this` page;
   not shown in an `.mts` file).
3. Removable listener: bind once and keep the reference (or store an arrow in a
   `const`), then pass that same function to add and remove; clinic-unsubscribe.mts
   showed `same function: false` for two `bind` calls and `removed: true 0` with one
   kept reference.
4. Re-binding: no; bind-rules.mts printed `rebind: 20 20` (a second `bind` and a
   `call` both ignored), and clinic-bound-twice.mts showed `map`'s `thisArg` ignored
   too; only `new` overrides a bound `this` (new-function.mts `Line { sku: 'CUP' }`).
5. `arguments` inside an arrow: the enclosing regular function's arguments, since the
   arrow has none of its own; arrow-what-ifs.mts printed `arguments: 32` (10 + 20 + 2).
   Prefer rest parameters in new code.
6. Idempotent vs pure: no; saving an order under a fixed id has the same effect twice
   as once, but it is a side effect (Section 1.2.5); a pure function is idempotent,
   not the reverse.
7. Avoid currying: when a function has many or optional parameters, when point-free
   chains hide what flows through, and because deep currying lengthens stack traces
   (Section 1.2.6 trade-offs); typing a generic `curry` needs generics (Chapter 1.11).
   A plain function plus partial application with an arrow is often clearer.
8. Finding the wrong step: insert a `tap` step that logs and returns the amount
   (pipeline-order.mts showed `shipped: 7800`), and test each step alone
   (pricing-pipeline.test.mts "each step alone").
9. Wrapper per keystroke: each call of `debounce` makes a new closure with its own
   timer, so no call cancels another; debounce-per-call.mts printed three searches
   and `wrappers created: 3`. Create the wrapper once, outside the handler
   (debounce-demo.mts).
10. Inject a clock: when code reads the time but schedules nothing, pass the time in
    (`isPromoActive(promo, nowMs)`) or a `now` dependency (`createPricer` in the lab
    test "createPricer reads the injected clock and logs exactly one line"); fake the
    timers when the code itself calls `setTimeout`, as debounce does. Injection needs
    no test-runner feature at all.

### Quiz answer notes (1.2.12)

Recorded 2026-12-01 for the 1.2.14 writer. Code questions run from the repository root
with Node.js 26.14.0, each twice with identical output; `npm run typecheck:examples`
passes with examples/1.2/quiz/. Paste the output below with its command line.

1. Code: examples/1.2/quiz/q1-this-calls.mts. Real output:
   ```text
   $ node examples/1.2/quiz/q1-this-calls.mts
   cart of Ada
   TypeError: Cannot read properties of undefined (reading 'owner')
   cart of Linus
   ```
   Implicit rule: `cart` is left of the dot, so `this` is `cart`. The detached
   `label` is a plain call: default rule, `this` is `undefined` in a module (strict,
   Section 1.1.4), so reading `owner` throws a `TypeError` and `catch` prints it.
   Explicit rule: `call` sets `this` to the `{ owner: "Linus" }` object (1.2.3;
   this-rules.mts, pricer-callback.mts).
2. `filter` is the higher-order function: it takes a function as an argument.
   `isPaid` is the callback: the function passed in, which `filter` calls once per
   element (synchronously) and whose `true`/`false` result decides what is kept (1.2.2;
   order-filters.mts).
3. The `function` callback is called by `forEach` as a plain call, so the default
   rule gives it `this === undefined` (strict module) and `this.total` throws a
   `TypeError`; an arrow has no `this` of its own and uses the method's `this`
   (lexical `this`), which is the object (1.2.4; arrow-this.mts, cart-totals.mts).
   Also accepted: `forEach`'s second argument (thisArg) or `bind(this)`.
4. Code: examples/1.2/quiz/q4-bind-twice.mts. Real output:
   ```text
   $ node examples/1.2/quiz/q4-bind-twice.mts
   200 200
   200
   50
   ```
   `bind` fixes `this` once: `reduced` re-binds `vat`, but the inner bound `this`
   (2000 bps) wins, so both give 200; `call` on a bound function is ignored too (200);
   only the original unbound `taxOf` takes the new `this` (500 bps: 50) (1.2.3;
   bind-rules.mts `rebind: 20 20`, clinic-bound-twice.mts).
5. No: it reads a hidden input, the module-level `let vatBps`, so the same `amount`
   can give a different result after `vatBps` is reassigned (not referentially
   transparent). It has no side effect, but purity needs both conditions. Fix: pass
   the rate as a parameter, `withVat(amount, vatBps)` (1.2.5; pure-vs-impure.mts,
   promo-clock.mts; stale reads of module state: 1.1.6).
6. `amountOff(500)(6000)` is currying: a function of several arguments rewritten as
   a chain of one-argument functions, each returning the next. `taxOf.bind({ rateBps:
   2000 }, 1000)` is partial application: some arguments (and here `this`) fixed now,
   returning a function that takes the rest in one call (1.2.6; partial.mts,
   bind-rules.mts `partial:`).
7. Code: examples/1.2/quiz/q7-pipe-order.mts. Real output:
   ```text
   $ node examples/1.2/quiz/q7-pipe-order.mts
   5900
   5850
   5850
   ```
   `pipe` runs left to right: 6000 - 600 = 5400, + 500 = 5900. `compose` runs right
   to left: 6000 + 500 = 6500, - 650 = 5850, the same as `pipe` with the steps
   reversed. Order matters because the discount is a percentage (1.2.6; pipe.mts,
   pipeline-order.mts).
8. Draft autosave: debounce (run once after the input has been quiet for the wait;
   only the last call matters). Progress bar while scrolling: throttle (run at most
   once per 100 ms while events keep coming, so the bar keeps moving during the
   scroll; a debounce would update only after scrolling stops) (1.2.7; comparison
   table, debounce-demo.mts, throttle.mts).
9. `sort` sorts in place, so `sortedSkus` reorders the caller's `lines` array, a
   change visible outside the function (a side effect; the caller's cart shows the
   new order). Fix: sort a copy, `[...lines].sort(bySku)` (or `toSorted`, Chapter
   1.5); `readonly` parameter types catch it at compile time (TS2339) (1.2.5;
   hidden-mutation.mts, broken/sort-readonly.mts).
