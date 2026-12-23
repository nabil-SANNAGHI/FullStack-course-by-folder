# Part 04 Review (FINAL, chapters 4.1-4.11) - Node.js

Date: 2026-12-23. Scope: book/04-nodejs (11 chapters, 171 section files), acme-orders/server,
examples/4.1-4.11, course/glossary.md, progress.md, outline.md, decisions.md, versions.md,
against course/plans/part-04.md, the chapter plans and reviews/chapter-4.1.md to 4.11.md.
Branch claude/part-04-nodejs, HEAD 8bf24a1 ("Chapter 4.11 complete"). Node.js 26.14.0
(`source /opt/nvm/nvm.sh && nvm use 26`). The reviewer edited no book section, example, code,
plan or course file; the only file written is this one. Every probe ran one at a time; no
Docker daemon and no server was started by this review (the lab tests start their own port-0
servers and close them); `pgrep` after the runs found no node or docker process left, and
`git status` was clean before this file was added. Part 04 chapters were not re-reviewed in
depth: this review samples them for regressions and checks what no single chapter review can
see (ownership across chapters, promises, shared numbers, bookkeeping).

Verdict: **ready to close Part 04 after the one Major (M-1) is decided.** Nothing is a build,
test, type, reference or format failure.

Counts: blocker 0, major 1, minor 7, nit 5 (13 findings). Needs author decision: 3 items
(section 8).

## Gates, all run now

| Gate | Result |
| --- | --- |
| `node scripts/check-book.mjs` | 646 files, no problems |
| `node scripts/check-refs.mjs` | 4,020 references, 0 broken, 132 forward (every Part 04 forward target is a Chapter 5.1, 7.9, 8.2, 8.5, 8.11, 8.12 or 9.3 outline entry; titles fit the claims) |
| `npm run typecheck:examples` | both tsconfigs ok |
| `acme-orders: npm run typecheck` | exit 0 (`tsc && tsc -p web && tsc -p web-next && tsc -p server`) |
| `acme-orders: npm test` | **569 tests, 569 pass, 0 fail** (matches 4.11.11:1328 and 4.11.12:1248) |
| `acme-orders: node --test server/test/` | **263 tests, 263 pass, 0 fail** (matches 4.11.11:1334 and 4.11.12:1254) |
| `site: npm test` | 14 pass, 0 fail |
| `examples/4.11/check-blocks.mjs`, `build-section.mjs --check`, `build-key.mjs --check` | 0 problems; every 4.11 file "equal" |
| Book code blocks headed `// file:` against the real files (script, all Part 04) | 390 blocks: 384 identical, 1 ordered excerpt, 5 differ (see section 5: all are earlier lab snapshots that later labs replace, each says so) |
| Re-run of 14 deterministic examples (4.3, 4.5, 4.6) against their saved output | 13 identical; `examples/4.5/fd-baseline.mts` printed `fd 21` against the saved `fd 20` (environment-dependent descriptor number, not a regression; N-5) |

Test-count chain (306 root tests plus server tests), each step checked in the book's own
`ℹ tests` lines and by arithmetic: 4.1 310 (307 after Lab A), 4.2 317 (316 after Lab A),
4.3 329 (323, 326), 4.4 346 (335), 4.5 368 (355), 4.6 381 (374), 4.7 403 (396), 4.8 444
(421), 4.9 476, 4.10 519, 4.11 569 (546 after Lab A). Server-only: 263 = 569 - 306. Every
"baseline was X" sentence in the labs matches the previous lab's end figure. No stale
pre-review figure (566 / 260) survives anywhere in book/, README or course/.

## 1. Term ownership and glossary

Method: plan section 3.1 table against the glossary (script over 926 rows, 261 of them 4.x);
every 4.x row's section file exists and contains the term (compound rows checked by part);
bold definitions across the 171 files (script: same bold phrase in two chapters); first
appearance scan of the owned terms that the Part plan restricts (`highWaterMark`,
`pipeline(`, `AsyncLocalStorage`, `SIGTERM`, `node:child_process`, `node:cluster`,
`createServer`, `z.object`, `Buffer.alloc`, `new Worker(`, `readyz`, `heapsnapshot`).

- No duplicate glossary term (case-insensitive, backticks stripped). The five same-stem pairs
  are deliberate Node-sense rows: `backpressure` (3.7.6) / `backpressure (Node stream sense)`
  (4.4.4), `binding` (1.1.3) / `binding (Node.js sense)` (4.1.2), `chunk` (1.8.7) / `chunk
  (stream)` (4.4.2), `error code` (1.7.2) / `error code (ENOENT, EEXIST, EACCES)` (4.5.6),
  `flush (logger)` (4.8.11) / `flush(callback)` (4.4.6). All five match plan section 3.
- Every term of the plan's section 3.1 table has a glossary row at its owner chapter (50
  terms looked up). No bold definition appears in two chapters (the only repeated bold
  phrases are teaching labels: "Mistake", "Trade-off", "Security", "Testing").
- No use-before-definition: every early hit of a restricted term is a named pointer or a
  case the plan's "Allowed before taught" table permits (`AsyncLocalStorage` named in
  4.2.4 and 4.2.15 with "Chapter 4.6"; `SIGTERM` once in 4.5.10 with "shutdown is Chapter
  4.11"; `node:child_process` in 4.5.5 / 4.5.11-12 as a test helper with "Chapter 4.9 covers
  `spawn`"; `createServer` in 4.1.5, 4.1.8, 4.4.9 as probes with a Chapter 4.7 pointer).
- N-1 (nit). Two glossary rows describe one mechanism: `correlation id (request id)` (4.8.6)
  and `request id at the edge` (4.7.11) both state the `^[\w.-]{1,64}$` rule and the UUID
  fallback. 4.8.6 cites 4.7.11 as the edge owner, so it is not a double definition, and
  reviews/chapter-4.7.md item 4 knew it; but the plan gives "correlation id (request id)" to
  4.8 and 4.7.10 to 4.7.11 teach the id with no forward pointer to 4.8. Fix (word-neutral):
  one clause in 4.7.11 "(the log side is Section 4.8.6)", or merge the rows.
- N-2 (nit). Glossary "Defined in section" points one section off for two rows whose key
  word does not occur in the named file: `compaction (log)` -> 4.5.12 (the word "compaction"
  occurs only in 4.5.11; 4.5.12 says `compact()`), and `torn tail` -> 4.5.12 (the phrase is
  in no section; 4.5.12 says "a torn last line"; 4.5.5 says "torn"). Fix: re-point or add
  the phrase once.
- N-3 (nit). Glossary order: the header says alphabetical; about 15 of the 28 out-of-order
  neighbours that involve a 4.x row are real (for example `transfer list` before
  `SharedArrayBuffer`, `torn tail` before `--trace-gc`, `RSS (resident set size)` before
  `RouteContext`, `IPC channel` before `INP`); the rest are backtick/punctuation sort-key
  ambiguities. Same finding as Part 03 L-4; check-book does not enforce it.

## 2. Forward and backward references, promises paid

- All 27 pointers from Parts 01-03 into Chapter 4.x (23 in Part 01, 4 in Part 03) are paid,
  checked against plan section 3.3: 1.7.2 and 1.7.3 process-level handler -> 4.8.10;
  1.7.9 structured logging -> 4.8.6-4.8.9; 1.7.5 `fetch` and `EventEmitter` -> 4.7.8 and 4.6.4
  (`getEventListeners` is used in 4.6.4, 4.6.6, 4.10.8, 4.9.11); 1.6.2, 1.6.9, 1.6.13, 1.6.14
  worker threads -> 4.2; 1.8.3 worker module graph -> 4.2.4 ("Its own modules", states the
  1.8.3 promise); 1.8.8 `execFileSync` -> 4.9; 1.7.7 file API -> 4.5; 1.9.2 heap flag -> 4.11.8
  and secrets in snapshots -> 4.10.6 (line 104) and 4.10.10; 1.9.3, 1.9.8, 1.9.10 snapshots
  -> 4.10.6-4.10.8; 1.9.6 `--cpu-prof` -> 4.10.4; 1.11.9 `EventEmitter` -> 4.6; 3.7.6 "Node's
  `stream` module" -> 4.4; 3.11.3 and 3.11.5 container and "a check that acts on the 500" ->
  4.11.6 (4.11.6:11-15 states the 3.11.5 case).
- Part 04 forward pointers inside the Part resolve and the target teaches what is promised
  (sampled: 4.5.10 / 4.8.10 signals -> 4.11.2; 4.7.6 reverse proxy -> 4.11.10; 4.9.6 PID 1 ->
  4.11.7; 4.2.8 heap flag -> 4.11.8; 4.8.9 and 4.8.11 `flush()` -> 4.11.4 and 4.11.11; 4.9.8
  restart give-up -> 4.11.5).
- One wrong pointer found (m-1, section 6): 4.5.16:33 sends `child_process`
  to Chapter 4.11; the owner is 4.9.
- Every "No shutdown handling: see Chapter 4.11" comment in the 4.7-4.9 lab files is
  honest: 4.11 added `start-app.mts` and `serve-prod.mts` without editing those files (the
  diff from "Chapter 4.10 complete" to HEAD changes only `acme-orders/README.md` among
  pre-existing acme-orders files).

## 3. acme-orders across chapters

Constants read from the source against every place the book quotes them:

| Fact | Source | Book |
| --- | --- | --- |
| `PORT` default | `server/src/config.mts` 3671 | 4.8.3, 4.8.11, 4.8.12, README, GUIDE: 3671 (4.7.11's `--port 3661` usage line is the pre-4.8 snapshot, and 4.8.12:243 says so) |
| `DIAG_PORT` default | 3672 | 4.10.11: 3672 (the `3671` in the mutant table is the mutant's value) |
| image `PORT` / `HOST` / `DATA_DIR` | Dockerfile: 3000 / 0.0.0.0 / /data | 4.11.12:421: same; pod.yaml 3000 |
| `HOST` default | `startApp`: 127.0.0.1, invalid -> `ConfigError(["HOST"])` | 4.11.12:96 and 402, serve-prod.mts header: same |
| `SHUTDOWN_TIMEOUT_MS` | `limit(1, 600_000).default(10_000)` | 4.11.11:31, :70, :487; pod.yaml 10000; 4.11.10:73 |
| `READINESS_GRACE_MS` | `limit(0, 120_000).default(5_000)`, must be < timeout (else `ConfigError(["READINESS_GRACE_MS"])`) | 4.11.11:32, :72, :487, :528-533; pod.yaml 5000 |
| `DEFAULT_CHECK_MS` | 1_000 | 4.11.11:168, :182, :873 (band 500-3,000) |
| exit codes | `EXIT_FAILURE` 1, `EXIT_CONFIG` 2; shutdown 0 / 1; 143 / 137 are signal codes | 4.5.10, 4.8.10, 4.9.8, 4.11.2, 4.11.12: consistent |
| readiness check | `startApp`: `health.check("data directory", access(DATA_DIR, W_OK))` | 4.11.6 and 4.11.12 quote the same check; the saved lab output matches |

The 4.11 review fixes (probes.mts, start-app.mts, three tests) leave every earlier chapter
untouched ("No closed chapter (4.1 to 4.10) was edited", decisions.md 2026-12-23, and the
diff confirms it). The shared-code regression check found one real inconsistency, M-1.

- **M-1 (Major). The nesting rule "shutdown timeout must exceed the longest request" ignores
  the readiness wait that is spent inside it.** `createShutdown` gives all steps one
  deadline (`timeoutMs`), and `startApp`'s first step ("not ready") sleeps
  `READINESS_GRACE_MS` before "drain" starts. With the defaults the drain has
  10,000 - 5,000 = 5,000 ms, not 10,000. 4.11.10:59-61 says "`SHUTDOWN_TIMEOUT_MS` exceeds
  the longest request promised ... The readiness wait ... is not added: ... spent inside
  `SHUTDOWN_TIMEOUT_MS`", and `examples/4.11/nested-timeouts.mts` (4.11.10:73-80) prints
  `shutdown 10000 ms, longest request 8000 ms: ok` for an assumed 8 s request, which the
  defaults would cut after 5 s (the drain's `forced` path, exit 1). The same sentence is in
  the cheat sheet and answer key (4.11.16:44 "the shutdown timeout (readiness wait inside)",
  :483-486 "the timeout must exceed the longest request promised"), the glossary row for
  the nesting, and exercise 3 (`budget`, 4.11.16:195-221: "the readiness wait is not
  subtracted" is right for the grace-period side, wrong if read for the request side).
  4.11.4 and 4.11.11 never say the longest tolerable request is `SHUTDOWN_TIMEOUT_MS -
  READINESS_GRACE_MS`. This is the residue of the 4.11 review's F-1 (the readiness wait
  counted twice against the grace period): the fix correctly removed the double count on the
  grace side and left the request side unchanged. Fix (about 40 words, templates only):
  say the longest request must fit `SHUTDOWN_TIMEOUT_MS - READINESS_GRACE_MS`, change the
  script's check to that and its assumed request to 4 s (or the defaults' room: 5 s), re-run
  `probe-orchestrator.sh` (two runs), rebuild 4.11.10 and 4.11.16 with the builders, update
  the cheat-sheet line and the glossary row. Alternatively keep the sentence and raise the
  lab default timeout to 15 s (then pod.yaml, the "10,000" figures and the 143/137 runs
  change: far larger). Recommend the first.

## 4. Part 04 lab arc against the plan

Every file the plan's section 6 table names either exists or has a recorded deviation:

| Plan file | Real | Recorded |
| --- | --- | --- |
| `server/src/child/export-process.mts` | `src/child/summary-process.mts`, `run-summary.mts`, `run-tool.mts` | decisions.md (4.9, line 10153) |
| `server/scripts/load.mts` | `server/bin/load.mts` | decisions.md (line 10159) |
| `src/diag/diag.mts`, `src/diag/request-timing.mts` | five diag modules and `bin/serve-diag.mts`; request-timing dropped; no server cache exists to bound with `lru-cache` | decisions.md 4.10 (lines 1072-1079 of the chapter plan, decisions entry) |
| `src/shutdown.mts` | `src/shutdown/shutdown.mts`, `shutdown-config.mts` | 4.11 decisions |
| `cluster-main.mts` / `serve.mts` changed by 4.11 | untouched; new `cluster-stop.mts`, `app/start-app.mts`, `bin/serve-prod.mts` | 4.11.12 decisions (earlier files not edited) |

`npm test` and `npm run typecheck` passed after every chapter per the section log, and pass
now. Lab tests use port 0 and close their servers; the 263-test server run left no process.
The plan's "no new heavy dependency" holds: `acme-orders/package.json` gained no dependency
for Part 04 (only the `typecheck`, `test` glob and `dev:server` script lines).

- m-6 (minor). Plan section 6 (a "binding" table) still lists the planned names; the
  deviations live only in decisions.md and the chapter plans. Part 03's final review amended
  its plan; Part 04's plan was not amended. See Needs author decision 2.

## 5. Sampled regressions

- Book code against real files (390 headed blocks): the five that differ are 4.2.10's
  `price-worker.mts` and `price-pool.mts` and `flaky-worker.mts` (4.3.10 later changes the
  pool to accept frames) and 4.7.11's `http-server.mts` and `serve.mts` (4.8.12 wires the
  config, logger and errors). Each later lab says what it replaces; not defects.
- 4.11.12's quotations of `start-app.mts`, `probes.mts` and the container files equal the
  files after the review fixes (check-blocks 0 problems; independent compare: identical).
- Deterministic examples re-run (14 of 4.3, 4.5, 4.6): identical but `fd-baseline` (N-5).
- Word count, section 7 below; version boxes, section 6.

## 6. Versions, bookkeeping and documentation

Versions: every Part 04 `::: version` box names Node.js 26.14.0, TypeScript 6.0.3,
`@types/node` 26.6.6 and (4.7, 4.8) undici 8.12.4 / zod 4.6.7, matching course/versions.md
(Node row, @types/node row, the Part 04 runtime-fact blocks, the undici, pino and autocannon
notes). Docker 29.9.3 and `node:26.14.0-bookworm-slim` (digest) in 4.11 match the 3.11 rows.
No box names another Node version for the same tool; "v26.15.1" appears only as "current"
(20 mentions, plus 4.4.1 / 4.5.x docs quotes), consistent with the Node row.

- m-4 (minor). The plan (section 8) says version boxes read "run on 26.14.0; 26.15.1 is
  current". The wording drifts: 4.1-4.4 "(v26.15.1 is current; the pin is kept)", 4.5-4.6
  "(v26.15.1 current; pin kept)", 4.7-4.8 "(v26.15.1 current)", and **4.9, 4.10, 4.11 say
  nothing about 26.15.1**. No fact conflicts; a reader of 4.9-4.11 is not told the pin is
  not the newest release. Fix: one clause in each of the three boxes (about 6 words each).
- m-2 (minor). `course/progress.md` Part 04 block still says `Status: planned (Part plan
  only; chapter plans are written one chapter at a time)`, and has no "Part status:
  complete ... chapters, sections, prose words" line and no "Part review: ..." line like
  Parts 01-03. The chapter table (4.1-4.11 all `complete`) and the "Next:" line (final review
  of Part 04) are correct. Fix after this review: status line, Part status line (11 chapters,
  171 section files, 75,395 prose words, budget 70,400 / ceiling 77,000), Part review line
  pointing at this file, and the "Next:" line to Part 05.
- m-3 (minor). acme-orders/README.md lines 7-8 still describe `npm test` as "`src/`, `web/`
  and `web-next/test` tests" and `npm run typecheck` as "`tsc` on src/, `tsc -p web` and
  `tsc -p web-next`" (no `server/`, no `tsc -p server`), though line 18 says `server/` is
  covered; README does not list `server/bin/serve-prod.mts`, `server/Dockerfile` or
  `server/deploy/pod.yaml`. GUIDE.md line 163-164 (`npm run typecheck # tsc for src/, web/
  and web-next/`) has the same omission, and GUIDE's acme-orders block lists only
  `dev:server` for Part 04 (no `serve-cluster`, `serve-diag`, `serve-prod`, Dockerfile
  build or `load.mts`). Fix: edit the two lines in each file and add three commands to GUIDE.
- m-1 (minor). book/04-nodejs/4.5.16-summary-answer-key.md:33 sends the not-fetched
  `child_process` doc page to "(Chapter 4.11)"; Chapter 4.9 owns `child_process`. check-refs
  cannot see it. Fix: "Chapter 4.9".
- m-5 (minor). outline.md and decisions.md: outline entries (171 files) and titles match the
  book headings and file names for all 11 chapters; decisions.md has an entry for every
  chapter and review fix. The Part-level entry (a "Part 04 final review" decision recording
  the outcome of Needs-author-decision items) does not exist yet, as expected before this
  review; add it with the fix pass.
- m-7 (minor). Generated-file marker. Sections of 4.7 (6 files), 4.8 (12), 4.9 (16), 4.10
  (16) and 4.11 (16) begin with `[//]: # (Generated by build-section.mjs from
  templates/...; edit it.)`; 4.1-4.6 and Parts 01-03 do not. It does not render (Pandoc
  HTML: 0 hits) and check-book, check-refs and the site test pass, but the style guide does
  not mention such a line, and a hand edit of a generated file is silently overwritten by
  the next `--check`/build. Fix: either mention the convention in course/style-guide.md
  (and CLAUDE.md "File map") or move the marker to a non-book file. See Needs author
  decision 3.

## 7. Word counts (`node scripts/word-count.mjs`)

| Chapter | Prose | Cap headroom | Plan budget 6,400 |
| --- | --- | --- | --- |
| 4.1 | 6,991 | 9 | +9% |
| 4.2 | 7,000 | 0 | +9% |
| 4.3 | 6,977 | 23 | +9% |
| 4.4 | 6,528 | 472 | +2% |
| 4.5 | 6,913 | 87 | +8% |
| 4.6 | 6,471 | 529 | +1% |
| 4.7 | 6,981 | 19 | +9% |
| 4.8 | 6,974 | 26 | +9% |
| 4.9 | 6,993 | 7 | +9% |
| 4.10 | 6,655 | 345 | +4% |
| 4.11 | 6,912 | 88 | +8% |
| Total | 75,395 | | +7.1% over 70,400; under the 77,000 Part ceiling |

All eleven are inside 5,500-7,000 and inside the plan's "within 10% of budget" rule
(maximum 7,040). Code words total 362,551 for the book as a whole (Part 04 code words
2,225-27,876 per chapter, largest 4.10).

- N-4 (nit). Six chapters sit within 30 words of the 7,000 hard cap (4.2 at exactly 7,000,
  4.9 at 6,993, 4.1 at 6,991, 4.7 at 6,981, 4.3 at 6,977, 4.8 at 6,974) and 4.11.16 is at
  its ceiling. Any
  fix from section 3, 6 or 8 that adds words to 4.1, 4.2, 4.3, 4.7, 4.8 or 4.9 must cut the
  same number elsewhere. M-1's fix lands in 4.11 (88 words free) and 4.11.16 (at ceiling:
  cut a hedge there, as the 4.11 review proposed). m-4 adds about 6 words to 4.9 (7 free),
  4.10 and 4.11.
- N-5 (nit). `examples/4.5/fd-baseline.mts` prints the descriptor number the next
  `openSync` returns (`fd 20` saved, `fd 21` in this session). The number depends on how many
  descriptors the launching process inherited. If 4.5.3 prints it as an exact value, say
  "20 here; the number varies with the launcher" once.

## 8. Needs author decision

1. **M-1, the readiness wait inside the shutdown timeout (Major).** Decide now or defer to
   the fix pass. Recommendation: correct the rule on the request side (longest request must
   fit `SHUTDOWN_TIMEOUT_MS - READINESS_GRACE_MS`), change `nested-timeouts.mts` and its
   saved output, rebuild 4.11.10 / 4.11.16 from the templates, and fix the glossary row;
   keep the lab defaults (10 s and 5 s), which every saved run, test and pod.yaml uses.
2. **Amend course/plans/part-04.md section 6 (lab arc table) to the as-built file names, or
   leave decisions.md as the only record (m-6).** Recommendation: amend it with one
   "As built (2026-12-23)" column or paragraph naming the five deviations in section 4, as
   Part 03's final review did, so the next Part's plan reads the real structure
   (`server/src/app/start-app.mts`, `shutdown/`, `diag/`, `bin/serve-prod.mts`,
   `bin/load.mts`) rather than the planned one.
3. **The generated-file marker in 4.7-4.11 (m-7).** Recommendation: keep the generators
   (they enforce block equality, a real gain: the 4.11 review's evidence base) and document
   the convention in course/style-guide.md and the CLAUDE.md file map in one sentence each;
   do not strip the marker, because it warns authors to edit the template.

Everything else above (m-1 to m-5, N-1 to N-5) is a meaning-preserving fix the fix pass can
apply without a decision. Nothing found blocks starting Part 05.

## Resolution (2026-12-23)

Status: fixed (changed), accepted (recorded, no change), decided (author-delegated decision,
decisions.md 2026-12-23 "Part 04 final review fixes").

| Id | Status | What was done |
| --- | --- | --- |
| M-1 | decided | Rule corrected on the request side: the longest request must fit `SHUTDOWN_TIMEOUT_MS - READINESS_GRACE_MS`. `nested-timeouts.mts` checks the drain (5,000 ms) against an assumed 4 s request; `probe-orchestrator.sh` re-run twice (identical), saved outputs replaced; 4.11.10 and 4.11.16 rebuilt by the builders (`--check` equal, check-blocks 0 problems); glossary row, key item 10 and checklist line fixed. Defaults 10 s and 5 s kept. Exercise 3 and quiz item 3 state the grace-period side only, which is still right: unchanged, no mutant re-run. 4.11.16 cut a hedge ("the check is arithmetic only") and ends at 1,509 (ceiling 1,512). |
| m-1 | fixed | 4.5.16:33 now says Chapter 4.9; no word change; recorded in decisions.md. |
| m-2 | fixed | progress.md Part 04 block: Part status (11 chapters, 171 files, 75,385 words), Part review line, Next: Part 05 planning. |
| m-3 | fixed | acme-orders/README.md lines 7-8 and GUIDE.md describe `npm test` and `npm run typecheck` with `server/`; GUIDE lists serve-cluster, serve-diag, serve-prod, load.mts and the Dockerfile build with pod.yaml (README already named serve-prod, Dockerfile and pod.yaml). |
| m-4 | fixed | One wording, "(v26.15.1 current)", in every Part 04 version box that names it; added to 4.9, 4.10, 4.11 (Node row of course/versions.md confirms 26.15.1 and the kept pin), shortened in 4.1-4.6. |
| m-5 | fixed | Part-level entry added to decisions.md. |
| m-6 | decided | "As built (2026-12-23)" paragraph in course/plans/part-04.md section 6 names the five deviations. |
| m-7 | decided | Generators and marker kept; one sentence each in course/style-guide.md section 6 and the CLAUDE.md file map. |
| N-1 | fixed | The 4.8.6 glossary row points to the 4.7.11 row for the accept-or-UUID rule, which points back for the log side; no prose change. |
| N-2 | fixed | `compaction (log)` -> 4.5.11; `torn tail` row renamed `torn last line (torn tail)` at 4.5.12. |
| N-3 | fixed | Fifteen Part 04 rows moved to their alphabetical place; the remaining neighbour pairs are punctuation or space sort-key ambiguities or Parts 01-03 rows, left as in Part 03 L-4 (check-book does not enforce order). |
| N-4 | accepted | Noted; every fix here was word-neutral or net-negative in 4.1, 4.2, 4.3, 4.7, 4.8 and 4.9. |
| N-5 | accepted | fd number depends on the launcher: recorded in decisions.md; 4.5.3 unchanged (no word room). |
