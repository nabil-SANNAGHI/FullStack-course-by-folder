# Review — Chapter 3.11 Deployment, Self-Hosting & Production Security

Reviewed 2026-12-16 at HEAD 6154ffe (Next.js 16.4.6, Node.js 26.14.0, Docker 29.9.3,
Chrome for Testing 158.0.8127.36 through Playwright 1.63.0, curl 8.5.0). Reviewer edited
no book, code or course file and made no commit; this file is the only new file and is
untracked. Probes were re-run in a scratch copy of `examples/3.11/deploy-app` outside the
working tree (sources copied with `tar --exclude=./node_modules`, `node_modules` hard-linked
with `cp -al`, 24 entries, no doubled `node_modules`; ports 3541 to 3543; each server in its
own process group, killed by pid; no `pkill`; no Docker daemon was started). The Docker
probes were not re-run: their saved outputs were checked line by line against the book
instead (check 1). The scratch tree was deleted at the end.

Verdict: ready after fixes. The evidence base is mostly sound: every result line of every
`text` block is a line of a saved output file (check 1), all lab files equal the book,
all gates pass (306 tests), and the carried-gap list is stated as "not run" almost
everywhere. What is open: the chapter's central teaching in 3.11.4, "a read in a
prerendered render is frozen at build", is true only of the HTML markup. The same
response carries the run-time value in its RSC payload, and real Chrome shows the
run-time value after a hydration error (H-1). The exercise and the answer key rest on the
same HTML-only reading and cite a passage of 3.11.4 that does not exist (H-2). Then ten
smaller claims the book's own runs contradict or cannot back (a table that contradicts its
text, an unprinted nonce recipe whose `'strict-dynamic'` is listed as "not run", an
undisclosed disagreement with the shipped nginx advice, "no build tools" where the run
shows npm in the base image) and terms or code the reader cannot follow (`tmpfs`, `ARG`,
an untitled block).

Counts: High 2, Medium 12, Low 14 (28 findings), 3 items for author decision.

Before 3.11 is marked complete: H-1, H-2, M-1 to M-5, M-12 (claims the book contradicts or
cannot back). Nothing in this chapter blocks Part 03 from closing once those are fixed.

Word budget: `node scripts/word-count.mjs` gives 6,466 prose words for 3.11 (cap 7,000,
534 free). Every fix below is word-neutral or net-negative, and each carries a "Words:"
line; the net of all suggested edits is about minus 60 (see "Resolution of the word
budget"). Nothing needs a new budget.

## Checks run and results

1. Pasted outputs against saved files. A script took every line of every `text` block of
   the 15 sections (normalised whitespace) and looked it up in all saved `*.txt` files
   under `examples/3.11/` (`probe-*-output.txt`, `exercises-output.txt`,
   `lab/*-output.txt`, `versions-output.txt`). Result: 0 result lines missing in 3.11.1 to
   3.11.6, 3.11.8, 3.11.9, 3.11.11, 3.11.13, 3.11.14. Not found as lines, with the reason:
   3.11.7:35-44 (the five `csp.mjs` summary lines are a reformatting of the saved
   `/catalog ... violations=` lines; every number was compared: 26/14/0, 12, 0, 14, 14
   info, 8 integrity, 14; the "10 to 14 violations" on the other three pages are 14, 11,
   10 in the saved file), 3.11.10:56-63 (the `.dockerignore` file, equal to the file),
   3.11.12:100-103 (same reformatting of the `csp.mjs` line, numbers equal), 3.11.15:15-29
   (the cheat sheet). Numbers in prose: 3.11.3:166-175 (1,158 MB, 415 MB, 47.7 MB, 0.7 s,
   0.2 s, 10.1 s against 18.4 s), 3.11.9:93-105, 3.11.10:256-264 and 3.11.11:296-310 equal
   the saved files. Not found anywhere: 3.11.12:61 "49 under the fixture's `variants/`"
   (M-9). The `$` command lines were read against the probe scripts; the first `$ bash
   examples/3.11/probe-lab-a.sh` line the text promises is not in the printed block
   (M-10). The two runs of each probe (`-run1.txt` and final) differ only in build seconds,
   `docker stats` memory, pids, times and hash-named IDs (checked with `diff`; the saved
   lab-a output differs by 0.1 s).
2. Probes re-run in the scratch copy (three of the five allowed, see "Probes re-run").
3. Gates (HEAD, Node.js 26.14.0): `node scripts/check-book.mjs` 475 files, no problems;
   `node scripts/check-refs.mjs` 2,981 references, 0 broken, 130 forward (3.11 points to
   Chapters 4.11, 8.3, 8.11, 9.3: expected); `npm run typecheck:examples` ok (both
   tsconfigs); in `acme-orders`: `npm run typecheck` ok, `npm test` 306 pass / 0 fail (299
   plus the 7 in `test/security.test.mts`; the book says 299 after Lab A and 306 after Lab
   B), `npm run build:web-next` ok (`▲ Next.js 16.4.6 (Turbopack)`, `ƒ Proxy (Middleware)`).
   `git status` clean after all of it. `site` `npm test` was not run (no book convention
   changed).
4. Code. Every code block has a language tag. Blocks without a title comment:
   3.11.4:18 (M-8), 3.11.10:104 and :115 (command blocks), 3.11.12 three `diff` blocks;
   3.11.10:66 puts a shebang before the title (L-6). All `// file:` blocks equal their
   files (script: Dockerfile, `paymentKey.ts`, `Badge.tsx`, taint `page.tsx`, `env.ts`,
   `instrumentation.ts`, `headers.ts`, lab `env.ts`, `serverEnv.ts`, `instrumentation.ts`,
   `security.test.mts`, `probe.sh`, `.dockerignore`: SAME); the `(excerpt)` blocks occur
   in their files except 3.11.11:121 (`// ...`, L-6). No code line is over 90 characters
   (check-book). Prose lines over 90 characters: 12 (L-1). `.cjs` and `.mjs` fixtures are
   not strict TypeScript (precedent, no finding). The lab's `src/config/env.ts` uses
   `superRefine` with `ctx.addIssue({ code: "custom" ... })`, which type-checks under Zod
   4.6.7.
5. Behavioural claims against the shipped docs, in
   `acme-orders/web-next/node_modules/next/dist/docs/01-app/`: `output.md:49` ("should
   ideally be handled by a CDN": agrees with 3.11.2:64-65); `environment-variables.md:266-282`
   (load order and `NODE_ENV` test: agrees with 3.11.4:15-16), `:166` and `:208-214`
   (inlining, `connection()`: agree); `taint.md:14, 53-55` (copy and derived values,
   `process.env` object only: agrees with 3.11.5:184-186); `instrumentation.md:18` ("must
   complete before the server is ready": reported against the run in 3.11.5:179-182,
   both sides stated); `headers.md:47` (last wins: agrees with 3.11.6:14);
   `poweredByHeader.md` (agrees); `content-security-policy.md:38` (nonces need dynamic
   rendering: agrees with 3.11.7:49-52); `cacheMaxMemorySize.md:8, 31-34` and
   `cacheHandlers.md:24, 66, 311-317` (agree with 3.11.8); `deploymentId.md` (header,
   mismatch triggers a hard navigation in the client: agrees with 3.11.9:97-98);
   `cdn-caching.md:77` ("a 307 redirect to the URL with the correct hash": agrees with
   3.11.9:96-98, the claim is right); `compress.md:11` and `self-hosting.md:213-232`
   (nginx: "you will need to configure it to disable buffering": DISAGREES with the
   default-nginx run of 3.11.9:100, undisclosed, M-5). All further-reading paths in
   3.11.15:41-45 exist.
6. Length. Prose words by my own count (headings and callouts included) against the plan
   target: 3.11.1 276/260, .2 497/500, .3 471/480, .4 429/440, .5 472/470, .6 383/430,
   .7 523/510, .8 445/450, .9 447/450, .10 449/450, .11 463/460, .12 299/300, .13 195/190,
   .14 436/440, .15 790/680. Script total 6,466 of the 7,000 cap and the 6,510 plan
   (-0.7%). 3.11.15 is 16% over its target (the answer key; precedent 3.10.15). Every other
   section is within +10%.
7. Anatomy: why (3.11.1: questions, not an incident, as the plan says), objectives,
   prerequisites, eight core sections, two labs, clinic (4 cases), 6 exercises in three
   tiers (two each), 12 interview and 9 quiz questions with no answers, summary, cheat sheet,
   further reading, answer key. Complete and in order. Teaching steps: all core sections
   have motivation, intuition, definition, run, variations; step 7 (broken code, symptom,
   diagnosis, fix) is one "Mistakes:" sentence in 3.11.2 to 3.11.9 (accepted for 3.10, L-14
   there) and a full walkthrough in the clinic. Step 5 (walkthrough of the code) is thin for
   the Dockerfile (M-7). Lists and tables: 22% in 3.11.1, 11% in 3.11.7 (the table), 14% in
   3.11.12, 21% in 3.11.14, 36% in 3.11.15 (answer key, see L-9); the others 0%.
8. Answer key against the sections and `course/decisions.md` ("3.11.14 intended answers"):
   all 21 answers equal the entry and the saved outputs on every number. Differences:
   answer 1 drops the entry's "(the HTML only: no browser opened)" and does not answer the
   follow-up about who serves `.next/static`; answer 4 drops "Say HTML body only; the RSC
   payload was not measured here" (H-2); answer 3 says "no build tools" (M-4); answer 9
   drops "cost of per-request rendering not measured" (the summary and caveats keep it).
   Exercise solution 1 cites "Section 3.11.4" for a fact 3.11.4 does not state (H-2).
9. Exercises, per `exercises-output.txt`: ex-env starter `build-a`/FAIL then `run-b`/PASS
   (HTML body only, H-2); ex-trace 3 then 1 data files; ex-headers tests 1 of 3, then 3
   of 3 and the header printed; ex-secret build passed, then FAILED naming `server-only`;
   ex-cache 3 stamps, then 1; ex-ignore 360.54 MB present, then 4.40 kB absent; `changed
   files: 0`. Every number in 3.11.15:52-64 is in that file.
10. Lab files against the lab text: `acme-orders/web-next/Dockerfile`, `.dockerignore`,
    `scripts/probe.sh`, `src/security/headers.ts`, `src/config/env.ts`,
    `src/config/serverEnv.ts`, `instrumentation.ts`, `test/security.test.mts` equal the
    blocks; `next.config.ts` has `output: "standalone"`, `poweredByHeader: false` and
    `headers()` through `securityHeaders`; `tsconfig.json` has `allowImportingTsExtensions`.
    `git diff HEAD~20 --stat -- acme-orders` shows exactly these 10 files, no
    `package.json` change. The saved `lab-a-gates-output.txt` says 299 (the Lab A state);
    a reader who runs it after Lab B gets 306 (L-12).
11. Version boxes against `course/versions.md`: 3.11.1:3-9 lists Next.js 16.4.6, React
    19.3.1, TypeScript 6.0.3, Node.js 26.14.0, Docker Engine and CLI 29.9.3, buildx 0.39.0,
    `node:26.14.0-bookworm-slim`, nginx 1.30.9, Chrome 158.0.8127.36, Playwright 1.63.0 and
    curl 8.5.0: all equal the rows (lines 9-13, 168-169, 179, 220-223). The digest rows are
    in `versions.md` and `versions-output.txt` (printed by the commands the rows name) and
    are not repeated in the box (acceptable). The other boxes name versions already given;
    3.11.2:225-228 names Next.js, Node.js and the machine.
12. Term ownership: the Part 03 plan owns self-hosting, container build, security headers
    and secrets here; all four have glossary rows (`self-hosting`, `container build`,
    `security header`, `secret (Next.js sense)`, `server-only import`), as do all the
    plan's amendment terms: image, container, layer (image), layer cache, multi-stage
    build, build stage, build context, `.dockerignore`, `NEXT_PUBLIC_ variable`,
    build-time and run-time configuration, environment variable, taint, `register`, fail
    fast, HSTS, `headers()`, `poweredByHeader`, CSP, nonce, `'unsafe-inline'`, report-only
    mode, `cacheMaxMemorySize`, `cacheHandlers`, cache handler, soft tag, build ID,
    deployment ID, version skew, reverse proxy, Server Actions encryption key, smoke
    script. `data access layer` stays the 3.6.7 row (decisions.md, 3.11.5 item 1: right).
    No glossary row for SRI (defined inline at 3.11.7:55), rolling deploy (inline at
    3.11.9:3), `outputFileTracingIncludes/Excludes` (named in 3.11.2), `'strict-dynamic'`
    (never defined, M-3); `tmpfs mount` is a row of 3.11.12, after its first use (M-6).
13. Reader text that says "the plan" or "Part plan": none (grep for plan, writer,
    reviewer, decisions.md, progress log in `book/03-nextjs/3.11.*`: 0 hits).
14. Sandbox honesty: the Docker daemon started by hand and the base image through `ARG
    BASE_IMAGE` are stated in 3.11.1:8-9, 3.11.3:176-177 and :191-196, 3.11.10:279-281 and
    GUIDE.md:139-148; the "sandbox only" lines in the output blocks are labelled. No
    finding.
15. Carried-gap list (plan lines 298-305), each against the text: HSTS in browsers: "I ran no
    browser" 3.11.6:96-97, box :106, 3.11.15:34 (the two-year consequence at :100-101 is
    not hedged, M-12); Kubernetes rollout, "Failed to find Server Action", `after()` on
    `SIGTERM`: 3.11.9:115-118 and 3.11.15:36-37; `sharp` memory and graceful shutdown: no
    claim made (the `memory:` lines of 3.11.3:64 and :96 are printed without comment,
    L-10); Redis, `refreshTags` against a real store: 3.11.8:106-107 and box :120-121;
    rootless, ARM, Windows: 3.11.3:194; taint beyond one value: 3.11.5:184-186 ("I ran one
    value", "I did not run that"); SRI interactivity: run, 3.11.7:55-57 (click did
    nothing); Windows junction note: not mentioned. All stated; one gap in wording
    (M-12).

## Probes re-run (scratch copy, outside the repository)

1. ex-env and the RSC payload (the known issue (a)), port 3541. Built the `env` variant
   plus the `ex-env` starter with `GREETING=build-a NEXT_PUBLIC_LABEL=label-a`, copied the
   standalone folder, `public` and `.next/static`, started `GREETING=run-b node server.js`.
   `curl` of `/ex-env`: the markup has `<p>greeting: build-a</p>` once, and the same
   document holds `run-b` twice, inside the `self.__next_f.push` Flight data:
   `{"children":"greeting: run-b"}`. `/env-probe`: markup `build: build-a` and
   `public: label-a`; the Flight data holds `"children":"build: run-b"` (twice) and
   `request: run-b`; `build-a` occurs once in the whole document. A raw RSC request
   (`RSC: 1`) without the right `_rsc` hash gets the `307` to `?_rsc`, which agrees
   3.11.9. Real Chrome 158 through Playwright (`/opt/node-tools/node_modules/playwright`,
   `/usr/bin/google-chrome`, `networkidle` plus 1.5 s): `/ex-env` shows `["greeting:
   run-b"]` and `/env-probe` shows `["build: run-b","public: label-a","request: run-b"]`;
   the page raises `Minified React error #418` (hydration text mismatch) in both. So the
   "frozen at build" `build:` line is `build-a` in the markup (curl, crawlers, the first
   paint, a browser with JavaScript off) and `run-b` after hydration in a browser. The
   starter of Exercise 1 therefore "passes" in Chrome and "fails" only against the HTML
   body. `label-a` stays `label-a` everywhere (a client constant). Server stopped by pid;
   port 3541 free.
2. 3.11.5's plain `process.env` Client Component (known issue (b)), port 3542. Built the
   `plain` variant with `PAYMENT_KEY=sk_fake_key_0002`, started the standalone folder
   WITHOUT the variable: the HTML still holds `key: sk_fake_key_0002` (1 occurrence), so the
   value is the build's, frozen into the prerendered page and served to every visitor;
   Chrome raised the same React error #418 on the page. The saved probe started `next
   start` with the variable set, so the saved run cannot tell a frozen build value from a
   live one; this run can. Server stopped by pid.
3. `register` that throws (known issue (j)), port 3543, `secrets/fail` variant, no
   variables: the log prints `✓ Ready in 0ms` first, then `Failed to prepare server Error:
   An error occurred while loading instrumentation hook: Invalid environment:
   SESSION_SECRET, PAYMENT_KEY` twice and `⨯ Failed to preload entries`; the process is
   alive after 6 s and after 15 s; `/api/health`, `/catalog` and `/` all answer 500 (the
   book says health only: L-5). Reproduces 3.11.5 and 3.11.11. Server stopped by pid.

Not re-run: the Docker probes (daemon needed), nginx (Docker image), Playwright CSP probe
(saved output checked), HSTS, deployment mismatch in a browser.

## Findings

Severity: High = a claim a reader would act on is contradicted by the book's own evidence,
the source or the shipped docs; Medium = unsupported, overstated, misleading, a rule broken,
or a printed command that cannot be typed as shown; fix before close; Low = polish. Lines
are file lines (not chapter-relative).

### High

**H-1. 3.11.4:94-100 (and 3.11.15:7-8, :21-22, :74-75; glossary rows `build-time and
run-time configuration`, `NEXT_PUBLIC_ variable`; 3.11.14:17-18) teach "a read in a
prerendered render is frozen" as the rule, from an HTML-body-only measurement.** The text
says the line read while prerendering "said `build-a` in both runs", that "a read in a
prerendered render is frozen" and (3.11.15:7-8) that "variables read while prerendering
follow the build". Probe 1 above: the same HTTP response carries `build: run-b` in its
embedded RSC (Flight) payload, and Chrome 158 shows `build: run-b` after a hydration
error (React #418) for both the exercise's starter page and the section's own
`env-probe`. What is true: the prerendered HTML markup is frozen; the payload React hydrates
from is not, and a browser user sees the run-time value after the flash of the build one. The
saved `probe-env.sh` measures only `grep -o '<p>...'` on the markup (`lines()`), and the
decisions entry for 3.11.13 (item 2) records that "a headless Chrome page showed the
run-time value (one run, not saved)" and "no side taken", but 3.11.4 never says so. A
reader who builds the chapter's rule into a deploy ("freeze the API URL at build with a
server read") ships a page that flashes the old value and logs a hydration error.
Suggested fix: restate the rule in 3.11.4 as the measured one, in two sentences: "the
markup (what `curl` and a crawler get) keeps the build's value; the RSC payload in the
same response held the run-time value, and Chrome showed `run-b` after a hydration error,
so do not rely on a prerendered read being frozen; read run-time values after
`connection()`". Say it once in the summary and cheat sheet, and replace the
`build: build-a twice` examples with "in the markup". Save the browser run (a new probe
`probe-env-browser.sh` with the three `curl` counts above and the Playwright line,
two runs) so the sentence is backed by a saved file, as the book's rule requires. Update
the two glossary rows and Q4's follow-up ("which line said `build-a` in markup in both
runs").
Words: about 0 (replace the two sentences at 3.11.4:94-98 and 97-98, about 60 words, by
about 70; cut 3.11.4:112-114 "Mistakes" duplicate of the point, minus 25; 3.11.15:7-8 stays
the same length). Net: minus 15.

**H-2. 3.11.13 and 3.11.15:52-54, :74-75: the exercise teaches the HTML-only reading and the
answer key contradicts itself and cites a passage that does not exist.** Exercise 1 asks
the reader to "show the `GREETING` of the running server, not of the build"; its check
`check-env.mjs` reads the markup only, so the starter "fails" and the solution "passes",
while in Chrome the starter already shows `run-b` (probe 1). The version box says only
"`ex-env` reads the HTML body, not a browser", without saying what a browser shows.
3.11.15:52-54 then says "in the starter's run the RSC payload of the same response held
the run-time value (Section 3.11.4)": 3.11.4 states no such thing (dangling reference to
text that is not there), and interview answer 4 (3.11.15:74-75) says "prerendered reads
follow the build (`build: build-a` twice)" with no hedge, although the decisions entry for
3.11.14 required "Say HTML body only; the RSC payload was not measured here" (and answer 1
lost "the HTML only: no browser opened"). So the key says both things. Suggested fix: (1)
reword the exercise to what the check measures ("so that the first HTML response carries the
run-time value"), fix the box to "the starter shows `run-b` in Chrome after a hydration
error; the check reads the HTML", (2) point 3.11.15:54 at the sentence H-1 adds to
3.11.4, (3) restore "HTML markup" in answers 1 and 4.
Words: about 0 (exercise sentence plus 12, box plus 6; answer 4 plus 6; delete the
3.11.15:53-54 sentence, minus 30). Net: minus 6.

### Medium

**M-1. 3.11.5:175-177 states the plain `process.env` case as a browser fact and not plainly
as a leak.** "The chunk reads the browser's empty `process.env`" is an inference from one
`grep` (`env.PAYMENT_KEY??"unset"` in `.next/static`) and "I did not run a browser"
follows two sentences later; the plan's "reads empty" is what the text repeats. Then
"but ... put the key into the prerendered page: the served HTML held `sk_fake_key_0002`"
never says the consequence: every visitor to the page receives the key, with no build
warning, and at the value the BUILD saw (probe 2: still in the HTML when the server starts
without the variable). The saved run started `next start` with the variable set, so it
cannot show that. Suggested fix: "A plain `process.env.PAYMENT_KEY` in a Client Component
is a leak: the server render wrote the key into the prerendered HTML, so every visitor
gets it, and the build says nothing (the browser chunk holds no key; I did not run a
browser to see what it shows). Started without the variable, the page still held the
build's value (a second, unsaved run)": save that second run in `probe-secrets.sh`.
Words: plus 20 and minus 20 (drop "The chunk reads the browser's empty `process.env`" and
the 3.11.5:187 over-long line L-1). Net: 0.

**M-2. 3.11.7:73 table cell "Nonce in Proxy | Prerender kept: no (run: page dead)"
contradicts the text and the run.** 3.11.7:47-48 says "the routes stayed prerendered
(`◐`)" and the saved output shows `◐ /catalog` for the nonce variant. What failed was the
shell's scripts without a nonce, not the prerender. The table also gives "`'self'`, SRI |
Inline script: blocked, page dead" for a row whose run is `'self'` alone and SRI alone.
Suggested fix: column "Page works in Chrome 158" with "no / yes / no", and keep
"Prerender kept" only if it reads "yes (routes stayed ◐)" for all three rows, adding what
the nonce row costs per the shipped guide (dynamic rendering).
Words: 0.

**M-3. 3.11.7: the central failing experiment's code is never shown, and `'strict-dynamic'`
is listed "Not run" although the run used it.** The shipped Proxy recipe in
`variants/csp/ns/proxy.ts:31` is `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`
(and `style-src 'nonce-..'`); 3.11.7:80 and 3.11.15:35 say `'strict-dynamic'` was "not
run"; the keyword is nowhere defined (the plan put it in the CSP glossary row; the row
does not define it). The text never prints the nonce policy, so the reader cannot tell
what "the shipped recipe" was. Suggested fix: print the five lines of the nonce policy as
an excerpt (code words, not prose), say in one clause what `'strict-dynamic'` does ("trusts
scripts that a nonced script loads") and say the run included it; delete it from "Not
run" in 3.11.7:80 and 3.11.15:35.
Words: plus 25 (prose) minus 25 (3.11.7:61-69, the sentence "reading `'unsafe-inline'` as
..." repeated in the table row and L-4). Net: 0.

**M-4. 3.11.3:166-167 and :33, 3.11.15:72 say the last stage drops npm and "build tools";
the run shows npm in the base image.** "The one-stage image ... keeps `npm`, the sources and
all development dependencies", and the Dockerfile comment "the standalone folder and
nothing else" imply the runner has none of them. `versions-output.txt` prints `npm -v`
`11.21.3` for `node:26.14.0-bookworm-slim`, the base of the `runner` stage. What the
three-stage image drops is the sources, `devDependencies` and the build output of the
`deps` and `build` stages. Answer 3 (3.11.15:72) repeats "no build tools". Suggested fix:
"keeps the sources and all development dependencies" (delete "npm" there; the base image
has npm in both), comment "the standalone folder, `.next/static` and `public`, on the base
image", answer 3 "no sources or dev dependencies".
Words: minus 8.

**M-5. 3.11.9:100-105 reports that a default nginx buffered nothing and does not say this
disagrees with the shipped guide.** `self-hosting.md:213`: "If you are using nginx or a
similar proxy, you will need to configure it to disable buffering to enable streaming."
The run: nginx 1.30.9 with defaults, and with `proxy_buffering off`, passed the five-tick
stream with 0.3 s steps; only `gzip on` with `compress: false` held it (1.211 s). The
chapter's rule for runs that contradict the shipped docs is to report both. 3.11.9 reports
the observation and silently drops the doc's claim; the `X-Accel-Buffering` advice is shown
to help only in the `gzip` case, which the doc does not mention. Answer 12 ("Buffering.")
and the section title suggest the doc's general claim. Suggested fix: one sentence: "The
shipped guide says nginx must be configured not to buffer; with defaults, this stream was
not buffered; only `gzip on` over an uncompressed upstream held it. I ran one route and one
nginx version."
Words: plus 40; cut 3.11.9:106-112 ("Mistakes ... Never log the key" repeated advice,
minus 45). Net: minus 5.

**M-6. `tmpfs` is used before it is defined.** First use: 3.11.3:144 (block) and :184-185
("until two `tmpfs` mounts gave the server writable cache folders"); 3.11.10:262 ("the two
`tmpfs` mounts of Section 3.11.3"); definition: 3.11.12:42 ("A **tmpfs mount** is a
writable, memory-backed folder"), glossary row of 3.11.12. Rule: never use a term before it
is defined or cross-referenced. Suggested fix: move the 12-word definition to 3.11.3:184
and keep 3.11.12:42 as "(Section 3.11.3)"; glossary row to 3.11.3.
Words: 0 (moved).

**M-7. Dockerfile terms used without definition and the Dockerfile not walked through
(step 5).** 3.11.3 defines image, layer, stage and build context, but never says what
`FROM`, `WORKDIR`, `COPY --from`, `--chown`, `ENV`, `USER`, `EXPOSE` and `CMD` do, nor
what `ARG` is, although the file uses `ARG` twice (3.11.3:17-18) and 3.11.4:107 says "A
build `ARG` is not a secret" and "the BuildKit `--mount=type=secret`" (BuildKit is only a
name in 3.11.1:5). The reader is told to read a 27-line file whose line-by-line meaning is
only implicit in the output. Also "Docker" and `docker build`/`docker run` are never
introduced. Suggested fix: after the Dockerfile, one paragraph of about 60 words walking it
stage by stage (what each instruction contributes to the image), a one-sentence definition
of `ARG` (a build-time variable, visible in `docker history`) in 3.11.3 and "BuildKit, the
build engine of `docker build`" in 3.11.4:107-108.
Words: plus 80; offset by cutting 3.11.3:12-13, 3.11.3:175-177 (the egress-proxy
sentence repeats the version box, minus 40) and 3.11.4:13-16 (the load-order sentence
restates the shipped doc line for line, minus 45; a one-clause pointer remains). Net: minus
5.

**M-8. 3.11.4:18-45 the `tsx` block has no title comment and is not complete.** The style
guide (section 8) requires a first-line `// file:` comment and complete code. The block is
`variants/env/app/env-probe/page.tsx`, imports `./PublicLabel`, which is not printed, so the
`public: label-a` line of the output cannot be reproduced from the page. Suggested fix: add
`// file: examples/3.11/deploy-app/variants/env/app/env-probe/page.tsx` and print the
seven-line `PublicLabel.tsx` (a Client Component reading
`process.env.NEXT_PUBLIC_LABEL`).
Words: 0 (code only).

**M-9. 3.11.12:60-62, :95-104: an unsaved number, an unexplained difference with 3.11.2, and
a missing diff.** "241 trace entries (49 under the fixture's `variants/`)": 49 is in no
saved file; 241 minus 49 is 192, not the 198 that 3.11.2:212 prints for the same warning,
and the text does not say why the two builds differ (the clinic builds the fixture with
`variants/` in the project). The clinic's saved output has the nonce `diff -u` (lines 78-92
of `probe-clinic-output.txt`) and the case-4 fix as a diff, but the book prints only the
result lines for case 4, so the reader sees neither the broken code nor the fix (the plan:
"fixes as diffs"; the anatomy: broken code, symptoms, diagnosis, fix). Suggested fix: delete
"(49 under the fixture's `variants/`)" and write "the fixture's `variants/` folder adds
files, so 241 here against 198 in 3.11.2"; print the saved `diff -u` of case 4 (about 12
code lines) or say "see `examples/3.11/clinic/`".
Words: minus 5 (prose); plus 12 code lines (not counted).

**M-10. 3.11.10:124 "Only the first `$ bash ...` line is typed, from the repository root",
but the block that follows (3.11.10:128-162) has no such line.** The printed block starts
at `machine:`; the command (`bash examples/3.11/probe-lab-a.sh`) is only in the version box
(:281). A reader cannot type what is not printed. Suggested fix: first line of the block
`$ bash examples/3.11/probe-lab-a.sh` (the convention of 3.8 to 3.10) and, in the text,
"the probe runs both builds".
Words: minus 5.

**M-11. 3.11.8:31-33 claims the excerpt obeys three rules, two of which are in code the book
does not show.** "The excerpt obeys the shipped rules: read the stream once, return
`undefined` on a miss (in `get`), and wrap stored bytes in a new stream on every hit." The
excerpt printed (3.11.8:21-29) is `set` only; the `get` it refers to is in
`file-handler.cjs`, not in the book. The plan said to print the handler once (about 45
lines). The exercise solution (`solutions/ex-cache/handler.cjs`, 3.11.15:63-64) shows the
`get` shape, but 3.11.8 sits before it. Suggested fix: print `get` with `set` in the excerpt
(about 14 code lines), or say "the `get` in the fixture does the other two; see the file".
Words: 0 (code) or minus 15 (the second option).

**M-12. Claims stated as fact that no run backs and that carry no hedge.** (1) 3.11.3:187
"slim Debian lacks `ps` and `curl`": only `ps` was run (3.11.3:94-95); `curl` was not (the
health check used `node -e fetch`). (2) 3.11.7:53 "browsers hide the `nonce` attribute once
a script is parsed": Chrome 158 only (the saved run shows `nonce=0` in the DOM against 14
in the HTML); glossary row `nonce` repeats it. (3) 3.11.6:99-101 "`includeSubDomains` ...
locks visitors out of one that does not [serve HTTPS]" and "a two-year `max-age` on a
staging host, which browsers remember for two years": HSTS in a browser "I ran no browser"
(3.11.6:96-97) is stated one paragraph earlier, but these two clauses are not hedged.
(4) 3.11.9:109-111 "a deployment ID costs a full reload at a mismatch, losing component
state": the box (3.11.9:117) lists "a browser reload on mismatch" as not run, and "losing
component state" is in no doc passage read (`deploymentId.md` says full reload). (5)
3.11.6:10 "`X-Frame-Options: DENY` (never display this page in a frame, against
clickjacking)": the header was not tested in a browser and "clickjacking" is not defined
(Chapter 8.3 is cited for the attacks at :11). Suggested fix: add "(spec, not run)" or "the
shipped doc says" to each, delete "losing component state", write "a browser refuses to
frame the page (not run)".
Words: plus 25; cut 3.11.6:12-13 (the `Permissions-Policy` forward pointer, a sentence
already in 3.11.13, minus 30). Net: minus 5.

### Low

**L-1. Prose lines over 90 characters (12):** 3.11.1:8 (91) and :29 (100); 3.11.4:7 (111);
3.11.5:187 (114, an unwrapped sentence); 3.11.6:12 (91) and :13 (103); 3.11.9:111 (96);
3.11.14:32 (116); 3.11.15:12 (103), :75 (95), :84 (92), :86 (92). Re-wrap at 88. Words: 0.

**L-2. 3.11.1:32-34 prerequisite references.** "Section 3.5.7 (the static shell)": the
static shell is 3.4.7 (3.5.7 is blocking prerender); "Section 3.7.5 (`/api/health`)": the
health route is 3.7.10 (3.7.5 teaches `connection()`). Words: 0.

**L-3. 3.11.12:106-107 "**Not run:** a `.env.local` copied into the image by a `COPY . .`
without `.dockerignore`; see Section 3.11.3."** 3.11.3:116-124 ran exactly that (`cat
/ctx/.env.local` printed `KEY=s3cret`). Say "Not repeated here: run in Section 3.11.3".
Words: 0.

**L-4. Overstatements.** 3.11.2:14 "copies exactly those files" (then the computed-path case
copies the project); 3.11.7:51 "rendering every page per request" (the guide says pages
that need the nonce); 3.11.15:25 cheat sheet "`headers()` reaches all nine responses"
(nine kinds checked); 3.11.10:112-113 "`probe.sh` cannot tell the two apart" (it cannot tell
the user or read-only root apart). Replace with "the traced files", "each page that must
carry a nonce", "all nine kinds checked", "does not check". Words: 0.

**L-5. 3.11.5:179-182 and 3.11.11:306-307 report health 500 only; probe 3 shows every route
answers 500 (`/`, `/catalog`) and that `✓ Ready` is printed before the failure.** A reader
who watches the banner thinks the server started. Add "and so did `/catalog`; the log
printed `Ready` first". Words: plus 12, minus 12 (L-1 re-wrap tail). Net: 0.

**L-6. Format.** 3.11.6:17, :38, :16 and others use `// file: ... (excerpt)` where the
style guide says `// excerpt:`; 3.11.10:66 has a shebang before the title comment (3.11.10:67
is the title: acceptable for a script, note it); 3.11.11:121 uses `// ...` inside a block
(a placeholder, style 8); `.dockerignore` in `acme-orders/web-next` lists `variants`, a
folder that exists only in the fixture. Words: 0.

**L-7. Glossary.** No rows for SRI, rolling deploy, `outputFileTracingExcludes`, or
`'strict-dynamic'`; update the two H-1 rows; `tmpfs mount` to 3.11.3 (M-6); the `nonce`
row's "Browsers hide the attribute" to "Chrome 158 hides" (M-12). Words: 0 (glossary is not
chapter prose).

**L-8. 3.11.15 answer key details.** Answer 1 does not answer its own follow-up ("what does
that say about who serves `.next/static`": the shipped doc says a CDN should); answer 7
cites 3.11.5 and 3.11.11 but not that every route answered 500 (L-5). Words: plus 10.

**L-9. 3.11.15 is 36% list lines (answer key).** The style rule excepts further reading
only; 3.10.15 and 3.9.15 set the precedent for answer keys (no finding there). Noted for
the author (decision 3).

**L-10. 3.11.3:64 and :96 print `memory: 84.25MiB` and `82.04MiB` for the one-stage and
three-stage images with no comment.** The plan lists memory as unverified and decisions.md
(3.11.3 item 3) says the book makes no memory claim. Printing the lines invites the
inference. Delete the two lines from the block (they are in the saved file) or add "no memory
claim: one container, one reading". Words: 0 or plus 12.

**L-11. 3.11.12:76 `tsconfig.tsbuildinfo` appears in the "standalone top level" listing**
without comment (an artefact of the fixture's earlier `tsc`, not of the app). Add "(the
fixture's `tsc` cache)" or rerun after deleting it. Words: plus 5.

**L-12. 3.11.10:268-269 and `lab-a-gates-output.txt` say 299.** True at the Lab A state; a
reader who has finished Lab B gets 306. The 3.10 fix (the Lab A test file of that commit
put back for one run) was not needed here because no test file is added in Lab A, but
say "299 before Lab B adds seven". Words: plus 5.

**L-13. 3.11.8:41-96 port labels and two byte counts.** The default-handler block labels A
(3510) and B (3511), the file-handler block A (3511) and B (3512) (equal to the saved
file; the plan said 3511/3512 throughout). `set 174 bytes` at build and `set 31 bytes`
at run time are not explained (the fixture's entry value, build page against stamp
route). One clause each. Words: plus 15.

**L-14. 3.11.2:65 and 3.11.9:12 use "CDN" without a definition**; 3.11.9:12 forwards
"load balancers and CDNs" to Chapter 9.3 but 3.11.2:65 does not. Add "(Chapter 9.3)".
Words: plus 3.

## Resolution of the word budget

Current 6,466, cap 7,000. Suggested edits, words: H-1 minus 15; H-2 minus 6; M-1 0; M-2
0; M-3 0; M-4 minus 8; M-5 minus 5; M-6 0; M-7 minus 5; M-8 0; M-9 minus 5; M-10 minus 5;
M-11 0 to minus 15; M-12 minus 5; L-5 0; L-8 plus 10; L-10, L-11, L-12, L-13, L-14 about plus
40 together. Net: about minus 10 to minus 25, so the chapter lands near 6,440 to 6,456.
Nothing needs a new budget; even all the "plus" variants together stay far under 7,000
(534 free).

## Needs author decision

1. H-1: should the book teach what a browser shows (build value in the first HTML, run-time
   value after hydration, with a React error #418 in the console) or only warn
   "not reliable"? The review recommends the first, hedged, with a saved Chrome run
   (probe 1 gives the commands). Either way "frozen at build" cannot stay as a rule for
   server reads.
2. H-2: keep Exercise 1 as an HTML-response exercise (reword) or change its check to a
   Chrome check (needs `PLAYWRIGHT_DIR` and `CHROME_PATH` as in 3.6 to 3.10). The
   review recommends rewording; the Chrome check proves the starter already "works" for a
   browser, which is the point of H-1 and is better stated in 3.11.4.
3. L-9: accept the 36% list share of the answer key (precedent 3.9.15, 3.10.15) or turn the
   exercise and quiz answers into prose.

## Appendix: glossary rows against sections

Rows for every term the sections define exist, with the exceptions in check 12 and L-7.
`image` (3.11.3) names the row "image", the plan "image (container)": harmless. `layer
(image)` and `layer cache` are two rows. `data access layer` stays 3.6.7. The `register`
row repeats "the shipped guide says it completes before requests are handled; a throwing
`register` was logged twice and the server still answered (health 500)": consistent with
3.11.5 and probe 3.

## Resolution

Fixed 2026-12-16 by the fix agent. Each finding was checked against the section and the
saved output it cites; all 28 held (none "not applied" as wrong). New saved runs:
`examples/3.11/probe-env-browser.sh` (output and `-run1`, identical; real Chrome 158.0.8127.36
through Playwright 1.63.0, ports 3550 and 3551) with `browser-lines.mjs`, and
`probe-secrets.sh` extended (health, `/catalog`, `/`, log order; two runs differing only in the
`Ready in` milliseconds). Reproduction of the reviewer's probes: markup `build-a`, whole
response `build-a=1 run-b=4` (`/env-probe`) and `build-a=1 run-b=2` (`/ex-env`), Chrome
shows `run-b` with React error #418 on both; the plain `process.env` page, started without the
variable, still holds `sk_fake_key_0002` once in the HTML and Chrome shows `key: unset`.

| Finding | Result | What was done |
| --- | --- | --- |
| H-1 | fixed, decided | 3.11.4 now says: the markup keeps the build value; the RSC payload (Section 3.2.4) and Chrome after hydration show the run value, React error #418; do not rely on a prerendered read being frozen. The saved run is printed (`probe-env-browser-output.txt`). Summary, cheat sheet, glossary row `build-time and run-time configuration`, 3.11.4 Mistakes, 3.11.14 Q4 and Q5, and 3.11.15 answers 4 and 5 changed to match. |
| H-2 | fixed, decided | 3.11.13 Exercise 1 asks for "the first HTML response (what `curl` gets)"; the box says the starter already shows `run-b` in Chrome. 3.11.15 solution 1 states the RSC payload and Chrome facts and points at the 3.11.4 text that now exists; answers 1 and 4 restore "the HTML only" and "markup". |
| M-1 | fixed | 3.11.5 states the plain `process.env` case as a leak (every visitor gets the build's key, no build warning), cites the new saved run (server without the variable: still 1 occurrence; Chrome `key: unset`). |
| M-2 | fixed | 3.11.7 table has "Routes stayed `◐`" (yes for all) and "Page works in Chrome 158" (no, yes, no, no), with `'self'` and SRI as separate rows. |
| M-3 | fixed | The nonce policy (with `'strict-dynamic'`) is printed as an excerpt; the keyword is explained and has a glossary row; removed from "Not run" in 3.11.7 and 3.11.15. |
| M-4 | fixed | 3.11.3 "keeps the sources and all development dependencies"; Dockerfile comment names standalone, static and public on the base; answer 3 "no sources or dev dependencies". |
| M-5 | fixed | 3.11.9 reports the shipped guide's claim, the default-nginx run, and that one route and one nginx version were run; answer 12 says a default nginx did not buffer. |
| M-6 | fixed | `tmpfs mount` defined in 3.11.3 (the Mistakes paragraph; a forward note before the output block); 3.11.12 cross-references it; glossary row moved to 3.11.3. |
| M-7 | fixed | One stage-by-stage paragraph after the Dockerfile (`FROM`, `WORKDIR`, `COPY`, `RUN`, `ENV`, `USER`, `EXPOSE`, `CMD`, `docker build`, `docker run`), `ARG` defined, BuildKit defined in 3.11.4; the load-order sentence reduced to a pointer; egress sentence shortened. Glossary rows `ARG` and `BuildKit`. |
| M-8 | fixed | `env-probe/page.tsx` has its `// file:` title and `PublicLabel.tsx` is printed. |
| M-9 | fixed | "49" deleted; 241 against 198 stated with "same route code, I did not isolate why" (checked: the two route files differ only in comments); case 4 prints the nonce diff. |
| M-10 | fixed | The block starts with `$ bash examples/3.11/probe-lab-a.sh`. |
| M-11 | fixed | The excerpt prints `get` and `set`; the sentence maps the three rules to them. |
| M-12 | fixed | (1) `ps` run, `curl` not checked; (2) "Chrome 158 hid the attribute (14 in the HTML, 0 in the DOM)", glossary `nonce` too; (3) HSTS clauses "by the specification, not run"; (4) "losing component state" deleted, "the shipped guide says ... (not run)"; (5) X-Frame-Options "a browser should refuse ...; I ran no browser", clickjacking explained. `Permissions-Policy` pointer cut. |
| L-1 | fixed | Every prose line is at most 90 characters (checked with a script over all 15 sections). |
| L-2 | fixed | 3.7.10 and 3.4.7. |
| L-3 | fixed | "Not repeated here: Section 3.11.3 ran it". |
| L-4 | fixed | "the traced files", "each page that must carry a nonce", "all nine kinds checked", "does not check the user or a read-only root". |
| L-5 | fixed | `probe-secrets.sh` now curls `/catalog` and `/` and prints the log order; 500, 500, `Ready` first, `Failed to prepare server` twice; 3.11.5, 3.11.11, answer 7, glossary `register`. |
| L-6 | fixed | `// excerpt:` form in 3.11.6 to 3.11.9; the `// ...` placeholder in 3.11.11 removed. The shebang before the title and the fixture-only `variants` line of `.dockerignore` are noted, accepted (the line matches nothing in `web-next`). |
| L-7 | fixed | Glossary rows added: `ARG`, BuildKit, CDN, `'strict-dynamic'`, SRI, rolling deploy, `outputFileTracingExcludes`; rows updated: H-1, `nonce`, `tmpfs mount`, `register`. |
| L-8 | fixed | Answer 1 names the CDN; answer 7 names every route. |
| L-9 | decided | Accepted as in 3.9 and 3.10 (decisions entry). |
| L-10 | fixed | The two `memory:` lines left out of the printed block (they stay in the saved file). |
| L-11 | fixed | `tsconfig.tsbuildinfo` explained under the listing. |
| L-12 | fixed | "299 (before Lab B adds seven)". |
| L-13 | fixed | `set 174 bytes` against `set 31 bytes`: different entries, writer not traced; ports reused between blocks. |
| L-14 | fixed | CDN defined in 3.11.2 and 3.11.9 with Chapter 9.3. |
| Author 1 | decided | Teach what a browser shows (H-1). |
| Author 2 | decided | Reword Exercise 1 to the HTML response; the browser fact goes in 3.11.4 and the box. |
| Author 3 | decided | List share of the answer key accepted. |
| X-1 (new) | fixed | `cd site && npm test` failed on 3.11.3 ("no highlighter for code fence language dockerfile"); the book also uses `diff` and `nginx` fences. `site/lib/markdown/highlight.ts` now loads Shiki's `docker`, `diff` and `nginx` grammars and aliases `dockerfile`; 14 of 14 pass. |

Word count: 6,466 before, 6,976 after (cap 7,000; the run-backed corrections in 3.11.3,
3.11.4, 3.11.5, 3.11.7 and 3.11.15 cost words, offset by cuts of repeated advice).

Gates after the fixes: `check-book` no problems, `check-refs` 0 broken, `typecheck:examples`
ok, acme-orders `typecheck` ok, `npm test` 306 pass, `build:web-next` ok, `site` `npm test`
14 pass. No file of `acme-orders` changed; no server left running on 3550 to 3551 or 3507.
