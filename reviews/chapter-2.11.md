# Review — Chapter 2.11 Accessibility, Styling & Design Systems

Reviewed 2026-11-26 (Node.js 26.13.1, React 19.3.1, TypeScript 6.0.3, happy-dom 21.0.4,
dom-accessibility-api 0.7.1, Vite 8.3.8) against course/brief.md, course/style-guide.md,
course/plans/chapter-2.11.md and course/plans/part-02.md, applying
.claude/skills/review-section/SKILL.md to all 14 sections. Fully automatic mode
(course/decisions.md 2026-11-18): every finding below was decided by Claude, applied or
declined, and logged in course/decisions.md (2026-11-26, "Chapter 2.11 review").

Verdict: ready. Status set to complete.

## Chapter-level checks

- Anatomy: all ten items present and in order (2.11.1 = items 1-2, 2.11.2-2.11.7 core,
  2.11.8 lab, 2.11.9 clinic, 2.11.10 exercises, 2.11.11 interview, 2.11.12 quiz,
  2.11.13 summary/cheat sheet/further reading, 2.11.14 Answer Key). Pass.
- Interview: 10 questions with model answers and a follow-up each; 10 follow-up notes in
  2.11.14. Pass.
- Quiz: 9 questions, no answers in 2.11.12; all answered in 2.11.14 (three code
  questions with real output). Pass.
- Exercises: 6 (2 per tier), each with a full solution in examples/2.11/solutions/ and
  real output in 2.11.14. Pass.
- Prose words: 6,988 after the fixes (was 6,582), within 5,500-7,000. Changed sections:
  2.11.2 545, 2.11.3 619, 2.11.4 557, 2.11.5 536, 2.11.6 498, 2.11.7 537, 2.11.9 398,
  2.11.10 211, 2.11.11 1,054 (core sections pass their plan ceilings on purpose, for
  steps 7-9, as in earlier reviews).
- Lists/tables (non-code lines): 2.11.1 17%, 2.11.2 11% (one comparison table), 2.11.6
  12% (one comparison table), 2.11.13 18%, all others 0%.
- Lab: matches plan section 3 and part-02.md row 2.11 (deviations logged for 2.11.8),
  plus the a11y.test.tsx added in 2.11.9 (item 1). `npm test` and
  `npm run test:compiled` 112/112, `npm run typecheck` exit 0, `npm run build:web` ok.
- Facts re-fetched 2026-11-26: MDN `<dialog>` (showModal implies aria-modal true; do not
  toggle `open`; Escape fires `cancel` first; method="dialog" sets returnValue), APG
  tabs (aria-orientation vertical, Home/End optional, wrapping, tabpanel tabindex 0 only
  when its first content is not focusable), vite.dev features (any `.module.css` is a
  CSS Module; async-chunk CSS split), MDN `:focus-visible` (clicked button generally no
  ring; removing focus styles hurts keyboard users), MDN Using CSS custom properties
  (invalid or undefined substitution falls back to inherited or initial value). Earlier
  section fetches (WCAG 2.2, WAI-ARIA 1.2, accname 1.2, HTML standard) are in the
  section entries. Browser-only behavior is stated from specs/MDN or the logged Chrome
  probes, never from headless runs.
- check-book: 144 files, no problems (long lines left only in 2.11.13's URL list).
  check-refs: 0 broken (93 forward). typecheck:examples: ok.

## Outputs re-run

Every `$ ` command in the chapter was re-run by script (lab and acme-orders commands
from acme-orders/) and diffed, twice after the fixes: 44 of 48 run commands matched
in both runs (three npm installs not re-run; no package changes). The rest differ only
where expected: the build's "built in" duration (the text says it varies), Step 2's
96-test output (the state before the lab's tests), and Step 10's two 111-test outputs,
the lab's end state; with web/src/a11y.test.tsx moved away both reproduced byte for
byte. 83 file-titled and excerpt blocks match their files (every excerpt line found);
2.11.2's a11y.ts listing is a correct prefix of the file (logged decision).

## Findings and decisions

1. Applied (logged item, a11y helper). acme-orders/web/test/a11y.ts lacked
   `checkIdRefs`, although 2.11.9 and interview Q10 say to run it in component tests
   and 2.11.8 says to copy examples/2.11/a11y.ts (which now contains it). The function
   is appended (the copy equals the examples file below its 5-line header, so 2.11.8's
   excerpt is unchanged) and a new web/src/a11y.test.tsx checks the loaded app, a
   failed checkout and the open Clear-cart dialog. It found no broken reference in the
   app; a mutation probe (Field's error id renamed) made it fail with one line per
   input. Shown in 2.11.9 with real output; suite now 112 tests.
2. Applied (consistency, 2.11.10). The vertical-tabs exercise now asks that the list be
   marked vertical as the APG tabs pattern asks, so the Answer Key's
   `aria-orientation` test is not an unstated requirement.
3. Applied (accuracy, 2.11.4). Tabpanel `tabIndex={0}` qualified: the APG asks for it
   when the panel's first content is not focusable.
4. Applied (clarity/format, 2.11.6). A 130-character line "Legacy.module.css made the
   last two rules" re-wrapped and reworded ("produced ... (see Common mistakes)").
5. Applied (depth, 2.11.2 steps 8-9). ARIA's upkeep cost (a deleted key handler on a
   `div role="button"` ships unnoticed); why role queries catch regressions that class
   queries miss.
6. Applied (depth, 2.11.3 steps 7-8). Second mistake: an error id replacing the hint's
   id, with a describeField diagnosis; `status` vs `alert` (WAI-ARIA 1.2: assertive
   updates are presented immediately).
7. Applied (depth, 2.11.4 steps 7, 9). Positive `tabIndex` mistake with diagnosis and
   fix; test the Tab stops after every key.
8. Applied (depth, 2.11.5 step 9). Performance of a closed dialog; test every close
   path because each takes a different branch of the effect.
9. Applied (depth, 2.11.6 steps 8-9). CSS Modules share no values (tokens' job);
   scoping hides nothing (class map ships); the identity-map hook for variant tests.
10. Applied (depth, 2.11.7 step 7). A misspelled `var()` token falls back silently to
    the inherited or initial value (MDN); diagnosis and a definedness check.
11. Applied (interview Q10). Names Acme's a11y.test.tsx as the place `checkIdRefs` runs.
12. Declined. Updating 2.11.8's Step 10 outputs to 112 tests: they show the lab's end
    state (reproduced); 2.11.9 states the new count, as earlier chapters keep lab
    snapshots.
13. Declined. Changing the lab copy's header comment to name Section 2.11.9: it would
    break 2.11.8's lines 1-5 excerpt and cite a later section.
14. Declined. Longer interview answers beyond Q10: the chapter is at 6,988 of 7,000;
    the remaining headroom went to core steps 7-9.
15. Declined. Wrapping 2.11.13's long further-reading lines: they are single URLs.
