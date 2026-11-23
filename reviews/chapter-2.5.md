# Review — Chapter 2.5 Context, Composition & Component Patterns

Reviewed 2026-11-23 (Node.js 26.13.1, React 19.3.1, TypeScript 6.0.3, happy-dom 21.0.4)
against course/brief.md, course/style-guide.md, course/plans/chapter-2.5.md and
course/plans/part-02.md, applying .claude/skills/review-section/SKILL.md to all 13
sections. Fully automatic mode (course/decisions.md 2026-11-18): every finding below
was decided by Claude, applied or declined, and logged in course/decisions.md
(2026-11-23, "Chapter 2.5 review").

Verdict: ready. Status set to complete.

## Chapter-level checks

- Anatomy: all ten items present and in order (2.5.1 = items 1-2, 2.5.2-2.5.6 core,
  2.5.7 lab, 2.5.8 clinic, 2.5.9 exercises, 2.5.10 interview, 2.5.11 quiz, 2.5.12
  summary/cheat sheet/further reading, 2.5.13 Answer Key). Pass.
- Interview: 10 questions, each with a model answer (81-99 words after the fixes, within
  the plan's 80-100) and a follow-up; 10 follow-up notes in 2.5.13. Pass.
- Quiz: 9 questions, no answers in 2.5.11; all 9 answered in 2.5.13, the three code
  questions with re-run output. Pass.
- Exercises: 6 (2 per tier), each with a full solution file under
  examples/2.5/solutions/ and real output in 2.5.13. Pass.
- Prose words: 6,975 after the fixes (was 6,504), within 5,500-7,000. Section ceilings
  exceeded only where this review spent the headroom on purpose: 2.5.2 708 (650),
  2.5.3 786 (700), 2.5.4 702 (600), 2.5.5 651 (600), 2.5.6 482 (450), 2.5.7 620 (600),
  2.5.10 1,119 (1,050); see finding 11.
- Lab: matches plan section 3 and part-02.md row 2.5 (TenantContext.tsx with private
  `null`-default context, `TenantProvider`, `useTenant`, `useFormatMoney` throwing a
  `RangeError` on a currency mismatch, + test; locale/tenantId props removed from
  ProductCard, ProductList, CartLines and Cart; web/test/tenant.tsx; existing tests
  wrapped, assertions unchanged; demoOrders.ts; compound OrderTable.tsx + test; App.tsx
  with two module-level tenants, a switcher and `<Cart key={tenant.id}>`; App.test.tsx).
  `npm test` 41/41, `npm run typecheck` exit 0, `npm run build:web` ok.
- Money: integer minor units throughout (`Money.amountMinor`, `formatMoney` builds an
  exact decimal string, tax via `roundHalfEven`); currency and locale come from the
  tenant context, and sorting by `amountMinor` is guarded by the one-currency check.
  Pass.
- Tenant switch: probed by removing `key={tenant.id}` from App.tsx (restored after):
  App.test.tsx fails with "RangeError [Error]: expected an amount in JPY, got USD", as
  the text says. The explanation of why was imprecise; see finding 4.
- Term ownership: memoizing a context value appears only as a Chapter 2.10 forward
  reference without advice (2.5.4, 2.5.6, interview Q5); memo, useMemo and useCallback
  appear in no code. No server state, external store or Suspense is taught:
  `useSyncExternalStore` and stores are named once (Chapter 2.9), a server-state cache
  once (interview Q6, Chapter 2.6), `use` reading promises once (Chapter 2.7). React
  Compiler one sentence (2.5.4). examples/2.5/ imports nothing from acme-orders/. Pass.
- check-book: 63 files, no problems. check-refs: 415 references, 0 broken, 87 forward.
  typecheck:examples: ok.
- Lists/tables (non-code lines): 2.5.1 19%, 2.5.12 24%, all other sections 0%.
- Version notes: chapter box matches course/versions.md; `<Context>` as provider and
  `<Context.Provider>` (backed by context-basics.tsx output) in 2.5.3. Pass.

## Outputs re-run

Every `$ ` command in the chapter was re-run from its documented folder (examples and
tsc from the root, `npm` and `npx tsx` from acme-orders/) and diffed by script,
normalizing test durations, the build time and the bundle hash (the text says they
vary). 42 commands: 42 matched, before and after the fixes (no fix changed code).
54 file-titled or excerpt blocks compared with the files on disk: 53 identical; the
one difference is the ProductList excerpt titled "(before, from Section 2.4.7)", which
matches the file at the commit before Section 2.5.7, as intended. A throwaway probe
(deleted, not quoted) confirmed that a required `locale` in drilling.tsx makes the
dropped prop a compile error (finding 6).

## Findings and decisions

1. Applied (correctness). 2.5.4 opened with "Section 2.5.1 described two incidents. A
   component outside the provider got `null` and crashed"; 2.5.1 describes the dropped
   locale and the all-in-one context, not a null crash. Rewritten: 2.5.1 ended with the
   merged context; the null crash is introduced as the failure that waits once the
   default is `null`.
2. Applied (accuracy). 2.5.1 said the preview "showed the totals as US amounts"; the
   drilled output is a yen amount in US format (`¥12,500`, `lang="en-US"`). Now "wrote
   the yen totals in US format".
3. Applied (format). 2.5.3 line 208 (147 characters) and 2.5.5 line 429 (129) were
   unwrapped prose lines; 2.5.4 (Diagnosis paragraph) and 2.5.5 (definition paragraph)
   had broken wraps. Reflowed to at most 90 columns.
4. Applied (correctness/clarity, lab). The `key={tenant.id}` paragraph said "the hook
   ... renders again when its key changes". Now precise: the hook sees the new storage
   key and requests an immediate re-render, but returns the old cart for the rest of
   the current render, so `Cart` formats the old tenant's dollar totals with the yen
   formatter, which throws before React can discard that render; with the key, the
   fresh `Cart` starts from its own saved cart at mount.
5. Applied (consistency). Defined terms "compound components", "render prop" and
   "higher-order component (HOC)" are now bold at definition, like the chapter's other
   terms.
6. Applied (depth, 2.5.2 step 7, +~50 words). A third mistake ties back to the
   scenario: an optional prop with a default hides the drop; a required `locale` would
   have made `TotalRow`'s call a compile error (probe), so drilled props should be
   required.
7. Applied (depth, 2.5.2 step 8, +~40 words). Composition fits only when the owner has
   the data; when the middle layer owns it, pass it back with a render prop or lift the
   state.
8. Applied (depth, 2.5.3 steps 7-8, +~85 words). The provider-below diagnosis adds the
   real-app check (log the value, find the provider in DevTools, Section 2.5.8);
   Trade-offs add context's hidden dependency (props type no longer says what a reader
   needs; reuse and tests need the provider) and an opinion with a reason on ambient
   values vs per-child props.
9. Applied (depth, 2.5.4 steps 7-8, +~100 words). The dispatch split works only because
   `useReducer`'s `dispatch` is stable; an "actions" object of functions written in the
   provider's render is new each render and changes as often as the cart. Trade-offs
   add the cost of splitting and "split by change frequency, not field by field" (the
   basis for interview follow-up 6).
10. Applied (depth, 2.5.5 and 2.5.6 step 8, +~90 words). 2.5.5: the root/part contract
    is not enforced by types (a misplaced part fails only at render), users learn
    several components, wrong layouts become possible. 2.5.6: render props nest and
    stacked HOCs make wrapping order decide collisions; hooks have neither problem.
11. Applied (interview depth, +~70 words). Q2: the default never changes; Q4: readers
    inside a skipped `children` element still update; Q6: context cannot select a
    slice; Q8: types cannot enforce part placement, so a test covers it; Q10: the rule
    also covers factories such as `createSelect<T>()`. Answers now 81-99 words.
12. Applied (budget). The fixes take the chapter to 6,975 prose words and push seven
    sections past their plan ceilings; the ceilings exist to leave this review headroom
    (decisions.md 2026-11-19), and this review directed it to core steps 7-9 and the
    interview.
13. Declined. A broken/ file and quoted TS2741 for the required-prop point (finding 6):
    the text states the consequence without quoting an error, and adding a file plus
    output would cost ~40 words of the remaining headroom.
14. Declined. A runnable example for the "actions object" claim (finding 9): it is the
    same `Object.is` mechanism the `Literal` provider in context-rerenders.tsx shows
    with real counts; no headroom remains for another example.
15. Declined. A render-props quiz question: the quiz is at 9 questions and interview Q9
    plus Exercise Challenge 1 cover render props.
16. Declined. Interview Q1, Q3, Q5, Q7 and Q9 unchanged: already 81-94 words with a
    mechanism, an example file and a limit each.
17. Declined. Deepening 2.5.8 (clinic): it is not a core section and already gives each
    mistake broken code, real output, symptom, diagnosis and fix.
