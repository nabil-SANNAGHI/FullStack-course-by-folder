# Review — Chapter 2.7 Suspense, Transitions & Concurrent Rendering

Reviewed 2026-11-24 (Node.js 26.13.1, React 19.3.1, TypeScript 6.0.3, happy-dom 21.0.4,
@tanstack/react-query 5.108.0, Vite 8.3.8) against course/brief.md,
course/style-guide.md, course/plans/chapter-2.7.md and course/plans/part-02.md, applying
.claude/skills/review-section/SKILL.md to all 14 sections. Fully automatic mode
(course/decisions.md 2026-11-18): every finding below was decided by Claude, applied or
declined, and logged in course/decisions.md (2026-11-24, "Chapter 2.7 review").

Verdict: ready. Status set to complete.

## Chapter-level checks

- Anatomy: all ten items present and in order (2.7.1 = items 1-2, 2.7.2-2.7.7 core,
  2.7.8 lab, 2.7.9 clinic, 2.7.10 exercises, 2.7.11 interview, 2.7.12 quiz, 2.7.13
  summary/cheat sheet/further reading, 2.7.14 Answer Key). Pass.
- Interview: 10 questions with model answers and follow-ups; 10 follow-up notes in
  2.7.14. Pass.
- Quiz: 9 questions, no answers in 2.7.12; all answered in 2.7.14, the three code
  questions with re-run output. Pass.
- Exercises: 6 (2 per tier), each with a full solution under examples/2.7/solutions/
  and real output in 2.7.14. Pass.
- Prose words: 6,857 after the fixes (was 6,593), within 5,500-7,000. Sections past
  their plan ceilings on purpose (headroom spent on the review's fixes and steps 7-9):
  2.7.2 640 (600), 2.7.3 608 (600), 2.7.4 627 (600), 2.7.5 459 (450), 2.7.6 515
  (450), 2.7.8 670 (600).
- Lab: matches plan section 3 and part-02.md row 2.7 (ErrorBoundary + test,
  OrderHistory + test, OrderDetails + CSS, fake server, client, queries, App;
  RecentOrders deleted). `npm test` 67/67, `npm run typecheck` exit 0,
  `npm run build:web` ok, with OrderDetails' JS and CSS in their own files.
- React 19.3 facts: react.dev lazy page re-fetched (finding 2). react-dom 19.3.1's
  reconciler compares a new lazy element by its resolved type
  (`resolveLazy(elementType) === current.type`). Other facts were fetched by the plan
  and section writers on 2026-11-24; spot-checked: MDN's startViewTransition badge
  ("Baseline 2025", newly available since October 2025) matches 2.7.7.
- TanStack Query 5.108.0: `UseSuspenseQueryOptions` omits `queryFn`, `enabled`,
  `throwOnError`, `placeholderData` (queryFn re-added as required);
  `defaultThrowOnError` is `query.state.data === undefined`; `ensureSuspenseTimers`
  clamps staleTime and numeric gcTime to 1000 ms. Matches 2.7.3.
- Vite 8: vite.dev "Client Types" (docs v8.3.7): add `vite/client` to
  `compilerOptions.types`; it declares `*.css` and other asset modules; a CSS import is
  injected by Vite. node_modules/vite/client.d.ts declares `module '*.css' {}`.
- Term ownership: Action named once with "Chapter 2.8"; `useSyncExternalStore` named
  with "Chapter 2.9"; Profiler and the CPU-bound case with "Chapter 2.10". No
  useOptimistic, useActionState, store or memoization code in the book, examples/2.7/
  or the lab. Suspense `defer` not named. Pass.
- check-book: 90 files, no problems. check-refs: 566 references, 0 broken, 104
  forward. typecheck:examples: ok.
- Lists/tables (non-code lines): 2.7.1 17%, 2.7.13 14%, all others 0%.

## Outputs re-run

Every `$ ` command in the chapter was re-run from its documented folder by script and
diffed. Before the fixes: 35 of 36 node/tsc commands matched; promise-in-render.tsx did
not (tracked item a). Each example was then run 5 more times and hashed: only
interrupted-render.tsx varied (its row count, 5 or 6 rows in 10 runs; the book showed
6), which the old text admitted but the pasted output did not. After the fixes: 36 of
36 matched in two full runs; promise-in-render.tsx and interrupted-render.tsx gave one
output hash over 15 runs each, lazy-in-component.tsx over 3. 48 file-titled blocks are
identical to their files; 11 excerpt blocks have every line in their file. The three
lab commands were re-run and compared after normalizing durations, hashes and sizes:
matched. Test line order changed between the original lab run and this one (stable
over 3 runs here), so the text now says it varies.

## Tracked items

a. promise-in-render.tsx (2.7.2). Six runs gave 6-8 calls at 200 ms and 10-14 at
   400 ms. The example now prints only what held every time: `calls: several, new
   calls since last check: yes` for the broken component, `calls: 1` then `no` for the
   fixed one (15 runs, one output). The text says why counts are not printed.
b. lazy declared inside a component (2.7.6). react.dev's lazy page (fetched today;
   Troubleshooting, "My lazy component's state gets reset unexpectedly") says "This
   will cause all state to be reset on re-renders". A fresh probe (without and with
   `<StrictMode>`; deleted, not quoted) kept state when the loader resolved to the same
   component, also with the state one level deeper, and reset it when the loader
   resolved to a new component each call. The source explains it: react-dom 19.3.1
   reuses the fiber when the new lazy's resolved type equals the mounted type. The
   book's claim about the docs was accurate; the text now teaches the condition, and
   lazy-in-component.tsx gained a "new wrapper" drawer whose output shows the reset
   (`notes 0`). Since `import()` of one module always yields the same default export,
   real apps keep state but still pay the fallback flash; the text says so and keeps
   the docs' rule.
c. CSS import (2.7.8). web/tsconfig.json gets `"types": ["node", "vite/client"]`
   (keeping the root's `node`, since `types` replaces it); OrderDetails.tsx imports
   `./order-details.css`; the `<link>` left index.html. Without the types, `tsc -p web`
   reported TS2882 for the side-effect import (checked, not quoted). Node's test runner
   could not load `.css` (ERR_UNKNOWN_FILE_EXTENSION in the lazy-details test), so
   web/test/dom.ts registers a synchronous `registerHooks` load hook that returns an
   empty module for `.css` (no warning printed). build:web now emits
   `OrderDetails-<hash>.css` beside `OrderDetails-<hash>.js`, referenced from the main
   chunk's preload list, and index.html has no stylesheet link.

## Findings and decisions

1. Applied (correctness, tracked a). promise-in-render.tsx and its output and text in
   2.7.2.
2. Applied (correctness, tracked b). lazy-in-component.tsx's third drawer; 2.7.6
   diagnosis (one network request with a real `import()`, repeated fallback) and a
   version note that states react.dev's warning and when 19.3.1 resets.
3. Applied (standard setup, tracked c). Vite client types, CSS import from
   OrderDetails.tsx, test CSS hook; lab step 5 text, the tsconfig and dom.ts blocks,
   and step 8 outputs replaced with real runs.
4. Applied (correctness). interrupted-render.tsx printed a run-varying row count; it
   now prints "fewer than 40 rows" for the interrupted render; 2.7.4 text updated.
5. Applied (depth, 2.7.4 step 7). Real-app diagnosis: reproduce dropped keystrokes
   with CPU throttling in Chrome DevTools' Performance panel.
6. Applied (depth, 2.7.5 step 9). Testing: hold the response instead of racing a
   timer, with the reason.
7. Applied (depth, 2.7.2 step 8). Suspense does nothing for effect fetching; adopting
   it means moving reads into a Suspense source.
8. Applied (depth, 2.7.3 step 9). A fallback can hide a bug; log every catch.
9. Applied (format, 2.7.9). Two ragged paragraphs re-wrapped.
10. Declined. Changing interview Q9 or quiz answer 7 to mention when state survives:
    both remain true (each render reloads and flashes the fallback), Q9 is at the
    100-word answer limit and the Answer Key at its 770-word ceiling; 2.7.6 now carries
    the nuance.
11. Declined. Adding a Strict Mode variant to lazy-in-component.tsx: the probe showed
    the same result, and the section's rule is to render without `<StrictMode>` unless
    Strict Mode is the point; the book does not claim the Strict Mode result.
12. Declined. Updating the 2.1.7 index.html and tsconfig blocks: they show Chapter
    2.1's state of those files, as earlier labs do; 2.7.8 shows the new tsconfig, and
    index.html is back to its 2.1.7 content.
