# Chapter 2.5 Plan — Context, Composition & Component Patterns

Status: approved (automatic, 2026-11-23)

Written 2026-11-23. Binding for sections 2.5.1-2.5.13. Follows course/plans/part-02.md
(term ownership section 3, allowed-before-taught section 4, toolchain section 5, lab arc
section 6 row 2.5, budget section 7) and course/decisions.md (default anatomy mapping;
fully automatic mode, 2026-11-18; "Examples must not import acme-orders code" and
"Planning rules from the Chapter 2.2 review", 2026-11-19; "Section budgets are ceilings
from Chapter 2.4", 2026-11-19; solutions in examples/2.5/solutions/; compiler errors
from examples/2.5/broken/; happy-dom registered before react-dom is loaded, Chapter 2.3
plan). Lab additions beyond the Part plan's file list are listed in section 3 and logged
in course/decisions.md; they are additive and do not change the lab arc.

## 1. Sections

Files live in book/02-react/. Examples live in examples/2.5/, are .tsx (or .ts when they
contain no JSX), and run from the repository root with
`node --import tsx examples/2.5/<file>.tsx`. Tests run with
`node --import tsx --test <file>`. Files under examples/ never import from acme-orders/
and never import from another chapter's folder.

### Toolchain rules (binding; from Chapters 2.3-2.4)

- examples/2.5/dom.ts is this chapter's setup module: a copy of examples/2.4/dom.ts
  (registers happy-dom, sets `IS_REACT_ACT_ENVIRONMENT`, exports `type`, `sleep` and
  `cleanup`; header comment says Chapter 2.5). Every client-rendering example imports it
  first (`import "./dom.ts";`; solutions and quiz files `import "../dom.ts";`), before
  any React import, because react-dom checks for a DOM once, when it is loaded (Section
  2.3.2). Say so once in 2.5.3 with the cross-reference; do not re-explain.
- Examples that only need HTML may use `renderToString` from react-dom/server (Section
  2.1.5) and need no dom.ts; anything with state, clicks or render counts uses
  `createRoot` + `act` with dom.ts.
- Render counters are "demo only" (comment), as in Section 2.1.5. Examples render
  without `<StrictMode>` unless the point is Strict Mode, so render counts are not
  doubled; say so where counts are printed.
- Every quoted compiler error comes from a file in examples/2.5/broken/ (its own
  tsconfig.json copied from examples/2.4/broken/, comment updated), captured as
  `npx tsc -p examples/2.5/broken | grep <file-stem> | fold -s -w 90`.
- Every quoted runtime error or warning is real console output of a saved example
  (`2>&1 | fold -s -w 90`; trim trailing spaces left by fold). No claim rests on a
  deleted probe. No hand-typed output: code and output blocks are inserted from the files
  and real runs.
- Opinions are stated as opinions with a reason ("I recommend ... because ...").

Mapping: the default from course/decisions.md (2026-11-17): 2.5.1 combines items 1 and
2; five core sections; then one section each for anatomy items 4-10 (13 sections).
Placement choices within the default mapping (not deviations): prop drilling and
composition share 2.5.2, because composition is the first fix to try for drilling and
must be taught before context so readers do not reach for context first; context,
createContext, the `<Context>` provider and use(context) share 2.5.3 (one mechanism);
2.5.4 teaches context in practice (provider component plus custom hook, splitting,
re-render cost) and owns no new Part-plan term; compound components get 2.5.5 because
the lab's OrderTable is one; render props and HOCs share a brief 2.5.6 because both are
older patterns that hooks mostly replaced, taught so readers can read and judge them.

| No. | Title | File | Anatomy item | Words (ceiling) |
| --- | --- | --- | --- | --- |
| 2.5.1 | Why this matters, objectives and prerequisites | 2.5.01-why-this-matters.md | 1, 2 | 350 |
| 2.5.2 | Prop drilling and composition | 2.5.02-prop-drilling-composition.md | 3 (core) | 650 |
| 2.5.3 | Context: createContext, the provider and use | 2.5.03-context.md | 3 (core) | 700 |
| 2.5.4 | Context in practice: provider hooks, splitting and re-renders | 2.5.04-context-in-practice.md | 3 (core) | 600 |
| 2.5.5 | Compound components | 2.5.05-compound-components.md | 3 (core) | 600 |
| 2.5.6 | Render props and higher-order components | 2.5.06-render-props-hocs.md | 3 (core) | 450 |
| 2.5.7 | Guided lab: tenant context and a compound OrderTable | 2.5.07-lab-tenant-context-order-table.md | 4 | 600 |
| 2.5.8 | Common mistakes and debugging clinic | 2.5.08-debugging-clinic.md | 5 | 350 |
| 2.5.9 | Exercises | 2.5.09-exercises.md | 6 | 200 |
| 2.5.10 | Interview questions | 2.5.10-interview.md | 7 | 1,050 |
| 2.5.11 | Self-check quiz | 2.5.11-quiz.md | 8 | 150 |
| 2.5.12 | Summary, cheat sheet and further reading | 2.5.12-summary.md | 9 | 200 |
| 2.5.13 | Answer Key | 2.5.13-answer-key.md | 10 | 700 |
| | Total | | | 6,600 |

Budgets are ceilings (course/decisions.md 2026-11-19): aim for 90-100% of each; do not
use a +10% allowance. The Answer Key is a floor of 700 and a ceiling of 770.

Rules learned from the Chapter 2.1-2.4 reviews, binding here:

- Every core section (2.5.2-2.5.6) gives steps 7, 8 and 9 of the style guide their own
  `###` subsections. Step 7 has broken code with real output, symptom, diagnosis and
  fix. A step (or a part of step 9: performance, security, testing) that does not apply
  is stated in one sentence, never skipped silently. 2.5.6 is brief: its two patterns
  share one "Mistakes", one "Trade-offs" and one "Performance, security and testing"
  subsection.
- Gloss a word at first use if no earlier section defined it (2.4 review finding 2).
- At most 25% of a section's lines are bullets (2.3 review finding 2).
- Memoization: the only allowed mention is that a context value object can be memoized,
  with a forward reference to Chapter 2.10, and no advice on when or how (part-02.md
  section 4). memo, useMemo and useCallback appear in no code.

### 2.5.1 Why this matters, objectives and prerequisites

- File holds `# Chapter 2.5 — Context, Composition & Component Patterns`, the
  `::: version` box (section 5 below), then `## 2.5.1 ...`.
- Scenario: Acme Orders adds a second tenant whose prices are in yen. The tenant id,
  currency and locale were threaded as props through six layers (App, page, cart,
  lines, row, price); one intermediate component forgot to pass `locale` on, a default
  of "en-US" filled the gap, and a Japanese customer's invoice preview showed amounts
  in the wrong format while the rest of the page was right. A second team then wrapped
  everything in one context holding the tenant and the cart, and every keystroke in the
  cart re-rendered the whole app. Motivates: prop drilling, composition before context,
  context for values many distant components read, and keeping context values small and
  stable. No code in 2.5.1.
- Objectives (6-7, one line each, bare section numbers as in 2.4.1): recognise prop
  drilling and remove it with composition (children and slot props); create, provide
  and read a context with `createContext`, `<Context value>` and `use`; explain default
  values and nearest-provider lookup; package a context as a provider component plus a
  custom hook that fails fast outside its provider; predict which components re-render
  when a context value changes and keep values stable; build a compound component that
  shares state through context; read and judge render props and higher-order components.
- Prerequisites: Chapter 2.1 (2.1.4 props and children), Chapter 2.2 (2.2.3 identity),
  Chapter 2.3 (2.3.2 state and hooks; 2.3.4 useReducer; 2.3.5 lifting state up and
  derived state), Chapter 2.4 (2.4.4 ref as a prop; 2.4.6 custom hooks; 2.4.7 the
  per-tenant cart); Part 01 at chapter level: 1.10 (structural typing), 1.11 (generics).
- Terms defined: none. Examples: none.

### 2.5.2 Prop drilling and composition

- Motivation: the scenario's six-layer `locale` thread, as a small runnable example:
  `App -> OrderPage -> OrderSummary -> TotalRow -> Price` where only `Price` uses
  `locale`; one layer drops it and the default kicks in (real output: wrong format).
- Prop drilling (defined here): passing a prop through components that do not use it,
  only so a deeper component can. Costs: every middle layer's props type changes when
  the leaf needs something new; a layer can drop or rename the value silently (with a
  default or an optional prop TypeScript does not complain); moving a component means
  rewiring the chain. Not every pass-through is a problem: two or three explicit layers
  are readable and the data flow is visible (opinion with reason).
- Composition (defined here): building a component from pieces its parent passes in as
  elements, `children` (Section 2.1.4) or named "slot" props of type `ReactNode` (for
  example `header`, `actions`), so the parent that owns the data renders the leaf
  itself and the middle layers only place what they receive. Intuition: a picture frame
  does not need to know what is painted.
- Internals: the elements passed as children are created by the owner's render (Section
  2.1.2), so the leaf reads the owner's props and state directly; when the middle layer
  re-renders for its own reasons, the `children` element is the same object and React
  skips re-rendering it (verify with render counts; state is in the middle layer only).
- Smallest example: a `Card` with `children` and a `title` slot. Realistic: the drilled
  OrderPage rewritten so `OrderPage` receives `<Price money locale />` as a `total`
  slot; middle layers lose the `locale` prop (real output: correct format; props types
  shrink, shown in the diff by prose).
- What-if variations (real output): (a) the middle layer re-renders from its own state
  while the composed child does not (render counts); (b) a slot left empty
  (`undefined` renders nothing).
- Steps 7-9: mistake: a "god" component with many boolean props (`showTax`,
  `showDiscount`, `compact`) instead of composition; symptom: combinations no one
  tested render contradictory UI (real output of a contradictory combination); fix:
  slots or separate components. Second mistake (short): defining a component inside
  another to avoid passing props (Section 2.2.3: identity loss), named with the
  cross-reference, no new run. Trade-offs: composition first, then context (2.5.3) for
  values many distant components read, then a store (Chapter 2.9, forward reference);
  composition makes the owner bigger. Performance: composed children skip re-renders
  when only the middle layer changes (what-if a). Security: a drilled default (such as
  "en-US" or a default tenant) can hide a missing value; prefer required props or a
  failing default (one or two sentences; 2.5.4 develops it). Testing: composed
  components can be tested with any child.
- Terms defined: prop drilling; composition (with "slot prop" glossed inline, no row).
- Examples: examples/2.5/drilling.tsx (drilled chain, the dropped prop, wrong format),
  examples/2.5/composition-slots.tsx (Card with children and a title slot; OrderPage
  with a `total` slot), examples/2.5/composition-render-count.tsx (middle-layer state,
  composed child not re-rendered), examples/2.5/boolean-props.tsx.
- Must avoid: context (2.5.3), memo (Chapter 2.10).

### 2.5.3 Context: createContext, the provider and use

- Motivation: some values are read by many components at many depths (tenant, locale,
  theme, signed-in user); composition would make the root build every leaf. Show the
  drilled `locale` replaced by one provider and one reader.
- Intuition: a context is like an environment variable for a subtree: set it once at a
  point in the tree, and everything below reads the nearest setting; a nested setting
  overrides it for its own subtree.
- Definitions and internals:
  - context (defined here): a way for a component to make a value available to every
    component below it in the tree without passing props; React looks up the nearest
    provider above the reading component in the tree (the component tree, not the call
    stack or the file).
  - createContext (defined here): `createContext<T>(defaultValue)` returns a context
    object; call it at module level (one object per context); the default value is used
    only when no provider is above the reader, never changes, and `null` is the usual
    choice when no meaningful default exists (react.dev createContext reference).
  - `<Context>` provider (defined here): `<TenantContext value={tenant}>` provides a
    value to its subtree; nested providers override; a provider's value change
    re-renders every component that reads that context below it (details in 2.5.4).
    `::: version` note: rendering `<Context>` as a provider is new in React 19;
    `<Context.Provider>` is the earlier form, still works in 19.3.1 (probe below), and
    the React 19 post says it will be deprecated in a future version; `Context.Consumer`
    is a legacy reader (named only).
  - use(context) (defined here): `use(SomeContext)` reads the nearest provider's value
    during render; unlike other hooks it may be called inside conditions and loops and
    after an early return, but only during render of a component or hook. `useContext`
    (named and shown once) does the same and must follow the Rules of Hooks (Section
    2.3.2). `use` also reads promises; that use is Chapter 2.7's (forward reference, no
    example). I recommend `use` for new code because it works after early returns; say
    that `useContext` is still fine and common.
- Toolchain sentence: client examples import dom.ts first (Section 2.3.2).
- Smallest example: a `LocaleContext` with default "en-US": reader outside any
  provider, inside, and inside a nested provider (real output). Realistic: Acme
  `TenantContext` value `{ id, currency, locale }` read by a `Price` component deep in a
  tree (real output for two tenants side by side, USD en-US and JPY ja-JP).
- What-if variations (real output): (a) provider removed: default used; (b) provider
  value changed by state: readers update (two renders); (c) `use` after an early return
  works, while `useContext` after a conditional early return breaks the Rules of Hooks
  (show the real warning or error only if the saved example produces one; otherwise say
  what react.dev states and that the linter reports it).
- Steps 7-9: mistake: the provider placed below the reader (for example in a sibling
  or in the reader's own JSX); symptom: the default value is shown; diagnosis: the
  lookup goes up the tree from the reader, and the component cannot read a provider it
  renders itself (real output); fix: move the provider up. Second (short, broken/
  file): `createContext()` without an argument is a type error in @types/react 19 (real
  tsc error, verify the text; if no error occurs, drop this mistake and log it).
  Trade-offs: context vs props (explicit data flow, easier to follow and test) vs
  composition; context is dependency injection for a subtree, not a state manager: it
  stores nothing by itself; the state behind it still lives in a component (Section
  2.3.2) or a store (Chapter 2.9). Performance: one sentence pointing to 2.5.4.
  Security: the default value is a silent fallback; for tenant data a default tenant is
  dangerous, so use `null` and fail (2.5.4). Testing: wrap the component under test in
  a provider with test values; a nested provider overrides one value.
- Terms defined: context; createContext; `<Context>` provider (context provider);
  use(context) (the `use` API reading a context).
- Examples: examples/2.5/dom.ts, examples/2.5/context-basics.tsx (default, provider,
  nested), examples/2.5/tenant-price.tsx, examples/2.5/context-update.tsx (state-driven
  value), examples/2.5/use-conditional.tsx, examples/2.5/provider-below.tsx,
  examples/2.5/legacy-provider.tsx (Context.Provider still works; can be merged into
  context-basics.tsx if line count allows), examples/2.5/broken/create-context-no-arg.tsx
  (+ broken/tsconfig.json).
- Must avoid: use(promise) code, Suspense (Chapter 2.7), memo/useMemo (Chapter 2.10),
  Server Components (one sentence allowed: "reading context with `use` is not supported
  in Server Components; Part 03").

### 2.5.4 Context in practice: provider hooks, splitting and re-renders

- Motivation: the scenario's second incident: one context holding tenant and cart
  re-renders every reader on each cart change; and a reader outside the provider got
  `null` and crashed far from the cause.
- Pattern 1, provider component plus custom hook (Section 2.4.6): `TenantProvider`
  owns the value; `useTenant()` calls `use(TenantContext)` and throws a clear Error when
  the value is `null` ("useTenant must be used inside <TenantProvider>"), narrowing the
  type from `Tenant | null` to `Tenant`; the context object itself is not exported.
  Real output: error message from a reader outside the provider.
- How re-renders work (internals): when a provider's value changes (compared with
  `Object.is`, Chapter 1.4), React re-renders every component below it that reads that
  context, even if components in between did not re-render; components that do not
  read it re-render only for their usual reasons. Real output with render counts: a
  reader and a non-reader under a provider whose value changes; and a provider whose
  parent re-renders with an object literal value (`value={{ id, locale }}`) re-renders
  all readers each time though nothing changed.
- Keeping values stable without memoization: pass a value that is already stable (a
  module-level constant, or an object kept in state and replaced only when it changes);
  put the provider in its own component that takes `children` so the provider's state
  changes do not re-render the composed children (2.5.2); split contexts by how often
  they change (tenant rarely, cart often) and split state from dispatch (a reducer's
  `dispatch` from Section 2.3.4 is stable, so a `CartDispatchContext` reader does not
  re-render on cart changes; real render counts). Memoizing the value object is
  possible and is Chapter 2.10's topic (one sentence, forward reference, no advice).
- Smallest example: render-count demo (reader vs non-reader; object literal value).
  Realistic: `TenantProvider` + `useTenant` and a split cart state/dispatch pair.
- What-if: (a) the reader moved outside the provider (thrown error, real output);
  (b) state and dispatch merged into one context (dispatch-only reader re-renders, real
  counts).
- Steps 7-9: mistake: one "AppContext" with everything (the scenario); symptom: typing
  in one field re-renders unrelated parts (render counts); diagnosis: count renders
  per reader or use the React DevTools Profiler (named, Chapter 2.10); fix: split by
  change frequency. Trade-offs: context for low-frequency, widely read values (tenant,
  locale, theme, session); a store with selectors for high-frequency shared state
  (Chapter 2.9 forward reference, `useSyncExternalStore` named only); React Compiler
  (one sentence allowed by part-02.md: Chapter 2.10 may reduce some re-renders; no
  claims). Performance: covered above; re-rendering a reader is usually cheap, measure
  before restructuring (opinion with reason). Security: a missing provider must fail
  loudly, never fall back to a default tenant (multi-tenant data leaks); tenant id in
  context is display and scoping data on the client, not an authorization decision
  (the server checks access; Part 08 chapter-level reference). Testing: a test helper
  that wraps UI in the provider; a test that the hook throws outside it.
- Terms defined: none from the Part plan. (Glossary note: no row for "provider
  component"; it is a use of `<Context>` provider and custom hook.)
- Examples: examples/2.5/context-rerenders.tsx, examples/2.5/tenant-provider.tsx
  (provider + hook, outside-provider error), examples/2.5/split-contexts.tsx (cart
  state/dispatch split vs merged, render counts).
- Must avoid: memo, useMemo, useCallback code; Zustand or useSyncExternalStore code
  (Chapter 2.9); Profiler code (Chapter 2.10).

### 2.5.5 Compound components

- Motivation: a configurable `OrderTable` with props such as `columns`, `sortable`,
  `renderRow`, `emptyText`, `showStatus` grows a prop for every request; readers of the
  JSX cannot see the structure. Short broken-design example: the "props-config" table
  with a missing combination (real output).
- Compound components (defined here): a set of components designed to be used
  together (`<Tabs>`, `<Tabs.List>`, `<Tabs.Panel>`; like HTML `<select>` and
  `<option>`) that share implicit state through a context provided by the root, so
  the user arranges the parts in JSX and the root keeps the shared state. Internals:
  root holds state (useState or useReducer), provides `{ state, actions }` through a
  private context; each part reads it with a hook that throws outside the root (2.5.4);
  parts attached as static properties (`Tabs.Panel = TabsPanel`) or exported as named
  components (both shown; typing static properties in TypeScript shown once).
- Smallest example: `Disclosure` with `Disclosure.Button` and `Disclosure.Panel`
  (open/closed state, real output before and after a click). Realistic: an Acme
  `StatusFilter` (`StatusFilter`, `StatusFilter.Option`) selecting an order status;
  the lab builds the OrderTable with the same pattern.
- Generic compound components (Chapter 1.11): a generic root such as
  `Select<T>` cannot pass `T` to its parts through static properties automatically;
  show the honest limitation and one workaround (a factory `createSelect<T>()` that
  returns typed parts, or parts typed with `unknown` and a narrowing helper); keep
  short; the writer chooses after a typecheck.
- What-if variations: (a) a part used outside its root (thrown error, real output);
  (b) two roots on one page keep separate state (real output).
- Steps 7-9: mistake: the older `React.Children.map` + `cloneElement` way of passing
  state to parts breaks when a part is wrapped in another element or Fragment (real
  output: the wrapped part gets nothing); fix: context. Name that react.dev lists
  `Children` and `cloneElement` under legacy APIs (verify on react.dev before writing;
  if not, say "uncommon" with the page name). Trade-offs: compound components for
  flexible layout of a few related parts; a props API for simple, fixed layouts (less to
  learn); headless component libraries use this pattern (named generically, no product
  names required). Performance: the root's context value changes on every state change,
  so every part re-renders; fine for small widgets (split as in 2.5.4 if measured).
  Accessibility: roles and keyboard behavior for tabs and disclosures belong to
  Chapter 2.11 (forward reference; examples use a `<button>` and `aria-expanded` only).
  Security: does not apply (one sentence). Testing: test through the public parts the
  way a user arranges them, plus the "outside root" error.
- Terms defined: compound components.
- Examples: examples/2.5/props-config-table.tsx, examples/2.5/disclosure.tsx,
  examples/2.5/status-filter.tsx, examples/2.5/compound-outside-root.tsx (or merged into
  disclosure.tsx), examples/2.5/children-clone.tsx (legacy approach breaking),
  examples/2.5/generic-select.tsx.
- Must avoid: keyboard navigation and ARIA patterns beyond `aria-expanded` (Chapter
  2.11), Children/cloneElement as a recommendation.

### 2.5.6 Render props and higher-order components

Brief by design: two older patterns that custom hooks (Section 2.4.6) mostly replaced;
taught so readers can read, maintain and choose them. Each pattern gets motivation,
intuition, definition, example and walkthrough in one or two paragraphs; steps 7-9 are
shared.

- Render props (defined here): a prop whose value is a function returning React
  elements, called by the component to let its user decide what to render with data the
  component owns (`renderItem`, or `children` as a function). Smallest: a generic
  `List<T>({ items, renderItem, getKey })` (Chapter 1.11 generics, keys from Section
  2.2.4); realistic: an Acme `OrderSearch` that owns the query state and calls
  `children(matches)`. Where render props still win: per-item rendering in a generic
  component, and the lab's `OrderTable.Rows` row renderer.
- Higher-order component, HOC (defined here): a function that takes a component and
  returns a new component that renders it with extra props or behavior
  (`withTenant(Component)` injecting `tenant`). Typing with generics and `Omit`
  shown once (`ComponentType<P>`). Why hooks replaced most HOCs: props come from an
  unseen place, names can collide, wrappers stack in DevTools, and generic typing is
  hard; still met in older code and libraries.
- Shared steps 7-9: mistake: calling the HOC inside a render (`const Wrapped =
  withTenant(Price)` in a component body) creates a new component type each render, so
  React remounts it and its state resets (Section 2.2.3; real output: an input in the
  wrapped component loses its value); fix: call HOCs at module level. Second (short):
  an HOC prop name collision silently overrides the caller's prop (real output).
  Trade-offs: custom hook first, render prop when the caller must control rendering,
  HOC mostly for existing code (opinion with reason). Performance: an inline render
  function is a new function each render; that matters only with memoization (Chapter
  2.10, forward reference, no advice). Security: does not apply (one sentence).
  Testing: test the HOC's output component and the render prop's calls with a test
  render function.
- Terms defined: render props (render prop); higher-order component (HOC).
- Examples: examples/2.5/render-prop-list.tsx, examples/2.5/order-search.tsx,
  examples/2.5/with-tenant.tsx (HOC and the hook equivalent),
  examples/2.5/hoc-in-render.tsx (remount bug), examples/2.5/hoc-collision.tsx (may be
  merged into with-tenant.tsx).

### 2.5.7 Guided lab: tenant context and a compound OrderTable

- Steps (details in section 3): (1) write web/src/tenant/TenantContext.tsx (`Tenant`
  type, private context with `null` default, `TenantProvider`, `useTenant`,
  `useFormatMoney`); (2) its test (real output); (3) replace the `tenantId` and `locale`
  props in Cart, CartLines, ProductList and ProductCard with `useTenant` /
  `useFormatMoney` (prop drilling removed; show one before/after excerpt); (4) add
  web/test/tenant.tsx (`withTenant` test wrapper) and update the existing tests to wrap
  in it; (5) App.tsx: two demo tenants as module-level constants (stable values, Section
  2.5.4), a tenant switcher in state, products per tenant, `<TenantProvider>` around
  the page; the cart re-reads its storage key on a switch (Section 2.4.7); (6) build the
  compound OrderTable with demo orders and its test; (7) mount OrderTable in App; (8)
  `npm test`, `npm run typecheck`, `npm run build:web` (real output; durations and
  hashes vary, say so).
- Security paragraph: the tenant on the client chooses display and storage scope only;
  the server decides what a user may see (Part 08 chapter-level reference); a missing
  provider throws instead of defaulting; formatting refuses an amount whose currency
  differs from the tenant's, so a stray foreign-currency value is caught, not shown with
  the wrong symbol.
- Terms defined: none.
- Must avoid: fetching orders (Chapter 2.6 replaces the demo data), memoization,
  Suspense.

### 2.5.8 Common mistakes and debugging clinic

- New material only (core sections own prop drilling defaults, provider below the
  reader, object-literal values, the all-in-one context, Children/cloneElement, HOC in
  render). Each with broken code, real output, symptom, diagnosis, fix:
  1. Two copies of a context object: the context created inside a component body (or
     in two modules) so provider and reader use different objects; symptom: default
     value everywhere; diagnosis: contexts are matched by object identity; fix: one
     module-level `createContext`.
  2. A provider that also sets state the readers derive from in an effect (copying
     context into local state): stale value after the provider changes (Section 2.3.5
     derived state; real output); fix: read the context during render.
  3. A context value that holds a mutable object changed in place (`tenant.locale =
     "ja-JP"`): readers do not re-render (Object.is unchanged; real output); fix:
     replace the object (Section 2.3.4).
  4. Debugging method: log the value each reader sees, find the nearest provider in
     React DevTools Components panel (describe only what react.dev states), check that
     provider and reader import the same module.
- Examples: examples/2.5/clinic-context-identity.tsx,
  examples/2.5/clinic-context-copy.tsx, examples/2.5/clinic-mutated-value.tsx.
- Terms defined: none.

### 2.5.9 Exercises

- Six exercises, two per tier, in prose inside `::: exercise` callouts (no code or
  output in the section); solutions in 2.5.13, files in examples/2.5/solutions/
  (self-contained; client files start with `import "../dom.ts";`):
  - Guided 1: remove a three-layer prop drill with composition (slot prop) and show by
    render counts that the middle layer's state no longer re-renders the leaf
    (ex-compose-header.tsx).
  - Guided 2: a `ThemeContext` with a `ThemeProvider` and `useTheme` that throws outside
    the provider, plus a nested override (ex-theme-context.tsx).
  - Independent 1: split a combined cart context into state and dispatch contexts and
    prove with render counts that an "Add" button bar no longer re-renders on quantity
    changes (ex-split-cart-context.tsx).
  - Independent 2: a compound `Tabs` (`Tabs`, `Tabs.List`, `Tabs.Tab`, `Tabs.Panel`)
    with a node:test test of switching and the "outside root" error (ex-tabs.tsx,
    ex-tabs.test.tsx); ARIA roles beyond `aria-selected` are left to Chapter 2.11.
  - Challenge 1: a generic `DataTable<T>` with a render prop per column and typed column
    keys (`keyof T`), with a test (ex-data-table.tsx, ex-data-table.test.tsx).
  - Challenge 2: convert a `withCurrentUser` HOC used by three components into a
    `useCurrentUser` hook with provider, keeping behavior identical (tests before and
    after) (ex-hoc-to-hook.tsx, ex-hoc-to-hook.test.tsx).
- Exercise solution notes for 2.5.13 are recorded in this plan by the 2.5.9 writer
  (each solution probed with a throwaway run).

### 2.5.10 Interview questions

- 10 questions in `::: interview` callouts: a bold numbered question, a model answer of
  80-100 words, and one follow-up question; follow-up answers (2-3 sentences) in 2.5.13.
  Ceiling 1,050 prose words. Questions:
  1. What is prop drilling, when is it a real problem, and what do you try before
     context?
  2. How does a component find a context value, and when is the default value used?
  3. `use(context)` vs `useContext`: what differs, and which would you use in React 19?
  4. When a context value changes, which components re-render? Include the
     object-literal pitfall.
  5. How do you keep a context from re-rendering the whole app (splitting, stable
     values, children composition; memoization as a forward reference)?
  6. Context vs a state management library: when is context the wrong tool?
  7. Design a tenant context for a multi-tenant app: shape, missing provider,
     security boundaries.
  8. What are compound components, and how do the parts share state?
  9. Render props vs custom hooks vs HOCs: when would you still pick each?
  10. Why must a HOC not be created during render, and what does that teach about
      component identity?
- No examples; answers cite the chapter's example files by name. Follow-up notes for
  2.5.13 are recorded in this plan under "Interview follow-up notes".

### 2.5.11 Self-check quiz

- 9 numbered short-answer questions, no answers here. 3 "what does this print"
  questions with code in examples/2.5/quiz/ (nearest provider with nesting and a
  reader outside; render counts for reader vs non-reader on a value change;
  object-literal value re-rendering readers), shown without output; real output and
  answer notes recorded in this plan under "Quiz answer notes".

### 2.5.12 Summary, cheat sheet and further reading

- Summary paragraph of 2.5.2-2.5.7. Cheat sheet: one runnable, type-checked file
  examples/2.5/cheat-sheet.tsx whose comments state the rules, with real output (same
  format as 2.4.12).
- Further reading (fetch each on the day of writing; list only pages that load; at
  most five bullets): react.dev Learn "Passing Data Deeply with Context", "Scaling Up
  with Reducer and Context", "Passing Props to a Component" (children); react.dev
  Reference createContext, use, useContext, Children and cloneElement (legacy
  alternatives pages, if they exist); react.dev blog post React 19 (2024-12-05).

### 2.5.13 Answer Key

- 700-770 prose words: 9 quiz answers with explanations (quiz files re-run, output must
  match the plan notes), all six exercise solutions with real output (files in
  examples/2.5/solutions/), 10 interview follow-up answers of 2-3 sentences each.
  Insert code and output by script from the files and real runs.

## 2. Terms

Owned by this chapter (part-02.md section 3), with the defining section:

| Term | Section |
| --- | --- |
| prop drilling | 2.5.2 |
| composition | 2.5.2 |
| context | 2.5.3 |
| createContext | 2.5.3 |
| `<Context>` provider (context provider) | 2.5.3 |
| use(context) | 2.5.3 |
| compound components | 2.5.5 |
| render props (render prop) | 2.5.6 |
| higher-order component (HOC) | 2.5.6 |

No other glossary rows are planned. "Slot prop" is glossed inline in 2.5.2;
`useContext` is named in 2.5.3 as the older hook form and added to the use(context)
row ("see also useContext") rather than given its own row, unless the 2.5.3 writer
prefers a row (log it). The hook glossary row (2.3.2) already lists "later effects, refs
and context"; no edit needed.

Allowed earlier mentions used here (one sentence each, forward reference): memoizing a
context value (Chapter 2.10, no advice); React Compiler (Chapter 2.10, one sentence);
use(promise) and Suspense (Chapter 2.7); external store, useSyncExternalStore, Zustand
(Chapter 2.9); server state and TanStack Query (Chapter 2.6, lab demo data note);
React DevTools Profiler (Chapter 2.10); accessibility of compound widgets (Chapter
2.11); Server Components (Part 03); authorization on the server (Part 08). Not used or
named at all: transitions, Activity, useOptimistic, useActionState, memo, useMemo and
useCallback as code.

Cross-references: Sections 2.1.2 (elements created by the owner), 2.1.4 (props,
children), 2.1.5 (renderToString), 2.2.3 (identity; nested definitions), 2.2.4 (keys),
2.3.2 (state, hooks, Rules of Hooks, dom.ts order), 2.3.4 (useReducer, immutable
updates, stable dispatch), 2.3.5 (lifting state up, derived state), 2.4.4 (ref as a
prop), 2.4.6 (custom hooks), 2.4.7 (per-tenant storage key and key change). Other Parts,
chapter level: 1.4 (Object.is), 1.10 (structural typing), 1.11 (generics), Part 08
(server-side authorization).

## 3. Lab

Matches part-02.md section 6, row 2.5 (creates web/src/tenant/TenantContext.tsx,
web/src/orders/OrderTable.tsx + tests; changes money.ts callers to read currency from
context). Needs from Chapter 2.4: Cart.tsx with a `tenantId` prop and
`useLocalStorageState` keyed `acme-orders:cart:<tenantId>:v1` (key change re-reads
during render), CartLines.tsx with `locale` and optional `quantityRef`, ProductList.tsx
and ProductCard.tsx with `locale`, money.ts `formatMoney(money, locale)`, App.tsx with
`<Cart tenantId="acme-demo" products locale="en-US" taxRateBps={825} />`,
web/test/render.tsx (`render` in StrictMode, `rerender`, `click`, `type`).

Creates in acme-orders/web/:
- src/tenant/TenantContext.tsx: `export type Tenant = { readonly id: string; readonly
  currency: string; readonly locale: string }`; a module-private
  `createContext<Tenant | null>(null)`; `TenantProvider({ tenant, children })` renders
  `<TenantContext value={tenant}>`; `useTenant(): Tenant` reads with `use` and throws
  `Error("useTenant must be used inside <TenantProvider>")` (exact text chosen by the
  writer, tested) when `null`; `useFormatMoney(): (money: Money) => string` returns a
  formatter that calls `formatMoney(money, tenant.locale)` and throws a RangeError when
  `money.currency !== tenant.currency` (currency comes from the tenant context; data
  must agree with it). money.ts itself is unchanged (stays a pure function with its
  tests).
- src/tenant/TenantContext.test.tsx: outside the provider throws the message; inside,
  formats USD for an en-US tenant and JPY for a ja-JP tenant; nested provider overrides;
  currency mismatch throws.
- src/orders/OrderTable.tsx: compound component. `Order` type
  (`{ id, customer, placedAt: string /* ISO date */, status: "pending" | "paid" |
  "shipped", total: Money }`); `OrderTable({ orders, children })` root holds sort state
  (`{ column: "placedAt" | "total" | "customer"; direction: "asc" | "desc" }`, default
  newest first), derives the sorted rows during render (Section 2.3.5; `toSorted`), and
  provides them through a private context; parts: `OrderTable.SortHeader({ column,
  children })` (a `<th>` with a `<button>` toggling the sort and `aria-sort`),
  `OrderTable.Rows({ children?: (order: Order) => ReactNode })` (render prop for a
  custom row, default row otherwise; totals through `useFormatMoney`),
  `OrderTable.Empty({ children })` (shown only when there are no orders). Parts outside
  the root throw a clear error. Sorting by total compares `amountMinor` (one currency
  per tenant, guaranteed by the formatter check).
- src/orders/OrderTable.test.tsx: default order newest first; clicking a SortHeader
  sorts and toggles direction (`aria-sort` checked); render-prop rows; Empty shown
  only for no orders; a part outside the root throws; totals formatted in the tenant's
  currency.
- src/orders/demoOrders.ts: static demo orders per tenant (Chapter 2.6 replaces them
  with a query; comment says so).
- test/tenant.tsx: `export const testTenant: Tenant` (USD, en-US) and
  `withTenant(ui: ReactNode, tenant = testTenant): ReactNode` wrapping in
  `TenantProvider`; render.tsx unchanged.

Changes in acme-orders/web/ (existing tests keep their assertions; only the way they
render changes, which the text states):
- src/catalog/ProductCard.tsx, ProductList.tsx, src/cart/CartLines.tsx: remove the
  `locale` prop; format with `useFormatMoney()`.
- src/cart/Cart.tsx: remove `tenantId` and `locale` props; `const tenant =
  useTenant()`; storage key `acme-orders:cart:${tenant.id}:v1`; totals formatted with
  `useFormatMoney()`.
- src/App.tsx: two module-level demo tenants (`acme-demo` USD en-US, a second tenant in
  JPY ja-JP; ids chosen by the writer) and products per tenant; `useState` for the
  selected tenant id with a `<select>` switcher; `<TenantProvider tenant={...}>` around
  `<Cart products taxRateBps />` and a "Recent orders" section with
  `<OrderTable orders={demoOrders[tenant.id]}>` composed from its parts.
- Tests: ProductList.test.tsx, CartLines.test.tsx, Cart.test.tsx wrap their UI with
  `withTenant(...)` and drop the `locale`/`tenantId` props; Cart.test.tsx's
  "other tenant starts empty" test passes a second tenant through `withTenant`.
  web/test/before/ stays unchanged and still fails as in Section 2.2.6 (checked
  2026-11-23: it imports only its own CartLinesIndexKey copy, money.ts and render.tsx,
  none of which change).

`npm test`, `npm run typecheck` and `npm run build:web` must pass in acme-orders/.

## 4. Word budget

6,600 prose words (Part plan target 6,000; course/decisions.md 2026-11-19 sets plan
targets near 6,600 with ~400 words of headroom under 7,000; 6,600 is within 10% of
6,000, so not a deviation). Core sections 2.5.2-2.5.6 total 3,000; interview 1,050 (10
questions, 80-100-word answers); Answer Key 700 (floor; ceiling 770). Per-section
budgets in section 1; they are ceilings.

## 5. Versions (`::: version` box in 2.5.1)

From course/versions.md: Node.js 26.13.1, TypeScript 6.0.3, React and react-dom 19.3.1,
@types/react and @types/react-dom 19.3.0, tsx 4.23.15,
@happy-dom/global-registrator 21.0.4, Vite 8.3.8 and @vitejs/plugin-react 6.3.0 (the
lab runs `npm run build:web`).

Version notes inside sections: `<Context>` as a provider since React 19, with
`<Context.Provider>` the earlier form to be deprecated in a future version (2.5.3);
`use` (reading context, callable conditionally) since React 19 (2.5.3).

## 6. Verification notes

Checked on 2026-11-23 (Node 26.13.1, react and react-dom 19.3.1, @types/react 19.3.0):

- Exports in react 19.3.1: `createContext`, `use`, `useContext` are functions.
- @types/react 19.3.0: `createContext<T>(defaultValue: T): Context<T>` (argument
  required); `interface Context<T> extends Provider<T>` with `Provider` and `Consumer`
  members, so `<Ctx value>` type-checks; `useContext<T>(context: Context<T>): T`;
  `use<T>(usable: Usable<T>): T`.
- Probe (React 19.3.1, happy-dom 21.0.4; throwaway, deleted, not quoted): a reader
  outside any provider got the default; `<Ctx value="dark">` provided "dark" to both
  `use(Ctx)` and `useContext(Ctx)`; a nested provider overrode it; `use` after an early
  return worked; a state change of the provider value re-rendered readers ("light");
  `Ctx.Provider === Ctx` is true in 19.3.1 and `<Ctx.Provider value>` still provides;
  `Ctx.Consumer` exists. Same output with renderToString and createRoot.
- react.dev/reference/react/createContext (fetched 2026-11-23): "Starting in React 19,
  you can render `<SomeContext>` as a provider. In older versions of React, use
  `<SomeContext.Provider>`."; default value is a static "last resort" fallback used
  only when no provider is above; `null` when there is no meaningful default; Consumer
  is the legacy way to read context.
- react.dev/reference/react/use (fetched 2026-11-23): `use(context)` returns the
  closest provider's value or the default; can be called in conditionals and loops,
  unlike useContext; must be called inside a component or hook; reading context with
  `use` is not supported in Server Components.
- react.dev/blog/2024/12/05/react-19 (fetched 2026-11-23): `<Context>` as a provider
  is new in React 19 and "In future versions we will deprecate `<Context.Provider>`"
  (no timeline); `use` is introduced in React 19 and can read context after early
  returns ("Unlike hooks, `use` can be called conditionally").

Not verified yet (writers must check before relying on them):
- The tsc error text for `createContext()` with no argument (2.5.3; expected TS2554,
  quote only real output).
- Whether `useContext` after a conditional early return produces a runtime warning or
  error in this setup, and its exact text (2.5.3 what-if c); quote only real output.
- Whether react.dev lists `Children` and `cloneElement` under "Legacy React APIs"
  (2.5.5, 2.5.12).
- The TypeScript typing of static-property compound parts and of generic compound
  roots (2.5.5): typecheck before writing.
- That composed `children` skip re-rendering when only the middle layer's state changes
  (2.5.2), and that a `useReducer` dispatch-only context reader does not re-render on
  state changes (2.5.4): confirm with render counts before writing.
- `Intl.NumberFormat` output for JPY in ja-JP under Node 26 (full ICU expected; the
  symbol may be "￥" fullwidth): quote only real output, escape non-ASCII characters in
  code (course/decisions.md 2026-11-17).
- The react.dev URLs in 2.5.12 (fetch on the day of writing).

## 7. Notes recorded by section writers

### Exercise solution notes

Recorded 2026-11-23 by the 2.5.9 writer. Each solution was checked with a throwaway run
(React 19.3.1, happy-dom 21.0.4, Node 26; all passed `npm run typecheck:examples`; files
deleted); 2.5.13 writes the real files in examples/2.5/solutions/, importing nothing from
acme-orders/.

- Guided 1, ex-compose-header.tsx: drilled version (Header with menu-toggle state passes
  `name` to Toolbar, which passes it to the leaf) vs composed (Header and Toolbar take a
  `user: ReactNode` slot; the caller builds `<ComposedName name="Ada" />`); demo-only
  leaf counters, no StrictMode, 3 menu clicks; probe printed drilled 4, composed 1.
- Guided 2, ex-theme-context.tsx: `createContext<Theme | null>(null)`, `ThemeProvider
  ({ theme, children })` renders `<ThemeContext value>`, `useTheme` reads with `use` and
  throws "useTheme must be used inside <ThemeProvider>"; renderToString probe: page
  light, nested sidebar dark; Panel outside any provider throws that message.
- Independent 1, ex-split-cart-context.tsx: useReducer cart ({ quantity }, "increment");
  combined context `{ cart, dispatch }` vs StateContext + DispatchContext (dispatch
  outer); counters for the Add bar and the quantity reader, mount plus 3 clicks; probe:
  combined bar 4, qty 4; split bar 1, qty 4; quantity 4 in both.
- Independent 2, ex-tabs.tsx + ex-tabs.test.tsx: root `Tabs({ initial, children })` with
  useState and a private context; `useTabs(part)` throws "<Tabs.Tab> must be used inside
  <Tabs>"; Tab is a button with `aria-selected` and onClick select; Panel renders a
  section only when selected; static parts List, Tab, Panel. Test (dom.ts, createRoot):
  panel "L", click second tab, panel "N" and aria-selected "true"; outside-root via
  renderToString + assert.throws; 2 tests passed.
- Challenge 1, ex-data-table.tsx + ex-data-table.test.tsx: `Column<T> = { [K in keyof
  T]: { key: K; header: string; render?: (value: T[K], row: T) => ReactNode } }[keyof
  T]` (mapped union so render gets the key's type); cells use `render` or
  `String(row[key])`; `getKey` for row keys. renderToString, no dom.ts. Pass rows as a
  typed `Order[]` variable: an inline literal widened `status` to string (TS2322 in the
  probe). Test asserts "$12.50" and PAID; `// @ts-expect-error` lines for an unknown key
  and a wrong render parameter type both held; 1 test passed.
- Challenge 2, ex-hoc-to-hook.tsx + ex-hoc-to-hook.test.tsx: one UserContext and
  `CurrentUserProvider`; `Before` = Greeting, Badge, Delete (admin-only `disabled`) each
  wrapped by `withCurrentUser` at module level; `After` = same three calling
  `useCurrentUser()` (throws outside the provider). Test loops over both with the same
  expected renderToString HTML for a clerk: `<p>Hi <!-- -->Ada</p><span>clerk</span>
  <button disabled="">Delete <!-- -->A-1</button>` (one string, no space); 2 tests passed.

### Interview follow-up notes

Recorded 2026-11-23 by the 2.5.10 writer. Every example cited in 2.5.10 was re-run with
Node 26.13.1 on 2026-11-23 and its output matched the book sections. 2.5.13 writes each
answer in 2-3 sentences; no new example files are needed (the cited ones suffice).

1. Composition's cost: the owner grows, because it now builds the leaf and must know
   what it needs; for values read at many depths that becomes the root building every
   leaf, which is when context fits. Bonus: composition-render-count.tsx printed Price
   renders 4 (drilled) vs 1 (composed) after mount and 3 clicks.
2. `null` default: a tenant or a theme with no provider has no meaningful value, and a
   realistic default (provider-below.tsx, drilling.tsx: "en-US") hides the bug. `null`
   lets the hook detect the missing provider and throw (tenant-provider.tsx: "useTenant
   must be used inside <TenantProvider>").
3. Linter: the eslint-plugin-react-hooks rules (Section 2.3.2) flag `useContext` after
   a conditional early return before it runs; at runtime React warns only when a render
   actually takes the other path (use-conditional.tsx: warning on the hidden -> shown
   render). `use` is allowed there by design.
4. `middle` stayed 1 because `<Middle />` was created by the caller and passed to the
   provider component as `children` (Section 2.5.2): the provider's state change
   re-renders the provider, not that element; React then re-renders only the readers.
5. `dispatch` from useReducer keeps the same identity across renders (Section 2.3.4),
   so a context whose value is only `dispatch` never changes and its readers never
   re-render for it (split-contexts.tsx: button 1 split vs 4 merged).
6. One context per field multiplies providers, hooks and nesting and splits values
   that change together (a tenant's id, currency and locale switch as one). Split by
   change frequency and by what readers use together, not by field.
7. A test helper wraps the UI in `TenantProvider` with a test tenant (the lab's
   web/test/tenant.tsx `withTenant(ui, tenant = testTenant)`); a second tenant is passed
   explicitly or through a nested provider, and one test asserts that `useTenant`
   throws outside the provider.
8. Static properties cannot carry the root's type parameter to the parts, so
   generic-select.tsx uses a factory, `createSelect<T>()`, that returns `Select` and
   `Option` typed for one `T` (`StatusSelect = createSelect<Status>()`; printed
   "selected: Shipped").
9. Pin behavior first with tests on the rendered output, add the provider and hook,
   convert callers one at a time (the HOC can call the hook meanwhile), and run the same
   tests before and after; Exercise Challenge 2 (ex-hoc-to-hook) does exactly that with
   one test loop over `Before` and `After`.
10. Log in a mount effect with cleanup (Section 2.4.2): a remount prints cleanup then
    setup on each parent render; or watch typed state reset as in hoc-in-render.tsx
    (after click=""). Then look for a component type created during render.

### Quiz answer notes

Recorded 2026-11-23 by the 2.5.11 writer, for the quiz answers in 2.5.13. Code questions
were run from the repository root with Node 26.13.1, React 19.3.1 and happy-dom 21.0.4;
the output below is real (2.5.13 re-runs them and pastes it with the command line).

1. Code: examples/2.5/quiz/q1-nearest-provider.tsx. Real output:
   ```text
   $ node --import tsx examples/2.5/quiz/q1-nearest-provider.tsx
   header: USD | store itself: JPY | store price: EUR | footer: JPY
   ```
   Explanation: each reader gets the nearest provider above it in the tree, or the
   default ("USD") when there is none; Store's own read sees JPY, because a component
   cannot read a provider it renders itself; the nested EUR applies only below it (2.5.3,
   context-basics.tsx, provider-below.tsx).
2. No. The `children` element was created by the parent's render, so when only the
   middle layer re-renders it is the same object and React skips it (2.5.2,
   composition-render-count.tsx: Price 4 drilled vs 1 composed).
3. Code: examples/2.5/quiz/q3-reader-counts.tsx. Real output:
   ```text
   $ node --import tsx examples/2.5/quiz/q3-reader-counts.tsx
   reader 3, plain 1, inline 3
   ```
   Explanation: each toggle changes the value, so the reader re-renders (1 + 2); Plain
   was passed as `children`, reads no context and is skipped; Inline reads no context
   but is created in the provider component's own JSX, so it re-renders with it (2.5.4,
   context-rerenders.tsx; 2.5.2).
4. `use(context)`; `useContext` is a hook and must follow the Rules of Hooks (2.3.2), so
   after a conditional early return React warns when the hook order changes (2.5.3,
   use-conditional.tsx).
5. Code: examples/2.5/quiz/q5-literal-value.tsx. Real output:
   ```text
   $ node --import tsx examples/2.5/quiz/q5-literal-value.tsx
   ObjectLiteral: reader 3
   StringLiteral: reader 1
   StateObject: reader 1
   ```
   Explanation: React compares provider values with `Object.is`; `{ locale }` written in
   render is a new object each time, so the reader re-renders on every unrelated click;
   an equal string and an object kept in state are the same value, so it does not
   (2.5.4).
6. A realistic default tenant would silently show (or scope storage to) the wrong
   tenant when a provider is missing; `null` lets `useTenant` detect it and throw a clear
   error near the cause, and narrows the type to `Tenant` (2.5.4, tenant-provider.tsx:
   "useTenant must be used inside <TenantProvider>").
7. `dispatch` from useReducer keeps its identity across renders (2.3.4), so the
   dispatch context's value never changes and its readers are not re-rendered by cart
   changes (2.5.4, split-contexts.tsx: button 1 split vs 4 merged).
8. The root holds the state and provides it through a private context; each part reads
   it with a hook that throws outside the root. `Children.map` + `cloneElement` reach
   only direct children, so a part wrapped in another element gets nothing (2.5.5,
   children-clone.tsx: wrapped button stayed aria-expanded="false").
9. Each render creates a new component type, so React unmounts the old one and mounts a
   new one, and `Price`'s state resets (2.2.3; 2.5.6, hoc-in-render.tsx: after click="").
   Fix: call the HOC once at module level.
