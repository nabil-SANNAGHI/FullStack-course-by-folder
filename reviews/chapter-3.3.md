# Review — Chapter 3.3 Layouts, Loading, Error & Not-Found UI

Reviewed 2026-12-04 (Next.js 16.4.6, React 19.3.1, TypeScript 6.0.3, Node.js 26.13.1).

Verdict: ready. Status set to complete.

## Chapter-level checks

- Anatomy: 3.3.1 why/objectives/prerequisites, 3.3.2-3.3.7 core, 3.3.8-3.3.9 lab,
  3.3.10 clinic, 3.3.11 exercises, 3.3.12 interview (10), 3.3.13 quiz (9), 3.3.14
  summary + cheat sheet, 3.3.15 Answer Key. Pass.
- Prose: 5,661 words, 519 code words, within 5,500-7,000. Per section: 421, 373, 413,
  481, 448, 359, 362, 224, 352, 403, 316, 649, 143, 245, 472.
- Exercises: 6 (2/2/2); answers in 3.3.15 with real statuses and the verified build error.
- Lab: `(shop)/layout.tsx`, `(shop)/loading.tsx`, `(shop)/error.tsx`,
  `(shop)/not-found.tsx`, `(backoffice)/layout.tsx`, `(backoffice)/backoffice/page.tsx`,
  `(backoffice)/staff/orders/page.tsx`, `src/ui/Skeleton.tsx`; root layout reduced to
  document, metadata and tenant badge.

## Evidence re-run

- Build tables: ui-app (`○ /, ○ /_not-found, ƒ /boom, ƒ /catalog/[sku], ○ /missing, ƒ /slow`),
  parallel (`○ /, ○ /_not-found, ○ /settings`), web-next (all routes `ƒ`).
- Streaming: `ttfb=0.029389 total=1.223602`; body contains `data-skeleton="shop"` and
  `data-slow="ready"`.
- Not-found: `/catalog/nope` → 200 + "No such product"; `/missing` → 404 + default UI;
  `/staff/nope` → 404 + root `<h1>Not found</h1>`.
- Errors: prerender throw fails the build (`boom in the segment`, digest 1128828264);
  request-time throw returns 200 with the skeleton body; `error.tsx` without
  `"use client"` fails the build with "must be a Client Component".
- Parallel: default renders `<aside><p>No team selected</p></aside>`; deleting it gives
  `Unmatched app pages`.
- web-next curls: header/footer on `/catalog`, no footer on `/`, staff aside on
  `/backoffice` and `/staff/orders`.
- acme-orders typecheck clean, tests 192/192; site tests 14/14; examples typecheck both
  configs; check-book 309 files clean; check-refs 0 broken, 186 forward.

## Deviations

- Staff home at `/backoffice` instead of the plan's `(backoffice)/page.tsx`; the
  collision was silent at build time, so the plan's file would have produced a route that
  was never served (recorded in decisions).
- 3.3.8 is 224 prose words against a 600 ceiling and 3.3.12 is 649 against 900; the chapter
  total is within the 5,500-7,000 target, so budgets were treated as ceilings rather than
  targets. No content promised by the plan is missing.
- `(shop)/error.tsx` and `loading.tsx` cover all shop routes by design; the conversation
  about per-route boundaries is in 3.3.11 exercise 1 and 3.3.15.

## Needs author decision

None.
