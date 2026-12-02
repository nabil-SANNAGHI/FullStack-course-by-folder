# Review — Chapter 1.3 Objects, Prototypes, Classes & Proxies

Reviewed 2026-12-02 (Node.js 26.14.0, TypeScript 6.0.3, @types/node 26.6.6, tsx 4.23.15)
against course/brief.md, course/style-guide.md, course/plans/chapter-1.3.md and
course/plans/part-01.md (term ownership section 3, allowed-before-taught section 4, lab
arc section 6), applying .claude/skills/review-section/SKILL.md to all 14 sections.
Review only: no book, example or acme-orders file was changed; nothing committed.

Verdict: ready after fixes. No finding changes a run, an output or a test count.

## Chapter-level checks

- Anatomy: all ten items present and in order (1.3.1 = items 1-2 with the chapter
  heading and `::: version` box, 1.3.2-1.3.7 core, 1.3.8 lab, 1.3.9 clinic, 1.3.10
  exercises, 1.3.11 interview, 1.3.12 quiz, 1.3.13 summary/cheat sheet/further reading,
  1.3.14 Answer Key). Pass.
- Core sections 1.3.2-1.3.7: each has motivation, intuition, definitions, a smallest and
  a realistic example with real output, and `### What if we change it?`,
  `### Common mistakes`, `### Trade-offs`, `### Performance, security and testing` as
  their own subsections. Every step 7 has broken code, real output, symptom, diagnosis
  and fix. 1.3.4 says "Security adds nothing beyond Section 1.3.3" in one sentence.
  Step 5 walkthroughs are short (one or two sentences after each output) but present.
  Pass.
- Interview: 10 questions in `::: interview` callouts; questions 8-10 words, model
  answers 72-79 words (plan notes accept 72-79), one follow-up each (4-6 words); 10
  follow-up answers of 2-3 sentences in 1.3.14. Pass, apart from findings 1, 7 and 9.
- Quiz: 9 questions, no answers in 1.3.12; all 9 answered in 1.3.14, the three code
  questions (q1, q4, q7) with real output matching the plan's quiz answer notes. Pass.
- Exercises: 6 (2 per tier). Every one has a full solution file in
  examples/1.3/solutions/ (plus demo files for the two challenges) and key-line excerpts
  with real output or filtered test output in 1.3.14, as the plan allows. The four
  fix/extend exercises name existing starters in examples/1.3/exercises/; each
  type-checks and prints the buggy behavior the plan records (`default fee for every
  tenant: 0`; `available: 15 of 10`; `late read: A-1001 1`; `instanceof Cart: false` /
  `TypeError: copy.add is not a function`). The two "write" exercises need no starter.
  Pass.
- Prose words (`node scripts/word-count.mjs --sections`): 6,425, within 5,500-7,000 and
  the plan's 5,940-7,000. Every section at or under its ceiling: 1.3.1 437/450, 1.3.2
  469/480, 1.3.3 506/520, 1.3.4 570/600, 1.3.5 440/450, 1.3.6 465/480, 1.3.7 508/520,
  1.3.8 483/500, 1.3.9 334/350, 1.3.10 220/240, 1.3.11 940/1,000, 1.3.12 127/140,
  1.3.13 189/200, 1.3.14 737 (floor 700, ceiling 770). Pass; every fix below fits its
  section's headroom.
- Lists/tables (item lines over non-code lines): 1.3.1 18% (objectives), 1.3.2 9%,
  1.3.5 12%, 1.3.6 13% (the three allowed comparison tables), 1.3.13 57% (further
  reading, see finding 10), all others 0%. Tables are used only for comparisons. Pass
  for teaching sections.
- Lab: matches plan section 3 and part-01.md row 1.3. Exactly five files added since
  the plan commit (src/orders/order.mts, order.test.mts, run-plugin.test.mts,
  src/lib/read-only-view.mts, read-only-view.test.mts); nothing under web/, no
  package.json, tsconfig or README change; no module-level mutable state in order.mts.
  The `preventExtensions` trap, the separate run-plugin test file and the Step 2 excerpt
  that omits the `readOnlyHandler` import (verbatim otherwise; the import is added in
  Step 5) are logged in course/decisions.md (2026-12-02, Section 1.3.8 lab). The
  "does not solve" paragraph names Chapters 1.4, 1.7, 1.10 and process isolation.
  Re-run: `npm test` 136 pass / 0 fail (125 + 11), `npm run typecheck` exit 0. Pass.
- Term ownership (part-01.md section 3): `any` (1.10), `Record`/generics (1.11),
  `typeof null` (1.4), symbol (1.4), `Map` (1.5), call stack (1.6), `finally` and error
  classes (1.7, 1.3.14:182 glosses `finally` with Chapter 1.7), `WeakMap` and object
  shapes (1.9, named only), discriminated union (1.10, glossed), validation at the
  boundary and `noUncheckedIndexedAccess` behavior (1.12), type stripping (1.12, "Node.js
  runs TypeScript by removing types"), Immer (Section 2.9.6, one sentence), class
  components (Section 2.7.3), process isolation (Chapter 4.9) all carry an inline
  explanation and a reference. No percentages, rounding, "minor units", promises,
  `async`, iterators, generators, `Symbol(...)`, `Object.is`, Temporal, BigInt, `Intl`
  or `class X extends Error`. Exception: "structural sharing" (finding 5).
- Allowed-before-taught TypeScript: grep of examples/1.3 and the five lab files finds no
  `as` (other than in comments), `!`, `satisfies`, `keyof`, declared generics, utility
  types, `implements`, `abstract`, `override`, enums or `@ts-` comments; parameter
  properties only in broken/param-properties.mts. Type arguments `Record<string, ...>`,
  `ProxyHandler<object>`, `new Proxy<T>` and `Proxy.revocable<T>` are glossed with
  Chapter 1.11 (but see finding 3 for the first `Record`). Pass.
- Inline explanations (plan table): property, own property, method, `get`/`set`,
  `[Getter]`/`[Getter/Setter]`, `Object.getOwnPropertyDescriptor`, `Object.keys`,
  `JSON.stringify`, `Object.getPrototypeOf`/`setPrototypeOf`, `__proto__`,
  `Object.hasOwn`, `in`, `for...in`, `instanceof`, `Object.create(null)`, `any`,
  `typeof null`, field, override, polymorphism, static block,
  `Object.getOwnPropertyNames`, `#x`, brand check, TS modifiers, bracket access,
  parameter property, `Object.freeze`/`isFrozen`/`seal`/`preventExtensions`,
  `structuredClone`, `JSON.parse`, `Map`, recursion, `Object.values`, `Object.assign`,
  `continue`, `delete`, handler, trap, symbol keys, `String(key)`, Reflect, receiver,
  `Proxy.revocable`, snapshot, invariant, encapsulation, fixture, idempotent,
  `assert.fail`, `Object.isExtensible`, `types.isProxy`, call stack, static factory,
  `finally` are glossed at or before first use. Exceptions: findings 3, 4, 6 and 9.
- Facts re-checked 2026-12-02: all ten further-reading URLs return 200; MDN "Proxy" has
  the "No private field forwarding" section (anchor `no_private_field_forwarding`,
  cited at 1.3.7:229-230 and 1.3.11:104-105); tc39.es multipage has
  `sec-proxy-object-internal-methods-and-internal-slots`; the TypeScript handbook
  Classes page has "Caveats". Probes (scratch file, not kept): an object-literal method
  can call `super.hi()` (printed `child+base`, finding 1); redefining an existing
  property with `Object.defineProperty(p, "x", { value: 2 })` kept `writable`,
  `enumerable`, `configurable` `true` (finding 2); assigning to an inherited
  non-writable property threw `TypeError: Cannot assign to read only property 'ro' of
  object '#<Object>'` and created no own property (finding 9).
- check-book: 186 files, no problems. check-refs: 0 broken (143 forward).
  typecheck:examples: ok (both configs).

## Outputs re-run

Every `$ ` command in the chapter (55) was re-run by script from the repository root
(lab commands from acme-orders/), with test durations and `duration_ms` normalized and
stderr included only where the command redirects it: all 55 match, including the six
`tsc | grep | fold` outputs, the two `2>&1 | grep SyntaxError` runs, the `| fold` runs
and the two multi-line `node --input-type=module -e` runs. All 47 `// file:` and
`// excerpt:` blocks are byte-identical to (or verbatim inside) their files; the one
exception is the logged Step 2 excerpt of order.mts, verbatim once the import line
Step 5 adds is removed.

## Findings

Meaning-preserving fixes:

1. Accuracy, 1.3.11:24. "only classes have `#private` fields, field declarations and
   `super`" is wrong: object-literal methods can use `super.method()` (probe above).
   Change to "and `super(...)` calls" (+1 word; 1.3.11 940/1,000).
2. Accuracy, `Object.defineProperty` defaults. "Attributes left out default to `false`"
   holds when the call creates the property; when it changes an existing one, omitted
   attributes keep their values (probe above). The examples only create properties, so
   no output changes. Fix: 1.3.2:26-27 add "; on a new property, attributes left out
   are `false`", or retitle the table column (1.3.2:29) "`Object.defineProperty` on a
   new property"; 1.3.13:6 "`Object.defineProperty` to `false` when it creates one"
   (+4 words, 189/200); optionally 1.3.11:45 "defaults them to `false` for a new
   property" (+3) and the glossary row `Object.defineProperty`.
3. Term before definition, 1.3.3:72. `Record<string, string>` first appears in
   prototype-chain.mts with no gloss; the gloss is at 1.3.3:245-246 (pollution.mts).
   Add a comment line above 72 (`// Record<string, string>: an object with any string
   keys and string values (generics: Chapter 1.11)`), update
   examples/1.3/prototype-chain.mts, and shorten the 245-246 comment to "as in
   prototype-chain.mts, values not checked yet" (code words only; output unchanged).
4. Unglossed API, 1.3.9:198. `level.constructor.name` is used without the plan's gloss
   ("the class the object was made by"). Add a comment line above 198 in the book and
   examples/1.3/clinic-inspect.mts: `// constructor.name: the name of the class that
   made this level` (output unchanged).
5. Term ownership, 1.3.6:225. "prefer structural sharing (Section 2.3.4)" uses a Part 02
   term without explanation (1.3.14:302 explains it later). Change to "prefer structural
   sharing, copying only the changed path and reusing the rest (Section 2.3.4), to deep
   copies" (+9 words; 1.3.6 465 -> 474/480).
6. Undefined jargon, 1.3.2:199 (and examples/1.3/missing-field.mts). "through a wider
   type": "wider" is type-widening vocabulary (Chapter 1.10) not defined here. Change the
   comment to "// Second mistake: writing to a getter-only property through a parameter
   type without readonly." (code words only; output unchanged).
7. Accuracy, 1.3.14:309-310. Interview note 8 lists "A `set` trap returning `false` also
   throws" as a proxy invariant; it is the strict-mode assignment rule (1.3.7:169), not
   an invariant. Change to "Separately, a `set` trap returning `false` makes a strict
   assignment throw (proxy-what-ifs.mts)." (+3 words; 1.3.14 737 -> 740/770).
8. Format, 1.3.13:132. The pasted `fold` output keeps a trailing space ("whose class ");
   the plan's toolchain rules say trailing spaces are removed (check-book does not
   catch it). Delete the space.
9. Minor glosses and wording (nits; the author may decline for word budget):
   1.3.11:12-13 "unless the inherited property is a setter" -> "is a setter or
   read-only" (+2; probe above); `endsWith` (1.3.7:82, comment: "true when the string
   ends with this text"); `split("\n")[0]` (1.3.6:157, already explained by the comment's
   "first line"; optional); "serialized output" (1.3.2:244 -> "the JSON output");
   "derived constructor" (1.3.4:27 -> "a subclass's constructor", and "subclass" is then
   defined by context); "a safe dictionary" (1.3.3:22 -> "a safe dictionary, a plain
   key-value lookup with no inherited keys", +8; 506/520); the `// the invariant:`
   comment at 1.3.5:102 precedes the gloss at 1.3.5:130 (move "(a rule that must always
   hold)" into the comment); 1.3.13:44 comment "(1.10)" -> "(Chapter 1.10)". Re-wrap the
   over-long prose lines 1.3.1:25 (161 characters), 1.3.1:28 (94), 1.3.2:231 (158) and
   1.3.6:224 (108); they render the same.

Resolved:

10. List share of 1.3.13: 57% of its non-code lines are bullets (21 of 37), because the
    eight further-reading links wrap across two or three lines each. The 25% rule
    (style guide section 4) is stated for teaching sections, and further reading is a
    list by nature (1.2.13 was 22% with shorter URLs). Options: (a) accept, and log in
    course/decisions.md that summary/further-reading sections are exempt from the 25%
    rule; (b) cut to one link per bullet and shorter link text, which still leaves the
    section well over 25%. Recommendation: (a).
    Resolution (2026-12-02, orchestrator, author-delegated): (a). Further-reading link
    lists in summary sections are exempt; logged in course/decisions.md and noted in
    course/style-guide.md section 4. scripts/check-book.mjs does not measure the ratio.

## Fixes applied (2026-12-02)

Findings 1-9 applied as described. Finding 2: table column retitled
"`Object.defineProperty` on a new property" (1.3.2), 1.3.13 and 1.3.11 q4 qualified,
glossary row updated; q4 trimmed elsewhere to stay at 79 words. Finding 9: all nits
applied except the optional `split("\n")[0]` gloss (the comment already says "first
line"). Changed examples re-run: every output unchanged. Words: chapter 6,453; 1.3.2
474/480, 1.3.3 514/520, 1.3.5 434/450, 1.3.6 474/480, 1.3.11 944/1,000, 1.3.13
193/200, 1.3.14 741/770.
