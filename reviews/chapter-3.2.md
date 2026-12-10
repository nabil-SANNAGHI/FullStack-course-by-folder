# Review — Chapter 3.2 Server Components, Client Components & Boundaries

Reviewed 2026-12-04 (Next.js 16.4.6, React 19.3.1, TypeScript 6.0.3, Node.js 26.13.1)
against course/brief.md, course/style-guide.md, course/plans/chapter-3.2.md and
course/plans/part-03.md, applying .claude/skills/review-section/SKILL.md to all 14
sections.

Verdict: ready. Status set to complete.

## Chapter-level checks

- Anatomy: 3.2.1 why/objectives/prerequisites, 3.2.2-3.2.6 core, 3.2.7-3.2.8 lab,
  3.2.9 clinic, 3.2.10 exercises, 3.2.11 interview, 3.2.12 quiz, 3.2.13 summary/cheat
  sheet/reading, 3.2.14 Answer Key. Pass.
- Interview: 10 questions with model answers (plan: 8-12). Pass.
- Quiz: 9 questions, no answers in 3.2.12; all answered in 3.2.14. Pass.
- Exercises: 6 (2/2/2); all six implemented in examples/3.2/solutions/ and discussed with
  real output in 3.2.14. Pass.
- Prose words: 5,951 (5,500-7,000); 832 code words. Sections: 420, 408, 477, 597, 421,
  407, 471, 386, 354, 244, 773, 201, 210, 582. All within plan ceilings (+10%).
- Tables: 3.2.4 prop table, 3.2.13 rules table; both below 25% of their section.
- Lab: `web-next/src/products/{listProducts,getProduct}.ts`,
  `src/ui/{AddToCartButton,TenantBadge}.tsx`, catalog list and `[sku]` page, cart
  placeholder, async root layout reading the tenant cookie. `npm run typecheck` and
  `npm test` (192/192) in acme-orders pass; `next build` tables pasted in 3.2.7 and 3.2.8.
- Site: `npm test` in site/ passes 14/14.

## Outputs re-run during review

- boundaries build table (`○ /`, `○ /_not-found`, `○ /compose`, `ƒ /cookies`,
  `○ /interactive`); chunk search: 0 client chunks with the server string, 1 with the
  counter label.
- curl `/` (server page), `/interactive` (`<button>Add to cart: 0</button>`),
  `/compose` (server paragraph inside client section), `/cookies` with and without the
  cookie.
- broken/function-prop: prerender error `Event handlers cannot be passed to Client
  Component props`.
- broken/headers-in-client: compile error `importing a module that depends on
  "next/headers"`.
- web-next: lab A table (`○ /, ○ /_not-found, ○ /cart, ○ /catalog, ƒ /catalog/[sku]`),
  catalog list, product page with the client button, 404, chunk count 1; lab B table with
  every route `ƒ` and the tenant badge for `public` and `acme`.
- solutions build table and curl for all six routes.

## Fixes applied during review

- `next.config` paths: the `[sku]` page imports needed four `../`, and the root layout
  needed one; both were caught by real builds and fixed before the outputs were pasted.
- 3.2.5 used `Section 3.6`/`Section 3.7` for unwritten chapters; changed to `Chapter`, so
  check-refs reports 0 broken.
- The cheat-sheet reference pointed at a non-existent `book/03-nextjs/cheat-sheets/`
  directory; the file now lives at `examples/3.2/cheat-sheet.tsx` and exists.
- Word count was 5,199 after the first draft; 3.2.5, 3.2.6, 3.2.7, 3.2.8, 3.2.11 and
  3.2.14 were expanded with substantive material (async-read pitfalls, slot rules, route
  tables, verification loop, module-graph corollary, grading notes) to 5,951.
- 3.2.9's exercise pointer and 3.2.10's numbering were aligned after the exercises moved
  to the solutions app.

## Deviations recorded (no author decision needed)

- The function-prop failure happens during prerendering (after a successful compile); the
  `next/headers` failure happens at compile time. Both messages are pasted verbatim.
- Lab A's table was captured before the cookie read was added to the layout, so 3.2.7
  shows static catalog routes and 3.2.8 shows the all-`ƒ` consequence; the sequence is
  the teaching point, not an inconsistency.
- Exercise solutions live in one app with six routes rather than six apps, to keep the
  example tree type-checkable and small.
- `cookies()` in the root layout makes the whole web-next tree dynamic until 3.4; logged
  in decisions.

## Needs author decision

None.
