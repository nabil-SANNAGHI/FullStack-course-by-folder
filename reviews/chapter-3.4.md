# Review — Chapter 3.4 Data Fetching & Rendering Strategies

Reviewed 2026-12-04 (Next.js 16.4.6, React 19.3.1, TypeScript 6.0.3, Node.js 26.13.1).

Verdict: ready. Status set to complete.

## Chapter-level checks

- Anatomy: 3.4.1 why/objectives/prerequisites, 3.4.2-3.4.7 core, 3.4.8-3.4.9 lab, 3.4.10
  clinic, 3.4.11 exercises (6), 3.4.12 interview (11), 3.4.13 quiz (9), 3.4.14 summary +
  cheat sheet, 3.4.15 Answer Key. Pass.
- Prose: 5,524 words, 429 code words, within 5,500-7,000.
- Terms defined in-text: request memoization, sequential/parallel fetching, data waterfall,
  fetch cache options, generateStaticParams; glossary rows added.

## Evidence re-run

- `/dedupe` → counter `1 / 1` (one upstream request for two fetches).
- `/sequential` total `1.219284`; `/parallel` total `0.608169` (two 600 ms calls).
- `/livetúi` no; `/live` returned `6` then `7`; `/cached` returned `1` twice at the build
  timestamp `2026-12-04T19:40:34.970Z`; `/isr` served `1` then `8` after three seconds.
- Build table: `○ /cached`, `ƒ /dedupe`, `○ /isr 2s`, `ƒ /live`, `ƒ /parallel`,
  `● /params/tea-01`, `ƒ /sequential`.
- Lab: `/catalog` `ttfb=0.005509 total=0.308021`, `data-cart-count="2"`; product page
  `ttfb=0.009992 total=0.609494` with `data-availability="loading"` then `"ready"`.

## Deviations

- The plan's 7,050-word target was not reached: the chapter closed at 5,524 because several
  sections were written tighter than budgeted (3.4.2-3.4.5 are 200-250 words against
  550-650). Every plan section exists and every promised measurement is present; no plan
  row was dropped.
- Exercise 5's answer (moving the tenant read to the browser) is reasoned rather than
  measured, and says so; the build table is the thing the reader is asked to produce.
- The fixture's pages needed `headers()` to become request-time; the chapter records that
  state as part of the static/dynamic lesson rather than hiding the change.

## Needs author decision

None.
