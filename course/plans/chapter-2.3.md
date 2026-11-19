# Chapter 2.3 Plan — State: useState, useReducer & State Design

Status: approved (automatic, 2026-11-19)

Written 2026-11-19. Binding for sections 2.3.1-2.3.12. Follows course/plans/part-02.md
(term ownership section 3, allowed-before-taught section 4, toolchain section 5, lab arc
section 6 row 2.3, budget section 7) and course/decisions.md (default anatomy mapping;
fully automatic mode and its budget rules, 2026-11-18; "Examples must not import
acme-orders code" and "Planning rules from the Chapter 2.2 review", 2026-11-19;
solutions in examples/2.3/solutions/; compiler errors from examples/2.3/broken/).
Lab additions beyond the Part plan's file list are listed in section 3 and logged in
course/decisions.md; they are additive and do not change the lab arc.

## 1. Sections

Files live in book/02-react/. Examples live in examples/2.3/, are .tsx (or .ts when they
contain no JSX), and run from the repository root with
`node --import tsx examples/2.3/<file>.tsx` (tsx was introduced in Section 2.1.2; do not
re-introduce it). Tests run with `node --import tsx --test <file>`. Files under examples/
never import from acme-orders/.

This chapter is the first with user events. Updates now come from event handlers
(clicks and typing) dispatched through the happy-dom DOM inside `act`, not only from
`root.render` with new props.

### Toolchain finding (probed 2026-11-19, binding)

react-dom checks for a DOM once, when the module is first evaluated. Static imports are
evaluated before the importing file's body, so a file that calls
`GlobalRegistrator.register()` in its body after `import ... from "react-dom/client"`
gives react-dom no DOM at load time. Probe (React 19.3.1, happy-dom 21.0.4): clicks
still reach `onClick`, but `input` events never reach `onChange` (the state stayed `""`).
Registering happy-dom in a separate module imported first fixed it (`onChange` ran,
state became `"ABC"`). Rules for this chapter:

- examples/2.3/dom.ts registers happy-dom and sets `IS_REACT_ACT_ENVIRONMENT`; every
  client-rendering example starts with `import "./dom.ts";` (solutions and quiz files:
  `import "../dom.ts";`) before any React import. 2.3.2 explains this once, in two or
  three sentences, as a test-environment detail (not a React rule).
- Typing is simulated by calling the native value setter and dispatching a bubbling
  `input` event: `Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,
  "value")!.set!.call(input, text)` then `input.dispatchEvent(new Event("input",
  { bubbles: true }))`. Plain `input.value = text` did NOT trigger `onChange` in the
  probe (React tracks the last value it saw). Put this in a helper `type(input, text)` in
  examples/2.3/dom.ts and explain it once.
- Clicks: `button.click()` inside `act`.
- The lab's web/test/render.tsx has the same import-order problem; section 3 fixes it.

Mapping: the default from course/decisions.md (2026-11-17): 2.3.1 combines items 1 and
2; four core sections; then one section each for anatomy items 4-10. Placement choices
within the default mapping (not deviations): "event handler" is defined in 2.3.2 (no
chapter owns it; 2.1 and 2.2 avoided events); "immutable update" and useReducer share
2.3.4 because the reducer is where immutable updates live; derived state, lifting state
up and controlled inputs share 2.3.5 as "state design".

| No. | Title | File | Anatomy item | Words |
| --- | --- | --- | --- | --- |
| 2.3.1 | Why this matters, objectives and prerequisites | 2.3.01-why-this-matters.md | 1, 2 | 400 |
| 2.3.2 | State and useState: a component's memory | 2.3.02-state-and-usestate.md | 3 (core) | 750 |
| 2.3.3 | State as a snapshot: updater functions and batching | 2.3.03-snapshots-updaters-batching.md | 3 (core) | 700 |
| 2.3.4 | Immutable updates and useReducer | 2.3.04-immutable-updates-usereducer.md | 3 (core) | 800 |
| 2.3.5 | State design: derived state, lifting state up and controlled inputs | 2.3.05-state-design.md | 3 (core) | 750 |
| 2.3.6 | Guided lab: the cart reducer and totals | 2.3.06-lab-cart-reducer.md | 4 | 600 |
| 2.3.7 | Common mistakes and debugging clinic | 2.3.07-debugging-clinic.md | 5 | 350 |
| 2.3.8 | Exercises | 2.3.08-exercises.md | 6 | 200 |
| 2.3.9 | Interview questions | 2.3.09-interview.md | 7 | 1,000 |
| 2.3.10 | Self-check quiz | 2.3.10-quiz.md | 8 | 150 |
| 2.3.11 | Summary, cheat sheet and further reading | 2.3.11-summary.md | 9 | 200 |
| 2.3.12 | Answer Key | 2.3.12-answer-key.md | 10 | 700 |
| | Total | | | 6,600 |

Rules learned from the Chapter 2.1 and 2.2 reviews, binding here:

- Every core section (2.3.2-2.3.5) gives steps 7, 8 and 9 of the style guide their own
  `###` subsections. Step 7 has broken code with real output, symptom, diagnosis and
  fix. A step (or a part of step 9: performance, security, testing) that does not apply
  is stated in one sentence, never skipped silently.
- Every quoted compiler error comes from a file in examples/2.3/broken/ (with its own
  tsconfig.json copied from examples/2.2/broken/), captured as
  `npx tsc -p examples/2.3/broken | grep <file-stem> | fold -s -w 90`.
- Every quoted runtime warning or error is real console output of a saved example
  (wrap with `2>&1 | fold -s -w 90` in the command). No claim rests on a deleted probe:
  if a claim needs a run (for example "no warning in production"), the file is saved
  and its output shown. `act` is not exported by the production build; a production
  run must avoid `act` (see examples/2.2/clinic-missing-key-modes.tsx).
- Render counters inside a component are impure; mark them "demo only" in a comment,
  as Section 2.1.5 did. Examples render without `<StrictMode>` unless the point is
  Strict Mode, and say so, so render counts are not doubled.
- Opinions are stated as opinions with a reason ("I recommend ... because ...").
- No hand-typed output: blocks of code and output are inserted from the files and real
  runs.
- Each section stays within 10% of its budget; the chapter must stay at or under 7,000
  prose words (target 6,600 leaves ~400 for review fixes).

### 2.3.1 Why this matters, objectives and prerequisites

- File holds `# Chapter 2.3 — State: useState, useReducer & State Design`, the
  `::: version` box (section 5 below), then `## 2.3.1 ...`.
- Scenario: Acme Orders checkout incident. The cart page stored the order total in its
  own state next to the lines and updated it in the "add" handler, but the quantity
  field changed the lines without touching the total. Customers saw one total and were
  charged another (the server recomputed it); a second bug in the same release made a
  fast double-click on "+" add one item, not two (`setQty(qty + 1)` twice). Both are
  state-design bugs, not React bugs. Motivates: what state is, how updates are queued,
  and why a total is computed, never stored. No code in 2.3.1.
- Objectives (6-7, measurable): add state with useState and update it from event
  handlers; predict what a handler reads after calling a setter (snapshots) and use
  updater functions; explain batching; update objects and arrays immutably; move update
  logic into a reducer and test it without React; choose what to store vs derive, and
  where state lives (lifting state up); choose controlled or uncontrolled inputs; apply
  the Rules of Hooks.
- Prerequisites: Chapter 2.1 (Sections 2.1.4 props, 2.1.5 render/commit, 2.1.6 purity
  and Strict Mode), Chapter 2.2 (Sections 2.2.2 fiber, 2.2.3 mount and identity, 2.2.5
  state reset by key); Part 01 at chapter level: Chapter 1.1 (closures), Chapter 1.3
  (immutability), Chapter 1.4 (Object.is), Chapter 1.10 (discriminated unions and
  narrowing, `never`).
- Terms defined: none. Examples: none.

### 2.3.2 State and useState: a component's memory

- Motivation: a component that counts clicks with a local `let` variable: the variable
  resets on every render and changing it does not trigger one; the screen never
  changes (broken example with real output: handler runs, DOM unchanged).
- Event handler (defined here): a function passed as a prop such as `onClick` or
  `onChange`; React calls it when the user acts, outside rendering, so it may cause side
  effects (contrast with Section 2.1.6). Pass the function, do not call it (the
  "called during render" mistake belongs to 2.3.7).
- Intuition: state is a component's memory, kept by React next to the component's place
  in the tree (Section 2.2.3), not inside the function.
- Definition and internals: `const [value, setValue] = useState(initial)`. React keeps
  the value on the component's fiber (Section 2.2.2) and returns it on every render;
  the setter stores a new value and schedules a re-render of that component (trigger,
  render, commit, Section 2.1.5). The initial value is read only at mount (Section
  2.2.3); `useState(() => compute())` (lazy initializer) runs the function only then.
  TypeScript: the type is inferred from the initial value; use
  `useState<Order | null>(null)` when the initial value is narrower than later ones.
- Hook (defined here): a function whose name starts with `use` that lets a component
  use a React feature (state now; effects, refs and context in Chapters 2.4-2.5).
  Rules of Hooks (defined here): call hooks only at the top level of a component (or a
  custom hook, Chapter 2.4), never inside conditions, loops, after an early return,
  in event handlers or in plain functions. Why: React matches hook calls to stored
  state by call order on each render; a skipped call shifts every later one.
- Smallest example: counter with a button. Realistic: Acme product card quantity picker
  (minus/plus buttons, value shown), state per card (two cards keep separate state,
  real output).
- Steps 7-9: mistake: a hook after an early return (`if (!product) return null;` before
  `useState`): real React error "Rendered more hooks than during the previous render."
  and/or the dev warning "React has detected a change in the order of Hooks ..."
  (both strings exist in react-dom 19.3.1; show whichever the saved example prints);
  diagnosis via call order; fix: hooks first, early return after. Compiler mistake:
  `useState(null)` then setting an object gives a real tsc error (broken/ file).
  Trade-offs: state vs props vs a plain variable vs a ref (one sentence, Chapter 2.4);
  keep state minimal (forward to 2.3.5). Performance: each setter call re-renders the
  component and its children (one sentence; skipping renders is Chapter 2.10, no
  advice here). Security: state lives in the user's browser and can be changed by the
  user; never trust client state for prices or permissions (the server recomputes;
  chapter-level forward reference to Part 08). Testing: drive state through DOM events
  and assert the DOM, not the state value. The eslint-plugin-react-hooks linter may be
  named in one sentence with a link to react.dev/reference/rules/rules-of-hooks; no
  version, no commands (code quality is Part 10).
- Terms defined: event handler; state; useState; hook; Rules of Hooks.
- Examples: examples/2.3/dom.ts (happy-dom setup and `type` helper; see the toolchain
  finding), examples/2.3/local-variable.tsx (broken counter: clicks do not change the
  DOM), examples/2.3/counter.tsx (useState counter, three clicks), examples/2.3/
  quantity-picker.tsx (two cards, independent state), examples/2.3/
  hook-after-return.tsx (runtime error; runtime errors stay out of broken/),
  examples/2.3/broken/usestate-null.tsx with examples/2.3/broken/tsconfig.json
  (TS2345-style error; quote whatever tsc prints).
- Must avoid: useEffect, useRef, context, memoization advice.

### 2.3.3 State as a snapshot: updater functions and batching

- Motivation: the double-click incident from 2.3.1: `setQty(qty + 1); setQty(qty + 1);`
  adds one; a "save, then show the new count" handler logs the old value.
- Intuition: each render is a photograph; the handlers created during that render
  carry that photograph's values with them (closures refresher, one paragraph, Chapter
  1.1). Calling a setter orders a new photograph; it does not change the current one.
- Definition and internals: a setter queues an update on the fiber; during the next
  render React processes the queue in order. A value replaces; an updater function
  (defined here) `setQty((q) => q + 1)` receives the result of the previous queued
  update. Batching (defined here): React waits until the event handler finishes and
  processes all queued updates in one render. Since React 18 this also applies to
  updates in timeouts, promises and native handlers (automatic batching; `::: version`
  note). Bail-out: if the new value is the same as the current one by `Object.is`
  (refresher, Chapter 1.4), React may skip re-rendering the children (state the
  react.dev wording carefully; show the real output only). `flushSync` from react-dom
  is named in one sentence as a rare escape hatch (verified to exist in 19.3.1); no
  demo.
- Smallest example: three `setN(n + 1)` vs three updaters (1 vs 3, real output);
  realistic: Acme "add 2" and a handler that awaits a fake save (a resolved promise, no
  effect) and then reads stale state; render-count output shows one render per batch.
- Walkthrough: a table of the queue for the mixed case `setN(n + 5); setN((x) => x + 1);
  setN(42);` derived from real output (table as comparison of steps is allowed).
- Steps 7-9: mistake: reading state right after setting it (logs the old value; real
  output; fix: compute the next value in a variable and use it). Second: stale value
  in a delayed callback (`setTimeout` in a handler, then `setQty(qty + 1)`; real output;
  fix: updater). Trade-offs: updater only when the next value depends on the previous
  one; I recommend it in every handler that can run twice before a render, because
  double clicks are real. Performance: batching avoids intermediate renders (render
  count). Security: does not apply (one sentence). Testing: wrap events in `act` so the
  batch is processed before asserting; asserting inside the handler sees the snapshot.
- Terms defined: updater function; batching; snapshot (state as a snapshot).
- Examples: examples/2.3/snapshot.tsx, examples/2.3/updater-queue.tsx (includes the
  mixed queue), examples/2.3/batching.tsx (render counts, sync and after `await`),
  examples/2.3/stale-timeout.tsx (stale vs updater after a timer; use a short real
  timer inside `act`), examples/2.3/bail-out.tsx (same value set: render count).
- Must avoid: useEffect (the delayed callback starts from a click handler), useRef,
  transitions (Chapter 2.7), memoization advice.

### 2.3.4 Immutable updates and useReducer

- Motivation: cart state is an array of objects. Mutating it (`lines.push(line);
  setLines(lines)`) passes the same reference, `Object.is` says nothing changed, and
  the screen does not update (real output); even when another update re-renders, an
  earlier render's snapshot has been changed under it. As handlers multiply (add,
  change quantity, remove, clear), update logic scatters across the component.
- Immutable update (defined here): produce a new object or array that shares unchanged
  parts, instead of changing the old one (refresher, Chapter 1.3): spread for objects,
  `map`/`filter`/`toSorted`/`with` for arrays (non-mutating array methods, Chapter
  1.5); nested updates copy every object on the path to the change; `readonly` types
  make accidental mutation a compile error (broken/ example).
- useReducer (defined here), reducer (defined here: a pure function
  `(state, action) => nextState`), action (defined here: a plain object describing what
  happened, typed as a discriminated union on `type`), dispatch. Internals: dispatch
  queues the action like a setter queues a value; React calls the reducer during the
  next render (batching applies); returning the same state object bails out. Third
  argument `init` (lazy initial state). TypeScript: in @types/react 19.3.0 the types
  are inferred from the reducer (`useReducer<S, A extends AnyActionArg>(reducer,
  initialState)`, verified in node_modules/@types/react/index.d.ts lines 1715-1732);
  do not pass the old `useReducer<Reducer<S, A>>` generic (show the real error from a
  broken/ file if the writer includes it; otherwise one sentence with a `::: version`
  note naming the types change in @types/react 19).
- Exhaustive switch: a `default` branch assigning the action to `never` makes a missing
  case a compile error (broken/ file, real tsc output; Chapter 1.10 cross-reference).
- Smallest example: a toggle/counter reducer. Realistic: Acme order-notes list or a
  simplified cart (add, remove) reducer tested with node:test without React.
- Steps 7-9: mistake: mutation in a reducer. Under `<StrictMode>` React calls the
  reducer twice in development, so a reducer that pushes into the state adds the item
  twice (probe 2026-11-19: one click showed "x,x"); here show only the mutation bug
  without Strict Mode (no re-render, real output) and leave the Strict Mode doubling to
  2.3.7. Fix: return a new array. Trade-offs: useState for independent simple values,
  useReducer when several handlers update the same state or the next state depends on
  rules (I recommend a reducer once three or more handlers touch one value, because the
  rules then live in one testable function); Immer and Redux are named with forward
  references to Chapter 2.9, one sentence. Performance: copying is O(n) per update and
  fine for hundreds of lines; structural sharing keeps unchanged objects identical.
  Security: a reducer is a good place to enforce client-side invariants (quantity
  1-99), but the server must enforce them again. Testing: reducers are pure, so test
  them as functions (real node:test output); freeze input state with `Object.freeze`
  in tests to catch shallow mutation.
- Terms defined: immutable update; useReducer; reducer; action (reducer sense);
  dispatch (as part of useReducer, no separate glossary row needed unless used alone).
- Examples: examples/2.3/mutation-bug.tsx (push + same reference: no update; fixed
  variant), examples/2.3/nested-update.tsx (copy along the path, structural sharing
  shown with `===`), examples/2.3/notes-reducer.ts (pure reducer, no JSX),
  examples/2.3/notes-reducer.test.ts (node:test), examples/2.3/notes-list.tsx
  (useReducer in a component, clicks), examples/2.3/broken/readonly-mutation.tsx,
  examples/2.3/broken/reducer-missing-case.tsx.
- Must avoid: Immer, Redux, Zustand code; context for dispatch (Chapter 2.5).

### 2.3.5 State design: derived state, lifting state up and controlled inputs

- Motivation: the stored-total bug from 2.3.1: two pieces of state that must agree
  eventually disagree.
- Derived state (defined here): a value computed during render from props and state
  instead of stored (cart total from lines, item count, filtered list). Principles,
  taught in prose with one example each: do not store what you can compute; do not
  duplicate (store `selectedId`, not a copy of the selected object, which goes stale
  when the list changes); avoid contradictions (a `status` union instead of
  `isSending` + `isSent` booleans; Chapter 1.10 cross-reference); group values that
  change together. Resetting state when an entity changes: use a key (Section 2.2.5),
  not a copy of props in state.
- Lifting state up (defined here): when two siblings need the same state, move it to
  their closest common parent and pass the value down and callbacks (event-handler
  props such as `onQuantityChange`) up; one source of truth. Prop drilling is named
  with a forward reference to Chapter 2.5 and state colocation to Chapter 2.9 (one
  sentence each).
- Controlled vs uncontrolled input (defined here): controlled = React state drives the
  `value` prop and `onChange` writes it back on every keystroke (format, validate or
  derive instantly); uncontrolled = the DOM keeps the value (`defaultValue`), read when
  needed (the 2.2 lab's packer note was uncontrolled; name it now). Chapter 2.8 extends
  this for forms and actions (forward reference, one sentence).
- Smallest examples: derived total vs stored total (real output: stored total stale
  after a quantity change), selected-id vs selected-copy; a controlled SKU field that
  upper-cases input; lifting a search box's text into a parent shared by a list and a
  result count.
- Steps 7-9: mistake: copying a prop into state (`useState(props.price)`): the copy
  ignores later prop changes (real output; fix: use the prop, or key reset). Trade-offs:
  controlled for instant validation/formatting and derived UI, uncontrolled for simple
  fields and file inputs; lifting state vs keeping it local (lift only as far as
  needed). Performance: a controlled input re-renders its owner on every keystroke,
  usually cheap; derived values recompute each render; measure before changing anything
  (Chapter 2.10, no memoization advice here). Security: controlled inputs do not
  sanitize anything; React escapes text output (Section 2.1.3); validation belongs on
  the server too. Testing: type into the field with the `type` helper and assert the
  rendered result.
- Terms defined: derived state; lifting state up; controlled input; uncontrolled input.
- Examples: examples/2.3/stored-vs-derived.tsx, examples/2.3/selected-id.tsx,
  examples/2.3/prop-copy.tsx, examples/2.3/controlled-sku.tsx (controlled and
  uncontrolled side by side), examples/2.3/lift-state.tsx.
- Must avoid: useEffect "to keep two states in sync" (named only as an anti-pattern
  Chapter 2.4 explains, one sentence), context, useMemo, form actions.

### 2.3.6 Guided lab: the cart reducer and totals

- Steps (details in section 3): (1) add `roundHalfEven` and `taxOf` (or one named
  function) to web/src/domain/money.ts with tests; show the tie case that a "half up"
  rule would round differently (subtotal 1000 cents at 825 basis points = 82.5 cents:
  half-even gives 82, half-up 83; verify by running); (2) write
  web/src/cart/cartReducer.ts (state, action union, reducer, `cartTotals` as derived
  data, never stored); (3) write cartReducer.test.ts and run it (real output);
  (4) fix web/test/render.tsx import order and add a `type` helper (explain with the
  toolchain finding from 2.3.2, cross-reference); (5) give ProductCard an optional
  "Add to cart" button and CartLines optional quantity/remove controls (controlled
  quantity input; the packer note stays uncontrolled); (6) write Cart.tsx with
  useReducer, lifting cart state to the component that holds both the catalog and the
  cart; mount it in App.tsx; (7) Cart.test.tsx; (8) `npm test`, `npm run typecheck`
  and `npm run build:web` in acme-orders/ (real output; durations and hashes vary,
  say so).
- The rounding policy is named in code and prose: "tax is computed once on the cart
  subtotal in integer minor units and rounded half to even (`roundHalfEven`)". All
  arithmetic stays in safe integers (check `Number.isSafeInteger`, throw RangeError).
- Terms defined: none (rounding policy and basis points explained in one sentence each;
  money as integer minor units was taught in Section 2.1.7).
- Must avoid: localStorage and effects (Chapter 2.4), context (Chapter 2.5), fetching
  (Chapter 2.6).

### 2.3.7 Common mistakes and debugging clinic

- New material only (the core sections own local variables, hooks after early return,
  stale snapshots, mutation without re-render, prop copies). Each with broken code,
  real output, symptom, diagnosis, fix:
  1. Calling the setter during render: `onClick={setQty(qty + 1)}` throws "Too many
     re-renders. React limits the number of renders to prevent an infinite loop."
     (string present in react-dom 19.3.1; show real output). Fix: pass a function.
  2. Impure reducer doubled by Strict Mode: a mutating "add" reducer adds the item twice
     in development under `<StrictMode>` (probe 2026-11-19 printed "x,x" after one
     click); fix: immutable update. The production run, if shown, must avoid `act`.
  3. Controlled input without `onChange`: dev warning "You provided a `value` prop to a
     form field without an `onChange` handler. ..." (string present); field is
     read-only.
  4. Uncontrolled to controlled switch: `value={draft.note}` where `note` starts
     `undefined`: dev warning "A component is changing an uncontrolled input to be
     controlled. ..." (string present); fix: initial `""`.
  5. Debugging method: React DevTools Components panel shows a component's state and
     hooks (react.dev/learn/react-developer-tools mentions inspecting props and state;
     describe only what that page states, browser only, no output); `console.log` in a
     handler shows the snapshot, not the next state.
- Examples: examples/2.3/clinic-setter-in-render.tsx, examples/2.3/
  clinic-strict-reducer.tsx, examples/2.3/clinic-value-no-onchange.tsx,
  examples/2.3/clinic-uncontrolled-to-controlled.tsx.
- Terms defined: none.

### 2.3.8 Exercises

- Six exercises, two per tier, in prose inside `::: exercise` callouts (no code or
  output in the section); solutions in 2.3.12, files in examples/2.3/solutions/
  (self-contained; client-rendering files start with `import "../dom.ts";`):
  - Guided 1: a "+3" button adds 1; fix with updater functions and prove with three
    clicks (ex-add-three.tsx).
  - Guided 2: turn an uncontrolled coupon-code field into a controlled one that
    upper-cases and trims spaces as you type (ex-coupon-input.tsx).
  - Independent 1: an order-status reducer (pending -> paid -> shipped; cancel only
    before shipped; invalid transitions return the same state object) with node:test
    tests (ex-order-status.ts, ex-order-status.test.ts).
  - Independent 2: refactor a component that stores a selected-product copy and an
    item count into a selected id and derived values; show the stale-copy bug first
    (ex-derived-state.tsx).
  - Challenge 1: a generic `undoable<S, A>` reducer wrapper (past/present/future, undo
    and redo actions) around the notes reducer, with tests (ex-undoable.ts,
    ex-undoable.test.ts; generics: Chapter 1.11).
  - Challenge 2: split a bill total in integer minor units among N payers so the parts
    sum exactly (largest-remainder allocation, deterministic order), with tests
    (ex-split-bill.ts, ex-split-bill.test.ts).
- Exercise solution notes for 2.3.12 are recorded in this plan by the 2.3.8 writer.

### 2.3.9 Interview questions

- 10 questions in `::: interview` callouts: a bold numbered question, a senior-depth
  model answer of 80-100 words, and one follow-up question; follow-up answers (2-3
  sentences) in 2.3.12. About 1,000 prose words. Questions:
  1. What is state in React, and how does it differ from props and a local variable?
  2. Why does calling `setCount(count + 1)` three times in one handler add 1? When do
     you need the updater form?
  3. What is batching, what changed in React 18, and how would you force a synchronous
     update?
  4. Why must hooks be called in the same order on every render? What breaks if not?
  5. You push into a state array and call the setter; nothing re-renders. Why, and
     what else goes wrong with mutation?
  6. useState or useReducer: how do you choose, and what does a reducer give you for
     testing?
  7. Why must reducers be pure, and how does Strict Mode expose impure ones?
  8. What is derived state? Why is storing a cart total in state a bug, and how do you
     round money in that total?
  9. Two sibling components need the same state. Options and trade-offs (lift state;
     context, Chapter 2.5; a store, Chapter 2.9)?
  10. Controlled vs uncontrolled inputs: when do you use each, and what do the
      controlled/uncontrolled warnings mean?
- No examples (answers cite the chapter's example files by name). Follow-up notes for
  2.3.12 are recorded in this plan under "Interview follow-up notes" by the 2.3.9
  writer.

### 2.3.10 Self-check quiz

- 9 numbered short-answer questions, no answers here. 3-4 "what does this print"
  questions with code in examples/2.3/quiz/ (q*-*.tsx, starting with
  `import "../dom.ts";` when they render on the client), shown without output; real
  output and answer notes recorded in this plan under "Quiz answer notes".

### 2.3.11 Summary, cheat sheet and further reading

- Summary paragraph of 2.3.2-2.3.6. Cheat sheet: one runnable, type-checked file
  examples/2.3/cheat-sheet.tsx whose comments state the rules, with real output (same
  format as 2.1.12 and 2.2.11).
- Further reading (fetch each on the day of writing; list only pages that load):
  react.dev Learn "State: A Component's Memory", "State as a Snapshot", "Queueing a
  Series of State Updates", "Updating Objects in State" and "Updating Arrays in State"
  (may share one bullet), "Choosing the State Structure", "Sharing State Between
  Components", "Extracting State Logic into a Reducer"; react.dev Reference
  "useState", "useReducer", "Rules of Hooks" (react.dev/reference/rules/rules-of-hooks),
  and the `<input>` reference (controlled inputs). Group Learn pages and Reference pages
  in at most four bullets to stay within budget.

### 2.3.12 Answer Key

- At least 700 prose words: 9 quiz answers with explanations (quiz files re-run, output
  must match the plan notes), all six exercise solutions with real output (files in
  examples/2.3/solutions/), 10 interview follow-up answers of 2-3 sentences each.
  Insert code and output by script from the files and real runs, as in 2.2.12.

## 2. Terms

Owned by this chapter (part-02.md section 3), with the defining section:

| Term | Section |
| --- | --- |
| state | 2.3.2 |
| useState | 2.3.2 |
| hook | 2.3.2 |
| Rules of Hooks | 2.3.2 |
| updater function | 2.3.3 |
| batching | 2.3.3 |
| immutable update | 2.3.4 |
| useReducer | 2.3.4 |
| reducer | 2.3.4 |
| action (reducer sense) | 2.3.4 |
| derived state | 2.3.5 |
| lifting state up | 2.3.5 |
| controlled input; uncontrolled input | 2.3.5 |

Also defined here, not in the Part plan's table and owned by no other chapter (glossary
rows required): event handler (2.3.2), snapshot / state as a snapshot (2.3.3), lazy
initializer (2.3.2, may share the useState row). Chapter 2.8 owns "Action (React
sense)": the glossary row for action must say "reducer sense" to keep them apart.

Allowed earlier mentions used here (one sentence each, forward reference): custom hook
(Chapter 2.4), refs (Chapter 2.4), effects (Chapter 2.4, only to say "not needed" for
syncing state), prop drilling and context (Chapter 2.5), state colocation, Immer,
Redux and stores (Chapter 2.9), form actions (Chapter 2.8), React Compiler (Chapter
2.10, at most one sentence in the whole chapter, optional), memoization (Chapter 2.10,
no advice), transitions (Chapter 2.7, named only if needed). Not used at all: useEffect,
useRef, useContext/use, startTransition, useOptimistic, useActionState, memo, useMemo,
useCallback.

Cross-references: Sections 2.1.3 (escaping), 2.1.4 (props, read-only), 2.1.5 (trigger,
render, commit), 2.1.6 (purity, Strict Mode, side effect), 2.1.7 (money in integer minor
units, formatMoney), 2.2.2 (fiber), 2.2.3 (mount, identity, initial value at mount),
2.2.5 (state reset by key), 2.2.6 (uncontrolled packer note), 2.2.7 (React DevTools).
Other Parts, chapter level: 1.1 (closures), 1.3 (immutability), 1.4 (Object.is), 1.5
(non-mutating array methods), 1.10 (discriminated unions, `never`), 1.11 (generics,
challenge exercise), Part 08 (never trust the client).

## 3. Lab

Matches part-02.md section 6, row 2.3 (creates web/src/cart/cartReducer.ts + test and
web/src/cart/Cart.tsx; changes App.tsx). Needs from earlier: Chapter 2.1 (money.ts with
Money and formatMoney, ProductCard/ProductList, web/test/render.tsx, package.json
scripts) and Chapter 2.2 (CartLines.tsx with `CartLine`, render.tsx `rerender`).

Creates in acme-orders/web/:
- src/cart/cartReducer.ts: `CartState = { readonly lines: readonly CartLine[] }`,
  `initialCart`, `CartAction` discriminated union (`added` with a Product,
  `quantityChanged` with productId and quantity, `removed`, `cleared`), `cartReducer`
  (pure; adding an existing product increments its quantity; quantities are integers
  1-99, anything else returns the same state object; exhaustive `never` check), and
  `cartTotals(lines, taxRateBps)` returning `{ subtotal, tax, total }` as Money
  (derived, never stored in state). Mixed currencies: `cartTotals` throws RangeError
  (domain rule, tested); the reducer itself never throws.
- src/cart/cartReducer.test.ts: add new / add existing / quantity change / invalid
  quantity returns the same object / remove / clear / input state frozen with
  `Object.freeze` is not mutated / totals including the half-even tie case and an empty
  cart.
- src/cart/Cart.tsx: `Cart({ products, locale, taxRateBps })` owns
  `useReducer(cartReducer, initialCart)`, renders ProductList with `onAdd`, CartLines
  with `onQuantityChange` and `onRemove`, and the subtotal, tax and total (formatMoney).
- src/cart/Cart.test.tsx (added to satisfy "npm test passes"; 2.1 and 2.2 added tests the
  same way): add twice -> quantity 2; type a quantity; remove; totals text.
- test/dom.ts: registers happy-dom and sets `IS_REACT_ACT_ENVIRONMENT` (moved out of
  render.tsx so it runs before react-dom loads).

Changes in acme-orders/web/ (additive; existing tests must pass unchanged):
- src/App.tsx: renders `<Cart products={products} locale="en-US" taxRateBps={825} />`
  in place of the bare ProductList (the catalog now lives inside Cart, which is the
  closest common parent of catalog and cart: lifting state up).
- src/domain/money.ts and money.test.ts: add `roundHalfEven` (integer numerator and
  denominator, exact) and a tax helper in basis points; safe-integer checks.
- src/catalog/ProductCard.tsx and ProductList.tsx: optional `onAdd?: (product:
  Product) => void`; when present, an "Add to cart" button.
- src/cart/CartLines.tsx: optional `onQuantityChange` and `onRemove`; when present, a
  controlled `<input type="number">` for quantity and a Remove button; the packer note
  stays uncontrolled.
- test/render.tsx: `import "./dom.ts";` as its first import (fixes the onChange problem
  from the toolchain finding), plus an exported `type(input, text)` helper. Verify that
  ProductList.test.tsx, CartLines.test.tsx and web/test/before/ still behave as before.
- The Chapter 2.4 lab (useLocalStorageState, focus after add) changes Cart.tsx; keeping
  the reducer in Cart.tsx matches that row of the Part plan.

`npm test`, `npm run typecheck` and `npm run build:web` must pass in acme-orders/.

## 4. Word budget

6,600 prose words (Part plan target 6,500; course/decisions.md 2026-11-19 sets the plan
target near 6,600 with ~400 words of headroom under 7,000). Interview 1,000 (10
questions, 80-100-word answers), Answer Key 700. Core sections 2.3.2-2.3.5 total 3,000.
Per-section budgets in section 1.

## 5. Versions (`::: version` box in 2.3.1)

From course/versions.md: Node.js 26.13.1, TypeScript 6.0.3, React and react-dom 19.3.1,
@types/react and @types/react-dom 19.3.0, tsx 4.23.15,
@happy-dom/global-registrator 21.0.4, Vite 8.3.8 and @vitejs/plugin-react 6.3.0 (the
lab runs `npm run build:web`).

Version notes inside sections: automatic batching outside event handlers since React 18
(2.3.3); useReducer type inference in @types/react 19 (2.3.4).

## 6. Verification notes

Checked locally on 2026-11-19 (Node 26.13.1, react and react-dom 19.3.1 at the
repository root, @types/react 19.3.0):

- `useState`, `useReducer`, `act` (react) and `flushSync` (react-dom) exist.
- @types/react 19.3.0: `useState<S>(initialState: S | (() => S))`;
  `useReducer<S, A extends AnyActionArg>(reducer: (prevState: S, ...args: A) => S,
  initialState: S): [S, ActionDispatch<A>]` and the three-argument `init` overload.
- Strings present in react-dom-client.development.js 19.3.1: "Rendered more hooks than
  during the previous render.", "React has detected a change in the order of Hooks
  called by %s.", "Too many re-renders. React limits the number of renders to prevent
  an infinite loop.", "You provided a `value` prop to a form field without an
  `onChange` handler. ...", "A component is changing an uncontrolled input to be
  controlled. ...". Which one a given example prints must come from its real run.
- Probes (throwaway, not quoted): one click running `setN(n + 1)` twice, then
  `setN((x) => x + 1)`, then a dispatch, produced n = 2 and one extra render (batched);
  Strict Mode doubled a mutating reducer ("x,x" after one click); controlled-input
  behavior in happy-dom depends on import order (toolchain finding above).

Not verified yet (writers must check before relying on them):
- The exact react.dev wording of the `Object.is` bail-out (React "may still need to call
  your component before skipping the children"); 2.3.3 states only what its example
  prints and cites react.dev/reference/react/useState.
- Whether `type="number"` inputs in happy-dom 21.0.4 deliver `onChange` like text inputs
  (probe before writing 2.3.6; fall back to `inputMode="numeric"` text input if not).
- Whether the hook-order mistake prints the error, the warning or both in this setup.
- The react.dev URLs in 2.3.11 (fetch on the day of writing).

## 7. Notes recorded by section writers

### Exercise solution notes

Recorded 2026-11-19 by the 2.3.8 writer. Each solution was checked with a throwaway run
(React 19.3.1, happy-dom 21.0.4, Node 26; ex-undoable.ts and ex-split-bill.ts also passed
`npm run typecheck:examples`; files deleted); 2.3.12 writes the real files in
examples/2.3/solutions/, importing nothing from acme-orders/.

- Guided, ex-add-three.tsx: Broken (three `setN(n + 1)`) and Fixed (three
  `setN((x) => x + 1)`) buttons, no StrictMode, three clicks each: probe printed
  "broken 3" and "fixed 9".
- Guided, ex-coupon-input.tsx: `useState("")`, `onChange` sets
  `e.target.value.toUpperCase().replace(/\s/g, "")`; typing " save 10 " one character
  at a time with `type` gave input value "SAVE10" and the echoed `<p>` "SAVE10".
- Independent, ex-order-status.ts (+ .test.ts): `Status = "pending" | "paid" |
  "shipped" | "cancelled"`, actions paid/shipped/cancelled, exhaustive `never` default;
  paid only from pending, shipped only from paid, cancelled from pending or paid, else
  `return state`; tests (frozen input): pending -> paid -> shipped, cancel after shipped
  returns the same object (`assert.equal`), cancel when paid; 3 tests passed.
- Independent, ex-derived-state.tsx: lines Mug qty 1, Lamp qty 2; Broken stores
  `selected` (a line copy) and `count` (`useState(3)`); Fixed stores `selectedId` and
  derives `selected` (find) and `count` (sum of qty); click select Mug, then "bump" (every
  qty + 1): probe printed "broken 1 / 3" and "fixed 2 / 5".
- Challenge, ex-undoable.ts (+ .test.ts): `History<S> = { past, present, future }`,
  `UndoAction<A> = A | { type: "undo" } | { type: "redo" }`,
  `undoable<S, A extends { type: string }>(reducer)` returns a reducer; undo/redo with
  nothing to move return the same history; an inner action whose result is the same
  state object returns the same history (no entry); a new action clears `future`.
  Imports `notesReducer` and `createNotes` from ../notes-reducer.ts (an example file,
  not acme-orders). Test: add "Fragile" (2 notes), undo (1), redo (2), extra redo and an
  empty "added" return the same object; passed.
- Challenge, ex-split-bill.ts (+ .test.ts): `splitBill(totalCents, weights)` with
  BigInt: floor(total * w / sum) each, then the leftover cents one each by largest
  remainder `total * w % sum`, ties to the lower index; RangeError for a non-safe or
  negative total, negative/non-integer weights or a zero weight sum. Probe:
  `splitBill(1000, [1, 1, 1])` = [334, 333, 333]; `splitBill(1001, [1, 2, 3])` =
  [167, 334, 500]; tests passed.

### Interview follow-up notes

Recorded 2026-11-19 by the 2.3.9 writer, for the Answer Key (2.3.12). Each note is 2-3
sentences and relies only on Chapters 2.1-2.3, Part 01 and the named examples (all
re-run with Node 26.13.1 on 2026-11-19; outputs as quoted in Sections 2.3.2-2.3.7).

1. Key change: a new key is a new identity (Section 2.2.5), so React unmounts the card
   and mounts a fresh one; the quantity is lost and the lazy initializer runs again
   (quantity-picker.tsx counts one initializer call per mount). Use this on purpose to
   reset state; never let it happen by accident with unstable keys.
2. Mixed queue: 42. `n + 5` was computed from the snapshot (0) and queued "replace with
   5"; the updater received 5 and returned 6; `setN(42)` replaced it (updater-queue.tsx
   prints "updater received 5, returns 6" and "render: n = 42").
3. `act`: it processes the queued updates and commits them before it returns, so the
   next line asserts on the updated DOM. Without it the assertion can run before React
   has rendered the batch, and a log inside the handler shows only the snapshot.
4. Always-true condition: it runs today because the call order happens not to change,
   but the Rules of Hooks forbid it and the linter flags it. The first time the
   condition becomes false (a new prop, a refactor), every later hook shifts slots;
   move the condition inside the hook's use, not around the call.
5. Structural sharing: the city update copied only the objects on the path to the
   change (the order and `shipTo`) and reused the untouched `lines` array, so
   nested-update.ts prints "lines array shared?  true". Unchanged parts keep their
   identity, so `===` comparisons stay cheap and correct.
6. Return the same state object: React bails out, and the UI keeps its last valid state
   (the lab's quantity rule and notes-reducer.test.ts "blank or too long text returns
   the same state object"). Throwing would happen while React renders the reducer and
   break the screen; validate earlier if the user needs a message.
7. Yes. Production calls the reducer once, so the screen looks right, but the reducer
   still mutates the previous state: snapshots change under earlier renders and the
   bail-out hides updates (mutation-bug.tsx, notes-list.tsx). A test that freezes the
   input with `Object.freeze` fails with a TypeError in any mode.
8. Per-line rounding rounds many times and the rounding errors add up, so the sum of
   line taxes can differ from the tax on the subtotal by a cent or more. The lab's
   policy rounds once, on the subtotal, half to even, in integer minor units; whatever
   rule the tax authority requires, name it, test it, and use the same rule on the server.
9. When only one child uses it any more: keep state as close as possible to where it is
   used ("lift only as far as needed", Section 2.3.5). Fewer components re-render on
   each change and fewer props are threaded through.
10. The cart reducer returns the same state for a quantity outside 1-99, so React keeps
    the old state, and because the input is controlled it restores the state's value
    ("3") after the keystroke (Cart.test.tsx in the lab, Section 2.3.6). The user sees
    the edit undone; show a message if that is confusing.

### Quiz answer notes

Added 2026-11-19 by Section 2.3.10, for the quiz answers in 2.3.12. Code questions were
run from the repository root with Node 26.13.1, React 19.3.1 and happy-dom 21.0.4; the
output below is real (paste it into 2.3.12 with the command line).

1. Code: examples/2.3/quiz/q1-queue.tsx. Real output:
   ```text
   $ node --import tsx examples/2.3/quiz/q1-queue.tsx
   handler: n = 1
   screen: 12
   ```
   Explanation: the handler reads its snapshot (1); the queue runs 1 + 1 = 2, then
   "replace with 6" (`n + 5` used the snapshot), then 6 * 2 = 12 (2.3.3).
2. A `let` restarts at 0 on every render (the function runs again), and changing it
   does not ask React to re-render; state fixes both (2.3.2, local-variable.tsx).
3. The first render returns before `useState`; the next one calls one more hook, so
   React errors "Rendered more hooks than during the previous render." (with the hook
   order warning): hooks are matched to state by call order. Fix: hooks first, early
   return after (2.3.2, hook-after-return.tsx).
4. Code: examples/2.3/quiz/q4-push.tsx. Real output:
   ```text
   $ node --import tsx examples/2.3/quiz/q4-push.tsx
   after tag:  gift
   after bump: gift,fragile
   ```
   Explanation: `push` mutates and `setTags(tags)` passes the same array, so `Object.is`
   bails out; the unrelated bump re-renders and reveals the mutated array (2.3.4).
5. Two: the two updates before the `await` are batched into one render, the one after
   it into another; automatic batching (React 18+) applies after `await` too, but the
   handler cannot batch across the pause (2.3.3, batching.tsx).
6. React may call a reducer more than once and expects the same result from the same
   inputs; under Strict Mode (development) it calls the reducer twice, so a pushing
   reducer adds the item twice ("Mug,Mug", 2.3.7, clinic-strict-reducer.tsx). Fix:
   return a new array (2.3.4).
7. Code: examples/2.3/quiz/q7-initializer.tsx. Real output:
   ```text
   $ node --import tsx examples/2.3/quiz/q7-initializer.tsx
   Eager initializer calls: 4
   Lazy initializer calls: 1
   ```
   Explanation: `useState(loadDraft())` calls the function on every render (mount plus
   three clicks) and ignores the result after mount; `useState(loadDraft)` passes the
   function, which React calls only at mount (2.3.2, lazy initializer).
8. Two sources of truth disagree: a handler that changes `lines` but forgets `total`
   leaves a stale total (stored-vs-derived.tsx). Fix: derive the total from `lines`
   during render, never store it (2.3.5; the lab's `cartTotals`, 2.3.6).
9. A read-only field: typing does not change it because React restores `value` from
   state; development prints "You provided a `value` prop to a form field without an
   `onChange` handler. ..." Fix: add `onChange` that sets the state, or use
   `defaultValue` for an uncontrolled field (2.3.7, clinic-value-no-onchange.tsx).
