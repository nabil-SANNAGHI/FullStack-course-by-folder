# Review — Chapter 3.9 Metadata, SEO, Internationalization, Images & Fonts

Reviewed 2026-12-12 at HEAD 8b67bd3 (Next.js 16.4.6, Node 26.14.0, curl 8.5.0,
ImageMagick 6.9.12-98, Chrome for Testing not needed: no browser run in this chapter).
Reviewer edited no book, code or course file and made no commit; this file is the only
new file and is untracked. Every probe was re-run in a scratch copy of the repository
outside the working tree (non-`node_modules` files copied, `node_modules` hard-linked),
so the working tree is untouched (`git status` clean at the end). All servers were
started by the probes in their own process groups; the two servers I started by hand
(ports 3501 and 3502) were killed by process-group id. No `pkill`, no bare `wait`.
At the end no listener answers on any port used and no `next` process is running.

Verdict: ready after fixes. The evidence base is sound: all 14 probe scripts reproduce
byte for byte (only timings differ), the book's printed outputs are lines of saved
files, the exercise starters fail and the solutions pass, `npm test` is 293 and the
route table equals the book's. What is open: one wrong status claim (H-1); a missing
`$`-line convention and trimmed clinic blocks that fail as typed (M-1, M-2); a stale
`ask.sh` listing (M-3); the `twitter:*` tags the chapter never shows (M-4); an
unexplained difference between the fixture's and the lab's card URL (M-5); three
overstated or untested claims (M-6, M-7, M-8, with L-7 and L-9); lab test outputs with no
saved file (M-9); terms used before they are defined (M-11); and a sentence in 3.1.6 and
two pointers in 3.6 that this chapter made stale (M-12).

Counts: High 1, Medium 12, Low 17 (30 findings), 3 items for author decision.

Nothing blocks drafting Chapter 3.10. Before 3.9 is marked complete: H-1, M-2, M-4,
M-5, M-9 (a claim that contradicts the book's own evidence, commands that fail when typed,
and an unsaved output).

## Checks run and results

1. Probes re-run in the scratch copy (`bash examples/3.9/<path>`, ports 3381 to 3395
   checked free first), each output diffed against the saved file under `examples/3.9/`:
   - Byte-identical: `meta-app/probe-metadata.sh` (all cases), `probe-streaming.sh`,
     `probe-og.sh`, `probe-seo.sh`, `image-app/probe-image.sh`, `probe-allow.sh`,
     `i18n-app/probe-i18n.sh`, `lab/probe-lab-a.sh` (route table, tags, card hash
     `23a793d4e2bc0844`, `identical` x3), `lab/probe-lab-b.sh`, `clinic/probe-clinic.sh`,
     `exercises/run-all.sh`, `node examples/3.9/jsonld-demo.mts`, `node intl-demo.mts`.
   - `probe-allow.sh` after the `ASK_PORT` edit: output unchanged (the probe sources
     `ask.sh`, whose default is still 3386). The 3.9.7 listing of `ask.sh` is stale (M-3).
   - Identical except timings: `font-app/probe-font.sh` (Google run reached
     fonts.googleapis.com and fonts.gstatic.com; `build seconds` 11.9 and 10.3 against
     the printed 5.8 and 5.3, `next.config.ts took 69ms` against 54ms; the text does not
     say these vary, L-2), `i18n-app/probe-nextintl.sh` (`in 4s` against the saved `in 2s`;
     the 3.9.9 version box says `1s`, L-2), `node --test src/i18n/messages.test.mts` (test
     milliseconds only).
   - `acme-orders`: `npm test` 293 pass / 0 fail (first run: 35 failures, a scratch-copy
     artefact: my copy held a second nested `node_modules` and so two copies of React; after
     removing it 293/293, twice); `npm test | grep "^✔ (seo|i18n)"` lists the 12 new tests;
     `npm run typecheck` ok; `npm run build:web-next` ok and its route table equals the
     blocks in 3.9.10 and 3.9.11 line for line; `npm run typecheck:examples` ok (both
     tsconfigs); `node scripts/check-book.mjs` 445 files, no problems;
     `node scripts/check-refs.mjs` 2,746 references, 0 broken, 130 forward; site `npm test`
     14 pass.
   - Exercises, per file (starter pass / solution pass of the tests): ex-jsonld 2/4 and
     4/4, ex-locale 3/6 and 6/6, ex-robots 0/3 and 3/3, ex-sizes 1/5 and 5/5, ex-twitter
     2/4 and 4/4: 8 of 22 pass for the starters, 22 of 22 for the solutions, as 3.9.13
     prints. `ex-allow/probe-allow.sh`: starter `mismatches: 2`, exit 1; solution
     `mismatches: 0`, exit 0. Every starter fails at least one test.
   - Earlier-chapter probes that 3.9.10 and 3.9.11 could change (all re-run at HEAD):
     `3.6/lab-publish/probe-publish.sh` identical; `3.6/lab-cart/probe-refresh.sh`
     identical; `3.7/lab-orders/probe-orders.sh`, `3.7/lab-products/probe-lab.sh`,
     `3.6/lab-cart/probe-lab.sh`, `3.8/lab/probe-lab.sh` differ only in the route table
     (the three new lines and wider `Revalidate Expire` columns) and, for 3.7, timestamps;
     `3.8/lab/probe-extension.sh` identical; `3.7/bff/probe-bff.sh` identical;
     `3.7/draft/probe-draft.sh` identical except the cookie value and pids;
     `3.6/lab-publish/probe-blank.sh` differs in byte counts (see M-12). The first run of
     bff and draft failed only because my scratch copy lacked `handlers-app/node_modules`.
2. Printed `$` lines: see M-1, M-2, M-3 and M-10. A script over all 15 sections checked
   that every `text` block line occurs in a saved file; the only lines that do not are the
   case-selector lines of the probe commands (`$ bash ... probe-og.sh base`, which pass the
   argument the saved file does not echo), the lab `npm test` blocks (3.9.10:141-154,
   3.9.11:261-272, M-9), the `convert` and `sha256sum` lines (3.9.11:17-23) and the cheat
   sheet (a table). The reverse check (saved commands missing from the book) found
   `$ IMG=...`, `$ grep ... server.log` and `$ export ASK_PORT` in the clinic and two lines
   of the `fixed` og case (M-2). Every printed `// file:` block equals its file except
   `ask.sh` (M-3) and the 3.9.10 `page.tsx`, which is the intermediate state 3.9.11
   replaces (the text says so at 3.9.10:216). Every `// excerpt:` line occurs in its file
   except two pseudo-code comment lines (L-15) and indentation in the Answer Key.
3. Behavioural claims against the shipped docs
   (`acme-orders/web-next/node_modules/next/dist/docs/01-app/`), all found:
   `generate-metadata.md:1346-1348` (shallow merge, `openGraph` overwritten: agrees with
   3.9.2, no disagreement), `:285-289` (`title.template`), `:1244-1248` (streaming
   metadata, HTML-limited bots, Googlebot runs JavaScript), `:1442-1444` (15.2.0, 13.2.0);
   `image.md:1116` (width and height for dynamic or remote `src`), `:532` (omitting
   `search`), `:976` (`Content-Disposition`), `:1399` (16.0.0 rows); `font.md:148` (a link
   preload tag in the head: the quoted disagreement with the `Link` header run, reported
   neutrally at 3.9.8:103-104); `image-response.md:49-52` (Satori, Resvg, 500KB, `ttf`,
   `otf`, `woff`); `json-ld.md:11,34` (`<`); `internationalization.md:21-37`
   (`Accept-Language` in Proxy, `negotiator`); `opengraph-image.md:93` ("cached by default"
   against the `ƒ` run: L-8). All 13 "Further reading" paths exist (3.9.15:32-37).
4. Length. Prose words (script, headings included) against plan target and +10% ceiling:
   3.9.1 301/300 (330), .2 478/480 (528), .3 444/440 (484), .4 424/420 (462), .5 465/470
   (517), .6 523/520 (572), .7 439/440 (484), .8 435/430 (473), .9 484/480 (528), .10
   503/480 (528), .11 503/480 (528), .12 284/300 (330), .13 178/200 (220), .14 417/500
   (550), .15 747/720 (792). Total 6,625 of the 7,000 cap and the 6,660 plan: 375 words
   free. Every section is inside its ceiling. Code lines over 90: none (check-book).
   Prose lines over 90 characters: 8 here and 1 in 3.8.11 (L-1). Bullets and tables:
   3.9.1 25% (6 of 24 lines, at the limit), 3.9.14 21%, 3.9.15 36% (numbered answers and the
   caveat list; same shape as 3.8.15 at 38%, accepted before), all others under 10%.
5. Anatomy: why, objectives, prerequisites (3.9.1), eight core sections (3.9.2-3.9.9), two
   labs (3.9.10-3.9.11, deviation recorded in the plan), clinic (3.9.12), six exercises
   (3.9.13), 12 interview and 9 quiz questions with no answers (3.9.14), summary, cheat
   sheet, further reading and the Answer Key for 6 exercises, 12 interview and 9 quiz items
   (3.9.15). Complete and in order. Quiz answers 1-9 and interview answers 1-12 were
   checked against the runs; none is wrong except the wording in interview 9 (M-8) and 7
   (M-7). Teaching steps: all eight core sections have motivation, intuition, definition,
   run and what-if; skipped without a sentence: common mistakes in 3.9.6 and 3.9.7 and
   testing in 3.9.8 (L-6).
6. Forward references and "Chapter 8.x": Chapter 8.3 (XSS) in 3.9.5, Chapter 8.5 (SSRF) in
   3.9.7, 3.9.10 and 3.9.15, Chapter 9.3 (CDN) in 3.9.4 and 3.9.6, Chapter 3.10 and 3.11:
   all match `course/outline.md` (8.3 "XSS, CSP & Browser Security", 8.5 "SSRF,
   Deserialization & Server-Side Attacks", 9.3 "Load Balancing, Reverse Proxies & CDNs").
   Part 01 and 02 references use "Section". `check-book` prints "planned but not written yet"
   for 3.10 (twice) and 8.5: expected. No offender.
7. Terms and glossary: M-11, L-2; the 33 rows are listed in the appendix.
8. Licence and provenance: the three JPEGs are generated gradients. Re-running the three
   `convert` lines of `make-images.sh` with ImageMagick 6.9.12-98 gives files byte-identical
   to the committed ones (the `image-app` and `web-next` copies equal each other).
   `Inter-latin.woff2` (48,368 bytes) re-downloaded from the URL in `versions.md` has the
   recorded SHA-256 `7607354f...caa90`; the `OFL.txt` in both places is byte-identical to
   `https://raw.githubusercontent.com/rsms/inter/master/LICENSE.txt` today. The
   `versions.md` rows (ImageMagick, Inter, `next-intl`) match the book. Committed binary
   total 408 KB (L-16).

## Findings

Severity: High = a claim a reader would act on is contradicted by the book's own evidence
or the shipped docs, or a printed command fails; Medium = unsupported, overstated,
misleading, or a rule broken, fix before close; Low = polish.

### High

**H-1. 3.9.4:104 and 3.9.10:229 say the unknown-SKU page "itself is a 404"; the chapter's
own runs and Section 3.3.6 say it answers `200` with `noindex`.** 3.9.4:103-104: "An
unknown SKU also answers `200` with an image of the SKU text, because the code falls back
to `sku`, while the page itself is a 404." 3.9.10:229 repeats it as the code comment, and
the same comment is line 8 of the shipped `acme-orders/web-next/app/(shop)/catalog/[sku]/
opengraph-image.tsx`. But 3.9.2:109-120 prints `curl -w '%{http_code}' /catalog/nope`
= `200` for the same situation, 3.3.6:31-47 explains why (the status is on the wire before
`notFound()` renders) and says to "accept the 200 with a noindex marker", and plan fact 15
says the same. I started the lab build in the scratch copy: `/catalog/nope` answers `200`
and the HTML carries `<meta name="robots" content="noindex"/>`; the fixture also answers
`200`. A reader who copies "the page itself is a 404" learns the opposite of 3.3.6, and the
sitemap advice in 3.9.5:172-174 depends on it. Fix, 3.9.4:104: "while the page itself
answers `200` with `noindex` (Section 3.3.6)"; 3.9.10:229 comment and the code file:
"the page itself answers 200 with noindex (Section 3.3.6)". About 8 words, no new run
(the `200` evidence is in `metadata-probe-output.txt` `== unknown ==`; add `-w
'%{http_code}'` to a lab probe line only if the author wants it printed there).

### Medium

**M-1. The chapter never says which `$` lines a reader types.** 3.8.2:36 states "In every
block of this chapter only the first `$ bash ...` line is typed, from the repository root;
the lines after it are the commands the probe runs inside the fixture folder". 3.9 has no
such sentence (the only nearby text is 3.9.2:15-17, "layout and page variants are copied
in by explicit `cp` lines"). In every probe block the first line is `$ bash
examples/3.9/<app>/probe-x.sh case`; the lines after it (`$ cp variants/... app/...`,
`$ curl ... localhost:3381...`, `$ npm run build`) run inside the fixture on the probe's
own port, and the `> | grep` continuation lines are printed by the probe, not typed. Style
guide section 9 wants commands that run from the repository root; 3.9.9:94, 105 and 129
(`node --test src/i18n/messages.test.mts`, `node intl-demo.mts`) run in `i18n-app`, and the
sentence at 3.9.9:94 is the only place that says so. 3.9.10 and 3.9.11 do explain how to
start the server (3.9.10:317-318, 3.9.11:312-313); the fixture sections do not. Fix: one
sentence after 3.9.2:17: "In every probe block of this chapter only the first `$ bash ...`
line is typed, from the repository root; the lines after it are what the probe runs inside
the fixture folder, each against the port the probe starts." About 40 words (3.9.2 is at
478 of 528).

**M-2. The clinic blocks in 3.9.12 drop commands the printed results depend on, so they
fail or mislead when typed.** The saved `clinic-probe-output.txt` holds them; the book
prints a trimmed copy and says only "The output is in `examples/3.9/clinic-probe-output.txt`".
Case 2 (3.9.12:28-37) prints `$ curl ... "$IMG"` twice but not the `$ IMG=localhost:3393/
catalog/tea-01/opengraph-image?5932eaa7f7771a2c` lines (saved lines 19 and 27) or the
`$ grep -i -e 'failed to pipe' ... server.log` line (22): typed as printed, `$IMG` is empty.
Case 4 (3.9.12:58-66) drops `$ echo tea-03 >> data/published.txt` (saved line 35): without it
the `0` is trivially true and the sentence "After `tea-03` was published" is unsupported.
Case 5 (3.9.12:71-80) drops `$ export ASK_PORT=3394` and `$ source ask.sh` (saved lines
54-56): typed as printed, `ask` is undefined and, once sourced, asks port 3386 not the
clinic's 3394. Case 1 (3.9.12:13-21) drops the three `cp` lines of each half. Fix: print
the missing lines (about 12 code lines, no prose words), or say "a trimmed copy; the
saved file holds every line". Prefer printing them.

**M-3. The `ask.sh` listing at 3.9.7:20-27 is stale.** The file was edited in 3.9.12 (commit
5a16c8d) to read `localhost:${ASK_PORT:-3386}`; the book still prints `localhost:3386`
at 3.9.7:25. This is the point the brief raised: `probe-allow.sh` output is unchanged
(verified), but the `// file:` block no longer equals its file. Fix: reprint the file, or
change the title to `// excerpt:` and add "(the clinic of Section 3.9.12 sets `ASK_PORT`)".
Reprinting costs no prose words.

**M-4. Next.js writes `twitter:*` tags beside `og:*` for a page with an
`opengraph-image`; the chapter never shows them, and the clinic's `head -1` hides the
second match.** In the scratch fixture (`page-og.tsx`, `og-image.tsx`, `layout-plain.tsx`)
`curl /catalog/tea-01 | grep -o 'content="[^"]*opengraph-image[^"]*"'` prints two lines
(the `og:image` and the `twitter:image` content, same URL) and the page carries
`twitter:card summary_large_image`, `twitter:title`, `twitter:description`,
`twitter:image`, `twitter:image:alt`, `:type`, `:width`, `:height`. In `web-next` the lab
page carries `twitter:card` too. 3.9.12:13-21 pipes through `head -1`, so the clinic shows
one line and says "the first `og:image`" (3.9.12:8) while the pattern is not specific to
`og:image`; 3.9.4:14-100 filters with `grep -o '<meta property="og:...'`, which cannot show
`<meta name="twitter:...">`; the version boxes say "no `twitter` card was involved"
(3.9.4:137) and the Part plan lists `twitter` in the metadata API row. Exercise 1
(3.9.13:6-9) asks the reader to add `twitter` fields for a card Next.js already emits
once the file exists. Fix: one sentence in 3.9.4 after the `nobase` block: "With the file
present Next.js also wrote `twitter:card`, `twitter:image` and related tags (seen in the
HTML, not shown above; what X does with them is untested)." In 3.9.12 replace the pattern by
`grep -o '"og:image" content="[^"]*"'` and drop `head -1` (re-run the case; saved file
changes), or print both matches and say so. In 3.9.13 exercise 1, say "override the
generated card fields" (or leave and note the default). About 30 words.

**M-5. The lab's card URL differs from the fixture's and nothing says so.** 3.9.4:80-100
shows `.../opengraph-image?a9ad534fe19e579c` and says "An unknown SKU also answers 200",
and the bare path `.../opengraph-image` answers `200` (3.9.4:93-95). 3.9.10:300, 341, 385
and 3.9.11:295 show the lab route as `ƒ /catalog/[sku]/opengraph-image-14t1q6` and an
`og:image` of `.../opengraph-image-14t1q6?23a793d4e2bc0844`. I started the lab build: the
hashed path answers `200 image/png` and the bare `/catalog/tea-01/opengraph-image` answers
`404` (the fixture answers `200`). Decision 9 recorded that the plan's suffix and `404`
(facts 4 and 5) did not reproduce on the fixture, and that later sections "must not
repeat the plan's suffix"; the lab does show it, correctly, because it is what 16.4.6 prints
for this route. The difference is a fact about this app (the card lives in the `(shop)`
route group and the fixture's does not; the cause was not investigated, so say so), not a
contradiction, but a reader who types the 3.9.4 bare path against the lab gets `404`.
The glossary row `file-based metadata` also gives only the query form. Fix: one sentence
at 3.9.10 after the `echo $IMG` block (line 384): "In this app the route carries a
`-14t1q6` suffix and the bare path answers `404`; the fixture of Section 3.9.4 had neither
(cause not investigated)." About 30 words; add "or a path suffix" to the glossary row.

**M-6. 3.9.1:16-18 promises a measurement that the chapter does not make, and the claim it
rests on is doubtful.** "The lab's product hero could make a phone download a file 3,840
pixels wide ... Sections 3.9.6 and 3.9.9 measure both." No section measures what a phone
downloads: 3.9.6:3 opens with "A phone 390 pixels wide ... Which file does it download?"
and never answers it; its version box says "no browser ran, so which candidate a browser
picks is untested" (3.9.6:209-210). What the run shows is that `src` is the 3840 candidate
and `srcset` has eight; a browser that reads `srcset` and `sizes` would normally pick a
smaller one for a 390-pixel viewport (reasoned, not run), so "download a file 3,840 pixels
wide" overstates the risk. 3.9.9 shows Japanese strings, not a measurement. Fix, 3.9.1:16-18:
"... could make a phone choose a file far wider than its screen (Section 3.9.6 shows the
candidates; no browser ran, so the choice is reasoned), and a customer in Japan reads
English only (Section 3.9.9 shows the lookup)." Fix, 3.9.6:3-4: end the opening with
"(Section 3.9.6 shows the candidates, not the choice)". About 15 words net.

**M-7. 3.9.7:6-8 says that without a list the optimizer "is an open proxy"; the section's
own default run shows the opposite for remote hosts.** 3.9.7:6-8: "The optimizer fetches a URL
on your server and sends back the bytes, so without a list it is an open proxy." The
default config has no `remotePatterns` and 3.9.7:98-126 shows `example.com` refused with
`400` before any fetch; only local paths are allowed without `localPatterns` (3.9.7:64).
The same shape is in interview answer 7 (3.9.15:131, "Without lists the optimizer is an
open proxy") and the glossary `SSRF` row ("so Next.js refuses URLs outside `localPatterns`
and `remotePatterns`": with no `localPatterns` every local path is allowed). Fix, 3.9.7:6-8:
"An optimizer that fetched any URL a visitor named would be an open proxy. Next.js
refuses by default (the runs below show remote hosts refused and local paths allowed), and
the allow-lists widen that deliberately." Same wording in interview 7 and the glossary row.
About 20 words.

**M-8. Three font claims go beyond what ran.** (a) 3.9.8:101 "Every face has
`font-display:swap`": the same block prints 8 `@font-face` and 7 `font-display:swap` (3.9.8:
58-61); the `Inter Fallback` face has none (3.9.8:71-79). The glossary `font-display` row
repeats "on every generated face". (b) 3.9.8:8-9 "the visitor's browser never contacts
the font host", interview answer 9 (3.9.15:138) and the glossary `next/font` row: the run
shows only that the CSS names no `gstatic` host (`grep -c gstatic` = 0); no browser ran and
the version box says "Chrome never ran" (3.9.8:254-255). (c) 3.9.8:99-101 "a browser
fetches the others only when text needs them" is untested for the same reason. Fix: (a)
"Every face with a file has `font-display:swap` (7 of 8; the fallback face has none)"; (b)
"the CSS names no font host, so a browser has nothing to fetch from one (no browser ran)";
(c) "(browser behaviour, reasoned)". Apply the same to interview 9 and the two glossary rows.
About 25 words.

**M-9. The lab `npm test` blocks have no saved output and 288 cannot be reproduced at
HEAD.** 3.9.10:141-154 prints `ℹ tests 288` and seven timed `✔ seo:` lines; 3.9.11:261-272
prints `tests 293` and five `✔ i18n:` lines; 3.9.11:17-23 prints `sha256sum` output. None of the
15 saved `*-output.txt` files in `examples/3.9/` contains them (the check script lists them
as the only unmatched lines), unlike 3.7 (`lab-orders-gates-output.txt`) and 3.8
(`lab/gates.sh`, `lab-gates-output.txt`). The 288 was true after Step 1 of 3.9.10 and is 293
now, so a reader who runs it at the end of the chapter does not get the printed number.
CLAUDE.md: "Every example that produces output is saved". I did reproduce the values: 293 pass
twice, the 12 `✔` titles, `typecheck ok`, and the SHA-256 equals `versions.md`. Fix: add
`examples/3.9/lab/gates.sh` (typecheck, `npm test` count, the `seo:` and `i18n:` lines, the
`sha256sum` line) with its saved output, and reword 3.9.10:75 to "Seven tests join the
suite (281 before; 288 at this step, 293 after Section 3.9.11)".

**M-10. The files that carry the lesson in 3.9.2 to 3.9.5 are named but not printed.**
The reader sees `generateMetadata` reading `headers()` described (3.9.3:46) but not the
page that fails (`variants/about-headers.tsx`), nor `about-static.tsx` or `about-cache.tsx`
(whose `"use cache"` placement is the whole fix); `og-image-broken.tsx` (3.9.4:109-125, the
"two children" mistake; only the comment `// default export: ...<div ...>..</div>` is
printed at 3.9.4:32); `page-absolute.tsx` (3.9.2:88-104: the page's `openGraph: { title }`
is why `og:site_name` disappears and why `og:description` stays, which the output shows
without explanation: it falls back to the page's top-level `description`); `sitemap-dynamic.ts`
and `sitemap-static.ts` (3.9.5:83-122: the `connection()` line is described, not shown);
`summarize-img.mts` (every 3.9.6 and 3.9.7 `srcSet widths` line comes from it). Style guide
section 8: complete code. Fix: print the three that carry a lesson as short `// excerpt:`
blocks (about-headers `generateMetadata`, og-image-broken's two `<span>`s, sitemap-dynamic's
first lines) and the two-line `page-absolute` metadata; name the rest in one sentence.
Code lines do not count toward the prose cap.

**M-11. Terms used before they are defined or cross-referenced.**
- "SEO" is in the chapter title (3.9.1:1) and four file names but is never defined or
  expanded anywhere in the chapter or the glossary. Fix: 3.9.1:20 "...tags built from
  data (search engine optimization, SEO: helping a search engine understand a page)".
- Open Graph: 3.9.2:69 and 3.9.2:88-104 use `openGraph`, `og:site_name` and `og:title`
  before 3.9.4 defines Open Graph. Fix: "(`openGraph` writes the `og:` tags of Section
  3.9.4)" at 3.9.2:67.
- `deviceSizes` and `imageSizes`: first used at 3.9.6:57-58 ("the eight `deviceSizes`",
  "the seven `imageSizes`") as if known; they are `images` config keys with defaults that
  nothing in the chapter states, and 3.9.7 answers `w=700` with "neither a device size nor
  an image size" (3.9.7:61). Fix: 3.9.6:57 "the eight `deviceSizes` (the default `images`
  config list of widths)" and "the seven `imageSizes` (a default list of small widths)".
- Layout shift: 3.9.1:31 (objective 5) and 3.9.6:60 name it with "measuring layout shift is
  Chapter 3.10" but never say what it is (decision 11 chose a one-clause forward
  reference). Fix: "layout shift (content jumping as late files arrive; measured in
  Chapter 3.10)" at 3.9.1:31.
- Lazy loading: `loading=lazy` fills the 3.9.6 and 3.9.7 outputs and 3.9.6:12 says
  `preload` "turns lazy loading off", without saying what lazy loading is. Fix: "lazy
  loading (the browser fetches the file only when it nears the screen)" at 3.9.6:12.
- `unicode-range` (3.9.8:98 and the CSS dump) is explained only through "glyph ranges";
  "above the fold" (3.9.6:62) is not defined. Low value; add if words allow.
About 45 words in total across 3.9.1, 3.9.2, 3.9.6.

**M-12. Chapter 3.9 made one earlier sentence wrong and three earlier pointers stale.**
- 3.1.6:73: "`export const metadata` is a static metadata object; Chapter 3.9 replaces it with
  the generated form." The lab's root layout still exports a static `metadata` object
  (3.9.10:163-169) and only the product page gets `generateMetadata`. Fix: "Chapter 3.9
  extends it (title template, `metadataBase`) and adds generated metadata to the product
  page." +8 words (3.1 is at 6,950 of 7,000).
- 3.6.10:250 and 3.6.11:347 name Section 3.8.11 as the source of the current route table
  ("route tables (current: Section 3.8.11)"); 3.8.11:278 already points on to 3.9.10, but
  "current" is now wrong by three lines. Fix: change "3.8.11" to "3.9.10" in both places
  (0 words net; 3.6 is at 6,998 of 7,000, so do not add a word).
- 3.6.11:347 "byte counts of `probe-blank.sh` (larger since Chapter 3.7)": re-run now, the
  counts are larger again (16,099 / 17,400 / `visible chars 257` against the saved 15,255 /
  16,191 / 178; the page gained the image, the font class, the script and the localised
  price). Fix: "(larger since Chapters 3.7 and 3.9)" (+2 words: trim two elsewhere in 3.6.11).
- Which other earlier chapters need a pointer: none. 3.2.7:142 (`<p>450 cents</p>`, the
  product HTML), 3.2.8, 3.3.8, 3.4.5 (the `[sku]` and layout listings) and the route tables of
  3.6.10, 3.6.11, 3.7.10, 3.7.11 are the state of their own day, which the decision of
  2026-11-19 accepts ("Lab outputs pasted in earlier chapters show the state of acme-orders
  at that chapter"); the 3.8.11 pointer plus the two edits above keep the route-table chain
  honest. 3.1.x and 3.2.x say nothing else about `next/image`, fonts, sitemaps or
  i18n (grep: only 3.1.4:22-23 and 3.1.10:12 mention `generateMetadata`; both stay true).

### Low

**L-1. Nine prose lines exceed 90 characters** (style: prose is wrapped like code):
3.9.3:39 (142), 3.9.9:94 (147), 3.9.9:175 (93), 3.9.12:6 (100), :39 (117), :55 (133), :82
(96), 3.9.15:25 (93), and 3.8.11:278 (113, from the pointer added in 3.9.10). Several sit
beside short ragged lines from a past edit (3.9.3:70-71 "The message is wrapped here. A
static `metadata`", 3.9.5:137-138 "**Structured data** is a", 3.9.12:38-41). Fix: re-wrap
at 88-90; no word change.

**L-2. Small output and version-box mismatches in 3.9.8 and 3.9.9.** (a) 3.9.9:190 prints
`added 28 packages, and removed 1 package` and `remove zod 4.6.7` is filtered out by
`grep -v '^add '` without the `remove` line; nothing explains the removal (it is the
fixture's hard-linked tree holding a package its manifest does not list, decision 14).
One clause: "(the removal is an artefact of the scratch tree)". (b) 3.9.9:207 the version box
says "the `1s` ... vary" but the printed line says `in 2s` (my run: `4s`). Fix: "`2s`".
(c) 3.9.9:133 prints `[ 'ja-JP' ]` after the `Intl` table with no explanation; the
glossary `locale` row says it is `supportedLocalesOf(["ja-JP", "xx-YY"])` keeping one tag.
(d) 3.9.8:46, :191 and :120 print `build seconds: 5.8`, `5.3` and `took 54ms`; mine were 11.9 and
69ms. Say once "timings vary" (3.9.8:253 box: "hashed names and class names vary by
machine" already; add "and the seconds").

**L-3. 3.9.10:422 "The probe leaves `card.png` in `acme-orders`; delete it" is not what the
probe does.** `probe-lab-a.sh:11-12` writes the card to `mktemp` and deletes it on exit; only
a reader who types the printed `curl -s -o card.png` line (3.9.10:390) leaves the file
(`git status` was clean after my run). Fix: "Typing the `curl -o card.png` line leaves
`card.png` in `acme-orders`; delete it."

**L-4. 3.9.11:17-29 prints `convert` lines as `$` commands after saying "so you need not run
it" (3.9.11:13-14), and "These four files are the only binaries the lab adds" (3.9.11:29)
follows a list that names five (three JPEGs, the woff2, `OFL.txt`).** The three commands
reproduce the committed JPEGs byte for byte (checked), so the lines are honest, but a reader
without ImageMagick reads an error. Fix: "These lines recreate the JPEGs; they are committed, so
skip them without ImageMagick. The four binaries are the three JPEGs and the font; `OFL.txt` is
text."

**L-5. 3.9.6:29-34 and :71 use `alt` values that name the slot (`a-fill`, `hero`), and the
chapter never says what `alt` is for.** The lab does it right (`alt={name}`, 3.9.11:52). The
Part plan lists 2.11 (alt text) as a cross-reference of 3.9; Section 2.11.3 covers `alt` as
a native label. Fix: one sentence after the 3.9.6 `page-variants.tsx` block: "`alt` is
required: describe the image for someone who cannot see it (Section 2.11.3); the demo values
name the variant only so the probe can tell them apart." About 30 words (3.9.6 is at 523 of
572).

**L-6. Teaching steps skipped without a sentence.** 3.9.6 has no common-mistakes line
(missing `sizes` is the nearest; say so), 3.9.7 none (omitting `search` is the nearest, it
is already there as "I did not run that"), 3.9.8 has no testing sentence ("assert the CSS
with `grep` as the probe does"). One sentence each, as 3.8.4 and 3.8.6 did in the 3.8 fix.

**L-7. Summary and caveat wording.** (a) 3.9.15:5 "Every claim is a run on 16.4.6, a shipped
doc named below, or marked as reasoning": untrue in places (3.9.3's "streaming lowers time
to first byte for people", 3.9.12:55 "crawlers would never learn of the product", 3.9.2:62
"never to the segment that defines it", which is the docs' rule and was not run). Fix: "Each
claim is a run on 16.4.6, a shipped doc, or reasoning marked as such; the exceptions are
listed below." and mark those three. (b) The caveat list at 3.9.15:24-30 omits items the
version boxes list: `maximumRedirects` and redirects (3.9.7 box), "which srcset candidate a
browser picks" (3.9.6 box, glossary), `Accept-Language` negotiation in Proxy (3.9.9:91),
and the `twitter:*` tags that were emitted but not examined (M-4). Add them (about 20 words).
(c) Cheat sheet row "Card image ... every multi-child div: display flex" (3.9.15:15): the
runtime error lists `flex`, `contents` or `none`. Fix: "every multi-child div: explicit
display".

**L-8. Docs-versus-run points not reported.** (a) `opengraph-image.md:93` says
`opengraph-image.js` routes "are cached by default unless" they use a request-time API;
the lab route is `ƒ` with `cache-control: public, max-age=0, must-revalidate` (3.9.4:90 and :102,
3.9.10:388). Report neutrally in one sentence at 3.9.4:101 ("the shipped docs say these
routes are cached by default; this route reads `params` of a dynamic segment and is `ƒ`").
(b) 3.9.4:103 and 3.9.10:404 say the unknown-SKU image is "of the SKU text"; the probes check
status, type and size only, so the content is inferred from the code. Fix: "(from the code;
the run checks status and type)". (c) The three disagreements the brief listed: 3.9.2
`openGraph` replace agrees with the docs (`generate-metadata.md:1346-1348`), no disagreement;
3.9.6 string `src` without `width`, `height` or `fill` is reported neutrally at 3.9.6:121-124
and in the glossary; 3.9.8 `Link` header versus link tag is reported neutrally at 3.9.8:103-104
and 3.9.15:29-30; plan facts 4 and 5 (suffix, bare-path `404`) differed on the fixture and
are reported in decision 9 but not in the book (M-5).

**L-9. Smaller overstatements.** 3.9.3:176 "streaming lowers time to first byte for
people" (not measured; mark "reasoned"); 3.9.12:55 "so crawlers would never learn of the
product" (a crawler also follows links; "so the file lacks it"); 3.9.8:240-241 "Chapter
3.11's Docker build needs no internet" (the font step needs none; `npm install` still does:
"needs no internet for the font"); 3.9.10:432 "resolved every address against one
`metadataBase`" (the canonical and `og:image`: say so).

**L-10. 3.9.15:45 and :49 use `$T` without defining it** (3.9.13:39 exports it in another
section); 3.8.15 has the same shape and was accepted. Fix: add `$ export T=examples/3.9/
exercises` as the first line of the 3.9.15 block (one code line). 3.9.13:3 "Edit each
starter ... until its test passes" also covers exercise 6, which is a probe, not a test:
"until its test or probe passes".

**L-11. 3.9.8:85, :92, :224 and :231 read the font `Link` header with `curl -sI` (a `HEAD`
request).** The `GET` the browser sends was not checked for the header. Fix: use `curl -s
-D - -o /dev/null` or say "on a `HEAD` request".

**L-12. Further reading (3.9.15:32-37) lists only the shipped docs paths.** Style guide
section 11 allows "official documentation, specifications, RFCs and primary sources". Add
names, without fetching them: RFC 9309 (the robots exclusion protocol), the sitemaps.org
protocol, the Open Graph protocol (ogp.me), schema.org, the HTML Standard `srcset` and
`sizes` section, and the SIL OFL 1.1 FAQ, each flagged "not fetched". About 25 words.

**L-13. GUIDE.md has no Chapter 3.9 paragraph** (it has 3.5, 3.7 and 3.8, lines 115-122).
A reader needs: `npm install` in four fixtures (`meta-app`, `image-app`, `font-app`,
`i18n-app`; the exercise tests and `ex-allow` also use `image-app`); `probe-font.sh google`
needs network (the `local` case and the dead-proxy case do not); ImageMagick only for
`make-images.sh`. Fix: add three sentences to GUIDE.md.

**L-14. Lab code: `getProduct` is synchronous (3.9.2:45 says so) but the lab page and
`generateMetadata` write `await getProduct(sku)` (3.9.10:188, 198; 3.9.11:173, 193) while
`opengraph-image.tsx` calls it without `await` (3.9.10:229).** Works, but a typed linter
(`await-thenable`) would flag it and the reader cannot tell which is right. Fix: drop the
`await` in the three lab places or add a comment that `getProduct` may become async.

**L-15. Excerpts with pseudo-code lines.** 3.9.4:32 `// default export: new
ImageResponse(<div style={{ display: "flex" }}>..</div>, size)` and 3.9.11:73 `// ... metadata
unchanged, and in RootLayout:` followed by a lone JSX line, which style guide section 8
("no `...`, no elided bodies") disallows. 3.9.9:98 uses `// file: ... (excerpt)` where
section 8 wants `// excerpt:`. Fix: print the real lines or label the block as a sketch.

**L-16. Committed binaries are duplicated.** Three JPEGs and one woff2 exist twice
(`examples/3.9/image-app/public/products`, `font-app/src/fonts` and the `web-next` copies):
408 KB in all, byte-identical pairs. Provenance is complete (item 8). Recommended default:
keep both (the lab must work without the fixtures; the fixtures must work without the
lab) and say so in one sentence in 3.9.11:29. Not an error.

**L-17. Minor command fragility.** 3.9.6:132-133 `ls -l public/products/tea-01.jpg | cut
-d' ' -f5,9` depends on column spacing and prints `52271 public/products/tea-01.jpg` only
where `ls` pads singly; `stat -c '%s %n'` (used in 3.9.8) is robust. Fix: use `stat`.

## Resolution of the word budget

Adding every fix at the sizes suggested above (H-1 8, M-1 40, M-4 30, M-5 30, M-6 15, M-7
20, M-8 25, M-11 45, M-12 3.1 +8, L-2 15, L-5 30, L-6 25, L-7 20, L-8 40, L-9 20, L-12 25,
minus nothing) is about 400 words, against 375 free (6,625 now). Two options keep the chapter
at or under 7,000 and every section inside its ceiling: (a) land the fixes at the lower end
(every section has headroom: 3.9.2 50, 3.9.4 38, 3.9.6 49, 3.9.8 38, 3.9.12 46, 3.9.15 45);
(b) drop L-8(a), L-9 and L-12 (85 words). Recommended: do (a), apply L-12 and L-8 last, stop
at 6,990. Chapter 3.1 plus 8 (6,958); Chapter 3.6 net 0.

## Needs author decision

1. Closed-chapter edits. This chapter needs three wording edits outside it: 3.1.6:73 (a
   wrong sentence) and 3.6.10:250 / 3.6.11:347 (stale "current" pointers and "larger
   since"), M-12. Recommended default: do them, as in the 3.7 and 3.8 decisions (pointers
   only, no re-runs, saved files untouched, 3.6 net 0 words).
2. Lab outputs (M-9). Recommended default: add `examples/3.9/lab/gates.sh` and its saved
   output and reword the 288, as 3.7 and 3.8 did. The alternative is to say in 3.9.10 and
   3.9.11 that the test blocks are not saved and accept the CLAUDE.md exception; not
   recommended.
3. `twitter` tags and exercise 1 (M-4). Recommended default: one sentence in 3.9.4 saying the
   tags are emitted and untested, `head -1` replaced in the clinic, and exercise 1 reworded
   to "override the generated card fields". The alternative is to keep exercise 1 as is and
   note that the starter adds fields Next.js would already write.

## Appendix: glossary rows against sections (check 3)

All 33 rows owned by this chapter exist, sit in the owning section, and agree with its text
except where noted. Rows against the section that defines them:

| Term | Row owner | Section text agrees | Note |
| --- | --- | --- | --- |
| `Accept-Language` | 3.9.9 | yes | |
| canonical URL | 3.9.5 | yes | |
| `dangerouslyAllowLocalIP` | 3.9.7 | yes | row and section agree: "message does not say which check failed" |
| `fallback font adjustment` | 3.9.8 | yes | |
| file-based metadata | 3.9.4 | partly | gives only the `?hash` URL form (M-5) |
| `fill` (next/image) | 3.9.6 | yes | `deviceSizes` undefined (M-11) |
| `font subsetting` | 3.9.8 | yes | seven files from Google, one local, as printed |
| `font-display` | 3.9.8 | no | "on every generated face": 7 of 8 (M-8) |
| `generateMetadata` | 3.9.2 | yes | |
| HTML-limited bot | 3.9.3 | yes | |
| image optimizer | 3.9.6 | yes | |
| `ImageResponse` | 3.9.4 | yes | |
| internationalization (i18n) | 3.9.9 | yes | |
| locale | 3.9.9 | yes | the `[ 'ja-JP' ]` line is explained only here (L-2) |
| localization | 3.9.9 | yes | |
| `localPatterns` and `remotePatterns` | 3.9.7 | yes | |
| message catalogue | 3.9.9 | yes | |
| metadata API | 3.9.2 | yes | |
| `metadata` object | 3.9.2 | yes | |
| `metadataBase` | 3.9.4 | yes | defined in 3.9.4, used first in 3.9.2's lab pointer only |
| `next/font` | 3.9.8 | partly | "sends no request to the font host" untested (M-8) |
| `next/image` | 3.9.6 | yes | |
| Open Graph | 3.9.4 | yes | used from 3.9.2 (M-11) |
| `preload` (next/image) | 3.9.6 | yes | |
| `qualities` | 3.9.7 | yes | |
| `robots.txt` | 3.9.5 | yes | |
| root parameter | 3.9.9 | yes | |
| sitemap | 3.9.5 | yes | |
| `srcset` and `sizes` | 3.9.6 | yes | `deviceSizes`, `imageSizes` undefined (M-11) |
| SSRF | 3.9.7 | partly | "refuses URLs outside the lists": no `localPatterns` allows every local path (M-7) |
| streaming metadata | 3.9.3 | yes | |
| structured data (JSON-LD) | 3.9.5 | yes | |
| `title.template` | 3.9.2 | yes | docs rule, not run (L-7) |

Terms with no row and no definition: SEO (M-11), layout shift (M-11, Chapter 3.10 owns it),
lazy loading, `deviceSizes`, `imageSizes`, `unicode-range`, `alt` (L-5), above the fold.

## Resolution (fix pass, 2026-12-12)

All 30 findings fixed; none skipped. The three author-decision items took the delegated
defaults. Chapter 3.9 lands at 6,985 prose words (cap 7,000); ceilings raised and
recorded in `course/progress.md`: 3.9.4 to 485, 3.9.6 to 590, 3.9.15 to 810.

| Finding | Status | What was done |
| --- | --- | --- |
| H-1 | fixed | 3.9.4, 3.9.10 and the code comment of `opengraph-image.tsx` now say the unknown-SKU page answers `200` with `noindex` (Section 3.3.6); comment-only change, acme-orders 293 tests, typecheck and `build:web-next` re-run (the card hash became `ded62c11e5c4ddc7`, so 3.9.10 and `lab-a-probe-output.txt` were updated) |
| M-1 | fixed | probe-block convention sentence in 3.9.2; 3.9.9 says its `node` commands run inside `i18n-app` |
| M-2 | fixed | 3.9.12 prints every saved line (`cp`, `IMG=`, `grep server.log`, `echo >> published.txt`, `export ASK_PORT`, `source ask.sh`) |
| M-3 | fixed | `ask.sh` reprinted with `${ASK_PORT:-3386}` |
| M-4 | fixed | sentence in 3.9.4 (checked in a real run: `twitter:card`, `twitter:title`, `twitter:description`, `twitter:image` plus `:alt`, `:type`, `:width`, `:height`); clinic `head -1` removed, `probe-clinic.sh` re-run, `clinic-probe-output.txt` and 3.9.12 updated; exercise 1 reworded and its answer; starters 8 of 22 and solutions 22 of 22 unchanged |
| M-5 | fixed, cause verified | new `group` case in `probe-og.sh` (saved in `og-probe-output.txt`): the same card file in `app/(g)/promo/[sku]` gets `/opengraph-image-7wyuzm` and a bare-path `404`; the lab probe now prints the bare-path `404`; the shipped source (`get-metadata-route.js`) says a route group adds the suffix; stated in 3.9.4 and 3.9.10 |
| M-6 | fixed | 3.9.1 and 3.9.6 openings no longer promise a measurement |
| M-7 | fixed | 3.9.7, interview answer 7 and the `SSRF` glossary row reworded |
| M-8 | fixed | 3.9.8 (7 of 8 faces, "CSS names no font host", reasoned fetch), interview 9, glossary rows `font-display` and `next/font` |
| M-9 | fixed | `examples/3.9/lab/gates.sh` and `lab-gates-output.txt` (293, `seo:` and `i18n:` lines, sha256); 3.9.10 and 3.9.11 blocks are lines of that file; the 288 is explained as the count at that step |
| M-10 | fixed | `about-headers`, `og-image-broken`, `page-absolute`, `sitemap-dynamic` excerpts printed; `about-cache`, `sitemap-static` and `summarize-img.mts` named in one sentence each; `og-image.tsx` and the lab layout printed in full |
| M-11 | fixed | SEO, Open Graph pointer, `deviceSizes`, `imageSizes`, layout shift, lazy loading, `unicode-range`, above the fold; glossary rows added |
| M-12 | fixed | 3.1.6 sentence corrected (+7 words, 6,957); 3.6.11 pointer to 3.9.10 and "Chapters 3.7 and 3.9"; 3.6.10 (which has no "current" wording) gained a Chapter 3.9 entry in its where-added chain; 3.6 stays at 6,998 |
| L-1 | fixed | prose lines re-wrapped; only `text` code lines above 90 remain (saved output) |
| L-2 | fixed | removal clause, `2s`, `ja-JP` line explained, "build seconds vary" |
| L-3 | fixed | pitfall reworded |
| L-4 | fixed | convert lines and the four binaries |
| L-5 | fixed | `alt` sentence in 3.9.6 |
| L-6 | fixed | one sentence each in 3.9.6, 3.9.8; 3.9.7 keeps its `search` sentence as the mistake |
| L-7 | fixed | summary sentence, caveats, cheat sheet row |
| L-8 | fixed | docs-versus-run sentence and "from the code" in 3.9.4 |
| L-9 | fixed | all four |
| L-10 | fixed | `export T` line and "test or probe" |
| L-11 | fixed | version box says `HEAD` request (probe not changed) |
| L-12 | fixed | primary sources named, "not fetched" |
| L-13 | fixed | GUIDE.md paragraph |
| L-14 | fixed | `await` dropped in the lab page (code and both sections) |
| L-15 | fixed | real lines printed, `// excerpt:` label |
| L-16 | fixed | one sentence in 3.9.11 |
| L-17 | fixed | `stat -c '%s %n'`; probe re-run, saved line changed |
