# Chapter 2.2 Plan — Reconciliation, Keys & Component Identity

Status: approved (automatic, 2026-11-18)

Written 2026-11-18. Binding for sections 2.2.1-2.2.12. Follows course/plans/part-02.md
(term ownership section 3, allowed-before-taught section 4, toolchain section 5, lab arc
section 6, budget section 7) and the 2026-11-18 decisions in course/decisions.md
(default anatomy mapping, solutions in examples/2.2/solutions/, compiler errors from
examples/2.2/broken/, automatic mode and its budget rules). No deviation from the Part
plan; one addition (terms mount/unmount/remount and fiber, see section 2).

## 1. Sections

Files live in book/02-react/. Examples live in examples/2.2/, are .tsx, and run from the
repository root with `node --import tsx examples/2.2/<file>.tsx` (tsx was introduced in
Section 2.1.2; do not re-introduce it). Client rendering uses react-dom/client inside a
happy-dom window (@happy-dom/global-registrator) with `act`, as in
examples/2.1/render-commit.tsx. Every update in this chapter is triggered by calling
`root.render` again with new props (Section 2.1.5), never by an event handler or a
state setter, because state updates are taught in Chapter 2.3.

Mapping: the default from course/decisions.md (2026-11-17): 2.2.1 combines items 1 and
2; four core sections; then one section each for anatomy items 4-10. Fragment is taught
inside the keys section (2.2.4), because a keyed Fragment is a list concern and the
concept is too small for its own section; this is a placement choice within the default
mapping, not a deviation.

| No. | Title | File | Anatomy item | Words |
| --- | --- | --- | --- | --- |
| 2.2.1 | Why this matters, objectives and prerequisites | 2.2.01-why-this-matters.md | 1, 2 | 400 |
| 2.2.2 | Reconciliation and the virtual DOM | 2.2.02-reconciliation-virtual-dom.md | 3 (core) | 750 |
| 2.2.3 | Component identity: type and position in the tree | 2.2.03-component-identity.md | 3 (core) | 750 |
| 2.2.4 | Keys in lists and Fragments | 2.2.04-keys-and-fragments.md | 3 (core) | 850 |
| 2.2.5 | Resetting state on purpose with a key | 2.2.05-resetting-state-with-key.md | 3 (core) | 600 |
| 2.2.6 | Guided lab: cart lines with stable keys | 2.2.06-lab-cart-lines.md | 4 | 600 |
| 2.2.7 | Common mistakes and debugging clinic | 2.2.07-debugging-clinic.md | 5 | 400 |
| 2.2.8 | Exercises | 2.2.08-exercises.md | 6 | 200 |
| 2.2.9 | Interview questions | 2.2.09-interview.md | 7 | 950 |
| 2.2.10 | Self-check quiz | 2.2.10-quiz.md | 8 | 150 |
| 2.2.11 | Summary, cheat sheet and further reading | 2.2.11-summary.md | 9 | 200 |
| 2.2.12 | Answer Key | 2.2.12-answer-key.md | 10 | 700 |
| | Total | | | 6,550 |

Rules learned from the Chapter 2.1 review (reviews/chapter-2.1.md), binding here:

- Every core section (2.2.2-2.2.5) gives steps 7, 8 and 9 of the style guide their own
  `###` subsections. Step 7 has broken code with real output, symptom, diagnosis and
  fix. A step (or a part of step 9: performance, security, testing) that does not apply
  is stated in one sentence, never skipped silently.
- Every quoted compiler error comes from a file in examples/2.2/broken/, captured as
  `npx tsc -p examples/2.2/broken | grep <file-stem> | fold -s -w 90`.
- Every quoted runtime warning (React's key warnings) is real console output of a saved
  example. Long warning lines are wrapped with `| fold -s -w 90` in the command, as in
  Chapter 2.1.
- Opinions are stated as opinions with a reason ("I recommend ... because ...").
- Interview: 11 questions, model answers 70-100 words, every follow-up answered in
  2-3 sentences in the Answer Key.

### 2.2.1 Why this matters, objectives and prerequisites

- File holds `# Chapter 2.2 — Reconciliation, Keys & Component Identity`, the
  `::: version` box (section 5 below), then `## 2.2.1 ...`.
- Scenario: Acme Orders support incident. A packer note typed for one cart line ("gift
  wrap the mug") appears under a different product after the customer removes a line
  above it; the order ships wrong. The data was correct; React reused the wrong DOM
  node because the list was keyed by array index. Motivates "React must know which
  thing is which between renders".
- Objectives (6-7, measurable): explain what reconciliation compares; predict whether a
  component keeps or loses its DOM and state; choose keys; use a key to reset state;
  use Fragments and keyed Fragments; diagnose identity bugs from symptoms and warnings.
- Prerequisites: Chapter 2.1 (Sections 2.1.2 elements, 2.1.3 `key` in the `jsx` call,
  2.1.5 render/commit and node identity, 2.1.6 purity); Chapter 1.5 (arrays, Map),
  chapter level.
- Terms defined: none. Examples: none.

### 2.2.2 Reconciliation and the virtual DOM

- Motivation: after each render React holds a new element tree (Section 2.1.5) but must
  change only what differs in the DOM; rebuilding everything loses input text, focus,
  scroll and is slow.
- Concepts: reconciliation compares the new element tree with the one from the last
  commit, node by node; the two heuristics that make it linear instead of a general tree
  diff: (1) a different element type at the same place tears the old subtree down and
  builds a new one (DOM nodes and state discarded), (2) the same type updates props in
  place, keeping the DOM node; keys refine (2) for lists (forward to 2.2.4). Internals:
  React keeps one internal record per mounted component or DOM node (a fiber, named once
  as an implementation detail with a `::: version` note); elements are compared against
  these records, and the commit applies only the collected changes.
- "Virtual DOM": define the term (the element tree held in memory as a description of
  the DOM) and why it misleads: it is not a faster DOM, and diffing is extra work on top
  of the DOM writes; React's benefit is that you write the whole UI declaratively and
  the commit stays minimal. Re-rendering always calls components; a render with
  identical output commits no DOM changes.
- Steps 7-9: mistake: switching a wrapper element type for styling (`<div>` to
  `<section>` when a flag changes) wipes the typed text of an input inside it (broken
  code, real output, fix: keep the type, change a className). Trade-offs: React's
  heuristics vs fine-grained reactivity (one sentence each, opinion marked); when the
  diff costs more than it saves (large trees, Chapter 2.10). Performance: render cost vs
  commit cost. Security: does not apply (one sentence). Testing: assert DOM node
  identity, as in 2.1.5.
- Terms defined: reconciliation; virtual DOM; fiber (term only, implementation detail).
- Examples: examples/2.2/reconcile-same-type.tsx (same type, new props: same DOM node,
  text updated), examples/2.2/reconcile-type-change.tsx (`<div>` to `<section>`: new
  node, input value lost; fixed variant keeps it), examples/2.2/render-no-commit.tsx
  (component called on each root.render; a MutationObserver records 0 DOM mutations
  when output is unchanged and 1 when text changes; verify that happy-dom's
  MutationObserver reports these before relying on it, otherwise compare innerHTML and
  node identity).
- Figure 2.2.1: two element trees side by side with "same type: update" and "different
  type: replace subtree" marked (ASCII diagram).
- Forward references: state (Chapter 2.3), memoization to skip renders (Chapter 2.10),
  one sentence each.

### 2.2.3 Component identity: type and position in the tree

- Motivation: the same component can appear to "remember" or "forget" between renders;
  you must be able to predict which.
- Concepts: mount (React creates a component's DOM and state the first time it appears
  at a place), unmount (removes them), remount (unmount then mount). Component identity
  = element type + position among its parent's children (+ key, forward to 2.2.4).
  What lives with identity: DOM nodes and state. One allowed line on state, per
  part-02.md section 4: "useState(initial) gives a component a value that survives
  re-renders; the initial value is read only at mount (Chapter 2.3)". Position is a slot
  in the parent's children, not the JSX line: `{flag ? <Note a /> : <Note b />}` keeps
  state (same slot, same type), while `{flag && <Note />}{!flag && <Note />}` resets it
  (two slots). Rendering `null` keeps a slot. The type is compared by reference: a
  component function defined inside another component is a new type on every render,
  so its subtree remounts each time (input text and focus lost). Calling a component as
  a function (named in Section 2.1.8) removes its identity: its output belongs to the
  caller.
- Realistic example: Acme order panel with a "compact" toggle that renders the same
  `<NoteField>` in either branch; then a variant that moves it, losing the draft.
- Steps 7-9: mistake: component defined inside another component (broken code; symptom:
  input loses typed text and focus after each re-render, shown with
  `document.activeElement` and the input value; diagnosis: new function each render,
  so a new type; fix: move to module level and pass props). Focus is shown through the
  DOM (`input.focus()`, `document.activeElement`), without refs (part-02.md section 4).
  Trade-offs: preserving state by position is usually what you want; when it is not,
  use a key (2.2.5). Performance: remounting costs DOM creation. Security: does not
  apply. Testing: tests should assert what the user sees after re-render (text, focus),
  which catches remounts.
- Terms defined: component identity; mount, unmount, remount.
- Examples: examples/2.2/identity-position.tsx (ternary keeps the state captured at
  mount; the `&&` pair resets it; real output for both), examples/2.2/
  identity-nested-definition.tsx (nested definition loses input value and focus; fixed
  version keeps both).
- Must avoid: event handlers and state setters (updates come from root.render),
  useEffect, refs.

### 2.2.4 Keys in lists and Fragments

- Motivation: in a list, position is ambiguous: inserting at the top shifts every
  position, so position-based identity attaches the wrong DOM and state to each item.
- Concepts: a key is a string or number that identifies an element among its siblings;
  React matches old and new children by key first, then type; matched children keep
  their DOM node and state and are moved if the order changed; unmatched ones mount or
  unmount. Keys need to be unique only among siblings and stable across renders; they
  come from the data (database id, SKU), generated when the data is created, never
  during render. `key` is not a prop: the component cannot read it (Section 2.1.3
  showed the `jsx` call; here the dev warning and the TypeScript error). Index as key:
  correct only for lists that never reorder, insert or delete before the end and hold
  no state or uncontrolled DOM; otherwise state and DOM attach to the wrong item.
  Random keys (`Math.random()`, `crypto.randomUUID()` in render) remount every item on
  every render and break purity (Section 2.1.6).
- Fragment: `<>...</>` groups children without adding a DOM node; `<Fragment key={id}>`
  is the only way to key a group in a list (definition list `dt`/`dd` pairs for an
  order summary; Chapter 2.1's OrderSummary avoided this, see 2.1.13). The short syntax
  cannot take a key. Identity caveat: whether wrapping a child in a Fragment resets its
  state is version-dependent; a probe on 2026-11-18 (React 19.3.1, happy-dom) showed
  `<Child />` to `<><Child /></>` kept state, while `<><Child /></>` to `[<Child />]`
  reset it, which differs from the caveat on react.dev/reference/react/Fragment. The
  section shows only what its own example prints, in a `::: version` note, and does not
  restate the react.dev caveat without real output.
- Realistic example: Acme cart preview list reordered by price.
- Steps 7-9: mistake: index keys with an insertion at the top (broken code; symptom:
  typed text stays at the old position; diagnosis via the rendered values and DOM node
  identity; fix: key by product id). Second mistake: random keys (real output: every
  node new on each render). Trade-offs: index keys acceptable for static lists;
  composite keys (`${orderId}:${lineNo}`) when no single id exists; never derive keys
  from content that can change. Performance: keyed moves vs recreating nodes; very long
  lists need virtualization (Chapter 2.10, one sentence). Security: keys appear in no
  output and carry no risk of their own; do not put secrets in them anyway (one
  sentence: keys are visible in React DevTools). Testing: assert node identity after a
  reorder.
- Terms defined: key; Fragment.
- Examples: examples/2.2/keys-index-bug.tsx (index keys, item inserted at top, typed
  input values land on the wrong rows), examples/2.2/keys-stable.tsx (id keys: same
  nodes moved, values follow their items), examples/2.2/keys-random.tsx (all nodes new
  on each render), examples/2.2/keyed-fragment.tsx (`dl` with `<Fragment key>` pairs,
  rendered and reordered; node identity kept), examples/2.2/fragment-identity.tsx (the
  wrapping probe above, real output for this version only),
  examples/2.2/broken/key-as-prop.tsx with examples/2.2/broken/tsconfig.json (copy of
  the 2.1 pattern): reading `props.key` in a typed component gives a real tsc error.
- Cross-reference: Chapter 1.5 (Map, for the "key to item" mental model), chapter level.

### 2.2.5 Resetting state on purpose with a key

- Motivation: sometimes identity should not be kept: switching the open order in an
  editor must not keep the previous order's draft.
- Concepts: giving a non-list element a key that changes (`<OrderNoteEditor
  key={order.id} order={order} />`) makes React treat it as a new component: it
  unmounts the old one and mounts a fresh one, resetting all state and DOM below it.
  Shown with a component whose draft is `useState(order.note)` (initial value read only
  at mount): without a key the draft is stale after switching orders; with the key it
  resets. Keys are compared among siblings, so a key on a single child works too.
- Steps 7-9: mistakes: key on the wrong element (on an inner `<div>` of the editor
  instead of on the editor, so the state above it survives), and keying something that
  should keep state (a key derived from a value that changes on every keystroke remounts
  and loses focus). Trade-offs: key reset vs adjusting state from props (Chapter 2.3)
  vs lifting the draft up (Chapter 2.3); I recommend the key when the whole subtree
  belongs to one entity, because it removes a class of stale-state bugs with one
  attribute. Performance: remount cost (all DOM below is recreated; real node-identity
  output); fine for an editor, wrong for a large table. Security: resetting a form when
  the tenant or customer changes prevents one customer's draft from showing for the
  next (one paragraph, Acme multi-tenant example). Testing: assert the draft after
  switching orders.
- Terms defined: state reset by key.
- Examples: examples/2.2/key-reset.tsx (stale draft without key, reset with key; real
  output), examples/2.2/key-wrong-element.tsx (key on inner element, state above
  survives).
- Must avoid: useEffect to sync state from props (named only as "a pattern Chapter 2.4
  explains why to avoid", one sentence), useReducer, event handlers.

### 2.2.6 Guided lab: cart lines with stable keys

- Steps: (1) create `web/src/cart/CartLines.tsx` the way the incident team wrote it,
  keyed by index: a `<ul>` of lines (name, quantity, unit price, line total as
  `unitPrice.amountMinor * quantity`, an exact integer product, formatted with
  formatMoney) with a plain `<input>` per line for a packer note (no `value` prop: the
  DOM node keeps what was typed; the controlled/uncontrolled distinction is not named,
  it belongs to Chapter 2.3); (2) write a test that renders three lines, types a note
  into the second line's input through the DOM, re-renders without the first line, and
  asserts the note is still on the same product; show it failing with real output;
  (3) fix the key to `line.productId`, re-run: passes; (4) add a reorder test (node
  identity kept) and an empty-cart test; (5) `npm test` and `npm run typecheck` in
  acme-orders/ pass (real output).
- The failing run must be reproducible: the index-keyed version lives at
  examples/2.2/lab/CartLinesIndexKey.tsx with examples/2.2/lab/
  cart-lines-index-key.test.tsx (same assertion, imports the render helper from
  acme-orders/web/test/render.tsx, as the 2.1 solutions import money.ts); the book shows
  its real failing output, run with `node --import tsx --test`. Check that this file is
  not matched by acme-orders' test glob and that typecheck:examples covers it.
- Terms defined: none. Must avoid: useState, event handlers, useEffect, cart totals and
  rounding (Chapter 2.3).

### 2.2.7 Common mistakes and debugging clinic

- New material only (the core sections own index keys, random keys, type changes,
  nested definitions and wrong-element keys). Each with broken code, symptom, diagnosis,
  fix:
  1. Missing key: the real dev warning "Each child in a list should have a unique "key"
     prop." (probe 2026-11-18 confirmed the text in 19.3.1), how to read its "Check the
     render method of ..." line to find the component.
  2. Duplicate keys: real warning "Encountered two children with the same key ..." and
     the symptom (a child omitted or duplicated after an update); fix: unique ids or a
     composite key.
  3. Key placed inside the child component (`<li key>` inside `CartRow`) instead of on
     `<CartRow key>` in the `map`: the warning persists; keys belong on the element in
     the array.
  4. Reading `props.key`: real dev warning "`key` is not a prop ..." (probe confirmed)
     plus the tsc error from 2.2.4 (cross-reference, not repeated).
  5. Debugging method: React DevTools Components tab highlights remounts and shows keys
     (browser only, described, no output, part-02.md section 5).
- Examples: examples/2.2/clinic-missing-key.tsx, examples/2.2/clinic-duplicate-keys.tsx,
  examples/2.2/clinic-key-inside-child.tsx, examples/2.2/clinic-key-prop-read.tsx.
- Terms defined: none.

### 2.2.8 Exercises

- Guided: a product list sorted by price, keyed by index; fix the keys and prove with
  node identity that the same `<li>` nodes move after re-sorting.
- Independent: rewrite Chapter 2.1's OrderSummary (examples/2.1/solutions/
  ex-order-summary.tsx) as a `<dl>` whose rows are keyed Fragments (`dt`/`dd` pairs),
  hiding the discount pair when the discount is 0.
- Challenge: a node:test file proving the chapter's identity rules: (a) keyed reorder
  keeps nodes, (b) a changed key resets a `useState` initial value, (c) a type change
  replaces the subtree, (d) index keys attach typed input text to the wrong item.
- Exercises specified in prose inside `::: exercise` callouts; solutions in 2.2.12.
- Solution files: examples/2.2/solutions/ex-sorted-list.tsx,
  examples/2.2/solutions/ex-order-summary-dl.tsx,
  examples/2.2/solutions/ex-identity.test.tsx (run with
  `node --import tsx --test`).

### 2.2.9 Interview questions

- 11 questions in `::: interview` callouts, each with a bold numbered question, a
  senior-depth model answer (70-100 words) and one follow-up question; follow-up
  answers in 2.2.12. At least 950 prose words. Questions:
  1. What does React compare during reconciliation, and what does it not compare?
  2. Is the virtual DOM why React is fast? What does it actually buy you?
  3. Which two assumptions make React's diff linear, and when do they cost you?
  4. What determines a component's identity, and what is attached to it?
  5. Why does `{a ? <Editor /> : <Editor />}` keep state while two `&&` branches reset
     it?
  6. When is the array index an acceptable key, and what breaks when it is not?
  7. Why not generate keys with `crypto.randomUUID()` during render?
  8. You need to reset a form when the selected customer changes. Options and choice?
  9. Why must component definitions not be nested inside other components?
  10. Do keys need to be globally unique? What about the same id in two lists?
  11. A 1,000-row list is re-sorted. What does React do with keyed vs index-keyed rows,
      and how would you confirm it (DevTools; Profiler in Chapter 2.10)?
- No examples (answers cite the chapter's examples by file name).
- Follow-up notes for 2.2.12 are recorded in this plan under "Interview follow-up
  notes" by the 2.2.9 writer.

### 2.2.10 Self-check quiz

- 9 numbered short-answer questions, no answers here. 3-4 "what does this print"
  questions with code in examples/2.2/quiz/ (q*-*.tsx), shown without output; real
  output and answer notes recorded in this plan under "Quiz answer notes".

### 2.2.11 Summary, cheat sheet and further reading

- Summary paragraph of 2.2.2-2.2.6. Cheat sheet: one runnable, type-checked file
  examples/2.2/cheat-sheet.tsx whose comments state the rules, with real output (same
  format as 2.1.12).
- Further reading (fetch each on the day of writing): react.dev Learn "Preserving and
  Resetting State", "Rendering Lists"; react.dev Reference "Fragment"; legacy.reactjs.org
  "Reconciliation" (the original statement of the heuristics, marked as legacy docs);
  React DevTools page on react.dev (react.dev/learn/react-developer-tools).

### 2.2.12 Answer Key

- At least 700 prose words: 9 quiz answers with explanations (quiz files re-run, output
  must match the plan notes), 3 full exercise solutions with real output (files in
  examples/2.2/solutions/), 11 interview follow-up answers of 2-3 sentences each.

## 2. Terms

Owned by this chapter (part-02.md section 3), with the defining section:

| Term | Section |
| --- | --- |
| reconciliation | 2.2.2 |
| virtual DOM (as a term, and why it misleads) | 2.2.2 |
| component identity | 2.2.3 |
| key | 2.2.4 |
| Fragment | 2.2.4 |
| state reset by key | 2.2.5 |

Also defined here, not listed in the Part plan's table and owned by no other chapter
(added like "side effect" in 2.1.6; glossary rows required): mount, unmount, remount
(2.2.3; used without definition in 2.1 as `root.unmount`), fiber (2.2.2, term only,
implementation detail).

Allowed earlier mentions used here (one line, forward reference): state and useState
(Chapter 2.3; the single permitted line in 2.2.3, reused in 2.2.5 and the lab tests
only as `useState(initial)` without setters), batching is not mentioned, refs are not
used (focus through the DOM only), effects only named in 2.2.5. Not used at all:
useReducer, useEffect, useRef, context, memo/useMemo/useCallback, transitions, Activity
(owned by 2.7 with no earlier mentions), controlled/uncontrolled as terms.

Cross-references: Sections 2.1.2 (element `key` field), 2.1.3 (`jsx(type, props, key)`,
lists with map), 2.1.5 (render/commit, DOM node identity), 2.1.6 (purity), 2.1.7
(Fragment named in App.tsx), 2.1.8 (calling a component as a function), 2.1.13
(OrderSummary). Forward: Chapter 2.3 (state, adjusting state, lifting state), Chapter
2.4 (effects, refs), Chapter 2.10 (memoization, Profiler, virtualization). Other Parts,
chapter level: Chapter 1.5 (arrays, Map).

## 3. Lab

Matches part-02.md section 6, row 2.2. Needs from earlier: Chapter 2.1 lab (money.ts
with formatMoney and Money, web/test/render.tsx, package.json scripts).

Creates in acme-orders/:
- web/src/cart/CartLines.tsx: exports `type CartLine = { readonly productId: string;
  readonly name: string; readonly quantity: number; readonly unitPrice: Money }` and
  `CartLines({ lines, locale })`, keyed by `line.productId`; empty cart shows a message.
- web/src/cart/CartLines.test.tsx: note-follows-line after removal, node identity after
  reorder, empty cart.

Changes: none (App.tsx stays unchanged; Chapter 2.3 creates Cart.tsx and mounts the
cart in App.tsx, per the Part plan). `npm test` and `npm run typecheck` must pass in
acme-orders/.

Supporting: the reproducible "before" state, first planned under examples/2.2/lab/,
now lives in acme-orders/web/test/before/ (CartLinesIndexKey.tsx and
cart-lines-index-key.failing.tsx, skipped by `npm test`), moved by the chapter review
per course/decisions.md 2026-11-19 "Examples must not import acme-orders code".

## 4. Word budget

6,550 prose words (Part plan target 5,800; course/decisions.md 2026-11-18 allows the
full 5,500-7,000 range and requires interview >= 900 and Answer Key >= 700). Per-section
budgets in section 1. Core sections 2.2.2-2.2.5 total 2,950.

## 5. Versions (`::: version` box in 2.2.1)

From course/versions.md: Node.js 26.13.1, TypeScript 6.0.3, React and react-dom 19.3.1,
@types/react and @types/react-dom 19.3.0, tsx 4.23.15,
@happy-dom/global-registrator 21.0.4. (Vite is not used in this chapter's commands.)

## 6. Verification notes

Checked locally on 2026-11-18 (Node 26.13.1, react 19.3.1 at the repository root, a
throwaway createElement probe in happy-dom): `Fragment` (symbol), `useState`, `act`
exist; the warning texts "Each child in a list should have a unique "key" prop.",
"Encountered two children with the same key, `a`. ..." and "P: `key` is not a prop.
Trying to access it will result in `undefined` being returned. ..." are printed in
development; `props.key` is undefined in the child.

Fragment identity probe (same session): `<Child />` -> `<><Child /></>` kept useState's
mount value; `<><Child /></>` -> `[<Child />]` (unkeyed array) reset it;
`[<Child />]` -> `<><><Child /></></>` reset it. The second result differs from the
react.dev Fragment caveat ("does not reset ... <><Child /></> to [<Child />]"); it may
be caused by the unkeyed array at the root. 2.2.4 must re-run its own example and print
only real results, flagged as version-specific.

Not verified yet (verify in the section that uses it):
- happy-dom 21.0.4 MutationObserver delivery inside `act` (2.2.2, render-no-commit.tsx).
- `document.activeElement` and `input.focus()` behavior in happy-dom after a remount
  (2.2.3).
- The exact tsc error text for reading `props.key` (2.2.4; paste real output).
- Whether React DevTools still offers "highlight updates" and how remounts appear
  (2.2.7; check react.dev/learn/react-developer-tools; describe only what that page
  states).

## Exercise solution notes

Recorded 2026-11-19 by the 2.2.8 writer. Each solution was checked with a throwaway run
(React 19.3.1, happy-dom 21.0.4, Node 26; files deleted); 2.2.12 writes the real files,
which import nothing from acme-orders/.

- Guided, ex-sorted-list.tsx: Mug 1250, Lamp 3900, Tea 800 in cents; render ascending,
  re-render descending, compare the `<li>` holding "Tea" before and after: false with
  index keys (the node now shows Lamp), true with `key={p.id}`.
- Guided, ex-customer-reset.tsx: `useState(customer.note)` written to `data-draft`;
  switching c1 ("VIP") to c2 ("") leaves draft "VIP" without a key and "" with
  `key={customer.id}`.
- Independent, ex-order-summary-dl.tsx: rows array (subtotal, discount only when
  amountMinor > 0, total) mapped to `<Fragment key={row.id}><dt/><dd/></Fragment>`;
  local Money type and formatMoney copied from Section 2.1.7; renderToStaticMarkup for
  discounts 500 and 0 (probe: `<dl>` with 3 and 2 pairs, $49.90 / -$5.00 / $44.90).
- Independent, ex-compact-panel.tsx: heading `compact ? <h4> : <h2>` in slot 0,
  `{!compact && <p>}` in slot 1, `<NoteField />` in slot 2, wrapper type and className
  only change; after typing and `focus()` then toggling: same node true, value kept,
  `document.activeElement` is the input (container appended to body).
- Challenge, ex-identity.test.tsx: four node:test tests with a `renderTwice(a, b,
  between)` helper: keyed reorder keeps `<li>` nodes; `<Seed key>` with a new key shows
  the new initial value (and without a key keeps the old one); `<div><input>` to
  `<section><input>` empties typed text; index keys plus an insert at the top leave
  "note-a" on the first input. All 4 passed in the probe.
- Challenge, ex-key-warnings.test.tsx: helper replaces `console.error` inside
  try/finally while rendering with `act`, returns messages containing "key"; React passes
  a format string (`%s` placeholders) plus arguments, so join the arguments. Unkeyed list:
  one warning containing "Check the render method of `Unkeyed`"; keyed: none; duplicate
  keys: "Encountered two children with the same key". All 3 passed in the probe.

## Interview follow-up notes

Recorded 2026-11-19 by the 2.2.9 writer, for the Answer Key (2.2.12). Each note is 2-3
sentences and relies only on Chapters 2.1-2.2 and the named examples.

1. Outside edits: React compares elements with its own record, not the DOM, so it does
   not see the edit. It writes only what its comparison says changed, so the outside
   change persists until React happens to write the same property, then is silently
   overwritten. Give every node one owner.
2. No DOM writes: render-no-commit.tsx counts component calls and records DOM changes
   with a MutationObserver; identical output records 0 mutations while the component is
   still called, and changed text records 1 (`characterData`).
3. Identical markup: no. Two components are different types (compared with `===`), so
   rule 1 replaces the subtree, DOM nodes and state included, even though the markup
   matches.
4. Calling a component as a function (Section 2.1.8): it gets no identity of its own;
   React sees only the returned elements, owned by the caller, so any state it holds
   belongs to the caller's position.
5. `null` before a component: no shift. `false` and `null` still occupy their slot, so
   the component keeps its slot and state (SummaryPanel in identity-position.tsx).
6. Index key and the warning: the warning fires only when a key is missing. An index is
   a valid key value, and React cannot know it is unstable, so the bug becomes silent.
7. No ids: build a composite key from stable fields (`${orderId}:${lineNo}`), or assign
   ids once when the data is loaded or created, never during render. Use the index only
   for a static list whose rows hold no state.
8. Key on an inner `<div>`: state of the component above the key (the draft in
   `OrderNoteEditor`) survives; only the DOM below the key is recreated, and the new
   textarea is fed the stale draft (key-wrong-element.tsx). Move the key to the editor.
9. Module-level factory: safe if it is called once at module level and its result
   stored in a constant, because the type is then one stable function. Calling the
   factory during render creates a new type each time, the same bug as nesting.
10. Product name as key: names can change; an edit changes the key and remounts the row,
    losing its state and typed values. Keys should come from ids that never change.
11. Virtualize when rendering rows the user cannot see dominates the cost, typically
    thousands of rows: only visible rows render (Chapter 2.10). Keys are still needed
    inside the visible window.

## Quiz answer notes

Added 2026-11-19 by Section 2.2.10, for the quiz answers in 2.2.12. Code questions were
run from the repository root with Node 26.13.1, React 19.3.1 and happy-dom 21.0.4; the
output below is real (paste it into 2.2.12 with the command line).

1. Code: examples/2.2/quiz/q1-same-node.tsx. Real output:
   ```text
   $ node --import tsx examples/2.2/quiz/q1-same-node.tsx
   true false
   ```
   Explanation: same type `p` with new props updates the node in place; `p` to `h2` is a
   different type, so the old node is replaced (2.2.2).
2. Element type and position among the parent's children (its slot), refined by the key
   in lists; same type at the same slot (and same key) keeps DOM and state (2.2.2, 2.2.3).
3. Diffing is extra work on top of the DOM writes, not a faster DOM; React's benefit is
   declaring the whole UI while the commit stays minimal (2.2.2).
4. Code: examples/2.2/quiz/q4-index-remove.tsx. Real output:
   ```text
   $ node --import tsx examples/2.2/quiz/q4-index-remove.tsx
   Lamp note-1
   Tea note-2
   ```
   Explanation: with index keys, keys 0 and 1 survive and get the new names, key 2 is
   removed; typed text stays with the DOM node, so Mug's note now sits under Lamp (2.2.4).
5. Every key is new on every render, so every `<li>` unmounts and mounts again (new DOM
   nodes, state and typed text lost, keys-random.tsx); generating values during render
   breaks purity (2.1.6, 2.2.4).
6. Keys are compared among the elements in the array; the array holds `<CartRow>`
   elements without keys, and a key inside the child is not seen at that level. Put
   `key={line.productId}` on `<CartRow>` in the `map` (2.2.7).
7. The short syntax cannot take a key; write `<Fragment key={item.id}>` around the pair
   (2.2.4).
8. Code: examples/2.2/quiz/q8-key-reset.tsx. Real output:
   ```text
   $ node --import tsx examples/2.2/quiz/q8-key-reset.tsx
   [ 'gift wrap', 'gift wrap', 'fragile' ]
   ```
   Explanation: same key keeps the component, and `useState` reads its initial value only
   at mount, so the new note is ignored; a new key remounts and reads "fragile" (2.2.5).
9. The nested function is a new type on every render (types compared by reference), so
   React unmounts and remounts the field: typed text and focus are lost; move it to
   module level (2.2.3).
