# Review — Chapter 1.6 Asynchronous JavaScript: Event Loop, Promises & Async/Await

Reviewed 2026-12-02 (Node.js 26.14.0, TypeScript 6.0.3) against course/brief.md,
course/style-guide.md, course/plans/chapter-1.6.md and course/plans/part-01.md, applying
.claude/skills/review-section/SKILL.md to all 14 sections.
Review only: no book, example or acme-orders file was changed; nothing committed.

Verdict: ready after fixes. No finding changes a run, an output or a test count.

## Chapter-level checks

- check-book: 227 files, no problems. check-refs: 1,503 references, 0 broken (161
  forward). typecheck:examples: ok (both configs).
- Prose words (`node scripts/word-count.mjs --sections`): 6,451, within 5,500-7,000.
  Every section at or under its ceiling: 1.6.1 396/400, 1.6.2 512/520, 1.6.3 551/560,
  1.6.4 483/500, 1.6.5 531/540, 1.6.6 446/460, 1.6.7 508/520, 1.6.8 517/540, 1.6.9
  322/330, 1.6.10 229/240, 1.6.11 928/1,000, 1.6.12 121/140, 1.6.13 181/200, 1.6.14 726
  (floor 700, ceiling 770). Pass.
- Anatomy: all ten items present and in order (1.6.1 = items 1-2 with the chapter
  heading and `::: version` box; 1.6.2-1.6.7 core; 1.6.8 lab; 1.6.9 clinic; 1.6.10
  exercises; 1.6.11 interview; 1.6.12 quiz; 1.6.13 summary/cheat sheet/further reading;
  1.6.14 Answer Key). Each core section has motivation, an intuition picture (cook,
  receipt, oven, couriers, cook with a bookmark, clerks/turnstiles), bold definitions,
  smallest and realistic examples with real output, and the four `###` subsections;
  every step 7 has broken code, real output, symptom, diagnosis and fix. 1.6.3 states
  "Promises add no security risk" in one sentence. Pass.
- Interview: 10 `::: interview` callouts, each with a model answer citing saved files
  and one follow-up; 10 follow-up notes in 1.6.14. Questions 8-10 words, answers 72-78,
  follow-ups 4-6 (plan length). Section 928/1,000. Citations checked against outputs.
  Pass.
- Quiz: 9 questions (3 code questions from examples/1.6/quiz/), no answers in 1.6.12;
  all 9 answered in 1.6.14, each citing a saved file (q1-order, q4-chain,
  q7-async-generator, all-keeps-running, number-after-await, foreach-await,
  race-timeout, clinic-starvation, concurrency.test.mts, import-orders.test.mts). Pass.
- Exercises: 6 (2 per tier). The four fix/extend exercises name existing starters in
  examples/1.6/exercises/, each type-checks and prints the bug described (`sent: 0`;
  nested callbacks `EUR 0.92` / `failed: Error: no rate for JPY`; `stock: 4` with Ben
  audited before Ann; `after mu answered: results for mu`). Every exercise has a
  solution file in examples/1.6/solutions/ and key-line excerpts (verbatim substrings)
  with real demo and filtered test output in 1.6.14 (decision 2026-12-02, 1.3.14). All
  6 solution test files: 15 pass, 0 fail. The spy claim in 1.6.14:166-168 was checked
  by removing `clearTimeout` in a scratch copy: the first test fails `0 !== 1`. Pass.
- Lists/tables: 1.6.1 18% (objectives), 1.6.3 9% and 1.6.5 10% (the two allowed
  comparison tables), 1.6.13 46% (further-reading links, exempt), all others 0%. Pass.
- Lab: matches plan section 3, plan 1.6.8 and part-01.md row 1.6. `git diff --stat
  093bef4 HEAD` over acme-orders/, examples/tsconfig.json and package.json shows
  exactly the six created files (concurrency, supplier-feed, import-orders + tests);
  no web/, package.json or tsconfig change. Refinements (worker `(item)` only,
  `Promise.try`, `FeedOptions`, `createTenantOrderNumbers` for `nextId`) are logged in
  decisions.md 2026-12-02 (1.6.8). The "does not solve" paragraph names Chapter 1.7,
  1.12 and Part 09. `npm test` 164 pass / 0 fail (156 + 8); `npm run typecheck` exit 0;
  the three lab test files with `--test-timeout=5000`: 2 + 3 + 3 pass. Pass.
- Term ownership (part-01.md section 3): `finally` (1.6.3:15, Chapter 1.7),
  `AggregateError` (1.6.5, glossed, Chapter 1.7), cancellation (1.6.5, 1.6.7, 1.6.8,
  1.6.14; Chapter 1.7), locks (1.6.7, 1.6.14; Chapter 1.7's lab), top-level await and
  modules (1.6.4; Chapter 1.8), memory (1.6.3; Chapter 1.9), `never` and narrowing
  (1.6.5; Chapter 1.10), generics (1.6.3, 1.6.7, 1.6.8; Chapter 1.11), `lib` (1.6.1;
  Chapter 1.12), `nextTick`/`setImmediate` (1.6.2; Chapter 4.1), worker threads
  (Chapter 4.2), `EventEmitter` (Chapter 4.6) all carry a reference. "Race condition"
  is defined generally in 1.6.7 naming Section 2.4.3 as the React case; the 2.4.3
  glossary row is unchanged. Grep of examples/1.6 and the six lab files: no `finally`,
  `AbortController`/`AbortSignal`, `using`, `nextTick`, `setImmediate`, `process.on`,
  dynamic `import()`, `Array.fromAsync`, `util.promisify`. Pass.
- Allowed-before-taught TypeScript: no `as` other than `as const`, no `!`,
  `satisfies`, `keyof`, generic declarations, `Awaited`, enums, `declare` or `@ts-`.
  Type arguments to built-ins only (`Promise<T>`, `PromiseWithResolvers<T>`,
  `AsyncGenerator`, `AsyncIterable`, `Map`, `Set`). Every `.catch`/`then` rejection
  callback is annotated `(reason: unknown)` or is `String`. Pass.
- Inline explanations: the plan's table was checked item by item; all glossed at or
  before first use (host, stack frame, run-to-completion, job, libuv, executor,
  reaction, flattening, promisifying, thenable, continuation, exit code, fail fast,
  deferred, concurrency vs parallelism, `_resolve`, async iterator, backpressure,
  `do ... while`, cursor, lost update, check-then-act, in flight, worker pool,
  `entries()`, connection pool, throughput, getter, `--test-timeout`,
  PromiseRejectionHandledWarning, spy). Exceptions: findings 3, 4 and B.
- Edition facts re-checked 2026-12-02 against tc39/proposals finished-proposals.md:
  async functions 2017, Asynchronous Iteration 2018, `Promise.prototype.finally` 2018,
  `allSettled` 2020, `any` 2021, top-level await 2022, `withResolvers` 2024, `try`
  2025, `Array.fromAsync` 2026; README.md: Async Iterator Helpers Stage 2, Await
  Dictionary Stage 3. tc39.es/ecma262 introduction: sixth edition "promises for
  asynchronous programming", ES2017 async functions, ES2018 async iteration; the Jobs
  text "Once evaluation of a Job starts, it must run to completion"; anchor
  `sec-promise-objects` exists. nodejs.org/api/cli.html: v15.0.0 "Changed default mode
  to throw". MDN `Promise.try` "Baseline 2025 / Newly available". TypeScript 6.0.3:
  `fromAsync` only in lib.esnext.array.d.ts, `withResolvers` in lib.es2024.promise,
  `try` in lib.es2025.promise. Node.js 26.14.0: async generator `.map` undefined. All
  boxes (1.6.1, 1.6.4, 1.6.5, 1.6.6) hold.
- Further reading: all nine URLs return 200. Pass.
- Forward references kept: every "Chapter 1.6" citation outside the chapter is picked
  up: 1.2.2 (when an asynchronous callback runs: 1.6.2:22-24; glossary "callback" row
  now cites Section 1.6.2), 1.2.7 ("about" `ms`: 1.6.2:22-23), 1.3.9 (call stack:
  1.6.2:3, 11, 82), 1.5.5 (async generators: 1.6.6:3-4), 2.4.1, 2.6.1, 2.7.1, 2.8.1
  (promises, timers, async/await: 1.6.2-1.6.4), 2.6.5 (two clicks in one task:
  1.6.2:160). Plan-listed implicit links also kept: 2.7.2 thenable (1.6.3:211), 2.4.3
  (1.6.7:14), 2.6.6 waterfall (1.6.5:4). No "Section 1.6.x" reference exists outside
  the chapter. Pass.

## Outputs re-run

All 64 `$ ` commands re-run by script from the repository root (lab commands from
acme-orders/), five times each, durations normalized: 64 match and every run was
identical, event-loop orderings included. The six real-timer demos (cheat-sheet,
limited-lookups, clinic-late-handler, stock-lookups, race-timeout, supplier-chain) were
also run ten times each under four busy CPU loops: identical. All 9 example test files
and the 3 lab test files run with `--test-timeout=5000`: none hangs (plain
`node --test examples/1.6/clinic-never-settles.test.mts` still hangs, as 1.6.9:135
says; killed at 15 s). Three example test files exit 1 on purpose: rejects.test.mts
(explained, 1.6.4:309-310), clinic-never-settles.test.mts (explained, 1.6.9:187) and
no-return.test.mts (not explained, finding 1). Every `// file:` block is byte-identical
to its file and every `// excerpt:` a verbatim substring; no non-ASCII in examples/1.6
or the six lab files.

## Findings

Meaning-preserving fixes:

1. Exit code not explained, 1.6.3:307-308. "Both tests passed: the wrong expectation
   surfaced only as a late note." The full run prints `ℹ fail 1`, a file-level
   `✖ examples/1.6/no-return.test.mts` and exits 1 (the grep hides it; decisions.md
   1.6.3 records the exit 1). Change to "Both tests passed; the wrong expectation
   surfaced only after the test ended, failing the file (exit code 1)." (+6; 1.6.3
   551 -> 557/560), matching 1.6.4:309-310.
2. Accuracy, 1.6.7:15-16. "Code between two `await`s is a critical section, a stretch
   nothing else can interleave with" misuses the term: a critical section is code that
   must not interleave with another run of itself (the plan's gloss); the stretch
   between `await`s is what protects it. Change to "Code between two `await`s cannot be
   interrupted, so keep each critical section (code that must not interleave with
   another run of itself), such as a read and its write, inside one such stretch."
   (+10; 1.6.7 508 -> 518/520). Same wording fix in the glossary row "race condition"
   ("..., a critical section)" -> "; keep each critical section inside one").
3. Jargon without a gloss, 1.6.9:101 (examples/1.6/clinic-never-settles.mts comment):
   "a pricing SDK". Change to "a pricing SDK, a vendor's client library;" and re-wrap
   the comment under 90 characters (code words only; output unchanged).
4. Wrong comment, 1.6.5:49 (examples/1.6/combinators.mts): "inside the if, TypeScript
   knows..." but the code is a `? :` expression. Change to "after the status check,
   TypeScript knows ..." (code words; output unchanged).
5. Prose lines over 90 characters (check-book checks code lines only): 1.6.2:20 (100),
   1.6.3:12 (114), 1.6.3:145 (118), 1.6.5:325 (142), 1.6.9:133 (97), 1.6.9:135 (127).
   Re-wrap; also join the short line 1.6.5:168-169. 1.6.5:13 (table row, 93) and
   1.6.13:276-286 (link lines) can stay.
6. Nits (the author may decline):
   - 1.6.2:214 "races appear only across `await` pauses": `then` callbacks and timers
     interleave too. "across `await` pauses and callbacks" (+2; 514/520); same in the
     glossary row "run-to-completion".
   - 1.6.6:78 "integer cents" -> "integer minor units" (as 1.6.3:75, 1.6.4:56).
   - 1.6.6:109 the parameter `fetch` shadows the global `fetch`; rename `fetchPage`
     or `load` (code only; output unchanged).
   - 1.6.8:202-212 (and the cheat sheet copy): `task` is used inside its own
     initializer's callbacks; add "(the callbacks run later, after `task` is
     assigned)" to the comment, since Section 1.1.3 taught the TDZ.
   - 1.6.8:222-223 says the first version put "each worker's own promise" in the
     set; the clinic copy (1.6.9:26) adds `worker(item).then(onFulfilled)`. "each
     call's promise" fits both.
   - 1.6.13:147 `page++` -> `page += 1` (the book's style elsewhere).

## Resolved

Decided by the orchestrator for the author, 2026-12-02 (course/decisions.md, "Chapter
1.6 review resolutions"). Findings 1-6, nits included, were applied.

A. Cheat-sheet timing (1.6.13, examples/1.6/cheat-sheet.mts). The binding toolchain
   rule (plan section 1) says no `Date.now()` differences and real-timer orderings at
   least 20 ms apart. `blocking()` prints `zero-delay timer waited 50 ms or more: true`
   from `Date.now() - started`, and `boundedImport()` orders completions 1-16 ms apart
   (decisions.md 1.6.13 logged "at least 5 ms" but not the `Date.now` use). Output is
   stable (5 + 10 runs under load). Options: (a) replace `blocking()` with the
   order-only form of blocking-loop.mts and widen the latencies to 20 ms steps (e.g.
   80/20/40/60 with limit 2; re-run and re-paste); (b) accept and log the exception.
   Recommended: (a). Related: clinic-late-handler.mts's failure (25 ms) and next page
   (40 ms) are 15 ms apart; widen `wait(20)` to `wait(40)` (output unchanged) or accept.
   Resolved: option (a) with 80/20/40/60 ms latencies, loop-order wait 20 ms and
   `for...of` wait 30 ms; clinic-late-handler pages wait 40 ms. Both re-run five times,
   identical; 1.6.13 output re-pasted (`blocked: busy loop done true -> zero-delay
   timer`, `finished: A-2 A-3 A-1 A-4 peak: 2`); 1.6.9 output unchanged.
B. Shell redirection never glossed: `2>&1` (Part 01 since 1.1.8) and `> /dev/null`
   (first in 1.6.3:259) have no explanation; 1.6.3:263 explains `$?` only. Options:
   (a) gloss once in 1.6.3:263 ("`2>&1` adds error output, `> /dev/null` discards
   output") and trim 6 words elsewhere in 1.6.3 to stay under 560 with finding 1;
   (b) add one line to GUIDE.md's command conventions; (c) leave.
   Resolved: GUIDE.md section 3 "Shell notation used in the book" explains `2>&1`,
   `> /dev/null`, pipes, grep, sed, fold, `$?` and `\`; inline glosses at the first
   uses, `2>&1` in 1.1.8 (499/500) and `> /dev/null` in 1.6.3 (559/560).
