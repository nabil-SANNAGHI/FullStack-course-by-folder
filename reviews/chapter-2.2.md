# Review — Chapter 2.2 Reconciliation, Keys & Component Identity

Reviewed 2026-11-19 (Node.js 26.13.1, React 19.3.1, TypeScript 6.0.3, happy-dom 21.0.4)
against course/brief.md, course/style-guide.md, course/plans/chapter-2.2.md and
course/plans/part-02.md, applying .claude/skills/review-section/SKILL.md to all 12
sections. Fully automatic mode (course/decisions.md 2026-11-18): every finding below
was decided by Claude, applied or declined, and logged in course/decisions.md
(2026-11-19, "Chapter 2.2 review").

Verdict: ready. Status set to complete.

## Chapter-level checks

- Anatomy: all ten items present and in order (2.2.1 = items 1-2, 2.2.2-2.2.5 core,
  2.2.6 lab, 2.2.7 clinic, 2.2.8 exercises, 2.2.9 interview, 2.2.10 quiz, 2.2.11
  summary/cheat sheet/further reading, 2.2.12 Answer Key). Pass.
- Interview: 11 questions, each with model answer and follow-up; 11 follow-up notes
  of 2-3 sentences in 2.2.12. Pass (depth: see finding 3).
- Quiz: 9 questions, no answers in 2.2.10; all 9 answered in 2.2.12, the three code
  questions with re-run output. Pass.
- Exercises: 6 (2 per tier), each with a full solution file and real output in
  2.2.12. Pass.
- Prose words: 6,999 after the fixes (was 6,989), within 5,500-7,000. Sections above
  budget by more than 10%: 2.2.4 924 vs 850 (+9%), 2.2.9 1,069 vs 950 (+13%, the
  deepened answers). Accepted at chapter level.
- Lab: matches plan section 3 (CartLines.tsx exports `CartLine` and
  `CartLines({ lines, locale })`, keyed by `line.productId`, empty-cart message;
  CartLines.test.tsx with the removal, reorder and empty-cart tests; App.tsx unchanged;
  render.tsx gained `rerender`, logged 2026-11-19). `npm test` 9/9 pass, `npm run
  typecheck` exit 0.
- check-book: 25 files, no problems. check-refs: 149 references, 0 broken, 44 forward.
  typecheck:examples: ok.
- Lists/tables (non-code lines): 2.2.1 19%, 2.2.11 20%, all others 0-3%. No tables.
  Pass.
- Teaching steps: every core section (2.2.2-2.2.5) has motivation, an analogy,
  definition with internals, smallest and Acme example, walkthrough with real output,
  "what if" variation, mistakes with broken code/symptom/diagnosis/fix, and its own
  trade-offs and performance/security/testing subsections; steps that do not apply
  (security in 2.2.2 and 2.2.3) say so in one sentence. Pass.
- Version notes: chapter box matches course/versions.md; fiber and Fragment-identity
  notes present. Pass.

## Outputs re-run

Every `$ ` command in the chapter was re-run from its documented folder and diffed
with a script (test durations normalized; the text says they vary).

- 33 commands: 31 examples/quiz/solution/tsc runs from the root and `npm test`,
  `npm run typecheck` from acme-orders/: all match the book exactly, before and after
  the fixes.
- Changed by the fixes: the lab's failing run (now from acme-orders/, new output
  pasted) and the two new production/development runs in 2.2.7 (new output pasted).
- 33 file-titled or excerpt blocks compared with the files on disk: all identical,
  except the intended one below (finding 9).

## Findings and decisions

1. Applied (known item a). examples/2.2/lab/ imported acme-orders/web code, loading
   two React copies. Moved to acme-orders/web/test/before/CartLinesIndexKey.tsx and
   cart-lines-index-key.failing.tsx (imports `../render.tsx` and
   `../../src/domain/money.ts`; the name has no `.test.`, so `npm test` skips it; `tsc -p
   web` type-checks it). 2.2.6 now runs `npx tsx --tsconfig web/tsconfig.json --test
   web/test/before/cart-lines-index-key.failing.tsx | sed '/^ *at /,$d'` from
   acme-orders/ with its real output (same failure, `'' !== 'gift wrap'`). Root
   tsconfig.json "include" is now `["examples/2.*/**/*"]`; every examples/2.1 and 2.2
   `node --import tsx` file still runs from the root. Plan section 3 amended.
2. Applied (known item b). 2.2.7's "no key warning in production" rested on a deleted
   probe. Saved as examples/2.2/clinic-missing-key-modes.tsx (client render without
   `act`, which the production build does not export; verified `typeof act` is
   "undefined" with NODE_ENV=production). Real output: development prints the
   missing-key warning, production prints only the markup. Both runs are shown.
3. Applied in part (known item c). Interview answers were 60-72 words against the
   plan's 70-100. Deepened Q1 (memoization exception; render cost grows with the
   subtree), Q4 (concrete ways reshaping JSX remounts), Q7 (no warning fires), Q8
   (cost of the key reset) and Q9 (DOM rebuilt each render): now 69-84 words. Q2, Q5,
   Q6 and Q10 stay at 63-67 words: raising them too would exceed 7,000, and no further
   cut was possible without losing meaning.
4. Applied. 2.2.6 "To check the tests themselves, I put `key={index}` back ... the note
   and reorder tests failed" reported an unsaved, unshown run. Replaced with a pointer
   to the failing run already shown in Step 3.
5. Applied. 2.2.4 said inserting at the top "is the incident from Section 2.2.1"; the
   incident was a removal. Now "inserting or removing a line shifts every line after
   it ..., as in the incident".
6. Applied. 2.2.6 closing said both tests "assert what a packer sees"; the reorder test
   asserts node identity. Now "Neither checks which key React used".
7. Applied. 2.2.5 claimed a customer-and-order key "makes leaking a draft ...
   impossible"; a key only discards state below it. Now "discards the form's state at
   that boundary by construction".
8. Applied. Terms: "React DevTools" in 2.2.4 now "the React Developer Tools (Section
   2.2.7)"; "SKU" expanded to "stock-keeping unit".
9. Declined. The Step 1 block of 2.2.6 is titled `// file:
   acme-orders/web/src/cart/CartLines.tsx` but shows the index-keyed first version; the
   file on disk has Step 4's fix. Verified the only difference is the two lines in the
   Step 4 excerpt, and the first version is saved verbatim (except import paths) in
   web/test/before/CartLinesIndexKey.tsx. A lab shows a file evolving; the 2.2.6
   decision recorded this.
10. Applied (words). To fund findings 2-3 within 7,000: 2.2.1 scenario and bridge
    tightened (440 -> 413), 2.2.7 intro shortened, 2.2.6 drops a prose repeat of the
    code comment on exact line totals and "Here is why"; meaning unchanged.
11. Applied (format). Reflowed four prose paragraphs with lines over 90 characters
    (2.2.2 trade-offs, 2.2.5 definition and privacy paragraph, 2.2.6 Step 1 notes,
    2.2.9 Q7).
12. Declined, out of scope. examples/2.1/solutions/ex-order-summary.tsx and
    ex-pure.test.tsx still import money.ts from acme-orders/ (no React, so they run
    with one React copy). They predate the 2026-11-19 rule; fix during a Chapter 2.1
    touch-up or the Part 02 review.
