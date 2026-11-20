# Chapter 2.4 Plan — Effects, Refs & Synchronizing with External Systems

Status: approved (automatic, 2026-11-19)

Written 2026-11-19. Binding for sections 2.4.1-2.4.13. Follows course/plans/part-02.md
(term ownership section 3, allowed-before-taught section 4, toolchain section 5 and its
"To verify at chapter time" list, lab arc section 6 row 2.4, budget section 7) and
course/decisions.md (default anatomy mapping; fully automatic mode, 2026-11-18;
"Examples must not import acme-orders code" and "Planning rules from the Chapter 2.2
review", 2026-11-19; "Section budgets are ceilings from Chapter 2.4", 2026-11-19;
solutions in examples/2.4/solutions/; compiler errors from examples/2.4/broken/).
Lab additions beyond the Part plan's file list are listed in section 3 and logged in
course/decisions.md; they are additive and do not change the lab arc.

## 1. Sections

Files live in book/02-react/. Examples live in examples/2.4/, are .tsx (or .ts when they
contain no JSX), and run from the repository root with
`node --import tsx examples/2.4/<file>.tsx`. Tests run with
`node --import tsx --test <file>`. Files under examples/ never import from acme-orders/
and never import from another chapter's folder.

### Toolchain rules (binding; from Chapter 2.3 and probes on 2026-11-19)

- examples/2.4/dom.ts is this chapter's setup module: a copy of examples/2.3/dom.ts
  (registers happy-dom, sets `IS_REACT_ACT_ENVIRONMENT`, exports `type` and `cleanup`)
  plus `sleep(ms)` (a promise around `setTimeout`) for the race-condition examples. Every
  client-rendering example imports it first (`import "./dom.ts";`; solutions and quiz
  files `import "../dom.ts";`), before any React import, because react-dom checks for a
  DOM once, when it is loaded (Section 2.3.2). 2.4.2 says this in one sentence with the
  cross-reference; it does not re-explain it.
- Effects run inside `act`: `await act(() => root.render(...))` returns after the
  commit, the layout effects and the passive effects have run. In a browser, passive
  effects normally run after the paint; happy-dom does not paint. So examples print the
  ORDER of render, layout effect, effect and cleanup (real output); anything about
  paint or flicker is browser-only and is described, with the steps to see it in the
  Vite dev server (`npm run dev:web` in acme-orders/), never shown as output.
- Async work inside `act`: use `await act(async () => { ...; await sleep(n); })` so the
  timers resolve and their state updates commit before the next line. State the timing
  each example uses (fake delays of 10-60 ms) and that only the order matters.
- Probe (2026-11-19, React 19.3.1, happy-dom 21.0.4, not quoted): under `<StrictMode>`
  a mounted component logged layout effect, effect, cleanup, layout effect, effect, and
  on unmount cleanup; `useEffectEvent` ran from inside the effect; a ref on
  `<Fragment>` received a `FragmentInstance` with `focus`, `addEventListener` and
  `observeUsing` functions. happy-dom supports `localStorage`, `StorageEvent` dispatched
  on `window`, and `addEventListener(..., { signal })` removal on `abort()`.
- Examples render without `<StrictMode>` unless the point is Strict Mode, and say so.
  Render, effect and cleanup counters are "demo only" (comment), as in Section 2.1.5.

Mapping: the default from course/decisions.md (2026-11-17): 2.4.1 combines items 1 and
2; five core sections; then one section each for anatomy items 4-10 (13 sections).
Placement choices within the default mapping (not deviations): effect, useEffect,
dependency array and cleanup share 2.4.2 (one mechanism); race conditions and
useEffectEvent share 2.4.3 (both answer "what goes in the dependency array"); ref,
useRef, ref as a prop and ref callbacks share 2.4.4; useLayoutEffect,
useImperativeHandle and Fragment refs share 2.4.5 as "escape hatches" and are kept
brief, as the chapter brief asks; custom hooks close the core in 2.4.6 because they
package everything before them and the lab's hook builds on 2.4.6.

| No. | Title | File | Anatomy item | Words (ceiling) |
| --- | --- | --- | --- | --- |
| 2.4.1 | Why this matters, objectives and prerequisites | 2.4.01-why-this-matters.md | 1, 2 | 350 |
| 2.4.2 | Effects: synchronizing with an external system | 2.4.02-effects-and-cleanup.md | 3 (core) | 700 |
| 2.4.3 | Dependencies, race conditions and Effect Events | 2.4.03-dependencies-races-effect-events.md | 3 (core) | 700 |
| 2.4.4 | Refs: values that do not render, and DOM nodes | 2.4.04-refs.md | 3 (core) | 650 |
| 2.4.5 | Layout effects and imperative escape hatches | 2.4.05-layout-effects-imperative-handles.md | 3 (core) | 420 |
| 2.4.6 | Custom hooks: reusing stateful logic | 2.4.06-custom-hooks.md | 3 (core) | 530 |
| 2.4.7 | Guided lab: a per-tenant persisted cart and focus after add | 2.4.07-lab-persisted-cart.md | 4 | 600 |
| 2.4.8 | Common mistakes and debugging clinic | 2.4.08-debugging-clinic.md | 5 | 350 |
| 2.4.9 | Exercises | 2.4.09-exercises.md | 6 | 200 |
| 2.4.10 | Interview questions | 2.4.10-interview.md | 7 | 1,050 |
| 2.4.11 | Self-check quiz | 2.4.11-quiz.md | 8 | 150 |
| 2.4.12 | Summary, cheat sheet and further reading | 2.4.12-summary.md | 9 | 200 |
| 2.4.13 | Answer Key | 2.4.13-answer-key.md | 10 | 700 |
| | Total | | | 6,600 |

Budgets are ceilings (course/decisions.md 2026-11-19): aim for 90-100% of each; do not
use a +10% allowance. The Answer Key is a floor of 700 and a ceiling of 770.

Rules learned from the Chapter 2.1-2.3 reviews, binding here:

- Every core section (2.4.2-2.4.6) gives steps 7, 8 and 9 of the style guide their own
  `###` subsections. Step 7 has broken code with real output, symptom, diagnosis and
  fix. A step (or a part of step 9: performance, security, testing) that does not apply
  is stated in one sentence, never skipped silently. 2.4.5 is brief: its three APIs
  share one "Mistakes", one "Trade-offs" and one "Performance, security and testing"
  subsection.
- Every quoted compiler error comes from a file in examples/2.4/broken/ (its own
  tsconfig.json copied from examples/2.3/broken/), captured as
  `npx tsc -p examples/2.4/broken | grep <file-stem> | fold -s -w 90`.
- Every quoted runtime warning or error is real console output of a saved example
  (`2>&1 | fold -s -w 90`; trim trailing spaces left by fold). No claim rests on a
  deleted probe. `act` is not exported by the production build; a production run must
  avoid `act` (see examples/2.2/clinic-missing-key-modes.tsx).
- Opinions are stated as opinions with a reason ("I recommend ... because ...").
- No hand-typed output: code and output blocks are inserted from the files and real
  runs.

### 2.4.1 Why this matters, objectives and prerequisites

- File holds `# Chapter 2.4 — Effects, Refs & Synchronizing with External Systems`, the
  `::: version` box (section 5 below), then `## 2.4.1 ...`.
- Scenario: an Acme Orders support incident on shared warehouse tablets. The order-
  details panel fetched an order in an effect without handling stale responses: a
  packer clicked order A then order B, A's slower response arrived last, and the panel
  showed B's heading with A's lines; a parcel shipped with the wrong items. In the same
  release the cart was persisted to `localStorage` under one fixed key, so a second
  tenant's staff on the same tablet saw the first tenant's cart. Motivates: effects
  synchronize with systems outside React and must be cleaned up and made race-safe;
  persisted data must be scoped and validated. No code in 2.4.1.
- Objectives (6-7, measurable): decide whether code belongs in rendering, an event
  handler or an effect; write effects with correct dependencies and cleanup, and
  explain why Strict Mode runs them twice in development; prevent stale responses with
  an ignore flag or AbortController; separate non-reactive logic with useEffectEvent;
  use refs for non-rendering values and DOM access (ref as a prop, ref callbacks);
  choose useLayoutEffect, useImperativeHandle or a Fragment ref when a plain effect or
  ref is not enough; extract a custom hook and test it. At most 25% of the section's
  lines are bullets (2.3 review finding 2).
- Prerequisites: Chapter 2.1 (2.1.5 render/commit, 2.1.6 side effects, purity, Strict
  Mode), Chapter 2.2 (2.2.3 mount/unmount, 2.2.5 state reset by key), Chapter 2.3 (2.3.2
  state, hooks, Rules of Hooks, event handlers; 2.3.3 snapshots; 2.3.5 derived state;
  2.3.6 the cart reducer); Part 01 at chapter level: 1.1 (closures), 1.6 (event loop,
  promises), 1.7 (AbortController), 1.9 (memory leaks), 1.11 (generics), 1.12 (runtime
  validation of untrusted data).
- Terms defined: none. Examples: none.

### 2.4.2 Effects: synchronizing with an external system

- Motivation: rendering must be pure (Section 2.1.6) and event handlers run only when
  the user acts (Section 2.3.2), but some work must happen because a component is on
  screen: subscribe to a browser event, connect to a server, set `document.title`.
  Broken example: the subscription done during render (runs on every render, never
  removed; listener count grows, real output).
- External system (defined here, owned by no chapter; glossary row): anything React
  does not control (browser APIs, timers, network connections, storage, third-party
  widgets).
- Intuition: an effect is a contract "while this component is on screen with these
  values, keep X in sync"; setup starts the sync, cleanup stops it, and React may stop
  and restart it whenever the values change.
- Definition and internals: effect and useEffect (defined here):
  `useEffect(setup, dependencies?)`; React runs setup after the commit (in a browser
  usually after the paint), not during render. Dependency array (defined here): the
  list of reactive values the setup reads; React compares each with `Object.is` against
  the last run and re-runs (cleanup first, then setup) when one changed. Three forms,
  each with real output: no array (after every commit), `[]` (after mount only), `[a, b]`
  (when a or b changed). Cleanup (defined here): the function setup returns; React calls
  it before the next setup and on unmount. Order of a re-run: render, commit, cleanup
  with old values, setup with new ones (closures over each render's snapshot, Section
  2.3.3).
- Strict Mode extension (Part plan: 2.1 owns Strict Mode, 2.4 extends it): in
  development React runs setup, cleanup, setup once more on mount, to prove the cleanup
  undoes the setup (real output with and without `<StrictMode>`; a `::: version` note:
  behavior since React 18, development only).
- Smallest example: `document.title` from a count (effect-title.tsx). Realistic: an
  Acme "online/offline" banner subscribed to `window` `online`/`offline` events
  (dispatched in happy-dom) with removal in cleanup (effect-subscribe.tsx).
- What-if variations (real output): drop the array (setup and cleanup after every
  render), `[]` while reading a prop (keeps the first value: stale, preview of 2.4.3).
- Steps 7-9: mistake: missing cleanup. Under Strict Mode a `resize` listener is added
  twice; after unmount it still fires (real counts); fix: return a cleanup, or pass an
  `AbortSignal` to `addEventListener` (Chapter 1.7) and abort in cleanup. Second mistake
  (the anti-pattern 2.3.5 promised): an effect that copies derived state
  (`useEffect(() => setTotal(...), [lines])`) costs an extra render and shows a stale
  total for one commit (real render count); fix: compute during render (Section
  2.3.5). Trade-offs: rendering for derived values, event handlers for what one
  interaction causes, effects only for synchronization caused by being on screen
  (I recommend asking "would this run if the user did nothing?" because it sorts most
  cases); data fetching in effects is shown in 2.4.3 for teaching, while Chapter 2.6
  moves it to a server-state library (forward reference). Performance: effects do not
  block rendering, but each re-run costs a cleanup and a setup; an effect that sets
  state causes another render. Security: a subscription that outlives its component
  keeps closures and data alive (memory leak, Chapter 1.9) and can apply one tenant's
  data after the user switched. Testing: render inside `act`, assert the external
  system (listener count, `document.title`), unmount and assert the cleanup ran.
- Terms defined: external system; effect; useEffect; dependency array; cleanup
  (cleanup function).
- Examples: examples/2.4/dom.ts, examples/2.4/subscribe-in-render.tsx (broken pattern,
  real output), examples/2.4/effect-title.tsx, examples/2.4/effect-deps.tsx (three
  dependency forms and the stale `[]` variation), examples/2.4/effect-subscribe.tsx,
  examples/2.4/effect-strict-mode.tsx (with and without StrictMode),
  examples/2.4/effect-missing-cleanup.tsx (broken and fixed with AbortSignal),
  examples/2.4/effect-derived-state.tsx (render count, effect vs computed).
- Must avoid: useRef (2.4.4), useLayoutEffect (2.4.5), context, Suspense, Activity
  (owned by Chapter 2.7, no earlier mentions allowed: do not name it), memoization
  advice (Chapter 2.10).

### 2.4.3 Dependencies, race conditions and Effect Events

- Motivation: the scenario's wrong-order bug. An order panel fetches order details in
  an effect keyed by `orderId`; switching A to B with A slower shows A's lines (real
  output from a fake API with fixed delays; no real network).
- Reactive value (defined here, owned by no chapter; glossary row): props, state and
  everything computed from them during render; every reactive value the effect reads
  belongs in its dependency array. Values defined outside the component or inside the
  effect are not reactive. The eslint-plugin-react-hooks rule `exhaustive-deps` is named
  in one sentence (no install commands; tooling is Part 10).
- Race condition in effects (defined here; stale response): two runs of one effect have
  overlapping async work and the older one finishes last and overwrites the newer
  result. Fix 1: an `ignore` flag set in cleanup (works for any promise). Fix 2:
  `AbortController` created in setup, aborted in cleanup, signal passed to the fake API
  which rejects with an `AbortError` (Chapter 1.7 refresher, one paragraph); ignore the
  abort error. Real output for broken, flag and abort variants. Strict Mode's extra
  setup/cleanup in development is the same race in miniature (one sentence).
- Effect Event and useEffectEvent (defined here): motivation: an effect subscribes to
  stock updates for one product (an in-file fake channel built on `EventTarget`) and
  shows a message formatted with the current `locale`; listing `locale` as a
  dependency reconnects the subscription whenever the locale changes (real reconnect
  count); leaving it out reads a stale locale. `const onUpdate = useEffectEvent(fn)`
  gives a function that always sees the latest props and state, called only from inside
  effects; it is not reactive and not listed. Caveats from react.dev (in own words):
  call only from effects, never during render or passed to other components; not a way
  to silence the dependency rule; its identity changes every render. `::: version` note:
  useEffectEvent is part of stable React since 19.2 (react.dev blog 2025-10-01), and
  the linter needs a current eslint-plugin-react-hooks to recognise Effect Events.
- Smallest example: stale `[]` interval vs updater vs dependency (stale closure, links
  2.3.3). Realistic: OrderDetails race and its two fixes (Acme fake API in the file).
- What-if variations: remove the cleanup from the flag fix (bug returns); change
  `locale` with and without useEffectEvent (reconnect counts).
- Steps 7-9: mistake: object dependency created during render (`const options =
  { orderId }` listed as a dependency) re-runs the effect after every render (real
  run count); fix: depend on the primitive or create the object inside the effect
  (no memoization advice; Chapter 2.10). Second: silencing the dependency list to stop
  re-runs, which freezes stale values; fix: useEffectEvent for the non-reactive part or
  restructure. Trade-offs: flag vs AbortController (abort also stops the network work;
  needs an API that accepts a signal); fetching in effects lacks caching, deduplication
  and has waterfalls; I recommend a server-state library for app data (Chapter 2.6) and
  effects for subscriptions. Performance: aborted requests free the network and the
  server; re-runs from unstable dependencies multiply requests. Security: a stale
  response can show another tenant's or another order's data, as in the scenario.
  Testing: control the delays so the slower response lands last, then assert the
  screen shows the newer id.
- Terms defined: reactive value; race condition in effects (stale response); Effect
  Event; useEffectEvent.
- Examples: examples/2.4/stale-interval.tsx, examples/2.4/race-broken.tsx,
  examples/2.4/race-ignore-flag.tsx, examples/2.4/race-abort.tsx (or one file
  race-condition.tsx printing the three variants if line count allows),
  examples/2.4/effect-object-dep.tsx, examples/2.4/effect-event.tsx.
- Must avoid: TanStack Query code (named only, Chapter 2.6), Suspense and `use(promise)`
  (Chapter 2.7), useRef (2.4.4; the ignore flag is a local variable in the effect).

### 2.4.4 Refs: values that do not render, and DOM nodes

- Motivation: two needs that state serves badly: remembering a value without
  re-rendering (an interval id to clear, a "has sent analytics" flag), and reaching a
  DOM node (focus the quantity input). Broken: storing an interval id in state renders
  on every start/stop (real render count); a plain `let` is lost on every render
  (Section 2.3.2).
- Ref and useRef (defined here): `const ref = useRef(initial)` returns the same
  `{ current }` object on every render; changing `current` does not trigger a render.
  Internals: React stores the object on the fiber, like state, but never compares it.
  Rule: do not read or write `ref.current` during render (except lazy initialization);
  read it in handlers and effects. TypeScript: `useRef<HTMLInputElement>(null)` gives
  `RefObject<HTMLInputElement | null>`; @types/react 19 requires an argument (broken/
  file with the real tsc error; `::: version` note).
- DOM refs: `<input ref={inputRef} />`; React sets `current` during commit and back to
  `null` on removal; `inputRef.current?.focus()` in a handler (happy-dom
  `document.activeElement`, real output; "focus management" in general belongs to
  Chapter 2.11, forward reference).
- Ref as a prop (defined here): in React 19 a function component receives `ref` as an
  ordinary prop and passes it to a DOM element (`QuantityInput({ ref, ...props })`,
  typed with `ComponentProps<"input">` or `Ref<HTMLInputElement>`). `::: version` note:
  since React 19; `forwardRef` is no longer needed for function components and react.dev
  says it will be deprecated (react.dev/blog/2024/12/05/react-19).
- Ref callback (defined here): a function passed as `ref`; React calls it with the node
  after attaching it and, since React 19, calls the cleanup it returns when the node is
  detached (otherwise it calls the function with `null`). Use: a `Map` of nodes for a
  list (one ref per item without a hook per item). TypeScript: an implicit return from
  the callback is now a type error (broken/ file, real tsc error; `::: version` note).
- Smallest example: click counter in a ref vs state (render counts). Realistic: Acme
  quantity input focused by a "Change quantity" button through ref as a prop; a list of
  cart lines registered in a `Map` with ref callbacks and cleanup (real output of the
  map size after removing a line).
- What-if variations: move `focus()` into render (node is `null` on the first render,
  real output); remove the cleanup from the ref callback (map keeps a removed node).
- Steps 7-9: mistake: reading `ref.current` in render to show a value: the screen does
  not update when it changes (real output); fix: state for what is shown. Trade-offs:
  state for what the screen shows, refs for what it does not; DOM refs only for what
  React has no prop for (focus, measure, scroll, media playback); never mutate DOM that
  React owns (adding or removing children). Performance: refs avoid renders, which is
  why they suit timer ids and frequently changing non-visual values. Security: a ref
  to a DOM node is not an injection route by itself, but writing `innerHTML` through it
  bypasses React's escaping (Section 2.1.3; XSS in Chapter 8.3). Testing: assert
  `document.activeElement` after the interaction; containers must be attached to
  `document.body` for focus (Section 2.2.3 finding).
- `flushSync` (named in Section 2.3.3) is shown once here: a handler that adds a line
  and focuses its new input calls `flushSync(() => dispatch(...))` so the node exists
  before `focus()`; the lab uses this pattern. Explain why it is not an effect: the
  focus is caused by one interaction (the add click), not by being on screen.
- Terms defined: ref; useRef; ref as a prop; ref callback.
- Examples: examples/2.4/ref-vs-state.tsx, examples/2.4/ref-focus.tsx (ref as a prop,
  focus, render-time `null`), examples/2.4/ref-callback-map.tsx (Map, cleanup, removal),
  examples/2.4/flush-sync-focus.tsx, examples/2.4/ref-read-in-render.tsx,
  examples/2.4/broken/use-ref-no-arg.tsx, examples/2.4/broken/ref-callback-return.tsx.
- Must avoid: focus-trap or keyboard-navigation patterns (Chapter 2.11), forwardRef
  code (named only), useImperativeHandle (2.4.5).

### 2.4.5 Layout effects and imperative escape hatches

Brief by design: three advanced APIs, each motivation-intuition-definition-example in
one or two paragraphs, sharing steps 7-9.

- useLayoutEffect (defined here): same signature as useEffect; runs after React changes
  the DOM but before the browser paints, and blocks the paint until it finishes. Use for
  measuring layout and adjusting before the user sees it (tooltip placement). Example
  prints the order render, layout effect, effect (real output); flicker with useEffect
  is browser-only: describe how to see it in the Vite dev server, no output. happy-dom
  has no layout engine, so measurements read 0: say so; the example measures nothing.
  On the server, layout effects do not run (one sentence; do not claim a warning
  without a run).
- useImperativeHandle (defined here): `useImperativeHandle(ref, () => ({ focus, reset }),
  deps)` lets a component expose a small method object instead of its DOM node, used
  with ref as a prop. Example: Acme `QuantityStepper` exposing `focus()` and `reset()`
  only (real output: parent calls both; `ref.current` has exactly those keys).
- Fragment ref (defined here; FragmentInstance): `<Fragment ref={r}>` gives a
  `FragmentInstance` that acts on the Fragment's DOM children without a wrapper element
  (methods include `focus`, `focusLast`, `blur`, `addEventListener`,
  `removeEventListener`, `observeUsing`, `getClientRects`, `scrollIntoView`; name
  only those used plus "see the reference page"). Example: focus the first focusable
  input in a group of cart fields and add one click listener to all first-level
  children (real output; verify `focus()` moves `document.activeElement` in happy-dom
  before relying on it, otherwise demonstrate `addEventListener` only and say why).
  `::: version` note: stable since React 19.3 (react.dev/blog/2026/09/09/react-19-3);
  the `<>` shorthand cannot take a ref.
- Shared steps 7-9: mistake: useImperativeHandle used to push data in (a `setItems`
  method) instead of props, so the parent drives a child's state imperatively and the
  UI no longer follows from props (short real output or one paragraph; keep words low).
  Trade-offs: prefer props, then refs to DOM nodes, then imperative handles; prefer
  useEffect, and use useLayoutEffect only when a visible flicker proves it is needed.
  Performance: useLayoutEffect delays the paint; keep it short. Security: does not
  apply (one sentence). Testing: call the handle in a test and assert the DOM; layout
  measurement needs a real browser (Playwright, Chapter 10.6).
- useInsertionEffect may be named in one sentence as a hook for CSS-in-JS libraries,
  not for application code (react.dev reference); no example.
- Terms defined: useLayoutEffect; useImperativeHandle; Fragment ref (FragmentInstance).
- Examples: examples/2.4/layout-effect-order.tsx, examples/2.4/imperative-handle.tsx,
  examples/2.4/fragment-ref.tsx.

### 2.4.6 Custom hooks: reusing stateful logic

- Motivation: the online/offline subscription from 2.4.2 is needed in the header and
  the checkout button; copying the effect twice duplicates the cleanup bugs.
- Custom hook (defined here): a function whose name starts with `use` and that calls
  other hooks; it shares logic, not state: every call gets its own state and effects
  (real output: two components, independent values). The `use` prefix tells people and
  the linter that the Rules of Hooks apply (Section 2.3.2). Internals: React sees only
  the hooks the custom hook calls, inlined into the calling component's call order.
- Smallest example: `useOnlineStatus()` extracted from 2.4.2. Realistic: a generic
  `useDebouncedValue<T>(value, ms)` for an order search box (generics: Chapter 1.11),
  with a node:test test (real timers of 20-50 ms inside `act`).
- What-if: two components calling `useOnlineStatus` (both update from one event);
  call a custom hook conditionally (Rules of Hooks error, refer to 2.3.2, no new run
  needed if words are short; otherwise one real run).
- Steps 7-9: mistake: naming a hook-using helper without `use` (linter cannot check
  it) or expecting two calls to share state (real output: two counters diverge); fix:
  lift state (Section 2.3.5) or a store (Chapter 2.9). Trade-offs: extract when the
  logic is reused or when a name makes an effect's purpose clearer; do not wrap every
  effect ("useMount" style lifecycle hooks hide dependencies; I recommend hooks named
  after a purpose because their dependencies stay visible). For subscriptions to
  external stores, `useSyncExternalStore` is named with a forward reference to Chapter
  2.9 (allowed earlier mention). Performance: a custom hook adds no cost beyond the
  hooks it calls. Security: a hook that reads browser storage must treat the data as
  untrusted (preview of the lab; Chapter 1.12). Testing: test a hook through a tiny
  test component that renders its result (no extra library; Testing Library in Chapter
  10.5).
- Terms defined: custom hook.
- Examples: examples/2.4/use-online-status.tsx, examples/2.4/use-debounced-value.ts
  (hook, no JSX), examples/2.4/use-debounced-value.test.tsx,
  examples/2.4/custom-hook-separate-state.tsx.
- Must avoid: context-returning hooks (Chapter 2.5), useSyncExternalStore code
  (Chapter 2.9), useCallback/useMemo inside hooks (Chapter 2.10).

### 2.4.7 Guided lab: a per-tenant persisted cart and focus after add

- Steps (details in section 3): (1) write web/src/hooks/useLocalStorageState.ts
  (generic; lazy initializer reads and validates; effect writes; key change re-reads);
  (2) its test useLocalStorageState.test.tsx (real output); (3) add `isCartState`
  (runtime guard) to cartReducer.ts with a test; (4) change Cart.tsx: `tenantId` prop,
  key `acme-orders:cart:<tenantId>:v1`, state from useLocalStorageState with
  `setCart((cart) => cartReducer(cart, action))` (the reducer stays the pure core;
  explain why `useReducer` is replaced: it has no persistence hook-in, and the updater
  form keeps batching and purity); (5) focus after add: ref callbacks register each
  quantity input in a Map (CartLines gains an optional `quantityRef` prop), the add
  handler uses `flushSync` then focuses the line's input (Section 2.4.4); (6) App.tsx
  passes `tenantId="acme-demo"`; (7) extend Cart.test.tsx (restore after remount, other
  tenant starts empty, corrupt storage falls back to an empty cart, focus after add);
  (8) `npm test`, `npm run typecheck`, `npm run build:web` (real output; durations and
  hashes vary, say so).
- Security paragraph: localStorage is readable by any script on the origin (XSS,
  Chapter 8.3): store no tokens or personal data, only the cart; scope keys per tenant
  and version them; validate on read because stored data may be old, edited or corrupt;
  the server still recomputes prices (Part 08 chapter-level reference).
- Terms defined: none.
- Must avoid: context for the tenant (Chapter 2.5), fetching (Chapter 2.6), Zod (not a
  dependency of acme-orders yet; a hand-written type guard, Chapter 1.12 reference).

### 2.4.8 Common mistakes and debugging clinic

- New material only (core sections own missing cleanup, effect-copied derived state,
  races, object dependencies, render-time ref reads). Each with broken code, real
  output, symptom, diagnosis, fix:
  1. Infinite loop: an effect without a dependency array that sets state from a new
     object each time; React's dev error "Maximum update depth exceeded" (check the
     exact string in react-dom 19.3.1 and quote only what the saved example prints).
  2. Async function passed straight to useEffect: real tsc error from
     examples/2.4/broken/async-effect.tsx (the Promise is not a cleanup); fix: an inner
     async function with an ignore flag.
  3. Stale interval: `setInterval(() => setN(n + 1), 10)` with `[]` stops at 1 (real
     output); fix: updater (Section 2.3.3).
  4. Logging in setup and cleanup to debug: shows Strict Mode's mount, unmount, mount
     sequence and when re-runs happen; React DevTools Components panel (Section 2.2.7),
     describe only what react.dev states.
- Examples: examples/2.4/clinic-infinite-loop.tsx, examples/2.4/broken/async-effect.tsx,
  examples/2.4/clinic-stale-interval.tsx, examples/2.4/clinic-effect-log.tsx.
- Terms defined: none.

### 2.4.9 Exercises

- Six exercises, two per tier, in prose inside `::: exercise` callouts (no code or
  output in the section); solutions in 2.4.13, files in examples/2.4/solutions/
  (self-contained; client files start with `import "../dom.ts";`):
  - Guided 1: add the missing cleanup to a keyboard shortcut listener ("/" focuses the
    search box) and prove it with a listener count under StrictMode
    (ex-shortcut-cleanup.tsx).
  - Guided 2: a "Change quantity" button that focuses the quantity input through ref as
    a prop (ex-focus-quantity.tsx).
  - Independent 1: fix a customer-lookup component with a stale-response race using
    AbortController; test with controlled delays (ex-customer-lookup.tsx).
  - Independent 2: `useDocumentTitle(title)` custom hook that restores the previous
    title on unmount, with a node:test test (ex-document-title.ts,
    ex-document-title.test.tsx).
  - Challenge 1: extend a copy of the lab's `useLocalStorageState` (written into the
    solution file, not imported from acme-orders/) to sync across tabs with the
    `storage` event, with cleanup and a test that dispatches a `StorageEvent`
    (ex-storage-sync.ts, ex-storage-sync.test.tsx).
  - Challenge 2: a `FocusGroup` component that uses a Fragment ref to focus the first
    child on mount and forwards clicks from any child to an `onActivate` prop, without
    a wrapper element (ex-focus-group.tsx); fall back to the documented behavior the
    2.4.5 writer verified.
- Exercise solution notes for 2.4.13 are recorded in this plan by the 2.4.9 writer.

### 2.4.10 Interview questions

- 10 questions in `::: interview` callouts: a bold numbered question, a model answer of
  80-100 words, and one follow-up question; follow-up answers (2-3 sentences) in 2.4.13.
  Ceiling 1,050 prose words. Questions:
  1. What is an effect for, and how do you decide between rendering, an event handler
     and an effect?
  2. How does React decide when to re-run an effect, and what does the cleanup do?
  3. Why does React run effects twice in development under Strict Mode, and what should
     you do about it?
  4. A detail panel sometimes shows the previous item's data. Diagnose and fix.
  5. Ignore flag vs AbortController: trade-offs.
  6. What is useEffectEvent for, and why is it not a way to skip dependencies?
  7. useRef vs useState: when is each right, and why must you not read refs during
     render?
  8. How do refs reach DOM nodes in React 19 (ref as a prop, ref callbacks with
     cleanup), and when would you use useImperativeHandle or a Fragment ref?
  9. useEffect vs useLayoutEffect: what is the difference in timing and cost?
  10. Design a custom hook that persists state to localStorage for a multi-tenant app:
      what can go wrong (keys, validation, privacy, key changes)?
- No examples; answers cite the chapter's example files by name. Follow-up notes for
  2.4.13 are recorded in this plan under "Interview follow-up notes".

### 2.4.11 Self-check quiz

- 9 numbered short-answer questions, no answers here. 3 "what does this print"
  questions with code in examples/2.4/quiz/ (effect/cleanup order on a dependency
  change; Strict Mode mount sequence; ref change not rendering), shown without output;
  real output and answer notes recorded in this plan under "Quiz answer notes".

### 2.4.12 Summary, cheat sheet and further reading

- Summary paragraph of 2.4.2-2.4.7. Cheat sheet: one runnable, type-checked file
  examples/2.4/cheat-sheet.tsx whose comments state the rules, with real output (same
  format as 2.3.11).
- Further reading (fetch each on the day of writing; list only pages that load;
  at most five bullets): react.dev Learn "Synchronizing with Effects", "You Might Not
  Need an Effect", "Lifecycle of Reactive Effects", "Separating Events from Effects",
  "Removing Effect Dependencies", "Referencing Values with Refs", "Manipulating the DOM
  with Refs", "Reusing Logic with Custom Hooks"; react.dev Reference useEffect,
  useLayoutEffect, useRef, useImperativeHandle, useEffectEvent, Fragment, and the
  common-components page (ref callbacks); react.dev blog posts React 19
  (2024-12-05), React 19.2 (2025-10-01), React 19.3 (2026-09-09); the HTML Standard's
  Web Storage section (html.spec.whatwg.org/multipage/webstorage.html).

### 2.4.13 Answer Key

- 700-770 prose words: 9 quiz answers with explanations (quiz files re-run, output must
  match the plan notes), all six exercise solutions with real output (files in
  examples/2.4/solutions/), 10 interview follow-up answers of 2-3 sentences each.
  Insert code and output by script from the files and real runs.

## 2. Terms

Owned by this chapter (part-02.md section 3), with the defining section:

| Term | Section |
| --- | --- |
| effect | 2.4.2 |
| useEffect | 2.4.2 |
| dependency array | 2.4.2 |
| cleanup (cleanup function) | 2.4.2 |
| race condition in effects (stale response) | 2.4.3 |
| useEffectEvent (Effect Event) | 2.4.3 |
| ref | 2.4.4 |
| useRef | 2.4.4 |
| ref as a prop | 2.4.4 |
| ref callback | 2.4.4 |
| useLayoutEffect | 2.4.5 |
| useImperativeHandle | 2.4.5 |
| Fragment ref (FragmentInstance) | 2.4.5 |
| custom hook | 2.4.6 |

Also defined here, owned by no chapter (glossary rows required): external system
(2.4.2), reactive value (2.4.3). Strict Mode's glossary row (2.1.6) is extended by
2.4.2 with "and, since React 18, runs effects setup-cleanup-setup on mount"; edit the
existing row rather than adding one.

Allowed earlier mentions used here (one sentence each, forward reference): server state,
TanStack Query, request waterfall, deduplication (Chapter 2.6); external store and
useSyncExternalStore (Chapter 2.9); focus management (Chapter 2.11); memoization
(Chapter 2.10, no advice); XSS (Chapter 8.3); Testing Library (Chapter 10.5);
Playwright (Chapter 10.6). Not used or named at all: context, `use`, Suspense,
transitions, Activity, useOptimistic, useActionState, memo, useMemo, useCallback,
React Compiler.

Cross-references: Sections 2.1.3 (escaping), 2.1.5 (render/commit), 2.1.6 (side effect,
purity, Strict Mode), 2.2.3 (mount/unmount; attached container for focus), 2.2.5 (state
reset by key), 2.2.7 (DevTools), 2.3.2 (state, hooks, Rules of Hooks, event handler,
dom.ts import order), 2.3.3 (snapshots, updaters, `flushSync`), 2.3.5 (derived state,
lifting state up), 2.3.6 (cart reducer). Other Parts, chapter level: 1.1 (closures),
1.6 (promises, timers), 1.7 (AbortController), 1.9 (leaks), 1.11 (generics), 1.12
(runtime validation), Part 08 (never trust the client).

## 3. Lab

Matches part-02.md section 6, row 2.4 (creates web/src/hooks/useLocalStorageState.ts +
test; changes Cart.tsx). Needs from Chapter 2.3: cartReducer.ts (CartState,
initialCart, cartReducer, cartTotals, MAX_QUANTITY), Cart.tsx with `useReducer`,
CartLines.tsx with optional controlled quantity input, web/test/dom.ts and render.tsx
(`render`, `rerender`, `click`, `type`), App.tsx mounting `<Cart products locale
taxRateBps />`.

Creates in acme-orders/web/:
- src/hooks/useLocalStorageState.ts: `useLocalStorageState<T>(key: string, initial: T,
  isValue: (value: unknown) => value is T): [T, (update: T | ((prev: T) => T)) => void]`.
  Reads with a lazy initializer: `localStorage.getItem(key)`, `JSON.parse` in
  try/catch, the guard; anything missing, unparsable or failing the guard gives
  `initial` (nothing thrown). Writes `JSON.stringify(value)` in an effect with
  `[key, value]` dependencies; a `setItem` failure (quota, storage disabled) is caught
  so the UI keeps working (the test forces it by replacing `localStorage.setItem` for
  one test). Key change (tenant switch): the hook stores the key it read alongside the
  value and, when the key differs during render, re-reads for the new key (react.dev
  "storing information from previous renders" pattern; explain in prose) so one tenant's
  value is never written under another tenant's key. The 2.4.7 writer must probe this
  (including under StrictMode) before writing; if the pattern misbehaves, fall back to
  `key={tenantId}` on Cart in App.tsx (Section 2.2.5) and log the decision.
- src/hooks/useLocalStorageState.test.tsx: reads a stored value; writes after an update;
  corrupt JSON and guard failure fall back to `initial`; a key change shows the other
  key's value and does not overwrite it; a throwing `setItem` does not crash. `.tsx`
  because it renders a tiny test component (the Part plan's "+ test").

Changes in acme-orders/web/ (additive; existing tests must pass unchanged unless the
changed behavior is the point, which the text then states):
- src/cart/cartReducer.ts: export `isCartState(value: unknown): value is CartState`
  (lines array; each line has string productId and name, integer quantity 1-99, unitPrice
  with safe-integer amountMinor and string currency); cartReducer.test.ts gains guard
  tests.
- src/cart/Cart.tsx: new required `tenantId: string` prop; state from
  `useLocalStorageState(\`acme-orders:cart:${tenantId}:v1\`, initialCart, isCartState)`;
  `dispatch` becomes a local function calling `setCart((cart) => cartReducer(cart,
  action))`; the add handler wraps the update in `flushSync` and then focuses that
  product's quantity input from a `Map` filled by ref callbacks.
- src/cart/CartLines.tsx: optional `quantityRef?: (productId: string) =>
  RefCallback<HTMLInputElement>` (or an equivalent typed callback chosen by the writer),
  applied to the controlled quantity input; read-only rendering unchanged.
- src/cart/Cart.test.tsx: existing tests get a `tenantId` and `localStorage.clear()` in
  `beforeEach`; new tests: cart restored after unmount and render again for the same
  tenant; a second tenant starts empty; corrupt stored JSON gives an empty cart; after
  "Add ... to cart" the line's quantity input is `document.activeElement`.
- src/App.tsx: `<Cart tenantId="acme-demo" ... />` (Chapter 2.5 replaces the literal
  with tenant context).

`npm test`, `npm run typecheck` and `npm run build:web` must pass in acme-orders/.
web/test/before/ stays unchanged and still fails as in Section 2.2.6.

## 4. Word budget

6,600 prose words (Part plan target 7,000; course/decisions.md 2026-11-19 sets the plan
target near 6,600 with ~400 words of headroom under 7,000, and section budgets are
ceilings). Core sections 2.4.2-2.4.6 total 3,000; interview 1,050 (10 questions,
80-100-word answers); Answer Key 700 (floor; ceiling 770). Per-section budgets in
section 1. The Part plan's 7,000 target is not used: it equals the cap and leaves the
review no headroom (within 10% of 7,000 is 6,300-7,000, so 6,600 complies).

## 5. Versions (`::: version` box in 2.4.1)

From course/versions.md: Node.js 26.13.1, TypeScript 6.0.3, React and react-dom 19.3.1,
@types/react and @types/react-dom 19.3.0, tsx 4.23.15,
@happy-dom/global-registrator 21.0.4, Vite 8.3.8 and @vitejs/plugin-react 6.3.0 (the
lab runs `npm run build:web`).

Version notes inside sections: Strict Mode double-invokes effects in development since
React 18 (2.4.2); useEffectEvent stable since React 19.2 (2.4.3); ref as a prop and ref
callback cleanup since React 19, `forwardRef` to be deprecated, `useRef` requires an
argument in @types/react 19, implicit ref-callback returns rejected by the types (2.4.4);
Fragment refs stable since React 19.3 (2.4.5).

## 6. Verification notes

Checked on 2026-11-19 (Node 26.13.1, react and react-dom 19.3.1, @types/react 19.3.0):

- Exports present in react 19.3.1: useEffect, useLayoutEffect, useInsertionEffect,
  useImperativeHandle, useRef, useEffectEvent (function), Activity, Fragment.
- @types/react 19.3.0: `useEffect(effect: EffectCallback, deps?: DependencyList)`,
  same for useLayoutEffect; `useRef<T>(initialValue: T)` overloads (no zero-argument
  overload); `useImperativeHandle<T, R extends T>(ref: Ref<T> | undefined, init: () =>
  R, deps?)`; `useEffectEvent<T extends Function>(callback: T): T`; `FragmentInstance`
  interface and `ref?: Ref<FragmentInstance>` on Fragment props.
- react.dev/reference/react/useEffectEvent (fetched 2026-11-19): no canary or
  experimental badge; caveats: top level only, call only from effects (not during
  render, not passed to other components), not a way to avoid dependencies, identity
  changes every render. react.dev/blog/2025/10/01/react-19-2 lists `<Activity>` and
  `useEffectEvent` under "New React Features" of the 19.2 release on npm. Conclusion:
  both are part of stable React since 19.2; React 19.3 lists only bug fixes for them
  (react.dev/blog/2026/09/09/react-19-3). react.dev/reference/react/Activity has no
  canary badge. Activity is owned by Chapter 2.7, not used here.
- react.dev/blog/2026/09/09/react-19-3: Fragment Refs "are now stable in React 19.3";
  methods addEventListener, removeEventListener, dispatchEvent, focus, focusLast, blur,
  observeUsing, unobserveUsing, getClientRects, getRootNode, compareDocumentPosition,
  scrollIntoView. The react.dev Fragment reference page's sandboxes still pin a 19.3
  canary build; the blog post is the authority for stability.
- react.dev/blog/2024/12/05/react-19: ref as a prop for function components;
  `forwardRef` to be deprecated and removed in future versions; ref callbacks may return
  a cleanup (React then skips calling them with `null`); implicit returns from ref
  callbacks are rejected by TypeScript.
- Probe (React 19.3.1, happy-dom 21.0.4; throwaway, not quoted): see the toolchain
  rules in section 1 (StrictMode effect order, useEffectEvent from an effect,
  FragmentInstance methods present, localStorage, StorageEvent, AbortSignal listener
  removal).

Not verified yet (writers must check before relying on them):
- Whether `FragmentInstance.focus()` moves `document.activeElement` in happy-dom
  21.0.4 (2.4.5 and the Challenge 2 exercise).
- The exact "Maximum update depth exceeded" message React 19.3.1 prints for the
  infinite-loop example, and whether it is a warning or a thrown error in this setup
  (2.4.8).
- The tsc error texts for `useRef<T>()` without an argument, an implicit ref-callback
  return, and an async effect callback (2.4.4, 2.4.8): quote only real output.
- The key-change pattern in useLocalStorageState under StrictMode (2.4.7, see
  section 3).
- Whether `flushSync` inside `act` in happy-dom lets the handler focus the new input
  (2.4.4, 2.4.7).
- The react.dev URLs in 2.4.12 (fetch on the day of writing).

## 7. Notes recorded by section writers

### Exercise solution notes

Recorded 2026-11-20 by the 2.4.9 writer. Each solution was checked with a throwaway run
(React 19.3.1, happy-dom 21.0.4, Node 26; all passed `npm run typecheck:examples`; files
deleted); 2.4.13 writes the real files in examples/2.4/solutions/, importing nothing from
acme-orders/.

- Guided 1, ex-shortcut-cleanup.tsx: Broken and Fixed search boxes; effect with `[]`
  adds a document "keydown" listener ("/" calls `preventDefault` and focuses the input
  ref), demo-only listener counter; under `<StrictMode>` probe printed Broken mounted 2,
  unmounted 2; Fixed (cleanup removes the listener) mounted 1, unmounted 0; dispatching
  a "/" KeyboardEvent on document focused the input in both.
- Guided 2, ex-focus-quantity.tsx: `QuantityInput({ ref, ...props }:
  ComponentProps<"input">)`; parent `useRef<HTMLInputElement>(null)`, button calls
  `inputRef.current?.focus()` in onClick; container appended to document.body; probe
  printed focused false before the click, true after.
- Independent 1, ex-customer-lookup.tsx: fake `fetchCustomer(id, signal)` with delays
  C-1 60 ms, C-2 10 ms (rejects with an AbortError DOMException on abort); render C-1,
  then C-2, `await act(() => sleep(80))`; probe: Broken "C-2: name of C-1", Fixed
  (AbortController in the effect, cleanup aborts, AbortError ignored in catch) "C-2: name
  of C-2". Do not set "loading" state inside the effect.
- Independent 2, ex-document-title.ts + .test.tsx: effect on `[title]` saves
  `document.title` as previous, sets title, cleanup restores previous; test under
  `<StrictMode>`: "Acme Orders" -> "Order A-1" -> "Order B-2" -> unmount -> "Acme
  Orders"; 1 test passed.
- Challenge 1, ex-storage-sync.ts + .test.tsx: lab hook copied verbatim, plus an effect on
  `[state.key]` adding a window "storage" listener (ignore other storageArea; key null
  or equal re-reads via `read` and `setState({ key, value })`; cleanup removes it).
  Test helper `otherTab(key, value)` sets localStorage then dispatches `new
  StorageEvent("storage", { key, oldValue, newValue, storageArea: localStorage })`;
  under StrictMode: 0 -> 5 on key a; event for b ignored; corrupt "{bad" gives initial 0;
  key change to b shows 9; event for a then ignored; test passed. Spy probe: storage
  listeners 1 mounted, 1 after key change, 0 after unmount. `initial` and `isValue` are
  assumed stable (module-level guard); say so in a comment.
- Challenge 2, ex-focus-group.tsx: `useRef<FragmentInstance>(null)` on `<Fragment ref>`;
  effect `[]` calls `ref.current?.focus()` (mount only); effect `[onActivate]` adds a
  "click" listener calling `onActivate(event.currentTarget as HTMLElement)`, cleanup
  removes it (a ref callback re-created each render would refocus every render). Children
  two buttons then a `<p>` (focusable first, happy-dom rule); probe: container children
  BUTTON,BUTTON,P (no wrapper), focused "paid", click on "shipped" reported it; after a
  re-render with a new onActivate focus stayed "paid" and a `<p>` click reached the new
  handler only; no calls after unmount.

### Interview follow-up notes

Recorded 2026-11-20 by the 2.4.10 writer. Every example cited in 2.4.10 was re-run with
Node 26.13.1 on 2026-11-20 and its output matched the book. 2.4.13 writes each answer in
2-3 sentences; no new example files are needed (the cited ones suffice).

1. "Checkout viewed" log: an effect, because being on screen causes it, not a click.
   Strict Mode sends it twice in development only (effect-strict-mode.tsx logs connect,
   disconnect, connect); production sends it once, so filter development traffic rather
   than adding a "has run" ref.
2. Function prop: a function created in the parent's render is a new object every
   render, so `Object.is` never matches and the effect re-runs after every parent render,
   as the object in effect-object-dep.tsx did. Depend on primitives, or call it through
   an Effect Event when it only reacts to an update (effect-event.tsx); memoizing the
   function is Chapter 2.10 (forward reference only).
3. Never twice (placing an order): the click causes it, so it belongs in the event
   handler, which Strict Mode does not double; an effect is the wrong place. The server
   should still reject a duplicate submission (no chapter number given).
4. Strict Mode mounts setup, cleanup, setup, so the first run's request is the "older
   run": its cleanup sets the flag or aborts it, and only the second response applies
   (Section 2.4.3: "the same race in miniature"). A missing cleanup shows up in
   development as a duplicate apply.
5. Swallowing every error: a network failure or a bug in the `then` callback disappears
   silently and the panel stays on "loading" with nothing logged. Ignore only
   `error.name === "AbortError"` (race-condition.tsx `AbortPanel`) and rethrow or record
   the rest.
6. Passing an Effect Event to a child: react.dev's caveats say call it only from effects,
   and its identity changes every render; a child could call it during render or in a
   handler, outside that contract, and a current eslint-plugin-react-hooks reports it
   (Section 2.4.3 version note). Pass an ordinary callback prop instead.
7. Render may write a ref only to initialize it once (Section 2.4.4: "except to
   initialize it once"), e.g. `if (ref.current === null) ref.current = create();`; every
   render then sees the same value, so render stays pure.
8. An expression-bodied arrow returns what `Map.set` returns, the Map, and @types/react
   19 allows a ref callback to return only a cleanup or nothing: tsc reports TS2322
   (examples/2.4/broken/ref-callback-return.tsx). Use a block body,
   `(node) => { nodes.set("mug", node); }`, or return a cleanup that deletes the entry.
9. happy-dom has no layout engine, so heights read 0 (layout-effect-order.tsx prints
   "height 0") and it never paints. Layout measurement and flicker need a real browser
   (Playwright, Chapter 10.6).
10. Listen for the window "storage" event, which other tabs fire when they write; ignore
    other keys and storage areas, re-read through the same guard, and remove the
    listener in the cleanup. This is Challenge 1 of Section 2.4.9 (ex-storage-sync; see
    "Exercise solution notes" above).

### Quiz answer notes

Recorded 2026-11-20 by the 2.4.11 writer, for the quiz answers in 2.4.13. Code questions
were run from the repository root with Node 26.13.1, React 19.3.1 and happy-dom 21.0.4;
the output below is real (2.4.13 re-runs them and pastes it with the command line).

1. Code: examples/2.4/quiz/q1-rerun-order.tsx. Real output:
   ```text
   $ node --import tsx examples/2.4/quiz/q1-rerun-order.tsx
   render A-1, setup A-1, render B-2, cleanup A-1, setup B-2, render B-2, cleanup B-2
   ```
   Explanation: setup runs after the commit; on a change React renders, then cleans up
   with the old value (A-1, its closure) before the new setup; the third render has the
   same `orderId` (`Object.is`), so no re-run; unmount runs the last cleanup (2.4.2).
2. (a) Rendering: the total is derived from the lines (2.3.5; an effect copying it costs
   an extra render, 2.4.2). (b) The event handler: the click causes it. (c) An effect: it
   syncs an external system because the order is on screen ("would this run if the user
   did nothing?", 2.4.2).
3. Order B's heading with A's data (a stale response, the 2.4.1 incident). Fixes: an
   `ignore` flag set in the cleanup, or an AbortController aborted in the cleanup with the
   AbortError ignored (2.4.3, race-condition.tsx).
4. Code: examples/2.4/quiz/q4-strict-update.tsx. Real output:
   ```text
   $ node --import tsx examples/2.4/quiz/q4-strict-update.tsx
   mount:  subscribe mug, unsubscribe mug, subscribe mug
   change: unsubscribe mug, subscribe tee
   ```
   Explanation: in development Strict Mode runs setup, cleanup, setup once on mount to
   prove the cleanup undoes the setup; a dependency change is an ordinary re-run, not
   doubled (2.4.2).
5. `options` is a new object every render, so `Object.is` never matches and the effect
   re-runs after every render; depend on the primitive `orderId` and create the object
   inside the effect (2.4.3, effect-object-dep.tsx).
6. Listing `locale` reconnects the subscription whenever the locale changes; omitting it
   reads a stale locale. Read it in an Effect Event (`useEffectEvent`), which sees the
   latest values and is not listed (2.4.3, effect-event.tsx).
7. Code: examples/2.4/quiz/q7-ref-screen.tsx. Real output:
   ```text
   $ node --import tsx examples/2.4/quiz/q7-ref-screen.tsx
   after 3 scans:  Scans: 0
   after refresh: Scans: 3
   ```
   Explanation: changing `ref.current` does not trigger a render, so the screen keeps 0;
   the unrelated state update re-renders and reads the ref (3). Reading a ref during
   render is the mistake; what the screen shows belongs in state (2.4.4).
8. It treats it as a cleanup and calls it when the node is detached, instead of
   calling the callback with `null` (2.4.4, version note: since React 19).
9. No: each call gets its own state and effects; they share the logic only. Both update
   from one `online`/`offline` event because each subscribes separately (2.4.6,
   custom-hook-separate-state.tsx, use-online-status.tsx).
