# Chapter 2.9 Plan — Client State Management at Scale

Status: approved (automatic, 2026-11-25)

Written 2026-11-24. Binding for sections 2.9.1-2.9.13. Follows course/plans/part-02.md
(term ownership section 3, allowed-before-taught section 4, toolchain section 5, lab arc
section 6 row 2.9, budget section 7) and course/decisions.md (default anatomy mapping;
fully automatic mode, 2026-11-18; "Examples must not import acme-orders code" and
"Planning rules from the Chapter 2.2 review", 2026-11-19; "Section budgets are ceilings
from Chapter 2.4", 2026-11-19; solutions in examples/2.9/solutions/; compiler errors
from examples/2.9/broken/; happy-dom registered before react-dom is loaded, Chapter 2.3
plan; per-tenant persisted cart with `isCartState`, Chapter 2.4 plan and Section 2.4.7;
TenantContext and `<Cart key={tenant.id}>`, Section 2.5.7). Lab additions beyond the
Part plan's file list are listed in section 3 and logged in course/decisions.md; they
are additive and do not change the lab arc.

## 1. Sections

Files live in book/02-react/. Examples live in examples/2.9/, are .tsx (or .ts when they
contain no JSX), and run from the repository root with
`node --import tsx examples/2.9/<file>.tsx`. Tests run with
`node --import tsx --test <file>`. Files under examples/ never import from acme-orders/
and never import from another chapter's folder.

### Toolchain rules (binding; from Chapters 2.3-2.8)

- examples/2.9/dom.ts: a copy of examples/2.8/dom.ts (registers happy-dom, sets
  `IS_REACT_ACT_ENVIRONMENT`, exports `type`, `sleep`, `cleanup`; header comment says
  Chapter 2.9) with one change: `GlobalRegistrator.register({ url:
  "https://acme.test/" })`, because happy-dom's default page is `about:blank`, where
  `history.pushState` does not change `location` (probe 2026-11-24: with the URL set,
  `pushState` changes `location.search` and `history.back()` fires one `popstate`). Every
  client-rendering example imports it first (`import "./dom.ts";`; solutions and quiz
  files `import "../dom.ts";`). Say so once in 2.9.2. Store examples without React
  (vanilla stores, persist) still import dom.ts when they need `localStorage`.
- No fake API this chapter: client state needs none. Do not copy examples/2.8/fake-api.ts.
- Dependencies (exact pins, `-E`; see the install plan in section 3): zustand in Section
  2.9.4, @reduxjs/toolkit and react-redux in Section 2.9.6 (root devDependencies only).
  No example imports zustand before 2.9.4 or Redux before 2.9.6. Never import `immer`
  or `use-sync-external-store` directly: they are only transitive dependencies (Immer
  through @reduxjs/toolkit, use-sync-external-store through react-redux); Immer's
  `produce` is reached as `createNextState` from @reduxjs/toolkit (typings checked).
- Render without `<StrictMode>` unless the point is Strict Mode. Render-count examples
  print counts from a module-level counter object (as in Section 2.5.4).
- The tearing example renders without `act` (as examples/2.7/interrupted-render.tsx did):
  it sets `IS_REACT_ACT_ENVIRONMENT` to false, starts a transition render of slow
  components and changes the store from a timer. Run it three times; print only
  run-stable facts (number of cells, the set of distinct values). If a run differs,
  widen the timing margins before pasting, and say which parts vary.
- Every quoted compiler error comes from a file in examples/2.9/broken/ (its own
  tsconfig.json copied from examples/2.8/broken/, comment updated), captured as
  `npx tsc -p examples/2.9/broken | grep <file-stem> | fold -s -w 90`.
- Every quoted runtime warning or error is real console output of a saved example
  (`2>&1 | fold -s -w 90`, trimmed with `grep`, `head` or `cut` and said so; stack
  traces are cut, never invented). No claim rests on a deleted probe. Code and output
  blocks are inserted from the files and real runs; no trailing spaces in pasted output.
- Timings: print order of events, counts and screen text, not durations.
- Opinions are stated as opinions with a reason ("I recommend ... because ...").

Mapping: the default from course/decisions.md (2026-11-17): 2.9.1 combines items 1 and
2; five core sections; then one section each for anatomy items 4-10 (13 sections).
Placement: state colocation and URL as state share 2.9.2 (where state lives, before any
store); external store, useSyncExternalStore, selector and the tearing demo share 2.9.3;
Zustand basics (create, selectors, useShallow, createStore/useStore) get 2.9.4; the
persist middleware and scoped stores (one store per tenant through context) get 2.9.5
(no new Part-plan term; needed by the lab's tenant safety); Redux Toolkit, react-redux
and Immer share 2.9.6 (comparison only, no lab code).

| No. | Title | File | Anatomy item | Words (ceiling) |
| --- | --- | --- | --- | --- |
| 2.9.1 | Why this matters, objectives and prerequisites | 2.9.01-why-this-matters.md | 1, 2 | 350 |
| 2.9.2 | Where client state lives: colocation and the URL | 2.9.02-colocation-url-state.md | 3 (core) | 550 |
| 2.9.3 | External stores and useSyncExternalStore | 2.9.03-external-stores.md | 3 (core) | 650 |
| 2.9.4 | Zustand: stores, selectors and useShallow | 2.9.04-zustand.md | 3 (core) | 650 |
| 2.9.5 | Persisted and scoped stores | 2.9.05-persist-scoped-stores.md | 3 (core) | 550 |
| 2.9.6 | Redux Toolkit, react-redux and Immer | 2.9.06-redux-toolkit-immer.md | 3 (core) | 600 |
| 2.9.7 | Guided lab: the cart and preferences in Zustand stores | 2.9.07-lab-zustand-cart.md | 4 | 600 |
| 2.9.8 | Common mistakes and debugging clinic | 2.9.08-debugging-clinic.md | 5 | 350 |
| 2.9.9 | Exercises | 2.9.09-exercises.md | 6 | 200 |
| 2.9.10 | Interview questions | 2.9.10-interview.md | 7 | 1,050 |
| 2.9.11 | Self-check quiz | 2.9.11-quiz.md | 8 | 150 |
| 2.9.12 | Summary, cheat sheet and further reading | 2.9.12-summary.md | 9 | 200 |
| 2.9.13 | Answer Key | 2.9.13-answer-key.md | 10 | 700 |
| | Total | | | 6,600 |

Budgets are ceilings (course/decisions.md 2026-11-19): aim for 90-100% of each; do not
use a +10% allowance. The Answer Key is a floor of 700 and a ceiling of 770.

Rules learned from the Chapter 2.1-2.8 reviews, binding here:

- Every core section (2.9.2-2.9.6) gives steps 7, 8 and 9 of the style guide their own
  `###` subsections. Step 7 has broken code with real output, symptom, a real-app
  diagnosis (what you would see in the browser or DevTools) and fix. A step (or a part
  of step 9: performance, security, testing) that does not apply is stated in one
  sentence, never skipped silently. Every review so far spent its headroom deepening
  steps 7-9; write them fully the first time.
- Gloss a word at first use if no earlier section defined it (for example "singleton",
  "subscription", "listener", "middleware", "rehydration", "draft", "proxy" as a
  Chapter 1.3 refresher, "search params", "history entry").
- At most 25% of a section's lines are bullets or tables. Defined terms are bold at
  their definition. One comparison table is allowed in 2.9.6 (Zustand vs Redux Toolkit
  vs context vs a hand-written store) and one in the lab (hand-written vs Zustand).
- Behavior claims (re-render counts, hydration timing, error texts) are backed by runs
  whose output shows them, or by a cited docs sentence in the writer's own words when
  they cannot be shown headlessly (say so).
- Tearing is owned by Section 2.7.4: cite it, do not redefine it; 2.9.3 shows it for the
  first time with real output and shows the fix.
- Memoization belongs to Chapter 2.10: no memo, useMemo, useCallback or Reselect
  `createSelector` code; react-redux's warning that mentions "memoized" selectors is
  quoted as output and answered with "select primitives or compare shallowly; memoized
  selectors are Chapter 2.10". Caching the last snapshot inside `getSnapshot` (react.dev's
  rule) is taught as part of useSyncExternalStore's contract, not as memoization.
- Server state stays in TanStack Query (Section 2.6.2): never copy fetched orders into a
  store. 2.9.2 restates the boundary in one paragraph with "Section 2.6.2".
- Context's re-render rule is owned by Section 2.5.4: cite it (every reader re-renders
  when the value changes; split contexts) and show only what a selector adds.
- Routers (React Router, TanStack Router, Next.js `useSearchParams`): name at most once,
  as "a router does this for you (Part 03 for Next.js)"; the book's URL code uses only
  `URLSearchParams`, `history` and `popstate`.

### 2.9.1 Why this matters, objectives and prerequisites

- File holds `# Chapter 2.9 — Client State Management at Scale`, the `::: version` box
  (section 5 below), then `## 2.9.1 ...`.
- Scenario: Acme adds a cart badge to the page header. The cart lives in `Cart`
  (Section 2.4.7), so the team lifted it into `App`: every quantity keystroke now
  re-renders the whole page, order history included. Moving it into a context
  (Chapter 2.5) re-rendered every reader on each change, badge and checkout alike. A
  quick "global module" store read directly during render made the badge and the cart
  total disagree for a moment during a tenant switch rendered in a transition (tearing,
  Section 2.7.4), and a prototype that kept one global cart and swapped its storage key
  showed tenant A's lines under tenant B's header for one render (a privacy incident in
  a multi-tenant product). Separately, the order-history filter lived in `useState`, so
  a clerk who shared the page link or pressed reload lost it. Motivates: colocation
  first, the URL for shareable state, stores with selectors, tenant-scoped persisted
  stores. No code in 2.9.1.
- Objectives (6-7, one line each, bare section numbers): decide where a piece of client
  state should live and keep shareable state in the URL (2.9.2); build an external store
  and read it with useSyncExternalStore without tearing (2.9.3); use Zustand with
  selectors and useShallow (2.9.4); persist a store safely and scope a store per tenant
  (2.9.5); compare Redux Toolkit and Immer with Zustand and choose between them (2.9.6);
  move Acme's cart and preferences into Zustand stores with tests (2.9.7).
- Prerequisites: Sections 2.3.3 (snapshots, Object.is bail-out), 2.3.4 (reducers,
  immutable updates), 2.3.5 (lifting state up, derived state), 2.4.6 (custom hooks;
  useSyncExternalStore named there), 2.4.7 (persisted per-tenant cart, `isCartState`),
  2.5.4 (context re-render rule, splitting), 2.6.2 (server vs client state), 2.7.4
  (transitions, concurrent rendering, tearing); Part 01 at chapter level: 1.1
  (closures), 1.3 (immutability and proxies), 1.4 (Object.is).
- Terms defined: none. Examples: none.

### 2.9.2 Where client state lives: colocation and the URL

- Motivation: the scenario's lifted cart: one keystroke re-renders the whole page; and
  the filter lost on reload. Both are placement problems, not library problems.
- Intuition: a kitchen: knives live at the station that uses them (colocation); only the
  shared pantry is central (a store); the order ticket pinned to the rail is visible to
  everyone and survives a shift change (the URL).
- Definitions and internals:
  - **state colocation** (defined here; extends the one-sentence mention in Section
    2.3.5): keeping each piece of state in the lowest component that needs it, and
    moving it up (lifting, Section 2.3.5), into context (Section 2.5.3) or into a store
    only when more components need it. Why it matters internally: a state update
    re-renders the owner and its subtree (Section 2.1.5), so the owner's height sets the
    cost. Placement ladder (in prose, plus one ASCII figure, Figure 2.9.1 "Where a piece
    of client state lives"): local state -> lifted to the closest common parent ->
    context for rarely changing values (tenant, theme) -> an external store when many
    distant components read different slices of a frequently changing value -> the URL
    when the state must survive reload or be shareable; server data never in any of
    these (Section 2.6.2, TanStack Query).
  - **URL as state** (defined here): treating the address (path and search params,
    glossed: the `?q=ada&sort=total` part, read with `URLSearchParams`) as the source of
    truth for state a user would bookmark, share or expect Back to undo: filters, sort,
    selected tab, page number, an open order id. Writing it: `history.pushState`
    (new history entry, glossed) or `history.replaceState` (same entry); neither fires
    `popstate`, which fires only on Back/Forward (MDN; the writer cites it). Reading it:
    parse `location.search` during render; values are strings, so validate and default
    them (untrusted input).
- Smallest example: two sibling counters with the state at the top vs colocated in each
  counter; real output: render counts per component for three clicks (the colocated
  version re-renders only the clicked counter).
- Realistic: an Acme order filter (`status`, `q`) whose initial value is read from
  `location.search` and whose changes call `history.replaceState` plus `setState`;
  real output: the URL after typing and the filter restored after a simulated reload
  (unmount, mount a new root at the same URL).
- What-if variations (real output): (a) `pushState` instead of `replaceState`: one
  history entry per keystroke (print `history.length`); (b) Back pressed
  (`history.back()`): the URL changes but the component still shows the old filter,
  because nothing subscribed to `popstate` (this is the bridge to 2.9.3, where the URL
  becomes an external store); (c) an invalid value (`?status=hacked`) falls back to the
  default.
- Steps 7-9: mistake: duplicating URL state in `useState` and syncing them with an
  effect (Section 2.4.2), giving an extra render with the stale value (real output:
  render log) or a loop; fix: derive from the URL (derived state, Section 2.3.5).
  Second (short): a store or context used for a value only one component reads (real
  render counts vs the colocated version from the smallest example). Real-app
  diagnosis: React DevTools "Highlight updates when components render" (verify the
  option's name on react.dev that day or describe a render log only), the address bar
  for URL state. Trade-offs: colocation by default (opinion with reason: cheaper renders,
  easier deletion); URL for shareable state but not for secrets, large blobs or
  per-keystroke drafts (history noise); `replaceState` for typing, `pushState` for
  deliberate navigation steps; a router library when there are routes (one sentence).
  Performance: colocated state re-renders less; parsing the URL per render is cheap.
  Security: the URL is user-controlled and logged (proxies, analytics, Referer header):
  validate every param, never put tokens or personal data in it (Part 08). Testing:
  set the URL with `history.replaceState` before mounting; assert `location.search`.
- Terms defined: state colocation; URL as state.
- Examples: examples/2.9/dom.ts, examples/2.9/colocation.tsx (smallest; mistake 2 may
  print from here), examples/2.9/url-filter.tsx (realistic; what-ifs a-c),
  examples/2.9/url-effect-sync.tsx (mistake).
- Must avoid: useSyncExternalStore code (2.9.3; may name it as "next section"),
  Zustand, router libraries' code.

### 2.9.3 External stores and useSyncExternalStore

- Motivation: the scenario's global module store read during render: badge and total
  disagree during a transition (tearing, Section 2.7.4), and a plain variable change
  does not re-render anyone; and the URL filter of 2.9.2 ignored Back.
- Intuition: a departures board fed by the station's central system: each screen
  registers to be told about changes (subscribe), asks for the current timetable when
  told (getSnapshot), and the station promises one consistent timetable for a whole
  refresh, so two screens never show different platforms for the same train.
- Definitions and internals:
  - **external store** (defined here): state held outside React (a module object, a
    class instance, browser APIs such as `navigator.onLine` or `location`) with three
    capabilities: read the current value, change it, and notify listeners (glossed:
    functions registered to be called on change) through a subscription (glossed).
    React does not own it, so React must be told when it changes and must read a
    consistent version during a render.
  - **useSyncExternalStore** (defined here): `const snapshot =
    useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot?)` from react.
    `subscribe(callback)` registers and returns an unsubscribe; `getSnapshot()` returns
    an immutable value that is `Object.is`-equal on repeated calls while the store is
    unchanged (react.dev); React re-renders when the snapshot changes. A new
    `subscribe` function on each render makes React resubscribe (define it outside the
    component). Internals (react.dev caveats, in the writer's words): React calls
    `getSnapshot` again before committing a transition render and, if the value
    changed, restarts it as a blocking (synchronous) render, which is how it prevents
    tearing; store updates therefore cannot be transitions, and suspending on a store
    value is discouraged (it shows the nearest fallback). `getServerSnapshot` supplies
    the value for server rendering and hydration (Part 03); without it a server render
    reports "Missing getServerSnapshot, which is required for server-rendered content.
    Will revert to client rendering." (probe 2026-11-24, renderToString in React
    19.3.1; the writer prints it from a saved example and may keep it to a what-if).
  - **selector** (defined here): a pure function from the whole store state to the
    slice a component needs (`(state) => state.lines.length`). The component re-renders
    only when the selected value changes by `Object.is`. A selector that builds a new
    object or array each call never compares equal: with useSyncExternalStore that is
    the uncached-snapshot error below. Writing a store with a selector hook by hand:
    `useStoreSelector(store, selector)` calls `useSyncExternalStore(store.subscribe,
    () => selector(store.getState()))`.
- Smallest example: a hand-written `createExternalStore<T>(initial)` (`getState`,
  `setState` that skips `Object.is`-equal values and notifies listeners, `subscribe`
  returning an unsubscribe) and a counter read with useSyncExternalStore; real output
  per click.
- Realistic: Acme's cart badge and cart total reading one hand-written cart store whose
  update rule is a reducer (Section 2.3.4) passed in, through `useStoreSelector`; real
  output: render counts showing that a change to a field the badge does not select
  does not re-render the badge (probe 2026-11-24: a `count` reader rendered 2 times for
  one `text` change and one `count` change, i.e. only the mount and the count change).
- Tearing demo (real output): examples/2.9/tearing.tsx: 40 slow cells rendered in a
  transition read a mutable store value directly; a timer bumps the value mid-render.
  Probe 2026-11-24 (three runs, identical): direct reads gave `cells 40 distinct values
  0,1`; the same cells reading through useSyncExternalStore gave `distinct values 1`.
  Explain with Section 2.7.4's definition (cite; do not redefine).
- What-if variations (real output): (a) `getSnapshot` returns a new object each call
  (`() => ({ count: store.getState().count })`): React logs "The result of getSnapshot
  should be cached to avoid an infinite loop" and throws "Maximum update depth
  exceeded..." (probe 2026-11-24; quote the first line of each); (b) the URL as an
  external store: `useSearchParam(name)` subscribing to `popstate`, which fixes 2.9.2's
  Back problem; a `setSearchParam` that calls `pushState` must notify the store's own
  listeners, because `pushState` fires no event (probe: content stayed `q=ada` after a
  bare `pushState` to `q=bob`); (c) server rendering without `getServerSnapshot`
  (the message above).
- Steps 7-9: mistake: what-if (a), with symptom (blank screen in a browser, console
  error), diagnosis (the console message names getSnapshot; log `Object.is(a, b)` of two
  calls) and fix (return the stored immutable value or select a primitive; caching the
  last snapshot when the source is mutable, per react.dev). Second (short): `subscribe`
  defined inside the component: the store's listener count changes on every render
  (print subscribe/unsubscribe calls). Real-app diagnosis: count subscribe calls; React
  DevTools only if verified that day. Trade-offs: a hand-written store (no dependency,
  ~25 lines, but no persistence, devtools or middleware) vs a library (2.9.4); vs
  context (Section 2.5.4: every reader re-renders; a store reader re-renders only when
  its slice changes); useSyncExternalStore is the integration point for browser APIs and
  third-party stores; react.dev recommends built-in state when it is enough (opinion:
  start with useState/context, reach for a store when the scenario's symptoms appear).
  Performance: one subscription per reader; selectors run on every store change, so
  keep them cheap. Security: a module-level store is shared by everything in the page
  (and by every request on a server, Part 03), so per-user or per-tenant data needs a
  scoped store (2.9.5). Testing: drive the store directly (`setState`) inside `act` and
  assert the DOM; test the vanilla store without React.
- Terms defined: external store; useSyncExternalStore; selector.
- Examples: examples/2.9/counter-store.tsx (smallest), examples/2.9/external-store.ts
  (the reusable `createExternalStore` and `useStoreSelector`; may be .tsx if it holds
  the hook), examples/2.9/cart-badge-store.tsx (realistic), examples/2.9/tearing.tsx,
  examples/2.9/uncached-snapshot.tsx (what-if a / mistake), examples/2.9/
  url-store.tsx (what-if b), examples/2.9/server-snapshot.tsx (what-if c;
  react-dom/server), examples/2.9/subscribe-in-render.tsx (second mistake).
- Must avoid: Zustand (2.9.4), memoization APIs, `use-sync-external-store` package
  imports (react 19 has the hook).

### 2.9.4 Zustand: stores, selectors and useShallow

- Install (first section whose examples import zustand): from the repository root,
  `npm install -E -D zustand@5.1.0`; show the command and its real output (npm's
  warnings shown as is, or trimmed with `grep -v` and said so). Record in decisions.md;
  update the Zustand row in course/versions.md ("latest 5.1.0, published 2026-11-06,
  re-checked 2026-11-24; installed in root devDependencies").
- Motivation: the hand-written store of 2.9.3 works, but every team rewrites the same
  25 lines and then adds persistence, devtools and typed actions.
- Intuition: the same departures board, bought from a vendor: the wiring (subscribe,
  snapshot, selectors) comes in the box, with optional add-ons (middleware).
- Definitions and internals:
  - **Zustand** (defined here): a small external-store library (package `zustand`, v5).
    `create<T>()((set, get) => ({ ...state, ...actions }))` (the curried form is what
    the TypeScript guide uses so middleware types infer; probe typings) returns a hook,
    `useCartStore(selector)`, which is also the store API (`getState`, `setState`,
    `subscribe`, `getInitialState`). `set(partial)` shallow-merges into the state and
    notifies listeners unless the next state is `Object.is`-equal; `set(fn)` receives
    the current state; `set(state, true)` replaces it (v5 types require a complete
    state then). The React binding is a thin wrapper over React's useSyncExternalStore
    (zustand 5.1.0's `react.mjs` calls `React.useSyncExternalStore`, checked
    2026-11-24), so 2.9.3's rules apply unchanged: tearing-safe, and a selector
    returning a new object each time loops. `createStore` (zustand/vanilla) +
    `useStore(store, selector)` give a store that is not a hook, used for scoped stores
    in 2.9.5. Actions live in the store; components call
    `useCartStore((s) => s.add)` or `useCartStore.getState().add` outside React.
  - useShallow (API, not a Part-plan term): `useShallow(selector)` from
    `zustand/shallow` (also `zustand/react/shallow`) returns a selector whose result is
    kept while it is shallowly equal (same keys, `Object.is` per value), so
    `useCartStore(useShallow((s) => ({ count: s.count, add: s.add })))` is safe.
    Version note: Zustand v5 dropped v4's equality-function argument on `create`'s hook
    and now follows React's rule, so a selector returning a new reference "may cause
    infinite loops" with "Maximum update depth exceeded" (migrating-to-v5 page); fixes
    are useShallow, a stable fallback constant, or `createWithEqualityFn` from
    `zustand/traditional`, which needs the `use-sync-external-store` package (the
    reason it is a peer dependency of zustand 5; named only, not installed).
- Smallest example: a counter store with `create<CounterState>()`, two components
  selecting `count` and `increment`; real output per click.
- Realistic: Acme cart store in Zustand whose single `dispatch(action)` runs the cart
  reducer (`set((s) => reducer(s, action))`; returning the same state skips the update),
  a badge selecting the item count and a list selecting `lines`; render counts. Then a
  contract test examples/2.9/cart-store-contract.test.ts that runs one table of
  behaviors (add, add again, rejected quantity keeps the same state object, listener
  called once per change) against both the hand-written store from 2.9.3 and the
  Zustand store (the comparison the Part plan asks for, kept outside the lab).
- What-if variations (real output; probe 2026-11-24 with one store and four readers
  over one `text` change and one `count` change: `{ count: 2, text: 2, whole: 3,
  shallow: 2 }`): (a) a component calling `useCartStore()` with no selector re-renders
  on every change; (b) an object selector without useShallow: the getSnapshot warning
  and "Maximum update depth exceeded" (same mechanism as 2.9.3); (c) with useShallow:
  renders only when one of the picked values changes.
- Steps 7-9: mistake: what-if (b) as the v4-to-v5 upgrade bug (code that worked in v4),
  with symptom, diagnosis (the error appears on first render of that component; the
  selector returns `{...}` or `[...]`) and fix (useShallow or two selectors). Second
  (short): mutating state inside `set` (`s.lines.push(line); return { lines: s.lines }`)
  so `Object.is` sees the same array and readers of `lines` do not re-render (real
  output; cites Section 2.3.4's immutable update; the clinic does not repeat it).
  Compiler error (broken/ file): `store.setState({ count: 1 }, true)` on a store with
  more fields (v5's stricter replace type) or `create<T>(...)` without the curried call
  plus middleware; the writer keeps whichever produces a real, short tsc error and
  records it. Real-app diagnosis: a render log per reader; `useCartStore.subscribe`
  logging state changes; Zustand's `devtools` middleware with the Redux DevTools browser
  extension (named; verify on zustand.docs.pmnd.rs that day). Trade-offs: Zustand vs the
  hand-written store (2.9.3) vs context; one store per domain (cart, preferences)
  instead of one giant store (opinion with reason); actions in the store vs plain
  functions outside it (both appear in the Zustand docs; pick one per codebase).
  Performance: re-render work follows the selectors; prefer selecting primitives.
  Security: the same as 2.9.3 (module stores are global; 2.9.5 scopes them). Testing:
  module-level `create` stores keep state across tests: reset with
  `store.setState(store.getInitialState(), true)` in a `beforeEach`, or use a factory
  per test (2.9.5); Zustand's testing guide mocks the module for Jest/Vitest (Part 10).
- Terms defined: Zustand. API row (writer decides and logs): useShallow.
- Examples: examples/2.9/zustand-counter.tsx (smallest), examples/2.9/zustand-cart.tsx
  (realistic store + readers; the store may live in examples/2.9/zustand-cart-store.ts
  for the contract test), examples/2.9/cart-store-contract.test.ts, examples/2.9/
  zustand-selectors.tsx (what-ifs a-c), examples/2.9/zustand-mutation.tsx (second
  mistake), examples/2.9/broken/<file>.ts (+ broken/tsconfig.json).
- Must avoid: persist (2.9.5), Redux (2.9.6), the immer middleware (needs `immer` as a
  direct dependency; named in 2.9.6 only), memoization APIs.

### 2.9.5 Persisted and scoped stores

- Motivation: the Acme cart must survive reload per tenant (Section 2.4.7 did this with
  a hook), and the scenario's single global cart with a swapped storage key leaked one
  tenant's lines into another's render.
- Intuition: lockers at a gym: each member (tenant) gets a locker with their own key
  (a scoped store with its own storage name); the gym does not hand everyone one shared
  bag and swap its label at the door.
- Definitions and internals (no new Part-plan terms; API rows optional, writer logs):
  - Middleware (glossed: a function that wraps a store's creator to add behavior, such
    as saving or logging). `persist(creator, options)` from `zustand/middleware` saves
    the state under `options.name` through `options.storage`
    (`createJSONStorage(() => localStorage)`, the default being localStorage) as
    `{ state, version }` JSON. `partialize` picks what to save (data, not functions);
    `version` + `migrate` handle a changed shape; `merge(persisted, current)` combines
    them on rehydration (glossed: loading the saved state back into the store); default
    shallow merge. Facts from the probe (2026-11-24, zustand 5.1.0, happy-dom 21.0.4):
    with a synchronous storage the store is rehydrated during creation
    (`persist.hasHydrated()` true at once, saved lines present before any render);
    nothing is written at creation (v5 change, migrating-to-v5 page), only on the first
    `set`; corrupt JSON leaves the initial state and `hasHydrated()` false (the error
    goes to `onRehydrateStorage`'s callback, not to `merge`); a stored version that
    differs with no `migrate` logs "State loaded from storage couldn't be migrated since
    no migrate function was provided" and keeps the initial state; `merge` receives
    `undefined` when nothing was stored. The writer prints these from a saved example.
  - Untrusted storage (as in Section 2.4.7): `merge` validates the persisted value with
    a type guard and falls back to the current state; never `{ ...current, ...persisted }`
    on unchecked data.
  - Failing storage (probe 2026-11-24): when `setItem` throws (quota exceeded),
    persist lets the error escape from the action that called `set`, after the state
    has changed; when the storage getter throws, persist logs "[zustand persist
    middleware] Unable to update item '<name>', the given storage is currently
    unavailable." and keeps working. The section shows both with real output and the
    fix: a small `StateStorage` wrapper whose `setItem` catches (the lab's
    `safeLocalStorage`, same behavior as Section 2.4.7's hook).
  - Scoped store: a store created per scope with `createStore` inside a factory
    (`createCartStore(tenantId)`), held in `useState(() => createCartStore(id))` in a
    provider component, passed down by context (Section 2.5.3), read with
    `useStore(store, selector)` through a custom hook that throws outside its provider
    (Section 2.5.4's pattern). The context value is the store object, which never
    changes, so context causes no re-renders; selectors do the rest. Keyed by tenant id
    (Section 2.2.5), a tenant switch creates a fresh store that is already hydrated for
    the new tenant before its first render. Zustand's useStore reference page shows the
    same pattern ("Using scoped (non-global) vanilla store in React"). Probe 2026-11-24
    under StrictMode: render log `us: us: us:p us:p jp:yen jp:yen us:p us:p`, so no
    render ever showed another tenant's lines; 6 stores created for 3 mounts (Strict
    Mode runs the `useState` initializer twice; the extra store is discarded and never
    writes, because persist writes only on `set`).
- Smallest example: a persisted preferences store (`compactLines`) with `create` +
  `persist` + `partialize`; real output: localStorage before and after a toggle, and the
  value restored by a second store created from the same storage.
- Realistic: a per-tenant cart: `createCartStore(tenantId)` with persist name
  `acme:cart:<tenantId>`, a guard in `merge`, and a provider keyed by tenant; render log
  through a tenant switch (both tenants' storage printed at the end).
- What-if variations (real output): (a) corrupt JSON and a value failing the guard: both
  start empty; (b) a version bump without `migrate`: the console message and an empty
  cart, then with a `migrate`: the old cart carried over; (c) a throwing `setItem`:
  error from the action, then the wrapper.
- Steps 7-9: mistake: one module-level cart store and, on tenant switch,
  `persist.setOptions({ name })` + `persist.rehydrate()`; the writer runs it and prints
  what one render shows (expected: the old tenant's lines under the new tenant, and/or
  the old lines written under the new key); if the run does not show a wrong render,
  print the storage contents instead and state only what it shows. Fix: the scoped
  store. This is the scenario's privacy bug; the clinic does not repeat it. Second
  (short): persisting functions or derived values (totals) instead of `partialize` to
  data (print what is stored). Real-app diagnosis: DevTools Application panel ->
  Local Storage; log `persist.hasHydrated()` and `onRehydrateStorage`. Trade-offs:
  localStorage (sync, per origin, ~5 MB, strings only) vs sessionStorage vs IndexedDB
  (async storage: hydration happens after the first render, so a "hydrated" flag is
  needed; named, not shown); persist vs the hook from Section 2.4.7; scoped vs global
  stores (global for device-wide preferences, scoped for tenant or user data; opinion
  with reason). Performance: every `set` serializes the partialized state; keep it
  small. Security: localStorage is readable by any script on the origin (XSS, Chapter
  8.3): no tokens or secrets in persisted stores; on logout clear them
  (`persist.clearStorage()`); per-tenant keys stop cross-tenant display on a shared
  device but are not access control (the server decides, Part 08). Testing: create a
  fresh store per test from the factory; seed `localStorage` before creating it;
  inject a fake storage to test failures.
- Terms defined: none (API glossary rows for persist middleware and scoped store are
  optional; writer decides and logs).
- Examples: examples/2.9/persist-preferences.tsx (smallest; may be .ts),
  examples/2.9/tenant-cart-store.tsx (realistic), examples/2.9/persist-rehydrate.ts
  (what-ifs a-b), examples/2.9/persist-failing-storage.ts (what-if c),
  examples/2.9/global-store-tenant-leak.tsx (mistake), examples/2.9/persist-too-much.ts
  (second mistake; may merge into persist-preferences).
- Must avoid: Redux, server rendering code (`skipHydration` named for Part 03 only),
  memoization APIs.

### 2.9.6 Redux Toolkit, react-redux and Immer

- Install (first section whose examples import them): from the repository root,
  `npm install -E -D @reduxjs/toolkit@2.14.0 react-redux@9.3.1`; real output shown.
  Record in decisions.md; update the Redux Toolkit row in course/versions.md ("latest
  2.15.0 published 2026-11-18; 2.14.0 kept for the comparison; react-redux 9.3.1 is
  latest; installed in root devDependencies only; Immer 11.2.10 arrives as RTK's
  dependency").
- Motivation: many existing codebases (and interviews) use Redux; the Acme team must
  read it, and choose deliberately. Hand-written immutable updates of nested data are
  long and easy to get wrong (Section 2.3.4).
- Intuition: a bank ledger: every change is a written, named entry (an action)
  processed by fixed rules (reducers) in one central book (the store), so the history
  can be audited and replayed; Immer is a carbon-copy pad: you write on the top sheet
  as if editing, and the original underneath stays untouched.
- Definitions and internals:
  - **Immer** (defined here): a library that runs your "mutating" code on a draft
    (glossed: a proxy, Chapter 1.3 refresher in one sentence, that records writes) and
    produces a new immutable state that shares unchanged parts with the old one
    (structural sharing, as in Section 2.3.4). Rule: either mutate the draft or return
    a new value, not both (Immer's error "[Immer] An immer producer returned a new
    value *and* modified its draft. Either return a new value *or* modify the draft.",
    probe 2026-11-24). Results are frozen in development (`Object.isFrozen` true; a
    later `push` outside a reducer throws "Cannot add property 2, object is not
    extensible", probe). Reached here as `createNextState` from @reduxjs/toolkit (RTK
    re-exports Immer's `produce` under that name; typings checked). Zustand's
    `zustand/middleware/immer` needs `immer` installed directly (peer dependency); named
    only.
  - **Redux Toolkit** (defined here): the official toolset for Redux (package
    @reduxjs/toolkit, v2): `createSlice({ name, initialState, reducers, selectors })`
    generates action creators with types `"<name>/<reducer>"` and a reducer whose case
    functions run inside Immer; `configureStore({ reducer: { cart: cartSlice.reducer }
    })` builds the store with the thunk middleware, development checks for accidental
    mutation and non-serializable values, and Redux DevTools support on by default
    (redux.js.org configureStore page; the serializability check's details are named,
    not demonstrated, unless the writer shows a real warning). `RootState =
    ReturnType<typeof store.getState>`, `AppDispatch = typeof store.dispatch`.
    react-redux (named with it; no separate glossary row): `<Provider store>`,
    `useSelector(selector)` (compares with `===` by default; re-renders only when the
    selected value changes; built on use-sync-external-store's with-selector variant,
    checked in react-redux 9.3.1's source), `useDispatch()`, and typed hooks with
    `useSelector.withTypes<RootState>()` / `useDispatch.withTypes<AppDispatch>()`
    (react-redux 9.3.1 typings). Development checks: `stabilityCheck` warns once when a
    selector returns a different result for the same input; real text (probe): "Selector
    unknown returned a different result when called with the same parameters. This can
    lead to unnecessary rerenders." followed by a link about memoized selectors (cite as
    output; memoization is Chapter 2.10). Unlike Zustand's v5 hook, such a selector does
    not loop in react-redux (probe: it rendered and warned).
- Smallest example: a counter slice, `configureStore`, three dispatches, printed actions
  and state (`{ type: 'cart/added', payload: 'p1' }` shape from the probe), and the old
  state object unchanged.
- Realistic: Acme's cart as a slice (the same rules as `cartReducer`, written with Immer
  "mutations"; the writer shows `added` and `quantityChanged` and keeps the rest short),
  `<Provider>`, a badge with `useSelector` and a button with `useDispatch`; render
  counts (probe: a badge selecting `lines.length` rendered 2 times over two dispatches
  when only the first changed the length).
- What-if variations (real output): (a) a selector returning `{ n }`: the stability
  warning (trimmed), still renders; (b) a case reducer that mutates and returns: the
  Immer error; (c) mutating state from outside a reducer: the frozen-object error.
- Comparison (one table, comparison allowed): hand-written store (2.9.3) vs Zustand vs
  Redux Toolkit vs context, on: boilerplate, where update rules live, selectors and
  re-renders, middleware/devtools, Immer, scoping per tenant, bundle and dependencies
  (state only what package.json shows; size measurement is Chapter 2.10), typical fit.
  Opinion with reason: Zustand for Acme's small client state (the server data lives in
  TanStack Query); Redux Toolkit when a large team wants one enforced pattern, action
  logs and time-travel debugging, or already has Redux (RTK Query named as its
  server-state tool, compared with Section 2.6 in one sentence).
- Steps 7-9: mistake: what-if (b) (mutating and returning in a case reducer), with
  symptom (the error thrown from `dispatch`), diagnosis and fix (do one or the other;
  an arrow function body `(state) => state.lines.push(x)` returns the push result,
  a real trap: the writer runs it and quotes the real error). Second (short): what-if
  (a). Real-app diagnosis: Redux DevTools extension action log (named; verify on
  redux.js.org that day). Trade-offs: covered by the comparison. Performance: every
  dispatch runs every `useSelector` selector; keep them cheap (memoized selectors:
  Chapter 2.10). Security: actions and state reach DevTools in development and any
  logging middleware; never put secrets in them. Testing: test the slice's reducer as a
  pure function (`reducer(state, action)`), no store or React needed.
- Terms defined: Immer; Redux Toolkit. API row (writer decides and logs): react-redux
  hooks (useSelector, useDispatch).
- Examples: examples/2.9/rtk-counter.ts (smallest), examples/2.9/rtk-cart.tsx
  (realistic), examples/2.9/rtk-selector-warning.tsx (what-if a),
  examples/2.9/immer-mutate-and-return.ts (what-if b, mistake), examples/2.9/
  immer-frozen.ts (what-if c; may merge into rtk-counter.ts), examples/2.9/
  immer-produce.ts (optional: `createNextState` on its own).
- Must avoid: RTK Query, `createSelector`/Reselect code, `createAsyncThunk` code (name
  at most), any Redux code in acme-orders/.

### 2.9.7 Guided lab: the cart and preferences in Zustand stores

- Steps (details in section 3): (1) install zustand in acme-orders: from acme-orders/,
  `npm install -E zustand@5.1.0` (dependencies; real output); (2) web/src/store/
  storage.ts (`safeLocalStorage`, a StateStorage that swallows read and write errors,
  as Section 2.4.7's hook did); (3) web/src/store/cartStore.ts: `createCartStore(
  tenantId)` with persist (name `acme-orders:cart:<tenantId>:v2`, `partialize` to
  `{ lines }`, `merge` guarded by `isCartState`), a `dispatch(action)` that runs
  `cartReducer` (the reducer stays the pure core), and selectors
  (`selectLines`, `selectItemCount`); cartStore.test.ts; (4) web/src/store/
  CartStoreProvider.tsx (store per tenant in `useState`, context, `useCartStore(
  selector)` that throws outside the provider); (5) web/src/store/preferencesStore.ts:
  a global `create` + persist store (`compactLines`, `showTaxBreakdown`, toggles; name
  `acme-orders:preferences:v1`) with preferencesStore.test.ts; (6) web/src/cart/
  CartBadge.tsx in App's header; Cart.tsx reads the store instead of
  useLocalStorageState and renders two labelled preference checkboxes; CartLines.tsx
  hides the unit-price column when `compactLines` is on; App.tsx wraps header and main
  in `<CartStoreProvider key={tenant.id} tenantId={tenant.id}>` (the key moves from
  Cart to the provider); (7) tests updated (Cart, CartLines, App); (8) `npm test`,
  `npm run typecheck`, `npm run build:web` (real output; hashes, sizes, durations vary,
  say so); how to see it in `npm run dev:web` (badge updates, a reload keeps the cart
  and preferences, a tenant switch shows that tenant's cart).
- Comparison paragraph and one table: the lab's Zustand store vs the hand-written
  store of 2.9.3 (lines of code, persistence, guard, scoping, devtools), citing
  examples/2.9/cart-store-contract.test.ts; why the lab uses Zustand (opinion with
  reason). No hand-written store is added to acme-orders.
- Data note: the storage format changes (persist's `{ state, version }` envelope), so the
  key moves to `:v2` as the comment in Cart.tsx (Section 2.4.7) foresaw; carts saved by
  earlier builds are not carried over (dev data only; Challenge 2 migrates them). State
  this plainly.
- Security paragraph: per-tenant keys and a fresh store per tenant mean no render shows
  another tenant's cart (test); preferences are device-wide by design and hold nothing
  sensitive; the persisted cart is untrusted on read (guard) and the server reprices
  every order (Section 2.6.7).
- Terms defined: none.
- Must avoid: Redux code, memo/useMemo/useCallback, React Compiler (2.10), aria work
  beyond visible `<label>`s (2.11).

### 2.9.8 Common mistakes and debugging clinic

- New material only (core sections own: colocation misuse, URL duplicated in state,
  uncached getSnapshot, subscribe in render, object selector without useShallow,
  mutation inside `set`, the global store swapping tenant keys, persisting functions or
  totals, throwing setItem, Immer mutate-and-return, react-redux unstable selector).
  Each with broken code, real output, symptom, diagnosis, fix:
  1. Reading `store.getState()` during render instead of a selector hook: the component
     shows a stale value after a store change, because nothing subscribed (real output:
     the badge stays at 0 while the store says 2); fix: `useCartStore(selectItemCount)`;
     `getState()` is for event handlers and code outside React.
  2. Copying server data into a client store (orders from the fake query into a
     Zustand store "for convenience"): the store and the query cache disagree after an
     invalidation (real output: store 2 orders, cache 3); fix: read server data from
     TanStack Query and keep only client state (filters, selection ids) in the store
     (Section 2.6.2). The writer builds it with a tiny in-file fake fetch, not a
     fake-api copy; if TanStack Query is needed, it is already a root devDependency.
  3. A selector that closes over a prop and is called with the wrong id after a list
     reorder (stale closure, Chapter 1.1)? Replace with: a derived value stored in the
     store (`itemCount` kept as a field and updated by hand) drifting from `lines` after
     one action forgets it (real output); fix: derive in a selector (derived state,
     Section 2.3.5). The writer picks this one.
  4. Debugging method: log selector results per render; `store.subscribe((s, prev) =>
     console.log(...))`; the Application panel for persisted state; Redux DevTools for
     RTK or Zustand's devtools middleware (named only if verified that day).
- Examples: examples/2.9/clinic-getstate-in-render.tsx, examples/2.9/
  clinic-server-data-in-store.tsx, examples/2.9/clinic-stored-derived.ts.
- Terms defined: none.

### 2.9.9 Exercises

- Six exercises, two per tier, in prose inside `::: exercise` callouts (no code or
  output in the section); solutions in 2.9.13, files in examples/2.9/solutions/
  (self-contained; client files start with `import "../dom.ts";`; may import
  `../external-store.ts`):
  - Guided 1: a hand-written online-status store (`navigator.onLine` plus
    `online`/`offline` events) read with useSyncExternalStore by two components; print
    both after dispatching the events (ex-online-store.tsx).
  - Guided 2: a Zustand theme store (`"light" | "dark"`, `toggle`) with a selector; one
    reader and one unrelated reader with render counts (ex-theme-store.tsx).
  - Independent 1: `useSearchParam(name, fallback)` and `setSearchParam(name, value)`
    on top of the URL (popstate subscription; the setter uses `replaceState` and
    notifies); Back restores the old value (ex-search-param.tsx).
  - Independent 2: a persisted Zustand notes store with `partialize` and a guarded
    `merge`, with a node:test test for corrupt data, a rejected shape and a round trip
    (ex-notes-store.ts, ex-notes-store.test.ts).
  - Challenge 1: `useStoreSelector(store, selector, isEqual)` for the hand-written store
    that keeps returning the previous selection while `isEqual(previous, next)` is true,
    so object selectors do not loop (cache the last snapshot inside getSnapshot, per
    react.dev; no useMemo); test with a shallow-equal object selector
    (ex-selector-equality.tsx).
  - Challenge 2: migrate Section 2.4.7's saved cart (`acme-orders:cart:<id>:v1`, raw
    `CartState` JSON) into the persisted v2 format on first load (a custom `getItem` or
    a `migrate` path), validated with a guard, with tests for "v1 present", "v1
    corrupt", "v2 already present" (ex-cart-migration.ts, ex-cart-migration.test.ts;
    self-contained copies of the types and guard; probe the design first).
- Exercise solution notes for 2.9.13 are recorded in this plan by the 2.9.9 writer
  (each solution probed with a throwaway run).

### 2.9.10 Interview questions

- 10 questions in `::: interview` callouts: a bold numbered question, a model answer of
  80-100 words, and one follow-up question; follow-up answers (2-3 sentences) in 2.9.13.
  Ceiling 1,050 prose words. Questions:
  1. How do you decide where a piece of client state lives, and when is a store
     justified?
  2. What contract does useSyncExternalStore impose on `subscribe` and `getSnapshot`,
     and what breaks if you violate it?
  3. What is tearing, why can an external store cause it, and how does
     useSyncExternalStore prevent it?
  4. Why does a context with a frequently changing value re-render more than a store
     with selectors?
  5. How does a Zustand selector decide whether a component re-renders, and what
     changed in v5?
  6. Global singleton store vs a store per scope: when do you need the second, and how
     do you build it?
  7. What can go wrong when you persist client state, and how do you make it safe?
  8. Redux Toolkit or Zustand: how do you choose for a new project?
  9. How does Immer let reducers "mutate", and what are its rules and costs?
  10. Which state belongs in the URL, and how do you keep the URL and the UI in sync?
- No examples; answers cite the chapter's example files by name. Follow-up notes for
  2.9.13 are recorded in this plan under "Interview follow-up notes".

### 2.9.11 Self-check quiz

- 9 numbered short-answer questions, no answers here. 3 "what does this print"
  questions with code in examples/2.9/quiz/ (render counts of three Zustand readers,
  one without a selector, after two updates; a persisted store created over corrupt and
  over valid storage, printing `hasHydrated()` and the lines; a hand-written store whose
  `setState` gets an `Object.is`-equal value, printing listener calls), shown without
  output; real output and answer notes recorded in this plan under "Quiz answer notes".

### 2.9.12 Summary, cheat sheet and further reading

- Summary paragraph of 2.9.2-2.9.7. Cheat sheet: one runnable, type-checked file
  examples/2.9/cheat-sheet.tsx whose comments state the rules, with real output (same
  format as 2.8.12).
- Further reading (fetch each on the day of writing; list only pages that load; at most
  eight bullets): react.dev useSyncExternalStore; Zustand docs (create, useStore with
  scoped stores, useShallow, persist, migrating to v5); redux.js.org (createSlice,
  configureStore, react-redux hooks); Immer docs (immerjs.github.io, verify that day);
  MDN History API (pushState, popstate). URLs in section 6.

### 2.9.13 Answer Key

- 700-770 prose words: 9 quiz answers with explanations (quiz files re-run, output must
  match the plan notes), all six exercise solutions with real output (files in
  examples/2.9/solutions/), 10 interview follow-up answers of 2-3 sentences each.
  Insert code and output by script from the files and real runs.

## 2. Terms

Owned by this chapter (part-02.md section 3), with the defining section:

| Term | Section |
| --- | --- |
| state colocation | 2.9.2 |
| URL as state | 2.9.2 |
| external store | 2.9.3 |
| useSyncExternalStore | 2.9.3 |
| selector | 2.9.3 |
| Zustand | 2.9.4 |
| Immer | 2.9.6 |
| Redux Toolkit | 2.9.6 |

Additional glossary rows allowed (API terms, writer decides and logs): useShallow
(2.9.4), persist middleware and scoped store (2.9.5), react-redux hooks (2.9.6).
Glossed inline, no rows: listener, subscription, singleton, middleware, rehydration,
draft, search params, history entry, structural sharing.

Cross-referenced, not redefined: tearing and concurrent rendering (Section 2.7.4;
2.9.3 shows tearing with real output, as the Part plan says), transition (2.7.4),
context and the re-render rule (Sections 2.5.3, 2.5.4), lifting state up and derived
state (Section 2.3.5), reducer, action (reducer sense) and immutable update (Section
2.3.4), snapshot and Object.is bail-out (Section 2.3.3), custom hook (2.4.6), effect
(2.4.2), external system (2.4.2), state reset by key (2.2.5), client state and server
state (2.6.2). Other Parts, chapter level: 1.1 (closures), 1.3 (immutability, proxies),
1.4 (Object.is), 8.3 (XSS), Part 03 (server rendering, hydration of stores, Next.js
search params), Part 08 (authorization), Chapter 2.10 (memoization, memoized selectors,
bundle size), Chapter 2.11 (accessible controls), Part 10 (Vitest module mocks).

Not used or named at all: memo/useMemo/useCallback code, Reselect `createSelector`
code, RTK Query code, React Compiler, `use-sync-external-store` imports, `immer`
imports, router library code.

## 3. Lab

Matches part-02.md section 6, row 2.9 (creates web/src/store/cartStore.ts + test;
changes Cart.tsx, CartLines.tsx; removes the cart reducer wiring, the reducer staying
the store's pure core; needs 2.3 and 2.4). Needs from earlier chapters: cartReducer.ts
(`cartReducer`, `cartTotals`, `initialCart`, `isCartState`, `CartAction`, `CartState`,
`MAX_QUANTITY`), CartLines.tsx (`CartLine`, `quantityRef`), Cart.tsx (flushSync focus
after add, CheckoutForm in an ErrorBoundary, `onPlaced` clearing the cart),
TenantContext.tsx (`useTenant`, `useFormatMoney`), App.tsx (`<Cart key={tenant.id}>`,
tenant switcher), web/test/render.tsx (StrictMode `render`, `click`, `type`),
web/test/tenant.tsx (`withTenant`, tenant "t-1"), web/test/query.tsx (`withQuery`).

Install plan (exact pins, `-E`). zustand 5.1.0 has no dependencies; its peers (react,
@types/react, immer, use-sync-external-store) are all optional (npm registry,
2026-11-24). @reduxjs/toolkit 2.14.0 depends on immer ^11.2.9, redux ^5.0.1, reselect,
redux-thunk, @standard-schema/spec and @standard-schema/utils; react-redux 9.3.1 depends
on use-sync-external-store ^1.4.0 and peers on react ^18 || ^19 and redux ^5.
- Section 2.9.4: repository root devDependencies, `npm install -E -D zustand@5.1.0`
  (first section whose examples import zustand).
- Section 2.9.6: repository root devDependencies,
  `npm install -E -D @reduxjs/toolkit@2.14.0 react-redux@9.3.1` (comparison examples
  only; never in acme-orders).
- Section 2.9.7: acme-orders dependencies (runtime code in the web app), from
  acme-orders/ `npm install -E zustand@5.1.0`.
All three commands and their real output are shown in those sections and logged in
decisions.md.

Creates in acme-orders/web/:
- src/store/storage.ts (lab addition): `safeLocalStorage: StateStorage` wrapping
  `localStorage`; `getItem` returns null and `setItem`/`removeItem` do nothing when the
  storage throws (quota, disabled), so a failed save never breaks a click (probe: a
  throwing `setItem` escapes from the action otherwise).
- src/store/cartStore.ts: `type CartStoreState = CartState & { dispatch(action:
  CartAction): void }`; `createCartStore(tenantId, storage = safeLocalStorage)` with
  `createStore<CartStoreState>()(persist(...))`; `dispatch` runs
  `set((state) => cartReducer(state, action))` (a reducer that returns the same state
  object skips the update, as in Section 2.3.6); persist name
  `acme-orders:cart:<tenantId>:v2`, `partialize: ({ lines }) => ({ lines })`,
  `merge: (persisted, current) => isCartState(persisted) ? { ...current, lines:
  persisted.lines } : current`; exported selectors `selectLines`, `selectItemCount`
  (sum of quantities); `type CartStore = ReturnType<typeof createCartStore>`. No JSX.
- src/store/cartStore.test.ts: actions go through the reducer (add twice = one line
  qty 2; rejected quantity keeps the same state object and calls no listener); saved
  under the tenant's own key; two tenants' stores never share lines; corrupt JSON and a
  value failing the guard give an empty cart; a throwing storage does not throw from
  `dispatch`; rehydrated before first read (sync storage).
- src/store/CartStoreProvider.tsx (lab addition): `CartStoreProvider({ tenantId,
  children })` creating the store once with `useState(() => createCartStore(tenantId))`,
  a private context holding the store, `useCartStore<U>(selector)` throwing
  "useCartStore must be used inside <CartStoreProvider>" outside it, and
  `useCartDispatch()` (selects `dispatch`).
- src/store/preferencesStore.ts (lab addition; the Part plan's "UI preferences"):
  global `usePreferences = create<Preferences>()(persist(...))` with `compactLines` and
  `showTaxBreakdown` (both false by default), `toggleCompactLines`,
  `toggleTaxBreakdown`; name `acme-orders:preferences:v1`, `storage:
  createJSONStorage(() => safeLocalStorage)`, guarded merge. Device-wide, not per
  tenant (stated and tested). src/store/preferencesStore.test.ts: defaults, toggle
  persisted, survives a tenant switch, reset between tests with
  `usePreferences.setState(usePreferences.getInitialState(), true)`.
- src/cart/CartBadge.tsx (lab addition): `Cart (n)` from `useCartStore(selectItemCount)`;
  rendered in App's header (the scenario's badge).

Changes in acme-orders/web/ (additive; existing tests keep their assertions where
behavior is unchanged, and the text states what changed):
- src/cart/Cart.tsx: reads `lines` with `useCartStore(selectLines)` and `dispatch` with
  `useCartDispatch()` instead of `useLocalStorageState` + the local `dispatch`; the
  flushSync focus after add stays (the writer verifies that `flushSync(() =>
  dispatch(...))` commits a Zustand update before `focus()`; the existing focus test
  must pass); a "View" `<fieldset>` with two labelled checkboxes bound to the
  preferences store; the subtotal and tax rows render only when `showTaxBreakdown` is
  on (the total always renders). The comment about `:v2` is updated.
- src/cart/CartLines.tsx: reads `compactLines` with `usePreferences` and hides the
  unit-price column when it is on; props unchanged (lines still come from Cart, so the
  Chapter 2.2 tests keep working).
- src/App.tsx: `<CartStoreProvider key={tenant.id} tenantId={tenant.id}>` wraps the
  header badge and `<main>`; `<Cart key={tenant.id}>` loses its key (the provider's
  key gives each tenant a fresh store and fresh components, Section 2.2.5). The
  App.test.tsx tenant-switch test must still pass and gains a badge assertion.
- Tests: Cart.test.tsx and CartLines.test.tsx wrap UI in the provider (a new helper in
  web/test/, for example `withCartStore(ui, tenantId)` in web/test/tenant.tsx or a new
  web/test/store.tsx; writer decides and records); the storage-key test reads
  `acme-orders:cart:t-1:v2` and the persist envelope; tests that seeded the v1 format
  seed the v2 format; a test that the preferences toggles hide the unit price and the
  tax rows.
- src/hooks/useLocalStorageState.ts and its test: kept unchanged (still a correct,
  tested hook; no longer used by Cart). The writer states this in one sentence.
- package.json and package-lock.json: zustand 5.1.0 in dependencies.
- main.tsx, CheckoutForm and the api/ and orders/ folders: unchanged.

`npm test`, `npm run typecheck` and `npm run build:web` must pass in acme-orders/.

## 4. Word budget

6,600 prose words (Part plan target 6,200; course/decisions.md 2026-11-19 sets plan
targets near 6,600 with ~400 words of headroom under 7,000; 6,600 is within 10% of
6,200 (6,820 limit), so not a deviation). Core sections 2.9.2-2.9.6 total 3,000;
interview 1,050 (10 questions, 80-100-word answers); Answer Key 700 (floor; ceiling
770). Per-section budgets in section 1; they are ceilings.

## 5. Versions (`::: version` box in 2.9.1)

From course/versions.md: Node.js 26.13.1, TypeScript 6.0.3, React and react-dom 19.3.1,
@types/react and @types/react-dom 19.3.0, tsx 4.23.15,
@happy-dom/global-registrator 21.0.4, Vite 8.3.8 and @vitejs/plugin-react 6.3.0 (the
lab runs `npm run build:web`), Zustand 5.1.0, Redux Toolkit 2.14.0 and react-redux 9.3.1
(comparison only; Immer 11.2.10 installed as RTK's dependency, not pinned directly).
TanStack Query 5.108.0 and Zod 4.6.7 stay in the lab but this chapter does not teach
them; list them only if a section's code imports them.

Version notes inside sections: Zustand v5 selector rule (new references loop; useShallow;
`createWithEqualityFn` in `zustand/traditional` needs use-sync-external-store), v5
stricter `setState(..., true)` types (2.9.4); persist no longer writes at store creation
(v5 and v4.5.5) (2.9.5); RTK 2.15.0 exists (pin kept for the comparison) (2.9.6);
react-redux `stabilityCheck`/`identityFunctionCheck` dev checks since 8.1 (2.9.6).

## 6. Verification notes

Checked on 2026-11-24 (Node 26.13.1, react 19.3.1, @types/react 19.3.0, happy-dom
21.0.4):

- npm registry: zustand dist-tag latest 5.1.0 (published 2026-11-06); peers react
  >=18.0.0, @types/react >=18.0.0, immer >=9.0.6, use-sync-external-store >=1.2.0, all
  optional; no dependencies. @reduxjs/toolkit 2.14.0 exists (2026-11-03); latest 2.15.0
  (2026-11-18), same dependency list; pin kept (comparison only, versions.md row under
  30 days old). react-redux 9.3.1 is latest (2026-10-27; 9.4.0 only as alpha). immer
  latest 11.2.10; use-sync-external-store latest 1.7.0.
- Throwaway install (scratchpad, deleted): zustand 5.1.0, @reduxjs/toolkit 2.14.0,
  react-redux 9.3.1 with react 19.3.1, typescript 6.0.3: `npm ls` shows immer 11.2.10
  (via RTK, deduped for zustand) and use-sync-external-store 1.7.0 (via react-redux).
  Typings: zustand exports `create` (curried `create<T>()(...)` overload),
  `createStore`, `useStore(api, selector)`, `StoreApi` with `getInitialState`,
  stricter `setState` overloads with `replace: true`; `useShallow` from
  `zustand/shallow` and `zustand/react/shallow`; `zustand/middleware` exports
  `persist`, `createJSONStorage`, `StateStorage`, `PersistOptions` (name, storage,
  partialize, onRehydrateStorage, version, migrate, merge, skipHydration) and a
  `persist` API (`setOptions`, `clearStorage`, `rehydrate`, `hasHydrated`,
  `onHydrate`, `onFinishHydration`, `getOptions`), plus devtools, combine, redux,
  subscribeWithSelector and `unstable_ssrSafe` (not taught); `zustand/middleware/immer`
  exists. zustand's React binding calls `React.useSyncExternalStore`. RTK exports
  `createNextState` (Immer's produce), `current`, `original`, `isDraft`, `freeze`.
  react-redux 9.3.1 typings have `useSelector.withTypes`, `useDispatch.withTypes`,
  `useStore.withTypes`; its useSelector uses `useSyncExternalStoreWithSelector` from
  `use-sync-external-store/with-selector.js`; dev checks default to "once". All probe
  files type-checked under strict, noUncheckedIndexedAccess, verbatimModuleSyntax,
  skipLibCheck false.
- Docs fetched 2026-11-24:
  - https://react.dev/reference/react/useSyncExternalStore: signature; subscribe
    returns cleanup; getSnapshot must return the same value while the store is
    unchanged and the snapshot must be immutable; troubleshooting "The result of
    getSnapshot should be cached"; a different `subscribe` per render resubscribes;
    a store change during a transition makes React restart it as blocking, calling
    getSnapshot before committing; suspending on store values discouraged;
    getServerSnapshot for server rendering and hydration, omitted means the server
    render throws; built-in state preferred when possible.
  - https://zustand.docs.pmnd.rs/reference/migrations/migrating-to-v5 (raw markdown
    from github.com/pmndrs/zustand docs/): dropped default exports; React 18 minimum;
    use-sync-external-store a peer dependency for `zustand/traditional`; `create` no
    longer takes an equality function; "If a selector returns a new reference, it may
    cause infinite loops", error "Maximum update depth exceeded..."; fix useShallow or
    stable fallbacks; stricter replace types; persist "no longer stores item at store
    creation" (v5 and v4.5.5).
  - https://zustand.docs.pmnd.rs/reference/middlewares/persist and
    https://zustand.docs.pmnd.rs/reference/integrations/persisting-store-data: options
    as in the typings; supports synchronous (localStorage) and asynchronous storages;
    `merge` defaults to a shallow merge; versioning/migrate tutorial; manual
    `rehydrate()` with `skipHydration`.
  - https://zustand.docs.pmnd.rs/reference/hooks/use-store: "Using scoped (non-global)
    vanilla store in React" (createStore factory + `useState` + context + a hook that
    throws outside the provider).
  - https://zustand.docs.pmnd.rs/reference/hooks/use-shallow,
    https://zustand.docs.pmnd.rs/learn/guides/beginner-typescript (curried
    `create<BearState>()(...)`), https://zustand.docs.pmnd.rs/learn/guides/testing
    (pages load; content skimmed).
  - https://redux.js.org/toolkit/api/createSlice (redux-toolkit.js.org redirects
    there): name, initialState, reducers, extraReducers, selectors; case reducers may
    "mutate" (Immer); action types `"<name>/<reducer>"`; returns reducer, actions,
    selectors. https://redux.js.org/toolkit/api/configureStore: reducer object combined
    automatically; thunk middleware; development mutation checks; devTools true by
    default. https://redux.js.org/react-redux/api/hooks (react-redux.js.org
    redirects there): useSelector `===` by default, runs after every dispatch,
    `shallowEqual` option, dev checks `stabilityCheck` and `identityFunctionCheck`
    (default "once", since 8.1.0); useDispatch stable; Provider. The page does not show
    `.withTypes()` (typings do; the RTK TypeScript guide is to be checked by the 2.9.6
    writer).
- Throwaway probes (scratchpad, deleted; not quoted), React 19.3.1, happy-dom 21.0.4:
  - Tearing: 40 cells, 3 ms each, rendered in `startTransition` without act, a timer
    bumping a mutable store at 30 ms: direct reads `distinct values 0,1`, through
    useSyncExternalStore `distinct values 1`; three runs identical.
  - Hand-written store with a primitive selector: reader rendered 2 times over an
    unrelated change and a relevant change. renderToString without getServerSnapshot:
    "Missing getServerSnapshot, which is required for server-rendered content. Will
    revert to client rendering." (thrown error message).
  - URL: with `register({ url })`, `pushState` changes `location.search` but a
    popstate-subscribed reader keeps the old value; `history.back()` fires one
    `popstate` event.
  - Zustand selectors: `{ count: 2, text: 2, whole: 3, shallow: 2 }` render counts; an
    object selector without useShallow logged "The result of getSnapshot should be
    cached to avoid an infinite loop" and threw "Maximum update depth exceeded...".
  - Persist: sync hydration at creation (`hasHydrated()` true, lines present); nothing
    stored at creation; first `set` writes `{"state":{"lines":["y"]},"version":2}`;
    corrupt JSON: initial state, `hasHydrated()` false, `merge` not called; nothing
    stored: `merge(undefined, current)`; version mismatch without migrate: console
    error "State loaded from storage couldn't be migrated since no migrate function was
    provided", initial state; throwing `setItem`: error escapes from the action with the
    state already changed; throwing storage getter: "[zustand persist middleware] Unable
    to update item 'g', the given storage is currently unavailable." and no throw.
  - Scoped per-tenant store in StrictMode, keyed provider: render log `us: us: us:p
    us:p jp:yen jp:yen us:p us:p`, 6 stores created, each tenant's key holds only its
    lines.
  - RTK: action `{ type: 'cart/added', payload: 'p1' }`; Immer mutation in a case
    reducer; old state untouched; state frozen; mutate-and-return error text (above);
    `createNextState` works; react-redux object selector: stability warning text
    (above), no loop; badge `useSelector` rendered 2 times over two dispatches when one
    changed its value; push on frozen state: "Cannot add property 2, object is not
    extensible".

Not verified yet (writers must check before relying on them):
- The global-store tenant-switch mistake (`persist.setOptions` + `rehydrate`): what a
  render shows (2.9.5).
- `flushSync(() => dispatch(...))` on a Zustand store committing before `focus()` in
  the lab's StrictMode tests (2.9.7).
- The arrow-function `(state) => state.lines.push(x)` case reducer's real error text
  (2.9.6), and whether RTK's serializability check warns for a non-serializable
  payload in 2.14.0 (only if shown).
- Which broken/ file gives a short, real tsc error (2.9.4).
- React DevTools "Highlight updates" option name, Zustand devtools middleware with the
  Redux DevTools extension, Redux DevTools (name them only if verified that day).
- MDN pages for pushState/replaceState/popstate (no event on pushState), localStorage
  limits ("~5 MB" stated only if MDN says so), and the further-reading URLs (fetch on
  the day of writing); the Immer docs site URL.
- The RTK "Usage with TypeScript" page's `withTypes` guidance (2.9.6).

## 7. Notes recorded by section writers

(Exercise solution notes, interview follow-up notes and quiz answer notes are added
here by the 2.9.9, 2.9.10 and 2.9.11 writers.)

### Exercise solution notes (2.9.9; each probed with a throwaway run, 2026-11-25)

- ex-online-store.tsx: subscribe adds/removes `online` and `offline` listeners,
  getSnapshot `() => navigator.onLine` (probe overrode it with `Object.defineProperty`
  on a mutable flag); Banner and SaveButton (`disabled={!online}`); probe printed
  "online false", then "offline true", then "online false" after the two events.
- ex-theme-store.tsx: `create` with `theme`, `count`, `toggle`, `bump`; Label selects
  `s.theme`, Counter selects `s.count`, module-level render counter; after two toggles
  probe printed screen "light0" and `{ label: 3, counter: 1 }`.
- ex-search-param.tsx: listeners Set plus `popstate`; `setSearchParam(name, value,
  replace = false)` builds `pathname?params`, calls replaceState or pushState, notifies;
  `useSearchParam(name, fallback)` returns `get(name) ?? fallback`; probe from /orders:
  "all -" (length 1), push status=open (length 2), two replaces q=a, q=ad (length stays
  2), Back -> "all -" (the replaced entries did not stack).
- ex-notes-store.ts + .test.ts: `createNotesStore(getStorage)` with vanilla
  `createStore` + persist, `partialize` keeps `notes` (not `draft`), `merge` uses an
  `isSavedNotes` guard; Map-backed fake StateStorage; tests: "{" -> [], notes `[{ id: 1
  }]` -> [], add + setState draft then exact saved JSON `{"state":{"notes":[...]},
  "version":0}` and a second store reads the note; probe: 3 pass.
- ex-selector-equality.tsx: `useStoreSelector(store, selector, isEqual)` imports
  ../external-store.ts; a `useRef<{ value: S } | null>` cache read inside getSnapshot
  returns the cached value while `isEqual(cached, next)` (the same pattern as
  useShallow); hand-written `shallowEqual` (keys + Object.is); Summary selects
  `{ count, note }`; probe: changing `other` -> renders 1, changing count -> renders 2,
  screen "2 gift", no warning or loop.
- ex-cart-migration.ts + .test.ts: self-contained `Line`/`CartState`/`isCartState`
  (2.4.7 shape, quantity 1-99); `migratingStorage(tenantId, s)` where `s` is
  `Pick<Storage, "getItem" | "setItem" | "removeItem">` (StateStorage's getItem may
  return a promise, which failed tsc); getItem returns v2 if present, else reads and
  removes v1, parses in try/catch, guards, writes and returns the v2 envelope
  `{ state: { lines }, version: 0 }`; store via `createJSONStorage(() =>
  migratingStorage(...))` plus guarded `merge`; tests: v1 present -> lines loaded and
  only the :v2 key remains; v1 corrupt -> [] and no keys; v2 present -> v2 lines win
  and both keys untouched; probe: 3 pass, typecheck:examples clean.

### Interview follow-up notes (2.9.10 writer, 2026-11-25)

Every example cited in 2.9.10 was re-run with Node 26.13.1 on 2026-11-25 (24 runs of
2.9.2-2.9.8 examples); outputs matched the book sections. 2.9.13 writes each answer in
2-3 sentences; no new example files are needed.

1. A store is global state to maintain: a dependency, a module singleton that keeps
   state between tests (reset with `setState(getInitialState(), true)`, Section 2.9.4),
   one instance per server process (Part 03) and tenant scoping by hand (Section 2.9.5).
   react.dev prefers built-in state when it is enough; move state only when render logs
   show the cost.
2. Keep the last snapshot and return it until the source changes (react.dev's rule,
   Section 2.9.3), for example with a version number bumped by the store's own writes;
   or select a primitive. ex-selector-equality.tsx (Section 2.9.9) caches the last
   selection the same way.
3. Before committing a transition render, React calls `getSnapshot` again; if the value
   moved, it restarts the render as blocking (react.dev, Section 2.9.3), so store
   updates are never transitions. Keep the store update small and render less, or keep
   transition-friendly values in React state.
4. The store object never changes identity, so the context value never changes and no
   reader re-renders through context; each reader subscribes with `useStore(store,
   selector)` and re-renders only when its slice changes (Section 2.9.5).
5. `createWithEqualityFn` from `zustand/traditional` restores v4's equality-function
   argument; it needs the `use-sync-external-store` package. Use it to migrate a v4
   codebase with many custom equality functions; for new code, useShallow or primitive
   selectors are enough.
6. Strict Mode runs the `useState` initializer twice, and the keyed provider mounted
   three times (us, jp, us again), so six stores; the spare store never calls `set`, so
   it never writes (Section 2.9.5, tenant-cart.tsx).
7. Seed storage with the old envelope (or old key), create a fresh store from the
   factory, and assert both the state and the saved JSON; persist-rehydrate.ts showed
   `migrate` carrying `version` to 2, and ex-cart-migration.test.ts (Section 2.9.9)
   covers present, corrupt and already-migrated data.
8. Not without a measured reason: a working Redux Toolkit codebase is fine. First move
   server data to TanStack Query (or RTK Query), which removes most Redux state; then,
   if the rest is small, migrate one domain at a time behind the same selectors and
   contract tests (cart-store-contract.test.ts style, Section 2.9.4).
9. The same state object: when no draft was touched, Immer returns the original, so
   `===` selectors skip every reader; rtk-cart.tsx printed "rejected change kept the
   same state: true".
10. `pushState`: a page change is a deliberate step users expect Back to undo.
    `replaceState` suits typing, where url-filter.tsx's pushState per keystroke left
    `history.length` at 5 and Back stepped through partial words.

### Quiz answer notes (2.9.11 writer, 2026-11-25)

Code questions were run from the repository root with Node 26.13.1, React 19.3.1,
zustand 5.1.0 and happy-dom 21.0.4 (three runs each, identical, nothing on stderr); the
output below is real (2.9.13 re-runs them and pastes it with the command line).

1. Code: examples/2.9/quiz/q1-readers.tsx. Real output:
   ```text
   $ node --import tsx examples/2.9/quiz/q1-readers.tsx
   {"count":1,"note":2,"whole":3}
   ```
   Intended answer: CountReader rendered only at mount, NoteReader once more for the
   note, WholeReader after both updates.
   Explanation: `setState(partial)` merges into a new state object, so both updates
   notify; selected primitives compare by `Object.is` (`count` stayed 0), but the
   selector-less reader gets the whole, new state object each time (2.9.4,
   zustand-selectors.tsx).
2. React compares snapshots with `Object.is` to decide whether the store changed; a
   new object on every call looks like a change on every render, so React warns "The
   result of getSnapshot should be cached", re-renders until "Maximum update depth
   exceeded" and the screen stays blank (2.9.3, uncached-snapshot.tsx). Return the
   cached value or select a primitive.
3. Code: examples/2.9/quiz/q3-persist.ts. Real output:
   ```text
   $ node --import tsx examples/2.9/quiz/q3-persist.ts
   corrupt: 0, false
   saved:   {"state":{"skus":["lamp"]},"version":0}
   valid:   1, true
   ```
   Intended answer: the corrupt value leaves the initial state and `hasHydrated()`
   false; the first `set` overwrites the key with only `skus` (partialize) and version
   0; a new store hydrates synchronously during creation with one sku.
   Explanation: JSON.parse fails, so rehydration ends with an error and never merges
   (2.9.5, persist-rehydrate.ts); persist writes on `set`, not at creation (2.9.5
   version note); localStorage is synchronous, so the second store is hydrated
   before any read (persist-preferences.ts).
4. `pushState` changes the URL but fires no `popstate` (only Back, Forward or
   `history.back()` do), so the store must notify its own listeners after pushing
   (2.9.2/2.9.3, url-store.tsx). Replace while typing: url-filter.tsx's pushState per
   keystroke stacked history entries that Back stepped through.
5. Code: examples/2.9/quiz/q5-same-value.ts. Real output:
   ```text
   $ node --import tsx examples/2.9/quiz/q5-same-value.ts
   a: calls 0
   b: calls 1
   c: calls 1, count 5
   ```
   Intended answer: the same object notifies nobody; a copy notifies once; the
   mutated same object notifies nobody although the count is now 5.
   Explanation: `setState` skips when `Object.is(next, state)`; identity, not
   contents, decides, so mutation is invisible to listeners and to React (2.9.3
   external-store.ts; the same trap as 2.9.4 zustand-mutation.tsx).
6. The selector returns a new object on every call, so useSyncExternalStore sees a
   change each time: v5 loops with "Maximum update depth exceeded" (2.9.4,
   zustand-object-selector.tsx). Fixes: wrap it in `useShallow`, or use one selector
   per primitive (`(s) => s.count`, `(s) => s.note`).
7. The context value is the store object, which never changes identity, so no reader
   re-renders through context; each reader subscribes with `useStore(store, selector)`.
   Keying the provider by tenant id remounts it, so `useState` creates a new store
   for the new tenant instead of showing the old tenant's lines (2.9.5,
   tenant-cart.tsx; global-store-tenant-leak.tsx shows the leak).
8. Dispatch throws Immer's error "An immer producer returned a new value *and*
   modified its draft" and the state stays unchanged; change the draft or return a new
   value, never both (2.9.6, immer-mutate-and-return.ts).
9. In TanStack Query, which owns server state (Section 2.6.2), not in a client store:
   a store copy is not refetched or invalidated, so it goes stale
   (2.9.8, clinic-server-data-in-store.tsx).
