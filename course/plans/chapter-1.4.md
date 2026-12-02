# Chapter 1.4 Plan — Types, Coercion, Numbers, Strings & Dates

Status: approved (automatic, 2026-12-02)

Written 2026-12-02. Binding for sections 1.4.1-1.4.14. Follows course/plans/part-01.md
(approved, binding: term ownership section 3, allowed-before-taught section 4, example
conventions section 5, lab arc section 6 row 1.4, word budget section 7, versions
section 8) and course/decisions.md (default anatomy mapping, 2026-11-17; "Reproducible
error output", 2026-11-18; "Examples must not import acme-orders code" and "Planning
rules from the Chapter 2.2 review", 2026-11-19; "Section budgets are ceilings from
Chapter 2.4", 2026-11-19; Part 01 plan approved, 2026-12-01; Chapter 1.1, 1.2 and 1.3
review decisions; "Section 1.2.11 word budget", 2026-12-01; "Section 1.3.14 answer
key" and "Chapter 1.3 review: further-reading lists", 2026-12-02). Shape follows
course/plans/chapter-1.3.md. No deviation from the Part plan (three clarifications on
the lab, section 3).

## 1. Sections

Files live in book/01-javascript-typescript/. Examples live in examples/1.4/, are `.mts`
files run from the repository root with `node examples/1.4/<file>.mts` (Node.js type
stripping; no tsx), and are type-checked by examples/tsconfig.json through
`npm run typecheck:examples` (its include pattern already covers examples/1.4/; its
`lib` already has `esnext.temporal`, section 5). Example tests are
`examples/1.4/*.test.mts` and run with `node --test <file>`. Files under examples/
never import from acme-orders/ and never import from another chapter's folder (copy a
helper instead). A test file never imports a module that prints demo output: demo
runs live in a separate `*-demo.mts` file (decision 2026-12-02, 1.3.14), so
`node --test` output shows only test lines.

### Toolchain rules (binding)

- Compile errors are produced from examples/1.4/broken/ (excluded from
  typecheck:examples by `*/broken/**`). Its tsconfig.json is a copy of
  examples/1.3/broken/tsconfig.json with the comment naming Chapter 1.4; captured as
  `npx tsc -p examples/1.4/broken | grep '<file-stem>' | fold -s -w 90`, trailing
  spaces removed. At the first such command in the chapter (1.4.3), one sentence says
  what broken/ is, that `grep` keeps one file's errors and that `fold` only wraps
  lines, citing Section 1.1.3.
- Runtime errors are real. Prefer catching and printing `String(error)` (stable).
  Uncaught traces (absolute `file:///` paths, `node:internal` frames) are not shown.
- node:test output: durations vary (say so); failure output trimmed to the assertion
  message and the `+ actual - expected` lines (say so).
- Output pasted only if identical across two runs (apart from durations).
- Time zones: the session's machine runs in UTC with `TZ` unset
  (`Intl.DateTimeFormat().resolvedOptions().timeZone` printed `UTC`). No example may
  depend on the machine's zone. Temporal code always names its zone. Every `Date`
  example whose output depends on the local zone runs with the zone in the command:
  `$ TZ=America/New_York node examples/1.4/<file>.mts` (the prefix sets the zone for
  that one run; one clause at first use in 1.4.7; Part 02 used `NODE_ENV=` the same
  way). No `Temporal.Now` or `Date.now()` output is pasted (it changes every run);
  examples use fixed instants.
- Characters in output: output may contain Latin letters with accents and the `$`,
  `€`, `¥` signs (Part 02 printed them). Emoji, lone surrogates, zero-width joiners,
  combining marks and no-break spaces are never printed raw (they render as boxes or
  vanish in the PDF and cannot be told apart on screen): examples print them through a
  small helper `codePoints(text)` that shows each code point as `U+XXXX` (defined in
  1.4.6 and copied where needed) or through `JSON.stringify` when that escapes them
  (it escapes lone surrogates only). In source, every such character is an escape
  sequence (`"\u{1F44D}"`, `" "`; style guide section 8).
- Printing Temporal values: `console.log(instant)` prints `Temporal.Instant {}` on
  Node.js 26.14.0 (probe), so examples print `value.toString()` or a template string.
  The text says so once (1.4.7).
- TypeScript subset: part-01.md section 4. In this chapter: annotations, primitive type
  names (`bigint`, `symbol` added), `T[]`/`readonly T[]`, `interface`/`type` shapes
  with `readonly` and `?`, string-literal unions (the `Symbol.toPrimitive` hint
  `"number" | "string" | "default"`), `T | undefined`, `as const`, `import type`,
  function type annotations, `unknown` checked with `typeof`/`Number.isNaN`/`===`,
  classes and `#x` (Chapter 1.3), type arguments to built-in generics
  (`Map<string, Intl.NumberFormat>`, `ReadonlyArray`), and the Temporal and Intl types
  from the lib (`Temporal.Instant`, `Temporal.PlainDate`, `Intl.NumberFormat`). Not
  used: declared generics, `as` (other than `as const`), `!`, `satisfies`, `keyof`,
  `typeof` in type positions, template literal types (named once in 1.4.5's what-if as
  "a string pattern type, Chapter 1.11"), utility types, overloads, enums, namespaces,
  `declare`, `@ts-` comments. Literal-type comparisons that tsc rejects (`NaN === NaN`
  gives TS2845; two different string literals with `===` give TS2367) are avoided by
  annotating the bindings (`const a: number = Number.NaN`, `const nfc: string = ...`),
  or shown on purpose in broken/ (1.4.3).
- Showing coercion that TypeScript forbids: most implicit conversions do not compile
  (`"5" * 2` TS2362, `[] + {}` TS2365, `qty == 2` with `qty: string` TS2367, probes
  section 6). Run-time demonstrations pass values through parameters typed `unknown`
  inside a helper (`const loose = (a: unknown, b: unknown): boolean => a == b;`) or use
  explicit conversions (`Number(x)`, `String(x)`, `` `${x}` ``); the compile errors
  themselves are shown once from broken/coercion-ops.mts (1.4.3). The text names the
  gap TypeScript leaves: `string + number` compiles (it is concatenation), and values
  from outside (query strings, form fields, JSON) are strings or `any`.
- JavaScript outside this chapter's terms: `Map` only as the formatter cache (gloss "a
  key-value collection; Chapter 1.5"); `Set` once in 1.4.3 (`new Set([NaN, NaN]).size`,
  same gloss with "a collection of unique values"); `for...of` over arrays and over
  `Intl.Segmenter` results (gloss: "`segment` returns something `for...of` can loop
  over, an iterable, Chapter 1.5"); spread `[...text]` over a string (gloss: "splits a
  string by code points; Chapter 1.5 explains why spread works on strings"). Not used:
  generator functions, iterator helpers, `sort`/`toSorted` (the default-sort-as-strings
  surprise is named in one sentence in 1.4.3 with Chapter 1.5, not run), `Object.groupBy`,
  promises, `async`/`await`, `try`/`finally` (only `try`/`catch`), `WeakMap`,
  `class X extends Error`, `JSON.parse` revivers with a context argument (Node.js 26
  supports `context.source` at run time, but TypeScript 6.0.3's lib rejects the
  three-parameter reviver: TS2345 plus TS7006, probe).
- Errors: `throw new RangeError(...)` (bad numbers, amounts, currencies, dates) and
  `throw new TypeError(...)` (refused coercion in 1.4.3), one line at first use ("stops
  the function; error classes and codes are Chapter 1.7", as in Chapters 1.2 and 1.3).
  Errors thrown by the engine or Temporal are printed with `String(error)`.
- Money: from 1.4.5 on, amounts are integer minor units with a named rounding policy.
  Before 1.4.5 (1.4.2-1.4.4) money appears only as integer cents, glossed "integer
  cents (minor units, Section 1.4.5)". The decision of 2026-12-01 ("Inputs chosen to
  divide evenly") ends here: 1.4.5 and later round explicitly.

Mapping: the default from course/decisions.md (2026-11-17): 1.4.1 combines anatomy
items 1 and 2; six core sections; then one section each for anatomy items 4-10 (14
sections, as in Chapters 1.1-1.3). The Part plan's five topics map to six core
sections because types-and-coercion is two topics' worth of owned terms (the seven
primitives, `typeof` and `symbol` in 1.4.2; coercion and the four equality algorithms
in 1.4.3); numbers and money get one section each (IEEE 754 and BigInt in 1.4.4; minor
units, rounding, allocation and `Intl.NumberFormat` in 1.4.5); strings and dates get one
each, as the Part plan requires. Placement: primitives first (coercion converts
between them), coercion and equality next (every later section compares or converts),
numbers before money (money's rules exist because of doubles), strings before dates
(dates format into strings and `Intl` is introduced with numbers first, so
`Intl.DateTimeFormat` builds on `Intl.NumberFormat`), dates last (they use all of the
above: numbers for epoch values, strings for ISO text, equality for comparisons).

| No. | Title | File | Anatomy item | Words (ceiling) |
| --- | --- | --- | --- | --- |
| 1.4.1 | Why this matters, objectives and prerequisites | 1.4.01-why-this-matters.md | 1, 2 | 420 |
| 1.4.2 | Primitive types, typeof and symbols | 1.4.02-primitives-typeof-symbols.md | 3 (core) | 460 |
| 1.4.3 | Type coercion and equality | 1.4.03-coercion-equality.md | 3 (core) | 560 |
| 1.4.4 | Numbers: IEEE 754 doubles, safe integers and BigInt | 1.4.04-numbers-bigint.md | 3 (core) | 480 |
| 1.4.5 | Money: minor units, rounding policies and Intl.NumberFormat | 1.4.05-money-rounding.md | 3 (core) | 540 |
| 1.4.6 | Strings: code units, code points and graphemes | 1.4.06-strings-unicode.md | 3 (core) | 470 |
| 1.4.7 | Dates and time: Temporal, time zones and Intl.DateTimeFormat | 1.4.07-dates-temporal.md | 3 (core) | 560 |
| 1.4.8 | Guided lab: a shared money module and business dates | 1.4.08-lab-money-dates.md | 4 | 540 |
| 1.4.9 | Common mistakes and debugging clinic | 1.4.09-debugging-clinic.md | 5 | 340 |
| 1.4.10 | Exercises | 1.4.10-exercises.md | 6 | 240 |
| 1.4.11 | Interview questions | 1.4.11-interview.md | 7 | 1,000 |
| 1.4.12 | Self-check quiz | 1.4.12-quiz.md | 8 | 140 |
| 1.4.13 | Summary, cheat sheet and further reading | 1.4.13-summary.md | 9 | 200 |
| 1.4.14 | Answer Key | 1.4.14-answer-key.md | 10 | 700 |
| | Total | | | 6,650 |

Budgets are ceilings (course/decisions.md 2026-11-19): aim for 90-100% of each and do
not use a +10% allowance. Leave slack for review fixes: each writer lands 10-20 words
under the ceiling (every Chapter 1.3 review fix needed headroom; 1.3 sections ended
6-60 words under). Headings count as prose words in scripts/word-count.mjs, including
the `### What if we change it?`, `### Common mistakes`, `### Trade-offs` and
`### Performance, security and testing` headings (11 words per core section); budget
for them. The Answer Key is a floor of 700 and a ceiling of 770. 1.4.10 is 240 (four
starter files, as in 1.3); 1.4.12 is 140 (1.3's quiz used 127).

Rules learned from the Part 02 reviews and the Chapter 1.1, 1.2 and 1.3 reviews,
binding here:

- Every core section (1.4.2-1.4.7) gives steps 6, 7, 8 and 9 of the style guide their
  own `###` subsections (`### What if we change it?` included; review 1.2 item 6).
  Step 7 has broken code with real output, symptom, diagnosis and fix. A step that does
  not apply is stated in one sentence. Write them fully the first time.
- At most 25% of a section's lines are bullets or tables (further-reading lists exempt,
  decision 2026-12-02). Defined terms are bold at their definition. One table allowed
  in 1.4.2 (the seven primitives: `typeof` result, example literal, one note), one in
  1.4.3 (`==`, `===`, `Object.is`, SameValueZero against `NaN`, `-0`/`0`, `null`/
  `undefined`, `"1"`/`1`, and where each is used), one in 1.4.5 (rounding modes:
  half-up away from zero, half-even, floor, ceil, trunc on 2.5, 3.5, -2.5; with
  `Math.round`'s half toward +infinity as the odd one out) and one in 1.4.7 (`Date` vs
  `Temporal.Instant` vs `Temporal.ZonedDateTime` vs `Temporal.PlainDate`: what it
  stores, time zone, typical use).
- Every syntax form, built-in API and jargon word gets an inline explanation (a clause
  or a code comment) at its first use in the chapter, unless an earlier section already
  explained it (then cross-reference the section). The list, with where each first
  appears, is in "Inline explanations" below; the writer of each section checks it
  before writing and glosses anything new it introduces that is not in the list
  (plain words included: "locale", "ICU", "CLDR", "IANA", "ISO 8601", "ISO 4217",
  "epoch", "UTC", "DST", "basis point", "surrogate", "byte", "UTF-8", "query string").
- Terms owned by later chapters are not used without an inline explanation and a
  forward reference: iterable, iterator, `Symbol.iterator`, spread's iteration and
  `sort` (1.5: well-known symbols are listed in 1.4.2 with `Symbol.iterator` named
  only, "Chapter 1.5"); `Map`/`Set` beyond one line (1.5); promises, timers beyond
  Section 1.2.7 and the event loop (1.6); `finally`, error classes, `cause` (1.7);
  modules beyond one line (1.8); garbage collection, object shapes (1.9); `any`,
  structural typing, literal types and widening, narrowing, `never` (1.10: 1.4.2 may
  say "TypeScript narrows the type inside the `if`; Chapter 1.10" in one clause);
  generics, template literal types (1.11); type guards, runtime validation of input
  (1.12: 1.4.3 says form and JSON input should be validated at the boundary,
  "Chapter 1.12"); schema coercion `z.coerce.number()` (Section 2.8.6, one clause in
  1.4.3's testing paragraph). The glossary's existing "coercion" row (2.8.6) is the
  schema sense; 1.4.3 adds "type coercion" as a separate row (part-01.md section 3,
  contested ownership) and does not edit the 2.8.6 row (the Part 01 review renames it).
- Exercises that ask the reader to fix or extend existing code name a starter file
  under examples/1.4/exercises/ (review 1.1, item 10); see 1.4.10.
- Behavior claims are backed by runs whose output shows them, or by the ECMAScript
  specification (tc39.es/ecma262), the Temporal specification
  (tc39.es/proposal-temporal) or MDN in the writer's own words when they cannot be
  shown (say so). Intl output depends on the ICU and CLDR data built into Node.js; the
  version box names them (section 5) and the text says "Node.js 26.14.0 prints".
- Part 02 consistency: Sections 2.3.3, 2.9.1 and 2.10.1/2.10.3 cite "`Object.is`
  (Chapter 1.4)" as React's comparison: 1.4.3 defines `Object.is` so those sentences
  stay true (like `===` except `NaN` equals `NaN` and `0` differs from `-0`) and names
  React's use in one clause with Section 2.3.3. Section 1.1.7's glossary row says
  `assert.equal` in strict mode compares with `Object.is`; 1.4.3 shows it once
  (`assert.equal(-0, 0)` fails, probe). Section 2.1.7 explained `Intl.NumberFormat` and
  the decimal-string trick and Section 2.3.6 added `roundHalfEven` and `taxOf` to
  web/src/domain/money.ts; 1.4.5 teaches the concepts fully (readers read Part 01
  first) and its definitions must fit that code: minor units, half-even "an exact tie
  goes to the even neighbour", basis points "1/100 of a percent". Section 2.5.7 sorted
  ISO date strings with `localeCompare` "because the book has not taught Temporal
  yet"; 1.4.7 may mention that ISO `YYYY-MM-DD` strings sort correctly as text in one
  clause. Sections 1.1.2 and 1.1.6 promised "Chapter 1.4 covers each" primitive and
  "minor units ... (Chapter 1.4)"; Section 1.3.3 promised "`typeof null` is also
  `"object"`, a historical quirk (Chapter 1.4)"; Section 1.3.7 promised "a symbol ...
  can also be a property key (Chapter 1.4)"; Section 1.2.8 and 1.3.8 promised "Chapter
  1.4 adds a `Money` type and changes pricing.mts" and "amounts become `Money`". 1.4.2,
  1.4.5 and the lab pick these up with back-references.

### Inline explanations (first use in the chapter)

| Item | First use | Explanation (gist) |
| --- | --- | --- |
| type (JavaScript sense, a value's kind at run time) vs static type (TypeScript, Chapter 1.10) | 1.4.2 | one sentence: this chapter's "type" is what `typeof` reports while the program runs |
| `typeof x` | 1.4.2 | owned; an operator returning a string naming the value's kind |
| `undefined` vs `null` | 1.4.2 | "no value yet / missing" vs "deliberately empty"; `void 0` not used |
| `Symbol("orderId")`, description, `Symbol.for` | 1.4.2 | owned (symbol); `description` is the label; `Symbol.for` returns one shared symbol per key (a registry) |
| well-known symbols, `Symbol.toPrimitive`, `Symbol.iterator` | 1.4.2 | built-in symbols the language looks up to customize behavior; `Symbol.toPrimitive` in 1.4.3, `Symbol.iterator` in Chapter 1.5 |
| `Object.getOwnPropertySymbols` | 1.4.2 | lists an object's symbol keys, which `Object.keys` and `JSON.stringify` skip |
| `Object.prototype.toString.call(x)` (only if used) | 1.4.2 | prints `[object Null]`-style tags; writer may drop it |
| wrapper objects (`new String("a")`) | 1.4.2 | one sentence: `"abc".length` works because the engine wraps the primitive for the lookup; never create wrappers yourself (`typeof new String("a")` is `"object"`) |
| type coercion (implicit) vs explicit conversion (`Number(x)`, `String(x)`, `Boolean(x)`) | 1.4.3 | owned |
| ToPrimitive, ToNumber, ToString, ToBoolean | 1.4.3 | spec names of the conversions (abstract operations, "internal steps the spec names"; anchors section 6) |
| hint (`"number"`, `"string"`, `"default"`) | 1.4.3 | what the operation would like to get; `+` and `==` pass `"default"` |
| `valueOf` / `toString` order | 1.4.3 | ordinary objects try `valueOf` first for a number hint, `toString` first for a string hint (OrdinaryToPrimitive) |
| truthy / falsy | 1.4.3 | the eight falsy values (`false`, `0`, `-0`, `0n`, `""`, `null`, `undefined`, `NaN`); everything else, `"0"` and `[]` included, is truthy; refers back to Section 2.1.3's `0 &&` pitfall |
| `URLSearchParams`, query string | 1.4.3 | the `?qty=2&...` part of a URL; `get` returns a string or `null` |
| `??` | 1.4.3 | known syntax (part-01.md section 4); "use the right side when the left is `null` or `undefined`" |
| `Number.isNaN` vs global `isNaN` | 1.4.3 | the global one converts first (`isNaN("abc")` is `true`); prefer `Number.isNaN` |
| `Object.is`, SameValueZero, `includes`, `indexOf` | 1.4.3 | owned; `includes` and `Map`/`Set` keys use SameValueZero, `indexOf` uses `===` |
| `-0` | 1.4.3 | a separate double whose sign bit is set; `1 / -0` is `-Infinity`; `Math.round(-0.4)` gives it |
| `assert.equal` uses `Object.is` | 1.4.3 | back-reference to Section 1.1.7 |
| `Set` | 1.4.3 | "a collection of unique values; Chapter 1.5" (one use) |
| IEEE 754 double (64-bit binary floating point), sign/exponent/fraction | 1.4.4 | owned; plain-words layout: 1 sign bit, 11 exponent bits, 52 fraction bits |
| `Number.EPSILON`, `Number.MAX_SAFE_INTEGER`, `Number.isSafeInteger`, `Number.isInteger` | 1.4.4 | owned (`isSafeInteger`); `isInteger` back to Section 1.1.7 |
| `Infinity`, `NaN` | 1.4.4 | results of overflow and of undefined arithmetic; `NaN` is the only value not equal to itself (1.4.3) |
| `toFixed(n)` | 1.4.4 | returns a string rounded to n decimals from the double's exact value (why `(1.005).toFixed(2)` is `"1.00"`) |
| BigInt literal `123n`, `BigInt(x)` | 1.4.4 | owned; arbitrary-size integers; division truncates toward zero |
| `**` | 1.4.4 | exponent operator, `2 ** 53` |
| `JSON.parse` of big numbers | 1.4.4 | numbers in JSON become doubles; keep large ids as strings |
| minor units; ISO 4217 code | 1.4.5 | owned (minor units); ISO 4217 is the standard three-letter currency code list (USD, EUR, JPY) and states each currency's minor-unit digits |
| basis point | 1.4.5 | 1/100 of a percent: 825 bps = 8.25% (matches web/src/domain/money.ts) |
| rounding policy, half-even (banker's rounding), half-up | 1.4.5 | owned |
| `Math.round`, `Math.trunc`, `Math.floor`, `Math.ceil` | 1.4.5 | `Math.round` rounds ties toward +infinity (`-2.5` gives `-2`) |
| largest-remainder allocation | 1.4.5 | owned (allowed row): give each share the rounded-down part, then hand the leftover units one by one to the largest remainders |
| locale, `Intl` | 1.4.5 | a locale is a language-and-region tag such as `de-DE` that decides separators and symbol placement; `Intl` is the built-in namespace of locale-aware formatters |
| ICU, CLDR | 1.4.5 | ICU is the Unicode library Node.js uses for `Intl`; CLDR is Unicode's locale database it reads; Node.js ships full ICU by default (nodejs.org/api/intl.html) |
| `Intl.NumberFormat`, `resolvedOptions()`, `formatToParts` | 1.4.5 | owned (NumberFormat); `resolvedOptions` reports the settings it chose (digits); `formatToParts` returns the pieces (`integer`, `group`, `decimal`, `fraction`, `currency`, `minusSign`) |
| `roundingMode: "halfEven"` option | 1.4.5 | Intl's own rounding modes (ECMA-402 2023); default `halfExpand` (half away from zero) |
| decimal string input to `format` | 1.4.5 | Intl reads `"1234.565"` exactly; TypeScript types the parameter as a pattern of number-like text (template literal type, Chapter 1.11), so a computed string needs an assertion (Chapter 1.10); the lab avoids it (section 3) |
| regular expression `/^(-?)(\d+)(?:\.(\d+))?$/`, `exec` | 1.4.5 | "a text pattern" (Section 1.1.7); each part glossed in a code comment; `exec` returns the matched groups or `null` |
| array destructuring with holes and defaults `[, sign = ""]` | 1.4.5 | skip the first element; use `""` when a group did not match |
| `padEnd`, `padStart` | 1.4.5 | add characters until the string has a length |
| code unit, UTF-16, surrogate pair | 1.4.6 | owned; "a 16-bit number; strings are sequences of them" |
| code point, `codePointAt`, `\u{...}` escape | 1.4.6 | owned |
| grapheme cluster | 1.4.6 | owned; "what a reader sees as one character" |
| `Intl.Segmenter`, `segment`, `isWordLike` (only if used) | 1.4.6 | owned |
| normalization (`normalize("NFC")`), NFC/NFD, NFKC (one clause) | 1.4.6 | owned |
| combining mark, zero-width joiner (ZWJ), regional indicator | 1.4.6 | one clause each |
| `isWellFormed`, `toWellFormed` | 1.4.6 | check for / replace lone surrogates (ES2024) |
| UTF-8, byte, `TextEncoder`, `Buffer.byteLength` (one) | 1.4.6 | the encoding files and HTTP use; byte counts differ from `.length` |
| `encodeURIComponent` | 1.4.6 | escapes text for a URL; throws `URIError` on a lone surrogate |
| `localeCompare`, `Intl.Collator` | 1.4.6 | locale-aware comparison; `<` compares code units |
| `toLocaleUpperCase("tr")` (one clause) | 1.4.6 | case mapping depends on language (Turkish dotted i) |
| `codePoints(text)` helper | 1.4.6 | prints each code point as `U+XXXX`; copied into later files that need it |
| epoch, UTC, ISO 8601, time zone (IANA id), offset, DST | 1.4.7 | owned (time zone); one clause each for the others |
| `Date`, `Date.UTC`, `toISOString`, month index from 0 | 1.4.7 | the legacy type: a millisecond count since the epoch plus local-zone methods |
| `TZ=... node` command prefix | 1.4.7 | sets the process's local time zone for that one run |
| `Temporal.Instant`, `Temporal.ZonedDateTime`, `Temporal.PlainDate`, `Temporal.PlainTime`, `Temporal.PlainDateTime` (one) | 1.4.7 | owned (Instant, PlainDate, ZonedDateTime); PlainTime and PlainDateTime in one clause each |
| `from`, `toZonedDateTimeISO`, `toPlainDate`, `add`, `until`/`since`, `compare`, `equals`, `toString`, `toLocaleString` | 1.4.7 | each in a code comment |
| `Temporal.Duration` (`P1M15D` text) | 1.4.7 | ISO 8601 duration text: P = period, D = days, T separates time |
| disambiguation (`"compatible"`, `"earlier"`, `"later"`, `"reject"`), overflow (`"constrain"`, `"reject"`) | 1.4.7 | what Temporal does with a wall-clock time that is skipped or repeated, and with a day past the month's end |
| `Intl.DateTimeFormat`, `dateStyle`/`timeStyle`, `timeZone` option | 1.4.7 | owned |
| `Temporal.Instant.fromEpochMilliseconds`, `epochMilliseconds` | 1.4.7 | bridge to and from `Date` (TypeScript 6.0.3's lib lacks `Date.prototype.toTemporalInstant`, probe) |
| `Temporal.Now` (named only) | 1.4.7 | reads the clock; inject it (Section 1.2.5) |
| `flatMap` | 1.4.8 | "maps each item to an array and joins the arrays"; Chapter 1.5 owns array methods in depth |
| business day, cutoff | 1.4.8 | plain words: a weekday that is not a holiday; the local time after which orders ship the next business day |

### 1.4.1 Why this matters, objectives and prerequisites

- File holds `# Chapter 1.4 — Types, Coercion, Numbers, Strings & Dates`, the
  `::: version` box (section 5), then
  `## 1.4.1 Why this matters, objectives and prerequisites`.
- Scenario (realistic, no real company named; no code): one Monday of Acme Orders
  support tickets. (a) A tenant's bulk-order link `?qty=2` produced orders for 21 mugs:
  the quantity arrived as text and `qty + 1` joined strings. (b) A 10% promotion on a
  $10.05 basket charged one cent more than the finance spreadsheet, and the sum of the
  per-line discounts on the invoice did not match the order's discount. (c) An order id
  above 2^53 came back from the JSON API one digit off. (d) A gift label "for Zoë" plus a gift emoji
  truncated to 20 characters broke the shipping-label service with "URI malformed".
  (e) The Tokyo warehouse shipped orders a day late every afternoon, and the New York
  warehouse's cut-off moved by an hour the week daylight saving time started. Motivates
  primitives (1.4.2), coercion (1.4.3), numbers (1.4.4), money (1.4.5), strings
  (1.4.6), dates (1.4.7) and the lab (1.4.8). The emoji is written as a word or an
  escape in the text ("a gift emoji"), not as a raw character.
- Objectives (7, one line each, bare section numbers): name the seven primitive types
  and read `typeof` results, `null` included (1.4.2); predict implicit conversions and
  choose between `==`, `===`, `Object.is` and SameValueZero (1.4.3); explain why
  `0.1 + 0.2` is not `0.3`, when integers stop being exact, and when to use BigInt
  (1.4.4); store, parse, round, split and format money in minor units (1.4.5); measure
  and cut strings by graphemes and compare them after normalization (1.4.6); model
  instants, calendar dates and time zones with Temporal and format them with `Intl`
  (1.4.7); build Acme Orders' shared money module and business-date rules (1.4.8).
- Prerequisites: Chapter 1.1 (primitives vs references, Section 1.1.2; node:test,
  Section 1.1.7), Chapter 1.2 (pure functions and injected clocks, Section 1.2.5; the
  pricing lab, Section 1.2.8), Chapter 1.3 (prototypes and methods, Section 1.3.3;
  classes and `#x`, Sections 1.3.4-1.3.5; the `Order` class, Section 1.3.8), the
  "TypeScript you will see" box of Section 1.1.1 (one sentence), Node.js 26 and the
  repository set up (GUIDE.md).
- Terms defined: none. Examples: none.

### 1.4.2 Primitive types, typeof and symbols

- Motivation: code receives a value from outside (JSON, a query string, a plugin) and
  must know what it got before using it; `typeof value === "object"` lets `null`
  through and the next line throws. Section 1.1.2 listed seven primitives and promised
  this chapter covers each.
- Intuition: every value carries a label naming its kind, like a parcel's content
  label; `typeof` reads the label. Six labels are honest; `null` has carried the wrong
  label (`"object"`) since 1995 and functions get their own label though they are
  objects.
- Definitions and internals:
  - **the seven primitive types** (defined here; row "primitive types (seven) in
    depth"; the glossary row "primitive value" from 1.1.2 stays and gains "see Section
    1.4.2"): number (one 64-bit double type for integers and fractions, Section 1.4.4),
    bigint (1.4.4), string (UTF-16 text, 1.4.6), boolean, symbol, `undefined` (a
    binding or property with no value yet; missing arguments, missing properties) and
    `null` (an intentional "no object"). JSON has `null` but no `undefined`:
    `JSON.stringify({ a: undefined, b: null })` printed `{"b":null}` (probe). Wrapper
    objects in one sentence (inline table).
  - **`typeof`** (defined here): the table (allowed): results `"number"`, `"bigint"`,
    `"string"`, `"boolean"`, `"symbol"`, `"undefined"`, `"object"` for `null`, objects
    and arrays, `"function"` for functions (probe printed `number bigint string boolean
    symbol undefined object object object function`). `typeof null` is a historical
    bug kept for compatibility (MDN typeof page; Section 1.3.3 promised this). Arrays:
    `Array.isArray`. In TypeScript, a `typeof` check also tells the compiler what the
    value is inside the `if` (one clause; narrowing is Chapter 1.10).
  - **symbol** (defined here; row "symbol (`Symbol`)"): `Symbol("orderId")` makes a
    new unique value every call (`Symbol("a") === Symbol("a")` is `false`,
    `Symbol.for("a") === Symbol.for("a")` is `true`, probe); used as a property key
    that cannot collide with string keys (Section 1.3.7 promised this):
    `Object.keys` printed `[ 'id' ]`, `JSON.stringify` `{"id":"A-1"}`, the value is
    still reachable with the symbol, `Object.getOwnPropertySymbols` printed
    `[ Symbol(orderId) ]`, and `console.log` showed `{ id: 'A-1', Symbol(orderId): 7 }`
    (probe). A symbol does not convert to a string implicitly: `` `${sym}` `` throws
    `TypeError: Cannot convert a Symbol value to a string` at run time (probe; tsc
    also reports TS2731, shown in what-ifs); `String(sym)` and `sym.description` work.
    **Well-known symbols** (allowed row, or inside the symbol row; writer decides):
    `Symbol.toPrimitive` (1.4.3), `Symbol.iterator` (Chapter 1.5), named only.
- Smallest example: examples/1.4/primitives.mts: one value of each kind printed with
  its `typeof`, plus `typeof []`, `typeof (() => 1)`, `Array.isArray([])`; the
  JSON line for `undefined` vs `null`.
- Realistic: examples/1.4/plugin-metadata.mts: Acme Orders attaches internal metadata
  to an order snapshot under a symbol key (`const auditKey = Symbol("audit")`) so
  tenant plugins (Section 1.3.8) that list or serialize the order do not see it and
  cannot collide with it; prints the JSON, `Object.keys`, the symbol read, and
  `describe(value: unknown)`, a function that reports the kind of a parsed JSON value
  (`"null"`, `"array"`, `"object"`, `typeof` otherwise), run over
  `JSON.parse('[1, "a", null, [2], {"b": 3}, true]')` (glossed: its result is `any`,
  Section 1.3.3; Chapter 1.10).
- What-ifs: `Symbol("a") === Symbol("a")` vs `Symbol.for`; `` `${sym}` `` throws
  while `String(sym)` works (run-time output; tsc's TS2731 and TS2469 for
  `sym + ""` from broken/symbol-to-string.mts, probe: `TS2731: Implicit conversion of
  a 'symbol' to a 'string' will fail at runtime. Consider wrapping this expression in
  'String(...)'.` and `TS2469: The '+' operator cannot be applied to type 'symbol'.`);
  a symbol key survives `structuredClone`? (writer probes; drop if not clear).
- Mistakes (step 7): `typeof value === "object"` used as "is an object" on parsed JSON
  that contains `null`: `value.id` throws `TypeError: Cannot read properties of null
  (reading 'id')` (writer probes the exact text; same message pattern as Section
  1.3.3's guard). Diagnosis: print `typeof` and the value; fix: `value !== null &&
  typeof value === "object"` (Section 1.3.3's guard), or `Array.isArray` first for
  arrays. Broken file in examples/1.4/typeof-null.mts (prints the caught error, then
  the fixed version's result).
- Trade-offs: `undefined` vs `null` for "missing" (opinion with reason: pick one per
  boundary; JSON forces `null`, optional properties use `undefined`; never both for
  the same field); symbols vs `#private` fields (Section 1.3.5) for hiding data: a
  symbol key is hidden from listing and JSON but anyone with the symbol (or
  `Object.getOwnPropertySymbols`) can read it; `#x` is real privacy.
- Performance/security/testing: no performance point (one sentence); security: a
  symbol key is not a secret (above); `typeof` checks are the first step of validating
  input from outside (Chapter 1.12); testing: test the `null` and array branches of any
  "what kind is this" function.
- Terms defined: primitive types (seven) in depth; `typeof`; symbol (with well-known
  symbols).
- Examples: primitives.mts, plugin-metadata.mts, typeof-null.mts,
  broken/symbol-to-string.mts, broken/tsconfig.json.

### 1.4.3 Type coercion and equality

- Motivation: the scenario's `?qty=2` link: `qty + 1` gave `"21"` and an order for 21
  mugs, and TypeScript accepted it (string + number is concatenation). Comparisons
  with `==` and conversions hidden inside `+`, `<` and `if` decide what code does.
- Intuition: an operator is a machine with a slot shape. Give `*` a string and it
  quietly reshapes the string into a number; give `+` one string and it reshapes the
  other side into a string. Coercion is that reshaping; the rules are fixed, but they
  run without asking.
- Definitions and internals:
  - **type coercion** (defined here; row "type coercion (JavaScript sense)", distinct
    from the 2.8.6 "coercion" row): an implicit conversion the language performs
    because an operation needs another type; explicit conversion is calling `Number`,
    `String`, `Boolean` yourself. The spec's abstract operations in plain words:
    **ToPrimitive** (an object becomes a primitive: `Symbol.toPrimitive` if present,
    else `valueOf`/`toString` in hint order, OrdinaryToPrimitive), **ToNumber**
    (`""` and `" "` to 0, `"12px"` to `NaN`, `null` to 0, `undefined` to `NaN`, `true`
    to 1, `"0x1A"` to 26, `"1e3"` to 1000, `"1_000"` to `NaN`; probe printed
    `0 12 NaN 12 0 NaN 1 26 1000 NaN 19.99` for the row with `parseInt` and
    `parseFloat`), **ToString** (`[1, 2]` to `"1,2"`, `{}` to `"[object Object]"`,
    `[]` to `""`, `-0` to `"0"`), **ToBoolean** (truthy/falsy, inline table). `+` with
    a string on either side concatenates; other arithmetic operators convert to
    numbers. `parseInt`/`parseFloat` read a prefix (`parseInt("12px", 10)` is 12);
    always pass the radix (one clause).
  - **`Symbol.toPrimitive`** (defined here): a method under that well-known symbol key
    that receives the hint (`"number"`, `"string"`, `"default"`) and returns a
    primitive; probe: an object with `valueOf` and `toString` logging calls printed
    `toString` for `String(p)`, `valueOf` for `Number(p)`, `toString` for a template
    string, and a `Symbol.toPrimitive` method logged hints `number`, `string`, `string`.
    `==` and `+` pass `"default"` (probe: `loose(u, 5)` called `valueOf`).
  - **equality** (defined here; row "equality: `==`, `===`, `Object.is`,
    SameValueZero"): `===` (IsStrictlyEqual: no conversion; `NaN !== NaN`, `0 === -0`);
    `==` (IsLooselyEqual: `null == undefined` and nothing else equals them; otherwise
    converts toward numbers, objects through ToPrimitive; probe printed `true false
    true true true true true true false true true true` for `null == undefined`,
    `null == 0`, `0 == ""`, `"0" == false`, `"" == false`, `[] == false`, `[0] ==
    false`, `"1" == 1`, `NaN == NaN`, `[1, 2] == "1,2"`, `1n == 1`,
    `{} == "[object Object]"`); `Object.is` (SameValue: like `===` but `NaN` equals
    `NaN` and `0` differs from `-0`; probe `false true true false true` for the five
    comparisons); SameValueZero (like `Object.is` but `0` equals `-0`; used by
    `includes`, `Map` keys and `Set` values; probe: `[NaN].includes(NaN)` `true`,
    `[NaN].indexOf(NaN)` `-1`, `[-0].includes(0)` `true`, a `Map` with key `-0` read
    with `0` gives `zero` and lists the key as `0`, `new Set([NaN, NaN]).size` `1`).
    The table (allowed). React compares state and dependencies with `Object.is`
    (Section 2.3.3, one clause); `assert.equal` in strict mode uses it too:
    `assert.equal(-0, 0)` throws `AssertionError [ERR_ASSERTION]: Expected values to
    be strictly equal:` (probe; first line only, said), back to Section 1.1.7.
    Spec anchors in section 6.
- Smallest example: examples/1.4/coercion.mts: the ToNumber row, the ToString row and
  the truthy/falsy row (probe printed `false true false false true true false true` for
  `Boolean("")`, `Boolean("0")`, `Boolean(0)`, `Boolean(NaN)`, `Boolean([])`,
  `Boolean({})`, `Boolean(0n)`, `!!"false"`; the last one triggers TS2872 "This kind
  of expression is always truthy", so the writer passes the string through a
  `string`-typed binding or drops it), then `loose(a, b)` over the `==` table.
- Realistic: examples/1.4/query-quantity.mts: `new URLSearchParams("qty=2&code=")`;
  `qty + 1` printed `21`; `Number(qty) + 1` printed `3`; then `parseQuantity(text)`
  converts explicitly, rejects `NaN`, non-integers and values below 1 with
  `RangeError`, and treats `""` (which `Number` turns into 0) as missing; prints
  results for `"2"`, `""`, `"2.5"`, `"12px"`, `" 3 "`. A second part shows
  `Symbol.toPrimitive` guarding a class: `class Price` (Section 1.3.4) whose
  `[Symbol.toPrimitive](hint)` returns `"USD 1999"` for `"string"` and throws
  `TypeError` otherwise; probe printed `USD 1999 USD 1999` for a template string and
  `String(p)`, and `TypeError: refusing to turn USD money into a number` for
  `Number(p)` (the class appears again in the lab's design discussion only by name).
- What-ifs: `Object.is` vs `===` on `NaN` and `-0` (`1 / -0` is `-Infinity`;
  `Math.round(-0.4)` gives `-0`, probe printed `-Infinity -0 true 0 0`); `Map`/`Set`
  with `NaN`/`-0` keys; what TypeScript stops: broken/coercion-ops.mts gives
  `TS2367: This comparison appears to be unintentional because the types 'string' and
  'number' have no overlap.` for `qty == 2` and `qty === 2`, `TS2362: The left-hand
  side of an arithmetic operation must be of type 'any', 'number', 'bigint' or an enum
  type.` for `qty * 2`, `TS2365: Operator '+' cannot be applied to types 'never[]' and
  '{}'.` for `[] + {}`, and no error for `qty + 1` (probes); the first broken/ command
  of the chapter (toolchain rules). `"10" < "9"` is `true` (string comparison by code
  units, 1.4.6) and the default array sort compares as strings, named in one sentence
  with Chapter 1.5 (not run).
- Mistakes (step 7): `if (!value)` used as "is missing": a discount of `0` or a
  quantity of `0` is treated as missing because `0` is falsy, and the default replaces
  a real 0 (examples/1.4/falsy-zero.mts prints the wrong default, then the fix);
  diagnosis: list the falsy values (inline table); fix: test for the missing value
  itself (`?? default`, `=== undefined`, or `== null` for both `null` and
  `undefined`). The `qty + 1` bug stays the motivation and realistic example and is not
  repeated here.
- Trade-offs: always `===` except `x == null` as a deliberate "null or undefined"
  check (opinion with reason: the one `==` idiom whose rule fits in one sentence; many
  lint configurations allow exactly it, named without a tool); `Object.is` when `NaN`
  or `-0` matter (change detection, React); explicit conversion at the boundary instead
  of relying on coercion; `Symbol.toPrimitive` to make domain objects refuse silent
  arithmetic.
- Performance/security/testing: no meaningful performance difference (one sentence);
  security: loose comparisons on untrusted input (`"0" == false`, `[] == false`) make
  checks pass that should fail; convert and validate at the boundary (Chapter 1.12);
  schema libraries coerce on purpose (`z.coerce.number()`, Section 2.8.6, where `""`
  becomes 0, the same ToNumber rule); testing: include `""`, `"0"`, `" "`, `null`
  and `NaN` in input tables.
- Terms defined: type coercion (JavaScript sense; ToPrimitive, ToNumber, ToString);
  `Symbol.toPrimitive`; equality: `==`, `===`, `Object.is`, SameValueZero; (allowed
  row) truthy/falsy.
- Examples: coercion.mts, query-quantity.mts, equality.mts (the `loose` table, the
  `Object.is` and SameValueZero lines; writer may merge into coercion.mts and logs),
  falsy-zero.mts, broken/coercion-ops.mts.

### 1.4.4 Numbers: IEEE 754 doubles, safe integers and BigInt

- Motivation: `0.1 + 0.2` prints `0.30000000000000004`; a total check with `===`
  fails; the scenario's order id above 2^53 came back one off; a 64-bit database id
  cannot be a `number`.
- Intuition: a double is scientific notation in base 2 with a fixed number of digits.
  Like 1/3 in decimal (0.333...), most decimal fractions (0.1) have no finite base-2
  form, so the stored value is the nearest one that fits; integers are exact until the
  digits run out.
- Definitions and internals:
  - **IEEE 754 double** (defined here; row "IEEE 754 double (number)"): 64 bits: 1
    sign, 11 exponent, 52 fraction (53 significant bits with the hidden bit); every
    JavaScript `number` is one. `(0.1).toFixed(20)` printed `0.10000000000000000555`
    (probe); `0.1 + 0.2` printed `0.30000000000000004`, `=== 0.3` `false`;
    `Number.EPSILON` `2.220446049250313e-16` (the gap after 1; comparing with a
    tolerance works only near 1, one sentence). `Infinity`, `-Infinity`, `NaN` from
    overflow and `0 / 0`; `-0` back to 1.4.3. `Number.MAX_VALUE`, `Number.MIN_VALUE`
    named only if printed (`1.7976931348623157e+308`, `5e-324`).
  - **`Number.isSafeInteger`** (defined here; row covers `Number.MAX_SAFE_INTEGER`):
    integers from -(2^53 - 1) to 2^53 - 1 are exact and distinct; probe printed
    `9007199254740991 9007199254740992 9007199254740992 true` for `MAX_SAFE_INTEGER`,
    `2 ** 53`, `2 ** 53 + 1` and their equality, and `true false true false` for
    `isSafeInteger(2 ** 53 - 1)`, `isSafeInteger(2 ** 53)`, `isInteger(5.0)`,
    `isSafeInteger(1e20)`. `JSON.parse('{"id": 9007199254740993}')` printed
    `{ id: 9007199254740992 }` (probe).
  - **BigInt** (defined here): `9007199254740993n`, `BigInt("...")`; exact integer
    arithmetic of any size (probe: `2n ** 64n` printed `18446744073709551616n`);
    division truncates toward zero (`7n / 2n` `3n`, `-7n / 2n` `-3n`, `-7n % 2n`
    `-1n`); no mixing with numbers (`TypeError: Cannot mix BigInt and other types, use
    explicit conversions`; tsc rejects it first, writer shows only the run-time message
    through an `unknown` value or drops it); `BigInt(1.5)` `RangeError: The number 1.5
    cannot be converted to a BigInt because it is not an integer`; `BigInt("1.5")`
    `SyntaxError: Cannot convert 1.5 to a BigInt`; `JSON.stringify({ n: 1n })`
    `TypeError: Do not know how to serialize a BigInt`; `Number(2n ** 64n)` prints
    `18446744073709552000` (precision lost going back). `typeof 1n` is `"bigint"`.
    Comparisons `1n < 2` work, `1n == 1` is `true`, `1n === 1` is `false`.
- Smallest example: examples/1.4/doubles.mts: `0.1 + 0.2`, `toFixed(20)`, the safe
  integer boundary, `Number.isSafeInteger` row.
- Realistic: examples/1.4/order-ids.mts: Acme Orders receives order ids from a
  partner's JSON API that uses 64-bit integers; parsing the number form loses the last
  digit, the string form plus `BigInt` keeps it (`9007199254740993n`), and the id is
  serialized back as a string because `JSON.stringify` refuses BigInt (prints the
  caught error and the fixed JSON `{"id":"9007199254740993"}`, writer probes).
- What-ifs: `(1.005).toFixed(2)` is `"1.00"` while `(2.345).toFixed(2)` is `"2.35"`
  (probe), because `toFixed` rounds the double's exact value (1.005 is stored as
  1.00499999999999989...); `19.99 * 100` printed `1998.9999999999998`, `1.15 * 100`
  `114.99999999999999`, `4.35 * 100` `434.99999999999994` (probes; set up 1.4.5);
  BigInt division truncation; `Number()` of a huge BigInt.
- Mistakes (step 7): a total compared with `===` after float arithmetic:
  `price * 3` with `price = 1.1` gives `3.3000000000000003` (probe) and a test or an
  `if (paid === total)` fails; diagnosis: print with `toFixed(20)` or look at the last
  digits; fix: keep money in integer minor units (forward to 1.4.5) and compare
  integers; for measurements (not money) compare with a tolerance
  (examples/1.4/float-compare.mts prints the failing and the fixed comparison).
- Trade-offs: number for counts, quantities, measurements and money in minor units
  (safe integers); BigInt for ids and values beyond 2^53 and for exact intermediate
  products (the lab's rounding); strings for ids you only pass through; decimals:
  JavaScript has no decimal type today (a TC39 proposal exists; the writer checks its
  stage on tc39.es/proposals or the proposals repository on the day and names it only
  if verified, section 6).
- Performance/security/testing: BigInt arithmetic is slower than number arithmetic
  (state as a general fact from MDN's BigInt page "Performance"? writer verifies the
  page says it; no numbers, Chapter 1.9); security: precision loss on ids can attach
  data to the wrong record (the scenario); testing: test around `2 ** 53`, `-0`, `NaN`
  and `Infinity`.
- Terms defined: IEEE 754 double; `Number.isSafeInteger` (with
  `Number.MAX_SAFE_INTEGER`); BigInt.
- Examples: doubles.mts, order-ids.mts, float-compare.mts, number-what-ifs.mts (writer
  may merge into doubles.mts; logs).

### 1.4.5 Money: minor units, rounding policies and Intl.NumberFormat

- Motivation: scenario (b): a 10% promotion on $10.05 must give $1.00 or $1.01 off,
  the result must not depend on float noise, and the per-line discounts must add up to
  the order's discount. Sections 1.1-1.3 promised "minor units (Chapter 1.4)" and
  avoided percentages ("Inputs chosen to divide evenly", decision 2026-12-01).
- Intuition: count money as a cashier does: in coins, never in fractions of a coin.
  Every operation that could produce a fraction of a coin (a percentage, a split) must
  decide, by a written rule, which coin it gets.
- Definitions and internals:
  - **minor units** (defined here; row "minor units"): an amount stored as an integer
    count of the currency's smallest unit (cents for USD, yen for JPY, fils for BHD with
    3 digits), together with its ISO 4217 code. Digits per currency: probe printed
    `USD:2/2 EUR:2/2 JPY:0/0 KRW:0/0 BHD:3/3 KWD:3/3 TND:3/3 CLF:4/4` for
    `resolvedOptions()` minimum/maximum fraction digits. Caveat: Intl's digits come from
    CLDR (Node.js 26.14.0 ships CLDR 48.0), which gives HUF and IDR 0 display digits
    (probe printed `HUF:0/0`, `IDR:0/0`; CLDR 48 supplementalData has `digits="0"` for
    both, fetched 2026-12-02); ISO 4217 lists 2 for both (not verified: the ISO/SIX
    list was unreachable from the session; the writer verifies on the day or states the
    caveat without the ISO figure). Store with the digits your payment provider uses;
    the lab uses Intl's digits to stay compatible with web/src/domain/money.ts.
    Parsing decimal text without floats: split the digits (regular expression), pad
    the fraction to the currency's digits, combine with BigInt, check the result is a
    safe integer. Floats fail: `Math.trunc(Number.parseFloat("19.99") * 100)` printed
    `1998` (probe).
  - **rounding policy** (defined here; row "rounding policy (half-even and others)"):
    the written rule for where a fraction of a minor unit goes, and when (once per
    order, not per line, unless the law says otherwise; opinion with reason). Modes:
    half-up (half away from zero), **half-even** (an exact tie goes to the even
    neighbour, so ties do not all drift up; "banker's rounding"), floor, ceil, trunc;
    `Math.round` rounds ties toward +infinity (`Math.round(2.5)` 3, `Math.round(-2.5)`
    -2, probe). The table (allowed). The implementation divides two integers with
    BigInt and decides the tie on the exact remainder, as web/src/domain/money.ts's
    `roundHalfEven` does (Section 2.3.6); basis points (825 bps =
    8.25%); `roundHalfEven(825, 10)` 82, `(835, 10)` 84 (web/ test values).
    Allocation: **largest-remainder allocation** (allowed row): split $10.00 three ways
    as 334, 333, 333 (sum 1000); negative amounts (refunds) mirror it.
  - **`Intl.NumberFormat`** (defined here): `new Intl.NumberFormat(locale, { style:
    "currency", currency })` formats for a locale; probe outputs (shown with the
    `codePoints` helper or with escapes where they contain U+00A0 or U+202F):
    `en-US` USD `$1,234.50`; `de-DE` EUR `1.234.567,89 €` (U+00A0 before `€`);
    `fr-FR` uses U+202F as the group separator; `ja-JP` JPY `￥1,234,568` (U+FFE5,
    the full-width yen sign; `en-US` JPY prints `¥` U+00A5); `en-IN` groups
    `12,34,567.89`; `currencySign: "accounting"` `($5.00)`. Invalid code: `RangeError:
    Invalid currency code : US` (probe, note the space before the colon). Reuse
    formatters (building one per call costs, Section 2.10.9). Exactness: a `number`
    input is formatted from the double; above about 2^51 minor units the last cent can
    be wrong: `format(9007199254740991 / 100)` printed `$90,071,992,547,409.90`, the
    decimal string `"9007199254740991e-2"` printed `$90,071,992,547,409.91` (probe; a
    loop over 20,000 amounts just below 2^53 found 7,200 mismatches, none below 2^51).
    Decimal strings are read exactly, but TypeScript types the string parameter as
    number-like text (template literal type, Chapter 1.11), so a computed string needs
    a type assertion (Chapter 1.10); web/src/domain/money.ts uses one (Section 2.1.7).
    The lab formats exactly without an assertion by formatting the whole part as a
    BigInt and splicing in the fraction digits with `formatToParts` (section 3).
    `roundingMode: "halfEven"` (ECMA-402 2023): `format("0.125")` `$0.12`,
    `format("0.135")` `$0.14` with it, `$0.13` for `"0.125"` with the default
    `halfExpand` (probe): useful for display, never a substitute for rounding the
    stored amount.
- Smallest example: examples/1.4/minor-units.mts: float parse (`1998`) vs digit parse
  (`1999`), `roundHalfEven` on ties, `Math.round` on `-2.5`.
- Realistic: examples/1.4/promo-split.mts: 10% off a $10.05 basket of three lines:
  half-even on the order total (100.5 to 100 cents), half-up would give 101; naive
  per-line rounding vs largest-remainder allocation of the order's discount across
  lines (writer chooses line amounts whose naive per-line rounding sums to one cent
  off, probes and prints both sums); then the formatted totals in `en-US` and `de-DE`.
  Self-contained copies of `roundHalfEven` and an `allocate` written without `sort`
  (loop picks the largest remaining remainder; ties go to the earlier line).
- What-ifs: `roundingMode` on `Intl.NumberFormat` (above); JPY and BHD digits;
  `format(number)` vs decimal string above 2^51 (above; the 2^53 - 1 case only, with
  one sentence on the loop's result); a currency code that is well formed but unknown
  (`"ABC"` formats as `ABC 1.00`, probe: Intl checks the shape, not the existence, so
  validate codes against a list such as `Intl.supportedValuesOf("currency")`, which
  printed 162 codes, probe).
- Mistakes (step 7): 1.4.4 already shows `toFixed`, so step 7 here is the float
  parse: `parseFloat` then `Math.trunc` gives 1998 for "19.99" (probe);
  examples/1.4/float-parse.mts prints 1998, the diagnosis (print `19.99 * 100`) and the
  fix (digit parse, 1999).
- Trade-offs: integer minor units in `number` (fast, safe to about 9e13 dollars) vs
  BigInt minor units (no limit, awkward with JSON) vs a decimal library (named
  generically, no package; Part plan pins none) vs storing decimal strings; where to
  round (per line vs per order; opinion: per order unless tax law says per line, and
  write it down); half-even vs half-up (finance and tax rules decide; make it a named
  function, not `Math.round`).
- Performance/security/testing: cache formatters (Section 2.10.9); security: amounts
  from clients are text to parse and validate, never `parseFloat` (Chapter 1.12);
  testing: test ties (x.5), negatives, zero-digit and three-digit currencies, the
  sum-of-shares invariant, and the 2^53 boundary.
- Terms defined: minor units; rounding policy (half-even and others);
  `Intl.NumberFormat`; (allowed rows) largest-remainder allocation, basis point (writer
  decides whether basis point gets a row; it is glossed either way).
- Examples: minor-units.mts, promo-split.mts, intl-number.mts (locales, digits,
  roundingMode, the 2^53 - 1 comparison), float-parse.mts.

### 1.4.6 Strings: code units, code points and graphemes

- Motivation: scenario (d): a 20-character limit cut a gift emoji in half and the
  label service failed with "URI malformed"; a search for "café" missed the same word
  typed on another keyboard.
- Intuition: text is stored as a row of 16-bit tiles. Most letters take one tile, some
  symbols take two (a surrogate pair), and what a reader sees as one character can be
  several code points glued together (a letter plus an accent, a family emoji). Cutting
  or counting by tiles breaks what the reader sees.
- Definitions and internals:
  - **UTF-16 code unit** (defined here; row "UTF-16 code unit, code point, grapheme
    cluster"): JavaScript strings are sequences of 16-bit code units; `length`,
    indexing and `slice` count code units. **code point**: a Unicode character number
    (`U+1F44D`); code points above `U+FFFF` take two code units (a surrogate pair:
    probe printed `2 1 1f44d d83d dc4d` for `"\u{1F44D}".length`, spread length,
    `codePointAt(0)`, and the two `charCodeAt` values). **grapheme cluster**: what a
    user perceives as one character; probe printed `8 5 1` for a family emoji
    (`length`, code points, graphemes) and `4 2 1` for a flag made of two regional
    indicators.
  - **`Intl.Segmenter`** (defined here): `new Intl.Segmenter("en", { granularity:
    "grapheme" })`, `segment(text)` loops with `for...of` (gloss) to give graphemes;
    `"word"` granularity named with one example (probe: `[ 'Hello', 'world' ]` with
    `isWordLike`).
  - **normalization** (defined here): `"café"` and `"café"` look the same
    but are different strings (probe: `false 4 5`), `normalize("NFC")` composes and
    makes them equal (`true`, NFC length 4, NFD length 5); NFKC folds compatibility
    forms (one clause: `"ﬁ"` to `fi`). Normalize at input boundaries before
    comparing or storing keys. Lone surrogates: `slice(0, 6)` of "Gift " plus an
    emoji leaves `"Gift \ud83c"` (probe, `JSON.stringify` shows the escape;
    `isWellFormed()` `false`), and `encodeURIComponent` throws `URIError: URI
    malformed` (probe). Byte length differs again: UTF-8 `TextEncoder` gives 5 bytes
    for `café` (NFC) and 6 for NFD, 4 for the thumbs-up emoji (probe).
  - Comparison: `<` compares code units (`"B" > "a"` is `false`), `localeCompare` and
    `Intl.Collator` compare for a language (probe: default sort printed
    `[ 'Zulu', 'apple', 'zebra', 'éclair' ]`, with `Intl.Collator("en").compare`
    `[ 'apple', 'éclair', 'zebra', 'Zulu' ]`; the writer shows only the
    `localeCompare` results and the collator call, not `sort`, or glosses `sort` in a
    comment with Chapter 1.5). Case mapping depends on language: `"I".toLowerCase()`
    `i`, `toLocaleLowerCase("tr")` gives a dotless `ı` (U+0131), one clause.
- Smallest example: examples/1.4/string-units.mts: the thumbs-up, the family emoji,
  the flag and `café` in both forms, each with `length`, code points, graphemes, and
  `codePoints(text)` output.
- Realistic: examples/1.4/label-truncate.mts: Acme's shipping label limit: `slice`
  breaks the emoji (prints `isWellFormed` false and the caught `URIError`), the fixed
  `truncateGraphemes(text, max)` built on `Intl.Segmenter` keeps whole graphemes and
  measures the limit in graphemes (the writer decides whether the label service's
  limit is code units or graphemes, states it, and probes outputs); search keys
  normalized with NFC so both "café" spellings match.
- What-ifs: `toWellFormed()` replaces the lone surrogate with U+FFFD (shown through
  `codePoints`); spread `[...text]` (code points) vs graphemes on the family emoji;
  `Intl.Segmenter` with `"word"`.
- Mistakes (step 7): comparing user input without normalization: a tenant's product
  search for "café" typed in NFD finds nothing in a catalog stored in NFC
  (examples/1.4/search-normalize.mts prints `0` matches, diagnosis with `codePoints`,
  fix `normalize("NFC")` on both sides, `1` match).
- Trade-offs: code units are right for storage limits stated in code units (some
  databases and APIs), code points for protocol limits, graphemes for anything a
  person sees (truncation, cursor movement, "characters left" counters); byte limits
  need UTF-8 lengths; normalize once at the boundary (NFC) rather than at every
  comparison.
- Performance/security/testing: segmenting is slower than `slice` (no numbers; do it
  at display boundaries); security: look-alike characters and unnormalized input in
  usernames and tenant slugs (normalize and restrict to an allowed set; one sentence,
  no attack recipe); testing: include an astral emoji, a ZWJ sequence, a combining
  accent and a flag in every text-length test.
- Terms defined: UTF-16 code unit, code point, grapheme cluster; `Intl.Segmenter`;
  normalization.
- Examples: string-units.mts, label-truncate.mts, search-normalize.mts, code-points.mts
  (the `codePoints` helper with a tiny demo; later files copy it).

### 1.4.7 Dates and time: Temporal, time zones and Intl.DateTimeFormat

- Motivation: scenario (e): the Tokyo warehouse computed "today" in UTC, so every order
  after 09:00 Tokyo time was dated yesterday; New York's 14:00 cut-off was stored as
  "19:00 UTC" and moved by an hour when daylight saving time began. `Date` mixes an
  instant with the machine's local zone and makes both mistakes easy.
- Intuition: an instant is a point on one global timeline (a photo's timestamp); a
  calendar date or wall-clock time is a label people use in one place (a birthday, a
  store's opening hours). Converting between them needs a time zone, which is a rule
  book that changes over the year (and sometimes by law).
- Definitions and internals:
  - **instant vs calendar value** (defined here; row "instant vs calendar value"):
    an instant is an exact moment, stored in UTC (Coordinated Universal Time, the
    reference clock; ISO 8601 text with `Z`); a calendar value (a date, a time of
    day, a date and time without a zone) has meaning only with a place. Style guide
    section 8 rule restated: store instants in UTC, calendar values as plain dates and
    times, and use Temporal for logic.
  - **time zone** (defined here): an IANA id such as `America/New_York` that maps
    instants to local wall-clock time, including daylight saving time (DST)
    transitions; an offset (`-05:00`) is one moment's result, not a zone. Node.js
    26.14.0 ships tz data 2026e (`process.versions.tz`, version box); 418 zone ids
    (`Intl.supportedValuesOf("timeZone").length`, probe). Unknown ids throw
    `RangeError: Temporal error: Unknown time zone identifier` (probe); ids are
    case-insensitive and canonicalized (`america/new_york` printed `America/New_York`).
  - `Date` (legacy, named with its pitfalls; not owned as a term): a millisecond count
    since 1970-01-01T00:00:00Z (the epoch) with local-zone methods; months from 0
    (`new Date(2026, 0, 31).getMonth()` 0); a date-only string is parsed as UTC while
    a date-time string without `Z` is local (MDN "Date time string format";
    `TZ=America/New_York`: `new Date("2026-03-08")` printed `Sat Mar 07 2026
    19:00:00 GMT-0500 (Eastern Standard Time)`, probe); `setUTCMonth(1)` on January 31
    rolls to `2026-03-03` (probe); invalid dates are `NaN` objects, not errors
    (`new Date("2026-02-30")` rolled to March 2, `new Date("nope").getTime()` `NaN`).
  - **Temporal** (defined here; row "Temporal (Instant, PlainDate, ZonedDateTime)"):
    the built-in date-time API, enabled by default in Node.js 26 (version note):
    `Temporal.Instant` (an exact moment, nanosecond precision; `from("2026-03-08T06:30:00Z")`,
    `epochMilliseconds` `1772951400000`, `epochNanoseconds` is a bigint),
    `Temporal.ZonedDateTime` (an instant plus a time zone; `toZonedDateTimeISO("America/New_York")`
    printed `2026-03-08T01:30:00-05:00[America/New_York]`, `hoursInDay` `23` on the
    DST day), `Temporal.PlainDate` (a calendar date; `2026-01-31` plus one month
    printed `2026-02-28` with the default overflow `"constrain"`, `{ overflow:
    "reject" }` threw `RangeError: Temporal error: not a valid ISO date.`;
    `PlainDate.from("2026-02-30")` threw `RangeError: Temporal error: Parsed day value
    not in a valid range.`), `Temporal.PlainTime` (`from("14:00")` prints `14:00:00`)
    in one clause, `Temporal.PlainDateTime` in one clause, `Temporal.Duration`
    (`until` printed `P43D`, with `largestUnit: "months"` `P1M15D`). All Temporal
    objects are immutable (`add` returns a new value, Section 1.3.6). Comparison:
    `Temporal.PlainDate.compare` and `equals`; `<` throws `TypeError: Do not use
    Temporal.Instant.prototype.valueOf; use Temporal.Instant.prototype.compare for
    comparison.` and `==` compares object identity (`false`) (probes; ties back to
    1.4.3's ToPrimitive). `JSON.stringify` writes ISO strings
    (`{"placed":"2026-03-08T06:30:00Z","pd":"2026-01-31"}`, probe). DST: on
    2026-03-08 in New York, 12:00 on 03-07 plus `{ days: 1 }` gives 12:00 (`-04:00`),
    plus `{ hours: 24 }` gives 13:00; the skipped 02:30 resolves to 03:30 with the
    default disambiguation `"compatible"` and throws `RangeError: Temporal error:
    Rejecting ambiguous time zones.` with `"reject"`; the repeated 01:30 on
    2026-11-01 resolves to `-04:00` by default and `-05:00` with `"later"` (probes).
    `Temporal.Now` is the clock (named; inject it, Section 1.2.5). Bridge to `Date`:
    `Temporal.Instant.fromEpochMilliseconds(date.getTime())` and
    `new Date(instant.epochMilliseconds)`.
  - **`Intl.DateTimeFormat`** (defined here): formats instants and dates for a locale
    and zone; `toLocaleString(locale, options)` on Temporal values uses it (probe:
    `PlainDate` `2026-12-24` with `{ dateStyle: "full" }` printed `Thursday, December
    24, 2026`; a Paris `ZonedDateTime` in `fr-FR` printed `24 décembre 2026 à 09:15`).
    TypeScript 6.0.3's `Intl.DateTimeFormat.format` accepts only `number | Date`, so a
    `PlainDate` passed to it gives TS2345 (probe) although Node.js formats it: use the
    Temporal value's `toLocaleString`. Output depends on ICU/CLDR (version box).
  - The table (allowed): `Date` / `Instant` / `ZonedDateTime` / `PlainDate`.
- Smallest example: examples/1.4/temporal-basics.mts: one instant viewed in New York,
  Tokyo and Auckland (`2026-03-08T01:30:00-05:00[America/New_York]`,
  `2026-03-08T15:30:00+09:00[Asia/Tokyo]`, `2026-03-08T19:30:00+13:00[Pacific/Auckland]`;
  the plain dates differ: Pago Pago printed `2026-03-07`, probe), `PlainDate`
  arithmetic with overflow, `until`.
- Realistic: examples/1.4/warehouse-cutoff.mts: "today" for a warehouse computed in
  UTC vs in the warehouse's zone (Tokyo, the scenario's late shipments), and the New
  York cut-off as a stored UTC hour vs a local `PlainTime` across 2026-03-08 (the
  stored-UTC version is wrong by an hour from 03-09; writer probes the instants and
  prints both decisions); formatted with `toLocaleString`.
- What-ifs: `add({ days: 1 })` vs `add({ hours: 24 })` across DST; skipped and repeated
  wall-clock times with each disambiguation; `overflow: "reject"`; formatting the
  same instant in `en-US`, `de-DE` and `ja-JP` with `timeZone`.
- Mistakes (step 7): the date-only `Date` string shown a day early: `TZ=America/New_York
  node examples/1.4/date-only.mts` prints `Sat Mar 07 2026 ...` and `getDate()` `7`
  for `new Date("2026-03-08")`; diagnosis: `toISOString()` shows `T00:00:00.000Z`
  (UTC midnight); fix: `Temporal.PlainDate.from("2026-03-08")` (prints `2026-03-08`
  whatever `TZ` is; the writer runs the fixed part under two `TZ` values to show it).
- Trade-offs: `Date` only at boundaries with older APIs (convert at once);
  `ZonedDateTime` for anything a person schedules; `Instant` for logs, audit and
  ordering; `PlainDate` for business dates and birthdays; store the zone id next to a
  scheduled local time, not an offset (opinion with reason: offsets change with DST
  and law); browser support: Temporal is "Limited availability" on MDN (not Baseline,
  checked 2026-12-02), so web/ code that must run in older browsers needs a polyfill
  (named generically) or `Date` with care; server code on Node.js 26 can use it.
- Performance/security/testing: create values once and reuse formatters (no numbers);
  security: no specific point beyond validating date input (Chapter 1.12; one
  sentence); testing: never read the real clock in a test (inject `now`, Section
  1.2.5), test DST start and end days and a zone east of UTC with a date change, run
  `Date` code under a fixed `TZ`.
- Terms defined: instant vs calendar value; time zone; Temporal (Instant, PlainDate,
  ZonedDateTime); `Intl.DateTimeFormat`.
- Examples: date-pitfalls.mts (run with `TZ=America/New_York`), temporal-basics.mts,
  warehouse-cutoff.mts, dst-what-ifs.mts, date-only.mts.

### 1.4.8 Guided lab: a shared money module and business dates

- Matches part-01.md section 6 row 1.4: creates acme-orders/src/domain/money.mts,
  src/domain/business-date.mts and their tests; changes src/orders/pricing.mts and
  src/orders/order.mts to use `Money` (percentage discounts now possible). Needs
  Chapter 1.2's pricing.mts and Chapter 1.3's order.mts. Nothing under acme-orders/web/
  is touched; no package.json or tsconfig change (tsconfig `lib` already has
  `esnext.temporal`, section 5).
- Steps (each with code and real output):
  (1) the problems in prose (scenarios b and e; pricing.mts says "fixed-amount
  discounts only" and order.mts "integer cents");
  (2) src/domain/money.mts with `Money`, `minorDigits`, `money`, `parseMoney`,
  `addMoney`, `roundHalfEven`, `BASIS_POINTS_PER_UNIT`, `percentOf`, `taxOf`,
  `allocate`, `formatMoney` (API below), tried with `node --input-type=module -e` as in
  Section 1.2.8 (prints a parsed amount, a tax, an allocation and two formatted
  amounts);
  (3) src/domain/money.test.mts;
  (4) src/domain/business-date.mts and its tests;
  (5) pricing.mts: `percentOffBps` and `percentOff`, `PricingPolicy.currency`,
  `Quote` with `subtotal`/`total` as `Money`, and the existing pricing tests updated
  (tsc lists every place to change: the writer shows the trimmed tsc output after the
  type change, then the updates);
  (6) order.mts: a required `currency` constructor argument validated by `money`,
  `get subtotal(): Money`, `currency` in the snapshot; tests updated;
  (7) `npm test` and `npm run typecheck` in acme-orders/ (real output; count rises from
  136, the count after Chapter 1.3, by the new tests; durations vary).
- API (prototype-verified shape, section 6; the writer may refine names and logs
  changes):
  - src/domain/money.mts: `export interface Money { readonly amountMinor: number;
    readonly currency: string }` (same shape as web/src/domain/money.ts). A module-level
    formatter cache `Map<string, Intl.NumberFormat>` keyed `locale|currency` (as in
    web/; a cache, not mutable domain state; one sentence). `minorDigits(currency)`
    from `resolvedOptions().maximumFractionDigits` (with `?? 0`: the lib types it as
    possibly `undefined`). `money(amountMinor, currency)` validates a safe integer and
    the code (Intl throws `RangeError` for a malformed one). `parseMoney(text,
    currency)` by regular expression and BigInt; rejects more fraction digits than the
    currency has, exponent forms (`"1e3"`) and results beyond the safe range, each with
    `RangeError`. `addMoney(a, b)` throws `RangeError` on a currency mismatch.
    `roundHalfEven(numerator, denominator)`, `BASIS_POINTS_PER_UNIT = 10_000` and
    `taxOf(amount, rateBps)`: same signatures and results as web/ (the Part 01 review's
    refactor note depends on it); `percentOf(amount, rateBps)` is the general form and
    `taxOf` calls it. `allocate(amount, weights)`: largest remainder with BigInt
    products, no `sort` (a loop picks the largest remaining remainder; ties to the
    earlier index), shares sum exactly; negative amounts mirrored. `formatMoney(amount,
    locale)`: same results as web/ for every safe integer, computed without a type
    assertion: format the whole part (a BigInt; `-0` for amounts between -1 and 0
    units so the minus sign survives) with `formatToParts`, take the localized
    fraction digits from formatting the remainder as a small number, and splice them
    into the `fraction` part (prototype compared with the decimal-string method over
    seven locale/currency pairs including `ar-EG` and `CLF`, 0 differences, section
    6).
  - money.test.mts (writer decides the split; at least): parse `"19.99"` USD to 1999,
    `"-0.5"` to -50, `"1500"` JPY to 1500, rejections for `"19.999"`, `"1e3"` and an
    amount above the safe range; format `"$19.99"`, `"-$0.05"`, `"-$5.00"`,
    `"¥1,500"` (JPY in en-US), `"$90,071,992,547,409.91"` for
    `Number.MAX_SAFE_INTEGER` cents, `"1.234,56 €"` in de-DE (escapes, not raw
    characters; the clinic explains why); `roundHalfEven` ties and `taxOf(usd(1000),
    825)` 82 (web/'s values); `percentOf(usd(1999), 1000)` 200; currency mismatch;
    `allocate(usd(1000), [1, 1, 1])` `[334, 333, 333]`, negative `[-334, -333, -333]`,
    `allocate(usd(5), six equal weights)` `[1, 1, 1, 1, 1, 0]`.
  - src/domain/business-date.mts: `export interface BusinessCalendar { readonly
    timeZone: string; readonly cutoff: string; readonly holidays: readonly string[] }`
    (cut-off as `"14:00"` text, holidays as ISO date strings compared with
    `includes`, SameValueZero, 1.4.3); `isBusinessDay(date: Temporal.PlainDate,
    calendar)` (Monday-Friday via `dayOfWeek <= 5`, glossed 1 = Monday, and not a
    holiday), `nextBusinessDay(date, calendar)`, `shipDate(placedAt:
    Temporal.Instant, calendar): Temporal.PlainDate` (local date and time in the
    calendar's zone; same day if a business day and before the cut-off, else the next
    business day). Pure: the instant is a parameter (Section 1.2.5); no `Temporal.Now`.
  - business-date.test.mts (prototype values, New York calendar with cut-off 14:00 and
    holiday 2026-12-25): `2026-12-01T18:59:00Z` ships `2026-12-01`,
    `2026-12-01T19:00:00Z` ships `2026-12-02`; `2026-12-01T06:00:00Z` ships
    `2026-12-01` in New York and `2026-12-02` in Tokyo (15:00 local, after the
    cut-off); `2026-12-24T20:00:00Z` ships `2026-12-28` (after cut-off, holiday,
    weekend); DST: `2026-03-09T17:59:00Z` (13:59 EDT) ships `2026-03-09` and
    `2026-03-09T18:30:00Z` (14:30 EDT) ships `2026-03-10`, where a fixed `-05:00`
    offset would have said 13:30 and shipped the same day; `2026-03-06T19:30:00Z`
    (Friday after cut-off) ships `2026-03-09`.
  - pricing.mts changes: imports from ../domain/money.mts; `Promotion` gains
    `readonly percentOffBps: number; // 1000 = 10% off, rounded half to even; 0 for none`
    (required, so tsc points at every promotion literal; a promotion applies its amount
    off, then its percentage, both may be set); `PricingPolicy` gains
    `readonly currency: string`; `percentOff(rateBps): AmountStep` subtracts
    `roundHalfEven(amountMinor * rateBps, BASIS_POINTS_PER_UNIT)`; `priceOrder` builds
    the steps with `flatMap` (glossed) and returns `Quote { subtotal: Money; total:
    Money; applied }`; the header comment "Fixed-amount discounts only" is replaced.
    `createPricer`'s log line stays `priced 1 line(s): total 5999 [SAVE5]` (it prints
    `quote.total.amountMinor`). Updated pricing tests: `currency: "USD"` and
    `percentOffBps: 0` in the fixture, `subtotal`/`total` as `Money` in the two
    deep-equal tests, `.total.amountMinor` elsewhere, plus a new test: 10% off 1999
    gives 1999 - 200 + 499 and 10% off 1005 gives 1005 - 100 + 499 (100.5 rounds half
    to even to 100; half-up would be 101). The new test's promotion is written out in
    full (no `!`, no spread of a possibly undefined array element).
  - order.mts changes: `constructor(id, tenantId, currency)` with
    `this.currency = money(0, currency).currency` (validates the code; `RangeError:
    Invalid currency code : US`), `readonly currency: string`, `get subtotal(): Money`,
    `currency` in `OrderSnapshot`; `subtotalMinor` stays (Section 1.3.8's surface).
    Tests: every `new Order(..., "acme")` gains `"USD"`; the own-keys test expects
    `["id", "tenantId", "currency"]`; a new test: a JPY order's `subtotal` is
    `{ amountMinor: 3000, currency: "JPY" }` and a bad code throws `RangeError`.
    run-plugin.test.mts gains the third argument only.
- The text says what this lab does not solve: the currency is a free string checked by
  Intl (Chapter 1.10 brands ids; a currency allow-list is a product decision); web/
  still has its own money.ts (the Part 01 review adds the refactor note, part-01.md
  section 1); holidays are a fixed list (a real calendar comes from configuration);
  `Order` still accepts lines in its own currency only by convention. Two or three
  sentences.
- Terms defined: none.

### 1.4.9 Common mistakes and debugging clinic

- New material only (core sections own: `typeof null`, falsy `0`, float `===`,
  float parse, NFD search, date-only `Date` string, symbol to string, `qty + 1`). Each
  with broken code, real output, symptom, diagnosis, fix:
  1. A test of formatted money fails although both strings look identical:
     `assert.equal(eur, "1.234,56 €")` (typed with an ordinary space) prints the
     `+ actual - expected` diff with two identical-looking lines and a caret under the
     space (probe); diagnosis: `codePoints` shows U+00A0 (no-break space); fix: write
     the expected value with escapes (`"1.234,56 €"`) or assert on
     `formatToParts` (examples/1.4/clinic-nbsp.test.mts with the fix in the same file;
     run with `node --test`, output trimmed as in the toolchain rules). In source the
     "typed" space is an ordinary space and `€` is written `€`; the failure is
     shown only through node:test's output.
  2. Numeric strings compared as strings: a CSV import compares `row.qty > row.stock`
     on text, `"10" > "9"` is `false` (probe printed `true` for `"10" < "9"`), so an
     order of 10 passes a stock of 9; fix: convert with the 1.4.3 `parseQuantity` rules
     before comparing (examples/1.4/clinic-string-compare.mts).
  3. A due date computed by adding `24 * 60 * 60 * 1000` milliseconds per day to a
     `Date` in a DST week lands an hour off and, displayed as a date at midnight
     local time, on the wrong day (writer probes with `TZ=America/New_York` around
     2026-11-01, the end of DST; drop and replace with "storing an offset instead of a
     zone id" if the output is not clear); fix: `PlainDate.add({ days })` or
     `ZonedDateTime.add({ days })` (examples/1.4/clinic-day-millis.mts).
  4. Debugging method: print the kind and exact value (`typeof`, `Object.is`, `String`
     vs `JSON.stringify`); print doubles with `toFixed(20)`; print text with
     `codePoints`; print Temporal values with `toString()` (`console.log` shows
     `Temporal.Instant {}`); check the zone (`Intl.DateTimeFormat().resolvedOptions().
     timeZone`, `TZ`) and the data versions (`process.versions.icu`, `.cldr`, `.tz`)
     when output differs between machines (examples/1.4/clinic-inspect.mts).
- Examples: clinic-nbsp.test.mts, clinic-string-compare.mts, clinic-day-millis.mts,
  clinic-inspect.mts (writer may rename; logs).
- Terms defined: none.

### 1.4.10 Exercises

- Six exercises, two per tier, in prose inside `::: exercise` callouts (no code or
  output in the section); solutions in 1.4.14, files in examples/1.4/solutions/
  (self-contained; tests run with `node --test`; a solution whose test imports it
  exports only, with any demo in a `*-demo.mts` file). Every exercise that fixes or
  extends given code names its starter file in examples/1.4/exercises/ and tells the
  reader to copy it into solutions/. Starter files are type-checked by
  typecheck:examples, run, and print the buggy behavior the Answer Key shows.
  - Guided 1 (fix): a bulk-order link handler reads `qty` from a query string and adds
    a bonus item; it orders 21 instead of 3 and accepts `"2.5"` and `""`. Fix
    `parseQuantity` (explicit conversion, integer, at least 1, `RangeError` otherwise)
    and add tests. Starter: examples/1.4/exercises/ex-quantity.mts (prints
    `ordering 21 mugs` or similar, writer probes); solution ex-quantity.mts + test.
  - Guided 2 (fix): a checkout total adds three prices parsed with `parseFloat`, applies
    8.25% tax with `Math.round` and prints a total one cent off the finance figure (the
    writer picks inputs where the float path and the integer half-even path differ by
    one cent, probes both). Rewrite with integer cents, a digit parser and half-even
    tax. Starter: examples/1.4/exercises/ex-float-total.mts; solution ex-float-total.mts
    + test.
  - Independent 1 (write): `truncateLabel(text, maxGraphemes)` that never splits a
    grapheme and appends an ellipsis (`"…"`) when it cuts, with tests covering an
    astral emoji, a ZWJ family, a flag and a combining accent; output through
    `codePoints` where needed (ex-truncate-label.mts + test). No starter.
  - Independent 2 (write): `sameValueZero(a: unknown, b: unknown): boolean` from `===`
    and `Number.isNaN`, with a table test that checks it against `[a].includes(b)` for
    `NaN`, `0`/`-0`, `"1"`/`1`, `null`/`undefined` and two equal-looking objects
    (ex-same-value-zero.mts + test). No starter.
  - Challenge 1 (extend): a delivery-window function written with `Date` and a fixed
    `-05:00` offset gives windows an hour off after DST starts. Rewrite it with Temporal
    so it returns `ZonedDateTime` strings "within 3 business days, by 17:00 local", with
    tests across 2026-03-08 and 2026-11-01. Starter:
    examples/1.4/exercises/ex-delivery-window.mts (prints the wrong window, writer
    probes); solution ex-delivery-window.mts + test (+ demo file if needed).
  - Challenge 2 (extend): a 10% order discount split across lines by rounding each
    line separately; the lines' discounts sum to one cent more than the order's
    half-even discount. Extend with largest-remainder allocation so the shares sum
    exactly, with tests for the sum invariant and a negative (refund) case. Starter:
    examples/1.4/exercises/ex-allocate-discount.mts (prints both sums); solution
    ex-allocate-discount.mts + test (self-contained copies of `roundHalfEven` and the
    allocation; no `sort`).
- Exercise solution notes for 1.4.14 are recorded in this plan by the 1.4.10 writer
  (each solution probed with a throwaway run; starter files kept).

### 1.4.11 Interview questions

- 10 questions in `::: interview` callouts: bold numbered question, model answer, one
  follow-up question; follow-up answers (2-3 sentences) in 1.4.14. Ceiling 1,000
  prose words including the heading and the "Follow-up notes" line. Length plan
  (decision 2026-12-01 "Section 1.2.11 word budget"; 1.3.11 landed at 944 with this
  plan): question text at most 12 words, model answers 72-78 words, follow-ups at most
  6 words, so ten callouts total about 940-980 words. Questions:
  1. Why does `typeof null` return "object"?
  2. `==`, `===` and `Object.is`: how do they differ?
  3. How does JavaScript convert an object to a primitive?
  4. Why is `0.1 + 0.2` not `0.3`?
  5. When would you use BigInt instead of number?
  6. How should an application store and round money?
  7. How do you split an amount without losing a cent?
  8. Why can one visible character have a length of 2?
  9. How do you store instants, dates and local times?
  10. How do time zones and DST break date arithmetic?
- No new examples; answers cite the chapter's example files by name. Follow-up notes
  for 1.4.14 are recorded in this plan under "Interview follow-up notes".

### 1.4.12 Self-check quiz

- 9 numbered short-answer questions, no answers here. 3 "what does this print"
  questions with code in examples/1.4/quiz/: q1-coercion.mts (`"5" + 1`, `"5" - 1`,
  `[] == false` and `null == 0` through `unknown`-typed helpers, and
  `Boolean("0")`); q4-numbers.mts (`0.1 + 0.2 === 0.3`, `(1.005).toFixed(2)`,
  `Number.MAX_SAFE_INTEGER + 2`, `7n / 2n`); q8-temporal.mts (`2026-01-31` plus one
  month; New York 2026-03-07T12:00 plus `{ days: 1 }` and plus `{ hours: 24 }`).
  Shown without output; real output and answer notes recorded in this plan under
  "Quiz answer notes". Other questions: `Object.is(-0, 0)` and `[NaN].includes(NaN)`;
  half-even of 82.5 and 83.5 (minor units); `"café".length` and what NFC does;
  why `JSON.stringify` skips a symbol-keyed property; how many fraction digits Intl
  uses for JPY and BHD; why store a zone id and not an offset.

### 1.4.13 Summary, cheat sheet and further reading

- Summary paragraph of 1.4.2-1.4.8.
- Cheat sheet: one runnable, type-checked file examples/1.4/cheat-sheet.mts whose
  comments state the rules (`typeof null` is `"object"`; `===` by default, `== null`
  as the one idiom, `Object.is` for `NaN`/`-0`, `includes` uses SameValueZero; convert
  explicitly at boundaries; doubles are exact for safe integers only; BigInt for ids
  and exact products; money in minor units with a named rounding policy and
  largest-remainder splits; `length` counts code units, `Intl.Segmenter` counts
  graphemes, normalize to NFC; instants in UTC, calendar values as plain dates and
  times, zone ids not offsets, `days` not `24 hours`), with real output. It copies (not
  imports) any helper it needs from earlier files.
- Further reading (fetch each on the day; list only pages that load; at most eight
  bullets; official docs and primary sources only): MDN "Equality comparisons and
  sameness"; MDN "JavaScript data types and data structures"; MDN `BigInt` (or
  `Number.isSafeInteger`); MDN `Intl.NumberFormat()` constructor (`roundingMode`);
  MDN `String` (UTF-16 characters, Unicode code points, and grapheme clusters) and
  `Intl.Segmenter`; MDN `Temporal`; the Temporal documentation
  (tc39.es/proposal-temporal/docs/); Node.js "Internationalization support"
  (nodejs.org/api/intl.html). URLs in section 6.

### 1.4.14 Answer Key

- 700-770 prose words: 9 quiz answers with explanations (quiz files re-run, output
  must match the plan notes), all six exercise solutions with real output (files in
  examples/1.4/solutions/; the four starters named), 10 interview follow-up answers of
  2-3 sentences each. Insert code and output by script from the files and real runs.
  Six solutions with four starters will not fit in full: show each solution's key
  lines with a `// excerpt:` header that is a verbatim substring of the file, and the
  filtered `node --test` output; say the full files are in examples/1.4/solutions/
  (decision 2026-12-02, 1.3.14).

## 2. Terms

Owned by this chapter (part-01.md section 3), with the defining section:

| Term | Section |
| --- | --- |
| primitive types (seven) in depth: number, bigint, string, boolean, symbol, `null`, `undefined` | 1.4.2 |
| `typeof` | 1.4.2 |
| symbol (`Symbol`; well-known symbols) | 1.4.2 |
| type coercion (JavaScript sense; ToPrimitive, ToNumber, ToString) | 1.4.3 |
| `Symbol.toPrimitive` | 1.4.3 |
| equality: `==`, `===`, `Object.is`, SameValueZero | 1.4.3 |
| IEEE 754 double | 1.4.4 |
| `Number.isSafeInteger` (and `Number.MAX_SAFE_INTEGER`) | 1.4.4 |
| BigInt | 1.4.4 |
| minor units | 1.4.5 |
| rounding policy (half-even and others) | 1.4.5 |
| `Intl.NumberFormat` | 1.4.5 |
| UTF-16 code unit, code point, grapheme cluster | 1.4.6 |
| `Intl.Segmenter` | 1.4.6 |
| normalization (Unicode, `normalize`) | 1.4.6 |
| instant vs calendar value | 1.4.7 |
| time zone | 1.4.7 |
| Temporal (Instant, PlainDate, ZonedDateTime) | 1.4.7 |
| `Intl.DateTimeFormat` | 1.4.7 |

"symbol" is listed separately because part-01.md section 3 says Chapter 1.5 may
mention "1.4 (`Symbol` itself)", so 1.4 defines it inside the primitive-types topic.
Additional glossary rows allowed (writer decides and logs): truthy/falsy (1.4.3),
largest-remainder allocation (1.4.5), basis point (1.4.5), well-known symbol (inside
the symbol row or its own, 1.4.2). Glossed inline, no rows: wrapper object, hint,
OrdinaryToPrimitive, `Number.isNaN`, `-0`, `Number.EPSILON`, `Infinity`/`NaN`,
`toFixed`, ISO 4217, locale, ICU, CLDR, `formatToParts`, `roundingMode`, surrogate
pair, combining mark, ZWJ, `isWellFormed`, UTF-8, `Intl.Collator`, epoch, UTC, ISO 8601,
offset, DST, `Date`, `Temporal.PlainTime`, `Temporal.PlainDateTime`,
`Temporal.Duration`, disambiguation, overflow, `Temporal.Now`, business day, cutoff,
`flatMap`, `codePoints` helper.

Glossary handling: the 1.1.2 row "primitive value" keeps its definition and gains "see
Section 1.4.2 for each type"; the 2.8.6 row "coercion" is not edited (the Part 01 review
renames it "coercion (schema sense)"); the 1.1.7 row "node:assert/strict" already
describes `Object.is` and is unchanged. Part 02 book text is not changed now; the Part
01 review turns "Chapter 1.4" citations in book/02-react/ into section references
(part-01.md section 1).

Cross-referenced, not redefined: primitive vs object value (Section 1.1.2); `in`
(Section 1.1.3); node:test, node:assert/strict, `Number.isInteger`, regular expression
(Section 1.1.7); higher-order function (Section 1.2.2); pure function, injected clock
(Section 1.2.5); `pipe`, currying, `AmountStep` (Sections 1.2.6, 1.2.8); the pricing
lab (Section 1.2.8); prototypes and `Object.prototype` (Section 1.3.3); classes and
`#x` (Sections 1.3.4-1.3.5); immutability (Section 1.3.6); trap keys as strings or
symbols (Section 1.3.7); the `Order` class and plugins (Section 1.3.8); falsy `0` in
JSX (Section 2.1.3); `Intl.NumberFormat` and the decimal string (Section 2.1.7);
`Object.is` in React (Section 2.3.3); `roundHalfEven`/`taxOf` in web/ (Section 2.3.6, the
first Part 02 section that shows them, grep 2026-12-02); schema coercion (Section
2.8.6); formatter cost (Section 2.10.9). Forward: iterables, spread over strings,
`Symbol.iterator`, `sort`, `Map`/`Set` (Chapter 1.5); `finally`, error classes
(Chapter 1.7); `any`, narrowing, literal types, branded ids (Chapter 1.10); template
literal types, generics (Chapter 1.11); runtime validation (Chapter 1.12).

Not used at all: generator functions, iterator helpers, `sort`/`toSorted` in code,
`Object.groupBy`, promises, `async`/`await`, `finally`, `WeakMap`/`WeakRef`,
`class X extends Error`, any generic declaration, `as` (other than `as const`), `!`,
`satisfies`, `keyof`, overloads, enums, namespaces, `declare`, decorators, parameter
properties, `Temporal.Now` output, `Date.prototype.toTemporalInstant` (TS2550 in
TypeScript 6.0.3, probe), `JSON.parse` reviver context, Zod.

## 3. Lab

Matches part-01.md section 6, row 1.4 (creates src/domain/money.mts,
src/domain/business-date.mts + tests; changes pricing.mts and order.mts to use Money;
percentage discounts now possible; needs 1.2, 1.3). Needs from earlier:
acme-orders/package.json scripts `test` (tsx; glob `{src,web}/**/*.test.*` already
matches src/domain/) and `typecheck` (`tsc` over `src/**/*.mts`, then `tsc -p web`);
the node:test conventions of Section 1.1.7; src/lib/pipe.mts (`AmountStep`) and
src/orders/pricing.mts (Section 1.2.8); src/orders/order.mts, order.test.mts and
run-plugin.test.mts (Section 1.3.8). No install. No package.json, tsconfig.json or web/
change: acme-orders/tsconfig.json has had `"lib": ["es2024", "esnext.temporal"]` since
the project setup (course/decisions.md 2026-11-17), web/tsconfig.json and
examples/tsconfig.json too, and TypeScript 6.0.3 types `Temporal` from it (probe).

Creates in acme-orders/:
- src/domain/money.mts (section 1, 1.4.8). Header comment
  `// file: acme-orders/src/domain/money.mts`.
- src/domain/money.test.mts.
- src/domain/business-date.mts and src/domain/business-date.test.mts.

Changes: src/orders/pricing.mts, src/orders/pricing.test.mts, src/orders/order.mts,
src/orders/order.test.mts, src/orders/run-plugin.test.mts (section 1, 1.4.8).

Clarifications (not deviations):
- Exact formatting without a type assertion: web/src/domain/money.ts passes a decimal
  string with `as Intl.StringNumericLiteral`; part-01.md section 4 forbids `as` before
  Chapter 1.10, and TypeScript 6.0.3 accepts neither a `string` nor any computed
  template (`${bigint}.${bigint}`, `${number}e-${number}`, probes: TS2322) where the
  lib wants `` `${number}` ``. The lab's `formatMoney` therefore splices exact digits
  into `formatToParts` output (section 1, 1.4.8), giving the same strings as web/ for
  every safe integer (prototype comparison, section 6). `Number` division is not used
  because it is wrong above about 2^51 minor units (probe). The Part 01 review's
  refactor note may choose either implementation for web/.
- The Part plan says "BigInt"; the lab uses BigInt inside `parseMoney`,
  `roundHalfEven`, `allocate` and `formatMoney` (exact intermediate values) while
  `Money.amountMinor` stays a safe-integer `number`, the shape web/ already uses.
- Changing `Order`'s constructor to take a currency is a breaking change to three test
  files; the lab shows tsc's TS2554 list (writer probes the exact text) as the way to
  find every caller. `subtotalMinor` stays so Chapter 1.9's cache and Chapter 1.10's
  changes keep their planned surface (chapter-1.3.md section 3).

Prototype (section 6) ended with `npm test` 143 tests (136 + 7) and both typecheck
commands passing; the real lab will add more tests (the writer counts them).
`npm test` and `npm run typecheck` must pass in acme-orders/; `npm run
typecheck:examples` and `node scripts/check-book.mjs` at the root. acme-orders/README.md
unchanged unless the writer adds one line naming src/domain/ (logged).

## 4. Word budget

6,650 prose words (part-01.md section 7: 6,600 for 1.4; within 10%). Core sections
1.4.2-1.4.7 total 3,070 (460, 560, 480, 540, 470, 560); 1.4.1 420; lab 540; clinic
340; exercises 240; interview 1,000 (10 questions, 72-78-word answers, short questions
and follow-ups); quiz 140; summary 200; Answer Key 700 (floor; ceiling 770). Per-section
budgets in section 1 are ceilings, with 10-20 words of slack left by each writer, so the
chapter should land near 6,450-6,550. The chapter must land within 5,500-7,000 and
within 10% of 6,600 (5,940-7,000). The lab is 40 words above 1.3's because it creates
two modules and changes two; 1.4.1 is 30 words below 1.3's.

## 5. Versions (`::: version` box in 1.4.1)

From course/versions.md (part-01.md section 8): Node.js 26.14.0, TypeScript 6.0.3,
@types/node 26.6.6, tsx 4.23.15 (acme-orders `npm test` only). Plus the data versions
Intl and Temporal output depends on, read from `process.versions` on Node.js 26.14.0
(probe 2026-12-02; recorded in course/versions.md "Runtime facts" by this plan): ICU
78.3, CLDR 48.0, Unicode 17.0, time zone data 2026e. Node.js builds include full ICU
by default (nodejs.org/api/intl.html, `--with-intl=full-icu (default)`).

Version notes inside sections (each a `::: version` callout or a sentence inside the
box; the writer checks each source again on the day):

- Temporal (1.4.7): "Temporal API is now enabled by default in Node.js 26"
  (nodejs.org/en/blog/release/v26.0.0, fetched 2026-12-02); TC39 Stage 4 (March 2026
  meeting) with expected publication year 2027 (tc39/proposals finished-proposals.md,
  fetched 2026-12-02), so the spec text lives at tc39.es/proposal-temporal until
  ECMAScript 2027; MDN marks it "Limited availability" (not Baseline) on 2026-12-02.
  TypeScript 6.0.3 types it through `lib: ["esnext.temporal"]`, which lacks
  `Date.prototype.toTemporalInstant` (TS2550) though Node.js 26.14.0 has it.
- `Intl.NumberFormat` `roundingMode` (1.4.5): ECMA-402 "Intl.NumberFormat v3",
  expected publication 2023 (tc39/proposals ecma402/finished-proposals.md).
- `Intl.Segmenter` (1.4.6): ECMA-402 2022; `isWellFormed`/`toWellFormed`: ES2024
  ("Well-Formed Unicode Strings", finished-proposals.md).
- BigInt (1.4.4): ES2020 (finished-proposals.md).
- Intl output (1.4.5, 1.4.7): depends on ICU/CLDR; another Node.js version or a
  browser may print different spaces or symbols ("Node.js 26.14.0 prints").

No new rows in the course/versions.md tables; one line added under "Runtime facts".

## 6. Verification notes

Checked on 2026-12-02 (Node.js 26.14.0 via `source /opt/nvm/nvm.sh && nvm use 26`,
V8 14.6.202.34-node.58, ICU 78.3, CLDR 48.0, Unicode 17.0, tz 2026e, TypeScript
6.0.3, tsx 4.23.15; probes in a temporary examples/zz-probe/ (type-checked by
examples/tsconfig.json) and acme-orders/src/, all deleted afterwards; the machine's
zone is UTC, `TZ` unset):

- Primitives: `typeof` row printed `number bigint string boolean symbol undefined
  object object object function`; `Symbol(orderId) orderId false true` for
  `toString`, `description`, two `Symbol("a")`, two `Symbol.for("a")`; symbol key:
  `[ 'id' ] {"id":"A-1"} 7 [ Symbol(orderId) ]` and `{ id: 'A-1', Symbol(orderId): 7
  }`; `JSON.stringify({ a: undefined, b: null })` `{"b":null}`;
  `Object.prototype.toString.call(null)` `[object Null]`; `typeof new
  String("abc")` `object`. `` `${sym}` `` and `sym + ""` threw `TypeError: Cannot
  convert a Symbol value to a string`; tsc: TS2731 and TS2469 (texts in 1.4.2).
- Coercion: `qty + 1` `21`, `Number(qty) + 1` `3`, `+qty + 1` `3`; ToNumber row `0 12
  NaN 12 0 NaN 1 26 1000 NaN 19.99`; ToString row `null 1,2 [object Object]  0 0`
  (two spaces: `String([])` is empty); ToBoolean row `false true false false true
  true false true`. valueOf/toString order and `Symbol.toPrimitive` hints as in 1.4.3;
  `loose(u, 5)` called `valueOf` (default hint). `JSON.stringify({ n: NaN, i:
  Infinity, z: -0 })` `{"n":null,"i":null,"z":0}`. tsc: TS2367 (`qty == 2`, `qty ===
  2`), TS2362 (`qty * 2`), TS2365 (`[] + {}`), no error for `qty + 1` or `null ==
  undefined`; TS2845 for `NaN === NaN`; TS2872 for `!!"false"`; TS2367 for `===`
  between two different string literals.
- Equality: the `==` row and `Object.is` row as in 1.4.3; `[NaN].includes(NaN)` `true`,
  `indexOf` `-1`, `[-0].includes(0)` `true`; `Map` key `-0` read with `0` `zero`, keys
  `[ 0 ]`; `new Set([NaN, NaN]).size` `1`; `1 / -0` `-Infinity`; `Math.round(-0.4)`
  `-0`; `(-0).toString()` and `JSON.stringify(-0)` `0`; `"10" < "9"` `true`;
  `[10, 9, 1].sort()` `[ 1, 10, 9 ]` (named only); `assert.equal(-0, 0)` threw
  `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:`;
  `assert.equal(NaN, NaN)` passed.
- Numbers: as listed in 1.4.4; also `Math.round(2.5)` `3`, `Math.round(-2.5)` `-2`,
  `Math.round(0.5)` `1`, `(2.5).toFixed(0)` `3`, `(1.45).toFixed(1)` `1.4`; `Math.trunc(-2.7)`
  `-2`, `Math.floor(-2.7)` `-3`, `Math.ceil(-2.2)` `-2`; `0.1 + 0.7`
  `0.7999999999999999`; `typeof Math.sumPrecise` `undefined` (not in Node.js 26.14.0;
  ES2026 per finished-proposals.md; not used); `JSON.parse` of 9007199254740993 gives
  `9007199254740992`; `BigInt(JSON.parse('{"id": "9007199254740993"}').id)`
  `9007199254740993n`.
- Money: currency digits as in 1.4.5 (`HUF:0/0 ISK:0/0 IDR:0/0 TWD:2/2 CLP:0/0
  UYW:4/4 XXX:2/2` too); `RangeError: Invalid currency code : US`; `"ABC"` formats as
  `ABC 1.00`; no currency: `TypeError: Currency code is required with currency
  style.`; `$1,234.50`, `format("1234.565")` `$1,234.57`, `format("1234.575")`
  `$1,234.58`, `format(1234.565)` `$1,234.57`, `format(-5)` `-$5.00`, a 17-digit
  decimal string formats exactly; `halfEven`: `"0.125"` `$0.12`, `"0.135"` `$0.14`,
  `0.125` `$0.12`, `"2.345"` `$2.34` (default `$2.35`), default `"0.125"` `$0.13`;
  `resolvedOptions().roundingMode` `halfEven` / `halfExpand`; locale outputs with code
  points: de-DE `1.234.567,89 €`, fr-FR `1 234 567,89 €`,
  ja-JP `￥1,234,568`, en-IN `€12,34,567.89`, ar-EG uses Arabic-Indic digits
  and U+200F, de-CH `EUR 1'234'567.89`; `currencyDisplay: "code"` `USD 12.00`;
  accounting `($5.00)`; `formatToParts(-1234.5)` gives `minusSign`, `currency`,
  `integer`, `group`, `integer`, `decimal`, `fraction`; BigInt formats exactly
  (`$12,345,678,901,234,567,890.00`); `Intl.supportedValuesOf("currency").length` 162,
  `("timeZone")` 418. Number vs decimal string: 7,200 of 20,000 amounts just below 2^53
  differ, 0 of 20,000 below 2^51, 2^50 and 2^47. TypeScript accepts string literals
  and `` `${n}` `` (n: number) for `format`, rejects `string` (TS2769) and computed
  templates (TS2322); `roundingMode` type-checks under lib es2024.
- Strings: as listed in 1.4.6; also `toWellFormed() === original` `false` for the cut
  string; `encodeURIComponent` of the uncut 7 code units printed
  `Gift%20%F0%9F%8E%81`; `"ß".toUpperCase()` `SS` (length 2); `"Å" ===
  "Å"` false, equal after NFC; `Intl.Collator("de", { sensitivity: "base" })`
  compares `a` and `ä` as 0; Swedish collator puts `ä` after `z` (1); TypeScript: lib
  es2024 has `isWellFormed`/`toWellFormed`, es2022 `Intl.Segmenter` (no errors).
- Dates: as listed in 1.4.7; also `new Date("2026-03-08")` and
  `new Date("2026-03-08T00:00")` both `2026-03-08T00:00:00.000Z` in UTC;
  `TZ=America/New_York`: `new Date(2026, 2, 8, 2, 30)` printed `Sun Mar 08 2026
  03:30:00 GMT-0400 (Eastern Daylight Time)`; setting `process.env.TZ` inside the
  process also changes `Date` (not used; the command prefix is clearer);
  `Temporal.Instant.from("2026-12-24T00:00:00Z")` round-trips through `Date`;
  `PlainDate.from("2026-12-24").toZonedDateTime({ timeZone: "Asia/Tokyo",
  plainTime: "14:00" }).toInstant()` `2026-12-24T05:00:00Z`; `dayOfWeek` of
  2026-12-26 `6`; `daysInMonth` 31; `inLeapYear` false; `PlainDate` `since` days 23;
  `Temporal.Duration.from({ hours: 25 })` `PT25H`; `PT1H30M` total minutes 90; Paris
  `ZonedDateTime` `toInstant()` `2026-12-24T08:15:00Z`, `withTimeZone("UTC")`
  `2026-12-24T08:15:00+00:00[UTC]`; `console.log` of an Instant / ZonedDateTime
  printed `Temporal.Instant {}` / `Temporal.ZonedDateTime {}`;
  `Temporal.Now.timeZoneId()` `UTC`. `Intl.DateTimeFormat("en-GB", { dateStyle:
  "full", timeStyle: "short", timeZone: "Asia/Tokyo" })` formatted the instant (as a
  `Date`) as `Sunday, 8 March 2026 at 15:30`; with a `PlainDate` it printed `Saturday,
  31 January 2026` at run time but tsc reported TS2345 (`Argument of type 'PlainDate'
  is not assignable to parameter of type 'number | Date | undefined'.`). Temporal error
  texts start with `Temporal error:` (V8's implementation); quote them exactly.
- Lab prototype (the API in 1.4.8, written in acme-orders/src/ then deleted, files
  restored with `git checkout`): money.test.mts 4 tests, business-date.test.mts 1
  test (8 assertions), one new pricing test, one new order test: `npm test` 143 tests
  passed (baseline 136 after Chapter 1.3), `npm run typecheck` exit 0, tsx runs
  Temporal. The prototype's `formatMoney` matched the decimal-string method for 0, 5,
  -5, 1999, -1999, 100, -100, ±(2^53 - 1), 123456789 and 1 in en-US USD, de-DE EUR,
  ja-JP JPY, ar-EG BHD, fr-FR EUR, en-IN USD and es-CL CLF (0 differences);
  `formatMoney(-5 cents)` `-$0.05`, `MAX_SAFE_INTEGER` cents
  `$90,071,992,547,409.91`. The prototype used `sort` in `allocate` and `!` in a test;
  the book version must not (section 1). Its first business-date expectation (Tokyo
  shipping `2026-12-03` for `2026-12-01T19:00:00Z`) was wrong: that instant is 04:00 on
  12-02 in Tokyo, before the cut-off, so it ships `2026-12-02`; the plan's values are
  the corrected, passing ones.
- Sources fetched (HTTP 200) on 2026-12-02: MDN (https://developer.mozilla.org/en-US/
  docs/Web/JavaScript/...) Reference/Operators/typeof, Data_structures,
  Guide/Equality_comparisons_and_sameness, Reference/Global_Objects/Object/is,
  .../Symbol/toPrimitive, .../BigInt, .../Number/isSafeInteger, .../String,
  .../String/normalize, .../Intl/NumberFormat/NumberFormat (documents `roundingMode`
  with `halfEven`), .../Intl/Segmenter, .../Intl/DateTimeFormat, .../Date,
  .../Temporal ("Limited availability"), .../Temporal/Instant, .../Temporal/PlainDate,
  .../Temporal/ZonedDateTime; https://nodejs.org/api/intl.html (full-icu default);
  https://nodejs.org/en/blog/release/v26.0.0 ("Temporal API is now enabled by default
  in Node.js 26"); https://tc39.es/ecma262/ (ECMAScript 2027 draft; anchors
  `sec-toprimitive`, `sec-ordinarytoprimitive`, `sec-tonumber`, `sec-tostring`,
  `sec-toboolean`, `sec-islooselyequal`, `sec-isstrictlyequal`, `sec-samevalue`,
  `sec-samevaluezero`, `sec-typeof-operator`,
  `sec-applystringornumericbinaryoperator`, `sec-stringtonumber`,
  `sec-ecmascript-language-types-number-type`, `sec-ecmascript-language-types-bigint-type`,
  `sec-ecmascript-language-types-string-type`, `sec-ecmascript-language-types-symbol-type`,
  `sec-symbol.toprimitive`, `sec-number.issafeinteger`, `sec-string.prototype.normalize`,
  `sec-date-time-string-format`; it has no Temporal clauses yet);
  https://tc39.es/proposal-temporal/ and /docs/; https://v8.dev/features/bigint;
  https://www.typescriptlang.org/tsconfig/#lib; tc39/proposals finished-proposals.md and
  ecma402/finished-proposals.md (raw.githubusercontent.com); CLDR release-48
  supplementalData.xml (currency digits). Not reachable: www.six-group.com (ISO 4217
  list, HTTP 403 from the session's proxy).

Not verified yet (the writer checks on the day and logs; if unverifiable, state it as
unverified or drop it):

- ISO 4217 minor-unit digits for HUF and IDR (expected 2; source unreachable).
- Exact messages: `typeof`-null property read (`Cannot read properties of null
  (reading 'id')` expected), BigInt/number mixing through `unknown`, TS2554 text for
  the `Order` constructor change, the DST due-date clinic (1.4.9 item 3), each
  exercise starter's printed bug.
- A TC39 decimal proposal's current stage (1.4.4 trade-offs), named only if verified.
- MDN BigInt page's statement on performance or timing side channels (1.4.4), named
  only if the page says it.
- Whether a symbol-keyed property survives `structuredClone` (1.4.2 what-if; optional).

## 7. Notes recorded by section writers

(Exercise solution notes (1.4.10), interview follow-up notes (1.4.11) and quiz answer
notes (1.4.12) are added here by their writers.)

### Exercise solution notes (1.4.10)

Each solution was probed on 2026-12-02 with Node.js 26.14.0 using throwaway files under
examples/1.4/solutions/ (deleted afterwards); `npm run typecheck:examples` passed with
them and with the four starters in place. The 1.4.14 writer recreates and reruns them
(each file starts with `// file: examples/1.4/solutions/<name>`; every solution module
only exports, demos live in `*-demo.mts`, tests never import a demo). Write every
non-ASCII character in source as an escape (`"\u2026"`, `"\u200D"`, `"\u0308"`) and
check the file on disk with `LC_ALL=C grep -P '[^\x00-\x7F]'` (a heredoc turned the
escapes into raw characters during the probe). Starters (kept, type-checked, run twice
with identical output; each starts with a "Starter for the exercise ..." comment; no
output depends on `TZ`, checked with `TZ=Asia/Tokyo`):

```text
$ node examples/1.4/exercises/ex-quantity.mts
qty=2    ordering 21 mugs
qty=2.5  ordering 2.51 mugs
qty=     ordering 1 mugs
$ node examples/1.4/exercises/ex-float-total.mts
subtotal 50.00 tax 4.13
total 54.13
$ node examples/1.4/exercises/ex-delivery-window.mts
2026-03-05T15:00:00Z -> Mar 10, 2026, 6:00 PM
2026-10-29T15:00:00Z -> Nov 3, 2026, 5:00 PM
$ node examples/1.4/exercises/ex-allocate-discount.mts
order discount 524
line discounts [ 200, 200, 125 ] sum 525
```

Starter shapes: ex-quantity.mts has `BONUS = 1`, `parseQuantity(text: string):
string` returning `text.trim()`, a loop over `["qty=2", "qty=2.5", "qty="]` with
`URLSearchParams` and `${quantity + BONUS}` (string concatenation). ex-float-total.mts
has `TAX_RATE = 0.0825`, prices `["24.95", "24.95", "0.10"]` summed with
`Number.parseFloat`, `tax = Math.round(subtotal * TAX_RATE * 100) / 100`, a comment
"finance's report says 54.12" (exact tax 412.5 cents: a tie). ex-delivery-window.mts
has `DAY_MS`, `NEW_YORK_OFFSET = "-05:00"`, `deliveryDeadline(placedAt: Date): Date`
(adds `DAY_MS` until three weekdays by `getUTCDay`, then `new
Date(`${date}T17:00:00${NEW_YORK_OFFSET}`)`), printed through an en-US
`Intl.DateTimeFormat` with `timeZone: "America/New_York"` (output is plain ASCII on
Node.js 26.14.0: an ordinary space before PM, checked). ex-allocate-discount.mts has a
copy of `roundHalfEven` (Section 1.4.5), `sum`, lines `[1995, 1995, 1250]`, `rateBps =
1000`; per-line half-even 199.5 rounds to 200 twice, order 524.0.

- Guided 1, ex-quantity.mts + ex-quantity.test.mts + ex-quantity-demo.mts: exported
  `parseQuantity(text: string): number`: trim; `""` throws `RangeError("quantity is
  missing")`; `Number(trimmed)`; unless `Number.isSafeInteger(value) && value >= 1`
  throws `` RangeError(`not a positive whole quantity: "${text}"`) `` (isSafeInteger
  also rejects NaN). Demo (same loop as the starter, try/catch, `String(error)`):
  ```text
  qty=2    ordering 3 mugs
  qty=2.5  RangeError: not a positive whole quantity: "2.5"
  qty=     RangeError: quantity is missing
  ```
  Tests: `"2"` gives 2, `" 3 "` gives 3, `parseQuantity("2") + 1` is 3; each of `""`,
  `"  "`, `"2.5"`, `"0"`, `"-1"`, `"12px"`, `"1e3x"` throws `RangeError` (message
  argument `JSON.stringify(text)`). 2 passed. Known gap: `"1e3"` and `"0x10"` pass
  (`Number` reads them); the Answer Key may name it in one clause.
- Guided 2, ex-float-total.mts + test + demo: `TAX_BPS = 825`; exported
  `parseCents(text)` with `/^(\d+)(?:\.(\d{1,2}))?$/`, `[, whole = "", fraction = ""]`,
  `Number(whole + fraction.padEnd(2, "0"))`, safe-integer check, `RangeError(`not a
  price: "${text}"`)`; private copy of `roundHalfEven`; exported `interface Totals {
  readonly subtotal; readonly tax; readonly total }` (numbers, cents) and
  `checkoutTotals(prices: readonly string[]): Totals` (tax `roundHalfEven(subtotal *
  TAX_BPS, 10_000)`). Demo prints with an en-US USD `Intl.NumberFormat` of `cents /
  100`:
  ```text
  subtotal $50.00 tax $4.12
  total $54.12
  ```
  Tests: `parseCents` of "24.95" 2495, "0.1" 10, "19.99" 1999 (comment: `parseFloat *
  100` gives 1998.99...; `Number.parseFloat("19.99") * 100` printed
  `1998.9999999999998`); `""`, `"1.999"`, `"-1.00"`, `"1,50"`, `"$5"` throw;
  `checkoutTotals(["24.95", "24.95", "0.10"])` deep-equals `{ subtotal: 5000, tax:
  412, total: 5412 }`. 2 passed.
- Independent 1, ex-truncate-label.mts + test + demo: a module-level
  `Intl.Segmenter("en", { granularity: "grapheme" })`, `ELLIPSIS = "\u2026"`; exported
  `truncateLabel(text, maxGraphemes)`: `RangeError(`bad maximum: ...`)` unless a safe
  integer >= 1; collect segments with `for...of` (iterable gloss, Chapter 1.5); return
  `text` if it fits, else the first `maxGraphemes - 1` graphemes joined plus the
  ellipsis (the ellipsis counts toward the maximum). Also exports a copy of
  `codePoints` (Section 1.4.6). Demo: label `` `Gift ${family} set` `` (family =
  `"\u{1F468}\u200D\u{1F469}\u200D\u{1F467}"`), `truncateLabel(label, 7)`, prints
  `label.length, cut.length, codePoints(cut.slice(5))`, then `truncateLabel("Mug", 7)`:
  ```text
  17 14 U+1F468 U+200D U+1F469 U+200D U+1F467 U+2026
  Mug
  ```
  Tests (max 3, compared through `codePoints`, plus `isWellFormed()`): `ab` + gift
  (`"\u{1F381}"`) + `cd` gives `ab\u2026`; `a` + gift + `cd` gives `a${gift}\u2026`;
  `a` + family + `bc` keeps the whole family; two flags (`"\u{1F1E9}\u{1F1EA}"` each)
  + `xy` keeps both flags; `"Ze\u0308ra Mug"` gives `"Ze\u0308\u2026"` (a code-point
  cut would drop the mark); `"Mug"` and `"Zoe\u0308"` at 3 come back unchanged; max 0
  throws `RangeError`. 3 passed.
- Independent 2, ex-same-value-zero.mts + test (no demo): exported
  `sameValueZero(a: unknown, b: unknown): boolean`: if both `typeof` "number" and both
  `Number.isNaN`, `true`; else `a === b`. Test table typed `readonly (readonly
  [unknown, unknown, boolean])[]`: NaN/NaN true, 0/-0 true, "1"/1 false,
  null/undefined false, two `{ id: "A-1" }` literals false, one object with itself
  true, `0n`/`-0n` true; each row checks both `sameValueZero(a, b)` and
  `[a].includes(b)`. Second test: `const nan: number = Number.NaN` (avoids TS2845);
  `nan === nan` false, `sameValueZero(nan, nan)` true, `Object.is(0, -0)` false,
  `sameValueZero(0, -0)` true. 2 passed.
- Challenge 1, ex-delivery-window.mts + test + demo: `BUSINESS_DAYS = 3`, `DEADLINE =
  Temporal.PlainTime.from("17:00")`; `addBusinessDays(date: Temporal.PlainDate, days)`
  loops `next.add({ days: 1 })` and counts `dayOfWeek <= 5`; exported
  `deliveryDeadline(placedAt: Temporal.Instant, timeZone: string): string` takes
  `placedAt.toZonedDateTimeISO(timeZone).toPlainDate()`, adds the days and returns
  `day.toZonedDateTime({ timeZone, plainTime: DEADLINE }).toString()` (TypeScript
  6.0.3's lib accepts this options form). Demo:
  ```text
  2026-03-05T15:00:00Z -> 2026-03-10T17:00:00-04:00[America/New_York]
  2026-10-29T15:00:00Z -> 2026-11-03T17:00:00-05:00[America/New_York]
  ```
  Tests: the two lines above; `"2026-03-07T02:00:00Z"` (Friday 21:00 in New York)
  gives `2026-03-11T17:00:00-04:00[America/New_York]`; zone `"Mars/Base"` throws
  `RangeError`. 3 passed. Weekdays only (no holiday list), as the exercise says; the
  lab's `nextBusinessDay` adds holidays.
- Challenge 2, ex-allocate-discount.mts + test + demo: the starter's `roundHalfEven`
  (exported), `allocate(total, weights)` copied verbatim from
  examples/1.4/money-round.mts (largest remainder, ties to the earlier line, negative
  totals by flipping signs with `0 - share`, no `sort`), and exported
  `lineDiscounts(lines, rateBps)` = `allocate(roundHalfEven(sum * rateBps, 10_000),
  lines)`. Demo:
  ```text
  order discount 524
  line discounts [ 200, 199, 125 ] sum 524
  refund [ -200, -199, -125 ]
  ```
  Tests: `lineDiscounts([1995, 1995, 1250], 1000)` deep-equals `[200, 199, 125]` and
  sums to 524; for totals -1000 to 1000 step 7, `allocate(total, [3, 1, 1])` sums to
  `total`; `allocate(-524, lines)` is `[-200, -199, -125]`; weights `[0, 0]` throw
  `RangeError`. 3 passed.

### Interview follow-up notes (1.4.11)

Recorded 2026-12-02 for the 1.4.14 writer (2-3 sentences each there). Every example
cited in 1.4.11 was re-run with Node.js 26.14.0 on 2026-12-02, output unchanged
(primitives, typeof-null, equality, negative-zero, coercion, query-quantity, doubles,
float-compare, order-ids, bigint, minor-units, float-parse, rounding, promo-split,
string-units, label-truncate, temporal-basics, warehouse-cutoff, dst-what-ifs, and
date-only under `TZ=America/New_York` and `TZ=Asia/Tokyo`), plus intl-what-ifs.mts and
search-normalize.mts for follow-ups 6 and 8, and acme-orders
`node --test src/domain/business-date.test.mts src/domain/money.test.mts` (8 passed);
no new examples. Model answers are 73-78 words, questions at most 11 words, follow-ups
at most 6; the section counts 937 prose words (ceiling 1,000).

1. Why `typeof null` was never fixed: MDN "typeof" says a fix was proposed for
   ECMAScript as an opt-in and rejected; it would have made `typeof null === "null"`.
   Changing it would break code that relies on the old answer, so check `x === null`.
2. `includes` uses SameValueZero: like `Object.is` but `0` equals `-0`;
   equality.mts printed `true -1 true` for `[nan].includes(nan)`,
   `[nan].indexOf(nan)` (`indexOf` uses `===`) and `[negZero].includes(zero)`.
   `Map` keys and `Set` values use it too (`new Set([nan, nan]).size` printed `1`).
3. `String([])` is `""`: an array's `toString` joins its elements with commas, and an
   empty array has none; coercion.mts printed `["null","1,2","[object Object]","","0"]`
   for `null`, `[1, 2]`, `{}`, `[]`, `-0` (so `[] == false` compares `""`, then 0).
4. `Number.EPSILON` (`2.220446049250313e-16` in doubles.mts) is the gap between 1 and
   the next double only; gaps grow with magnitude, so a fixed EPSILON tolerance is too
   tight for large values. Choose a tolerance for the measurement; money uses integers.
5. JSON and BigInt: `JSON.stringify` throws `TypeError: Do not know how to serialize a
   BigInt`; send `id.toString()` (order-ids.mts printed `{"id":"9007199254740993"}`)
   and read it back with `BigInt(text)`, which kept every digit (`... true`).
6. Intl's `roundingMode` changes the displayed text only, never the stored amount:
   intl-what-ifs.mts printed `$0.13 $0.12 $0.14` for `"0.125"` with the default
   `halfExpand` and `"0.125"`, `"0.135"` with `halfEven`. The stored minor units still
   need their own rounding policy (roundHalfEven).
7. Testing an allocator: assert the invariant, shares sum to the total, over many
   totals including negatives (exercise challenge 2: totals -1000 to 1000 step 7 with
   weights [3, 1, 1]), plus exact cases (`[34, 33, 33]`), a refund mirror and bad
   weights throwing `RangeError`; the lab's test "allocate gives every unit to someone,
   largest remainders first" passed.
8. Normalize before comparing: the same visible word can be NFC (`U+00E9`) or NFD
   (`U+0065 U+0301`), and `===` compares code units; search-normalize.mts found `0`
   matches, then `1` after normalizing both sides to NFC.
9. Where `Date` belongs: only at boundaries with older APIs, converting at once through
   epoch milliseconds; temporal-basics.mts printed `2026-03-08T06:30:00.000Z true` for
   `new Date(placed.epochMilliseconds)` and `Temporal.Instant.fromEpochMilliseconds`
   round-tripping. TypeScript 6.0.3's lib lacks `Date.prototype.toTemporalInstant`.
10. Testing DST code: pass fixed instants around the transitions (2026-03-08 and
    2026-11-01 in New York) instead of reading `Temporal.Now` (inject the time,
    Section 1.2.5), include a zone east of UTC, and run `Date` code under a fixed `TZ`;
    the lab's "after DST starts, 14:00 is 18:00 UTC, not 19:00" test passed.

### Quiz answer notes (1.4.12)

Recorded 2026-12-02 for the 1.4.14 writer. Code questions run from the repository root
with Node.js 26.14.0, each twice with identical output; `npm run typecheck:examples`
passes with examples/1.4/quiz/. Paste the output below with its command line. Other
answers were probed with a throwaway file (examples/zz-probe/, deleted) whose output is
quoted where it matters. q1 reads `qty` through `JSON.parse` (it returns any, Section
1.3.3) instead of an `unknown` helper: tsc rejects `-` on an `unknown` operand, and an
`as` assertion is owned by Chapter 1.10.

1. Code: examples/1.4/quiz/q1-coercion.mts. Real output:
   ```text
   $ node examples/1.4/quiz/q1-coercion.mts
   51 4
   true false true
   ```
   `+` concatenates when either side is a string (`"51"`); `-` converts to numbers (4).
   `[] == false`: the boolean becomes 0, the array becomes `""` through ToPrimitive,
   then 0, so `true`. `null == 0` is `false`: `null` loosely equals only `null` and
   `undefined` (no ToNumber). `"0"` is a non-empty string, so truthy.
2. Symbol keys and JSON: JSON objects have only string keys, so `JSON.stringify` (like
   `Object.keys`) visits only string-keyed own properties (Section 1.4.2). Probe:
   `{ id: "A-1", [Symbol("internal")]: "x" }` printed `{"id":"A-1"}`, and
   `Object.getOwnPropertySymbols(order).length` printed `1`; that method lists them.
3. Probe printed `false true` for `Object.is(-0, 0)` and `[NaN].includes(NaN)` (and
   `-0 === 0` is `true`). `Object.is` is SameValue: `-0` and `0` differ, `NaN` equals
   `NaN`. `includes` uses SameValueZero: `NaN` equals `NaN`, `-0` equals `0`
   (`indexOf` uses `===`, so `[NaN].indexOf(NaN)` is `-1`, equality.mts).
4. Code: examples/1.4/quiz/q4-numbers.mts. Real output:
   ```text
   $ node examples/1.4/quiz/q4-numbers.mts
   false 1.00
   9007199254740992 3n
   ```
   0.1 and 0.2 are stored as the nearest doubles and their sum is a different double
   from 0.3's. `1.005` is stored slightly below 1.005, so `toFixed(2)` gives `"1.00"`.
   Above `MAX_SAFE_INTEGER` (2 ** 53 - 1) doubles are 2 apart, so `+ 2` lands on
   2 ** 53 + 1, which is not representable and rounds to 9007199254740992 (2 ** 53).
   BigInt division truncates toward zero: `3n`.
5. Half-even with roundHalfEven (money-round.mts): probe printed `82 84` for
   `roundHalfEven(825, 10)` and `roundHalfEven(835, 10)` (1.4.5 also printed `82 84`).
   An exact tie goes to the even neighbour: 82 is even, 84 is even; half-up would give
   83 and 84, so half-even does not push every tie the same way (no upward bias).
6. Probe (en-US, currency style): JPY `maximumFractionDigits` 0, `1234.5` formatted
   `¥1,235`; BHD 3, formatted `BHD 1,234.500`. ISO 4217 states the minor-unit digits
   and CLDR supplies them to Intl (1.4.5's minorDigits printed `JPY:0 BHD:3`).
7. Yes: probe printed `5 4 false true` for the NFD form's length (`e` plus U+0301
   combining acute accent), the NFC form's length, NFD `===` the precomposed word, and
   NFC `===` it. NFC composes the letter and mark into one code point (U+00E9); the
   word looks the same either way, so normalize before comparing or counting.
8. Code: examples/1.4/quiz/q8-temporal.mts. Real output:
   ```text
   $ node examples/1.4/quiz/q8-temporal.mts
   2026-02-28
   2026-03-08T12:00:00-04:00[America/New_York]
   2026-03-08T13:00:00-04:00[America/New_York]
   ```
   Adding a month to January 31 overflows February; the default `overflow: "constrain"`
   clamps to the month's last day. On 2026-03-08 New York skips 02:00-03:00 (DST
   starts), so the day is 23 hours long: `{ days: 1 }` keeps the wall-clock time
   (12:00), while `{ hours: 24 }` adds exact hours and lands at 13:00. The offset
   changed from -05:00 to -04:00.
9. A zone id names the rules; an offset is one moment's result. Probe: New York's
   offset printed `-05:00` on 2026-01-15 and `-04:00` on 2026-07-15. With a stored
   `-05:00`, summer times and date arithmetic across DST come out an hour wrong, and
   future rule changes by law are missed; the IANA database updates the id's rules.
