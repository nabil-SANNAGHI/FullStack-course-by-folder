# Review — Chapter 2.3 State: useState, useReducer & State Design

Reviewed 2026-11-19 (Node.js 26.13.1, React 19.3.1, TypeScript 6.0.3, happy-dom 21.0.4)
against course/brief.md, course/style-guide.md, course/plans/chapter-2.3.md and
course/plans/part-02.md, applying .claude/skills/review-section/SKILL.md to all 12
sections. Fully automatic mode (course/decisions.md 2026-11-18): every finding below
was decided by Claude, applied or declined, and logged in course/decisions.md
(2026-11-19, "Chapter 2.3 review").

Verdict: ready. Status set to complete.

## Chapter-level checks

- Anatomy: all ten items present and in order (2.3.1 = items 1-2, 2.3.2-2.3.5 core,
  2.3.6 lab, 2.3.7 clinic, 2.3.8 exercises, 2.3.9 interview, 2.3.10 quiz, 2.3.11
  summary/cheat sheet/further reading, 2.3.12 Answer Key). Pass.
- Interview: 10 questions, each with a model answer (82-87 words) and a follow-up;
  10 follow-up notes in 2.3.12. Pass.
- Quiz: 9 questions, no answers in 2.3.10; all 9 answered in 2.3.12, the three code
  questions with re-run output. Pass.
- Exercises: 6 (2 per tier), each with a full solution file under
  examples/2.3/solutions/ and real output in 2.3.12. Pass.
- Prose words: 6,994 after the fixes (was 6,996), within 5,500-7,000 and within 10%
  of the plan's 6,600. Sections above their budget by more than 10%: 2.3.2 808 vs 750
  (+8%) and all others within 10%. Pass.
- Lab: matches plan section 3 (money.ts `roundHalfEven`/`taxOf` with tests,
  cartReducer.ts + test, Cart.tsx + test, web/test/dom.ts imported first by render.tsx
  with `click`/`type`, optional `onAdd`/`onQuantityChange`/`onRemove`, App.tsx mounts
  `Cart`). `npm test` 23/23, `npm run typecheck` exit 0, `npm run build:web` ok.
  web/test/before/cart-lines-index-key.failing.tsx still fails exactly as in 2.2.6.
- Money: integer minor units throughout; named policy (tax once on the subtotal,
  `roundHalfEven`, BigInt division, safe-integer RangeErrors). See finding 1.
- Term ownership: no teaching of effects, refs, context, memoization, transitions or
  stores; each appears only as a one-sentence forward reference allowed by
  part-02.md section 3. examples/2.3/ imports nothing from acme-orders/. Pass.
- check-book: 37 files, no problems. check-refs: 239 references, 0 broken, 55 forward.
  typecheck:examples: ok.
- Lists/tables (non-code lines): 2.3.1 24% after finding 2 (was 28%), 2.3.3 7% (one
  comparison table of queue steps), 2.3.5 9%, 2.3.11 about 50% (finding 8), others 0%.
- Teaching steps: every core section (2.3.2-2.3.5) has motivation with a broken run,
  an analogy, definition with internals, smallest and Acme example, walkthrough with
  real output, a "what if" variation, mistakes with broken code/symptom/diagnosis/fix,
  and its own trade-offs and performance/security/testing subsections; security in
  2.3.3 is stated as not applying in one sentence. Pass.
- Version notes: chapter box matches course/versions.md; automatic batching (2.3.3)
  and @types/react 19 useReducer inference (2.3.4, backed by a broken/ file). Pass.

## Outputs re-run

Every `$ ` command in the chapter was re-run from its documented folder (examples and
tsc from the root, npm scripts from acme-orders/) and diffed by script, normalizing
test durations, the build time and the bundle hash (the text says they vary).

- 40 commands: all matched the book before the fixes. After finding 1, `npm test`
  (now 23 tests) and `npm run build:web` (new hash, 224.53 kB) were re-run and their
  real output pasted; the re-diff shows 40/40 matching.
- 53 file-titled or excerpt blocks compared with the files on disk: all identical.
- Chapter 2.2's commands re-run against the changed lab: only `npm test` differs (the
  suite grew, expected for a lab that evolves); the before/ failing test is unchanged.

## Findings and decisions

1. Applied (money correctness). `cartTotals` summed line amounts without a
   safe-integer check; `taxOf` catches an unsafe subtotal only through
   `amountMinor * rateBps`, so at a zero tax rate an unsafe subtotal passed silently.
   Added a `Number.isSafeInteger(subtotalMinor)` RangeError in cartReducer.ts, a test
   ("refuses a subtotal outside the safe integer range, even at a zero rate"), and one
   sentence in 2.3.6; re-ran npm test, typecheck and build and pasted the output.
2. Applied (lists). 2.3.1 objectives were 28% of non-code lines; the two Section 2.3.5
   objectives (what to store; who holds an input's value) merged into one bullet.
3. Applied (accuracy). 2.3.5 said browsers "do not let scripts set" a file input's
   value; scripts can clear it. Now "scripts can clear it but never choose a file".
4. Applied (clarity). 2.3.3 version note said "native event handlers", a term the book
   never defines; now "listeners added with `addEventListener`".
5. Applied (words). 2.3.2 repeated the dom.ts code comment about `type` in a separate
   paragraph; folded into the setup paragraph ("Section 2.3.5 uses its `type`
   helper"), saving 15 words to fund findings 1, 3 and 4.
6. Applied (format). Reflowed prose lines over 90 characters (2.3.1 scenario, 2.3.7
   Strict Mode diagnosis) and broken wraps (2.3.2 local-variable paragraph, 2.3.3
   definition, trade-offs and testing paragraphs).
7. Declined. Plan names examples/2.3/clinic-setter-in-render.tsx and
   clinic-uncontrolled-to-controlled.tsx; the chapter uses
   broken/setter-in-render.tsx (it fails strict type checking, so it belongs in
   broken/) and clinic-uncontrolled-switch.tsx. Both choices are correct and logged in
   the section log; renaming gains nothing.
8. Declined. 2.3.11 is about 50% bullets because Further reading is a link list. The
   25% rule covers teaching sections; 2.3.11 is a reference section, and its summary
   is prose.
9. Declined. Interview answers (82-87 words) and the Answer Key (722 words) meet the
   plan; deepening them would push the chapter over 7,000 with no weaker passage left
   to trade without losing meaning.
10. Declined. The 2.2.6 `npm test` output and file blocks no longer match the current
    lab files, because 2.3 extends them. A lab shows each chapter's state; the 2.2
    review set this precedent (its finding 9).
