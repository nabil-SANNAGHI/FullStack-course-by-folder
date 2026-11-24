# Chapter 2.8 Plan — Forms & Actions: useActionState, useOptimistic & Validation

Status: approved (automatic, 2026-11-24)

Written 2026-11-24. Binding for sections 2.8.1-2.8.13. Follows course/plans/part-02.md
(term ownership section 3, allowed-before-taught section 4, toolchain section 5, lab arc
section 6 row 2.8, budget section 7, "To verify at chapter time" in section 8) and
course/decisions.md (default anatomy mapping; fully automatic mode, 2026-11-18;
"Examples must not import acme-orders code" and "Planning rules from the Chapter 2.2
review", 2026-11-19; "Section budgets are ceilings from Chapter 2.4", 2026-11-19;
solutions in examples/2.8/solutions/; compiler errors from examples/2.8/broken/;
happy-dom registered before react-dom is loaded, Chapter 2.3 plan; the double-submit
ref guard and the optimistic-update material of Section 2.6.5, Chapter 2.6 review).
Lab additions beyond the Part plan's file list are listed in section 3 and logged in
course/decisions.md; they are additive and do not change the lab arc.

## 1. Sections

Files live in book/02-react/. Examples live in examples/2.8/, are .tsx (or .ts when they
contain no JSX), and run from the repository root with
`node --import tsx examples/2.8/<file>.tsx`. Tests run with
`node --import tsx --test <file>`. Files under examples/ never import from acme-orders/
and never import from another chapter's folder.

### Toolchain rules (binding; from Chapters 2.3-2.7)

- examples/2.8/dom.ts: a copy of examples/2.7/dom.ts (registers happy-dom, sets
  `IS_REACT_ACT_ENVIRONMENT`, exports `type`, `sleep`, `cleanup`; header comment says
  Chapter 2.8). Every client-rendering example imports it first (`import "./dom.ts";`;
  solutions and quiz files `import "../dom.ts";`), before any React import (Section
  2.3.2). Say so once in 2.8.2.
- examples/2.8/fake-api.ts: a copy of examples/2.7/fake-api.ts (header comment updated).
  Its `placeOrder(tenantId, { customer, productId, quantity }, signal?)`, `failNext(n)`,
  `calls` and latency are enough for every example; the 2.8.2 writer may add one
  call if needed and records it in decisions.md. Later sections use it as is.
- examples/2.8/standard-schema.ts (no JSX, written in 2.8.6): the consumer-side subset
  of the Standard Schema V1 interface (`"~standard"` with `version: 1`, `vendor`,
  `validate`, optional `types`; result = `{ value }` or `{ issues }`; issue = `message`
  plus optional `path`), copied as plain type aliases and an interface (no `namespace`,
  for erasableSyntaxOnly), with a comment naming standardschema.dev and
  @standard-schema/spec 1.1.0 as the source. Reason: zod 4.6.7 declares the type in
  `v4/core/standard-schema.d.ts` but does not export it from any public entry point
  (checked 2026-11-24), and the spec site says implementers may copy the interface. The
  writer must confirm with `npm run typecheck:examples` that a Zod 4.6.7 schema is
  assignable to the copied interface before relying on it, and records the result.
- Dependencies: zod 4.6.7 is installed in Section 2.8.6 (root) and Section 2.8.7
  (acme-orders); see section 3 and the install plan below. No example imports zod
  before 2.8.6.
- Render without `<StrictMode>` unless the point is Strict Mode. Examples that create a
  QueryClient (only 2.8.5's comparison, if used) end with `queryClient.clear()` and
  `retry: false`.
- Submitting a form headlessly: `form.requestSubmit(button)` or `button.click()` inside
  `act` both submit a React form whose `action` is a function in happy-dom 21.0.4
  (probe 2026-11-24). Setting an uncontrolled field's value: `input.value = "3"`
  directly (no React state is involved); a controlled field uses dom.ts `type`. Never
  call `form.submit()` (React's guard action throws; see section 6).
- Every quoted compiler error comes from a file in examples/2.8/broken/ (its own
  tsconfig.json copied from examples/2.7/broken/, comment updated), captured as
  `npx tsc -p examples/2.8/broken | grep <file-stem> | fold -s -w 90`.
- Every quoted runtime warning or error is real console output of a saved example
  (`2>&1 | fold -s -w 90`, trimmed with `grep` or `head` and said so). No claim rests on
  a deleted probe. Code and output blocks are inserted from the files and real runs.
- Caught errors: reduce React's report to one line with the root option `onCaughtError`
  when the report is not the point (as in Chapter 2.7), and say so in a code comment.
- Timings: print order of events and screen snapshots, not durations; any shown time is
  rounded down (Math.floor) to 50 ms.
- Opinions are stated as opinions with a reason ("I recommend ... because ...").

Mapping: the default from course/decisions.md (2026-11-17): 2.8.1 combines items 1 and
2; five core sections; then one section each for anatomy items 4-10 (13 sections).
Placement: Action (React sense), the form `action` prop, `formAction`, automatic form
reset and requestFormReset share 2.8.2 (one mechanism: a function passed where a URL
used to go, run in a transition); useActionState gets 2.8.3; useFormStatus and
progressive enhancement share 2.8.4 (both are about the form's lifecycle around the
submission; progressive enhancement is explained, with Server Actions forward-referenced
to Chapter 3.6); useOptimistic gets 2.8.5, related to Section 2.6.5's optimistic updates
without repeating them; schema validation with Zod and Standard Schema gets 2.8.6.

| No. | Title | File | Anatomy item | Words (ceiling) |
| --- | --- | --- | --- | --- |
| 2.8.1 | Why this matters, objectives and prerequisites | 2.8.01-why-this-matters.md | 1, 2 | 350 |
| 2.8.2 | Actions and the form action prop | 2.8.02-actions-and-forms.md | 3 (core) | 650 |
| 2.8.3 | useActionState: results, errors and pending state | 2.8.03-use-action-state.md | 3 (core) | 650 |
| 2.8.4 | useFormStatus and progressive enhancement | 2.8.04-form-status-progressive.md | 3 (core) | 450 |
| 2.8.5 | Optimistic UI with useOptimistic | 2.8.05-use-optimistic.md | 3 (core) | 600 |
| 2.8.6 | Schema validation with Zod and Standard Schema | 2.8.06-schema-validation.md | 3 (core) | 650 |
| 2.8.7 | Guided lab: a validated checkout form with optimistic feedback | 2.8.07-lab-checkout-form.md | 4 | 600 |
| 2.8.8 | Common mistakes and debugging clinic | 2.8.08-debugging-clinic.md | 5 | 350 |
| 2.8.9 | Exercises | 2.8.09-exercises.md | 6 | 200 |
| 2.8.10 | Interview questions | 2.8.10-interview.md | 7 | 1,050 |
| 2.8.11 | Self-check quiz | 2.8.11-quiz.md | 8 | 150 |
| 2.8.12 | Summary, cheat sheet and further reading | 2.8.12-summary.md | 9 | 200 |
| 2.8.13 | Answer Key | 2.8.13-answer-key.md | 10 | 700 |
| | Total | | | 6,600 |

Budgets are ceilings (course/decisions.md 2026-11-19): aim for 90-100% of each; do not
use a +10% allowance. The Answer Key is a floor of 700 and a ceiling of 770.

Rules learned from the Chapter 2.1-2.7 reviews, binding here:

- Every core section (2.8.2-2.8.6) gives steps 7, 8 and 9 of the style guide their own
  `###` subsections. Step 7 has broken code with real output, symptom, a real-app
  diagnosis (what you would see in the browser or DevTools) and fix. A step (or a part
  of step 9: performance, security, testing) that does not apply is stated in one
  sentence, never skipped silently.
- Gloss a word at first use if no earlier section defined it (for example "FormData",
  "submitter", "Server Function", "schema", "coercion", "issue").
- At most 25% of a section's lines are bullets. Defined terms are bold at their
  definition.
- Behavior claims (queuing, reset, revert, pending timing) are backed by runs whose
  output shows them, or by a cited react.dev sentence in the writer's own words when
  they cannot be shown headlessly (say so).
- Server Actions, Server Functions and `"use server"`: Chapter 3.6 only. 2.8.4 may
  explain what they add for progressive enhancement in prose with "Chapter 3.6", and
  2.8.3 may name `permalink` in one sentence; no code using them, no `"use server"` in
  any file. Server Components: Part 03, one sentence at most.
- Zod basics are owned by Chapter 1.12 (unwritten): 2.8.6 gives a one-paragraph
  refresher (object schema, `safeParse`, `z.infer`/`z.output`, coercion) with "see
  Chapter 1.12", then teaches only what forms add (FormData input, coercion of strings,
  issues to field errors, Standard Schema).
- Controlled and uncontrolled inputs are owned by Section 2.3.5: cite them, then extend
  (uncontrolled fields + FormData are the default with form actions; automatic reset
  affects uncontrolled fields only).
- Accessibility of form errors (aria-invalid, aria-describedby, focus to the first
  error, live regions): Chapter 2.11. Here only visible `<label>` elements for every
  field and error text placed next to its field; one sentence with "Chapter 2.11".
  The lab's existing `role="alert"` in Cart.tsx may stay; do not teach it.
- Optimistic updates as a concept are owned by Section 2.6.5 (cache way and
  variables way; rollback; cancelQueries; overlapping rollback; double submit with the
  ref guard). 2.8.5 cites them and adds only what useOptimistic changes: the optimistic
  value lives for the duration of an Action and reverts by itself. No re-teaching of
  snapshot/rollback/invalidate.
- The double-submit finding (2.6 review, examples/2.6/double-submit.tsx: `isPending`
  reaches React late, a ref guard set synchronously stops a second click in the same
  task) is cited, not repeated: 2.8.3 shows what is different with form Actions
  (useActionState queues the second submission and runs it after the first; probe
  2026-11-24), and the clinic shows the fix.

### 2.8.1 Why this matters, objectives and prerequisites

- File holds `# Chapter 2.8 — Forms & Actions: useActionState, useOptimistic &
  Validation`, the `::: version` box (section 5 below), then `## 2.8.1 ...`.
- Scenario: Acme's checkout after Chapter 2.7. A clerk at a busy counter double-clicked
  "Place order" on a slow connection and the customer was charged twice (two orders);
  a typo in the e-mail field was only caught by the server, which answered with a
  generic 400 and the form cleared every field the clerk had typed; the button gave no
  sign that anything was happening for two seconds; each form in the app had its own
  hand-written `isSubmitting`/`error`/`useEffect` bookkeeping, and the client's
  validation rules had drifted from the server's (the client accepted a 120-character
  note the server rejected). Motivates: Actions, a single result state per form,
  pending UI, optimistic feedback, one shared schema. No code in 2.8.1.
- Objectives (6-7, one line each, bare section numbers): submit forms through a function
  `action` and read FormData (2.8.2); keep each form's result, errors and pending flag in
  useActionState (2.8.3); show pending UI with useFormStatus and explain progressive
  enhancement (2.8.4); show optimistic results with useOptimistic and choose between it
  and a TanStack Query optimistic update (2.8.5); validate form input with a Zod schema
  through the Standard Schema interface (2.8.6); build and test Acme's checkout (2.8.7).
- Prerequisites: Sections 2.3.4 (reducers: the shape useActionState borrows), 2.3.5
  (controlled vs uncontrolled inputs), 2.4.4 (refs), 2.6.5 (mutations, optimistic
  updates, double submit), 2.7.3 (error boundaries), 2.7.4 (transitions,
  startTransition, the after-`await` caveat); Part 01 at chapter level: 1.6 (promises,
  async/await), 1.7 (errors), 1.12 (runtime validation with Zod).
- Terms defined: none. Examples: none.

### 2.8.2 Actions and the form action prop

- Motivation: the scenario's hand-written submit handler: `onSubmit`,
  `event.preventDefault()`, a `useState` per field (controlled), an `isSubmitting` flag
  set and cleared by hand, and a try/finally that forgets to clear it on one path.
- Intuition: a post-office counter slip: you fill in a paper form and hand the whole
  slip over; the clerk reads every named box at once (FormData) and the window shows
  "serving" until the clerk is done (the transition). You do not report each keystroke
  to the clerk.
- Definitions and internals:
  - **Action** (React sense; defined here; extends the one-sentence mention in Section
    2.7.4 and is distinct from the reducer action of Section 2.3.4): a function, sync or
    async, that React runs inside a transition, so state updates it makes are
    transitions, `isPending` flags apply, and errors it throws reach the nearest error
    boundary. Created by passing an async function to `startTransition`, or by passing a
    function to an Action prop (`<form action>`, `<button formAction>`). The after-`await`
    caveat from Section 2.7.4 still applies to plain `setState` calls inside it.
  - **form action prop** (defined here): `<form action={fn}>` where `fn(formData)`
    receives a **FormData** (glossed: the browser's name/value collection of the form's
    named fields) built from every field with a `name`, plus the clicked submit button's
    `name`/`value` (the **submitter**, glossed). React runs `fn` in a transition, sends
    no request itself, and uses POST semantics regardless of `method`. `formAction` on a
    `<button>` overrides the form's action for that button (one example, for "Save
    draft" vs "Place order"). Uncontrolled inputs (Section 2.3.5) are the natural fit:
    no `value`/`onChange`, no `preventDefault`.
  - Automatic form reset (internals; not a glossary term): after the Action function
    finishes without throwing, React resets the form's uncontrolled fields to their
    `defaultValue`; controlled fields keep their state (probe 2026-11-24: an
    uncontrolled field typed "typed" went back to its `defaultValue` "keep", a controlled
    field kept "Ada"). The reset happens even when the function returns a validation
    error (react.dev form page), which is why 2.8.3 returns the submitted values and
    feeds them back as `defaultValue`. `requestFormReset(form)` from react-dom asks for
    the same reset when you submit by hand (`onSubmit` + `startTransition`); outside a
    transition it warns in development and resets at once (react.dev; state only).
    Version notes (React 19.3 changelog): `onReset` now fires when React resets a form
    automatically (the changelog says "after a Server Action"; probe 2026-11-24 saw it
    fire after a client function action in 19.3.1; state both and quote only the
    example's output); submit events now include the `submitter` (show only what the
    example prints).
- Smallest example: a search form with `action={search}` reading `formData.get("q")`,
  submitted with `form.requestSubmit()` inside `act`; real output shows the FormData
  value and the field empty afterwards (automatic reset).
- Realistic: an Acme "add note to order" form with two buttons (`Save note` as the form
  action, `Save draft` with `formAction`), the submitter's `name`/`value` in FormData, an
  async action calling the fake API; print the call log and the reset field only
  (pending UI belongs to 2.8.3 and 2.8.4).
- What-if variations (real output): (a) the field is controlled: it keeps its value
  after the action (no reset); (b) the action throws: the nearest error boundary shows
  its fallback (Section 2.7.3) and the field is not reset; (c) `onReset` logs after the
  automatic reset (19.3 version note).
- Steps 7-9: mistake: calling `form.submit()` from code (for example a keyboard shortcut)
  instead of `form.requestSubmit()`: React's placeholder action throws "A React form was
  unexpectedly submitted..." (the server-rendered/committed `action` attribute is a
  `javascript:throw` guard; the writer runs it and quotes the real output, or, if
  happy-dom does not run `javascript:` URLs, prints the `action` attribute and states
  the react.dev/React behavior without claiming a symptom). Second (short): a field
  without `name` is missing from FormData (real output: `null`). Real-app diagnosis:
  log `[...formData]` (entries) at the top of the action; DevTools Elements shows the
  field's `name`. Trade-offs: function action vs `onSubmit` handler (action: transition,
  reset, pending and error-boundary integration for free; onSubmit: full control,
  synchronous `preventDefault` and conditional submit); uncontrolled + FormData vs
  controlled fields (live formatting or per-keystroke validation still needs controlled
  state, Section 2.3.5); I recommend uncontrolled fields by default for submit-and-wait
  forms, with reason. Performance: uncontrolled fields do not re-render the form per
  keystroke. Security: FormData is user input: every value is a string or File and must
  be validated (2.8.6) and re-validated on the server. Testing: set uncontrolled values
  on the element, submit with `requestSubmit` inside `act`, assert the call log.
- Terms defined: Action (React sense); form action prop (glossary row "form action
  prop (`<form action>`, formAction)"). API row: requestFormReset (optional; writer
  decides and logs it).
- Examples: examples/2.8/dom.ts, examples/2.8/fake-api.ts, examples/2.8/first-action.tsx
  (smallest; what-if c may live here), examples/2.8/note-form.tsx (realistic; what-ifs
  a and b), examples/2.8/form-submit-mistake.tsx, examples/2.8/missing-name.tsx (may be
  merged into note-form.tsx; record it).
- Must avoid: useActionState, useFormStatus, useOptimistic code (later sections; name
  them once as "next sections"); Zod (2.8.6); `"use server"`.

### 2.8.3 useActionState: results, errors and pending state

- Motivation: after 2.8.2 the action runs, but its result (saved order id, a
  validation message, a server error) has nowhere to go except separate `useState`
  calls set after an `await` (the 2.7.4 caveat), and the reset wipes what the user
  typed.
- Intuition: a ticket counter with a queue: each customer (submission) is served in
  order, the clerk sees the previous ticket's outcome before serving the next, and a
  display board shows the latest outcome (state) plus a "serving" light (`isPending`).
- Definitions and internals:
  - **useActionState** (defined here): `const [state, dispatchAction, isPending] =
    useActionState(reducerAction, initialState, permalink?)` from react.
    `reducerAction(previousState, payload)` may be async and may have side effects
    (unlike a useReducer reducer, Section 2.3.4); used as `<form action={dispatchAction}>`
    the payload is the FormData. Its return value becomes `state` in a transition;
    `isPending` is true while any dispatched call is pending. Calls are queued and run
    one after another, each receiving the previous result (probe 2026-11-24: two clicks
    in one task logged start 0, end 0, start 1, end 1, final state 2). A thrown error
    cancels the queued calls and goes to the nearest error boundary; known errors
    (validation, a 400) should be returned as state instead. `dispatchAction` called
    outside a transition or Action prop logs "An async function with useActionState was
    called outside of a transition..." (real output, probe 2026-11-24) and `isPending`
    does not update. No built-in reset (a reset payload, a `key`, or the form's
    automatic reset). Not called twice under Strict Mode (react.dev). `dispatchAction`
    has a stable identity. `permalink`: one sentence, for Server Functions and
    progressive enhancement (Chapter 3.6). Version note: React 19 renamed react-dom's
    canary `useFormState` to `useActionState` in react (react 19.3.1's react-dom still
    exports `useFormState`, checked 2026-11-24; the writer verifies the rename on the
    React 19 blog post before stating it) and 19.3 renamed "form state" to "action
    state" in its error messages (changelog).
  - Result-state shape (opinion with reason): a discriminated union on `status`
    (`"idle" | "invalid" | "failed" | "placed"`) carrying `values` (to refill
    `defaultValue` after the automatic reset), `fieldErrors` and `message`; typed with
    `useActionState<CheckoutState, FormData>` (typings checked in @types/react 19.3.0).
- Smallest example: a quantity form whose action returns `{ error }` for an invalid
  number and a running total otherwise; real output: state and `isPending` per render
  (probe shape: `isPending true` then the new state).
- Realistic: Acme order form against examples/2.8/fake-api.ts: returns `invalid` with
  the submitted values (field refilled after reset), `failed` with a message after
  `failNext(1)` (no error boundary), `placed` with the order id.
- What-if variations (real output): (a) two submissions in one task: both run, in
  order, the second sees the first's result (queuing; this is also why a double click
  places two orders unless guarded, cross-reference Section 2.6.5); (b) the action
  throws instead of returning: the error boundary shows its fallback and the queued call
  is skipped; (c) `dispatchAction` called from a plain click handler: the real
  development error and `isPending` staying false; fixed with `startTransition`.
- Steps 7-9: mistake: returning only `{ error }` so the automatic reset empties every
  field the user typed (real output: field values before and after); fix: return the
  submitted values and pass them as `defaultValue` (and `key` the form on the attempt if
  needed; the writer verifies whether a changed `defaultValue` alone refills a reset
  field in React 19.3.1 and records it). Second (short): a guard against a double
  submission inside the reducer action (`if (previous.status === "placing")` cannot work
  because state updates only after the action returns) versus the ref guard of Section
  2.6.5; show only what runs (clinic case 1 shows the fix). Real-app diagnosis: log
  `previousState` and the payload at the top of the action; the Network panel shows two
  POSTs for one visible click. Trade-offs: useActionState vs useMutation (Section 2.6.5:
  shared cache and invalidation vs one form's local result; they combine: call
  `mutateAsync` inside the action, as the lab does); vs useReducer + manual
  transition; queuing is safe for "add one more" but wrong for "replace" (the latest
  should win: abort or a ref guard; react.dev's AbortController pattern named, with its
  warning that aborting does not undo a server change). Performance: queued calls run
  serially, so a slow server delays every later submission. Security: never put
  secrets or server-only data in the returned state; it is rendered. Testing: assert the
  rendered state after `requestSubmit` and timers inside `act`; hold the response to see
  `isPending`.
- Terms defined: useActionState.
- Examples: examples/2.8/quantity-action.tsx (smallest), examples/2.8/order-action.tsx
  (realistic; what-ifs a and b), examples/2.8/dispatch-outside.tsx (what-if c),
  examples/2.8/reset-loses-input.tsx (mistake).
- Must avoid: useFormStatus code (2.8.4; may name it), useOptimistic code (2.8.5), Zod
  (2.8.6; validate by hand here with a few `if`s).

### 2.8.4 useFormStatus and progressive enhancement

- Motivation: the scenario's button that gave no sign of life; the submit button lives
  in a shared design-system component (Chapter 2.11) that cannot receive `isPending`
  from every form without prop drilling (Section 2.5.2).
- Intuition: an elevator's "doors closing" light: any panel inside the car shows the
  car's state without being wired to the person who pressed the button.
- Definitions and internals:
  - **useFormStatus** (defined here): `const { pending, data, method, action } =
    useFormStatus()` from react-dom; reads the status of the nearest parent `<form>`
    during its Action: `pending` true while it submits, `data` the FormData being
    submitted (probe 2026-11-24: `data.get("qty")` was "3" while pending, `null`
    after), `method`, `action`. Works like a context read (Section 2.5.3) supplied by the
    form; returns `pending: false` when called in the component that renders the
    `<form>` or outside any form (react.dev caveat). Typed in @types/react-dom 19.3.0
    as `FormStatusPending | FormStatusNotPending`.
  - **progressive enhancement** (defined here): building a page so its core task works
    with plain HTML (a form that posts to a URL and gets a new page) before JavaScript
    loads or when it fails, and JavaScript then improves it (pending UI, no reload,
    optimistic feedback). In React: `action` given a URL string is plain HTML; a
    function action needs JavaScript in a client-only app, because the server-rendered
    or not-yet-hydrated form has nothing to post to. With server rendering and Server
    Functions (Chapter 3.6), React can render a real post target so the form works before
    hydration, and `permalink` (2.8.3) tells the browser where to go. Shown for real:
    `renderToString` of a form with a function action (react-dom/server) prints the
    placeholder `action` attribute (the probe saw `javascript:throw new Error('A React
    form was unexpectedly submitted...')` in the client DOM; the writer prints the
    server string and quotes only what it shows); a URL action prints the URL. The
    Acme SPA (Vite, client-only) therefore does not get progressive enhancement; Part 03
    does (opinion on when it matters: public, high-traffic or low-connectivity forms;
    staff tools less so, with reason).
- Smallest example: a `SubmitButton` child using `useFormStatus` that shows
  "Placing..." and `disabled` while the parent form's action is pending; real output
  per render.
- Realistic: the same button reused by two Acme forms (order note, checkout), plus a
  pending summary that reads `data.get("customer")` ("Placing order for Ada...").
- What-if variations (real output): (a) `useFormStatus` called in the component that
  renders the `<form>`: `pending` stays false (this is also the mistake); (b) a form
  submitted through `onSubmit` + `startTransition` instead of `action`: the writer runs
  it and reports whether `pending` is true (react.dev says `pending` covers "a
  Transition from onSubmit"; state only the observed result); (c) the server-rendered
  HTML of a function action vs a URL action (progressive-enhancement output above).
- Steps 7-9: mistake: what-if (a) with the fix (move the hook into a child). Real-app
  diagnosis: the button never disables; React DevTools is not named unless verified that
  day; a render log in the child. Trade-offs: useFormStatus (no props, any depth, only
  for a parent form) vs `isPending` from useActionState passed as a prop (the form's
  own component) vs `useTransition` for non-form actions. `disabled` while pending is
  UX, not a guarantee (Section 2.6.5's same-task gap applies; the clinic shows it with
  forms). Performance: only components that call the hook re-render on status changes.
  Security: progressive enhancement means the server must validate and authorize every
  post, since a no-JavaScript submission skips client code entirely (Part 08 forward
  reference). Testing: hold the action's promise to assert the pending button, then
  release.
- Terms defined: useFormStatus; progressive enhancement.
- Examples: examples/2.8/submit-button.tsx (smallest; what-if a), examples/2.8/
  pending-summary.tsx (realistic), examples/2.8/onsubmit-status.tsx (what-if b),
  examples/2.8/server-form-html.tsx (what-if c; react-dom/server, no dom.ts needed).
- Must avoid: `"use server"`, Server Components, Next.js code; accessibility attributes
  beyond `<label>` (Chapter 2.11).

### 2.8.5 Optimistic UI with useOptimistic

- Motivation: the checkout's two-second gap: the clerk should see the order as placed
  at once, and see it disappear if the server refuses, without writing the snapshot and
  rollback code of Section 2.6.5 for a value only this form shows.
- Intuition: a pencil note over a printed timetable: you pencil in the change while the
  office confirms; when the new printed sheet arrives (the Action ends), the pencil is
  erased automatically, whether the sheet shows your change or not.
- Definitions and internals:
  - **useOptimistic** (defined here): `const [optimistic, setOptimistic] =
    useOptimistic(value, reducer?)` from react. `optimistic` equals `value` unless an
    Action is pending, in which case it is what `setOptimistic` (a value, an updater, or
    the reducer's result) produced. The setter must be called inside an Action
    (startTransition, an Action prop, or a useActionState reducer action); outside one,
    React warns "An optimistic state update occurred outside a transition or action..."
    and the value shows briefly then reverts (real output, probe 2026-11-24: renders
    `x`, warning, `y`, `x`). When the Action ends, React renders with the current
    `value` in the same render: success converges on the new real value, failure shows
    the old one (probe: list `a`, `a,b` during the Action, `a` after it threw, error
    boundary fallback shown). With a reducer, React re-runs it if `value` changes while
    pending (react.dev); an updater sees only the state at the transition's start.
    Typed in @types/react 19.3.0 with two overloads (with and without reducer).
  - Relation to Section 2.6.5 (comparison, not re-teaching): TanStack Query's
    optimistic update writes the shared cache (every reader sees it), needs
    cancelQueries, a snapshot, rollback and invalidation, and survives until you
    reconcile it; its "variables" way renders from the pending mutation in one
    component. useOptimistic is the React-level form of the variables way: local to one
    component, tied to the Action's lifetime, no rollback code, no cache. A table:
    scope, lifetime, rollback, overlapping writes (Section 2.6.5's overlap problem does
    not arise for the overlay, but the shared list still needs the cache way), works
    without TanStack Query. One comparison table is allowed (comparison).
- Smallest example: a like counter with `setOptimistic((n) => n + 1)` inside a form
  action; real render log for success and for failure.
- Realistic: Acme order notes list: a new note appears at once marked "Sending..."
  using the reducer form, the action awaits `fake-api` and then updates the real list
  (state set in the same Action; the after-`await` caveat: wrap in `startTransition`
  if react.dev still requires it; run both and report); on `failNext(1)` the note
  disappears and an error message is returned through useActionState (no error
  boundary).
- What-if variations (real output): (a) setter called outside an Action (the warning
  and the flash); (b) the action throws: optimistic value reverts and the boundary
  catches; (c) the base list changes while pending (another note arrives): the reducer
  form re-applies the optimistic note on top of the new list (run and report; react.dev
  says it re-runs).
- Steps 7-9: mistake: the real state is never updated on success, so the optimistic item
  vanishes when the Action ends (real output: `a,b` then `a`); fix: update the real
  state (or invalidate the query) before the Action ends. Second (short): what-if (a).
  Real-app diagnosis: the item "blinks" away at the end of the request; a render log
  with `optimistic !== value`. Trade-offs: useOptimistic vs the cache way (Section
  2.6.5) vs no optimism (I recommend optimism only for writes that almost always
  succeed and are cheap to undo, never for payments or irreversible actions without a
  clear "pending" marker, with reason; the Acme checkout shows "Placing..." in a
  pending style, not a fake order number). Performance: one extra render per
  optimistic change; no network cost. Security: optimistic UI must never show data the
  server has not confirmed as final (no invented order ids or prices; use the cart's
  estimate labelled as an estimate, as Section 2.6.7 did). Testing: hold the request,
  assert the optimistic marker, release, assert the confirmed state; and the failure
  path.
- Terms defined: useOptimistic.
- Examples: examples/2.8/optimistic-like.tsx (smallest; what-if b),
  examples/2.8/optimistic-notes.tsx (realistic; what-if c),
  examples/2.8/optimistic-outside.tsx (what-if a), examples/2.8/optimistic-vanish.tsx
  (mistake).
- Must avoid: re-teaching cancelQueries/snapshot/rollback (cite Section 2.6.5); Zod.

### 2.8.6 Schema validation with Zod and Standard Schema

- Motivation: the scenario's drift: the client accepted a note the server rejected, and
  hand-written `if`s (2.8.3) grow with every field; FormData values are all strings, so
  "3" must become 3 before any rule applies.
- Intuition: a customs declaration form with printed rules: the same printed rules are
  used at the counter (client, for a quick check) and at the border (server, the check
  that counts); a universal plug adapter (Standard Schema) lets any border post read
  any country's rule sheet.
- Install (first section whose examples import zod): from the repository root,
  `npm install -E -D zod@4.6.7`; show the command and its real output (npm's install
  warnings, if any, shown as is). Record in decisions.md; update the Zod row in
  course/versions.md ("Standard Schema V1 and Standard JSON Schema implemented in 4.6.7,
  verified 2026-11-24; installed in root devDependencies").
- Refresher (one paragraph, "see Chapter 1.12"): a Zod schema describes a shape and
  checks unknown input at run time; `safeParse` returns `{ success, data }` or
  `{ success: false, error }`; `z.output<typeof schema>` (or `z.infer`) gives the
  TypeScript type, so the type and the check cannot drift.
- Definitions and internals:
  - Form-specific Zod (not new glossary terms): `z.coerce.number()` for FormData
    strings (coercion glossed), `.trim()`, `z.email()` (Zod 4 top-level format; real
    output), optional fields as empty strings (`""` from an empty input is not
    `undefined`; the writer shows the real result and the chosen fix, for example
    `z.string().trim().max(200)` accepting "" or a preprocess to `undefined`, recorded in
    decisions.md); issues and `path`; `z.flattenError(error)` gives
    `{ formErrors, fieldErrors }` for flat forms (zod.dev error formatting; probe
    2026-11-24: `fieldErrors: { qty: ["Too small: expected number to be >=1"], email:
    ["Invalid email address"] }`); `z.treeifyError` named for nested forms;
    `z.formatError` deprecated (zod.dev; do not use).
  - **schema validation in forms (Standard Schema)** (defined here; glossary rows
    "schema validation in forms" and "Standard Schema"): validating a form's raw values
    against one declarative schema that both coerces them into typed data and returns
    per-field messages, ideally the same schema the server uses. **Standard Schema**:
    a small common TypeScript interface (spec 1.x, @standard-schema/spec 1.1.0, latest
    on npm, published 2025-12-15) that validation libraries implement on a
    `"~standard"` property: `version: 1`, `vendor`, `validate(value)` returning
    `{ value }` or `{ issues }` (sync or a promise), and optional `types`; 1.1.0 also
    defines Standard JSON Schema (`"~standard".jsonSchema` with `input`/`output`
    converters). Zod 4.6.7 implements both (checked 2026-11-24: zod's
    `v4/core/standard-schema.d.ts` declares `StandardSchemaV1` and
    `StandardJSONSchemaV1`; a schema's `"~standard"` keys are `validate`, `vendor`
    ("zod"), `version` (1), `jsonSchema`). Valibot and ArkType are named as other
    implementers only (writer verifies on standardschema.dev or their docs that day, or
    omits the names). Why it matters: a form helper written against the interface
    (examples/2.8/standard-schema.ts + a `validateForm(schema, formData)` helper) works
    with any implementing library, which is how form and router libraries accept
    schemas.
- Smallest example: a checkout-like schema `safeParse`d from `Object.fromEntries(
  formData)`; real output for valid and invalid input (`z.flattenError`).
- Realistic: `validateForm(schema, formData)` written against the Standard Schema
  interface, returning `{ ok: true, data }` or `{ ok: false, fieldErrors }` built from
  `issues[].path`; used inside a useActionState action (2.8.3) to return `invalid` with
  values and per-field messages; real output of a full submit.
- What-if variations (real output): (a) an async refinement makes `validate` return a
  promise: the helper must `await` it (show that `"~standard".validate` returns a
  Promise; the writer picks a check that does, for example `.refine(async ...)`, and
  shows the real result); (b) a field left empty: `""` vs `undefined` behavior; (c) the
  same schema run "on the server" (the fake API, a function in the example, imports
  the schema) rejecting input that skipped the client.
- Steps 7-9: mistake: `z.number()` on a FormData value: every submission fails with an
  "expected number, received string" issue (real output); fix: `z.coerce.number()`
  (and its own pitfall: `""` coerces to 0, so the min rule is what catches it; show
  it). Second (short, broken/ file): using the parsed type before checking `success`
  (real tsc error, for example accessing `result.data.qty` without narrowing; writer
  picks one that produces a real error). Real-app diagnosis: log `[...formData]` and
  the issues array. Trade-offs: schema library vs hand-written guards (the lab's
  client.ts type guards from Section 2.6.7 stay; one opinion on when each fits); Zod's
  size in the client bundle (zod/mini named; measured only if the writer runs a build,
  otherwise one sentence, "Chapter 2.10 measures bundles"); HTML constraint attributes
  (`required`, `type="email"`, `maxLength`) as a first, non-authoritative layer that
  blocks `requestSubmit` in a browser (the writer checks whether happy-dom enforces
  constraint validation on requestSubmit and states only the observed result).
  Performance: validate on submit, not per keystroke, unless the field needs it.
  Security: client validation is UX; the server validates again with the same schema
  (Chapter 3.6 forward reference for Server Actions, Part 08 for input validation).
  Testing: unit-test the schema without React (node:test, table of inputs).
- Terms defined: schema validation in forms; Standard Schema.
- Examples: examples/2.8/standard-schema.ts (types), examples/2.8/validate-form.ts
  (helper, no JSX), examples/2.8/checkout-schema.ts (shared schema),
  examples/2.8/parse-formdata.tsx (smallest; what-if b; may be .ts),
  examples/2.8/validated-action.tsx (realistic; what-if c), examples/2.8/
  async-refine.ts (what-if a), examples/2.8/number-mistake.ts (mistake),
  examples/2.8/broken/<file>.ts (+ broken/tsconfig.json).
- Must avoid: re-teaching Zod basics (Chapter 1.12), `"use server"`, aria attributes for
  errors (Chapter 2.11), React Hook Form or TanStack Form code (may name them as
  libraries that accept Standard Schema only if verified that day).

### 2.8.7 Guided lab: a validated checkout form with optimistic feedback

- Steps (details in section 3): (1) install zod in acme-orders: from acme-orders/,
  `npm install -E zod@4.6.7` (dependencies; real output); (2) web/src/checkout/schema.ts
  (checkout schema: customer, e-mail, optional note; coercion where needed) and
  web/src/checkout/validate.ts (Standard Schema types and `validateForm`), with
  schema.test.ts; (3) fake server and client: `OrderInput` gains `customer` (and
  `email`, `note` if stored; writer decides and records), the fake server validates the
  body with the same `checkoutSchema` (400 with a message and field errors) and stores
  the customer instead of "Counter sale"; tests extended; (4) web/src/checkout/
  CheckoutForm.tsx: uncontrolled fields with labels, `useActionState` whose action
  validates, sets the optimistic "Placing order for <customer>..." summary with
  `useOptimistic`, calls `usePlaceOrder().mutateAsync` (the shared cache's optimistic
  row from Section 2.6.7 stays, so the order history updates too), clears the cart
  through an `onPlaced` callback, and returns `placed` with the server's order id,
  `invalid` with values and field errors, or `failed` with the server's message;
  `SubmitButton` with `useFormStatus`; a synchronous ref guard against a second
  submission in the same task (Section 2.6.5; clinic case 1 shows why); (5) Cart.tsx
  renders `<CheckoutForm>` in place of the "Place order" button; (6) CheckoutForm.test.tsx
  and Cart.test.tsx updated; (7) `npm test`, `npm run typecheck`, `npm run build:web`
  (real output; hashes, sizes, durations vary, say so); how to see pending and
  optimistic UI in `npm run dev:web` (latency 400 ms, failure rate 0.1 in main.tsx).
- Security paragraph: the server validates with the same schema and never trusts client
  totals (Section 2.6.7); the optimistic summary shows no invented order id; returned
  state holds only what the user typed and the server's public message.
- Terms defined: none.
- Must avoid: Zustand (2.9), memo (2.10), aria attributes and focus management for
  errors (2.11), `"use server"`.

### 2.8.8 Common mistakes and debugging clinic

- New material only (core sections own: form.submit(), missing name, reset wiping
  input, dispatch outside a transition, useFormStatus in the form's own component,
  optimistic value vanishing, setter outside an Action, `z.number()` on FormData). Each
  with broken code, real output, symptom, diagnosis, fix:
  1. Double submit with a form Action: two clicks in one task queue two calls, both
     place an order, although the button uses `useFormStatus().pending` (real output:
     placeOrder calls 2); fix: the ref guard of Section 2.6.5 inside the action path (or
     reading the queued previous state if the writer's probe shows that a "placed"
     result blocks the second call); real output 1. The writer probes both fixes and
     records which one the lab uses.
  2. Reading state right after an `await` in an action with a plain `setState` that is
     not marked as a transition (Section 2.7.4 caveat): the writer reproduces the
     visible symptom headlessly if possible (for example `isPending` false while a
     spinner state is still shown, or an intermediate render); otherwise replace with:
     an action that catches every error and returns `failed`, hiding a programming bug
     (a TypeError) that should reach the error boundary; fix: catch only `ApiError`.
  3. Validation messages keyed by array index instead of field path, so the wrong field
     shows the message after one field becomes valid (real output); fix: key by
     `issue.path.join(".")` (or flattenError).
  4. Debugging method: log FormData entries and `previousState` at the top of the
     action; distinct texts for idle/pending/optimistic; Network panel for duplicate
     POSTs; React DevTools named only if verified that day.
- Examples: examples/2.8/clinic-double-submit.tsx, examples/2.8/clinic-<case-2>.tsx,
  examples/2.8/clinic-error-keys.tsx.
- Terms defined: none.

### 2.8.9 Exercises

- Six exercises, two per tier, in prose inside `::: exercise` callouts (no code or
  output in the section); solutions in 2.8.13, files in examples/2.8/solutions/
  (self-contained; client files start with `import "../dom.ts";`; may import
  `../fake-api.ts`, `../standard-schema.ts`, `../validate-form.ts`):
  - Guided 1: a newsletter form with a function action that reads the e-mail from
    FormData and prints it; the field is empty afterwards (ex-newsletter.tsx).
  - Guided 2: a SubmitButton with useFormStatus that shows "Saving..." and is disabled
    while pending; print the button per render (ex-submit-button.tsx).
  - Independent 1: an address form with useActionState that returns field errors and
    keeps the typed values after an invalid submit (ex-address-form.tsx).
  - Independent 2: a node:test test for a Zod schema of the address form, table-driven,
    including coercion and empty optional fields (ex-address-schema.ts,
    ex-address-schema.test.ts).
  - Challenge 1: an optimistic "mark order shipped" toggle per row with useOptimistic
    and a reducer, where a failure reverts only that row and shows an error
    (ex-optimistic-ship.tsx; probe the design before writing the exercise).
  - Challenge 2: a `validateForm` that accepts any Standard Schema, including an async
    one, with a test using a hand-written schema object (no library) to prove it is
    library-independent (ex-standard-validate.ts, ex-standard-validate.test.ts).
- Exercise solution notes for 2.8.13 are recorded in this plan by the 2.8.9 writer
  (each solution probed with a throwaway run).

### 2.8.10 Interview questions

- 10 questions in `::: interview` callouts: a bold numbered question, a model answer of
  80-100 words, and one follow-up question; follow-up answers (2-3 sentences) in 2.8.13.
  Ceiling 1,050 prose words. Questions:
  1. What is an Action in React 19, and what does React do for you when a form's
     `action` is a function?
  2. Controlled vs uncontrolled inputs with form actions: which do you choose and why?
     What does the automatic reset change?
  3. Walk through useActionState: arguments, return values, and what happens when two
     submissions overlap.
  4. Where should validation errors go: returned state or thrown errors? Why?
  5. What does useFormStatus read, and why does it not work in the component that
     renders the form?
  6. What is progressive enhancement, and what does a client-only React app lose?
  7. How does useOptimistic decide what to show, and when does the optimistic value
     disappear?
  8. useOptimistic vs a TanStack Query optimistic update: when do you use which?
  9. Why validate with a shared schema, and what is Standard Schema for?
  10. How do you prevent a duplicate order from a double click, and where does each
      layer (UI, client guard, server) fit?
- No examples; answers cite the chapter's example files by name. Follow-up notes for
  2.8.13 are recorded in this plan under "Interview follow-up notes".

### 2.8.11 Self-check quiz

- 9 numbered short-answer questions, no answers here. 3 "what does this print"
  questions with code in examples/2.8/quiz/ (an uncontrolled and a controlled field
  after a successful action; a useActionState log for two queued submissions where the
  first returns an error; a useOptimistic render log when the action fails), shown
  without output; real output and answer notes recorded in this plan under "Quiz answer
  notes".

### 2.8.12 Summary, cheat sheet and further reading

- Summary paragraph of 2.8.2-2.8.7. Cheat sheet: one runnable, type-checked file
  examples/2.8/cheat-sheet.tsx whose comments state the rules, with real output (same
  format as 2.7.13).
- Further reading (fetch each on the day of writing; list only pages that load; at most
  five bullets): react.dev references useActionState, useOptimistic, useFormStatus,
  `<form>`, requestFormReset, startTransition (Actions); react.dev blog "React 19" (Actions)
  and "React 19.3"; zod.dev (basics, error formatting); standardschema.dev (URLs in
  section 6).

### 2.8.13 Answer Key

- 700-770 prose words: 9 quiz answers with explanations (quiz files re-run, output must
  match the plan notes), all six exercise solutions with real output (files in
  examples/2.8/solutions/), 10 interview follow-up answers of 2-3 sentences each.
  Insert code and output by script from the files and real runs.

## 2. Terms

Owned by this chapter (part-02.md section 3), with the defining section:

| Term | Section |
| --- | --- |
| Action (React sense) | 2.8.2 |
| form action prop (`<form action>`, formAction) | 2.8.2 |
| useActionState | 2.8.3 |
| useFormStatus | 2.8.4 |
| progressive enhancement | 2.8.4 |
| useOptimistic | 2.8.5 |
| schema validation in forms | 2.8.6 |
| Standard Schema | 2.8.6 |

Additional glossary rows allowed (API terms, writer decides and logs): requestFormReset
(2.8.2). Glossed inline, no rows: FormData, submitter, Server Function, schema,
coercion, issue, automatic form reset.

Allowed earlier mentions used here (forward references, one sentence each): Server
Actions, Server Functions, `"use server"`, `permalink` behavior (Chapter 3.6); Server
Components and server rendering (Part 03); accessible error messages, aria attributes,
focus management (Chapter 2.11); bundle measurement (Chapter 2.10); input validation and
authorization on the server (Part 08); idempotency keys (Part 07); Zustand (Chapter
2.9, not needed). Not used or named at all: `"use server"` in code, `useFormState` beyond
the version note, `unstable_` APIs, memo/useMemo/useCallback code.

Cross-references: Sections 2.3.4 (reducer, action in the reducer sense), 2.3.5
(controlled vs uncontrolled), 2.4.4 (refs), 2.5.2 (prop drilling), 2.5.3 (use(context)),
2.6.5 (mutation, optimistic update, double submit, ref guard), 2.6.7 (lab fake server,
usePlaceOrder, client totals not trusted), 2.7.3 (error boundary), 2.7.4 (transition,
startTransition, after-`await` caveat, the Action mention). Other Parts, chapter level:
1.6 (promises), 1.7 (errors), 1.12 (Zod), Chapter 3.6, Part 03, Part 07, Part 08,
Chapter 2.10, Chapter 2.11.

## 3. Lab

Matches part-02.md section 6, row 2.8 (creates web/src/checkout/CheckoutForm.tsx,
web/src/checkout/schema.ts + tests; needs 2.6 and 2.7). Needs from earlier chapters:
fake-server.ts (`createFakeServer`, `placeOrder` validating lines, `failNext`,
`requests`, demoSeed, COUNTER_CUSTOMER), client.ts (`createApiClient`, `ApiError`,
`OrderInput`), queries.ts (`usePlaceOrder` with the cache optimistic row and
invalidation, `PlaceOrderVariables` with `estimatedTotal`), ApiContext.tsx, Cart.tsx
(the "Place order" button and `cleared` action), cartReducer.ts (`cartTotals`),
TenantContext.tsx (`useTenant`, `useFormatMoney`), ErrorBoundary.tsx, web/test/query.tsx
(`withQuery`, `waitFor`, `holdWrites`), web/test/render.tsx (StrictMode `render`,
`click`, `type`), main.tsx (latency 400 ms, failureRate 0.1).

Install plan (exact pins, `-E`): zod 4.6.7 has no dependencies (npm registry,
2026-11-24).
- Section 2.8.6: repository root devDependencies, `npm install -E -D zod@4.6.7` (first
  section whose examples import zod). acme-orders/ untouched.
- Section 2.8.7: acme-orders dependencies (runtime code in the web app),
  from acme-orders/ `npm install -E zod@4.6.7`.
Both commands and their real output are shown in those sections and logged in
decisions.md.

Creates in acme-orders/web/:
- src/checkout/schema.ts: `checkoutSchema` (Zod 4: `customer` trimmed 2-80 characters,
  `email` via `z.email()`, `note` optional, at most 200 characters; empty-string
  handling as decided in 2.8.6) and `type CheckoutInput = z.output<typeof
  checkoutSchema>`. Imported by both CheckoutForm and the fake server (one schema).
- src/checkout/validate.ts (lab addition): the Standard Schema V1 consumer types (as in
  examples/2.8/standard-schema.ts) and `validateForm(schema, formData)` returning
  `{ ok: true, data }` or `{ ok: false, fieldErrors }`; awaits async `validate`.
- src/checkout/schema.test.ts: table-driven valid/invalid inputs, coercion, empty
  optional note, field paths; `validateForm` with the Zod schema and with a hand-written
  Standard Schema object.
- src/checkout/CheckoutForm.tsx: props `lines`, `estimatedTotal`, `onPlaced`; a form
  with labelled uncontrolled fields (`defaultValue` from the returned `values`);
  `useActionState<CheckoutState, FormData>` with a discriminated union state (`idle`,
  `invalid`, `failed`, `placed`); the action validates with `validateForm`, then
  `setOptimistic` ("Placing order for <customer>..."), then
  `await placeOrder.mutateAsync({ customer, lines, estimatedTotal })`; on success calls
  `onPlaced()` and returns `placed` with the server's id; `ApiError` becomes `failed`
  with its message; other errors are rethrown to the error boundary. A ref guard skips a
  second submission while one is in flight (Section 2.6.5; reset when the action
  settles). `SubmitButton` child with `useFormStatus` ("Placing..." and disabled while
  pending). Field errors rendered as text after each field (aria: Chapter 2.11).
- src/checkout/CheckoutForm.test.tsx: invalid submit shows field errors and keeps typed
  values; valid submit shows the optimistic summary and pending button while the write
  is held (`holdWrites`), then "Order <id> placed" and the cart cleared; a server 400
  or `failNext` shows the message, reverts the optimistic summary, keeps the cart; a
  double click places one order (request log).

Changes in acme-orders/web/ (additive; existing tests keep their assertions where
behavior is unchanged, and the text states what changed):
- src/api/client.ts: `OrderInput` gains `customer` (and `email`/`note` if the writer
  stores them; recorded); client.test.ts gains a case.
- src/api/fake-server.ts: validates the POST body's customer fields with
  `checkoutSchema` (400 with the first message or field errors; writer records the
  body shape) and stores `customer` on the order; the lines check stays as is;
  fake-server.test.ts gains cases (invalid customer rejected even when the client is
  bypassed). COUNTER_CUSTOMER kept only if an existing test still needs it.
- src/api/queries.ts: `PlaceOrderVariables` carries the customer; the optimistic row
  uses it instead of "Counter sale"; mutation logic otherwise unchanged.
- src/cart/Cart.tsx: renders `<CheckoutForm lines={...} estimatedTotal={...}
  onPlaced={() => dispatch({ type: "cleared" })} />` in place of the "Place order"
  button and its error paragraph; Cart.test.tsx's two place-order tests move to
  CheckoutForm.test.tsx or are adapted (writer records which).
- package.json and package-lock.json: zod 4.6.7 in dependencies.
- App.tsx, main.tsx: unchanged unless the writer needs a root `onCaughtError`; log it if
  so.

`npm test`, `npm run typecheck` and `npm run build:web` must pass in acme-orders/.

## 4. Word budget

6,600 prose words (Part plan target 6,500; course/decisions.md 2026-11-19 sets plan
targets near 6,600 with ~400 words of headroom under 7,000; 6,600 is within 10% of
6,500, so not a deviation). Core sections 2.8.2-2.8.6 total 3,000; interview 1,050 (10
questions, 80-100-word answers); Answer Key 700 (floor; ceiling 770). Per-section
budgets in section 1; they are ceilings.

## 5. Versions (`::: version` box in 2.8.1)

From course/versions.md: Node.js 26.13.1, TypeScript 6.0.3, React and react-dom 19.3.1,
@types/react and @types/react-dom 19.3.0, tsx 4.23.15,
@happy-dom/global-registrator 21.0.4, Vite 8.3.8 and @vitejs/plugin-react 6.3.0 (the
lab runs `npm run build:web`), @tanstack/react-query 5.108.0, Zod 4.6.7 (implements
Standard Schema V1; spec package @standard-schema/spec 1.1.0, not installed: its
consumer types are copied).

Version notes inside sections: React 19.3 `onReset` on automatic form reset and
`submitter` in submit events (2.8.2); React 19 `useFormState` renamed `useActionState`
(verify first) and 19.3 "action state" error wording (2.8.3); Zod 4 top-level formats
(`z.email()`), `z.flattenError`/`z.treeifyError`, deprecated `z.formatError` (2.8.6);
Standard Schema 1.1.0 adds Standard JSON Schema (2.8.6).

## 6. Verification notes

Checked on 2026-11-24 (Node 26.13.1, react 19.3.1, @types/react 19.3.0, happy-dom
21.0.4, all already installed at the root):

- react.dev pages fetched 2026-11-24:
  - https://react.dev/reference/react/useActionState: signature
    `[state, dispatchAction, isPending] = useActionState(reducerAction, initialState,
    permalink?)`; reducerAction `(previousState, actionPayload)`, sync or async, side
    effects allowed; form use passes FormData as the second argument; calls queued
    sequentially; must be called from an Action or startTransition, otherwise a
    development error; isPending; thrown error cancels queued calls and goes to the
    error boundary; return known errors as state; no built-in reset; not doubled in
    Strict Mode; stable dispatch identity; permalink for Server Functions and
    progressive enhancement; AbortController cancellation pattern with its warning.
    The page does not mention 19.3.
  - https://react.dev/reference/react/useOptimistic: `[optimisticState, setOptimistic]
    = useOptimistic(value, reducer?)`; equals `value` unless an Action is pending; setter
    must be called inside an Action (warning otherwise, brief flash); value and
    optimistic converge in the same render when the transition ends; on error the
    transition ends and `value` is shown; reducer re-runs when `value` changes while
    pending.
  - https://react.dev/reference/react-dom/hooks/useFormStatus: `{ pending, data,
    method, action }`; must be rendered inside a form; only a parent form's status.
  - https://react.dev/reference/react-dom/components/form: function action runs in a
    transition; FormData from named fields; uncontrolled fields reset when the function
    succeeds, including when it returns a validation error; `formAction` on buttons;
    submitter name/value included; POST regardless of method; errors to the error
    boundary; progressive enhancement with Server Functions; requestFormReset for
    manual submission.
  - https://react.dev/reference/react-dom/requestFormReset: `requestFormReset(form)`;
    for forms submitted by hand; outside a transition: development warning and an
    immediate reset; uncontrolled fields only; throws for a non-React form.
  - https://react.dev/blog/2026/09/09/react-19-3 changelog: "Fire `onReset` when React
    automatically resets a form after a Server Action" (#35176); "Include the
    `submitter` in `submit` events" (#35590); "Rename 'form state' to 'action state' in
    `useActionState` error messages" (#35790); bug fix "form status resetting when
    component state is updated" (#34075). No useOptimistic item.
- Typings (local): @types/react 19.3.0 `useActionState` overloads with and without a
  payload, return `[state, dispatch, isPending]`, `permalink?: string`; `useOptimistic`
  overloads with and without a reducer; `SubmitEvent` with `submitter: HTMLElement |
  null`; `onReset` on forms. @types/react-dom 19.3.0 `useFormStatus(): FormStatus`,
  `requestFormReset(form: HTMLFormElement): void`. react-dom 19.3.1 exports
  `requestFormReset`, `useFormStatus` and still `useFormState`.
- Zod and Standard Schema: npm lists zod 4.6.7 (published 2026-10-12; dist-tag latest
  4.6.7; no dependencies); versions.md row from 2026-11-18 is under 30 days old, pin
  kept. The 4.6.7 tarball (npm pack into the scratchpad, not installed in the repo)
  has `v4/core/standard-schema.d.ts` with `StandardSchemaV1` (`"~standard"`,
  `version: 1`, `validate` returning a result or a promise) and
  `StandardJSONSchemaV1`; the type is not exported from a public entry point. A Node
  run of the tarball: a `z.object` schema's `"~standard"` keys were `validate`,
  `vendor`, `version`, `jsonSchema`, with version 1 and vendor "zod"; `validate`
  returned `{ issues: [...] }` with `path` and `message`; `z.flattenError` gave
  `{ formErrors: [], fieldErrors: {...} }`; `z.treeifyError` exists.
  @standard-schema/spec: latest 1.1.0 (published 2025-12-15), whose index.d.ts defines
  StandardJSONSchemaV1. https://standardschema.dev/ (fetched): interface `"~standard"`
  with version 1, vendor, validate, types; Standard JSON Schema spec; copying the
  interface is allowed; published as @standard-schema/spec. The site does not list
  implementers on the fetched page. https://zod.dev/error-formatting (fetched):
  treeifyError, prettifyError, flattenError; formatError deprecated.
- Throwaway probe (examples/2.8-probe/, deleted; not quoted), React 19.3.1 in happy-dom
  21.0.4: `form.requestSubmit(button)` and `button.click()` both ran a function form
  action; FormData held the field and the submitter's `name`/`value`; onSubmit's native
  event had `submitter`; useActionState rendered `isPending true` with the old state,
  then the new state; `useFormStatus` in a child had `pending true` and `data` while
  pending; after the action the uncontrolled field was reset (also when the action
  returned a validation error) and `onReset` fired; a controlled field kept its value
  and an uncontrolled field went back to its `defaultValue`; two clicks in one task
  queued two calls that ran one after another; a useOptimistic list showed `a,b` during
  the Action and `a` after it threw, with the error boundary's fallback; setOptimistic
  outside a transition logged "An optimistic state update occurred outside a transition
  or action..." and showed `y` then `x`; `dispatchAction` outside a transition logged
  "An async function with useActionState was called outside of a transition..."; the
  committed form's `action` attribute was React's
  `javascript:throw new Error('A React form was unexpectedly submitted...')` guard.

Not verified yet (writers must check before relying on them):
- That a Zod 4.6.7 schema is assignable to the copied Standard Schema interface under
  the project's strict tsconfig (2.8.6).
- The synthetic `onSubmit` event's `e.submitter` at run time (typed; the probe read
  `e.nativeEvent.submitter`) (2.8.2).
- What `form.submit()` does headlessly (happy-dom and the `javascript:` guard) (2.8.2).
- `useFormStatus().pending` for an `onSubmit` + `startTransition` submission (2.8.4).
- `renderToString` output for a function action vs a URL action (2.8.4).
- Whether a changed `defaultValue` refills a field after the automatic reset, or a
  `key` is needed (2.8.3).
- Whether real state set after `await` inside an Action needs its own startTransition
  in React 19.3.1 for useOptimistic convergence (2.8.5) and the clinic case 2 symptom.
- The useOptimistic reducer re-run when `value` changes while pending (2.8.5 what-if c).
- Whether the queued previous state can serve as a double-submit guard, and how the
  closure of a queued call sees props (2.8.8 case 1).
- happy-dom constraint validation on `requestSubmit` (`required`, `type="email"`) (2.8.6).
- Zod's empty-string behavior for optional fields and `z.coerce.number()` on `""`
  (2.8.6; the probe showed only `"0"` failing `min(1)`).
- The React 19 blog's wording of the `useFormState` to `useActionState` rename (2.8.3).
- Libraries named as Standard Schema implementers or consumers (2.8.6).
- The further-reading URLs (fetch on the day of writing).

## 7. Notes recorded by section writers

(Exercise solution notes, interview follow-up notes and quiz answer notes are added
here by the 2.8.9, 2.8.10 and 2.8.11 writers.)

### Exercise solution notes (2.8.9; each probed with a throwaway run, 2026-11-24)

- ex-newsletter.tsx: `<form action={subscribe}>`, subscribe reads `formData.get("email")`
  after `sleep(20)`; set `input.value`, click inside act; probe printed
  "subscribed: ada@example.com", then `field afterwards: ""` (automatic reset).
- ex-submit-button.tsx: SubmitButton child of the form, `useFormStatus().pending`, logs
  label and disabled per render; probe: "Save false", "Saving... true", "Save false".
- ex-address-form.tsx: useActionState with state `{ values, errors, saved }`, Zod
  schema inline (street, city, postalCode `/^\d{5}$/`), `z.flattenError(...).fieldErrors`,
  inputs `defaultValue={state.values[n] ?? ""}`; probe: invalid submit kept "Main St 1"
  and "123" with "Enter the city. | Use five digits."; valid submit cleared and "Saved.".
- ex-address-schema.ts + .test.ts: street min 1, line2 `trim().max(60)`, postalCode
  regex, floor `z.coerce.number().int().min(0).max(200)`; table of 6 cases (empty line2
  ok, "3" -> 3, "abc" fails, "" -> 0 passes (teach the coercion pitfall), short postal
  code and blank street fail); probe: 6 pass.
- ex-optimistic-ship.tsx: orders from `api.getOrders("acme-us")` passed as props;
  `useOptimistic(orders, (current, id) => map to shipped)`; one form per row with a
  hidden id; local `shipOrder(id)` (sleep 50, throws for A-1002); success and error
  states set in `startTransition` after the await; errors keyed by id. Probe, both
  clicked together: "placed, placed" -> "shipped, shipped" -> "A-1001 shipped, A-1002
  placed (Not shipped: carrier unavailable)". Solution must also render the error text.
- ex-standard-validate.ts + .test.ts: `validateForm(schema: StandardSchemaV1<unknown,T>,
  formData)` awaits `validate`, maps the first path segment (key or `{ key }`, else
  "_form") to messages; test uses a hand-written async schema (vendor "hand-written",
  "ada" taken, issue path `[{ key: "name" }]`); probe: 2 pass. typecheck:examples
  passed with all probe files present.

### Interview follow-up notes (2.8.10 writer, 2026-11-24)

Every example cited in 2.8.10 was re-run with Node 26.13.1 on 2026-11-24 (22 runs of
2.8.2-2.8.8 examples); outputs matched the book sections. optimistic-outside.tsx writes
its warning to stderr, so its output matches only with `2>&1 | fold -s -w 90`, which
2.8.5's command line omits (left for the chapter review). 2.8.13 writes each answer in
2-3 sentences; no new example files are needed.

1. `onSubmit` is still right when the decision must be synchronous: `preventDefault`,
   a conditional submit, or a guard (manual-reset.tsx: the blank query started no
   Action; the lab's double-click guard). Start the Action yourself with
   `startTransition` and call `requestFormReset(form)` inside it; the field cleared
   only when the Action ended. Without it nothing resets (onsubmit-status.tsx kept "3").
2. Yes, in React 19.3.1: the reset uses the `defaultValue` of the new render, so
   order-action.tsx's invalid attempt kept "A" and "0" and validated-action.tsx refilled
   "0"; no `key` was needed. A `key` change (2.8.3) is the tool for a full reset.
3. Ignore submissions while one is in flight with a ref guard in `onSubmit`, or use
   react.dev's `AbortController` pattern so a new call aborts the previous request
   (2.8.3 trade-offs, Chapter 1.7). Aborting does not undo a change the server already
   made, so the server must tolerate it (Part 07).
4. In the lab, an `ApiError` (400 or 503) becomes the `failed` state carrying the
   server's public message, rendered in the form; the fake server answers 400 with
   the first issue's message (2.8.7). Only public text belongs in state, because state
   is rendered (2.8.3 security).
5. A child of the form calls `useFormStatus()` and reads `data`: pending-summary.tsx's
   PendingSummary showed "Placing order for Ada..." while pending. It works only below
   that form, and `data` is null when idle.
6. Validate and authorize everything itself, because no client code ran (Part 08), and
   answer with a page (a result or a redirect), since there is no React to render the
   state; with Server Functions, `permalink` names that page (Chapter 3.6).
7. Outside an Action nothing is pending, so `optimistic` falls back to `value` at once:
   optimistic-outside.tsx logged "An optimistic state update occurred outside a
   transition or action..." and rendered open, closed, open: a flash. Inside an Action
   the overlay lasts until the Action ends.
8. A pending style from `isPending` ("Placing...") and the estimated total labelled as
   an estimate, never an invented order id or a confirmed price (2.8.5 trade-offs, the
   lab's summary); show "placed" only with the server's id.
9. An async refinement makes `validate` return a promise and `safeParse` throw
   "Encountered Promise during synchronous parse. Use .parseAsync() instead."
   (async-refine.ts); use `safeParseAsync` or validate-form.ts, which awaits. Run it on
   submit, and the server checks again, since the answer may change before the write.
10. State holds only values returned by finished calls, never "in flight": in
    order-action.tsx (a) the queued second call saw `placed A-1004` (2.8.3), so there
    is no `placing` status to test.

### Quiz answer notes (2.8.11 writer, 2026-11-24)

Code questions were run from the repository root with Node 26.13.1, React 19.3.1 and
happy-dom 21.0.4 (three runs each, identical); the output below is real (2.8.13 re-runs
them and pastes it with the command line). Each container is appended to
`document.body`: a probe with a detached container ran no Action on `button.click()`.

1. Code: examples/2.8/quiz/q1-reset.tsx. Real output:
   ```text
   $ node --import tsx examples/2.8/quiz/q1-reset.tsx
   saved: Grace x 3
   after: customer "Grace", qty "1"
   ```
   Intended answer: the Action got both edited values, then the controlled field kept
   "Grace" and the uncontrolled field went back to its `defaultValue` "1".
   Explanation: the automatic reset after an Action that does not throw touches only
   uncontrolled fields; React state still says "Grace" (2.8.2, first-action.tsx).
2. Save draft runs `saveDraft`; the other button runs the form's `action`, because
   `formAction` overrides it only for its own button. One function tells buttons apart
   by giving them `name`/`value`: FormData includes the submitter's pair (2.8.2,
   note-form.tsx).
3. Code: examples/2.8/quiz/q3-queue.tsx. Real output:
   ```text
   $ node --import tsx examples/2.8/quiz/q3-queue.tsx
   action: previous idle, customer "A"
   action: previous invalid, customer "Ada"
   screen: placed A-1003
   ```
   Intended answer: the second submission waits for the first and receives its
   returned state `invalid` as `previous`, with "Ada" (FormData is built at submit).
   Explanation: useActionState queues dispatches and runs them in order, each getting
   the previous call's result; the error is just state, so the queue continues and the
   final state is the second result (2.8.3, order-action.tsx (a)).
4. useFormStatus reads the nearest parent `<form>`; the component that renders the form
   is not inside it, so it always gets `pending: false`. Fix: move the hook into a child
   rendered inside the form, such as a SubmitButton (2.8.4, submit-button.tsx).
5. Code: examples/2.8/quiz/q5-optimistic.tsx. Real output:
   ```text
   $ node --import tsx examples/2.8/quiz/q5-optimistic.tsx
   render: shown placed, status placed
   render: shown shipped, status placed
   render: shown placed, status placed, not shipped
   ```
   Intended answer: three renders: placed, then optimistic "shipped" while the Action
   runs, then "placed" again together with the error in one render.
   Explanation: the optimistic value shows only while the Action is pending; when it
   ends, `shown` falls back to `status`, which never changed, and the error update set
   in `startTransition` commits in the same render (2.8.5, optimistic-notes.tsx).
6. `form.submit()` fires no submit event, so React never sees the submission; the
   browser follows React's guard `javascript:` action, which throws. Call
   `form.requestSubmit(button)` (2.8.2, form-submit-mistake.tsx).
7. Every FormData value is a string (or a File), so `z.number()` reports "expected
   number, received string". `z.coerce.number()` runs `Number("")`, which is 0, so an
   empty field passes unless a rule such as `min(1)` rejects it (2.8.6,
   number-mistake.ts).
8. Any schema from any library that implements the `"~standard"` interface (Zod 4.6.7
   among them), so the code does not depend on one library. `validate` may return a
   promise (an async rule), so the result must be awaited (2.8.6, validate-form.ts,
   async-refine.ts).
9. React's inline script queues the submission and hydration replays it, so the Action
   runs once React loads (2.8.4, form-replay.tsx). Without JavaScript the form's
   `javascript:` placeholder posts nowhere, so nothing reaches a server; Server
   Functions (Chapter 3.6) give the form a real target.
