# Chapter 3.2 — Server Components, Client Components & Boundaries

Status: approved (automatic, 2026-12-04)

Part: 03 (course/plans/part-03.md, row 3.2). Prerequisites: 3.1 (App Router, layouts,
async params), 2.1 (components), 2.5 (context), 2.7 (Suspense, Error Boundaries).

## 1. Anatomy and sections

| # | Section | File | Anat. | Concepts | Terms defined | Words |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Why this matters | 3.2.01-why-this-matters.md | 1-2 | The button that must run in the browser; the page that must not ship data | — | 350 |
| 2 | Server Components | 3.2.02-server-components.md | 3 | Default in `app/`; run on server; no client JS; async; direct data access | Server Component (Next.js sense) | 550 |
| 3 | Client Components and `"use client"` | 3.2.03-client-components.md | 3 | Directive scope (file + import graph); hydration; useState/onClick; client bundle | Client Component (Next.js sense), `"use client"` | 600 |
| 4 | The boundary and serializable props | 3.2.04-boundary-and-serialization.md | 3 | Server→client props; serialization rules; functions/classes rejected | Server / Client Component boundary, serialization in RSC | 600 |
| 5 | Request-time APIs | 3.2.05-request-time-apis.md | 3 | `cookies()`, `headers()`, `draftMode()`; async; dynamic rendering | request-time API | 500 |
| 6 | Crossing the boundary with children | 3.2.06-children-across-the-boundary.md | 3 | Server content as `children` of a client shell; slots; avoiding serialization | — (composition, defined 2.5) | 450 |
| 7 | Lab A: server catalog, client button | 3.2.07-lab-server-catalog.md | 8 | `getProduct`/`listProducts`, product page, `AddToCartButton` | — | 600 |
| 8 | Lab B: tenant cookie and a boundary fix | 3.2.08-lab-tenant-cookie.md | 8 | `cookies()` in root layout; whole tree dynamic; `next/headers` in a client file fails; fix by moving the read | — | 550 |
| 9 | Common mistakes and debugging clinic | 3.2.09-common-mistakes.md | 9 | Function prop error; `next/headers` in client; boundary too high | — | 350 |
| 10 | Exercises | 3.2.10-exercises.md | — | 6 exercises, 2 per tier | — | 200 |
| 11 | Interview questions | 3.2.11-interview.md | — | 10 questions | — | 950 |
| 12 | Self-check quiz | 3.2.12-quiz.md | — | 9 questions, 3 code | — | 150 |
| 13 | Summary and cheat sheet | 3.2.13-summary.md | — | Rules table + cheat-sheet.tsx + links | — | 200 |
| 14 | Answer Key | 3.2.14-answer-key.md | 10 | Quiz + exercise solutions, real output | — | 650 |

Total: 6,700 prose words (target 5,500-7,000). Section budgets are ceilings (+10%);
under-budget sections are allowed.

## 2. Terms

Owns: Server Component (Next.js sense); Client Component (Next.js sense);
`"use client"` directive; Server / Client Component boundary; serialization in RSC;
request-time API (`cookies()`, `headers()`, `draftMode()`); React Server Function
(one paragraph, full treatment in 3.6).

Cross-references: 3.1.2 (file conventions), 3.1.4 (async params), 3.1.5 (route groups),
2.1.4 (children), 2.5 (composition), 2.7.3 (Error Boundaries), 3.4 (data fetching),
3.6 (Server Actions), 3.9 (metadata).

## 3. Lab (acme-orders/web-next)

Creates `src/products/getProduct.ts`, `src/products/listProducts.ts`,
`src/ui/AddToCartButton.tsx`, `app/(shop)/catalog/[sku]/page.tsx`,
`app/(shop)/cart/page.tsx`; changes `app/layout.tsx` (tenant cookie) and
`app/(shop)/catalog/page.tsx` (list from `listProducts`). No Server Action yet:
the button keeps a local count until 3.6. `npm run typecheck` and `npm test` in
`acme-orders` must pass at the end of 3.2.7 and 3.2.8.

## 4. Versions

Next.js 16.4.6, React 19.3.1, TypeScript 6.0.3, Node.js 26.13.1. Version-sensitive:
`"use client"` boundary semantics, async `cookies()`/`headers()`/`draftMode()`,
and the React 19 serialization rules for Server→Client props.
