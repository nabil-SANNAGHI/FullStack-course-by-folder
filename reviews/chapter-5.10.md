# Review — Chapter 5.10 NestJS in Production

Reviewed 2027-01-01 on branch `claude/part-05` (HEAD 187a111, "Section 5.10.16: Summary,
cheat sheet, further reading, answer key"), Node.js **26.15.1** (`source /opt/nvm/nvm.sh &&
nvm use 26`), the repository's own `node_modules` (Nest 12.8.0, `@nestjs/terminus` 12.2.1,
`@nestjs/platform-fastify` 12.8.0, `fastify` 5.12.10, `hono` 5.0.7). The reviewer edited no
book, example, plan, course or acme-orders file: `git status --short` was empty after every
probe. Scratch work (a 30-run signal race driver, a six-run load loop for the clinic, an
`npm ci --dry-run` on the old and the new `package.json` and lock) lives in the session
scratchpad. Tests and probes ran one after the other; busy loops (`node -e 'for(;;){}'`) were
started by pid and killed by pid; no `pkill`, no `git stash`, no push, no Docker daemon
started (the saved image run was checked against the Dockerfile and the test files, not
re-run). No process was left (`pgrep` empty at the end).

Verdict: **ready after fixes** (no blocker, 2 major, 14 minor, 5 nit; 21 findings). The
evidence base is good: **every printed example re-ran equal to its saved file** (ten Nest
examples, `choosing`, `startup-cost`, `request-cost`, the clinic six times under eight busy
loops, the six exercise checks, the Lab A demo, the Lab A survivor probe and **all three hang
scripts**, which reproduce `g69` and `m24` as plain exit 124 and forced exit 1), the `-run1`
twins of 23 saved outputs are byte-equal, `test:nest` is **336 pass, 0 fail, 0 skipped**
(alone, and three more times under eight busy loops on four CPUs), and every gate is green.
The hang proofs keep the plain exit and the forced exit apart, no survivor is called a hang,
and the 5.9 bugs (the overwritten exit code, a slow pass counted as a hang) did not return. What
is open: **F-01, the chapter explains why client throughput misleads with "one client is the
limit" and the key says "the slowest server looked fastest": neither is shown by a run, and the
saved samples (and a third run of mine) contradict the second; F-02, the 5.9.7 promise "the
production route is Chapter 5.10's" (a readiness route that asks the quote service) is not
paid: the details route reads only the coordinator's snapshot and no section says so.**

Counts: blocker 0, major 2, minor 14, nit 5 (21 findings).

Word budget (state for the fix pass): `node scripts/word-count.mjs` gives **6,215** prose
words (rule: at or below 6,300 before review: met; cap 7,000; at or below 6,950 after the fix
pass): 735 free. Section words / ceiling: 5.10.1 200/205, 5.10.2 379/421, 5.10.3 385/410,
5.10.4 376/421, 5.10.5 345/389, 5.10.6 350/367, 5.10.7 349/367, 5.10.8 374/378, 5.10.9
369/400, 5.10.10 324/356, 5.10.11 359/410, 5.10.12 372/400, 5.10.13 230/248, 5.10.14 137/140,
5.10.15 251/270, 5.10.16 1,415/1,450 (hard stop). Applying every text fix adds about 200 to 260
words (F-01 +25, F-02 +30, F-03 +10, F-04 +10, F-05 +15, F-06 +6, F-07 +10, F-08 +25, F-10
+25, F-14 +15, F-16 +10, F-12 depends on the decision), ending near 6,450. **Ceilings that
bind: 5.10.8 has 4 words of room (F-07 needs about 10: trim 6 words of its step 8), 5.10.1
has 5 (F-09 replaces words, adds none), 5.10.14 has 3 (no fix needs words there), 5.10.6 has
17, 5.10.7 has 18, 5.10.13 has 18 (F-01 needs about 25: trim 7 words of the case texts or
raise that ceiling by a decision), 5.10.16 has 35 (F-04 +10; the cheat sheet of F-12 does not
fit).** All 16 files are generated: text fixes go in `examples/5.10/templates/` and
`examples/5.10/key-template.md`, then `build-section.mjs` / `build-key.mjs` re-run
(`--check`); a printed example is fixed in its own file. Line numbers below are of the
generated book files (`book/05-express-nestjs/`).

## Checks run and results

1. **Gates** (sequential). `node scripts/check-book.mjs`: "806 files checked, no problems".
   `node scripts/check-refs.mjs`: "4942 reference(s), 0 broken, 165 forward".
   `node examples/5.10/check-blocks.mjs`: "16 sections, 46 code blocks, 43 text blocks,
   1066 text lines; 0 problems". `build-section.mjs --check` and `build-key.mjs --check`
   for 5.1 to 5.10: all "equal"; `check-blocks` of 5.1 to 5.10: 0 problems each.
   `npm run typecheck:examples`: four configs "ok". `cd acme-orders && npm run typecheck`:
   exit 0. `cd acme-orders && npm run test:nest`: **336 pass** (320 + 16: adapters 4,
   dockerfile 5, production-deps 3, upgrade-checklist 4). `cd site && npm test`: 14 pass.
   Tree clean after each.
2. **Examples re-run and compared** (`node scripts/run-nest-example.mjs examples/5.10/<x>.mts`,
   `cmp` against the saved file after its `$` header): `logging`, `health`, `adapters`,
   `build`, `upgrade`, `quiz`, `shutdown` (twice), `choosing` (`node` direct), `startup-cost`,
   `request-cost`, `clinic`: all equal. `clinic` a further **six times under eight busy loops**
   on four CPUs: all six equal, including the two yes/no lines of case 5 (see F-18).
   `bash examples/5.10/exercises/run-all.sh`: equal. `lab-a-demo.sh` (reserved port 3745):
   equal. `probe-lab-a-survivors.sh` (1 min 37 s): equal. `probe-lab-a-hang.sh`,
   `probe-lab-b-hang.sh`, `probe-lab-b-hang-sample.sh`: equal to the saved outputs (`g69` and
   `m24`: "plain: exit 124, ended by the limit", "forced: exit 1"). The saved `-run1` twin is
   byte-equal to its file for 23 outputs (logging, health, shutdown, clinic, request-cost,
   startup-cost, build, upgrade, choosing, adapters, quiz, exercises, both mutant runs and
   detail files, exercise mutants, image, survivors, demo, both test lists).
   **Not re-run** (hours, or a Docker daemon): the full Lab A (152) and Lab B (216) mutation
   runs, the 232 exercise mutants, the image build. Their arithmetic was checked instead: Lab A
   133 + 0 + 1 + 12 = 146 (by-file column: 3+2+23+10+83+6+12+1+6 = 146, survivors 2+7+2+1 = 12);
   Lab B 210 + 1 + 5 = 216 (by file 69+9+4+6+60+64+4 = 216); exercises 219 + 1 + 0 + 12 = 232,
   per-area 31+27+22+15+43+82 = 220 killed, survivors 1+0+0+0+7+4 = 12; the new tests are
   6 + 3 + 11 + 6 + 1 = 27 (293 to 320) and 4 + 5 + 3 + 4 = 16 (320 to 336).
3. **Probes of my own.** (a) `npm ci --omit=dev --dry-run --ignore-scripts` on the
   `package.json` and lock of commit `ba2a8c0` (before Lab B) and of HEAD in scratch folders:
   both print "add @nestjs/microservices 12.8.0" and "added 119 packages": D439 and the
   5.10.8 claim hold (the lock marks it `devOptional`, `@nestjs/core` lists it as an optional
   peer: read in `node_modules/@nestjs/core/package.json`). (b) The shutdown example's mode
   `both` (two owners, no held step), 30 runs idle and 30 runs under eight busy loops: **60 of
   60 exit with code 0** (F-03). (c) A scan of every package imported by `api-nest/bin`,
   `server/src`, `src` and `api-express/src` (F-13). (d) `request-cost` a third time (F-19).
4. **Facts read in the installed packages.** `ConsoleLogger` options `structuredParams`,
   `flattenParams`, `redact`; optional `fatal` in `LoggerService`; `useProcessExit`,
   `return503OnClosing`, `forceCloseConnections`; the `preview` comment "not instantiated &
   resolved"; `snapshot`; the `@deprecated` note of the built-in indicators' `timeout` (use
   `.withTimeout`); `beforeClose` in the Express adapter and the order in
   `nest-application-context.js` (destroy, before-shutdown, then shutdown hooks; the adapter
   close between); the optional peers of `@nestjs/platform-fastify` (three, see F-20). All hold.
   No invented API found; what is recalled carries "recalled, verify at <page>" except the two
   sentences of F-06.
5. **Teaching steps** (core sections 5.10.2 to 5.10.10). Step 2 (intuition): present in all
   nine (one sentence each, before the definition). Step 6 ("what if"): present in all nine
   (5.10.9's is "what if it does not apply?", one sentence). Step 7 (broken code, diagnosis,
   fix): present in all nine. Step 8 (trade-off): present in 5.10.7 to 5.10.10; in 5.10.2 to
   5.10.6 it is the closing "a script with no Part 04 logger needs no adapter" type sentence.
   Step 9 (performance, security, testing): present, marked "Step 9" in 5.10.8 to 5.10.10.
   Bullets and tables: the objectives list of 5.10.1 (anatomy item 2) and the question lists
   of 5.10.15 are the only list-heavy sections (not measured to the percent); the tables of 5.10.6, 5.10.7 (measurements)
   and 5.10.10 (a comparison) are legitimate.
6. **Teaching, references and terms.** Every printed example was saved, run twice (`-run1`)
   and pasted; no port, pid, path, date or duration is printed (prose names ports 3745 and
   3746 for the demo and the image: fine). Cited sections exist and the semantic spot checks
   hold (4.10.4 CPU profiles, 4.11.6 probes, 4.11.8 heap flag, 4.11.10 Kubernetes probes,
   4.11.11 coordinator, 5.5.9 filters, 5.3.9 hooks, 5.1.11 shared suite, 5.4.10 serialization)
   except the attribution of F-11. Part 05 obligations O1 to O9 and O11 are paid (O1 and O7
   as stated "unmeasured"); O10 is not (F-02). Glossary: every bold term of 5.10.2 to 5.10.10
   has a row except "pipeline" in the Nest sense (F-15).
7. **Version claims.** Every version in the boxes equals `course/versions.md` and the installed
   package (`hono` 5.0.7, `fastify` 5.12.10, `@nestjs/terminus` 12.2.1, `express` 5.3.0, Nest
   12.8.0, TypeScript 6.0.3); `versions.md` rows for 5.10 exist and are consistent with
   `upgrade-checklist.test.mts` (the test reads `../course/versions.md`: see the note in F-13).
   The "Node 26.14.0 in the image, 26.15.1 in the runs" statement is in every box that needs it.

## Findings

### Blocker

None.

### Major

**F-01 (major) The chapter explains the misleading client throughput with a cause no run shows,
and the key's model answer says something the samples contradict.**
`5.10.6:216-217`; `5.10.10:120` ("the generator limits client throughput");
`5.10.13:362-364`; `5.10.16:57-59` (interview answer 5). 5.10.6 says of the rows where `node:http` (the cheapest, 38 us) shows the lowest
throughput (8,348 and 8,749) and Nest on Fastify with the pipeline the highest (11,294 and
11,357): "One process issues every request, which fits a generator at its limit; I did not
profile it" (a hedge, good). The clinic (case 5) then states it as fact, "One client is the
limit, so servers look alike while their CPU per request differs", and the key answers "the
one-process generator saturates first, so **the slowest server looked fastest**". The section
brief's rule is "give a cause only if a run or the shipped source shows it". **Evidence
against, from the saved samples** (`request-cost-samples.txt` and `-run1`): a generator at its
limit would give every server the same throughput; instead the cheapest server is the
about a quarter lower (8,348 and 8,749 against 11,011 to 11,357 for three of the four Nest
rows),
and **the slowest server by CPU** (Nest on Express with the pipeline, 100 and 101 us) shows
9,010 and 9,340, in the middle, not at the top. **My third run** (`request-cost.mts` with
`SAMPLES`, idle machine) shows the same pattern: `node:http` 6,556 per second is the lowest,
Express 7,904 and Fastify 7,715 are below Nest on Express 9,042 and Nest on Fastify 8,959.
So the reproducible fact is "client throughput did not follow server cost (it ran the other
way for the bare servers)"; "the generator is the bottleneck" is an untested hypothesis, and
the bare servers being slower than Nest suggests another effect (connection handling, a
difference in response headers) that nobody looked at. The chapter's advice (measure server
CPU) stays right. **Fix (recommended; Needs author decision between a and b):** (a) reword,
no new run: 5.10.13 case 5 "Client throughput did not follow server cost: the cheapest server
showed the lowest figure (Section 5.10.6), and I did not find out why. Fix: measure the
server's CPU"; key answer 5 "Follow-up: throughput ran the other way, the cheapest server
looked slowest, so the generator's figure cannot rank servers"; drop "one client is the
limit", "the generator limits" (5.10.10) and "the slowest server looked fastest" everywhere (`5.10.16:11` says "not client
throughput": fine); (b) find the cause with one run (two load processes at half the requests
each, or compare response headers of the `node:http` server and Nest) and print it. Option (a)
is cheap and honest; (b) is worth a sentence only if it fits the ceiling of 5.10.6 (17 words).

**F-02 (major) The 5.9.7 promise "the production route is Chapter 5.10's" is not paid, and no
section says so.** `5.9.07:172-175` (read in the closed chapter), Chapter 5.10 plan
obligation O10, `5.10.03` whole. 5.9.7 teaches `checkQuotes(client, deadlineMs)`: a readiness
check "must call the service", a liveness check must not, "a failing dependency never fails
liveness; the production route is Chapter 5.10's". 5.10.3 keeps `/livez` empty (that half is
paid) but its only indicator, `ReadinessIndicator`, reads the coordinator's `Health`
snapshot (state and failing check names). `grep checkQuotes` finds it only in the 5.9.7 example
(not in `api-nest/src`, not in 5.10.*). `QuotesModule` is a service that leaves the process
(5.9.11), so the production health route of this app never asks it, and 5.10.3 neither
cross-references 5.9.7 nor says why (the prerequisites list names 5.9.7, but nothing in the
section uses it). **Fix (Needs author decision; recommended option 1):** (1) add two
sentences to 5.10.3 (about 30 words, trim 5 from its 25 of room): "Section 5.9.7's
`checkQuotes` is not wired: the lab's readiness is the service's own state, and a remote
dependency would be one more indicator built with `attempt(...).withTimeout(ms)`, as the
`slow` check shows (run 2); it never belongs in `/livez`." and add the cross-reference; (2)
wire it (an indicator over the quote client with a short deadline, one test, mutants re-run):
about +2 hours and a new mutation run; not recommended this late.

### Minor

**F-03 (minor) "The exit code is a race" is asserted, and the run it points to cannot show
it.** `5.10.4:341` ("and the exit code is a race (run 8)"); `5.10.13:357` ("the end is a race");
`5.10.16:49`. Run 8 prints only "ended by itself, code 0 or 1: true", which holds for a process
that always exits 0. **I ran the `both` mode 60 times (30 idle, 30 under eight busy loops on
four CPUs): 60 of 60 exited with code 0** (`{ 'code=0 sig=null': 30 }` twice). The two paths
are real (run 9 shows the second, code 1, when a step never ends), but which wins is not shown
to vary here. **Fix:** say what was seen: "two owners: the coordinator's steps and Nest's hooks
both run; the code is 0 or 1 depending on which path reaches the end first, and only the
second appeared here (run 9 makes it the only one)"; in the clinic and the key, "the exit
code is not the coordinator's alone". About +10 words in 5.10.4 (45 of room).

**F-04 (minor) The key's "What the mutants mean" generalises past the chapter's own counts.**
`5.10.16:461-465`. "Most were equivalent: no input can tell them apart." Across the labs and the
exercises there are 29 survivors (12 + 5 + 12): equivalent or unreachable 14 (Lab A 2,
exercises 12), deleted declarations that only `tsc -p api-nest` kills 9 (Lab A), missing
tests 6 (Lab A `m10`, Lab B 5). "Most" is false, and the nine are not equivalent (a declaration
that type-checks away is a different reason). Second sentence: "Lab B's five are deleted `COPY`
lines: the suite stays green, and **only running the image shows the fault**": 5.10.12 itself
shows two of the five (`g14`, `g18`) fail at `docker build` (TS5083, TS5058), so **building**
shows them, and only three need a run. **Fix:** "Of the 29 survivors, 14 were equivalent or
unreachable, nine were declarations that only the type check rejects, and six (Lab A's `m10`,
Lab B's five) were missing tests"; "the suite stays green; a build fails on two and a run on
three". About +10 words (35 of room).

**F-05 (minor) "No test names a port or waits for a clock" and "Every test uses port 0 and no
run waits on a clock" are not true of `serve-nest.test.mts`, which Lab A extends.**
`5.10.11:371`; `5.10.16:16`. Read in `acme-orders/api-nest/test/serve-nest.test.mts`: its
`freePort()` asks the system for a port, closes the probe and hands the number to a child
process (`PORT`), and `launch` polls for the "listening" row with `await sleep(10)` up to 2,000
times. The test Lab A adds to that file ("the served process's details route reads the
coordinator's Health") uses `launch`. `lifecycle.test.mts`, `nest-host.test.mts` and
`store-module.test.mts` also `sleep(30)` (older). The claim is true of the **eight new test
files** (adapters, dockerfile, production-deps, upgrade-checklist, health-details,
nest-logger, nest-boot-log, shutdown-owner: `grep` finds no port number and no timer), not of
the suite or of every test Lab A adds. **Fix:** 5.10.11: "No new test file names a port or
waits for a clock; the one test added to `serve-nest.test.mts` starts a child on a probed free
port and polls for its `listening` row, as that file already did"; 5.10.16:16: drop "Every
test uses port 0 and no run waits on a clock" or restrict it ("The tests of this chapter use
port 0 ...").

**F-06 (minor) 5.10.9 states two recalled facts as fact, inside a sentence that says "the
guide's headings name" them.** `5.10.09:157-162`. "The guide's headings name the six that
change code: ESM packages (a CommonJS app loads them by `require(esm)`, Node 20.19 or 22.12 and
later), Node requirements (the schematics need 22.22.3), Testing stack (Jest needs Node
24.9), ..." The headings (saved in `migration-headings.txt`) contain no version: "Jest needs
Node 24.9" and "Node 20.19 or 22.12" for `require(esm)` appear in no saved file (`grep 24.9`
over `examples/5.10/plan-probes/` finds nothing; D454 says "paraphrases what was read (Node
floors, Jest 24.9) under a recalled box"); only "22.22.3" is verified (the schematics'
`engines`, registry probe 10). The version box says the prose is recalled, but the reader of
the sentence cannot tell which parenthesis is which. **Fix:** write "(recalled: Jest needs Node
24.9)" and "(recalled: Node 20.19 or 22.12 and later)" and keep "(the schematics need 22.22.3)"
unmarked; or drop the Jest figure. +6 words (31 of room).

**F-07 (minor) Three printed blocks are not reproducible as written.** (a) `5.10.08:209-225`:
`$ npm pkg get devDependencies.@nestjs/microservices dependencies.@nestjs/microservices`
prints `devDependencies...` in the book; on HEAD (after Lab B) it prints
`"dependencies.@nestjs/microservices": "12.8.0"` (run: yes, verified). The block is a record of
the tree before Lab B, and nothing in the section says so ("Finding: ... is a dev dependency"
is in the present tense; "Lab B moves the declaration" comes after). The `npm ci --omit=dev
--dry-run | grep` line prints the same before and after (verified, F-03 probe a), so that line
is fine. (b) `5.10.09:151`: `$ grep express (plan-probes/10-upgrade-output.txt, npm view, read
2027-01-01)` is not a command. (c) `5.10.08:127-131`: the SWC output is printed with no
program (the probe is `plan-probes/p09-build.mts.txt`, and `@swc/core` is not installed), so
a reader cannot rerun it; the section says where it came from, which is honest but short of
"complete, runnable". **Fix:** (a) add "(the tree before Lab B, commit `ba2a8c0`)" to the
sentence that introduces the block; (b) replace the `$` line with a plain caption ("From the
registry probe `plan-probes/10-upgrade-output.txt`:"); (c) name the program in the prose
("`plan-probes/p09-build.mts.txt` runs it; SWC is not a dependency"). About +10 words, and
**5.10.8 has 4 words of room: trim the opening hook or the "Trade-off" sentence by 8.**

**F-08 (minor) The Lab A hang is never explained.** `5.10.11:915-919`. "One mutant, `g69`,
hangs: plain it reaches the 300 s limit (exit 124), forced it ends by a failed test (exit
1)." The reader is not told what `g69` changes or why it hangs. Read in
`lab-a-mutants-detail.txt`: `health-details.controller.mts:27 boolean: true => false`, i.e.
`@Res({ passthrough: true })` becomes `false`: Nest then waits for the handler to send the
response, the handler returns a value instead, the request never ends, and the client's
`fetch` (no timeout in that test's helper) keeps the process alive after the test's own 30 s
limit. **Fix:** one sentence: "`g69` turns `passthrough: true` into `false`: Nest then waits
for a reply the handler never sends, the request never ends, and the process with it." About
+25 words (51 of room). (Lab B's `m24` is explained: "a load script that never ends".)

**F-09 (minor) The prerequisites list does not match what the chapter uses.** `5.10.01:28-29`.
Listed and never cited in sections 5.10.2 to 5.10.15: 3.7.10, 3.11.9 (its title is "More than
one instance: build ID, ..."; it holds no Dockerfile or multi-stage text: the multi-stage
Dockerfile is 3.11.3), 4.11.3 to 4.11.5, 5.1.1, 5.6.11, 5.8.10, 5.9.7 (see F-02).
Cited and not listed: 4.11.8, 4.11.10, **4.11.11 (the coordinator: the section 5.10.4 stands
on)**, 5.1.2, 5.1.11, 5.3.12, 5.4.10, 5.5.4, 5.5.7, 5.5.8, 5.5.12. (`grep` of "Section(s)"
over the sections.) **Fix:** regenerate the list from what the sections cite: 3.11.3, 4.2.15,
4.8.5 to 4.8.7, 4.9.9, 4.10.4, 4.11.6, 4.11.8, 4.11.10 to 4.11.12, 5.1.2, 5.1.11, 5.3.3,
5.3.4, 5.3.9, 5.3.12, 5.4.10, 5.5.4 to 5.5.9, 5.5.12, 5.9.7; same words (5.10.1 has 5 of
room, so the list must not grow by more than 5: use ranges).

**F-10 (minor) The chapter's scope note (D441) and its boundary sentences are missing.** The
plan and D441 say OpenTelemetry, `@nestjs/observe` (0.3.32) and `nestjs-pino` are named "with
registry facts only" and that Chapter 9.7 owns metrics, traces and SLOs; the plan's forward
sentences also name 6.x (pools), 8.x (tracing across services) and 9.6. In the chapter:
`nestjs-pino` is named in 5.10.2 only, `grep` finds no "OpenTelemetry", "9.7", "metrics",
"tracing" or `@nestjs/observe` in any 5.10 file, and the only forward reference is "Part 06"
(the database) in 5.10.6, 5.10.10 and the summary. The title says "Observability" and the
reader meets logs and health only, with no sentence saying that metrics and traces exist and
are later. `course/versions.md` (row at line 553) records versions for packages the book
never names. **Fix:** one sentence in 5.10.1 or the key: "Metrics, traces and SLOs are
Chapter 9.7; this chapter covers what the process says and whether it is alive"; add
"`@nestjs/observe` and OpenTelemetry are named, not run" to the "What we did not verify" list
of the key; or delete the unused rows of `versions.md` if the author drops D441. +25 words
(5.10.16 has 35 of room: put it there).

**F-11 (minor) 5.10.6's version box attributes a statement to a section that does not make it.**
`5.10.06:6`. "`load.mts` reports; it does not rank servers (Section 4.9.9)." `grep -i
"rank\|benchmark" book/04-nodejs/4.9.09*.md 4.9.12*.md` finds only "nearest rank" of the
percentile. Section 4.9.9 prints `examples/4.9/load.mts`; the file
`acme-orders/server/bin/load.mts` that the chapter runs is printed in **4.9.12**, whose header
comment says only "A hand-written load run (Section 4.9.9) ... It shares the CPUs with the
server it measures" (the fact 5.10.6 actually uses). **Fix:** "`load.mts` (Section 4.9.12)
reports one run; it shares the CPUs with the server (its own header)"; and cite 4.9.12 for
the file in 5.10.6's two other mentions and 5.10.12's comment. Word-neutral.

**F-12 (minor, Needs author decision) Anatomy item 9 is only half delivered: no cheat sheet,
two recalled links.** `5.10.16:486-489`; D472 ("no cheat-sheet text block and no fetched
further-reading links ... keeping prose at 1,415 of 1,450"). The style guide (section on
anatomy, item 9) and the brief ask for "summary, one-page cheat sheet, further reading
(official docs and primary sources)". The key has a summary, a two-habit "Checklist" with an
ask-in-order list, and **two recalled Nest pages** (logger, Terminus). The pages the sections
themselves name and the plan said each version box should end with are absent: the lifecycle
events, migration guide, performance, Fastify, Hono and SWC pages, and the **Node pages that
were fetched and read** (`cli.md` for `--cpu-prof` and `--throw-deprecation`, `http.md`), which
are the only primary sources that could be linked as verified. **Options (Needs author
decision):** (1) keep D472, and make further reading honest and longer in the same words: one
line listing the six recalled Nest pages and the two fetched Node pages ("`cli.md`, `http.md`
of v26.15.1: read"), about +20 words (35 of room); (2) add a 6-row cheat sheet (question,
command or API, section: who owns the signal / which logger wrote it / one readiness source /
which adapter / did the build check types / what did the bump change), about +60 words, which
passes the 1,450 hard stop: needs a raised stop (Part 05 closes with this chapter, so the
decision is the author's) or a trim of the interview answers. **Recommended: (1).**

**F-13 (minor) `production-deps` scans `api-nest/src` only, and its title says "every package
the app imports".** `acme-orders/api-nest/test/production-deps.test.mts:25-46`;
`5.10.12` (step 3 text, "scans imports, bare `import "x"` too"). The image runs
`api-nest/bin/serve-nest.mjs`, which loads compiled `api-nest`, `server` and `src` (and
`api-express` files through the core): packages they import are equally needed after `npm ci
--omit=dev`. Today there is no gap (a scan of `api-nest/bin`, `server/src`, `src` and
`api-express/src` finds only `express`, `zod` and the self reference `acme-orders`, all in
`dependencies`), so the test passes for the right reason, but a dev-only package imported from
`server/src` would not be seen (D463: the 60 dependency mutants cover packages "the app and its tests import", plus
`typescript` and `fastify`, not a package that
`api-nest/src` imports). **Fix:** scan the folders the runner stage copies (`src`, `server/src`,
`api-express/src`, `api-nest/src`, `api-nest/bin`) or rename the tests "every package
`api-nest/src` imports ...", and say which in 5.10.12. One mutant for a package only
`server/src` imports if the scan widens. Also note for the fix pass: the `upgrade-checklist`
test reads `../course/versions.md`, so `acme-orders` tests no longer run outside this
repository (fine here, and D440 chose it; one sentence in 5.10.12 would warn a reader who
copies `acme-orders`).

**F-14 (minor) 5.10.2 prints a result it never explains, and it is the motivation for
`bufferLogs`.** `5.10.02:268-272` and prose `:286-296`. The first row of the `bufferLogs` run,
"bufferLogs false, useLogger true: recorder 3, default logger 2", is not discussed: without
the buffer, **two of Nest's lines went to the default logger before `useLogger` ran** and the
adapter saw only three. The prose discusses only the third row ("What if `bufferLogs` is true
and nobody calls `useLogger`?"). The problem statement ("Nest writes before you can call it")
is proven by this row and then left unread. **Fix:** one sentence after the run: "Without
`bufferLogs` the first two lines reach the default logger before `useLogger` runs (recorder 3,
default 2); with it all five reach the adapter." +15 words (42 of room).

**F-15 (minor) Terms: one missing glossary row and three survivors-vocabulary words used
before their definition.** (a) 5.10.6 defines "the **pipeline**" (guards, interceptors and
pipe of a Nest request); `course/glossary.md` has `pipeline` only as `node:stream/promises`
(4.4.7) and no Nest-sense row (the other 5.10 rows say "(Nest sense)"). Add "pipeline
(request, Nest sense) | 5.10.6". (b) `5.10.11:915-930` and `5.10.12:636-642` use "mutant",
"hung", "survived", "equivalent, proved" and "killed by the module's own test file" with no
cross-reference: "mutant" is 4.2.15's (listed in the prerequisites), but "survivor", "hung" and
"equivalent" are defined only in 5.10.16 (after the labs) and in 5.9.11/5.9.12 (not
cited); the glossary has "hang proof (kept exit code)" (5.10.11) and no "survivor" or
"equivalent mutant" row. **Fix:** in 5.10.11's Step 6 add "(Section 4.2.15; survivor and hang:
Section 5.10.16)" or move the three-sentence definition ("a survivor is a mutant no test
noticed; a hung mutant never ends and a timeout ends it") from 5.10.16:459-461 to 5.10.11 and
point back from the key; add glossary rows "survivor (mutant)" and "pipeline (request)".

**F-16 (minor) Lab B's mutant count changes between the first draft and the final run, and the
text does not say why.** `5.10.12:636-643`. "The first draft (334 tests) left 38 of **215**
mutants alive ... Two tests and tighter assertions later, **216** run". D463 and the saved
first-draft file show 215 candidates then, 216 now; one mutant was added (which one is not
said). **Fix:** "(one hand-written mutant was added with the fixes)" or name it. +10 words (28
of room).

### Nit

**F-17 (nit) Five sections pass their target (a soft rule), and the log is stale.** Section
brief: "a section never passes its target: aim for 90-100%". Targets against the script's
counts: 5.10.1 200/190, 5.10.6 350/340, 5.10.7 349/340, 5.10.8 374/350 (7%, 4 words under its
ceiling) and 5.10.14 137/130. All are under their ceilings (the plan fixed ceilings at +8% and
they bind), so this is a note, not a fix. `course/progress.md` logs 5.10.10 at 317 words; the
script counts **324** (a later edit added 7); update the log row when the fix pass logs its
own counts.

**F-18 (nit) Clinic case 5 is stable here, but its thresholds sit close to the data.**
`5.10.13:362-364` and the yes/no lines of `examples/5.10/clinic.mts`. **Result of the
flakiness check: six runs under eight busy loops on four CPUs, and one idle run, printed the
same two lines (true, true) every time; `test:nest` 3 of 3 under the same load.** The margins
are: throughput ratio of Nest on Express over `node:http` is 1.29 and 1.32 in the saved samples
(limits 1/1.5 and 1.5: 12 to 14 percent from the upper limit), and the CPU ratio is 1.95 and
2.0 against 1.5 (and Nest on **Fastify** is 55 and 57 over 38: 1.45 and 1.50, **below** the
limit, so switching the clinic's server to Fastify would flip the line). A different machine
that does not show the `node:http` throughput anomaly (F-01) would give a ratio near 1 (still
"true"); one with a much larger Nest overhead could flip the upper limit. **Fix (optional):**
limits of 2 and 1.3, or a comment in the example naming the margins; no change to the output.

**F-19 (nit) The two-run convention hides that absolute figures move by tens of percent
between runs.** `5.10.06:200-212` and `5.10.07:172-180` (the two tables). My third run of `request-cost` on this
machine: `node:http` 48 us (book 38), Express 94 (book 67 and 68), Fastify 55 (44, 46), Nest on
Express 94 (74, 76), with the pipeline 115 (100, 101), Nest on Fastify 71 (55, 57), with the
pipeline 98 (72, 73); `startup-cost`: 10 providers 120 ms, 1,000 providers 218 ms (book 141 and
153), 3,000 providers 262 ms (207 and 210). Every sentence the chapter builds on them still
holds in my run (the pipeline raises both Nest rows; Express is above `node:http`; boot
divided by providers falls; 3,000 providers about twice the 10 providers), so nothing is
wrong; but "two saved runs" reads as a range of what to expect. **Fix:** in 5.10.1's line
about timings: "... never asserted: a later run on the same machine moved them by up to 40
percent, so compare rows within one run". About +12 words; 5.10.1 has 5 of room, so put it in
5.10.6 (17 of room).

**F-20 (nit) Wording and small accuracy notes.** (a) `5.10.02` says the printed `split` is
"a cut copy" of the lab's; the lab's `split` has a different structure (`only` is set when
`strings.length === 1` and the stack test runs first; the cut copy checks `>= 2` first): the
result is the same for every input, but the claim "Lab A keeps the rest" is loose; say "the
same results, a different order". (b) `5.10.08:10-11`: the hook sentence "The image carries
the compiler and a shell-form `CMD`, or a build goes green with a type error in it" joins two
unrelated faults and the term "shell-form" is not defined here (4.11.5 and 4.11.9 teach exec and shell form):
rewrite as "A build goes green with a type error in it, and an image carries the compiler".
(c) `5.10.09` run block prints "common: message?" as a deprecated declaration: the reader
cannot tell what it is (an option of a declaration); print the owning name or drop the row
from the example. (d) `5.10.05` box: the adapter has **three** optional peers
(`@fastify/view` `^10.0.0 || ^11.0.0 || ^12.0.0` is the third, read in the installed
`package.json`); the box names two. (e) `5.10.03:269` runs past 100 characters ("indicator under `info` (and `details`, left
out of the output); a 503 is ...") beside 80-character neighbours: reflow the paragraph. (f) `5.10.16:3` "Nest adds one thing to Express: its own lines and its own
ending" is vague; "Nest adds its own logger and its own shutdown to Express" says it.

**F-21 (nit) Commit ids are printed in two outputs.** `5.10.11:20`, `:24`, `:890`
(`git diff ... dbc0db5 -- acme-orders`) and `5.10.12:21`, `:25`, `:30` (`git diff ... ba2a8c0`).
They exist in the history (I used both), but a squash or rebase of `claude/part-05` would
break the two commands. The task says outputs carry no "random id"; a commit id is stable
here, but fragile. **Fix (optional):** name the tag or branch point, or print
`git diff --stat` against the file list in `chapter-state/` instead.

## Verdict

**Ready after fixes.** No blocker. Two majors: F-01 (the client-throughput explanation and the
key answer that the data contradict) is a rewording of three sentences that needs no new run;
F-02 (the unpaid 5.9.7 promise) is one decision and two sentences. The 14 minors are wording
and bookkeeping (F-03 to F-16) plus one test-scope decision (F-13) and one anatomy decision
(F-12). Budget after the fix pass: about 6,450 words of a 6,950 limit; two ceilings bind
(5.10.8 and 5.10.13; see the budget paragraph). Re-run `check-book`, `check-refs`,
`build-section.mjs --check`, `build-key.mjs --check` and `check-blocks` for 5.10 after the
template edits, and re-save any output that a template change makes stale (none of F-01 to
F-16 changes a printed run; F-13 would add one mutant and a re-run of `probe-lab-b-mutants.sh`
only if the scan is widened).

## Resolutions

Fix pass 2027-01-01 on `claude/part-05` (Node.js 26.15.1, `source /opt/nvm/nvm.sh && nvm use
26`). All 21 findings are handled: 20 fixed (2 major, 14 minor, 4 nit) and 1 nit left (F-21,
optional, reason below). The three author decisions were taken by standing delegation at the
reviewer's recommendation (D473, D474, D475); F-13 was taken at the cheaper of the reviewer's
two options (D476). Generated sections were edited only in `examples/5.10/templates/` and
`examples/5.10/key-template.md`, then rebuilt (`build-section.mjs --check` and
`build-key.mjs --check` equal; `check-blocks` 0 problems for 5.1 to 5.10). One printed output
changed (`upgrade-output.txt`, F-20c); it was re-run twice (`probe-upgrade.sh`), identical,
both files re-saved. `clinic` and `logging` were re-run after comment edits: equal to their
saved outputs. No lab test, mutant or mutation run was added or re-run: `acme-orders` gives
669 + 336 tests as before, Lab A 146 (133 + 1 + 12), Lab B 216 (210 + 1 + 5), exercises 232.
Chapter prose **6,441** words (cap after the fix pass 6,950); every section within its
ceiling (5.10.1 203/205, 5.10.3 409/410, 5.10.6 366/367, 5.10.8 378/378, 5.10.11 410/410,
5.10.12 400/400, 5.10.16 1,446/1,450).

- **F-01** fixed (D473): 5.10.6, 5.10.10, 5.10.13 case 5, key answer 5 and the glossary say
  only that client throughput did not follow server CPU and that the cause was not found.
- **F-02** fixed (D474): 5.10.3 says `checkQuotes` (Section 5.9.7) is not wired, why, and that
  a remote dependency would be one more indicator and never belongs in `/livez`.
- **F-03** fixed: "the exit code is a race" is gone from 5.10.4, 5.10.13 and the key; they say
  the coordinator's steps and Nest's hooks both run and the code is not the coordinator's
  alone (run 8 shows only that it ended by itself). The `ex-hooks` exercise keeps its own
  `race` flag (a listener-count model, not a claim about an exit code).
- **F-04** fixed: the key's mutant paragraph says 29 survivors: 14 equivalent or unreachable,
  nine declarations only the type check rejects, six missing tests; a build fails on two of
  Lab B's five and a run on three.
- **F-05** fixed: 5.10.11 says no new test file names a port or waits for a clock and that
  the test added to `serve-nest.test.mts` starts a child on a probed port and polls; the
  key's "every test uses port 0" sentence is dropped.
- **F-06** fixed: 5.10.9 marks "recalled:" on the `require(esm)` and Jest floors; 22.22.3
  stays unmarked (read in registry probe 10).
- **F-07** fixed: (a) 5.10.8 says the `npm pkg get` block is the tree before Lab B (commit
  `ba2a8c0`); (b) the `$ grep express` line is not printed, the registry probe is named in
  prose (`probe-upgrade.sh` and the saved file changed); (c) 5.10.8 names
  `plan-probes/p09-build.mts.txt` as the program and says SWC is not installed. Words made
  room by trimming the hook.
- **F-08** fixed: 5.10.11 says `g69` turns `passthrough: true` into `false`, so Nest waits for
  a reply the handler never sends and the process never ends.
- **F-09** fixed: the prerequisites list of 5.10.1 is regenerated from what 5.10.2 to 5.10.15
  cite (3.11.3, 4.2.15, 4.8 to 4.10, 4.11.6, 4.11.8, 4.11.10 to 4.11.12, 5.1.2, 5.1.11,
  5.3.2 to 5.3.4, 5.3.9, 5.3.12, 5.4.10, 5.5.4 to 5.5.9, 5.5.12, 5.9.7).
- **F-10** fixed (D478): the key names Chapter 9.7 for metrics, traces and SLOs and lists
  `@nestjs/observe` and OpenTelemetry (registry facts only) under "What we did not verify".
- **F-11** fixed: 5.10.6's box and text and `request-cost.mts` cite Section 4.9.12 for
  `load.mts` and its shared-CPU header; the comment in `adapters.test.mts` likewise (same
  line count, so the saved checkpoint diff stat stays true).
- **F-12** fixed (D475, option 1): D472 kept; further reading lists seven recalled pages and
  the two Node pages that were read.
- **F-13** fixed by scope (D476): not widened; the test comment and 5.10.12 say only
  `api-nest/src` is scanned, and that `upgrade-checklist` reads `course/versions.md`. No new
  test or mutant.
- **F-14** fixed: 5.10.2 reads the first `bufferLogs` row (recorder 3, default 2 without the
  buffer; all five reach the adapter with it).
- **F-15** fixed: glossary rows "pipeline (request, Nest sense)" and "survivor (mutant)";
  5.10.11 and 5.10.12 cross-reference Sections 4.2.15 and 5.10.16 for mutant, survivor
  and hang before using them.
- **F-16** fixed: 5.10.12 says one more mutant (`m27`, the dropped load sample) was added
  with the fixes (215 to 216).
- **F-17** left as a note (a soft rule, ceilings hold); the progress log row for 5.10.10 now
  reads 327 words (it was 317, then 324 before these fixes).
- **F-18** fixed (comment only, output unchanged): `clinic.mts` names the margins of the two
  yes/no lines and says Nest on Fastify would flip the second.
- **F-19** fixed: 5.10.6's box says a later run moved the figures by up to 40 percent, so
  compare rows within a run.
- **F-20** fixed: (a) `nest-logger-cut.mts` says the lab's `split` tests the same cases in a
  different order; (b) 5.10.8's hook rewritten; (c) `upgrade.mts` prints the owning name
  (D477); (d) 5.10.5's box names the third optional peer `@fastify/view`; (e) the 5.10.3
  paragraph is reflowed; (f) the key's first sentence says "its own logger and its own
  shutdown".
- **F-21** left (D478): optional; the two commit ids exist in this history and the fix would
  re-run both lab probes and rewrite saved records.
