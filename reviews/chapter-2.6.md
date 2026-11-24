# Review — Chapter 2.6 Server State & Data Fetching

Reviewed 2026-11-24 (Node.js 26.13.1, React 19.3.1, TypeScript 6.0.3, happy-dom 21.0.4,
@tanstack/react-query 5.108.0) against course/brief.md, course/style-guide.md,
course/plans/chapter-2.6.md and course/plans/part-02.md, applying
.claude/skills/review-section/SKILL.md to all 13 sections. Fully automatic mode
(course/decisions.md 2026-11-18): every finding below was decided by Claude, applied or
declined, and logged in course/decisions.md (2026-11-24, "Chapter 2.6 review").

Verdict: ready. Status set to complete.

## Chapter-level checks

- Anatomy: all ten items present and in order (2.6.1 = items 1-2, 2.6.2-2.6.6 core,
  2.6.7 lab, 2.6.8 clinic, 2.6.9 exercises, 2.6.10 interview, 2.6.11 quiz, 2.6.12
  summary/cheat sheet/further reading, 2.6.13 Answer Key). Pass.
- Interview: 10 questions, each with a model answer (80-92 words) and a follow-up; 10
  follow-up notes in 2.6.13. Pass.
- Quiz: 9 questions, no answers in 2.6.11; all 9 answered in 2.6.13, the three code
  questions with re-run output. Pass.
- Exercises: 6 (2 per tier), each with a full solution file under
  examples/2.6/solutions/ and real output in 2.6.13. Pass.
- Prose words: 6,914 after the fixes (was 6,482), within 5,500-7,000. Section ceilings
  exceeded where this review spent the headroom on purpose: 2.6.2 573 (550), 2.6.3 707
  (700), 2.6.5 857 (650), 2.6.6 515 (500), 2.6.7 623 (600), 2.6.10 1,058 (1,050),
  2.6.12 212 (200); see finding 12.
- Lab: matches plan section 3 and part-02.md row 2.6 (fake-server.ts, client.ts,
  ApiContext.tsx, queries.ts with tests; RecentOrders.tsx; test/query.tsx;
  demoOrders.ts deleted; ProductList, OrderTable, Cart, App, main.tsx changed).
  `npm test` 57/57, `npm run typecheck` exit 0, `npm run build:web` ok.
- TanStack Query APIs checked against the 5.108.0 typings
  (query-core build/modern/hydration-Bwo9mbMU.d.ts) and source: `query()` exists and
  `prefetchQuery`/`fetchQuery`/`ensureQueryData` are `@deprecated`; mutation callbacks
  `(variables, context)` / `(data, variables, onMutateResult, context)`; `retry ?? 0`
  for mutations and returned callback promises awaited (mutation.js `execute`);
  `isMutating(filters)` returns the number of pending matching mutations; `scope.id`
  serializes the mutation function (mutations with one id "run one after another");
  `notifyManager` schedules with `systemSetTimeoutZero`. staleTime 0, gcTime 5 minutes,
  query retry 3 with 1/2/4 s delays, refetchOn* defaults: as in the useQuery reference
  and the important-defaults guide. No invented or deprecated-as-current API found.
- Multi-tenant keys: every query key in examples/2.6/ and acme-orders/web/src starts
  with `["tenants", tenantId]` except key-missing-tenant.tsx's deliberate
  `["orders"]` (the mistake). Pass.
- Term ownership: Suspense appears only as "a query can also suspend a component;
  Chapter 2.7" (2.6.3, 2.6.6); `useOptimistic` only as "Chapter 2.8" (2.6.5). No
  useSuspenseQuery, useActionState, memoization or store code. examples/2.6/ imports
  nothing from acme-orders/. Pass.
- check-book: 76 files, no problems. check-refs: 481 references, 0 broken, 96 forward.
  typecheck:examples: ok.
- Lists/tables (non-code lines): 2.6.1 19%, 2.6.2 13%, 2.6.12 15%, all others 0%.
- Version notes: chapter box matches course/versions.md; in-section notes on
  `pending` (2.6.3), `gcTime` (2.6.4), mutation `context` (2.6.5) and the deprecated
  prefetch methods (2.6.6). Pass.

## Outputs re-run

Every `$ ` command in the chapter was re-run from its documented folder by script and
diffed, normalizing test durations, build time and bundle hashes (the text says they
vary); the two `npm install` commands were not re-run (they change the lockfile; the
text says counts vary). Before the fixes: 39 of 39 matched, in two full runs. After
the fixes (two new examples): 41 of 41 matched, in two more full runs. 51 file-titled
blocks compared byte for byte with their files: all identical; 8 excerpt blocks: every
line present in its file. The two new examples were each run 3-5 times with identical
output.

## Open items from the section log

a. Double submit in one task (decisions.md, Section 2.6.5 entry). Confirmed with
   examples/2.6/double-submit.tsx: two `click()` calls in one act callback with
   `disabled={isPending}` place 2 orders (the button is still enabled after the first
   click, disabled 5 ms later); a `useRef` flag set before `mutate` and cleared in
   `onSettled` places 1. The cause is in the source: `notifyManager` delivers the
   pending state on a zero-delay timer. Added to 2.6.5 (finding 1).
b. Interview Q7's overlapping-rollback claim. Proved with
   examples/2.6/optimistic-overlap.tsx: Grace's failing order restores its snapshot
   and erases Hopper's pending row. The same run disproved follow-up 7: a shared
   `scope.id` did not help (`onMutate` runs at once for both; only the writes queue),
   and per-row rollback alone was undone by Grace's `onSettled` refetch. The fix that
   worked: remove only your own row and invalidate only when no other mutation of the
   key is pending. Added to 2.6.5; Q7 now cites the file (findings 2-3).

## Findings and decisions

1. Applied (correctness, 2.6.5). "`disabled={isPending}` stops it on this client" was
   true only for clicks a few milliseconds apart. Added double-submit.tsx with real
   output, the mechanism (notifyManager's timer) and the ref guard (Section 2.4.4),
   cross-referencing tasks to Chapter 1.6.
2. Applied (depth and correctness, 2.6.5 step 7). Third mistake: whole-snapshot
   rollback with overlapping writes, with optimistic-overlap.tsx (four variants),
   symptom, diagnosis and fix. 2.6.8's opening now says "nine mistakes".
3. Applied (correctness, 2.6.13 follow-up 7). It recommended `scope.id` and said
   `onSettled` invalidation "either way" restores the truth; both were contradicted by
   the run. Rewritten to the verified fix.
4. Applied (2.6.10 Q7, Q8; 2.6.13 quiz 8 and follow-up 8). Q7 cites
   optimistic-overlap.tsx instead of stating the race as reasoning; Q8, quiz answer 8
   and follow-up 8 add the ref guard with double-submit.tsx.
5. Applied (2.6.12). The summary adds the overlap and double-submit rules (one
   sentence).
6. Applied (2.6.7 accuracy). "a client created in a component would start empty on
   every render" became "would provide a new, empty cache on every render (Section
   2.6.8)", matching the clinic's finding that mounted readers keep the first client.
7. Applied (2.6.7 trade-offs). One sentence: the lab's whole-snapshot rollback assumes
   one order at a time; overlapping writes need the 2.6.5 fix.
8. Applied (depth, 2.6.2 step 7). Real-app diagnosis: no request in the network panel
   after the click; compare the screen with a fresh read.
9. Applied (depth, 2.6.3 step 7). Real-app diagnosis of the missing tenant: no request
   on the switch; one orders entry without a tenant in the cache's keys.
10. Applied (depth, 2.6.4 step 9). Focus refetch cost and an opinion with a reason:
    raise staleTime rather than turning `refetchOnWindowFocus` off.
11. Applied (depth, 2.6.6 step 7). A waterfall's look in the network panel (a
    staircase of start times).
12. Applied (budget). The fixes take the chapter to 6,914 prose words and push seven
    sections past their plan ceilings; the ceilings exist to leave this headroom
    (decisions.md 2026-11-19), and it went to correctness fixes, core steps 7-9 and
    the interview.
13. Declined. Adding the ref guard and per-row rollback to the lab's Cart and
    `usePlaceOrder`: the lab places one order per cart with the button disabled, the
    text now states the assumption (finding 7), and Chapter 2.8 rebuilds the checkout
    form, where the guard belongs; changing it now would rewrite 2.6.7 code and tests
    for a case the lab's UI does not produce.
14. Declined. Changing cheat-sheet.tsx: it shows one mutation per component with the
    button disabled, which its rules still describe correctly; the summary paragraph
    carries the two new rules.
15. Declined. An idempotency-key example: the server side belongs to Part 07 and the
    chapter's fake API has no such parameter; the text names it with the reference.
16. Declined. Deepening interview answers other than Q7 and Q8 (80-82 words each,
    each with a mechanism, an example file and a limit) and the clinic (not a core
    section; each case already has broken code, output, symptom, diagnosis and fix):
    the remaining headroom is under 90 words.
