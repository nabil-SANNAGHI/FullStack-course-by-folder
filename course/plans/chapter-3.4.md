# Chapter 3.4 — Data Fetching & Rendering Strategies

Status: approved (automatic, 2026-12-04)

Part: 03. Prerequisites: 3.1 (routes, markers), 3.2 (server components), 3.3 (streaming,
Suspense, status).

Caching as a product feature (`"use cache"`, cache components, tags) belongs to 3.5; this
chapter covers how data gets into a server render and how the router decides to make that
render static or dynamic.

## Sections

| # | Section | File | Words |
| --- | --- | --- | --- |
| 1 | Why this matters | 3.4.01-why-this-matters.md | 350 |
| 2 | Fetching on the server | 3.4.02-server-fetching.md | 550 |
| 3 | Request memoization and deduplication | 3.4.03-memoization.md | 600 |
| 4 | Sequential versus parallel fetching | 3.4.04-parallel-fetching.md | 650 |
| 5 | Streaming independent data with Suspense | 3.4.05-streaming-panels.md | 600 |
| 6 | The fetch cache: default, force-cache, revalidate | 3.4.06-fetch-cache.md | 650 |
| 7 | Static and dynamic rendering decisions | 3.4.07-static-dynamic.md | 650 |
| 8 | Lab A: parallel data loading in the catalog | 3.4.08-lab-parallel.md | 550 |
| 9 | Lab B: a streamed product page | 3.4.09-lab-streaming.md | 550 |
| 10 | Common mistakes and debugging clinic | 3.4.10-common-mistakes.md | 350 |
| 11 | Exercises | 3.4.11-exercises.md | 200 |
| 12 | Interview questions | 3.4.12-interview.md | 900 |
| 13 | Self-check quiz | 3.4.13-quiz.md | 150 |
| 14 | Summary, cheat sheet and further reading | 3.4.14-summary.md | 200 |
| 15 | Answer Key | 3.4.15-answer-key.md | 650 |

Total: 7,050 prose (5,500-7,000 target; trim in review if needed).

## Terms

Owns: request memoization; sequential fetching; parallel fetching; data waterfall; the
`fetch` cache options (`cache: "force-cache"`, `next.revalidate`, `next.tags`) as they
affect rendering; `generateStaticParams` (refresh; slot mentioned in 3.1.4).

## Lab

`web-next`: catalog fetches products and cart count in parallel through a small
`loadShopData` helper; a product page streams an "availability" panel behind Suspense
while the product itself renders immediately.

## Versions

Next.js 16.4.6, React 19.3.1. `fetch` is not cached by default in 16; `cache:
"force-cache"` opts in. Route markers `○`, `●`, `ƒ` as in Chapter 3.1. Docs:
https://nextjs.org/docs/app/getting-started/fetching-data (fetched 2026-12-04).
