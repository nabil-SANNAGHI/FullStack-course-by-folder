# Chapter 1.9 Plan — Memory, Garbage Collection & Runtime Performance

Status: approved (automatic, 2026-12-03)

Written 2026-12-03. Binding for sections 1.9.1-1.9.13. Follows course/plans/part-01.md
(approved, binding: term ownership section 3, allowed-before-taught section 4, example
conventions section 5 (V8 behavior only through observable, repeatable output; no
natives syntax), lab arc section 6 row 1.9, word budget section 7 (6,300), versions
section 8 and its "to verify at chapter time" item on V8's tiers) and course/decisions.md
(default anatomy mapping, 2026-11-17; "Reproducible error output", 2026-11-18;
"Examples must not import acme-orders code" and "Planning rules from the Chapter 2.2
review", 2026-11-19; "Section budgets are ceilings", 2026-11-19; Part 01 plan approved,
2026-12-01; the Chapter 1.2 timing decision, 2026-12-01; "Section 1.3.14 answer key",
2026-12-02; the Chapter 1.4-1.8 review resolutions, 2026-12-02 and 2026-12-03,
including the check-book rule on prose lines starting "1. ", the 20 ms timing rule,
GUIDE.md section 3 "Shell notation used in the book" and "every pasted output is
reproducible from the finished tree"). Shape follows course/plans/chapter-1.8.md. No
deviation from the Part plan; clarifications are listed in section 3.

## 1. Sections

Files live in book/01-javascript-typescript/. Examples live in examples/1.9/, are run
from the repository root, and are type-checked by examples/tsconfig.json through
`npm run typecheck:examples` (its `include` already covers `**/*.mts`; no change).
Example tests are `examples/1.9/**/*.test.mts` and run with `node --test <file>` (or
`node --expose-gc --test <file>` when the test forces a collection). Files under
examples/ never import from acme-orders/ and never import from another chapter's
folder (copy a helper instead). A test file never imports a module that prints demo
output: demo runs live in separate files (decision 2026-12-02, 1.3.14), so
`node --test` output shows only test lines.

### Determinism rules (binding: memory and speed are not deterministic)

Garbage collection timing, heap sizes, JIT decisions and timings vary between runs,
machines and versions. Every pasted output in this chapter must still be identical on
every run (review 1.7, item A). Each writer runs every example at least five times on
Node.js 26.14.0 and logs the count; an output line that differs in any run is changed
or removed, never pasted.

- Reachability is shown with a `WeakRef` probe and a forced collection. Demos that
  need it are run with `node --expose-gc <file>` (gloss at first use, 1.9.2: "a V8
  option, passed through by Node.js, that adds a global `gc()` function which runs a
  full collection; Node.js lists it under 'Useful V8 options', with no stability
  guarantee: for tests and demos only"). The global is typed by @types/node as
  `NodeJS.GCFunction | undefined` (probe: `declare var gc` in globals.d.ts), so code
  calls a small helper copied into each folder that needs it:
  `collect(): Promise<void>` waits for one macrotask (`setTimeout(..., 0)`, Section
  1.6.2), then calls `gc()`, and throws `Error("run with node --expose-gc")` when
  `globalThis.gc` is not a function (a what-if in 1.9.2 shows that message). Why the
  wait: the specification keeps a `WeakRef`'s target alive until the current job
  ends (AddToKeptObjects / ClearKeptObjects, tc39.es/ecma262; 1.9.4 explains it), so a
  `deref()` right after `new WeakRef(x)` in the same job always finds it. Probe: with
  the wait, every result below was identical in five runs.
- Printed results are booleans and counts, never byte sizes or durations:
  `ref.deref() !== undefined` (`true`/`false`), `cache.size`, hit/miss/eviction counts,
  `v8.queryObjects(Class, { format: "count" })` deltas (stable since Node.js 25.4.0;
  "after a full garbage collection", nodejs.org/api/v8; works without `--expose-gc`
  and under tsx, probe: `0 0 1000` before, after a WeakMap fill, after a Map fill).
- Heap growth, when shown, is a boolean with a wide margin (probe: 2,000 arrays of
  1,000 numbers: `heapUsed` grew by more than 10 MiB: `true` in five runs; after
  `clear()` and a collection, less than 2 MiB above the start: `true`). Never paste
  `process.memoryUsage()` numbers or `--trace-gc` lines (they hold times and sizes); a
  `--trace-gc` demo pastes only `grep -oE "Scavenge|Mark-Compact" | sort -u`.
- Timing comparisons print booleans with a wide threshold, computed from medians after
  warm-up (probes, five runs each: Proxy read vs plain read 59-67x; `Array.find` vs
  `Map.get` over 10,000 orders 1,120-1,766x; throw-and-catch vs returning a result
  object 268-331x; a cold first call vs the warm median 7-57x, `first > 3x median`
  always `true`). Thresholds are at most one fifth of the smallest observed ratio
  (for example "at least 10x"). Raw medians are printed only behind a `--times` flag;
  the text may show one such run, says the numbers vary by machine and run, and never
  rests a claim on them.
- JIT behavior is shown only with V8's tracing options `--trace-opt` and
  `--trace-deopt` (listed by `node --v8-options`; gloss: "print a line when V8 marks,
  compiles or abandons optimized code"), filtered to the demo's own function name and
  to stable words, with addresses and times removed, for example
  `node --trace-opt --trace-deopt examples/1.9/<file> | grep "JSFunction lineTotal" |
  grep -oE "optimization to [A-Z]+|reason: [a-z ]+" | sort -u`. Probe (five runs,
  identical): `optimization to MAGLEV`, `reason: hot and stable`, `reason: wrong map`.
  A second probe with a function called in a hot outer loop printed `run ... for
  optimization to MAGLEV` and `run ... for optimization to TURBOFAN` in three runs (the
  writer confirms five). The trace format is V8-internal (Node.js: V8 options "have no
  stability guarantee"), so 1.9.5's version note says so and names 26.14.0 /
  V8 14.6.202.34-node.58. No `%` natives syntax, no `--allow-natives-syntax`.
- Heap-limit crashes are shown with `--max-old-space-size=32` (gloss: "caps the old
  generation at 32 MiB"; nodejs.org/api/cli "Useful V8 options") and only the stable
  phrase: `node --max-old-space-size=32 <file> 2>&1 | grep -o "JavaScript heap out of
  memory"` (probe: identical in five runs; the full `FATAL ERROR:` line's prefix
  varied between `Reached heap limit` and `Ineffective mark-compacts near heap
  limit`, and the native stack trace holds addresses). Never use
  `> /dev/null 2>&1; echo "exit code: $?"` for an aborted process: bash prints its own
  job line with a process id (`... Aborted`, probe); the text states that the process
  was aborted (exit code 134 in the probe, 128 + 6 for SIGABRT) in prose only.
- FinalizationRegistry callbacks are never part of pasted output: demos print only
  what is deterministic (`register` done, `unregister(token)` returning `true` then
  `false`, probe), and the text says from the specification and MDN that a callback
  may run late or never.
- Heap snapshots and CPU profiles are described, not pasted: `v8.writeHeapSnapshot()`,
  `--heapsnapshot-near-heap-limit`, the DevTools Memory panel and `--cpu-prof` are
  named with one clause each and Chapter 4.10 as the owner.

### Toolchain rules (binding)

- Every example runs with `node <file>` or `node --expose-gc <file>` from the
  repository root on Node.js 26.14.0 (type stripping, Section 1.1.1).
- Run-time errors print absolute paths and `node:internal` frames; never paste them
  raw. Use the 1.6-1.8 capture (`node <file> 2>&1 | grep -E '^([A-Za-z]+Error|Error
  \[)' | sed "s|$PWD/||g"`, probed per file) or print `String(error)` from a `catch`.
- Compile errors come from examples/1.9/broken/ (excluded from typecheck:examples by
  `*/broken/**`); its tsconfig.json is a copy of examples/1.8/broken/tsconfig.json with
  the comment naming Chapter 1.9 and `include` `["*.mts"]`; captured as
  `npx tsc -p examples/1.9/broken | grep '<file-stem>.*TS<code>' | fold -s -w 90`,
  trailing spaces removed; the first use (1.9.4) cites Section 1.5.2 and GUIDE.md
  section 3. Planned: broken/weakmap-string-key.mts (TS2345: a `string` is not
  assignable to a WeakMap key; writer probes the exact message, which names `WeakKey`
  or `object`, and states it).
- TypeScript subset: part-01.md section 4. In this chapter: annotations, `T[]`,
  `readonly T[]`, `interface`/`type` shapes with `readonly` and `?`, string-literal
  unions, `T | undefined`, `T | null`, `as const`, `import type`, function type
  annotations, classes (Section 1.3.4), and type arguments to built-in generics:
  `Map<string, number>`, `WeakMap<Order, Quote>`, `WeakSet<object>`,
  `WeakRef<number[]>`, `FinalizationRegistry<string>`, `ReadonlyMap<string, number>`,
  `Promise<void>`. Not used: declared generics (the LRU cache uses concrete key and
  value types; Chapter 1.11 makes it generic, part-01.md row 1.11), `as` (other than
  `as const`), `!`, `satisfies`, `keyof`, `typeof` in type positions, utility types
  (so no `ReturnType<typeof setInterval>`: functions return a `stop` function
  `() => void` instead of a timer handle, and `NodeJS.Timeout` is not written),
  type predicates, `asserts`, overloads, enums, `declare`, `@ts-` comments.
- A deoptimization demo must not need `as` to pass a wrong type: deopts are triggered
  by a different object shape (same properties, different order), which type-checks
  (probe: `reason: wrong map`).
- JavaScript outside this chapter's terms: `EventTarget`, `addEventListener` with the
  `signal` option and `AbortController` (Sections 1.7.5, 1.7.9); `setInterval` and
  `clearInterval` (glossed in 1.9.3: "`setInterval` calls a function every n ms until
  `clearInterval`"; the timer keeps its callback, and so the callback's closure,
  reachable); `structuredClone` (Section 1.3.6); Proxy (Section 1.3.7); `node:v8`
  `queryObjects` (glossed in 1.9.3), `writeHeapSnapshot` (named, Chapter 4.10);
  `process.memoryUsage()` (glossed in 1.9.2: `heapUsed`, the bytes of live JavaScript
  objects and garbage not yet collected; `rss`, the memory the operating system has
  given the process, named only); `process.argv` (glossed in 1.9.6: the command-line
  arguments). No worker threads (Chapter 4.2), no `node:perf_hooks`
  `monitorEventLoopDelay` (Chapter 4.10), no `performance.mark`/`measure` beyond one
  named clause, no `process.hrtime.bigint()` beyond one named clause, no streams, no
  `node:timers/promises` (the `collect` helper uses the Section 1.6.3 promise form).
- Order data in examples: plain objects shaped like Acme Orders' rows (integer minor
  units, Section 1.4.5), defined in each file or in a small module of the demo folder.
  Sizes that make memory visible use plain arrays (`new Array(100_000).fill(7)`;
  `fill` glossed once: "sets every element to the value").

Mapping: the default from course/decisions.md (2026-11-17): 1.9.1 combines anatomy
items 1 and 2; five core sections; then one section each for anatomy items 4-10 (13
sections, as Chapter 1.5, which had the same 6,300 budget). The Part plan's owned terms
fall into five topics, one core section each: the memory model and garbage collection
(1.9.2); memory leaks and the bounded (LRU) cache that fixes the commonest one (1.9.3);
weak references (1.9.4); V8's tiers, hidden classes, inline caches and deoptimization
(1.9.5); microbenchmarks, `performance.now` and warm-up (1.9.6). Placement: what is
kept and freed first, because a leak (1.9.3) is "reachable but no longer needed" and
needs reachability; leaks next, with the LRU cache as the fix for unbounded maps (the
Part plan's lab arc starts with it); weak references third, as the other fix (a cache
keyed by objects that must not keep them alive) and because `WeakRef` needs
reachability and leaks as motivation; the engine fourth, because speed claims need a
model of what the engine optimizes; measuring last, because a benchmark is only
trustworthy once warm-up (JIT tiers, 1.9.5) and GC noise (1.9.2) are understood.

| No. | Title | File | Anatomy item | Words (ceiling) |
| --- | --- | --- | --- | --- |
| 1.9.1 | Why this matters, objectives and prerequisites | 1.9.01-why-this-matters.md | 1, 2 | 380 |
| 1.9.2 | Stack, heap and garbage collection | 1.9.02-memory-and-gc.md | 3 (core) | 560 |
| 1.9.3 | Memory leaks and bounded caches | 1.9.03-memory-leaks.md | 3 (core) | 580 |
| 1.9.4 | Weak references: WeakMap, WeakSet, WeakRef and FinalizationRegistry | 1.9.04-weak-references.md | 3 (core) | 540 |
| 1.9.5 | Inside V8: JIT tiers, hidden classes and inline caches | 1.9.05-v8-jit.md | 3 (core) | 560 |
| 1.9.6 | Measuring performance: microbenchmarks, performance.now and warm-up | 1.9.06-benchmarking.md | 3 (core) | 520 |
| 1.9.7 | Guided lab: a price-list LRU cache, a weak total cache and a benchmark | 1.9.07-lab-caches-benchmark.md | 4 | 540 |
| 1.9.8 | Common mistakes and debugging clinic | 1.9.08-debugging-clinic.md | 5 | 320 |
| 1.9.9 | Exercises | 1.9.09-exercises.md | 6 | 240 |
| 1.9.10 | Interview questions | 1.9.10-interview.md | 7 | 1,000 |
| 1.9.11 | Self-check quiz | 1.9.11-quiz.md | 8 | 140 |
| 1.9.12 | Summary, cheat sheet and further reading | 1.9.12-summary.md | 9 | 200 |
| 1.9.13 | Answer Key | 1.9.13-answer-key.md | 10 | 700 |
| | Total | | | 6,280 |

Budgets are ceilings (course/decisions.md 2026-11-19): aim for 90-100% of each and do
not use a +10% allowance. Leave slack for review fixes: each writer lands 10-20 words
under the ceiling. Headings count as prose words in scripts/word-count.mjs, including
the `### What if we change it?`, `### Common mistakes`, `### Trade-offs` and
`### Performance, security and testing` headings (11 words per core section); budget
for them. The Answer Key is a floor of 700 and a ceiling of 770. 1.9.9 is 240 (four
starter files or folders, as in 1.4-1.8); 1.9.11 is 140.

Rules learned from the Part 02 reviews and the Chapter 1.1-1.8 reviews, binding here:

- Every core section (1.9.2-1.9.6) gives steps 6, 7, 8 and 9 of the style guide their
  own `###` subsections (`### What if we change it?` included). Step 7 has broken code
  with real output, symptom, diagnosis and fix. A step that does not apply is stated in
  one sentence. Write them fully the first time.
- At most 25% of a section's lines are bullets or tables (further-reading lists exempt,
  decision 2026-12-02). Defined terms are bold at their definition. One table allowed
  in 1.9.4 (WeakMap, WeakSet, WeakRef, FinalizationRegistry versus Map/Set: what keeps
  the key or target alive, iteration and `size`, typical use) and one in 1.9.5 (the
  four tiers: Ignition, Sparkplug, Maglev, TurboFan: what each produces, how fast it
  compiles, how fast its code runs, in v8.dev's words turned into the book's own).
- Two figures (fence tag `diagram`, ASCII per style guide section 10, at most 90
  characters wide):
  - In 1.9.2: `Figure 1.9.1: Marking from the roots: reachable objects survive`: roots
    (the call stack's frames, module bindings, globals) on the left, arrows to objects;
    a cycle of two objects with no path from a root marked unreachable (reference
    counting would keep it; mark-and-sweep frees it), plus the two generations as a
    strip at the bottom (young: most objects die here; old: survivors move here).
  - In 1.9.5: `Figure 1.9.2: V8's tiers: from bytecode to optimized code and back`:
    source -> parser -> bytecode -> Ignition (collects feedback) -> Sparkplug ->
    Maglev -> TurboFan, with a "deoptimize" arrow from the optimized tiers back to
    Ignition when a check fails (a new shape).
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
  forward reference: narrowing, discriminated unions, `never`, `as` (1.10: "inside the
  `if`, TypeScript knows the value is defined; Chapter 1.10" is the allowed line, as in
  1.7); generics and type parameters (1.11: "Chapter 1.11 makes the key and value types
  parameters" is the allowed line for the LRU cache); declaration files, tsconfig
  options, schemas (1.12). From later Parts: memoization (Section 2.10.3, already
  written: cross-reference, not redefined; the weak total cache is "memoization keyed
  by an object"); React's `memo`/`useMemo` (Section 2.10.3/2.10.4, cross-reference
  only); Node's libuv event-loop phases (4.1); worker threads (4.2); heap snapshots,
  CPU profiles and production leak hunting (4.10); cache invalidation and TTLs (6.11);
  Redis (6.12); load testing (10.7); event-loop delay monitoring (4.10).
- Exercises that ask the reader to fix or extend existing code name a starter file
  or folder under examples/1.9/exercises/ (review 1.1, item 10); see 1.9.9.
- Solution and lab test files never import modules that print demo output; quiz and
  Answer Key answers cite saved files only, never deleted probes (reviews 1.3 and 1.4).
- Interview answers are sized so ten callouts fit 1,000 words (1.9.10).
- Every pasted command output is reproducible from the finished tree at any later
  point and deterministic (review 1.7, item A; "Determinism rules" above): grep
  patterns are specific to the file and line they show; no output depends on timing,
  heap size, addresses, process ids or the machine's path. Every run is on Node.js
  26.14.0.
- Facts about engines, editions and stability are verified on the day against v8.dev
  (blog posts on Ignition, Sparkplug, Maglev, Turboshaft, Orinoco, fast properties,
  elements kinds), tc39.es/ecma262 and tc39/proposals finished-proposals.md, MDN
  (Memory management guide, WeakMap, WeakSet, WeakRef, FinalizationRegistry,
  `performance.now()`, `Object.setPrototypeOf`) and nodejs.org/api (cli, v8,
  perf_hooks, process), and stated with the source and the post's date (v8.dev posts
  describe V8 at the time they were written: say "V8's 2019 Orinoco post describes
  ..."); never from memory (review 1.4, findings 1 and 12). Every results line quoted
  in prose comes from a saved file's real run.
- Behavior claims are backed by runs whose output shows them, or by the specification,
  v8.dev or nodejs.org in the writer's own words when they cannot be shown (say so).
  Shell commands follow GUIDE.md section 3; new shell notation (`sort -u`, `seq`,
  `npm run <script> -- <args>`) is glossed at first use.
- Earlier-chapter and Part 02 consistency (multi-line grep of "Chapter 1.9" and
  "Section 1.9" in book/ on 2026-12-03, including references wrapped across lines; one
  in acme-orders/src/lib/read-only-view.mts; two in course/glossary.md; none in
  examples/ or GUIDE.md). Every promise below is picked up with a back-reference (the
  section named does it):
  - Section 1.1.4 line 233 ("engines can resolve lookups ahead of time"): 1.9.5, one
    sentence: scope is fixed by the text, so the bytecode compiler decides where each
    binding lives before the code runs; Ignition keeps a function's locals in
    registers (v8.dev Sparkplug post: "register-based interpreter ... function locals
    (var/let/const declarations)"); a closure's captured bindings live in a context
    object (the same post's frame layout names a "JS Context" slot; the writer states
    only what the posts say).
  - Section 1.1.5 line 188, Section 1.1.11 answer 9-10 line 116, Section 1.1.14 line
    473 (garbage collection frees only unreachable memory; leaks; "when is the
    engine's choice"): 1.9.2 defines garbage collection and reachability (a closure's
    environment is reachable while the closure is); 1.9.3 shows a closure leak and
    V8 keeping a whole shared environment alive (examples/1.9/shared-environment.mts,
    probe `true`), consistent with Section 1.1.5's model (closures link to the
    environment, not to single values).
  - Section 1.2.2 line 213 ("Each function created is an allocation"): 1.9.2 defines
    allocation and says creating a function object allocates; the cost is usually
    small (young generation), which is why 1.9.6 measures before optimizing.
  - Section 1.3.2 line 244 (getter cost), Section 1.3.3 lines 233 and 238
    (`Object.setPrototypeOf` optimized badly; prototype lookups cached), Section 1.3.4
    line 286 (object shapes): 1.9.5 (hidden classes include the prototype, v8.dev
    fast-properties post; inline caches; MDN `Object.setPrototypeOf` warning "a very
    slow operation"); the getter claim is answered by 1.9.6's rule "measure, do not
    guess" (no claim about getter inlining unless the writer finds a v8.dev source).
  - Section 1.3.6 line 231 and Section 1.3.14 answer 6 (deep copies cost time and
    memory in proportion to size): Independent exercise 2 (1.9.9) measures
    `structuredClone` against a shallow spread (boolean result) and 1.9.2 states the
    allocation side.
  - Section 1.3.7 line 243 (every trap is a function call, slower than a plain read):
    1.9.6's smallest example measures it (examples/1.9/proxy-read-bench.mts: "Proxy
    read at least 10x slower: true").
  - Section 1.3.8 line 235 and acme-orders/src/lib/read-only-view.mts line 5 ("a cache
    keyed by object needs WeakMap, Chapter 1.9"): 1.9.4 (WeakMap keyed by target
    objects) and Challenge 1 (1.9.9) builds that cache in a copy of the handler. The
    acme-orders comment is not changed now (outside the Part plan's change list); the
    Part 01 review turns it into "Section 1.9.4" (logged in course/decisions.md).
  - Section 1.5.3 lines 65 and 251 and the glossary row `Map` ("keeps keys and values
    alive until deleted (Chapter 1.9)"; lookups "timing is Chapter 1.9's"): 1.9.3
    (an unbounded `Map` is the commonest leak) and 1.9.4 (WeakMap does not keep its
    keys alive); 1.9.6's realistic example measures `Map.get` against `Array.find`
    ("at least 10x faster: true"). The 1.9.3 writer changes the `Map` row's reference
    to "Section 1.9.3".
  - Sections 1.5.4 line 233, 1.5.5 line 269, 1.5.6 line 216 ("timing is Chapter
    1.9's"): 1.9.6 states the method (measure the pipeline both ways with warm-up and
    medians) in one sentence; no new timing claim about iterators is made.
  - Section 1.5.7 lines 442-443 (the order index lives in one process's memory and
    only grows): 1.9.3 names it as an unbounded structure and 1.9.7 says what the lab
    does and does not bound (the index is bounded by the data it holds; eviction of
    orders is a storage question, Part 06).
  - Section 1.5.13 line 282 (how garbage collection treats WeakMap keys): 1.9.4.
  - Section 1.6.3 lines 279-280 (a promise that never settles keeps its reactions in
    memory): 1.9.3 lists it among leak sources with one sentence (no separate demo).
  - Section 1.7.2 line 346 (creating an `Error` records a stack; "measuring: Chapter
    1.9"), Section 1.7.3 line 339 and Section 1.7.4 line 253 ("no timing claims"):
    1.9.6's what-ifs measure throw-and-catch against returning a result object
    (examples/1.9/throw-vs-return.mts, "at least 10x slower: true").
  - Section 1.7.5 line 367 and Section 1.7.9 line 172 (a listener on a long-lived
    signal keeps its closure alive): 1.9.3 (listener leak, fixed with the `signal`
    option, probes `true` then `true` for "collected after abort") and clinic item 1.
  - Section 1.7.7 line 405 (`FinalizationRegistry` callbacks may run late or never):
    1.9.4 defines it and repeats the rule with the specification's reason.
  - Section 1.8.3 lines 331-332 (a loaded module stays in memory for the life of the
    process) and Section 1.8.4 line 245 ("Measuring load cost is Chapter 1.9's"):
    1.9.3 (module bindings are roots, so a module-level cache lives forever) and one
    sentence in 1.9.6 (time `await import()` with `performance.now()` around the first
    call; the second call is a cache hit, Section 1.8.4).
  - Section 2.4.1 line 47 and Section 2.4.2 line 427 (memory leaks; a subscription
    that outlives its component): 1.9.3's listener and timer leaks are the same
    mechanism; one clause cites Section 2.4.2's cleanup.
  - Section 2.10.1 line 47 (memory and runtime performance, Chapter 1.9): covered by
    1.9.2-1.9.6; nothing React-specific is added.
  - Glossary row "prototype" ("discouraged (Chapter 1.9)"): the 1.9.5 writer changes
    the reference to "Section 1.9.5".
  - Not changed now: book text in earlier sections and in Part 02. The Part 01 review
    turns "Chapter 1.9" citations into section references (part-01.md section 1).

### Inline explanations (first use in the chapter)

| Item | First use | Explanation (gist) |
| --- | --- | --- |
| memory leak (scenario sense) | 1.9.1 | plain words in the scenario; defined in 1.9.3 |
| V8 | 1.9.1 | the JavaScript engine inside Node.js and Chrome; Node.js 26.14.0 ships V8 14.6 (`process.versions.v8`, probe `14.6.202.34-node.58`) |
| garbage collection | 1.9.2 | owned; the engine finding memory no live code can reach and reusing it (back to the one-line gloss of Section 1.1.5) |
| stack (memory) vs heap | 1.9.2 | the call stack's frames (Section 1.6.2) hold a call's locals and are freed on return; objects, closures and strings that may outlive a call live on the heap, freed only by the garbage collector; the spec has no "heap": it is the engine's model, explained as such |
| allocation | 1.9.2 | reserving heap memory for a new object, array, string or function (back to Section 1.2.2) |
| root set (roots) | 1.9.2 | the starting points the collector always treats as live: the frames on the call stack, global and module bindings, and engine internals (v8.dev trash-talk "root set") |
| reachability | 1.9.2 | owned; an object is reachable if a chain of references leads to it from a root; unreachable objects may be collected (MDN Memory management; v8.dev) |
| reference counting | 1.9.2 | named: the older algorithm that frees an object when nothing refers to it; leaks cycles; "no modern JavaScript engine uses" it (MDN) |
| mark-and-sweep | 1.9.2 | owned; mark everything reachable from the roots, then reuse the rest (sweep); cycles with no path from a root are freed |
| compaction | 1.9.2 | plain words: moving surviving objects together so free memory is in large pieces (V8's major GC is "Mark-Compact") |
| generational GC, generational hypothesis | 1.9.2 | owned; "most objects die young" (v8.dev): new objects start in a small young generation collected often and cheaply (V8's Scavenger); survivors move to the old generation, collected less often by the major GC (Mark-Compact) |
| stop-the-world pause; incremental, concurrent, parallel | 1.9.2 | plain words: the program waits while the collector works; V8's Orinoco project made most of the work run in steps, on other threads, or both (2019 post) |
| `--expose-gc`, `gc()` | 1.9.2 | see Determinism rules; tests and demos only |
| optional call `?.()` | 1.9.2 | calls the function only if it is not `undefined` (`?.` from Section 1.1.1's list) |
| `--trace-gc` | 1.9.2 | V8 option: one line per collection; the book keeps only the collector names |
| `process.memoryUsage()`, `heapUsed`, `rss` | 1.9.2 | see Toolchain rules; numbers vary, so the book prints booleans |
| MiB | 1.9.2 | mebibyte, 1,048,576 bytes (Node.js docs use it for heap options) |
| memory leak | 1.9.3 | owned; memory that stays reachable after the program no longer needs it, so the collector cannot free it, and grows with use |
| `setInterval`, `clearInterval` | 1.9.3 | see Toolchain rules |
| shared environment (V8 context) | 1.9.3 | closures created by one call share that call's environment (Section 1.1.5), so one long-lived closure keeps alive every binding any sibling closure captured (probe `true`); stated as observed on Node.js 26.14.0 plus Section 1.1.5's model |
| `--max-old-space-size` | 1.9.3 | see Determinism rules |
| `v8.queryObjects` | 1.9.3 | counts the live objects whose prototype chain contains a constructor's `prototype`, after a full collection; meant for leak regression tests (nodejs.org/api/v8) |
| bounded cache, LRU cache, eviction, hit, miss | 1.9.3 | owned (LRU); a cache with a maximum size that evicts (removes) the least recently used entry when full; a hit finds the key, a miss does not |
| heap snapshot, DevTools Memory panel, `v8.writeHeapSnapshot()`, `--heapsnapshot-near-heap-limit` | 1.9.3 | named: a file listing every live object and what keeps it alive, opened in Chrome DevTools; Chapter 4.10 |
| weak reference | 1.9.4 | plain words: a reference the collector ignores when deciding reachability |
| `WeakMap`, `WeakSet` | 1.9.4 | owned; keys (members) held weakly: an entry disappears once its key is otherwise unreachable; no `size`, no iteration (MDN) |
| can be held weakly | 1.9.4 | objects and non-registered symbols (Symbols as WeakMap keys, ES2023); strings and numbers are not (TypeError at run time, TS2345 at compile time; writer probes the messages) |
| `WeakRef`, `deref()` | 1.9.4 | owned; holds an object weakly; `deref()` returns it or `undefined` after it was collected |
| kept-objects rule (AddToKeptObjects) | 1.9.4 | the target of a `WeakRef` created or dereferenced in this job stays alive until the job ends, so code in one synchronous run never sees it vanish (tc39.es/ecma262) |
| `FinalizationRegistry`, `register`, `unregister`, held value, unregister token | 1.9.4 | owned; asks to be called back with a held value some time after a registered object is collected; may run late or never (spec, MDN); `unregister(token)` returns whether something was removed (probe `true false`) |
| memoization | 1.9.4 | cross-reference to Section 2.10.3 (not redefined) |
| JIT (just-in-time) compilation | 1.9.5 | owned (JIT tiers); compiling code to machine code while the program runs, guided by what the code actually did |
| interpreter, bytecode, machine code | 1.9.5 | plain words: a program that executes instructions one by one; compact instructions for that interpreter; instructions the processor runs directly |
| Ignition, Sparkplug, Maglev, TurboFan, Turboshaft | 1.9.5 | Ignition: V8's register-based bytecode interpreter (v8.dev, 2016); Sparkplug: baseline non-optimizing compiler (2021); Maglev: fast optimizing compiler between them (Chrome M117, post of 2023-12-05); TurboFan: top-tier optimizing compiler, whose JavaScript backend now uses the Turboshaft IR (2025-03-25 post; named once) |
| tier-up, hot function | 1.9.5 | plain words: a function that runs often is recompiled by the next tier; the trace's "hot and stable" |
| type feedback, feedback vector | 1.9.5 | what the slower tiers record about the shapes and types each operation saw (v8.dev Sparkplug and Maglev posts) |
| speculative optimization | 1.9.5 | compiling for the shapes seen so far, guarded by checks (Maglev post) |
| hidden class (shape; V8 "map") | 1.9.5 | owned; V8's internal description of an object's layout: which named properties, in which order, and the prototype; objects built the same way share one (v8.dev fast-properties) |
| transition (hidden class) | 1.9.5 | plain words: adding a property moves an object to another hidden class; the same additions in the same order give the same class |
| inline cache (IC) | 1.9.5 | owned; per-operation memory of the hidden classes seen, so the next property access with the same class skips the lookup (v8.dev fast-properties, elements-kinds) |
| monomorphic, polymorphic | 1.9.5 | plain words: an operation that has seen one shape, or a few (v8.dev elements-kinds); "megamorphic" is not used (no v8.dev source found on 2026-12-03) |
| deoptimization | 1.9.5 | owned; throwing optimized code away and continuing in the interpreter when a speculative check fails (trace: `reason: wrong map`) |
| dictionary mode (slow properties) | 1.9.5 | plain words: after many additions and `delete`s V8 may store an object's properties in a dictionary; inline caches do not work with them (fast-properties post) |
| `--trace-opt`, `--trace-deopt`, `--v8-options`, `sort -u` | 1.9.5 | V8 options (see Determinism rules); `node --v8-options` lists every V8 option with its default; `sort -u` sorts lines and drops repeats |
| performance (speed) terms: latency, throughput | 1.9.6 | plain words: time for one operation; operations per unit of time |
| microbenchmark | 1.9.6 | owned; timing one small piece of code in isolation, many times |
| `performance.now()` | 1.9.6 | owned; a high-resolution timestamp in milliseconds (with fractions) since the process started (nodejs.org/api/perf_hooks), unaffected by clock changes, unlike `Date.now()`; `process.hrtime.bigint()` named as the nanosecond alternative |
| warm-up | 1.9.6 | owned; running the code before timing it so the JIT tiers (1.9.5) have optimized it and the measurement reflects steady state |
| sample, median | 1.9.6 | plain words: one timed run; the middle value of the sorted samples, which ignores a few slow runs (a GC pause) |
| sink, dead-code elimination | 1.9.6 | plain words: an optimizing compiler may delete work whose result is never used, so benchmarks keep the result (a "sink" variable); described from the compilers' role, not shown (no deterministic output) |
| profiler, `--cpu-prof` | 1.9.6 | named: a tool that samples where time goes in a whole program; `--cpu-prof` (stable since Node.js 22.4.0) writes a profile DevTools can open; Chapter 4.10 |
| tinybench, mitata | 1.9.6 | named: benchmark libraries on npm (tinybench 6.2.5, mitata 1.0.34, npm registry 2026-12-03); not installed |
| `process.argv` | 1.9.6 | the command-line arguments of the running process; the bench uses `includes("--times")` |
| `npm run <script> -- <args>` | 1.9.7 | `--` passes the following arguments to the script instead of to npm |

### 1.9.1 Why this matters, objectives and prerequisites

- File holds `# Chapter 1.9 — Memory, Garbage Collection & Runtime Performance`, the
  `::: version` box (section 5), then `## 1.9.1 Why this matters, objectives and
  prerequisites`.
- Scenario (realistic, no real company named; no code; no numbers that pretend to be
  measured): Acme Orders' pricing service is restarted every night "because it gets
  slow". One week of investigation finds: (a) memory grows all day and the process
  finally crashes with "JavaScript heap out of memory": a per-tenant price-list cache
  is a `Map` that is never emptied, and a per-request map of quotes keeps every order
  object alive; (b) a dashboard's polling timer and an abort listener were never
  removed, so their closures (and the data they captured) stayed alive after the
  page they served was gone (Section 2.4.2's subscription case); (c) a teammate
  "optimized" pricing by caching every quote and proved it with one timed call that
  ran before the code was warm, so the "speed-up" was the warm-up; (d) a refactor
  that built order objects with properties in different orders made a hot function
  slower, though no one changed its code. Motivates GC and reachability (1.9.2), leaks
  and bounded caches (1.9.3), weak references (1.9.4), the engine's view of shapes
  (1.9.5), measuring correctly (1.9.6) and the lab (1.9.7). V8 and memory leak glossed
  in plain words (table).
- Objectives (7, one line each, bare section numbers): explain what the collector
  frees and why, from roots and reachability (1.9.2); find and fix leaks through
  closures, timers, listeners and unbounded maps, and bound a cache with LRU eviction
  (1.9.3); choose `WeakMap`, `WeakSet`, `WeakRef` or `FinalizationRegistry`, and know
  their limits (1.9.4); describe V8's tiers, hidden classes and inline caches, and
  write code that keeps shapes stable (1.9.5); write a microbenchmark with warm-up,
  samples and medians, and read its result honestly (1.9.6); add a bounded price-list
  cache, a weak total cache and a repeatable benchmark to Acme Orders (1.9.7).
- Prerequisites: Chapter 1.1 (references, Section 1.1.2; closures and their
  environments, Section 1.1.5; node:test, Section 1.1.7), Chapter 1.2 (functions as
  values, Section 1.2.2; timers and debounce, Section 1.2.7), Chapter 1.3 (classes,
  Section 1.3.4; copies, Section 1.3.6; proxies, Section 1.3.7), Chapter 1.5 (`Map`,
  Section 1.5.3), Chapter 1.6 (call stack and event loop, Section 1.6.2; promises,
  Section 1.6.3), Chapter 1.7 (`AbortController` and listeners, Section 1.7.5),
  Chapter 1.8 (modules evaluate once, Section 1.8.3), Node.js 26 and the repository set
  up (GUIDE.md).
- Terms defined: none. Examples: none.

### 1.9.2 Stack, heap and garbage collection

- Motivation: scenario (a); every example so far created objects and never freed them,
  and Sections 1.1.5, 1.1.11, 1.1.14 and 1.2.2 promised the rule for when memory comes
  back.
- Intuition: a library's reading room: books on desks (the stack) are cleared when the
  reader leaves (a call returns); books in the stacks (the heap) stay until a
  librarian walks the catalog from the front desk (roots) and reshelves every book no
  record points to (mark-and-sweep); most borrowed books come back the same day, so
  the librarian checks the returns cart often and the archive rarely (generations).
- Definitions and internals:
  - Stack versus heap (engine model; the specification does not define either):
    frames of the call stack (Section 1.6.2) hold a call's locals and are freed on
    return; objects, arrays, strings, closures and their environments live on the heap.
    **allocation** (row allowed, writer decides): every object literal, array, string
    concatenation and function expression allocates (back to Section 1.2.2).
  - **garbage collection** and **reachability** (defined here): roots, references,
    reachable versus unreachable; the collector may free unreachable memory whenever it
    chooses (back to Section 1.1.14's "when is the engine's choice").
  - **mark-and-sweep** (defined here): mark from the roots, sweep the rest; cycles
    without a path from a root are freed (examples/1.9/cycle-collected.mts: two orders
    pointing at each other, WeakRef probe `false` while a root holds one, `true` after
    the root is dropped and `collect()` runs; reference counting named as the
    algorithm that would leak it, MDN). Figure 1.9.1.
  - **generational GC** (defined here): generational hypothesis; V8's young
    generation (Scavenger, a copying collector) and old generation (Mark-Compact:
    marking, sweeping, compacting some pages) from v8.dev trash-talk (2019), stated as
    "V8's 2019 description"; on 26.14.0 `node --v8-options` shows `--minor-ms` off by
    default (so young-generation collection is still the Scavenger; one clause, version
    note) and conservative stack scanning off (not mentioned unless needed). Pauses:
    the main thread stops while some of the work runs; Orinoco made most of it
    parallel, incremental and concurrent (one sentence).
- Smallest example: examples/1.9/reachability.mts (run with `--expose-gc`): an object
  held by a `let`, a WeakRef probe, `collect()`, print `true`; set the `let` to `null`,
  `collect()`, print `true` for "collected" (probe pattern `while referenced: true`,
  `after dropping: true`). The `collect` helper and `WeakRef` are introduced with one
  sentence each and a forward reference to 1.9.4 ("a reference the collector ignores;
  Section 1.9.4 defines it"): the book uses it as a measuring instrument first.
- Realistic: examples/1.9/generations.mts: a pricing loop that creates a short-lived
  line object per iteration and keeps every hundredth one; run with
  `node --expose-gc --trace-gc examples/1.9/generations.mts | grep -oE
  "Scavenge|Mark-Compact|kept.*" | sort -u` (probe: `Mark-Compact`, `Scavenge`,
  `kept 2000 checksum 20000100000`, identical in three runs; writer confirms five):
  both collectors ran; the text explains which objects each saw. Plus
  examples/1.9/heap-growth.mts: 2,000 arrays kept in a `Map`, booleans "grew by more
  than 10 MiB" and "back under 2 MiB after `clear()` and a collection" (probe `true`
  `true`).
- What-ifs: run reachability.mts without `--expose-gc` (the helper throws
  `Error: run with node --expose-gc`, printed with the grep capture; without the
  helper's check the probe stays `false`, probe); keep the object in a module-level
  array instead of a `let` (still reachable from a module binding, a root: `false`);
  hold it only from inside a closure that is still referenced (reachable: `false`;
  back to Section 1.1.5).
- Mistake (step 7): "setting a property to `null` frees the object": a cache object
  holds the order twice (in `current` and in a `history` array); clearing `current`
  leaves it reachable (examples/1.9/null-not-free.mts, probe expected `collected:
  false`, then `true` after the array is cleared; writer probes). Diagnosis: memory is
  freed when the last path from a root is gone, not when one reference is cleared;
  JavaScript has no `free`/`delete` for objects (`delete` removes a property, Section
  1.3.2). Fix: remove every path, or do not keep the second one.
- Trade-offs: GC removes use-after-free and double-free bugs and most manual work, at
  the cost of pauses and memory headroom (a collector needs free space to work); no
  API to free memory now, `gc()` is for tests; when memory matters, allocate less in
  hot paths (reuse, fewer temporary arrays) only after measuring (1.9.6).
- Performance/security/testing: young-generation collections are cheap, so short-lived
  objects are fine; long-lived large structures make major collections longer;
  `--max-old-space-size` sets the old-generation limit (container memory, Chapter
  4.11); security: data you no longer need but still reference (tokens, personal data)
  stays in memory and in heap snapshots (Chapter 4.10); testing: assert reachability
  with a WeakRef probe under `--expose-gc` or with `v8.queryObjects` (1.9.3), never with
  `heapUsed` numbers.
- Terms defined: garbage collection; reachability; mark-and-sweep; generational GC
  (one Part-plan row; the writer may split it into rows and log); optional rows: heap
  and stack (memory), allocation.
- Examples: reachability.mts, cycle-collected.mts, generations.mts, heap-growth.mts,
  null-not-free.mts, gc-helper.mts (the silent `collect` helper module: one per
  chapter folder is allowed because these demos share it; solutions and exercises copy
  it into their folders).

### 1.9.3 Memory leaks and bounded caches

- Motivation: scenarios (a) and (b); the promises of Sections 1.5.7, 1.6.3, 1.7.5,
  1.7.9, 1.8.3 and 2.4.2.
- Intuition: a coat check that never returns coats: each coat is still "claimed" (a
  ticket exists in some drawer), so the attendant cannot give the hook away; the room
  fills a little every evening until the doors jam.
- Definitions and internals:
  - **memory leak** (defined here): reachable but no longer needed, and growing. The
    four common paths, each a root plus a chain: a closure that outlives its purpose
    (and V8's shared environment, examples/1.9/shared-environment.mts: a short closure
    returned from a call keeps a large array that only a sibling closure used, probe
    `shared environment keeps it: true`); a timer (examples/1.9/timer-leak.mts:
    `startPolling` returns `stop`; probe "interval keeps it: true", after `stop()`
    "collected: true"); a listener on a long-lived target (examples/1.9/
    listener-leak.mts with the `signal` option and `abort()`: probe `true`, then
    collected `true`; back to Sections 1.7.5 and 1.7.9); an unbounded `Map` used as a
    cache (heap-growth from 1.9.2 and a count-based demo). Also named, one sentence
    each: a promise that never settles keeps its reactions (Section 1.6.3); a
    module-level cache lives as long as the process (module bindings are roots,
    Section 1.8.3); globals.
  - Finding one (one paragraph): rising `heapUsed` after collections is the symptom;
    `v8.queryObjects(Order, { format: "count" })` counts instances (leak regression
    test, glossed); heap snapshots in DevTools show the retaining path (named; Chapter
    4.10).
  - **LRU cache** (defined here, row "LRU cache (bounded cache)"): capacity, eviction of
    the least recently used entry, hits and misses; implemented with a `Map` because it
    keeps insertion order (Section 1.5.3): `get` deletes and re-sets the key to make it
    newest; `set` evicts `keys().next().value` when over capacity (a `done` check,
    glossed with Chapter 1.10's allowed line). Concrete types: `string` keys,
    `number` values in the example (the lab uses price lists).
- Smallest example: examples/1.9/timer-leak.mts.
- Realistic: examples/1.9/quote-cache.mts: a per-request quote cache keyed by order id
  that grows by one entry per request (`size` after 10,000 simulated requests:
  `10000`) versus examples/1.9/lru.mts (a small `LruCache` class, string keys and
  number values; silent module) used by quote-cache-bounded.mts (`size` stays at the
  capacity, `1000`, and hit/miss/eviction counts for a fixed request sequence; writer
  runs and pastes). The lab's version is the production one.
- What-ifs: access pattern that cycles over capacity + 1 keys (every lookup misses:
  LRU's worst case, counts printed); capacity 0 (`RangeError`, printed with
  `String(error)`); reading with `has` then `get` (counts a hit without refreshing
  recency, or not: the writer shows what the example's `has` does and states the
  design choice).
- Mistake (step 7): the unbounded cache crash: examples/1.9/unbounded-cache.mts adds an
  entry per simulated request forever; run with `--max-old-space-size=32` and the grep
  capture (`JavaScript heap out of memory`, probe); symptom: memory grows for hours,
  then the process aborts; diagnosis: every key is reachable from the `Map`, a
  module-level root; fix: the LRU cache (bounded) or a WeakMap when keys are objects
  whose lifetime decides the entry's (1.9.4). Clinic item 2 is a different crash
  (see 1.9.8), so this one stays here.
- Trade-offs: LRU versus FIFO (oldest inserted first), LFU (least frequently used) and
  time-based expiry (TTL: Chapter 6.11), each in one clause; choosing a capacity
  (memory per entry times entries; measure hit rate); a per-process cache is not
  shared between processes and goes stale (invalidation: Chapter 6.11; Redis: 6.12);
  memoization (Section 2.10.3) is a cache too and leaks the same way when unbounded.
- Performance/security/testing: `Map` delete-and-set keeps LRU operations cheap (the
  specification's "sublinear" access, Section 1.5.3; no timing claim); security: an
  unbounded cache keyed by request data lets an attacker exhaust memory (one sentence;
  "denial of service" glossed in plain words; no forward reference: no chapter of the
  outline owns it, checked 2026-12-03); testing: assert sizes, counts and eviction order;
  leak regression tests with `queryObjects` (the lab's test).
- Terms defined: memory leak; LRU cache (bounded cache). Glossary: `Map` row reference
  fix ("Chapter 1.9" -> "Section 1.9.3").
- Examples: shared-environment.mts, timer-leak.mts, listener-leak.mts,
  quote-cache.mts, lru.mts, quote-cache-bounded.mts, lru-what-ifs.mts,
  unbounded-cache.mts.

### 1.9.4 Weak references: WeakMap, WeakSet, WeakRef and FinalizationRegistry

- Motivation: scenario (a), second half: a cache of computed totals keyed by order
  objects keeps every order alive; an LRU bound would evict live orders and keep dead
  ones; the cache should forget an entry exactly when its order is gone. Section
  1.3.8's "a cache keyed by object needs WeakMap" and Section 1.5.13's promise.
- Intuition: sticky notes on a parcel: a note travels with the parcel and goes to the
  recycling with it; you can read the note while you hold the parcel, but you cannot
  list all notes in the warehouse (no iteration, no size).
- Definitions and internals (one comparison table, section 1 rules):
  - **`WeakMap`** and **`WeakSet`** (defined here): keys must be objects or
    non-registered symbols ("can be held weakly", tc39.es CanBeHeldWeakly; Symbols as
    WeakMap keys ES2023, finished-proposals.md); an entry does not keep its key
    reachable, and the value is kept only while the key is (spec: ephemeron semantics
    named in plain words, "the value lives as long as the key"); no `size`, `keys`,
    iteration or `clear` because their answers would depend on when the collector ran
    (MDN). examples/1.9/weak-cache.mts: `WeakMap<object, number>` versus `Map` with
    1,000 order objects; `queryObjects(OrderRow, { format: "count" })` deltas `0`
    versus `1000` (probe pattern, with a demo class `OrderRow`). `WeakSet` for
    "already processed" marks (examples/1.9/weak-set.mts, booleans).
  - **`WeakRef`** (defined here): `new WeakRef(obj)`, `deref()`; the kept-objects rule
    (the reason `collect()` waits a macrotask; examples/1.9/weakref-same-job.mts:
    `deref()` in the same job after dropping the strong reference and calling `gc()`
    still returns the object, probe expected `true`; after a macrotask, `undefined`;
    writer probes). Use: caches of large rebuildable values and observing
    reachability in tests; MDN's advice to avoid them where possible, in one clause.
  - **`FinalizationRegistry`** (defined here): `register(target, held, token)`,
    `unregister(token)`; the callback receives the held value, never the target; may
    run late, never, or after the program wants to exit (spec: cleanup jobs are
    scheduled by the host, HostEnqueueFinalizationRegistryCleanupJob, no guarantee);
    so never use it to close files or release locks (back to Section 1.7.7: `using`).
    examples/1.9/finalization.mts prints only `register`/`unregister` results (`true
    false`, probe); the text explains, without output, what a callback would print.
- Smallest example: weak-cache.mts.
- Realistic: examples/1.9/total-cache.mts: a `TotalCache` class with a private
  `WeakMap<OrderRow, number>` and a computed-count getter, caching only orders whose
  lines can no longer change (`status !== "draft"`), with a demo
  (total-cache-demo.mts): computed counts `1` for a placed order read twice, `2` for a
  draft read twice, and the `queryObjects` delta `0` after dropping 1,000 cached
  orders. Memoization keyed by an object (Section 2.10.3). The lab's TotalCache is the
  production version.
- What-ifs: a string key (`TypeError: Invalid value used as weak map key` at run time,
  writer probes the exact message; tsc TS2345 from broken/weakmap-string-key.mts); a
  registered symbol (`Symbol.for`) as key (TypeError; writer probes); the value refers
  back to its key (still collected: the value does not keep the key alive, probe
  expected `true`).
- Mistake (step 7): keying a WeakMap by a fresh object: `cache.get(order.snapshot())`
  never hits (each `snapshot()` returns a new object, Section 1.3.8), and the entries
  are collected anyway (examples/1.9/fresh-key.mts: hits `0`, computed `3` for three
  reads; writer probes); diagnosis: WeakMap keys compare by identity (Section 1.4's
  SameValueZero for objects); fix: key by the stable object (the `Order` instance).
  Clinic item 3 covers a different weak-cache bug.
- Trade-offs: WeakMap when the entry's life should follow an object you do not own;
  LRU when keys are strings or ids (most caches); `#private` fields (Section 1.3.4)
  instead of a WeakMap for data on objects you create; WeakRef only for large,
  rebuildable values; FinalizationRegistry only as a safety net that logs ("this
  handle was never closed"), never as the cleanup.
- Performance/security/testing: weak collections cost more for the collector than
  plain ones (one clause, stated only if a v8.dev source says so; otherwise omitted);
  security: none beyond 1.9.3's (weak keys cannot be enumerated, so a WeakMap cannot
  leak other tenants' entries through iteration); testing: weak behavior is observable
  only with forced collections or `queryObjects`; never assert on FinalizationRegistry
  callbacks.
- Terms defined: `WeakMap`, `WeakSet`, `WeakRef`, `FinalizationRegistry` (one row each
  or the Part-plan row; writer decides and logs).
- Examples: weak-cache.mts, weak-set.mts, weakref-same-job.mts, finalization.mts,
  total-cache.mts, total-cache-demo.mts, weak-what-ifs.mts, fresh-key.mts,
  broken/tsconfig.json, broken/weakmap-string-key.mts.

### 1.9.5 Inside V8: JIT tiers, hidden classes and inline caches

- Motivation: scenario (d); Sections 1.1.4, 1.3.2, 1.3.3 and 1.3.4 promised how engines
  make property lookups and scope fast.
- Intuition: a warehouse picker: the first time, they read the whole map (interpreter);
  after a few trips with the same kind of order they remember the shelf (inline cache)
  and finally get a printed route for that order layout (optimized code); an order with
  the shelves in a different order sends them back to the map (deoptimization).
- Definitions and internals (the tiers table, section 1 rules):
  - **JIT tiers** (defined here): parse to bytecode; Ignition interprets it and records
    type feedback; hot functions move up to Sparkplug (baseline, no optimization),
    Maglev (fast optimizing) and TurboFan (top tier); all three compilers on by default
    in Node.js 26.14.0 (`node --v8-options`: `--sparkplug`, `--maglev`, `--turbofan`
    defaults, probe). Sources and dates: v8.dev "Firing up the Ignition interpreter"
    (2016-08-23), "Sparkplug" (2021-05-27), "Maglev" (2023-12-05), "Land ahoy: leaving
    the Sea of Nodes" (2025-03-25; Turboshaft, named). Figure 1.9.2. Scope resolved
    ahead of time (Section 1.1.4's promise; see the consistency list).
  - **hidden class** (defined here; V8 calls it a map, which is why traces say "wrong
    map"): same properties in the same order and the same prototype give the same
    hidden class; transitions; prototype change (`Object.setPrototypeOf`, MDN's "very
    slow operation"); `delete` and many added properties can switch an object to
    dictionary mode (fast-properties post).
  - **inline cache** (defined here): per-operation memory of the hidden classes seen;
    monomorphic and polymorphic (elements-kinds post); optimized code inlines the
    property access behind a shape check (Maglev post: "check ... that o still has the
    expected shape, followed by a cheap LoadField").
  - **deoptimization** (defined here): a failed check discards optimized code and
    returns to Ignition; examples/1.9/deopt-shape.mts: `lineTotal(line)` called
    300,000 times with `{ sku, quantity, unitMinor }` objects, then once with the same
    properties in another order; trace capture (Determinism rules) prints
    `optimization to MAGLEV`, `reason: hot and stable`, `reason: wrong map` (probe,
    five runs). Version note: trace format and tier choices are V8 internals, shown on
    Node.js 26.14.0 / V8 14.6.202.34-node.58; may change in any release.
- Smallest example: examples/1.9/tiers.mts: a small `run(n)` loop calling `lineTotal`;
  the trace capture filtered to `JSFunction run` and `JSFunction lineTotal` shows
  `lineTotal` marked for MAGLEV and `run` for MAGLEV then TURBOFAN (probe: three runs
  identical; the writer confirms five or prints only what is stable).
- Realistic: examples/1.9/order-shapes.mts: an import that builds order rows with
  optional fields added conditionally (`if (row.note) order.note = ...`), giving
  several shapes, versus a factory that always writes every property in one object
  literal (absent values as `undefined`, a `T | undefined` property); the trace capture
  on a function that reads `order.totalMinor` shows `reason: wrong map` for the first
  version and no deopt line for the second (writer probes; if the second still
  deopts, the writer states what the trace shows and adjusts the claim).
- What-ifs: `delete order.note` in the hot loop (writer probes the trace; states only
  what it shows, for example a deopt or none); class instances (Section 1.3.4: fields
  declared in the class body are created in one order, so instances share a shape;
  trace shows no deopt, writer probes); arrays: one clause on elements kinds (integers,
  doubles, other values; elements-kinds post) without a demo.
- Mistake (step 7): scenario (d): examples/1.9/deopt-shape.mts as the broken version
  (properties written in different orders by two code paths), symptom "a hot function
  became slower after an unrelated change", diagnosis with `--trace-deopt` (`reason:
  wrong map`), fix examples/1.9/deopt-shape-fixed.mts (one factory function builds
  every line; trace has no `wrong map` for `lineTotal`, writer probes five runs).
- Trade-offs: write ordinary, consistent code first (create objects in one place,
  initialize every property, do not add or delete properties later, do not change
  prototypes); never write code against one tier's heuristics; TypeScript interfaces
  do not create shapes (types are erased; Section 1.1.1) but a factory or class that
  satisfies one does; the engine changes every release, so measure (1.9.6).
- Performance/security/testing: the whole section is performance; security: JIT bugs
  are a browser and server attack surface patched by engine updates, so keep Node.js
  patched (one sentence; `--jitless` named as the option that turns the JIT off, at a
  large cost, stated only if nodejs.org lists it: it does, under "Useful V8 options");
  testing: do not assert on tiers or traces in unit tests; check performance with
  benchmarks (1.9.6) and load tests (Chapter 10.7).
- Terms defined: JIT tiers; hidden class (shape); inline cache; deoptimization (the
  Part-plan row; writer may split and log). Glossary: "prototype" row reference fix
  ("Chapter 1.9" -> "Section 1.9.5").
- Examples: tiers.mts, deopt-shape.mts, deopt-shape-fixed.mts, order-shapes.mts,
  shape-what-ifs.mts (writer may merge and log).

### 1.9.6 Measuring performance: microbenchmarks, performance.now and warm-up

- Motivation: scenario (c); Sections 1.3.7, 1.5.3, 1.7.2-1.7.4 and 1.8.4 deferred their
  timing claims to this chapter.
- Intuition: timing a runner on their first lap from a cold start, against one who has
  warmed up, on a windy day: run several laps (samples), ignore the warm-up lap, and
  take the middle lap time (median) because a gust (a GC pause) spoils single laps.
- Definitions and internals:
  - **microbenchmark** (defined here) and its limits: measures one small piece, not a
    program; results depend on the engine version, machine, input and what the JIT
    decided (1.9.5); use them to compare two ways of doing the same thing on the same
    machine, never as absolute numbers.
  - **`performance.now()`** (defined here): see inline table; `Date.now()` has whole
    milliseconds and follows clock changes.
  - **warm-up** (defined here): examples/1.9/cold-vs-warm.mts: the first call of a
    subtotal over 50,000 lines against the median of 15 warm samples: "first call
    slower than the second: true", "first call more than 3x the warm median: true"
    (probe, eight runs: ratios 7-57x).
  - A small harness, examples/1.9/measure.mts (silent module): `measure(run, { warmup,
    samples })` returns the median of `samples` timed runs after `warmup` untimed ones;
    each `run` returns a number that the harness adds to a sink (dead-code elimination
    explained in words); optional `gc()` before sampling when available (reduces GC
    noise; 1.9.2).
- Smallest example: examples/1.9/proxy-read-bench.mts: plain property read versus a
  Proxy read (Section 1.3.7), 1,000,000 reads: "Proxy read at least 10x slower: true"
  (probe ratios 59-67x), medians printed only with `--times`.
- Realistic: examples/1.9/lookup-bench.mts: finding 1,000 order ids among 10,000 with
  `Array.find` versus `Map.get` (Section 1.5.3's promise): "Map.get at least 10x
  faster: true" (probe 1,120-1,766x). Plus the one-sentence `import()` timing remark
  (Section 1.8.4).
- What-ifs: throw-and-catch versus returning a result object (examples/1.9/
  throw-vs-return.mts, Sections 1.7.2-1.7.4: "throwing at least 10x slower: true",
  probe 268-331x); fewer samples (a median of one sample is one run: stated in prose
  without output, because output that varies is not pasted); a `--times` run shown
  once with the varying medians, the text saying which lines vary.
- Mistake (step 7): scenario (c): examples/1.9/cold-benchmark.mts times one call of
  the cached and one of the uncached quote function, in that order, without warm-up,
  and concludes from a single sample. Writer probes a deterministic symptom (for
  example: the same function timed twice in a row "differs by more than 3x: true",
  proving the single-sample method cannot be trusted); fix with measure.mts (both
  functions warmed and sampled; the boolean that follows from the corrected run).
  If no deterministic symptom exists, the mistake is shown with cold-vs-warm.mts's
  booleans and the writer logs the choice.
- Trade-offs: microbenchmarks versus profiling a real workload (`--cpu-prof`, Chapter
  4.10) versus load tests (Chapter 10.7); a benchmark library (tinybench, mitata;
  named, verified on npm) handles statistics and warm-up for you; optimize only a
  measured hot path, and keep the readable version when the gain is small.
- Performance/security/testing: benchmarks belong in a script, not in `npm test`
  (timing assertions fail on busy machines); assert counts and behavior in tests, and
  check speed with a benchmark run on the same machine before and after a change;
  security: none (one sentence: never benchmark against production systems without
  permission; load testing Chapter 10.7).
- Terms defined: microbenchmark; `performance.now`; warm-up.
- Examples: measure.mts, cold-vs-warm.mts, proxy-read-bench.mts, lookup-bench.mts,
  throw-vs-return.mts, cold-benchmark.mts (and its fixed form, writer may merge).

### 1.9.7 Guided lab: a price-list LRU cache, a weak total cache and a benchmark

- Matches part-01.md section 6 row 1.9: creates acme-orders/src/lib/lru-cache.mts,
  src/orders/total-cache.mts + tests, src/perf/bench-pricing.mts; changes
  package.json (`bench` script). Needs Chapters 1.3 (Order class), 1.4 (money), 1.5
  (`Map` order). Nothing under acme-orders/web/ is touched; no install; no tsconfig
  change (`src/**/*.mts` already includes src/perf/); src/index.mts is unchanged
  (clarification 2).
- Steps (each with code and real output):
  (1) the problem in prose (scenarios a and c; the price lists Section 1.2.8's
  `createPricer` would read for each tenant);
  (2) src/lib/lru-cache.mts (`LruCache`, `PriceList`, `CacheStats`) and
  src/lib/lru-cache.test.mts; `node --test src/lib/lru-cache.test.mts` run from
  acme-orders/ (type stripping, as in earlier labs);
  (3) src/orders/total-cache.mts (`TotalCache`) and src/orders/total-cache.test.mts,
  including the leak regression test with `queryObjects`;
  (4) src/perf/bench-pricing.mts and the `bench` script
  (`"bench": "node --expose-gc src/perf/bench-pricing.mts"`); `npm run bench` (default
  output, deterministic: workload description, loads and stats for a skewed workload
  and for a cyclic one, "cached at least 10x faster: true", "orders collected: true");
  `npm run bench -- --times` shown once with the `time:` lines marked as varying (or
  described only, writer decides by fit and logs);
  (5) `npm test` and `npm run typecheck` in acme-orders/ (real output; the count rises
  from 184, the count after Chapter 1.8, by the new tests; durations vary) and
  `npm run typecheck:examples` at the root.
- API (prototype-verified shape, section 6; the writer may refine names and logs
  changes):
  - src/lib/lru-cache.mts: header comment (bounded cache; Map order; "Concrete types
    until Chapter 1.11"). `export type PriceList = ReadonlyMap<string, number>; // SKU
    -> unit price, minor units`; `export interface CacheStats { hits; misses;
    evictions }` (readonly numbers); `export class LruCache` with `readonly capacity`,
    private `#entries = new Map<string, PriceList>()` and counters; constructor throws
    `RangeError` unless `capacity` is a positive safe integer; `size` getter;
    `get(key): PriceList | undefined` (miss counted; hit refreshes recency);
    `set(key, value): void` (delete, set, evict the first key when over capacity);
    `getOrLoad(key, load: (key: string) => PriceList): PriceList`; `delete(key):
    boolean`; `keys(): string[]` (least recently used first, for tests and the bench);
    `stats(): CacheStats`. No `as`; the eviction reads `this.#entries.keys().next()`
    and checks `done` (Chapter 1.10's allowed line).
  - src/orders/total-cache.mts: header comment (memoization keyed by the `Order`
    object, Section 2.10.3; only non-draft orders are cached because their lines can
    no longer change: `addLine` refuses after `place()`/`cancel()`, Section 1.3.8; a
    placed order's quote is computed once, so the price is locked at the first quote
    after placing: the comment states this policy). `export class TotalCache` with
    `#quotes = new WeakMap<Order, Quote>()`, `#pricer: Pricer`, `#computed`;
    constructor `(pricer: Pricer)`; `computed` getter; `quoteFor(order: Order): Quote`.
    Imports `import type { Order } from "./order.mts"` and `import type { Pricer, Quote
    } from "./pricing.mts"`.
  - src/perf/bench-pricing.mts: header comment (a repeatable benchmark: fixed
    workloads, no `Math.random`, warm-up, medians, `gc()` before each measured batch;
    prints counts and booleans; `--times` adds the medians, which vary); a
    deterministic `loadPriceList(tenant)` that builds 5,000 SKUs (the slow path);
    workloads: skewed (most lookups on two hot tenants; built from a fixed formula)
    and cyclic over capacity + 1 tenants (every lookup misses); a copy of the measure
    harness (a lab file must not import examples/); the memory check quotes 1,000
    placed orders through `TotalCache` in a function, waits a macrotask, and checks
    `queryObjects(Order, { format: "count" })` returns to its earlier value (or WeakRef
    probes with `gc()`; writer picks one and logs). Throws a clear error if `gc` is
    missing (run through `npm run bench`, which passes `--expose-gc`).
  - Tests (prototype: 3 + 1; the writer brings them to about 9): lru-cache (eviction
    order after a `get` refreshes recency, `keys()` `["acme", "core"]` and stats `{
    hits: 1, misses: 0, evictions: 1 }`; re-setting an existing key refreshes it
    without evicting; `getOrLoad` loads once while cached; a miss is counted;
    `RangeError` for capacity 0 and 1.5); total-cache (placed order priced once:
    `computed` 2 after one draft read and two placed reads, total `500`; a draft is
    priced on every read; a cancelled order is cached; leak regression: 1,000 placed
    orders quoted in a helper function, then `queryObjects(Order, { format: "count" })`
    back to its value before the helper, probe `0` delta under tsx and plain node).
- Prototype result (section 6): `npm test` 188 (184 + 4), `npm run typecheck` and
  `npm run typecheck:examples` passed; `npm run bench -- --times` five runs, every
  line identical except `time:`; deleted afterwards.
- The text says what this lab does not solve (two or three sentences): each server
  process has its own caches, so two processes load the same price list twice and a
  price change is not seen until eviction (invalidation and TTLs: Chapter 6.11; a
  shared cache: Chapter 6.12); the order index of Section 1.5.7 still grows with the
  data (storage is Part 06's); production memory monitoring and heap snapshots are
  Chapter 4.10's; the caches are not exported from src/index.mts yet (a deliberate
  public-API change for the Part 04 server).
- Terms defined: none.

### 1.9.8 Common mistakes and debugging clinic

- New material only (core sections own: the null-not-free mistake, the unbounded cache
  crash, the fresh-object WeakMap key, the shape deopt, the cold benchmark). Each with
  broken code, real output, symptom, diagnosis, fix:
  1. "I removed the listener, but the memory stays": examples/1.9/clinic-unsubscribe.mts:
     `subscribe(target)` adds a listener whose closure uses a large payload and returns
     an `unsubscribe` closure; after `unsubscribe()` the payload is still alive because
     the caller keeps `unsubscribe`, which shares the call's environment with the
     listener (probe: `after remove: false` for "collected", that is still reachable).
     Diagnosis: Section 1.1.5's environment model plus 1.9.3's shared environment; the
     WeakRef probe shows it. Fix (clinic-unsubscribe-fixed.mts): the `signal` option
     with an `AbortController` the caller aborts (probe collected `true`), or drop the
     `unsubscribe` reference after calling it (writer probes and shows one).
  2. "Memory is fine for hours, then the process dies at night": a per-tenant report
     builder pushes every generated row into a module-level array "for debugging" (an
     accidental global log); examples/1.9/clinic-debug-log.mts with
     `--max-old-space-size=32` and the grep capture; diagnosis with `queryObjects` on
     the row class in a short run (count grows by exactly the number of rows produced,
     deterministic) and the DevTools heap snapshot named; fix: do not retain, or bound
     it (the LRU cache, or a ring buffer of the last n rows, named in one clause).
  3. "The weak cache never frees anything": examples/1.9/clinic-weak-value.mts: a
     WeakMap-keyed total cache that also keeps the orders in an array of "recent"
     orders for a dashboard keeps every key alive (a value that refers back to its own
     key is harmless, 1.9.4's what-if; a second strong path is not) (`queryObjects` delta `1000`
     instead of `0`); diagnosis: a weak key is only as weak as its strongest other
     path; fix: keep ids, not orders, in the recent list (or bound it).
  4. Debugging method (one paragraph): reproduce with a short loop and
     `--max-old-space-size` to make a slow leak fast; compare `queryObjects` counts or
     WeakRef probes before and after; take two heap snapshots and compare (named;
     Chapter 4.10); for speed, profile first (`--cpu-prof`, named), then benchmark the
     hot function, then use `--trace-opt`/`--trace-deopt` only to explain a surprise.
- Examples: clinic-unsubscribe.mts (+ fixed), clinic-debug-log.mts (+ fixed),
  clinic-weak-value.mts (+ fixed); the writer may merge fixed forms and logs.
- Terms defined: none.

### 1.9.9 Exercises

- Six exercises, two per tier, in prose inside `::: exercise` callouts (no code or
  output in the section); solutions in 1.9.13, files in examples/1.9/solutions/
  (self-contained; tests run with `node --test` or `node --expose-gc --test`; a
  solution module exports only, any demo in a `*-demo.mts` file). Every exercise that
  fixes or extends given code names its starter file or folder in
  examples/1.9/exercises/ and tells the reader to copy it into solutions/. Starter
  files are type-checked by typecheck:examples, run, and print the buggy behavior the
  Answer Key shows (deterministically).
  - Guided 1 (fix): examples/1.9/exercises/ex-listener-leak.mts: `watchOrder(target,
    order)` adds a `change` listener that captures the order and never removes it;
    the starter prints a `queryObjects` count of a demo `WatchedOrder` class that
    stays at 100 after 100 watches end. Fix it so `watchOrder` returns a `stop()` (or
    takes a signal) and the count returns to 0; test with `queryObjects`
    (solutions/ex-listener-leak.mts + test). Starter named.
  - Guided 2 (extend): examples/1.9/exercises/ex-lru-peek.mts: a copy of 1.9.3's
    small LRU cache. Add `peek(key)` (reads without refreshing recency or counting a
    hit) and `resize(capacity)` (evicts the oldest entries when shrinking, `RangeError`
    for a bad capacity); tests check `keys()` order after each call
    (solutions/ex-lru-peek.mts + test). Starter named.
  - Independent 1 (write): solutions/ex-weak-totals.mts: `cacheTotals(compute:
    (order: OrderRow) => number): (order: OrderRow) => number` backed by a `WeakMap`
    (concrete `OrderRow` type, no generics; memoization, Section 2.10.3); the test
    checks one computation per object for repeated calls, a new computation for an
    equal but different object, and a `queryObjects` delta of `0` after the objects
    are dropped. No starter.
  - Independent 2 (write): solutions/ex-measure.mts: a `measure(run, { warmup,
    samples })` harness returning `{ median, min, max }` (concrete number fields);
    tests check that `run` is called `warmup + samples` times and that `min <= median
    <= max` (no timing thresholds in tests); a demo file
    solutions/ex-measure-demo.mts compares `structuredClone` of a nested order with a
    shallow spread and prints "structuredClone at least 10x slower: true" (writer
    probes five runs; Sections 1.3.6 and 1.3.14's promise). No starter.
  - Challenge 1 (fix): examples/1.9/exercises/ex-read-only-cache/: a copy of Section
    1.3.8's read-only proxy handler (`readOnlyHandler`) whose `get` trap makes a new
    proxy for every nested read (the starter prints `view.lines === view.lines`
    `false`). Add a `WeakMap` from target to proxy so repeated reads return the same
    proxy and the cache never keeps a target alive; the test checks identity and a
    WeakRef probe under `node --expose-gc --test` (the test copies the `collect`
    helper). Starter named; solution folder solutions/ex-read-only-cache/. This is the
    cache Section 1.3.8's comment promised.
  - Challenge 2 (fix): examples/1.9/exercises/ex-shape-deopt/: `buildLine(row)` adds
    `discountMinor` only when a row has one, so `lineTotal` sees two shapes; the
    starter's header comment gives the trace-capture command, which shows
    `reason: wrong map` (writer probes five runs). Rewrite `buildLine` so every line
    has one shape, keep the results equal (a test compares totals for both versions),
    and confirm with the trace capture that the deopt line is gone (Answer Key shows
    the capture). Starter named; solution folder solutions/ex-shape-deopt/.
- Exercise solution notes for 1.9.13 are recorded in this plan by the 1.9.9 writer
  (each solution probed with a throwaway run; starter files kept). The notes quote only
  output that a saved file (starter, solution, test or demo) prints.

### 1.9.10 Interview questions

- 10 questions in `::: interview` callouts: bold numbered question, model answer, one
  follow-up question; follow-up answers (2-3 sentences) in 1.9.13. Ceiling 1,000 prose
  words including the heading and the "Follow-up notes" line. Length plan (as in
  1.5-1.8): question text at most 12 words, model answers 72-78 words, follow-ups at
  most 6 words, so ten callouts total about 940-980 words. Questions:
  1. How does JavaScript's garbage collector decide what to free?
  2. What is a memory leak in a garbage-collected language?
  3. How would you find a memory leak in a Node.js service?
  4. What does a closure keep alive, and how can that leak?
  5. When would you use a WeakMap instead of a Map?
  6. What are WeakRef and FinalizationRegistry for, and what are their limits?
  7. How would you design a bounded in-memory cache?
  8. How does V8 run and optimize your code?
  9. What are hidden classes and inline caches, and what defeats them?
  10. How do you write a microbenchmark you can trust?
- No new examples; answers cite the chapter's example files by name. Follow-up notes
  for 1.9.13 are recorded in this plan under "Interview follow-up notes".

### 1.9.11 Self-check quiz

- 9 numbered short-answer questions, no answers here. 3 "what does this print"
  questions with code in examples/1.9/quiz/, each deterministic and run five times
  (`--expose-gc` where needed): q1-reachability.mts (three WeakRef probes: an object
  dropped, one captured by a live closure, one in a cycle with no root; booleans);
  q4-lru.mts (a capacity-2 LRU cache, a fixed sequence of `set`/`get`; prints
  `keys()` and stats); q7-weak-key.mts (a WeakMap read with the same object, with an
  equal fresh object and after re-reading through a stored reference; hits and
  misses). Shown without output; real output and answer notes recorded in this plan
  under "Quiz answer notes". Other questions: why a WeakMap has no `size`; why a
  FinalizationRegistry callback cannot close a file handle; what the generational
  hypothesis says and how V8 uses it; why property order in object literals can
  change performance; why the first timed call is slower than later ones; why
  benchmarks use `performance.now()` and medians, not one `Date.now()` difference.

### 1.9.12 Summary, cheat sheet and further reading

- Summary paragraph of 1.9.2-1.9.7.
- Cheat sheet: one runnable, type-checked file examples/1.9/cheat-sheet.mts (run with
  `node --expose-gc`; it copies the `collect` helper, not imports it) whose comments
  state the rules (the collector frees what no root reaches; a leak is reachable but
  unneeded; remove timers and listeners, prefer the `signal` option; bound every
  cache: LRU on a Map; key by object with WeakMap when the entry should die with the
  object; WeakRef for rebuildable values, FinalizationRegistry never for cleanup;
  create objects with one shape: same properties, same order, all initialized, no
  `delete`; measure with warm-up, samples and medians, print comparisons, not single
  numbers), with real output, deterministic (booleans and counts).
- Further reading (fetch each on the day; list only pages that load; at most eight
  bullets; official docs and primary sources only): MDN "Memory management" guide;
  MDN `WeakRef` and `FinalizationRegistry` (or the "Keyed collections" guide's WeakMap
  section; writer checks); v8.dev "Trash talk: the Orinoco garbage collector"; v8.dev
  "Fast properties in V8"; v8.dev "Maglev - V8's Fastest Optimizing JIT"; Node.js
  "Command-line API", "Useful V8 options" section (nodejs.org/api/cli.html); Node.js
  `v8.queryObjects` and `v8.writeHeapSnapshot` (nodejs.org/api/v8.html); Node.js
  `performance.now()` (nodejs.org/api/perf_hooks.html). ECMAScript specification
  "Processing Model of WeakRef and FinalizationRegistry Targets" (writer finds the
  anchor) if a slot remains.

### 1.9.13 Answer Key

- 700-770 prose words: 9 quiz answers with explanations (quiz files re-run, output must
  match the plan notes; answers cite saved files only), all six exercise solutions
  with real output (files in examples/1.9/solutions/; the four starters named), 10
  interview follow-up answers of 2-3 sentences each. Insert code and output by script
  from the files and real runs. Show each solution's key lines with a `// excerpt:`
  header that is a verbatim substring of the file, and the filtered `node --test`
  output; say the full files are in examples/1.9/solutions/ (decision 2026-12-02,
  1.3.14).

## 2. Terms

Owned by this chapter (part-01.md section 3), with the defining section:

| Term | Section |
| --- | --- |
| garbage collection; reachability; mark-and-sweep; generational GC | 1.9.2 |
| memory leak (closures, timers, listeners, unbounded maps) | 1.9.3 |
| LRU cache (bounded cache) | 1.9.3 |
| `WeakMap`, `WeakSet`, `WeakRef`, `FinalizationRegistry` | 1.9.4 |
| JIT tiers; hidden class (shape); inline cache; deoptimization | 1.9.5 |
| microbenchmark; `performance.now`; warm-up | 1.9.6 |

Glossary rows: the writer may split a combined Part-plan row into one row per term
(log it), for example "garbage collection", "reachability", "mark-and-sweep",
"generational garbage collection"; "`WeakMap`", "`WeakSet`", "`WeakRef`",
"`FinalizationRegistry`"; "JIT tiers (V8: Ignition, Sparkplug, Maglev, TurboFan)",
"hidden class (shape)", "inline cache", "deoptimization"; "microbenchmark",
"`performance.now()`", "warm-up". Additional rows allowed (writer decides and logs):
heap and stack (memory) (1.9.2), allocation (1.9.2), `--expose-gc` (1.9.2),
`v8.queryObjects` (1.9.3). Glossed inline, no rows: V8, root set, reference counting,
compaction, Scavenger, Mark-Compact, Orinoco, stop-the-world pause, `--trace-gc`,
`process.memoryUsage()`, MiB, shared environment, eviction, hit, miss, heap snapshot,
weak reference, can be held weakly, kept-objects rule, interpreter, bytecode, machine
code, tier-up, type feedback, speculative optimization, transition, monomorphic,
polymorphic, dictionary mode, `--trace-opt`, `--trace-deopt`, sample, median, sink,
dead-code elimination, profiler, `--cpu-prof`.

Glossary handling (no meaning change):

- `Map` row ("keeps keys and values alive until deleted (Chapter 1.9)"): the 1.9.3
  writer changes the reference to "(Section 1.9.3)".
- "prototype" row ("discouraged (Chapter 1.9)"): the 1.9.5 writer changes the
  reference to "(Section 1.9.5)".
- "memoization" (2.10.3), "memo", "useMemo", "useCallback", "Profiler API",
  "React DevTools Profiler", "profiling build" (2.10.x) and "gcTime" (2.6.4) stay with
  their owners and are not changed; "call stack" (1.6.2) is cross-referenced by 1.9.2
  and not changed.

Cross-referenced, not redefined: references and copies (Section 1.1.2); closures and
environments (Section 1.1.5); node:test (Section 1.1.7); functions as values (Section
1.2.2); timers (Section 1.2.7); getters (Section 1.3.2); prototypes (Section 1.3.3);
classes and `#private` (Section 1.3.4); `structuredClone` and copies (Section 1.3.6);
Proxy (Section 1.3.7); `Order` and `snapshot()` (Section 1.3.8); SameValueZero
(Section 1.4); integer minor units (Section 1.4.5); `Map` (Section 1.5.3); the order
index (Section 1.5.7); call stack and event loop (Section 1.6.2); promises (Section
1.6.3); `Error` and stacks (Section 1.7.2); Result type (Section 1.7.4);
`AbortController` and listeners (Section 1.7.5); `using` (Section 1.7.7); modules
evaluate once (Section 1.8.3); dynamic `import()` (Section 1.8.4); effect cleanup
(Section 2.4.2); memoization (Section 2.10.3). Forward: narrowing (Chapter 1.10);
generics (Chapter 1.11); worker threads (4.2); diagnostics, heap snapshots, CPU
profiles (4.10); containers and memory limits (4.11); caching patterns and
invalidation (6.11); Redis (6.12); load testing (10.7).

Not used at all: V8 natives syntax (`%...`, `--allow-natives-syntax`), declared
generics, `as` (other than `as const`), `!`, `satisfies`, utility types, `typeof` in
types, `NodeJS.Timeout`, `node:timers/promises`, `performance.mark`/`measure`
(named at most), worker threads, `--jitless` beyond one named clause, raw
`process.memoryUsage()` numbers, `--trace-gc` lines, heap snapshot contents, timing
output outside `--times` runs, "megamorphic".

## 3. Lab

Matches part-01.md section 6, row 1.9 (creates src/lib/lru-cache.mts,
src/orders/total-cache.mts + tests, src/perf/bench-pricing.mts; changes package.json
(`bench` script); needs 1.3, 1.4, 1.5). Needs from earlier: acme-orders/package.json
(`"type": "module"`, `imports` `#lib/*` from Section 1.8.8, scripts `test` (tsx; glob
`{src,web}/**/*.test.*` matches the new tests; src/perf/ has no test files) and
`typecheck`), tsconfig.json `include` `src/**/*.mts` (covers src/perf/), and src/
modules from Chapters 1.2-1.8 (order.mts, pricing.mts, money.mts).

Creates in acme-orders/:
- src/lib/lru-cache.mts and src/lib/lru-cache.test.mts.
- src/orders/total-cache.mts and src/orders/total-cache.test.mts.
- src/perf/bench-pricing.mts (a new folder for scripts that are run, not imported).
Changes: package.json (script `"bench": "node --expose-gc src/perf/bench-pricing.mts"`,
placed after `build:core`). Header comments `// file: acme-orders/...` as in earlier
labs. acme-orders/README.md and GUIDE.md section 3's acme-orders command list gain one
line each for `npm run bench` (writer adds them and logs).

Clarifications (not deviations):
1. `PriceList` (`ReadonlyMap<string, number>`) is declared in lru-cache.mts, because
   the cache's value type must be concrete until Chapter 1.11 and no earlier module
   defines a price list. Chapter 1.11 replaces `LruCache` with a generic version
   (part-01.md row 1.11: "generic versions of ... lru-cache") and may move `PriceList`
   to the pricing module; noted in course/decisions.md for the 1.11 plan.
2. src/index.mts is not changed: the caches are building blocks for a server (Part 04),
   and the public API's export list is a tested contract (Section 1.8.8); adding them
   is that Part's deliberate change. The bundle (Section 1.8.8) is therefore unchanged
   (tree shaking would drop them anyway).
3. The leak regression test uses `v8.queryObjects` (stable since Node.js 25.4.0) rather
   than `--expose-gc`, because `npm test` runs through tsx without that flag (probe:
   `queryObjects` returned the same counts under tsx and plain `node --test`). The
   bench uses `--expose-gc` through its npm script.
4. The bench never runs in `npm test` (timing assertions fail on busy machines;
   Section 1.9.6), prints counts and booleans by default, and prints medians only with
   `--times`.
5. The lab file name is 1.9.07-lab-caches-benchmark.md.

Prototype (section 6) ended with `npm test` 188 tests (184 + 4), `npm run typecheck`
and `npm run typecheck:examples` passing; it was deleted afterwards and `npm test`
returned to 184. `npm test` and `npm run typecheck` must pass in acme-orders/;
`npm run typecheck:examples` and `node scripts/check-book.mjs` at the root.

## 4. Word budget

6,280 prose words (part-01.md section 7: 6,300 for 1.9; within 10%: 5,670-6,930, and the
7,000 cap). Core sections 1.9.2-1.9.6 total 2,760 (560, 580, 540, 560, 520); 1.9.1 380;
lab 540; clinic 320; exercises 240; interview 1,000 (10 questions, 72-78-word answers,
short questions and follow-ups); quiz 140; summary 200; Answer Key 700 (floor; ceiling
770). Per-section budgets in section 1 are ceilings, with 10-20 words of slack left by
each writer, so the chapter should land near 6,050-6,150 (Chapter 1.5, the same shape
and budget, planned 6,250). The chapter must land within 5,500-7,000 and within 10% of
6,300.

## 5. Versions (`::: version` box in 1.9.1)

From course/versions.md (part-01.md section 8): Node.js 26.14.0 (V8
14.6.202.34-node.58, `process.versions.v8`, probe), TypeScript 6.0.3, @types/node
26.6.6, tsx 4.23.15 (acme-orders `npm test` only). No new pinned rows (tinybench and
mitata are named, not installed). One line added under course/versions.md "Runtime
facts" by this plan.

Version facts for the box (each checked 2026-12-03; the writer checks each source again
on the day and drops a fact it cannot re-verify):

- ECMAScript editions (tc39/proposals finished-proposals.md "Expected Publication
  Year"): WeakRefs (`WeakRef`, `FinalizationRegistry`) 2021; Symbols as WeakMap keys
  2023. `WeakMap` and `WeakSet` are ES2015 (not in finished-proposals.md, which starts
  after ES2015; the writer verifies against MDN's specification table or the ES2015
  specification before stating the year).
- V8 (v8.dev posts, fetched 2026-12-03): Ignition, a register-based interpreter
  (2016-08-23); Sparkplug, a non-optimizing baseline compiler introduced in 2021
  (2021-05-27); Maglev, an optimizing compiler between Sparkplug and TurboFan,
  introduced in Chrome M117 (2023-12-05); TurboFan's JavaScript backend uses Turboshaft
  (2025-03-25); Orinoco garbage collector: young generation (Scavenger), old generation
  (Mark-Compact), mostly parallel and concurrent with incremental fallback (2019-01-03).
  On Node.js 26.14.0 (`node --v8-options`, probe): `--sparkplug`, `--maglev`,
  `--turbofan` and `--turboshaft` default on; `--minor-ms` and
  `--conservative-stack-scanning` default off. Trace output (`--trace-opt`,
  `--trace-deopt`) names the targets `MAGLEV`, `TURBOFAN` (marking) and `TURBOFAN_JS`
  (compiling), probe.
- Node.js (nodejs.org/api, fetched 2026-12-03): `--expose-gc`, `--max-old-space-size`
  and `--jitless` are listed under "Useful V8 options", which "have no stability
  guarantee"; `--expose-gc` is allowed in `NODE_OPTIONS`; `v8.queryObjects` added in
  v22.0.0/v20.13.0, no longer experimental since v25.4.0/v24.13.1; `--cpu-prof` stable
  since v22.4.0/v20.16.0; `performance.now()` returns milliseconds since the start of
  the process (perf_hooks); `process.memoryUsage()` returns `rss`, `heapTotal`,
  `heapUsed`, `external`, `arrayBuffers`.
- TypeScript 6.0.3 with lib es2025: `WeakRef` and `FinalizationRegistry` typed (lib
  es2021.weakref); @types/node 26.6.6 declares `gc` as `NodeJS.GCFunction |
  undefined` (probe: every probe file type-checked under examples/tsconfig.json).
- Browsers: not claimed (the chapter runs on Node.js); MDN Baseline for WeakRef is
  named only if the writer checks it on the day.

## 6. Verification notes

Checked on 2026-12-03 (Node.js 26.14.0 via `source /opt/nvm/nvm.sh && nvm use 26`,
TypeScript 6.0.3, tsx 4.23.15; probes in the session's scratch folder, in a temporary
examples/zz-probe/ (type-checked by examples/tsconfig.json) and in acme-orders/, all
deleted afterwards; acme-orders `npm test` back to 184 passing, `npm run typecheck`
passing; `git status` clean before this plan was written):

- Sources fetched: v8.dev/blog/maglev ("Until 2021 V8 had two main execution tiers:
  Ignition, the interpreter; and TurboFan"; Sparkplug "a new baseline JIT" in 2021;
  Maglev "sits between our existing Sparkplug and TurboFan compilers"; "If Maglev sees
  o.x and knows from the runtime feedback that o always has one specific shape, it will
  generate an SSA node to check at runtime that o still has the expected shape,
  followed by a cheap LoadField"; "Maglev code needs to be able to deoptimize"),
  v8.dev/blog/sparkplug (2021-05-27; "Ignition is a register-based interpreter ...
  function locals (var/let/const declarations)"; the feedback vector "stores object
  shape data"), v8.dev/blog/ignition-interpreter (2016-08-23), v8.dev/docs/ignition,
  v8.dev/blog/leaving-the-sea-of-nodes (2025-03-25; Turboshaft), v8.dev/blog/trash-talk
  (2019-01-03; root set, marking, sweeping, compaction, generations, "most objects die
  young", Scavenger, Mark-Compact, Orinoco), v8.dev/blog/fast-properties (2017-08-30;
  HiddenClass, transition tree, slow/dictionary properties, "inline caches don't work
  with dictionary properties"), v8.dev/blog/elements-kinds (2017-09-12; inline cache,
  monomorphic, polymorphic), v8.dev/blog/holiday-season-2023; MDN Memory management
  ("No modern JavaScript engine uses reference-counting"; "all modern engines ship a
  mark-and-sweep garbage collector"), WeakMap, WeakSet, WeakRef, FinalizationRegistry,
  `Performance.now()`, `Object.setPrototypeOf` ("a very slow operation" warning) all
  loaded; tc39.es/ecma262 contains AddToKeptObjects, ClearKeptObjects, CanBeHeldWeakly,
  HostEnqueueFinalizationRegistryCleanupJob and a "Liveness" section;
  finished-proposals.md: WeakRefs 2021, Symbols as WeakMap keys 2023; nodejs.org/api
  cli.md ("Useful V8 options": `--expose-gc`, `--max-old-space-size`, `--jitless`;
  `--cpu-prof`, `--heap-prof`, `--heapsnapshot-near-heap-limit`,
  `--heapsnapshot-signal` documented), v8.md (`queryObjects`, `writeHeapSnapshot`,
  `getHeapStatistics`, `setFlagsFromString`), perf_hooks.md (`performance.now()`),
  process.md (`memoryUsage()`, `hrtime.bigint()`). npm registry: tinybench 6.2.5,
  mitata 1.0.34 exist. mathiasbynens.be (shapes and inline caches article) is not
  reachable from this session, so "megamorphic" is not used.
- Reachability probes (`--expose-gc`, `collect()` = one macrotask then `gc()`, five
  runs identical): `while referenced: true`, `after dropping: true` (without
  `--expose-gc`: `after dropping: false`); a closure returned from a call keeps a large
  array that only a sibling closure (never returned) used: `true`; `setInterval` whose
  callback captures a 100,000-element array: alive `true`, after `clearInterval`
  collected `true`; listener with the `signal` option: alive `true`, after `abort()`
  collected `true`; listener removed by a returned `unsubscribe` closure that the
  caller keeps: still alive after removal (collected `false`); a first probe that held
  the array in a module-level `const` stayed alive after `clearInterval` (a module
  binding is a root), which is the 1.9.2 what-if. Heap growth: 2,000 arrays of 1,000
  numbers in a `Map`: grew more than 10 MiB `true` (15 MiB), after `clear()` and a
  collection under 2 MiB `true`. FinalizationRegistry: `unregister(token)` `true` then
  `false`.
- `v8.queryObjects` in a node:test file (tsx and plain `node --test`, three runs each):
  counts `0` before, `0` after filling a `WeakMap<Order, number>` with 1,000 orders
  created in a helper function, `1000` after filling a `Map`; the file type-checked
  under the acme-orders tsconfig.
- Collectors: `node --expose-gc --trace-gc` on a loop with short-lived and kept arrays,
  `grep -oE "Scavenge|Mark-Compact" | sort -u`: both names, three runs identical.
- Heap limit: `--max-old-space-size=32` with an unbounded `Map`: `JavaScript heap out
  of memory` in every run; the `FATAL ERROR:` prefix varied (`Reached heap limit` /
  `Ineffective mark-compacts near heap limit`); exit status 134; bash printed its own
  `Aborted` line with a process id when the command was not in a pipeline.
- JIT traces (`--trace-opt --trace-deopt`, five runs): `lineTotal` marked `for
  optimization to MAGLEV`, `reason: hot and stable`, then `bailout (kind: deopt-eager,
  reason: wrong map)` when an object with the same properties in another order
  arrived; a number-typed function receiving a string gave `reason: not a Smi` (not
  used: it needs `as` to type-check); `run` (a function with a hot loop called 200
  times) marked for MAGLEV and TURBOFAN, compiled `(target TURBOFAN_JS)` (three runs).
  Unrelated Node.js internals (`isPosixPathSeparator`, `normalizeString`) appear in
  the trace, so captures filter by the demo's function names.
- Timing probes (five runs each, medians after warm-up): Proxy read / plain read
  59.4-67.1; `Array.find` / `Map.get` 1,120.6-1,765.8; throw-and-catch / result object
  268.4-331.2; cold first call / warm median 7.3-57.4 (eight runs; first call slower
  than the second in all). Lab bench prototype: LRU-cached price lists / uncached
  65-80x; `cached at least 10x faster: true` in five runs.
- Lab prototype (acme-orders, deleted): src/lib/lru-cache.mts (`LruCache`,
  `PriceList`, `CacheStats`, `getOrLoad`, `keys`, `stats`), src/lib/lru-cache.test.mts
  (3 tests), src/orders/total-cache.mts (`TotalCache` with `WeakMap<Order, Quote>`,
  non-draft only), src/orders/total-cache.test.mts (1 test: computed `2`, total
  `500`), src/perf/bench-pricing.mts (imports `#lib/lru-cache.mts`, run with plain
  `node --expose-gc`), package.json `bench`. `npm run -s bench -- --times` five runs:
  `workload: 2000 lookups, 5 tenants, capacity 3`, `loads: 3 stats:
  {"hits":1997,"misses":3,"evictions":0}`, `cached at least 10x faster: true`,
  `time: <varies>`, `gc available: true`, `orders collected: true true`. The
  prototype's workload formula `(i * i) % 5` reached only 3 tenants (no evictions):
  the writer designs the skewed and cyclic workloads so evictions occur and logs the
  counts. `npm test` 188, `npm run typecheck` and `npm run typecheck:examples` passed.

Not verified yet (the writer checks on the day and logs; if unverifiable, state it as
unverified or drop it):

- The exact output of every example marked "writer probes" (null-not-free, weakref
  same job, string and registered-symbol WeakMap keys at run time and TS2345 text, value
  referring to its key, fresh-object key counts, order-shapes and class-instance
  traces, `delete` in a hot loop, deopt-shape-fixed with no `wrong map`, cold-benchmark
  symptom, clinic items, exercise starters and solutions, `structuredClone` ratio).
- Whether TurboFan marking for `run` is stable in five runs (else the tiers demo prints
  only Maglev lines and the text names TurboFan from v8.dev).
- `WeakMap`/`WeakSet` edition (ES2015) from an official page.
- Whether a v8.dev source states a GC cost for weak collections (else the sentence is
  omitted, as planned).

URLs (fetched 2026-12-03): https://v8.dev/blog/maglev, https://v8.dev/blog/sparkplug,
https://v8.dev/blog/ignition-interpreter, https://v8.dev/docs/ignition,
https://v8.dev/blog/leaving-the-sea-of-nodes, https://v8.dev/blog/trash-talk,
https://v8.dev/blog/fast-properties, https://v8.dev/blog/elements-kinds,
https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Memory_management (and
the WeakMap, WeakSet, WeakRef, FinalizationRegistry, Performance/now and
Object/setPrototypeOf reference pages), https://tc39.es/ecma262/,
https://raw.githubusercontent.com/tc39/proposals/HEAD/finished-proposals.md,
https://nodejs.org/api/cli.md, https://nodejs.org/api/v8.md,
https://nodejs.org/api/perf_hooks.md, https://nodejs.org/api/process.md. The
further-reading list uses the `.html` forms of the nodejs.org pages.

## 7. Notes recorded by section writers

(Empty. Section writers append dated notes here: exercise solution notes (1.9.9),
interview follow-up notes (1.9.10), quiz answer notes (1.9.11), and any choice a later
section relies on.)

- 2026-12-03 (1.9.1): the version box states WeakRef and FinalizationRegistry as
  ECMAScript 2021 only. Symbols as WeakMap keys (2023) moves to 1.9.4's own version
  note. WeakMap/WeakSet as ES2015 is not stated: 262.ecma-international.org was refused
  by the session's proxy and MDN's WeakMap page cites only the current specification;
  the 1.9.4 writer verifies it or leaves it out.
- 2026-12-03 (1.9.2): examples/1.9/gc-helper.mts exists (`collect()`); later demos in
  examples/1.9/ import it, other folders copy it. `sort -u`, `--trace-gc`,
  `--v8-options`, MiB, `process.memoryUsage().heapUsed` and `fill` are glossed in 1.9.2.
  An uncaught plain `Error` is captured with `2>&1 | grep "^Error"`.
- 2026-12-03 (1.9.3): examples/1.9/lru.mts exports `LruCache` (capacity, `size`
  getter, `get`, `has` (no count, no refresh), `set`, `keys()` oldest first, `stats()`
  `{ hits, misses, evictions }`; `RangeError` for a capacity below 1) and
  `CacheStats`. `v8.queryObjects` prints an ExperimentalWarning on 26.14.0 (see
  course/decisions.md); 1.9.3 uses `--disable-warning=ExperimentalWarning`. The
  shared-environment demo is the `stop`-plus-tick timer (`false` after `stop()`).
- 2026-12-03 (1.9.4): examples/1.9/total-cache.mts exports `OrderRow` (`id`,
  mutable `status: "draft" | "placed"`, `lineTotalsMinor`) and `TotalCache` (private
  `WeakMap<OrderRow, number>`, `computed` getter, `total(order)`; drafts are never
  cached). examples/1.9/broken/tsconfig.json exists. WeakMap/WeakSet edition (ES2015)
  is not stated anywhere (not verifiable; see course/decisions.md). The 1.9.4 version
  note states only "symbols as WeakMap keys are ECMAScript 2023".
- 2026-12-03 (1.9.5): examples/1.9/tiers.mts, order-shapes.mts, shape-what-ifs.mts,
  deopt-shape.mts and deopt-shape-fixed.mts exist (trace captures in the section; the
  optimizing target string is `TURBOFAN_JS`). Later sections cite `reason: wrong map`
  from deopt-shape.mts and its absence from deopt-shape-fixed.mts.
- 2026-12-03 (1.9.6): examples/1.9/measure.mts exports `measure(run, options)` (median
  ms after untimed warm-up; `MeasureOptions { warmup; samples }`) and `sinkValue()`.
  Pasted booleans: cold-vs-warm "first call more than 5x the warm median: true";
  proxy-read-bench "Proxy read at least 10x slower: true"; lookup-bench "same result:
  true", "Map.get at least 10x faster: true"; throw-vs-return "throwing at least 5x
  slower: true"; cold-benchmark-fixed "cache misses: 221", "cached version at least 2x
  faster: false". cold-benchmark.mts output varies (27/30 `true`) and is not pasted.
  Every file accepts `--times` (raw ms, described only).
- 2026-12-03 (1.9.7): acme-orders has src/lib/lru-cache.mts (`LruCache` with `get`,
  `set`, `getOrLoad`, `delete`, `keys`, `stats`, `size`; `PriceList`, `CacheStats`),
  src/orders/total-cache.mts (`TotalCache(pricer)`, `computed`, `quoteFor(order)`;
  placed and cancelled orders cached), their tests (5 + 3; `npm test` 192) and
  src/perf/bench-pricing.mts. Pasted bench lines: skewed loads 22, stats
  `{"hits":1978,"misses":22,"evictions":19}`; cyclic loads 2000, stats
  `{"hits":0,"misses":2000,"evictions":1997}`; "skewed, cached at least 10x faster:
  true"; "quotes computed: 1000"; "orders collected: true". The `test` scripts carry
  `--disable-warning=ExperimentalWarning` (queryObjects warning).
- 2026-12-03 (1.9.8): examples/1.9/clinic-unsubscribe.mts (+ -fixed, `signal`),
  clinic-debug-log.mts (+ -fixed, last 100 rows via `shift()`; `--short` prints
  `queryObjects(ReportRow)` counts, otherwise loops forever) and clinic-weak-value.mts
  (+ -fixed, ids list; imports total-cache.mts). Pasted: `collected after
  unsubscribe(): false`, `collected after abort(): true`, heap-out-of-memory grep,
  counts 1000/2000/3000 and 100/100/100, `orders still alive: 1000` and `0`.
- 2026-12-03 (1.9.9): 225 prose words (ceiling 240). Exercise titles: "Guided: a
  watch that never ends", "Guided: peek and resize", "Independent: weak totals",
  "Independent: a harness", "Challenge: a weak proxy cache", "Challenge: one shape".
  Four starters kept in examples/1.9/exercises/; solutions probed in throwaway files
  under examples/1.9/solutions/ and deleted (notes below). Deviations from the 1.9.9
  plan bullet: Guided 1 takes a signal (no `stop()` variant: a kept `stop` closure
  would hold the order, as clinic item 1 shows) and its count drops to 0 only after
  one macrotask (see notes); the shape-deopt starter is lines.mts + main.mts, and
  main.mts builds the discounted line before the hot loop (see notes).
- 2026-12-03 (1.9.10): 942 prose words (ceiling 1,000); answers 72-78 words. No new
  examples. Every cited file re-run five times on Node.js 26.14.0 (stdout identical),
  with the commands pasted in Sections 1.9.2-1.9.8 (GC, trace and benchmark files
  included; `npm run bench` in acme-orders five times). Follow-up notes below.
- 2026-12-03 (1.9.11): 133 prose words (ceiling 140). Quiz files in
  examples/1.9/quiz/: q1-reachability.mts, q4-lru.mts, q7-weak-key.mts (shown in the
  section) and q2-weak-api.mts (not shown; backs answer 2). Each run five times on
  Node.js 26.14.0, stdout identical (q1 also ten more runs). Notes below.
- 2026-12-03 (1.9.12): 165 prose words (ceiling 200). examples/1.9/cheat-sheet.mts
  (copies `collect`, imports lru.mts and measure.mts) run five times with
  `node --expose-gc`, stdout identical. Further reading: all planned pages returned
  HTTP 200 and the anchors exist (`#useful-v8-options`, `#v8queryobjectsctor-options`,
  `#v8writeheapsnapshotfilenameoptions`, `#performancenow`, `#weakmap_object`,
  `#sec-weakref-processing-model`); no substitution. Node.js `performance.now()` shares
  the `node:v8` bullet so the specification link fits in eight bullets.
- 2026-12-04 (1.9.13): 748 prose words (floor 700, ceiling 770). Solutions saved in
  examples/1.9/solutions/ as the notes describe; all six test files together: 16
  tests, 16 pass. Every pasted output and every cited file re-run five times on
  Node.js 26.14.0, stdout identical. Chapter drafted.

### Exercise solution notes (1.9.9)

Probed on 2026-12-03 with Node.js 26.14.0. `npm run typecheck:examples` passed with
starters and solutions; every line at most 90 characters; ASCII only. The 1.9.13
writer recreates the solutions (first line `// file: examples/1.9/solutions/<path>`;
solution modules only export; demos are `*-demo.mts` or a folder's `main.mts`; tests
never import a module that prints) and reruns everything. All six test files in one
run: `node --disable-warning=ExperimentalWarning --expose-gc --test
--test-timeout=5000 $(find examples/1.9/solutions -name '*.test.mts' | sort)` gave 16
tests, 16 pass, 0 fail; filtered output (`grep -E '^(✔|✖|ℹ (tests|pass|fail))' | sed
's/ ([0-9.]*ms)//'`) identical in three runs; each file alone identical in five runs.

Starters (kept; each run five times, stdout identical):

```text
$ node --disable-warning=ExperimentalWarning examples/1.9/exercises/ex-listener-leak.mts
live before: 0
live after 100 watches ended: 100
$ node examples/1.9/exercises/ex-lru-peek.mts
keys: [ 'core', 'acme', 'dyne' ]
stats: { hits: 1, misses: 0, evictions: 1 }
$ node examples/1.9/exercises/ex-read-only-cache/main.mts
view.lines === view.lines: false
$ node examples/1.9/exercises/ex-shape-deopt/main.mts
sum: 3000007
$ node --trace-opt --trace-deopt examples/1.9/exercises/ex-shape-deopt/main.mts \
  | grep "JSFunction lineTotal" \
  | grep -oE "optimization to [A-Z_]+|reason: [a-z ]+" | sort -u
optimization to MAGLEV
reason: hot and stable
reason: wrong map
```

ex-listener-leak.mts also writes to stderr, every run, Node.js's own hint
`(node:<pid>) MaxListenersExceededWarning: Possible EventTarget memory leak detected.
11 change listeners added to EventTarget. MaxListeners is 10. ...` (the pid varies:
paste only with `2>&1 | grep -o "MaxListenersExceededWarning: Possible EventTarget
memory leak detected"`, or leave it to prose). The solution's demo and test print the
same warning (100 listeners are attached at once); filter it out of pasted output.

Starter shapes. ex-listener-leak.mts: exports `class WatchedOrder { readonly id;
status: "placed" | "shipped" }` (constructor sets `"placed"`), `orderBus = new
EventTarget()` and `watchOrder(target, order): void`, which adds a `"change"`
listener setting `order.status = "shipped"`, never removed; a `watchMany(100)` helper
and a demo block (comment: move to ex-listener-leak-demo.mts in your copy) printing
`queryObjects(WatchedOrder, { format: "count" })` before and after. ex-lru-peek.mts:
examples/1.9/lru.mts verbatim after a four-line header, plus a demo block (capacity
3; set acme 100, bolt 200, core 300; `get("acme")` "only a look"; set dyne 400; print
`keys()` and `stats()`). ex-read-only-cache/: read-only-view.mts is Section 1.3.8's
handler (`refuse`, `readOnlyHandler` with `get` returning `new Proxy(value,
readOnlyHandler)` for every object) with a header naming the bug; main.mts defines
`interface OrderView { readonly id; readonly lines: readonly { readonly sku; readonly
quantity }[] }`, `new Proxy<OrderView>(order, readOnlyHandler)` and prints the
identity line. ex-shape-deopt/: lines.mts exports `LineRow { sku; quantity;
unitMinor; discountMinor: number }` (0 = none), `Line` with optional mutable
`discountMinor?`, `buildLine(row)` building `{ sku, quantity, unitMinor }` and adding
`line.discountMinor` only when `row.discountMinor > 0`, and `lineTotal(line)` =
`quantity * unitMinor - (line.discountMinor ?? 0)`; main.mts (header holds the trace
command) builds `discounted` from `{ sku: "PEN", quantity: 2, unitMinor: 5,
discountMinor: 3 }` first, loops 300,000 plain rows (`discountMinor: 0`) through
`lineTotal(buildLine(row))`, then adds `lineTotal(discounted)` and prints the sum.
Why that order: with the discounted line built last, the deopt hit `buildLine`
(`wrong map` on the row) and `lineTotal`'s code was only marked with `reason:
dependent prototype chain changed`, not `wrong map`; with rows of one shape and the
transition created first, `lineTotal` itself bails out with `wrong map` (five runs).

- Guided 1, solutions/ex-listener-leak.mts + ex-listener-leak-demo.mts + test:
  `watchOrder(target, order, signal: AbortSignal)` passes `{ signal }` to
  `addEventListener`. Demo (one `AbortController`, 100 watches, `abort()`, then
  `await new Promise<void>((resolve) => setTimeout(resolve, 0))`):
  `live before: 0`, `live while watching: 100`, `live after abort(): 0` (five runs).
  Without the wait the count after `abort()` was still 100 (sync 100, after one
  macrotask 0; same with 5 orders); the cause inside Node.js's EventTarget was not
  verified, so the Answer Key states only what the run shows. Tests: "a change event
  still reaches a watched order" (dispatch `new Event("change")`, status
  `"shipped"`); "aborting the signal frees every watched order" (async; `await
  nextTask()` before taking `before`, so test 1's order is gone first (without it
  the delta was -1); +100 while watching; `abort()`, `await nextTask()`, delta 0).
  2 pass.
- Guided 2, solutions/ex-lru-peek.mts + demo + test: `readonly capacity` becomes
  `#capacity` with a `get capacity()`; `set` calls a private `#evictOverflow()`
  (a `while (size > #capacity)` loop over `keys().next()`, `if (oldest.done)
  return;`, counts evictions); `peek(key)` returns `#entries.get(key)`;
  `resize(capacity)` validates like the constructor (same `RangeError` message),
  sets `#capacity`, calls `#evictOverflow()`. Demo (starter's sequence with `peek`,
  then `resize(2)`):
  ```text
  keys: [ 'bolt', 'core', 'dyne' ]
  stats: { hits: 0, misses: 0, evictions: 1 }
  after resize(2): [ 'core', 'dyne' ] { hits: 0, misses: 0, evictions: 2 }
  ```
  Tests: "peek reads without refreshing or counting" (peek acme 100, zeta undefined,
  keys unchanged, stats all 0, then set dyne evicts acme); "resize evicts the oldest
  entries when shrinking" (get acme, `resize(1)` -> `["acme"]`, stats hits 1
  evictions 2; `resize(3)`, set bolt -> `["acme", "bolt"]`, capacity 3); "resize
  rejects a bad capacity and keeps the old one" (0, -1, 2.5 throw RangeError; capacity
  3, size 3). 3 pass.
- Independent 1, solutions/ex-weak-totals.mts + test (no demo): exports `interface
  OrderRow { readonly id: string; readonly lineTotalsMinor: readonly number[] }` and
  `cacheTotals(compute)` returning `(order) => ...` over a `WeakMap<OrderRow,
  number>` created per call. Test file defines `class TestOrder implements OrderRow`
  (for `queryObjects`) and a `counted()` helper counting `compute` calls. Tests:
  "computes once per order object" (1,750 twice, 1 call); "an equal but different
  object is computed again" (2 calls); "the cache keeps no order alive" (1,000
  `TestOrder`s passed to `total` in a loop; `queryObjects` delta 0). 3 pass. Mutation
  probe: `Map` instead of `WeakMap` fails only test 3 (`1000 !== 0`).
- Independent 2, solutions/ex-measure.mts + test + ex-measure-demo.mts: exports
  `MeasureOptions`, `Measurement { median; min; max }` (ms), `measure(run,
  options): Measurement` (RangeError when `samples` is not a whole number above 0;
  warm-up, `globalThis.gc?.()`, timed samples, numeric sort, `at(index)` helper with
  `?? 0`) and `sinkValue()`. Tests: "runs warmup + samples times" (7 + 5 = 12);
  "min <= median <= max" (`Math.sqrt(2)`, warmup 10, samples 51; also `min >= 0`);
  "needs at least one sample". 3 pass. Demo: a nested order (customer with address,
  20 lines); `copies(copy)` builds a run that copies 100 times per sample (one copy
  is too short to time); options `{ warmup: 50, samples: 101 }`; prints
  `structuredClone at least 10x slower: true` (ten runs, with and without
  `--expose-gc`); `--times` prints the measurements, ratio and sink. Ratios in ten
  `--times` runs: 284-407 (a first version timing single copies gave 28-42, so the
  batch was kept and 10x is under one fifth of either).
- Challenge 1, solutions/ex-read-only-cache/ (read-only-view.mts, gc-helper.mts copied
  from examples/1.9/, main.mts, read-only-view.test.mts): module-level `const views =
  new WeakMap<object, object>()`; `get` returns `views.get(value)` when defined, else
  makes the proxy, stores it, returns it (comment: a WeakMap value may refer to its
  own key). main.mts prints `view.lines === view.lines: true`. Tests (run with
  `--expose-gc`): "repeated reads return the same nested proxy" (`view.lines` and
  `view.lines[0]`); "writes are still refused" (`Reflect.set(view.lines, "length",
  0)` throws `read-only view: cannot set length`); "the cache keeps no target alive"
  (`readAndDrop()` reads `view.lines.length` and returns `new WeakRef(order.lines)`;
  `await collect()`; `deref()` is `undefined`). 3 pass, five runs. Without
  `--expose-gc` test 3 fails (`run with node --expose-gc`). Mutation probe: `Map`
  instead of `WeakMap` fails only test 3.
- Challenge 2, solutions/ex-shape-deopt/ (lines.mts, main.mts copied, lines.test.mts):
  `Line` has a required `readonly discountMinor: number`; `buildLine` returns `{ sku,
  quantity, unitMinor, discountMinor }` from the row; `lineTotal` = `quantity *
  unitMinor - discountMinor`. main.mts prints `sum: 3000007`; the trace capture
  prints only `optimization to MAGLEV` and `reason: hot and stable` (five runs).
  Tests import the starter (`../../exercises/ex-shape-deopt/lines.mts`, exports only)
  as `before` and the fix as `after`: "totals are unchanged by the fix" (three rows:
  PEN 2 x 125 no discount, INK 3 x 499 - 100, PAD 1 x 350 - 350); "every line has the
  same keys in the same order" (`Object.keys` joined: one value,
  `sku,quantity,unitMinor,discountMinor`). 2 pass.

### Interview follow-up notes (1.9.10)

Each claim was tested on 2026-12-03 with Node.js 26.14.0 by running the saved file
named in the item, five times (stdout identical), with the command pasted in the
section that owns the file. No new examples were needed. The 1.9.13 writer answers
each follow-up in 2-3 sentences, re-runs the named files and quotes only their output
(booleans and counts; never timings, sizes or `--times` output).

1. Does `= null` free an object? No: it removes one path; the object is freed only
   when no path from a root remains, at a time the collector chooses. Backing:
   examples/1.9/null-not-free.mts (`node --expose-gc`): `collected after current =
   null: false`, then `collected after emptying history: true`.
2. Is a growing heap always a leak? No: growth that falls back after the data is
   dropped and a collection runs is normal; a leak keeps rising after collections.
   Backing: examples/1.9/heap-growth.mts (`node --expose-gc`): `grew by more than 10
   MiB: true`, `back within 2 MiB of the start: true`.
3. What does that test look like? Count instances with `queryObjects` before the
   work and after it, once nothing else holds the objects, and assert the count is
   back to the start. Backing: acme-orders/src/orders/total-cache.test.mts, test "leak
   regression: cached orders are collected once nothing else holds them" (run from
   acme-orders with `node --disable-warning=ExperimentalWarning --test
   --test-timeout=5000 src/orders/total-cache.test.mts`: `tests 3`, `pass 3`, `fail
   0`). Keep it in `npm test`; timings stay out (Section 1.9.6).
4. What if callers keep `unsubscribe`? The listener is removed, but the kept
   function refers to the handler, whose closure holds the data, so it survives; pass
   a `signal` instead, or drop the reference. Backing:
   examples/1.9/clinic-unsubscribe.mts (`collected after unsubscribe(): false`) and
   clinic-unsubscribe-fixed.mts (`collected after abort(): true`), both with
   `--expose-gc`.
5. Why not string keys? Keys must be able to be held weakly; a string can be
   re-created at any time, so its entry could never be known dead. Run time: `TypeError:
   Invalid value used as weak map key` (examples/1.9/weak-what-ifs.mts with
   `--expose-gc`, printed twice; the same file shows a non-registered symbol key
   works: `non-registered symbol key: 1250`). Compile time: TS2345 `Argument of type
   'string' is not assignable to parameter of type 'object'.` (examples/1.9/broken/
   weakmap-string-key.mts, captured with `npx tsc -p examples/1.9/broken | grep
   'weakmap-string-key.*TS2345' | fold -s -w 90`, three runs identical).
6. Why does `deref()` survive `gc()`? A target created or dereferenced in the
   current job stays alive until the job ends (AddToKeptObjects), so synchronous code
   never sees it vanish; after one task it can be collected. Backing:
   examples/1.9/weakref-same-job.mts (`--expose-gc`): `alive in the same job after
   gc(): true`, `alive in the next task after gc(): false`.
7. When does LRU fail completely? When the keys cycle through more keys than the
   capacity: each key is evicted just before it returns, so every lookup misses and
   the cache only adds work. Backing: examples/1.9/lru-what-ifs.mts (`cycle of 4 keys,
   capacity 3: { hits: 0, misses: 16, evictions: 13 }`) and the acme-orders bench
   (`npm run bench`: `cyclic stats: {"hits":0,"misses":2000,"evictions":1997}`).
8. Do TypeScript types help V8? No: types are erased before the code runs (Section
   1.1.1), so an `interface` creates no hidden class; how objects are built does. A
   function typed with one `Order` interface still received two shapes. Backing:
   examples/1.9/order-shapes.mts (`--trace-opt --trace-deopt`, the 1.9.5 grep):
   `JSFunction sumImported`, `reason: wrong map`; `sumMade` (one object literal) has
   no bailout line.
9. What does `delete` do? It changes the object's hidden class (many `delete`s can
   switch it to dictionary mode, Section 1.9.5), so optimized code that relied on the
   old class is discarded. Backing: examples/1.9/shape-what-ifs.mts (the 1.9.5
   grep): `totalOf` and `reason: dependent prototype chain changed` (V8's reason text,
   quoted as printed); `rowTotal` has no line. A scratch copy without the `delete` line
   printed nothing (three runs; deleted, not citable: cite Section 1.9.5's prose
   "without the `delete`, no line" instead).
10. Why not one `Date.now()` difference? `Date.now()` has whole milliseconds and
   follows system clock changes (MDN; Section 1.9.6), and one cold call measures
   warm-up, not the steady state. Backing: examples/1.9/cold-vs-warm.mts (`first call
   more than 5x the warm median: true`).

### Quiz answer notes (1.9.11)

Recorded 2026-12-03 for the 1.9.13 writer. Every command run from the repository root
with Node.js 26.14.0, five times each, stdout identical (md5). `npm run
typecheck:examples` passes with examples/1.9/quiz/. Every answer cites a saved file
whose real run shows it; no probes. Re-run all before quoting. Prose answers 3, 5, 6,
8 and 9 were backed by re-running the section commands named below (five runs each,
identical, matching the pasted outputs in Sections 1.9.2, 1.9.4, 1.9.5 and 1.9.6).
No answer may show the code of a solution (Exercise "Guided: peek and resize" and
"Independent: weak totals" touch questions 4 and 7: explain from the quiz files only).

1. Code: examples/1.9/quiz/q1-reachability.mts (imports ../gc-helper.mts). Output:
   ```text
   $ node --expose-gc examples/1.9/quiz/q1-reachability.mts
   working on dropped
   dropped collected: true
   captured collected: false
   cycle-1 collected: true
   cycle-2 collected: true
   label for captured
   ```
   `dropped`: the module binding was its only path and was set to `null`. `captured`:
   the closure `label` is held by a module binding and its environment holds `order`
   (Sections 1.1.5, 1.9.2). The cycle: each half refers to the other, but no root
   reaches either once `splitShipment` returns; mark-and-sweep frees it (reference
   counting would not). The `probes` Map holds only WeakRefs, which keep nothing
   alive. `collect()` waits one macrotask before `gc()` (Section 1.9.4, kept objects).
   Same results as reachability.mts and cycle-collected.mts.
2. No `size` or iteration: an entry disappears when its key is collected, at a time the
   collector chooses, so a size or a list would change with GC timing and expose it
   (MDN; Section 1.9.4, which states it for WeakMap and WeakSet). Backing: examples/1.9/quiz/q2-weak-api.mts:
   ```text
   $ node examples/1.9/quiz/q2-weak-api.mts
   Map: size true iterable true
   WeakMap: size false iterable false
   WeakMap clear(): false
   ```
3. A callback may run late or never (specification and MDN; Section 1.9.4): the
   process can exit first, or the object may never be collected, so the handle would
   leak; close it explicitly with `using`/`await using` or `finally` (Section 1.7.7).
   The registry is for logging a missed close. Backing: examples/1.9/finalization.mts
   (`node examples/1.9/finalization.mts`: `first unregister: true`, `second
   unregister: false`); the callback's line is never part of the output.
4. Code: examples/1.9/quiz/q4-lru.mts (imports ../lru.mts). Output:
   ```text
   $ node examples/1.9/quiz/q4-lru.mts
   [ 'MUG', 'PEN' ] false
   { hits: 2, misses: 1, evictions: 2 }
   ```
   Order oldest first: MUG, PEN; `get("MUG")` hit makes MUG newest (PEN, MUG);
   `set("CAP")` evicts PEN (eviction 1; MUG, CAP); `get("PEN")` misses; `get("MUG")`
   hits (CAP, MUG); `set("PEN", 350)` evicts CAP (eviction 2; MUG, PEN), so `has("CAP")`
   is `false`. `set` counts neither hits nor misses; `has` counts nothing.
5. Most objects die young. V8 allocates into a young generation collected often by the
   Scavenger (copies the few survivors); objects that survive two collections move to
   the old generation, collected rarely by Mark-Compact (V8's 2019 Orinoco post;
   Section 1.9.2). Backing: examples/1.9/generations.mts with the Section 1.9.2
   command (`node --trace-gc ... | grep -oE "Scavenge|Mark-Compact|kept.*" | sort -u`):
   `Mark-Compact`, `Scavenge`, `kept 2000 samples; checksum 19999900000`.
6. Property order is part of the hidden class: `{ a, b }` and `{ b, a }` get different
   maps, so a function's inline cache sees two shapes, and optimized code that
   assumed one deoptimizes (Section 1.9.5). Backing: examples/1.9/deopt-shape.mts
   (the 1.9.5 trace grep: `optimization to MAGLEV`, `reason: hot and stable`,
   `reason: wrong map`) and deopt-shape-fixed.mts (no `reason: wrong map`).
   Do not show the "Challenge: one shape" solution.
7. Code: examples/1.9/quiz/q7-weak-key.mts. Output:
   ```text
   $ node examples/1.9/quiz/q7-weak-key.mts
   hits: 2 misses: 2
   ```
   First call misses and stores; second (same object) hits; the fresh literal with
   equal fields is a different object, so it misses (object keys match by identity,
   not by contents); the array holds a reference
   to `original`, so the loop's read hits. Same mistake as fresh-key.mts (Section
   1.9.4).
8. The first call runs in Ignition (bytecode, collecting feedback); only after it is
   hot does V8 compile it with Sparkplug, Maglev or TurboFan; warm-up exists to
   measure that steady state (Sections 1.9.5, 1.9.6). Backing:
   examples/1.9/cold-vs-warm.mts (`first call more than 5x the warm median: true`).
9. `performance.now()` gives milliseconds with fractions, from the process start
   (Node.js perf_hooks docs), while `Date.now()` has whole milliseconds and follows
   system clock changes (MDN; both as stated in Section 1.9.6). One sample includes noise (a GC pause, another process); the
   median of many warm samples ignores outliers. Backing: examples/1.9/measure.mts
   (median after warm-up) and cold-vs-warm.mts; never quote timings.
