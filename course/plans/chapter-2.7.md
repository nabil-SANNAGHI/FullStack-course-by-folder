# Chapter 2.7 Plan — Suspense, Transitions & Concurrent Rendering

Status: approved (automatic, 2026-11-24)

Written 2026-11-24. Binding for sections 2.7.1-2.7.14. Follows course/plans/part-02.md
(term ownership section 3, allowed-before-taught section 4, toolchain section 5, lab arc
section 6 row 2.7, budget section 7) and course/decisions.md (default anatomy mapping;
fully automatic mode, 2026-11-18; "Examples must not import acme-orders code" and
"Planning rules from the Chapter 2.2 review", 2026-11-19; "Section budgets are ceilings
from Chapter 2.4", 2026-11-19; solutions in examples/2.7/solutions/; compiler errors
from examples/2.7/broken/; happy-dom registered before react-dom is loaded, Chapter 2.3
plan; TanStack Query 5.108.0 installed at the root and in acme-orders, Chapter 2.6).
Lab additions beyond the Part plan's file list are listed in section 3 and logged in
course/decisions.md; they are additive and do not change the lab arc.

## 1. Sections

Files live in book/02-react/. Examples live in examples/2.7/, are .tsx (or .ts when they
contain no JSX), and run from the repository root with
`node --import tsx examples/2.7/<file>.tsx`. Tests run with
`node --import tsx --test <file>`. Files under examples/ never import from acme-orders/
and never import from another chapter's folder.

### Toolchain rules (binding; from Chapters 2.3-2.6)

- examples/2.7/dom.ts is this chapter's setup module: a copy of examples/2.6/dom.ts
  (registers happy-dom, sets `IS_REACT_ACT_ENVIRONMENT`, exports `type`, `sleep` and
  `cleanup`; header comment says Chapter 2.7). Every client-rendering example imports it
  first (`import "./dom.ts";`; solutions and quiz files `import "../dom.ts";`), before
  any React or TanStack Query import (Section 2.3.2). Say so once in 2.7.2.
- examples/2.7/fake-api.ts: a copy of examples/2.6/fake-api.ts (header comment updated;
  same API as recorded in decisions.md 2026-11-23 "Section 2.6.2"), optionally extended
  by the 2.7.2 writer with one search call (for example `searchOrders(tenantId, text,
  signal?)` filtering by customer or id) for the deferred-search examples. Exact
  extension recorded in decisions.md; later sections use it as is.
- examples/2.7/promise-cache.ts (no JSX): the chapter's tiny promise cache for
  `use(promise)` examples: a `Map` from a string key to one promise, so the same
  promise instance is returned on every render (react.dev `use`: a promise created in
  render shows the fallback on every re-render). Exported shape chosen by the 2.7.2
  writer (for example `cached(key, load)` plus `clearCache()`), recorded in
  decisions.md. It is a teaching cache, not a production one; the text says so and
  points to TanStack Query (2.7.3) and frameworks (Part 03) as real sources.
- examples/2.7/error-boundary.tsx (no output of its own): the chapter's reusable class
  error boundary written in 2.7.3 (`ErrorBoundary` with a `fallback` render function
  receiving `error` and `reset`, optional `onReset`, and `resetKeys` or a key-based
  reset; writer chooses and records the shape). Later examples import it from
  `./error-boundary.tsx` (solutions from `../error-boundary.tsx`).
- Every example that creates a QueryClient ends by unmounting its root and calling
  `queryClient.clear()`, then `cleanup()` (Chapter 2.6 rule). `retry: false` unless
  retries are the point. Render without `<StrictMode>` unless the point is Strict Mode.
- Error output: React 19.3.1 in development reports an error caught by a boundary with
  one `console.error` call (probe 2026-11-24: a single call whose first argument is a
  format string). Examples that show a caught error either print that real output
  (`2>&1 | fold -s -w 90`, trimmed) or silence it on purpose with the root option
  `onCaughtError` (typed in @types/react-dom 19.3.0 client.d.ts) and say why. Never
  hand-type the message; the writer decides per example and records it.
- Timings: print order of events and screen snapshots, not durations. Where a time is
  shown, round down (Math.floor) to 50 ms (decisions.md 2026-11-24, Section 2.6.13).
- Every quoted compiler error comes from a file in examples/2.7/broken/ (its own
  tsconfig.json copied from examples/2.6/broken/, comment updated), captured as
  `npx tsc -p examples/2.7/broken | grep <file-stem> | fold -s -w 90`.
- Every quoted runtime error or warning is real console output of a saved example. No
  claim rests on a deleted probe. Code and output blocks are inserted from the files and
  real runs.
- Browser-only behavior (Part plan section 5): ViewTransition animations, Vite's
  network chunk loading for `lazy`, and visual hiding by Activity in a real layout get
  no pasted output beyond what happy-dom really prints; the text says how to see them
  in the Vite dev server (`npm run dev:web` in acme-orders/, then the step to watch,
  with DevTools' Network panel or the browser's animation inspector named). No invented
  screenshots.
- Opinions are stated as opinions with a reason ("I recommend ... because ...").

Mapping: the default from course/decisions.md (2026-11-17): 2.7.1 combines items 1 and
2; six core sections; then one section each for anatomy items 4-10 (14 sections). Six
core sections (one more than 2.4-2.6) is a placement choice within the default mapping
("one section per core concept"), not a deviation: the Part plan gives this chapter ten
owned terms in six groups. Placement: Suspense, fallback, suspending and use(promise)
share 2.7.2 (one mechanism); error boundary shares 2.7.3 with TanStack Query's suspense
hooks (the boundary pair that real data needs); transition, startTransition,
useTransition, concurrent rendering and tearing share 2.7.4 (transitions are how
concurrent rendering is switched on); useDeferredValue gets 2.7.5; lazy and Activity
share 2.7.6 (both decide what code and UI exist before the user needs them);
ViewTransition and addTransitionType share a brief 2.7.7 with shared steps 7-9.

| No. | Title | File | Anatomy item | Words (ceiling) |
| --- | --- | --- | --- | --- |
| 2.7.1 | Why this matters, objectives and prerequisites | 2.7.01-why-this-matters.md | 1, 2 | 350 |
| 2.7.2 | Suspense and use: suspending and fallbacks | 2.7.02-suspense-and-use.md | 3 (core) | 600 |
| 2.7.3 | Error boundaries and suspense queries | 2.7.03-error-boundaries.md | 3 (core) | 600 |
| 2.7.4 | Transitions and concurrent rendering | 2.7.04-transitions-concurrent.md | 3 (core) | 600 |
| 2.7.5 | Deferred values with useDeferredValue | 2.7.05-use-deferred-value.md | 3 (core) | 450 |
| 2.7.6 | Code splitting with lazy, and Activity | 2.7.06-lazy-and-activity.md | 3 (core) | 450 |
| 2.7.7 | View transitions: ViewTransition and addTransitionType | 2.7.07-view-transitions.md | 3 (core) | 300 |
| 2.7.8 | Guided lab: order history with Suspense, error boundaries and deferred search | 2.7.08-lab-order-history.md | 4 | 600 |
| 2.7.9 | Common mistakes and debugging clinic | 2.7.09-debugging-clinic.md | 5 | 350 |
| 2.7.10 | Exercises | 2.7.10-exercises.md | 6 | 200 |
| 2.7.11 | Interview questions | 2.7.11-interview.md | 7 | 1,050 |
| 2.7.12 | Self-check quiz | 2.7.12-quiz.md | 8 | 150 |
| 2.7.13 | Summary, cheat sheet and further reading | 2.7.13-summary.md | 9 | 200 |
| 2.7.14 | Answer Key | 2.7.14-answer-key.md | 10 | 700 |
| | Total | | | 6,600 |

Budgets are ceilings (course/decisions.md 2026-11-19): aim for 90-100% of each; do not
use a +10% allowance. The Answer Key is a floor of 700 and a ceiling of 770.

Rules learned from the Chapter 2.1-2.6 reviews, binding here:

- Every core section (2.7.2-2.7.7) gives steps 7, 8 and 9 of the style guide their own
  `###` subsections. Step 7 has broken code with real output, symptom, a real-app
  diagnosis (what you would see in the browser or DevTools) and fix. A step (or a part
  of step 9: performance, security, testing) that does not apply is stated in one
  sentence, never skipped silently. 2.7.7 may merge steps 7-9 into one `###` with three
  short paragraphs.
- Gloss a word at first use if no earlier section defined it (for example "thenable",
  "chunk", "priority", "urgent update", "code splitting", "bundle").
- At most 25% of a section's lines are bullets (2.3 review finding 2).
- Defined terms are bold at their definition (2.5 review finding 5).
- Concurrency claims are backed by runs: never say "React interrupts" or "renders
  twice" without an example whose output shows it (render logs), or a cited react.dev
  sentence in the writer's own words when it cannot be shown headlessly (say so).
- Actions (React sense), useActionState, useOptimistic, useFormStatus and form actions:
  Chapter 2.8 only. 2.7.4 may say once that an async function passed to startTransition
  is called an Action, with "Chapter 2.8", and must not teach it (no async-transition
  code beyond one line if needed to state the after-`await` caveat; the writer may
  state that caveat in prose).
- Memoization: none (Chapter 2.10). useDeferredValue's CPU-bound use case needs memo
  (react.dev); 2.7.5 names that with "Chapter 2.10" in one sentence and teaches the
  Suspense use case instead. External stores and useSyncExternalStore: Chapter 2.9
  forward reference only (tearing is defined as a term, not demonstrated).
- Server Components, streaming SSR, `use(browser())` and Suspense on the server: one
  sentence each at most, Part 03 forward reference. Suspense's experimental `defer` prop
  (react.dev Suspense page; not in @types/react 19.3.0's stable SuspenseProps) is not
  taught or named.

### 2.7.1 Why this matters, objectives and prerequisites

- File holds `# Chapter 2.7 — Suspense, Transitions & Concurrent Rendering`, the
  `::: version` box (section 5 below), then `## 2.7.1 ...`.
- Scenario: Acme's staff order-history page after Chapter 2.6's queries went live. Each
  widget handled its own loading flags, so the page flickered through four spinners in
  different places; one failed request (a 503) for the order-detail drawer threw during
  render and blanked the whole app (white screen) for every clerk in a tenant; typing a
  customer name into the search box froze the input on a slow store laptop while each
  keystroke re-filtered and re-fetched, and every keystroke replaced the list with a
  spinner; the detail drawer's code (a large chart library) shipped in the first
  download although most clerks never opened it; switching tabs threw away a half-typed
  filter. Motivates: declarative loading boundaries, contained failures, keeping old UI
  during non-urgent updates, deferring a value, code splitting, preserving hidden UI.
  No code in 2.7.1.
- Objectives (6-7, one line each, bare section numbers as in 2.6.1): place Suspense
  boundaries and read a cached promise with `use`; contain render errors with an error
  boundary and reset it, including TanStack Query's suspense hooks; mark non-urgent
  updates as transitions with `startTransition`/`useTransition` and explain concurrent
  rendering and tearing; keep input responsive with `useDeferredValue`; split code with
  `lazy` and keep hidden UI alive with `Activity`; animate transitions with
  `ViewTransition` and `addTransitionType`; test suspending components headlessly.
- Prerequisites: Chapter 2.1 (2.1.5 render and commit phases; 2.1.6 Strict Mode),
  Chapter 2.2 (2.2.5 state reset by key), Chapter 2.3 (2.3.3 batching), Chapter 2.4
  (2.4.2 effects and cleanup; 2.4.3 race conditions), Chapter 2.5 (2.5.3 use(context)),
  Chapter 2.6 (2.6.3 useQuery and query keys; 2.6.6 waterfalls and prefetching); Part
  01 at chapter level: 1.3 (classes, for the error boundary), 1.6 (promises,
  microtasks), 1.7 (errors), 1.8 (ESM, dynamic `import()` and bundling).
- Terms defined: none. Examples: none.

### 2.7.2 Suspense and use: suspending and fallbacks

- Motivation: the scenario's four uncoordinated spinners: every component that fetches
  must branch on loading itself, so loading UI is scattered and cannot be grouped.
- Intuition: a restaurant pass: the head chef does not send half a table's plates; the
  table waits as one unit (the boundary) and the diners see a "your order is coming"
  card (the fallback) until every plate under that boundary is ready.
- Definitions and internals:
  - **suspending** (defined here): a component signalling during render that it cannot
    finish yet because something it needs (data or code) is not ready; with `use`, React
    stops rendering that component and remembers the promise to retry when it settles.
    Only Suspense-enabled sources suspend: `lazy`, `use` with a cached promise, and
    Suspense-enabled libraries or frameworks. Data fetched in an effect or event handler
    never suspends (react.dev Suspense).
  - **Suspense** (defined here): the `<Suspense fallback>` component that marks a
    boundary; if anything inside suspends, React shows the fallback in place of the
    whole subtree until everything inside is ready. Nearest boundary wins; nesting gives
    a reveal sequence; siblings in one boundary appear together.
  - **fallback** (defined here): the lightweight UI shown in place of a suspended
    boundary's children (spinner, skeleton). Internals worth stating, each backed by a
    run or a react.dev fact: no state is kept for a tree that suspended before its first
    mount (react.dev: React retries from scratch); already visible content that suspends
    again on a plain update is hidden (probe 2026-11-24: happy-dom shows the old node with
    `style="display: none !important;"` beside the fallback) and the fallback returns,
    unless the update is a transition (2.7.4); React throttles reveals to at most one per
    300 ms (react.dev Suspense, "Reveal throttling"; state as documented, not timed).
  - **use(promise)** (defined here; extends the use(context) row of Section 2.5.3): `use`
    reads a promise's result during render, suspends while it is pending, returns the
    value when fulfilled, and throws the rejection reason to the nearest error boundary
    (2.7.3) when rejected. May be called conditionally, never inside try/catch (react.dev
    caveat). The promise must be the same instance across renders: create it outside
    render (event handler, loader, cache) or cache it by key; a promise created in render
    shows the fallback on every re-render. "thenable" glossed.
- Smallest example: a component that `use`s a cached promise inside `<Suspense
  fallback>`: print the container before and after the promise settles (real output:
  `<p>loading</p>` then the data; probe confirmed). Realistic: Acme order summary with
  two boundaries, header plus a nested boundary around the slow order list (outer shows
  first; snapshots after each settle).
- What-if variations (real output): (a) two components under one boundary with
  different latencies: both appear together; (b) nested boundary: the faster outer part
  appears first; (c) a plain state update that makes visible content suspend again: the
  fallback returns and the old content is hidden (probe output above).
- Steps 7-9: mistake: creating the promise in render (`use(fetchOrder(id))` without a
  cache): the fallback shows forever or on every render (real output: a render counter
  and the screen; the writer bounds the loop by a render limit or a timer so the example
  ends, and records the observed behavior; if React 19.3.1 prints a warning, quote it
  for real). Second (short): wrapping `use` in try/catch (real error output if it
  reproduces; otherwise state the react.dev caveat and the reason). Real-app diagnosis:
  a fallback that never resolves; React DevTools' Suspense inspection named only if
  verified on react.dev on the day of writing, otherwise a log in the component.
  Trade-offs: where to put boundaries (react.dev: not around every component; match the
  loading sequence a designer would choose); Suspense vs per-component `isPending`
  flags (Chapter 2.6) for one small widget; a hand-made promise cache is a teaching tool,
  libraries and frameworks own real caching (opinion with reason). Performance:
  boundaries decide what appears first; suspending components inside one component in
  sequence create waterfalls (Section 2.6.6; shown in 2.7.3). Security: a fallback must
  not reveal data (for example, a previous tenant's) and suspending does not change
  authorization (one sentence). Testing: assert the fallback, advance time inside
  `act`, assert content; new cache per test.
- Terms defined: Suspense; fallback; suspending; use(promise).
- Examples: examples/2.7/dom.ts, examples/2.7/fake-api.ts, examples/2.7/promise-cache.ts,
  examples/2.7/first-suspense.tsx, examples/2.7/nested-boundaries.tsx (what-ifs a, b),
  examples/2.7/suspend-again.tsx (what-if c), examples/2.7/promise-in-render.tsx
  (mistake).
- Must avoid: error boundaries beyond "the nearest error boundary; Section 2.7.3",
  startTransition (2.7.4), useSuspenseQuery (2.7.3), lazy (2.7.6).

### 2.7.3 Error boundaries and suspense queries

- Motivation: the scenario's white screen: an error thrown while rendering unmounts the
  whole root (show it for real: an uncaught render error leaves the container empty).
- Intuition: a circuit breaker in a fuse box: one faulty room trips its own breaker and
  goes dark; the rest of the house keeps its lights, and someone can reset that breaker.
- Definitions and internals:
  - **error boundary** (defined here): a class component (Chapter 1.3 classes) with
    `static getDerivedStateFromError(error)` (returns state that switches to fallback UI,
    during render) and optionally `componentDidCatch(error, info)` (logging, in the
    commit phase); it catches errors thrown while rendering, in lifecycle methods and in
    effects of the tree below it, and errors that `use` and `lazy` rethrow; it does not
    catch errors in event handlers, in async code outside rendering, or in itself.
    Version note: in React 19.3 there is still no function-component error boundary and
    no built-in `ErrorBoundary` component (react.dev Component reference: "There is
    currently no way to write an Error Boundary as a function component"; react 19.3.1's
    export list has none; checked 2026-11-24); react-error-boundary is named as the
    common third-party wrapper, not installed. Reset: set the error state back (a
    "Try again" button) or change the boundary's `key` (Section 2.2.5). React 19 root
    options `onCaughtError` and `onUncaughtError` (typed in @types/react-dom 19.3.0)
    named for central logging; show only if run.
  - Errors in event handlers: catch them in the handler or put them in state, then
    throw during render if they should reach a boundary (one sentence; transitions
    report errors to the boundary of the component that called useTransition, 2.7.4).
  - TanStack Query suspense hooks (API rows, no Part-plan term): `useSuspenseQuery`
    (5.108.0 typings): same options as useQuery minus `enabled`, `throwOnError` and
    `placeholderData`; `data` is always defined; status only success or error; the
    error is thrown to the nearest boundary only when the query has no cached data
    (default throwOnError `query.state.data === undefined`, react-query suspense.js); a
    failed background refetch keeps rendering cached data; staleTime and numeric gcTime
    are raised to at least 1000 ms in suspense mode (suspense.js
    `ensureSuspenseTimers`); "cancellation does not work" (typings caveat); several
    `useSuspenseQuery` calls in one component suspend in sequence (a waterfall, Section
    2.6.6), so `useSuspenseQueries` for parallel reads. `QueryErrorResetBoundary` /
    `useQueryErrorResetBoundary`: pass its `reset` to the error boundary's reset so
    "Try again" refetches; without it a remount does not retry (`retryOnMount` turned
    off for erroring suspense queries until reset; errorBoundaryUtils.js).
- Smallest example: a component that throws in render, with and without a boundary
  (real output: empty container without; fallback with). Realistic: Acme orders read
  with `useSuspenseQuery` inside `QueryErrorResetBoundary` + the chapter's
  ErrorBoundary + Suspense, the fake API failing once: loading, error with Try again,
  click, loading, data (probe 2026-11-24 reproduced exactly this with `retry: false`:
  calls 1 then 2).
- What-if variations (real output): (a) Try again without `QueryErrorResetBoundary`'s
  `reset`: what happens (run and quote; expected from the source: the query does not
  refetch and the error shows again; state only the observed result); (b) a failed
  background refetch with cached data: no boundary, data stays (invalidate after a
  `failNext(1)`); (c) an error thrown in an onClick handler: the boundary does not
  catch it (real output of the handler's error, captured with a window error listener
  or try/catch around the dispatch; writer records how).
- Steps 7-9: mistake: one boundary at the root only: one failing widget replaces the
  whole page (real output); fix: boundaries around independent regions, plus one at the
  root as a last resort. Second (short, broken/ file): a function component given
  `getDerivedStateFromError` does nothing, or typing the class's state without the
  `| null` (writer picks one that produces a real tsc error or real wrong output).
  Real-app diagnosis: the console's "The above error occurred in ..." component stack
  (quote only real output). Trade-offs: boundary granularity (per region vs per row);
  Suspense hooks vs `useQuery` flags (2.6) vs `throwOnError` (named); class code vs
  react-error-boundary dependency (opinion with reason). Performance: a boundary costs
  nothing until it catches; Suspense queries in one component make waterfalls (use
  `useSuspenseQueries` or prefetch, 2.6.6). Security: fallback UI shows a generic
  message, not `error.stack` or server text, to users; log details through
  `componentDidCatch`/`onCaughtError` (Part 08 forward reference). Testing: assert the
  fallback text and the retry; silence or capture the expected console.error on purpose
  and say so.
- Terms defined: error boundary. API glossary rows: useSuspenseQuery,
  QueryErrorResetBoundary (one row "QueryErrorResetBoundary (useQueryErrorResetBoundary)").
- Examples: examples/2.7/error-boundary.tsx (shared), examples/2.7/render-error.tsx,
  examples/2.7/suspense-query.tsx (realistic; what-if a may live here),
  examples/2.7/background-error.tsx, examples/2.7/handler-error.tsx,
  examples/2.7/root-boundary-only.tsx, examples/2.7/broken/<file>.tsx
  (+ broken/tsconfig.json).
- Must avoid: startTransition (2.7.4) except naming it as the fix for a key change in
  one sentence; lazy (2.7.6).

### 2.7.4 Transitions and concurrent rendering

- Motivation: the scenario's search: every keystroke replaced the visible list with a
  fallback, and a slow render froze the input. Some updates are urgent (typing,
  clicking), others can wait (showing the results).
- Intuition: a newsroom: the live ticker (urgent) is updated at once; the long article
  (non-urgent) is rewritten in the back office, and the old edition stays on the stand
  until the new one is fully printed; if news changes mid-print, the half-printed
  edition is thrown away and printing restarts.
- Definitions and internals:
  - **transition** (defined here): a state update marked as non-urgent; React renders
    it in the background, keeps showing the current UI meanwhile (instead of hiding
    already revealed content behind a fallback), may interrupt it for urgent updates,
    and commits only when it is ready. Transitions wait only for content that would hide
    already revealed UI, not for new nested boundaries (react.dev useTransition).
  - **startTransition** (defined here): `startTransition(fn)` from react; calls `fn` at
    once and marks state updates scheduled synchronously inside it as transitions;
    usable outside components; no pending flag. Caveats: updates after an `await` or
    in a `setTimeout` are not marked (wrap them again); a transition cannot control a
    text input's value; several ongoing transitions are currently batched (react.dev).
    Async functions passed to it are called Actions: Chapter 2.8 (one sentence).
  - **useTransition** (defined here): `const [isPending, startTransition] =
    useTransition()`; `isPending` is true from the call until the transition commits
    (probe 2026-11-24: rendered "pending" beside the old content, then "idle" with the
    new); errors thrown by the transition reach the boundary around the component.
  - **concurrent rendering** (defined here): React's ability, since React 18, to
    prepare a new version of the UI in memory without committing it, pause or abandon
    that work for more urgent updates, and keep several versions in progress; enabled
    for updates marked as transitions or deferred (and Suspense reveals), while urgent
    updates still render synchronously. The render phase may therefore run more than
    once per commit, which is why rendering must be pure (Section 2.1.6). "priority"
    and "urgent update" glossed. Internals beyond this (lanes, the scheduler) named
    only as implementation details. Version note: 19.3 changelog "Transitions render
    independently: a slow Transition no longer holds up unrelated ones" (react.dev blog
    2026-09-09; state only what the post says).
  - **tearing** (defined here, term only): a visual inconsistency in which parts of one
    screen show different values of the same data, because the data changed during an
    interruptible render and components read it at different moments; a risk only for
    mutable sources outside React (a global variable, a store), not for state and
    props. The fix (useSyncExternalStore) is Chapter 2.9; no demonstration here.
- Smallest example: a cached-promise tab switch with `useTransition`: without the
  transition the fallback replaces the tab; with it the old tab stays and `isPending`
  is shown (real output; probe confirmed both). Realistic: Acme orders by tenant with
  `useSuspenseQuery` and a key change wrapped in `startTransition` (TanStack suspense
  guide: avoids the fallback on key change; probe confirmed old data stayed, then new).
- What-if variations (real output): (a) a render log showing an interrupted or
  restarted transition render, if it can be shown headlessly (for example an urgent
  update during a pending transition: the log shows the transition render repeated
  with the newer value and only one commit); if it cannot be shown reliably, state the
  react.dev fact and say it is not demonstrated; (b) a state update inside a
  `setTimeout` inside `startTransition`: not a transition, the fallback appears (run);
  (c) `key` on the boundary (Section 2.2.5) to want the fallback on purpose (different
  content, such as another tenant).
- Steps 7-9: mistake: wrapping a controlled text input's own setter in
  startTransition (react.dev caveat; show the real effect if reproducible in happy-dom,
  otherwise state the documented limitation and do not claim symptoms); fix: urgent
  state for the input, transition or deferred value for the results. Second (short):
  update after `await` not marked (prose only, with the react.dev caveat). Real-app
  diagnosis: React DevTools Profiler's priority labels named only if verified (2.10
  owns the Profiler; forward reference). Trade-offs: transition vs key-reset fallback
  (switching tenants should show a fallback, not the old tenant's data: opinion with
  reason, security-relevant); transitions vs debouncing (2.7.5). Performance:
  transitions do not make rendering faster; they keep the screen responsive and avoid
  fallbacks. Security: a transition keeps old content visible, so never use it where
  the old content belongs to another tenant or user (key the boundary instead).
  Testing: `act` flushes transitions; assert old UI plus pending indicator, then new
  UI.
- Terms defined: transition; startTransition; useTransition; concurrent rendering;
  tearing.
- Examples: examples/2.7/tabs-transition.tsx (with and without), examples/2.7/
  tenant-transition.tsx (useSuspenseQuery key change; what-if c may live here),
  examples/2.7/interrupted-render.tsx (only if demonstrable), examples/2.7/
  timeout-in-transition.tsx (what-if b), examples/2.7/transition-input.tsx (only if the
  symptom reproduces).
- Must avoid: useDeferredValue (2.7.5) beyond a named forward reference; Actions,
  useActionState, useOptimistic (2.8); useSyncExternalStore code (2.9); memo (2.10).

### 2.7.5 Deferred values with useDeferredValue

- Motivation: the search box: the input must update on every keystroke, but the results
  can lag; the value comes from a prop or another hook, so there is no setter to wrap in
  a transition.
- Intuition: a translator's subtitles: the speaker (input) talks at full speed; the
  subtitles (results) follow a moment later and skip ahead when they fall behind, but
  never go blank.
- Definitions and internals:
  - **useDeferredValue** (defined here): `const deferred = useDeferredValue(value,
    initialValue?)`; on an update React first renders with the old deferred value
    (urgent render), then renders again in the background with the new one (a
    transition-priority render that can be interrupted by the next keystroke); if the
    background render suspends, the user keeps seeing the old content instead of the
    fallback. No fixed delay (not a debounce). Without `initialValue` no deferral on the
    first render. Pass primitives or values created outside render. Inside a transition
    it returns the new value at once. It does not by itself prevent extra network
    requests (react.dev). Probe 2026-11-24: render log `q= d= | q=ab d= | q=ab d=ab`.
    Stale indicator: `value !== deferred`. Version note: 19.3 changelog fixed
    "useDeferredValue getting stuck on an old value" (state as written).
- Smallest example: input plus deferred text with a render log (real output as in the
  probe). Realistic: Acme order search with `useSuspenseQuery` keyed by the deferred
  text: old results stay, dimmed with a "Updating..." marker while stale, then the new
  results (real output; no fallback after the first load).
- What-if variations (real output): (a) without useDeferredValue: the fallback replaces
  the list on each new query; (b) `initialValue` given: the first render shows it, then
  the real value; (c) two quick keystrokes: request log shows which queries ran (tells
  the reader that requests are not saved by deferral; staleTime and caching are).
- Steps 7-9: mistake: passing an object created in render (`useDeferredValue({ text })`)
  causes a background render every time (real render-count output); fix: defer the
  primitive. Real-app diagnosis: render counts in a log or the Profiler (Chapter 2.10).
  Trade-offs: useDeferredValue vs useTransition (who owns the setter) vs debounce
  (fixed delay, saves requests; I recommend debouncing the request and deferring the
  render when request cost matters, with reason); the CPU-heavy-list case needs a tool
  from Chapter 2.10 (one sentence, no memo code). Performance: the deferred render
  still costs CPU; on fast devices it lags little, on slow ones more (react.dev).
  Security: search text in query keys stays tenant-scoped (one sentence). Testing:
  assert the stale marker, then the settled results.
- Terms defined: useDeferredValue.
- Examples: examples/2.7/deferred-log.tsx (smallest; what-if b), examples/2.7/
  deferred-search.tsx (realistic; what-ifs a, c), examples/2.7/deferred-object.tsx
  (mistake).
- Must avoid: memo, useMemo (2.10), debounce library code (a few-line hand-written
  debounce is allowed only if the trade-off paragraph needs a run; otherwise prose).

### 2.7.6 Code splitting with lazy, and Activity

- Motivation: the scenario's detail drawer shipping in the first download, and tabs
  that lose a half-typed filter when hidden by unmounting.
- Intuition: a hotel's room service menu (lazy): the kitchen cooks a dish only when
  ordered, and keeps the recipe ready for the next order; a stage set behind the curtain
  (Activity): scenery stays built and in place while hidden, so the next act starts at
  once.
- Definitions and internals:
  - **lazy** (defined here): `const Details = lazy(() => import("./Details.tsx"))` at
    module top level; React calls the loader on first render, suspends until the
    promise resolves to a module with a `default` component, caches both the promise and
    the result (loader called once), and throws a rejection to the nearest error
    boundary. "code splitting", "chunk" and "bundle" glossed; dynamic `import()` from
    Chapter 1.8. Bundlers (Vite) turn each `import()` into a separate chunk (shown in
    the lab's real build output, 2.7.8). Declaring lazy inside a component resets state
    on every render (react.dev).
  - **Activity** (defined here): `<Activity mode="visible" | "hidden">` (stable since
    React 19.2, verified 2026-11-19, decisions.md Chapter 2.4 plan; `name` prop for
    DevTools in @types/react 19.3.0); hidden: children hidden with `display: none`,
    their effects cleaned up, their state and DOM kept, and they keep re-rendering at
    lower priority; visible again: effects re-run, state restored. A boundary that
    starts hidden pre-renders its children (data from Suspense sources such as `use`
    is fetched; effect-based fetching is not). Probe 2026-11-24: hidden output
    `<button style="display: none !important;">1</button>` with "effect cleanup", then
    visible with the count kept and "effect mount".
- Smallest example: lazy component with a loading fallback (real output: "loading code"
  then the content; probe confirmed; the loader is a function returning a module-shaped
  object after a delay, and the text states that a real app passes `import()`).
  Realistic: Acme tabs (Orders, Search) where Search holds a typed filter: with
  conditional rendering the filter is lost; with Activity it survives (real output).
- What-if variations (real output): (a) the loader rejects (a failed chunk download):
  the error boundary shows its fallback; a retry needs a new lazy component or a page
  reload, since the rejection is cached (run to confirm before claiming; otherwise state
  only what was observed); (b) Activity starting hidden pre-renders: a `use` promise
  starts before the tab is shown (log order).
- Steps 7-9: mistake: `lazy` declared inside a component (state resets on every parent
  render; real output with a counter); fix: module top level. Second (short): an effect
  with a subscription inside a hidden Activity: cleanup runs (fine) but a `<video>` keeps
  playing without a cleanup (react.dev; prose). Real-app diagnosis: DevTools Network
  panel shows the chunk request when the component first renders (how to see it in
  `npm run dev:web` and `npm run build:web` output). Trade-offs: split by route or by
  rarely used heavy component, not every component (each chunk is a round trip; opinion
  with reason); preload on hover by calling the import early (Section 2.6.6 prefetching
  idea); Activity vs unmount vs CSS hiding (Activity keeps state and stops effects;
  memory cost of hidden trees). Performance: smaller first download; Chapter 2.10
  measures it (forward reference). Security: code splitting hides nothing: every chunk
  is public, so no secrets or authorization logic in client code (Part 08). Testing:
  assert the fallback and the loaded component; hidden Activity content is still in the
  DOM, so tests must check visibility, not presence.
- Terms defined: lazy (code-split components); Activity.
- Examples: examples/2.7/lazy-basic.tsx (what-if a may live here), examples/2.7/
  activity-tabs.tsx (realistic; what-if b may live here), examples/2.7/
  lazy-in-component.tsx (mistake).
- Must avoid: Profiler and bundle-size measurement (2.10), routes (Part 03).

### 2.7.7 View transitions: ViewTransition and addTransitionType

- Motivation: content that jumps in instantly (the order details panel, a reordered
  list) loses the user's sense of what changed.
- Intuition: a film editor's cross-fade: two shots are captured and blended, so the eye
  follows the change.
- Definitions and internals:
  - **ViewTransition** (defined here): `<ViewTransition>` from react (stable in 19.3,
    react.dev blog 2026-09-09: "in 19.3 it's stable and ready to use"; exported by react
    19.3.1 and typed in @types/react 19.3.0 index.d.ts, checked 2026-11-24). It animates
    its children only for transition updates (startTransition, useDeferredValue, a
    Suspense reveal; Activity show/hide inside it); a plain setState does not animate.
    React calls the browser's `document.startViewTransition` itself (do not call it
    yourself). Activations: enter, exit, update, share (same `name` on a removed and an
    added element). Props: `enter`, `exit`, `update`, `share`, `default` (class name,
    `"auto"`, `"none"`, or a map by transition type), `name`, and `onEnter`/`onExit`/
    `onUpdate`/`onShare` (return a cleanup). Caveats: it must come before any DOM node
    for enter/exit; unique names; no `prefers-reduced-motion` handling by React (add it
    in CSS); `flushSync` skips the animation; DOM only.
  - **addTransitionType** (defined here): `addTransitionType(type)` inside
    startTransition, before the update, tags the transition so ViewTransition class maps,
    the CSS `:active-view-transition-type()` selector and event handlers can pick a
    different animation (for example "open" vs "close"); types reset after each commit.
  - Browser support: the View Transition API itself is a browser feature (named, no
    support table; the writer checks MDN on the day of writing and states only what MDN
    says); without it, React applies the update without animation. happy-dom has no
    `document.startViewTransition` (probe: `"startViewTransition" in document` false; the
    update committed normally).
- Smallest example: one runnable headless file that renders a `<ViewTransition>` around a
  panel opened in startTransition with addTransitionType: real output shows the DOM
  after the commit and that the animation API is absent in happy-dom; the text explains
  that the animation is only visible in a browser, and how to see it in the lab (2.7.8)
  with `npm run dev:web` (open an order's details; DevTools' Animations panel slows it).
  Realistic: the CSS for `::view-transition-old/new(.slide-in)` and a reduced-motion
  media query, shown as the lab's CSS file (no output: CSS is not run).
- What-if variations (stated in prose, no pasted output since browser-only): a plain
  setState (no animation); `default="none"`; a type mapped to "none".
- Steps 7-9 (one `###`, three short paragraphs): mistake: a wrapping `<div>` between
  ViewTransition and the toggled element, or opening the panel with a plain update, so
  nothing animates (diagnosis in the browser: no `::view-transition` pseudo-elements in
  DevTools' Elements panel; fix). Trade-offs: CSS-only transitions vs ViewTransition
  (cross-component, enter/exit of removed DOM). Performance: snapshots are captured by
  the browser; keep animations short; reduced motion. Security: none (one sentence).
  Testing: headless tests check the committed DOM only; animations need a real browser
  (Playwright, Chapter 10.6, forward reference).
- Terms defined: ViewTransition; addTransitionType (one glossary row "ViewTransition,
  addTransitionType" or two; the writer chooses and logs it).
- Examples: examples/2.7/view-transition.tsx (runs headless; real output is the DOM
  and the API presence check).
- Must avoid: invented animation output, screenshots, routers' navigation integration
  beyond one sentence (Part 03).

### 2.7.8 Guided lab: order history with Suspense, error boundaries and deferred search

- Steps (details in section 3): (1) web/src/ui/ErrorBoundary.tsx (class, fallback render
  function with `error` and `reset`, `onReset`) and ErrorBoundary.test.tsx; (2) fake
  server and client additions: `GET /api/tenants/:tenantId/orders?q=` search and
  `GET /api/tenants/:tenantId/orders/:orderId` (fake-server tests extended);
  `getOrder` and the search parameter in client.ts; (3) queries.ts: `orderSearchQuery`
  and `orderQuery` with keys under `queryKeys.orders(tenantId)` (so place-order
  invalidation still reaches them); (4) web/src/orders/OrderHistory.tsx: search input
  (urgent state) plus `useDeferredValue`, a stale marker, `useSuspenseQuery` list inside
  `QueryErrorResetBoundary` + ErrorBoundary + Suspense, the Suspense/Error boundary
  keyed by tenant id (a tenant switch shows a fallback, never the old tenant's orders);
  selecting an order opens details in startTransition (useTransition pending marker);
  (5) web/src/orders/OrderDetails.tsx loaded with `lazy` inside its own Suspense and
  ErrorBoundary, wrapped in `<ViewTransition>` (animation visible only in the dev
  server; CSS in web/src/orders/order-details.css or index.html style; writer chooses);
  (6) App.tsx renders `<OrderHistory />` in place of `<RecentOrders />`; RecentOrders.tsx
  deleted (its loading and Retry behavior now come from the boundaries; say so);
  (7) OrderHistory.test.tsx and App.test.tsx updated; (8) `npm test`,
  `npm run typecheck`, `npm run build:web` (real output; the build shows a separate
  chunk for OrderDetails; hashes, sizes and durations vary, say so); how to see the
  fallback, the transition and the animation in `npm run dev:web` (latency 400 ms,
  failure rate as in main.tsx).
- Security paragraph: the tenant-keyed boundary prevents showing another tenant's
  orders during a switch; error fallbacks show a generic message; search text goes into
  a tenant-scoped key; lazy chunks are public code.
- Terms defined: none.
- Must avoid: useActionState, useOptimistic, form actions (2.8), Zustand (2.9), memo and
  Profiler (2.10).

### 2.7.9 Common mistakes and debugging clinic

- New material only (core sections own: promise in render, try/catch around use, root
  boundary only, handler errors, transition on a text input, object to
  useDeferredValue, lazy in a component, ViewTransition wrapper div). Each with broken
  code, real output, symptom, diagnosis, fix:
  1. A boundary placed inside the component that suspends or throws (it cannot catch
     its own render): the error goes past it (real output); fix: the boundary goes
     above.
  2. Two `useSuspenseQuery` calls in one component: a waterfall (request log start
     order, rounded down to 50 ms; probe before claiming); fix: `useSuspenseQueries`
     or prefetch (Section 2.6.6).
  3. A suspense query's error that does not retry after "Try again" because the
     boundary's reset is not connected to `QueryErrorResetBoundary` (if 2.7.3 what-if a
     already shows it, replace with: an error boundary without a reset key that stays
     in error after the tenant changes; fix: `key={tenant.id}`).
  4. Debugging method: log renders with a label and the value; isolate which boundary
     shows (distinct fallback texts); check promise identity (`Object.is` across
     renders); React DevTools named for inspecting Suspense boundaries only if verified
     on react.dev that day.
- Examples: examples/2.7/clinic-boundary-inside.tsx,
  examples/2.7/clinic-suspense-waterfall.tsx, examples/2.7/clinic-<case-3>.tsx.
- Terms defined: none.

### 2.7.10 Exercises

- Six exercises, two per tier, in prose inside `::: exercise` callouts (no code or
  output in the section); solutions in 2.7.14, files in examples/2.7/solutions/
  (self-contained; client files start with `import "../dom.ts";`; may import
  `../fake-api.ts`, `../promise-cache.ts` and `../error-boundary.tsx`):
  - Guided 1: a product panel that reads a cached promise with `use` inside Suspense;
    print the fallback, then the content (ex-use-product.tsx).
  - Guided 2: an error boundary with a "Try again" button around a component whose
    first load fails; print error, then data after the click (ex-try-again.tsx).
  - Independent 1: tabs that switch with `useTransition`, showing "Loading..." beside
    the old tab instead of a fallback (ex-pending-tabs.tsx).
  - Independent 2: a node:test test for a deferred search: stale marker visible after
    typing, then settled results (ex-deferred-search.tsx,
    ex-deferred-search.test.tsx).
  - Challenge 1: a lazy-loaded panel whose first chunk load fails; the error boundary's
    retry creates a fresh lazy component so the second attempt succeeds
    (ex-lazy-retry.tsx; probe the design before writing the exercise).
  - Challenge 2: two independent suspense queries in one view without a waterfall,
    and a tenant switch that shows a fallback (keyed boundary) while a filter change
    keeps old data (transition); print request start order (ex-orders-dashboard.tsx).
- Exercise solution notes for 2.7.14 are recorded in this plan by the 2.7.10 writer
  (each solution probed with a throwaway run).

### 2.7.11 Interview questions

- 10 questions in `::: interview` callouts: a bold numbered question, a model answer of
  80-100 words, and one follow-up question; follow-up answers (2-3 sentences) in 2.7.14.
  Ceiling 1,050 prose words. Questions:
  1. What does Suspense do, and what can suspend a component in React 19?
  2. Why must the promise passed to `use` be cached, and where should it come from?
  3. What do error boundaries catch and not catch, and why are they still classes?
  4. How do you combine TanStack Query's suspense hooks with error boundaries and
     retries?
  5. What is a transition, and what problem does it solve with Suspense?
  6. Explain concurrent rendering. What changed for component code?
  7. What is tearing, and when can it happen?
  8. useTransition vs useDeferredValue vs debouncing: when do you use each?
  9. How do you split code with `lazy`, and what are the costs?
  10. What does Activity do that conditional rendering does not, and what are its
      risks?
- ViewTransition may be a follow-up (for example to Q5). No examples; answers cite the
  chapter's example files by name. Follow-up notes for 2.7.14 are recorded in this plan
  under "Interview follow-up notes".

### 2.7.12 Self-check quiz

- 9 numbered short-answer questions, no answers here. 3 "what does this print"
  questions with code in examples/2.7/quiz/ (nested boundaries: what is on screen after
  the first promise settles; a plain update vs a transition on a suspending component:
  screen snapshots; useDeferredValue render log for one update), shown without output;
  real output and answer notes recorded in this plan under "Quiz answer notes".

### 2.7.13 Summary, cheat sheet and further reading

- Summary paragraph of 2.7.2-2.7.8. Cheat sheet: one runnable, type-checked file
  examples/2.7/cheat-sheet.tsx whose comments state the rules, with real output (same
  format as 2.6.12).
- Further reading (fetch each on the day of writing; list only pages that load; at most
  five bullets): react.dev references Suspense, use, Component (error boundaries),
  startTransition, useTransition, useDeferredValue, lazy, Activity, ViewTransition,
  addTransitionType; react.dev blog "React 19.3"; TanStack Query v5 guide "Suspense"
  and reference useSuspenseQuery / QueryErrorResetBoundary (URLs in section 6).

### 2.7.14 Answer Key

- 700-770 prose words: 9 quiz answers with explanations (quiz files re-run, output must
  match the plan notes), all six exercise solutions with real output (files in
  examples/2.7/solutions/), 10 interview follow-up answers of 2-3 sentences each.
  Insert code and output by script from the files and real runs.

## 2. Terms

Owned by this chapter (part-02.md section 3), with the defining section:

| Term | Section |
| --- | --- |
| Suspense | 2.7.2 |
| fallback | 2.7.2 |
| suspending | 2.7.2 |
| use(promise) | 2.7.2 |
| error boundary | 2.7.3 |
| transition | 2.7.4 |
| startTransition | 2.7.4 |
| useTransition | 2.7.4 |
| concurrent rendering | 2.7.4 |
| tearing (term) | 2.7.4 |
| useDeferredValue | 2.7.5 |
| lazy (code-split components) | 2.7.6 |
| Activity | 2.7.6 |
| ViewTransition | 2.7.7 |
| addTransitionType | 2.7.7 |

Additional glossary rows (API terms owned by no Part-plan row, like useQuery in 2.6):
useSuspenseQuery (2.7.3), QueryErrorResetBoundary (2.7.3). "thenable", "code
splitting", "chunk", "bundle", "priority" and "urgent update" are glossed inline, no
rows (the writer may add a "code splitting" row and log it).

Allowed earlier mentions used here (one sentence each, forward reference): Action (React
sense), useActionState, useOptimistic, form actions (Chapter 2.8); external store,
useSyncExternalStore (Chapter 2.9); memo, React DevTools Profiler, bundle measurement
(Chapter 2.10); Server Components, streaming, route-level Suspense and router
transitions (Part 03); Playwright (Chapter 10.6); react-error-boundary (named only).
Not used or named at all: Suspense `defer`, `use(browser())` beyond one Part 03 sentence,
`unstable_` APIs, useOptimistic or useActionState code, memo/useMemo/useCallback code.

Cross-references: Sections 2.1.5 (render and commit), 2.1.6 (pure rendering, Strict
Mode), 2.2.5 (state reset by key), 2.3.2 (dom.ts order), 2.3.3 (batching), 2.4.2
(effects, cleanup), 2.4.3 (race conditions), 2.5.3 (use(context)), 2.6.3 (useQuery,
query keys), 2.6.4 (staleTime, invalidation), 2.6.6 (waterfalls, prefetching), 2.6.7
(lab fake server and queries). Other Parts, chapter level: 1.3 (classes), 1.6
(promises), 1.7 (errors), 1.8 (dynamic import, bundling), Part 03, Part 08, Chapter
10.6.

## 3. Lab

Matches part-02.md section 6, row 2.7 (creates web/src/orders/OrderHistory.tsx,
web/src/ui/ErrorBoundary.tsx + tests; changes App.tsx). Needs from Chapter 2.6:
web/src/api/fake-server.ts (`createFakeServer`, `failNext`, `requests`, demoSeed),
client.ts (`createApiClient`, `ApiError`, type guards), ApiContext.tsx, queries.ts
(`queryKeys`, `ordersQuery`, `useOrders`, `usePlaceOrder` with the optimistic row on
`queryKeys.orders(tenantId)`), RecentOrders.tsx, OrderTable.tsx (compound; `Order`),
web/test/query.tsx (`withQuery`, `createTestQueryClient`, `waitFor`, `holdWrites`),
web/test/render.tsx (StrictMode render), main.tsx (latency 400 ms, failureRate 0.1).
@tanstack/react-query 5.108.0 is already installed in acme-orders/ (Section 2.6.7); no
installs in this chapter.

Creates in acme-orders/web/:
- src/ui/ErrorBoundary.tsx: class component with `getDerivedStateFromError`,
  `componentDidCatch` (logs through an optional `onError` prop, default console.error),
  props `fallback: (error, reset) => ReactNode`, `onReset?`, `children`; the fallback in
  the app shows a generic message ("Something went wrong") plus "Try again", never the
  stack.
- src/ui/ErrorBoundary.test.tsx: catches a render error and shows the fallback; reset
  renders children again; sibling outside the boundary still renders; the expected
  console output is silenced on purpose (writer records how).
- src/orders/OrderHistory.tsx: search input (urgent `useState`), `useDeferredValue` of
  the text, "Updating..." marker while stale, list read with `useSuspenseQuery` via
  `orderSearchQuery` (empty text uses exactly `queryKeys.orders(tenantId)`, so the
  optimistic row from `usePlaceOrder` still appears; non-empty text uses a key under it,
  for example `[...queryKeys.orders(tenantId), "search", text]`), boundaries
  `QueryErrorResetBoundary` > ErrorBoundary > Suspense keyed by tenant id, rows rendered
  with the compound OrderTable; selecting an order (a button per row through
  OrderTable.Rows' render prop) sets the selected id inside `useTransition` and shows a
  pending marker; details rendered by the lazy OrderDetails in its own boundaries.
- src/orders/OrderDetails.tsx (lab addition): default export, reads `orderQuery` with
  `useSuspenseQuery`, wrapped by OrderHistory in `<ViewTransition>`; plus its CSS
  (writer chooses file and import; includes a `prefers-reduced-motion` rule).
- src/orders/OrderHistory.test.tsx: fallback then rows; search shows the stale marker,
  then filtered rows with no fallback; a 503 shows the error fallback and Try again
  recovers; a tenant switch shows the fallback and never the previous tenant's rows;
  opening details loads the lazy component.

Changes in acme-orders/web/ (additive; existing tests keep their assertions where
behavior is unchanged, and the text states what changed):
- src/api/fake-server.ts: `GET /api/tenants/:tenantId/orders?q=text` (case-insensitive
  match on customer or id) and `GET /api/tenants/:tenantId/orders/:orderId` (404 when
  missing); `requests` log includes the query string. fake-server.test.ts gains cases.
- src/api/client.ts: `getOrders(tenantId, signal?, q?)` or a separate
  `searchOrders(tenantId, q, signal?)`, and `getOrder(tenantId, orderId, signal?)`, both
  validated with the existing guards; client.test.ts gains cases.
- src/api/queries.ts: `orderSearchQuery(api, tenantId, text)`, `orderQuery(api,
  tenantId, orderId)`, keys under `queryKeys.orders(tenantId)`; `usePlaceOrder`
  unchanged (its prefix invalidation reaches the new keys); queries.test.tsx gains a
  case that a placed order invalidates the search entry.
- src/App.tsx: renders `<OrderHistory />` in place of `<RecentOrders />`; the tenant
  `<select>` stays an urgent update (the keyed boundary handles the switch).
- src/orders/RecentOrders.tsx: deleted (replaced by OrderHistory); say so.
- src/App.test.tsx: orders assertions adapted to OrderHistory (waiting for the
  Suspense content), tenant switch still checked (prices, orders, saved cart).
- main.tsx: unchanged unless the writer needs a root `onCaughtError`; log it if so.

`npm test`, `npm run typecheck` and `npm run build:web` must pass in acme-orders/.

## 4. Word budget

6,600 prose words (Part plan target 6,800; course/decisions.md 2026-11-19 sets plan
targets near 6,600 with ~400 words of headroom under 7,000; 6,600 is within 10% of
6,800, so not a deviation). Core sections 2.7.2-2.7.7 total 3,000; interview 1,050 (10
questions, 80-100-word answers); Answer Key 700 (floor; ceiling 770). Per-section
budgets in section 1; they are ceilings.

## 5. Versions (`::: version` box in 2.7.1)

From course/versions.md: Node.js 26.13.1, TypeScript 6.0.3, React and react-dom 19.3.1,
@types/react and @types/react-dom 19.3.0, tsx 4.23.15,
@happy-dom/global-registrator 21.0.4, Vite 8.3.8 and @vitejs/plugin-react 6.3.0 (the
lab runs `npm run build:web`), @tanstack/react-query 5.108.0.

Version notes inside sections: no function-component error boundary in React 19.3
(2.7.3); `useSuspenseQuery` raises staleTime/gcTime to at least 1000 ms in 5.108.0
(2.7.3); 19.3 "Transitions render independently" (2.7.4); 19.3 fix for
useDeferredValue stuck on an old value (2.7.5); Activity stable since React 19.2 (2.7.6);
ViewTransition stable in 19.3 and addTransitionType (2.7.7).

## 6. Verification notes

Checked on 2026-11-24 (Node 26.13.1, react 19.3.1, @types/react 19.3.0,
@tanstack/react-query 5.108.0, happy-dom 21.0.4, all already installed at the root):

- react.dev pages fetched 2026-11-24:
  - https://react.dev/blog/2026/09/09/react-19-3: ViewTransition "in 19.3 it's stable
    and ready to use"; animates only for transition updates (startTransition, a
    Suspense reveal, useDeferredValue); `addTransitionType` introduced with a carousel
    example; Fragment refs stable; changelog: transitions render independently;
    useDeferredValue stuck-value fix; Activity bug fixes and Flight support. The post
    does not mention error boundaries.
  - https://react.dev/reference/react/Suspense: props children and fallback (plus an
    experimental `defer`, not taught); activators (lazy, cached promise with `use`,
    stylesheets with precedence, streaming, fonts and images only in a ViewTransition
    reveal); effect/handler fetching does not activate; no state kept for a tree that
    suspended before first mount; fallback returns on non-transition updates; reveals
    throttled to once per 300 ms; reset with `key`.
  - https://react.dev/reference/react/use: promise must be cached across renders; a
    promise created in render shows the fallback on every re-render; rejection goes to
    the nearest error boundary; callable in conditions and loops; not inside try/catch;
    React sets `status`/`value` on promises.
  - https://react.dev/reference/react/useTransition and
    https://react.dev/reference/react/startTransition: signatures; isPending; updates
    after `await` and in `setTimeout` not marked; cannot control text inputs;
    transitions interruptible; batched; wait only to avoid hiding revealed content;
    useTransition errors go to an error boundary; standalone startTransition errors are
    reported with `reportError`.
  - https://react.dev/reference/react/useDeferredValue: `(value, initialValue?)`; old
    value first, background render, interruptible; stale content instead of fallback;
    no fixed delay; primitives or values created outside render; does not prevent
    network requests; the CPU case needs memo (forward reference only).
  - https://react.dev/reference/react/lazy: top-level declaration; loader called once,
    promise and result cached; default export; rejection to the nearest error boundary.
  - https://react.dev/reference/react/Activity: mode visible/hidden; hidden =
    display:none, effects destroyed, state kept, low-priority re-renders; pre-rendering;
    media elements need cleanup. Stability verified earlier (React 19.2 blog, decisions
    2026-11-19).
  - https://react.dev/reference/react/ViewTransition and
    https://react.dev/reference/react/addTransitionType: props, activators, caveats,
    types usage as in section 1. (The ViewTransition page's sandboxes pin canary
    builds; stability comes from the 19.3 post and the stable typings.)
  - https://react.dev/reference/react/Component: "There is currently no way to write an
    Error Boundary as a function component"; react-error-boundary suggested.
- Local checks: react 19.3.1 exports Activity, Suspense, ViewTransition,
  addTransitionType, lazy, startTransition, use, useDeferredValue, useTransition and no
  error-boundary component or hook; @types/react 19.3.0 index.d.ts (not canary.d.ts)
  types ViewTransition, ViewTransitionProps, addTransitionType and ActivityProps (`mode`,
  `name`); SuspenseProps has children, fallback and name (no `defer`); @types/react-dom
  client.d.ts types `onCaughtError` and `onUncaughtError` root options. react-error-
  boundary is not installed.
- TanStack Query 5.108.0 (typings and source in node_modules/@tanstack/react-query/build/
  modern): useSuspenseQuery options = useQuery minus throwOnError, enabled,
  placeholderData (and no skipToken); data always defined; "cancellation does not
  work"; several calls in one component suspend serially (use useSuspenseQueries);
  error thrown only when the query has no data (suspense.js `defaultThrowOnError`);
  staleTime/numeric gcTime clamped to at least 1000 ms (`ensureSuspenseTimers`);
  QueryErrorResetBoundary / useQueryErrorResetBoundary (`reset`, `isReset`,
  `clearReset`); `retryOnMount` off for erroring suspense queries until reset
  (errorBoundaryUtils.js). Guide fetched:
  https://tanstack.com/query/v5/docs/framework/react/guides/suspense (startTransition
  to avoid fallback on key change; reset with QueryErrorResetBoundary; mutations
  `throwOnError`; fetch-on-render by default).
- Throwaway probe (examples/2.7-probe/, deleted; not quoted): `use` of a cached
  promise in Suspense printed `<p>loading</p>` then `<p>data a</p>` under act; a
  `useTransition` switch rendered `<i>pending</i><span>data a</span>` then
  `<i>idle</i><span>data b</span>`; a plain update rendered the old node with
  `style="display: none !important;"` plus the fallback, then the new data; a class
  boundary caught a rejected `use` promise (`componentDidCatch` ran; React made one
  console.error call); lazy showed its fallback then content; Activity hidden kept the
  count with `display: none !important`, cleaned up and re-ran effects; ViewTransition
  in happy-dom (no `document.startViewTransition`) committed normally; useDeferredValue
  log `q= d= | q=ab d= | q=ab d=ab`; useSuspenseQuery with QueryErrorResetBoundary:
  loading, error (calls 1), Try again, loading, data (calls 2); key change in
  startTransition kept the old tenant's data, then the new (calls 3).

Not verified yet (writers must check before relying on them):
- Whether React 19.3.1 prints a warning for an uncached promise created in render, and
  how the screen behaves (2.7.2 mistake); whether `use` inside try/catch produces the
  "Suspense Exception" error headlessly (2.7.2).
- The exact console output of caught and uncaught render errors in development, and of
  `onCaughtError` usage (2.7.3); Try again without QueryErrorResetBoundary's reset
  (2.7.3 what-if a).
- Whether an interrupted transition render can be shown reliably with act in happy-dom
  (2.7.4 what-if a) and the controlled-input-in-transition symptom (2.7.4 mistake).
- Whether a rejected lazy loader stays cached so a retry needs a new lazy component
  (2.7.6 what-if a, Challenge 1).
- Activity pre-rendering of a `use` promise while hidden (2.7.6 what-if b).
- MDN's current View Transition API browser support wording (2.7.7) and whether React
  DevTools has Suspense inspection worth naming (2.7.2, 2.7.9).
- Vite 8 chunk output for `lazy(() => import(...))` in `npm run build:web` (2.7.8).
- The tsc error chosen for the 2.7.3 broken/ file.
- The further-reading URLs (fetch on the day of writing).

## 7. Notes recorded by section writers

(Exercise solution notes, interview follow-up notes and quiz answer notes are added
here by the 2.7.10, 2.7.11 and 2.7.12 writers.)

### Exercise solution notes (2.7.10; each probed with a throwaway run, 2026-11-24)

- ex-use-product.tsx: `use(cached("products acme-us", () => api.getProducts(...)))` in
  Suspense; probe printed "Loading products...", then "MugLamp" with 1 call.
- ex-try-again.tsx: useSuspenseQuery (retry false, `failures: 1`) in ErrorBoundary with
  `onReset={reset}` from QueryErrorResetBoundary, `onCaughtError` one-liner; probe:
  error + Try again, click -> "loading", then "2 products" (2 calls).
- ex-pending-tabs.tsx: two cached-promise tabs, `startTransition(() => setTab(...))`,
  `{isPending && "Loading..."}` beside Suspense; probe: "Loading...2 orders", then
  "2 products".
- ex-deferred-search.tsx + .test.tsx: exported `OrderSearch({ api })` as
  deferred-search.tsx (useDeferredValue, "Updating..." when text !== deferred); test
  (latency 20, sleep 5 after typing "lin") asserts "Updating..." with A-1001 Ada, then
  section text "A-1002 Linus"; probe passed.
- ex-lazy-retry.tsx: `useState(() => lazy(load))`; ErrorBoundary `onReset` sets a new
  `lazy(load)` (a rejected lazy stays cached, decisions.md 2.7.6); probe: "loading
  code", "chunk failed Try again", "loading code", "sales report", attempts 2.
- ex-orders-dashboard.tsx: useSuspenseQueries (search + products) in one component;
  filter via startTransition, tenant via `Suspense key={tenantId}`; probe: filter kept
  old list with "pending", tenant showed "loading"; log: searchOrders acme-us "",
  getProducts acme-us, searchOrders acme-us "linus", searchOrders acme-jp "",
  getProducts acme-jp.

### Interview follow-up notes (2.7.11 writer, 2026-11-24)

Every example cited in 2.7.11 was re-run with Node 26.13.1 on 2026-11-24; outputs
matched the book sections except promise-in-render.tsx, whose counts vary per run (as
2.7.2 says), so the answer gives no counts. 2.7.14 writes each answer in 2-3 sentences;
no new example files are needed.

1. Visible content suspending again on a plain update: React hides the old DOM with
   `display: none` and shows the nearest fallback again (suspend-again.tsx); inside a
   transition the old content stays beside a pending marker (tabs-transition.tsx).
2. Proving a new promise per render: log `Object.is(last, promise)` in render with a
   module-level debug variable (2.7.9 method; not in an effect, since a suspended render
   never commits); `false` every time means nothing caches it. The Network panel shows
   the same request repeating, and a render log keeps growing.
3. Resetting a boundary: call the `reset` the fallback receives (connected to
   QueryErrorResetBoundary's `reset` for suspense queries, suspense-query.tsx), or give
   it a new `key` (Section 2.2.5) when an input such as the tenant changes
   (clinic-reset-key.tsx: unkeyed stayed in error with calls 1; keyed loaded J-2001).
4. Keying by tenant: a new key means new boundaries with empty state, so an acme-us
   error does not stick to acme-jp (clinic-reset-key.tsx), and the new Suspense shows
   its fallback instead of a frame of the previous tenant's rows even inside a
   transition (tenant-transition.tsx; lab test "a tenant switch shows the fallback,
   never the previous tenant's rows").
5. ViewTransition animates only updates React runs as transitions (startTransition,
   useDeferredValue, Suspense reveals); view-transition.tsx's plain click and the
   `<div>`-wrapped panel made no `startViewTransition` call. `addTransitionType` inside
   `startTransition` tags the transition so CSS or class maps pick the animation.
6. `<StrictMode>` in development calls components twice (Section 2.1.6), so a render
   with a side effect shows it doubled (a log, a counter, a request); keep side effects
   in effects and handlers. Concurrent rendering makes the same discipline mandatory in
   production, because discarded renders also run the code.
7. No: a context value is React state passed down through the tree (Section 2.5.3), so
   one render reads one snapshot of it, like props and state. Only a value read from
   outside React during render can tear (reasoning from the 2.7.4 definition; not shown
   by a run, as planned).
8. deferred-object.tsx: an object created in render is new each time, so `Object.is`
   never matches and React schedules a background render for every update (3 clicks,
   6 renders vs 3). Defer a primitive, or a value created outside render.
9. The lab mounts the details boundary before any order is open and sets the selected
   id inside `startTransition`, so React keeps the table and shows "Opening order..."
   while the chunk and the order load (Section 2.7.8); a boundary mounted by the click
   would show its fallback.
10. CSS hiding keeps the subtree mounted with its effects running (2.7.6 trade-offs), so
    it suits a hidden part that must keep a subscription or timer live and is cheap to
    keep; Activity stops effects, and unmounting frees the most memory but loses state.

### Quiz answer notes (2.7.12 writer, 2026-11-24)

Code questions were run from the repository root with Node 26.13.1, React 19.3.1 and
happy-dom 21.0.4 (three runs each, identical); the output below is real (2.7.14 re-runs
them and pastes it with the command line).

1. Code: examples/2.7/quiz/q1-nested.tsx. Real output:
   ```text
   $ node --import tsx examples/2.7/quiz/q1-nested.tsx
   100 ms: <p>loading page</p>
   ```
   Intended answer: only the outer fallback. Explanation: the nested boundary sits
   inside the outer one, whose Header is still suspended (150 ms), so the settled
   orders cannot show until the outer boundary reveals (2.7.2, nested-boundaries.tsx).
2. React compares promises by identity: a new promise each render is a new pending
   read, so the component suspends again on every retry, showing the fallback forever
   and starting a request per render (2.7.2, promise-in-render.tsx); cache it (outside
   render, promise-cache.ts, or TanStack Query).
3. Code: examples/2.7/quiz/q3-heading.tsx. Real output:
   ```text
   $ node --import tsx examples/2.7/quiz/q3-heading.tsx
   plain: <h2>A-1002</h2><p style="display: none !important;">Ada</p><i>loading</i>
   transition: <h2>A-1001</h2><p>Ada</p>
   ```
   Intended answer: the plain update commits the new heading at once and hides the old
   content beside the fallback; the transition keeps the whole old screen, heading
   included, until the new data is ready. Explanation: a transition is held as one
   update; parts that do not suspend wait too (2.7.2 suspend-again.tsx, 2.7.4
   tabs-transition.tsx).
4. Errors in event handlers, async code outside render (setTimeout, a rejected
   promise not read in render), and errors in the boundary itself. For a handler
   error: store it in state and throw it during render (2.7.3, handler-error.tsx).
5. Code: examples/2.7/quiz/q5-deferred.tsx. Real output:
   ```text
   $ node --import tsx examples/2.7/quiz/q5-deferred.tsx
   q=mug d= | q=mug d=mug | q=mugs d=mug | q=mugs d=mugs
   ```
   Intended answer: four renders. Explanation: the first render uses initialValue "",
   then a background render uses "mug"; the typed update renders first with the old
   deferred value, then a background render catches up (2.7.5, deferred-log.tsx).
6. The boundary's Try again is not connected to QueryErrorResetBoundary's `reset`, so
   the query's error is not cleared and the next render throws the cached error again
   without fetching (2.7.3, suspense-query.tsx; fix: `onReset={reset}`).
7. `lazy` returns a new component type each call; called inside a component, every
   parent render makes a new type, so React shows the fallback again and calls the
   loader again (2.7.6, lazy-in-component.tsx; state was kept in 19.3.1, see the
   version note there).
8. State (and DOM) is kept; effects are cleaned up while hidden and set up again when
   shown (2.7.6, activity-tabs.tsx); conditional rendering loses the state.
9. Only updates React runs as transitions (startTransition, useDeferredValue, Suspense
   reveals); plain setState makes no `startViewTransition` call. `addTransitionType`
   inside `startTransition` tags the transition so CSS (`:active-view-transition-type`)
   or a type-to-class map picks the animation (2.7.7, view-transition.tsx).
