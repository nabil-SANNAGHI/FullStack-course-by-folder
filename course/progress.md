# Progress

Next: 2.6.5

Statuses: not started | planned (chapter plan approved) | in progress | drafted
(written, review has open items) | complete (written and chapter review passed).
Update this file at the end of every writing session.

## Section log

| Date | Section | File | Notes |
| --- | --- | --- | --- |
| 2026-11-18 | 2.1.1 | book/02-react/2.1.01-why-this-matters.md | Chapter heading, version box, scenario, objectives, prerequisites; 495 prose words (budget 400); no terms, no examples |
| 2026-11-18 | 2.1.2 | book/02-react/2.1.02-components-and-elements.md | Core: components and React elements; 564 prose words (budget 600); examples element-object.tsx, first-component.tsx; terms: component (function component), React element |
| 2026-11-18 | 2.1.3 | book/02-react/2.1.03-jsx-and-the-transform.md | Core: JSX, the automatic JSX transform, expressions, conditions, lists, the `0` pitfall, escaping; 699 prose words (budget 700); examples jsx-runtime.tsx, jsx-expressions.tsx, jsx-escaping.tsx; terms: JSX, JSX transform, JSX escaping of text |
| 2026-11-18 | 2.1.4 | book/02-react/2.1.04-props-and-children.md | Core: props, typing, destructuring and defaults, read-only props (dev freeze vs production), children and ReactNode; 649 prose words (budget 600); examples props-children.tsx, props-readonly.tsx (also run with NODE_ENV=production); terms: props, children prop |
| 2026-11-18 | 2.1.5 | book/02-react/2.1.05-rendering-and-the-root.md | Core: trigger, render, commit; createRoot and root.render; re-render keeps the same DOM node; server vs client output and hydration (term only); Figure 2.1.1; 760 prose words (budget 700); examples render-commit.tsx, server-vs-client.tsx; terms: rendering, render phase, commit phase, root (createRoot), hydration |
| 2026-11-18 | 2.1.6 | book/02-react/2.1.06-pure-rendering-strict-mode.md | Core: side effects, pure rendering, local mutation, Strict Mode double render (dev only, shown with NODE_ENV=production), fix from props; 626 prose words (budget 600); examples impure-render.tsx (also run with NODE_ENV=production), pure-render.tsx; terms: side effect, pure rendering (idempotent components), Strict Mode |
| 2026-11-18 | 2.1.7 | book/02-react/2.1.07-lab-app-shell-catalog.md | Lab: Vite 8 + React app shell and static catalog in acme-orders/web/ (money.ts, ProductCard, ProductList, App, main.tsx, render helper, 5 web tests); 688 prose words (budget 650); npm run typecheck, npm test (6 pass) and npm run build:web run with real output; terms: Vite (dev server, build) |
| 2026-11-18 | 2.1.8 | book/02-react/2.1.08-debugging-clinic.md | Clinic: falsy `0` with `&&`, lowercase component name (real tsc error from examples/2.1/broken/), impure shared list doubled under Strict Mode, mutating props and calling a component as a function (named, cross-referenced); 372 prose words (budget 400); examples clinic-falsy-zero.tsx, clinic-impure-list.tsx, broken/lowercase-component.tsx; no terms |
| 2026-11-18 | 2.1.9 | book/02-react/2.1.09-exercises.md | Exercises: guided Badge, independent OrderSummary (no `0` leak, minor units), challenge purity test (server vs client); 197 prose words (budget 200); no examples (solutions in 2.1.13, notes in chapter plan); no terms |
| 2026-11-18 | 2.1.10 | book/02-react/2.1.10-interview.md | Interview: 8 questions in `::: interview` callouts (element vs component, JSX compile target, render vs commit, purity, Strict Mode, escaping vs XSS, props vs state, hydration), each with model answer and follow-up; 437 prose words (budget 400); no examples; no terms; follow-up notes for 2.1.13 in chapter plan |
| 2026-11-18 | 2.1.11 | book/02-react/2.1.11-quiz.md | Quiz: 9 questions, no answers (answers in 2.1.13); 3 "what does this print" questions run from examples/2.1/quiz/ (q1-element.tsx, q3-stock.tsx, q4-escaping.tsx); real output and answer notes in chapter plan under "Quiz answer notes"; 142 prose words (budget 150); no terms |
| 2026-11-18 | 2.1.12 | book/02-react/2.1.12-summary.md | Summary of 2.1.2-2.1.7, one-page cheat sheet (examples/2.1/cheat-sheet.tsx, run with real output), further reading (11 react.dev, typescriptlang.org and vite.dev links, each fetched 2026-11-18); 199 prose words (budget 200); no terms |
| 2026-11-18 | 2.1.13 | book/02-react/2.1.13-answer-key.md | Answer key: 9 quiz answers (quiz files re-run, outputs match the plan notes), 3 exercise solutions in examples/2.1/solutions/ (ex-badge.tsx, ex-order-summary.tsx, ex-pure.test.tsx: 4 tests pass), 8 interview follow-up notes; 436 prose words (budget 400); chapter total 6,264 prose words; no terms |
| 2026-11-18 | 2.2.1 | book/02-react/2.2.01-why-this-matters.md | Chapter heading, version box, scenario (index-keyed cart note lands on the wrong product), 7 objectives, prerequisites; 440 prose words (budget 400, within 10%); no terms, no examples |
| 2026-11-18 | 2.2.2 | book/02-react/2.2.02-reconciliation-virtual-dom.md | Core: reconciliation, the two type/position heuristics, fiber (term only, version note), virtual DOM and why the name misleads, render vs commit cost, wrapper type change wipes an input; Figure 2.2.1; 823 prose words (budget 750, within 10%); examples reconcile-same-type.tsx, render-no-commit.tsx, reconcile-type-change.tsx; terms: reconciliation, virtual DOM, fiber |
| 2026-11-18 | 2.2.3 | book/02-react/2.2.03-component-identity.md | Core: mount/unmount/remount, component identity (type + slot + key), slots vs JSX lines, `false` keeps a slot, type compared by reference, nested component definition loses value and focus; 790 prose words (budget 750, within 10%); examples identity-position.tsx, identity-nested-definition.tsx; terms: component identity, mount, unmount, remount |
| 2026-11-18 | 2.2.4 | book/02-react/2.2.04-keys-and-fragments.md | Core: keys (match by key then type, unique among siblings, stable, from data, not a prop with real tsc error), stable keys on insert and sort, Fragment and keyed Fragment in a `<dl>`, Fragment wrapping and identity (matches react.dev), index-key and random-key mistakes; 918 prose words (budget 850, within 10%); examples keys-stable.tsx, keyed-fragment.tsx, fragment-identity.tsx, keys-index-bug.tsx, keys-random.tsx, broken/key-as-prop.tsx; terms: key, Fragment |
| 2026-11-19 | 2.2.5 | book/02-react/2.2.05-resetting-state-with-key.md | Core: state reset by key (changed key on a non-list element remounts it), stale draft without key vs reset with key, key on the wrong (inner) element, key that changes too often (id:savedAt loses typed text and focus), trade-offs vs adjusting/lifting state, remount cost, multi-tenant privacy, testing; 645 prose words (budget 600, within 10%); examples key-reset.tsx, key-wrong-element.tsx, key-unstable.tsx; terms: state reset by key |
| 2026-11-19 | 2.2.6 | book/02-react/2.2.06-lab-cart-lines.md | Lab: CartLines.tsx built index-keyed, failing note test (real output from examples/2.2/lab), fixed with key={line.productId}, reorder (node identity) and empty-cart tests; render.tsx gains rerender; npm test 9/9 and npm run typecheck pass; 652 prose words (budget 600, within 10%); no terms |
| 2026-11-19 | 2.2.7 | book/02-react/2.2.07-debugging-clinic.md | Clinic: missing key (warning and its "Check the render method of" line; no warning in production), duplicate keys (real duplicated/stale rows, composite-key fix), key inside the row component (warning names the parent), reading `props.key` after adding it to the props type (runtime warning, attribute dropped), debugging method (console, node identity, DevTools Components panel as documented on react.dev); 440 prose words (budget 400, within 10%); examples clinic-missing-key.tsx, clinic-duplicate-keys.tsx, clinic-key-inside-child.tsx, clinic-key-prop-read.tsx; no terms |
| 2026-11-19 | 2.2.8 | book/02-react/2.2.08-exercises.md | Exercises: 6 in `::: exercise` callouts, 2 per tier (guided: re-sorted list keys, customer form reset by key; independent: OrderSummary as `<dl>` with keyed Fragments, compact toggle keeping the input; challenge: identity-rules tests, key-warning test helper); 218 prose words (budget 200, within 10%); no examples (solutions in 2.2.12, each probed with a throwaway run; notes in chapter plan); no terms |
| 2026-11-19 | 2.2.9 | book/02-react/2.2.09-interview.md | Interview: 11 questions in `::: interview` callouts (what reconciliation compares, virtual DOM, linear-diff assumptions, identity, ternary vs two `&&` slots, index keys, random keys, resetting a form, nested definitions, key uniqueness scope, re-sorting 1,000 rows), each with model answer citing the chapter's example files and a follow-up; 1,010 prose words (budget 950, within 10%); no examples; no terms; follow-up notes for 2.2.12 in chapter plan |
| 2026-11-19 | 2.2.10 | book/02-react/2.2.10-quiz.md | Quiz: 9 questions, no answers (answers in 2.2.12); 3 "what does this print" questions run from examples/2.2/quiz/ (q1-same-node.tsx, q4-index-remove.tsx, q8-key-reset.tsx); real output and answer notes for all 9 in chapter plan under "Quiz answer notes"; 151 prose words (budget 150); chapter running total 6,087 prose words; no terms |
| 2026-11-19 | 2.2.11 | book/02-react/2.2.11-summary.md | Summary of 2.2.2-2.2.7, one-page cheat sheet (examples/2.2/cheat-sheet.tsx, run with real output), further reading (5 react.dev and legacy.reactjs.org links from the chapter plan, each fetched 2026-11-19); 199 prose words (budget 200); chapter running total 6,286 prose words, leaving 714 for the Answer Key (budget 700) under the 7,000 cap; no terms |
| 2026-11-19 | 2.2.12 | book/02-react/2.2.12-answer-key.md | Answer Key: 9 quiz answers (quiz files re-run, output matches the plan notes), 6 full exercise solutions in examples/2.2/solutions/ (ex-sorted-list, ex-customer-reset, ex-order-summary-dl, ex-compact-panel, ex-identity.test 4/4, ex-key-warnings.test 3/3; real output; typecheck:examples passes; no acme-orders imports), 11 interview follow-up notes; 703 prose words (budget 700); chapter total 6,989 prose words; no terms; chapter left in progress for review |
| 2026-11-19 | 2.3.1 | book/02-react/2.3.01-why-this-matters.md | Chapter heading, version box, scenario (stored cart total drifts from the lines after a quantity change; double-click handler calling `setQty(qty + 1)` twice adds one), 7 objectives, prerequisites; 440 prose words (budget 400, within 10%); no terms, no examples |
| 2026-11-19 | 2.3.2 | book/02-react/2.3.02-state-and-usestate.md | Core: event handlers, state and useState (lazy initializer, typing), hooks and the Rules of Hooks; steps 7-9 (hook after early return: real warning and error; useState(null) TS2353); 823 prose words (budget 750, within 10%); examples dom.ts, local-variable.tsx, counter.tsx, quantity-picker.tsx, hook-after-return.tsx, broken/usestate-null.tsx; terms: event handler, state, useState, lazy initializer, hook, Rules of Hooks |
| 2026-11-19 | 2.3.3 | book/02-react/2.3.03-snapshots-updaters-batching.md | Core: state as a snapshot, the update queue, updater functions, batching (automatic batching version note, across an await), Object.is bail-out, flushSync named; steps 7-9 (reading state after setting it; stale value in a timer); 745 prose words (budget 700, within 10%); examples snapshot.tsx, updater-queue.tsx, batching.tsx, stale-timeout.tsx, bail-out.tsx; terms: snapshot (state as a snapshot), updater function, batching |
| 2026-11-19 | 2.3.4 | book/02-react/2.3.04-immutable-updates-usereducer.md | Core: mutation bug (push + same reference: no render, earlier snapshot changed), immutable updates (spread, map/filter/with/toSorted, copy along the path, structural sharing), readonly types (real tsc errors), useReducer, reducer, action, dispatch, init, exhaustive `never` check (real tsc error), @types/react 19 inference version note (real tsc error for the old generic), mutating reducer (component called, screen unchanged), trade-offs, node:test with Object.freeze; 785 prose words (budget 800, within 10%); examples mutation-bug.tsx, nested-update.ts, notes-reducer.ts, notes-reducer.test.ts (5 pass), notes-list.tsx, broken/readonly-mutation.tsx, broken/reducer-missing-case.tsx, broken/reducer-old-generic.tsx; terms: immutable update, useReducer, reducer, action (reducer sense) |
| 2026-11-19 | 2.3.5 | book/02-react/2.3.05-state-design.md | Core: derived state (stored total drifts after a quantity change; four principles: compute, do not duplicate, avoid contradictions with a status union, group), selected id vs selected copy, key reset instead of prop copy, lifting state up (search box, count, list), controlled vs uncontrolled inputs (SKU upper-cased per keystroke, one render per keystroke; uncontrolled note read with FormData on submit, no renders); steps 7-9 (copying a prop into state; draft reset by key); 820 prose words (budget 750, within 10%); examples stored-vs-derived.tsx, selected-id.tsx, lift-state.tsx, controlled-sku.tsx, prop-copy.tsx; terms: derived state, lifting state up, controlled input, uncontrolled input |
| 2026-11-19 | 2.3.6 | book/02-react/2.3.06-lab-cart-reducer.md | Lab: roundHalfEven and taxOf (basis points, half-even policy, BigInt division, safe-integer RangeError) in money.ts + 3 tests; cartReducer.ts (added/quantityChanged/removed/cleared, 1-99 rule returns same state, cartTotals derived, null for empty cart, RangeError for mixed currencies) + 6 tests; web/test/dom.ts imported first by render.tsx, plus click/type helpers in act; optional onAdd (ProductCard/ProductList), onQuantityChange (controlled type="number") and onRemove (CartLines); Cart.tsx with useReducer mounted in App.tsx; Cart.test.tsx 4 tests; npm test 22/22, npm run typecheck and npm run build:web pass; earlier tests unchanged and the before/ failing test still fails as in 2.2.6; 599 prose words (budget 600); chapter running total 4,212; no terms |
| 2026-11-19 | 2.3.7 | book/02-react/2.3.07-debugging-clinic.md | Clinic: setter called in render (`onClick={setQty(qty + 1)}`: real TS2322 from examples/2.3/broken/setter-in-render.tsx, and the same file run with tsx throws "Too many re-renders"), mutating reducer doubled under Strict Mode (Mug,Mug), `value` without `onChange` (warning; field stays "1"), uncontrolled-to-controlled switch (warning; fix: initial ""), debugging method (console, purity, log in render, DevTools Components panel); 382 prose words (budget 350, within 10%); examples broken/setter-in-render.tsx, clinic-strict-reducer.tsx, clinic-value-no-onchange.tsx, clinic-uncontrolled-switch.tsx; no terms |
| 2026-11-19 | 2.3.8 | book/02-react/2.3.08-exercises.md | Exercises: 6 in `::: exercise` callouts, 2 per tier (guided: "+3" button fixed with updaters, controlled coupon field; independent: order-status reducer with tests, selected id and derived count instead of stored copies; challenge: generic `undoable` wrapper around the notes reducer with tests, bill split by largest remainder with tests); 218 prose words (budget 200, within 10%); chapter running total 4,812; no examples (solutions in 2.3.12, each probed with a throwaway run; notes in chapter plan); no terms |
| 2026-11-19 | 2.3.9 | book/02-react/2.3.09-interview.md | Interview: 10 questions in `::: interview` callouts (state vs props vs local variable, snapshots and updaters, batching and React 18, hook order, mutation and bail-out, useState vs useReducer and reducer tests, reducer purity under Strict Mode, derived cart total and half-even rounding, lifting state up vs context/store, controlled vs uncontrolled and their warnings), model answers 82-87 words (average 85) citing the chapter's example files, each with a follow-up; 1,099 prose words (budget 1,000, within 10%); chapter running total 5,911; no examples (cited examples re-run, outputs unchanged); no terms; follow-up notes for 2.3.12 in chapter plan |
| 2026-11-19 | 2.3.10 | book/02-react/2.3.10-quiz.md | Quiz: 9 questions, no answers (answers in 2.3.12); 3 "what does this print" questions run from examples/2.3/quiz/ (q1-queue.tsx, q4-push.tsx, q7-initializer.tsx); real output and answer notes for all 9 in chapter plan under "Quiz answer notes"; 155 prose words (budget 150); chapter running total 6,066 prose words; no terms |
| 2026-11-19 | 2.3.11 | book/02-react/2.3.11-summary.md | Summary of 2.3.2-2.3.6, one-page cheat sheet (examples/2.3/cheat-sheet.tsx: reducer with same-state rule and `never` check, lazy initializer, updaters, snapshot log, lifted state, derived total, controlled inputs; run with real output; typecheck:examples passes), further reading (12 react.dev pages from the chapter plan in 4 bullets, each fetched 2026-11-19); 208 prose words (budget 200, within 10%); chapter running total 6,274 prose words, leaving 726 for the Answer Key (budget 700) under the 7,000 cap; no terms |
| 2026-11-19 | 2.3.12 | book/02-react/2.3.12-answer-key.md | Answer Key: 9 quiz answers (quiz files re-run, output matches the plan notes), 6 full exercise solutions in examples/2.3/solutions/ (ex-add-three, ex-coupon-input, ex-order-status + test 3/3, ex-derived-state, ex-undoable + test 3/3, ex-split-bill + test 4/4; real output inserted by script; typecheck:examples passes; no acme-orders imports), 10 interview follow-up notes; 722 prose words (budget 700); chapter total 6,996 prose words; no terms; chapter left in progress for review |
| 2026-11-19 | 2.4.1 | book/02-react/2.4.01-why-this-matters.md | Chapter heading, version box (plan section 5), scenario (shared warehouse tablet: order A's slower response overwrote B's, panel showed B's heading with A's lines; cart saved under one fixed `localStorage` key leaked to a second tenant), 7 one-line objectives, prerequisites (2.1.5-2.1.6, 2.2.3, 2.2.5, 2.3.2-2.3.6; Chapters 1.1, 1.6, 1.7, 1.9, 1.11, 1.12); 350 prose words (ceiling 350); tenant and localStorage glossed inline, effects and refs cross-referenced forward; no terms, no examples |
| 2026-11-19 | 2.4.2 | book/02-react/2.4.02-effects-and-cleanup.md | Core: external system, effect, useEffect, dependency array (three forms), cleanup; Strict Mode setup-cleanup-setup (version note); mistakes: missing cleanup (AbortSignal fix), effect-copied derived state; trade-offs; performance, security, testing; 700 prose words (ceiling 700); 7 examples + dom.ts in examples/2.4/ |
| 2026-11-20 | 2.4.3 | book/02-react/2.4.03-dependencies-races-effect-events.md | Core: reactive value (stale closure ticker: listed dependency vs updater), race condition in effects / stale response (broken, ignore flag, flag without cleanup, AbortController), Effect Event and useEffectEvent (locale listed reconnects, silenced is stale; version note 19.2); mistakes: object dependency created in render, silenced dependency list; trade-offs; performance, security, testing; 688 prose words (ceiling 700); examples stale-interval.tsx, race-condition.tsx, effect-object-dep.tsx, effect-event.tsx; terms: reactive value, race condition in effects (stale response), Effect Event, useEffectEvent |
| 2026-11-20 | 2.4.4 | book/02-react/2.4.04-refs.md | Core: ref and useRef (click counter: state renders 5, `let` loses the count after a parent re-render, ref keeps it with 2 renders), `useRef<T>(null)` and the real tsc error without an argument, DOM refs set in commit and cleared on removal, ref as a prop (QuantityInput focused by "Change quantity"; render-time read is `null`), ref callbacks with cleanup in a Map (removed node leaks without cleanup) and the implicit-return tsc error, `flushSync` then `focus()` after add; mistake: ref read in render does not update the screen; trade-offs; performance, security, testing; one version note; 649 prose words (ceiling 650); examples ref-vs-state.tsx, ref-focus.tsx, ref-callback-map.tsx, flush-sync-focus.tsx, ref-read-in-render.tsx, broken/use-ref-no-arg.tsx, broken/ref-callback-return.tsx (+ broken/tsconfig.json); terms: ref, useRef, ref as a prop, ref callback |
| 2026-11-20 | 2.4.5 | book/02-react/2.4.05-layout-effects-imperative-handles.md | Core (brief): useLayoutEffect (order render, layout effect, effect; cleanups before setups; happy-dom heights 0, flicker browser-only via `npm run dev:web`; not on the server; useInsertionEffect named), useImperativeHandle (QuantityStepper exposes only focus and reset), Fragment ref / FragmentInstance (focus first input, one click listener on each first-level child, no wrapper; version note 19.3); shared mistake: data pushed through a handle (`setItems`) vs props; trade-offs; performance, security, testing; 419 prose words (ceiling 420); examples layout-effect-order.tsx, imperative-handle.tsx, fragment-ref.tsx, imperative-handle-push.tsx; terms: useLayoutEffect, useImperativeHandle, Fragment ref (FragmentInstance) |
| 2026-11-20 | 2.4.6 | book/02-react/2.4.06-custom-hooks.md | Core: custom hook (shares logic, not state; hook calls join the caller's call order), useOnlineStatus used by HeaderStatus and CheckoutButton (two subscriptions, both update from one event, both cleaned up), what-if conditional call (refers to 2.3.2), generic useDebouncedValue<T> with a node:test test through a tiny component (real timers in act), mistake: two calls expecting shared state (badge stays 0) fixed by lifting state, helper without `use`; trade-offs (purpose-named hooks, not useMount; useSyncExternalStore named for 2.9); performance, security, testing; 528 prose words (ceiling 530); examples use-online-status.tsx, use-debounced-value.ts, use-debounced-value.test.tsx (1 test passes), custom-hook-separate-state.tsx; terms: custom hook |
| 2026-11-20 | 2.4.7 | book/02-react/2.4.07-lab-persisted-cart.md | Guided lab: created web/src/hooks/useLocalStorageState.ts (generic; lazy read validated by a guard; effect write; setItem failure caught; key stored with the value and re-read during render on a key change) + useLocalStorageState.test.tsx (4 tests, StrictMode via render.tsx); isCartState guard (shape, quantity 1-99, safe-integer amountMinor, unique product ids, one currency) + test in cartReducer; Cart.tsx tenantId prop, key `acme-orders:cart:<tenantId>:v1`, setCart updater over the pure cartReducer, ref-callback Map + flushSync focus after add; CartLines optional quantityRef; App tenantId="acme-demo"; Cart.test.tsx +3 tests; npm test 31 pass, typecheck and build:web pass; 592 prose words (ceiling 600); no terms |
| 2026-11-20 | 2.4.8 | book/02-react/2.4.08-debugging-clinic.md | Debugging clinic: effect without a dependency array setting a new array (React 19.3.1 warns "Maximum update depth exceeded..." via console.error, does not throw; demo brake at 1,000 renders, 19 warnings), async effect callback (real tsc TS2345 from broken/async-effect.tsx; run shows React's warning and "destroy is not a function" on unmount; fix inner async function + ignore flag), stale real setInterval (n stuck at 1; fix updater), setup/cleanup logging under StrictMode (mount setup-cleanup-setup, no re-run on unrelated prop, cleanup old id before new setup) + DevTools pointer; 343 prose words (ceiling 350); examples clinic-infinite-loop.tsx, broken/async-effect.tsx, clinic-stale-interval.tsx, clinic-effect-log.tsx; no terms |
| 2026-11-20 | 2.4.9 | book/02-react/2.4.09-exercises.md | Exercises: 6 in `::: exercise` callouts, 2 per tier (guided: "/" shortcut listener cleanup counted under StrictMode, "Change quantity" focus through ref as a prop; independent: customer lookup race fixed with AbortController, useDocumentTitle hook with test; challenge: lab hook copy synced across tabs with the storage event and a StorageEvent test, FocusGroup with a Fragment ref and a focusable first child); 185 prose words (ceiling 200); chapter running total 4,447; no examples (solutions in 2.4.13, each probed with a throwaway run; notes in chapter plan); no terms |
| 2026-11-20 | 2.4.10 | book/02-react/2.4.10-interview.md | Interview: 10 questions in `::: interview` callouts (effect vs render vs handler, re-run rules and cleanup, Strict Mode double setup, stale detail-panel race, ignore flag vs AbortController, useEffectEvent, useRef vs useState, DOM refs in React 19 with handles and Fragment refs, useEffect vs useLayoutEffect timing, per-tenant localStorage hook), model answers 80-86 words (average 82) citing the chapter's example files, each with a follow-up; 1,050 prose words (ceiling 1,050); chapter running total 5,497; no examples (cited examples and lab hook test re-run, outputs unchanged); no terms; follow-up notes for 2.4.13 in chapter plan |
| 2026-11-20 | 2.4.11 | book/02-react/2.4.11-quiz.md | Quiz: 9 short-answer questions, no answers; 3 "what does this print" (examples/2.4/quiz/q1-rerun-order.tsx effect and cleanup order on a dependency change, q4-strict-update.tsx Strict Mode doubles setup on mount only, q7-ref-screen.tsx ref change shown only after an unrelated render); 141 prose words (ceiling 150); chapter running total 5,638; no terms; answer notes with real output in chapter plan |
| 2026-11-20 | 2.4.12 | book/02-react/2.4.12-summary.md | Summary of 2.4.2-2.4.7, cheat sheet (examples/2.4/cheat-sheet.tsx: online-status custom hook with an effect and AbortSignal cleanup, race-safe order panel with ignore flag and useEffectEvent, ref as a prop with useImperativeHandle, ref counter, ref callbacks with cleanup in a Map, flushSync focus after add, useLayoutEffect before useEffect order, derived count; run with real output; typecheck:examples passes), further reading (15 official pages: 6 react.dev Learn, 4 reference, 3 blog posts, HTML Standard Web storage; each fetched 2026-11-20) in 4 bullets; 195 prose words (ceiling 200); chapter running total 5,833; no terms |
| 2026-11-20 | 2.4.13 | book/02-react/2.4.13-answer-key.md | Answer key: 9 quiz answers (quiz files re-run, outputs match the plan notes), 6 exercise solutions in examples/2.4/solutions/ (ex-shortcut-cleanup.tsx, ex-focus-quantity.tsx, ex-customer-lookup.tsx, ex-document-title.ts + .test.tsx: 1 test passes, ex-storage-sync.ts + .test.tsx: 2 tests pass, ex-focus-group.tsx), all run with real output; typecheck:examples passes; 10 interview follow-up notes; 766 prose words (floor 700, ceiling 770); chapter total 6,598 prose words; no terms; chapter 2.4 stays in progress for review |
| 2026-11-23 | 2.5.1 | book/02-react/2.5.01-why-this-matters.md | Chapter heading, version box (plan section 5), scenario (yen tenant: `locale` drilled through six layers, one layer dropped it and the optional prop's "en-US" default formatted the totals wrong; a second team's single tenant-and-cart value re-rendered the whole app on every cart keystroke), 7 one-line objectives, prerequisites (2.1.4, 2.2.3, 2.3.2, 2.3.4, 2.3.5, 2.4.4, 2.4.6, 2.4.7; Chapters 1.10, 1.11); 349 prose words (ceiling 350); locale glossed inline, prop drilling, composition and context cross-referenced forward; no terms, no examples |
| 2026-11-23 | 2.5.2 | book/02-react/2.5.02-prop-drilling-composition.md | Core: prop drilling (drilled `locale` dropped by one layer, optional prop's "en-US" default shows the wrong yen sign), composition with children and slot props (Card title slot, OrderPage `total` slot), empty slot renders nothing, composed child not re-rendered by middle-layer state (render counts 4 vs 1), boolean-prop "god" component mistake (compact total ignores discount) and fix, component-inside-component cross-reference, trade-offs, performance/security/testing; 614 prose words (ceiling 650); examples dom.ts (chapter setup copy), drilling.tsx, composition-slots.tsx, composition-render-count.tsx, boolean-props.tsx; terms: prop drilling, composition |
| 2026-11-23 | 2.5.3 | book/02-react/2.5.03-context.md | Core: context (environment-variable intuition), createContext (default, `null` when none), `<Context value>` provider (nested override; `::: version`: new in 19, `<Context.Provider>` still works, `Provider === context`), use(context) vs useContext (real Hooks-order warning after an early return), Acme tenant Price for USD en-US and JPY ja-JP, state-driven value updates readers, dom.ts import-first sentence, mistakes (provider in reader's own JSX or a sibling shows the default; createContext() TS2554), trade-offs, performance/security/testing; 698 prose words (ceiling 700); examples context-basics.tsx, tenant-price.tsx, use-conditional.tsx, context-update.tsx, provider-below.tsx, broken/create-context-no-arg.tsx (+ broken/tsconfig.json); terms: context, createContext, context provider, use(context) |
| 2026-11-23 | 2.5.4 | book/02-react/2.5.04-context-in-practice.md | Core: provider component + fail-fast hook (private `TenantContext`, `TenantProvider`, `useTenant` throws "useTenant must be used inside <TenantProvider>" and narrows to `Tenant`), re-render rule (`Object.is`; readers re-render past a non-rendering middle; object literal value re-renders readers with nothing changed; module constant does not: reader 4/4/1, middle and other 1), stable values without memoization (constant, state, provider component with children, split by change frequency, dispatch context; memoization forward-referenced to 2.10 only), mistake: merged AppContext (badge/button/count 4/4/4 vs split 1/1/4), Profiler named (2.10), trade-offs (store with selectors, 2.9; React Compiler one sentence), performance/security/testing; 600 prose words (ceiling 600); examples tenant-provider.tsx, context-rerenders.tsx, split-contexts.tsx; terms: none |
| 2026-11-23 | 2.5.5 | book/02-react/2.5.05-compound-components.md | Core: props-config table (showStatus + renderRow: 3 header cells, 2 row cells), compound components defined (select/option intuition; root state, private context, throwing part hooks), Disclosure with static parts (`aria-expanded`; two roots keep separate state; part outside root throws), Acme StatusFilter (root receives selection from parent, like a controlled input), generic parts (static `Option` typed `unknown`; `createSelect<T>()` factory with named parts; broken file: static accepts `value={42}`, factory gives TS2322), mistake: legacy `Children.map` + `cloneElement` (react.dev Legacy React APIs, fetched 2026-11-23) misses a part wrapped in a `<div>`, fix: context; trade-offs, performance/accessibility (2.11)/security/testing; 593 prose words (ceiling 600); examples props-config-table.tsx, disclosure.tsx (outside-root and two-roots merged), status-filter.tsx, generic-select.tsx, children-clone.tsx, broken/generic-select-option.tsx; terms: compound components |
| 2026-11-23 | 2.5.6 | book/02-react/2.5.06-render-props-hocs.md | Core (brief): render props defined (generic `List<T>` with `renderItem`/`getKey`; `OrderSearch` with `children` as a function, typing "it" shows A-1, A-3; still wins for per-item rendering, lab `OrderTable.Rows`), HOC defined (`withTenant` with `ComponentType<P>` and `Omit`, hook equivalent, why hooks replaced HOCs), shared steps 7-9: HOC called in render remounts the wrapped field and loses the typed note (fix: module level), silent prop collision (preview's `jp` tenant replaced by injected `acme-us`), trade-offs (hook first, opinion), performance (Chapter 2.10 reference only)/security/testing; 450 prose words (ceiling 450); examples render-prop-list.tsx, order-search.tsx, with-tenant.tsx (collision merged), hoc-in-render.tsx; terms: render props, higher-order component |
| 2026-11-23 | 2.5.7 | book/02-react/2.5.07-lab-tenant-context-order-table.md | Lab: web/src/tenant/TenantContext.tsx (Tenant, private null-default context, TenantProvider, useTenant, useFormatMoney throwing RangeError on a currency mismatch) + test (renderToString); locale/tenantId props removed from ProductCard, ProductList, CartLines, Cart (before excerpt of ProductList); web/test/tenant.tsx (testTenant t-1 USD en-US, withTenant); existing tests wrap in withTenant, assertions unchanged; web/src/orders/demoOrders.ts, compound OrderTable.tsx (root renders no element; SortHeader with aria-sort, Rows with render prop, Empty) + test; App.tsx (two module-level tenants acme-demo USD / acme-jp JPY, select switcher, `<Cart key={tenant.id}>`, RecentOrders) + App.test.tsx; npm test 41/41, typecheck and build:web pass; 594 prose words (ceiling 600); terms: none |
| 2026-11-23 | 2.5.8 | book/02-react/2.5.08-debugging-clinic.md | Clinic: two copies of a context (reader of a second createContext object shows the default; same object: false), copying context into state (useState copy stays en-US; effect sync renders en-US, en-US, ja-JP; direct read en-US, ja-JP), mutated context value (setter gets the same object, Object.is, screen stays en-US; replaced object shows ja-JP), tracing method (log during render, nearest provider in the DevTools Components panel, same-module import, copy or mutation); 320 prose words (ceiling 350); examples clinic-context-identity.tsx, clinic-context-copy.tsx, clinic-mutated-value.tsx; terms: none |
| 2026-11-23 | 2.5.9 | book/02-react/2.5.09-exercises.md | Exercises: 6 in `::: exercise` callouts, 2 per tier (guided: header drill replaced by a slot prop with leaf render counts, ThemeProvider/useTheme with nested override; independent: cart context split into state and dispatch with render counts, compound Tabs with test; challenge: generic DataTable<T> with keyof T columns and render props plus test, withCurrentUser HOC converted to useCurrentUser with a before/after test); 200 prose words (ceiling 200); chapter running total 4,417; no examples (solutions in 2.5.13, each probed with a throwaway run; notes in chapter plan); no terms |
| 2026-11-23 | 2.5.10 | book/02-react/2.5.10-interview.md | Interview: 10 questions in `::: interview` callouts (prop drilling and composition first, nearest-provider lookup and defaults, use vs useContext, re-renders on value change with the object-literal pitfall, keeping context cheap without memoization, context vs a store, tenant context design and boundaries, compound components, render props vs hooks vs HOCs, HOC created during render), model answers 80-89 words (average 82) citing the chapter's example files, each with a follow-up; 1,050 prose words (ceiling 1,050); chapter running total 5,467; no examples (cited examples re-run, outputs unchanged); no terms; follow-up notes for 2.5.13 in chapter plan |
| 2026-11-23 | 2.5.11 | book/02-react/2.5.11-quiz.md | Quiz: 9 short-answer questions, no answers (nearest provider with nesting and a self-read, composed children skipping re-renders, reader vs non-reader counts, use vs useContext after an early return, object-literal vs string vs state value, null default with a throwing hook, state/dispatch split, compound components vs cloneElement, HOC created during render); 127 prose words (ceiling 150); chapter running total 5,594; examples quiz/q1-nearest-provider.tsx, quiz/q3-reader-counts.tsx, quiz/q5-literal-value.tsx; no terms; answer notes in chapter plan |
| 2026-11-23 | 2.5.12 | book/02-react/2.5.12-summary.md | Summary of 2.5.2-2.5.7, cheat sheet (examples/2.5/cheat-sheet.tsx: null-default TenantContext with provider component and throwing useTenant hook, Price reading the tenant via use, state/dispatch split contexts with render counts, compound Details with static parts, generic List render prop, module-level withTenant HOC, composed Card with slot, reader outside the provider throwing; run with real output; typecheck:examples passes), further reading (8 official pages: 3 react.dev Learn, 4 reference incl. Legacy React APIs, React 19 blog post; each fetched 2026-11-23) in 3 bullets; 179 prose words (ceiling 200); chapter running total 5,773; no terms |
| 2026-11-23 | 2.5.13 | book/02-react/2.5.13-answer-key.md | Answer key: 9 quiz answers (quiz files re-run, outputs match the plan notes), 6 exercise solutions in examples/2.5/solutions/ (ex-compose-header.tsx: leaf 4 drilled vs 1 composed, ex-theme-context.tsx, ex-split-cart-context.tsx: bar 4 combined vs 1 split, ex-tabs.tsx + .test.tsx: 2 tests pass, ex-data-table.tsx + .test.tsx: 1 test pass plus 2 `@ts-expect-error` checks, ex-hoc-to-hook.tsx + .test.tsx: 2 tests pass), all run with real output inserted by script; typecheck:examples passes; 10 interview follow-up notes; 731 prose words (floor 700, ceiling 770); chapter total 6,504 prose words; no terms; chapter 2.5 stays in progress for review |
| 2026-11-23 | 2.6.1 | book/02-react/2.6.01-why-this-matters.md | Chapter heading, version box (plan section 5, incl. @tanstack/react-query 5.108.0), scenario (staff dashboard fetching in effects: badge, table and drawer each fetched the order list, three identical requests per page view; tenant switch briefly showed the previous tenant's orders; stale table after placing an order led to a duplicate order; customer, lines, shipment loaded as three sequential round trips on slow Wi-Fi), 7 one-line objectives, prerequisites (2.3.2, 2.3.5, 2.4.2, 2.4.3, 2.4.6, 2.5.3, 2.5.4; Chapters 1.6, 1.7, 1.11, 1.12); 350 prose words (ceiling 350); round trip glossed inline; no terms, no examples |
| 2026-11-23 | 2.6.2 | book/02-react/2.6.02-server-vs-client-state.md | Core: motivation (badge, table and drawer each fetch the order list in an effect: 2 calls for 2 readers, a third reader and a remount add one each, a write goes unnoticed until a remount, then readers disagree: 3 orders vs 2), photograph-vs-note intuition, client state and server state defined, Acme data classification table, what effect-based readers lack (request waterfalls and prefetching named with Section 2.6.6); mistake: fetched list copied into useState and changed locally (A-local shown, server never has it, refresh erases it) vs write through the server and reread; trade-offs (TanStack Query; SWR, RTK Query named; effect for one read; Server Components Part 03; client state Chapter 2.9); performance, security (Part 08; tenant leak) and testing; 546 prose words (ceiling 550); chapter running total 896; examples: examples/2.6/dom.ts, examples/2.6/fake-api.ts (new chapter API), examples/2.6/effect-fetch-duplicates.tsx, examples/2.6/copy-into-state.tsx, all run; typecheck:examples passes; terms: client state, server state (two rows) |
| 2026-11-23 | 2.6.3 | book/02-react/2.6.03-tanstack-query-basics.md | Core: install of @tanstack/react-query 5.108.0 in root devDependencies (real npm output, package.json line); library-desk intuition; TanStack Query, QueryClient, useQuery, query key and deduplication defined; first query (pending/fetching then success/idle, 1 call); key factory + queryOptions, two readers one request, tenant switch mid-flight (old tenant's request aborted via signal, no old data under the new key); failure with retry: false (1 call) vs default retries with retryDelay 0 (4 calls); version note (loading renamed pending in v5); mistakes: key without tenant (acme-jp shows acme-us orders, no request) and data possibly undefined (real TS18048 from examples/2.6/broken/); trade-offs, performance (dedup, structural sharing), security (tenant in key, validation), testing; 678 prose words (ceiling 700); chapter running total 1,574; examples: first-query.tsx, order-queries.tsx, query-error.tsx, key-missing-tenant.tsx, broken/data-undefined.tsx (+ broken/tsconfig.json), all run; typecheck:examples passes; terms: TanStack Query, QueryClient, useQuery, query key, deduplication |
| 2026-11-23 | 2.6.4 | book/02-react/2.6.04-cache-lifecycle.md | Core: motivation (refetch on every mount, stale list after a write), milk-in-the-fridge intuition (best before, bin, recall); staleTime defined (default 0; refetchOnMount/WindowFocus/Reconnect default true; background refetch glossed: success/fetching with cached data; Infinity named, 'static' not taught); staleTime 0 vs 30_000 with remount and focus via focusManager.setFocused (3 calls vs 1); gcTime defined (default 300000), default vs 100 ms after 200 ms inactive (cached vs pending, 2 calls each); version note cacheTime renamed gcTime (v5 migration guide); cache invalidation defined: Acme orders + products + acme-jp with staleTime 30_000, placeOrder in a handler, exact: true on [tenants, acme-us] refetches nothing, prefix refetches both acme-us entries not acme-jp; mistake: typo key in invalidateQueries, list stays old, diagnosis by getQueryCache().findAll() keys and Devtools (named), fix key factory; trade-offs (staleTime per data type, polling glossed via refetchInterval, server push Part 07); performance, security (clear() on sign-out, Part 08), testing; 561 prose words (ceiling 600); chapter running total 2,135; examples: stale-time.tsx, gc-time.tsx, invalidate-orders.tsx, missing-invalidation.tsx, all run; typecheck:examples passes; terms: staleTime, gcTime, cache invalidation (client cache) |

## Chapters


### Part 01 — JavaScript & TypeScript

| Chapter | Title | Status |
| --- | --- | --- |
| 1.1 | Values, Scope & Closures | not started |
| 1.2 | Functions, "this" & Functional Techniques | not started |
| 1.3 | Objects, Prototypes, Classes & Proxies | not started |
| 1.4 | Types, Coercion, Numbers, Strings & Dates | not started |
| 1.5 | Collections, Iterators & Generators | not started |
| 1.6 | Asynchronous JavaScript: Event Loop, Promises & Async/Await | not started |
| 1.7 | Error Handling, Cancellation & Resource Management | not started |
| 1.8 | Modules: ESM, CommonJS & Bundling | not started |
| 1.9 | Memory, Garbage Collection & Runtime Performance | not started |
| 1.10 | TypeScript Foundations: Structural Typing, Inference & Narrowing | not started |
| 1.11 | Generics & Type-Level Programming | not started |
| 1.12 | TypeScript in Practice: tsconfig, Declaration Files & Runtime Validation | not started |

### Part 02 — React

Chapter plans: approved automatically (2026-11-18, author: "I approve all chapters")

| Chapter | Title | Status |
| --- | --- | --- |
| 2.1 | React's Mental Model: Components, JSX & Rendering | complete |
| 2.2 | Reconciliation, Keys & Component Identity | complete |
| 2.3 | State: useState, useReducer & State Design | complete |
| 2.4 | Effects, Refs & Synchronizing with External Systems | complete |
| 2.5 | Context, Composition & Component Patterns | complete |
| 2.6 | Server State & Data Fetching | in progress |
| 2.7 | Suspense, Transitions & Concurrent Rendering | not started |
| 2.8 | Forms & Actions: useActionState, useOptimistic & Validation | not started |
| 2.9 | Client State Management at Scale | not started |
| 2.10 | Performance: React Compiler, Memoization & Profiling | not started |
| 2.11 | Accessibility, Styling & Design Systems | not started |

### Part 03 — Next.js

| Chapter | Title | Status |
| --- | --- | --- |
| 3.1 | App Router Architecture & Routing | not started |
| 3.2 | Server Components, Client Components & Boundaries | not started |
| 3.3 | Layouts, Loading, Error & Not-Found UI | not started |
| 3.4 | Data Fetching & Rendering Strategies | not started |
| 3.5 | Caching: Cache Components, "use cache" & Revalidation | not started |
| 3.6 | Server Actions & Mutations | not started |
| 3.7 | Route Handlers & Backend-for-Frontend Patterns | not started |
| 3.8 | Proxy (Middleware), Authentication & Multi-Tenant Routing | not started |
| 3.9 | Metadata, SEO, Internationalization, Images & Fonts | not started |
| 3.10 | Performance & Core Web Vitals | not started |
| 3.11 | Deployment, Self-Hosting & Production Security | not started |

### Part 04 — Node.js

| Chapter | Title | Status |
| --- | --- | --- |
| 4.1 | Node Architecture: V8, libuv & Event Loop Phases | not started |
| 4.2 | Blocking Code, the Thread Pool & Worker Threads | not started |
| 4.3 | Buffers, Encodings & Binary Data | not started |
| 4.4 | Streams & Backpressure | not started |
| 4.5 | File System & Process I/O | not started |
| 4.6 | EventEmitter, Async Hooks & AsyncLocalStorage | not started |
| 4.7 | HTTP, Networking & the Fetch API | not started |
| 4.8 | Configuration, Logging & Error Strategy | not started |
| 4.9 | Child Processes, Clustering & Scaling a Node Process | not started |
| 4.10 | Diagnostics: Profiling, Heap Snapshots & Memory Leaks | not started |
| 4.11 | Graceful Shutdown, Health Checks & Running in Containers | not started |

### Part 05 — Express & NestJS

| Chapter | Title | Status |
| --- | --- | --- |
| 5.1 | Express Internals: Middleware, Routing & the Request Lifecycle | not started |
| 5.2 | Express Error Handling, Validation & Project Structure | not started |
| 5.3 | NestJS Architecture: Modules, Providers & Dependency Injection | not started |
| 5.4 | Controllers, DTOs & Validation with Standard Schema | not started |
| 5.5 | The Request Pipeline: Middleware, Guards, Interceptors, Pipes & Filters | not started |
| 5.6 | Configuration, Request Context & Multi-Tenancy in NestJS | not started |
| 5.7 | Data Access in NestJS | not started |
| 5.8 | Background Jobs, Scheduling & Queues | not started |
| 5.9 | Microservices & Transports | not started |
| 5.10 | NestJS in Production: Observability, Performance & Upgrades | not started |

### Part 06 — Databases, Caching & Data Modeling

| Chapter | Title | Status |
| --- | --- | --- |
| 6.1 | Relational Fundamentals & Data Modeling | not started |
| 6.2 | SQL Mastery: Joins, CTEs, Window Functions & Aggregation | not started |
| 6.3 | Schema Design, Constraints & Migrations | not started |
| 6.4 | Indexes: How They Work & How to Choose Them | not started |
| 6.5 | Query Planning & Performance Tuning | not started |
| 6.6 | Transactions, Isolation Levels & MVCC | not started |
| 6.7 | Locking, Concurrency Control & Idempotency | not started |
| 6.8 | Multi-Tenancy Strategies & Row-Level Security | not started |
| 6.9 | ORMs, Query Builders & Connection Pooling | not started |
| 6.10 | Replication, Partitioning & Backups | not started |
| 6.11 | Caching Patterns & Invalidation | not started |
| 6.12 | Redis in Depth | not started |
| 6.13 | NoSQL & Search: Document Stores, Key-Value & Full-Text Search | not started |

### Part 07 — API Design & Messaging

| Chapter | Title | Status |
| --- | --- | --- |
| 7.1 | HTTP Semantics for API Designers | not started |
| 7.2 | REST Resource Design, Pagination & Filtering | not started |
| 7.3 | Errors, Versioning, Idempotency & API Evolution | not started |
| 7.4 | OpenAPI, Contracts & Documentation | not started |
| 7.5 | GraphQL: Schema Design, Resolvers & Performance | not started |
| 7.6 | RPC Styles: tRPC & gRPC | not started |
| 7.7 | Real-Time: Polling, SSE & WebSockets | not started |
| 7.8 | Webhooks & Third-Party Integrations | not started |
| 7.9 | Messaging Fundamentals: Queues, Logs & Delivery Guarantees | not started |
| 7.10 | Event-Driven Architecture: Outbox, Sagas & Event Sourcing | not started |
| 7.11 | Rate Limiting, Throttling & API Gateways | not started |

### Part 08 — Security & Authentication

| Chapter | Title | Status |
| --- | --- | --- |
| 8.1 | Threat Modeling & Security Principles | not started |
| 8.2 | Injection & Input Handling | not started |
| 8.3 | XSS, CSP & Browser Security | not started |
| 8.4 | CSRF, CORS, Cookies & the Same-Origin Policy | not started |
| 8.5 | SSRF, Deserialization & Server-Side Attacks | not started |
| 8.6 | Password Storage, Sessions & Session Security | not started |
| 8.7 | Tokens & JWT: Design and Pitfalls | not started |
| 8.8 | OAuth 2 & OpenID Connect | not started |
| 8.9 | MFA, Passkeys & WebAuthn | not started |
| 8.10 | Authorization Models: RBAC, ABAC & ReBAC | not started |
| 8.11 | Secrets, Cryptography Basics & Data Protection | not started |
| 8.12 | Supply-Chain Security, Audit Logging & Compliance | not started |

### Part 09 — System Design

| Chapter | Title | Status |
| --- | --- | --- |
| 9.1 | The System Design Method & Interview Framework | not started |
| 9.2 | Estimation & Capacity Planning | not started |
| 9.3 | Load Balancing, Reverse Proxies & CDNs | not started |
| 9.4 | Scaling Data: Replication, Sharding & Consistency | not started |
| 9.5 | Distributed Systems Fundamentals: CAP, PACELC, Consensus & Clocks | not started |
| 9.6 | Reliability Patterns: Timeouts, Retries, Circuit Breakers & Bulkheads | not started |
| 9.7 | Observability: Logs, Metrics, Traces & SLOs | not started |
| 9.8 | Deployment Strategies & Infrastructure | not started |
| 9.9 | Frontend Architecture: Rendering Strategies & Performance Budgets | not started |
| 9.10 | Frontend at Scale: Micro-Frontends, Monorepos & Design Systems | not started |
| 9.11 | Case Studies: Rate Limiter, Notification System, News Feed & Search | not started |
| 9.12 | Capstone: Designing Acme Orders at Scale | not started |

### Part 10 — Testing & Code Quality

| Chapter | Title | Status |
| --- | --- | --- |
| 10.1 | Testing Strategy & Philosophy | not started |
| 10.2 | Unit Testing & Test Doubles | not started |
| 10.3 | Integration Testing with Real Dependencies | not started |
| 10.4 | Testing APIs & Contracts | not started |
| 10.5 | Testing React Components | not started |
| 10.6 | End-to-End Testing with Playwright | not started |
| 10.7 | Performance, Load & Security Testing | not started |
| 10.8 | Code Quality: Linting, Formatting, Types & Code Review | not started |
| 10.9 | Refactoring, Clean Architecture & Technical Debt | not started |
| 10.10 | CI/CD, Quality Gates & Release Engineering | not started |
