# Review — Chapter 2.8 Forms & Actions: useActionState, useOptimistic & Validation

Reviewed 2026-11-24 (Node.js 26.13.1, React 19.3.1, TypeScript 6.0.3, happy-dom 21.0.4,
@tanstack/react-query 5.108.0, Zod 4.6.7, Vite 8.3.8) against course/brief.md,
course/style-guide.md, course/plans/chapter-2.8.md and course/plans/part-02.md, applying
.claude/skills/review-section/SKILL.md to all 13 sections. Fully automatic mode
(course/decisions.md 2026-11-18): every finding below was decided by Claude, applied or
declined, and logged in course/decisions.md (2026-11-24, "Chapter 2.8 review").

Verdict: ready. Status set to complete.

## Chapter-level checks

- Anatomy: all ten items present and in order (2.8.1 = items 1-2, 2.8.2-2.8.6 core,
  2.8.7 lab, 2.8.8 clinic, 2.8.9 exercises, 2.8.10 interview, 2.8.11 quiz, 2.8.12
  summary/cheat sheet/further reading, 2.8.13 Answer Key). Pass.
- Interview: 10 questions with model answers (80-84 words) and follow-ups; 10
  follow-up notes in 2.8.13. Pass.
- Quiz: 9 questions, no answers in 2.8.11; all answered in 2.8.13, the three code
  questions with re-run output. Pass.
- Exercises: 6 (2 per tier), each with a full solution under examples/2.8/solutions/
  and real output in 2.8.13. Pass.
- Prose words: 6,972 after the fixes (was 6,581), within 5,500-7,000. Per section:
  2.8.2 787, 2.8.3 674, 2.8.4 533, 2.8.5 675, 2.8.6 703; the rest unchanged except
  2.8.7 599 and 2.8.12 189. Core sections pass their plan ceilings on purpose (steps
  7-9, as in Chapter 2.7's review).
- Lab: matches plan section 3 and part-02.md row 2.8 (zod dependency, checkout/schema.ts,
  validate.ts, schema.test.ts, CheckoutForm.tsx + test, fake server re-validation, Cart
  wiring, holdWrites.held). `npm test` 75/75 (names and order identical to the book),
  `npm run typecheck` exit 0, `npm run build:web` identical output (same hashes and
  sizes).
- React 19.3 facts, fetched 2026-11-24: react.dev `<form>` (function action in a
  transition, POST regardless of method, reset after success and after a returned
  validation error, formAction override, action skipped when onSubmit calls
  preventDefault), useActionState (signature, queue, throw cancels queued calls, not
  doubled in Strict Mode, stable dispatch, exact outside-transition error text, no
  built-in reset, aborting does not undo server changes), useFormStatus (fields, parent
  form only, onSubmit transitions count), useOptimistic (signature, Action-only setter,
  same-render convergence, reducer re-run, warning capitalized on react.dev),
  requestFormReset (warns and resets synchronously outside a transition), React 19.3
  post (#35176 onReset "after a Server Action", #35590 submitter, #35790 "action
  state" wording, #34075). react-dom 19.3.1 still exports useFormState.
- Zod 4.6.7 typings: `flattenError`, `treeifyError`, `formatError` declared;
  `ZodString.email()` tagged "@deprecated Use `z.email()` instead"; vendor "zod";
  `"~standard"` and Standard JSON Schema props present. standardschema.dev: version 1,
  vendor, validate returning a result or a promise, optional types, copy/paste allowed
  for implementers; npm: @standard-schema/spec 1.1.0 published 2025-12-15.
- Term ownership: no external store, memoization or Server Action code in the book,
  examples/2.8 or the lab; Server Actions/Functions only as forward references
  (Chapter 3.6). Pass.
- Trust boundary: stated in 2.8.4, 2.8.6 (now "not a security boundary" verbatim), 2.8.7,
  interview Q4/Q9/Q10, with forward references to Part 07 and Part 08. Pass.
- check-book: 103 files, no problems. check-refs: 0 broken. typecheck:examples: ok.
- Lists/tables (non-code lines): 2.8.1 15%, 2.8.5 10% (one comparison table), 2.8.12 26%
  (Further reading; not a teaching section), all others 0%.

## Outputs re-run

Every `$ ` command in the chapter was re-run from the repository root by script and
diffed. Before the fixes: 38 of 38 node/tsc commands matched in content; three blocks
differed only by trailing spaces left by `fold -s` (removed, per the 2026-11-19 rule),
and optimistic-outside.tsx's output matched only when stderr was folded in (tracked
item b). After the fixes: 38 of 38 matched in two full runs. The two `npm install -E
zod@4.6.7` commands (root and acme-orders) were re-run: identical output, no package
file changes. 47 file-titled blocks are identical to their files; 8 excerpt blocks have
every line in their file.

## Tracked items

a. `form.submit()` (2.8.2). The old text said a browser shows React's error in the
   console, which happy-dom cannot show. Sources fetched today: MDN
   HTMLFormElement.submit() ("No submit event is raised"; constraint validation not
   triggered), MDN "javascript: URLs" (usable in a form's `action`; "When a browser
   attempts to navigate to such a location, it parses and executes the script body")
   and MDN requestSubmit() (identical to activating a submit button). The diagnosis now
   says: no submit event, so React never calls the action; the browser navigates to the
   `javascript:` guard, whose script throws the printed message; happy-dom ignores such
   URLs. No console output is claimed. Both MDN pages added to Further reading.
b. optimistic-outside.tsx (2.8.5). Command now
   `node --import tsx examples/2.8/optimistic-outside.tsx 2>&1 | fold -s -w 90`; three
   runs gave the pasted five lines exactly.

## Findings and decisions

1. Applied (tracked a). 2.8.2 diagnosis rewritten on MDN sources; Further reading.
2. Applied (tracked b). 2.8.5 command line.
3. Applied (correctness). react.dev's `<form>` page states that React runs the action
   after onSubmit unless onSubmit calls preventDefault(). Taught in 2.8.2 definitions;
   cited in 2.8.7; 2.8.8's version note no longer rests on a source-code check alone.
4. Applied (correctness). 2.8.5 stated "an updater sees only the state from the
   transition's start" as fact, while its own run re-applied an updater to a new base
   (`likes 11, shown 12`). Now attributed to react.dev as its reason to prefer a
   reducer, with the run's behavior noted.
5. Applied (format). Trailing spaces in pasted output removed (2.8.2, 2.8.3, 2.8.6,
   2.8.7); 127-character prose line in 2.8.5 re-wrapped; four .ts solution blocks in
   2.8.13 tagged `ts`.
6. Applied (depth, 2.8.2 steps 8-9). URL action with GET for address-bar searches;
   hidden fields are user-editable, so the server authorizes the order id (Part 08).
7. Applied (depth, 2.8.3 step 8). useTransition when no result must persist.
8. Applied (depth, 2.8.4 step 7 and progressive enhancement). Full symptom /
   diagnosis / fix for the same-component mistake, citing react.dev's pitfall and the
   isPending alternative; the replay sends FormData captured at the click.
9. Applied (depth, 2.8.5 steps 7-8). Concrete diagnosis for optimistic-vanish and
   optimistic-outside; server-reshaped values shown in a pending style.
10. Applied (depth, 2.8.6 step 9). "Client validation is UX, not a security boundary"
    stated outright, with (c) as proof; async rules cost a request and can go stale;
    shipped schemas reveal their rules.
11. Declined. Lengthening interview answers: all ten give mechanism, file and limit at
    80-84 words; the section is at its 1,050 ceiling and the chapter at 6,972.
12. Declined. Trimming 2.8.12's Further reading (26% list lines): not a teaching
    section; the links are the sources cited in the text.
13. Declined. Rewording "copy it, as the spec allows" (2.8.6): standardschema.dev
    allows copying the code block; the consumer types are that code.
