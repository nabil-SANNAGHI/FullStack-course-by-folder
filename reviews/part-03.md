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
- Findings: 0 High, 5 Medium, 7 Low. Fixed here: 1 Medium (M1), 1 Low (L5). Open: 4 Medium, 6 Low.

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
- M2 (Medium, OPEN): Part-plan terms that no section 3.1-3.5 defines, although the plan
  assigns them to these chapters: intercepting route (3.1; zero mentions), Partial
  Prerendering / PPR (3.4; zero mentions, only "partialPrefetching" in 3.5.1-3.5.2),
  `"use cache: private"` and `"use cache: remote"`, `cacheHandlers` / `cacheMaxMemorySize`
  (3.5; the text only says "a shared cache handler", 3.5.8, 3.5.12, 3.5.15, and defers it to
  3.11), `refresh()`, SWR / stale-while-revalidate, publish-your-writes / read-your-writes,
  in-memory cache, and the "cache key" glossary row (3.5.3 uses it, no owned row), `revalidateTag`
  and `revalidatePath` rows (taught in 3.5.5-3.5.6, no glossary rows). See decision 1.
- L1 (Low, OPEN): `template.tsx` is defined only in the 3.1.10 interview section (glossary
  row 3.1.10); the Part plan lists no owner. Consider moving the row to 3.1.3.
- L2 (Low, OPEN): the glossary rows for 3.2-3.5 are appended in chapter order, not sorted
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
  reference should change (Low, L3, OPEN).
- 3.1.8:57 ("in a bundle (Chapter 3.8)") and 3.1.7:118 ("normalization (Chapter 3.11)") point
  at chapters whose plan rows do not list those topics explicitly (Low, L4, OPEN); confirm
  at 3.8 and 3.11 time.
- 3.3.7 says 3.6 uses a parallel slot for the checkout confirmation; Part plan row 3.6 lists
  no slot. Confirm in the 3.6 plan.
- 3.5.8 sends the shared cache handler to 3.11; the Part plan gives `cacheHandlers` to 3.5
  (see M2).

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
  (M3, Medium, OPEN; see decision 2). Part plan also said the 3.1 route `(backoffice)/page.tsx`
  and 3.3 used `/backoffice` instead (logged in decisions).
- L5 (Low, FIXED): 3.1.6 said `npm test` "still reports its 192 passing tests"; it is 253
  since Part 01 completed. Reworded to "every test passing". 3.2.7 still pastes the real
  output "pass 192" from the time of writing (Low, OPEN: left, because pasted output must stay
  real; regenerate if desired).
- No conflicts with Part 01/02 files: the only shared edit is acme-orders/package.json
  scripts (dev:web-next, build:web-next, typecheck `tsc -p web-next`); web/ and src/ untouched.
  The planned reuse of `web/src/domain/` by web-next is not used yet (web-next has its own
  src/products); say in 3.6 or log a decision (Low, L6, OPEN).

## 4. Versions

Every `::: version` box names Next.js 16.4.6, React 19.3.1 (react-dom 19.3.1), TypeScript
6.0.3, matching course/versions.md. The Node.js figure in the boxes is 26.13.1 while
versions.md pins 26.14.0 (moved 2026-12-01); the same state as Part 02 boxes, which keep
26.13.1 by decision. Needs author decision 3. web-next package.json pins match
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
above the floor, so any cut would break the minimum. M4 (Medium, OPEN): decision 4.
The Part total of 73,000 assumes 11 chapters at about 6,640; the remaining six (3.6-3.11)
have 38,400 budgeted; the plan sentence "12 chapters" disagrees with the 11 listed (Low, L7,
OPEN, plan text only).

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
  Components, but could not verify (Medium, M5 counted in decision 5, OPEN, needs verification
  against https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheComponents).
- 3.5.2 states `partialPrefetching: true` for new projects after quoting the real build
  warning; the term is not defined or sourced; verify against the same docs page.
- 3.5.5/3.5.6 record that `revalidateTag` / `revalidatePath` from a route handler did not
  change the next response; this is an unexplained behaviour that contradicts the usual
  documented semantics (3.5 review decision 6 asks about it). Re-test with a Server Action in
  3.6 before the final review (see decision 6).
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
