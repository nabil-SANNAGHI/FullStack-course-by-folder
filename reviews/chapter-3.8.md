# Review — Chapter 3.8 Proxy (Middleware), Authentication & Multi-Tenant Routing

Reviewed 2026-12-12 at HEAD 143ae3c (Next.js 16.4.6, Node 26.14.0, Chrome for Testing
158.0.8127.36, Playwright 1.63.0, curl 8.5.0, jq 1.7). Reviewer edited no book, code or
course file and made no commit; this file is the only new file and is untracked. Every
probe was re-run in a scratch copy of the repository (outside the working tree, with
`node_modules` hard-linked), so the working tree is untouched (`git status` clean).
All servers were started by the probes in their own process groups and stopped by them;
`ss -ltnp` shows no leftover listener and no stray `node` process.

Verdict: ready after fixes. The evidence base is sound: every `text` block line in the
chapter occurs in a saved output, every saved output reproduces (only timings differ,
and the text says so), all printed `file:` blocks equal their files apart from trimmed
comment lines, the exercise starters fail and the solutions pass, `npm test` gives 281
and `npm run typecheck` is clean. What is open: one overstated security sentence (H-1);
the 3.8.3 request loop that is not printed (M-1); wording that is stronger than the runs
(M-3, M-5, M-6); a term used before it is defined (M-7, M-8); an unexplained `/cart`
claim that does not reproduce (M-12); Chapter 3.6 now 7 words over the 7,000 cap and
three stale printouts there (M-13, M-14); and two closed-chapter wording fixes (M-15,
M-16).

Counts: High 1, Medium 16, Low 15 (32 findings), 4 items for author decision.

Nothing blocks drafting further chapters. Before 3.8 is marked complete: H-1, M-1, M-12,
M-13 (the 3.6 cap is a hard-cap violation caused by this chapter's pointers).

## Checks run and results

1. Probes re-run in the scratch copy (`PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright`),
   each output diffed against the saved file under `examples/3.8/`:
   - Byte-identical: `probe-proxy.sh` (all 9 cases), `probe-matcher.sh` (table, forms,
     inline; the chunk name `01t2i9pe5vz2-.js` also matched), `probe-headers.sh` (7 cases),
     `probe-directives.sh`, `probe-boundary.sh` (bypass, fixed), `probe-tenant.sh`,
     `probe-answers.sh browser` and `browser-loop` (Chrome 158 prints
     `net::ERR_TOO_MANY_REDIRECTS`, as 3.8.4:180 says), `examples/3.8/lab/probe-lab.sh`
     (route table, curl matrix, the three Chrome contexts), `probe-extension.sh`.
   - Identical except values the text declares as varying: `probe-auth.sh` (test
     milliseconds and `duration_ms`), `lab/gates.sh` (test milliseconds; `tests 281`,
     `pass 281`, `fail 0`, `typecheck ok`, `build ok`), `probe-order.sh` (the two
     `time_total` columns: 0.1536-0.1552 against 0.0019-0.0037), `probe-clinic.sh` (the
     three `time-routes.sh` blocks; `/api/health` 0.0146, 0.0033, 0.0029).
   - `probe-answers.sh` (no argument) differs only by the `curl: (47) ...` line, which the
     saved file holds because it was captured with `2>&1`; stdout is identical.
   - `examples/3.8/exercises/run-all.sh`: identical (23 tests, starters 12 pass / 11 fail,
     solutions 23 pass; `probe-gap.sh` exit 1 then 0). Per file, starter/solution pass
     counts: ex-legacy 3/4 and 4/4, ex-matcher 2/5 and 5/5, ex-path-tenant 1/5 and 5/5,
     ex-subdomain 2/4 and 4/4, ex-writes 4/5 and 5/5. All five starters fail at least one
     test; ex-gap fails by exit status. Solutions pass.
   - `acme-orders`: `npm test` 281 pass / 0 fail (275 before, six new tests);
     `npm run typecheck` ok; `npm run build:web-next` ok; `npm run typecheck:examples`
     ok (both tsconfigs); `node scripts/check-book.mjs` 430 files, no problems;
     `node scripts/check-refs.mjs` 2,623 references, 0 broken, 122 forward; site
     `npm test` 14 pass.
   - Earlier-chapter probes that 3.8.11:376-383 says were re-run (all re-run here):
     `3.6/lab-cart/probe-refresh.sh` identical; `3.6/lab-publish/probe-publish.sh`
     identical; `3.7/lab-orders/probe-orders.sh` identical; `3.7/bff/probe-bff.sh`
     identical; `3.7/draft/probe-draft.sh` identical except the cookie value and the pids
     (per build, as in the 3.7 review); `3.6/lab-publish/probe-blank.sh` differs from
     `lab-publish-blank-output.txt` (byte counts, see M-14); `3.6/lab-cart/probe-lab.sh`
     differs only in the route table (see M-14) and names `/_not-found`, not `/cart` (M-12).
     The author's claim "differ only as Chapter 3.7 had already changed them" is right
     for `probe-blank` (the 3.7 reviewer's saved run has the same 15833 and 17075).
   - Every `text` block line in 3.8.1-3.8.15 (a script over all 15 files) occurs verbatim
     in a saved file, except the nine-row cheat sheet in 3.8.15:9-18 (a table, not an
     output). Every printed `// file:` block equals its file except the ones listed in
     L-2; every `// excerpt:` line occurs in its file.
2. Printed `$` lines (check 2 of the brief): see M-1 (3.8.3, confirmed) and M-2 (the
   general convention). `probe-matcher.sh` `case_table` sends 13 requests through `hit()`
   in a loop (lines 28-38 and 51-54 of the script) and prints only the finished table;
   the book never shows the loop.
3. Behavioural claims against the shipped docs
   (`acme-orders/web-next/node_modules/next/dist/docs/01-app/`), all found: `proxy.md:132`
   (`/about` matches `/about/team`, the quoted disagreement), `proxy.md:138` (matcher
   values constants), `proxy.md:697` (`_next/data` still runs Proxy), `proxy.md:775`
   ("last resort"), `proxy.md:472` (431), `proxy.md:19` (do not rely on shared modules or
   globals), `proxy.md:253` (a matcher change or a refactor "can silently remove Proxy
   coverage"), `proxy.md:474-478` (Flight headers stripped), `proxy.md:808` (16.0.0
   rename, Node.js default), `16-proxy.md:27,31,33,35` (redirects first, not for slow
   fetching, `use cache` and `use server` "have no effect", `fetch` options do not cache),
   `next-response.md:161` (`next({ headers })` "NOT good practice", `Content-Type`),
   `authentication.md:1031-1033` (paywall, prefetch, avoid database),
   `authentication.md:1356-1360,1464` (layouts, Partial Rendering; a layout "does not
   control whether the rest of the route renders"; `return null` "not recommended", see
   L-9). `02-guides/multi-tenant.md` is a 7-line stub that links an external template
   (L-10).
4. Cross-chapter: see M-12 to M-16 and the answer to check 5 below.
5. Length. Prose words (script, headings included) against plan target and +10% ceiling:
   3.8.1 359/330 (363), .2 490/450 (495), .3 484/450 (495), .4 466/470 (517), .5 426/450
   (495), .6 453/420 (462), .7 423/400 (440), .8 480/470 (517), .9 450/450 (495), .10
   360/450 (495), .11 688/640 (704), .12 302/330 (363), .13 212/200 (220), .14 419/540
   (594), .15 776/840 (924). Total 6,788 of the 7,000 cap and the 6,890 plan: 212 words
   free. Every section is inside its ceiling; .3 is 11 under and .6 is 9 under, so any
   addition there needs a trim or a raised ceiling (see Needs author decision 3). Code
   lines over 90: none (check-book; `3.8.13:46` and `3.8.15:41` are 89 characters and 91
   bytes because of `ℹ`, as in 3.7). Prose lines over 90: 4 (L-1). Bullets and tables:
   under 25% everywhere except 3.8.15 (38%: numbered answers and the caveat list; same
   shape as 3.7.15, accepted before, L-7).
6. Anatomy: why/objectives/prerequisites (3.8.1), nine core sections (3.8.2-3.8.10), one
   guided lab (3.8.11, deviation recorded in the plan), clinic (3.8.12), six exercises
   (3.8.13), 12 interview and 9 quiz questions with no answers (3.8.14), summary, cheat
   sheet, further reading and the Answer Key for all 27 items (3.8.15). Complete and in
   order. All 9 quiz answers and interview answers 3, 4, 5, 9, 10 and 11 were checked against the
   saved outputs, the other interview answers against the section text; none is wrong
   (interview answer 9 needs the H-1 qualifier).
7. Teaching steps: all nine core sections have motivation, intuition (the doorman,
   guest list, sticker, wristband, door with no walls, building directory), definition,
   run, what-if and a version note. Steps skipped without a sentence: common mistakes and
   testing in 3.8.6 (L-12), mistakes, testing and a trade-off run in 3.8.10 (M-9).
8. Forward references and "Chapter 8.x" wording: Part 07+ references all use "Chapter"
   (7.1 in 3.8.3:75; 6.8 in 3.8.10:6; 8.4 in 3.8.4:189; 8.6 and 8.8 in 3.8.8, 3.8.11;
   8.10 in 3.8.9:144; 9.3 in 3.8.2:12-13 and 3.8.10:144); Part 01 uses "Section 1.3.7". All
   match `course/outline.md` topics and the chapter plan's forward list (8.4 for open
   redirects is the plan's choice; the outline titles 8.4 "CSRF, CORS, Cookies & the
   Same-Origin Policy" only). `check-book` prints "planned but not written yet" for 6.8
   and 9.3: expected. No offender. One glossary mismatch: L-6.
9. Terms and glossary: M-7, M-8, L-6 (rows listed in the table at the end of this file).

## Findings

Severity: High = a claim a reader would act on is contradicted by the book's own evidence
or the shipped docs, or a printed command fails; Medium = unsupported, overstated,
misleading, or a rule broken, fix before close; Low = polish.

### High

**H-1. 3.8.8:217-220 says that with Proxy in front "the visitor gets `302` and the page
never runs"; the chapter's own runs show the page does run for a forged cookie.** The
sentence follows the layout probe, where the visitor sent no cookie. But 3.8.8:141-142
(`-b session=anything` gives `200`) and 3.8.11:306-308 (the lab: the forged `anything`
"passes the shape check, and the layout answers with the meta refresh") show that a
well-formed forged cookie passes Proxy, runs the page and streams its data. The same
unqualified shape is in the model answer 3.8.15:164-165 ("With Proxy: `302`, no page
run"). A reader who copies the sentence concludes Proxy keeps the page from running,
which is the exact mistake 3.8.9 exists to remove. Fix, 3.8.8:217-220: "With Proxy in
front, a visitor with no cookie gets `302` and the page never runs; a forged but
well-formed cookie such as `anything` passes Proxy, runs the page and gets this same
`200` with the meta refresh (Section 3.8.11)." Fix, 3.8.15:164-165: "With Proxy and no
cookie: `302`, no page run; a forged `session=anything` still runs the page." About 25
words; no new run (the evidence is `proxy-auth-output.txt` and `lab-probe-output.txt`).

### Medium

**M-1. 3.8.3:38-65: the 13-request loop behind the matcher table is not printed.**
Confirmed. The text says "sends 13 requests, clearing `proxy.log` between them" and
shows `$ bash ...probe-matcher.sh table`, six `cp` lines and the finished table. The
requests live in `hit()` and the `urls` array of `probe-matcher.sh` (lines 28-38 and
51-54). A reader cannot reproduce a single cell by typing, and cannot see that each cell
is "status, then the number of lines the request added to `proxy.log`". Every other
loop in the chapter is shown (3.8.2, 3.8.3 `forms` and `inline`, 3.8.5, 3.8.7). Fix:
print the loop once, as an excerpt, after 3.8.3:39:

```bash
# excerpt: examples/3.8/proxy-app/probe-matcher.sh (hit and the URL list)
hit() {
  local url=$1
  shift
  : >proxy.log
  local code
  code=$(curl -s -o /dev/null -w "%{http_code}" "$@" "http://localhost:$PORT$url")
  sleep 0.2
  echo "$code/$(wc -l <proxy.log | tr -d ' ')"
}
urls=("/" "/backoffice" "/backoffice?a=1" "/backoffice/" "/backoffice/publish"
  "/backoffice2" "/BACKOFFICE" "/backoffice.json" "/staff/orders" "/api/health"
  "/favicon.ico" "/_next/static/chunks/$chunk" "/_next/image?url=%2Flogo.png&w=32&q=75")
```

(the lines are the script's own, 30-37 and 51-53, re-indented; `$chunk` is the first
file in `.next/static/chunks`), and change 3.8.3:38 to "For each variant the probe builds, starts `next start` on port
3282 and, for each URL in the list below, empties `proxy.log`, sends one request, waits
0.2 s and counts the lines the log gained." About 35 prose words (3.8.3 is at 484 of 495;
raise its ceiling to 530, see Needs author decision 3).

**M-2. The chapter never says that only the first `$` line of a probe block is typed.**
After `$ bash examples/3.8/proxy-app/probe-proxy.sh log` the block shows `$ cp
variants/log.ts proxy.ts`, `$ npm run build ...`, `$ curl ... localhost:3281...`: commands
the probe runs inside `examples/3.8/proxy-app` against its own fixed port (3281 to 3293,
one per probe). The style guide (section 9) wants commands that run from the repository
root. 3.8.12:3 says so for the clinic only ("the `cp` lines run inside that folder").
Also: 3.8.11:276-311 shows `$ export U=localhost:3281` and `$ curl ... $U/...` but not
how to start the server a hand-typing reader needs; and 3.8.8 and 3.8.9 print
multi-line commands whose continuation lines have no `> ` (in 3.8.9 all but the last:
`    -H ...` then `> | grep`), unlike 3.8.4 to 3.8.7 and 3.8.10, so the convention is mixed. Fix: one
sentence after 3.8.2:34: "In every block of this chapter only the first `$ bash ...`
line is typed, from the repository root; the lines after it are the commands the probe
runs inside the fixture folder, each against the port the probe starts." and, at
3.8.11:276, "To type the `curl` lines yourself, start the server first: `npm --prefix
web-next run start -- -p 3281`." About 45 words.

**M-3. 3.8.2:70 and 3.8.3:3 say Proxy sees "every request" with no matcher; the chapter's
own table and run say otherwise.** 3.8.3:55 (row `/backoffice/`, column `none`) is
`308/0`: no matcher, Proxy ran zero times, because the trailing-slash redirect answers
first (3.8.3:75-76 says so for the matcher columns only). 3.8.6:67 shows the second case:
a `next.config` redirect answers before Proxy. The shipped doc's "Proxy runs on every
route" (`authentication.md:1033`) has the same shape. Fix: 3.8.2:70 "with no matcher the
proxy saw every request that reached routing (a `308` or a config redirect answers
first: Sections 3.8.3 and 3.8.6)" and 3.8.3:3 "runs for nearly every request". About
12 words.

**M-4. 3.8.3:73-76 leaves the docs-versus-16.4.6 matcher disagreement unexplained, although
the installed source explains it in one call.** The text reports both and "pick[s] no
side", which is honest. But `getMiddlewareMatchers` in
`next/dist/build/analysis/get-page-static-info.js` (internal, not public API) builds the
pattern for `matcher: "/backoffice"` as
`^(?:\/(_next\/data\/[^/]{1,}))?\/backoffice(\.json|\.rsc|\.segments\/.+\.segment\.rsc)?[\/#\?]?$`
and for `"/backoffice/:path*"` as the same prefix with
`(?:\/((?:[^\/#\?]+?)(?:\/(?:[^\/#\?]+?))*))?` added. I ran both through it
(`require("next/dist/build/analysis/get-page-static-info.js").getMiddlewareMatchers`,
`new RegExp(regexp).test(path)`): `/backoffice` true, `/backoffice/` true,
`/backoffice/publish` false, `/backoffice2` false, `/backoffice.json` true, `/BACKOFFICE`
false for the exact form; `/backoffice/publish` true for `:path*`. That reproduces every
cell of the two matcher columns of the table, including the row 3.8.3 does not explain
(`/backoffice.json` runs Proxy: the optional `.json` suffix). So the exact form is anchored
in 16.4.6 and the `proxy.md:132` sentence does not describe it. Fix: after 3.8.3:76 add
"Calling Next.js's own pattern builder (an internal function, not a public API) shows an
anchored expression with an optional `.json` suffix, which fits every cell of the table,
including `/backoffice.json`; the shipped sentence does not describe this version."
Keep the 3.8.3:78-82 version note and `Not run`. Interview answer 4 and the glossary row
stay valid. About 35 words (3.8.3 budget, see M-1). This is the safest reading of "the
disagreement": the docs and the code differ and the code is what ships.

**M-5. 3.8.15:5-6 "Every claim is a run on Next.js 16.4.6, a shipped doc named below, or
marked not run" is not true.** Statements that are none of the three: 3.8.10:143-147
(subdomains "are separate origins", a cookie without `Domain` "stays on its host", they
"need wildcard DNS and TLS", a path prefix "is easiest to test", "a link opens the
sender's tenant"; the version box lists only wildcard DNS and a browser as not run);
3.8.6:231-232 ("how a paywall or guard works"; it is the shipped authentication guide,
which 3.8.6:229-231 cites for the database sentence but not for this one); 3.8.9:3-5 ("any
page that imports the action accepts a `POST` carrying that ID", run for one page, plus
the plan's fact 9 where a page that does not import it answered `200 {}`). 3.7.15 uses
the honest form. Fix: 3.8.15:5-6 "Every claim is a run on 16.4.6, a shipped doc named
below, or marked as reasoning or not run." and add "(reasoning, not run)" at 3.8.10:143
and the 3.8.6:232 clause "(the shipped authentication guide)". About 12 words.

**M-6. "Any `config.runtime` fails the build" is stronger than the two runs.** 3.8.2:176-177
("Any `config.runtime` fails the build, even `"nodejs"`"), 3.8.15:146 ("Any
`config.runtime` failed the build") and the glossary `Proxy (Next.js)` row (course/glossary.md:325)
rest on `edge` and `nodejs`, the only two values run (3.8.2 and `proxy-probe-output.txt`).
Fix: "`config.runtime` fails the build: `"edge"` and `"nodejs"` both did". Zero extra words.

**M-7. `fails open` is used before it is defined.** First use: 3.8.9:143 ("so a matcher
mistake fails open"); defined (bold) at 3.8.12:4; the glossary row (course/glossary.md:153)
names 3.8.12. Section 3.8.9 is the section that teaches the idea. Fix: move the
definition sentence ("A guard **fails open** when a request it should stop reaches the app
anyway.") to 3.8.9:143, point the glossary row at 3.8.9, and in 3.8.12:4 drop the bold and
write "fails open (Section 3.8.9)". Net words about zero.

**M-8. Other terms used before their defining or cross-referencing section.**
- `tenant`: first technical use 3.8.5:3 ("the tenant cookie ... the tenant"), defined
  3.8.10:3-6 (glossary row owner 3.8.10); the word is already common from 3.2.8 and 3.6.7
  without a definition anywhere in the book before 3.8.10. Fix: 3.8.5:3 "the tenant (the
  customer organisation a request belongs to, Section 3.8.10) cookie".
- `session`: used as a cookie name and noun at 3.8.4:33 and 3.8.4:51 before the 3.8.8
  definition; 3.8.4:51 cross-references 3.8.8 for "optimistic" only. Fix: "(Sections
  3.8.8 and 3.8.9)" is already there; add "session (Section 3.8.8)" at 3.8.4:51.
- `authorise` at 3.8.5:124 ("never authorise from it alone") before 3.8.8; add
  "(Section 3.6.7)".
- `prefetch` is bolded as a definition at 3.8.6:71 but has no glossary row (the nearest
  rows are `partialPrefetching` 3.5.2 and TanStack "prefetching" 2.6.6). Add a row
  `prefetch (Next.js)` or drop the bold.
About 25 words in total.

**M-9. 3.8.10 is the thinnest core section and carries the least-tested claims.** 360
words against a 450 plan (90 free). It has no unit test for `src/auth/tenant.ts`
(exercises 3 and 6 are the tests; the text does not say so), no debugging walkthrough
(the `nextUrl.hostname` mistake is run in 3.8.5, not pointed to), and the Trade-offs
paragraph (3.8.10:141-147) is five unrun assertions where the plan asked for a
comparison table. The glossary row for `tenant resolution` says the id is "always" set,
which is true of the printed `tenant-host.ts`, not of every route (the matcher). Fix, about
60 words: a clause "A unit test of these pure functions is exercise 3 and exercise 6
(Section 3.8.13); the `Host` pitfall is Section 3.8.5." and "(reasoning, not run)" on
the origin, cookie-scope and DNS/TLS assertions (M-5).

**M-10. Fixture error bodies use a third shape, and 3.8.10's `401` has a body where
3.7.11 keeps it empty.** 3.8.4:38 and 3.8.4:127 print `{"error":"Idempotency-Key header is
required"}` and 3.8.10:117, 3.8.10:132-135 print `{"error":"wrong tenant"}` and
`{"error":"sign in"}` with a `401`. Chapter 3.7 fixed the API error shape as
`{ error: { code, message } }` (3.7.4, glossary "error response (API sense)") and chose an
empty `401` for "no session" (3.7.11:147-148,170-174; the lab of 3.8.11:351 reproduces the
empty `401`). The lab and the 3.8.11 proxy use the 3.7 shape (`missing_key`,
`wrong_tenant`), so the book contradicts itself in appearance only. The wording of the
401 design is otherwise consistent: 3.8.9:134-135 and 3.8.11:100-101 say handlers keep
their own `401` and `403` "as status codes", 3.7.11:150-151 points at 3.8.11 and 3.8.11
leaves `/api` alone, and 3.8.11:337-339 says the keyless write is `400` before the handler's
`401` (3.8.11:98-100 says so too). Fix: one clause at 3.8.10:106 "(a fixture body; the
real handler of Section 3.7.11 sends an empty `401`)" and "(fixture shape, not the Section
3.7.4 one)" at 3.8.4:54. About 20 words. No code change.

**M-11. Exercise 5 (3.8.13:28-29) can be passed by repeating the chapter's mistake.** The
probe exits `0` when the proxy guards both prefixes, although the action still has no check
of its own; the version box at 3.8.13:63-65 admits it ("closing the gap in Proxy is not
enough"). The exercise therefore rewards the opposite of 3.8.9. Exercise 4 (3.8.13:23-24)
is a one-token edit that the lab's `rejectsWrite` (3.8.11:90-94) already shows, so it
cannot teach by itself. Fix (default): add a second sentence to exercise 5, "Then add the
secure check: in a copy of the action, call `requireStaff` and post the ID again with
`session=tok-bo`", and a `SECURE=1` mode to `probe-gap.sh` that keeps the starter proxy
and uses `variants/pages/safe/actions.ts` (the file already exists); exit `0` only when
the action never ran. Exercise 4: make the starter drop `PUT` and `DELETE` and add
`OPTIONS` to the test, so the solution is more than a copy. Needs author decision 2.

**M-12. 3.8.11:381-382 and 3.6.10:51-53 state that the 3.6.10 error "now names `/cart`, not
`/_not-found`"; this does not reproduce, so the cause is not Chapter 3.8.** Investigation:
at HEAD (Chapter 3.8 files present: `proxy.ts`, `/sign-in`, the `(backoffice)` gate) I ran
the 3.6 probe command (`npm run build:web-next` with
`examples/3.6/broken/lab-layout-unwrapped.tsx` as the root layout) 7 times in the scratch
copy: the saved `probe-lab.sh` run, three more cold-then-warm runs, and three runs with
eight busy-loop processes on 4 cores. Every run printed `Error: Route "/_not-found"`.
A saved run made earlier today (a scratch file of 01:00 with the Proxy and `/sign-in`
lines in its table, same HEAD content) printed `Error: Route "/cart"`. So both names
occur for identical sources; the build names whichever route's prerender fails first, and
that depends on scheduling, not on a changed route set. The `/cart` observation is real
and not a regression; calling it a change caused by Chapter 3.8 is wrong. Not reproduced:
`.next` cold versus warm and CPU load did not change the outcome here; a different core
count or run order is a guess. Decision (document, do not fix the 3.6 saved output or
re-run): reword both places to "the route this error names can differ between runs (`/_not-found`
above; `/cart` was also seen)". 3.8.11:381-382: "One thing moved, and not because of
this chapter: the 3.6.10 blocking-prerender error named `/cart` in one run and
`/_not-found` in others on the same sources (the build reports the route that fails
first)". 3.6.10:51-53: "Later change (Section 3.8.11): the route this error names can differ
between runs (`/cart` was also seen); the message is otherwise the same." This is also
shorter than the current text (3.6 has no words to spare: M-13).

**M-13. Chapter 3.6 is now 7,007 prose words, 7 over the 7,000 hard cap.** `node
scripts/word-count.mjs`: "3.6 7,007 ... above target (7 over)". The 3.7 review left it at
6,937; the three "Later change" pointers added by 3.8.11 (3.6.10:51-53, 3.6.11:344-347 and
the pointer in 3.6.10:248-250) cost 70 words. Section ceilings are not the issue
(3.6.10 504, 3.6.11 522); the chapter cap is. Fix: shorten the pointers as in M-12 and
M-14 so that 3.6 ends at or under 6,990 (net minus 17 words): the M-12 rewrite saves
about 8, the 3.6.11:344-347 rewrite below saves about 6, and one more clause can go from
3.6.10:248-250.

**M-14. Three printouts in the closed chapter 3.6 are stale at HEAD, and one pointer says
the opposite.**
- 3.6.11:344-347 says "The probes above give the same output when re-run; the saved files
  stay." `probe-blank.sh` no longer does: HEAD prints `15833 bytes`, `17075 bytes`,
  `visible chars 257` against 3.6.11:329-335 `15255`, `16191`, `178` (the same numbers as
  at the end of Chapter 3.7, so 3.7 changed them, not 3.8; the columns that carry the
  lesson, `<html> false` and `visible chars 0`, are unchanged). Fix: "The probes above give
  the same output when re-run, except the byte counts of `probe-blank.sh` (larger since
  Chapter 3.7) and the route tables; the saved files stay."
- 3.6.10:258-270 and 3.6.11:357-369 route tables lack `/sign-in` and the `Proxy` line (and
  3.6.11's lacks the Chapter 3.7 `/api` rows and the `○`/`ƒ` legend lines). 3.6.10:248-250
  already points at 3.7.11 for the `/api` routes; add "Chapter 3.8 adds `/sign-in` and the
  `Proxy` line (Section 3.8.11 has the current table)" there, and the same words after the
  3.6.11 table.
- `examples/3.6/lab-cart-probe-output.txt` route table: leave as is (as 3.7 did); the
  pointers cover it. The file's error line (`/_not-found`) is still what the probe prints.

**M-15. 3.2.13:34-35, the cheat-sheet code comment, is still wrong for `draftMode()` and, after
Chapter 3.5, for `cookies()`/`headers()`.** It reads "await cookies() / headers() /
draftMode() in a Server Component, then pass the plain value down. Expect the route to be
ƒ." The 3.7 review (H-1) fixed the prose at 3.2.13:9-11 but not the comment: `draftMode()`
left the route `○` (3.7.7), and a `headers()` read behind `<Suspense>` under
`cacheComponents` leaves it `◐` (3.8.5, `/who`). Fix (code comment, no prose words):
```text
//    await cookies() or headers() in a Server Component, then pass the plain value
//    down. Expect ƒ (◐ with Cache Components, Section 3.4.7); draftMode() did not
//    change the table (Section 3.7.7).
```

**M-16. 3.1.10:61-62 "authentication and authorization belong in the request path (Chapter
3.8)" can be read as "put it in Proxy".** 3.8.9:146-147 already says what it should mean
("two places: the optimistic check in Proxy, the secure check beside the data"). Decision:
yes, add a one-line pointer in 3.1.10 only (the interview callout is the one that states
a place); leave 3.1.5:105-106, which names no place. Fix 3.1.10:62: "...belong in the
request path (Chapter 3.8: an optimistic check in Proxy, the secure one beside the data,
Section 3.8.9)." 17 words; 3.1 has 63 free (6,937).

### Low

**L-1.** Prose lines over 90 characters (check-book does not check prose): 3.8.6:229 (97),
3.8.9:147 (94), 3.8.9:148 (99), 3.8.10:145 (121, two sentences joined by an edit). Re-wrap.

**L-2.** `// file:` blocks that omit comment or usage lines of the file (so "equals its
file" is not literally true): 3.8.6:195-201 `time-routes.sh` (usage comment),
3.8.7:119-126 `count-routes.sh` (usage comment), and four solutions in 3.8.15:55-63
`ex-legacy.mts`, 3.8.15:83-94 `ex-subdomain.mts`, 3.8.15:99-106 `ex-writes.mts`,
3.8.15:123-137 `ex-path-tenant.mts` (header comment lines). Relabel them `// excerpt:`
or print the comments. The same four solutions are not code the reader can lose; the
only effect is the label.

**L-3.** 3.8.6:134-136, 3.8.6:167: `$(cat action-id.txt)` appears without saying that
`browser-watch.mjs` wrote the file from the `Next-Action` header Chrome sent. Add "(the
browser script saved the ID in `action-id.txt`)" (9 words).

**L-4.** 3.8.12:103-104 ends "I re-ran that probe and its output matched." No `probe-clinic.sh`
case runs item 6 (cases: gap loop lost cost ignored), so the claim has no saved output.
The re-run it means is `probe-boundary.sh` (identical, as checked here). Say "Section 3.8.9
ran this one (`proxy-boundary-output.txt`)".

**L-5.** Reader setup: `jq` is needed by `probe-boundary.sh`, `probe-gap.sh` and the 3.8.9
commands, and is named only in the 3.8.9 version note; GUIDE.md (lines 112-120) names
neither `jq` nor the `proxy-app` fixture. The browser scripts hard-code
`executablePath: "/usr/bin/google-chrome"` (`browser-urls.mjs`, `browser-watch.mjs`), so
`PLAYWRIGHT_DIR` alone does not make them run elsewhere; 3.8.6 and 3.8.11 do not repeat
the `PLAYWRIGHT_DIR` requirement that 3.8.4:136 states. One sentence in GUIDE.md and a
`CHROME_PATH` fallback in the scripts.

**L-6.** Glossary: no row for `prefetch` (M-8); the `authentication` row names Chapters
8.6, 8.7 and 8.8 while 3.8.8:5 names 8.6, 8.8 and 8.10 (the 8.10 part is for
authorisation; align the two rows and the sentence); the `redirect (Proxy)` row cites
`answers-probe-output.txt` for the Chrome `ERR_TOO_MANY_REDIRECTS` result, which is in
`answers-browser-output.txt`; `data access layer` is bolded as a definition again at
3.8.9:56 although 3.6.7 owns the row (write "the data access layer (Section 3.6.7)"
without bold, which also removes a second definition); the `Proxy (Next.js)` row repeats
M-6. The glossary rows for `tenant`, `multi-tenancy`, `tenant resolution`,
`authentication`, `authorisation`, `session`, `session stub`, `optimistic check`,
`secure check`, `directive transform` otherwise match their sections (checked row by row
against 3.8.8, 3.8.10, 3.8.7).

**L-7.** 3.8.15 is 38% bullets and numbered answers (31 of 80 non-code lines): the 18
answers, six solution items and the four caveats. Accepted for answer keys in 3.6.15 and
3.7.15; if the cap is enforced, merge the four caveats into one sentence.

**L-8.** 3.8.9 never runs the fixes it names in the plan: the matcher fix
(`/staff/:path*`) and "a Route Handler that checks" (its version note says "Not run: ... a
Route Handler fix"). The lab (3.8.11) and exercise 5 cover the first and 3.8.10 the
handler's `401`/`403`; add "(run in Section 3.8.10 and in the lab)" at 3.8.9:152 so the
omission is pointed at, not silent.

**L-9.** 3.8.8:219-220 cites only "Partial Rendering" from the shipped authentication guide.
The guide also says "A layout also does not control whether the rest of the route renders"
(`authentication.md:1360`) and calls `return null` in a layout "not recommended"
(`:1464`); the lab's `Gate` returns `null` and is labelled a second layer. Add the second
quote and "(the `Gate` is the second layer, not the lock)".

**L-10.** 3.8.15:30-33 lists `02-guides/multi-tenant.md` as further reading; it is seven
lines pointing to an external Vercel template. Say so, or drop it.

**L-11.** 3.8.10:94 has a blank line before the closing fence (it is in the saved output
too). Trim the probe's trailing `echo` or the block.

**L-12.** Teaching steps skipped silently (style guide section 2): 3.8.6 has no common
mistakes and no testing sentence (the clinic covers cost, but the section does not say
so); 3.8.4 has no testing sentence. One sentence each, 25 words total.

**L-13.** 3.8.11:394-396 (Pitfalls) tells the reader to `cp .../lab-extension.mts web-next/test/`
and gives no cleanup; the probe removes the file, a hand-typing reader is left with a
file that fails `npm run typecheck` and `npm test`. Add "`rm web-next/test/lab-extension.mts`
afterwards".

**L-14.** `npm run typecheck:examples` covers only `**/*.mts`; the 3.8 fixture `.ts`/`.tsx`
files (`proxy-app/variants`, `src/auth`, `exercises/ex-gap/proxy.ts`, solutions
`ex-gap/proxy.ts`) are checked only by the probes' `next build` pass, and the lab files by
`npm run typecheck` in `acme-orders`. The same coverage note as the 3.7 review.

**L-15.** The `proxy.ts` lab in 3.8.11 (the second layer, `Gate`, 3.8.11:159-181) renders
the `Gate` for every backoffice page but the book never says it returns `null` on purpose
or that it adds a `Suspense` hole to `◐` routes (the table at 3.8.11:279-304 shows
`/backoffice` and `/staff/orders` as `◐`, as before). One clause: "the gate adds no visible
output".

## Per-question answers to the brief

- (1) Pasted outputs match saved files and are real runs: yes, see check 1; only timings
  differ.
- (2) `$` lines: M-1 (3.8.3 confirmed, fix proposed with the excerpt), M-2 (convention),
  L-3, L-13.
- (3) Terms: M-7, M-8, L-6; glossary rows checked against sections one by one, mismatches
  listed in L-6 and M-9 ("always").
- (4) Overstated claims: H-1, M-3, M-4, M-5, M-6, M-9, M-10 (the 3.8.3 disagreement is
  explained by the installed pattern builder, M-4).
- (5) 3.8.8 versus the lab: H-1. The 401 design: M-10 (consistent apart from fixture
  bodies). 3.1.10 and 3.1.5: M-16 (3.1.10 yes, 3.1.5 no). 3.2.13: M-15. Stale 3.6 outputs:
  M-14. The `/cart` change: M-12 (does not reproduce, document).
- (6) Word counts and line lengths: check 5; chapter 6,788 and every section inside its
  ceiling; the fixes above add about 250 words (see Needs author decision 3).
- (7) Forward references and "Chapter 8.x": check 8, no offender.
- (8) Exercises: starters fail, solutions pass, the answer key equals the verified files
  (L-2 relabels); M-11 for exercise 5 and 4.

## Resolution of the word budget

Adding every fix at the sizes suggested above is about +250 words (H-1 25, M-1 35, M-2 45,
M-3 12, M-4 35, M-5 12, M-8 25, M-9 60, M-10 20, M-11 15, L-3 9, L-12 25, L-13 8,
minus M-7 and M-12 net zero): 6,788 + 250 = about 7,040, 40 over the cap. Trim 60 words
before closing, candidates: 3.8.1:19-27 (the second-gap paragraph repeats 3.8.9's
opening, about 45), 3.8.12:107-108 (Debugging order, 25) and the 3.8.15:30-33 further
reading sentence after L-10 (15). Chapter 3.6 net minus 17 (M-13); chapter 3.1 plus 17.

## Needs author decision

1. Closed-chapter edits. This chapter needs wording edits in 3.1.10, 3.2.13 (a code
   comment), 3.6.10 and 3.6.11 (M-12 to M-16). Recommended default: do them, as in the
   3.7 decisions (one-line pointers, no re-runs, saved files untouched). The alternative is
   to leave 3.1 and 3.2 alone and accept the ambiguity in 3.1.10 and the wrong comment in
   3.2.13.
2. Exercise 5 (M-11): recommended default is the `SECURE=1` second part so the exercise
   teaches the chapter's thesis; the alternative is to keep the proxy-only exercise and
   accept the version-box caveat.
3. Word budget (M-1, M-4, M-9 and the list above): recommended default is to raise the 3.8.3
   ceiling to 530 words (plan row 450 plus 80), take the 60-word trim above from 3.8.1,
   3.8.12 and 3.8.15, and keep the chapter at or under 7,000.
4. M-12 wording: the review recommends "can differ between runs" and no further
   investigation. If the author wants the cause, the next step is reading the Next.js
   build's prerender error aggregation (not done here); the book needs nothing from it.

## Appendix: glossary rows against sections (check 3)

| Term | Row owner | Section text agrees | Note |
| --- | --- | --- | --- |
| tenant | 3.8.10 | yes | used from 3.8.5 (M-8) |
| multi-tenancy | 3.8.10 | yes | |
| tenant resolution | 3.8.10 | yes | "always `set`" holds for the printed proxy only (M-9) |
| authentication | 3.8.8 | yes | chapter list differs (L-6) |
| authorisation | 3.8.8 | yes | |
| session | 3.8.8 | yes | used at 3.8.4:33 (M-8) |
| session stub | 3.8.8 | yes | |
| optimistic check | 3.8.8 | yes | |
| secure check | 3.8.8 | yes | |
| fails open | 3.8.12 | defined after first use | M-7 |
| directive transform | 3.8.7 | yes | |
| data access layer | 3.6.7 | re-defined in bold at 3.8.9:56 | L-6 |
| Proxy (Next.js) | 3.8.2 | "any config.runtime" | M-6 |
| prefetch | none | bolded at 3.8.6:71 | M-8 |

## Status after fixes (2026-12-12, fix agent)

All 32 findings fixed except where noted; no finding was skipped. The four author
decisions took the recommended defaults (see course/decisions.md).

| Finding | Status | Where |
| --- | --- | --- |
| H-1 | fixed | 3.8.8, 3.8.15 interview 9 |
| M-1 | fixed | 3.8.3 excerpt of `hit()` and the URL list; ceiling 530 |
| M-2 | fixed | 3.8.2 convention sentence; 3.8.11 start-server sentence |
| M-3 | fixed | 3.8.2, 3.8.3 |
| M-4 | fixed | 3.8.3 (internal function, not public API; re-run, all cells reproduced) |
| M-5 | fixed | 3.8.15 intro, 3.8.10, 3.8.6 |
| M-6 | fixed | 3.8.2, 3.8.15, glossary `Proxy (Next.js)` |
| M-7 | fixed | defined in 3.8.9; 3.8.12 points back; glossary row |
| M-8 | fixed | 3.8.5, 3.8.4; `prefetch (Next.js)` glossary row added |
| M-9 | fixed | 3.8.10 test and `Host` pointers, "reasoning, not run"; glossary `tenant resolution` |
| M-10 | fixed | 3.8.10, 3.8.4 |
| M-11 | fixed | exercise 5 `SECURE=1` (starter `actions.ts`, solution `actions.ts`, run-all.sh, saved output re-run twice, 3.8.13 and 3.8.15); exercise 4 starter drops `PUT` |
| M-12 | fixed (documented) | 3.8.11, 3.6.10 |
| M-13 | fixed | 3.6 now 6,998 |
| M-14 | fixed | 3.6.10, 3.6.11 pointers |
| M-15 | fixed | 3.2.13 code comment |
| M-16 | fixed | 3.1.10 |
| L-1 | fixed | prose re-wrapped, none over 90 |
| L-2 | fixed | relabelled `// excerpt:` / `# excerpt:` |
| L-3 | fixed | 3.8.6 |
| L-4 | fixed | 3.8.12 |
| L-5 | fixed | `CHROME_PATH` fallback in three scripts; GUIDE.md sentence (3.8.6 and 3.8.11 not repeated) |
| L-6 | fixed | glossary rows; `data access layer` no longer bolded in 3.8.9 |
| L-7 | fixed | caveats merged into one paragraph |
| L-8 | fixed | 3.8.9 |
| L-9 | fixed | 3.8.8 |
| L-10 | fixed | 3.8.15 |
| L-11 | fixed | blank line removed from the 3.8.10 block (saved file unchanged) |
| L-12 | fixed | 3.8.4, 3.8.6 |
| L-13 | fixed | 3.8.11 |
| L-14 | accepted, no change | same coverage limit as Chapter 3.7 |
| L-15 | fixed | 3.8.11 |

Final: chapter 3.8 6,998 prose words; acme-orders 281 tests; typecheck, check-book,
check-refs, typecheck:examples and site tests pass.
