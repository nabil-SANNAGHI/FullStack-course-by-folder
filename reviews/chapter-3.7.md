# Review — Chapter 3.7 Route Handlers & Backend-for-Frontend Patterns

Reviewed 2026-12-11 (Next.js 16.4.6, Node 26.14.0, Chrome for Testing 158.0.8127.36,
Playwright 1.63.0, curl 8.5.0). Reviewer edited no book file and made no commit. Every
probe was re-run in two scratch copies of the repository (outside the working tree), so
the working tree is untouched (`git status` clean). All servers were started by the
probes in their own process groups and stopped by them; `ss -ltnp` shows no leftover.

Verdict: ready after fixes. The evidence base is sound: every text block in the chapter
(except two lines, see check 1) occurs verbatim in a saved output, every printed code
block equals its file, all 11 probes and both labs reproduce. One cross-chapter
contradiction needs an edit in the closed chapters 3.2 and 3.4 (H-1); the rest is
unsupported or overstated wording, undisclosed fixture code, and stale 3.6 printouts.

Counts: High 1, Medium 11, Low 14 (26 findings), 7 items for author decision.

Resolution: all 26 findings and all 7 decisions were resolved on 2026-12-11; each header
below is marked RESOLVED and the final section lists what changed.

## Checks run and results

1. Printed `$` commands, re-run (`PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright`)
   and diffed against the saved `examples/3.7/*-output.txt` files:
   - Identical: 3.7.2 `probe-handler.sh`, 3.7.3 `probe-request.sh`, 3.7.4
     `probe-bodies.sh`, 3.7.8 `probe-bff.sh`, 3.7.9 `probe-idempotent.sh` (including the
     concurrent `201`/`200` order and the `late` o-5/o-6 ids).
   - Identical except values the text declares as varying: 3.7.5 `probe-get.sh`
     (random numbers, timestamps), 3.7.6 `probe-stream.sh` (milliseconds; `pull 200` became
     `pull 150`, the text says "about 200 ... it varies"), 3.7.10 `lab-products/probe-lab.sh`
     (`uptimeSeconds`, `at`; plus a new `/api/orders` row because the probe now runs at
     HEAD, after Lab B), 3.7.11 `probe-orders.sh` (order of the two concurrent status codes).
   - Identical except values the text does NOT declare as varying: 3.7.7 `probe-draft.sh`
     (cookie value, pids `8282`/`8317`, `after()` times `+3 ms`/`+505 ms` became `+0 ms`/`+503 ms`,
     `0.011289 s`; build C value), 3.7.12 `probe-clinic.sh` (module-copy ids `6b64`,
     `f4ff`, `d4cf`; tick milliseconds). See L-4.
   - Confirmed by the 3.7.7 re-run: build B (`.next` kept) gave the same bypass value as
     build A, build C (`.next` removed) a new one. The draft-mode observation reproduces.
   - Every `text` block line in 3.7.1-3.7.15 (apart from the `$ bash ...` header lines)
     occurs verbatim in a saved output. Only two lines do not: 3.7.15:66-67 (the
     `SOLUTION=1 ... ex-await-params.test.mts` command); re-run by hand, it prints
     `ℹ tests 3`, `ℹ pass 3`, `ℹ fail 0` as printed.
   - Every printed `// file:` block equals its file; every `// excerpt:` line occurs in its
     file (script over all 15 sections).
2. Behavioural claims against saved outputs and the shipped docs
   (`acme-orders/web-next/node_modules/next/dist/docs/01-app/`): supported: `GET` prerender
   rules (`15-route-handlers.md:87-124`), `params` Promise and `RouteContext` needing
   generated types (`route.md:107-121,668`), `draft-mode.md:36,43,44,45-47` (cookie name,
   new value per build, third-party cookies over HTTP, `enable()` throws in a cache scope),
   guide `draft-mode.md:47` ("state changes should use POST"), `after.md:40` (does not
   make a route dynamic; static page runs it at build), `backend-for-frontend.md:46-48,
   930-936` (public endpoints; Server Components should not fetch their own route),
   `.next/cache/.previewinfo` (`next/dist/build/preview-key-utils.js:20`). Not supported or
   contradicted: M-1, M-2, M-7, H-1.
3. Labs, scratch copy of HEAD: `npm --prefix web-next ci` ok (0 vulnerabilities);
   `npm test` 275 pass / 0 fail; `npm run typecheck` ok; `npm run build:web-next` ok (route
   table: `/api/health` `ƒ`, `/api/orders` `ƒ`, `/api/products` `○ 1m 1h`,
   `/api/products/[sku]` `ƒ`). Nothing under `acme-orders/web/` appears in
   `git diff a4488f9..HEAD`. Both lab probes reproduce (see check 1). 3.6 probes at HEAD:
   `examples/3.6/lab-publish/probe-publish.sh` output is byte-identical to
   `lab-publish-probe-output.txt`; `examples/3.6/lab-cart/probe-lab.sh` differs from
   `lab-cart-probe-output.txt` only in the route table: four new rows (`/api/health`,
   `/api/orders`, `/api/products`, `/api/products/[sku]`) and two new legend lines
   (`○ (Static)`, `ƒ (Dynamic)`). The JavaScript on/off browser run and every `Tenant`/`Cart`
   line is identical. Exact stale 3.6 text: see M-9.
4. Cross-chapter: see H-1 (draftMode), M-9 (3.6 printouts), L-7, and these results:
   - 3.7.8 "separate module copies" vs 3.6: no 3.6 section claims that a route and an action
     share module state. 3.6.12's `/api/state` route reads state written by actions and
     works only because `examples/3.6/clinic-app/app/store.ts` keeps its store on
     `globalThis` (its comment says "so the route handlers and the actions see the same
     object"); the 3.6.12 text never says so (L-7 pointer). 3.6.10 and 3.6.11 never mix a
     route and a page/action over one module. No 3.6 claim is contradicted.
   - 3.5.5: the rule "`updateTag` only in an action, `revalidateTag` elsewhere"
     (3.5.5:92, 3.5.12:24, 3.5.14:21) agrees with 3.7.5:104-105. 3.7 never shows
     `revalidateTag` from a Route Handler, so the other half of the rule is untouched, not
     contradicted. The 3.5.5:128-131 "extra recompute" caveat does not interact with 3.7.
   - Header name: `Idempotency-Key` in 3.7.9, 3.7.11, 3.7.14, 3.7.15, glossary and in
     `course/plans/part-03.md:220` (3.8 row, already amended; decisions.md 2026-12-11).
     One leftover: `course/plans/chapter-3.7.md:262` still says `x-idempotency-key` (L-14).
5. Terms and glossary: all planned rows exist and are sorted: Route Handler; `route.ts`
   (3.7.2), `NextRequest`, `NextResponse`, `RouteContext` (3.7.3), `connection()` (3.7.5),
   Web Streams, NDJSON, backpressure (3.7.6), draft mode, `after()` (3.7.7), BFF, shared
   singleton (3.7.8), `Idempotency-Key` header, claim, fingerprint (3.7.9), DTO, health route
   (3.7.10), request body, error response (3.7.4), fake (3.7.13): 20 rows with owner 3.7.x.
   Offenders: L-2, L-3, L-13, and the `request-time API`/`dynamic API` rows (H-1),
   `NextResponse` row (M-1).
6. Length: chapter prose 6,923 (target 5,500-7,000; 77 words free). Sections against plan
   ceilings (+10%, headings included): 3.7.1 338/352, .2 414/473, .3 406/506, .4 452/484,
   .5 468/528, .6 466/495, .7 450/462, .8 499/506, .9 439/440, .10 473/473, .11 461/473,
   .12 354/385, .13 230/231, .14 578/1056, .15 895/900. All inside. Code lines: none over 90
   (check-book). Prose lines over 90: 6 (L-1). The "known 3.7.15 command line" (`$ SOLUTION=1
   node --import tsx --test ...`, also 3.7.13:48) is 89 characters (91 UTF-8 bytes because
   of the `ℹ`), so it passes. Bullets/tables are under 25% in every section except 3.7.15
   (54%: cheat-sheet table, further-reading list and numbered answers; same shape as 3.6.15,
   accepted in the 3.6 review L-13).
7. Anatomy: why/objectives (3.7.1), core 3.7.2-3.7.9, labs 3.7.10-3.7.11, clinic 3.7.12,
   exercises 3.7.13, 12 interview + 9 quiz (3.7.14), summary, cheat sheet, further reading,
   Answer Key (3.7.15): complete and in order. Quiz answers appear only in 3.7.15.
   Exercises: all six starters fail (ex-error-shape 1/5 pass, ex-await-params 1/3,
   ex-idempotent 4/7, ex-stream 1/4, ex-classify 4/14, ex-bff 0/4: 11 of 37 pass) and all
   six solutions pass (37/37); the six solution blocks in 3.7.15 are identical to
   `examples/3.7/solutions/`. Gaps: M-6 (interview follow-up not answered), L-10 (steps
   skipped silently), L-12.
8. `node scripts/check-book.mjs`: 415 files, no problems. `node scripts/check-refs.mjs`:
   2,477 references, 0 broken, 119 forward. `npm run typecheck:examples`: ok. Site
   `npm test`: 14 pass. Coverage note: `typecheck:examples` includes only `**/*.mts`, so
   every `.ts`/`.tsx` fixture under `examples/3.7/` is outside it: `handlers-app/`,
   `next-request/`, `bodies/`, `get-caching/`, `streams/`, `draft/`, `bff/`, `idempotent/`,
   `clinic/` (routes, pages, `src/`, tests), `broken/` (by design), `lab-products/*.ts`,
   `solutions/ex-await-params/route.ts`. Their only checks: `next build`'s TypeScript pass
   in the probe, plus `npx tsc --noEmit` in `probe-request.sh`, `probe-bodies.sh`,
   `probe-idempotent.sh`; the solution `route.ts` by `ex-await-params.test.mts` (`tsc -p`);
   `lab-products/*.ts` by the lab probe's build and `npm run typecheck` in acme-orders. Nothing re-checks
   them without running a probe (about 20-40 s each).
9. Forward references: Chapters 3.8 (Proxy, sign-in), 3.11 (health probe), 4.4 (Node
   streams), 6.7 (idempotency at the database), 7.1, 7.2, 7.3, 7.5, 7.6, 7.7, 8.4 (CSRF,
   CORS), 8.6 (sessions), 9.3 (CDN): all match `course/outline.md` topics. versions.md has
   rows for Next.js, React, TypeScript, Zod, Node.js, tsx, Chrome for Testing and
   Playwright; none for curl (M-10).

## Findings

Severity: High = a claim a reader would act on is contradicted by the book's own evidence
or the shipped docs, or a printed command fails; Medium = unsupported, overstated or
misleading, fix before close; Low = polish.

### High

**H-1 (RESOLVED). 3.7.7's finding that `draftMode()` does not make a route dynamic contradicts 3.2.5,
3.2.13, 3.4.7, 3.4.12 and two glossary rows.** 3.7.7:130-131 says "Section 3.2.5 says
`draftMode()` forces `ƒ`; here it did not". Run evidence: the route table of
`draft-probe-output.txt` marks `/api/draft/status` (reads `draftMode()`), `/banner` (a page
that reads it) and `/preview` as `○`, and `/banner` still answered `true` when the bypass
cookie was sent (a prerendered route is skipped for a request that carries the cookie). The
shipped `04-glossary.md:195-200` lists `draftMode()` among the request-time APIs that cause
dynamic rendering, so this is an observation against both the book and the docs; 3.7.15's
caveat ("the shipped docs say otherwise") is right but names no page. Exact fixes:
- 3.2.5:35-36: replace "reading any of them forces the route to render per request" with
  "reading `cookies()` or `headers()` forces the route to render per request; `draftMode()`
  did not in the run of Section 3.7.7 (the route stayed `○`, and a request that carried the
  bypass cookie skipped the prerendered copy)."
- 3.2.13:9: "turn the route that reads them dynamic" becomes "`cookies()` and `headers()` turn
  the route that reads them dynamic (`draftMode()` did not, Section 3.7.7)".
- 3.4.7:10-11: drop `draftMode()` from the parenthesis and add "`draftMode()` is listed by the
  shipped glossary but did not change the marker in Section 3.7.7".
- 3.4.12:38: "Reading cookies, headers, `draftMode` or `searchParams`" becomes "Reading cookies,
  headers or `searchParams`"; "Adding any of them" stays.
- Glossary row `request-time API` (course/glossary.md:349): "reading one makes the route render
  per request (`ƒ`)" becomes "reading `cookies()` or `headers()` makes the route render per
  request (`ƒ`); `draftMode()` did not in Section 3.7.7, although the shipped glossary lists it".
  Row `dynamic API` (line 115): same one-clause qualifier.
- 3.7.7:130-131 add the doc: "(shipped `04-glossary.md`, "Request-time APIs", lists it)".
Because 3.2/3.4 are closed chapters, the minimum is the 3.2.5 sentence plus the two glossary
rows; the other three are one-clause edits.

### Medium

**M-1 (RESOLVED). 3.7.3:9-10 "`NextResponse.redirect`, `rewrite` and `next` belong to Proxy" is
contradicted by the shipped docs.** `next-response.md:96-128` documents `redirect()` and
`rewrite()` with `request.url` examples that apply to any handler (Route Handlers
included); only `next()` is described as "useful for Proxy" (line 133). Same wording in the
glossary row `NextResponse` ("`redirect`, `rewrite` and `next` are Proxy tools (Chapter 3.8)").
Not run. Fix: "`NextResponse.redirect` and `rewrite` also exist (not run here); `next()` is for
Proxy (Chapter 3.8)." Same in the glossary row.

**M-2 (RESOLVED). 3.7.15:6 "Every claim comes from a run ... or from the shipped docs named below" is
false as written** (the exact sentence the 3.6 review flagged in M-5). Claims with no run and
no cited doc:
- 3.7.4:310-311 "A Route Handler has no CSRF protection and no origin check, unlike a Server
  Action": nothing in the shipped docs or in a run says this; 3.7.15 caveat 6 lists "CSRF"
  as untested and answer 2 says "not run", so 3.7.4 contradicts its own summary. Fix:
  "Next.js documents an origin check for Server Actions (Section 3.6.2); I found none described
  for Route Handlers and did not test one, so a cookie-authenticated `POST` needs its own
  defence (Chapter 8.4)."
- 3.7.9:172-174 "other APIs repeat the original `201`" and 3.7.9:373-374 "`Idempotency-Key` is a
  payment-API convention; an IETF draft exists but was not fetched": from memory. Fix: delete
  both, or say "from memory, not checked".
- 3.7.5:129 "`frozen` lists two products until the next build": the run never rebuilt. Say "the
  run never rebuilt, so I cannot say when it refreshes; the docs say a prerendered handler runs
  at build". 3.7.1:24 "serve the same bytes for ever" has the same problem: use "until the next
  build".
- 3.7.5:106-107, 3.7.10:22-23 (code comment), 3.7.12:28, answer 5 (3.7.15:325) "handler and
  action are bundled apart" / "each bundle loaded its own copy": the run shows two module
  instances (two ids in the log). "Bundle" is the plan's explanation; 3.7.8:130-131 correctly
  says why Next.js splits them "was not investigated". Fix: "separate copies of the module
  (the cause was not investigated)" in the four places.
- 3.7.6:207 "Buffers in between fill first, so `pull` runs ahead of the reader, but not
  unboundedly": only "200 of 1,000 pulls after 2 s" was seen. Say "so `pull` ran ahead of the
  reader here (150 to 200 calls in two seconds), then stalled; I did not look for the cause".
Then 3.7.15:6 can say "Every claim is a run ... or a shipped doc, or is marked as reasoning
or not run in its section".

**M-3 (RESOLVED). 3.7.8:64-80 prints the wrong self-fetch page.** The text says "`/selffetch` fetches
`/api/products` from a Server Component, inside `<Suspense>` and with the origin read from
`headers()`", and the outputs under it (`2`, `ROUTE-RAN` count 1) are from
`examples/3.7/bff/pages/selffetch/page.tsx`, which uses `Suspense` and `headers()`. The block
printed is `examples/3.7/bff/broken/selffetch/page.tsx` (hard-coded
`fetch("http://localhost:3178/api/products")`, no Suspense), which is only the failing build at
3.7.8:89-99. Fix: print `pages/selffetch/page.tsx` before the first output and introduce the
broken file with "The same page without `Suspense` and `headers()` fails the build". About 14
lines of code, no prose words.

**M-4 (RESOLVED). Fixture code behind several outputs is not shown** (the 3.6 review's M-8). The files are
named or implied, but a reader cannot reproduce the numbers from the book:
- 3.7.5: `static`, `random`, `clock`, `search`, `cookie`, `cached`, `frozen`, `live`, `add`/`admin`
  and the action that calls `updateTag("products")` (only `conn`, `tagged`, `boom-conn` are shown).
- 3.7.6: `whole`, `text`, `leak`, `boom`, `pressure` and `stamp.sh` (the timestamps come from
  `stamp.sh`; its six lines are not printed). `leak` is described as "`watch` without `cancel`",
  the other four are described only by effect.
- 3.7.7: `status`, `cached`/`readPrice`, `disable`, `staff`, the `preview` and `banner` pages.
- 3.7.8: `bump`, `count`, `store.plain.ts`, the `/cart` page and its action, `src/upstream.ts`,
  `pages/direct`; only the first 11 lines of `store.shared.ts` are an excerpt.
- 3.7.2: `broken/conflict` is copied with `cp -r` but its two files are not shown.
Code is not counted in the word ceilings, so printing the short ones (`stamp.sh`, `leak`,
`whole`, `pressure`, `status`, `store.plain.ts`, the conflict pair) costs no prose.

**M-5 (RESOLVED). The `handlers-app` fixture cannot be started from a fresh clone, and the book does not
say how.** 3.7.2:23 says "The fixture is a small app with `cacheComponents` on" and nothing
else: no `npm install`, no `package.json`/`next.config.ts`/`layout.tsx`, and `GUIDE.md` never
mentions `examples/3.7/handlers-app`. The directory has a `package.json` but no lockfile, and
its `node_modules` is untracked (hard-linked from `examples/3.6/actions-app` here, link count
5). On a clean clone every probe stops at the build. 3.5.2:10 sets the precedent ("run `npm
install` there"). Fix: one sentence in 3.7.2 ("run `npm install` once in
`examples/3.7/handlers-app`; the config is `cacheComponents: true` and
`partialPrefetching: true`") and a line in `GUIDE.md`; optionally let `probe-lib.sh` fail fast
with that message when `node_modules/next` is missing.

**M-6 (RESOLVED). The Answer Key leaves two interview follow-ups unanswered and gives the quiz no
explanations.** Interview 9 asks "what happened to a `"use cache"` read when the cookie was
sent?"; answer 9 (3.7.15:337-339) covers the guard and the cookie across builds only. The
supported answer is in 3.7.7:79-81: it re-ran on every request (`run` 1, 2 with the cookie) and
the next plain request still got the build's copy. Interview 2's follow-up ("what does a
cookie-authenticated `POST` handler still need?") is answered only as "has no CSRF or origin
check"; say "its own origin or CSRF defence (Chapter 8.4)". Style guide section 5 item 10 asks for
quiz answers "with explanations"; answers 1-9 are bare facts (for example 7 and 8 give no
why). About 40 words are needed and the chapter has 77 free (see Needs author decision 1).

**M-7 (RESOLVED). 3.7.5:182-183 cites the wrong shipped page.** "The installed `route.md` still shows
`force-static` examples": `route.md` contains no `force-static` (0 matches); it shows
`export const revalidate = 60` (lines 270-284, 647-656). The `force-static` examples are in
`01-getting-started/15-route-handlers.md:51-70`. Fix: "The installed `15-route-handlers.md`
still shows `force-static` examples and `route.md` still shows `export const revalidate`;
with `cacheComponents` the first failed the build (run here) and I did not run the second."

**M-8 (RESOLVED). The Part plan's lab row says "one Route Handler uses Web Streams for a chunked
response" in `web-next`; no `web-next` route streams.** The chapter's deviation list
(decisions.md 2026-12-11 and plan "Deviations") records four deviations and not this one.
`grep -rn ReadableStream acme-orders/web-next` finds nothing outside `node_modules`.
3.7.6 teaches streams on the `handlers-app` fixture only. Needs author decision (add a
deviation line to decisions.md and the Part plan, or add a small `GET /api/orders/export`
NDJSON route to Lab B, which costs lab words the chapter does not have).

**M-9 (RESOLVED). Stale printed output and code in the closed 3.6 chapter** (what is stale at HEAD, and the
fix each needs; none needs a rewrite):
- 3.6.10:254-268 route table: missing `/api/health`, `/api/orders`, `/api/products`,
  `/api/products/[sku]`, and the legend lacks the `○ (Static)` and `ƒ (Dynamic)` lines HEAD
  prints. One-line pointer: "Chapter 3.7 adds four `/api` routes; the table at the end of Section
  3.7.11 is the current one."
- 3.6.11:352-366: same table, same pointer.
- 3.6.10:355 and 3.6.11:349 `ℹ tests 261`: HEAD runs 275 (3.7.10 adds 7, 3.7.11 adds 7).
  Same pointer, or "(261 at this point; 275 after Chapter 3.7)".
- 3.6.11:14-35 `listProducts.ts` block: HEAD keeps the array in `shared("products", ...)`
  (3.7.10 Step 1). One-line pointer under the block.
- 3.6.10:206-232 `catalog/page.tsx` block: HEAD adds the `listBody` and `LiveCatalog` imports and
  `<LiveCatalog .../>` (3.7.11 Step 3). One-line pointer.
- Saved file `examples/3.6/lab-cart-probe-output.txt` has the old route table (re-save, or leave:
  3.7.10:253-256 and 3.7.11:388-390 already say how it differs).
No other 3.6 printed output is stale: `probe-publish.sh` is byte-identical, and the
`probe-lab.sh` browser and cart lines are identical. (3.6.10's route table "already found stale"
in the 3.6 review was fixed to the 3.6.11 state and is stale again only by the rows above.)

**M-10 (RESOLVED). curl 8.5.0 is pinned in 3.7.6:210 and not in `course/versions.md`; the chapter's version
box omits the tools it quotes.** CLAUDE.md: versions come from `course/versions.md`; the 3.6 review
M-6 added Chrome and Playwright for this reason. Add a curl row (source: `curl --version` printed
`curl 8.5.0 (x86_64-pc-linux-gnu)`). 3.7.1's `::: version` box lists no Chrome/Playwright although
3.7.5, 3.7.8, 3.7.10 and 3.7.11 quote browser runs; the plan says to list them "only when a
browser run is quoted" (it is). Add "Chrome for Testing 158.0.8127.36 and Playwright 1.63.0 for the
browser runs" (3.7.1 has 14 words free).

**M-11 (RESOLVED). Interview model answers are condensed to one to four lines (the same finding as 3.6 item
2).** The brief asks for model answers with follow-ups; 3.7.14 uses 578 words and the plan allowed
1,056 (the plan's 960 included answers), but the chapter has only 77 words of headroom, so the
answers cannot grow without moving words from another section. Listed under Needs author decision.

### Low

**L-1 (RESOLVED).** Prose lines over 90 characters (check-book does not check prose): 3.7.3:9 (96),
3.7.3:57 (113, two sentences joined by an edit), 3.7.4:206 (91), 3.7.5:11 (91), 3.7.7:81 (93),
3.7.10:219 (99). Re-wrap.

**L-2 (RESOLVED).** 3.7.1:32-33 objectives 4 and 5 use "Web Streams", "draft mode" and "`after()`" before they are
defined and without a cross-reference. Add "(Sections 3.7.6, 3.7.7)"; 3.7.1 has 14 words free.

**L-3 (RESOLVED).** 3.7.9:4 bolds **double submit**, a term owned by 3.6.12 (the 3.6 review L-1 pattern).
Remove the bold; the cross-reference is already there.

**L-4 (RESOLVED).** Values the text does not declare as varying changed between runs: 3.7.7 pids (`8282`,
`8317`), cookie value, `response in 0.011289 s`, `+3 ms`/`+505 ms`; 3.7.12 module-copy ids and tick
milliseconds. Add "pids, ids and times differ per run". Interview answer 8 ("the last `pull` was
200") and answer 10 ("+3 ms ... +505 ms") quote run-dependent numbers as facts: write "about 200 (150
to 200 in my runs)" and "about 3 ms and 505 ms".

**L-5 (RESOLVED).** 3.7.12:183-185 "Call `listProducts()` directly, as `/direct` does": the clinic `/direct`
reads `listProducts()` from a `globalThis` store, while the chapter's own advice (cheat sheet,
3.7.8) is to call `getCatalog()`, and 3.7.10:216-220 found a handler that reads `listProducts()`
itself can miss an action's publish unless the store is a singleton. Say "call the shared function
(`getCatalog()` in the lab)".

**L-6 (RESOLVED).** 3.7.10:16 "`listProducts.ts` and `cartStore.ts` change one line each": the diff is three
lines and two (an import and the declaration, plus `]);`). 3.7.10:32-45 the `listProducts.ts` excerpt
ends in the middle of the array literal without a marker. Say "change the declaration and add an
import" and close the literal in the excerpt or add "(the rest of the file is unchanged)".

**L-7 (RESOLVED).** 3.7.10:159-177 prints the Lab A route table without `/api/orders` (correct when written);
at HEAD the same command prints it. Add "(Section 3.7.11 adds `/api/orders`)". Related: 3.6.12 prints
`/api/state` results that depend on a `globalThis` store (above, check 4); add "kept on `globalThis`
so the route and the actions share it (Section 3.7.8)" where 3.6.12 first shows `/api/state`.

**L-8 (RESOLVED).** 3.7.11:145-150 "A Route Handler is the wrong place for end-user authentication" sits
beside 3.7.8:19 "the check belongs here" and 3.7.2:78 "each handler must check what its caller may do".
Both are meant (the handler refuses with a status, sign-in belongs elsewhere); reword 3.7.11 to "is the
wrong place to build sign-in". Also `caller()` returns `403 wrong_tenant` ("This session belongs to
another tenant.") when a signed-in caller sends no `tenant` cookie, because `getTenant()` defaults to
`"public"` (test `refusal(ana, "public")` is `403`). A partner client that sends only the session cookie
gets a misleading message; mention it or use a different message.

**L-9 (RESOLVED).** 3.7.9:68 (and 3.7.11:115): a key longer than 64 characters answers `missing_key` /
"Send an Idempotency-Key header." The limit appears nowhere in the prose; say so or give it its own code.

**L-10 (RESOLVED).** Steps of the nine are skipped without the one-sentence "does not apply" the style guide
requires (section 2): intuition in 3.7.3; testing in 3.7.5, 3.7.6, 3.7.7; trade-offs in 3.7.6 (when not
to stream) and 3.7.7 (draft mode versus other preview schemes); performance in 3.7.4.

**L-11 (RESOLVED).** 3.7.15 caveats omit two items the plan listed: `OPTIONS` handling on a `GET`-only file
(observed `405`, not run in the book) and the draft-cookie caveat names the docs but not the page
(`draft-mode.md:43`). Add one clause each.

**L-12 (RESOLVED).** 3.7.7:7 says draft mode is toggled by "a Route Handler"; the shipped guide
(`02-guides/draft-mode.md:308`) also allows a Server Action. One clause.

**L-13 (RESOLVED).** Terms used without a definition or pointer: `stale-while-revalidate` in the 3.7.5 and 3.7.10
`cache-control` output; "frozen read" (a heading in 3.7.5, 3.7.12 and a quiz/interview term, no glossary
row); `HEAD` (3.7.2:64) and "WHATWG" (3.7.6:7). A clause or glossary row each.

**L-14 (RESOLVED).** `course/plans/chapter-3.7.md:262` still names `x-idempotency-key` (decisions.md 2026-12-11
chose `Idempotency-Key` and amended the Part plan, not the chapter plan). Fix the plan so the record agrees.

## Needs author decision

1. (RESOLVED) M-6 / M-11: the Answer Key needs about 40 words for the missing follow-ups and quiz explanations,
   and the interview answers are condensed (the 3.6 item 2 situation). The chapter has 77 words of
   headroom under the 7,000 cap. Accept the condensed form and spend the 77 on M-6 and L-2, or raise the
   cap for this chapter?
2. (RESOLVED) H-1: edit the closed chapters 3.2 and 3.4 (five one-clause edits plus two glossary rows), or only
   3.2.5 and the glossary and leave 3.2.13, 3.4.7 and 3.4.12 with a pointer?
3. (RESOLVED) M-9: add one-line pointers to 3.6.10 and 3.6.11 (route table, 275 tests, two stale code blocks), or
   rely on 3.7.10-3.7.11 saying how the 3.6 outputs now differ?
4. (RESOLVED) M-8: record "no Web Streams route in `web-next`" as a fifth deviation (decisions.md and the Part plan
   row), or add an NDJSON export route to Lab B?
5. (RESOLVED) M-2: accept removal of the unsupported sentences (other APIs' `201`, payment-API convention, IETF
   draft), or run/fetch them (nextjs.org and the IETF were unreachable in this environment)?
6. (RESOLVED) M-4 / M-5: print the short fixture files (stamp.sh, leak, whole, pressure, status, store.plain.ts,
   conflict pair) and add the `npm install` sentence, accepting about five more code blocks?
7. (RESOLVED) M-10: add a curl row to course/versions.md, or drop the curl pin from 3.7.6?

## Resolution (2026-12-11)

Decisions are logged in course/decisions.md ("Chapter 3.7 review resolution"). Gates after
the changes: `npm test` 275 pass, `npm run typecheck` ok (after `npm --prefix web-next ci`),
`npm run build:web-next` ok, `node scripts/check-book.mjs` ok, `node scripts/check-refs.mjs`
0 broken, `npm run typecheck:examples` ok, site `npm test` 14 pass. Probes re-run for real
after the fixture-comment edits: `probe-bff.sh`, `probe-idempotent.sh` identical to the
saved output; `probe-get.sh`, `probe-lab.sh`, `probe-orders.sh` identical except values the
text declares as varying (random numbers, timestamps, uptime, concurrent status order, and
the `/api/orders` row the lab-products probe now prints at HEAD). Chapter 3.7 prose: 6,979
words (was 6,923; cap 7,000), every section at or under its ceiling.

- H-1: the review's exact wording applied in 3.2.5, 3.2.13, 3.4.7, 3.4.12, the glossary rows
  `request-time API` and `dynamic API`, and 3.7.7 (names the shipped `04-glossary.md`).
  3.4.15 answer 7 also lost `draftMode()` from its list. Not changed: the `draftMode()` word
  in the 3.2.13 cheat-sheet code comment (it lists async APIs, not the dynamic ones).
- M-1: 3.7.3 and the `NextResponse` row now say `redirect` and `rewrite` also exist (not
  run) and `next()` is for Proxy.
- M-2: 3.7.4 (CSRF sentence rewritten, "not tested"), 3.7.9 (other APIs' `201` and the IETF
  sentence deleted; header and codes called my choices), 3.7.5 and 3.7.1 ("until the next
  build"; `frozen` "I never rebuilt"), module-copy wording in 3.7.5, the 3.7.10 code
  comment (and `acme-orders/web-next/src/shop/store.ts`), 3.7.12, answer 5 and the glossary
  row, backpressure sentence in 3.7.6, and 3.7.15 line 6 ("a run, a shipped doc, or marked as
  reasoning or not run"). No sentence needed a new run; each was deleted or weakened.
- M-3: 3.7.8 prints `pages/selffetch/page.tsx` before the outputs and the failing
  `broken/selffetch/page.tsx` after them.
- M-4: printed `stamp.sh` (loop), `whole`, `leak`, `boom`, `pressure` (3.7.6), `frozen`, `live`,
  the publish action (3.7.5), `status`, `priced.ts`, `banner` (3.7.7), `store.plain.ts`,
  `store.shared.ts` (whole file), `bump`, `count`, the cart page and action (3.7.8), the
  conflict pair (3.7.2); the rest are cited by folder.
- M-5: 3.7.2 says to run `npm install` once in `examples/3.7/handlers-app` (tried on a copy
  without `node_modules`: 11 s, 0 vulnerabilities, build and probe pass); GUIDE.md gained a
  paragraph; `probe-lib.sh` now stops with that message when `node_modules/next` is missing.
- M-6: answers 2 and 9 now answer their follow-ups; each quiz answer gives a one-clause reason
  where cheap.
- M-7: 3.7.5 version box names `15-route-handlers.md` (`force-static`) and `route.md`
  (`export const revalidate`, not run).
- M-8: fifth deviation recorded in decisions.md and the chapter plan (and the Part plan row);
  no route added.
- M-9: one-line pointers in 3.6.10 (route table, 275 tests, `LiveCatalog`), 3.6.11
  (`listProducts.ts`, 275 tests) and 3.6.12 (`globalThis` store, L-7); a few words trimmed in
  those sections to stay under their ceilings (3.6 prose 6,937). The saved file
  `examples/3.6/lab-cart-probe-output.txt` was left as is (older route table; 3.7.10 and
  3.7.11 already say so).
- M-10: curl 8.5.0 row added to course/versions.md; the 3.7.1 box lists Chrome and Playwright.
- M-11: condensed interview answers accepted (Decision 1); words went to M-6.
- L-1: prose lines re-wrapped (a script finds none over 90 in 3.6.10-3.6.12, 3.7). L-2:
  Section pointers in the objectives. L-3: bold removed. L-4: "differ per run" added in 3.7.7
  and 3.7.12; answers 8 and 10 say "about". L-5: "the shared function (`getCatalog()`)".
  L-6: wording and excerpt marker fixed. L-7: pointer added (3.7.10, 3.6.12). L-8: reworded
  to "build sign-in" and the `tenant` default `public` (`403`) is stated. L-9: the 64-character
  limit stated in 3.7.9 and 3.7.11. L-10: one-clause sentences added. L-11: `OPTIONS` and the
  draft-cookie page named in the caveats. L-12: Server Action named in 3.7.7. L-13:
  `stale-while-revalidate` cross-referenced (3.7.5, 3.7.10), `frozen read` glossary row,
  `HEAD` clause, WHATWG removed. L-14: chapter plan now says `Idempotency-Key`.
- Needs author decision 1 to 7: resolved as the orchestrator decided (see decisions.md).
