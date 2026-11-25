# Review — Chapter 2.9 Client State Management at Scale

Reviewed 2026-11-25 (Node.js 26.13.1, React 19.3.1, TypeScript 6.0.3, happy-dom 21.0.4,
zustand 5.1.0, @reduxjs/toolkit 2.14.0, react-redux 9.3.1, immer 11.2.10, Vite 8.3.8)
against course/brief.md, course/style-guide.md, course/plans/chapter-2.9.md and
course/plans/part-02.md, applying .claude/skills/review-section/SKILL.md to all 13
sections. Fully automatic mode (course/decisions.md 2026-11-18): every finding below was
decided by Claude, applied or declined, and logged in course/decisions.md (2026-11-25,
"Chapter 2.9 review").

Verdict: ready. Status set to complete.

## Chapter-level checks

- Anatomy: all ten items present and in order (2.9.1 = items 1-2, 2.9.2-2.9.6 core,
  2.9.7 lab, 2.9.8 clinic, 2.9.9 exercises, 2.9.10 interview, 2.9.11 quiz, 2.9.12
  summary/cheat sheet/further reading, 2.9.13 Answer Key). Pass.
- Interview: 10 questions, model answers 80-87 words, one follow-up each; 10 follow-up
  notes in 2.9.13. Pass.
- Quiz: 9 questions, no answers in 2.9.11; all answered in 2.9.13, the three code
  questions with re-run output. Pass.
- Exercises: 6 (2 per tier), each with a full solution under examples/2.9/solutions/
  and real output in 2.9.13. Pass.
- Prose words: 6,951 after the fixes (was 6,596), within 5,500-7,000. Changed sections:
  2.9.2 657, 2.9.3 717, 2.9.4 691, 2.9.5 609, 2.9.6 644 (core sections pass their plan
  ceilings on purpose, for steps 7-9, as in earlier reviews); the rest unchanged.
- Lab: matches plan section 3 and part-02.md row 2.9 (zustand dependency, store/storage.ts,
  cartStore.ts + test, CartStoreProvider.tsx, preferencesStore.ts + test, CartBadge,
  Cart/CartLines/App changes, tests). `npm test` 86/86 with names and order identical
  to the book, `npm run typecheck` exit 0, `npm run build:web` identical output (same
  hashes and sizes; duration aside).
- Tenant isolation and safe persistence: taught in 2.9.5 (scoped store keyed by tenant,
  global-store leak shown with real output, guarded `merge`, failing storage wrapped)
  and proven in the lab by cartStore.test.ts (own key per tenant, no shared lines,
  corrupt and guard-rejected data, throwing storage), Cart.test.tsx (t-2 sees an empty
  cart; corrupt data) and App.test.tsx (tenant switch shows that tenant's cart and
  badge). Pass.
- Facts, fetched 2026-11-25: react.dev useSyncExternalStore (subscribe returns cleanup;
  a different subscribe per render resubscribes; getSnapshot same value while unchanged,
  immutable or cached; the "should be cached" error; a store mutated during a
  transition restarts it as blocking after a second getSnapshot before commit;
  suspending on store values discouraged; omitted getServerSnapshot throws on the
  server; built-in state preferred). The page does not use the word "tearing"; the book
  attributes that term to Section 2.7.4, not to react.dev. Zustand migrating-to-v5
  (equality function removed, createWithEqualityFn needs use-sync-external-store, new
  references loop, complete state with replace, persist no write at creation in v5 and
  4.5.5); Zustand persisting guide (storage-event rehydration FAQ). redux.js.org
  react-redux hooks (`===` default, runs per dispatch, shallowEqual, dev checks default
  once since 8.1.0, stable dispatch); react-redux v9.1.0 release notes (`.withTypes`).
  Immer "Returning new data" (modify or return, not both; `void` trick) and
  "Auto freezing" (recursive freeze). Installed sources: zustand react.mjs calls
  React.useSyncExternalStore; zustand/shallow re-exports useShallow; persist messages;
  devtools `enabled` option in typings; react-redux uses
  useSyncExternalStoreWithSelector; RTK exports `createNextState` (Immer's produce);
  RTK has 6 dependencies, react-redux 2.
- Term ownership: memoization only as forward references to Chapter 2.10 (2.9.3,
  2.9.6 and react-redux's quoted warning); no memo/useMemo/useCallback/createSelector
  code in the book, examples/2.9 or the lab. Pass.
- check-book: 116 files, no problems. check-refs: 0 broken. typecheck:examples: ok.
- Lists/tables (non-code lines): 2.9.1 16%, 2.9.6 13% (one comparison table), 2.9.7
  12% (one comparison table), 2.9.12 15%, all others 0%.

## Outputs re-run

Every `$ ` command in the chapter was re-run from the repository root (lab commands
from acme-orders/) by script and diffed, ignoring the trailing spaces `fold -s` adds
(none are in the book). Before the fixes: 42 of 43 node/tsc commands matched; the
2.9.4 `npx tsc -p examples/2.9/broken | fold -s -w 90` output no longer matched,
because Section 2.9.6 added broken/immer-arrow-push.ts to the same project (fixed,
item 1). After the fixes: 43 of 43 matched in two full runs; the cheat sheet was run
twice more after its edit (output unchanged). The three npm install commands, re-run,
print "up to date" (packages already installed) with no package file changes; the
book shows the first installation's output. 58 file-titled blocks are identical to
their files; 8 excerpt blocks have every line in their file. The lab's line counts in
the comparison table (37, 45 + 29, 33) match the files.

## Findings and decisions

1. Applied (stale output). 2.9.4's compiler-error command now selects its own file:
   `npx tsc -p examples/2.9/broken | sed -n '/replace-partial/,$p' | fold -s -w 90`;
   the pasted output is unchanged and matches.
2. Applied (correctness). 2.9.6 table: react-redux 9.3.1 has 2 dependencies
   (use-sync-external-store and @types/use-sync-external-store), not 1; consistent with
   "added 10 packages".
3. Applied (correctness, cheat sheet). `merge` spread the whole saved object over the
   current state, so a saved `"add"` key could overwrite the action, contradicting the
   "storage is untrusted" comment. Now copies only `lines`; re-run, same output.
4. Applied (format). Three prose lines of 131-154 characters in 2.9.2 re-wrapped.
5. Applied (depth, 2.9.2 steps 7-9). Diagnosis for the shared-state mistake (who reads
   it; move it down; the colocated row is the target); when not to use the URL; JSX
   text is escaped but a parameter in `href` or HTML must be checked against allowed
   values; test a hand-edited link.
6. Applied (depth, 2.9.3 steps 7 and 9). Symptom and cost of resubscribing (react.dev
   cited), stable `store.subscribe` as an alternative fix; store-level tests (equal
   value notifies no one, unsubscribe removes the listener) and resetting module stores.
7. Applied (depth, 2.9.4 steps 8-9). When not to use Zustand (context for rarely
   changing values, TanStack Query for fetched data); devtools middleware exposes state,
   so disable it in production with `enabled`.
8. Applied (depth, 2.9.5 steps 7-8). Diagnosis for persisting derived values; persist
   does not watch other tabs, with Zustand's documented `storage`-event fix.
9. Applied (depth and accuracy, 2.9.6 steps 7 and 9). The diagnosis said the stack
   "ends in Immer"; now "the top frames are Immer's" and names the action type
   `cart/noteChanged`; Immer's proxy cost on hot reducers (measure, Chapter 2.10); the
   reducer test needs no store, React or DOM. A drafted claim about the Redux DevTools
   log for a throwing action was dropped as unverified.
10. Declined. Lengthening interview answers: all ten give mechanism, example file and
    limit at 80-87 words; the section is at 1,047 of its 1,050 ceiling and the chapter
    at 6,951.
11. Declined. Re-wrapping table rows over 90 characters (2.9.6 rows of 94-95, the lab
    table's 91) and 2.9.12's 91-character link line: Markdown table rows and links
    cannot wrap; check-book accepts them.
12. Declined. Naming react.dev's `useCallback` alternative for `subscribe` in 2.9.3:
    memoization belongs to Chapter 2.10, and the module-level fix is complete.
