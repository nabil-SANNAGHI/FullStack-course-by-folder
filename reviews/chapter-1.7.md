# Review — Chapter 1.7 Error Handling, Cancellation & Resource Management

Reviewed 2026-12-03 (Node.js 26.14.0, TypeScript 6.0.3) against course/brief.md,
course/style-guide.md, course/plans/chapter-1.7.md and course/plans/part-01.md, applying
.claude/skills/review-section/SKILL.md to all 14 sections.
Review only: no book, example or acme-orders file was changed; nothing committed.

Verdict: ready after fixes. No finding changes a run, an output or a test count.

## Chapter-level checks

- check-book: 241 files, no problems. check-refs: 1,625 references, 0 broken (164
  forward). typecheck:examples: ok (both configs).
- Prose words (`node scripts/word-count.mjs --sections`): 6,459, within 5,500-7,000.
  Every section at or under its ceiling: 1.7.1 390/400, 1.7.2 530/540, 1.7.3 507/520,
  1.7.4 422/440, 1.7.5 547/560, 1.7.6 466/480, 1.7.7 541/560, 1.7.8 522/540, 1.7.9
  303/330, 1.7.10 219/240, 1.7.11 976/1,000, 1.7.12 129/140, 1.7.13 181/200, 1.7.14
  726 (floor 700, ceiling 770). Pass.
- Anatomy: all ten items present and in order (1.7.1 = items 1-2 with the chapter
  heading and `::: version` box; 1.7.2-1.7.7 core; 1.7.8 lab; 1.7.9 clinic; 1.7.10
  exercises; 1.7.11 interview; 1.7.12 quiz; 1.7.13 summary/cheat sheet/further reading;
  1.7.14 Answer Key). Each core section has motivation, an intuition picture (incident
  report, kitchen, delivery slip, bus stop cord, busy shop, reading-room door), bold
  definitions, smallest and realistic examples with real output, and the four `###`
  subsections; every step 7 has broken code, real output, symptom, diagnosis and fix.
  Pass.
- Interview: 10 `::: interview` callouts (8-12), each with a model answer citing saved
  files and one follow-up; 10 follow-up notes in 1.7.14 (answers 73-82 words, logged in
  decisions.md 1.7.11). Pass, except finding 2.
- Quiz: 9 questions (8-10; 3 code questions from examples/1.7/quiz/), no answers in
  1.7.12; all 9 answered in 1.7.14, each citing a saved file (q1-finally, q4-cause,
  q7-using-order, which-to-retry, broken/lease-unread, return-without-await,
  cancel-import, abort-not-undo, import-orders.test.mts). Pass.
- Exercises: 6 (2 per tier). The four fix/extend exercises name existing starters in
  examples/1.7/exercises/; each type-checks and prints the bug described (defaults for
  both inputs; `quote finished anyway: MUG-1`; `delays: 100 200 400 800 1600 (maxMs
  1000)` and `calls: 1`; `Error: close failed`). Every exercise has a solution in
  examples/1.7/solutions/ with a verbatim `// excerpt:` and real demo/test output in
  1.7.14. All 6 solution test files: 19 pass, 0 fail. Solution modules print nothing.
  Pass.
- Lists/tables: 1.7.1 23% (objectives), 1.7.2 16% (the allowed error-type table),
  1.7.3 11% and 1.7.5 10% (the allowed tables), 1.7.13 50% (further-reading links,
  exempt), all others 0%. Prose lines over 90 characters: only 1.7.13's link lines.
  Pass.
- Lab: matches plan 1.7.8 and part-01.md row 1.7. `git diff --stat 626d867 HEAD` over
  acme-orders/, examples/tsconfig.json and package.json shows exactly errors, retry,
  lock (+ tests), import-orders (+ test) and acme-orders/tsconfig.json, whose `lib` is
  now `["es2025", "esnext.temporal", "esnext.disposable", "esnext.error"]`;
  examples/tsconfig.json is back to its pre-1.7.2 content (override removed); no web/
  or package.json change. Refinements (`onRetry` hook, `ImportError(message, cause,
  saved)`, `waitUnlessAborted`) are logged in decisions.md 1.7.8. `npm test` 178 pass /
  0 fail (164 + 14); `npm run typecheck` exit 0; the four lab test files with
  `--test-timeout=5000`: 1 + 5 + 3 + 8 pass. Step 3's TS2550 output reproduced in a
  scratch copy with the old `lib` (finding A). Pass.
- Term ownership (part-01.md section 3): modules/top-level `await using` (1.7.7:15,
  Chapter 1.8), memory and finalizers (1.7.5:366, 1.7.7:404, 1.7.9:172; Chapter 1.9),
  union "either this shape or that one" and `if (result.ok)` (1.7.4; Chapter 1.10),
  generic `Result<T, E>` and the lab's concrete `retry` (1.7.4, 1.7.8; Chapter 1.11),
  `Error.isError` narrowing and `lib` (1.7.2:251, 1.7.8:117; Chapter 1.12), idempotency
  keys (1.7.5:361, 1.7.6:13 and :400, 1.7.11 Q7, 1.7.14; Chapter 7.3) all carry a
  reference. Grep of examples/1.7 and the eight lab files: no `as` other than `as
  const`, no `!`, `satisfies`, `keyof`, enums, `declare`, `@ts-`, `override`, type
  predicates, `asserts`, utility types, declared generics, dynamic `import()`,
  top-level `await`, `process.on`, `EventEmitter` or `FinalizationRegistry` code.
  Validation callbacks narrow with `if (!(error instanceof X)) return false;`. Pass.
- Inline explanations: the plan's table was checked item by item; all glossed at or
  before first use (unwinding, uncaught exception, `Error.captureStackTrace`, realm,
  `runInNewContext`, `DOMException`, error code, `ErrorOptions`, completion, optional
  catch binding, rethrow, linters, error boundary, fail open, boundary, `EventTarget`,
  `TimeoutError`, denial of service, backoff cap, attempt limit, thundering herd,
  amplification, `Retry-After`, resource, disposable, file descriptor, `tmpdir`/`join`,
  lease, mutex, `getEventListeners`, structured logging, spy). Exception: finding 1.
- Version facts re-checked 2026-12-03: tc39/proposals finished-proposals.md (Error
  Cause 2022, `Promise.any` 2021, `Promise.prototype.finally` 2018, Optional `catch`
  binding 2019, `Error.isError` 2026, Explicit Resource Management 2027); tc39.es/ecma262
  introduction (third edition "try/catch exception handling", 1999; ES2021
  `AggregateError`; ES2026 `Error.isError`); MDN index.json Baseline (`Error.isError`,
  `using`, `SuppressedError`, `DisposableStack` false; `AbortSignal.any` high since
  2026-09-19; `AbortSignal.timeout` high since 2026-10-18; `cause` high); nodejs.org
  api JSON (`AbortController`, `EventTarget`, `Event` v15.0.0, stable v15.4.0;
  `AbortSignal.timeout` v17.3.0; `AbortSignal.any` v20.3.0;
  `filehandle[Symbol.asyncDispose]()` added v20.4.0, stable v24.2.0;
  `mkdtempDisposableSync` v24.4.0); Node.js v24.0.0 release notes (V8 13.6: explicit
  resource management and `Error.isError`); TypeScript 6.0.3 lib.esnext.error.d.ts
  declares `isError`; @types/node 26.6.6 index.d.ts references esnext.disposable. All
  boxes (1.7.1, 1.7.3, 1.7.5, 1.7.7, 1.7.8) hold; wording: finding 4.
- Further reading: all eleven URLs return 200. Pass.
- Forward references kept: every "Chapter 1.7" citation outside the chapter (no
  "Section 1.7.x" exists outside it; none wrapped across lines) is picked up: `throw` and
  error classes (1.1.7, 1.1.8, 1.2.8, 1.3.2, 1.3.4, 1.3.5, 1.3.7, 1.3.8, 1.4.3, 1.4.8,
  1.5.5, 1.5.12: 1.7.2), `TypeError` (1.2.2: 1.7.2 table), `try`/`catch` full rules
  (1.1.3, 1.6.2, 1.6.4: 1.7.3), generator `finally` (1.5.5, 1.5.10: 1.7.3 what-if,
  1.7.7 what-if 3), `runPlugin` (1.3.14: 1.7.3:334), `finally` (1.6.3: 1.7.3:199),
  `AggregateError` and cancellation (1.6.5, 1.6.13, 1.6.14: 1.7.2, 1.7.5:153-154),
  lock (1.6.7, 1.6.14: lab), the 1.6.8 "does not solve" list (lab), `addEventListener`
  trap (1.2.9: 1.7.5:11-12), Part 02 (2.4.1, 2.4.2, 2.4.3, 2.6.1, 2.6.3, 2.7.1, 2.8.1,
  2.8.3: 1.7.2-1.7.6). Order.mts at the boundary (1.3.8: 1.7.8:494, :583); its rewording
  is deferred to the Part 01 review (decisions.md). Glossary reference fixes done
  (`extends`/`super`, `async`/`await`, `Promise.all`, race condition). Plan item not
  delivered: finding 5.

## Outputs re-run

All 65 `$ ` commands re-run by script (lab commands from acme-orders/, the rest from the
root), five times each, durations normalized: 64 match on every run; the 65th (lab
Step 3, `npx tsc | grep TS2550`) shows a state before the lab and was reproduced in a
scratch copy (finding A). Fifteen real-timer files (cancel-import, abort-not-undo,
ignored-signal, retry-page-demo, retry-duplicate, lease, clinic-early-release,
clinic-listeners, cheat-sheet, finally-never, which-to-retry, the abortable-quote
starter and three solution demos) also ran ten times each under four busy CPU loops:
identical. Gaps between competing timers are 20 ms or more. All 9 example test files
and the 4 lab test files run with `--test-timeout=5000`: none hangs, all exit 0. Every
non-test example run: only uncaught.mts exits 1 / writes stderr, on purpose and
explained (1.7.2:9-13); no unhandled rejection anywhere. Every `// file:` block is
byte-identical to its file (the JSON block carries its header as a first line, as in
1.5.7) and every `// excerpt:` is a verbatim substring; no non-ASCII in examples/1.7 or
the lab files.

## Findings

Meaning-preserving fixes:

1. Jargon without a gloss, 1.7.6:12 and 1.7.6:113-115 (retry-page-demo.mts). "an HTTP
   401 or 403 answer" and the demo's "503 from supplier" appear before any explanation;
   the quiz (1.7.12:38-39) is the first place that glosses 503 and 401. Change 1.7.6:12
   to "an HTTP 401 or 403 answer: not signed in, not allowed; status codes: Chapter
   7.1)" (+9; 466 -> 475/480) and the demo comment to "A fake supplier that answers 503
   (service unavailable) for its first two calls." (code words; output unchanged).
2. Weak citation, 1.7.14:405-406 (interview note 6). It cites abort-what-ifs.mts's
   `any: Error: first`, which shows `any` keeping the first reason, not a timeout.
   cancel-import.mts shows exactly this pattern: cite it ("cancel-import.mts: `slow
   page: TimeoutError: The operation was aborted due to timeout`"; about +4 words, 726 ->
   730/770).
3. Wrong comment, 1.7.7:70 (examples/1.7/using-basics.mts). "`using stack` now disposes
   an empty stack" but the output line above it says `stack disposed after move: true`.
   Change to "`using stack` finds the stack already disposed: nothing happens" (code
   words; output unchanged).
4. Ambiguous antecedent, 1.7.1:8-9 (version box). "Node.js runs both since 24.0.0"
   follows a sentence naming only `using`. Change to "Node.js runs `Error.isError` and
   `using` since 24.0.0 (V8 13.6); MDN marks both not Baseline (Safari lacks them)."
   (+5 if the box counts; 390 -> 395/400).
5. Plan item missing, 1.7.7:398-405 (trade-offs). Plan 1.7 consistency list: "1.7.7's
   trade-offs name [Section 1.3.14's `runPlugin`] as a `DisposableStack` candidate (one
   clause)". Add after the first sentence: "Section 1.3.14's `runPlugin` could hold its
   views in a `DisposableStack`." (+11; 541 -> 552/560).
6. Missing back-reference, 1.7.2:345-346. The plan says "no timing, Chapter 1.9"; the
   hot-loop advice has no reference. Add "(measuring: Chapter 1.9)" (+3; 530 -> 533/540).
7. Small accuracy fixes in 1.7.14: :75 "no page is fetched" -> "no further page is
   fetched" (page 1 was fetched; +1); :373 "copies enumerable properties only" -> "copies
   own enumerable properties only", as 1.7.9:122 says (+1).
8. Ragged wrapping (short lines mid-paragraph): 1.7.3:325-326 (also splits the code
   span `return promise` across lines), 1.7.6:399-400, 1.7.7:186-187 and 1.7.7:401-403.
   Re-wrap at 90.
9. Nits (the author may decline):
   - "integer cents" -> "integer minor units" (the 1.6 review's resolved wording) in
     code comments 1.7.2:169 (supplier-line.mts), 1.7.3:126 (export-cleanup.mts),
     1.7.4:65 (csv-lines.mts), 1.7.7:133 (export-file.mts); outputs unchanged.
   - 1.7.8:124-126 states a deleted probe's result ("with `"types": []`, `Disposable`
     was an unknown name (TS2304)") as fact; decisions.md 1.7.8 logs it. Say "a probe
     with `"types": []` reported TS2304 for `Disposable`" or drop the parenthesis.
   - 1.7.8:240 (retry.test.mts) `function failing(error: Error)` has no return type;
     every other helper in the chapter annotates one.
   - 1.7.13:206-207 cheat-sheet comment names "an idempotency key" without "Chapter 7.3".

Needs author decision: none left (item A resolved below).

## Resolved

A. Lab Step 3 output is not reproducible from the finished repository (1.7.8:110-115).
   `npx tsc | grep TS2550` with the old `lib` prints the shown errors.mts line, but on
   the final tree (after Step 7 adds `Error.isError` to import-orders.test.mts:168) it
   prints a second TS2550 block. The pasted output is correct for the reader's state at
   Step 3. Options: (a) narrow the command to `npx tsc | grep 'errors.mts.*TS2550' |
   fold -s -w 90` (same output, reproducible at any point; the sentence "grep keeps the
   TS2550 line" stays true); (b) accept and log that the output shows the Step 3 state.
   Recommended: (a).

   Resolved 2026-12-03 (the author delegated decisions to the orchestrator): option (a).
   Step 3 now runs `npx tsc | grep 'errors.mts.*TS2550' | fold -s -w 90`; re-run in a
   scratch copy of acme-orders with `"lib": ["es2025", "esnext.temporal"]`, it prints the
   same three lines as before. Logged in course/decisions.md.

## Fixes applied (2026-12-03)

Findings 1-8 and all nits in 9 applied as proposed. The `types: []` nit: re-verified in a
scratch copy (lib without esnext.disposable, `"types": []`): `npx tsc` reports
`src/lib/lock.mts(6,36): error TS2304: Cannot find name 'AsyncDisposable'` (and TS2318
for the global types `Disposable`/`AsyncDisposable`); 1.7.8 now states that result.
`failing` in retry.test.mts returns
`{ operation: () => Promise<FeedPage>; calls: () => number }`. Changed examples re-run:
outputs unchanged.
