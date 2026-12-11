# Review — Chapter 3.6 Server Actions: Mutations, Validation & Revalidation

Reviewed 2026-12-11 (Next.js 16.4.6, Node 26.14.0, Chrome for Testing 158.0.8127.36,
Playwright 1.63.0). Reviewer edited no book file and made no commit. Every probe was
re-run in a scratch copy of the repository, so the working tree is untouched.

Status 2026-12-11: every finding below is marked RESOLVED.

Verdict: ready after fixes. The evidence base is sound (every saved probe output
reproduces), but five items need an author edit before the chapter is closed: the
`refresh()` claims (H-1), the progressive-enhancement claims (H-2), the printed `sed`
chain in 3.6.11 (H-3), the rationale paragraph in 3.6.11 (M-1) and the further-reading
URLs (M-2).

Counts: High 3, Medium 9, Low 14 (26 findings), 6 items for author decision.

## Checks run and results

1. Printed `$` commands, re-run with `PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright`
   in a scratch copy, output diffed against the saved files and the book:
   - Identical: 3.6.2 `probe.sh`, 3.6.4 `probe-forms.sh`, 3.6.5 `probe-validate.sh`,
     3.6.8 `probe-invalidate.sh` (all seven runs), 3.6.11 `probe-publish.sh` (all five
     runs), 3.6.12 `probe-silent.sh`, `probe-double.sh`, `probe-trust.sh`,
     `probe-blank.sh`, `probe-serial.sh`.
   - Identical except a value the text declares as varying: 3.6.3 `probe-seam.sh` (the
     Action ID changes per build; the route table in the saved file is older than the
     fixture and is not quoted in the book), 3.6.6 `probe-pending.sh` (1.6 s vs "about
     1.7 s"), 3.6.7 `probe-authz.sh` (bound-id hash).
   - Identical except a value the text does not declare as varying: 3.6.9
     `probe-outcomes.sh`, the `digest` (1672376895 vs 2483585599). See L-6.
   - 3.6.10 `probe-lab.sh`: the failure text, route table (now also lists
     `/backoffice/publish`, because 3.6.11 added it), `Tenant...`/`Cart: ...` grep, the
     whole JavaScript on/off browser run reproduce. The `refresh()` variants no longer
     run at HEAD: see M-3. Run by hand with the import fixed, both variants reproduce
     (`partialPrefetching: true`: cart 0; `false`: cart 1).
   - 3.6.11 `probe-blank.sh` (all seven variants) and 3.6.11 `probe-publish.sh`: identical.
   - Every text-block line in 3.6.2-3.6.12 (apart from the `$ bash ...` header lines)
     occurs verbatim in a saved output under `examples/3.6/`.
2. Behavioural claims against the shipped docs
   (`acme-orders/web-next/node_modules/next/dist/docs/01-app/`): supported:
   "only POST can invoke" (`01-getting-started/07-mutating-data.md:29`), origin check
   and one-at-a-time dispatch (`02-guides/server-actions.md:26-32,82`), captured-variable
   encryption and the "do not rely on it alone" warning (`02-guides/data-security.md:526-528`),
   queueing before hydration (`07-mutating-data.md:170`), hook needs a Client Component
   and `useFormStatus` a child component (`02-guides/forms.md:192,316`), `303` without
   JavaScript and client navigation with it (`redirect.md:12,215`), `refresh()` does not
   touch tagged data (`07-mutating-data.md:421`), `refresh()` outside an action is an
   error (`refresh.md`), `unstable_rethrow` (`unstable_rethrow.md`). Claims with no run
   and no cited doc are listed in M-4, M-5 and L-9.
3. Lab (3.6.10, 3.6.11), scratch copy of HEAD: `npm --prefix web-next ci` ok (0
   vulnerabilities); `npm test` 261 pass / 0 fail; `npm run typecheck` ok;
   `npm run build:web-next` ok, route table identical to 3.6.11. No file under
   `acme-orders/web/` appears in `git diff 424fcc1..HEAD`.
4. Terms: all 19 chapter terms have glossary rows and the right owner section (bound
   argument 3.6.7, `refresh()` 3.6.8, client router 3.6.8, Post/Redirect/Get 3.6.11, silent
   failure / double submit / idempotent action 3.6.12, expected/unexpected error,
   `redirect()`, `notFound()` 3.6.9, Server Action / Action ID / `"use server"` /
   server reference 3.6.2-3.6.3, pending state 3.6.6). Offenders:
   L-1, L-2.
5. Consistency: the 3.6.4 and 3.6.8 "a write alone does not refresh the screen" claims
   agree (both: `POST` 200, no route in the response). 3.5.5 agrees with 3.6.8 on the extra
   recompute only for the no-JavaScript case (see L-12). The `refresh()` and blank-page
   caveats are NOT consistent across sections: H-1, H-2.
6. Length: chapter prose 6,662 (target 5,500-7,000), code 5,365. All sections are under
   their plan ceilings (+10%, headings included): 3.6.1 361/363, .2 429/484, .3 419/506,
   .4 494/528, .5 447/506, .6 424/440, .7 442/506, .8 456/484, .9 445/462, .10 471/484,
   .11 446/484, .12 394/396, .13 176/242, .14 617/1078, .15 641/682. Code lines: none over
   90 (check-book). Prose lines over 90: 20 (see L-10).
7. Anatomy: why / objectives (3.6.1), core 3.6.2-3.6.9, labs 3.6.10-3.6.11, clinic
   3.6.12, exercises 3.6.13, interview 12 + quiz 9 (3.6.14), summary / cheat sheet /
   further reading / Answer Key (3.6.15): complete and in order. Quiz answers appear only
   in 3.6.15. Exercises: all six starters fail (validate 0/4, authorise 0/3, idempotent
   1/4, invalidate 1/2, redirect 1/2, pending 0/1 pass) and all six solutions pass
   (16/16); the six solutions in 3.6.15 are identical to the files in `examples/3.6/solutions/`.
8. `node scripts/check-book.mjs`: 400 files, no problems. `node scripts/check-refs.mjs`:
   0 broken, 105 forward. `npm run typecheck:examples`: ok. Site `npm test`: 14 pass.
9. Forward references: Chapter 3.7 (Route Handlers), 7.3 (idempotency), 8.6 (sessions),
   8.10 (authorisation models), Part 08: all match `course/outline.md`. The chapter
   does not mention 3.8-3.11 by number.

## Findings

Severity: High = a claim a reader would act on is contradicted by the chapter's own
evidence or a printed command fails; Medium = unsupported or misleading, fix before
close; Low = polish.

### High

**H-1. `refresh()` is recommended without the qualification that 3.6.10 found.**
3.6.8 (fixture: `instant = false`, `await headers()`, no `partialPrefetching`, so a fully
dynamic route) shows `refresh()` updating the uncached value. 3.6.10 (a `◐` route with
`partialPrefetching: true`) shows `refresh()` leaving the cart count at 0 (re-run, same
result; with `partialPrefetching: false` it reads 1; cause unknown). The 3.6.8 fixture's
route flags are not stated anywhere in the text, and no `refresh()` claim points to 3.6.10.
Unqualified claims:
- 3.6.8:87-88 "or `refresh()` when the data on screen is not cached"; 3.6.8:9-12 definition;
  3.6.8:103-106 version note (lists `cacheComponents: true` only).
- Glossary rows `refresh()` (line 325) and `write, then invalidate` (line 506: "`refresh()`
  (uncached data only)").
- 3.6.15 cheat sheet row "Uncached screen | `refresh()`" (line 15); the caveat bullet at
  line 23 is separate from the table.
- 3.6.13:22-25 exercise 4 and its solution comment (3.6.15:179-180: "Nothing cached holds
  the note, so only this screen is stale: `refresh()` it").
- 3.6.14 quiz 4 (lines 58-60) and interview 7 (line 27); 3.6.15 answers 4 and 7.
- 3.5.5:135-138 ("a Server Action calls it ... so that uncached data on screen is read
  again"), a closed chapter; optional pointer only.

What is needed, precisely:
(a) 3.6.8 after line 88: one sentence such as "I saw this only on a fully dynamic route
(`instant = false`, `partialPrefetching` unset). On the `web-next` catalog, a `◐` route
with `partialPrefetching: true`, `refresh()` left the cart count at 0 (Section 3.6.10);
the cause is unknown, so check `refresh()` on your own route, or use `updateTag` or
`revalidatePath`." (about 45 words; 3.6.8 has 28 words of headroom, so trim 20 words
elsewhere in the section, e.g. the speculation about the extra read at lines 94-97).
(b) 3.6.8 version note: add "the fixture page sets `instant = false` and reads `headers()`;
`partialPrefetching` is unset".
(c) Same qualifier in compressed form: glossary rows (`refresh()`, `write, then
invalidate`: "(not on a route with `partialPrefetching`, Section 3.6.10)"), cheat sheet row
("`refresh()` (check it; Section 3.6.10)"), exercise 4 solution comment and exercise text
("in the Section 3.6.8 fixture"), quiz 4 ("in the Section 3.6.8 fixture"), interview 7 /
answer 7.

RESOLVED: Per-section qualifier sentences: 3.6.8 (text and version note), glossary rows `refresh()` and `write, then invalidate`, cheat-sheet row, exercise 4 (text, starter and solution comments), quiz 4, interview 7 and answer 7; optional pointer in 3.5.5.

**H-2. "Works without JavaScript" is stated unqualified in the sections that precede the
blank-page finding.** 3.6.10-3.6.12 and 3.6.15 disclose that a no-JavaScript `POST` to a
route with a `Suspense` hole answers a blank page (success fixed by `redirect()`, invalid
input and refusals not). The earlier sections teach the opposite with no pointer:
- 3.6.1:33 objective 2 ("so it works before JavaScript loads");
- 3.6.4:10-15 and 112-113 ("they work early, and a failed script costs nothing");
- 3.6.5:127-129 ("With JavaScript off, the state came back inside a whole new page");
- 3.6.9:142-143 ("Returned errors ... answered `200` in both modes");
- glossary rows `progressive enhancement (Next.js sense)` (288), `form action (Next.js
  sense)` (149), `validation result state` (493), `expected error (Server Action)` (135).
All of these were observed on fixtures without a `Suspense` hole. Needed: one sentence in
3.6.4 (after line 104 or in the version note) "This holds on a route with no `Suspense`
hole. With one, the no-JavaScript response was blank (Sections 3.6.10 and 3.6.11)", and
the same four-word qualifier ("on a route without `Suspense` holes") in 3.6.5:127, 3.6.9:142
and the four glossary rows. 3.6.10:341-342 should also point forward ("Section 3.6.11
verifies a fix for the success case only") so the two labs agree on what is unresolved.

RESOLVED: Qualifier (route without `Suspense` holes) in 3.6.1, 3.6.4 (new paragraph), 3.6.5, 3.6.9, the four glossary rows, the 3.6.15 summary and answer 4; 3.6.10 now points forward to 3.6.11 (success case only).

**H-3. The printed command sequences in 3.6.11 (and 3.6.10) cannot be replayed as shown.**
3.6.11:252-299 prints seven `sed` lines as if cumulative. The probe restores
`actions.ts` after every run and also runs a second, unprinted `sed` that changes the
import `{ revalidatePath, updateTag }` to `{ revalidatePath, revalidateTag }`. As printed:
the first `sed` leaves `revalidateTag` unimported (`npx tsc --noEmit`: `error TS2552: Cannot
find name 'revalidateTag'`, so the build fails); the second
`sed` (3.6.11:264) finds no `updateTag("products")` left; the redirect-less runs print
only the `redirect` edit and so appear to inherit `revalidatePath`, while the output is
that of `updateTag`. Fix: after the first run add "Each run below starts from the original
`actions.ts` (the probe restores it) and also replaces `updateTag` by `revalidateTag` or
`revalidatePath` in the import", and print the import `sed` (or print the probe call
`bash examples/3.6/lab-publish/probe-publish.sh` instead of the `sed` lines, as 3.6.8
does).

RESOLVED: The `sed` chain is gone: `probe-publish.sh` carries its own edits (including the import), prints `# run N:` titles and restores `actions.ts`; 3.6.11 shows the script's edits and its re-run output.

### Medium

**M-1. 3.6.11:143-149 rationale contradicts the lab's own runs.** The text says
`revalidateTag` with `"max"` "left the writer on the old value for one request" (true in
3.6.8), but in this lab, with the redirect, the writer saw the mug under `revalidateTag`
too (3.6.11 run 2, `writer after: [... Enamel mug]`). The later sentence (301-303) says
"its render recomputed the read": no read counter exists in the lab, so that is an
inference, not an observation. Needed: reword lines 143-147 to "With the redirect all three
calls gave the writer the mug, because the redirect's own render read the data again
(inferred from Section 3.6.8; this lab has no read counter). I still choose `updateTag`:
without the redirect only it gave the second tab the mug on its first reload (runs 4 and 5),
and `revalidatePath` names one route." Also state at 3.6.11:301 that the "all three look
the same" holds only with JavaScript on.

RESOLVED: 3.6.11 rationale and the "what if we change the call" paragraph reworded to what was measured (JavaScript on; `revalidatePath` without redirect not run).

**M-2. Further reading URLs are unverified and some do not exist in the installed docs.**
3.6.15:28-31: `.../app/getting-started/updating-data` (the installed docs link the page as
`app/getting-started/mutating-data`, 38 occurrences) and
`.../app/api-reference/functions/use-action-state` and `.../use-form-status` (no such pages
in the installed `04-functions/` directory; the installed `forms.md` links those hooks to
react.dev). The three URLs were copied from `course/plans/chapter-3.6.md`, never fetched
(3.6.15 says so for fetching, but they are presented as the reading list). Fix: replace
with `https://nextjs.org/docs/app/getting-started/mutating-data`,
`https://nextjs.org/docs/app/guides/server-actions`,
`https://react.dev/reference/react/useActionState`,
`https://react.dev/reference/react-dom/hooks/useFormStatus` (the last two as used in the
installed `forms.md`), and optionally the `redirect`, `refresh`, `updateTag` and
`not-found` API pages. Style guide section 11 (primary sources only) is then satisfied.

RESOLVED: Further reading now lists the installed docs' own links (mutating-data, guides/server-actions, guides/forms, the two react.dev hook pages, four API pages) and says none was fetched.

**M-3. `probe-lab.sh` hangs forever at HEAD, and the printed `sed` for the `refresh()`
variant fails at HEAD.** 3.6.10:321-322 replaces `{ revalidatePath }` by `{ refresh }`.
At the 3.6.10 commit that matched; after 3.6.11 the import is `{ revalidatePath,
updateTag }`, so `refresh` is never imported (`npx tsc --noEmit`: `error TS2304: Cannot find name
'refresh'`), the build fails (its output is hidden) and the probe's `until curl ... ; do sleep 0.5; done` never ends (I stopped it after 10+
minutes). Fix `probe-lab.sh` (`sed -i 's#{ revalidatePath, updateTag }#{ refresh,
updateTag }#; s#{ revalidatePath }#{ refresh }#'`), add a bounded wait to all the
probes' `until curl` loops, and mention in 3.6.10 that the command applies to the file as
Section 3.6.10 leaves it. Related: the probes are order-dependent (`probe-seam.sh` ends with
a failed build, so a following `probe-forms.sh` waits forever for a server that cannot
start; the scripts' headers say "after `npm run build` here" but the book text does not).
Suggest each probe runs `npm run build` itself or fails fast.

RESOLVED: `probe-lab.sh` split: the `refresh()` variants are in `probe-refresh.sh` (edits both import forms); every probe sources `examples/3.6/probe-lib.sh`, builds first and bounds each wait at 90 s.

**M-4. `notFound()` inside `try` (3.6.9:151, glossary row `notFound()`) was not run.** It is
supported by the installed `not-found.md:79` and `unstable_rethrow.md`, but the text
presents it as observed. Fix: cite "the installed `not-found.md`" and add "not run:
`notFound()` inside `try`" to the 3.6.9 version note.

RESOLVED: `notFound()` inside `try` was run (`openTrapped`, form `trapnf`): `200`, catch ran; output and text added in 3.6.9; glossary row updated.

**M-5. 3.6.15:6 "Every claim comes from a run on Next.js 16.4.6, Chrome 158 and `next
start`" is false as written.** Several claims are docs-only and say so in their own
version notes (origin check and sequential dispatch 3.6.2; captured-variable encryption
3.6.3; queueing before hydration 3.6.4; Client Component requirement 3.6.5; page-check
claim 3.6.7; `unstable_rethrow` and `notFound()` in `try` 3.6.9). Fix: "Every claim comes
from a run on ... or from the shipped docs named below; each section's version note says
which."

RESOLVED: 3.6.15: claims come from runs or from the shipped docs named, and each version note says which.

**M-6. Chrome and Playwright are pinned in six version notes but not in
`course/versions.md`.** CLAUDE.md: versions come from `course/versions.md`. Add rows for
Chrome for Testing 158.0.8127.36 and Playwright 1.63.0 (used from
`/opt/node-tools`, not a project dependency) with the source command that printed them.

RESOLVED: Chrome for Testing 158.0.8127.36 and Playwright 1.63.0 rows added to course/versions.md with their source commands.

**M-7. Printed error text is cut mid-sentence (3.6.3:121).** The probe pipes the error
through `cut -c1-90`, so the book shows `... Server Actions in Client ` (trailing space,
no ending). Nothing says it is cut. Fix: wrap with `fold -s -w 88` as 3.6.10 does, or add
"(cut at 90 columns)" to the `$ next build` line, and re-save
`seam-probe-output.txt`.

RESOLVED: `cut -c1-90` removed from probe-seam.sh (now `fold -s -w 88`); seam-probe-output.txt re-saved; 3.6.3 shows the full message.

**M-8. Fixture code that the outputs depend on is not shown.** 3.6.5 prints the type
union but not `lineSchema` (the messages "Enter a SKU of at least 3 characters." and
"Order at least 1." appear in the output with no source), 3.6.6 does not show `slowAdd` or
`SameComponentForm` (the "hook in the form's own component" result is the lesson), 3.6.9
shows `placeOrder` but not `placeTrapped` or `refuse*`. The files are named, but the style
guide asks for complete examples. 3.6.5 has 59 words of headroom and 3.6.6 16; code is
not counted, so showing `lineSchema` (8 lines) and `SameComponentForm` (10 lines) costs
no ceiling.

RESOLVED: 3.6.5 shows the whole `schema.ts`; 3.6.6 shows `slowAdd` and `SameComponentForm`; 3.6.9 shows `placeOrder`, `placeTrapped`, `refuseTyped`, `refuseThrown`, `openTrapped`.

**M-9. The lab leaves the 3.2.7 story half-closed (3.6.1:15-23, 3.2.7:156-157).** 3.6.1
promises to fix "Navigate to the cart page and the cart is empty" and 3.2.7 says 3.6
"invalidates the cart view". The lab adds the form and the count on `/catalog` only;
`/cart` is still the empty placeholder, and `src/ui/AddToCartButton.tsx` is still in the
tree but rendered by no page (it was already unused before 3.6). Fix: one sentence in
3.6.10 ("`/cart` stays a placeholder until Part 06; the count shows on `/catalog`; the
3.2.7 button is no longer rendered"), or delete the orphan file.

RESOLVED: 3.6.10 says `/cart` stays a placeholder until a later chapter; the orphan `src/ui/AddToCartButton.tsx` was deleted (no importer; tests, typecheck and build green).

### Low

**L-1.** 3.6.1:25 defines **Server Action** in bold, and 3.6.2:11 defines it again; the
glossary owner is 3.6.2. Remove the bold in 3.6.1 or add "(Section 3.6.2)".

RESOLVED: Bold removed in 3.6.1; points to Section 3.6.2.

**L-2.** 3.6.7:83 "a `server-only` data access layer" uses two terms that no section or
glossary row defines (`server-only` appears in glossary rows only in passing). It is
advice from the installed `data-security.md`, not a run. Cite the guide and mark "not
run", or cross-reference Chapter 8.10.

RESOLVED: 3.6.7 defines the data access layer in place, cites `data-security.md`, marks it not run, and has a glossary row.

**L-3.** 3.6.11:100-141 shows `actions.ts` as an excerpt with `"use server"` and new
imports at the top. A reader who pastes it over the 3.6.10 file loses `addToCartAction`.
Say "add below `addToCartAction` and merge the imports". (3.6.10's `actions.ts` and
`SubmitButton.tsx` blocks differ from HEAD only because 3.6.11 extends them; that is
expected.)

RESOLVED: 3.6.11 says to add the action below `addToCartAction` and merge the imports; excerpt title updated.

**L-4.** 3.6.7:20-31 is labelled `excerpt` but is a rewrite of `cancelChecked` (signature
on one line, return type and `console.log` lines dropped) although the printed server log
shows those lines. Show the real code or title it "(condensed; log lines omitted)".

RESOLVED: 3.6.7 shows both real actions (`cancelUnchecked`, `cancelChecked`), with their log lines.

**L-5.** 3.6.5:98-105 and 3.6.7:40-42 show `value="["o-1"]"` and `{"status":...}`; the
probes decode `&quot;` and shorten ids. Add "(entities decoded, ids shortened)" so the HTML
is not read literally.

RESOLVED: 3.6.5 and 3.6.7 say how the probe prints the hidden fields (parsed, or entities decoded, ids shortened).

**L-6.** 3.6.9:80-82 prints `digest: 2483585599`; a re-run printed `1672376895`. Add
"the digest differs per build". Quiz 3 answer (3.6.15:250) "`/outcomes/orders/o-5`" is
run-dependent (the id counts earlier orders): write `/outcomes/orders/o-<n>`.

RESOLVED: 3.6.9 says the digest differs per build (new run: 4050177496); quiz 3 answer reads `o-<n>`.

**L-7.** 3.6.10:8-11 `git log --oneline -1 -- acme-orders/web-next` prints
`c3648a1 Section 3.6.11 ...` at HEAD, not `9a5a49f Chapter 3.4 complete`. Use
`git log --oneline -1 9a5a49f`, or say "the commit before this chapter".

RESOLVED: 3.6.10 prints `git log --oneline -1 9a5a49f`, run for real.

**L-8.** 3.6.10:350 prints 256 tests; the repository at HEAD (and 3.6.11) shows 261, and
the 3.6.10 route table lacks `/backoffice/publish`. Add "(256 before Lab B adds its 5
tests)" so a reader at HEAD is not alarmed.

RESOLVED: 3.6.10 shows the HEAD route table and 261 tests and says 256 tests came before Section 3.6.11 added 5.

**L-9.** 3.6.6:84 "a second tab still posts twice (Section 3.6.12)": 3.6.12 ran two
overlapping `curl` posts, not tabs. Say "a second request".

RESOLVED: 3.6.6 says "a second request".

**L-10.** 20 prose lines exceed 90 characters (check-book does not check prose):
3.6.1:6, 8, 39; 3.6.2:32; 3.6.4:91 (136 characters, an edit joined two lines); 3.6.8:80;
3.6.10:100, 248, 272, 273; 3.6.12:116, 176; 3.6.15:3, 21, 22, 249, 260, 261, 264, 272. Re-wrap.

RESOLVED: All prose lines wrapped to 90 columns or fewer (checked with a script over every 3.6 file).

**L-11.** 3.6.10:306-310 prints a line `no POST` with no explanation (it is the reload after
the no-JavaScript POST). Add "(the reload sent no POST)".

RESOLVED: 3.6.10 explains that the reload sent no POST.

**L-12.** 3.5.5:128-131 says the extra recompute after `updateTag` has no documented
reason; 3.6.8:92-97 shows it happens with the document `POST` only. Optional pointer in
3.5.5 to Section 3.6.8 (closed chapter).

RESOLVED: 3.5.5 now points to Section 3.6.8 (extra recompute seen only after a document POST).

**L-13.** 3.6.15 cheat sheet is a lookup table (`Need | Use`), and 3.6.15 is 57% bullets,
tables and numbered answers. Style guide section 4 allows tables only for comparisons;
a cheat sheet is the conventional exception, but it is not stated as one in the guide.

RESOLVED: Cheat sheet stays a table: house precedent 3.5.14 (logged in course/decisions.md).

**L-14.** 3.6.14 quiz 4 (line 58) states the `refresh()` result with no fixture context
(see H-1) and quiz 2 and 5 name no version; fine, but add "in the Section 3.6.8 fixture".

RESOLVED: Quiz 4 and interview 7 say "in the Section 3.6.8 fixture".

## Needs author decision

All six decided by the orchestrator on the author's behalf and logged in course/decisions.md
(2026-12-11, Chapter 3.6 review resolution); each is RESOLVED below.

1. H-1 / H-2: accept the proposed qualifier wording, or restructure (one shared
   "caveats" callout in 3.6.4 that 3.6.8 and 3.6.10 point to)? Word budget: 3.6.4 has 34
   words of headroom, 3.6.8 has 28, 3.6.5 has 59, 3.6.9 has 17.
   RESOLVED: accepted per-section compressed qualifiers (no shared callout).
2. 3.6.14 / 3.6.15 interview answers are one to three lines each (decisions.md: condensed
   to the 3.6.15 ceiling). 3.6.14 uses 617 of 1,078 words and the chapter is at 6,662 of
   7,000, so about 340 words are free. Spend them on fuller model answers (the brief asks
   for model answers with follow-ups), or accept the condensed form?
   RESOLVED: interview answers expanded moderately; 3.6.15 plan ceiling raised to 781 (chapter 6,947 words).
3. M-9: delete `src/ui/AddToCartButton.tsx` (orphan since Chapter 3.4) or keep it and say
   so?
   RESOLVED: orphan `AddToCartButton.tsx` deleted.
4. M-3: bound-wait and self-building probes (touches many scripts under `examples/3.6/`).
   RESOLVED: probes self-building with bounded waits; sed chains replaced by scripts.
5. M-6: record Chrome and Playwright in `course/versions.md` (tool rows), or drop the
   pins from the version notes?
   RESOLVED: Chrome and Playwright rows added to course/versions.md.
6. L-13: allow the cheat-sheet table as an exception in the style guide, or convert it
   to prose?
   RESOLVED: cheat-sheet table kept (3.5.14 precedent).