# Review — Chapter 2.4 Effects, Refs & Synchronizing with External Systems

Reviewed 2026-11-20 (Node.js 26.13.1, React 19.3.1, TypeScript 6.0.3, happy-dom 21.0.4)
against course/brief.md, course/style-guide.md, course/plans/chapter-2.4.md and
course/plans/part-02.md, applying .claude/skills/review-section/SKILL.md to all 13
sections. Fully automatic mode (course/decisions.md 2026-11-18): every finding below
was decided by Claude, applied or declined, and logged in course/decisions.md
(2026-11-20, "Chapter 2.4 review").

Verdict: ready. Status set to complete.

## Chapter-level checks

- Anatomy: all ten items present and in order (2.4.1 = items 1-2, 2.4.2-2.4.6 core,
  2.4.7 lab, 2.4.8 clinic, 2.4.9 exercises, 2.4.10 interview, 2.4.11 quiz, 2.4.12
  summary/cheat sheet/further reading, 2.4.13 Answer Key). Pass.
- Interview: 10 questions, each with a model answer (80-94 words, all within the plan's 80-100) and a follow-up;
  10 follow-up notes in 2.4.13. Pass.
- Quiz: 9 questions, no answers in 2.4.11; all 9 answered in 2.4.13, the three code
  questions with re-run output. Pass.
- Exercises: 6 (2 per tier), each with a full solution file under
  examples/2.4/solutions/ and real output in 2.4.13. Pass.
- Prose words: 6,973 after the fixes (was 6,598), within 5,500-7,000. Section
  ceilings exceeded only where this review spent the headroom on purpose: 2.4.2 811
  (700), 2.4.3 770 (700), 2.4.4 724 (650), 2.4.6 603 (530), 2.4.10 1,082 (1,050); see
  finding 9.
- Lab: matches plan section 3 (useLocalStorageState.ts + test with corrupt data, guard
  failure, key change and failing `setItem`; `isCartState` + test; Cart.tsx `tenantId`,
  key `acme-orders:cart:<tenantId>:v1`, `setCart` updater over the pure reducer,
  ref-callback Map + `flushSync` focus; CartLines `quantityRef`; App `tenantId`;
  Cart.test.tsx +3 tests). `npm test` 31/31, `npm run typecheck` exit 0,
  `npm run build:web` ok (same hash as pasted).
- localStorage safety: reads are lazy, wrapped in try/catch and validated by a type
  guard that also checks the reducer's invariants (unique products, one currency);
  writes catch quota/disabled errors; the key carries tenant and version; the key change
  re-reads during render so one tenant's value is never written under another's key;
  the security paragraph covers XSS exposure, no tokens or personal data, and server
  recomputation. Pass.
- Effects guidance: "would this run if the user did nothing?", derived state in render
  (with a real render-count example), handlers for interactions; cleanup taught for
  listeners (including AbortSignal), timers, subscriptions and requests; races fixed by
  ignore flag and AbortController with only AbortError ignored. See findings 3 and 4.
- Term ownership: no context, data-fetching library code, Suspense, transitions,
  Activity or memoization taught. TanStack Query is named once (2.4.3, allowed forward
  mention), memoization once in 2.4.13 (Chapter 2.10 forward reference), "tenant
  context" once in 2.4.7 as the plan's Chapter 2.5 forward reference.
  examples/2.4/ imports nothing from acme-orders/. Pass.
- check-book: 50 files, no problems. check-refs: 322 references, 0 broken, 70 forward.
  typecheck:examples: ok.
- Lists/tables (non-code lines): 2.4.1 20%, 2.4.12 12%, all other sections 0%.
- Teaching steps: each core section has a motivation with a broken run, an analogy,
  the definition with internals, smallest and Acme examples, walkthroughs with real
  output, "what if" variations, mistakes with broken code/symptom/diagnosis/fix, and
  its own Trade-offs and Performance/security/testing subsections (2.4.5 shares them
  across its three APIs, as planned; security stated as not applying in one sentence).
- Version notes: chapter box matches course/versions.md; Strict Mode effects (2.4.2),
  useEffectEvent 19.2 (2.4.3), React 19 refs and @types/react 19 (2.4.4, backed by two
  broken/ files), Fragment refs 19.3 (2.4.5). Pass.

## Outputs re-run

Every `$ ` command in the chapter was re-run from its documented folder (examples and
tsc from the root, `npm` and `npx tsx` from acme-orders/) and diffed by script,
normalizing test durations, the build time and the bundle hash (the text says they
vary). 44 commands: 44 matched, before and after the fixes (no fix changed code).
50 file-titled or excerpt blocks compared with the files on disk: all identical.
Two throwaway probes (deleted, not quoted) confirmed the claims added by findings 4
and 6.

## Findings and decisions

1. Applied (format). 2.4.1 had a 100-character prose line and broken wraps in the
   scenario and prerequisites; reflowed. New paragraphs in 2.4.2, 2.4.4 and 2.4.10
   reflowed to 88 columns.
2. Applied (undefined term). 2.4.2 used "the paint" before 2.4.5 glossed it; 2.4.2 now
   says "when the browser draws the new pixels".
3. Applied (depth, "you might not need an effect", +~95 words). 2.4.2 Trade-offs now
   names react.dev's guide and gives the usual misuses a home: reset state on a prop
   change with `key` (Section 2.2.5), notify a parent in the same handler, and fold
   effect chains into one handler or reducer action (Section 2.3.4).
4. Applied (correctness/depth, +~70 words). 2.4.3: both race fixes stop a late answer
   but not an early one: after A is shown and B is clicked, the heading says B while the
   lines are A's until B answers (probe: "Order B-2: 2 x Mug" between the two). Added
   the remedy: keep the id with the data and render "loading" on mismatch, or
   `key={orderId}`.
5. Applied (depth, step 7, +~25 words). 2.4.4 mistake diagnosis now explains why a
   render-time ref read looks intermittent (the screen catches up on unrelated renders,
   as quiz 7 shows).
6. Applied (depth, step 9, +~50 words). 2.4.4 performance: `useRef(new Map())`
   evaluates its argument on every render; for an expensive object, initialize once
   with the allowed `if (ref.current === null)` write.
7. Applied (depth, step 8, +~70 words). 2.4.6 Trade-offs: a custom hook's parameters
   become its effects' dependencies, so an object built in render restarts
   `useDebouncedValue`'s timer on every render; recommend primitives or module-level
   values, as the lab's guard is. (A probe showed no self-sustaining loop, so the text
   claims only "restarts on every render".)
8. Applied (interview depth, +~32 words). Q1 adds `key` for resets; Q5 adds that the
   same signal removes listeners (effect-missing-cleanup.tsx); Q9 adds that a layout
   effect's state updates render before the paint (react.dev useLayoutEffect
   reference); Q10 adds that the server recomputes prices. Q9 and Q10 were then
   trimmed back to 93 and 91 words.
9. Applied (budget). The fixes take the chapter to 6,973 prose words, under the 7,000
   cap, and push five sections past their plan ceilings. The ceilings exist to leave
   this review headroom (decisions.md 2026-11-19), and the brief for this review
   directed the headroom to core steps 7-9 and interview answers.
10. Declined. A `typeof window` guard in `useLocalStorageState` for server rendering:
    the lab's web app is client-only Vite; server rendering arrives with Next.js in
    Part 03, which owns that concern.
11. Declined. `.catch` rethrowing non-abort errors (2.4.3, ex-customer-lookup.tsx)
    becomes an unhandled rejection rather than UI state; that is the intended "do not
    swallow" lesson, and error UI belongs to Chapter 2.6's server-state library.
12. Declined. Removing "tenant context" from 2.4.7: the plan's lab section names it as
    the Chapter 2.5 forward reference; it teaches nothing about context.
13. Declined. A runnable example for the stale-display gap (finding 4): the chapter has
    27 words of headroom left, and the claim is backed by race-condition.tsx's mechanism
    plus the probe; Chapter 2.6's server-state library handles it in code.
14. Declined. Interview Q2-Q4 and Q6-Q8 unchanged: already 80-84 words with a mechanism,
    an example file and a limit each; no headroom remains.
