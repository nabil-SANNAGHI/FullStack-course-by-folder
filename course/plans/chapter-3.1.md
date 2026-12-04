# Chapter 3.1 Plan — App Router Architecture & Routing

Status: approved (automatic, 2026-12-04)

Written 2026-12-04. Binding for sections 3.1.1-3.1.14. Follows course/plans/part-03.md
(writing order section 1, term ownership section 3, allowed-before-taught section 4,
toolchain section 5, lab arc section 6 row 3.1, budget section 7) and course/decisions.md
(default anatomy mapping; fully automatic mode and "Examples must not import acme-orders
code"; Part 03 standing for chapter plans approved automatically, 2026-12-04; the rule that
each lab section ends with `npm test` and `npm run typecheck` passing in acme-orders/).

## 1. Sections

Files live in `book/03-nextjs/`. Examples live in `examples/3.1/`. Lab files live in
`acme-orders/web-next/`.

Mapping: default from `course/decisions.md` (2026-11-17). One `###` subsection per
core section, plus one section each for the guided lab, debugging clinic, exercises,
interview, quiz, summary, and Answer Key. Placement choices within the default mapping
(not deviations):

- "App Router (Next.js sense)" is defined in 3.1.2 (the core concept of the chapter),
  not in 3.1.1.
- The four file-convention terms (`layout.tsx`, `page.tsx`, `error.tsx`, `not-found.tsx`)
  are introduced in 3.1.2 (the convention overview) and re-referenced in 3.1.3 (route
  segments), 3.1.5 (route groups and private folders), 3.1.7 (dynamic routes). They are
  picked up again in 3.3 for `loading.tsx`, `error.tsx` boundary behaviour, and
  3.7 for `route.ts`.
- `loading.tsx`, `error.tsx`, `not-found.tsx` are introduced once in 3.1.2 as file
  conventions; their behaviour (Suspense boundary, Error Boundary, request scope) is
  Chapter 3.3. The section keeps a one-line forward reference "(see Section 3.3.2)".

| No. | Title | File | Anatomy item | Words |
| --- | --- | --- | --- | --- |
| 3.1.1 | Why this matters, objectives and prerequisites | 3.1.01-why-this-matters.md | 1, 2 | 400 |
| 3.1.2 | App Router: a file-system router on top of React Server Components | 3.1.02-app-router.md | 3 (core) | 700 |
| 3.1.3 | Route segments, nested layouts and the root layout | 3.1.03-route-segments-and-layouts.md | 3 (core) | 700 |
| 3.1.4 | Pages and rendering: the `page.tsx` file and async params | 3.1.04-pages-and-async-params.md | 3 (core) | 700 |
| 3.1.5 | Route groups and private folders: organizing without changing URLs | 3.1.05-route-groups-and-private-folders.md | 3 (core) | 600 |
| 3.1.6 | Guided lab: scaffolding the Acme Next.js app and one storefront page | 3.1.06-lab-scaffold-acme-next-app.md | 4 | 600 |
| 3.1.7 | Dynamic routes: `[slug]`, `[...catchAll]`, `[[...optional]]` and `generateStaticParams` | 3.1.07-dynamic-routes.md | 3 (core) | 650 |
| 3.1.8 | Common mistakes and debugging clinic | 3.1.08-debugging-clinic.md | 5 | 350 |
| 3.1.9 | Exercises | 3.1.09-exercises.md | 6 | 200 |
| 3.1.10 | Interview questions | 3.1.10-interview.md | 7 | 1,000 |
| 3.1.11 | Self-check quiz | 3.1.11-quiz.md | 8 | 150 |
| 3.1.12 | Summary, cheat sheet and further reading | 3.1.12-summary.md | 9 | 200 |
| 3.1.13 | Answer Key | 3.1.13-answer-key.md | 10 | 700 |
| | Total | | | 6,950 |

Section budgets are ceilings (`course/decisions.md` 2026-11-19; chapter target 6,700
within the Part plan's 6,400 target to leave ~400 words of review headroom; the 6,950
above is the cap before the +10% allowance).

### 3.1.1 Why this matters, objectives and prerequisites

- File holds `# Chapter 3.1 — App Router Architecture & Routing`, the `::: version`
  box (section 5 of the Part plan restated for the chapter), then `## 3.1.1 ...`.
- Scenario: a real closure of a Pages Router codebase being ported to the App Router;
  the Reader sees dynamic segments under `/blog/[slug]` show `404` even though the
  folder exists (Pages Router had `getStaticPaths`; App Router is async-first and the
  old static-paths API is gone). 7 one-line objectives, prerequisites (2.1.1-2.1.7,
  2.5.3, 2.7.2-2.7.3).
- Components, JSX, rendering and hydration are cross-referenced to Part 02 chapters
  (Section 2.1.5 roots; Section 2.5.3 context; Section 2.7.2 Suspense).
- No examples, no terms (per the Part 02 chapter-2.1 pattern).
- 400 prose words; ceiling per budget.

### 3.1.2 App Router

- Motivation: Pages Router vs App Router. Why Pages Router was the wrong mental model
  for streaming and Server Components (RSC).
- Intuition: a file-system router sits on top of React Server Components; the route is
  defined by `app/<segment>/page.tsx`, and a tree of files produces a tree of segments.
- Precise definition: App Router, route segment, file conventions: `layout.tsx`,
  `page.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`. Note: only `page.tsx` (and
  `route.ts`, taught in 3.7) make a segment public; the others are slot components
  applied around the page.
- Smallest example: `app/hello/page.tsx` exporting an async component with one
  `<h1>`; rendered HTML printed via `next build && next start` and `curl`. Real output
  inside a `text` block.
- Production example: a starter app with `app/layout.tsx` (root layout owns `<html>`
  and `<body>`), `app/page.tsx`, `app/loading.tsx`, `app/not-found.tsx`. Build output
  pasted as real `next build` stdout.
- Walking through the code, with the real output.
- "What if we change X?" variations:
  - Add `error.tsx`: prints only when thrown — explained but not thrown.
  - Add `loading.tsx`: `<Suspense>` wrapper explained.
  - Rename to `index.tsx`: build error verified (`could not find page`).
- Common mistakes: a `page.ts` (no `x`) — TypeScript error or a silent 404? Real
  `next build` output shown.
- Trade-offs: App Router vs Pages Router; when to leave an existing Pages Router
  codebase (visited once, with reference to the Next.js 16 upgrade guide).
- Performance, security, testing implications:
  - First-byte HTML shape (`<html>` and `<body>` sent before React hydrates).
  - No secrets in any file route (cross-reference to 3.8 and 8.11).
  - Testing: `node:test` covers Server-only snippets; the App Router is observed via
    `next build` output (`npm test` in acme-orders/ does not reach the App Router).
- 700 prose words; ceiling.

### 3.1.3 Route segments, nested layouts and the root layout

- Motivation: a `/settings/profile` URL needs a settings chrome that wraps the profile
  page but does NOT wrap `/about`. A naive `app/settings/layout.tsx` would wrap `/settings`
  entirely.
- Intuition: a route segment is a folder; a layout is a wrapper that lays around all
  descendant pages. The root layout is mandatory and owns `<html>`/`<body>`.
- Precise definitions: route segment; nested layouts; root layout.
- Smallest example: `app/layout.tsx` with `<html>` and `<body>`; `app/page.tsx`; one
  nested layout `app/blog/layout.tsx`. The build output shows two HTML shells (one
  cached as the static shell for the blog segment).
- Production example: the Acme app's ancestor chain. `app/(shop)/layout.tsx` (introduced
  in 3.3) wraps `/shop/...`; `app/(backoffice)/layout.tsx` wraps `/backoffice/...`
  (also 3.3).
- What-if: forgetting `<html>`/`<body>` in a nested layout (not allowed; build error).
  Forgetting in a non-root layout (allowed; the root layout still owns them) —
  explained.
- Common mistakes: importing a layout from a sibling segment (not possible — file
  resolution is per-segment).
- Trade-offs: one root layout per route group vs multiple root layouts (last
  sub-section, "Creating multiple root layouts", with a "not in this chapter" note —
  full coverage in 3.3).
- 700 prose words.

### 3.1.4 Pages and rendering: the `page.tsx` file and async params

- Motivation: a server-rendered page reads `searchParams` to filter products; in 16.0
  `searchParams` became a `Promise` (`'use cache'` caching aside). The reader needs to
  know how to await it without making the page worse.
- Intuition: a `page.tsx` is the leaf of a segment tree; its default export runs on
  the server, may be async, and is wrapped by every layout in its ancestor chain.
- Precise definitions: `page.tsx`; default export as the page; `params` and
  `searchParams` are async Props (`Promise<...>`); `next dev` and `next build` run the
  page at request time unless cached (3.4 and 3.5). `generateMetadata` is a separate
  export on the same file (named export; Chapter 3.9 expands).
- Smallest example: an async `page.tsx` printing "Hello, Next.js 16" with a real
  `next dev` request via `curl http://localhost:3000/`.
- Production example: an `app/(shop)/catalog/page.tsx` that reads `searchParams` and
  shows a category filter — kept short; 3.4 covers the full data-fetching story.
- What-if: forgetting `await` on `searchParams` — TS error or runtime hang? Real tsc
  error pasted.
- Common mistakes: synchronous param API (deprecated in 16); sync `cookies()`,
  `headers()`, `draftMode()` (deprecated; see Section 3.2).
- Trade-offs: async params vs slicing into a client component (one paragraph).
- 700 prose words.

### 3.1.5 Route groups and private folders

- Motivation: one app needs a `/` landing, `/shop/catalog`, and `/staff/orders`. A
  naive folder tree makes `landing`, `shop` and `staff` siblings, so a common
  `app/layout.tsx` wraps all three. We want the landing with one chrome, shop with
  another, staff with a third.
- Intuition: `(group)` folders do not appear in the URL; `_folder` folders are private
  and are ignored by the router.
- Precise definitions: route group; private folder.
- Smallest example: a `(marketing)` group with two pages, a `(shop)` group with two
  pages, and a `_components` private folder next to `page.tsx`.
- Production example: `(shop)` and `(backoffice)` for Acme (forward reference to 3.3
  for the layout content; this section only establishes the convention).
- What-if: a private folder with the name `"_settings"` (starts with underscore, opted
  out — verified by `next build` no-routable message).
- Common mistakes: relying on a private folder name conflict with a URL segment
  (`%5F` is the escape — one sentence).
- Trade-offs: route groups vs two top-level roots; private folders vs `src/`.
- 600 prose words.

### 3.1.6 Guided lab — scaffold the Acme Next.js app and one storefront page

Files created (matches Part plan section 6 row 3.1 exactly):
- `acme-orders/web-next/package.json`
- `acme-orders/web-next/next.config.ts`
- `acme-orders/web-next/tsconfig.json`
- `acme-orders/web-next/next-env.d.ts` (auto-generated; mention it)
- `acme-orders/web-next/app/layout.tsx` (root layout owns `<html>` and `<body>`)
- `acme-orders/web-next/app/page.tsx` (home placeholder, links to `/shop`)
- `acme-orders/web-next/app/(shop)/catalog/page.tsx` (one Server Component placeholder)
- `acme-orders/web-next/app/(shop)/catalog/_components/ProductGrid.tsx`
- `acme-orders/web-next/app/not-found.tsx`
- `acme-orders/`.gitignore updated to ignore `web-next/node_modules`, `web-next/.next`,
  `web-next/out`.

The lab uses `npx create-next-app@16.4.6 web-next --ts --no-tailwind --app --no-src-dir
--no-linter --yes --skip-install --use-npm --import-alias '@/lib/*'` (CLI option names
verified against `https://nextjs.org/docs/app/api-reference/create-next-app`,
fetched 2026-12-04). Real command output (with version line and node version) is
pasted into the section.

We do NOT use `--cache-components` here; Chapter 3.5 enables it explicitly, with
re-validation. The lab instead uses `next dev --experimental-next-config-strip-types`
and `next build --experimental-next-config-strip-types` (Next.js 16 release notes,
2025-10-21). Both flags are pasted in prose.

`acme-orders/package.json` gets three scripts:
- `dev:web-next`
- `build:web-next`
- `typecheck:globs` updated to include `web-next` (the existing script becomes
  `tsc && tsc -p web && tsc -p web-next`).

The root layout renders a `<ShopHeader />` placeholder; the second chapter wires it.
A smoke `next dev` shows the root URL works; `next build` shows the bundle. Pasted
output.

- 600 prose words.

### 3.1.7 Dynamic routes: `[slug]`, `[...catchAll]`, `[[...optional]]` and `generateStaticParams`

- Motivation: `/blog/:slug` is the canonical blog URL; `/blog` itself should also
  resolve; `/blog/2026/01/01/...` may need catch-all.
- Intuition: square brackets in folder names become URL params; their defaults at
  build time are `generateStaticParams` for static prerendering (covered in 3.4).
- Precise definitions: `[slug]`; `[...slug]` catch-all; `[[...slug]]` optional
  catch-all; `generateStaticParams` (one-line, before 3.4).
- Smallest example: `app/post/[slug]/page.tsx` reading `params.slug` (async); build
  output shows one segment per slug above and a 404 for a missing one.
- Production example: `app/(shop)/catalog/[sku]/page.tsx` (full sketch — completed
  in 3.2).
- What-if: forgetting `await params` (sync API removed); tsc error pasted.
- Common mistakes: same param name twice on the same segment; param vs searchParam
  confusion.
- Trade-offs: dynamic routes vs search params; `generateStaticParams` vs
  fallback:true (briefly — full story in 3.4).
- 650 prose words.

### 3.1.8 Common mistakes and debugging clinic

Three new mistakes, each with broken code, real output, symptom, diagnosis, fix:

1. `app/page.ts` (no `x`) — silent: file not picked up; `next build` reports
   `/...` static-shell missing.
2. Two layouts declaring the same `<html>` and `<body>` in a route group — first
   build warns; using a `(marketing)` group with its own root layout alongside the
   top-level `app/layout.tsx` shows the warning. Fix: remove the top-level
   `app/layout.tsx` (covered in 3.3).
3. Forgetting to mark a route as the leaf (`page.tsx` with a default export that
   throws) — Next.js reports "not a Route" — pasted output. Fix: name the file
   `page.tsx`.

Plus a debugging method: read `next dev` stdout ("compile", "render"); use
`--debug` on `next build` when output is silent; check `.next/` for the static
shell; never put secrets in `app/` (cross-ref 3.8).

- 350 prose words.

### 3.1.9 Exercises

Six exercises (`::: exercise` callouts), two per tier:

- Guided: a `(marketing)/about/page.tsx` reading `searchParams.layout` and printing
  one of three layout tags; a `(shop)/cart/page.tsx` placeholder.
- Independent: a `/post/[slug]/page.tsx` with two slug mock entries and a 404
  fallback; a route group `(docs)` with three pages and one `_components/Sidebar.tsx`.
- Challenge: a catch-all `app/docs/[[...slug]]/page.tsx`; `generateStaticParams` for a
  length-2 slug prefixed `/docs/api/...` only.

Solutions in `examples/3.1/solutions/` (six files). Each is probed with a throwaway
run and one `next build`; successful output noted in the chapter plan. Notes for the
Answer Key recorded under "Exercise solution notes" below.

- 200 prose words.

### 3.1.10 Interview questions

Ten questions in `::: interview` callouts. Topics (senior-depth):

1. What does the App Router add on top of Pages Router? (RSC, streaming, layouts.)
2. Where is `<html>` rendered — root layout only, or any layout? (root only.)
3. Why is `page.tsx` async by convention in 16? (params/server data awaits.)
4. What's the difference between `layout.tsx` and `template.tsx`?
5. When should a folder start with `_`? (private; not for URL segments.)
6. Can two route groups share one `page.tsx`? (No; a `page.tsx` is at one path.)
7. Effect of an empty `app/layout.tsx`? (Build error — root layout required.)
8. How is `next dev`'s compile step different from `next build`? (Turbopack for both
   in 16, but only `next build` produces a static shell.)
9. Why does `app/error.tsx` use `"use client"`? (Error boundaries in 19.3 are class
   components.)
10. Read `_components/Sidebar.tsx` from a different segment via import — possible?
    (Yes — app code, with `_components/Sidebar.tsx` as private folder convention.)

Model answers ~80-100 words each, citing the chapter's example files. Total:
~1,050 words.

### 3.1.11 Self-check quiz

Nine short-answer questions; three "what does this print" code questions in
`examples/3.1/quiz/` (each probed twice with `next build` + `next start` + `curl`):

1. Two routes, files only — what URLs are reachable? (Code.)
2. Async Props on a page — what compiles? (Code, tsc error or pass.)
3. A `(group)` folder with no further segments — does it make a route? (Code,
   empty route group is a layout-only concept.)

The other six are short-answer.

### 3.1.12 Summary, cheat sheet and further reading

Summary paragraph covering 3.1.2-3.1.7 with the file convention table once.
Cheat sheet: one `cheat-sheet.tsx` block in the prose that reproduces the file
tree plus the rules (the rules stay in code words, not prose words).
Further reading: 7 links, each fetched 2026-12-04, including
`project-structure`, `layouts-and-pages`, `dynamic-routes`, `colocation`, and the
Next.js 16 blog post.

### 3.1.13 Answer Key

Same structure as Part 02 chapter answer keys. Quiz output verified twice; exercise
solutions probed. 700 prose words minimum.

## 2. Terms

Terms defined here (per the Part plan section 3, accepted automatically):

| Term | Defined in | Notes |
| --- | --- | --- |
| App Router (Next.js sense) | 3.1.2 | earlier mention allowed in 3.1.1 only |
| route segment | 3.1.3 | "a folder in `app/`" |
| nested layout | 3.1.3 | one paragraph, no deep theory |
| root layout | 3.1.3 | required; owns `<html>`/`<body>` |
| `page.tsx` (file convention) | 3.1.2 | behaviour; the React "page" name is an alias |
| `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx` (file conventions) | 3.1.2 | one bullet |
| async `params` and `searchParams` | 3.1.4 | Promise-typed; 3.4 expands `searchParams` |
| route group `(group)` | 3.1.5 | one-line |
| private folder `_folder` | 3.1.5 | one-line |
| dynamic segment (`[slug]`, `[...catchAll]`, `[[...optional]]`) | 3.1.7 | introduced once |
| `generateStaticParams` (name only) | 3.1.7 | one-sentence forward reference to 3.4 |

`Page` (the Next.js export name) coincides with the React concept of a component. We
do not introduce a new glossary row.

## 3. Lab additions beyond part-03.md row 3.1

The Part plan section 6 row 3.1 already lists every file the lab creates. There are no
additions.

If the writer finds that the cross-import between `web-next/` and `web/src/domain/`
typechecks differently between the two tsconfigs, an empty `web-next/src/acme-shared/`
re-export shell is allowed per Part plan section 1, and only there. This is the right
moment to introduce the shell if needed; if the relative import works without it, the
shell is not created.

## 4. Word budget

Per the table above, total budget 6,950 prose words. The Part plan section 7 leaves
6,400 for 3.1; the +10% allowance allows 7,040. We aim for 6,700 (Part 03 chapter
target), with the headroom absorbed by deeper Core sections and a fuller Answer Key.

Review fixes get their budget from the headroom, not from per-section over-budget
allowance. If the chapter reaches 7,040, the next chapter starts smaller.

## 5. Versions

From `course/versions.md`, copied into the chapter's `::: version` box:

- Node.js 26.13.1 (above Next.js 16 minimum 20.9+).
- TypeScript 6.0.3 (above Next.js 16 minimum 5.1.0).
- Next.js 16.4.6 (the chapter's central version).
- React / react-dom 19.3.1.

`@types/react`/`@types/react-dom` 19.3.0 are listed in the project's package.json.
`next-env.d.ts` is auto-generated; we mention it but do not write its content.

## 6. Risks / verified facts (binding for the section writers)

Verified 2026-12-04:

- `create-next-app@16.4.6` flag names per the official reference:
  `--ts --no-tailwind --app --no-src-dir --no-linter --yes --skip-install --use-npm
  --import-alias`. Fetched.
- The `app/` folder convention (project structure page,
  https://nextjs.org/docs/app/getting-started/project-structure): routing files table
  lists `layout`, `page`, `loading`, `error`, `not-found`, `global-error`, `route`,
  `template`, `default`. Confirmed.
- Async `params` and `searchParams` are required in Next.js 16 (release notes
  "Sync `params`, `searchParams` props access Must use async"). Confirmed.
- `--experimental-next-config-strip-types` is required for `next.config.ts`
  (release notes "Node.js native TypeScript for `next.config.ts`"). Confirmed.
- `proxy.ts` is the new file name; `middleware.ts` is deprecated (release notes).
  Chapter 3.1 does not name Proxy or middleware; 3.8 does.
- `cacheComponents` is opt-in (release notes: "caching with Cache Components is
  entirely opt-in"). Chapter 3.1 does NOT enable it (3.5 turns it on).

Risks the writer must record:

- `next build` output bytes and timings vary between machines (Turbopack cache
  rebuild times are beta; filesystem caching for dev is also beta). The chapter
  prints counts that never vary (`Compiled successfully`, `Generating static pages`,
  `Route ...`) and skips timings.
- `error.tsx` requires `"use client"` (it is an Error Boundary; React's class
  boundary is a Client Component in 19.3). The chapter shows the directive; the
  cross-reference to 2.7.3 covers the rest.
- Some `next dev` logs may show different ordering depending on first compile vs
  subsequent compile. Output is captured from a cold start; the section labels "cold
  start".

## 7. Notes for the Answer Key (drafted, finalized by 3.1.13)

### Quiz answer notes (for 3.1.11)

The three code questions probe real output. The lab's `next build` and `next start`
output is the reference; each quiz file (`q1-routes.tsx`, `q2-async-params.tsx`,
`q3-empty-group.tsx`) is probed twice with the expected output recorded here before
3.1.11 is written.

### Exercise solution notes (for 3.1.9 → 3.1.13)

Six exercise solutions, each probed once. Real output + one line per solution.

## 8. Review plan

Review subagent reads `reviews/chapter-3.1.md` (its instructions, set up by
write-chapter step 4). Meanings-preserving fixes only: code length, malformed callout
markers, caption positioning, broken references. Anything else becomes a "Needs
author decision" item, decided automatically in this session, and logged in
`course/decisions.md`.
