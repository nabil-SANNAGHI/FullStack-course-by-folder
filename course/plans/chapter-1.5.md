# Chapter 1.5 Plan — Collections, Iterators & Generators

Status: approved (automatic, 2026-12-02)

Written 2026-12-02. Binding for sections 1.5.1-1.5.13. Follows course/plans/part-01.md
(approved, binding: term ownership section 3, allowed-before-taught section 4, example
conventions section 5, lab arc section 6 row 1.5, word budget section 7, versions
section 8) and course/decisions.md (default anatomy mapping, 2026-11-17; "Reproducible
error output", 2026-11-18; "Examples must not import acme-orders code" and "Planning
rules from the Chapter 2.2 review", 2026-11-19; "Section budgets are ceilings from
Chapter 2.4", 2026-11-19; Part 01 plan approved, 2026-12-01; the Chapter 1.1-1.4 review
decisions; "Section 1.2.11 word budget", 2026-12-01; "Section 1.3.14 answer key",
"Chapter 1.3 review: further-reading lists" and "Chapter 1.4 review resolutions",
2026-12-02). Shape follows course/plans/chapter-1.4.md. No deviation from the Part plan;
one clarification on when examples/ gets the es2025 `lib` (section 3).

## 1. Sections

Files live in book/01-javascript-typescript/. Examples live in examples/1.5/, are `.mts`
files run from the repository root with `node examples/1.5/<file>.mts` (Node.js type
stripping; no tsx), and are type-checked by examples/tsconfig.json through
`npm run typecheck:examples` (its include pattern already covers examples/1.5/). Example
tests are `examples/1.5/*.test.mts` and run with `node --test <file>`. Files under
examples/ never import from acme-orders/ and never import from another chapter's folder
(copy a helper instead). A test file never imports a module that prints demo output:
demo runs live in a separate `*-demo.mts` file (decision 2026-12-02, 1.3.14), so
`node --test` output shows only test lines.

### Toolchain rules (binding)

- Compile errors are produced from examples/1.5/broken/ (excluded from
  typecheck:examples by `*/broken/**`). Its tsconfig.json is a copy of
  examples/1.4/broken/tsconfig.json with the comment naming Chapter 1.5; captured as
  `npx tsc -p examples/1.5/broken | grep '<file-stem>' | fold -s -w 90`, trailing
  spaces removed. At the first such command in the chapter (1.5.2), one sentence says
  what broken/ is, that `grep` keeps one file's errors and that `fold` only wraps
  lines, citing Section 1.1.3.
- `lib` es2025 for examples from 1.5.3 on (section 3, clarification 1): the 1.5.3 writer
  adds `"compilerOptions": { "lib": ["es2025", "esnext.temporal"] }` to
  examples/tsconfig.json (the first ES2025 API of the chapter, Set methods, is in
  1.5.3); the lab (1.5.7) makes the same change in acme-orders/tsconfig.json and removes
  the override again. Probed 2026-12-02: with the override, `npm run typecheck:examples`
  passes and every earlier chapter's broken/ output is byte-identical under es2025
  (section 6). Sections 1.5.2 and 1.5.4 use no ES2025 API (`toSorted`, `with`,
  `findLast`, `Object.groupBy` and `Map.groupBy` are already in lib es2024).
- Runtime errors are real. Prefer catching and printing `String(error)` (stable).
  Uncaught traces (absolute `file:///` paths, `node:internal` frames) are not shown.
- node:test output: durations vary (say so); failure output trimmed to the assertion
  message and the `+ actual - expected` lines (say so).
- Output pasted only if identical across two runs (apart from durations). No timing
  output at all: speed claims rest on counts (pulls, calls, comparisons printed by the
  example) or on the specification's wording (Map and Set access "sublinear on the
  number of elements", section 6); microbenchmarks are Chapter 1.9's.
- Printing collections: `console.log` prints arrays of more than six numbers in
  columns over several lines (probe: `fib().take(10).toArray()` printed 4 lines), so
  examples print long number lists with `.join(" ")` or keep arrays to six items. An
  iterator printed with `console.log` shows only its kind (`Object [Generator] {}`,
  `Object [Iterator Helper] {}`, probes); examples print its items with spread or
  `toArray()` and say once (1.5.4) that this consumes it. Never spread or `toArray()`
  an infinite iterator: every infinite example limits it with `take` first or a `break`.
  `Object.groupBy` results print as `[Object: null prototype] { ... }` (probe); the text
  explains the prefix once (1.5.3).
- TypeScript subset: part-01.md section 4. In this chapter: annotations, `T[]` and
  `readonly T[]`, `interface`/`type` shapes with `readonly` and `?`, string-literal
  unions (`OrderStatus`), `T | undefined`, `as const`, `import type`, function type
  annotations (comparators `(a: number, b: number) => number`), `unknown` checked with
  JavaScript checks, classes and `#x` (Chapter 1.3), and type arguments to built-in
  generics, which this chapter reads a lot: `Map<string, number>`, `Set<string>`,
  `ReadonlySet<string>`, `ReadonlyMap<string, number>`, `Iterable<Order>`,
  `Iterator<number>`, `IteratorResult<number>`, `Generator<number, void, undefined>`,
  and the lib names tsc prints (`ArrayIterator<number>`, `MapIterator<[string,
  number]>`, `IteratorObject<number, undefined, unknown>`). Each is explained at first
  use as instantiation ("`Generator<T, TReturn, TNext>` reads: yields `T`, returns
  `TReturn`, `next` accepts `TNext`"), never declared: no `function f<T>`, no
  constraints (Chapter 1.11). A fixed pair type `[string, number]` (Map entries) is
  allowed (part-01.md section 4: "tuples beyond a fixed pair" are 1.10's); it is
  glossed once in 1.5.3 as "a two-element array type; Chapter 1.10". Not used: declared
  generics, `as` (other than `as const`), `!`, `satisfies`, `keyof`, `typeof` in type
  positions, utility types other than reading `Record` (`Object.groupBy`'s return type
  `Partial<Record<...>>` is never printed; the text says "TypeScript types each group
  as possibly missing" and uses `?? []`), type predicates (`filter`'s `value is S`
  overload is not used), overloads, enums, namespaces, `declare`, `@ts-` comments.
- JavaScript outside this chapter's terms: no promises, `async`/`await`, async
  generators or `for await` (Chapter 1.6, named once in 1.5.5 with a forward reference);
  no `try`/`finally` and no `using` (Chapter 1.7; 1.5.5 says a generator's cleanup on
  early exit uses `finally`, "Chapter 1.7", in one clause, without code); `try`/`catch`
  only to print a caught error, as in Chapters 1.2-1.4; no `WeakMap`/`WeakSet`/`WeakRef`
  code (Chapter 1.9; 1.5.3 names `WeakMap` in one sentence); no modules beyond `import`/
  `export` (Chapter 1.8); no timers.
- Errors: `throw new RangeError(...)` (bad page size, duplicate id, unknown id) with the
  usual one-line gloss ("stops the function; error classes and codes are Chapter
  1.7"); engine errors printed with `String(error)`.
- Order data in examples: plain objects shaped like Acme Orders' snapshot fields
  (`{ id, tenantId, status, totalMinor }`, integer minor units, Section 1.4.5), defined
  in each file (no imports across files or chapters). The lab uses the real `Order`
  class.

Mapping: the default from course/decisions.md (2026-11-17): 1.5.1 combines anatomy
items 1 and 2; five core sections; then one section each for anatomy items 4-10 (13
sections). The Part plan's owned terms fall into five topics, one core section each:
arrays (the higher-order method family promised by Sections 1.1.3 and 1.2.2, sorting,
change-by-copy; 1.5.2), keyed collections (`Map`, `Set`, ES2025 Set methods, grouping;
1.5.3), the iteration protocol (1.5.4), generators and lazy evaluation (1.5.5) and
iterator helpers (1.5.6). Placement: arrays first (every later section compares its
tool with the array way, and Part 02 already used `map`, `filter`, `with`, `toSorted`);
`Map`/`Set` next (they are the other built-in collections the protocol section loops
over); the protocol explains why `for...of` and spread work on all of them; generators
are the short way to implement the protocol; iterator helpers come last because they
need both iterators and laziness. One section fewer than Chapter 1.4 fits the smaller
budget (6,300 vs 6,600).

| No. | Title | File | Anatomy item | Words (ceiling) |
| --- | --- | --- | --- | --- |
| 1.5.1 | Why this matters, objectives and prerequisites | 1.5.01-why-this-matters.md | 1, 2 | 400 |
| 1.5.2 | Arrays in depth: methods, sorting and change-by-copy | 1.5.02-array-methods-sorting.md | 3 (core) | 580 |
| 1.5.3 | Map, Set and grouping | 1.5.03-map-set-grouping.md | 3 (core) | 580 |
| 1.5.4 | Iterables and the iterator protocol | 1.5.04-iteration-protocol.md | 3 (core) | 520 |
| 1.5.5 | Generators and lazy evaluation | 1.5.05-generators-lazy.md | 3 (core) | 540 |
| 1.5.6 | Iterator helpers: lazy pipelines | 1.5.06-iterator-helpers.md | 3 (core) | 480 |
| 1.5.7 | Guided lab: an in-memory order index and lazy pagination | 1.5.07-lab-order-index.md | 4 | 540 |
| 1.5.8 | Common mistakes and debugging clinic | 1.5.08-debugging-clinic.md | 5 | 330 |
| 1.5.9 | Exercises | 1.5.09-exercises.md | 6 | 240 |
| 1.5.10 | Interview questions | 1.5.10-interview.md | 7 | 1,000 |
| 1.5.11 | Self-check quiz | 1.5.11-quiz.md | 8 | 140 |
| 1.5.12 | Summary, cheat sheet and further reading | 1.5.12-summary.md | 9 | 200 |
| 1.5.13 | Answer Key | 1.5.13-answer-key.md | 10 | 700 |
| | Total | | | 6,250 |

Budgets are ceilings (course/decisions.md 2026-11-19): aim for 90-100% of each and do
not use a +10% allowance. Leave slack for review fixes: each writer lands 10-20 words
under the ceiling (every Chapter 1.3 and 1.4 review fix needed headroom; the 1.4 review
added 2-7 words to six sections). Headings count as prose words in
scripts/word-count.mjs, including the `### What if we change it?`, `### Common
mistakes`, `### Trade-offs` and `### Performance, security and testing` headings (11
words per core section); budget for them. The Answer Key is a floor of 700 and a
ceiling of 770. 1.5.9 is 240 (four starter files, as in 1.3 and 1.4); 1.5.11 is 140.

Rules learned from the Part 02 reviews and the Chapter 1.1-1.4 reviews, binding here:

- Every core section (1.5.2-1.5.6) gives steps 6, 7, 8 and 9 of the style guide their
  own `###` subsections (`### What if we change it?` included; review 1.2 item 6).
  Step 7 has broken code with real output, symptom, diagnosis and fix. A step that does
  not apply is stated in one sentence. Write them fully the first time.
- At most 25% of a section's lines are bullets or tables (further-reading lists exempt,
  decision 2026-12-02). Defined terms are bold at their definition. One table allowed
  in 1.5.2 (each mutating method, its change-by-copy counterpart and what each returns:
  `sort`/`toSorted`, `reverse`/`toReversed`, `splice`/`toSpliced`, `a[i] = v`/`with`),
  one in 1.5.3 (`Map` vs plain object as a dictionary vs `Set`: key types, order,
  `size`, missing key, JSON, inherited keys), one in 1.5.4 (built-in iterables and what
  each yields: array, string, `Map`, `Set`, `Intl.Segmenter` segments, generator
  object; plain object: not iterable) and one in 1.5.6 (array methods vs iterator
  helpers: eager or lazy, what each returns, `length`/index/`sort` available or not).
- One figure, in 1.5.5: `Figure 1.5.1: Control passing between a for...of loop and a
  generator` (fence tag `diagram`, ASCII per style guide section 10, at most 90
  characters wide): the loop calls `next()`, the generator runs to `yield`, the value
  goes back, the loop body runs, `next()` again; `break` calls `return()`.
- Every syntax form, built-in API and jargon word gets an inline explanation (a clause
  or a code comment) at its first use in the chapter, unless an earlier section already
  explained it (then cross-reference the section). The list, with where each first
  appears, is in "Inline explanations" below; the writer of each section checks it
  before writing and glosses anything new it introduces that is not in the list (plain
  words included: "dictionary", "membership test", "hash table", "linear", "pull",
  "consumer", "pipeline", "pagination", "page size", "short-circuit", "array-like",
  "null prototype", "set-like", "one-shot", "infinite sequence").
- Terms owned by later chapters are not used without an inline explanation and a
  forward reference: promises, `async`/`await`, async iterables and generators,
  `for await` (1.6); `finally`, error classes, `using`/`Symbol.dispose` (1.7); modules
  beyond one line (1.8); garbage collection, `WeakMap`/`WeakSet`, memory leaks through
  unbounded maps, microbenchmarks (1.9: 1.5.3 says "a `Map` keeps every key and value
  alive until you delete it; Chapter 1.9" in one clause); structural typing, literal
  types, narrowing, tuples beyond a fixed pair (1.10); generics, utility types (1.11:
  1.5.7 says the lab's `paginate` works on `Order` only "until Chapter 1.11 makes it
  work for any item type"); `lib` and the tsconfig family (1.12: one line, "`lib` lists
  the built-in APIs TypeScript knows; Chapter 1.12"); pagination as an API design
  (offset vs cursor, Chapter 7.2, one clause in 1.5.7).
- Exercises that ask the reader to fix or extend existing code name a starter file
  under examples/1.5/exercises/ (review 1.1, item 10); see 1.5.9.
- Facts about editions, stages and support are verified on the day against
  tc39/proposals finished-proposals.md (and a proposal's own README for its stage),
  tc39.es/ecma262, MDN and the TypeScript lib files, and stated with the source; never
  from memory (review 1.4, findings 1 and 12). Every results line quoted in prose comes
  from a saved file's real run; quiz and Answer Key answers cite saved files, never
  deleted probes (review 1.4, findings 3 and 11).
- Behavior claims are backed by runs whose output shows them, or by the ECMAScript
  specification (tc39.es/ecma262) or MDN in the writer's own words when they cannot be
  shown (say so).
- Part 02 and earlier-chapter consistency (grep of "Chapter 1.5" and "Section 1.5" in
  book/ on 2026-12-02; every promise below is picked up with a back-reference):
  - Section 1.1.3 ("`map` calls each one and collects the results; Chapter 1.5") and
    Section 1.2.2 ("Arrays carry higher-order methods ... the full family is Chapter
    1.5's"; `map`, `filter`, `reduce` glossed in comments there): 1.5.2 teaches the
    family in full (`map`, `filter`, `reduce` with and without an initial value, `find`,
    `findIndex`, `findLast`, `findLastIndex`, `some`, `every`, `includes`, `flat`,
    `flatMap`, `forEach`, `Array.from`) and points back to 1.2.2 for higher-order
    functions and callbacks. Section 1.4.8 glossed `flatMap`; 1.5.2 cross-references it.
  - Section 1.2.5 ("`toSorted` copies too; Chapter 1.5", after a `sort` that reordered
    the caller's cart) and Section 2.3.4 (immutable updates with `map`, `filter`,
    `with`, `toSorted` "(Chapter 1.5)"): 1.5.2 defines the change-by-copy methods and
    names both sections; its step-7 mistake is a different one (numbers sorted as
    strings), since 1.2.5 already showed the mutation.
  - Section 1.4.3 ("the default array sort does" compare as strings, "Chapter 1.5"):
    1.5.2 runs `[10, 9, 1].sort()` and explains the default comparator.
  - Sections 1.1.1, 1.1.8, 1.3.6, 1.3.11 and 1.4.8 ("`Map`, a key-value collection
    (Chapter 1.5)") and Sections 1.2.9 and 1.4.3 ("`Set` is a collection of unique
    values"; "`Map` keys and `Set` values (collections, Chapter 1.5)" use SameValueZero):
    1.5.3 defines both, back to 1.4.3 for SameValueZero (`NaN` keys, `-0`) and to 1.3.6
    for `structuredClone` copying Maps. Section 1.1.8's `Map` of tenant sources and
    Section 1.4.8's formatter cache are named as examples already met.
  - Section 2.2.1 ("arrays and `Map` from Chapter 1.5, because a key works like a map
    from an item's id"): 1.5.3's intuition may use the same picture in one clause.
  - Section 1.4.2 ("`Symbol.iterator` (Chapter 1.5)"), Section 1.4.6 ("`[...text]`
    splits a string by code points; Chapter 1.5 explains why spread works";
    "`segment` returns something `for...of` can loop over (an iterable, Chapter 1.5)"),
    Section 1.4.13 and 1.4.14 (same comment) and the glossary row `Intl.Segmenter`
    ("returns an iterable (Chapter 1.5)"): 1.5.4 defines iterable and `Symbol.iterator`,
    shows that the string iterator yields code points (`[..."A\u{1F44D}"].length` 2,
    `.length` 3) and that a `Segments` object has a `[Symbol.iterator]` method (probe
    printed `true function`).
  - part-01.md section 2 ("async generators extend 1.5's generators", Chapter 1.6):
    1.5.5 ends its trade-offs with one forward-reference sentence.

### Inline explanations (first use in the chapter)

| Item | First use | Explanation (gist) |
| --- | --- | --- |
| callback arguments `(item, index, array)` | 1.5.2 | every array method passes the item, its index and the array; back to Section 1.2.2 (callback, higher-order function) |
| `map`, `filter`, `reduce` | 1.5.2 | back to Section 1.2.2's comments; `reduce` without an initial value uses the first item and throws `TypeError: Reduce of empty array with no initial value` on `[]` (probe) |
| `find`, `findIndex`, `findLast`, `findLastIndex` | 1.5.2 | first (last) match or `undefined` (`-1` for the index forms); stop at the match |
| `some`, `every`, short-circuit | 1.5.2 | stop at the first item that decides the answer; `[].every(...)` is `true`, `[].some(...)` `false` (probe) |
| `includes` | 1.5.2 | back to Section 1.4.3 (SameValueZero) |
| `flat`, `flatMap` | 1.5.2 | `flat` joins nested arrays one level (`[[1], [2, 3]]` to `[1, 2, 3]`); `flatMap` back to Section 1.4.8 |
| `forEach` | 1.5.2 | runs the callback for its effect, returns `undefined`, cannot stop early (no `break`) |
| `Array.from(source, mapFn)`, array-like | 1.5.2 | builds an array from an iterable (Section 1.5.4) or an array-like object (`{ length: 3 }`: has `length` and numbered keys); `Array.from({ length: 3 }, (_, i) => i * 2)` printed `[ 0, 2, 4 ]`; `_` names an unused parameter |
| mutating vs non-mutating method | 1.5.2 | a mutating method changes the array it is called on (everyone holding the reference sees it, Section 1.1.2); a non-mutating one returns a new array |
| `push`, `splice`, `reverse` | 1.5.2 | `push` appends in place; `splice(start, count, ...items)` removes and inserts in place; `reverse` reverses in place |
| comparator (compare function) | 1.5.2 | `(a, b) => number`: negative puts `a` first, positive puts `b` first, 0 keeps their order; `(a, b) => a - b` sorts numbers ascending |
| default sort order | 1.5.2 | without a comparator `sort` converts items to strings and compares UTF-16 code units (Section 1.4.6); `[10, 9, 1].sort()` printed `[ 1, 10, 9 ]` |
| `localeCompare`, `Intl.Collator` | 1.5.2 | back to Section 1.4.6 (text order for people) |
| `a.total - b.total \|\| a.id.localeCompare(b.id)` | 1.5.2 | `\|\|` falls back to the second key when the first gives 0 (back to Section 1.4.3, falsy 0) |
| `readonly Order[]` and `sort` | 1.5.2 | tsc rejects `sort` on a `readonly` array (TS2339; writer probes the text); `toSorted` is allowed |
| broken/ command | 1.5.2 | first broken/ command of the chapter (toolchain rules) |
| `Map` methods: `set`, `get`, `has`, `delete`, `clear`, `size` | 1.5.3 | owned; `set` returns the map (chainable), `get` gives `undefined` for a missing key, `delete` returns whether something was removed |
| dictionary | 1.5.3 | plain words: a lookup table from keys to values |
| hash table, "sublinear" access | 1.5.3 | the specification requires Map and Set lookups that on average do not slow down in step with the number of entries (hash tables or similar); timing is Chapter 1.9's |
| linear scan | 1.5.3 | `includes` on an array checks items one by one, so its work grows with the array's length |
| insertion order | 1.5.3 | Map and Set iterate in the order keys were first added; `set` on an existing key keeps its place (probe `[ [ 'a', 9 ], [ 'b', 2 ] ]`); `delete` then `add` moves a value to the end (probe `[ 'b', 'a' ]`) |
| `[key, value]` entry, `[string, number]` | 1.5.3 | a two-element array; the type is a fixed pair (Chapter 1.10); destructured with `for (const [sku, count] of counts)` |
| `Object.entries`, `Object.fromEntries` | 1.5.3 | object to entry list and back; the bridge between a Map and JSON |
| `Object.keys` order | 1.5.3 | integer-like keys first in ascending order, then string keys in insertion order (probe printed `[ '1', '2', 'b', 'a' ]`; the Map kept `[ 'b', '2', 'a', '1' ]`) |
| `JSON.stringify(map)` | 1.5.3 | `{}`: a Map's entries are not properties (probe); convert with `Object.fromEntries` or `[...map]` |
| `Record<string, number>` | 1.5.3 | read only: "an object type whose keys are strings and values numbers" (part-01.md section 4) |
| `Set` methods `add`, `has`, `delete`, `size` | 1.5.3 | owned; `add` of a present value changes nothing; dedupe with `[...new Set(items)]` |
| ES2025 Set methods | 1.5.3 | owned: `union`, `intersection`, `difference`, `symmetricDifference` return new Sets; `isSubsetOf`, `isSupersetOf`, `isDisjointFrom` return booleans |
| set-like object | 1.5.3 | the argument of a Set method needs `size`, `has` and `keys` (MDN "Set-like objects"); a `Map` qualifies by its keys, an array does not (`TypeError: The .size property is NaN`, probe) |
| `ReadonlySet<T>`, `ReadonlyMap<K, V>` | 1.5.3 | TypeScript views without the mutating methods; checked by tsc only (like `readonly T[]`, Section 1.1.1) |
| `Object.groupBy`, `Map.groupBy` | 1.5.3 | owned |
| null-prototype object, `[Object: null prototype]` | 1.5.3 | an object with no prototype (`Object.create(null)`, Section 1.3.3), so no inherited `toString` or `constructor`; Node.js prints the prefix |
| `WeakMap` | 1.5.3 | named only: a Map whose keys are objects it does not keep alive; Chapter 1.9 |
| `structuredClone` of a Map | 1.5.3 | back to Section 1.3.6 (copies Maps) |
| iterator, `next()`, iterator result `{ value, done }` | 1.5.4 | owned |
| iterable, `[Symbol.iterator]()` method | 1.5.4 | owned; square brackets compute a method's key, here a symbol (Section 1.4.2) |
| iterator protocol, `return()` | 1.5.4 | owned; `return()` is the optional method a consumer calls when it stops early (`break`, `return`, an exception) |
| consumer | 1.5.4 | plain words: the code that asks for items (`for...of`, spread, destructuring, `Array.from`, `new Map(...)`, `new Set(...)`, `yield*`; `Promise.all` named for Chapter 1.6 only if used) |
| one-shot | 1.5.4 | built-in iterators are iterable and return themselves, so a second pass over the same iterator gets nothing (probe `[ 1, 2, 3 ] []`) |
| `for...in` | 1.5.4 | one clause: lists an object's enumerable string keys, inherited ones included; not used |
| `Iterable<T>`, `Iterator<T>`, `IteratorResult<T>`, `ArrayIterator<T>`, `MapIterator<T>` | 1.5.4 | TypeScript's names for the protocol (type arguments to built-in generics; part-01.md section 4) and the lib names tsc prints |
| TS2488 | 1.5.4 | tsc's error for `for...of` over a non-iterable type (`Type '{ a: number; }' must have a '[Symbol.iterator]()' method that returns an iterator.`, probe) |
| generator function `function*`, generator object | 1.5.5 | owned (generator) |
| `yield`, `yield*` | 1.5.5 | owned (`yield`); `yield*` hands out every item of another iterable and evaluates to its return value (probe printed `inner returned r`) |
| generator method `*name()`, `*[Symbol.iterator]()` | 1.5.5 | the `*` before a method name makes it a generator method |
| `Generator<T, TReturn, TNext>` | 1.5.5 | reads: yields `T`, returns `TReturn`, `next` accepts `TNext` (`void` and `undefined` when unused) |
| `next(value)` (two-way) | 1.5.5 | one what-if only: the value becomes the result of the paused `yield` (probe `1 10 14`) |
| lazy vs eager evaluation, infinite sequence | 1.5.5 | owned (lazy evaluation); an infinite generator is safe because each value is computed only when asked |
| destructuring swap `[a, b] = [b, a + b]` | 1.5.5 | assigns both at once from a new array |
| async generator, `for await` | 1.5.5 | named only: Chapter 1.6 |
| `finally` for generator cleanup | 1.5.5 | named only: Chapter 1.7 |
| iterator helpers, `Iterator.prototype` | 1.5.6 | owned; every built-in iterator and generator object inherits them |
| `Iterator.from` | 1.5.6 | wraps an iterable, or a plain object with `next`, in an iterator that has the helpers (probe `[ 0, 2, 4 ]`) |
| lazy helpers `map`, `filter`, `take`, `drop`, `flatMap` | 1.5.6 | owned; return a new iterator; `take`/`drop` reject negative or `NaN` counts (`RangeError: -1 must be positive`, probe) |
| terminal helpers `toArray`, `reduce`, `forEach`, `some`, `every`, `find` | 1.5.6 | owned (`toArray`); consume the iterator and return a plain value |
| pull-based pipeline | 1.5.6 | plain words: nothing moves until the last step asks for an item |
| `IteratorObject<T, undefined, unknown>` | 1.5.6 | the type tsc gives helper results (probe); read as "an iterator of `T` with the helpers" |
| TS2693, TS2339 for helpers without es2025 | 1.5.6 / 1.5.7 | `'Iterator' only refers to a type, but is being used as a value here.` and `Property 'map' does not exist on type 'ArrayIterator<number>'.` (probes); shown in the lab |
| `lib` (tsconfig) | 1.5.3 | one line: "the built-in APIs TypeScript knows; Chapter 1.12" |
| pagination, page size | 1.5.7 | plain words: splitting a long list into numbered pages of a fixed size; API pagination (offset, cursor) is Chapter 7.2 |
| index (data structure) | 1.5.7 | plain words: an extra lookup structure kept next to the data so reads need no scan; must be updated when the data changes |

### 1.5.1 Why this matters, objectives and prerequisites

- File holds `# Chapter 1.5 — Collections, Iterators & Generators`, the `::: version`
  box (section 5), then `## 1.5.1 Why this matters, objectives and prerequisites`.
- Scenario (realistic, no real company named; no code): one release of Acme Orders'
  support dashboard. (a) The "placed orders" counter filtered the whole order array on
  every refresh, and a status lookup by id scanned it too. (b) A monthly report called
  `sort()` on the shared order list, so the next screen showed orders in report order,
  and it sorted totals without a comparator: $1,000.00 came before $250.00. (c) The
  SKU-count dictionary, a plain object, reported nonsense for a product whose SKU was
  `constructor`. (d) The CSV export filtered and mapped 200,000 orders into two full
  arrays to send the first 50 rows. (e) A pagination helper returned an empty page 2
  because it looped over the same iterator twice. Motivates arrays (1.5.2), `Map` and
  `Set` (1.5.3), the protocol (1.5.4), generators (1.5.5), helpers (1.5.6) and the lab
  (1.5.7). No timing figures (toolchain rules): "scans every order", not "took 3 s".
- Objectives (6, one line each, bare section numbers): choose the right array method
  and know which ones change the array (1.5.2); sort correctly and stably, without
  touching the caller's data (1.5.2); pick between `Map`, `Set` and plain objects, and
  combine and group collections with the ES2024/ES2025 methods (1.5.3); make any object
  work with `for...of` and spread, and explain why one iterator cannot be looped twice
  (1.5.4); write generators and use lazy evaluation and iterator helpers to process
  large or endless sequences (1.5.5, 1.5.6); build Acme Orders' order index and lazy
  pagination (1.5.7).
- Prerequisites: Chapter 1.1 (references and copies, Section 1.1.2; node:test, Section
  1.1.7), Chapter 1.2 (higher-order functions and callbacks, Section 1.2.2; pure
  functions, Section 1.2.5), Chapter 1.3 (prototypes and `Object.create(null)`, Section
  1.3.3; classes and `#x`, Sections 1.3.4-1.3.5; shallow copies, Section 1.3.6; the
  `Order` class, Section 1.3.8), Chapter 1.4 (symbols, Section 1.4.2; SameValueZero,
  Section 1.4.3; code points, Section 1.4.6; the money module, Section 1.4.8), the
  "TypeScript you will see" box of Section 1.1.1 (one sentence), Node.js 26 and the
  repository set up (GUIDE.md).
- Terms defined: none. Examples: none.

### 1.5.2 Arrays in depth: methods, sorting and change-by-copy

- Motivation: scenario (b). Section 1.2.5 showed `sort` reordering a caller's cart, and
  Part 02's immutable updates (Section 2.3.4) relied on `map`, `filter`, `with` and
  `toSorted`; this section gives the whole family its rules. Choosing the wrong method
  either does too much work (a `filter` to find one item) or changes data other code
  still reads.
- Intuition: an array is a row of numbered boxes on a shared shelf. A non-mutating
  method reads the row and builds a new one next to it; a mutating method rearranges the
  shelf, and everyone who points at that shelf sees the new order.
- Definitions and internals:
  - The family, one sentence each with the callback arguments `(item, index, array)`:
    transform (`map`, `flatMap`, `flat`), select (`filter`), combine (`reduce`, with and
    without an initial value), search (`find`, `findIndex`, `findLast`,
    `findLastIndex`, `includes`, `some`, `every`; the search methods short-circuit), and
    effect (`forEach`). `Array.from` builds arrays from iterables (Section 1.5.4) and
    array-likes. Back to Section 1.2.2 for callbacks and higher-order functions.
  - Mutating vs non-mutating (inline table): `push`, `pop`, `shift`, `unshift`,
    `splice`, `sort`, `reverse`, `fill` and index assignment change the array in place.
  - **change-by-copy array methods** (defined here; ES2023): `toSorted`, `toReversed`,
    `toSpliced`, `with(index, value)` return a new array and leave the original alone
    (probe on `[3, 1, 2]`: original `[ 3, 1, 2 ]`, `toSorted` `[ 1, 2, 3 ]`,
    `toReversed` `[ 2, 1, 3 ]`, `with(0, 9)` `[ 9, 1, 2 ]`, `toSpliced(1, 1, 7, 8)`
    `[ 3, 7, 8, 2 ]`). The copies are shallow (Section 1.3.6): the objects inside are
    shared. The table (allowed).
  - Sorting: the comparator contract (negative, zero, positive; inline table); the
    default order converts items to strings and compares UTF-16 code units (Section
    1.4.6), so `[10, 9, 1].sort()` printed `[ 1, 10, 9 ]`; text for people sorts with
    `localeCompare` or `Intl.Collator` (Section 1.4.6; probe: default
    `[ 'Zebra', 'apple', 'éclair' ]`, `localeCompare(b, "en")` `[ 'apple', 'éclair',
    'Zebra' ]`). The specification applies ToNumber (Section 1.4.3) to the comparator's
    result.
  - **sort stability** (defined here): items the comparator calls equal keep their
    original order; required since ES2019 (the ECMAScript 2019 introduction says so;
    `sec-array.prototype.sort` ends "i.e., the sort is stable", section 6). Probe:
    sorting `b`, `a` (priority 1) and `c` (priority 0) by priority printed
    `[ 'c', 'b', 'a' ]`. Use: sort a date-ordered list by status and the date order
    survives inside each status; or one comparator with a tie-breaker (`||`).
- Smallest example: examples/1.5/array-methods.mts: five order-line objects; one line
  each for `map`, `filter`, `reduce` (with initial value), `find`, `findLast`,
  `findIndex` (no match, -1), `some`, `every`, `flatMap`, `includes`; prints the
  results (probe values from the plain-number version: `3 2 -1 true true [ 1, 2, 3 ]
  [ 1, 1, 2, 2 ]`; the writer reruns with order lines).
- Realistic: examples/1.5/order-report.mts: `topOrders(orders: readonly
  OrderRow[], n: number)` returns the `n` largest totals with `toSorted` and a
  two-key comparator (total descending, then id), a corrected row replaced with `with`
  at its `findIndex` (guarding `-1`: `with` counts a negative index from the end,
  `[1, 2, 3].with(-1, 9)` printed `[ 1, 2, 9 ]`, probe, so a missing row would
  silently replace the last one), and prints the report plus the input to show it
  unchanged.
- What-ifs: default sort on numbers (`[ 1, 10, 9 ]`); `with(5, 1)` on a 3-item array
  throws `RangeError: Invalid index : 5` (probe), while index assignment would grow the
  array; `reduce` on `[]` without an initial value (`TypeError: Reduce of empty array
  with no initial value`) and with one (`0`); `[].every(...)` is `true`; a comparator
  that returns a boolean: broken/sort-boolean.mts gives `TS2345: Argument of type '(a:
  number, b: number) => boolean' is not assignable to parameter of type '(a: number, b:
  number) => number'.` (probe; first broken/ command of the chapter), and the text
  explains from the spec why the run-time result is unreliable (`true`/`false` become 1
  and 0, never negative), without running it.
- Mistakes (step 7): totals sorted without a comparator. examples/1.5/sort-strings.mts
  sorts `[100000, 25000, 7500]` (minor units) for a "smallest first" report and prints
  `[ 100000, 25000, 7500 ]` (writer probes); symptom: $1,000.00 listed before $250.00;
  diagnosis: print `String(x)` of each item, the order is the text order; fix
  `toSorted((a, b) => a - b)`, which also leaves the input alone (back to Section 1.2.5
  for the mutation half of scenario (b)).
- Trade-offs: methods vs a `for...of` loop (methods state the intent; a loop can stop
  early, do two things in one pass and is easier to step through); `forEach` only for
  effects; chained methods build one intermediate array per step (eager; 1.5.6 shows
  the lazy alternative); mutate only arrays the function itself created (a local
  `push` is fine), copy everything received (opinion with reason: callers and React
  state, Section 2.3.4, share references); `sort` in place when the array is yours and
  large, `toSorted` otherwise.
- Performance/security/testing: each method is a full pass, so `filter(...).map(...)`
  walks the data twice, and a change-by-copy method copies the whole array (no timing;
  Chapter 1.9); security: nothing specific (one sentence); testing: keep a copy of the
  input before the call (`[...input]` or `structuredClone`, Section 1.3.6) and assert
  it is unchanged afterwards; test ties to see stability.
- Terms defined: change-by-copy array methods (`toSorted`, `toReversed`, `toSpliced`,
  `with`); sort stability; (allowed row) comparator.
- Examples: array-methods.mts, order-report.mts, sort-strings.mts,
  broken/sort-boolean.mts, broken/tsconfig.json.

### 1.5.3 Map, Set and grouping

- Motivation: scenario (a) and (c): counting orders per status and finding one by id
  scanned the whole array; the SKU dictionary broke on `constructor`. Earlier chapters
  already used a `Map` (tenant sources, Section 1.1.8; the formatter cache, Section
  1.4.8) and a `Set` (Section 1.2.9) with one-line glosses; this section defines them.
- Intuition: a `Map` is a cloakroom: any item can be the ticket, and the ticket gets
  back exactly your coat. A plain object is a cabinet of labelled drawers: labels must
  be strings or symbols, and drawers inherited from the cabinet's prototype are already
  there. A `Set` is a guest list: each name at most once.
- Definitions and internals:
  - **`Map`** (defined here): keys of any type compared with SameValueZero (Section
    1.4.3), so object keys match by reference; insertion order; `size`; the methods
    (inline table); entries are `[key, value]` pairs. The specification requires
    average access "sublinear on the number of elements" (hash tables or similar;
    quoted, section 6), unlike an array's linear scan. `new Map(Object.entries(obj))`
    and `Object.fromEntries(map)` convert; `JSON.stringify(map)` printed `{}` (probe).
    A `Map` keeps every key and value alive until deleted (Chapter 1.9); `WeakMap`
    named in one sentence (Chapter 1.9). `structuredClone` copies Maps (Section 1.3.6).
  - **`Set`** (defined here): unique values by SameValueZero, insertion order, `add`
    (returns the set; a present value changes nothing), `has`, `delete`, `size`;
    dedupe with `[...new Set(items)]` (spread works because a Set is iterable, Section
    1.5.4, one clause).
  - **ES2025 Set methods** (defined here): `union`, `intersection`, `difference`,
    `symmetricDifference` (new Sets) and `isSubsetOf`, `isSupersetOf`,
    `isDisjointFrom` (booleans); probe with catalog sets `{mug, pen, cap}` and
    `{pen, hat}` printed `Set(4) { 'mug', 'pen', 'cap', 'hat' }`, `Set(1) { 'pen' }`,
    `Set(2) { 'mug', 'cap' }`, `Set(3) { 'mug', 'cap', 'hat' }` and `false true true
    true` for the predicates. The argument must be set-like (inline table); a Map
    works by its keys. `lib` one line here (the override, toolchain rules) with the
    `::: version` facts in 1.5.1's box.
  - **`Object.groupBy` / `Map.groupBy`** (defined here; ES2024): the callback returns
    each item's group key; `Object.groupBy` returns a null-prototype object with string
    keys (printed `[Object: null prototype] { a: [...], b: [...] }`, probe; TypeScript
    types each group as possibly missing, read with `?? []`), `Map.groupBy` a Map whose
    keys keep their type and identity (printed `Map(2) { 'a' => [...], 'b' => [...] }`).
    Both keep the items' order inside each group.
  - The comparison table (allowed): Map vs plain object as a dictionary vs Set.
- Smallest example: examples/1.5/map-set-basics.mts: a `Map<string, number>` of stock by
  SKU (set, get of a missing key, has, delete, size, iteration with `[sku, qty]`), a
  `Set` deduping SKUs, the `Object.keys` vs Map key-order lines, `JSON.stringify(map)`
  and the `Object.fromEntries` fix.
- Realistic: examples/1.5/catalog-sets.mts: two tenants' catalogs as Sets; which SKUs to
  add to tenant B (`difference`), shared SKUs (`intersection`), whether B's catalog is a
  subset of the master catalog; then orders grouped with `Map.groupBy` by status and a
  `Map<string, number>` of counts per status built in one loop with `get(...) ?? 0`.
- What-ifs: re-setting a key keeps its place, delete-then-add moves it to the end
  (probes above); a Set method with an array argument throws `TypeError: The .size
  property is NaN` (probe; the array comes from `JSON.parse`, typed `any`, Section
  1.3.3, because tsc rejects an array argument: the writer may show that error from
  broken/set-array.mts after probing its text); a Map as the argument works (`new Set([1, 2]).difference(new Map([[1, "a"]]))`
  printed `Set(1) { 2 }`); `Object.groupBy` result compared with
  `assert.deepEqual(groups, { a: [...] })` fails because the prototypes differ (probe:
  "Expected values to be strictly deep-equal:"), testing paragraph.
- Mistakes (step 7): a Map keyed by objects rebuilt from JSON: `tags.get({ id: "A-1" })`
  printed `undefined` while `tags.get(order)` printed `vip` (probe `vip undefined`);
  symptom: tags vanish after an order is reloaded; diagnosis: SameValueZero compares
  object keys by reference (Section 1.4.3); fix: key by `order.id`
  (examples/1.5/object-keys.mts prints the broken and fixed reads). The `constructor`
  dictionary bug of scenario (c) is left for exercise Guided 2 (1.5.9).
- Trade-offs: object (or interface) for records with known fields; `Map` for keys known
  only at run time, non-string keys, frequent adds and deletes, and counts; objects at
  JSON boundaries (convert); `Set` vs array `includes` for repeated membership tests;
  `Object.groupBy` when the result goes to JSON, `Map.groupBy` for non-string keys or
  when order and identity matter. Opinion with reason: a dictionary of user-supplied
  keys is a `Map` (no inherited keys, no `__proto__` hazard, Section 1.3.3's prototype
  pollution).
- Performance/security/testing: membership and lookup do not scan (spec wording; no
  timing, Chapter 1.9); an ever-growing Map is a memory leak (Chapter 1.9); security:
  back to prototype pollution (Section 1.3.3), which Maps avoid; testing:
  `assert.deepEqual` compares Map and Set contents ignoring order (probe), so assert
  order with `[...map]` when order matters; compare `Object.groupBy` results with
  `Object.entries`.
- Terms defined: `Map`; `Set`; ES2025 Set methods; `Object.groupBy`/`Map.groupBy`;
  (allowed row) set-like object.
- Examples: map-set-basics.mts, catalog-sets.mts, object-keys.mts,
  broken/set-array.mts (if used); examples/tsconfig.json gets the `lib` override.

### 1.5.4 Iterables and the iterator protocol

- Motivation: `for...of` and spread work on arrays, strings, Maps, Sets and
  `Intl.Segmenter` results (Sections 1.4.6 and 1.4.13 promised the reason) but throw on
  a parsed JSON object; Acme Orders' own collections (the lab's index) should loop like
  built-ins without exposing their internal arrays.
- Intuition: a ticket dispenser. The iterable is the machine; asking it for a
  dispenser roll (`[Symbol.iterator]()`) gives an iterator; each pull (`next()`) gives
  one ticket and says whether the roll is empty. A new roll starts from the first
  ticket; an empty roll stays empty.
- Definitions and internals:
  - **iterator** (defined here; row "iterable; iterator; iterator protocol"): an object
    with `next()` returning an iterator result `{ value, done }`; optionally `return()`,
    which consumers call when they stop early.
  - **iterable** (defined here): an object with a `[Symbol.iterator]()` method that
    returns a fresh iterator. **`Symbol.iterator`** (defined here): the well-known
    symbol (Section 1.4.2) consumers look up. `Symbol.iterator in Map.prototype` is
    `true`, `in Object.prototype` `false` (probe).
  - **iterator protocol** (defined here): the agreement between consumers (inline
    table) and producers; built-in iterators are also iterable and return themselves
    (`it[Symbol.iterator]() === it`), so they are one-shot. The string iterator yields
    code points (Section 1.4.6: `[..."A\u{1F44D}"].length` 2 vs `.length` 3, probe; the
    emoji written as an escape, never raw, as in Chapter 1.4); `Map` yields `[key,
    value]` entries, `keys()`/`values()`/`entries()` give the other views.
  - The built-in iterables table (allowed). TypeScript names (inline table); tsc's
    TS2488 for a plain object.
- Smallest example: examples/1.5/manual-iteration.mts: an array's iterator driven by
  hand (probe printed `{ value: 1, done: false }` three times with 1, 2, 3 and then
  `{ value: undefined, done: true }`), the code-point spread line, and the
  `Intl.Segmenter` segments check (`true function`).
- Realistic: examples/1.5/order-batch.mts: `class OrderBatch` (Section 1.3.4) holding
  `#rows` and implementing `[Symbol.iterator]()` by hand with a closure-held index
  (Section 1.1.5) returning `{ next }`; then `for...of`, spread, destructuring
  (`const [first, ...rest] = batch`), `new Set(batch)` and `Array.from(batch, (row) =>
  row.id)` all work; iterating the batch twice gives the same rows because each call
  makes a new iterator. 1.5.5 rewrites the method as a generator.
- What-ifs: the same iterator spread twice (`[ 1, 2, 3 ] []`) vs the iterable twice;
  `break` calls `return()` (probe printed `return called` for a hand-written iterator
  with a logging `return`); destructuring from a Set (`a [ 'b', 'c' ]`); `for...in`
  named once.
- Mistakes (step 7): `for...of` over a parsed JSON object: run-time `TypeError: parsed
  is not iterable` (probe; the value comes from `JSON.parse`, typed `any`, Section
  1.3.3, so tsc does not stop it) and tsc's TS2488 when the object is typed
  (broken/not-iterable.mts); diagnosis: plain objects have no `[Symbol.iterator]`;
  fix: `Object.entries(obj)` or `Object.values(obj)` (examples/1.5/not-iterable.mts).
- Trade-offs: returning an iterable (no copy, works with every consumer, can be lazy)
  vs an array (reusable, `length`, index access, every array method); make each
  `[Symbol.iterator]()` call return a fresh iterator so the object can be looped twice;
  never return the internal array itself (Section 1.3.5's private state).
- Performance/security/testing: one result object per item (engines optimize the
  built-ins; no timing, Chapter 1.9); security: spreading an iterable from outside can
  exhaust memory if it never ends (1.5.5); testing: loop every iterable twice in tests
  to catch one-shot sources.
- Terms defined: iterable; iterator; iterator protocol; `Symbol.iterator`.
- Examples: manual-iteration.mts, order-batch.mts, not-iterable.mts,
  broken/not-iterable.mts.

### 1.5.5 Generators and lazy evaluation

- Motivation: 1.5.4's hand-written iterator needed an index, a `done` flag and a result
  object for every item; scenario (d) built two full arrays of 200,000 orders before
  writing the first CSV row.
- Intuition: a generator is a cook with a bookmark: cook until a dish is ready
  (`yield`), hand it over, keep the bookmark, and continue only when the next order
  comes in. Eager code cooks the whole menu first; lazy code cooks to order.
- Definitions and internals:
  - **generator** (defined here; row "generator; `yield`"): calling a `function*` runs
    none of its body and returns a generator object, which is an iterator and an
    iterable (`g[Symbol.iterator]() === g` printed `true`, probe); each `next()` runs
    the body to the next `yield` (or the end); a `return` value ends with `done: true`
    and is not part of `for...of` or spread (`[...two()]` printed `[ 1 ]`, probe);
    `return()` closes it early (`{ value: undefined, done: true }`, probe), which
    `break` does for you; cleanup on early exit uses `finally` (Chapter 1.7, one
    clause, no code). Generator methods (`*rows()`, `*[Symbol.iterator]()`).
    `Generator<T, TReturn, TNext>` (inline table).
  - **`yield`** (defined here): pauses and hands out one value; `yield*` delegates
    (inline table).
  - **lazy evaluation** (defined here): computing each value only when a consumer asks;
    eager evaluation computes everything first. Infinite sequences are fine
    (`while (true)` inside a generator) as long as the consumer stops.
  - Figure 1.5.1 (section 1 rules).
- Smallest example: examples/1.5/generator-basics.mts: a generator that logs `start`,
  yields `a`, logs `after a`, yields `b`, logs `end`; a `for...of` that logs `got ...`
  and breaks after `a` printed `start`, `got a` and nothing else (probe), so the code
  after a `yield` runs only when the next item is requested.
- Realistic: examples/1.5/csv-rows.mts: `OrderBatch` from 1.5.4 rewritten with
  `*[Symbol.iterator]() { yield* this.#rows; }` (one line instead of the closure), and
  `function* csvRows(orders: Iterable<OrderRow>)` yielding a header and one line per
  placed order; the consumer writes three lines and stops; a counter in the source
  generator prints how many orders were read (writer probes; expected far fewer than
  the 200,000 the eager version reads).
- What-ifs: the return value is not spread; `yield*` passes on the inner return value
  (`inner returned r`, `[ 1, 2, 3 ]`); an infinite Fibonacci generator limited by a
  counting `for...of` with `break` (no helpers yet; printed with `join`); `next(value)`
  two-way (`1 10 14`), one paragraph, "rarely needed in application code".
- Mistakes (step 7): argument checks inside a generator run late:
  `pages(0)` returned a generator without error (`created object`) and the
  `RangeError: bad size 0` appeared only at the first `next()` (probe), far from the
  bad call; diagnosis: a generator's body, checks included, runs on the first pull;
  fix: a plain function that checks the arguments and returns the inner generator
  (examples/1.5/lazy-validation.mts prints both versions; the lab's `paginate` uses
  the fix).
- Trade-offs: generator vs hand-written iterator (less code, `return()` built in) vs
  array (reusable, random access, easier to debug); laziness moves work, errors and
  side effects to the moment of pulling, and reads the source as it is then (the same
  time-not-position lesson as Section 1.1.6's stale closures); generator objects are
  one-shot; async generators and `for await` produce values that arrive later
  (Chapter 1.6, one sentence).
- Performance/security/testing: memory stays flat while streaming (one item at a time);
  each `next` call costs a little (no timing, Chapter 1.9); security: lazy reading lets
  a consumer cap the work on input whose size an outsider controls (1.5.6's `take`);
  testing: wrap the source in a counting generator and assert how many items were
  pulled; test early exit.
- Terms defined: generator; `yield`; lazy evaluation.
- Examples: generator-basics.mts, csv-rows.mts, lazy-validation.mts, generator
  what-ifs (writer may fold into generator-basics.mts and logs).

### 1.5.6 Iterator helpers: lazy pipelines

- Motivation: scenario (d) again: generators give laziness, but `filter` and `map` on an
  array are eager, and before ES2025 every lazy `map` or `take` had to be a hand-written
  generator.
- Intuition: an assembly line that moves only when the packer at the end pulls the
  next item; array methods are batch stations that each process the whole batch before
  passing it on.
- Definitions and internals:
  - **iterator helpers** (defined here; ES2025): methods on `Iterator.prototype`, so
    every built-in iterator (array, Map, Set iterators) and generator object has them.
    Lazy: `map`, `filter`, `take`, `drop`, `flatMap` return a new iterator and do no
    work yet. Terminal: `toArray`, `reduce`, `forEach`, `some`, `every`, `find` pull
    until done or decided. Probe: an infinite counting source with `filter(even)`,
    `map(x * 10)`, `take(2)`, `toArray()` logged `pull 0`, `pull 1`, `pull 2` and
    printed `[ 0, 20 ]`. `Iterator.from` wraps any iterable or a plain `{ next }`
    object. Helper results are one-shot iterators. There are no `sort`, `reverse`,
    `length` or index access: those need every item (the table, allowed).
  - TypeScript: helper results are `IteratorObject<T, undefined, unknown>` (probe);
    without lib es2025, tsc reports TS2693/TS2339 (shown in the lab, 1.5.7).
- Smallest example: examples/1.5/helpers-basics.mts: the pull log above;
  `Iterator.from([1, 2, 3, 4, 5]).drop(1).take(2).toArray()` printed `[ 2, 3 ]`; a
  Map's `entries()` with `filter` and `map`.
- Realistic: examples/1.5/export-pipeline.mts: a source generator of 200,000 synthetic
  orders that counts pulls; the array version (`Array.from(source).filter(...).map(...)
  .slice(0, 50)`) and the helper version (`.filter(...).map(...).take(50).toArray()`)
  produce the same 50 rows; prints both pull counts (writer probes; the array version
  pulls 200,000).
- What-ifs: `toArray()` twice on the same helper (`[ 2, 4, 6 ] []`, probe);
  `Iterator.from` of a plain `{ next }` object (`[ 0, 2, 4 ]`); `drop(-1)` throws
  `RangeError: -1 must be positive` (probe); the Fibonacci generator of 1.5.5 with
  `drop(5).take(3)` (`[ 5, 8, 13 ]`, probe).
- Mistakes (step 7): a pipeline with no terminal does nothing: a "send reminder" step
  written as `.map(sendReminder)` on `orders.values().filter(isOverdue)` and never
  consumed sends nothing; examples/1.5/no-consumer.mts prints `sent: 0` and the
  pipeline as `Object [Iterator Helper] {}` (writer probes); diagnosis: lazy helpers
  run only when pulled; fix: `forEach(sendReminder)` for effects, or `toArray()` when
  the results are needed.
- Trade-offs: arrays when the data is small and already in memory, or you need
  `length`, indexes, sorting or several passes; helpers for large, endless or
  expensive sources with early stop; generators when the step is not a plain map or
  filter (batching, state across items); readability for teammates who know array
  methods. Newer helpers (`Iterator.concat`, `chunks`) are in the version box, not
  used.
- Performance/security/testing: no intermediate arrays; one callback call per pulled
  item per step (no timing, Chapter 1.9); security: `take(n)` caps work on input sizes
  an outsider controls; testing: count pulls (1.5.5) and assert the pipeline stops
  early.
- Terms defined: iterator helpers (`Iterator.prototype.map`, `filter`, `take`, `drop`,
  `toArray`; the others named in the same row).
- Examples: helpers-basics.mts, export-pipeline.mts, no-consumer.mts.

### 1.5.7 Guided lab: an in-memory order index and lazy pagination

- Matches part-01.md section 6 row 1.5: creates acme-orders/src/orders/order-index.mts,
  src/lib/paginate.mts and their tests; changes acme-orders/tsconfig.json `lib` from
  es2024 to es2025. Needs Chapter 1.3's `Order` (with Chapter 1.4's currency argument)
  and `OrderStatus`. Nothing under acme-orders/web/ is touched (web/tsconfig.json sets
  its own `lib`); no package.json change.
- Steps (each with code and real output):
  (1) the problems in prose (scenarios a and e);
  (2) src/orders/order-index.mts (API below);
  (3) `npm run typecheck` fails: TS2550 for `difference` ("Do you need to change your
  target library? Try changing the 'lib' compiler option to 'es2025' or later.", probe)
  and TS2693/TS2339 for `Iterator.from` and helpers once paginate.mts exists (writer
  chooses the order and shows the trimmed tsc output); change `"lib": ["es2024",
  "esnext.temporal"]` to `["es2025", "esnext.temporal"]` in acme-orders/tsconfig.json
  (one line: "`lib` lists the built-in APIs TypeScript knows; Chapter 1.12"), and
  remove the temporary override from examples/tsconfig.json, which extends that file;
  (4) src/orders/order-index.test.mts;
  (5) src/lib/paginate.mts;
  (6) src/lib/paginate.test.mts;
  (7) `npm test` and `npm run typecheck` in acme-orders/ (real output; the count rises
  from 146, the count after Chapter 1.4, by the new tests; durations vary), and
  `npm run typecheck:examples` at the root.
- API (prototype-verified shape, section 6; the writer may refine names and logs
  changes):
  - src/orders/order-index.mts: `export class OrderIndex` holding
    `#byId = new Map<string, Order>()` and `#idsByStatus = new Map<OrderStatus,
    Set<string>>()`. `get size(): number`; `add(order)` (`RangeError` on a duplicate
    id); `get(id): Order | undefined`; `refresh(id)` (`RangeError` for an unknown id;
    removes the id from every status set, then files it under the order's current
    status: the index cannot see `place()` or `cancel()` happen, so callers refresh
    after a change, and the text says so); `*[Symbol.iterator](): Generator<Order,
    void, undefined>` with `yield* this.#byId.values()` (insertion order);
    `*withStatus(status)` yielding the orders of one status lazily;
    `countByStatus(): Map<OrderStatus, number>`; `byTenant(): Map<string, Order[]>`
    with `Map.groupBy(this.#byId.values(), (order) => order.tenantId)`;
    `reconcile(shippedIds: ReadonlySet<string>)` returning `{ unknown: Set<string>;
    notShipped: Set<string> }` with `shippedIds.difference(this.#byId)` (a Map is
    set-like by its keys, 1.5.3) and `placed.difference(shippedIds)`; private
    `#file(order)` doing get-or-create of the status Set by hand (the version box says
    why `getOrInsertComputed` is not used). Header comment
    `// file: acme-orders/src/orders/order-index.mts`.
  - order-index.test.mts (prototype had 4 tests; at least): size, lookup and duplicate
    `RangeError`; an order placed but not refreshed is missing from
    `withStatus("placed")`, present after `refresh` (`countByStatus` entries
    `[["draft", 4], ["placed", 1]]` for the five-order fixture); `byTenant` keys in
    insertion order (`["acme", "bolt"]`) and group contents; `reconcile` (`unknown`
    `["Z-9"]`, `notShipped` `["A-2"]`); `for...of` over the index twice gives the same
    ids.
  - src/lib/paginate.mts: `export interface Page { readonly number: number; readonly
    items: readonly Order[] }`; `export function paginate(source: Iterable<Order>,
    pageSize: number): Generator<Page, void, undefined>` validates the page size
    eagerly (`RangeError` unless a safe integer of at least 1; 1.5.5's fix) and returns
    the inner `function* pagesOf(...)` that fills a page with `for...of` and yields it
    (last page shorter, no empty page); `export function pageAt(source, number,
    pageSize): Page` with `Iterator.from(source).drop((number - 1) * pageSize)
    .take(pageSize).toArray()` (validates `number` as a safe integer of at least 1 too).
    `Order` is imported with `import type` from ../orders/order.mts; a comment says
    Chapter 1.11 makes `paginate` work for any item type and removes that import.
  - paginate.test.mts (prototype had 1 combined test; the writer splits by topic):
    `paginate` over a counting source pulls exactly `pageSize` items for the first page
    (prototype: 2 for page size 2), page sizes `[2, 2, 1]` for five orders, a bad page
    size throws at the call, not at the first `next()`; `pageAt(source, 2, 2)` returns
    the 3rd and 4th orders and pulls 4 items; `index[Symbol.iterator]().filter(...)
    .map(...).toArray()` works because generator objects have the helpers.
- The text says what this lab does not solve (two or three sentences): the index must be
  refreshed by hand (Chapter 1.11's typed event bus can notify it); `pageAt` re-reads
  from the start for every page (fine in memory; databases page with indexes, Part 06;
  API pagination with offsets or cursors is Chapter 7.2); the index lives in one
  process's memory and grows until orders are removed (Chapter 1.9).
- Terms defined: none.

### 1.5.8 Common mistakes and debugging clinic

- New material only (core sections own: default numeric sort, boolean comparator,
  object keys by reference, plain object not iterable, late generator validation,
  pipeline without a consumer; the 1.2.5 mutation is not repeated). Each with broken
  code, real output, symptom, diagnosis, fix:
  1. Changing a collection while looping over it: a loop that adds follow-up SKUs to the
     Set it iterates visits the new items too (probe with a guard: `[ 1, 2, 3, 4, 5, 6
     ]`), and a `for...of` that pushes onto its array also visits the pushed items
     (probe `[ 1, 2, 3, 10, 20 ]`); deleting the current item is safe (probe: deleting
     2 while at 1 printed `set 1`, `set 3`). Symptom: a loop that never ends or
     processes new items twice; diagnosis: Map, Set and array iterators read the live
     collection (spec: Map and Set visit entries added during iteration); fix: loop
     over a snapshot (`[...set]`) or collect changes and apply them after the loop
     (examples/1.5/clinic-live-iteration.mts; the unguarded version is never run).
  2. A Map sent as JSON arrives empty: an API response built with `{ counts }` where
     `counts` is a Map serializes to `{"counts":{}}` (writer probes); diagnosis:
     `JSON.stringify` reads own enumerable properties only; fix:
     `Object.fromEntries(counts)` (string keys) or `[...counts]` (entries), and a
     test that round-trips the response (examples/1.5/clinic-map-json.mts).
  3. The order index out of sync with its orders: `place()` called without `refresh`
     (the lab's design point): `countByStatus()` says 0 placed while a recount of the
     orders themselves with `Map.groupBy` says 1; diagnosis: an index is a copy of
     facts and goes stale like Section 1.1.6's captured values; fix: refresh at every
     change, or recompute when in doubt and compare in a test
     (examples/1.5/clinic-stale-index.mts uses a small copy of the index shape, not
     acme-orders code).
  4. Debugging method: print iterators by converting a finite copy (`[...it]` consumes
     it; print from a fresh call instead), print Maps with `[...map]` to see order,
     wrap a source in a counting or logging generator to see what is pulled and when,
     and check `Symbol.iterator in value` when a loop throws "is not iterable"
     (examples/1.5/clinic-inspect.mts).
- Examples: clinic-live-iteration.mts, clinic-map-json.mts, clinic-stale-index.mts,
  clinic-inspect.mts (writer may rename; logs).
- Terms defined: none.

### 1.5.9 Exercises

- Six exercises, two per tier, in prose inside `::: exercise` callouts (no code or
  output in the section); solutions in 1.5.13, files in examples/1.5/solutions/
  (self-contained; tests run with `node --test`; a solution module exports only, any
  demo in a `*-demo.mts` file). Every exercise that fixes or extends given code names
  its starter file in examples/1.5/exercises/ and tells the reader to copy it into
  solutions/. Starter files are type-checked by typecheck:examples, run, and print the
  buggy behavior the Answer Key shows.
  - Guided 1 (fix): a "largest orders" report sorts the array it receives and sorts
    totals without a comparator; the caller's list comes back reordered and $1,000.00
    ranks below $250.00. Fix with `toSorted` and a numeric comparator with an id
    tie-breaker; tests assert the input is unchanged and ties keep a stable order.
    Starter: examples/1.5/exercises/ex-largest-orders.mts; solution
    ex-largest-orders.mts + test.
  - Guided 2 (fix): SKU counts kept in a `Record<string, number>` object report
    `function Object() { [native code] }1` for the SKU `constructor` (probe printed
    `{ MUG: 2, constructor: 'function Object() { [native code] }1' }`). Rewrite with a
    `Map<string, number>` and return entries sorted by count; tests include
    `constructor` and `__proto__` SKUs. Starter: examples/1.5/exercises/ex-sku-counts.mts;
    solution ex-sku-counts.mts + test.
  - Independent 1 (write): `class DateRange` (Temporal from Section 1.4.7) whose
    `*[Symbol.iterator]()` yields each `Temporal.PlainDate` from start to end
    inclusive; tests: spread, two loops over one range give the same dates, an empty
    range when end is before start, and `Iterator.from(range).filter(weekday).take(3)`
    (ex-date-range.mts + test). Dates printed with `toString()` (Chapter 1.4 rule). No
    starter.
  - Independent 2 (write): `diffTags(before: ReadonlySet<string>, after:
    ReadonlySet<string>)` returning `{ added, removed, kept }` with ES2025 Set methods,
    with a table test (ex-diff-tags.mts + test). No starter.
  - Challenge 1 (extend): an export that builds full arrays (`orders.filter(...).map(...)`)
    to write the first 20 rows; the starter prints how many orders it read (all of
    them). Extend it into a lazy pipeline (a generator source and iterator helpers)
    that reads only what it needs, with a test that counts pulls. Starter:
    examples/1.5/exercises/ex-lazy-export.mts; solution ex-lazy-export.mts + test.
  - Challenge 2 (extend): a per-tenant queue drain that empties tenant A's queue before
    starting tenant B's (unfair: the starter prints `A1 A2 A3 A4 B1 C1` or similar,
    writer probes). Extend it into a generator `roundRobin(queues: ReadonlyMap<string,
    readonly string[]>)` that yields one item per tenant per round, lazily, so
    `take(n)` stops early; tests for fairness, uneven queues, empty queues and early
    stop. Starter: examples/1.5/exercises/ex-round-robin.mts; solution
    ex-round-robin.mts + test.
- Exercise solution notes for 1.5.13 are recorded in this plan by the 1.5.9 writer
  (each solution probed with a throwaway run; starter files kept). The notes quote only
  output that a saved file (starter, solution, test or demo) prints.

### 1.5.10 Interview questions

- 10 questions in `::: interview` callouts: bold numbered question, model answer, one
  follow-up question; follow-up answers (2-3 sentences) in 1.5.13. Ceiling 1,000 prose
  words including the heading and the "Follow-up notes" line. Length plan (decision
  2026-12-01 "Section 1.2.11 word budget"; 1.3.11 landed at 944 and 1.4.11 within its
  ceiling this way): question text at most 12 words, model answers 72-78 words,
  follow-ups at most 6 words, so ten callouts total about 940-980 words. Questions:
  1. Which array methods mutate, and how do you avoid it?
  2. Why does `[10, 9, 1].sort()` give `[1, 10, 9]`?
  3. What does a stable sort guarantee, and when does it matter?
  4. When do you choose a `Map` over a plain object?
  5. How do `Map` and `Set` compare keys?
  6. What is the difference between an iterable and an iterator?
  7. What happens when a `for...of` loop exits with `break`?
  8. What is a generator, and how does `yield` work?
  9. What does lazy evaluation buy you, and what does it cost?
  10. How do iterator helpers differ from array methods?
- No new examples; answers cite the chapter's example files by name. Follow-up notes for
  1.5.13 are recorded in this plan under "Interview follow-up notes".

### 1.5.11 Self-check quiz

- 9 numbered short-answer questions, no answers here. 3 "what does this print"
  questions with code in examples/1.5/quiz/: q1-arrays.mts (a three-number array
  sorted without a comparator, `toSorted` of it, `with`, and the original printed
  last); q4-map-set.mts (re-set key order, delete-then-add order,
  `new Set([1, "1", 1]).size`, a Map read with a rebuilt object key); q7-generator.mts
  (a logging generator consumed with `take(1).toArray()`, then its return value via
  spread). Shown without output; real output and answer notes recorded in this plan
  under "Quiz answer notes". Other questions: why `[].every(...)` is `true`; why
  `Object.groupBy`'s result fails `assert.deepEqual` against an object literal; why
  spreading the same `values()` iterator twice gives an empty second array; why
  `[..."A\u{1F44D}"].length` is 2 (escape in the question, not a raw emoji); what a
  helper pipeline without `toArray` or `forEach` does; why the lab's `paginate` checks
  its page size outside the generator.

### 1.5.12 Summary, cheat sheet and further reading

- Summary paragraph of 1.5.2-1.5.7.
- Cheat sheet: one runnable, type-checked file examples/1.5/cheat-sheet.mts whose
  comments state the rules (copy with `toSorted`/`toReversed`/`toSpliced`/`with`, mutate
  only your own arrays; always pass a comparator for numbers, `localeCompare` for text;
  sorts are stable; `Map` for dynamic keys, `Set` for membership, keys by SameValueZero
  and object identity; Set methods need set-like arguments; `Map.groupBy` keeps key
  types, `Object.groupBy` makes a null-prototype object; iterables give fresh
  iterators, iterators are one-shot; generators run on demand, validate outside them;
  helpers are lazy until a terminal method; `take` before anything infinite), with real
  output. It copies (not imports) any helper it needs from earlier files.
- Further reading (fetch each on the day; list only pages that load; at most eight
  bullets; official docs and primary sources only): MDN "Iteration protocols"; MDN
  "Iterators and generators" guide; MDN "Keyed collections" guide; MDN `Array`
  ("Copying methods and mutating methods" section); MDN `Set` ("Set composition" and
  "Set-like objects"); MDN `Iterator` (helpers); MDN `Map.groupBy`; ECMAScript
  "Iteration" clause (tc39.es/ecma262/#sec-iteration). URLs in section 6.

### 1.5.13 Answer Key

- 700-770 prose words: 9 quiz answers with explanations (quiz files re-run, output must
  match the plan notes; answers cite saved files only), all six exercise solutions with
  real output (files in examples/1.5/solutions/; the four starters named), 10 interview
  follow-up answers of 2-3 sentences each. Insert code and output by script from the
  files and real runs. Six solutions with four starters will not fit in full: show each
  solution's key lines with a `// excerpt:` header that is a verbatim substring of the
  file, and the filtered `node --test` output; say the full files are in
  examples/1.5/solutions/ (decision 2026-12-02, 1.3.14).

## 2. Terms

Owned by this chapter (part-01.md section 3), with the defining section:

| Term | Section |
| --- | --- |
| change-by-copy array methods (`toSorted`, `toReversed`, `toSpliced`, `with`) | 1.5.2 |
| sort stability | 1.5.2 |
| `Map` | 1.5.3 |
| `Set` | 1.5.3 |
| ES2025 Set methods | 1.5.3 |
| `Object.groupBy` / `Map.groupBy` | 1.5.3 |
| iterable; iterator; iterator protocol | 1.5.4 |
| `Symbol.iterator` | 1.5.4 |
| generator; `yield` | 1.5.5 |
| lazy evaluation | 1.5.5 |
| iterator helpers (`Iterator.prototype.map`, `filter`, `take`, `drop`, `toArray`) | 1.5.6 |

Additional glossary rows allowed (writer decides and logs): comparator (1.5.2), set-like
object (1.5.3), one row per term in "iterable; iterator; iterator protocol" if the
writer prefers three rows (1.5.4). Glossed inline, no rows: the array method family
(covered by the 1.2.2 "higher-order function" row, which gains no edit), array-like,
mutating method, short-circuit, dictionary, hash table, linear scan, insertion order,
null-prototype object, `ReadonlySet`/`ReadonlyMap`, `WeakMap`, iterator result,
consumer, one-shot, `for...in`, `yield*`, generator object, `next(value)`, infinite
sequence, `Iterator.from`, terminal helper, pull-based pipeline, pagination, index.

Glossary handling: the 1.4.6 row "`Intl.Segmenter`" says "returns an iterable (Chapter
1.5)"; the 1.5.4 writer changes it to "(Section 1.5.4)" (a reference fix, no meaning
change). The rows "higher-order function" (1.2.2), "callback" (1.2.2), "immutable
update" (2.3.4), "equality ..." (1.4.3), "symbol ..." (1.4.2), "shallow vs deep copy"
(1.3.6) and "`structuredClone`" (1.3.6) are unchanged. Book text in earlier sections
and in Part 02 is not changed now; the Part 01 review turns "Chapter 1.5" citations in
book/ into section references (part-01.md section 1).

Cross-referenced, not redefined: primitive vs object value, copying references (Section
1.1.2); closure (Section 1.1.5); stale captured values (Section 1.1.6); node:test,
node:assert/strict (Section 1.1.7); the tenant-source `Map` (Section 1.1.8); callback,
higher-order function, `map`/`filter`/`reduce` comments (Section 1.2.2); pure function
and the `sort` mutation (Section 1.2.5); the `Set` in the clinic (Section 1.2.9);
prototypes, `Object.create(null)`, prototype pollution (Section 1.3.3); classes
(Section 1.3.4); `#x` (Section 1.3.5); shallow copies and `structuredClone` (Section
1.3.6); the `Order` class (Section 1.3.8); symbols and well-known symbols (Section
1.4.2); SameValueZero, falsy 0 (Section 1.4.3); code units, code points,
`Intl.Segmenter`, `localeCompare` (Section 1.4.6); Temporal `PlainDate` (Section
1.4.7); `flatMap` and the formatter cache (Section 1.4.8); immutable updates (Section
2.3.4). Forward: promises, async generators, `for await` (Chapter 1.6); `finally`,
error classes (Chapter 1.7); modules (Chapter 1.8); garbage collection, `WeakMap`,
leaks, benchmarks (Chapter 1.9); tuples, narrowing (Chapter 1.10); generics, event
bus (Chapter 1.11); `lib` (Chapter 1.12); database indexes (Part 06); API pagination
(Chapter 7.2).

Not used at all: promises, `async`/`await`, async generators, `for await`, `finally`,
`using`, `WeakMap`/`WeakSet`/`WeakRef` code, timers, `Map.prototype.getOrInsert` and
`getOrInsertComputed` (Node.js 26.14.0 has them, TypeScript 6.0.3 types them only in
lib esnext.collection), `Iterator.concat` (not typed by TypeScript 6.0.3), any generic
declaration, `as` (other than `as const`), `!`, `satisfies`, type predicates,
`keyof`, overloads, enums, namespaces, `declare`, decorators, parameter properties,
timing output, Zod.

## 3. Lab

Matches part-01.md section 6, row 1.5 (creates src/orders/order-index.mts,
src/lib/paginate.mts + tests; changes tsconfig.json `lib` from es2024 to es2025;
needs 1.3, 1.4). Needs from earlier: acme-orders/package.json scripts `test` (tsx; glob
`{src,web}/**/*.test.*` already matches the new files) and `typecheck` (`tsc` over
`src/**/*.mts`, then `tsc -p web`); the node:test conventions of Section 1.1.7;
src/orders/order.mts (`Order` with `id`, `tenantId`, `status`, `place()`, `cancel()`,
`addLine`, and the constructor's `currency` argument from Section 1.4.8; `OrderStatus`).
No install. No package.json or web/ change.

Creates in acme-orders/:
- src/orders/order-index.mts and src/orders/order-index.test.mts (section 1, 1.5.7).
  Header comments `// file: acme-orders/src/orders/order-index.mts` and so on.
- src/lib/paginate.mts and src/lib/paginate.test.mts.

Changes: acme-orders/tsconfig.json (`"lib": ["es2025", "esnext.temporal"]`), and
examples/tsconfig.json (the temporary override added in 1.5.3 is removed; the examples
inherit es2025 from acme-orders/tsconfig.json from then on).

Clarifications (not deviations):
1. Examples need lib es2025 before the lab: examples/tsconfig.json extends
   acme-orders/tsconfig.json, and Sections 1.5.3 and 1.5.6 use Set methods and iterator
   helpers. The 1.5.3 writer adds a `lib` override to examples/tsconfig.json; the lab
   changes acme-orders/tsconfig.json as the Part plan says and removes the override, so
   the end state is exactly the Part plan's (one `lib` line in acme-orders, inherited by
   examples; web/ and examples/tsconfig.react.json keep their own es2024 lists).
   Changing acme-orders in 1.5.3 instead was rejected: the Part plan puts the change in
   the lab, and the lab's tsc error is the natural way to show it.
2. `paginate` and `pageAt` take `Iterable<Order>` (a type argument to a built-in
   generic, allowed) and import the `Order` type into src/lib/, a dependency of a
   library module on the domain that Chapter 1.11 removes when it makes `paginate`
   generic (part-01.md row 1.11). The comment and the lab text say so.
3. The index stores `Order` instances and cannot observe `place()`/`cancel()`; it
   offers `refresh(id)`. Rejected alternatives: storing snapshots (stale the same way,
   plus copies) and changing `Order` to notify the index (an event mechanism is Chapter
   1.11's event bus). The clinic (1.5.8 item 3) uses this trade-off.

Prototype (section 6) ended with `npm test` 151 tests (146 + 5) and both typecheck
commands passing with lib es2025; the real lab will add more tests (the writer counts
them). `npm test` and `npm run typecheck` must pass in acme-orders/; `npm run
typecheck:examples` and `node scripts/check-book.mjs` at the root. acme-orders/README.md
unchanged unless the writer adds one line naming the index (logged).

## 4. Word budget

6,250 prose words (part-01.md section 7: 6,300 for 1.5; within 10%: 5,670-6,930). Core
sections 1.5.2-1.5.6 total 2,700 (580, 580, 520, 540, 480); 1.5.1 400; lab 540; clinic
330; exercises 240; interview 1,000 (10 questions, 72-78-word answers, short questions
and follow-ups); quiz 140; summary 200; Answer Key 700 (floor; ceiling 770). Per-section
budgets in section 1 are ceilings, with 10-20 words of slack left by each writer, so the
chapter should land near 6,050-6,150. The chapter must land within 5,500-7,000 and
within 10% of 6,300. Five core sections instead of Chapter 1.4's six give each a little
more room (480-580 vs 460-560) while the total stays 400 words under 1.4's.

## 5. Versions (`::: version` box in 1.5.1)

From course/versions.md (part-01.md section 8): Node.js 26.14.0, TypeScript 6.0.3,
@types/node 26.6.6, tsx 4.23.15 (acme-orders `npm test` only). No new pinned rows; one
line added under course/versions.md "Runtime facts" by this plan (section 6 facts on
Node.js 26.14.0 and TypeScript 6.0.3).

Version facts for the box (each checked 2026-12-02; the writer checks each source again
on the day and drops a fact it cannot re-verify):

- Editions (tc39/proposals finished-proposals.md, "Expected Publication Year"): iterator
  helpers ("Sync Iterator helpers") and the new Set methods 2025; Array Grouping
  (`Object.groupBy`, `Map.groupBy`) 2024; Change Array by Copy and Array find from last
  2023; `flat`/`flatMap` 2019. Stable `sort` is required since ECMAScript 2019 (the
  specification's introduction). Iterators, generators, maps and sets arrived with the
  sixth edition, ECMAScript 2015 (the specification's introduction: "iterators and
  generators" among its major enhancements, built-ins expanded with "maps, sets").
- TypeScript 6.0.3 types the Set methods and iterator helpers only with `lib` es2025 or
  later (lib.es2025.collection.d.ts, lib.es2025.iterator.d.ts; TS2550, TS2693 and TS2339
  under es2024, probes); hence the lab's `lib` change.
- MDN (2026-12-02): `Set.prototype.union` "Baseline 2024, Newly available";
  `Iterator.prototype.take` "Baseline 2025, Newly available"; `Map.groupBy`,
  `Array.prototype.toSorted` and `function*` "Widely available". Browsers older than
  those releases lack the newer methods (one clause; polyfill glossed if named, as in
  Section 1.4.7).
- Newer than the book uses: `Iterator.concat` (Iterator Sequencing, finished, expected
  2026) and `Map.prototype.getOrInsert`/`getOrInsertComputed` (Upsert, finished,
  expected 2026) exist in Node.js 26.14.0 (probe), but TypeScript 6.0.3 types the
  Upsert methods only in lib esnext.collection and does not type `Iterator.concat` at
  all; iterator chunking (`chunks`, `windows`; finished, expected 2027) is not in
  Node.js 26.14.0 (`typeof Iterator.prototype.chunks` printed `undefined`). The book
  writes get-or-create and chunking by hand (the lab's `#file` and `paginate`).
  "Finished" is glossed as TC39's Stage 4 (the 1.4.4 gloss: TC39 is the committee that
  writes ECMAScript).

## 6. Verification notes

Checked on 2026-12-02 (Node.js 26.14.0 via `source /opt/nvm/nvm.sh && nvm use 26`,
V8 14.6.202.34-node.58, TypeScript 6.0.3, tsx 4.23.15; probes in a temporary
examples/zz-probe/ (type-checked by examples/tsconfig.json, with and without a
temporary lib change) and acme-orders/src/, all deleted afterwards and
acme-orders/tsconfig.json and examples/tsconfig.json restored; `git status` clean):

- Arrays: `[10, 9, 1].sort()` `[ 1, 10, 9 ]`, `toSorted((x, y) => x - y)` `[ 1, 9, 10 ]`;
  on `[3, 1, 2]`: original `[ 3, 1, 2 ]` after `toSorted`, `toSorted()` `[ 1, 2, 3 ]`,
  `toReversed()` `[ 2, 1, 3 ]`, `with(0, 9)` `[ 9, 1, 2 ]`, `toSpliced(1, 1, 7, 8)`
  `[ 3, 7, 8, 2 ]`, `with(5, 1)` `RangeError: Invalid index : 5`, `[1, 2, 3].with(-1,
  9)` `[ 1, 2, 9 ]`; stability: by
  priority `[ 'c', 'b', 'a' ]`; text: default `[ 'Zebra', 'apple', 'éclair' ]`,
  `localeCompare(b, "en")` `[ 'apple', 'éclair', 'Zebra' ]`; on `[0..4]`: `find(x > 2)`
  3, `findLast(x < 3)` 2, `findIndex(x > 9)` -1, `some` true, `every` true,
  `[[1], [2, 3]].flat()` `[ 1, 2, 3 ]`, `flatMap` `[ 1, 1, 2, 2 ]`; `[].every` true,
  `[].some` false; `[].reduce(add, 0)` 0, without initial `TypeError: Reduce of empty
  array with no initial value`; `Array.from({ length: 3 }, (_, i) => i * 2)`
  `[ 0, 2, 4 ]`; `[1, 2, 3].entries().toArray()` `[ [ 0, 1 ], [ 1, 2 ], [ 2, 3 ] ]`.
  tsc: TS2345 for a boolean comparator (text in 1.5.2); a comparator cast to `number`
  needed `as`, so the run-time behavior is not shown (the spec applies ToNumber).
- Map/Set: Set methods on `{mug, pen, cap}` and `{pen, hat}` as in 1.5.3; union with a
  Map argument `Set(4) { 'mug', 'pen', 'cap', 'hat' }`; `new Set([1, 2]).difference(new
  Map([[1, "a"]]))` `Set(1) { 2 }`; array argument `TypeError: The .size property is
  NaN`; `Object.groupBy` printed `[Object: null prototype] { a: [ { t: 'a', n: 1 }, {
  t: 'a', n: 3 } ], b: [ { t: 'b', n: 2 } ] }` over three lines and `Map.groupBy`
  `Map(2) { 'a' => [...], 'b' => [...] }`; `Object.keys({ b, 2, a, 1 })`
  `[ '1', '2', 'b', 'a' ]`, the same keys in a Map `[ 'b', '2', 'a', '1' ]`;
  `JSON.stringify(map)` `{}`; `Object.fromEntries(map)` `{ '1': 1, '2': 1, b: 1, a: 1 }`;
  a Map with an object key: `vip undefined`; `new Set([{ a: 1 }, { a: 1 }]).size` 2;
  counting `["MUG", "PEN", "MUG"]` `Map(2) { 'MUG' => 2, 'PEN' => 1 }`; `set` of an
  existing key `[ [ 'a', 9 ], [ 'b', 2 ] ]`; delete-then-add `[ 'b', 'a' ]`;
  `s.add("y") === s` true; `Record<string, number>` counts with SKU `constructor`
  `{ MUG: 2, constructor: 'function Object() { [native code] }1' }` (tsc accepts it);
  `assert.deepEqual` (strict) passed for two Maps and two Sets with different insertion
  orders and failed for `Object.groupBy([1], () => "a")` vs `{ a: [1] }` ("Expected
  values to be strictly deep-equal:"). Spec (tc39.es/ecma262, ECMAScript 2027 draft):
  "Maps must be implemented using either hash tables or other mechanisms that, on
  average, provide access times that are sublinear on the number of elements in the
  collection" (same wording for Sets); Map and Set `forEach` visit entries "in key
  insertion order" / "in value insertion order". tsc under lib es2024: TS2550
  "Property 'union' does not exist on type 'Set<string>'. Do you need to change your
  target library? Try changing the 'lib' compiler option to 'es2025' or later.";
  `ReadonlySet` `add` TS2339; `Map.get` into `number` TS2322 (`number | undefined`).
  Types printed by tsc: `Set<string | number>` for a union of string and number Sets,
  `Partial<Record<string, string[]>>` for `Object.groupBy` (not shown in the book),
  `MapIterator<[string, number]>` for `entries()`.
- Iteration: hand-driven array iterator `{ value: 1, done: false }` ...
  `{ value: undefined, done: true }`; same iterator spread twice `[ 1, 2, 3 ] []`;
  `[..."A\u{1F44D}"].length` 2, `"A\u{1F44D}".length` 3; segments
  `Symbol.iterator in segments` true, `typeof segments[Symbol.iterator]` function;
  `Symbol.iterator in Object.prototype` false, `in Map.prototype` true; a hand-written
  iterator's `return` logged `return called` on `break`; `const [first, ...rest] = new
  Set(["a", "b", "c"])` `a [ 'b', 'c' ]`; `Object.prototype.toString.call([].values())`
  `[object Array Iterator]`; JSON-parsed object in `for...of` and spread: `TypeError:
  parsed is not iterable`; tsc TS2488 `Type '{ a: number; }' must have a
  '[Symbol.iterator]()' method that returns an iterator.`; TS2339 `length` on
  `Generator<number, any, any>`; TS7053 indexing an `ArrayIterator<number>`. Live
  iteration: a Map grown inside its own loop visited the new keys (`[ 1, 2, 3, 4 ]`); a
  Set with a guard `[ 1, 2, 3, 4, 5, 6 ]`; deleting 2 while at 1 visited `set 1`,
  `set 3`; an array pushed inside `for...of` `[ 1, 2, 3, 10, 20 ]`.
- Generators: `g[Symbol.iterator]() === g` true; `next()` `{ value: 0, done: false }`,
  `return(undefined)` `{ value: undefined, done: true }`, then `next()` the same;
  `[...two()]` `[ 1 ]`; `yield*` logged `inner returned r` and spread `[ 1, 2, 3 ]`;
  two-way `echo` printed `1 10 14`; logging generator with `break` after `a` printed
  `start`, `got a`; validation inside a generator: `created object`, then `RangeError:
  bad size 0` at `next()`; `console.log(generator)` `Object [Generator] {}`;
  `Object.prototype.toString.call(gen)` `[object Generator]`; Fibonacci with
  `take(10).toArray()` printed in columns over 4 lines (hence the `join` rule),
  `drop(5).take(3).toArray()` `[ 5, 8, 13 ]`. Types: `function* g2() { yield 1;
  return "done"; }` inferred `Generator<number, string, unknown>`; `it.next()` on an
  `Iterator<number>` gives `IteratorResult<number, any>`.
- Helpers: lazy pull log `pull 0`, `pull 1`, `pull 2`, then `[ 0, 20 ]`;
  `Iterator.from([1, 2, 3, 4, 5]).drop(1).take(2).toArray()` `[ 2, 3 ]`;
  `[1, 2, 3].values().map(...)` logged `Object [Iterator Helper] {}`; one helper
  `toArray()` twice `[ 2, 4, 6 ] []`; `Iterator.from` of a plain `{ next }` object
  `[ 0, 2, 4 ]`; `drop(-1)` `RangeError: -1 must be positive`; `take(NaN)` `RangeError:
  NaN must be positive`. Types: `IteratorObject<number, undefined, unknown>` for
  helper results and `Iterator.from`; under lib es2024: TS2693 `'Iterator' only refers
  to a type, but is being used as a value here.` and TS2339 `Property 'map' does not
  exist on type 'ArrayIterator<number>'.` / `... type 'Generator<number, void,
  undefined>'.` with TS7006 on the callback parameter.
- Newer APIs on Node.js 26.14.0: `typeof Iterator.concat` function (`[ 1, 2, 3 ]` from
  `Iterator.concat([1, 2], new Set([3]))`), `Map.prototype.getOrInsert` and
  `getOrInsertComputed` function, `Iterator.prototype.chunks`, `windows`, `includes`,
  `join` and `Iterator.zip` undefined. TypeScript 6.0.3: `getOrInsert`/
  `getOrInsertComputed` only in lib.esnext.collection.d.ts; no `concat` in any lib
  file; lib.es2025.d.ts references es2024, es2025.collection, es2025.float16,
  es2025.intl, es2025.iterator, es2025.promise, es2025.regexp.
- tsconfig: with acme-orders/tsconfig.json at `"lib": ["es2025", "esnext.temporal"]`,
  `npm run typecheck` and `npm run typecheck:examples` passed and the tsc output of
  examples/1.1-1.4/broken/ was byte-identical to the es2024 output (5, 8, 9 and 6
  lines). With acme-orders unchanged and the override in examples/tsconfig.json
  instead, `npm run typecheck:examples` passed and a Set-method plus helper probe ran.
  web/tsconfig.json and examples/tsconfig.react.json list their own `lib` (es2024 with
  dom) and are unaffected. Book text that shows a `lib` line (Sections 2.1.7, 2.7.8)
  shows web/tsconfig.json and stays true.
- Lab prototype (acme-orders/src/orders/order-index.mts, src/lib/paginate.mts and one
  test file with 5 tests; shapes in section 1, 1.5.7): `npm test` 151 tests, 151 pass
  (baseline 146); `npm run typecheck` passed with lib es2025; `reconcile` with
  `shippedIds.difference(this.#byId)` type-checks (a `Map<string, Order>` is accepted as
  `ReadonlySetLike<unknown>`); `index[Symbol.iterator]().filter(...).map(...)
  .toArray()` type-checks on a generator method; `paginate` over a counting source
  pulled 2 items for the first page of size 2 and `pageAt(source, 2, 2)` pulled 4.
  Deleted afterwards; tsconfig restored.
- Editions and support: tc39/proposals finished-proposals.md (fetched 2026-12-02):
  Sync Iterator helpers 2025 (Stage 4 at the 2024-10 meeting), New Set methods 2025
  (2024-04), Array Grouping 2024, Change Array by Copy 2023, Array find from last 2023,
  `Array.prototype.{flat,flatMap}` 2019, Iterator Sequencing 2026 (2025-11), Upsert 2026
  (2026-01), iterator chunking 2027 (2026-09); the chunking README says "Stage: 4" and
  names `chunks` and `windows`. tc39.es/ecma262 (ECMAScript 2027 draft) introduction:
  ECMAScript 2019 required `Array.prototype.sort` to be stable; `sec-array.prototype.
  sort` ends "i.e., the sort is stable"; the sixth edition (ECMAScript 2015) lists
  "iterators and generators" and built-in "maps, sets". MDN statuses as in section 5. TypeScript
  tsconfig reference (typescriptlang.org/tsconfig/) lists `es2025` for `lib`.
- Anchors that exist in tc39.es/ecma262 (2026-12-02): `sec-iteration`,
  `sec-iterator-interface`, `sec-symbol.iterator`, `sec-generator-objects`,
  `sec-generator.prototype.return`, `sec-iterator.from`, `sec-iterator.prototype.take`,
  `sec-iterator.prototype.drop`, `sec-set.prototype.union`,
  `sec-set.prototype.difference`, `sec-getsetrecord`, `sec-map.groupby`,
  `sec-object.groupby`, `sec-array.prototype.sort`, `sec-sortcompare`,
  `sec-array.prototype.tosorted`, `sec-array.prototype.with`, `sec-samevaluezero`.
- URLs that loaded (HTTP 200, 2026-12-02), for further reading:
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Iteration_protocols,
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Iterators_and_generators,
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Keyed_collections,
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array
  (anchor `#copying_methods_and_mutating_methods` present),
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set
  (anchors `#set_composition`, `#set-like_objects`),
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Iterator,
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map/groupBy,
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/groupBy,
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/function*,
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Generator,
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort,
  https://v8.dev/features/iterator-helpers (published 27 March 2024),
  https://tc39.es/ecma262/#sec-iteration,
  https://raw.githubusercontent.com/tc39/proposals/main/finished-proposals.md.

Not verified yet (the writer checks on the day and logs; if unverifiable, state it as
unverified or drop it):

- tsc's exact text for `sort` on a `readonly` array (TS2339 expected) and for a Set
  method given an array (1.5.3 what-if, if shown through broken/).
- The exact printed output of every realistic example, clinic item and starter whose
  value is marked "writer probes" (pull counts in 1.5.5, 1.5.6 and Challenge 1; the
  `{"counts":{}}` JSON; the unfair round-robin order).
- Whether a symbol-keyed iterator method shows in `console.log` of an `OrderBatch`
  instance (only if the writer prints the instance).

## 7. Notes recorded by section writers

- 1.5.1 (2026-12-02): the version box names `Iterator.concat` and
  `Map.prototype.getOrInsertComputed` as finished for 2026, running on Node.js 26.14.0
  and "untyped under the book's `lib`, so the book does not use them"; the 1.5.6 and
  1.5.7 writers can point to it for why `#file` does get-or-create by hand. Dropped for
  the 400-word ceiling: the `flat`/`findLast` editions and the chunking sentence
  (chunking is absent from Node.js 26.14.0 if a later section needs it).
- 1.5.2 (2026-12-02): 570 prose words. Probed: `sort` on `readonly number[]` gives
  `TS2339: Property 'sort' does not exist on type 'readonly number[]'.`
  (broken/readonly-sort.mts). Later sections can cite examples/1.5/sorting.mts
  (stability `[ 'c', 'b', 'a' ]`) and array-what-ifs.mts; `forEach` and `reduce`
  appear in array-methods.mts. Text order shown with ASCII words, no `éclair`.
- 1.5.3 (2026-12-02): 569 prose words. examples/tsconfig.json has the temporary `lib`
  override (with a `"//"` note); the 1.5.7 lab removes the `compilerOptions` block and
  the note. Probed: an array argument to `difference` gives tsc `TS2345: Argument of
  type 'string[]' is not assignable to parameter of type 'ReadonlySetLike<unknown>'.`
  (broken/set-array.mts). Later sections can cite map-set-basics.mts (Object.keys vs
  Map order, JSON `{}`), catalog-sets.mts (Set methods, `Map.groupBy`, counts) and
  map-set-what-ifs.mts (`assert.deepEqual` on Maps and Sets).
- 1.5.4 (2026-12-02): 512 prose words. One glossary row "iterable; iterator; iterator
  protocol" plus `Symbol.iterator`. `OrderBatch` (examples/1.5/order-batch.mts) holds
  `#rows: readonly OrderRow[]` (`id`, `tenantId`, `totalMinor`) and returns a plain
  `{ next }` object typed `Iterator<OrderRow>` (not itself iterable); 1.5.5 rewrites
  the method as a generator. The instance itself is never printed (the symbol-key
  question in section 6 stays open). Later sections can cite iteration-what-ifs.mts
  (`Object [Array Iterator] {}`, `[ 1, 2, 3 ] []`, `return called`) and
  not-iterable.mts (`TypeError: parsed is not iterable`).
- 1.5.5 (2026-12-02): 504 prose words. One glossary row "generator; `yield`" plus
  "lazy evaluation". csv-rows.mts adds `status` to `OrderRow` and an eager comparison
  (`eager read: 200000 lines built: 100000` vs `orders read: 3`); the counting wrapper
  is `counted` (1.5.6 can reuse the pull-count idea). lazy-validation.mts's fix is a
  plain `pagesChecked` returning the separate generator `pageStarts` (no immediately
  called generator expression). Later sections can cite generator-basics.mts and
  generator-what-ifs.mts (`[ 1 ]`, `inner returned r`, Fibonacci `0 1 1 2 3 5 8 13 21
  34`, `1 10 14`).
- 1.5.6 (2026-12-02): 461 prose words. One glossary row "iterator helpers". A fourth
  example file, helpers-what-ifs.mts, holds the what-ifs (as 1.5.5 did). Probed:
  export-pipeline.mts `array: 50 lines, pulled 200000` vs `helpers: 50 lines, pulled
  99`; no-consumer.mts `sent: 0 Object [Iterator Helper] {}` then `sent: 2`. A short
  `::: version` note points to Section 1.5.7 for TS2693/TS2339 (not shown here).
  Re-verified: finished-proposals.md "Sync Iterator helpers" 2025; MDN
  `Iterator.prototype.take` "Baseline 2025"; lib.es2025.iterator.d.ts types `map`,
  `filter`, `take`, `drop` as returning `IteratorObject<T, undefined, unknown>`.
- 1.5.7 (2026-12-02): 527 prose words. `npm test` 156 (146 + 10). Order: index, its
  tests, paginate, its tests (both run with `node --test`), then the failing tsc
  (TS2693, four TS2339, TS2550; TS7006 filtered) and the lib change. 1.5.8 can cite
  `refresh` (index does not see `place()`, order-index.test.mts test 2) and
  paginate.test.mts (first page pulls 2, `pageAt` pulls 4). examples/tsconfig.json is
  back to its pre-1.5.3 content.
- 1.5.8 (2026-12-02): 310 prose words. Example names as planned. Items cite Sections
  1.5.2-1.5.7 and 1.1.6. Quotable results: clinic-live-iteration.mts `set: [ 1, 2, 3, 4,
  5, 6 ]`, `array: [ 1, 2, 3, 10, 20 ]`, `snapshot: [ 1, 2, 3 ] 6`; clinic-map-json.mts
  `{"counts":{}}`; clinic-stale-index.mts `index: 0 recount: 1`; clinic-inspect.mts
  `[ 0, 2, 4 ] []`, `pulled 0` then `[ 0 ]`.
- 1.5.9 (2026-12-02): 229 prose words. Four starters kept in examples/1.5/exercises/;
  solutions probed and deleted (notes below). Cross-references per exercise: 1.5.2,
  1.5.3, 1.4.7 and 1.5.5, 1.5.3, 1.5.6, 1.5.5.
- 1.5.10 (2026-12-02): 955 prose words. Questions as planned; follow-up notes in
  "Interview follow-up notes (1.5.10)" at the end of this plan.
- 1.5.11 (2026-12-02): 127 prose words. Nine questions as planned; three code files in
  examples/1.5/quiz/; answer notes in "Quiz answer notes (1.5.11)" at the end of this
  plan. No new terms.
- 1.5.13 (2026-12-02): 763 prose words. Solutions, demos and tests in
  examples/1.5/solutions/ (18 tests pass); outputs match the notes below. Follow-up 4
  probed (see decisions, "Section 1.5.13 answer key").

### Exercise solution notes (1.5.9)

Each solution was probed on 2026-12-02 with Node.js 26.14.0 using throwaway files under
examples/1.5/solutions/ (deleted afterwards); `npm run typecheck:examples` passed with
them and with the four starters in place, every line at most 90 characters, no
non-ASCII characters (checked with `LC_ALL=C grep -P '[^\x00-\x7F]'`). The 1.5.13
writer recreates and reruns them (each file starts with `// file:
examples/1.5/solutions/<name>`; solution modules only export, demos live in
`*-demo.mts`, tests never import a demo). `node --test *.test.mts` in solutions/: 18
pass, 0 fail (durations vary). Starters (kept, type-checked, each starts with a
"Starter for the exercise ..." comment; run twice with identical output):

```text
$ node examples/1.5/exercises/ex-largest-orders.mts
top 2: A-2 $49.99, A-1 $250.00
caller's list now: A-2 A-1 A-4 A-3
$ node examples/1.5/exercises/ex-sku-counts.mts
{ MUG: 2, constructor: 'function Object() { [native code] }1' }
SKUs counted: 2 of 3
$ node examples/1.5/exercises/ex-lazy-export.mts
lines: 20 last: A-57,1057 orders read: 100000
$ node examples/1.5/exercises/ex-round-robin.mts
first 4 sent: A1 A2 A3 A4
all: A1 A2 A3 A4 B1 C1 C2
```

Starter shapes. ex-largest-orders.mts: `interface Order { readonly id; readonly
totalMinor }`; `largestOrders(orders: Order[], count)` calls `orders.sort((a, b) =>
String(b.totalMinor).localeCompare(String(a.totalMinor)))` and returns `slice(0,
count)` (deviation from the plan's "without a comparator": the comparator compares the
totals as text, the way the default sort does; its comments say so);
`dollars(cents)` is `` `$${(cents / 100).toFixed(2)}` `` (no thousands separator, so
the fixed demo prints `$1000.00`); orders A-1 25000, A-2 4999, A-3 100000, A-4 25000.
ex-sku-counts.mts: `countSkus(skus: readonly string[]): Record<string, number>` with
`counts[sku] = (counts[sku] ?? 0) + 1`; input `["MUG", "constructor", "MUG",
"__proto__"]`; prints the object and `Object.keys(counts).length` "of 3" (the
`__proto__` count is lost: the assignment goes to the inherited `__proto__` setter,
which ignores a string; MDN `Object.prototype.__proto__`). ex-lazy-export.mts:
`OrderRow { id, status: "draft" | "placed", totalMinor }`, a module-level `read`
counter, `loadOrders(count): OrderRow[]` (every third order placed, `totalMinor: 1000 +
i`), `exportFirst(limit)` = `loadOrders(100000).filter(placed).map(line).slice(0,
limit)`. ex-round-robin.mts: `queues: ReadonlyMap<string, readonly string[]>` A (4
jobs), B (1), C (2); `drain` loops `values()` and then each job.

- Guided 1, ex-largest-orders.mts + test + demo: exported `Order` and
  `largestOrders(orders: readonly Order[], count): Order[]` = `orders.toSorted((a, b)
  => b.totalMinor - a.totalMinor || a.id.localeCompare(b.id)).slice(0, count)`. Demo
  (starter's data and prints):
  ```text
  top 2: A-3 $1000.00, A-1 $250.00
  caller's list now: A-1 A-2 A-3 A-4
  ```
  Tests (input A-4, A-2, A-3, A-1 as `readonly Order[]`): top 3 ids `["A-3", "A-1",
  "A-4"]` and input ids unchanged; `largestOrders(orders.toReversed(), 4)` deep-equals
  `largestOrders(orders, 4)`. 2 passed.
- Guided 2, ex-sku-counts.mts + test + demo: `countSkus(skus): Map<string, number>`
  with `counts.set(sku, (counts.get(sku) ?? 0) + 1)`; `skusByCount(skus): [string,
  number][]` = `[...countSkus(skus)].toSorted(([skuA, a], [skuB, b]) => b - a ||
  skuA.localeCompare(skuB))`. Demo:
  ```text
  Map(3) { 'MUG' => 2, 'constructor' => 1, '__proto__' => 1 }
  [ [ 'MUG', 2 ], [ '__proto__', 1 ], [ 'constructor', 1 ] ]
  ```
  Tests: `["constructor", "__proto__", "constructor", "MUG"]` gives constructor 2,
  `__proto__` 1, size 3; `skusByCount(["TEE", "MUG", "constructor", "MUG", "CAP"])`
  deep-equals `[["MUG", 2], ["CAP", 1], ["constructor", 1], ["TEE", 1]]`, and `[]`
  gives `[]`. 2 passed.
- Independent 1, ex-date-range.mts + test (no demo): `class DateRange` with `readonly
  #start` and `#end` (`Temporal.PlainDate`) and `*[Symbol.iterator]():
  Generator<Temporal.PlainDate, void, undefined>` looping `while
  (Temporal.PlainDate.compare(day, this.#end) <= 0) { yield day; day = day.add({ days:
  1 }); }`. Tests use `texts = (dates: Iterable<Temporal.PlainDate>) =>
  Array.from(dates, (d) => d.toString())`: 2026-11-29 to 2026-12-02 gives four dates
  across the month end; two `texts(range)` calls are equal and `[...range].length` is
  3; an end before the start gives `[]`; `Iterator.from(range).filter((d) =>
  d.dayOfWeek <= 5).take(3)` from 2026-12-04 (a Friday) to 2026-12-31 gives
  `["2026-12-04", "2026-12-07", "2026-12-08"]`. 4 passed.
- Independent 2, ex-diff-tags.mts + test (no demo): `interface TagDiff { readonly
  added, removed, kept: ReadonlySet<string> }`; `diffTags(before, after)` returns
  `after.difference(before)`, `before.difference(after)`, `before.intersection(after)`
  (tsc accepts these on `ReadonlySet` with lib es2025). Table test: four cases (one
  added and one removed; no change; all new; all gone), each a `test(c.name, ...)`
  inside a `for...of`, comparing with `assert.deepEqual(diff.added, new Set(c.added))`
  etc. and checking that `before` is unchanged. 4 passed.
- Challenge 1, ex-lazy-export.mts + test + demo: `function* readOrders(count):
  Generator<OrderRow, void, undefined>` (the starter's rows, no counter);
  `exportFirst(source: Iterable<OrderRow>, limit): string[]` =
  `Iterator.from(source).filter(placed).map(line).take(limit).toArray()`. The demo
  wraps the source in a counting generator `counted` (module-level `read`):
  ```text
  lines: 20 last: A-57,1057 orders read: 58
  ```
  Tests: a `counting(source)` helper returning `{ rows, pulls }` (interface `Counted`)
  gives 20 lines, first `"A-0,1000"`, 58 pulls (placed orders A-0, A-3, ..., A-57); the
  eager array version over `readOrders(300)` gives the same 20 lines;
  `exportFirst(readOrders(4), 20)` is `["A-0,1000", "A-3,1003"]`. 3 passed.
- Challenge 2, ex-round-robin.mts + test + demo: `function* roundRobin(queues:
  ReadonlyMap<string, readonly string[]>): Generator<string, void, undefined>`: `lists
  = [...queues.values()]`, `rounds = Math.max(0, ...lists.map((jobs) =>
  jobs.length))`, then for each round and each list `const job = jobs[round]; if (job
  !== undefined) yield job;`. Demo (starter's queues):
  ```text
  first 4 sent: A1 B1 C1 A2
  all: A1 B1 C1 A2 C2 A3 A4
  ```
  Tests: A and B with 3 jobs each give `A1 B1 A2 B2 A3 B3`; A (3), B (empty) and C (1)
  give `["A1", "C1", "A2", "A3"]`, and an empty Map gives `[]`;
  `jobs.take(3).toArray()` gives `["A1", "B1", "A2"]`, then `jobs.next()` deep-equals
  `{ value: undefined, done: true }` (take closed the generator). 3 passed.

### Interview follow-up notes (1.5.10)

Probed on 2026-12-02 with Node.js 26.14.0 in a throwaway scratch file (not in the
repository). The 1.5.13 writer answers each follow-up in 2-3 sentences and may cite
these results; anything else it states must be probed again.

1. Is a spread copy deep? No: spread, `toSorted` and the other copy methods are
   shallow. Probe: after `copy = rows.toSorted(...)`, `copy === rows` false but
   `copy[1] === rows[0]` true, and setting `copy[1].qty = 99` made `rows[0].qty` 99;
   `[...rows][0] === rows[0]` true. Deep copies: `structuredClone` (Section 1.3.6).
2. How should you sort people's names? With `localeCompare(b, "en")` or, for many
   comparisons, one `Intl.Collator` reused as the comparator (Section 1.4.6). Probe:
   `["b", "a", "Z", "\u00e9"].toSorted(new Intl.Collator("en").compare)` printed
   `[ 'a', 'b', 'é', 'Z' ]` (default sort puts "Z" first: sorting.mts).
3. How do you sort by two keys? One comparator, first key then `||` second key (a 0
   result is falsy, Section 1.4.3), as order-report.mts; probe:
   `(x, y) => x.d - y.d || x.n.localeCompare(y.n)` gave `[ 'c', 'a', 'b' ]`.
   Alternatively sort by the minor key, then stably by the major key (stability).
4. When is `WeakMap` the better choice? When the key is an object and the entry should
   not keep it alive (metadata attached to objects owned elsewhere); keys must be
   objects (or non-registered symbols) and it is not iterable and has no `size`.
   Memory is Chapter 1.9; not probed here, so name MDN "WeakMap" and keep to these
   documented facts, or probe.
5. How do you key by two fields? Build one primitive key, such as
   `` `${tenantId}:${id}` `` with a separator that cannot occur in either part, or nest
   Maps (`Map<string, Map<string, V>>`). Probe: a Map keyed `"acme:A-1"` returned 5
   for the template key. Arrays as keys fail for the same reason objects do
   (reference).
6. How does a class become iterable? Give it a `[Symbol.iterator]()` method returning a
   fresh iterator per call, best written as a generator method `*[Symbol.iterator]()`
   (order-batch.mts in 1.5.4, rewritten in 1.5.5; OrderIndex in the lab).
7. What if `return()` is missing? Nothing is called; the loop simply stops and the
   iterator stays where it was. Probe: `it = [1, 2, 3, 4].values()`, `for (const n of
   it) { if (n === 2) break; }`, then `[...it]` printed `[ 3, 4 ]` (array iterators
   have no `return()`); the same with a generator printed `[]` (closed).
8. What does `yield*` do? Hands out every item of another iterable, then evaluates to
   that iterable's return value (generator-what-ifs.mts: `inner returned r`, `[ 1, 2,
   3 ]`); probe: `const r = yield* inner(); yield r;` spread to `[ 1, 'r' ]`.
9. When would you choose eager evaluation? When the data is small and finite, is used
   more than once, needs sorting, length or random access, or must be validated whole
   before any effect (one pass up front, errors at a known time); e.g. topOrders in
   order-report.mts.
10. How do you use helpers on arrays? Get an iterator with `.values()` (or `.entries()`,
    `.keys()`) or `Iterator.from(array)`. Probe: `[1, 2, 3].values().map((x) => x *
    2).toArray()` printed `[ 2, 4, 6 ]`; `Iterator.from([1, 2, 3]).filter((x) => x >
    1).toArray()` `[ 2, 3 ]`. Only worth it when laziness helps (take/early stop).

### Quiz answer notes (1.5.11)

Recorded 2026-12-02 for the 1.5.13 writer. Code questions run from the repository root
with Node.js 26.14.0, each twice with identical output; `npm run typecheck:examples`
passes with examples/1.5/quiz/. Every other answer cites a saved file whose real run
(re-run 2026-12-02, output unchanged) shows it; no probes. Re-run all before quoting.

1. Code: examples/1.5/quiz/q1-arrays.mts. Real output:
   ```text
   $ node examples/1.5/quiz/q1-arrays.mts
   true [ 5, 40, 300 ] [ 5, 0, 300 ]
   [ 300, 40, 5 ]
   ```
   `sort()` with no comparator compares as strings ("300" < "40" < "5"), sorts in place
   and returns the same array (`true`), so the original is reordered. `toSorted` with a
   numeric comparator copies; `with(1, 0)` copies again with index 1 replaced.
2. `every` asks "is there an item that fails?"; an empty array has none, so `true`
   (vacuous truth), while `some` is `false`. Saved file: examples/1.5/array-what-ifs.mts
   prints `0 true` then `false` (`empty.every(...)`, `empty.some(...)`).
3. `Object.groupBy` returns a null-prototype object (no `Object.prototype`); strict
   `deepEqual` also compares prototypes, so it fails against `{ a: [1] }`. Saved file:
   examples/1.5/map-set-what-ifs.mts prints `passed: Map, Set, entries` (comparing
   `Object.entries(...)` passes) and then `AssertionError [ERR_ASSERTION]: Expected
   values to be strictly deep-equal:` for the literal. Fix: compare entries, or use
   `Map.groupBy`.
4. Code: examples/1.5/quiz/q4-map-set.mts. Real output:
   ```text
   $ node examples/1.5/quiz/q4-map-set.mts
   [ 'MUG', 'PEN' ] [ 'sale', 'new' ]
   2
   undefined
   ```
   Setting an existing key keeps its place; a deleted then re-added value goes last.
   `1` and `"1"` differ under SameValueZero (no conversion), the second `1` is a
   duplicate: size 2. Object keys match by identity, so a rebuilt `{ id: "C-1" }` is a
   different key: `undefined`.
5. `values()` returns an iterator, which is one-shot: the first spread runs it to the
   end, and its `[Symbol.iterator]()` returns itself, so the second spread starts at the
   end. The array itself is iterable and makes a fresh iterator per spread. Saved file:
   examples/1.5/iteration-what-ifs.mts prints `true` (iterator returns itself),
   `[ 1, 2, 3 ] []` and `[ 1, 2, 3 ] [ 1, 2, 3 ]`.
6. The string iterator yields code points; `length` counts UTF-16 code units, and
   U+1F44D (thumbs-up) needs two (a surrogate pair, Section 1.4.6). Saved file:
   examples/1.5/manual-iteration.mts prints `2 3`.
7. Code: examples/1.5/quiz/q7-generator.mts. Real output:
   ```text
   $ node examples/1.5/quiz/q7-generator.mts
   start
   [ 'a' ]
   start
   after a
   [ 'a', 'b' ] []
   ```
   The generator body runs only on demand: `take(1)` pulls one item ("start", `'a'`),
   then closes the generator (calls `return()`), so "after a" never prints in the first
   line's run. Spread runs a fresh generator to the end; it ignores the `return` value
   (`"done"` appears nowhere), and the second spread of the same, now finished,
   generator is `[]`.
8. Nothing: helpers are lazy, so no callback runs until a terminal method (`toArray`,
   `forEach`, `reduce`, a `for...of` loop or spread) pulls items; the pipeline is just
   an iterator object. Saved file: examples/1.5/no-consumer.mts prints `sent: 0 Object
   [Iterator Helper] {}` for the unconsumed pipeline, then `sent: 2` after `forEach`.
9. A generator function's body does not run at the call, only at the first `next()`,
   so a check inside it would throw late, far from the bad argument. A plain function
   checks at once, then returns the inner generator. Saved files:
   examples/1.5/lazy-validation.mts prints `created object`, then `RangeError: bad
   size 0` only at `next()`, and `at the call: RangeError: bad size 0` for the plain
   wrapper; acme-orders/src/lib/paginate.mts (`paginate` calls `checkAtLeastOne` then
   returns `pagesOf`), with the passing test "a bad page size throws at the call, not at
   the first next()" in acme-orders/src/lib/paginate.test.mts.
