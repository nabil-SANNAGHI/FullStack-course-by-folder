# Chapter 3.3 — Layouts, Loading, Error & Not-Found UI

Status: approved (automatic, 2026-12-04)

Part: 03 (course/plans/part-03.md, row 3.3). Prerequisites: 3.1 (slots), 3.2 (server/client
boundary), 2.7 (Suspense, Error Boundaries).

## Sections

| # | Section | File | Words |
| --- | --- | --- | --- |
| 1 | Why this matters | 3.3.01-why-this-matters.md | 350 |
| 2 | Nested layouts and what survives navigation | 3.3.02-nested-layouts.md | 600 |
| 3 | `loading.tsx` and Suspense boundaries | 3.3.03-loading-and-suspense.md | 650 |
| 4 | Streaming and progressive HTML | 3.3.04-streaming.md | 600 |
| 5 | `error.tsx` and where errors are caught | 3.3.05-error-boundaries.md | 600 |
| 6 | `not-found.tsx` and placement | 3.3.06-not-found.md | 450 |
| 7 | Parallel routes and `default.tsx` | 3.3.07-parallel-routes.md | 550 |
| 8 | Lab A: storefront chrome, skeleton and error UI | 3.3.08-lab-shop-chrome.md | 600 |
| 9 | Lab B: backoffice group, staff route, not-found | 3.3.09-lab-backoffice.md | 550 |
| 10 | Common mistakes and debugging clinic | 3.3.10-common-mistakes.md | 350 |
| 11 | Exercises | 3.3.11-exercises.md | 200 |
| 12 | Interview questions | 3.3.12-interview.md | 900 |
| 13 | Self-check quiz | 3.3.13-quiz.md | 150 |
| 14 | Summary, cheat sheet and further reading | 3.3.14-summary.md | 200 |
| 15 | Answer Key | 3.3.15-answer-key.md | 650 |

Total: 6,800 prose words (5,500-7,000). Budgets are ceilings (+10%).

## Terms

Owns: streaming; progressive HTML; Suspense boundary for a segment (`loading.tsx`);
error boundary slot (`error.tsx`); `not-found.tsx` placement; parallel route slot;
`default.tsx`.

Existing terms referenced: layout.tsx, loading.tsx, error.tsx, not-found.tsx (3.1.2);
Suspense (2.7.2); Error Boundary (2.7.3); route group (3.1.5); Server/Client boundary
(3.2.4).

## Lab

Creates `web-next/app/(shop)/layout.tsx`, `(shop)/loading.tsx`, `(shop)/error.tsx`,
`(shop)/not-found.tsx`, `(backoffice)/layout.tsx`, `(backoffice)/page.tsx`,
`(backoffice)/staff/orders/page.tsx`, `src/ui/Skeleton.tsx`; the shop layout wraps the
catalog and cart, the root layout keeps only the document. The shop layout must not read
`cookies()` again (3.2.8 already does in the root layout).

## Versions

Next.js 16.4.6, React 19.3.1, TypeScript 6.0.3, Node.js 26.13.1. Streaming and Suspense
behaviour is version-sensitive; the `loading.tsx` boundary and `error.tsx` placement
follows https://nextjs.org/docs/app/api-reference/file-conventions/loading (fetched
2026-12-04).
