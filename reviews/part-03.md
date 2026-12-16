FINAL review: see reviews/part-03-final.md (2026-12-16, covers 3.1-3.11). This file is the interim record and is not edited further.

# Part 03 Review (INTERIM, chapters 3.1-3.5) - Next.js

Date: 2026-12-10. INTERIM: scope is book/03-nextjs chapters 3.1-3.5 (72 section files),
acme-orders/web-next/, examples/3.1-3.5, course/glossary.md, against course/plans/part-03.md
and the chapter plans and reviews 3.1-3.5. Chapters 3.6-3.11 are not written; this review
does not mark Part 03 complete and does not change the "Next:" line in progress.md. A final
Part review is still required after 3.11. Node.js 26.14.0, nextjs.org was NOT reachable from
this session (DNS blocked), so no claim below was checked against the official docs.

## Summary

- Checks pass after the fixes: `node scripts/check-book.mjs book/03-nextjs` (72 files, no
  problems), `node scripts/check-refs.mjs` (2,251 references, 0 broken, 120 forward),
  `npm run typecheck:examples` (both tsconfigs ok), site `npm test` (14 pass); in acme-orders
  `npm --prefix web-next ci`, `npm run typecheck` (tsc, web, web-next: clean), `npm test`
  (253 pass, 0 fail) and `npm run build:web-next` (builds; all seven routes `ƒ`).
- Findings: 0 High, 5 Medium, 7 Low. Fixed in the first pass: 1 Medium (M1), 1 Low (L5). All
  remaining items (M2-M5, L1-L4, L6, L7) are RESOLVED in the interim fix pass of 2026-12-10
  (see the end of this file and the decisions entry of the same date). Open: 0 (one Part 02
  note, see the end).

## 1. Terms

Method: Part plan term table (section 3) against glossary rows and bold definitions in
3.1-3.5 (grep); first appearances of owned terms.

- Owned and defined once, with a glossary row at the right section: App Router, route
  segment, route group, private folder, nested/root layout, file conventions, dynamic /
  catch-all / optional catch-all segment, generateStaticParams, dynamicParams (3.1);
  Server/Client Component, `"use client"`, boundary, serialization, React Server Function,
  request-time API (3.2); streaming, progressive HTML, error/not-found/parallel slots,
  `default.tsx` (3.3); request memoization, waterfall, parallel/sequential fetching, fetch
  cache options (3.4); Cache Components, `"use cache"`, `cacheLife`, `cacheTag`, `updateTag`,
  blocking prerender (3.5). No duplicate glossary row found. No use-before-definition found
  across 3.1-3.5; Parts 01/02 dependencies follow the Part plan (Part 02 cited, Part 01 not
  relied on).
- M1 (Medium, FIXED): static rendering, dynamic rendering and "dynamic API" were defined in
  bold in 3.4.7 but had no glossary rows; "dynamic API" also duplicated "request-time API"
  (3.2.5) without saying so. Added three glossary rows and a cross-reference to Section
  3.2.5 in 3.4.7.
- M2 (Medium, RESOLVED 2026-12-10): Part-plan terms that no section 3.1-3.5 defines, although the plan
  assigns them to these chapters: intercepting route (3.1; zero mentions), Partial
  Prerendering / PPR (3.4; zero mentions, only "partialPrefetching" in 3.5.1-3.5.2),
  `"use cache: private"` and `"use cache: remote"`, `cacheHandlers` / `cacheMaxMemorySize`
  (3.5; the text only says "a shared cache handler", 3.5.8, 3.5.12, 3.5.15, and defers it to
  3.11), `refresh()`, SWR / stale-while-revalidate, publish-your-writes / read-your-writes,
  in-memory cache, and the "cache key" glossary row (3.5.3 uses it, no owned row), `revalidateTag`
  and `revalidatePath` rows (taught in 3.5.5-3.5.6, no glossary rows). See decision 1.
  Resolution: intercepting route (moved to 3.3.7), PPR, static shell and dynamic hole
  (3.4.7), `use cache: private`/`remote`, cache key, in-memory cache (3.5.3), SWR and
  read-your-writes, `revalidateTag`, `revalidatePath` (3.5.5-3.5.6), `partialPrefetching`
  (3.5.2) are defined with glossary rows and real runs; `cacheHandlers` and
  `cacheMaxMemorySize` move to 3.11 and `refresh()` to 3.6 (plan, outline, glossary and the
  forward references updated).
- L1 (Low, RESOLVED 2026-12-10: defined in 3.1.3 with a run; glossary row moved): `template.tsx` is defined only in the 3.1.10 interview section (glossary
  row 3.1.10); the Part plan lists no owner. Consider moving the row to 3.1.3.
- L2 (Low, RESOLVED 2026-12-10: whole table re-sorted, 484 rows, none changed): the glossary rows for 3.2-3.5 are appended in chapter order, not sorted
  alphabetically as the glossary header requires (rows from line 293). check-book does not
  enforce it; sort in the final Part review.

## 2. References and forward references

check-refs: 0 broken. Forward references into 3.6-3.11 (all valid and consistent with
course/outline.md and the Part plan owners): 3.6 (Server Actions: 3.1.1, 3.2.3-3.2.9, 3.3.7,
3.5.5, 3.5.9, 3.5.14), 3.7 (Route Handlers: 3.1.2, 3.1.12, 3.2.5, 3.2.9), 3.8 (auth/Proxy:
3.1.1, 3.1.5, 3.1.8), 3.9 (metadata 3.1.4, 3.1.6; draft/preview 3.2.5), 3.10 (CWV: 3.3.4),
3.11 (3.1.3, 3.1.7, 3.5.8). Items to verify when the targets are written:

- 3.2.5 says `draftMode()` "preview mode of Chapter 3.9"; the Part plan gives 3.9 only
  metadata, SEO, i18n, images and fonts (no draft mode). Either 3.9 must cover it or the
  reference should change (Low, L3, RESOLVED 2026-12-10: draft mode assigned to 3.7 in the
  plan; 3.2.5 now points at Chapter 3.7).
- 3.1.8:57 ("in a bundle (Chapter 3.8)") and 3.1.7:118 ("normalization (Chapter 3.11)") point
  at chapters whose plan rows do not list those topics explicitly (Low, L4, RESOLVED 2026-12-10:
  3.1.7 points at Chapter 3.6 for input validation, 3.1.8 at Chapter 3.11 for secrets, the
  plan owner of both topics).
- 3.3.7 says 3.6 uses a parallel slot for the checkout confirmation; Part plan row 3.6 lists
  no slot. RESOLVED 2026-12-10: the sentence is removed from 3.3.7.
- 3.5.8 sends the shared cache handler to 3.11; the Part plan gave `cacheHandlers` to 3.5
  (RESOLVED 2026-12-10: the plan now gives it to 3.11).

## 3. Lab arc (acme-orders/web-next)

- web-next has package.json, package-lock.json, next.config.ts, tsconfig.json and app/ + src/
  files for 3.1-3.4 (catalog, [sku], cart, (backoffice), shop layout, loading, error,
  not-found, products/*, shop/loadShopData, ui/*). `npm --prefix web-next ci`, `npm run
  typecheck` and `npm run build:web-next` succeed; the build table matches 3.3.9.
- web-next has no `test` script and no test/ folder. The Part plan (section 2/6) says
  acme-orders `npm test` runs both web and web-next suites and that 3.6 and 3.7 add
  web-next/test; none is promised in 3.1-3.5, so this is consistent so far (note for 3.6).
- Deviations already logged in decisions.md and consistent with the text: scaffold defaults
  changed (cacheComponents false, pinned versions, 2026-12-04); root layout reads
  `cookies()` so every route is `ƒ` (3.2.8); Cache Components adoption in web-next
  deferred to 3.6 (3.5.7, 3.5.9). The Part plan lab row 3.5 (use cache on getProduct,
  cacheLife, cacheTag, updateTag action, cacheHandlers probe, web-next/src/cache/*,
  scripts/cache-probe.mjs) is therefore NOT delivered in 3.5; the plan text was not amended
  (M3, Medium, RESOLVED 2026-12-10: the plan row 3.5 is amended and the 3.6 row now
  carries the adoption; see decision 2). Part plan also said the 3.1 route `(backoffice)/page.tsx`
  and 3.3 used `/backoffice` instead (logged in decisions).
- L5 (Low, FIXED): 3.1.6 said `npm test` "still reports its 192 passing tests"; it is 253
  since Part 01 completed. Reworded to "every test passing". 3.2.7 still pastes the real
  output "pass 192" from the time of writing (Low, ACCEPTED: left, because pasted output must stay
  real).
- No conflicts with Part 01/02 files: the only shared edit is acme-orders/package.json
  scripts (dev:web-next, build:web-next, typecheck `tsc -p web-next`); web/ and src/ untouched.
  The planned reuse of `web/src/domain/` by web-next is not used yet (web-next has its own
  src/products); say in 3.6 or log a decision (Low, L6, RESOLVED 2026-12-10: note added to the Part plan
  and decisions.md; reuse is decided in the 3.6 lab, no new file under `acme-orders/web`).

## 4. Versions

Every `::: version` box names Next.js 16.4.6, React 19.3.1 (react-dom 19.3.1), TypeScript
6.0.3, matching course/versions.md. The Node.js figure in the boxes is 26.13.1 while
versions.md pins 26.14.0 (moved 2026-12-01); the same state as Part 02 boxes, which keep
26.13.1 by decision. Needs author decision 3 (RESOLVED 2026-12-10: boxes updated to 26.14.0 after re-running
395 saved example commands on both versions; see decision 3). web-next package.json pins match
(@types/node 26.6.6, @types/react 19.3.0).

## 5. Words (node scripts/word-count.mjs)

| Chapter | Prose words | Budget | Difference |
| --- | --- | --- | --- |
| 3.1 | 6,794 | 6,400 | +6.2% |
| 3.2 | 5,951 | 6,800 | -12.5% |
| 3.3 | 5,661 | 6,400 | -11.5% |
| 3.4 | 5,530 | 6,800 | -18.7% |
| 3.5 | 5,525 | 6,800 | -18.8% |
| 3.1-3.5 | 29,461 | 32,600 | -9.6% |

All five chapters are inside 5,500-7,000. Four are more than 10% under the Part budget
(3.2-3.5), which the Part plan requires ("within 10% of its budget"); 3.4 and 3.5 sit 25 and 30 words
above the floor, so any cut would break the minimum. M4 (Medium, RESOLVED 2026-12-10: lengths accepted, no padding; now 3.1 6,937, 3.2 5,962,
3.3 5,940, 3.4 5,723, 3.5 6,959): decision 4.
The Part total of 73,000 assumes 11 chapters at about 6,640; the remaining six (3.6-3.11)
have 38,400 budgeted; the plan sentence "12 chapters" disagrees with the 11 listed (Low, L7,
RESOLVED 2026-12-10, plan text corrected to 11).

## 6. Cross-chapter Next.js consistency (not checked against nextjs.org: unreachable)

- Async request APIs: 3.1.4 and 3.2.5 consistently say `params`, `searchParams`,
  `cookies()`, `headers()`, `draftMode()` are async in 16; TS2339 for missing await captured.
- Proxy vs middleware: no mention of `proxy.ts` or Middleware in 3.1-3.5 (Part plan allows
  an empty `proxy.ts` forward reference in 3.1; not done, harmless). Version box in versions.md
  covers the rename for 3.8.
- Caching: 3.4 teaches fetch cache options (`force-cache`, `next.revalidate`) and
  `export const dynamic = "force-dynamic"` (3.4.7) with cacheComponents off; 3.5 turns
  cacheComponents on and says nothing about whether those fetch options and route segment
  configs (`dynamic`, `revalidate`, `fetchCache`) still apply under Cache Components. I
  recall that the official docs say some segment configs are not supported with Cache
  Components, but could not verify (Medium, M5 counted in decision 5, RESOLVED 2026-12-10:
  observed on 16.4.6 and stated in 3.5.2 with a `::: version` box; the segment configs
  `dynamic`, `revalidate`, `dynamicParams`, `runtime`, `fetchCache` fail the build, the
  `fetch` options still apply).
- 3.5.2 states `partialPrefetching: true` for new projects after quoting the real build
  warning; the term is not defined or sourced; verify against the same docs page (RESOLVED
  2026-12-10: defined in 3.5.2 from the shipped docs; the unset-option warning and the
  `true` build line were observed; the `<Link>` effect is browser-side and not tested).
- 3.5.5/3.5.6 record that `revalidateTag` / `revalidatePath` from a route handler did not
  change the next response; this is an unexplained behaviour that contradicts the usual
  documented semantics (3.5 review decision 6 asks about it). Re-test with a Server Action in
  3.6 before the final review (see decision 6). RESOLVED 2026-12-10: re-run properly; the
  no-change result was the stale read of stale-while-revalidate, not a demo bug (3.5.5,
  3.5.6, 3.5.9 amended with real output).
- "ƒ everywhere" in web-next (3.2.8) is stated by 3.2.8, 3.3.9, 3.4.8-3.4.9 consistently.

## Fixes applied (meaning-preserving)

(Counts: Mediums M1-M5, Lows L1-L7.)

1. Glossary: rows for static rendering, dynamic rendering, dynamic API (3.4.7).
2. 3.4.7: "dynamic API" now cites the request-time APIs of Section 3.2.5 (paragraph
   re-wrapped, no word-count change beyond +1).
3. 3.1.6: removed the stale "192 passing tests" count.

## Needs author decision

1. M2: add the missing owned terms (intercepting route; PPR; `use cache: private/remote`;
   `cacheHandlers`/`cacheMaxMemorySize`; `refresh()`; SWR and read/publish-your-writes;
   cache key, revalidateTag, revalidatePath rows), or move them in the Part plan to 3.6/3.10/3.11
   or drop them. Adding them needs words in 3.4 and 3.5 (which also helps decision 4).
2. M3: amend the Part plan lab row 3.5 to record the web-next deferral to 3.6 and the new
   file list, or deliver web-next/src/cache in 3.5.
3. Node.js in boxes: 26.13.1 (Parts 02-03) vs 26.14.0 (versions.md); unify by re-running
   or by recording the exception.
4. M4: 3.2-3.5 are 11.5-18.8% under budget; accept (inside the 5,500-7,000 range) or
   lengthen, with M2 as the natural content for 3.4 and 3.5.
5. M5: after nextjs.org is reachable, verify the Cache Components rules for segment configs and
   fetch options and add a version callout in 3.5.
6. Whether to keep the 3.5 invalidation demo as is (honest, incomplete) or re-run it
   with a Server Action in 3.6 and amend 3.5.5/3.5.9 (from reviews/chapter-3.5.md).

## Interim fix pass 2026-12-10

Every open finding above is RESOLVED, and the six "Needs author decision" items were decided
by the orchestrator (decisions.md, 2026-12-10, items 1-7):

1. M2 terms: defined where the plan puts them, or moved (intercepting route to 3.3.7,
   `cacheHandlers`/`cacheMaxMemorySize` to 3.11, `refresh()` to 3.6, draft mode to 3.7).
2. M3: Part plan lab row 3.5 matches the delivered chapter; "12 chapters" is 11.
3. Node.js boxes: 26.14.0 (394/395 example commands identical to the book on 26.13.1 and
   393/395 on 26.14.0; the differences are one timer-flaky example and one pre-existing
   Part 02 mismatch, see below).
4. M4: no padding; lengths 3.1 6,937, 3.2 5,962, 3.3 5,940, 3.4 5,723, 3.5 6,959.
5. M5: Cache Components rules observed and stated in 3.5.2 with a `::: version` box.
6. Invalidation demo: re-run; the earlier result was stale-while-revalidate (3.5.5, 3.5.6).

Corrections found while re-running (not in the first review): the claim that a `"use cache"`
function reading `cookies()` silently caches the first visitor's answer was wrong for 16.4.6
(the build fails); the claim that the `revalidateTag` profile must match the cached function's
profile was unsupported; exercise solutions 1 and 5 in 3.5.15 were wrong for the fixture and
are fixed; the 3.5.3 and 3.5.8 listings now match `app/page.tsx` (`instant = false`).

Out of scope, for the Part 02 owner: `examples/2.6/clinic-test-retries.tsx` prints
"default retry: after 1 s still pending (calls: 1)" on Node.js 26.13.1 and 26.14.0, while
Section 2.6.8 shows "calls: 2".

Checks after this pass (Node.js 26.14.0): `node scripts/check-book.mjs` (72 files, no
problems), `node scripts/check-refs.mjs` (2,270 references, 0 broken, 122 forward),
`npm run typecheck:examples` (both tsconfigs ok), site `npm test` (14 pass), acme-orders
`npm run typecheck` (clean), `npm test` (253 pass, 0 fail), `npm run build:web-next` (builds;
all seven routes `ƒ`). Part 03 is not complete: 3.6-3.11 are unwritten and the progress.md
"Next:" line stays `Part 03 / 3.6`; a final Part review is still required.
