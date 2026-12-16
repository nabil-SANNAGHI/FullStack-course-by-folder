# Review — Chapter 3.10 Performance & Core Web Vitals

Reviewed 2026-12-16 at HEAD c6eae0e (Next.js 16.4.6, Node.js 26.14.0, Chrome for Testing
158.0.8127.36, Playwright 1.63.0, curl 8.5.0). Reviewer edited no book, code or course file
and made no commit; this file is the only new file and is untracked. Probes were re-run in
a scratch copy of `examples/3.10` outside the working tree (source files copied,
`perf-app/node_modules` hard-linked, ports moved from 348x/349x to 358x/359x), so the
working tree is untouched. All servers were started by the probes in their own process
groups. No `pkill`. Lighthouse probes and the two lab probes were not re-run (they need
an `npm install` of Lighthouse and the real `acme-orders` tree); their saved outputs
were checked line by line against the book instead (check 1).

Verdict: ready after fixes. The evidence base is sound: every result line printed in the
book is a line of a saved output file, all five re-run probes reproduce (only timings,
hash-named chunk files and the 0.0251 count differ), all gates pass and the exercises are
verified by `exercises-output.txt`. What is open: three claims that the chapter's own
evidence or the shipped docs contradict (H-1, H-2, H-3, one of them the known "96 ms"
error), an LCP clinic case that teaches a harness artefact as a symptom (M-1), causal
sentences about the 0.0251 shift that the chapter elsewhere says it cannot explain, and
omitted saved evidence about it (M-2), numbers cited from unsaved runs (M-3), a
tool-agreement claim that contradicts 3.10.4 and 3.10.6 (M-4), three leaks of "the plan"
into reader text (M-5), and a few format and term gaps.

Counts: High 3, Medium 12, Low 15 (30 findings), 4 items for author decision.

Nothing blocks starting Chapter 3.11. Before 3.10 is marked complete: H-1, H-2, H-3,
M-1, M-2, M-3, M-4, M-5 (claims the book contradicts or cannot back).

Word budget: `node scripts/word-count.mjs` gives 6,923 prose words for 3.10 (cap 7,000,
77 free). Every fix below is word-neutral or net-negative; the net of all suggested
edits is about minus 60 words (see "Resolution of the word budget"). Each finding
carries a "Words:" line.

## Checks run and results

1. Pasted outputs against saved files. A script took every line of every `text` block of
   the 15 sections and looked it up in the saved `*-output*.txt` files, first anywhere in
   `examples/3.10/`, then in the output file of the probe that block follows (the
   `$ bash examples/3.10/probe-x.sh` line, which the saved files do not echo, is the
   convention of 3.8 and 3.9). Result: no result line of a probe block is missing. The
   only lines with no saved file are the `typecheck`, `npm test` and `build:web-next`
   blocks of the two labs (3.10.10:117-128, 3.10.11:71-82; M-8), the `$ cd` and
   `$ lighthouse ... (3 runs)` summary lines, the `#` comments, and the cheat sheet (a
   table). 3.10.12 equals `probe-clinic-output.txt` and 3.10.13 equals
   `exercises-output.txt`, line for line (nothing missing; the order is re-arranged and
   the `$` lines are dropped, M-9). Numbers quoted in prose and not in a block were
   checked one by one: 3.10.4:88-91 (915 and 2,183 are in `probe-lighthouse-output-run1`),
   3.10.7:176-203 (all counts except "5 and 3 in two earlier, unsaved runs"), 3.10.10:209-211
   and :242 (80 and 496 ms, 998 and 1,394 ms), 3.10.11:118-122 (renders 3, 4, 4 in run 1),
   :140-142 (47 of 48; 4 of 40 for b and e, run 1: states b 2, run 2: b 1 and e 1) and
   :157-158 (0.91 and 0.92 in run 1), 3.10.12:30 (909 and 1,816), 3.10.5:125 (111,957).
   Not found in any saved file: 3.10.6:106-108 "472 and 984" and "1,320 and 2,662" (M-3).
   Wrong against the printed block: 3.10.2:105 (H-1).
2. Probes re-run in the scratch copy, diffed against the saved output after mapping the
   ports back: `probe-chunks.sh` identical except the date; `probe-html.sh` identical
   except the date, chunk arrival `17 ms` against `12 ms`, one gzip size (6,994 against
   6,997; 212,814 against 212,813); `probe-less-js.sh` identical except the date and the
   hash-named chunk file; `probe-vitals.sh` differs in every timing (unthrottled median 92
   ms, throttled 500 ms; the saved runs say 96 and 68, and 484 and 476, so there are now
   three unthrottled medians for one page: 96, 68, 92); `probe-inp.sh` same structure
   (no handler: under 16 to 40 ms; 300 ms loop: 304 to 336 ms; after a yield 16 to 48 ms and
   a second click waiting about 280 ms; order before, after, lazy in 5 of 5), only timings differ. Chunk sizes, route bytes, the Zod chunk (112,083, then 106,222), the budget
   verdicts and the `next/dynamic` byte counts all reproduce byte for byte.
3. Gates (HEAD, Node 26.14.0): `node scripts/check-book.mjs` 460 files, no problems;
   `node scripts/check-refs.mjs` 2,873 references, 0 broken, 126 forward (3.10.2:113,
   3.10.3:175 point to Chapter 9.7, 3.10.4:143 to Chapter 9.9: expected);
   `npm run typecheck:examples` ok (both tsconfigs); in `acme-orders`: `npm run
   typecheck` ok, `npm test` 299 pass / 0 fail (the book says 296 after Lab A and 299
   after Lab B), `npm run build:web-next` ok and its route table equals the table in
   3.10.5:17-41 and in 3.9.11 line for line. `git status` clean after all of it.
4. Code. Every code block has a language tag and a title comment except the ledger
   block (3.10.10:253, L-9). `// file:` blocks equal their files (the only differences
   are the title comment itself, and `perf.test.mts` in 3.10.10, which is the
   Lab-A state of a file Lab B extends; the text says three tests join the suite, which
   is right for Lab A). `// excerpt:` lines all occur in their files except pseudo-code
   comment lines (3.10.8:19, 3.10.10:73, 3.10.11:36, :67-68). No code line is over 90
   characters (check-book). Prose lines over 90 characters: 6 (L-1). The Playwright and
   probe drivers are `.mjs`, as in 3.6 to 3.9 (precedent, no finding).
5. Behavioural claims against the shipped docs, in
   `acme-orders/web-next/node_modules/next/dist/docs/01-app/`: `use-report-web-vitals.md:10`
   (changing callback reference duplicates: agrees with 3.10.3:9-10); `webVitalsAttribution.md`
   (agrees, both sides reported); `image.md:288-290` ("when not to use `preload`": `loading`
   or `fetchPriority` used; prefer `loading="eager"` or `fetchPriority="high"`: agrees with
   3.10.6:111-114); `lazy-loading.md:60, 66, 94` (no splitting from a Server Component,
   `ssr: false` not allowed there: agrees with 3.10.9:115-117); `self-hosting.md:99`
   (`no-store` for dynamically rendered pages: agrees with 3.10.5:71-74);
   `package-bundling.md:24` (analyze from 16.1); `font.md:212` (agrees with 3.10.7:203);
   `script.md:69` (`beforeInteractive` injected into the initial HTML: reported against
   the run at 3.10.8:228-230); `link.md:304` against `link.md:341`: DISAGREES with
   3.10.9:121-122 (H-3). The compiled `web-vitals` shipped with Next.js
   (`next/dist/compiled/web-vitals/web-vitals.js`) contains the `isTrusted` check on
   `keydown`, `click` AND `visibilitychange` in the LCP finalizer, which is the key to M-1.
   All further-reading paths in 3.10.15:32-35 exist.
6. Length. Prose words (script, headings included) against plan target and +10% ceiling:
   3.10.1 266/280 (308), .2 519/480 (528), .3 499/480 (528), .4 495/500 (550), .5
   489/460 (506), .6 451/460 (506), .7 449/410 (451, at the ceiling), .8 458/450 (495),
   .9 465/480 (528), .10 426/430 (473), .11 483/460 (506), .12 275/290 (319), .13 213/200
   (220), .14 479/480 (528), .15 956/700 (cap 1,000, recorded). Total 6,923 of the 7,000
   cap and the 6,560 plan (+5.5%, inside the Part plan's 10% rule). Every section is
   inside its ceiling.
7. Anatomy: why, objectives, prerequisites (3.10.1), eight core sections (3.10.2-3.10.9),
   two labs, clinic (4 cases), six exercises in three tiers (two each), 12 interview
   and 9 quiz questions with no answers (3.10.14), summary, cheat sheet, further reading
   and Answer Key for 6 exercises, 12 interview and 9 quiz items (3.10.15). Complete and in
   order. Teaching steps: all core sections have motivation, intuition, definition, run
   and variations; step 7 (broken code, symptom, diagnosis, fix) and step 9 are one
   sentence in 3.10.4 to 3.10.9, a full walkthrough only in 3.10.3 and the clinic (L-14).
8. Answer key against the sections and `course/decisions.md` ("3.10.14 intended
   answers"): all 21 answers equal the decisions entry (re-checked item by item) and
   the cited saved outputs. Two differences, both harmless: interview 9 keeps the
   fixture's 10,232 bytes where the entry says "(10,414 in the lab)" (L-10), and the
   caveat sentence at 3.10.15:27-30 reports the book's own 96 ms error instead of
   fixing it (H-1). Quiz 7's "why" repeats M-1.
9. Exercises, per `exercises-output.txt`: ex-rate starter 1 of 2 and solution 2 of 2;
   ex-budget 1 of 3 and 3 of 3 (3.10.15:65); ex-zod 11 scripts, 694,161 bytes, 1 with
   `ZodError` then 10, 582,245, 0; ex-prefetch `_rsc` 8 then 6; ex-lcp `TODO` then
   four parts; ex-cls 0.0021 x9 and 0.0251 x1 then 0.0000 x8 and 0.0251 x2 unthrottled
   and 0.0000 x10 throttled. Every solution number in 3.10.15:43-73 is in that file.
   ex-prefetch and ex-cls have no test; 3.10.15:40-41 says so. Starter and solution
   fail/pass as claimed; `run-all.sh` ends with `changed files: 0`.
10. Ledger `acme-orders/web-next/scripts/perf-notes.md` against the lab text: the rows
    printed at 3.10.10:253-276 are the first lines of the file; the rows printed at
    3.10.11:212-224 (states b to e) equal the file; every number is in the saved
    probe output. Two wording differences (L-9).
11. Version boxes against `course/versions.md`: 3.10.1:3-10 lists Next.js 16.4.6, React
    19.3.1, TypeScript 6.0.3, Node.js 26.14.0, Chrome for Testing 158.0.8127.36,
    Playwright 1.63.0, Lighthouse 13.8.0, `web-vitals` 6.2.3 and curl 8.5.0: all equal the
    rows (lines 9-13, 168-169, 179, 202-203). The other boxes name versions already
    given. No mismatch. 3.10.12 and 3.10.15 name no Node version (L-15).

## Findings

Severity: High = a claim a reader would act on is contradicted by the book's own evidence,
the source or the shipped docs; Medium = unsupported, overstated, misleading, a rule
broken, or a printed command that cannot be typed as shown; fix before close;
Low = polish. Lines are file lines (not chapter-relative).

### High

**H-1. 3.10.2:105 says the unthrottled median is "96" for the printed run, which prints
68; the glossary and the Answer Key carry the error.** 3.10.2:105: "One page, two LCP
medians (96 and 476 ms here; 96 and 484 in the first probe run)". The block directly
above (lines 85-102) ends `5 runs, unthrottled: LCP median 68 ms` and `5 runs,
throttled: LCP median 476 ms`; `probe-vitals-output-run1.txt:10` is `median 96` and
`:17` `median 484`. So the first number "here" must be 68 (96 belongs to the first run).
The same wrong pair is in `course/glossary.md:257` (the LCP row: "median 96 and 476
ms unthrottled and throttled"), and 3.10.15:27-30 does not fix it but prints "The 3.10.2
prose gives an unthrottled LCP median of 96 ms; `probe-vitals-output.txt` shows 68 ms,
and I quote the output": a published book must not list its own known error as a caveat.
Confirmed against the brief: 3.10.6:125 says "(68 and 96 ms)" and is CORRECT (the two
saved runs); only 3.10.2:105, the glossary row and the caveat are wrong or stale. My
re-run gave 92 ms, so a reader's number will be a third value: say so (see Fix).
Fix: 3.10.2:105 "(68 and 476 ms here; 96 and 484 in the first probe run)"; glossary
row "median 68 and 476 ms unthrottled and throttled in the second probe run (96 and 484
in the first)"; delete the sentence "The 3.10.2 prose gives ... I quote the output." at
3.10.15:27-29. Words: 0 for the digit, about minus 28 for the caveat sentence.

**H-2. 3.10.9:107-108 and 3.10.12:10-11 say the 106,222-byte Zod chunk that remains
after the split serves "a route that needs it" and "the form that still validates in the
browser"; the source and Exercise 1 show the opposite.** 3.10.9:107-108: "Zod still
ships, in a 106,222-byte chunk, to a route that needs it." 3.10.12:10-11: "the chunk
that remains (106,222) serves the form that still validates in the browser." In
`acme-orders/web-next`, `PublishForm.tsx:5` imports only the constant
`initialPublishState` from `publishSchema.ts`; the validation (`publishProductSchema`)
is called in `src/shop/actions.ts:10`, a Server Action, so it runs on the server.
Exercise 1 (3.10.13:6-10) is exactly this: moving the constant gives "10 scripts, 582,245
bytes, 0 with ZodError" (`exercises-output.txt`, solutions block). So the remaining
chunk is the same mistake in a second file, not a need. A reader who believes the
sentence concludes that shipping Zod to the browser is needed there and skips Exercise 1.
Fix: 3.10.9:107-108 "Zod still ships, in a 106,222-byte chunk, to `/backoffice/publish`,
for the same reason (Exercise 1, Section 3.10.13)."; 3.10.12:10-11 "the chunk that
remains (106,222) is the same mistake in `PublishForm` (Section 3.10.13)." Words:
about 0 each. The Answer Key and the quiz do not repeat the claim.

**H-3. 3.10.9:121-122 reports `link.md` as saying a `prefetch={false}` link "still
prefetches on hover"; the App Router section of that file says the opposite.**
3.10.9:121-122: "The shipped `link.md` says such a link still prefetches on hover; I did
not run that." The same belief is in the version box (3.10.9:136) and the caveat list
(3.10.15:24). In `link.md`, the `<AppOnly>` block (lines 296-324) says at line 304:
"`false`: Prefetching will never happen both on entering the viewport and on hover."
The hover sentence ("will not happen when entering the viewport, but will happen on
hover") is line 341, inside `<PagesOnly>`. Acme Orders is an App Router app, so the book
quotes the Pages Router rule for it. Plan fact 13 and the Part plan carried the same
misreading. The sentence is the chapter's only statement about hover, so a reader would
learn the wrong default for `prefetch={false}`.
Fix: "The shipped `link.md` (App Router) says `false` never prefetches, on entering the
viewport or on hover; I did not run the hover case." Version box and caveat keep "hover
prefetch with `prefetch={false}`" under "Not run" (true). Words: 0 to plus 3.

### Medium

**M-1. 3.10.12:41-43 (case 3), 3.10.3:75-77 and the quiz and answer (3.10.14:53,
3.10.15:123) teach "the reporter prints no LCP without a click" as a symptom; the cause is
the harness's faked page hide, and "Headless Chrome here did not hide the page" was never
run.** 3.10.12:41-43: "LCP is final after an input or when the page is hidden (Section
3.10.3). Headless Chrome here did not hide the page, so a click ends it. Without one, only
CLS arrived, at the hide." Three problems. (1) 3.10.3 does not say "LCP is final after an
input or when the page is hidden"; it says only that `onLCP.ts` ignores untrusted events
(3.10.3:75-77), so the cross-reference does not support the sentence. (2) The progress log
says "the hide was not tried (3.10.3 reasoning)"; no saved run tries a real hide, and
3.10.3:72-73 itself says `reporter.mjs` "fakes the hide ... so a real hide is not shown".
"Headless Chrome here did not hide the page" is therefore an untested claim that also
contradicts the section it cites (the hide in the output is the script's). (3) In the
compiled `web-vitals` that Next.js ships, the LCP finalizer listens to `keydown`,
`click` AND `visibilitychange` and checks `isTrusted` on all three, so a real hide
(trusted) finalizes LCP in production; only the scripted `visibilitychange` is ignored.
The "0 of 10 loads reported LCP" is thus a property of `reporter.mjs`, not of a
reporter in a user's browser, and the clinic frames it as a bug a reader will meet.
Fix: 3.10.12:41-43: "**3. The test reporter prints no LCP.** `onLCP` finalizes LCP on a
trusted click, key press or page hide. `reporter.mjs` only fakes the hide (Section
3.10.3), which `onLCP` ignores, so only a click ends it here; a real hide would also." Keep
the two output lines. Quiz 7 and answer 7 keep "0 of 10: `onLCP` ignores untrusted
events; a click is trusted" and add nothing. Words: about plus 10; offset by H-1 and M-5.

**M-2. 3.10.7 offers causes for the 0.0251 shift that the rest of the chapter says it
does not know, and 3.10.11 leaves out saved evidence about it.** The chapter's stated
position is "I do not know why" (3.10.2:107-108, 3.10.3:130, 3.10.10:211, 3.10.11:142) and
"unexplained" (3.10.15:97); the brief for this review lists it as unexplained and says no
section may claim a fix. 3.10.7:177-179 gives a reason as fact: "In the HTML it precedes
`<main>`, and the shell holds the route's 'Loading the shop...' skeleton, fitting an early
frame." 3.10.7:195-196 again: "the route skeleton is a separate box". No run isolates
either (the byte offsets at 3.10.7:29-32 show document order, not a cause). 3.10.7:177
also cites "5 and 3 in two earlier, unsaved runs", numbers from runs that are in no file.
3.10.7:181 "The fix is a fallback of the same size" is followed by a result where the
shift is MORE frequent (0.0251 in 2 of 20 against 1 of 20 shipped, and 2 of 10 in the
exercise); it fixes the 0.0021 footer shift only. What is left out: `probe-lab-b-output.txt`
lines 152-163 show CLS 0.0251 in 20 of 20 loads of state d (no Cache Components, no
Suspense; 10 of 10 in each probe run, `...-run1.txt:155-166`) and in 1 of 5 of state c
(run 1), and plan fact 9 saw 0.0251 on the same dynamic variant. The text counts only
"4 of 40 loads of states b and e" (3.10.11:140-142) and prints the d block without its
CLS column (3.10.11:186-194 omits the `CLS` words the file has). That is the strongest
clue the chapter has (the early shift is the layout before the page's static shell is
in place, which is what the 3.10.7 sentence guesses), and the reader is not given it.
Fix, word-neutral: 3.10.7:177-179 end after "the footer started at y 85.0." and add "(a
guess, untested: the footer precedes `<main>` in the HTML)"; delete "(5 and 3 in two
earlier, unsaved runs)"; 3.10.7:196 "the route skeleton is a separate box" becomes "the
cause is not isolated"; 3.10.7:181 "The fix is" becomes "The fix for the 0.0021 shift is";
3.10.11:140-142 add "and all 20 loads of state d" after "4 of 40 loads of states b and e".
Words: about minus 10 and plus 10.

**M-3. 3.10.6:106-108 cites numbers from a run that is saved nowhere, and omits the one
saved run that contradicts the story.** "Playwright medians: 496 ms against 964 ms (472
and 984 in an earlier probe run); Lighthouse with applied throttling: 1,357 against 2,684
ms (1,320 and 2,662 earlier)." `probe-lcp-output-run1.txt` has 508 and 968 (Playwright)
and 1,351 and 2,660 (applied). 472, 984, 1,320 and 2,662 occur in no file under
`examples/3.10/` (the progress log says they came from the first scratch run). The style
guide's rule is every printed number comes from a saved run. In the same saved run 1,
simulated throttling gave a HIGHER median for the shipped page (1,867) than for the page
without the preload (1,669), which is stronger evidence for "simulated did not separate
them" than the second run's 1,364 against 1,823, and the text shows only the latter.
Fix: "(508 and 968 in the first saved probe run); ... applied throttling: 1,357 against
2,684 ms (1,351 and 2,660 in the first)"; after "I pick no mode" add "In the first run
the simulated medians were 1,867 and 1,669 ms." Words: plus 12.

**M-4. 3.10.11:206-207 says "Without `preload` the throttled LCP nearly doubled in all
three tools"; 3.10.4:132-133 and 3.10.6:107-109 say simulated throttling did not separate
the two.** Lab B's simulate medians are 912 (b) and 1,710 (c), which is nearly double; the
same probe's control state e reads `median 912, range 910 to 1886` (3.10.11:203), the
bimodal 0.9 s and 1.8 s clusters the chapter has seen in every saved set (progress log,
3.10.4 row: "clusters near 0.9 s and 1.8 s, not investigated"). Chapter 3.10.4 and 3.10.6
conclude the opposite of 3.10.11 from the same method and the same page, and 3.10.11
does not say so. A reader gets "all three tools agree" and "simulate cannot tell" in one
chapter.
Fix: 3.10.11:206 "Without `preload` the throttled LCP nearly doubled in Playwright and
in applied throttling, and in this run's simulated medians (912 and 1,710 ms; the control
e shows 910 to 1,886, which is why Section 3.10.4 distrusts simulated medians)." Words:
plus 20; take them from M-5 and M-7's deletions.

**M-5. Three sentences refer to "the plan", which the reader has never seen.** 3.10.6:118:
"The plan's earlier figure (760 to 772 ms) did not reproduce"; 3.10.8:207: "(the plan's
earlier run said 16 to 24; both reported)"; 3.10.11:162: "The Part plan's target, LCP
2.8 s down to 1.2 s, is a target." and 3.10.11:209-210 "No row reaches 1.2 s: b is 1.39
s, and c, 2.66 s, is the nearest 'before'". `course/plans/` is an authoring document;
2.8 s and 1.2 s appear nowhere else in the book, so the lab's last sentence compares
against an undefined target. (The progress-log habit of recording plan differences is
right; the book text is the wrong place.)
Fix: delete 3.10.6:118 "The plan's earlier figure (760 to 772 ms) did not reproduce,
and"; delete 3.10.8:207 "(the plan's earlier run said 16 to 24; both reported)"; in
3.10.11 delete 3.10.11:162's first sentence and 3.10.11:209-210 "No row reaches ... nearest
'before'" (or, if the author wants a target, state it in 3.10.1 as "a target the book
does not promise"). Words: about minus 45; this pays for M-1, M-3, M-4.

**M-6. The second back/forward-cache reason is printed and never explained or flagged
(plan gap).** 3.10.4:55-56 prints two reasons, `MainResourceHasCacheControlNoStore`
and `JsNetworkRequestReceivedCacheControlNoStoreResource`. 3.10.4:91 says "`bf-cache`
fails on `no-store` headers", and 3.10.5:73-74 "Lighthouse named that header as the
reason". The second reason concerns a JavaScript network request that got a `no-store`
response, not the page header; the chapter never says which request, so "that header as
the reason" is incomplete. The plan lists it as an open gap; the text neither states
nor resolves it.
Fix: 3.10.5:73-74 "... Lighthouse named that header as one reason (a second, about a
script-initiated request, is not explained here)". Words: plus 12.

**M-7. 3.10.1:19-21 poses "what does a route with no Client Component of its own still
ship?" and 3.10.5:76-77 answers only a different question.** 3.10.5:76-77: "A route with no
Client Component of its own, `/`, ships 580,634 raw bytes. `/catalog` ships 695,619.
Why?" The next paragraphs explain the 115 KB difference (Zod); the 580 KB base is never
accounted for or marked unexplained in this section. The plan says to "say what the run
shows and not what each byte is"; the only places that say the cause is unknown are the
Answer Key caveat (3.10.15:30) and interview 9. A reader of 3.10.5 is told a number and
no "I did not isolate it".
Fix: 3.10.5:77 "`/catalog` ships 695,619, 115,000 more. What is in the 580,634 I did not
isolate (the framework, the router and the root layout's Client Components); the
difference is Zod." Words: plus 12 (offset by M-5).

**M-8. The lab test, typecheck and build outputs have no saved file, and the Lab-A
count of 296 cannot be reproduced at HEAD.** 3.10.10:117-128 (`typecheck ok`, `ℹ tests 296`,
`▲ Next.js 16.4.6 (Turbopack)`) and 3.10.11:71-82 (`ℹ tests 299`) are not in any file under
`examples/` (same defect as 3.9 M-9). I re-ran the 3.10.11 block: typecheck ok, 299
pass, build ok. The 3.10.10 block says 296 tests; the tree has 299 (the Lab-B tests are in
the same `perf.test.mts`), so 296 can only be reproduced by deleting the Lab-B tests.
Fix: save both blocks as `examples/3.10/lab-a-gates-output.txt` and
`lab-b-gates-output.txt` (one run each, no code change), or label 3.10.10's block "(after
Lab A only; Lab B adds 3 tests)". Words: 0 to plus 8.

**M-9. Command blocks in 3.10.11 and 3.10.13 cannot be typed as printed.** (a)
3.10.11:89-203 uses `$D`, `$P` and `$CAT_URL`; 3.10.10:145-146 defines `D=` and `P=` but
3.10.11 does not, `$CAT_URL` is defined nowhere, and 3.10.11 omits the sentence "only the
first `$ bash ...` line is typed" that every other probe section has (3.9 M-1). The
blocks are also non-contiguous cuts (`# before`, `# after`, `# state b`) of one probe
output with no word saying so. (b) 3.10.13:41-66 is a hand-assembled abridgement:
comment headers `# ex-rate: ...`, `# starters: ...`, `# solutions` and `# without the
preload` are not in the saved file, the order is regrouped, and no line is a `$`
command (style guide section 9: the first line is the command). The text never gives the
command; `run-all.sh` is named without its path (`examples/3.10/exercises/run-all.sh`) and
the reader is not told to run it from the repository root. (c) 3.10.13:3 says "Edit each
starter ... until its check passes"; ex-prefetch, ex-lcp and ex-cls have no check
(3.10.15:40-41 says so, 3.10.13 does not).
Fix: 3.10.11 after the first block: "As before, only the first `$ bash ...` line is
typed; `$D`, `$P` and `$CAT_URL` are the probe's variables, and the blocks are cut from
its output." 3.10.13: first line of the block `$ bash examples/3.10/exercises/run-all.sh`
(the saved file does not echo it; add "(cut and regrouped)"); drop "until its check
passes" to "until its check, or its output, changes". Words: plus 30; the author may
move 20 from M-5.

**M-10. Terms used before they are defined, with no cross-reference.** (1) `fetchPriority`
and `loading="eager"` first appear at 3.10.6:10-11 as one of four measured states and
carry a whole follow-up paragraph and interview question 6, but no section (3.9 included)
or glossary row says what they do (a priority hint for the browser's fetch). (2)
`barrel files` (3.10.9:128) and `optimizePackageImports` are named as a mistake and
its remedy with no definition. (3.10.9 says "not run"; the term is still used cold.) (3)
`Event Timing` (3.10.8:11, :238) is used as a data source with no gloss. (4) `CPU x4`
(3.10.2:82, 3.10.4:11, in every run header) is never said to mean a 4x CPU slowdown. (5)
`speed index` (3.10.4:9) is listed as a weight without a gloss. (6) `_rsc` requests
(3.10.5:89-94, 3.10.9, 3.10.13) are not tied to Section 3.8.6 in the text (the glossary
row for prefetch has it).
Fix: one clause each: 3.10.6:11 "(`fetchPriority="high"` is a hint that raises the
request's priority; `loading="eager"` turns off lazy loading)"; 3.10.9:128 "barrel files
(one file re-exporting many modules)"; 3.10.8:11 "Event Timing (the browser's
per-interaction timings)"; 3.10.2:82 "CPU x4 (a fourfold CPU slowdown)"; 3.10.5:89 "(`_rsc`
requests are the router's prefetch of Section 3.8.6)". Words: plus 45, which does not
fit alone; do (1) and (4) and (6), about plus 28, and cut 3.10.9:128's "which
`optimizePackageImports` ... addresses, not run" to save 10.

**M-11. The INP diagnostic rule at 3.10.8:211-212 does not discriminate.** "read the
long task's start: 2 to 11 ms after the click means the handler itself, 7 to 49 ms means
work queued behind a yield." The two ranges overlap (7 to 11), and the saved runs have
both a blocked case at +11 (CPU x4) and a yielded case at +6 and +7 (unthrottled). A reader
who applies it to a task at +9 gets either answer. The rule is also not a measurement the
runs support: both ranges are just the observed starts.
Fix: delete the two sentences "To locate it, read ... a yield." and keep "Yielding moved
the cost." (A correct rule would be "a long task that starts after the click's
paint was queued behind a yield", which needs another run.) Words: about minus 28.

**M-12. 3.10.3 teaches a beacon Route Handler without printing it, and states what it
carries beyond the run.** 3.10.3:132-135 and :173-175 describe `sendBeacon` and a Route
Handler that "reads `request.text()`" but print neither `variants/beacon/WebVitalsReporter.tsx`
nor `variants/beacon/route.ts` (about 12 and 8 lines); the block only shows `cp`
lines and the log. "The beacon carries name, value, rating, id and path, plus the IP and
user agent" (3.10.3:173): the five fields are in the variant (`WebVitalsReporter.tsx:10`),
but IP and user agent are never logged or sent by the code; they are what any HTTP
request exposes to a server, and no run shows them. The "text/plain;charset=UTF-8"
line is a real finding of the run and is printed.
Fix: print `route.ts` (it is 9 lines) with a `// file:` title and change the sentence to
"The beacon carries name, value, rating, id and path; any server also sees the IP and
user agent of a request, so consent is a policy question left open." Words: 0 (code is
not prose).

### Low

**L-1. Six prose lines are over 90 characters** (wrap at 88, plan): 3.10.4:91 (119),
3.10.4:136 (111), 3.10.5:139 (93), 3.10.9:108 (101), 3.10.15:33 (96), 3.10.15:35 (93).
Re-wrap; check-book does not flag prose. Words: 0.

**L-2. 3.10.2:49** "Only 476 and 0.0021 come from the runs below" is incomplete: `INP 312` is
the 3.10.8 loop run (the Answer Key says so at 3.10.15:120). Fix: "Only 476, 312 and 0.0021
are observed values". Words: plus 2.

**L-3. "Field data is the truth" (3.10.2:77, cheat sheet 3.10.15:12, glossary).** Field data
is also biased (who reports, which browsers expose a metric) and the 75th-percentile rule
is "not fetched" (3.10.2:115-117). Fix: "Field data is what users saw, late and
noisy." Words: plus 1.

**L-4. "Every route" is measured on four routes.** 3.10.3:181 "about 10 KB on every route",
3.10.5:138 "Every route grows" (measured: `/`, `/cart`, the product page, `/catalog`; the
Route Handlers do not ship client code). Fix: "every page route" or "each of the four
measured routes". Words: plus 2.

**L-5. 3.10.5:68 "With JavaScript off, a visitor still sees heading and fallback"** is
inferred from the HTML in the chunk output, not run with JavaScript disabled (3.6-3.9
have such probes). Fix: "The HTML already holds heading and fallback". Words: minus 2.

**L-6. The doubled `_rsc` requests are never mentioned.** `_rsc: / x2, /cart x2, /catalog
x2` (3.10.5:90, 3.10.9:88, 3.10.13:53) shows every prefetched route requested twice; the
plan's gap ("why a route is requested twice is not explained by a run") is stated in
no section. Fix (with M-10): one clause in 3.10.5:128 "(each route is requested twice; I
did not find out why)". Words: plus 12.

**L-7. INP is defined as "the slowest interaction"** (3.10.2:8-10, 3.10.8:6, glossary
row, answer 8). The shipped `web-vitals` reports the worst interaction for few
interactions and a high percentile for many; web.dev was not fetched. The 3.10.2 version
box covers metric wording; add "(roughly)" at 3.10.8:6. Words: plus 1.

**L-8. 3.10.8:239 "Event Timing durations are rounded to 8 ms"** has no source or run
beside it (the outputs show 8-ms steps: 16, 24, 32, 40, 48, 304, 312). Fix: "(the runs
show 8 ms steps)". Words: 0.

**L-9. Ledger wording.** 3.10.10:250 "The `a, 1` rows are the control" contradicts the file's
own header and 3.10.10:257-258 ("Rows `a, 1` are the first probe run and rows `a` the second:
the pair is the noise"). The block at 3.10.10:253-276 has no title comment and Step 3
never says where it lives; the path (`acme-orders/web-next/scripts/perf-notes.md`) first
appears at 3.10.11:213, the Lab-A checkpoint (3.10.10:280) says only `perf-notes.md`. Fix:
"The paired rows are the noise check." and a title line `<!-- file: acme-orders/web-next/
scripts/perf-notes.md -->`. Words: 0.

**L-10. The reporter's size is quoted as 10,232 where the lab measured 10,414.** 3.10.5:138
and interview answer 9 (3.10.15:103) say "the root layout's reporter added 10,232 bytes";
that is the fixture reporter (3.10.3); the real lab reporter (3.10.10:179-181) added
10,414 and 3.10.10 says so. The decisions entry for 3.10.14 asked for "(10,414 in the
lab)". Fix: 3.10.15:103 "10,414 in the lab (10,232 in the fixture of 3.10.3)", 3.10.5:138
"10,414 bytes (Section 3.10.10)". Words: plus 6.

**L-11. 3.10.12 case 2 headline** ("Lighthouse says 0.97 today and 0.92 tomorrow") is not
a run in the chapter (the runs have 0.94 to 0.99, and 0.96 to 0.99 here); "A swing of a few
hundredths is noise" is stated as a rule though 3.10.4 only shows that 0.02 hid in five
runs. "the band Section 3.10.4 found" differs (0.94 to 0.99). Fix: "Lighthouse scores
0.99 one run and 0.96 the next" and "A swing of a few hundredths can be noise". Words: 0.

**L-12. 3.10.15:18 "node scripts in examples/3.10/probe-*.sh"**: they are bash scripts.
Fix: "probe scripts". Words: minus 1.

**L-13. 3.10.6:124 and :125 draw conclusions no run supports.** "blaming the server when
the render delay is the long part (TTFB is 153 ms here)": the 153 ms is the CDP latency
(curl gives 5 ms unthrottled, 3.10.10:164-165), and load time (158-171) is longer than
render delay in the shipped state. "Section 3.10.2's unthrottled medians (68 and 96 ms)
show the network dominates": the throttle exists to add latency, so it proves nothing
about where time goes, and the sentence before says no unthrottled comparison was run.
Fix: delete "(TTFB is 153 ms here)" and the last clause of 3.10.6:125 ("show the network
dominates"). Words: minus 12.

**L-14. Teaching steps 7 and 9 are one sentence in 3.10.4 to 3.10.9.** "Mistakes: ... ;
Trade-off: ..." lines list mistakes (3.10.4:135-137, 3.10.5:135-141, 3.10.6:122-126,
3.10.7:251-254, 3.10.8:232-235, 3.10.9:128-132) without broken code, symptom, diagnosis
and fix, except 3.10.3 ("the hook in a Server Component") and the clinic (4 cases).
Performance, security and testing implications are one clause or absent. The 7,000-word
cap leaves no room to expand; accept as in 3.9 L-6, or move a mistake to the clinic.
(Author decision 2.)

**L-15. Boxes and small text.** 3.10.12 and 3.10.15 name no Node version; 3.10.9:124-126
"then `dynamic` only adds a request after the page, so keep it static" is advice for a
case that was not run (untested, say "I expect"); 3.10.7:200 "The shipped `body` sets
`system-ui`, so nothing uses Inter" is a source fact (globals.css) not shown; the TBT
and speed-index terms have no glossary rows (defined inline, 3.10.4:8-9).

## Gaps carried in the plan: does the text state them?

| Gap | Where in the book | Stated? |
| --- | --- | --- |
| Unexplained second `bf-cache` reason | 3.10.4:55-56, 3.10.5:73-74 | No, and the text says "that header" (M-6) |
| Prefetch cause not isolated | 3.10.5:126-128 "I did not isolate it"; 3.10.9:119-121 isolates it for 2 runs | Yes |
| Why each route is requested twice | 3.10.5:90, 3.10.9:88 (output only) | No (L-6) |
| `next analyze` chunk name differs from the build's | 3.10.5:132-133 | Yes |
| Page hide is faked in `reporter.mjs` | 3.10.3:72-73, version box 3.10.3:187 | Yes in 3.10.3; the clinic and quiz present the artefact as a symptom (M-1) |
| 580 KB base not isolated | 3.10.15:30, interview 9 only | Not in 3.10.5 (M-7) |
| Early 0.0251 shift cause | "I do not know" at 3.10.2, 3.10.3, 3.10.10, 3.10.11 | Contradicted at 3.10.7:177-179, :196; d and c data left out (M-2) |
| `fetchPriority` still emits a preload link (not isolated) | 3.10.6:111-114 | Yes, no side picked |
| Lazy image waits about 600 ms, cause not isolated | 3.10.6 version box | Yes; 3.10.6:117 states a cause as fact (L-15-like, see M-2 style fix) |
| Reporter 10,414 against 10,232 (182 bytes not traced) | 3.10.10:179-181 | Yes (L-10 for the other places) |
| Font swap shows no benefit from `adjustFontFallback` against the doc | 3.10.7:200-203 | Yes, both reported |
| `beforeInteractive` injected into HTML (doc) against preload plus `__next_s` (run) | 3.10.8:228-230 | Yes, no side picked |
| `no-store` with `x-nextjs-prerender: 1` against `self-hosting.md` | 3.10.5:71-73 | Yes, no side picked |
| `webVitalsAttribution` flag builds, no `attribution` | 3.10.3:123-126 | Yes, no side picked |

## Plan numbers against run numbers

The plan differed from the runs in at least these places; the book prints the run each
time except where noted: fact 1 (726,866 bytes, 15 files: 737,280 and 16 after the
reporter, 3.10.10), fact 5 (3,470 gzip: 3,451), fact 7 (Lighthouse applied 1.3 s and 2.6 s:
1,357 and 2,684 ms), fact 8 (state d "small effect": 972 ms and 980 ms, large in two
tools, 3.10.6:116-120 and 3.10.11:206-208), fact 9 (CLS 0.0021 in all 11 runs: 16 of 20),
fact 12 (154,955-byte chunk: 173,486, 756,511 and 588,233 bytes), fact 14 (renders
3, 3 or 4, 4), fact 16 (0.97 to 0.92 for case 2 of the clinic: the runs gave 0.96 to 0.99
and 0.93 to 0.95; the headline kept the plan's pair, L-11), 3.10.6:118 and 3.10.8:207 (the
plan's figures printed to the reader, M-5), 3.10.11:162 (plan target printed, M-5).

## Resolution of the word budget

Current 6,923, cap 7,000. Suggested edits, words: H-1 minus 28; H-2 0; H-3 plus 2; M-1
plus 10; M-2 about 0 (minus 10, plus 10); M-3 plus 12; M-4 plus 20; M-5 minus 45; M-6 plus
12; M-7 plus 12; M-9 plus 30; M-10 plus 28 (with the cut above minus 10); M-11 minus 28;
L-2 to L-13 a few net minus. Net: about minus 60 to minus 40, so the chapter lands near
6,870 to 6,885. Nothing needs a new budget. If the author keeps the lab 3.10.11 target
sentence (M-5), it costs 20 words and still fits.

## Needs author decision

1. M-5: should the book state a performance target (2.8 s to 1.2 s) at all? The plan
   says it was a target the runs did not reach; the cleanest edit deletes it. If it is
   kept it must be introduced in 3.10.1.
2. L-14: accept one-sentence "Mistakes" and "Trade-off" lines in the core sections
   (as 3.9 L-6) or move one mistake per section into the clinic.
3. M-2: the saved evidence points at the 0.0251 shift being the pre-shell layout (state d
   shows it 20 of 20 times). Either print that as evidence, hedged, or leave the
   cause open; the review recommends printing it. No section may claim a fix.
4. Ex-prefetch and ex-cls are verified by output and diff, not by tests
   (3.10.15:40-41): accept, or add a small `node:test` over `reqs.mjs` / `cls-runs.mjs`
   output.

## Appendix: glossary rows against sections

Rows for every term the sections define exist (checked in `course/glossary.md`): TTFB,
FCP, LCP, CLS, INP, layout shift, Core Web Vitals, field data, lab data, RUM, synthetic
monitoring (all 3.10.2); `useReportWebVitals` and Web Vitals attribution with the metric
object described inside the row (3.10.3); Lighthouse, performance score, simulated
throttling, applied throttling, performance budget (3.10.4); JavaScript payload, `next
analyze` (3.10.5); LCP element, LCP breakdown (3.10.6); the rule "reserve the space" is a
note in the `layout shift` row (3.10.7); main thread, long task, yielding, `next/script`
strategy (3.10.8); client island, `next/dynamic` (3.10.9); ledger (performance) (3.10.10);
single-flight (3.10.11). No row for TBT or speed index (L-15). The LCP row carries the
wrong "96" (H-1). The INP row is extended with 3.10.8; the long-task row ("302 to 307 ms")
is a subset of the section's "304 to 312 ms" for the duration (the row measures the task,
the section the event), not a conflict.

## Resolution

Fixed 2026-12-16 by the fix agent. Every finding was checked against the cited section
and saved output first; none was wrong. Counts: 30 fixed, 0 not applied, 4 decided
(logged in `course/decisions.md`, "2026-12-16 Chapter 3.10 review fixes"). Chapter 3.10
is 6,987 prose words (cap 7,000).

| Finding | Result | What was done |
| --- | --- | --- |
| H-1 | fixed | 3.10.2 now "68 and 476 ms here; 96 and 484 in the first probe run; yours will differ"; glossary LCP row corrected; the 3.10.15 caveat sentence deleted. |
| H-2 | fixed | 3.10.9 and 3.10.12: the 106,222-byte chunk is the same mistake in `PublishForm` (Exercise 1), not a need. |
| H-3 | fixed | 3.10.9: `link.md` (App Router) says `false` never prefetches, on viewport or hover; hover not run. |
| M-1 | fixed | New real run `probe-hide.sh` (output files saved): scripted hide 0 of 10, real hide 10 of 10. 3.10.3, 3.10.12 case 3, quiz 7 and answer 7, glossary and `reporter.mjs` comment changed. The "real unload not run" caveat narrowed. |
| M-2 | fixed, decided | Cause marked a guess; unsaved "5 and 3" deleted; d 0.0251 in 20 of 20 printed (verified in both lab-b outputs); fix named as for the 0.0021 shift only. |
| M-3 | fixed | Saved numbers (508/968, 1,351/2,660, simulated 1,867/1,669) replace 472/984/1,320/2,662. |
| M-4 | fixed | 3.10.11 now reports simulated medians 912/1,710 with control e 910 to 1,886. |
| M-5 | fixed, decided | Three "plan" leaks and the 2.8 s to 1.2 s target removed. |
| M-6 | fixed | 3.10.5 and 3.10.4: second `bf-cache` reason named and marked unexplained. |
| M-7 | fixed | 3.10.5: the 580,634 base marked not isolated; difference about 115,000. |
| M-8 | fixed | `lab-gates.sh`, `lab-a-gates-output.txt` (296, the Lab A test file of commit 8484143 put back for one run) and `lab-b-gates-output.txt` (299); both blocks cite them. |
| M-9 | fixed | 3.10.11 explains `$D`, `$P`, `$CAT_URL` and the cuts; 3.10.13 prints the command, says "cut and regrouped" and "check, or its output". |
| M-10 | fixed | Glosses for `fetchPriority`/`loading="eager"`, barrel files, Event Timing, CPU x4, speed index; `_rsc` tied to 3.8.6; TBT, speed index rows in the glossary. |
| M-11 | fixed | The overlapping diagnostic rule deleted. |
| M-12 | fixed | `route.ts` printed; IP and user agent reworded. |
| L-1 | fixed | All prose lines at most 90 characters (re-wrapped). |
| L-2 | fixed | "Only 476, 312 and 0.0021 are observed values". |
| L-3 | fixed | "what users saw, late and noisy" in 3.10.2, cheat sheet and glossary. |
| L-4 | fixed | "both measured routes" (3.10.3), "every measured route" (3.10.5). |
| L-5 | fixed | "The HTML already holds heading and fallback." |
| L-6 | fixed | 3.10.5: each route requested twice, not isolated. |
| L-7 | fixed | "roughly the slowest interaction" in 3.10.8 and answer 8. |
| L-8 | fixed | "show 8 ms steps in the runs". |
| L-9 | fixed | "paired rows are the noise check"; ledger block has a file title line. |
| L-10 | fixed | 10,414 in 3.10.5 and answer 9 (10,232 named as the fixture's). |
| L-11 | fixed | Case 2 headline and "can be noise" reworded to the runs. |
| L-12 | fixed | "probe scripts". |
| L-13 | fixed | "(TTFB is 153 ms here)" and the network-dominates clause deleted. |
| L-14 | decided | Accepted as in 3.9 L-6 (decisions entry 2). |
| L-15 | fixed | Node.js 26.14.0 in 3.10.12 and 3.10.15; "I expect" for the untested `dynamic` advice; `globals.css` named; glossary rows added. |
| Author 1 | decided | No target stated. |
| Author 2 | decided | One-sentence mistakes accepted. |
| Author 3 | decided | Evidence printed, hedged, no cause claimed. |
| Author 4 | decided | Output and diff verification accepted for ex-prefetch and ex-cls. |

Gates after the fixes: `check-book` no problems, `check-refs` 0 broken, `typecheck:examples`
ok, acme-orders `typecheck` ok, `npm test` 299 pass, `build:web-next` ok, `site` `npm test` 14
pass. `git status` shows no unintended change in `acme-orders`.
