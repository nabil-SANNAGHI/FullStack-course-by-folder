# Chapter 3.5 — Caching: Cache Components, "use cache" & Revalidation

Status: approved (automatic, 2026-12-04)

Part: 03. Prerequisites: 3.4 (fetch options, markers), 3.3 (Suspense), 3.2 (boundaries).

## Sections

| # | Section | File | Words |
| --- | --- | --- | --- |
| 1 | Why this matters | 3.5.01-why-this-matters.md | 330 |
| 2 | The Cache Components model | 3.5.02-cache-components.md | 440 |
| 3 | `"use cache"` on a function | 3.5.03-use-cache.md | 480 |
| 4 | `cacheLife` profiles | 3.5.04-cachelifeprofiles.md | 440 |
| 5 | `cacheTag` and the invalidation API | 3.5.05-cachetag-invalidation.md | 540 |
| 6 | `revalidatePath` versus tags | 3.5.06-revalidate-path.md | 400 |
| 7 | What cannot be cached: blocking prerender | 3.5.07-blocking-prerender.md | 420 |
| 8 | Lab A: cache the counter read | 3.5.08-lab-cache.md | 420 |
| 9 | Lab B: invalidation from an action | 3.5.09-lab-invalidate.md | 420 |
| 10 | Common mistakes and debugging clinic | 3.5.10-common-mistakes.md | 330 |
| 11 | Exercises | 3.5.11-exercises.md | 200 |
| 12 | Interview questions | 3.5.12-interview.md | 800 |
| 13 | Self-check quiz | 3.5.13-quiz.md | 140 |
| 14 | Summary, cheat sheet and further reading | 3.5.14-summary.md | 200 |
| 15 | Answer Key | 3.5.15-answer-key.md | 500 |

Total ~5,780. Ceilings, +10%.

## Terms

Owns: Cache Components; `"use cache"`; `cacheLife` profile; `cacheTag`; `updateTag`;
revalidation profile argument of `revalidateTag`; blocking prerender.

## Lab

`examples/3.5/cache-app` with `cacheComponents: true`: a `"use cache"` counter read tagged
`counter`, a route handler calling `revalidateTag`, and the `instant = false` variant.
Adoption in `web-next` is deferred to 3.6 because the tenant cookie in the root layout
triggers the blocking-prerender rule (observed in this chapter).

## Versions

Next.js 16.4.6. `revalidateTag(tag, profile)` requires two arguments; `updateTag` is
Server-Action-only; `cacheComponents` warns unless `partialPrefetching` is set. Docs:
https://nextjs.org/docs/app/api-reference/functions/revalidateTag (fetched 2026-12-04).
