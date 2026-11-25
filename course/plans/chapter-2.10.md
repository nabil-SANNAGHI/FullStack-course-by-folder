# Chapter 2.10 Plan — Performance: React Compiler, Memoization & Profiling

Status: approved (automatic, 2026-11-25)

Written 2026-11-25. Binding for sections 2.10.1-2.10.14. Follows course/plans/part-02.md
(term ownership section 3, allowed-before-taught section 4, toolchain section 5, lab arc
section 6 row 2.10, budget section 7, and the section 8 item "How React Compiler plugs
into @vitejs/plugin-react 6", now verified: see section 6) and course/decisions.md
(default anatomy mapping; fully automatic mode, 2026-11-18; "Examples must not import
acme-orders code" and "Planning rules from the Chapter 2.2 review", 2026-11-19; "Section
budgets are ceilings from Chapter 2.4", 2026-11-19; solutions in examples/2.10/solutions/;
compiler errors from examples/2.10/broken/; happy-dom registered before react-dom is
loaded, Chapter 2.3 plan). Lab additions beyond the Part plan's file list are listed in
section 3 and logged in course/decisions.md; they are additive and do not change the lab
arc.

## 1. Sections

Files live in book/02-react/. Examples live in examples/2.10/, are .tsx (or .ts/.mts when
they contain no JSX), and run from the repository root. Tests run with
`node --import tsx --test <file>`. Files under examples/ never import from acme-orders/
and never import from another chapter's folder.

### Toolchain rules (binding)

- examples/2.10/dom.ts: a copy of examples/2.9/dom.ts (registers happy-dom with
  `url: "https://acme.test/"`, sets `IS_REACT_ACT_ENVIRONMENT`, exports `type`, `sleep`,
  `cleanup`; header comment says Chapter 2.10). Every client-rendering example imports it
  first (`import "./dom.ts";`; solutions and quiz files `import "../dom.ts";`).
- Two ways to run the same .tsx file (say so once, in 2.10.5, and show both commands):
  - uncompiled, as in every earlier chapter: `node --import tsx examples/2.10/x.tsx`;
  - compiled by React Compiler: `node --import ./examples/2.10/react-compiler.mts
    examples/2.10/x.tsx`. examples/2.10/react-compiler.mts registers a synchronous Node
    load hook (`registerHooks` from node:module, the same API acme-orders/web/test/dom.ts
    uses for CSS) that, for every `.tsx` URL outside node_modules, reads the file and runs
    Babel's `transformSync` with plugins, in this order: `"babel-plugin-react-compiler"`
    (first, as react.dev requires), `["@babel/plugin-transform-typescript", { isTSX:
    true }]`, `["@babel/plugin-transform-react-jsx", { runtime: "automatic" }]`, and
    returns `{ format: "module", source, shortCircuit: true }`. `.ts` files keep Node's
    own type stripping. Tested 2026-11-25 (section 6): identical results with and without
    `--import tsx` in front; also works as `tsx --import <hook>` (the order matters only in
    that the hook must be registered after tsx, because the last registered hook runs
    first; with the hook alone there is no ordering question).
  - Why not "tsx first, compiler after": tsx's hook hands the next hook JavaScript whose
    JSX is already `jsx()` calls, and the compiler (infer mode) then finds no components
    (probe: render counts unchanged). The writer states this in one sentence.
- examples/2.10/show-compiled.mts: prints what the compiler emits for one file (Babel
  with `parserOpts: { plugins: ["typescript", "jsx"] }` and only the compiler plugin, so
  the output keeps TSX and types and stays readable) plus one line per logger event
  (`CompileSuccess <name>`, `CompileError <reason>`, `CompileSkip`), using the compiler's
  `logger: { logEvent(filename, event) }` option. Optional second argument: a
  `compilationMode` (`infer` default, `annotation`, `all`). Usage:
  `node examples/2.10/show-compiled.mts examples/2.10/<file>.tsx [mode]`. Long lines are
  folded with `fold -s -w 90` and the text says so.
- Render counts under the compiler: a module-level counter mutated during render (the
  `renders.x++` pattern of Sections 2.5.4 and 2.9.x) makes the compiler skip that
  component (probe: `CompileError ... This value cannot be modified | Modifying a variable
  defined outside a component or hook is not allowed. Consider using an effect`). So from
  2.10.2 on, every render count is taken with `<Profiler id onRender>` (one Profiler per
  component of interest; probe: when the child bails out, its Profiler does not call
  onRender). 2.10.5 shows the counter pattern once as the what-if that explains this.
- Timings are never pasted as values. Profiler `actualDuration`/`baseDuration` and
  `console.time` vary between runs; print phases, counts, DOM row counts, and at most a
  boolean comparison (for example `windowed mount cheaper: true`) that held in three runs
  (probe: a full 5,000-row mount took 72-79 ms in four runs on the author's machine; a
  windowed mount is about two orders of magnitude cheaper). If a comparison is not stable
  across three runs, drop it and say timings vary.
- Render without `<StrictMode>` unless the point is Strict Mode (Strict Mode doubles
  renders; onRender is still called once per commit).
- Every quoted compiler (tsc) error comes from examples/2.10/broken/ (tsconfig.json copied
  from examples/2.9/broken/, comment updated), captured as
  `npx tsc -p examples/2.10/broken | sed -n '/<file-stem>/,$p' | fold -s -w 90` (the
  2.9 review fix, so later broken files do not change earlier output). React Compiler
  diagnostics are not tsc errors: they come from show-compiled.mts runs on saved files.
- Every quoted runtime warning is real console output of a saved example. Opinions are
  stated as opinions with a reason.
- Dependencies (exact pins, `-E`; see the install plan in section 3): root
  devDependencies get the compiler toolchain in Section 2.10.5 (first section whose
  examples run compiled); acme-orders devDependencies in Section 2.10.8. No example
  imports `babel-plugin-react-compiler` as a module (it is named as a Babel plugin
  string), so its typings never enter `typecheck:examples`.
- No virtualization library is installed. TanStack Virtual (@tanstack/react-virtual
  3.14.28) and react-window (2.5.4) are named in 2.10.7's trade-offs with their versions
  (npm registry, 2026-11-25); the book's windowing is hand-written.

Mapping: the default from course/decisions.md (2026-11-17): 2.10.1 combines items 1 and
2; six core sections; then one section each for anatomy items 4-10 (14 sections, as in
Chapter 2.7). Placement: measuring comes first (2.10.2: Profiler API and React DevTools
Profiler), because every later claim is backed by a measurement; memo (2.10.3) and
useMemo/useCallback (2.10.4) are taught by hand before the compiler, so the reader knows
what the compiler automates; React Compiler gets two sections: how it works (2.10.5) and
adopting it (2.10.6, setup, directives, bail-outs, lint rules); virtualization last
(2.10.7), because it fixes the cost memoization cannot (rendering 5,000 rows once).

| No. | Title | File | Anatomy item | Words (ceiling) |
| --- | --- | --- | --- | --- |
| 2.10.1 | Why this matters, objectives and prerequisites | 2.10.01-why-this-matters.md | 1, 2 | 350 |
| 2.10.2 | Measuring renders: the Profiler API and React DevTools | 2.10.02-profiling.md | 3 (core) | 550 |
| 2.10.3 | Skipping re-renders with memo | 2.10.03-memo.md | 3 (core) | 500 |
| 2.10.4 | useMemo and useCallback | 2.10.04-usememo-usecallback.md | 3 (core) | 500 |
| 2.10.5 | React Compiler: automatic memoization | 2.10.05-react-compiler.md | 3 (core) | 500 |
| 2.10.6 | Adopting the compiler: setup, directives and bail-outs | 2.10.06-adopting-the-compiler.md | 3 (core) | 450 |
| 2.10.7 | Virtualization: rendering only the visible rows | 2.10.07-virtualization.md | 3 (core) | 500 |
| 2.10.8 | Guided lab: a 5,000-row order table, measured, windowed and compiled | 2.10.08-lab-virtual-order-table.md | 4 | 600 |
| 2.10.9 | Common mistakes and debugging clinic | 2.10.09-debugging-clinic.md | 5 | 350 |
| 2.10.10 | Exercises | 2.10.10-exercises.md | 6 | 200 |
| 2.10.11 | Interview questions | 2.10.11-interview.md | 7 | 1,050 |
| 2.10.12 | Self-check quiz | 2.10.12-quiz.md | 8 | 150 |
| 2.10.13 | Summary, cheat sheet and further reading | 2.10.13-summary.md | 9 | 200 |
| 2.10.14 | Answer Key | 2.10.14-answer-key.md | 10 | 700 |
| | Total | | | 6,600 |

Budgets are ceilings (course/decisions.md 2026-11-19): aim for 90-100% of each; do not
use a +10% allowance. The Answer Key is a floor of 700 and a ceiling of 770.

Rules learned from the Chapter 2.1-2.9 reviews, binding here:

- Every core section (2.10.2-2.10.7) gives steps 7, 8 and 9 of the style guide their own
  `###` subsections. Step 7 has broken code with real output, symptom, a real-app
  diagnosis (what you would see in the browser or DevTools, only as far as verified) and
  fix. A step that does not apply is stated in one sentence. Every review so far spent
  its headroom deepening steps 7-9; write them fully the first time.
- Gloss a word at first use if no earlier section defined it: memoization (caching a
  result keyed by its inputs), referential equality (two references to the same object;
  `Object.is` refresher, Chapter 1.4), shallow comparison, cache hit/miss, profiling
  build, overscan, spacer row, Babel and Babel plugin, Rules of React (react.dev's
  umbrella for pure rendering, Section 2.1.6, and the Rules of Hooks, Section 2.3.2),
  bail out.
- At most 25% of a section's lines are bullets or tables. Defined terms are bold at their
  definition. One comparison table is allowed in 2.10.4 (memo vs useMemo vs useCallback vs
  the compiler) and one in 2.10.7 (hand-written windowing vs TanStack Virtual vs
  react-window vs paginating).
- Behavior claims are backed by runs whose output shows them, or by a cited docs sentence
  in the writer's own words when they cannot be shown headlessly (say so).
- React DevTools UI: name only what an official page states (react.dev: the Components
  and Profiler panels exist; compiled components show a "Memo ✨" badge, written in code
  as `"Memo ✨"` if it appears in code; react.dev Performance tracks page: Scheduler
  and Components tracks, profiling builds via `react-dom/profiling`). Anything else about
  the Profiler panel UI (flame graph, ranked chart, "why did this render", "highlight
  updates") is stated only if the writer verifies it that day on an official source
  (react.dev, the React repository's react-devtools docs, or the official React blog
  post "Introducing the React Profiler", legacy.reactjs.org); otherwise describe the
  workflow generally (record, interact, stop, read commits) and say what to verify.
- Core Web Vitals (INP, LCP) are Chapter 3.10's: at most a one-sentence forward
  reference. Code splitting and `lazy` are Section 2.7.6's: 2.10 measures them (bundle
  output in the lab), never re-teaches them.
- Server rendering, Server Components and Next.js compiler setup: named only, Part 03.
- Earlier forward references to honor (they promised Chapter 2.10): memoizing a context
  value (Section 2.5.4) and memoized selectors (Sections 2.9.3, 2.9.6, react-redux's
  stability warning) in 2.10.4; measuring a dependency's bundle cost and Immer's proxy
  cost (Section 2.9.6) as one sentence each in 2.10.2's trade-offs or the lab.

### 2.10.1 Why this matters, objectives and prerequisites

- File holds `# Chapter 2.10 — Performance: React Compiler, Memoization & Profiling`, the
  `::: version` box (section 5 below), then `## 2.10.1 ...`.
- Scenario: Acme onboards a wholesale tenant with 5,000 orders. Order history freezes
  for a moment on load and on every search keystroke; clerks report that typing lags.
  A developer wraps half the components in memo and useMemo "to be safe": nothing
  measurable improves, one memoized row stops showing a changed status (a custom
  comparison ignored a prop), and the review is a guessing match. The team agrees on a
  rule: measure first (Profiler), fix the measured cause, and let the compiler handle
  routine memoization. Motivates: profiling, memoization by hand and its traps, React
  Compiler, windowing. No code in 2.10.1.
- Objectives (6-7, one line each, bare section numbers): measure renders with the
  Profiler API and React DevTools and read the numbers correctly (2.10.2); skip
  re-renders with memo and keep props referentially stable (2.10.3); decide when
  useMemo and useCallback pay off (2.10.4); explain what React Compiler emits and when it
  skips a component (2.10.5); enable and adopt the compiler in a Vite app with its
  directives and lint rules (2.10.6); render only visible rows of a long table (2.10.7);
  measure, window and compile Acme's 5,000-row order table with tests (2.10.8).
- Prerequisites: Sections 2.1.5 (render and commit), 2.1.6 (pure rendering, Strict
  Mode), 2.2.4 (keys), 2.3.2 (Rules of Hooks), 2.3.3 (Object.is bail-out, snapshots),
  2.4.2/2.4.3 (effects and dependency arrays), 2.5.4 (context re-render rule), 2.7.4-2.7.6
  (transitions, deferred values, lazy and code splitting), 2.9.3 (selectors); Part 01 at
  chapter level: 1.4 (Object.is), 1.9 (memory and runtime performance).
- Terms defined: none. Examples: none.

### 2.10.2 Measuring renders: the Profiler API and React DevTools

- Motivation: the scenario's guessing; dev-mode timings and "it feels slow" are not
  evidence; you need to know which component rendered, how often, why, and how long.
- Intuition: a stopwatch and a lap counter at each station of a production line: you
  only fix the station whose laps are slow or too many.
- Definitions and internals:
  - **Profiler API (onRender)** (defined here): `<Profiler id onRender>` from react.
    React calls `onRender(id, phase, actualDuration, baseDuration, startTime,
    commitTime)` after each commit in which the profiled subtree rendered; `phase` is
    `"mount"`, `"update"` or `"nested-update"`; `actualDuration` is time spent rendering
    the subtree in this commit, `baseDuration` an estimate of rendering the whole subtree
    without any skipping (sum of the latest render times), so comparing them shows how
    much skipping saved (react.dev). Nesting and sibling Profilers are allowed; each adds
    a little overhead. Profiling is off in production builds; a profiling build
    (glossed) is opted into by importing `react-dom/profiling` instead of
    `react-dom/client`, usually by a bundler alias (react.dev Performance tracks page;
    react-dom 19.3.1 exports `./profiling`, checked).
  - **React DevTools Profiler** (defined here): the Profiler panel of the React Developer
    Tools browser extension, which records commits while you interact and shows which
    components rendered in each commit and how long they took (react.dev names the
    panel; any finer UI claim follows the DevTools rule above). Related: React
    Performance tracks in the browser's Performance panel (Scheduler and Components
    tracks; development builds by default) named with one sentence.
- Smallest example: a Parent with a counter and a static Child, each wrapped in its own
  Profiler; print `id:phase` per commit for a mount and three clicks (probe output:
  `child:mount parent:mount child:update parent:update ...` four of each).
- Realistic: an Acme order list of 2,000 generated orders (in-file generator, integer
  minor units) with a search box; a render log built from onRender records
  (`createRenderLog()` returning `onRender`, the entries, and per-id phase counts) prints
  commits per keystroke and DOM row counts; a boolean `actual <= base` comparison only if
  stable in three runs.
- What-if variations (real output): (a) the same interaction under `<StrictMode>`:
  onRender is still called once per commit (the writer prints only commit counts and
  states the docs fact that component bodies run twice in development, Section 2.1.6); (b) `NODE_ENV=production`
  run: onRender is never called (prints 0 commits; `act` is unavailable in production
  builds, so the example renders without act and waits with `sleep`; writer verifies);
  (c) a Profiler around a subtree whose state did not change: no onRender call for it.
- Steps 7-9: mistake: measuring in development and trusting the milliseconds (dev builds
  run extra checks; Strict Mode doubles renders), or timing with `console.time` around
  `root.render` and reading one run; symptom: numbers jump between runs; diagnosis: run
  three times, compare counts, use a production profiling build for times (react.dev's
  advice: production build, a device like your users', CPU throttling). Real-app
  diagnosis: record in the DevTools Profiler, find the commit that took longest, then the
  component. Trade-offs: Profiler API (automatable, works in tests, counts) vs DevTools
  (visual, manual) vs browser Performance panel (whole page, including layout and paint,
  which React's numbers exclude); render performance vs load performance (bundle size:
  measured from the build report, Section 2.7.6's chunks, in the lab; a dependency's cost
  measured the same way, the 2.9.6 promise); Core Web Vitals: Chapter 3.10. Performance:
  each Profiler costs a little CPU and memory; keep them where you measure. Security:
  onRender data is harmless, but shipping a profiling build to all users exposes nothing
  new and costs speed; profile on a staging build (opinion with reason). Testing: assert
  commit and row counts, never durations.
- Terms defined: Profiler API (onRender); React DevTools Profiler.
- Examples: examples/2.10/dom.ts, examples/2.10/profiler-basics.tsx (smallest; what-ifs
  a and c may live here), examples/2.10/render-log.ts (the reusable `createRenderLog`;
  no JSX), examples/2.10/order-search-profiled.tsx (realistic), examples/2.10/
  profiler-production.tsx (what-if b), examples/2.10/timing-noise.tsx (mistake: prints
  only whether three timings were equal, never their values).
- Must avoid: memo/useMemo/useCallback code (2.10.3-2.10.4), the compiler (2.10.5).

### 2.10.3 Skipping re-renders with memo

- Motivation: from 2.10.2's log: typing in the search box re-renders every row although
  no row's data changed (a state update re-renders the owner's subtree, Section 2.1.5).
- Intuition: a printer that compares the new page with the last printed copy and skips
  printing if they are identical; comparing is cheap only if "identical" is checked by
  identity, not by reading every word.
- Definitions and internals:
  - **memo** (defined here): `memo(Component, arePropsEqual?)` returns a component that
    React skips when its parent re-renders and every prop is `Object.is`-equal to the
    previous one (shallow comparison, glossed); it still re-renders for its own state
    and for context it reads (react.dev). Referential equality refresher (Chapter 1.4):
    `Object.is({}, {})` is false, so an object, array or function created during the
    parent's render is a new prop every time and defeats memo. Memoization (glossed): a
    cache keyed by inputs; a cache miss runs the work, a hit reuses it.
  - Fixes for unstable props: pass primitives instead of objects; move constants to
    module level (as App.tsx does with `tenants`, Section 2.5.4); pass children as
    elements (Section 2.5.2: the wrapper's state change does not re-render elements it
    received); stabilize functions and objects with useCallback/useMemo (next section).
  - `arePropsEqual`: must compare every prop including functions, or the component keeps
    a stale handler; deep comparisons can cost more than rendering (react.dev).
- Smallest example: Parent with a counter and `memo(Label)` receiving a string; render
  counts per click with and without memo (Profiler per component).
- Realistic: Acme order rows `memo(OrderRow)` under a search box; the row receives the
  order object (from the cached query data, so stable) and an `onOpen` function: the log
  shows rows re-rendering anyway because `onOpen` is a new function each render; then
  with the function moved out (a module-level handler or a stable dispatcher) the rows
  stay quiet. The section ends by pointing to useCallback (2.10.4).
- What-if variations (real output): (a) an inline `style={{...}}` prop: memo never
  skips; (b) `children` passed as JSX into a memo component: new elements each render,
  so memo never skips (react.dev pitfall); (c) memo with no prop changes but a context
  change (TenantContext-like, in-file): it re-renders (Section 2.5.4).
- Steps 7-9: mistake: a custom `arePropsEqual` that ignores the `onOpen` prop: the row
  keeps calling an old handler that closes over an old tenant (real output: the opened
  order id goes to the previous tenant's handler); diagnosis: log which handler ran;
  fix: compare all props or drop the custom comparison. (The clinic does not repeat
  it.) Second (short): memo on a component that always gets new props (what-if a) costs
  a comparison and saves nothing. Real-app diagnosis: the DevTools Profiler shows the
  memo component still rendering in each commit. Trade-offs: memo pays off for
  components that render often with the same props and are costly; not for cheap leaves
  or components whose props always change; alternatives: move state down (colocation,
  Section 2.9.2), pass children; with the compiler (2.10.5) memo is usually unnecessary
  (react.dev). Performance: the comparison is per prop per render. Security: none beyond
  correctness (a stale handler can act on the wrong tenant, so test it). Testing:
  assert Profiler commit counts per component.
- Terms defined: memo.
- Examples: examples/2.10/memo-basics.tsx (smallest), examples/2.10/memo-order-rows.tsx
  (realistic), examples/2.10/memo-defeated.tsx (what-ifs a-c),
  examples/2.10/memo-stale-handler.tsx (mistake).
- Must avoid: useMemo/useCallback code (2.10.4; named as "next section"), the compiler.

### 2.10.4 useMemo and useCallback

- Motivation: 2.10.3 left two problems: a function prop that is new on every render, and
  an expensive derived value (filter and sort of thousands of orders) recomputed on every
  keystroke even when its inputs did not change.
- Intuition: a kitchen's prep list: a sauce made once per service is reused until an
  ingredient changes (useMemo); the same chef's phone number handed out instead of a new
  number each shift (useCallback).
- Definitions and internals:
  - **useMemo** (defined here): `useMemo(calculate, deps)` runs `calculate` on mount and
    again only when a dependency changed by `Object.is`; otherwise returns the cached
    value. In Strict Mode development React calls `calculate` twice and keeps one result.
    React may throw the cache away (file edits in development; suspending during the
    first mount), so rely on it only for performance (react.dev). It does not speed up
    the first render.
  - **useCallback** (defined here): `useCallback(fn, deps)` returns the same function
    while the dependencies are unchanged; it does not prevent creating `fn`, it ignores
    the new one; equivalent to `useMemo(() => fn, deps)`. Useful only when the function
    is a prop of a memo component, a dependency of another hook, or returned from a custom
    hook (react.dev). An updater function (Section 2.3.3) removes state from the deps.
  - Memoized selectors and context values (the promises of Sections 2.5.4, 2.9.3, 2.9.6):
    `useMemo` around a context provider's object value keeps readers from re-rendering on
    unrelated parent renders; a store selector that derives a new array (filter) is
    stabilized by selecting primitives or the source array and deriving with useMemo in
    the component; Reselect's `createSelector` named in one sentence (not used).
  - Measuring a calculation: react.dev suggests `console.time` and memoizing only when it
    is significant (its example figure is about 1 ms); the book prints only "cache hit/miss"
    counts, not the times.
- Smallest example: a `useMemo` over a filter whose `calculate` function increments a
  module-level calls counter (acceptable here because this section runs uncompiled; the
  writer says it is for the demo only and that 2.10.5 explains why compiled code cannot
  do this), printing calculation runs per update (dependency changed vs not).
- Realistic: Acme order history: `useMemo` for the filtered and sorted 2,000 orders keyed
  by `[orders, text, sort]`, `useCallback` for `onOpen` passed to `memo(OrderRow)`; the
  render log from 2.10.2 shows rows skipping and the calculation running once per real
  change.
- What-if variations (real output): (a) a dependency that is a new object each render:
  the cache never hits (calculation count equals render count); (b) an omitted dependency
  (`[orders]` without `text`): a stale filtered list (real output shows the wrong rows;
  the exhaustive-deps lint rule is named, Section 2.4.3 or 2.10.6); (c) useCallback
  without memo on the child: no render saved.
- Comparison (one table): memo vs useMemo vs useCallback vs React Compiler (what is
  cached, keyed by what, where it applies, common failure).
- Steps 7-9: mistake: what-if (b) as "memoization hides a bug" plus its fix (complete
  deps; derive during render without memoization first, Section 2.3.5); second (short):
  wrapping every value in useMemo (more code, a deps array to maintain, memory held,
  no measured gain). Real-app diagnosis: Profiler commits before and after; log
  `Object.is(prevDep, nextDep)` per dependency (react.dev's advice). Trade-offs: when it
  pays (expensive calculations with stable inputs, props of memo components, effect deps)
  vs not; alternatives (move state down, derive cheaper data, useDeferredValue from
  Section 2.7.5 for typing responsiveness, virtualization 2.10.7); "with the compiler you
  write fewer of these; keep them as escape hatches" (react.dev, opinion with reason).
  Performance: memory per cached value, deps comparison per render. Security: none
  specific (say so in one sentence). Testing: count calculation runs or renders, not
  time.
- Terms defined: useMemo; useCallback.
- Examples: examples/2.10/usememo-basics.tsx (smallest), examples/2.10/
  memoized-order-history.tsx (realistic), examples/2.10/usememo-pitfalls.tsx (what-ifs
  a-c; may split), examples/2.10/memoized-context-value.tsx (context value, short),
  examples/2.10/memoized-selector.tsx (zustand store + derived array; zustand is already a
  root devDependency).
- Must avoid: the compiler (2.10.5; named as "Section 2.10.5"), Reselect code.

### 2.10.5 React Compiler: automatic memoization

- Install (first section whose examples run compiled): from the repository root,
  `npm install -E -D babel-plugin-react-compiler@1.0.0 @babel/core@7.29.13
  @types/babel__core@7.20.5 @babel/plugin-transform-typescript@7.29.15
  @babel/plugin-transform-react-jsx@7.29.7`; show the command and its real output
  (npm's warnings shown as is or trimmed with `grep -v` and said so). Record in
  decisions.md; update the babel-plugin-react-compiler row and add the Babel rows in
  course/versions.md ("installed in root devDependencies 2026-11-25 (Section 2.10.5)").
- Motivation: 2.10.3-2.10.4 showed manual memoization works but is easy to get wrong
  (missing deps, unstable props, one new object breaks the chain) and adds code.
- Intuition: a careful assistant who reads your recipe before service and pre-portions
  every ingredient that does not change between orders, so you keep writing the plain
  recipe.
- Definitions and internals:
  - **React Compiler** (defined here): a build-time tool (package
    babel-plugin-react-compiler, a Babel plugin; Babel and Babel plugin glossed) that
    rewrites components and hooks so values, functions and JSX are reused while their
    inputs are unchanged; React 19 apps need no runtime package (output imports `c` from
    `react/compiler-runtime`), React 17/18 use `react-compiler-runtime` with `target`
    (named). Stable since 1.0 (react.dev intro: "stable"; npm 1.0.0 published
    2025-10-07; version note).
  - What it emits (show-compiled.mts on a 10-line component; probe output in section 6):
    `const $ = _c(n)` allocates a per-component cache of `n` slots; each block checks
    `$[i] !== dep`, recomputes and stores on a miss, or reads `$[k]` on a hit; inline
    handlers and JSX elements are cached too, so a child receiving cached elements is
    skipped like memo (react.dev: "automatically applies the equivalent of memo to all
    components"). Memoization is per component or hook, not shared (react.dev).
  - Which functions: in the default `infer` mode, functions named like components
    (PascalCase) or hooks (`use` prefix) that create JSX or call hooks (react.dev
    compilationMode page); plain helpers are not compiled.
  - Rules of React (glossed: components and hooks are pure, Section 2.1.6; hooks follow
    Section 2.3.2; props, state and values passed to JSX are not mutated): the compiler
    relies on them; when it detects a violation it skips (bails out, glossed) that
    function and leaves it as written (react.dev debugging page); the default build does
    not fail. Undetected violations become runtime bugs (2.10.6, clinic).
- Smallest example: show-compiled.mts on examples/2.10/compiler-hello.tsx (a Counter and
  a Label); real output (folded): the `_c` import, `$[0] !== n`, the cached handler, and
  `CompileSuccess Counter`.
- Realistic: examples/2.10/compiler-order-rows.tsx: the plain (no memo, no useMemo, no
  useCallback) order rows and search box of 2.10.3, run twice: `node --import tsx` (rows
  re-render on each keystroke) and `node --import ./examples/2.10/react-compiler.mts`
  (rows skip); Profiler counts printed by both runs.
- What-if variations (real output): (a) the render counter of earlier chapters
  (`renders.row++` in the body): show-compiled prints the CompileError reason ("This value
  cannot be modified" / "Modifying a variable defined outside a component or hook is not
  allowed...") and the compiled run's counts equal the uncompiled ones (probe:
  `{ parent: 4, child: 4 }` both ways); (b) reading `ref.current` during render: "Cannot
  access refs during render" (probe; the writer folds the long description); (c) a
  lowercase helper returning JSX is not compiled (no event; infer rules).
- Steps 7-9: mistake: what-if (a) as "the compiler is on but nothing got faster": symptom
  (counts unchanged), diagnosis (show-compiled or the compiler `logger`; in a browser the
  component lacks the "Memo ✨" badge in React DevTools, react.dev), fix (count with
  Profiler; move side effects out of render). Second (short): code that relied on a value
  being recreated each render (an object identity used as a "changed" signal) behaves
  differently once cached; this is memoization-for-correctness, owned by 2.10.6 and the
  clinic (one sentence here). Trade-offs: compiler vs manual memoization (fewer lines,
  more precise caching, works with inline handlers; costs a build step, Babel in the
  toolchain, memory for caches, and reliance on the Rules of React); when not: code bases
  that break the rules widely until fixed. Performance: compiled code does more
  comparisons and holds caches; the trade is fewer renders (measure, 2.10.2). Security:
  none specific (one sentence). Testing: tests run on uncompiled code unless the test
  runner compiles too; the lab adds a compiled test run.
- Terms defined: React Compiler.
- Examples: examples/2.10/react-compiler.mts (the hook), examples/2.10/show-compiled.mts,
  examples/2.10/compiler-hello.tsx (smallest), examples/2.10/compiler-order-rows.tsx
  (realistic), examples/2.10/compiler-bailouts.tsx (what-ifs a-c; show-compiled and a
  compiled run).
- Must avoid: Vite configuration (2.10.6), eslint configuration code (named in 2.10.6
  only), the Rust/oxc compiler (version note in 2.10.6 only).

### 2.10.6 Adopting the compiler: setup, directives and bail-outs

- Motivation: turning the compiler on in an existing app (Acme) safely: what to install,
  how to roll out gradually, how to find and fix the parts it skips, and what to do when
  compiled code behaves differently.
- Intuition: a new automated line in a factory runs a pilot on one product first, has an
  off switch per station, and an inspector who flags stations it cannot automate.
- Definitions and internals (no new Part-plan terms):
  - Vite setup (react.dev installation page and @vitejs/plugin-react 6.3.0 README, both
    2026-11-25): plugin-react 6 removed the inline `babel` option; Babel plugins run
    through @rolldown/plugin-babel; `reactCompilerPreset()` from @vitejs/plugin-react is a
    preset with a preconfigured file filter: `plugins: [react(), babel({ presets:
    [reactCompilerPreset()] })]`. The README notes TypeScript with Babel 7 needs
    @types/babel__core. The direct form `babel({ plugins: ["babel-plugin-react-compiler"]
    })` also exists (react.dev). Version note: plugin-react 6's experimental `compiler:
    true` option uses oxc-transform-react, a Rust port (README warns it is experimental;
    latest 0.158.0 is outside the plugin's declared peer range `>=0.152.0 <0.157.0`;
    not used).
  - Options (react.dev configuration pages): `compilationMode` (`infer` default,
    `annotation`, `syntax` for Flow only, `all` not recommended); `"use memo"` opts one
    function in under `annotation` for gradual adoption; `"use no memo"` at the top of a
    function (or module) skips it in every mode, a temporary escape hatch with a tracking
    comment; `panicThreshold` (react.dev shows `"none"`, skip instead of failing the
    build; the writer verifies other values on the panicThreshold page before naming
    them); `logger.logEvent(filename, event)` for build-time reporting (events
    `CompileSuccess`, `CompileError`, `CompileSkip` seen in the probe); `target` for
    React 17/18.
  - Lint rules: eslint-plugin-react-hooks 7.1.1's `recommended` preset includes the
    compiler-powered rules (react.dev lists 17 rules, among them `purity`, `refs`,
    `immutability`, `set-state-in-render`, `preserve-manual-memoization`,
    `incompatible-library`); the plugin reports them even without the compiler. The
    book names them and shows the flat-config snippet from the plugin README as a
    `// snippet:` block, but does not install ESLint (Part 10 owns linting setup); the
    lab's compiler health test (2.10.8) plays that role headlessly. State this choice.
  - Existing manual memoization: react.dev advises leaving it in place (removing it can
    change compiled output) or testing carefully before removing; the compiler keeps
    working with memo/useMemo/useCallback.
  - Memoization for correctness (react.dev debugging page): effects that relied on
    reference changes, deps that needed stable references, logic keyed on identity can
    over-fire, loop or miss updates when the compiler memoizes differently; isolate with
    `"use no memo"`, then fix the rule violation.
- Smallest example: show-compiled.mts with `annotation` mode on a file with one `"use
  memo"` component and one plain component (only the annotated one compiles), and a
  `"use no memo"` function (`CompileSkip`).
- Realistic: Acme-like adoption audit: show-compiled.mts over a small folder of example
  components (a loop in a tiny audit script examples/2.10/compiler-audit.mts that prints
  one line per file: compiled names and skip reasons); one component with a `try {}
  finally {}` in its body is reported as skipped (probe on acme-orders' CheckoutForm.tsx:
  "(BuildHIR::lowerStatement) Handle TryStatement with a finalizer ('finally') clause";
  the example uses its own in-file component, not acme-orders code).
- What-if variations (real output): (a) `"use no memo"` placed after the first statement:
  ignored (the function compiles; react.dev says it must be first); (b) `compilationMode:
  "all"` compiles a plain helper too (show it, say why it is not recommended); (c)
  `"use memo"` on a lowercase function in annotation mode (the writer runs it and reports
  what happens; drop the what-if if the result is unclear).
- Steps 7-9: mistake: memoization for correctness: an effect that runs "whenever the
  filter object changes", relying on a new object each render to re-run, stops running
  under the compiler (or the reverse: an identity-based guard); real output compiled vs
  uncompiled; diagnosis with `"use no memo"`; fix: depend on primitive values or move
  the logic into the event handler (Section 2.4.2). The writer designs and runs it; if
  no real behavior change can be shown headlessly, use the documented scenario from
  react.dev in the writer's own words and say it was not reproduced. Real-app diagnosis:
  "Memo ✨" badges in DevTools, the compiler logger in the Vite build, the lint rules.
  Trade-offs: `infer` for new apps (opinion with reason); `annotation` for gradual
  adoption of large legacy code; compiler skips vs build failure (`panicThreshold`);
  Babel step cost in build time vs the experimental Rust option. Performance: build time
  increases (the lab reports build output, not timing claims). Security: the compiler is
  a build dependency (supply chain: exact pins, lockfile; Part 08 at chapter level).
  Testing: run the suite compiled (the lab's `test:compiled`) and keep a compiler health
  check.
- Terms defined: none (optional API glossary rows, writer decides and logs: `"use no
  memo"` / `"use memo"` directives; compilationMode).
- Examples: examples/2.10/compiler-directives.tsx (smallest), examples/2.10/
  compiler-audit.mts + examples/2.10/audit/*.tsx (realistic; 3-4 small components),
  examples/2.10/compiler-mode-all.tsx (what-if b), examples/2.10/
  memo-for-correctness.tsx (mistake).
- Must avoid: installing ESLint, Next.js/SWC setup code (named: Part 03).

### 2.10.7 Virtualization: rendering only the visible rows

- Motivation: even with perfect memoization, mounting 5,000 rows creates 5,000 DOM rows
  (probe: `full rows 5000`) and the first render pays for all of them; scrolling a
  screen shows about 15.
- Intuition: a train window: the landscape is long, but you only see the frame's width;
  the view changes as you move, not the landscape.
- Definitions and internals:
  - **virtualization (windowing)** (defined here): rendering only the items inside the
    scroll viewport (plus a few extra, overscan, glossed) and standing in for the rest
    with spacer space of the same height, so the scrollbar and scroll position behave as
    if all items were there. For fixed-height rows: `first = max(0, floor(scrollTop /
    rowHeight) - overscan)`, `last = min(count, ceil((scrollTop + viewportHeight) /
    rowHeight) + overscan)`; spacer rows (glossed) above and below with heights
    `first * rowHeight` and `(count - last) * rowHeight`; the container listens to
    `scroll` and stores `scrollTop` in state. Keys stay the item ids (Section 2.2.4), not
    the window index.
  - Tables: keep `<table>` semantics with spacer `<tr>`s; `aria-rowcount` on the table
    and `aria-rowindex` on rendered rows tell assistive technology the full size (one
    sentence; ARIA is Chapter 2.11's). Off-screen rows are not in the DOM, so the
    browser's find-in-page cannot find them and tests cannot query them.
  - Variable heights need measurement (ResizeObserver) and estimated sizes: named, not
    built; that is where libraries help.
- Smallest example: a hand-written `WindowedList` over 10,000 numbers; real output:
  rendered item count at mount and the first/last index after setting `scrollTop` and
  dispatching `scroll` (happy-dom stores `scrollTop` and fires the event; it does no
  layout, so heights are the component's own numbers; say so).
- Realistic: a 5,000-order windowed table (in-file data generator): DOM rows for full vs
  windowed (`5000` vs about `13`-`16` in the probe with 32 px rows, 320 px viewport,
  overscan 3; the writer prints real values), `aria-rowindex` of the first and last
  rendered rows after a scroll, and a Profiler-based boolean mount-cost comparison only
  if stable in three runs.
- What-if variations (real output): (a) overscan 0 vs 10: rendered rows per screen;
  (b) a list shorter than the viewport: no spacers, all rows; (c) index keys instead of
  ids: a row's local state (an expanded flag) moves to another order after scrolling (or
  keep this for the clinic; the writer places it once).
- Comparison (one table): hand-written windowing vs @tanstack/react-virtual 3.14.28
  (headless hooks, variable sizes) vs react-window 2.5.4 (components) vs pagination or
  "load more" (no windowing; fewer surprises for find-in-page and printing). Versions from
  npm, 2026-11-25; peers react ^16.8-^19 and ^18-^19 respectively; not installed.
- Steps 7-9: mistake: CSS row height differs from the `rowHeight` constant: rows drift
  out of their slots and the last rows are unreachable (headless output shows the
  computed range vs the expected; real-app symptom: gaps or overlaps while scrolling);
  fix: one shared constant and a fixed CSS height, or measure. Second (short): rendering
  the window inside a container without a fixed height (the container grows to the full
  list height, `scroll` never fires on it). Real-app diagnosis: DevTools Elements panel
  row count; the Profiler shows small commits per scroll. Trade-offs: windowing helps
  long uniform lists; it costs find-in-page, print, anchor links to rows, and complexity;
  under a few hundred rows prefer plain rendering or pagination (opinion with reason).
  Performance: scroll handler sets state each event; React batches; keep row rendering
  cheap (the compiler helps); useDeferredValue or a transition can keep typing responsive
  while the list catches up (Section 2.7.5). Security: none specific (one sentence).
  Testing: set `scrollTop`, dispatch `scroll` inside `act`, assert rendered indexes and
  `aria-rowindex`.
- Terms defined: virtualization (windowing).
- Examples: examples/2.10/windowed-list.tsx (smallest), examples/2.10/window-range.ts
  (pure range function used by both; no JSX), examples/2.10/windowed-orders.tsx
  (realistic), examples/2.10/window-what-ifs.tsx (what-ifs), examples/2.10/
  window-height-mismatch.tsx (mistake).
- Must avoid: installing a virtualization library, ResizeObserver code.

### 2.10.8 Guided lab: a 5,000-row order table, measured, windowed and compiled

- Steps (details in section 3): (1) install from acme-orders/ (real output); (2)
  web/src/perf/generateOrders.ts and a bulk tenant (`acme-bulk`, 5,000 orders) in the
  fake server's demo seed and App's tenant list; (3) web/src/perf/measure.tsx
  (`createRenderLog`, `<Measure>`); (4) baseline: a test measures the current OrderTable
  with 5,000 orders (5,000 DOM rows, commits per search keystroke) and the book shows the
  test output; (5) web/src/orders/VirtualOrderTable.tsx (windowed body inside the
  existing compound OrderTable, via a small exported hook from OrderTable.tsx) and
  VirtualOrderTable.test.tsx; OrderHistory's Results renders it; (6) vite.config.ts:
  React Compiler through @rolldown/plugin-babel and `reactCompilerPreset()`, plus a
  `profiling` mode alias to `react-dom/profiling`; scripts `build:web:profiling` and
  `test:compiled`; (7) web/test/react-compiler.mts and web/src/perf/compiler.test.ts
  (compiler health: every component file compiles, with CheckoutForm's documented skip);
  (8) `npm test`, `npm run test:compiled`, `npm run typecheck`, `npm run build:web`
  (before/after sizes: compiler cost and the lazy OrderDetails chunk from Section 2.7.6,
  the "2.10 measures it" item; sizes and hashes are identical across repeated builds in
  the probe, durations vary) and `npm run build:web:profiling`; how to see it in
  `npm run dev:web` (select acme-bulk, scroll, search, record in the DevTools Profiler,
  look for "Memo ✨" badges).
- No manual memo/useMemo/useCallback is added to acme-orders: the compiler does it, and
  the text says why (react.dev: rely on the compiler for new code, keep the hooks as
  escape hatches).
- Security paragraph: the bulk tenant is demo data generated in the browser bundle (the
  fake server, Chapter 2.6); new build dependencies are exactly pinned; a profiling build
  is for staging, not for all users.
- Terms defined: none.
- Must avoid: virtualization libraries, ESLint setup, Next.js.

### 2.10.9 Common mistakes and debugging clinic

- New material only (core sections own: dev timings, memo defeated by new props,
  stale handler from `arePropsEqual`, missing useMemo deps, render counters making the
  compiler skip, memoization for correctness, row-height mismatch, container without a
  height). Each with broken code, real output, symptom, diagnosis, fix:
  1. Index keys in a windowed table (if 2.10.7 did not use it): local row state (an
     expanded detail) jumps to another order after scrolling, because keys are window
     positions; fix: order ids (Section 2.2.4).
  2. A memoized child that reads a context value changing on every parent render (the
     provider value is an inline object): memo and the compiler cannot help the reader;
     the fix is a stable provider value (useMemo or module constant, Section 2.5.4) or
     splitting the context; real output with Profiler counts compiled and uncompiled.
  3. Optimizing the wrong thing: a slow commit caused by one expensive formatter call
     per row (an `Intl.NumberFormat` constructed per row; the writer checks it is
     measurably repeated work through call counts, not timings) while memo was added
     elsewhere; diagnosis via the render log and call counts; fix: create the formatter
     once per tenant (as useFormatMoney does) and memoize the right thing. The writer may
     replace it with another measured case and records it.
  4. Debugging method: render log per Profiler id; show-compiled and the compiler logger;
     `"use no memo"` bisection; DevTools Profiler commit by commit; three runs before
     believing a timing.
- Examples: examples/2.10/clinic-window-index-keys.tsx, examples/2.10/
  clinic-context-churn.tsx, examples/2.10/clinic-wrong-target.tsx.
- Terms defined: none.

### 2.10.10 Exercises

- Six exercises, two per tier, in prose inside `::: exercise` callouts (no code or output
  in the section); solutions in 2.10.14, files in examples/2.10/solutions/
  (self-contained; client files start with `import "../dom.ts";`; may import
  `../render-log.ts` and `../window-range.ts`):
  - Guided 1: wrap two sibling components in Profilers and print `id:phase` for a mount
    and two updates of one of them (ex-profiler-log.tsx).
  - Guided 2: a memo component defeated by an inline object prop; fix it two ways
    (primitives; a module constant) and print counts (ex-memo-props.tsx).
  - Independent 1: an expensive sort with useMemo plus a `memo` row and a useCallback
    handler; prove with counts that typing in an unrelated input recomputes nothing
    (ex-sort-memo.tsx).
  - Independent 2: given a component that mutates a module counter and reads a ref during
    render, rewrite it so show-compiled reports `CompileSuccess` and the compiled run
    skips the child (ex-compiler-fix.tsx; run with show-compiled and the hook).
  - Challenge 1: add `scrollToIndex(i)` to the windowed list (sets the container's
    `scrollTop` so row i is the first visible row, clamped) with a node:test test
    (ex-scroll-to-index.tsx, ex-scroll-to-index.test.tsx).
  - Challenge 2: a pure `windowRange({ count, rowHeight, viewportHeight, scrollTop,
    overscan })` with edge-case tests (top, bottom, empty list, list shorter than the
    viewport, negative or overshooting scrollTop) (ex-window-range.ts,
    ex-window-range.test.ts).
- Exercise solution notes for 2.10.14 are recorded in this plan by the 2.10.10 writer
  (each solution probed with a throwaway run).

### 2.10.11 Interview questions

- 10 questions in `::: interview` callouts: a bold numbered question, a model answer of
  80-100 words, and one follow-up question; follow-up answers (2-3 sentences) in 2.10.14.
  Ceiling 1,050 prose words. Questions:
  1. A screen is slow. How do you find the cause before changing code?
  2. What do `actualDuration` and `baseDuration` tell you, and why are development
     timings misleading?
  3. What does memo compare, and why do inline objects and functions defeat it?
  4. When is useMemo worth it, and what does it cost?
  5. What is useCallback for, and how does it relate to useMemo?
  6. What does React Compiler change in your code at build time?
  7. What happens when the compiler meets code that breaks the Rules of React?
  8. With the compiler on, would you remove existing memo, useMemo and useCallback?
  9. What is virtualization, and what does it cost the user and the developer?
  10. How do you stop a performance fix from regressing later?
- No examples; answers cite the chapter's example files by name. Follow-up notes for
  2.10.14 are recorded in this plan under "Interview follow-up notes".

### 2.10.12 Self-check quiz

- 9 numbered short-answer questions, no answers here. 3 "what does this print" questions
  with code in examples/2.10/quiz/ (Profiler `id:phase` log for a parent update with a
  memo child receiving an inline function; a useMemo calculation count over three
  updates with one unchanged dependency set; windowRange results for two scroll
  positions), shown without output; real output and answer notes recorded in this plan
  under "Quiz answer notes". No quiz question depends on a timing.

### 2.10.13 Summary, cheat sheet and further reading

- Summary paragraph of 2.10.2-2.10.8. Cheat sheet: one runnable, type-checked file
  examples/2.10/cheat-sheet.tsx whose comments state the rules (measure with Profiler;
  stable props for memo; useMemo/useCallback only where measured; the compiler and its
  directives; a windowed list), with real output, run compiled
  (`node --import ./examples/2.10/react-compiler.mts ...`) and uncompiled if the output
  differs in a useful way (writer decides).
- Further reading (fetch each on the day of writing; list only pages that load; at most
  eight bullets): react.dev Profiler, memo, useMemo, useCallback, React Compiler
  introduction/installation, compilationMode and "use no memo", the debugging page,
  React Performance tracks, eslint-plugin-react-hooks reference; the @vitejs/plugin-react
  README (github.com/vitejs/vite-plugin-react). URLs in section 6.

### 2.10.14 Answer Key

- 700-770 prose words: 9 quiz answers with explanations (quiz files re-run, output must
  match the plan notes), all six exercise solutions with real output (files in
  examples/2.10/solutions/), 10 interview follow-up answers of 2-3 sentences each.
  Insert code and output by script from the files and real runs.

## 2. Terms

Owned by this chapter (part-02.md section 3), with the defining section:

| Term | Section |
| --- | --- |
| Profiler API (onRender) | 2.10.2 |
| React DevTools Profiler | 2.10.2 |
| memo | 2.10.3 |
| useMemo | 2.10.4 |
| useCallback | 2.10.4 |
| React Compiler | 2.10.5 |
| virtualization (windowing) | 2.10.7 |

Additional glossary rows allowed (API terms, writer decides and logs): `"use memo"` /
`"use no memo"` directives and compilationMode (2.10.6), profiling build (2.10.2).
Glossed inline, no rows: memoization, referential equality, shallow comparison, cache
hit/miss, overscan, spacer row, Babel and Babel plugin, Rules of React, bail out.

Cross-referenced, not redefined: render and commit phases (2.1.5), pure rendering and
Strict Mode (2.1.6), keys and identity (2.2.4), Rules of Hooks (2.3.2), Object.is bail-out
and updater function (2.3.3), derived state and lifting (2.3.5), effects and dependency
arrays (2.4.2, 2.4.3), refs (2.4.4), context and its re-render rule (2.5.3, 2.5.4),
passing children (2.5.2), TanStack Query data (2.6), transitions and useDeferredValue
(2.7.4, 2.7.5), lazy and code splitting (2.7.6), selector, Zustand, useShallow (2.9.3,
2.9.4), state colocation (2.9.2). Other Parts, chapter level: 1.4 (Object.is), 1.9
(memory and runtime performance), 3.10 (Core Web Vitals), Part 03 (Next.js compiler
setup, Server Components), Part 08 (supply chain), Part 10 (ESLint setup, Vitest).

Not used or named at all: virtualization library code, Reselect code (named once),
ESLint installation, the oxc compiler option in code.

## 3. Lab

Matches part-02.md section 6, row 2.10 (creates web/src/orders/VirtualOrderTable.tsx +
test, web/src/perf/measure.tsx; changes vite.config.ts; needs 2.5-2.9). Needs from
earlier chapters: OrderTable.tsx (compound table, private TableContext, `Order`,
`SortColumn`, render-prop Rows, Empty), OrderHistory.tsx (Results, Row with onOpen,
useDeferredValue search, lazy OrderDetails), fake-server.ts (`demoSeed`, `TenantSeed`,
search on id and customer), App.tsx (tenant list, keyed CartStoreProvider),
TenantContext.tsx (`useFormatMoney`), web/test/render.tsx (StrictMode `render`, `click`,
`type`), web/test/dom.ts (happy-dom, CSS load hook), web/test/query.tsx, tenant.tsx.

Install plan (exact pins, `-E`). babel-plugin-react-compiler 1.0.0 depends on
@babel/types ^7.26.0 and has no peers. @vitejs/plugin-react 6.3.0 lists optional peers
@rolldown/plugin-babel ^0.1.7 || ^0.2.0 || ^0.3.0, babel-plugin-react-compiler ^1.0.0 and
oxc-transform-react. @rolldown/plugin-babel 0.3.1 peers on @babel/core ^7.29.0 ||
^8.0.0-rc.1 and rolldown ^1.0.0-rc.5 (provided by Vite 8). Babel 7 is chosen over Babel 8
(@babel/core 8.1.3 is npm "latest"): with Babel 8 the compiler's own typings
(dist/index.d.ts, built against @babel/types 7) fail `tsc` under the project's
`skipLibCheck: false` (11 errors in the probe), while Babel 7.29.13 with
@types/babel__core 7.20.5 type-checks clean; both produced byte-identical Vite builds in
the probe.
- Section 2.10.5: repository root devDependencies, `npm install -E -D
  babel-plugin-react-compiler@1.0.0 @babel/core@7.29.13 @types/babel__core@7.20.5
  @babel/plugin-transform-typescript@7.29.15 @babel/plugin-transform-react-jsx@7.29.7`.
- Section 2.10.8: acme-orders devDependencies (build and test tooling only), from
  acme-orders/ `npm install -E -D babel-plugin-react-compiler@1.0.0
  @rolldown/plugin-babel@0.3.1 @babel/core@7.29.13 @types/babel__core@7.20.5
  @babel/plugin-transform-typescript@7.29.15 @babel/plugin-transform-react-jsx@7.29.7`
  (the last two for web/test/react-compiler.mts and the health test).
Both commands and their real output are shown in those sections and logged in
decisions.md.

Creates in acme-orders/web/:
- src/perf/generateOrders.ts (lab addition): `generateOrders(count, { prefix, currency,
  startNumber })` returning `Order[]` deterministically (no `Math.random`, no clock):
  customers from a fixed list by index, totals in integer minor units from an arithmetic
  rule, ISO dates "2026-MM-DD" from the index, statuses cycling. No JSX.
- src/perf/measure.tsx: `createRenderLog()` returning `{ onRender, entries, counts(),
  clear() }` (`counts()` gives `{ [id]: { mount, update, "nested-update" } }`), and
  `Measure({ id, log, children })` rendering `<Profiler id onRender={log.onRender}>`.
  Used by tests and, optionally, wrapped around OrderHistory in development only if the
  writer finds a clean way (not required; Profiler is inert in production builds).
- src/orders/VirtualOrderTable.tsx: `VirtualOrderTable({ orders, children: renderRow,
  empty, rowHeight = 36, viewportHeight = 432, overscan = 5 })` rendering
  `<OrderTable orders>` with the sort headers, a scroll container `<div>` with a fixed
  height and `overflow-y: auto`, `<table aria-rowcount={rows.length + 1}>` (header counts
  as row 1), a windowed `<tbody>` with spacer rows only when their height is above 0
  (`aria-hidden`), rendered rows keyed by order id with `aria-rowindex`, and
  `OrderTable.Empty`. A small pure `windowRange(...)` lives in the same file or in
  src/perf/windowRange.ts (writer decides; same contract as Challenge 2's, written
  independently). Sorting still applies to all orders (the window shows the sorted
  rows). No memo/useMemo/useCallback.
- src/orders/VirtualOrderTable.test.tsx: with 5,000 generated orders: at most
  `ceil(viewport/row) + 2*overscan` body rows rendered (not 5,000); after setting
  `scrollTop` and dispatching `scroll` in `act`, the first rendered `aria-rowindex`
  matches the computed range; sorting by total puts the largest total first in the window;
  three orders render without spacers (existing OrderHistory expectations); empty list
  shows the empty message; `onOpen` receives the clicked order's id; a Profiler-based
  test that the windowed mount's commit count is 1 and that a scroll commits without
  remounting rows outside the window. No timing assertions (a `baseDuration` comparison
  only if stable across 10 runs; otherwise omitted).
- src/perf/compiler.test.ts (lab addition): compiles every non-test `.tsx` file under
  web/src with Babel and the compiler `logger`, asserts no `CompileError` except the
  documented, expected skip of CheckoutForm (try/finally in the component body, probe
  2026-11-25: "(BuildHIR::lowerStatement) Handle TryStatement with a finalizer
  ('finally') clause"; SubmitButton in the same file compiles), and that
  VirtualOrderTable's components compile. CheckoutForm is not refactored (Chapter 2.8's
  code and tests stay as they are; the text explains that a skip is safe: the component
  simply runs uncompiled).
- test/react-compiler.mts (lab addition): the same hook as examples/2.10/
  react-compiler.mts (copied, not imported; header comment says so).

Changes in acme-orders/ (additive; existing tests keep their assertions):
- web/vite.config.ts: `defineConfig(({ mode }) => ({ plugins: [react(), babel({ presets:
  [reactCompilerPreset()] })], resolve: { alias: mode === "profiling" ? [{ find:
  "react-dom/client", replacement: "react-dom/profiling" }] : [] } }))` (the array alias
  form; the object form with a conditional fails tsc, probe). Title comment kept.
- package.json scripts: `"build:web:profiling": "vite build web --mode profiling"`,
  `"test:compiled": "tsx --tsconfig web/tsconfig.json --import ./web/test/react-compiler.mts
  --test \"{src,web}/**/*.test.*\""` (probe: the existing 85 web tests all pass compiled
  and uncompiled); devDependencies per the install plan.
- web/src/orders/OrderTable.tsx: one exported hook, `useOrderTableRows()` (returns the
  sorted rows from the private context; throws outside `<OrderTable>` like the parts do),
  so VirtualOrderTable can render a windowed body. Nothing else changes.
- web/src/orders/OrderHistory.tsx: Results renders `<VirtualOrderTable orders={data}
  empty=...>{(order) => <Row order={order} onOpen={onOpen} />}</VirtualOrderTable>`
  instead of the full table; OrderHistory.test.tsx must pass unchanged (three orders fit
  the window; no spacers).
- web/src/api/fake-server.ts: `demoSeed` gains `"acme-bulk"` (prefix "B", USD, two
  products, `generateOrders(5000, ...)`); web/src/App.tsx: tenants list gains `{ id:
  "acme-bulk", currency: "USD", locale: "en-US" }`. App.test.tsx and fake-server.test.ts
  must pass unchanged (the writer checks any test that enumerates tenants or seeds).
- Build outputs to report: `npm run build:web` before (current) and after the compiler
  (probe on a copy of the lab app: main chunk 367.97 kB with the compiler; the writer
  records the real before/after numbers and the OrderDetails lazy chunk), and
  `npm run build:web:profiling` (probe: builds; contains Profiler timing code).

`npm test`, `npm run test:compiled`, `npm run typecheck`, `npm run build:web` and
`npm run build:web:profiling` must pass in acme-orders/.

## 4. Word budget

6,600 prose words (Part plan target 6,500; course/decisions.md 2026-11-19 sets plan
targets near 6,600 with ~400 words of headroom under 7,000; within 10% of 6,500, so not a
deviation). Core sections 2.10.2-2.10.7 total 3,000; interview 1,050 (10 questions,
80-100-word answers); Answer Key 700 (floor; ceiling 770). Per-section budgets in section
1; they are ceilings.

## 5. Versions (`::: version` box in 2.10.1)

From course/versions.md: Node.js 26.13.1, TypeScript 6.0.3, React and react-dom 19.3.1,
@types/react and @types/react-dom 19.3.0, tsx 4.23.15, @happy-dom/global-registrator
21.0.4, Vite 8.3.8, @vitejs/plugin-react 6.3.0, babel-plugin-react-compiler 1.0.0,
@rolldown/plugin-babel 0.3.1, @babel/core 7.29.13 (with @types/babel__core 7.20.5,
@babel/plugin-transform-typescript 7.29.15 and @babel/plugin-transform-react-jsx 7.29.7
for running compiled examples headlessly). Zustand 5.1.0 only if 2.10.4's memoized
selector example imports it. TanStack Virtual 3.14.28 and react-window 2.5.4 are named
in 2.10.7 (not installed; not in the box).

Version notes inside sections: React Compiler 1.0 is stable (2.10.5); plugin-react 6
removed the inline `babel` option, Babel plugins go through @rolldown/plugin-babel and
`reactCompilerPreset` (2.10.6); plugin-react's `compiler: true` Rust option is
experimental and its oxc-transform-react peer range (`>=0.152.0 <0.157.0`) excludes the
current 0.158.0 (2.10.6); Babel 7 chosen although Babel 8 is npm latest (2.10.5); the
eslint-plugin-react-hooks reference page is marked as documenting an RC on react.dev
while npm latest is 7.1.1 (2.10.6, one sentence if the rules are named).

## 6. Verification notes

Checked on 2026-11-25 (Node 26.13.1, react 19.3.1, happy-dom 21.0.4, tsx 4.23.15).

- npm registry: babel-plugin-react-compiler latest 1.0.0 (published 2025-10-07;
  dependencies @babel/types ^7.26.0; no peers; experimental builds only otherwise). Vite
  latest 8.3.8 (8.4.0-beta.2 exists); @vitejs/plugin-react latest 6.3.0 (2026-11-09),
  optional peers listed in section 3. @rolldown/plugin-babel latest 0.3.1 (2026-11-09).
  @babel/core: latest 8.1.3 (2026-11-20), v7 tag 7.29.13 (2026-11-04). @types/babel__core
  7.20.5 (2023-11-20, latest). @babel/plugin-transform-typescript 7.29.15 (2026-11-20,
  latest 7.x; 8.0.7 is latest). @babel/plugin-transform-react-jsx 7.29.7 (2026-05-25,
  latest 7.x; 8.0.1 latest). eslint-plugin-react-hooks latest 7.1.1. oxc-transform-react
  latest 0.158.0. @tanstack/react-virtual latest 3.14.28 (2026-11-22); react-window
  latest 2.5.4 (2026-11-21). react-dom 19.3.1 exports `./profiling`.
- Docs fetched 2026-11-25:
  - https://react.dev/learn/react-compiler/installation: `npm install -D
    babel-plugin-react-compiler@latest`; Babel: the plugin must run first; Vite with
    `reactCompilerPreset` from @vitejs/plugin-react 6.0.0+ plus `@rolldown/plugin-babel`
    (`plugins: [react(), babel({ presets: [reactCompilerPreset()] })]`); plugin-react
    6.0.0 removed the inline `babel` option; alternative `babel({ plugins:
    ['babel-plugin-react-compiler'] })`; verify with the DevTools "Memo ✨" badge or
    output importing `c as _c` from "react/compiler-runtime"; lint rules in
    eslint-plugin-react-hooks; designed for React 19, supports 17 and 18.
  - https://react.dev/learn/react-compiler/introduction: build-time; memoizes components
    (skips cascading re-renders), expensive calculations, JSX, inline handlers;
    memoization not shared across components; useMemo/useCallback stay as escape hatches;
    keep existing memoization or test before removing; "stable".
  - https://react.dev/reference/react-compiler/compilationMode: `infer` (default),
    `annotation`, `syntax` (Flow), `all` (not recommended); infer = PascalCase or `use`
    name AND creates JSX or calls hooks; `"use no memo"` always skips.
  - https://react.dev/reference/react-compiler/directives/use-no-memo: function or module
    level, must be first in the body; temporary escape hatch; overrides all modes.
  - https://react.dev/reference/react-compiler/configuration: compilationMode, target,
    panicThreshold (`'none'` shown, "skip components with errors instead of failing the
    build"), logger (`logEvent(filename, event)`, `CompileSuccess` shown), gating.
  - https://react.dev/learn/react-compiler/debugging: compiler errors rare; it skips code
    that may break the rules; runtime issues come from undetected violations;
    memoization-for-correctness patterns; isolate with `"use no memo"`.
  - https://react.dev/reference/eslint-plugin-react-hooks: 17 rules in `recommended`;
    page front matter says rc. Plugin README (github.com/facebook/react, packages/
    eslint-plugin-react-hooks): flat config `reactHooks.configs.flat.recommended`;
    `recommended-latest` for experimental compiler rules.
  - https://react.dev/reference/react/Profiler: props, onRender parameters, phases
    including "nested-update", production profiling needs a profiling build, overhead.
  - https://react.dev/reference/dev-tools/react-performance-tracks: Scheduler and
    Components tracks; profiling builds via `react-dom/profiling` with a bundler alias.
  - https://react.dev/reference/react/memo, /useMemo, /useCallback: as summarized in
    sections 2.10.3-2.10.4 (Object.is per prop; compiler makes memo usually unnecessary;
    Strict Mode double calculation; cache may be discarded; console.time and the ~1 ms
    example; CPU throttling and production builds for timing; useCallback's three uses).
  - https://react.dev/learn/react-developer-tools: names the Components and Profiler
    panels only; no Profiler UI details.
  - @vitejs/plugin-react 6.3.0 README (npm readme; github.com/vitejs/vite-plugin-react):
    "Babel React Compiler" section: install `@rolldown/plugin-babel @babel/core
    babel-plugin-react-compiler`, `@types/babel__core` for TypeScript with Babel 7,
    `reactCompilerPreset({ compilationMode, target })`, filter override tip; "Rust React
    Compiler" section: `react({ compiler: true })` with oxc-transform-react,
    experimental.
- Throwaway probes (scratchpad, deleted; not quoted):
  - Babel `transformSync` with the compiler (Babel 8.1.3 and Babel 7.29.13 both) on a
    two-component file: output imports `{ c as _c } from "react/compiler-runtime"`,
    `const $ = _c(6)`, checks such as `if ($[0] !== onOpen || $[1] !== order.id)`, cached
    handler and JSX; logger `CompileSuccess OrderRow`, `CompileSuccess Counter`. With
    `parserOpts: { plugins: ["typescript", "jsx"] }` the output keeps TSX and types
    (Babel 8's syntax-typescript `isTSX` option failed to parse JSX; parserOpts works in
    both).
  - Headless compiled runs: the load hook described in section 1 (Babel 7 + compiler +
    transform-typescript + transform-react-jsx) ran a Parent/Child example: uncompiled
    `child:mount parent:mount` then `child:update parent:update` x3; compiled
    `child:mount parent:mount parent:update parent:update parent:update`; three runs
    identical; same with `node --import tsx --import <hook>`, `<hook>` alone, and
    `tsx --import <hook>`. A hook that post-processes tsx's output does nothing (JSX
    already compiled away). Node's `stripTypeScriptTypes` also worked but prints an
    ExperimentalWarning, so the Babel TypeScript plugin is used instead.
  - Compiler diagnostics via logger: module counter mutation -> `CompileError` "This value
    cannot be modified" / "Modifying a variable defined outside a component or hook is
    not allowed. Consider using an effect" (compiled counts unchanged, `{ parent: 4,
    child: 4 }`); `ref.current` in render -> "Cannot access refs during render" with a
    long description; `"use no memo"` -> `CompileSkip`.
  - acme-orders/web components through the compiler: all compile except CheckoutForm
    ("(BuildHIR::lowerStatement) Handle TryStatement with a finalizer ('finally')
    clause"); SubmitButton compiles; main.tsx and ErrorBoundary.tsx have no compiled
    functions (no events).
  - Vite 8.3.8 + @vitejs/plugin-react 6.3.0 + @rolldown/plugin-babel 0.3.1 with
    `reactCompilerPreset()`: a tiny app builds; unminified output contains
    `(0, import_compiler_runtime.c)(5)` and `$[0] !== n` checks; Babel 7 and Babel 8
    builds identical (same hash). A copy of acme-orders/web builds with the compiler
    (main chunk 367.97 kB, OrderDetails chunk 1.59 kB) and `tsc -p web` passes with
    Babel 7 typings; with Babel 8 the compiler's d.ts fails tsc (11 errors, missing zod
    module and Babel 7/8 type mismatches; zod is present in acme-orders, so only the
    Babel mismatch remains relevant). Profiling mode alias builds and the bundle contains
    `actualDuration` (21 occurrences vs 0 in the normal build); the conditional object
    alias form failed tsc (TS2769), the array form passes.
  - The existing 85 web tests pass uncompiled and compiled (`tsx --tsconfig
    web/tsconfig.json --import <hook> --test "web/**/*.test.*"`).
  - Windowing in happy-dom: `scrollTop` assignment is stored (4000) and a dispatched
    `scroll` event reaches React's onScroll; 5,000 orders -> 13 rendered rows at mount
    and rows 123-138 after scrolling to 4000 px (32 px rows, 320 px viewport, overscan
    3); full table 5,000 rows; full mount `actualDuration` 72-79 ms over four runs (not
    to be quoted).

Not verified yet (writers must check before relying on them):
- React DevTools Profiler UI details beyond the panel's existence and the "Memo ✨"
  badge (2.10.2, 2.10.5, 2.10.8).
- `panicThreshold` values other than `"none"` and the default (2.10.6).
- Whether onRender fires for a memo-skipped child's Profiler in an uncompiled run (the
  compiled probe showed no call) (2.10.3).
- `NODE_ENV=production` headless run: onRender never called and `act` unavailable
  (2.10.2 what-if b).
- The memoization-for-correctness mistake reproduced headlessly (2.10.6).
- What-if (c) of 2.10.6 (`"use memo"` on a lowercase function in annotation mode).
- Whether existing App/OrderHistory/fake-server tests enumerate tenants or count table
  rows in a way the lab changes would break (2.10.8).
- The before/after `build:web` sizes on the real lab (2.10.8).
- Further-reading URLs (fetch on the day of writing).

## 7. Notes recorded by section writers

(Exercise solution notes, interview follow-up notes and quiz answer notes are added here
by the 2.10.10, 2.10.11 and 2.10.12 writers.)

### Exercise solution notes (2.10.10)

Each solution was probed on 2026-11-25 with a throwaway file under
examples/2.10/solutions/ (deleted afterwards); the 2.10.14 writer recreates and reruns.

- Guided 1, ex-profiler-log.tsx: `Counter` (useState button) and `Footer` each wrap
  their output in their own `<Profiler>` sharing `createRenderLog()`; mount, two clicks;
  probe printed `counter:mount footer:mount counter:update counter:update`.
- Guided 2, ex-memo-props.tsx: three memo components (inline `{ cents, currency }`
  object prop; primitive `cents`/`currency` props; module constant `PRICE`), Profiler
  inside each; `log.clear()` after mount, three parent clicks; probe `{ object: 3 }`
  (primitive and constant 0, absent from counts).
- Independent 1, ex-sort-memo.tsx: 200 generated orders, `useMemo` sort (module `sorts`
  counter, fine uncompiled), memo `Row` with Profiler inside, `useCallback` onOpen
  setting `open` state, an unrelated note input typed via `type()` three times; probe
  `sorts mount 1, typing 0; row renders {}`.
- Independent 2, ex-compiler-fix.tsx: the given broken panel is compiler-bailouts.tsx's
  pattern (module counter + `ref.current` in render); fix: delete both, count with a
  Profiler inside `Panel` and `Badge`. show-compiled: `CompileSuccess Badge`,
  `CompileSuccess Panel`; three clicks uncompiled `{ badge: 3, panel: 3 }`, compiled via
  react-compiler.mts `{ panel: 3 }`.
- Challenge 1, ex-scroll-to-index.tsx + .test.tsx: export pure
  `scrollTopFor(i, count) = clamp(i * ROW_HEIGHT, 0, count * ROW_HEIGHT - VIEWPORT)`;
  `scrollToIndex` sets the container ref's `scrollTop` and dispatches `scroll` (happy-dom
  does no layout); a button calls `scrollToIndex(500)`; tests: clamp (-5 -> 0, 99 of 100
  -> 2880) and, after the click in 10,000 items, the 4th rendered item (overscan 3) is
  `Item 500`; 2 tests pass.
- Challenge 2, ex-variable-range.ts + .test.ts (replaces the plan's fixed-height
  windowRange challenge, already built and tested in 2.10.7): `offsets(heights)` prefix
  sums and `variableRange({ offs, scrollTop, viewportHeight, overscan })` using a binary
  search for the last offset <= y; heights [40,20,100,20,20,300,20], viewport 100:
  top -> {0,3}; scrollTop 170 overscan 1 -> {2,7}; empty -> {0,0}; -50 -> {0,3};
  9999 -> {6,7}; 5 tests pass.

### Interview follow-up notes (2.10.11 writer, 2026-11-25)

Every example cited in 2.10.11 was re-run with Node 26.13.1 on 2026-11-25 (all 37
`node` runs pasted in 2.10.2-2.10.9, compared line by line); outputs matched the book.
2.10.14 writes each answer in 2-3 sentences; no new example files are needed.

1. A profiling build is larger and slower (the lab's profiling bundle is 17.53 kB
   larger and contains `actualDuration`), and each Profiler costs CPU and memory
   (Section 2.10.2). Serve it to staging or a small opt-in group, never everyone.
2. Strict Mode runs component bodies twice in development, but React commits once, and
   onRender runs once per commit; profiler-basics.tsx printed "same log under
   StrictMode: true".
3. When the state only one subtree uses moves into that subtree (Section 2.9.2), or the
   owner passes children (Section 2.5.2), the parent's update no longer reaches the
   expensive siblings at all: no comparison, no custom `arePropsEqual`, nothing to
   keep stable (Section 2.10.3 trade-offs).
4. Measure first, then render less: move state down, derive less, keep the input
   responsive with useDeferredValue (Section 2.7.5) or window the result
   (Section 2.10.7); useMemo comes after a measurement shows the calculation itself is
   the cost (Section 2.10.4 trade-offs).
5. With `setRecent((r) => [id, ...r].slice(0, 3))`, the handler reads the latest list
   from React instead of closing over `recent`, so `recent` is not a dependency and the
   function keeps its identity across updates; listing `recent` would give a new
   `onOpen` after each open and re-render every memo row (memoized-order-history.tsx).
6. The compiler finds components by their JSX and hooks in the source; once the JSX
   transform (or tsx's loader) has turned JSX into `jsx()` calls, it finds nothing to
   compile, so react.dev requires it to run first (Section 2.10.5: compiling tsx's
   output changed no counts).
7. `annotation` compiles only functions marked `"use memo"` (compiler-directives.tsx:
   only OrderBadge and totalCell), so a team opts in one audited component at a time
   and rolls back by deleting a line; `infer` suits new apps (Section 2.10.6).
8. React DevTools shows the "Memo ✨" badge on compiled components (react.dev); in the
   bundle, compiled modules import `c` from "react/compiler-runtime". Headlessly,
   show-compiled.mts or the logger reports `CompileSuccess <name>`.
9. In the parent, keyed by order id (lifting state up, Section 2.3.5):
   clinic-window-index-keys.tsx's lifted variant kept A-0005 expanded "far and back",
   while id keys alone lost it ("none") when the row unmounted.
10. Durations vary between runs and machines (timing-noise.tsx: three timings differed
    while commit logs matched), so a time threshold makes CI flaky or too loose to
    catch anything; counts are deterministic. Timing belongs in profiling sessions on
    staging, repeated (Section 2.10.9).

### Quiz answer notes (2.10.12 writer, 2026-11-25)

Code questions were run from the repository root with Node 26.13.1, React 19.3.1,
happy-dom 21.0.4 and babel-plugin-react-compiler 1.0.0 (three runs each, identical,
nothing on stderr); the output below is real (2.10.14 re-runs them and pastes it with
the command line). The quiz files import only ../dom.ts, ../render-log.ts and
../window-range.ts.

1. Code: examples/2.10/quiz/q1-inline-handler.tsx. Real output:
   ```text
   $ node --import tsx examples/2.10/quiz/q1-inline-handler.tsx
   refresh:update panel:update
   $ node --import ./examples/2.10/react-compiler.mts examples/2.10/quiz/q1-inline-handler.tsx
   panel:update
   ```
   Intended answer: uncompiled, Title is skipped and Refresh re-renders; compiled, only
   Panel renders.
   Explanation: memo compares props with `Object.is`; the inline arrow is a new function
   each render, so Refresh's comparison fails while Title's string matches (2.10.3,
   memo-defeated.tsx). The compiler caches the arrow (it reads nothing that changes) and
   the elements, so Refresh gets the same prop and is skipped (2.10.5);
   show-compiled.mts reports `CompileSuccess` for Title, Refresh and Panel. The inner
   Profiler reports before the outer one.
2. Durations vary between runs and machines (timing-noise.tsx, 2.10.2), so a timing
   assertion is flaky or too loose; phases and counts are deterministic. Production
   builds disable profiling, so onRender is never called (profiler-production.tsx: 0
   calls); profile production with a profiling build (`react-dom/profiling`, 2.10.2,
   lab 2.10.8).
3. Code: examples/2.10/quiz/q2-memo-deps.tsx. Real output:
   ```text
   $ node --import tsx examples/2.10/quiz/q2-memo-deps.tsx
   mount: calculations 1, shown 2
   a: calculations 1, shown 2
   b: calculations 2, shown 2
   c: calculations 3, shown 0
   ```
   Intended answer: the calculation runs at mount, not for (a), again for (b) and (c).
   Explanation: useMemo compares each dependency with `Object.is` (2.10.4): (a) passes
   the same `paid` object and string; (b) passes a new object with the same contents,
   which is not `Object.is`-equal; (c) changes `query`. "Mei" matches only Mei Chen,
   whose order is open, so 0 is shown.
4. No. memo compares props only; a context value change re-renders every reader,
   memo or not (memo-defeated.tsx: "context renders in 3 clicks: 3", 2.10.3).
5. Code: examples/2.10/quiz/q3-window.ts. Real output:
   ```text
   $ node --import tsx examples/2.10/quiz/q3-window.ts
   scrollTop 1000: first 22, last 38
   scrollTop 39990: first 996, last 1000
   ```
   Intended answer: rows 22-37, then 996-999 (last is excluded).
   Explanation: first = floor(scrollTop / 40) - 3 = 25 - 3; last = ceil((1000 + 400) /
   40) + 3 = 38. Near the end, floor(999.75) - 3 = 996 and ceil(40390 / 40) + 3 = 1013 is
   clamped to count, 1000 (2.10.7, window-range.ts).
6. It bails out: that component is not compiled (logger `CompileError ... This value
   cannot be modified`) and runs as written, with no automatic memoization; the rest of
   the file is still compiled (compiler-bailouts.tsx, 2.10.5). Fix: move the side
   effect into an effect or handler; count renders with Profiler.
7. `"use no memo"` opts one component or hook out of compilation: a temporary escape
   hatch with a TODO while a bug is fixed (memo-for-correctness.tsx, 2.10.6).
   `annotation` compiles only functions marked `"use memo"` (compiler-directives.tsx),
   for opting a large legacy app in one audited component at a time; `infer` suits new
   apps (2.10.6).
8. No. Keep them: removing them can change compiled output (react.dev, 2.10.6); the
   compiler keeps them as escape hatches (2.10.5 trade-offs). Remove one only with a
   measurement and tests that show nothing changes.
9. The row height constant used by the arithmetic disagrees with the CSS row height
   (window-height-mismatch.tsx: CSS 24 px vs ROW_HEIGHT 32 left a 32 px blank band).
   Fix: one constant for CSS and arithmetic, or measure rows (ResizeObserver) as
   libraries do for variable heights (2.10.7).
