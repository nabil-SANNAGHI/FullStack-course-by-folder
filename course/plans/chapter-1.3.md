# Chapter 1.3 Plan — Objects, Prototypes, Classes & Proxies

Status: approved (automatic, 2026-12-01)

Written 2026-12-01. Binding for sections 1.3.1-1.3.14. Follows course/plans/part-01.md
(approved, binding: term ownership section 3, allowed-before-taught section 4, example
conventions section 5, lab arc section 6 row 1.3, word budget section 7, versions
section 8) and course/decisions.md (default anatomy mapping, 2026-11-17; "Reproducible
error output", 2026-11-18; "Examples must not import acme-orders code" and "Planning
rules from the Chapter 2.2 review", 2026-11-19; "Section budgets are ceilings from
Chapter 2.4", 2026-11-19; Part 01 plan approved, 2026-12-01; Chapter 1.1 and 1.2
review decisions and "Section 1.2.11 word budget", 2026-12-01). Shape follows
course/plans/chapter-1.2.md. No deviation from the Part plan (two clarifications on
lab typing and error types, section 3).

## 1. Sections

Files live in book/01-javascript-typescript/. Examples live in examples/1.3/, are `.mts`
files run from the repository root with `node examples/1.3/<file>.mts` (Node.js type
stripping; no tsx), and are type-checked by examples/tsconfig.json through
`npm run typecheck:examples` (its include pattern already covers examples/1.3/).
Example tests are `examples/1.3/*.test.mts` and run with `node --test <file>`. Files
under examples/ never import from acme-orders/ and never import from another chapter's
folder (copy a helper instead).

### Toolchain rules (binding)

- Compile errors are produced from examples/1.3/broken/ (excluded from
  typecheck:examples by `*/broken/**`). Its tsconfig.json is a copy of
  examples/1.2/broken/tsconfig.json with the comment naming Chapter 1.3; captured as
  `npx tsc -p examples/1.3/broken | grep '<file-stem>' | fold -s -w 90`, trailing
  spaces removed. At the first such command in the chapter (1.3.2 or 1.3.4, whichever
  comes first in the text), one sentence says what broken/ is, that `grep` keeps one
  file's errors and that `fold` only wraps lines, citing Section 1.1.3.
- Runtime errors are real. Prefer catching and printing `String(error)` (stable). An
  uncaught error prints a trace with absolute `file:///` paths and `node:internal`
  frames; if one is shown (only for Node's `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX` in
  1.3.5), trim it to the error line and the source line with its caret, and say so.
- node:test output: durations vary (say so); failure output trimmed to the assertion
  message and `actual`/`expected` lines (say so).
- `console.log` of objects: Node's inspector output (`Order { id: 'A-1001', ... }`,
  `[Getter]`, `Proxy({ ... })`) is pasted as printed; the text explains each new
  notation at first appearance (`[Getter]` in 1.3.2, the class name prefix in 1.3.4,
  `Proxy(...)` in 1.3.7; inspecting a proxy does not run its traps, probe section 6).
- Output pasted only if identical across two runs (apart from the durations above).
- TypeScript subset: part-01.md section 4. In this chapter: annotations, primitive type
  names, `T[]`/`readonly T[]`, `interface`/`type` shapes with `readonly` and `?`,
  string-literal unions, `T | undefined`, `as const`, `import type`, function type
  annotations including the `this` parameter (Section 1.2.3), `unknown` checked with
  `typeof`/`instanceof`/`Array.isArray`/`in`, and type arguments to built-in generics:
  `Record<string, unknown>` (1.3.3, glossed "an object with any string keys whose
  values are not checked yet; Chapter 1.11"), `ProxyHandler<object>` and
  `new Proxy<OrderSnapshot>(...)` (1.3.7 and lab, glossed "the type argument tells
  TypeScript what the proxy looks like; generics are Chapter 1.11"). Classes and the
  TS modifiers `private`, `protected`, `readonly` are owned here. `Object.create`
  returns `any` in TypeScript's lib: the text says at first use "TypeScript does not
  check this value (its type is `any`, Chapter 1.10)" and assigns it to an annotated
  binding (no `as`). Not used: declared generics, `as` (other than `as const`), `!`,
  `satisfies`, `keyof`, utility types beyond the type arguments above, explicit
  `never` annotations (a trap that always throws is annotated `: boolean` or left to
  inference), `abstract`, `implements`, `override`, index signatures, enums,
  namespaces, decorators, the `accessor` keyword, parameter properties (only in
  broken/, 1.3.5), `@ts-` comments.
- JavaScript outside this chapter's terms: no `Object.is`, promises, `async`/`await`,
  generators, `WeakMap`/`WeakRef` (1.9; a cache of nested proxies is named with
  Chapter 1.9 only), `Date` objects, Temporal, BigInt, `Intl`, Zod, `Symbol(...)`
  creation or well-known symbols (1.4/1.5). `Map` only in the 1.3.6 `structuredClone`
  what-if, with the one-line gloss ("a key-value collection; Chapter 1.5").
- Errors: `throw new RangeError(...)` (bad numbers), `throw new TypeError(...)` (the
  read-only view, matching what the engine throws for frozen objects) and
  `throw new Error(...)` (an order in the wrong state), one line at first use each
  ("stops the function; error classes and codes are Chapter 1.7", as in Chapter 1.2).
- Money: integer cents and fixed amounts only (part-01.md section 4; minor units are
  Chapter 1.4's term, glossed as "integer cents (Section 1.2.2; Chapter 1.4)" at first
  use). No percentages in this chapter's examples. If a writer needs one, its inputs
  divide evenly and the code carries the comment "// Inputs chosen to divide evenly;
  rounding money is taught in Chapter 1.4." (decision 2026-12-01).

Mapping: the default from course/decisions.md (2026-11-17): 1.3.1 combines anatomy
items 1 and 2; six core sections; then one section each for anatomy items 4-10 (14
sections, as in Chapters 1.1 and 1.2). Placement: properties first (descriptors and
accessors are what prototypes, classes, `Object.freeze` and proxies all act on), then
prototypes (where methods live and how lookup works), then classes (syntax over
prototypes, with `extends`, `super` and static members), then private state (`#x` and
the TS modifiers compared, needs classes), then immutability and copies (`freeze`
works on descriptors from 1.3.2; deep copies need class instances from 1.3.4 to show
what `structuredClone` loses), then proxies last (they intercept every operation the
earlier sections taught, break on private fields from 1.3.5, and power the lab's
read-only view and Immer, Section 2.9.6).

| No. | Title | File | Anatomy item | Words (ceiling) |
| --- | --- | --- | --- | --- |
| 1.3.1 | Why this matters, objectives and prerequisites | 1.3.01-why-this-matters.md | 1, 2 | 450 |
| 1.3.2 | Properties in depth: descriptors, getters and setters | 1.3.02-properties-descriptors-accessors.md | 3 (core) | 480 |
| 1.3.3 | Prototypes and the prototype chain | 1.3.03-prototypes.md | 3 (core) | 520 |
| 1.3.4 | Classes: constructors, inheritance and static members | 1.3.04-classes.md | 3 (core) | 600 |
| 1.3.5 | Private state: #private fields and TypeScript modifiers | 1.3.05-private-state.md | 3 (core) | 450 |
| 1.3.6 | Immutability: Object.freeze, shallow and deep copies | 1.3.06-immutability-copies.md | 3 (core) | 480 |
| 1.3.7 | Proxies, Reflect and traps | 1.3.07-proxies-reflect.md | 3 (core) | 520 |
| 1.3.8 | Guided lab: the Order class and a read-only view for plugins | 1.3.08-lab-order-class.md | 4 | 500 |
| 1.3.9 | Common mistakes and debugging clinic | 1.3.09-debugging-clinic.md | 5 | 350 |
| 1.3.10 | Exercises | 1.3.10-exercises.md | 6 | 240 |
| 1.3.11 | Interview questions | 1.3.11-interview.md | 7 | 1,000 |
| 1.3.12 | Self-check quiz | 1.3.12-quiz.md | 8 | 140 |
| 1.3.13 | Summary, cheat sheet and further reading | 1.3.13-summary.md | 9 | 200 |
| 1.3.14 | Answer Key | 1.3.14-answer-key.md | 10 | 700 |
| | Total | | | 6,630 |

Budgets are ceilings (course/decisions.md 2026-11-19): aim for 90-100% of each and do
not use a +10% allowance. Leave slack for review fixes: each writer lands 10-20 words
under the ceiling (Chapter 1.2 sections ended at 0-5 words of headroom and every review
fix needed a trim). Headings count as prose words in scripts/word-count.mjs, including
the `### What if we change it?`, `### Common mistakes`, `### Trade-offs` and
`### Performance, security and testing` headings; budget for them. The Answer Key is a
floor of 700 and a ceiling of 770. 1.3.10 starts at 240 (four starter files to name,
one more than Chapter 1.2's three at 220); 1.3.12 at 140 (Chapter 1.2's quiz used 136).

Rules learned from the Part 02 reviews and the Chapter 1.1 and 1.2 reviews, binding
here:

- Every core section (1.3.2-1.3.7) gives steps 6, 7, 8 and 9 of the style guide their
  own `###` subsections (`### What if we change it?` included; review 1.2 item 6).
  Step 7 has broken code with real output, symptom, diagnosis and fix. A step that does
  not apply is stated in one sentence. Write them fully the first time.
- At most 25% of a section's lines are bullets or tables. Defined terms are bold at
  their definition. One table allowed in 1.3.2 (descriptor attributes: data vs accessor
  property, defaults from a literal vs from `Object.defineProperty`), one in 1.3.5
  (`#x` vs TS `private` vs TS `readonly`: checked when, visible to `Object.keys` and
  JSON, bracket access, works through a proxy) and one in 1.3.6 (spread vs
  `structuredClone` vs JSON round trip: depth, functions, class instances, cycles,
  `undefined`).
- Every syntax form, built-in API and new word gets an inline explanation (a clause or
  a code comment) at its first use in the chapter, unless an earlier section already
  explained it (then cross-reference the section). The list, with where each first
  appears, is in "Inline explanations" below; the writer of each section checks it
  before writing and glosses anything new it introduces that is not in the list
  (including plain words such as "handler", "plugin", "snapshot", "invariant",
  "serialize", "CSV" or "API" if used).
- Terms owned by later chapters are not used without an inline explanation and a
  forward reference: "minor units" (1.4, see Money above), rounding (1.4), `typeof
  null` being `"object"` (1.4: "a historical quirk; Chapter 1.4"), `Symbol` (1.4: "a
  unique value that can also be a property key; Chapter 1.4"), coercion and
  `Symbol.toPrimitive` (1.4, not used), `Map`/`Set` (1.5), iterator/iterable,
  generators and `Symbol.iterator` (1.5: avoid; `for...of` over arrays is allowed),
  promises and `async` (1.6: avoid), error classes, `cause` and custom error
  subclasses (1.7: `class X extends Error` is not shown in this chapter even though
  classes are taught; one sentence in 1.3.4 says error subclasses are Chapter 1.7's),
  modules beyond one line (1.8), hidden classes/shapes, garbage collection and
  `WeakMap` (1.9), `any`, structural typing, narrowing, `never` (1.10), generics,
  `keyof` and utility types (1.11), type stripping, `erasableSyntaxOnly` and type
  guards (1.12: 1.3.5 may say "Node.js runs TypeScript by removing types and rejects
  syntax that would need rewriting, such as parameter properties; Chapter 1.12"),
  decorators (Chapter 5.3), test doubles (Chapter 10.2).
- Exercises that ask the reader to fix or extend existing code name a starter file
  under examples/1.3/exercises/ (review 1.1, item 10); see 1.3.10.
- Behavior claims are backed by runs whose output shows them, or by the ECMAScript
  specification (tc39.es/ecma262) or MDN in the writer's own words when they cannot be
  shown (say so). Engine internals (hidden classes, inline caches) are named with
  Chapter 1.9 only; no performance numbers.
- Part 02 consistency: Section 2.3.4 defines "immutable update" and cites "immutability,
  Chapter 1.3"; 1.3.6's definition of immutability must fit it (a value that is never
  changed after creation; changes produce new values) and cross-reference 2.3.4 for
  React's updates and structural sharing (owned there). Section 2.9.6 calls Immer's
  draft "a proxy (Chapter 1.3) that records each write"; 1.3.7 names Immer as a proxy
  user in one sentence with Section 2.9.6. Section 2.7.3 calls an error boundary "a
  class component (Chapter 1.3)"; 1.3.4 names class components in one clause with
  Section 2.7.3 (no React code). Section 2.3.4 and 2.3.6 already freeze state in tests;
  1.3.6 cross-references 2.3.6 in its testing paragraph. Section 1.1.2 promised that
  Chapter 1.3 "defines shallow and deep copies" and immutability; Section 1.2.1
  glossed "method" as "a function stored on an object; Chapter 1.3"; Sections 1.1.5
  and 1.2.3 promised classes, `#private` and "classes bring `this` back": 1.3.2 defines
  method, 1.3.4 and 1.3.5 pick up the rest with back-references.

### Inline explanations (first use in the chapter)

| Item | First use | Explanation (gist) |
| --- | --- | --- |
| property, key, value; own property | 1.3.2 | a named slot on an object; "own" means on the object itself, not inherited (inherited: 1.3.3) |
| method, method shorthand | 1.3.2 | a function stored in a property and called through the object; `describe() {}` is the shorthand (Section 1.2.4) |
| `get`/`set` syntax in literals and classes | 1.3.2 | a function that runs when the property is read / assigned |
| `[Getter]`, `[Getter/Setter]` in `console.log` | 1.3.2 | how Node prints an accessor without calling it |
| `Object.getOwnPropertyDescriptor(obj, key)` | 1.3.2 | returns the attributes of one own property |
| `Object.keys`, `JSON.stringify` | 1.3.2 | own enumerable string keys; JSON text of own enumerable properties (Section 1.2.14 for `JSON.stringify`) |
| `Object.getPrototypeOf`, `Object.setPrototypeOf` | 1.3.3 | read / replace an object's prototype (replacing is slow and discouraged; Chapter 1.9) |
| `__proto__` | 1.3.3 | a legacy accessor for the prototype; as a key in parsed JSON it is an ordinary own property |
| `Object.prototype`, `null` at the end of the chain | 1.3.3 | the default prototype of object literals; `Object.getPrototypeOf(Object.prototype)` is `null` |
| `Object.hasOwn(obj, key)`, `in` | 1.3.3 | own property only; `in` also checks the prototype chain (Section 1.1.3 introduced `in`) |
| `for...in` | 1.3.3 | loops over enumerable string keys, inherited ones included |
| `instanceof` | 1.3.3 | true when `Class.prototype` is somewhere on the object's prototype chain |
| `Object.create(proto)`, `Object.create(null)` | 1.3.3 | owned term; `null` makes an object with no prototype (a safe dictionary) |
| `any` (return of `Object.create`, `JSON.parse`) | 1.3.3 | "TypeScript does not check this value; Chapter 1.10" |
| `Record<string, unknown>` | 1.3.3 | see toolchain rules |
| `typeof x === "object" && x !== null` | 1.3.3 | `typeof null` is also `"object"` (Chapter 1.4) |
| `class`, `constructor`, `new` | 1.3.4 | owned; `new` from Section 1.2.3 |
| class field (`total = 0;`) | 1.3.4 | a property every instance gets, set before the constructor body runs |
| `this.constructor.name` (only if used) | 1.3.4 | the class the object was made by |
| `static`, static block (named only) | 1.3.4 | owned; a static block is named in one clause, not shown |
| `extends`, `super(...)`, `super.method()` | 1.3.4 | owned |
| `#field`, `#method()`, `static #x` | 1.3.5 | owned |
| `#field in obj` (brand check) | 1.3.5 | true only for objects made by this class |
| `private`, `protected`, `readonly` (TS) | 1.3.5 | owned; checked only by tsc, removed at run time |
| bracket access `obj["key"]` | 1.3.5 | reads a property by a string; TypeScript skips the `private` check for it |
| parameter property (`constructor(private x)`) | 1.3.5 | TS shorthand that writes a field; rejected by `erasableSyntaxOnly` and Node (Chapter 1.12) |
| `Object.freeze`, `Object.isFrozen` | 1.3.6 | owned; `isFrozen` reports whether an object is frozen |
| `Object.seal`, `Object.preventExtensions` | 1.3.6 | one sentence: weaker locks (no new properties; existing ones stay writable) |
| `structuredClone` | 1.3.6 | owned; `DataCloneError` named from the real output |
| `JSON.parse` | 1.3.6 | turns JSON text back into values (its result is `any`, see 1.3.3) |
| `Map` (what-if only) | 1.3.6 | "a key-value collection; Chapter 1.5" |
| recursion (deep freeze) | 1.3.6 | a function that calls itself on each nested object |
| `new Proxy(target, handler)`, handler, trap | 1.3.7 | owned; "handler" is the object holding the traps |
| `string \| symbol` key, `String(key)` | 1.3.7 | property keys can be strings or symbols (Chapter 1.4); `String` turns either into text |
| `Reflect.get/set/has/deleteProperty`, receiver | 1.3.7 | owned; receiver is the `this` a getter should see |
| `Proxy.revocable`, `revoke()` | 1.3.7 | what-if; returns `{ proxy, revoke }`; after `revoke()` every operation throws |
| `ProxyHandler<object>`, `new Proxy<T>` | 1.3.7 | see toolchain rules |
| Immer | 1.3.7 | Section 2.9.6, one sentence |
| `Reflect.set` used in tests to write through `readonly` types | 1.3.8 | "the same write a JavaScript plugin would make, without TypeScript's `readonly` check" |
| `Error` with a message | 1.3.8 | see toolchain rules |
| `util.types.isProxy` (only if used in 1.3.9) | 1.3.9 | from node:util; writer verifies on nodejs.org/api/util.html |

### 1.3.1 Why this matters, objectives and prerequisites

- File holds `# Chapter 1.3 — Objects, Prototypes, Classes & Proxies`, the
  `::: version` box (section 5), then
  `## 1.3.1 Why this matters, objectives and prerequisites`.
- Scenario (realistic, no real company named; no code): Acme Orders opens tenant
  plugins (small functions a tenant uploads to add warnings or labels to an order).
  (a) A "loyalty" plugin received the live order object to preview a discount; it
  set a line's quantity to 0 for the preview and the real order shipped short.
  (b) Default tenant settings were "frozen", yet one tenant's change to the nested
  shipping options reached every tenant (shallow freeze). (c) A support script fixed an
  order with `order["status"] = "placed"`; TypeScript's `private` did not stop it, and
  the order skipped its checks. (d) An import of tenant settings from JSON containing a
  `"__proto__"` key gave every object in the process an `isAdmin` property (prototype
  pollution). Motivates properties and accessors (1.3.2), prototypes (1.3.3), classes
  (1.3.4), private state (1.3.5), immutability (1.3.6), proxies (1.3.7) and the lab
  (1.3.8).
- Objectives (7, one line each, bare section numbers): read and set property
  attributes and write getters and setters (1.3.2); explain how lookup walks the
  prototype chain and create objects with `Object.create` (1.3.3); write classes with
  constructors, `extends`, `super` and static members (1.3.4); choose between `#x`
  and TypeScript's `private` (1.3.5); freeze objects and make shallow and deep copies
  (1.3.6); intercept operations with a Proxy and forward them with Reflect (1.3.7);
  build the Acme Orders `Order` class and a read-only view for plugins (1.3.8).
- Prerequisites: Chapter 1.1 (references and copying, Section 1.1.2; closures,
  Section 1.1.5) and Chapter 1.2 (methods and `this`, Sections 1.2.3 and 1.2.4;
  higher-order functions, Section 1.2.2), the "TypeScript you will see" box of Section
  1.1.1 (one sentence; plus: this chapter adds class syntax and TypeScript's class
  modifiers, introduced where used), Node.js 26 and the repository set up (GUIDE.md).
- Terms defined: none. Examples: none.

### 1.3.2 Properties in depth: descriptors, getters and setters

- Motivation: an API response (glossed: "the data the server sends back") was missing
  a field that the code had clearly set, and a computed total went stale because it
  was stored once instead of computed on read. Properties have more to them than a
  name and a value.
- Intuition: each property is a labeled drawer with switches on the side: can it be
  rewritten, does it show up when you list the drawers, can the switches themselves
  be changed. A getter is a drawer that is empty until you open it: opening it runs a
  function and hands you the result.
- Definitions and internals:
  - **method** (defined here; promised by Section 1.2.1): a property whose value is a
    function, called through the object (`order.describe()`), so `this` is the object
    (Section 1.2.3).
  - **property descriptor** (defined here): the record of a property's attributes. A
    data property has `value`, `writable`, `enumerable`, `configurable`; an accessor
    property has `get`, `set`, `enumerable`, `configurable`. Read with
    `Object.getOwnPropertyDescriptor` (glossed). Spec: Property Attributes (anchor
    `sec-property-attributes`, verified 2026-12-01), named once in plain words.
  - **getter/setter** (defined here; row "getter/setter (accessor property)"): `get
    totalMinor() { ... }` runs on every read; `set quantity(v) { ... }` runs on every
    assignment and can validate. A getter without a setter makes assignment throw in
    strict code (probe in section 6).
  - **`Object.defineProperty`** (defined here): creates or changes one property with
    an explicit descriptor; attributes left out default to `false` (unlike a literal or
    assignment, where all are `true`). Typical uses: non-enumerable helper properties,
    read-only constants, accessors added after creation.
  - The table (allowed): data vs accessor attributes and the two sets of defaults.
- Smallest example: examples/1.3/descriptors.mts: a line object with `sku`,
  `quantity`, `unitPriceMinor` and `get totalMinor()`; prints both descriptors (data:
  `{ value: 'MUG', writable: true, enumerable: true, configurable: true }`; accessor:
  `get: [Function: get totalMinor], set: undefined`), the object (`totalMinor:
  [Getter]`), and the total before and after changing `quantity` (computed on read).
- Realistic: examples/1.3/line-accessors.mts: an Acme Orders line made by a factory
  function (classes come in 1.3.4) with a `quantity` setter that throws `RangeError`
  for non-positive or non-integer values (`Number.isInteger`, Section 1.1.7) and a
  `totalMinor` getter; valid and invalid assignments printed via `try`/`catch`.
- What-ifs: `Object.defineProperty(order, "internalNote", { value: "vip" })`: the
  property exists but `Object.keys` and `JSON.stringify` skip it and assignment throws
  `TypeError: Cannot assign to read only property 'internalNote' of object
  '#<Object>'` (probe pattern in section 6); adding `enumerable: true` shows it again.
- Mistakes (step 7): the missing-field bug: a property added with
  `Object.defineProperty` and no `enumerable: true` is absent from the response JSON
  (symptom: `{"id":"A-1"}`); diagnosis: `Object.getOwnPropertyDescriptor` shows
  `enumerable: false`; fix: set the attributes explicitly or use plain assignment.
  Second, shorter: assigning to a getter-only property throws `TypeError: Cannot set
  property totalMinor of #<Object> which has only a getter` (probe).
- Trade-offs: getters for derived values that must never go stale vs storing the value
  (cost per read, surprising work behind a property read; opinion: keep getters cheap
  and side-effect free, Section 1.2.5); `defineProperty` is for library-level control,
  rarely for application code.
- Performance/security/testing: a getter runs on every read (no numbers; Chapter 1.9
  for engine costs); security: non-enumerable does not mean hidden (anyone can read
  it by name; secrets need real privacy, 1.3.5); testing: test the setter's rejection
  path and that serialized output contains the fields you expect.
- Terms defined: method; property descriptor; getter/setter (accessor property);
  `Object.defineProperty`.
- Examples: descriptors.mts, line-accessors.mts, define-hidden.mts (writer may merge
  into descriptors.mts; logs).

### 1.3.3 Prototypes and the prototype chain

- Motivation: a thousand order objects each carrying their own copy of every method;
  and code that asks "does this object have `toString`?" and gets a surprising yes.
  Objects can share behavior through a link instead of copies.
- Intuition: each object has a "see also" note pointing at another object. When you
  ask for a property it does not have, JavaScript follows the note, then that object's
  note, until it finds the property or runs out of notes.
- Definitions and internals:
  - **prototype** (defined here): the object another object links to for properties
    it does not have itself; read with `Object.getPrototypeOf` (glossed). Every
    function made with `function` (and every class, 1.3.4) has a `prototype` property
    that becomes the prototype of objects made with `new` (one paragraph; links
    Section 1.2.3's `new` rule and `Function.prototype` for `call`/`apply`/`bind`).
  - **prototype chain** (defined here): the sequence of prototypes a lookup follows,
    ending at `Object.prototype` and then `null`. Reads walk the chain; writes create
    or change an own property on the object itself (shadowing the inherited one,
    Section 1.1.4's word reused for properties). Spec: OrdinaryGet (anchor
    `sec-ordinaryget`) in plain words. `Object.hasOwn` vs `in` vs `for...in` (glossed;
    one paragraph). `instanceof` (glossed; row allowed) checks the chain.
  - **`Object.create`** (defined here): makes a new object whose prototype is the
    argument; `Object.create(null)` has no prototype at all (`"toString" in {}` is
    `true`, in the null-prototype object `false`, probe). TypeScript types the result
    `any` (glossed).
- Figure 1.3.1 (diagram): `mug` -> `productMethods` -> `Object.prototype` -> `null`,
  with own properties in each box and a lookup arrow for `mug.describe` and
  `mug.toString`.
- Smallest example: examples/1.3/prototype-chain.mts: `productMethods` with
  `describe(this: Product)` (Section 1.2.3), `mug = Object.create(productMethods)`;
  prints `I am Mug true false true` for describe, prototype identity, `hasOwn`, `in`
  (probe), `Object.getPrototypeOf(Object.prototype)` as `null`, and `for...in` listing
  `name` then `describe` while `Object.keys` lists only `name`.
- Realistic: examples/1.3/shared-methods.mts: 3 order objects created from one
  prototype of order methods (`totalMinor()`, `describe()`); shows methods are shared
  (`a.describe === b.describe` is `true`) while data is own; shadowing a method on one
  object changes only that object.
- What-ifs: deleting the own shadowing property lets the inherited one show through
  again; changing the prototype after creation affects every object linked to it
  (both printed).
- Mistakes (step 7): mutable state on the prototype: `const cartProto = { lines: [] }`
  (an array stored on the shared prototype); two carts made with `Object.create`
  push into the same array (symptom: the second cart shows the first cart's lines;
  writer probes); diagnosis: `Object.hasOwn(cart, "lines")` is `false`; fix: give
  each object its own data (a factory that sets `lines` as an own property), keep only
  methods on the prototype.
- Trade-offs: prototypes share methods cheaply; closures (Section 1.1.5) give
  privacy but a function per object (Section 1.1.5 named this cost); classes (1.3.4)
  are the usual way to write prototypes today. `Object.setPrototypeOf` after creation:
  avoid (slow, Chapter 1.9; one sentence).
- Performance/security/testing: lookup walks the chain (engines cache it, Chapter
  1.9, no numbers); security: **prototype pollution** (row allowed; defined here as
  "writing to a shared prototype, usually `Object.prototype`, through attacker
  controlled keys, so every object inherits the value"): a recursive `merge` of parsed
  JSON with a `"__proto__"` key makes `({}).isAdmin` true (probe: examples/1.3/
  pollution.mts printed `[ '__proto__' ]` for the parsed keys and `isAdmin true`);
  defenses: skip `__proto__`, `constructor` and `prototype` keys, merge into
  `Object.create(null)` objects, validate input at the boundary (Chapter 1.12); the fix
  is run and prints `isAdmin undefined` (writer probes). Testing: a regression test
  with the `__proto__` payload.
- Terms defined: prototype; prototype chain; `Object.create`; (allowed rows)
  prototype pollution, `instanceof`.
- Examples: prototype-chain.mts, shared-methods.mts, shared-state-proto.mts,
  pollution.mts.

### 1.3.4 Classes: constructors, inheritance and static members

- Motivation: Sections 1.3.2 and 1.3.3 built orders from factories and prototypes by
  hand; real code wants one declaration that sets up data, methods, validation and
  shared constants together. Section 1.2.3 promised "classes bring `this` back".
- Intuition: a class is a cookie cutter plus a recipe card. The constructor shapes each
  new cookie (own data); the methods are on one shared recipe card (the prototype);
  static members belong to the cutter itself, not to any cookie.
- Definitions and internals:
  - **class** (defined here; row "class (constructor, fields, methods)"): `class
    Order { ... }` creates a constructor function (`typeof Order` prints `function`,
    probe) whose `prototype` holds the methods and accessors (non-enumerable, probe:
    `Object.getOwnPropertyNames(Line.prototype)` printed `[ 'constructor', 'quantity',
    'describe' ]`); `new Order(...)` creates the object, runs field initializers, then
    the constructor body. Differences from a plain function: calling without `new`
    throws `TypeError: Class constructor Line cannot be invoked without 'new'` (probe);
    class bodies are always strict; a class declaration is not usable before its line
    (temporal dead zone, Section 1.1.3). Fields: TypeScript requires declared fields
    (`readonly id: string;`). Getters/setters from 1.3.2 work in classes. Methods are
    still regular functions, so a method passed as a callback loses `this` (Section
    1.2.3; one sentence, no new example). Spec: Class Definitions (anchor
    `sec-class-definitions`).
  - **`extends`/`super`** (defined here): `class Child extends Base` links
    `Child.prototype` to `Base.prototype` (and `Child` to `Base` for statics, probe:
    `Object.getPrototypeOf(Child) === Base` printed `true`); a derived constructor must
    call `super(...)` before using `this`; `super.method()` calls the parent's version
    of an overridden method (probe: `child + base hello`). One sentence: error
    subclasses (`extends Error`) are Chapter 1.7's; class components (Section 2.7.3)
    are classes too.
  - **static members** (defined here): `static readonly MAX_LINES = 50` and `static
    from(...)` live on the class, not on instances; inherited by subclasses; typical
    uses: constants, factory methods, counters. Static blocks named in one clause.
- Smallest example: examples/1.3/class-basics.mts: a `Line` class (fields, constructor,
  getter, method, a static counter); prints the instance (`Line { sku: 'MUG' }`
  style; the text explains Node prints the class name before the braces), `typeof`,
  prototype method names, `instanceof`, the static counter.
- Realistic: examples/1.3/shipping-rules.mts: a base `ShippingRule` with
  `quote(subtotalMinor)` and a `describe()` method; subclasses `FlatShipping` and
  `FreeOver` (fixed amounts, cents) overriding `quote` and calling `super.describe()`;
  an array of rules priced in one loop (polymorphism, glossed: "one call, different
  behavior per class"). `static flat(feeMinor)` as a named factory.
- What-ifs: calling `Line("MUG")` without `new` (caught TypeError); forgetting to
  override: the base method runs (printed); a static member read through an instance
  is `undefined` (TypeScript also rejects it: writer probes the TS error code in
  broken/ and shows it or drops it).
- Mistakes (step 7): using `this` before `super()` in a derived constructor:
  examples/1.3/broken/this-before-super.mts gives `TS17009: 'super' must be called
  before accessing 'this' in the constructor of a derived class.` (probe) and, run
  with Node, `ReferenceError: Must call super constructor in derived class before
  accessing 'this' or returning from derived constructor` (probe); diagnosis: read
  the constructor top-down; fix: call `super(...)` first. First broken/ use in the
  chapter if 1.3.2 has none: explain broken/, grep and fold (toolchain rules).
- Trade-offs: inheritance vs composition (opinion with reason: one level of
  `extends` for a true "is a" with shared behavior; prefer composing small objects or
  functions, Section 1.2.6, over deep hierarchies; a base class change ripples to every
  subclass); classes vs factory functions with closures (Section 1.1.5: classes share
  methods via the prototype and work with `instanceof`; closures give privacy without
  `#x` and never lose `this`). Arrow-function class fields (`handle = () => ...`)
  keep `this` but create one function per instance (one sentence, links 1.2.4).
- Performance/security/testing: methods on the prototype are shared, fields are per
  instance (no numbers; object shapes are Chapter 1.9); security: nothing specific
  beyond 1.3.3 (one sentence); testing: test behavior through the public methods, not
  the hierarchy; a subclass test reuses the base class tests.
- Terms defined: class; `extends`/`super`; static members.
- Examples: class-basics.mts, shipping-rules.mts, broken/this-before-super.mts,
  broken/tsconfig.json (if not created in 1.3.2).

### 1.3.5 Private state: #private fields and TypeScript modifiers

- Motivation: the scenario's support script: `order["status"] = "placed"` compiled
  and ran although `status` was marked `private`. Who enforces privacy, and when?
- Intuition: TypeScript's `private` is a "staff only" sign: the compiler reads it,
  nobody at run time does. `#x` is a locked room: the engine itself refuses entry to
  any code outside the class body.
- Definitions and internals:
  - **private fields (`#x`)** (defined here; row covers `#field`, `#method()`, `static
    #x` and the brand check): names starting with `#` exist only inside the class
    body; outside code cannot read, write or even list them (`Object.keys`,
    `JSON.stringify` and `console.log` do not show them, probe: `Object.keys(l)` printed
    `[ 'sku' ]`, `JSON.stringify` `{"sku":"MUG"}`). Writing `h.#n` outside the class is
    a syntax error (tsc `TS18013`, probe; Node `SyntaxError: Private field '#n' must be
    declared in an enclosing class`, probe). `#field in obj` (glossed) is a brand check
    (probe: `true` for an instance, `false` for `{}`). Spec: PrivateElement (anchor
    `sec-privateelement-specification-type`) in plain words.
  - **TS `private`/`protected`/`readonly` vs `#x`** (defined here; one row):
    `private` (only inside the class), `protected` (also in subclasses), `readonly`
    (assign only in the declaration or constructor) are checked by tsc and erased at
    run time; bracket access skips the `private` check (probe: `s["reserved"] = -5`
    compiles; `s.reserved = 5` gives `TS2341: Property 'reserved' is private and only
    accessible within class 'Stock'.`; writing `s.sku` gives `TS2540: Cannot assign to
    'sku' because it is a read-only property.`). The TypeScript handbook's "Caveats"
    under Classes states the bracket-notation escape (fetched 2026-12-01).
  - The table (allowed): `#x` vs `private` vs `readonly`.
  - Parameter properties (glossed) are not used: `constructor(private readonly sku:
    string)` gives `TS1294: This syntax is not allowed when 'erasableSyntaxOnly' is
    enabled.` and Node prints `SyntaxError [ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX]:
    TypeScript parameter property is not supported in strip-only mode` (both probed,
    examples/1.3/broken/param-properties.mts; Chapter 1.12 explains why; one sentence
    each, this is the "what if" with an uncaught trace trimmed).
- Smallest example: examples/1.3/private-fields.mts: a `Counter`-sized class with
  `#count`, a getter and `increment()`; prints the instance, `Object.keys`, JSON,
  `#count in` checks.
- Realistic: examples/1.3/stock.mts: an Acme Orders `Stock` class with `#onHand`,
  `#reserved`, `reserve(quantity)` validating against available stock (`RangeError`),
  a private method `#check(quantity)`, a `static #created` counter read through a
  static getter; prints available stock after valid and invalid reservations.
- What-ifs: parameter properties (above); `protected` member used in a subclass
  (compiles) and from outside (writer probes the TS error code and shows it in
  broken/ or drops it).
- Mistakes (step 7): examples/1.3/broken/ts-private-bypass.mts (in broken/ only because
  it also shows the TS2341 line): `Stock` with TS `private reserved`; a script writes
  `stock["reserved"] = -5` (compiles) and `available()` reports more than is on hand
  (writer probes the printed number); diagnosis: grep for bracket access, remember
  `private` is erased; fix: `#reserved` plus a validating method; a runnable fixed copy
  examples/1.3/stock-private.mts prints the correct number (or reuse stock.mts).
- Trade-offs: `#x` for invariants that must hold at run time (domain objects, library
  internals); TS `private` costs nothing at run time and allows test access by bracket
  (opinion: prefer `#x` in domain classes; `readonly` for public data that must not
  be reassigned; neither makes nested objects immutable, 1.3.6). `#x` does not work
  through a proxy (1.3.7) and is invisible to `structuredClone` (1.3.6): forward
  references, one clause each.
- Performance/security/testing: no meaningful difference for application code (one
  sentence, no numbers); security: `#x` is real encapsulation inside one process, not
  a security boundary against code running with the same privileges (one sentence);
  testing: test private logic through public methods; do not export internals just
  for tests.
- Terms defined: private fields (`#x`); TS `private`/`protected`/`readonly` vs `#x`;
  (allowed row) brand check.
- Examples: private-fields.mts, stock.mts, broken/ts-private-bypass.mts,
  broken/param-properties.mts, broken/hash-outside.mts (writer may merge the two
  error demos into one broken/ file; logs).

### 1.3.6 Immutability: Object.freeze, shallow and deep copies

- Motivation: the scenario's "frozen" tenant defaults leaking a nested change; Section
  1.1.2's shared `channels` array; React's rule never to mutate state (Section 2.3.4).
- Intuition: freezing is laminating the top page of a binder: you cannot write on that
  page, but the pages clipped behind it are still paper. A shallow copy is a new binder
  with the same clipped pages; a deep copy photocopies every page.
- Definitions and internals:
  - **immutability** (defined here): treating a value as never changing after it is
    created; every change produces a new value. A design rule enforced by convention,
    by types (`readonly`, `as const`: compile time only), or at run time
    (`Object.freeze`). Compatible with Section 2.3.4 (immutable update and structural
    sharing stay there; cross-reference).
  - **`Object.freeze` (shallow)** (defined here): makes every own property
    non-writable and non-configurable and stops new properties (descriptor view,
    Section 1.3.2); returns the same object; writes then throw in strict code (probe:
    `TypeError: Cannot assign to read only property 'rate' of object '#<Object>'`,
    arrays: `TypeError: Cannot add property 2, object is not extensible`). Shallow:
    nested objects stay writable (probe: `99 true false`). `Object.isFrozen` glossed;
    `seal`/`preventExtensions` one sentence. Spec: `Object.freeze` (anchor
    `sec-object.freeze`).
  - **shallow vs deep copy** (defined here; one row): a shallow copy (spread,
    `Object.assign` named, `[...array]`) makes a new outer object whose properties hold
    the same references (Section 1.1.2); a deep copy duplicates nested objects too.
  - **`structuredClone`** (defined here): the built-in deep copy (structured clone
    algorithm; a global in Node.js and browsers); copies nested objects, arrays, `Map`
    (what-if), and cycles (probe: `cc.self === cc` printed `true`); throws
    `DataCloneError: () => 1 could not be cloned.` for functions (probe); copies class
    instances as plain objects: prototype, methods and `#x` fields are lost (probe:
    `{ sku: 'MUG' } false`). The JSON round trip (`JSON.parse(JSON.stringify(x))`)
    drops `undefined` and functions, turns a `Map` into `{}` and throws on cycles
    (probe: `{ b: 1, m: {} }`; `TypeError: Converting circular structure to JSON`,
    first line only). The table (allowed).
  - A `deepFreeze(value: unknown): void` helper (recursion, glossed) as the realistic
    example; deep freezing is not the same as deep copying (one sentence).
- Smallest example: examples/1.3/freeze-shallow.mts: freeze a settings object, catch
  the top-level write, show the nested write succeeding, `Object.isFrozen` on both
  levels.
- Realistic: examples/1.3/tenant-defaults.mts: Acme Orders tenant defaults
  (`currency`, `shipping: { feeMinor, freeFromMinor }`, `channels` array); each tenant
  gets `structuredClone(defaults)`; `deepFreeze(defaults)` so an accidental write
  throws; prints one tenant's change not reaching the defaults or another tenant.
- What-ifs: `structuredClone` of a class instance (prototype lost) and of a function
  (DataCloneError); JSON round trip on the same value (table rows backed by
  examples/1.3/copy-compare.mts).
- Mistakes (step 7): shallow freeze trusted as deep: examples/1.3/broken/
  shallow-freeze.mts: tsc reports `TS2540` only for the top-level write, not the
  nested one (probe); Node runs the nested write silently (probe); symptom: one
  tenant's change visible to all; diagnosis: `Object.isFrozen(defaults.shipping)` is
  `false`; fix: `deepFreeze`, or copy per tenant with `structuredClone`.
- Trade-offs: freeze in development and tests to catch mutations vs the cost in hot
  paths (opinion: freeze shared defaults and fixtures; copy at ownership boundaries;
  use immutable updates with structural sharing, Section 2.3.4, instead of deep copies
  of large state); `readonly`/`as const` cost nothing but vanish at run time.
- Performance/security/testing: a deep copy costs time and memory proportional to the
  size of the value (no numbers; Chapter 1.9); freezing `Object.prototype` as a
  hardening step against pollution (named in one sentence, links 1.3.3, not run);
  testing: freeze test fixtures so any mutation fails loudly (Section 2.3.6 does this
  for the cart reducer).
- Terms defined: immutability; `Object.freeze` (shallow); shallow vs deep copy;
  `structuredClone`.
- Examples: freeze-shallow.mts, tenant-defaults.mts, copy-compare.mts,
  broken/shallow-freeze.mts.

### 1.3.7 Proxies, Reflect and traps

- Motivation: the scenario's plugin: the plugin needs to read an order but must never
  change it, while Acme Orders' own code keeps changing it freely. Freezing would stop
  both (1.3.6). We need an object that stands in front of another and decides, per
  operation, what happens.
- Intuition: a proxy is a receptionist in front of an office: every request (read this,
  write that, delete, list) goes to the receptionist, who may pass it through, change
  it, record it or refuse it. Reflect is the receptionist's "just do what was asked"
  button.
- Definitions and internals:
  - **Proxy** (defined here; row includes invariants and `Proxy.revocable`):
    `new Proxy(target, handler)` returns an object whose basic operations (get, set,
    has, deleteProperty, ownKeys, getOwnPropertyDescriptor, defineProperty,
    getPrototypeOf, setPrototypeOf, apply, construct and the rest) go to the handler
    (glossed) when it defines a trap for them, and to the target otherwise (probe:
    `Object.keys(new Proxy({ a: 1 }, {}))` printed `[ 'a' ]`). Invariants: a trap may
    not lie about a non-configurable, non-writable property of the target (the engine
    throws; used in the clinic). Spec: Proxy object internal methods (anchors
    `sec-proxy-object-internal-methods-and-internal-slots`,
    `sec-invariants-of-the-essential-internal-methods`).
  - **trap** (defined here): a handler method that intercepts one operation, e.g.
    `get(target, key, receiver)`; keys are `string | symbol` (glossed).
  - **Reflect** (defined here): an object with one function per trap
    (`Reflect.get`, `Reflect.set`, ...) that performs the default operation and
    returns a result (`Reflect.set` returns `false` instead of throwing). Use it in
    traps to forward correctly; the receiver argument keeps getters seeing the proxy as
    `this` (probe: a getter `double` reading `this.base` through a proxy that changes
    `base` printed `20` with `Reflect.get(t, k, r)` and `4` with `t[k]`). Spec: The
    Reflect Object (anchor `sec-reflect-object`).
  - Where proxies are used: Immer's drafts (Section 2.9.6, one sentence), validation,
    logging, read-only views (the lab). Inspecting a proxy with `console.log` prints
    `Proxy({ ... })` and runs no trap (probe; one sentence).
  - TypeScript: `ProxyHandler<object>` and `new Proxy<Settings>(...)` (glossed per
    toolchain rules).
- Smallest example: examples/1.3/logging-proxy.mts: a `get` trap that logs each key
  and forwards with `Reflect.get`; reading `sku` prints `get sku` then `MUG` (probe).
- Realistic: examples/1.3/validated-settings.mts: tenant settings behind a `set` trap
  that accepts only non-negative integer cents for keys ending in `Minor` and throws
  `RangeError` otherwise (forwarding with `Reflect.set`); prints a valid change and a
  rejected one.
- What-ifs: a `set` trap that returns nothing: the assignment throws `TypeError:
  'set' on proxy: trap returned falsish for property 'status'` and `Reflect.set`
  returns `false` (probe); `Proxy.revocable` (glossed) then `revoke()`: `TypeError:
  Cannot perform 'get' on a proxy that has been revoked` (probe).
- Mistakes (step 7): a proxy in front of a class instance with `#x` fields: a method
  or getter that reads `this.#quantity` throws `TypeError: Cannot read private member
  #quantity from an object whose class did not declare it` (probe), because `this` is
  the proxy, not the instance; public fields still work (`MUG`, probe). Diagnosis: the
  error names a private member and the call went through a proxy; fix: proxy a plain
  data snapshot instead of the instance (the lab's design), or have the `get` trap
  bind methods to the target (named, with its cost: plugins could then call mutating
  methods). MDN's Private elements or Proxy page documents this; writer cites it.
- Trade-offs: proxies make ordinary-looking code do unexpected work (hard to debug;
  opinion: use them in libraries and at boundaries, not for everyday domain logic);
  alternatives: getters (1.3.2), freezing (1.3.6), copies, explicit methods.
- Performance/security/testing: every trapped operation is a function call (slower
  than plain property access; no numbers; Chapter 1.9); security: a read-only proxy
  limits what a plugin can change through that object, but the plugin's code still
  runs with full privileges in the process (Section 1.2.2's callback sentence); real
  isolation needs a separate process (named only, no chapter claim unless the writer
  finds the owning chapter in course/outline.md); testing: test each trap through
  the operations users perform (assignment, `delete`, `in`, `Object.keys`), plus the
  invariant case.
- Terms defined: Proxy; trap; Reflect.
- Examples: logging-proxy.mts, validated-settings.mts, proxy-what-ifs.mts,
  proxy-private.mts (the step 7 broken code runs, so it lives in examples/1.3/, not
  broken/; it prints the caught TypeError and the fixed snapshot version).

### 1.3.8 Guided lab: the Order class and a read-only view for plugins

- Matches part-01.md section 6 row 1.3: creates acme-orders/src/orders/order.mts,
  src/lib/read-only-view.mts and their tests; needs Chapter 1.1's test setup and
  Chapter 1.2's pricing.mts (`subtotalOf`, `PricedLine`). Nothing under
  acme-orders/web/ is touched; no package.json or tsconfig change.
- Steps (each with code and real output): (1) the problem in prose: plugins were
  handed the live order (scenario a); (2) the `Order` class with private state,
  getters, invariants and a static limit; (3) its tests; (4) the read-only handler in
  src/lib/ and its tests; (5) `runPlugin`: snapshot plus proxy, and why not a proxy of
  the instance (private fields, Section 1.3.7; plugins must not reach `place()`);
  (6) `npm test` and `npm run typecheck` in acme-orders/ (real output; count rises
  from 125, the count after Chapter 1.2, by the new tests; durations vary).
- API (prototype-verified shape, section 6; the writer may refine names and logs
  changes):
  - src/orders/order.mts: `export type OrderStatus = "draft" | "placed" |
    "cancelled";` `export interface OrderSnapshot { readonly id; readonly tenantId;
    readonly status: OrderStatus; readonly lines: readonly PricedLine[]; readonly
    subtotalMinor }`. `export class Order` with `static readonly MAX_LINES = 50`,
    public TS-`readonly` fields `id` and `tenantId` (set in the constructor; no
    parameter properties), private `#status: OrderStatus = "draft"` and
    `#lines: PricedLine[] = []`, getters `status`, `lines` (returns copies of the
    lines, so callers cannot reach the private array), `subtotalMinor` (via
    `subtotalOf`, Section 1.2.8), methods `addLine(line)` (draft only; quantity a
    positive integer, else `RangeError`; price checked by `subtotalOf([line])`; at
    most `Order.MAX_LINES` lines, else `RangeError`; stores a copy), `place()` (draft
    only; no lines throws `Error("order A-1002 has no lines")`), `cancel()`
    (idempotent: glossed "calling it twice has the same effect as once", Section
    1.2.5), `snapshot(): OrderSnapshot` (fresh plain data, not frozen: freezing it
    would break the view's `get` trap, clinic item 1), private method
    `#assertDraft(action)` throwing `Error("cannot add a line: order A-1001 is
    placed")`. `export type OrderPlugin = (order: OrderSnapshot) => readonly
    string[];` `export function runPlugin(order: Order, plugin: OrderPlugin):
    readonly string[]` creates `new Proxy<OrderSnapshot>(order.snapshot(),
    readOnlyHandler)` and calls the plugin with it.
  - src/lib/read-only-view.mts: `export const readOnlyHandler: ProxyHandler<object>`:
    `get` forwards with `Reflect.get` and wraps object values in a new proxy with the
    same handler (deep); `set`, `deleteProperty`, `defineProperty` come from a
    higher-order `refuse(action)` (Section 1.2.2) returning a trap annotated
    `: boolean` that throws `TypeError("read-only view: cannot set status")`;
    `setPrototypeOf` throws too. No cache: each read of a nested object makes a new
    proxy, so `view.lines !== view.lines` (stated; a cache keyed by object needs
    `WeakMap`, Chapter 1.9). The handler is untyped about the target, which is why
    order.mts passes the type argument; a generic `readOnlyView<T>` is left to the
    Chapter 1.11 planner (note, not a Part plan change).
  - Tests, order.test.mts (6): a new order is a draft and `Object.keys` shows only
    `id` and `tenantId`; 3 x 2000 gives `subtotalMinor` 6000 and `lines` returns a new
    array each time; quantity 0 and price -1 throw `RangeError` and leave the subtotal
    at 6000; after `place()`, `addLine` throws the "is placed" message and an empty
    order cannot be placed; a cancelled order cannot be placed; the 51st line throws
    `RangeError`. Plus plugin tests (in order.test.mts or a separate file, writer
    decides): a plugin reads through the view (`JSON.stringify(view)` equals
    `JSON.stringify(order.snapshot())`); writes refused at top level and nested
    (`Reflect.set(view, "status", "placed")`, `Reflect.set(firstLine, "quantity",
    0)` with `firstLine` checked for `undefined`, glossed: `noUncheckedIndexedAccess`
    makes `lines[0]` possibly `undefined`, Chapter 1.12), `Reflect.deleteProperty`
    refused; the order is unchanged afterwards.
  - read-only-view.test.mts (optional, writer decides; logs): the handler on a plain
    nested object, including that `Object.freeze(view)` throws (probe: `cannot define
    status`) and that the owner can still change the target and the view sees it
    (the view vs freeze point).
- The text says what this lab does not solve: the plugin still runs with full
  privileges (1.3.7); states are strings checked at run time, and Chapter 1.10 turns
  the lifecycle into a discriminated union; plain `Error` messages become coded error
  classes in Chapter 1.7; amounts become `Money` in Chapter 1.4. Two or three
  sentences.
- Terms defined: none.

### 1.3.9 Common mistakes and debugging clinic

- New material only (core sections own: hidden non-enumerable property, getter-only
  assignment, mutable state on a prototype, `this` before `super()`, TS `private`
  bypass, shallow freeze, proxy over private fields, falsish `set` trap). Each with
  broken code, real output, symptom, diagnosis, fix:
  1. A deep read-only proxy over a frozen object: the `get` trap returns a new proxy
     for a non-writable, non-configurable property, so the engine throws `TypeError:
     'get' on proxy: property 'lines' is a read-only and non-configurable data
     property on the proxy target but the proxy did not return its actual value
     (expected '[object Array]' but got '[object Array]')` (probe; the confusing
     "expected X but got X" is explained: both are arrays, but not the same one).
     Fix: proxy an unfrozen snapshot (the lab's choice) or return the real value for
     frozen properties (examples/1.3/clinic-freeze-proxy.mts).
  2. A setter that assigns to itself (`set quantity(v) { this.quantity = v; }`)
     recurses until `RangeError: Maximum call stack size exceeded` (writer probes);
     fix: store in a differently named field (`#quantity`)
     (examples/1.3/clinic-setter-recursion.mts).
  3. `structuredClone` or a JSON round trip of a class instance, then calling a
     method: TypeScript still types the copy as the class (the copy's type is the
     input's), so `copy.describe()` compiles and throws `TypeError:
     copy.describe is not a function` (writer probes the exact message); fix: give
     the class a `clone()` method or a static factory from plain data
     (examples/1.3/clinic-clone-class.mts; Challenge 2 builds on it).
  4. Debugging method: print `Object.getOwnPropertyDescriptor` for a property that
     behaves oddly; walk `Object.getPrototypeOf` in a loop to see where a property
     comes from; check `Object.isFrozen` per level; `console.log` shows `Proxy(...)`
     and `[Getter]`, and `util.types.isProxy` from node:util tells a proxy apart
     (only if verified on nodejs.org/api/util.html); for private-member errors, ask
     "is `this` a proxy?".
- Examples: clinic-freeze-proxy.mts, clinic-setter-recursion.mts,
  clinic-clone-class.mts (writer may rename; logs).
- Terms defined: none.

### 1.3.10 Exercises

- Six exercises, two per tier, in prose inside `::: exercise` callouts (no code or
  output in the section); solutions in 1.3.14, files in examples/1.3/solutions/
  (self-contained; tests run with `node --test`). Every exercise that fixes or extends
  given code names its starter file in examples/1.3/exercises/ and tells the reader to
  copy it into solutions/. Starter files are type-checked by typecheck:examples, run,
  and print the buggy behavior the Answer Key shows.
  - Guided 1 (fix): tenant defaults frozen with `Object.freeze`, yet a tenant's write to
    `defaults.shipping.feeMinor` succeeds; write `deepFreeze` so it throws, and print
    the caught error. Starter: examples/1.3/exercises/ex-shallow-freeze.mts (prints
    the leaked fee); solution ex-shallow-freeze.mts.
  - Guided 2 (fix): a `Stock` class with TypeScript `private reserved`; a script's
    bracket write makes `available()` exceed stock; convert to `#reserved` with a
    validating `reserve(quantity)`. Starter: examples/1.3/exercises/ex-private-stock.mts
    (prints the wrong availability); solution ex-private-stock.mts.
  - Independent 1 (write): a `LineItem` class with a `quantity` accessor whose setter
    rejects non-positive and non-integer values (`RangeError`), a `totalMinor` getter
    and a `static of(sku, quantity, unitPriceMinor)` factory, plus tests
    (ex-line-item.mts + ex-line-item.test.mts). No starter.
  - Independent 2 (write): `recordChanges(draft)` returning `{ proxy, changes }`, where
    the proxy's `set` trap appends `"set quantity = 3"`-style strings to `changes` and
    forwards with `Reflect.set` (a tiny version of Immer's draft, Section 2.9.6), with
    tests; concrete types (`interface CartDraft`), no generics (ex-record-changes.mts +
    test). No starter.
  - Challenge 1 (extend): make a deep read-only view revocable: after the plugin
    returns, every proxy the session created (root and nested) is revoked, so a plugin
    that kept a reference cannot read later. Starter:
    examples/1.3/exercises/ex-revocable-view.mts (a copy of the 1.3.7-style read-only
    handler and a plugin that stores the view and reads it later; prints the late
    read succeeding); solution ex-revocable-view.mts + test (`Proxy.revocable`, an
    array of `revoke` functions; no `WeakMap`).
  - Challenge 2 (extend): a `Cart` class with `#lines`; `structuredClone(cart)` loses
    the class. Add `clone()` (a new `Cart` with its own copy of the lines) and a
    `static fromLines(lines)`; tests prove the clone is a `Cart`, has equal lines, and
    changing one does not change the other. Starter:
    examples/1.3/exercises/ex-clone-cart.mts (prints `instanceof Cart: false` and the
    caught `TypeError`); solution ex-clone-cart.mts + test.
- Exercise solution notes for 1.3.14 are recorded in this plan by the 1.3.10 writer
  (each solution probed with a throwaway run; starter files kept).

### 1.3.11 Interview questions

- 10 questions in `::: interview` callouts: bold numbered question, model answer, one
  follow-up question; follow-up answers (2-3 sentences) in 1.3.14. Ceiling 1,000
  prose words including the heading and the "Follow-up notes" line. Length plan
  (lesson of 1.2.11, decisions 2026-12-01): question text at most 12 words, model
  answers 72-78 words, follow-ups at most 6 words, so ten callouts total about 960-980
  words. Questions:
  1. How does property lookup work along the prototype chain?
  2. Is `class` only syntax over prototypes? What really differs?
  3. `#private` fields or TypeScript `private`: which, and why?
  4. What are property descriptors, and when do you write getters?
  5. Is `Object.freeze` deep? How do you make data truly immutable?
  6. Shallow vs deep copy: `structuredClone` or a JSON round trip?
  7. When do you use inheritance, and when composition?
  8. What is a Proxy, and why forward with Reflect?
  9. Why does a proxy break a class with private fields?
  10. What is prototype pollution, and how do you prevent it?
- No new examples; answers cite the chapter's example files by name. Follow-up notes
  for 1.3.14 are recorded in this plan under "Interview follow-up notes".

### 1.3.12 Self-check quiz

- 9 numbered short-answer questions, no answers here. 3 "what does this print"
  questions with code in examples/1.3/quiz/: q1-shadowing.mts (an own property
  shadows a prototype property; after `delete`, the inherited value shows again);
  q4-shallow-freeze.mts (a frozen outer object, a nested write, then a spread copy's
  nested write); q7-proxy-get.mts (a `get` trap with a fallback value, read with
  `.` and checked with `in`, which has no `has` trap). Shown without output; real
  output and answer notes recorded in this plan under "Quiz answer notes". Other
  questions cover `Object.defineProperty` defaults, class vs function declaration
  before its line (TDZ), `#x` vs `private` with bracket access, `structuredClone` of
  a class instance, `Reflect.get`'s receiver, and the pollution guard. No money
  percentages.

### 1.3.13 Summary, cheat sheet and further reading

- Summary paragraph of 1.3.2-1.3.8.
- Cheat sheet: one runnable, type-checked file examples/1.3/cheat-sheet.mts whose
  comments state the rules (descriptors: literal defaults true, `defineProperty`
  defaults false; getters compute on read; lookup walks the chain, writes are own;
  `Object.create(null)` for dictionaries; class = constructor + prototype methods,
  `super()` before `this`; statics live on the class; `#x` enforced at run time,
  `private` only by tsc; freeze is shallow; spread is shallow, `structuredClone` is
  deep but drops classes; proxies intercept, Reflect forwards, private fields do not
  pass through a proxy), with real output. It copies (not imports) any helper it
  needs from earlier files.
- Further reading (fetch each on the day; list only pages that load; at most eight
  bullets; official docs and primary sources only): MDN "Inheritance and the
  prototype chain", Classes, Private elements, `Object.defineProperty`,
  `Object.freeze`, `structuredClone`, Proxy (and Reflect or the "Meta programming"
  guide if room); ECMAScript Proxy object internal methods; TypeScript handbook
  Classes (member visibility and its Caveats). URLs in section 6.

### 1.3.14 Answer Key

- 700-770 prose words: 9 quiz answers with explanations (quiz files re-run, output
  must match the plan notes), all six exercise solutions with real output (files in
  examples/1.3/solutions/; the four starters named), 10 interview follow-up answers of
  2-3 sentences each. Insert code and output by script from the files and real runs.
  Six solutions with four starters will not fit in full: show each solution's key
  lines with a `// excerpt:` header that is a verbatim substring of the file, and the
  full test output; say the full files are in examples/1.3/solutions/.

## 2. Terms

Owned by this chapter (part-01.md section 3), with the defining section:

| Term | Section |
| --- | --- |
| property descriptor | 1.3.2 |
| getter/setter (accessor property) | 1.3.2 |
| `Object.defineProperty` | 1.3.2 |
| prototype | 1.3.3 |
| prototype chain | 1.3.3 |
| `Object.create` | 1.3.3 |
| class (constructor, fields, methods) | 1.3.4 |
| `extends`/`super` | 1.3.4 |
| static members | 1.3.4 |
| private fields (`#x`) | 1.3.5 |
| TS `private`/`protected`/`readonly` vs `#x` | 1.3.5 |
| immutability | 1.3.6 |
| `Object.freeze` (shallow) | 1.3.6 |
| shallow vs deep copy | 1.3.6 |
| `structuredClone` | 1.3.6 |
| Proxy | 1.3.7 |
| trap | 1.3.7 |
| Reflect | 1.3.7 |

Also defined here (not in part-01.md's table, no conflict): method (1.3.2; Section
1.2.1 forward-referenced it to Chapter 1.3). Additional glossary rows allowed (writer
decides and logs): prototype pollution (1.3.3), `instanceof` (1.3.3), brand check
(`#x in obj`) (1.3.5), invariant (proxy) inside the Proxy row. Glossed inline, no rows:
own property, accessor display `[Getter]`, `Object.hasOwn`, `for...in`, class field,
polymorphism, static block, parameter property, bracket access, `Object.seal`,
`Object.preventExtensions`, `Object.isFrozen`, recursion, handler, receiver,
`Proxy.revocable`, snapshot, plugin.

Glossary handling: Immer (2.9.6) and immutable update (2.3.4) rows are unchanged; the
1.3.6 writer checks the "immutable update" row still reads correctly next to the new
"immutability" row (both kept). Part 02 book text is not changed now; the Part 01
review turns "Chapter 1.3" citations in book/02-react/ into section references
(part-01.md section 1).

Cross-referenced, not redefined: primitive vs object value, copy of a reference
(Section 1.1.2); binding, hoisting, temporal dead zone, `in` (Section 1.1.3); scope,
shadowing, strict mode (Section 1.1.4); closure (Section 1.1.5); node:test,
node:assert/strict (Section 1.1.7); higher-order function, callback (Section 1.2.2);
`this` binding rules, `call`/`apply`/`bind`, `this` parameter (Section 1.2.3); arrow
functions and lexical `this`, method shorthand (Section 1.2.4); pure function, side
effect, idempotent (Section 1.2.5); function composition (Section 1.2.6); the 1.2 lab
(`subtotalOf`, `PricedLine`, Section 1.2.8); immutable update, structural sharing
(Section 2.3.4); frozen test state (Section 2.3.6); error boundary as a class
component (Section 2.7.3); Immer (Section 2.9.6). Forward: minor units, rounding,
`typeof null`, `Symbol` (Chapter 1.4); `Map`, iteration (Chapter 1.5); error classes
(Chapter 1.7); modules (Chapter 1.8); object shapes, engine caches, `WeakMap`
(Chapter 1.9); `any`, discriminated unions (Chapter 1.10); generics, utility types
(Chapter 1.11); `erasableSyntaxOnly`, type stripping, `noUncheckedIndexedAccess`,
validation at the boundary (Chapter 1.12); decorators (Chapter 5.3); test doubles
(Chapter 10.2).

Not used at all: `Object.is`, promises, `async`/`await`, generators, iterator
helpers, `AbortController`, `WeakMap`/`WeakRef`, Temporal, `Date` objects, BigInt,
`Intl`, Zod, `Symbol(...)` creation, `Symbol.toPrimitive`, `class X extends Error`,
any generic declaration, `as` (other than `as const`), `!`, `satisfies`, `keyof`,
`abstract`, `implements`, `override`, overloads, enums, namespaces, decorators,
parameter properties outside broken/, money percentages.

## 3. Lab

Matches part-01.md section 6, row 1.3 (creates src/orders/order.mts,
src/lib/read-only-view.mts + tests; `Order` class with private fields and
invariants; a deep read-only Proxy view for tenant plugins; needs 1.1, 1.2). Needs
from earlier: acme-orders/package.json scripts `test` (tsx; glob `{src,web}/**/*.test.*`
already matches the new test files) and `typecheck` (`tsc` over `src/**/*.mts`, then
`tsc -p web`); the node:test conventions of Section 1.1.7; src/orders/pricing.mts
(`subtotalOf`, `PricedLine`) from Section 1.2.8. order-number.mts is not imported
(Chapter 1.10 changes both). No install. No package.json, tsconfig.json or web/
change.

Creates in acme-orders/:
- src/lib/read-only-view.mts: `readOnlyHandler` (section 1, 1.3.8). Header comment
  `// file: acme-orders/src/lib/read-only-view.mts`.
- src/orders/order.mts: `OrderStatus`, `OrderSnapshot`, `Order`, `OrderPlugin`,
  `runPlugin`. No module-level mutable state.
- src/orders/order.test.mts (and optionally src/lib/read-only-view.test.mts): the
  tests listed in 1.3.8.

Clarifications (not deviations):
- Typing the proxy: part-01.md section 4 forbids declaring generics before 1.11, so the
  handler is `ProxyHandler<object>` and the caller writes `new Proxy<OrderSnapshot>(
  ...)` (a type argument to a built-in generic, which section 4 allows). Without the
  type argument, tsc infers `object` and reports `TS2345: Argument of type 'object' is
  not assignable to parameter of type 'OrderSnapshot'.` (probe). A generic
  `readOnlyView<T extends object>(target: T): T` is a candidate for the Chapter 1.11
  plan, alongside the generic utilities its Part-plan row lists; part-01.md unchanged.
- Error types: part-01.md section 4 allows `throw new RangeError(...)` before 1.7. This
  chapter also throws `TypeError` (the view, matching the engine's own error for
  frozen objects) and `Error` (wrong order state), each with the same one-line
  explanation. Chapter 1.7's lab replaces them with coded error classes.
- `Order` keeps amounts as integer cents through `subtotalOf`; Chapter 1.4 changes
  order.mts to `Money` (part-01.md row 1.4). Chapter 1.9 keys a `WeakMap` cache by
  `Order` instances and Chapter 1.10 replaces `OrderStatus` with a discriminated
  union; the class's public surface (`id`, `tenantId`, `status`, `lines`,
  `subtotalMinor`, `snapshot()`) is chosen to survive those changes.

`npm test` and `npm run typecheck` must pass in acme-orders/; `npm run
typecheck:examples` and `node scripts/check-book.mjs` at the root. acme-orders/README.md
unchanged unless the writer adds one line naming plugins (logged).

## 4. Word budget

6,630 prose words (part-01.md section 7: 6,600 for 1.3; within 10%). Core sections
1.3.2-1.3.7 total 3,050 (480, 520, 600, 450, 480, 520); 1.3.1 450; lab 500; clinic
350; exercises 240; interview 1,000 (10 questions, 72-78-word answers, short questions
and follow-ups); quiz 140; summary 200; Answer Key 700 (floor; ceiling 770).
Per-section budgets in section 1 are ceilings, with 10-20 words of slack left by each
writer. The chapter must land within 5,500-7,000 and within 10% of 6,600 (5,940-7,000).

## 5. Versions (`::: version` box in 1.3.1)

From course/versions.md (part-01.md section 8): Node.js 26.14.0, TypeScript 6.0.3,
@types/node 26.6.6, tsx 4.23.15 (acme-orders `npm test` only). The box may say that
class syntax is ECMAScript 2015 and that class fields, `#private` elements and the
`#x in obj` brand check are ECMAScript 2022, and that `structuredClone` is a global
since Node.js 17.0.0, only if the writer confirms each on MDN's browser-compatibility
data, the TC39 finished-proposals list or nodejs.org/api/globals.html history on the
day; otherwise drop the sentence. No new rows in course/versions.md.

Version notes inside sections: Node's `Proxy(...)` display in `console.log` and the
`ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX` message are Node.js 26.14.0 output; state "Node.js
26 prints" without claiming when they changed.

## 6. Verification notes

Checked on 2026-12-01 (Node.js 26.14.0 via `source /opt/nvm/nvm.sh && nvm use 26`,
V8 14.6.202.34, TypeScript 6.0.3, tsx 4.23.15; probes in a temporary examples/zz-probe/
(tsconfig extending ../tsconfig.json, broken/ extending ../../tsconfig.json) and
acme-orders/src/, all deleted afterwards):

- Descriptors: a literal's data property printed `{ value: 'MUG', writable: true,
  enumerable: true, configurable: true }`; the accessor printed `{ get: [Function: get
  totalMinor], set: undefined, enumerable: true, configurable: true }` (multi-line);
  the object printed `{ sku: 'MUG', quantity: 2, unitPriceMinor: 1500, totalMinor:
  [Getter] }`. `Object.defineProperty(o, "secret", { value: 42 })`: `Object.keys` `[
  'id' ]`, JSON `{"id":"A-1"}`, descriptor `{ value: 42, writable: false, enumerable:
  false, configurable: false }`, assignment `TypeError: Cannot assign to read only
  property 'secret' of object '#<Object>'`. Assigning to a getter-only property:
  `TypeError: Cannot set property totalMinor of #<Object> which has only a getter`.
- Freeze: top-level write `TypeError: Cannot assign to read only property 'rate' of
  object '#<Object>'`; nested write succeeded (`99`), `Object.isFrozen` outer `true`,
  nested `false`; `push` on a frozen array `TypeError: Cannot add property 2, object is
  not extensible`. tsc on the same file: `TS2540: Cannot assign to 'rateBps' because it
  is a read-only property.` for the top-level write and for an `as const` object; no
  error for the nested write.
- Prototypes: `Object.create(proto)` assigned to an annotated binding compiles (no
  `as`); `mug.describe()` `I am Mug`, `Object.getPrototypeOf(mug) === proto` `true`,
  `Object.hasOwn(mug, "describe")` `false`, `"describe" in mug` `true`;
  `Object.getPrototypeOf(Object.prototype)` `null`; `"toString" in {}` `true`, in
  `Object.create(null)` `false`; `for...in` listed `name`, `describe`; `Object.keys`
  `[ 'name' ]`.
- Pollution: `JSON.parse('{"__proto__": {"isAdmin": true}}')` has own keys `[
  '__proto__' ]`; a recursive merge over `Object.keys` with `Record<string, unknown>`
  targets made a fresh `{}` report `isAdmin true` (the merge used `as` in the probe;
  the book version must narrow with `typeof`/`!== null` checks and annotated
  bindings instead, writer re-probes).
- Classes: `console.log` of an instance with `readonly sku` and `#quantity` printed
  `Line { sku: 'MUG' }`; `typeof Line` `function`; `Object.getOwnPropertyNames(Line.
  prototype)` `[ 'constructor', 'quantity', 'describe' ]`; `Object.keys` `[ 'sku' ]`;
  JSON `{"sku":"MUG"}`; `instanceof` `true`; static counter `1`; `#quantity in` brand
  check `true` / `false` for `{}`. Calling without `new`: `TypeError: Class
  constructor Line cannot be invoked without 'new'`. `extends`: base constructor sees
  `this.constructor.name` `Child`; `super.hello()` gave `child + base hello`; the
  instance printed `Child { name: 'base', extra: 1 }`;
  `Object.getPrototypeOf(Child) === Base` `true`.
- broken/ (tsc): parameter property `TS1294: This syntax is not allowed when
  'erasableSyntaxOnly' is enabled.`, and Node `SyntaxError
  [ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX]: TypeScript parameter property is not supported
  in strip-only mode` after the file URL, source line and carets; `s.reserved = 5`
  `TS2341: Property 'reserved' is private and only accessible within class 'Stock'.`;
  `s["reserved"] = -5` no error; `s.sku = "X"` TS2540; `h.#n` outside the class
  `TS18013: Property '#n' is not accessible outside class 'Hidden' because it has a
  private identifier.` (plus `TS6133: '#n' is declared but its value is never read.`,
  so the book's file must read `#n` inside the class), Node `SyntaxError: Private
  field '#n' must be declared in an enclosing class`; `this` before `super()`
  `TS17009: 'super' must be called before accessing 'this' in the constructor of a
  derived class.`, Node `ReferenceError: Must call super constructor in derived class
  before accessing 'this' or returning from derived constructor`.
- Copies: `structuredClone` of a `Line` instance printed `{ sku: 'MUG' } false`
  (`instanceof`); of `{ f: () => 1 }` threw `DataCloneError: () => 1 could not be
  cloned.` (`name` `DataCloneError`); of a cycle kept it (`true`); of `{ m: Map }`
  printed `{ m: Map(1) { 'a' => 1 } }`. JSON round trip of `{ a: undefined, b: 1, m:
  new Map([[1, 2]]) }` printed `{ b: 1, m: {} }`; `JSON.stringify` of a cycle threw
  `TypeError: Converting circular structure to JSON` (first line; more lines follow).
- Proxies: a class instance behind `new Proxy(l, {})`: method and getter reading
  `#quantity` threw `TypeError: Cannot read private member #quantity from an object
  whose class did not declare it`; public `sku` read `MUG`. A wrapping `get` trap over
  a frozen object threw `TypeError: 'get' on proxy: property 'lines' is a read-only and
  non-configurable data property on the proxy target but the proxy did not return its
  actual value (expected '[object Array]' but got '[object Array]')`. A `set` trap
  returning `false`: `TypeError: 'set' on proxy: trap returned falsish for property
  'status'`; `Reflect.set` returned `false`. Revoked: `TypeError: Cannot perform
  'get' on a proxy that has been revoked`. `console.log(proxy)` printed `Proxy({ sku:
  'MUG', qty: 2 })` and ran no `get` trap; `logged.sku` printed `get sku` then `MUG`.
  Receiver: `p.double` `20` with `Reflect.get(t, k, r)`, `4` with `t[k]` (the probe's
  `t[k]` used `as keyof`, which the book cannot use; writer re-probes with
  `Reflect.get(t, k)` without the receiver, expected `4`). `Object.keys` through an
  empty handler `[ 'a' ]`; a `has` trap returning `true` made `"a" in proxy` `true`.
- Read-only handler as planned for the lab (`refuse(action)` returning `(_target:
  object, key: string | symbol): boolean => { throw ... }`, plus a `setPrototypeOf():
  boolean` method) type-checks without `as` or `never`; `Reflect.set(view, "status",
  "x")` threw `read-only view: cannot set status`, `Object.setPrototypeOf(view, null)`
  `read-only view: cannot set the prototype`, `Object.defineProperty(view, "x", ...)`
  `read-only view: cannot define x`, `Object.freeze(view)` `read-only view: cannot
  define status`; nested reads worked (`MUG`); `Object.isFrozen(view)` `false`.
- Lab prototype (the API in 1.3.8) with 8 tests in src/orders/order.test.mts:
  `npm test` 133 tests passed (baseline 125 after Chapter 1.2), `npm run typecheck`
  exit 0, `npm run typecheck:examples` ok. Messages confirmed: `cannot add a line:
  order A-1001 is placed`, `order A-1002 has no lines`, `cannot place: order A-1001 is
  cancelled`, `read-only view: cannot set status`, `read-only view: cannot set
  quantity`, `read-only view: cannot delete lines`. `console.log(order)` printed
  `Order { id: 'A-1001', tenantId: 'acme' }`; `JSON.stringify(order)` printed
  `{"id":"A-1001","tenantId":"acme"}`; through the view, `JSON.stringify` gave the full
  snapshot and `v.lines === v.lines` was `false`. Without the `<OrderSnapshot>` type
  argument tsc reported TS2345 (section 3). Prototype deleted; the 1.3.8 writer writes
  the lab from scratch.
- Sources fetched (HTTP 200): MDN (https://developer.mozilla.org/en-US/docs/...)
  Web/JavaScript/Guide/Inheritance_and_the_prototype_chain,
  Web/JavaScript/Reference/Classes, .../Classes/Private_elements,
  .../Global_Objects/Object/defineProperty, .../Object/create, .../Object/freeze,
  .../Functions/get, .../Global_Objects/Proxy, .../Proxy/revocable,
  .../Proxy/Proxy/get, .../Global_Objects/Reflect, Web/JavaScript/Guide/
  Meta_programming, Web/API/Window/structuredClone,
  Web/API/Web_Workers_API/Structured_clone_algorithm; TypeScript handbook
  https://www.typescriptlang.org/docs/handbook/2/classes.html (has "Caveats" with the
  bracket-notation escape for `private`); https://nodejs.org/api/typescript.html
  (mentions parameter properties); https://nodejs.org/api/globals.html (documents
  `structuredClone(value[, options])`). The spec (https://tc39.es/ecma262/, ECMAScript
  2027 draft) has anchors `sec-property-attributes`, `sec-ordinaryget`,
  `sec-object.create`, `sec-object.freeze`, `sec-class-definitions`,
  `sec-privateelement-specification-type`,
  `sec-proxy-object-internal-methods-and-internal-slots`,
  `sec-proxy-object-internal-methods-and-internal-slots-get-p-receiver`,
  `sec-invariants-of-the-essential-internal-methods`, `sec-proxy-constructor`,
  `sec-reflect-object`. `structuredClone` is not in ECMAScript (HTML standard; cite
  MDN and nodejs.org). immerjs.github.io is not reachable from this environment (do not
  cite it; Section 2.9.6 is the book's reference).

Not verified yet (the writer checks on the day and logs; if unverifiable, state it as
unverified or drop it):

- Exact messages: setter recursion (`RangeError: Maximum call stack size exceeded`
  expected), calling a method on a `structuredClone`d class instance, the shared
  prototype array output, a static member read through an instance (TS error code),
  `protected` access from outside (TS error code), `new` on a class in the TDZ.
- Editions for the version box (see section 5) and `structuredClone`'s Node.js
  history.
- MDN's statement that private fields do not work through proxies (Private elements
  or Proxy page), worded in the writer's own words with the page cited.
- `util.types.isProxy` on nodejs.org/api/util.html, if 1.3.9 uses it.
- The fixed pollution merge (key guard and `Object.create(null)`) printing
  `isAdmin undefined`.

## 7. Notes recorded by section writers

(Exercise solution notes (1.3.10), interview follow-up notes (1.3.11) and quiz answer
notes (1.3.12) are added here by their writers.)

### Exercise solution notes (1.3.10)

Each solution was probed on 2026-12-02 with Node.js 26.14.0 using throwaway files under
examples/1.3/solutions/ (deleted afterwards); `npm run typecheck:examples` passed with
them and with the four starters in place. The 1.3.14 writer recreates and reruns them
(each solution file starts with `// file: examples/1.3/solutions/<name>`). Starters
(kept, type-checked, run twice, identical; each starts with a "Starter for the exercise
..." comment, as in Chapter 1.2): ex-shallow-freeze.mts prints `default fee for every
tenant: 0` (the catch never runs); ex-private-stock.mts (TS `private onHand`,
`private reserved = 0`, `mugs["reserved"] = -5`) prints `available: 15 of 10`;
ex-revocable-view.mts (interfaces `ViewLine`, `OrderView`; a deep `readOnly` handler
with `get` and a throwing `set`; `sneakyPlugin` stores the view and `view.lines` in
module-level `let kept`/`keptLines`; `new Proxy<OrderView>`) prints `late read: A-1001
1`; ex-clone-cart.mts (`Cart` with `#lines`, `add`, a `lines` getter returning a copy;
`structuredClone(cart)`) prints `instanceof Cart: false` then `TypeError: copy.add is
not a function`.

- Guided 1, ex-shallow-freeze.mts: `deepFreeze(value: unknown): void` exactly as in
  tenant-defaults.mts (Section 1.3.6); after it, the fee write and a
  `defaults.channels.push("sms")` are each caught. Printed `TypeError: Cannot assign to
  read only property 'feeMinor' of object '#<Object>'`, `TypeError: Cannot add property
  1, object is not extensible`, `default fee for every tenant: 495`.
- Guided 2, ex-private-stock.mts: `#onHand`, `#reserved = 0`; `reserve(quantity)`
  throws `RangeError` for non-integers or `< 1` (`quantity must be a positive integer,
  got ${quantity}`) and for more than `available()` (`only ${available} ${sku}
  available`). Demo: `reserve(3)`, then `-5` and `8` in a try loop, then
  `Reflect.set(mugs, "reserved", -5)` (the old script's write; adds a public property).
  Printed `RangeError: quantity must be a positive integer, got -5`, `RangeError: only
  7 MUG available`, `available: 7 of 10 [ 'sku', 'reserved' ]`.
- Independent 1, ex-line-item.mts + test: exported `LineItem` with `readonly sku`,
  `readonly unitPriceMinor`, `#quantity = 1`; the constructor assigns
  `this.quantity = quantity` so the setter validates from the start; `static of(sku,
  quantity, unitPriceMinor)`; getter/setter `quantity` (same RangeError message as
  above); getter `totalMinor`. The file only exports. Tests: `of("MUG", 2, 1500)`
  total 3000, after `quantity = 3` 4500; setter throws `RangeError` for 0, -1, 1.5 and
  quantity stays 2; `LineItem.of("MUG", 0, 1500)` throws `{ name: "RangeError",
  message: "quantity must be a positive integer, got 0" }`. 3 passed.
- Independent 2, ex-record-changes.mts + test: exported `interface CartDraft { sku:
  string; quantity: number }`, `interface Recorder { readonly proxy: CartDraft;
  readonly changes: string[] }`; `recordChanges(draft)` builds `new
  Proxy<CartDraft>(draft, { set(target, key, value, receiver) {
  changes.push(`set ${String(key)} = ${String(value)}`); return Reflect.set(target,
  key, value, receiver); } })`. The file only exports. Tests: two writes record
  `["set quantity = 3", "set sku = CUP"]` and the draft becomes `{ sku: "CUP",
  quantity: 3 }`; a read records nothing. 2 passed.
- Challenge 1, ex-revocable-view.mts + test: exported `createSession()` returning `{
  handler, revokeAll }`: a `revokers: (() => void)[]` array; the `get` trap wraps
  nested objects with `Proxy.revocable(value, handler)`, pushes `nested.revoke`, returns
  `nested.proxy`; `set` throws as in the starter; `revokeAll` calls each and sets
  `revokers.length = 0`. Exported `runPlugin(order, plugin)`: `const root =
  Proxy.revocable<OrderView>(order, handler)`, `try { plugin(root.proxy) } finally {
  root.revoke(); revokeAll(); }` (`finally` is new: gloss it as "runs whether the
  block returned or threw"; Chapter 1.7 for errors). Demo prints `inside: A-1001 1`,
  then twice `TypeError: Cannot perform 'get' on a proxy that has been revoked` (late
  reads of `kept?.id` and `keptLines?.length` in a try loop). Tests: read during the
  call (`"A-1002 1"`); root and nested late reads throw `TypeError`; a plugin that
  throws still gets its view revoked. 3 passed. The test file imports the demo module,
  so its three demo lines print before the test lines (move the demo out or say so).
- Challenge 2, ex-clone-cart.mts + test: `static fromLines(lines: readonly
  CartLine[]): Cart` (new Cart, `add` for each line, so each line is a new object);
  `clone()` returns `Cart.fromLines(this.#lines)`. Demo prints `instanceof Cart:
  true`, `original: [ { sku: 'MUG', quantity: 2 } ]`, `clone: [ { sku: 'MUG',
  quantity: 2 }, { sku: 'CUP', quantity: 1 } ]`. Tests: clone is a `Cart`,
  `notEqual` the original, `deepEqual` lines; adding to the clone leaves the original
  at 1 line, clone at 2. 2 passed. Same demo-output note as Challenge 1.

### Interview follow-up notes (1.3.11)

Recorded 2026-12-02 for the 1.3.14 writer (2-3 sentences each there). Every example
cited in 1.3.11 was re-run with Node.js 26.14.0 on 2026-12-02, output unchanged
(including broken/class-what-if.mts, broken/ts-private-bypass.mts `15 [ 'sku',
'onHand', 'reserved', 'note' ]` and broken/hash-outside.mts); no new examples. Model
answers are 72-79 words, questions at most 12 words, follow-ups at most 6; the section
counts 940 prose words (ceiling 1,000).

1. Share methods, not arrays: an array on the prototype is one array for every object,
   because `this.lines.push` reads it through the chain and mutates it;
   shared-state-proto.mts printed `symptom: [ 'MUG' ]` for the second cart and
   `diagnosis: false` (`Object.hasOwn`); the factory fix printed `fixed: [ 'MUG' ] []`.
2. Static members and instances: statics live on the class, not on instances;
   class-what-if.mts printed `undefined 1` for `gift.created, Line.created` and tsc
   reported TS2576; subclasses inherit statics because `extends` links the classes
   (shipping-rules.mts `true 5000`).
3. `structuredClone` and `#x`: private fields are not copied and the clone is a plain
   object, so copy-compare.mts printed `{ sku: 'MUG' } false false` and `TypeError:
   line.describe is not a function`; give the class a `clone()` method (Exercise
   Challenge 2, `Cart.fromLines`).
4. Non-enumerable is not secret: it only hides the key from `Object.keys` and JSON;
   define-hidden.mts printed `vip [ 'id' ] {"id":"A-1"}`, so anyone who knows the name
   reads it; real privacy is `#x` (Section 1.3.5), and secrets belong on the server.
5. Freezing test fixtures: a test that mutates shared prepared data then throws at the
   write (freeze-shallow.mts `TypeError: Cannot assign to read only property
   'currency'`) instead of breaking a later test silently (Section 2.3.6).
6. Large state: deep copies cost time and memory in proportion to size (Chapter 1.9);
   prefer immutable updates with structural sharing, copying only the changed path
   (Section 2.3.4).
7. Testing subclasses: through public methods, not the hierarchy; a subclass should
   pass the base class's tests (Section 1.3.4 performance, security and testing), e.g.
   every `ShippingRule` returns a non-negative `quote`.
8. Proxy invariants: rules the engine enforces on traps, such as not misreporting a
   non-writable, non-configurable target property; clinic-freeze-proxy.mts printed
   `TypeError: 'get' on proxy: property 'lines' is a read-only and non-configurable
   data property ...`, and a `set` trap returning `false` threw `'set' on proxy: trap
   returned falsish` (proxy-what-ifs.mts).
9. Detecting a proxy: `types.isProxy` from node:util (clinic-inspect.mts printed
   `true false`); `console.log` shows `Proxy({ ... })` (logging-proxy.mts); a
   private-member `TypeError` is itself a hint (Section 1.3.9).
10. Freezing `Object.prototype`: yes, as a hardening step (Section 1.3.6); probed on
    2026-12-02 with a throwaway copy of pollution.mts (scratchpad, not kept) that
    froze `Object.prototype` first: the merge threw `TypeError: Cannot add property
    isAdmin, object is not extensible` and a fresh object printed `isAdmin undefined`.
    It does not replace the key guard and `Object.create(null)`, and code that adds to
    built-in prototypes then fails, so freeze at startup, after such code loads (the
    last point is general advice; the 1.3.14 writer states it as a caution, not a fact
    shown by an example).

### Quiz answer notes (1.3.12)

Recorded 2026-12-02 for the 1.3.14 writer. Code questions run from the repository root
with Node.js 26.14.0, each twice with identical output; `npm run typecheck:examples`
passes with examples/1.3/quiz/. Paste the output below with its command line. Other
answers were probed with a throwaway file (examples/zz-probe/, deleted) whose output is
quoted where it matters.

1. Code: examples/1.3/quiz/q1-shadowing.mts. Real output:
   ```text
   $ node examples/1.3/quiz/q1-shadowing.mts
   standard []
   express standard [ 'label' ]
   standard false
   ```
   `express` has no own `label`, so the read walks to its prototype `defaults`
   (`standard`, no own keys). Assignment creates an own property on `express` that
   shadows the inherited one; `defaults` is untouched. `delete` removes only the own
   property, so the inherited `standard` shows again and `Object.hasOwn` is `false`
   (1.3.3; prototype-chain.mts). `label?` is optional only so TypeScript allows
   `delete` (as in 1.3.3).
2. No and no. `Object.defineProperty` defaults every omitted attribute to `false`:
   `writable: false`, `enumerable: false`, `configurable: false` (a literal's defaults
   are all `true`). A write in a module throws (probe: `TypeError: Cannot assign to
   read only property 'status' of object '#<Object>'`) and `Object.keys` prints `[]`
   (1.3.2; define-hidden.mts, descriptors.mts).
3. A class declaration is hoisted but stays in the temporal dead zone until its line
   runs, like `let`/`const` (Sections 1.1.3, 1.3.4); probe printed `ReferenceError:
   Cannot access 'Rule' before initialization`. A function declaration is hoisted with
   its body, so calling it earlier works (probe printed `hoisted`).
4. Code: examples/1.3/quiz/q4-shallow-freeze.mts. Real output:
   ```text
   $ node examples/1.3/quiz/q4-shallow-freeze.mts
   TypeError: Cannot assign to read only property 'id' of object '#<Object>'
   A-1001 3 false
   ```
   `Object.freeze` is shallow: the `id` write throws (strict module code) but
   `order.line.qty = 2` succeeds because `line` is not frozen. The spread copies the
   outer object (a new, unfrozen object, so `copy.id = "A-1003"` works silently and
   `Object.isFrozen(copy)` is `false`) but shares the same `line` object, so
   `copy.line.qty = 3` changes the original: `order.line.qty` is 3 and `order.id` is
   still `A-1001` (1.3.6; freeze-shallow.mts, copy-compare.mts).
5. `held`. TypeScript `private` is checked only by tsc and erased at run time, and
   bracket access with a string skips the check, so the write lands (probe: report
   printed `1 9`, `Object.keys` printed `[ 'held' ]`). `#reserved` cannot be named by
   any string key; only code inside the class reaches it, enforced by the engine
   (1.3.5; stock.mts, the `mugs["reserved"] = -5` mistake).
6. No and no. `structuredClone` copies own data into a plain object: the prototype,
   methods and `#private` fields are lost, though TypeScript still types it `Line`.
   copy-compare.mts printed `{ sku: 'MUG' } false false` and `TypeError:
   line.describe is not a function`. Fix: rebuild with a static factory
   (`Line.fromData`, clinic-clone-class.mts) (1.3.6, 1.3.9).
7. Code: examples/1.3/quiz/q7-proxy-get.mts. Real output:
   ```text
   $ node examples/1.3/quiz/q7-proxy-get.mts
   EUR unset
   false true
   [ 'currency' ]
   ```
   The `get` trap forwards known keys and returns `"unset"` for missing ones. `in` runs
   the `has` operation, not `get`; with no `has` trap it goes to the target, so
   `"locale" in withDefaults` is `false` even though reading it gives `unset`.
   `Object.keys` also reaches the target (no `ownKeys` trap): only `currency`. Lesson:
   traps that change one operation make the proxy inconsistent unless related traps
   agree (1.3.7).
8. Getters on the target then run with `this` set to the target, not the proxy, so
   reads inside the getter skip the trap. proxy-what-ifs.mts printed `20 4`: with
   the receiver, `double` reads the trapped `base` (10) and gives 20; without it,
   `this.base` is the raw 2 and gives 4 (1.3.7).
9. Skip the keys `__proto__`, `constructor` and `prototype` while merging, and merge
   into `Object.create(null)`, which has no prototype and so no `__proto__` accessor;
   pollution-fixed.mts printed `isAdmin undefined []` (re-run 2026-12-02; the
   `__proto__` key was skipped, so `settings` has no keys). Also accepted: validating the
   input's shape, freezing `Object.prototype` at startup (1.3.6, 1.3.11 question 10).
