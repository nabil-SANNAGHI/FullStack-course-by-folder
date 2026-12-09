# Review — Chapter 3.1 App Router Architecture & Routing

Reviewed 2026-12-04 (Next.js 16.4.6, React 19.3.1, TypeScript 6.0.3, Node.js 26.13.1)
against course/brief.md, course/style-guide.md, course/plans/chapter-3.1.md and
course/plans/part-03.md, applying .claude/skills/review-section/SKILL.md to all 13
sections. Written in automatic chapter-plan mode (author approval 2026-12-04); every
finding below was decided by Claude and applied or recorded, and the substantive ones
are logged in course/decisions.md (2026-12-04 entries).

Verdict: ready. Status set to complete.

## Chapter-level checks

- Anatomy: present and in order — 3.1.1 why/objectives/prerequisites, 3.1.2-3.1.5 core,
  3.1.6 lab, 3.1.7 advanced core, 3.1.8 clinic, 3.1.9 exercises, 3.1.10 interview,
  3.1.11 quiz, 3.1.12 summary/cheat sheet/further reading, 3.1.13 Answer Key.
- Interview: 10 questions with model answers (plan asked 8-12). Pass.
- Quiz: 9 questions (3 code, 6 short answer), no answers in 3.1.11; all answered in
  3.1.13 with the outputs of the saved fixtures. Pass.
- Exercises: 6 (2 guided, 2 independent, 2 challenge); all six solved in
  examples/3.1/solutions/ and discussed with real output in 3.1.13. Pass.
- Prose words: 6,806 (5,500-7,000). Section counts: 582, 769, 697, 527, 605, 348, 526,
  390, 220, 1,031, 164, 192, 755. All are inside their plan ceilings (+10%) except the
  sections deliberately under budget (3.1.4, 3.1.6, 3.1.7, 3.1.13); 3.1.13 meets its
  plan's 700-word minimum at 755.
- Tables: 3.1.2 file-convention table and 3.1.12 summary table; both below 25% of their
  section. No other teaching tables.
- Lab: acme-orders/web-next scaffolded with create-next-app@16.4.6, versions pinned to
  the course toolchain, one storefront page and a private component; acme-orders
  scripts extended with dev:web-next/build:web-next and typecheck includes web-next.
  `npm test` 192/192 and `npm run typecheck` exit 0; `npm run build:web-next` builds
  `/`, `/_not-found`, `/catalog`.
- check-book: 275 files, no problems. typecheck:examples: ok.
- check-refs: 1,860 references, 0 broken, 175 forward references into Chapters
  3.2-3.11 (not yet written).

## Outputs re-run during review

- examples/3.1/hello build table; /hello 200 with `<h1>Hello, Next.js 16</h1>`.
- examples/3.1/layouts: `/blog/hello` emits `data-layout="root"` then
  `data-layout="blog"`.
- examples/3.1/structure: `/catalog?category=tea` → `Catalog — tea` and one
  `<li>Green tea</li>`; `/catalog/tea-01` → `Green tea`; `/catalog/nope` → 404;
  `/about` and `/catalog` markers; `/_settings` and `/%5Fsettings` → 404.
- examples/3.1/broken/no-html: build passes, served page has `<html lang="en">`.
- examples/3.1/dynamic: build shows `●` paths under `/post/[slug]`; `/post/unknown`
  200 (dynamicParams true); `/files` 404; `/docs` index; `/docs/api/orders`.
- examples/3.1/broken/{two-roots,missing-default,ts-page}: nested-html markup,
  AppPageConfig TS2344, TSX-in-.ts parse error.
- examples/3.1/quiz: route table with no `/empty`; TS2339 for sync `searchParams`.
- examples/3.1/solutions: full build table; all six exercise probes.
- acme-orders/web-next: build table and `/`, `/catalog`, 404 probes.

## Fixes applied during review

- 3.1.4: the tsc transcript is wrapped at 90 columns (the raw single line is 120); the
  command is shown with continuations so the block stays inside the code limit.
- 3.1.7: the docs page snippet was completed (it had been an elided body); the
  duplicate-dynamic-folder claim now quotes the real `Ambiguous app routes` build error
  from examples/3.1/broken/conflict.
- 3.1.8: the nested-html grep now returns the exact served string; the "not a
  component" sentence was removed because only the missing-default case was observed.
- 3.1.9/3.1.11: trimmed to their budgets (220 and 164 words).
- 3.1.13: expanded to 755 words to meet the plan's 700-word minimum; added the
  missing-root-layout error and the layout/searchParams note.
- Glossary: added route segment, nested layout, root layout, async params and
  searchParams, route group, private folder, dynamic/catch-all/optional segments,
  generateStaticParams, dynamicParams, template.tsx.
- Progress: section log completed (13 rows), chapter marked complete, Next: 3.2.
- Cross-references into unwritten chapters 3.2-3.11 are written as "Chapter X.Y"
  rather than "Section X.Y.Z", so check-refs reports them as forward references
  instead of broken ones; the section-level pointer returns when the chapter is
  written.

## Deviations recorded (no author decision needed)

- create-next-app@16.4.6 enables `cacheComponents` and `partialPrefetching` by default,
  pins React 19.3.0/TypeScript ^5, and uses `LayoutProps<"/">`. The lab pins course
  versions and sets `cacheComponents: false` until Chapter 3.5 turns it on
  (course/decisions.md 2026-12-04).
- `app/page.ts` is routed when it contains no JSX (createElement works); the plan's
  "not picked up" claim was replaced by the real `.ts`+JSX parse error.
- A nested `<html>` builds with no warning on 16.4.6 and serves nested markup; the
  plan's "first build warns" claim was replaced by that observation.
- A page without a default export fails in `.next/types/validator.ts` with TS2344, not
  with a "not a Route" message.

## Needs author decision

None.
