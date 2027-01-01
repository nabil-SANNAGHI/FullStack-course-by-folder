# Review — Chapter 5.1 Express Internals: Middleware, Routing & the Request Lifecycle

Reviewed 2026-12-29 on branch `claude/part-05` (HEAD f6c7b31, "Section 5.1.16"),
Node.js 26.14.0 (`source /opt/nvm/nvm.sh && nvm use 26`; `node -v` printed `v26.14.0`),
Express 5.3.0 / `router` 2.3.0 from the repository's own `node_modules`, Linux x86_64,
4 CPUs, root. The reviewer edited no book, example, acme-orders or course file; the only
file written in the repository is this one (`git status` was clean after every probe).
Scratch work (the block checker `blocks.mjs`, the reviewer's own mutant harness
`mymut.sh`, a `git archive` of the Lab A state, the re-run outputs, the fetched
`History.md`) lives in the session scratchpad. Everything that binds a port ran one thing
at a time, on port 0 or on 3702 and 3703 through the chapter's own demo scripts; the three
long mutant scripts ran one after the other in the background while only text was read.
No probe script that rewrites tracked outputs (see check 12) was run: the examples were run
directly and diffed against their saved files.

Verdict: **ready after fixes.** The evidence base is strong: all 116 fenced blocks equal
their files, or are ordered excerpts of them, or equal the two intentional chapter-state
copies of 5.1.11; every saved text line the book prints was found in a saved file; every
example I re-ran printed its saved output; the three mutant tables reproduce line for
line (Lab A at its own chapter state, Lab B and the exercises at HEAD); `npm test` is 619 of
619, `node --test server/test/` 281 of 281, `npm run typecheck` exits 0, check-book,
check-refs, `typecheck:examples` and the site's 14 tests pass; the root and acme-orders
lockfile changes are what D29 and D38 say, bar one wrong sentence; Part 01-02 React
examples still run. What is open: four major findings (the `::: version` rule is kept in
3 of 16 sections although Part 04 put a box in nearly every core section; a sentence in
5.1.3 that the chapter's own `hang.mts` run contradicts; two printed Lab A commands that
cannot reproduce their output at HEAD; teaching steps 1 and 7 reduced to a line in most
core sections), fifteen minor, six nit. Nothing blocks 5.2; F-1 and F-2 should be settled
before the chapter is marked complete, F-14 needs an author decision.

Counts: blocker 0, major 4, minor 15, nit 6 (25 findings).

Word budget: `node scripts/word-count.mjs --sections` gives **5,916** prose words for
Chapter 5.1 (cap 7,000): **1,084 free**. Applying every fix below adds about 825 words
(F-1 +130, F-2 +60, F-3 +40, F-4 +260, F-6 +20, F-7 +20, F-8 +35, F-9 +30, F-10 +10, F-12
+60, F-13 +40, F-14 +30, F-15 +30, F-16 +60, F-17 +0, F-18 +0), ending near 6,740: 260
under the cap. If the pass runs over, trim in this order: F-4 to the three sections whose
step is empty (5.1.7, 5.1.8, 5.1.10: +120), F-16 to the prerequisites sentence (+20), F-1
to three boxes (+75). **5.1.16 is at 1,440 words, 10 under its 1,450 hard stop**: no fix
adds to it (F-11 swaps a clause of the same length; F-18 changes none). 5.1.2 to 5.1.15 and
5.1.16 are generated files: every text fix is made in `examples/5.1/templates/` or
`examples/5.1/key-template.md` and `build-section.mjs` / `build-key.mjs` re-run (`--check`).

## Checks run and results

1. **Code blocks equal their files; builders.** `node examples/5.1/build-section.mjs
   --check`: "equal" for 5.1.1 to 5.1.15; `build-key.mjs --check`: "equal" for 5.1.16;
   `examples/5.1/check-blocks.mjs`: "16 sections, 57 code blocks, 59 text blocks, 923 text
   lines; 0 problems". My own checker (`blocks.mjs`: whole files, ordered excerpts, and every
   `text` line looked up in every saved file under `examples/5.1` and in the lab sources):
   116 fenced blocks, 2 differences, both intended (5.1.11:72 prints
   `chapter-state/order-api.suite.mts.txt` and 5.1.11:292 `chapter-state/app.mts.txt`, the
   Lab A state, D39; both equal their copies, checked by `diff`). Five lines of the
   5.1.16 `grep` block are command lines. Code lines over 90 characters: 0. No `any`,
   `@ts-ignore`, enum, namespace or parameter property in `examples/5.1`, `api-express`,
   `api-contract`; every type import is `import type`. Blocks with no title comment: 0;
   blocks with no language tag: 0.
2. **Re-runs under Node 26.14.0, one at a time.** Equal to the saved output, byte for byte
   (line 1 `$ ...` aside): `listener`, `settings`, `req-res`, `send-types`,
   `middleware-trail`, `order-matters`, `hang`, `router-routes`, `route-order`, `methods`,
   `strictness`, `paths`, `params-types`, `body`, `body-limit`, `static`, `lifecycle`,
   `async-handlers`, `headers-sent`, `abort`, `context-chain`, `route-table`,
   `layer-peek`, `clinic-stack`, `quiz/quiz.mts` (`env -u NODE_OPTIONS`), `clinic-env`
   (unset and `NODE_ENV=production`; the stack frames the final handler logs go to stderr
   and the saved file keeps the first line: the book's "logged either way" is true),
   `exercises/run-all.sh` (six FAIL, six PASS, `children left alive: 0`),
   `lab-a-demo.sh`, `lab-b-demo.sh` (ports 3702 and 3703: HTTP 201, 503 during the grace
   step, exit 0, exit 2 for a bad `PORT`; nothing listens afterwards), `async-handlers-v4.sh`
   and `v4v5-compare.mts` (Express 4.22.3 installed in a scratch folder: same rows, same
   four deprecation lines). **Not equal: `lab-a-differences.mts`** (F-3): at HEAD it prints
   "same" for `GET /orders/`, `GET /ORDERS/PO-1`, `GET /nope` and `GET /health` with an id,
   where 5.1.11 prints "DIFF", because the script imports the live `createExpressApp`, which
   Lab B changed. Timing-dependent lines (`hang`, the 1,500 ms waits) agreed on every run.
3. **Source and docs claims.** `finalhandler/index.js` lines 118-123 (destroy the socket
   when headers are sent) and 285-292 (`req.unpipe()`, `onFinished(req, write)`,
   `req.resume()`) are the lines the book cites; `express/lib/application.js` has the
   `setPrototypeOf` pair, the `listen` body and `mounted_app` (restores the parent's
   prototypes) as 5.1.2 and 5.1.3 say; `router/lib/layer.js` `handleRequest` has
   `fn.length > 3` and `next(error || new Error('Rejected promise'))`. `History.md`
   re-fetched from `raw.githubusercontent.com/expressjs/express/master/` (HTTP 200): all
   seven quoted lines of 5.1.9 are there verbatim, and 5.2.0 / 5.2.1 are the withdrawn
   change the book describes. 5.1.7's "`body-parser` and `qs` have had advisories fixed in
   point releases" is supported by the 5.3.0 entry (body-parser `^2.3.0`, `qs` `^6.16.0`,
   `proxy-addr` `^2.0.8`); the same entry says an invalid `limit` value disabled the size
   check (fail-open) in earlier body-parser versions, which 5.1.7 does not use (F-1). The
   `req.query` getter does reparse on every read (`request.js` line 230: `queryparse(
   querystring)` inside the getter). `@types/node` declares `headersTimeout`,
   `keepAliveTimeout` and `requestTimeout` as writable `Server` properties
   (`http.d.ts` lines 427, 449, 474) and `connectionsCheckingInterval` only as an option
   (line 243) (F-7). `router/lib/route.js` lines 64, 91 and 117 are the `HEAD`-from-`GET`
   rule (F-8).
4. **Real tree.** `acme-orders`: `npm run typecheck` exit 0 (`tsc && tsc -p web && tsc -p
   web-next && tsc -p server && tsc -p api-express`); `npm test` **619** pass, 0 fail
   (569 baseline + 27 Lab A + 23 Lab B); `node --test server/test/` **281** pass (263 baseline
   + 11 `contract.test.mts` + 3 `start-app-create-server.test.mts` + 4 for the four Lab B
   suite cases on the Part 04 server = 281). Root: `npm run typecheck:examples`
   "ok" for both tsconfigs; `node scripts/check-book.mjs` "662 files checked, no problems";
   `node scripts/check-refs.mjs` "4096 reference(s), 0 broken, 141 forward" (the three 5.1
   forward notes in the output tail: 9.7 at 5.1.10:143, 5.2 at 5.1.11:530 and 5.1.12:976); `cd site && npm
   test` 14 of 14. `git diff cd59003 HEAD --name-only` outside `book/05-express-nestjs`,
   `examples/5.1`, `course/` and `reviews/`: `CLAUDE.md` (D18, "4.7-5.x"),
   `acme-orders/README.md` (one bullet), the `acme-orders` and root `package.json` and
   lockfiles, 7 new `api-express` files and 3 test files, 2 `api-contract` files, and
   `server/src/app/start-app.mts` (+4, -1: the seam, equal to the diff printed in 5.1.12) with
   2 new files in `server/test/`. No file in `book/01-` to `book/04-`, `scripts/`, `site/`
   or `.gitignore`.
5. **Mutant tables, all three re-run in full.** Lab A (`probe-lab-a-mutants.sh`, run from a
   `git archive` of commit 5fd6602 because the script reads the live tree, F-3): the table
   in 5.1.11 is identical line for line (102 generated, 4 skipped, 98 run: 72 killed by the
   shared suite, 3 only by the router tests, 7 hung, 16 survived; `scratch baseline: pass
   27`; two saved runs in `lab-a-mutants-output.txt` and `-run1.txt` are equal). Lab B
   (`probe-lab-b-mutants.sh` at HEAD, about 7 minutes): identical (112 generated, 2
   skipped, 110 run: 89 killed, 18 hung, 3 survived; three `serve-express.mts:22/23`
   hangs left a process each, killed by pid, as the table says). Exercises
   (`probe-exercise-mutants.sh`, about 6 minutes): identical to the saved table (204 listed,
   11 skipped, 193 run: 132 killed, 17 hung, 44 survived; the only extra line is bash's
   "Killed" notice for the proof line). **No table samples**: every generated candidate
   ran or is listed as skipped with a reason, so no sampling claim exists to check. The
   survivor counts add up (Lab A 2+2+1+2+1+2+1+2+1+1+1 = 16; Lab B 1+1+1 = 3; exercises
   per-exercise 8 in `trail`, 36 in `drain-test`, none in the other four). Reasons read
   against the code: Lab A's rows are true; the two `strict`/`caseSensitive` rows say "observable
   but untested" and 5.1.12's suite case kills them (three `strict` mutants, all killed in
   the Lab B table); the `await` survivor of `serve-express.mts:36` is backed by
   `lab-b-await-output.txt` (same origin `unhandledRejection`, same exit 1). Two exercise rows
   are mislabelled (F-13). My own mutants found two gaps the generators do not produce
   (F-14).
6. **Reviewer's own mutants** (single change in a scratch copy of `acme-orders`, tests of the
   router and the contract suite, `timeout 60`, one at a time; baseline 20 pass). B1
   `express.json({ limit: bodyLimit + 50 })`, B2 `bodyLimit * 5`, B3 `bodyLimit - 1`:
   **all three survive** (the router test sends 104 bytes against a limit of 10: no
   boundary). B4 `limit: 1_048_576` hard-coded: killed. B5 `createExpressServer` calling
   `createExpressApp({ ...options, bodyLimit: undefined })`: **survives** (23 pass: nothing
   checks that the configured body limit reaches the Express router through the server).
7. **Answer key and quiz.** Nine quiz items, numbered 1 to 9 in 5.1.15 and 1 to 9 in
   5.1.16; 5.1.15 shows no answer (the quiz file prints them when run, "Predict first", as
   in 4.11); the nine printed lines equal my re-run and `quiz-output.txt` (saved twice,
   `-run1` equal). Item text and key match question by question; two answers need a fix
   (F-11). Six exercises in three tiers (2 guided, 2 independent, 2 challenge) and six
   solutions in 5.1.16 with the same names and numbers (`trail`, `requireJson`,
   `filesRouter`, `routeTable`, `timing`, `provesDrain`); every solution block equals its file
   and every check block is a saved run; the mutant sentence "193 run, 132 killed, 17 hung,
   44 survived" equals 5.1.14. Ten interview questions with a follow-up each (8 to 12
   allowed).
8. **Interview notes** (ten; each has a follow-up, a trade-off and a failure mode,
   verified by text search). Word counts with a whitespace split of the whole paragraph,
   heading included (the convention of the 4.8 to 4.11 reviews): 103, 100, 100, 102, 107,
   103, 102, 102, 101, 102; without the bold heading: 99, 95, 95, 94, 101, 98, 98, 94, 92,
   94. Inside 100 to 120 by the established convention; seven of ten under 100 by the plain
   count (F-18).
9. **Obligations O1 to O10 of `course/plans/chapter-5.1.md`.** Paid and in the section the
   plan names: O1 (5.1.4 to 5.1.6, 5.1.11; the key says validation is 5.2), O2 (5.1.7: the
   cut `readBody`, the 413 object, the declared-length wait), O3 (5.1.5 and Lab A), O4
   (5.1.2 "the app has no `close`", 5.1.12, exercise 6, and the 5.10 pointer in 5.1.16), O6
   (Lab A suite on both servers and the differences table), O7 (`context-chain.mts`,
   `accessLog`), O8 (`createServer(options, app)` carries the four options, 5.1.2 and
   5.1.12), O9 (the regex duplicated and named, 5.1.12 and its "Limits"), O10 (the seam,
   D2). Paid in part: **O5** (1.7.3's boundary: 5.1.8 says "log in the boundary (Chapter
   5.2)" with no pointer to Section 1.7.3 that made the promise; F-15). The plan's rule that the
   key lists which obligations were paid is not stated in 5.1.16 (nit-level; the plan
   wording is "Obligations paid list"); recommend one sentence when F-17's cross-reference
   is fixed.
10. **Consistency with Part 04 and the Part 05 plan.** `SAFE_ID`, the `"unknown"` tenant,
    the four timeout defaults (60 000, 300 000, 5 000, 30 000), `bodyLimit` 1 048 576
    (also `BODY_LIMIT_BYTES` in `config.mts`), `EXIT_CONFIG` 2 and exit 1 for a crash,
    `READINESS_GRACE_MS` and the drain order `not ready`, `drain`, `store` (as 4.11.4),
    `OrderServerOptions` names (`checkIntervalMs`, not Node's option name; D39),
    `createServer?: (options) => Server | Promise<Server>` and the five changed lines in
    `start-app.mts` (equal to the diff printed in 5.1.12), `api-express/` and
    `api-contract/` names, ports 3701 (Lab A demo), 3702 and 3703 (Lab B demo), every
    test on port 0 except one literal (N-3), `WORKERS` not read (D23): consistent. The
    lockfile and package changes: see check 11. Inconsistencies: F-5, F-6, F-17.
11. **Lockfiles and the root `package.json` (D29, D38).** Root `package.json` gained
    `@types/express` 5.0.6 and `express` 5.3.0 (devDependencies, exact). Root
    `package-lock.json`: 162 -> 237 packages, **75 added, none removed**; only the root
    entry's `devDependencies` changed; the `happy-dom` 21.0.4 entry is byte-identical
    before and after (the diff shows its dependency lines as removed and re-added because
    inserted packages re-aligned the hunk): D29's "one removed with a rewritten `happy-dom`
    dependency list" is wrong (F-19). `acme-orders/package-lock.json`: 155 -> 230, 75 added,
    none removed; `debug` and `ms` lost `"dev": true` (now production dependencies of
    `express`), `@types/react` and `csstype` moved from `dev` to `devOptional` (5.1.11 lists them
    as having "lost dev: true" without that detail, N-4); 66 of the 75 new packages are
    non-dev. `acme-orders/package.json`: `test` glob, `typecheck`, `dev:express`, two
    dependency lines, trailing newline: as 5.1.11 prints. Part 01-02 examples that use
    `happy-dom` with the new lockfile: `node --import tsx examples/2.1/render-commit.tsx`
    prints the seven lines of 2.1.5 exactly; `impure-render.tsx`, `server-vs-client.tsx` and
    `2.10/windowed-list.tsx` exit 0. The lockfile is tracked although `.gitignore` names
    it (D29 says so; 16 lockfiles are tracked).
12. **Strays.** No process left after any run: `pgrep -af 'node|tsx|serve-express'` printed
    nothing after the demos, the mutant scripts (each prints "processes left now: 0") and my
    own mutants; nothing bound on 3701 to 3703 before or after (`ss -ltn`). No new file in
    the repository (`git status --short` empty before this review file); `/tmp/tsx-0` (the
    tsx cache of `npm test`, modified 19:06) is new; `/tmp/x` (18:07) predates my first
    command and is not mine. The mutant scripts create their scratch folders with `mktemp`
    and remove them on exit (Lab A scratch left 106 folders inside its own TMPDIR, deleted
    with it). **Probe scripts that rewrite tracked files in place** when run from the
    repository root (each says so in its header): `probe-body-parsing.sh`, `probe-clinic.sh`,
    `probe-lab-a.sh`, `probe-lab-a-package.sh`, `probe-lab-b.sh`, `probe-lifecycle.sh`,
    `probe-listener.sh`, `probe-middleware-contract.sh`, `probe-path-syntax.sh`,
    `probe-req-res.sh`, `probe-router-internals.sh`, `probe-routers-routes.sh`,
    `probe-v4v5.sh`, `quiz/probe-quiz.sh` (they overwrite `*-output.txt` and
    `*-output-run1.txt`; harmless while the outputs are deterministic; I ran none).
    `lab-b-await-check.sh` writes and removes `acme-orders/api-express/bin/mutant-await.mts`
    inside the tracked tree (a `trap` removes it); never run it beside `npm test`.

## Findings

### Major

**F-1. The `::: version` rule is kept in three of sixteen sections; the version-sensitive
core sections have no box.** Location: 5.1.6 (path syntax is `path-to-regexp` 8.4.2; the
three throwing spellings are an Express 5 fact), 5.1.7:7-9 (the `limit` default `100kb` is
"in the body-parser 2.4.0 README"), 5.1.8 (an `async` handler's rejection reaches `next`
only in Express 5), 5.1.9 (the whole section), 5.1.10:7-9 (`listRoutes()` needs `router`
2.3.0; the chapter's box says so once, in 5.1.1). Evidence: `grep -c '^::: version'
book/05-express-nestjs/*.md` gives 1 for 5.1.01, 5.1.11 and 5.1.12 and 0 for the other 13;
4.11 has a box in 8 sections and 4.10 in at least 10; CLAUDE.md: "Flag
version-sensitive facts with a `::: version` callout"; style guide section 7: "Use it also
for any version-sensitive fact in the text". The facts are stated, with versions, in the
running text, so nothing is wrong; the flag is missing. One fact deserves its box:
Express's own `History.md` 5.3.0 says body-parser `^2.3.0` fixes an advisory in which an
invalid `limit` value silently disabled the size check ("fail-open"), and invalid values
now throw at startup: that is the `limit` option 5.1.7 teaches, and the section's
"advisories" sentence (line 265) is its only echo. Recommended fix: five boxes of 20 to 30
words each: 5.1.6 (Express 5.3.0, `path-to-regexp` 8.4.2 resolved, not pinned), 5.1.7
(body-parser 2.4.0 default `limit` `'100kb'` from its README; advisory fixed in `^2.3.0`,
Express 5.3.0 `History.md`; give the advisory without a CVE number, or with the number the
file shows), 5.1.8 (Express 5.0.0 and later; 4.22.3 differs, 5.1.9), 5.1.9 (4.22.3 against
5.3.0, `History.md` read 2026-12-29), 5.1.10 (`router` 2.3.0). +130 words.

**F-2. 5.1.3 says a handler that never answers "stayed open until a timeout"; the
chapter's own `hang.mts` run shows no timeout ended it.** Location: 5.1.3:158-160
("Diagnosis: no method ended the response, so the request stayed open until a timeout
(Section 4.7.6)"); 5.1.4:378-380 (reports 0 bytes and an open socket at 1,500 ms with
`requestTimeout` 400, and then cites `requestTimeout` as if it should have fired: "did not
close the socket at its `requestTimeout` (Section 4.7.6) within 1500 ms"); the same idea in
5.1.13:117-119 ("a declared length never sent gets no answer", F-10) and 5.1.16:58
("The end of the declared-length wait by `requestTimeout`" under "What we did not
verify"). Evidence: D31 records that the plan said "until `requestTimeout`" and the run
contradicted it, "so the section states only that run and claims no timeout ending"; 5.1.3
was written one section earlier and says it. `hang.mts` (saved, my re-run equal): `bytes
received: 0`, `server closed the socket: false` after 1,500 ms with `requestTimeout` 400
and `connectionsCheckingInterval` 100. A likely reason (an inference, not run): the request
had been received in full, and Node's documented `requestTimeout` covers receiving the
request, not producing the response (https://nodejs.org/api/http.html, `server.requestTimeout`;
verify the wording there). Recommended fix: in 5.1.3 replace "until a timeout (Section 4.7.6)"
with "until the client gives up: in Section 5.1.4's run no server timeout closed the socket";
in 5.1.4 say once what the run does and does not show, and put the inference with the Node
page name in one sentence ("`requestTimeout` is documented for receiving the request; this
request was complete (inference, not run)"); 5.1.16 "What we did not verify" already
lists the related item. +60 words.

**F-3. Two printed Lab A commands cannot reproduce their printed output at HEAD.**
Location: 5.1.11:511-527 (`$ node examples/5.1/lab-a-differences.mts`), 5.1.11:596-677
(`$ bash examples/5.1/probe-lab-a-mutants.sh`). Evidence: Lab B changed `api-express/src/app.mts`
(it adds the `requestContext`, `accessLog` and `notFound` layers), and both scripts read the
live tree, so at HEAD `lab-a-differences.mts` prints `404 NOT_FOUND ... same` where the
book prints `404 html ... DIFF` (rows `GET /orders/`, `GET /ORDERS/PO-1`, `GET /nope`) and
`200 id r1 ... same` for the id row; `mutate.mjs list acme-orders` gives 85 generated
candidates (`app.mts` 15) against the 79 behind the printed table (`app.mts` 9), so the
table's `generated 102` would read 108. Run from a `git archive` of commit 5fd6602 the
mutant script (about 4 minutes) printed the book's table line for line, so the saved outputs are real; they
just belong to a tree the chapter's final state no longer is. The listing in 5.1.11 is
protected by `chapter-state/` (D39), the two scripts are not; `lab-a-demo.sh` is unaffected
(its rows are equal under both apps). Recommended fix: either point both scripts at the
chapter-state copies (`MUTATE_FILES`-style: `chapter-state/app.mts.txt` copied over
`app.mts` in the scratch copy; `lab-a-differences.mts` builds its Express side from
the snapshot), or say in 5.1.11 that these two outputs are from the Lab A state, with the
commit (as 5.1.12 already does for `git diff 5fd6602`). +40 words for the second option.
**Needs author decision** (see list).

**F-4. Teaching steps 1 (motivation) and 7 (debugging walkthrough) are a line in most core
sections; 5.1.10 has no mistake walkthrough and no step 9.** Steps checked per
section (core sections 5.1.2 to 5.1.10, style guide section 2): step 2 (intuition) is
present in all nine (one-line analogy each); step 3, 4, 5 present in all; step 6 (what if we
change X) present in 5.1.2 (settings), 5.1.4 (order), 5.1.5 (order, methods, strictness),
5.1.6, 5.1.7 (parsers), 5.1.8 (async, abort), thin in 5.1.3 and 5.1.10. **Step 1**: 5.1.5
and 5.1.6 state what breaks ("an export request becomes a lookup of an order called
`export`", "fails when the server starts, not at 3 a.m."); 5.1.3:4, 5.1.4:168, 5.1.7:4,
5.1.8:4-5, 5.1.9:4-5 and 5.1.10:162-163 are the analogy and no failure. **Step 7**
(broken code, symptom, diagnosis, fix): run and shown in 5.1.3 (`/silent`), 5.1.4
(`hang.mts`), 5.1.5 and 5.1.6 (the main runs), 5.1.13 (four cases); written as three
clauses with no broken code and no run in 5.1.2:176-181 (the `EADDRINUSE` symptom is
"an inference from the source above, not run"), 5.1.7:262-263 (a `TypeError`; no code, no
output), 5.1.8:370-373 (F-9), 5.1.9:155-158, and in 5.1.10:145 ("Common mistake: parsing
`layer.regexp`." followed by a trade-off, with no symptom, diagnosis or fix). **Step 9**:
5.1.10 has "Not run" and no testing or security line (a stale route table in a test is one
sentence). Compare the 4.11 review's F-5, the same finding. Recommended fix, in this order
because of the budget: 5.1.10 (symptom: `layer.regexp` is `undefined`, the run prints it;
diagnosis: the typings still declare Express 4's field; fix: `listRoutes()`; plus one
testing sentence, +50), 5.1.7 and 5.1.8 (one sentence of step-1 failure each, +40 each;
the 5.1.7 broken case is the one `body.mts` already prints: `no parser 200 undefined`),
5.1.3, 5.1.4, 5.1.9 step 1 (+25 each), 5.1.2 (say the `EADDRINUSE` case stays "not run"
and is a symptom of importing the app, +15). About +260 words; the trim order above applies.
**Needs author decision** (scope).

### Minor

**F-5. Cross-reference "Section 4.7.7" names the wrong section five times.** Location:
5.1.11:229 (and `acme-orders/api-express/src/orders/router.mts:3`, which the listing
equals), 5.1.12:17 and :24 (and `request-context.mts:3`). Evidence: 4.7.7 is "Keep-alive,
`http.Agent` and closing a server"; `createOrderServer` and the request-id rule are 4.7.11
(`course/glossary.md` row "request id at the edge" says 4.7.11; 5.1.1:11 cites 4.7.11 for
the same server). check-refs only tests that a section exists. Fix: "Section 4.7.11" in the
two templates and the two source comments (the files are lab files of this chapter, so
editing them is in scope; `--check` then equals).

**F-6. `app.handle` is used in 5.1.3 with no definition, and 5.1.8 cites 5.1.2 for it.**
Location: 5.1.3:7 and :15 ("`app.handle` swaps their prototypes"), 5.1.8:8 ("`app.handle`
(Section 5.1.2)"). Evidence: `grep app.handle` finds it first in 5.1.3; 5.1.2 never
mentions it. Fix: one clause in 5.1.3 ("`app.handle`, the method the listener calls for each
request") and "(Section 5.1.3)" in 5.1.8. +20 words.

**F-7. "the timeouts of Section 4.7.6 need `createServer`" is stated wider than true.**
Location: 5.1.2:102-103. Evidence: `@types/node` `http.d.ts` lines 427, 449, 474 declare
`headersTimeout`, `keepAliveTimeout`, `requestTimeout` as plain writable properties of
`Server`, so `const server = app.listen(0); server.keepAliveTimeout = 1234` is legal (5.1.2's
own run shows `app.listen` returns the `http.Server`); only `connectionsCheckingInterval` is
an option with no property in the typings (line 243; 5.1.12 reads it through a local type
for that reason). Fix: "the three timeouts can be set on the returned server; the check
interval of Section 4.7.6 can only be passed to `createServer`, so the lab uses it for all
four". Not run: say "typings, not run". +20 words.

**F-8. The cause of `HEAD` 200 is stated as fact in four places and listed as not verified in
a fifth.** Location: 5.1.11:449 and :474 (test title "Express answers it from the GET"),
5.1.10:55-56 ("`HEAD` came with `GET`"), 5.1.16:24 (cheat sheet "HEAD rides on GET"),
5.1.16:59 ("What we did not verify: ... the cause of `HEAD` 200 on a `get` route"). Evidence:
the shipped `router/lib/route.js` lines 64, 91, 117 contain the rule (`if (method ===
'head' && !this.methods.head) method = 'get'` at 117; an automatic `HEAD` added when `GET`
exists at 91) and `router/index.js` line 463's comment; the writer ran only the status.
Fix: quote lines 117 in 5.1.5 (+35 words, a three-line `js` excerpt block carries no words)
and delete the item from "What we did not verify", or soften the four statements to "the run
showed". Pick one.

**F-9. 5.1.8's common mistake describes a run that was not made.** Location:
5.1.8:370-371 ("answering without `return`, then calling `next()`: the second answer
throws, as above") and 5.1.4:379-380 ("Calling `next()` after answering is the
double-response bug (Section 5.1.8)"). Evidence: `headers-sent.mts` calls `res.json` twice
and never `next()` after an answer; what `next()` after an answer does depends on the
layers that follow (a later route answers twice, the 404 of `finalhandler` finds
`headersSent`, destroys the socket and cites lines 118-123: an inference, not run). Fix:
reword to "answering twice (`res.json` after `res.json`) throws, as above; calling `next()`
after answering lets a later layer answer a second time, not run here", or add the three-line
run to `headers-sent.mts` (+30 words with the output).

**F-10. "A declared length never sent gets no answer" is stronger than the run.** Location:
5.1.13:117-119; 5.1.7:203-206 ("holds the connection until the server's timeouts end it",
hedged "not run to the end"); 5.1.16:21 (cheat sheet "Hang ... 0 bytes after 1500 ms" is
fine). Evidence: `body-limit.mts` shows no bytes for 1,500 ms, then 413 once the client sent
the bytes; no run waits for a server timeout. Fix: "no answer in 1,500 ms (Section 5.1.7)".
+10 words.

**F-11. Two quiz answers in the key need a fix.** Location: 5.1.16:83 (answer 3: "An array
of segments, not Express 4's `a/b`") and :91 (answer 7: "`HEAD` beside `GET`"). Evidence:
no run in the chapter sends `/files/a/b` to Express 4 (5.1.9's side by side registers
`/files/*` but never requests it), so the Express 4 value is recalled; and the saved output
is `GET,POST,HEAD /a`: `HEAD` comes last, not beside `GET`. Fix: "An array of segments
(Express 4 gave one string, recalled, verify at the migration guide)"; "`HEAD` added after
the declared methods, in order". Same word count; 5.1.16 must not grow.

**F-12. Exercises 2 and 5 need APIs the chapter never teaches.** Location: 5.1.14:11 and
:174-198 (exercise 2 "(`req.is`)"), `examples/5.1/solutions/ex-json/require-json.mts` (needs
`req.is(["json", "+json"])`), `ex-timing/timing.mts` (needs `res.writableFinished`), 5.1.8:311
(`res.sendStatus(204)` in `context-chain.mts`, unexplained). Evidence: `grep -n 'req\.is\|
writableFinished' book/05-express-nestjs/5.1.0*.md 5.1.1[0-3]*.md` finds nothing outside
the exercise lines; D41 notes `req.is("json")` alone returned `false` for a `+json` type and
the starter's comment does not name `req.is`. A reader who learned the chapter has no way to
reach either call. Fix: one sentence and, for `req.is`, one line in 5.1.7's `body.mts`
output ("`req.is` returns the matching type, `false`, or `null` with no body"), one
sentence in 5.1.8 for `writableFinished` beside `writableEnded` and `destroyed`, `sendStatus`
named in 5.1.3's "Not run" list. +60 words.

**F-13. The exercise mutant table misses the plan's target without saying so, and two rows carry
a label their own reason contradicts.** Location: 5.1.14:28-172; plan "at least 90% killed,
survivors listed". Evidence: 132 killed + 17 hung of 193 is 77%; `ex-drain` is 46 of 82 (56%);
the plan target is not mentioned in the section or in D41 (which reports the counts and
the survivor classes). Rows: `drain-test.mts:32` (two rows, `health.markReady()` deleted or
replaced) are labelled "Equivalent: ... the test sends none of the first two" -- the
reason names `/livez` and `/readyz`, inputs a test could send, so the label is "Gap", not
"Equivalent". Rows `drain-test.mts:26` (200 -> 199 or 201) are "Gap by design: ... no
duration asserts" while rows `:48` (5_000 -> 4999 or 5001) say "Equivalent for the verdict:
... no duration is asserted": same reason, two labels. Everything else read against the code
and found true (the seven `:42` rows, the `:46` and `:47` rows, the eight cleanup rows, `:35`
as root). Fix: relabel the four rows (`exercise-mutant-reasons.tsv`, the script's report is
regenerated), add one sentence ("the plan asked for 90%: 77% was reached; `ex-drain` is the
weak one because it asserts no duration and no early exit"), and decide about strengthening
(see list). +40 words.

**F-14. Two gaps in what the Lab tests pin: the body limit has no boundary test, and nothing
checks that the configured limit reaches the Express router through the server.** Location:
5.1.11:413-423 (`orders-router.test.mts`) and the survivor row at :629; 5.1.12 `express-server.test.mts` and
`start-app-create-server.test.mts`; the 5.1.11 table row "2x the default bodyLimit ... a size,
not a behaviour the suite names". Evidence: my mutants B1 to B3 (`limit: bodyLimit + 50`,
`* 5`, `- 1`) and B5 (`createExpressApp({ ...options, bodyLimit: undefined })` in
`http-server.mts`) all survive (check 6); B4 (a different hard-coded limit) is killed.
`start-app-create-server.test.mts` proves the factory *receives* `bodyLimit` 2048 and
`orders-router.test.mts` proves the router rejects 104 bytes against 10, but no test joins
the two, so `BODY_LIMIT_BYTES` could be ignored by the Express server with every test green
and the 1 MiB default would apply. The generators (operator classes on literals and
statements) cannot produce B1 to B3 or B5. Fix: one test in `express-server.test.mts`
(start the server with `bodyLimit: 10`, `POST` 11 bytes of JSON and see 413, and 10 bytes
accepted or 400 `INVALID_ORDER`; adds 1 to the Lab B count: 24 tests, 620 total, 282 in
`server/`), or disclose both as gaps in the 5.1.11/5.1.12 survivor text (+30 words) and keep
the counts. **Needs author decision.**

**F-15. A few terms are used before they are defined, and have no glossary row.**
Location: "final handler" in a code comment at 5.1.6:20 (and 5.1.7:20, :57, 5.1.8:158) before
its gloss at 5.1.6:85 ("Express's last-resort reply"), with no row in `course/glossary.md`;
"four-argument ones" in 5.1.4:91-92 and "error middleware" in 5.1.8:87 before 5.1.8:123
explains it as four parameters; "boundary" in 5.1.8:372 with no pointer to Section 1.7.3
(O5). Fix: one glossary row "default final handler (`finalhandler`)" in 5.1.6 and one for
"error-handling middleware (four parameters; Chapter 5.2)"; in 5.1.4 say "a function with
four parameters, Chapter 5.2" at first use; add "(Section 1.7.3)" in 5.1.8. +30 words.

**F-16. 5.1.1 is thin on the anatomy items it carries.** Location: 5.1.1:11-22. Evidence:
"Why this matters" is a hypothetical engineer; the objectives are one sentence ("You will
predict ... mount the app under the drain of 4.11"); prerequisites name 4.7.3, 4.7.6, 4.11.11
and omit what 5.1.8 and 5.1.12 lean on (4.6.8 and 4.7.10 for context in a listener, 4.11.3 and
4.11.6 for draining and probes, 4.11.12 for `startApp`, 1.6.4 for an unhandled rejection);
the box lists Node.js, Express, `@types/express`, TypeScript, `router`, and the plan's
`@types/node` 26.6.6 is missing. Fix: a two-sentence real scenario (an Express 4 service
whose async handler hung, 5.1.8's run), a four-item objectives sentence, the extra
prerequisites, `@types/node` in the box. +60 words (149 now; the plan's target is 150, so
this is a plan change: log it).

**F-17. 5.1.12 points to the wrong section for the hooks and the coordinator.** Location:
5.1.12:84-85 ("Express has no hooks; those two and the coordinator are Section 4.11.16's").
Evidence: 4.11.16 is the summary and key; `drainServer` is 4.11.3, the probes 4.11.6, the
coordinator and `startApp` 4.11.11 and 4.11.12 (O4's pointer was written as 4.11.16 because
4.11.16:14 holds the promise). Fix: "Sections 4.11.3, 4.11.6 and 4.11.12". +0 words.

**F-18. Interview-note word counts: 100 to 107 with the heading, 92 to 101 without.** Location:
5.1.16:383-472. Evidence: check 8. By the convention of the 4.8 to 4.11 reviews (heading
included) all ten are inside 100 to 120; by a plain count of the paragraph body seven are
under 100. D-entry for 5.1.16 says "100 to 103 words each": my count for note 5 is 107
(a whitespace split; the writer's script may split differently). Fix: none to the text;
record the counting method once in the decisions (see list). **Needs author decision**
(trivial).

**F-19. The decision log has one wrong sentence and no D42.** Location: `course/decisions.md`
D29 ("75 packages added, and one removed with a rewritten `happy-dom` dependency list"),
the 5.1.15 and 5.1.16 entries (dated lines, not numbered; the brief for this review names
D1 to D42 and the log ends at D41). Evidence: check 11 (nothing removed; `happy-dom` entry
identical; 162 -> 237). The log is append-only. Fix: append a dated correction line
("D29 correction: 75 added, none removed, the `happy-dom` entry unchanged") and give the
5.1.15 and 5.1.16 entries the numbers D42 and D43 if the numbered form is wanted.

### Nit

**N-1.** 5.1.13:9-11 and :17-20 are `text` blocks without a `$ command` first line (cases 1
and 2 reuse saved lines of 5.1.6 and 5.1.4), and the `DEBUG=router*,express*` block at
5.1.13:109-115 prints no command (`DEBUG=router*,express* node examples/5.1/clinic-debug.mts`
is in `clinic-debug-output.txt`). Style guide section 9: the first line is the command. Add the
command line or the source section in a comment.

**N-2.** Printed commands name commits of this repository's history: 5.1.11:28
(`git diff --shortstat db8c469`) and 5.1.12:142-145 (`git diff ... 5fd6602`). A reader of
the PDF cannot run them, and `git diff --stat 5fd6602 -- acme-orders/server` now prints two
files (the new test file is committed) where the book prints one. Say "(in this repository's
history)" once, or name the files instead of the hashes.

**N-3.** `serve-express.test.mts:119` (5.1.12:755) passes a literal `PORT: "3702"` in the crash
case; every other test uses port 0 and 3702 is the Lab B demo port. Harmless (the process
exits before `listen`, which is what the test checks), but a literal port in a test is
what the Part 05 plan forbids ("every test uses port 0"). Use `String(await freePort())`.

**N-4.** 5.1.11:32 "lost dev: @types/react, csstype, debug, ms": `@types/react` and
`csstype` became `devOptional`, only `debug` and `ms` became production dependencies.

**N-5.** 5.1.7:81 is a 91-character prose line (check-book enforces code lines only); re-wrap.

**N-6.** Scripts that read the live tree rather than a chapter state, besides F-3's two:
none other found (`lab-a-demo.sh` equal under both apps); `lab-b-await-check.sh` writes into
the tracked tree (check 12). Say so in the scripts' headers.

## Needs author decision

1. **F-3 (Lab A probes at HEAD).** Options: (a) make `lab-a-differences.mts` and
   `probe-lab-a-mutants.sh` read the chapter-state copies; (b) say in 5.1.11 that the two
   outputs are from the Lab A state (commit 5fd6602). **Recommendation: (b)**, one
   sentence, because the snapshot already exists for the listing and the scripts' saved
   outputs are verified real; (a) would re-run a 4-minute probe and could change the table.
2. **F-14 (limit boundary and limit forwarding).** Options: add one test (24 Lab B tests, 620
   in `npm test`, 282 in `server/`; update 5.1.12, the 5.1.16 cheat sheet line "Lab B: 619"
   and the key's count, progress, decisions), or disclose both gaps in the survivor text.
   **Recommendation: add the forwarding test** (a configured limit silently ignored is a
   real defect class and the fix is one test) **and disclose the boundary** (+30 words);
   the 5.1.16 line grows by zero words if "619" becomes "620".
3. **F-13 (exercise mutants at 77%).** Options: accept and say so, or strengthen `ex-drain`'s
   check with a duration assertion (46 of 82 killed now; the survivors are early-exit
   conditions and constants). **Recommendation: accept, relabel the four rows, state the
   shortfall in one sentence**; a duration assertion adds timing flake to a check that today
   is stable, and the chapter's own runs call it a "gap by design".
4. **F-4 (steps 1 and 7).** Scope and order of the +260 words. **Recommendation:** the order
   in F-4; stop when the chapter reaches about 6,750 words and leave 5.1.9 and 5.1.3 for the
   fix pass's last item.
5. **F-18 (counting convention).** **Recommendation:** keep "heading included", write it in
   the decisions once (a one-line entry), no text change.
6. **F-1 (the box in 5.1.7).** Whether to cite the advisory by number: the number is in the
   `History.md` the writer fetched. **Recommendation:** name the advisory by its package and
   version (`body-parser ^2.3.0`, Express 5.3.0 `History.md`) and leave the number to the
   reader, as the plan says.
7. **F-19 (decision log).** **Recommendation:** append the D29 correction and number the two
   dated entries D42 and D43; do not rewrite D29.
8. **Status.** With F-1 to F-4 and F-14 open, set Chapter 5.1 to "drafted" (not "complete")
   until the fix pass lands, as the write-chapter skill says.

## Resolution (2026-12-29)

All eight "Needs author decision" items were delegated to the fix pass and the reviewer's
recommendation was taken on each; no finding was declined. 5.1.1 to 5.1.15 are generated
by `examples/5.1/build-section.mjs` and 5.1.16 by `build-key.mjs`: every text fix is in
`examples/5.1/templates/` or `key-template.md`; both builders report "equal" and
`check-blocks.mjs` reports 0 problems (16 sections, 58 code blocks, 59 text blocks, 931
text lines).

Test counts: Lab B 24 tests (was 23), `npm test` **620** (was 619), `node --test
server/test/` **281** (unchanged: the new test lives in `api-express/test/`); the new and
contract files pass 46 of 46 ten times idle and ten times under eight busy loops.
Mutants (one at a time in a scratch copy, two runs, identical verdicts, 0 processes left,
git status and diff of `acme-orders` unchanged by the probe): Lab B 112 generated, 2
skipped, 110 run: 89 killed, 18 hung, 3 survive (the same three equivalent survivors;
only the scratch baseline moved, 51 to 52 tests); exercises 204 listed, 11 skipped, 193
run: 132 killed, 17 hung, 44 survive, grouped by reason, with the four rows relabelled.
The reviewer's own mutants B1 to B3 (`limit` +50, x5, -1), B4 (hard-coded 1 MiB) and B5
(`createExpressServer` dropping `bodyLimit`) are **all killed** by the new test (scratch
copy: 39 pass at baseline, 38 pass and 1 fail under B1, B2, B3, B5; B4 fails 2).
Chapter prose 6,817 words (cap 7,000; was 5,916); 5.1.16 is 1,442 (hard stop 1,450).

| Finding | Status | Where | What changed |
| --- | --- | --- | --- |
| F-1 | fixed | 5.1.6, 5.1.7, 5.1.8, 5.1.9, 5.1.10 (templates) | Five `::: version` boxes: `path-to-regexp` 8.4.2 resolved, not pinned (`router` asks `^8.0.0`); body-parser 2.4.0 default `limit` `'100kb'` and the advisory fixed in `^2.3.0` (Express 5.3.0 `History.md`, an invalid `limit` silently disabled the size check; cited by package and version, no CVE number); the async rejection reaches `next` from Express 5.0.0 (4.22.3 differs); `History.md` read 2026-12-29; `router` 2.3.0 for `listRoutes()` (the sentence moved into the box). |
| F-2 | fixed | 5.1.3, 5.1.4 | 5.1.3: "the request stayed open until the client gave up; in Section 5.1.4's run no server timeout closed the socket". 5.1.4: the run shows 0 bytes and an open socket after 1500 ms with `requestTimeout` 400; the inference (documented for receiving the request, this one was complete) is labelled "inference, not run" and names `server.requestTimeout` on nodejs.org/api/http.html. 5.1.7 and 5.1.13 say "no answer in 1500 ms". |
| F-3 | fixed | 5.1.11, `lab-a-differences.mts`, `probe-lab-a-mutants.sh`, `lab-b-await-check.sh` | Option (b): 5.1.11 says the differences and mutant outputs are from the Lab A state (commit 5fd6602) and that the scripts read the live tree; the three script headers say so (and that `lab-b-await-check.sh` writes inside the tracked tree). Saved outputs kept. |
| F-4 | fixed | 5.1.2, 5.1.3, 5.1.4, 5.1.7, 5.1.8, 5.1.9, 5.1.10 | Step 1: one failure sentence each in 5.1.3, 5.1.4, 5.1.7, 5.1.8, 5.1.9 (the 5.1.7 one is the `no parser 200 undefined` line the run prints; the 5.1.8 one is the Express 4 hang). 5.1.10 got symptom (`layer.regexp` is `undefined`), diagnosis (typings describe Express 4), fix (`listRoutes()`) and a testing sentence. 5.1.2 says the `EADDRINUSE` case stays "not run" and is the symptom of importing the app. 5.1.7's mistake says the value is shown, the `TypeError` not run. |
| F-5 | fixed | `router.mts:3`, `request-context.mts:3`, 5.1.11, 5.1.12 | "Section 4.7.11" in the two source comments and the 5.1.12 template; the book listings follow the files. |
| F-6 | fixed | 5.1.3, 5.1.8 | `app.handle` is defined at first use ("the method the listener calls for each request"); 5.1.8 cites Section 5.1.3. |
| F-7 | fixed | 5.1.2 | The three timeouts can be set on the returned server (typings, not run); only the check interval needs `createServer`. |
| F-8 | fixed | 5.1.5, 5.1.10, `key-template.md` | Source-shown: 5.1.5 quotes the `route.js` excerpt (`method === 'head' && !this.methods.head`); 5.1.10 cites the "append automatic head" lines; the item is gone from "What we did not verify". |
| F-9 | fixed | 5.1.8, 5.1.4 | The mistake says answering twice throws (as `headers-sent.mts` ran) and that `next()` after an answer lets a later layer answer again, "not run here"; 5.1.4 says the same with the pointer. |
| F-10 | fixed | 5.1.7, 5.1.13 | "no answer in 1500 ms"; what ends the wait was not run. |
| F-11 | fixed | 5.1.16 | Answer 3: an array of segments (Express 4 gave one string: recalled, verify at the migration guide); answer 7: `HEAD` added after the declared methods, in order. |
| F-12 | fixed | `body.mts` (+ output twice), 5.1.7, 5.1.8, 5.1.3, 5.1.14 | `req.is` shown by three new runs (`json`, `application/vnd.api+json`, `false`; `null` for no body stated from the docs, not run); `writableEnded` and `writableFinished` explained in 5.1.8; `res.sendStatus` named in 5.1.3's "Not run"; exercises 2 and 5 name the call. |
| F-13 | fixed | `exercise-mutant-reasons.tsv`, 5.1.14 | Option: accept. 5.1.14 says the plan asked for 90% and 77% was reached, `ex-drain` is the weak one (46 of 82) because it asserts no duration and no early exit. The two `markReady` rows are "Gap" (a test could send `/livez` and `/readyz`); the two `5_000` rows are "Gap by design", as the `200` rows. Probe re-run twice, identical. |
| F-14 | fixed | `express-server.test.mts`, 5.1.11, 5.1.12, 5.1.16, `probe-lab-b.sh` outputs | The test "a configured bodyLimit reaches the router" (limit 10: 10 bytes give 400 `INVALID_ORDER`, 11 give 413) joins and pins the boundary, so no gap is disclosed; 5.1.11 says Lab A pins the 413 and the default's size is its survivor. 24, 620, 281 and 46 updated in one pass; Lab B mutants re-run twice. |
| F-15 | fixed | 5.1.4, 5.1.6, 5.1.8, glossary | "Default final handler" defined in 5.1.6 before the first code comment that uses it; "error-handling middleware" defined at first use in 5.1.4 (four parameters, Chapter 5.2); "(Section 1.7.3)" in 5.1.8; two glossary rows. |
| F-16 | fixed | 5.1.1 | A scenario (the Express 4 service whose `async` handler hangs), a five-clause objectives sentence, the extra prerequisites (4.6.8, 4.7.10, 1.6.4, 4.11.3, 4.11.6, 4.11.12) and `@types/node` 26.6.6 in the box. 215 words against the plan's 150 (plan change, D45). |
| F-17 | fixed | 5.1.12 | "Sections 4.11.3 (`drainServer`), 4.11.6 (probes) and 4.11.12 (`startApp`)". |
| F-18 | fixed | `course/decisions.md` | D44: the interview-note count includes the bold heading (whitespace split); no text change. |
| F-19 | fixed | `course/decisions.md` | D29 correction appended (75 added, none removed, `happy-dom` entry unchanged); the 5.1.15 and 5.1.16 entries are D42 and D43; D45 is the fix pass. D29 itself is not rewritten. |
| N-1 | fixed | 5.1.13 | The three `@@lines` blocks also match the saved `$` command line. |
| N-2 | fixed | 5.1.11, 5.1.12, `probe-lab-b.sh` | Both say the commits are in this repository's history; the `--stat` command is limited to `server/src`, so it prints the one file the book describes. |
| N-3 | fixed | `serve-express.test.mts` | `String(await freePort())` instead of the literal `"3702"`. |
| N-4 | fixed | `probe-lab-a-package.sh`, `lab-a-package-output.txt` | The output says "lost dev, now devOptional: @types/react, csstype" and "now production: debug, ms"; run twice, identical. |
| N-5 | fixed | templates 5.1.2, 5.1.3, 5.1.7 | The paragraphs with a prose line over 90 characters were re-wrapped (a script check over the built sections finds none). |
| N-6 | fixed | the three script headers | See F-3. |

Changes beyond the findings: `probe-exercise-mutants.sh` still prints bash's "Killed"
notice for its proof line (a pid that differs per run); as before, the saved output
files have that one line removed. The plan's rule that the key lists the obligations
paid was not added (the key is 8 words from its hard stop); the paid list is in the
review's check 9 and the plan's obligations table. Not edited: any file of Chapters 4.1
to 4.11 (no factual regression found).

