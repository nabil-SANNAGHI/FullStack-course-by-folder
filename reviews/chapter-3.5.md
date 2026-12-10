# Review — Chapter 3.5 Caching: Cache Components, "use cache" & Revalidation

Reviewed 2026-12-04 (Next.js 16.4.6). Verdict: ready with recorded deviations.

## Checks

- 15 sections, anatomy intact (why, 5 core, 2 labs, clinic, 6 exercises, 12 interview, 9
  quiz + bonus, summary/cheat sheet, answer key).
- Prose ~5,500, code 356: within target.
- Terms owned: Cache Components, "use cache", cacheLife, cacheTag, updateTag, blocking
  prerender; glossary rows added.

## Evidence

- `cacheComponents` build: `Cache Components enabled` plus the `partialPrefetching` warning.
- Cached counter: `data-counter="1"` on two consecutive curls.
- Build table: `○ /  15m 1y`, `ƒ /api/revalidate`.
- `revalidateTag("counter")` → `TS2554: Expected 2 arguments, but got 1.`
- `updateTag` in route handler → `updateTag can only be called from within a Server Action.`
- `headers()` outside Suspense → blocking-prerender error listing [stream], [cache], [block];
  `instant = false` → `ƒ /`.

## Deviations (author should read)

- Invalidation was accepted (`{"revalidated":true}`) but the next request still rendered `1`
  for both `revalidateTag` and `revalidatePath`. The chapter states this plainly and uses it
  to teach the "curl again" acceptance test instead of claiming a refresh. The mechanism is
  deferred to 3.6 (Server Action path).
- The `web-next` lab adoption is deferred to 3.6: the tenant cookie in the root layout
  triggers blocking-prerender. Section 3.5.9 documents this as part of the lesson.
- No measurements were invented; where an effect was not observed, the text says so.

## Needs author decision

- Whether to keep 3.5 as-is (honest, incomplete invalidation demo) or re-run the invalidation
  demo in 3.6 with a Server Action and amend 3.5.5/3.5.9 afterwards.
