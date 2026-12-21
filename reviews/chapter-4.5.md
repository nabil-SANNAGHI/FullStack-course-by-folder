# Review — Chapter 4.5 File System & Process I/O

Reviewed 2026-12-21 on branch `claude/part-04-nodejs` (HEAD f89fe53), Node.js 26.14.0
(`node -v` printed `v26.14.0`), 4 CPUs, Linux x86_64, root. The reviewer edited no book,
example, acme-orders or course file; `git status` was clean after every probe. Scratch
scripts, a scratch copy of `acme-orders` (`src`, `server`, `node_modules` symlinked; used
for mutants and adversarial runs) and the fetched docs lived in the session scratchpad.
Memory probes were not needed (the chapter's sizes are the saved ones). CPU burners were
`timeout N node -e 'for(;;){}'`, eight of them on 4 CPUs, killed by pid (`pgrep -af
'for\(;;\)'` found none left, twice); no `pkill`, no bare `wait`, no port opened. The
docs were read from `nodejs.org/docs/latest-v26.x/api/{fs,process,util,readline,url,
os}.json` (full text, not a summary) and searched locally; the `WebFetch` summaries of the
HTML pages stopped after 100,000 characters and were only used for the first look.

Verdict: **ready after fixes.** The evidence base is good: 507 of the 523 `text`-block
lines are lines of saved files, the other 16 are two commands and the 14-line cheat
sheet; all 43 titled code blocks equal their files byte for byte; every deterministic
example re-ran to identical text (except F-4); all gates pass (367 and 61 tests); the 21
new tests passed 10 of 10 idle and 10 of 10 loaded runs; every docs quote and every
history entry in the `::: version` boxes matches the v26 pages. What is open: six major
findings (two wrong "other saved run" quotes, a traversal hole in the answer key's
exercise 4, a descriptor baseline that is off by one and the quiz answer built on it, an
example whose text changes in about 1 run in 30, a lab test whose comment is false, an
untested recovery branch), twelve minor and two nits. No finding blocks Chapter 4.6;
F-3 and F-4 should be fixed before 4.6 reuses the descriptor count or `conventions.mts`.

Counts: blocker 0, major 6, minor 12, nit 2 (20 findings).

Word budget: `node scripts/word-count.mjs` gives 6,584 prose words for Chapter 4.5 (plan
6,180, cap 7,000): 416 free. The fixes below add about 400 words if all are applied
(F-1 +15, F-2 +45, F-3 +25, F-5 +10, F-6 +30, F-7 0, F-8 +60, F-9 +40, F-10 +20, F-11 +10,
F-12 +40, F-13 +30, F-15 0, F-16 +60, F-17 +25, F-20 0), which would end at 6,984: too
tight. The cuts at the end of this file (about 270 words, named) bring it to about 6,715.
"Equal cuts" are therefore required, not optional.

## Checks run and results

1. **Pasted outputs against saved files.** A script took every line of every `text` block
   of the 16 sections (523 lines) and looked it up in all `*.txt` and `*.ndjson` under
   `examples/4.5/`. Not found: 14 cheat-sheet lines of 4.5.16 (summary, not output) and
   two command lines (4.5.4:230 `echo "exit ${PIPESTATUS[0]}"`, 4.5.6:131 `env HOME=/tmp
   node permissions.mts`, continuation lines of commands). Saved figures were then
   compared by hand against the prose: sync gaps 173/156 ms and 3 to 6 ms for the others
   (`forms-*` and `-run1`), peaks 254 to 256 MiB and 15 MiB; handles 21/22/21, 236 opens;
   `readfile` chunks `[65536, 65536, 33154]`, `[65536, 14]`, `U+FFFD` 3; `exits` rows;
   `bigout` 65,536 of 8,388,608; `epipe` four rows; `stdin` 4 chunks; `lab-b-shell`;
   `lab-a-suite` 355/49, `lab-b-suite` 367/61, `lab-b-ten-runs` 10 of 10. All match,
   except the two "other saved run" quotes in F-1.
2. **Fresh re-runs** (to scratch, `cmp` against the saved `-output.txt`): `conventions`,
   `readfile` (3 modes), `missing-file` (3), `readfile-limits`, `handles` (count, emfile,
   gc after the folder name), `leak-loops`, `races` (3), `atomic` (5), `errors`,
   `permissions` (root), `paths`, `guard`, `watch` (file, folder), `listing`, `argv`,
   `env`, `exits` (10 modes), `os`, `stdio`, `bigout`, `epipe`, `stdin` (twice each),
   `quiz`, `exercises/run-all.sh` (all) and `run-all.sh solutions`: identical, with
   one exception: `conventions.mts` differed in 1 of 20 idle runs, 2 of 20 loaded runs and
   1 of 60 more (F-4). `forms`, `reader`, `fsync-cost` and `handles-gc` differ between
   runs and the book says so. The nobody-user `permissions` run was reproduced from
   `examples/4.5` with the printed `setpriv` line (F-11).
3. **Gates.** Root: `node scripts/check-book.mjs` 550 files, no problems;
   `node scripts/check-refs.mjs` 3,472 references, 0 broken, 175 forward (4.5's are 4.6,
   4.7, 4.8, 4.9, 4.10, 4.11, Part 06 and 08); `npm run typecheck:examples` ok (both
   tsconfigs); `site`: `npm test` 14 of 14. In `acme-orders`: `npm run typecheck` exit 0;
   `npm test` 367 pass / 0 fail / 0 cancelled; `node --test server/test/` 61 pass.
4. **Code against files** (script over every fenced block of 4.5.2 to 4.5.16): 43 `ts`
   blocks, each starts with `// file: <path>`, the file exists, and block text equals file
   text. No untitled block. Lines over 90 characters inside fenced blocks (code and
   `text`): none. In prose: eight lines (F-14). In the files: 12 lines in `.sh` and
   `.mjs` under `examples/4.5/` (F-14).
5. **Flakiness.** The 21 new tests (`atomic-write` 5, `ndjson` 4, `file-store` 6,
   `import-run` 6) 10 times idle (0.87 to 0.96 s) and 10 times under 8 burners (2.0 to
   2.6 s): 21 of 21 in all 20 runs. `ex-watch` solution: 10 idle, 3 loaded: all pass
   (3.7 s each). `ex-lock` solution 3 of 3. `watch.mts` (6 each, loaded), `races` (3 each,
   loaded), `atomic` crash/complete (3 each, loaded): identical to the saved text. The
   tests read no clock; the sleeps in `watch.mts` and `check-watch.mjs` are labelled
   samples in the code and the text.
6. **Mutants** (scratch copy, the 21 new tests; each mutant reverted):

   | Mutant | Result | Disclosed? |
   | --- | --- | --- |
   | `"wx"` to `"w"` | survives | yes (4.5.11) |
   | both `sync()` calls removed | survives | yes |
   | `chunk.toString()` per chunk | 2 splitter tests fail | yes, "2 of 4" matches |
   | no cleanup of the temporary | 2 fail (1 in lab A tests, 1 in lab B) | yes, "1" matches |
   | no `rename` | 4 fail (2 in lab A tests) | yes, "2" matches |
   | temp in `/tmp` instead of the folder | 2 fail | no (fine) |
   | no CR strip | 1 fails | no (fine) |
   | cap check removed in `transform` | 1 fails | no (fine) |
   | cap checks only the tail | 1 fails | no (fine) |
   | cap check removed in `flush` | **survives** | no |
   | `decoder.end()` removed in `flush` | **survives** | no |
   | temp counter fixed at 0 | **survives** | partly ("the counter prevents one") |
   | repair when `dropped`, not when `!terminated` | **survives** | no (F-6) |
   | `assertOpen()` removed from `put` | survives (`appendFile` on the closed handle fails anyway) | yes ("no test") |
   | `--help` returns 1 | **survives** | no |
   | no sweep of old temporaries | 1 fails | no (fine) |
   | damaged last line with newline accepted | 1 fails | no (fine) |
   | exit code 2 becomes 1 | 2 fail | no (fine) |
   | error text on stdout | 3 fail | no (fine) |
   | no blank-line skip, env ignored | 1 fails each | no (fine) |

   The five saved lab B mutants (`lab-b-mutants-output.txt`) reproduce. The lab A mutant
   figures in 4.5.11 are quoted from runs that were "run by hand ... nothing saved"
   (F-6).
7. **Adversarial runs** (scratch, nothing saved in the repository): 20 concurrent
   `writeFileAtomic` calls on one target end with one whole value and no temporaries;
   a stale `.o.json.<pid>-<n>.tmp` with the next name makes the first write reject
   `EEXIST` and removes the stale file, the second succeeds (F-9); replacing a 0600 file
   gives 644, and replacing through a symlink replaces the link with a regular file
   (F-9). Store: a valid last line with no newline is kept and the file repaired (3a:
   size 2, then 3 lines after a put); a torn only line gives size 0, `repairedTail`
   true; a CRLF log opens; a blank line in the middle or at the end is
   `StoreCorruptionError ... Unexpected end of JSON input` (F-17); a torn line followed
   by a newline is damage; an empty file opens; `put`, `compact` after `close` reject
   `the order store is closed`, a second `close` is fine; two store objects on one
   folder lose the other's orders after a `compact` (`A1` kept, `B1` and `B2` lost; the
   chapter says one writer, an exercise adds a lock). Splitter: a 10-character line plus
   `\r` split before `\n` with a cap of 10 is `LineTooLongError`, the same line in one
   chunk passes (F-19); a euro sign cut over three one-byte chunks is whole; a truncated
   euro at the end gives `U+FFFD`; a lone `\r` at the end stays; empty input gives no
   lines; 21,845 short lines in one chunk pass; a tail over the cap in `flush` and a long
   line over 17 x 64 KiB reject. `import-orders` in a scratch folder: `--help` exits 0
   with the usage on stdout; a positional argument exits 2; `--file /tmp` exits 1
   (`EISDIR`); 3,000,000 bytes without a newline exits 1 (`line longer than 1048576
   characters`); empty stdin exits 0 (`imported 0 orders`); `{"ref":"A"}` exits 1 with
   the three missing fields; `ACME_STORE_DIR` works; a failed `--file` still creates
   `./acme-data/orders.ndjson` (F-17).
8. **Exercises.** `run-all.sh`: six starters exit 1 with FAIL lines, six solutions exit 0
   with PASS, output identical to `exercises-output.txt` and
   `solutions/solutions-output.txt`; the block printed in 4.5.16 equals the second file.
   Checks read in full: each tests behaviour (descriptor delta, the seam's view of the
   target, a thrown seam, 1,000 whole lines in call order, a table of ten rows, a second
   process refused, a dead pid reported stale, a set of refs for the watcher), so a
   hard-coded answer fails. `ex-lock` kills its child by pid (`child.kill("SIGKILL")`
   and again in `finally`) and no `hold-lock` process was left. The six solutions are
   printed in full in 4.5.16 (none is an excerpt) and equal their files. One solution is
   wrong (F-2).
9. **Docs checks** (v26 JSON pages). Matches: `fs` "not synchronized or threadsafe";
   callbacks "preferable ... when maximal performance ... is required"; the unclosed
   `FileHandle` paragraph ("will try to automatically close ... and emit a process
   warning ... Node.js may change this behavior"); `fs.watch` inode paragraph ("Events for
   the new inode will not be emitted"), `watchFile` "slower and less reliable"; "not
   recommended" to `access` before `open`; `createWriteStream` `flush` option;
   `fileURLToPath` "must not rely on this function alone to prevent directory traversal
   attacks"; `readline` `crlfDelay` default 100, "may result in missed lines", "not on par
   with the traditional 'line' event API"; `process.exitCode` v20.0.0 history; `process.exit`
   "as quickly as possible even if there are still asynchronous operations pending";
   `process.stdout` platform note (pipes asynchronous on POSIX: the book's `Socket
   (async)`); exit code 9 "Invalid Argument"; `os.cpus()` "empty if no CPU information is
   available"; `util.parseArgs` "The API is no longer experimental" v20.0.0; `fs.glob`
   "Marking the API stable" v24.0.0, v22.17.0; `filehandle[Symbol.asyncDispose]` "No longer
   experimental" v24.2.0; `fsPromises.mkstemp` added v26.14.0, Stability 1 Experimental;
   `readline` Promises API stable v24.0.0, v22.17.0. Contradiction the book states
   openly: the collected `FileHandle` (run: uncaught `ERR_INVALID_STATE`, exit 1; docs: a
   warning). Exit code 2: the docs table says "Unused (reserved by Bash for builtin
   misuse)"; 4.5.10 says "the docs list 2 as unused by Node" and uses 2 as this book's
   convention, labelled; fine (the Bash reservation could be added in four words).
10. **Plan and decisions.** The section list equals `course/plans/chapter-4.5.md` and the
    outline. Deviations are recorded in `decisions.md` (16 entries 4.5.1 to 4.5.16); the
    answer key at 1,105 words against the plan's 380 is decision-recorded and, with the
    six full solutions, is not thin. 4.5.5, 4.5.6 and 4.5.10 have no Performance
    sentence (F-13).

## Findings

### Major

**F-1. 4.5.5:278 and 4.5.5:338 quote "the other saved run" with the values of the main
file, not the `-run1` file.** Text: "the other saved run had 681 reads, 280 empty and 392
partial for the direct write, and 692 with none bad for the atomic one" and "(other saved
run: 33 and 27 ms against 180 and 143 ms)". The printed blocks (the main files) already
show exactly those numbers (`reader-direct-output.txt`: `681 reads, 280 empty, 392
partial`; `reader-atomic-output.txt`: `692`; `fsync-cost-output.txt`: 33, 180, 27, 143).
The `-run1` files say:
```
reader-direct-output-run1.txt   direct: 757 reads, 333 empty, 417 partial
reader-atomic-output-run1.txt   atomic: 850 reads, 0 empty, 0 partial
fsync-cost-output-run1.txt      33 / 164 / 23 / 149 ms (round 1 false/true, round 2)
```
So the sentence contradicts the file it names, and the "shape, many against none" claim
is shown by one run only. Fix: 4.5.5:278 to "the other saved run (`reader-*-output-run1.txt`)
had 757 reads, 333 empty and 417 partial for the direct write, and 850 with none bad for
the atomic one"; 4.5.5:338 to "(other saved run: 33 and 23 ms against 164 and 149 ms)".
4.5.16 interview note 4 already quotes the `-run1` pair correctly (27 against 143, 23
against 149). Words +10.

**F-2. The answer to exercise 4 (`examples/4.5/solutions/ex-guard/guard.mts`, printed in
4.5.16) is a traversal hole for a file that does not exist yet.** The solution returns
`full` when `realpath(full)` fails with `ENOENT` and the text says "`ENOENT` means a new
file, which passes". A symlink inside the base that points outside, followed by a new
name, or a dangling symlink, also gives `ENOENT`. Run (scratch; base with
`link -> ../outside` and `dangling -> ../outside/newfile`):
```
link/x -> null
link/new.txt -> <root>/base/link/new.txt
dangling -> <root>/base/dangling
```
So the guard approves a write that lands outside the base, which is the case a writer
needs most (the check only has the existing `link/x` row). 4.5.7 teaches the guard for
existing names and says "one guard, not security", but the answer key is where a reader
copies it. Fix (tested in scratch: `a.json`, `sub/new.txt` and `sub/deep/new.txt` pass;
`link/x`, `link/new.txt`, `dangling`, `../x` and `.` give `null`): on `ENOENT`, test the
nearest existing parent, and refuse a dangling link:
```ts
async function realLocation(full: string): Promise<string | null> {
  try {
    return await realpath(full);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    if (await lstat(full).then(() => true, () => false)) return null; // dangling link
    const parent = await realLocation(path.dirname(full));
    return parent === null ? null : path.join(parent, path.basename(full));
  }
}
// resolveUnder: const real = await realLocation(full);
//   return real !== null && inside(await realpath(base), real) ? full : null;
``` Add two rows to
`check-guard.mjs` (`link/new.txt` and a dangling link, both `null`; starter still fails),
re-run `run-all.sh`, re-save the four exercise outputs (starters, solutions, `-run1`),
and change the answer text to "`ENOENT` on the last name means a new file; check the
nearest existing folder instead". Words +45 (code is free).

**F-3. "A fresh process holds 21 descriptors" is one too many, and quiz answer 3 is built
on the mistake.** 4.5.3:88 (and the counts printed from :60 on) treat `readdirSync("/proc/self/fd")`
as a pure observer, but it opens a directory descriptor to list itself. Run (scratch):
entries 0 to 19 are the process's own (stdio, epoll, io_uring, eventfds, pipes), entry 20
is `/proc/<pid>/fd` itself, and the next `openSync` returns fd 20. So a fresh process
holds 20; every count the book prints is the true count plus 1. This explains the open
puzzle in 4.5.16 answer 3: "The limit is 256 and 21 were open: 256 minus 21 is 235, one
fewer; the difference is not explained." Two errors: 236 is one **more** than 235, not one
fewer, and 256 minus 20 is 236 exactly. Fix: 4.5.3:88 "A fresh process holds 20
descriptors (the listing shows 21: it counts its own directory handle, fd 20)"; keep the
saved numbers (deltas are right); 4.5.16 answer 3 to "236 ... 256 minus the 20 the
process already held; the listing's 21st entry is its own directory handle"; the glossary
row `file descriptor` keeps 236. Add the `readlink` probe as `examples/4.5/fd-baseline.mts`
(two runs saved) or state "an inference from the fd number, not saved". Words +25.

**F-4. `examples/4.5/conventions.mts` prints its lines in a different order in about 1
run in 30, and the book pastes one order.** The callback line is awaited with
`await new Promise(setImmediate); await fsp.stat(dir); // gives the callback time to
arrive`, which is a timing hope. Re-run: 1 of 20 idle, 2 of 20 loaded and 1 of 60 more
differed:
```
< sync throws: ENOENT          (new run, first line)
  callback: ENOENT data undefined
> sync throws: ENOENT          (saved, second line)
```
4.5.2 pastes the saved order and 4.5.2 says nothing about it (the probe script printed
"two runs identical"). Fix: wait for the callback itself:
```ts
await new Promise<void>((resolve) => {
  fs.readFile(missing, (err, data) => {
    console.log("callback:", err?.code, "data", data);
    resolve();
  });
});
```
and delete the `setImmediate`/`stat` lines and their comment; re-run 30 times, re-save
two files. Words 0. The same pattern does not occur elsewhere: `watch.mts` and
`check-watch.mjs` name their sleeps as samples and held 6 of 6 and 13 of 13.

**F-5. Lab B test 2 ("200 puts and one compact") never puts a compact between puts; its
comment and the section say it does.** `file-store.test.mts`: `work = refs.map(put)`
starts all 200 puts, then `work.splice(100, 0, store.compact())` calls `compact()` after
the 200th `put`: `splice` only moves the promise inside the array given to
`Promise.all`. Run (scratch, a `beforeRename` hook counting log lines):
```
lines in the log when compact reached its rename: 200
```
So with `serial` in place the compact runs last. The test still fails on the saved
`no serial chain` mutant, but only because 200 concurrent appends plus a compact collide;
the claim "a compact between the 100th and 101st put" is false and the ordering rule
(`compact` must not interleave with an append) is tested only incidentally. Fix:
```ts
const work: Promise<void>[] = [];
refs.forEach((ref, i) => {
  if (i === 100) work.push(store.compact()); // really between put 99 and put 100
  work.push(store.put(order(ref)));
});
```
and a `beforeRename` hook that records the log's line count (expected 100) would prove it;
state the number in the test and re-run the five mutants (`no serial chain` must still
fail, now for the intended reason). Update the section sentence (4.5.12, "No test reads
a clock ...") only if the hook is added. Words +10.

**F-6. A recovery branch has no test, and the mutant list in 4.5.11 and 4.5.12 is
incomplete and partly unsaved.** (a) `load` keeps a last line that is valid JSON but has
no newline (a write that finished the JSON and died before `"\n"`), and `openOrderStore`
repairs the file because `terminated` is false. Mutant `if (dropped)` in place of
`if (!terminated)` passes all 21 tests; without the repair the next `put` would append
to the end of that line and the store would be corrupt at the following open (adversarial
run 3a shows the correct behaviour). Add a seventh store test:
```ts
test("a valid last line with no newline is kept; the next put starts a line",
  limit, async () => {
  await inFolder(async (dir, log) => {
    await writeFile(log, `${row("R1")}\n${row("R2")}`);
    await using store = await openOrderStore(dir);
    assert.equal(store.size, 2);
    assert.equal(store.repairedTail, false);
    await store.put(order("R3"));
    assert.deepEqual(await logLines(log), [row("R1"), row("R2"), row("R3")]);
  });
});
```
(counts become 368 and 62; update 4.5.11/4.5.12 "twelve" to "thirteen", the checkpoints,
4.5.16, `decisions.md`, `progress.md`). (b) Mutants that survive and are not named:
the cap check in `flush`, `decoder.end()` in `flush` (a text that ends inside a
character), a temp counter fixed at 0, and `--help` returning 1. Either add the four
one-line assertions (a 11-character tail with cap 10 rejects; `a` + `0xe2 0x82` ends
with `U+FFFD`; two concurrent writes to one target do not collide; `--help` exits 0 with
the usage on stdout) or add "These also survive: ..." to the Mutants paragraph of 4.5.11
and 4.5.12. (c) 4.5.11's Mutants paragraph quotes "fails 2 of the 4 splitter tests ...
fails 1 ... fails 2" from runs it labels "nothing saved". The figures are right (check 6),
but the brief's rule is that no number comes from an unsaved run: save the lab A mutants
as `probe-lab-a-mutants.sh` plus `lab-a-mutants-output.txt` like lab B's, or delete the
figures. Words +30.

### Minor

**F-7. 4.5.5:219 points to the wrong section for the start-up sweep.** "a start-up sweep
removes it (Section 4.5.11)": the sweep is in `openOrderStore` (4.5.12); 4.5.11 only
says "Lab B sweeps them at open". Change to "Section 4.5.12". Also 4.5.14's `ex-lock`
cites "Sections 4.5.8, 4.5.12" but nothing in 4.5.8 teaches a lock: `"wx"` is 4.5.5.

**F-8. Terms used without a definition or pointer, and glossary gaps.** First uses:
`symlink` (4.5.5:350 "planted as a symlink", then 4.5.7 and the whole guard) and
`inode` (4.5.8: "watch the inode", "a new one"; 4.5.12 and 4.5.16 reuse it): neither is
defined in 4.1 to 4.4 or in the glossary. `SIGKILL` (4.5.5: "a child process killed by
SIGKILL", 4.5.11, 4.5.14) has no gloss ("ends a process at once, no handler or `finally`
runs; signals are Chapter 4.11"); `pid` (4.5.5 code, 4.5.12, ex-lock) is never said to
be the process id; `Dirent` (4.5.8) and "sparse file" (a code comment in
`readfile-limits.mts`, the file Section 4.5.4 prints) are unglossed. Add one clause each
at first use (about 45 words). Glossary: bold-defined terms without a row:
`fs.createReadStream` / `fs.createWriteStream` (4.5.4) and `orphaned temporary` (4.5.5);
add rows (and `inode`, `symlink`, `SIGKILL` if defined). Sort errors among the 25 rows
for 4.5 (the glossary is loosely sorted elsewhere; these are the 4.5 rows out of place):
`test seam` is appended at the end of the file (it belongs among the `te...` rows);
`compaction (log)` precedes `comparator`; `EPIPE` follows `error code (...)` but belongs
before it (`epip` < `erro`); `exit code (...)` precedes `exactOptionalPropertyTypes`;
`standard streams` precedes `standalone`; `torn tail` precedes `top layer`. No duplicate
rows; `error code` exists at 1.7.2 and the 4.5.6 row is qualified, as decided. Words +60.

**F-9. `writeFileAtomic` (4.5.11) keeps its caveats out of the Pitfalls.** Run
(scratch): (a) replacing a file whose mode is 0600 gives 644 (`open(temp, "wx",
options.mode)` with no mode means the default), so a secret file is silently widened;
(b) replacing a path that is a symlink replaces the link with a regular file and leaves
the real file untouched; (c) a stale temporary with the same name (same pid, same
counter: a restarted container whose pid is always 1) makes the first write reject
`EEXIST` and the `catch` then removes the file it did not create; the store sweeps
temporaries before it writes, so only direct users see it; (d) the final
`open(folder, "r")` plus `sync()` is unconditional: on a system where opening a folder
fails, the write has already been renamed and then rejects (not run; the comment says
"observed on Linux only"). The text says only that `"wx"` and the counter prevent a
collision. Add to Pitfalls: "The replacement is a new file: it gets the default mode
(pass `mode`), and a symlink at the target is replaced, not followed (observed)", and
one clause "a stale temporary with the same name makes the first call fail with
`EEXIST` (observed in a scratch run, not saved)". Save the 0600 case as
`examples/4.5/atomic-mode.mts` (two runs) if the sentence is kept as "observed".
Words +40.

**F-10. The function-source claim is scoped wrongly in 4.5.12 and unexplained.** 4.5.12
ties the hang to the missing-file draft ("A function returning the stream ... looked
tidier and hung in that example"); the saved example (`pipeline-source.mts`) fails in a
**later stage** with a `Transform` in the middle. Probes (scratch, 2 s timer): a
function source with a `Transform` and a throwing consumer hangs (the unsettled
top-level await, exit 13, 3 of 3 re-runs of the saved file); the same function source
without the `Transform` rejects; with an async generator source it rejects; with a
missing file and a `Transform` it rejects `ENOENT`; the value form always rejects. So the
function form is not the cause of the missing-file draft, and it hangs on exactly the
lab's bad-row path (`splitLines` is a `Transform`, the consumer throws). Say so: "hung
when a later stage threw and a `Transform` sat between (saved: `pipeline-source`); not
with a missing file (not saved); cause not investigated", and save the three variants
as modes of `pipeline-source.mts` (two runs each), or drop the missing-file implication.
4.5.13's "cause not investigated" is honest. Words +20.

**F-11. Several `text` commands are not runnable as printed.** (a) 4.5.9 prints
`... | cat   (pipe out)`, `... | wc -c   (pipe)`, `(file)`: the trailing annotation is a
bash syntax error (`bash -c` result: `syntax error near unexpected token 'pipe'`); the
same in 4.5.13 (`cat ...txt   (excerpt, 2 of 13 lines)`). Put annotations in a `#`
comment. (b) 4.5.9 refers to `in.txt` and `out.txt` in the commands but creates them only
in the probe script; add the one line (`head -c 200000 /dev/zero | tr '\0' y > in.txt`).
(c) the stdio transcript has two probe labels, `(stdin pipe; stdout file:)` and `(stderr
file:)` (twice), printed as if they were output; the second and third commands show the
file contents, not the terminal; remove the labels from the saved text or prefix them
with `#`. (d) 4.5.6's `setpriv ... env HOME=/tmp node permissions.mts` runs only from
`examples/4.5` (it works there, run) while the probe copies the file to a world-readable
folder; add `cd examples/4.5` or the copy. Everything else was run as printed: the
`SOLUTION=1` commands, `run-all.sh [solutions]`, the 4.5.4 `bare` pipeline with
`PIPESTATUS`, the 4.5.12 shell session (in a scratch folder).

**F-12. Statements without a saved run or a label.** (a) 4.5.2:159 "file cached after the
first read" (a cause for the small spread; not measured). (b) 4.5.3:124 "the shell's own
limit here is 20,000": true (`ulimit -n` printed 20000) but in no saved file; the plan
was the source. Add `ulimit -n` to the emfile probe, or drop the clause. (c) 4.5.5:70
"Every read ran before any write, so every task wrote 0 + 1": a cause for the run's `1`;
write "fits (an inference)". (d) 4.5.8:8 "Without a `signal` it keeps the process alive
(an active handle, Section 4.1.4)": no run here; add "(not run)". (e) 4.5.11 Pitfalls
"`rename` over a directory fails": not run, not docs-quoted; label it. (f) 4.5.12:192
"The log is the durable copy" (and the file comment at :27): `put` does not call `sync()`
(stated in the Trade-off); say "the copy that survives a restart" or add "a put that
returned is not yet on the device". (g) 4.5.4:266 Performance: "Section 4.5.2 measured tens of
MiB against the file's size": the stream peak was 15 MiB; say "15 MiB". Words +40.

**F-13. The Performance step is silently missing in 4.5.5, 4.5.6 and 4.5.10** (style
guide section 2: "may not be skipped silently"; the other six core sections have it).
4.5.5 has the `fsync` cost block but no labelled sentence; 4.5.6 and 4.5.10 have
none. One sentence each: 4.5.5 "**Performance:** `sync()` cost 143 to 180 ms against 27
to 33 ms for 200 files in this run (F-1's two saved runs); an append costs one
write"; 4.5.6 "**Performance:** a failed call costs a system call and an error object;
not measured"; 4.5.10 "**Performance:** none worth measuring; `argv` and `env` are
read once". Words +30.

**F-14. Over-length lines.** CLAUDE.md: code lines at most 90, and the 4.4 review fixed
the same class. Prose (outside code blocks): 4.5.4:153 (130), 4.5.5:10 (91), 4.5.5:347
(92), 4.5.9:45 (115), 4.5.9:129 (138), 4.5.9:170 (91), 4.5.11:340 (110), 4.5.11:347 (99);
reflow. Files: `exercises/ex-watch/check-watch.mjs:64` (91), `probe-atomic-writes.sh:24`
(144), `probe-forms.sh:17` (91), `probe-lab-a.sh:12` (96), `probe-lab-b-mutants.sh:40, 42`
(91, 95), `probe-lab-b.sh:80, 81, 93` (109, 99, 91), `probe-standard-streams.sh:17, 19,
27` (96, 99, 92): wrap with `\` or `{ ...; }`. The printed blocks are unaffected.

**F-15. 4.5.6 and 4.5.7 name the traversal owner differently.** 4.5.6:150 "(Chapter
4.8, Part 08)" and 4.5.7:152 "belong to Chapter 8.2". `course/outline.md` Part 08: 8.2
is "Injection & Input Handling" and decision 4.5.7 chose "Chapter 8.2". Both resolve; use
"Chapter 8.2" in 4.5.7 and, in 4.5.6, either "Chapter 4.8" alone (errors to a client) or
"Chapter 4.8 and Chapter 8.2". Words 0.

**F-16. The clinic (4.5.13) is a list of saved excerpts, not a debugging walkthrough.**
Style guide step 7: broken code, symptoms, diagnosis, fix. Mistake 1 has symptom and a
fix sentence but no broken code and a diagnosis marked "fits"; 2 shows two lines;
3 to 5 are one sentence pointing at a file. A reader cannot see the broken
`createReadStream` ordering or the `process.exit()` change. Fix (about +60 words, no new
run): for mistake 1, show the two-line diff of `runImport` (stream before `openOrderStore`
against inside `pipeline`); for 2, show the `bigout` line that differs (`process.exit(0)`
against `process.exitCode = 0`); keep 3 to 5 as they are but give each a "Diagnosis:"
clause (count descriptors; chain; watch the folder). The 191-word section is the
chapter's shortest after 4.5.14.

**F-17. Lab edge cases that work or fail quietly and are not said.** (a) A hand-edited
log with a blank line anywhere (including one trailing blank line) is damage: the store
refuses to open with `line 2: Unexpected end of JSON input` (run 3d, 3e), while
`runImport` skips blank input lines. Say so in 4.5.12 Pitfalls (one sentence), or skip
blank lines in `load`. (b) `import-orders` with no `--file` waits for stdin; at a
terminal it hangs silently (4.5.9 shows the same wait for `stdin.mts` under a
pseudo-terminal; here an inference, `script` with `/dev/null` input ended at once). One
sentence in Pitfalls: "run without `--file` at a terminal, it waits for input; check
`process.stdin.isTTY` (Section 4.5.9)". (c) A failed import (`--file /tmp`, a missing file)
still creates the store folder and an empty `orders.ndjson` (the default `./acme-data`
too): state it, or open the input first. (d) Re-importing the same file grows the log
(3 then 6 lines in the saved session) while `size` stays 3; the text names compaction
in the glossary but the session does not say why 6 appears. One clause. Words +25.

**F-18. `listing.mts` prints `readdir(dir)` and the `withFileTypes` list unsorted.** The
order of directory entries is up to the file system; the example sorts `glob` and the
recursive list but not these two, so the pasted order (`a.ndjson`, `b.json`, `sub`) is
one file system's. Sort both (`.sort()`) and re-save two runs, or state "order as
returned here; not guaranteed". Words +5.

### Nits

**F-19. `splitLines` rejects a line that is exactly at the cap when the chunk ends
between `\r` and `\n`.** With a cap of 10: `"x" * 10 + "\r"` then `"\n"` gives
`LineTooLongError` (the unfinished tail counts the `\r`), the same line in one chunk
passes. The cap is "characters", so one character of slack at a chunk boundary: compare
`held.endsWith("\r") ? held.length - 1 : held.length`, or say "the cap may be exceeded by
one `\r` at a boundary". No test and no saved run; harmless in practice.

**F-20. Small items in the exercises and sections.** (a) `ex-lock/check-lock.mjs` takes
10 s every time because a 10 s `setTimeout` in the `Promise.race` is never cleared
(solution and starter both: 10.2 s measured; `run-all.sh` takes 34 s in all); clear it
or `unref()` it. (b) `solutions/ex-append/append.mts`: the `tails` map never drops a
file (a leak for many files); one clause or `tails.delete(file)` when the tail is the
current one. (c) 4.5.1's version box lists `readline/promises` (stable v24.0.0, verified)
but the chapter uses only `readline`; drop the clause (-8 words) or use it. (d) 4.5.9
first paragraph says `console.log` "write[s] to them" without saying it adds a newline
and formats: fine; skip.

## Consequences for Chapter 4.6 and later

- **Streams over files.** `createReadStream` plus `splitLines()` is the file path for
  anything line-shaped; 4.6 and 4.7 can cite 4.5.4 (`lines()` with the review fix) and
  4.5.11 (`splitLines`, cap one character over at a `\r` boundary, F-19). `pipeline` with
  a function as the first argument can hang when a later stage throws (F-10); 4.6 should
  not recommend that form until the cause is known.
- **EventEmitter (4.6).** The chapter promised "Chapter 4.6 owns the callback form, an
  `EventEmitter`" in 4.5.8 and 4.5.9/4.5.16: 4.6 must show `fs.watch` (callback form),
  `process.stdout.on("error")` and `process` as emitters, and the unhandled `'error'`
  rule once more, since 4.5.4, 4.5.9 and 4.5.12 each rely on it. `'drain'` for
  `process.stdout` ("Chapter 4.6 awaits `'drain'`", 4.5.9) must be run there.
- **Descriptor counts.** If 4.6 to 4.10 print `/proc/self/fd` counts (4.10 names
  `getActiveResourcesInfo`), use the corrected baseline of 20 (F-3) or count only a
  difference.
- **Exit codes and signals (4.11).** The 0/1/2 convention is set here with the docs'
  "2 is reserved by Bash" noted; 4.11 owns 130/137/143 and the SIGTERM line; the `os.mts`
  SIGTERM cleanup is the only signal run in 4.5.
- **Store and import command (4.7 to 4.9, Part 06).** `openOrderStore` is
  single-writer, in-memory (`Map`), and `put` does not `fsync` (stated). 4.7's HTTP route
  can call `put`; 4.9's child-process work can reuse `child()` in `import-run.test.mts`;
  anything that opens the store from two processes needs exercise 5's lock first (the
  run shows silent loss). Part 06 replaces it.
- **Version box.** If a later section runs `fs.mkstemp`, cite v26.14.0 and Stability 1
  (checked); `filehandle.readFile` and `fsPromises.readFile` gained a `buffer` option in
  v26.4.0 (checked; not used here).

## Verified OK

Pasted outputs and the figures in the prose, apart from F-1; all 43 titled blocks equal
their files; `lab-a-suite` 355/49 and `lab-b-suite` 367/61 equal a fresh run; the lab B
mutants file reproduces; the shell session of 4.5.12 reproduces (exit codes 0, 0, 1, 1,
2, 0 and line counts 3, 6, 2); `--nope` writes nothing to stdout; stdin path: `cat file |
import-orders` exits 0; `process.exitCode = await runImport(...)` returns instead of
calling `process.exit()`; the four terminal cases and the `script` runs; the `EPIPE`
table (`console.log` exit 0 in a tight loop, 1 when paced) is the saved behaviour and is
labelled "do not count on it"; the `readfile` split case (euro at byte 65,535) and CRLF
case; `Promise.all` lost update (100 against 1) and the `wx` race; `atomic` crash
outputs (14 bytes and the orphaned temporary after a kill; 100 torn bytes after a direct
kill); `EXDEV` from `/dev/shm`; `readFile` of a 3 GiB sparse file `ERR_FS_FILE_TOO_LARGE`;
`rm` missing path `lstat`; `exitCode = 256` exits 0 (labelled observed); all docs quotes
and `::: version` history entries (check 9); the lab A mutant figures themselves (check
6); no emojis, hype, "the plan" or writer notes in reader text; ownership statements
(no HTTP, no `EventEmitter` teaching, `child_process` named once, 4.11 signals one line);
`import type` and `"acme-orders"` imports in the lab files; test files use `{ timeout:
30_000 }` and `finally` removal; the six exercise tiers (two guided, two independent,
two challenge) and ten interview questions with notes; the quiz does not show answers;
the key is not thin (1,105 words, six full solutions, nine answers, ten notes).

## Cuts that free words (for the fix pass; about 270 words)

The fixes add about 400; these keep the chapter near 6,715 (cap 7,000):

- 4.5.11 (about -45): the paragraph after the `ndjson.mts` block ("This is the Section
  4.4.6 stage with the review fix: ...") repeats the file's header comment and the
  paragraph before it; keep one sentence ("The cap counts characters, not bytes").
- 4.5.12 (about -25): "It sets `process.exitCode` and returns; `process.exit()` could
  cut off output waiting in a pipe (Section 4.5.9)." after the `import-orders.mts` block
  repeats the file's own header comment.
- 4.5.16 (about -150): delete the Checklist paragraph (44 words, a restatement of the
  summary); shorten the opening summary from 88 to about 60; reduce "Further reading" from
  55 to about 35 words (keep the list of pages and "not fetched"); in the interview notes
  cut notes 5 and 8 to one sentence each (-50) and remove the repeated figures from notes
  1, 4 and 9 (-30; each already cites its file).
- 4.5.4 (about -12): the sentence "Section 4.5.2 measured tens of MiB ..." is replaced by
  F-12(g)'s "15 MiB".
- 4.5.1 (about -8): the `readline/promises` clause (F-20c).
- 4.5.16 solutions text (about -30): each solution's lead-in repeats what the printed
  code comment says (for example ex-lines, ex-copy).

## Needs author decision

1. F-2: fix the exercise 4 solution as sketched (recommended), or keep the simple guard
   and label it "for names that exist" in the exercise text and the answer.
2. F-6: add the valid-unterminated-line test and the four cheap mutant assertions
   (counts 368 and 62 or 372 and 66), or list the survivors in 4.5.11 and 4.5.12
   (recommended: add the first test, list the rest).
3. F-9: keep `writeFileAtomic` as is and add the Pitfalls sentences (recommended), or
   stat the old mode and pass it (a code change plus a test, about +25 words).
4. F-8, F-12, F-16, F-17: all need prose; the cuts above leave room for all of them.

## Resolution

Fixed 2026-12-21 by the fix agent on `claude/part-04-nodejs`, Node.js 26.14.0 (`node -v`
printed `v26.14.0`). Author decisions (delegated, review recommendations taken): F-2 fix
the exercise 4 solution; F-6 add the valid-unterminated-line test and list the remaining
survivors; F-9 keep `writeFileAtomic` and add the Pitfalls sentences; F-8, F-12, F-16
and F-17 written, with the cuts the review named. 20 fixed, 0 rejected, none deferred.
Chapter prose is 6,916 words by `node scripts/word-count.mjs` (6,584 before; cap 7,000;
headroom 84). New or re-saved runs, each twice (`-output.txt` and `-run1.txt`):
`fd-baseline` and `atomic-mode` (new), `listing`, the four `standard-streams-*` files
(every command now runs as printed), `exercises-output` and `solutions-output`,
`lab-b-tests` and the other lab B probe outputs (13 tests); the mutant files
`lab-a-mutants-output.txt` (new) and `lab-b-mutants-output.txt` are single saved runs
like the lab B file before. `conventions` re-run 30 times: one identical text. Gates:
`check-book` (550 files) and `check-refs` (0 broken) pass, `npm run typecheck:examples`
ok, acme-orders typecheck exit 0, `npm test` 368 pass, `node --test server/test/` 62
pass, site `npm test` 14 of 14, `run-all.sh` 6 FAIL starters and `run-all.sh solutions`
6 PASS. Every titled book block of 4.5.x equals its file (script, no untitled block);
every `text` line that is not a command or the 4.5.16 cheat sheet is a line of a saved
file; no prose or code line in the chapter or its files is over 90 characters.

| Finding | Status | Where | What was done |
| --- | --- | --- | --- |
| F-1 | fixed | 4.5.5 | The two "other saved run" quotes now read the `-run1` files: 757 reads, 333 empty, 417 partial and 850 with none bad; 33 and 23 ms against 164 and 149 ms. |
| F-2 | fixed | `solutions/ex-guard/guard.mts`, `check-guard.mjs`, 4.5.14, 4.5.16, saved outputs | Nearest-existing-parent `realpath` plus `lstat` for a dangling link. The check has four new rows (`sub/new.txt`, `sub/deep/new.txt` allowed; `link/new.txt`, `dangling` refused); the starter still fails, now five rows; the four exercise outputs re-saved; the printed solution and the answer text changed. |
| F-3 | fixed | 4.5.3, new `fd-baseline.mts`, 4.5.16 answer 2 and 3, glossary | The listing's own directory handle is the 21st entry (fd 20 was free afterwards): a fresh process holds 20, and 236 is 256 minus 20. Saved twice; the quiz answer and the `file descriptor` row corrected. |
| F-4 | fixed | `conventions.mts`, 4.5.2 | The callback is awaited through a promise that its own callback resolves; the `setImmediate`/`stat` hack is gone. 30 runs gave one identical text; the two saved files are unchanged. |
| F-5 | fixed | `file-store.test.mts`, 4.5.12 | `compact()` is called between put 99 and put 100; a `beforeRename` hook records the log's line count and the test asserts `[100]`. The mutants were re-run: no serial chain still fails the test. |
| F-6 | fixed | `file-store.test.mts`, `probe-lab-a-mutants.sh`, `probe-lab-b-mutants.sh`, 4.5.11, 4.5.12 | Seventh store test (a valid last line with no newline); counts 368 and 62, thirteen new tests. Lab A mutants saved (`lab-a-mutants-output.txt`: 2, 1 and 2 failures as quoted); the survivors are listed in 4.5.11 (both `sync()`, `"wx"`, cap check in `flush`, `decoder.end()`, counter at 0) and 4.5.12 (`assertOpen()`, `--help`, `process.exit()`), with the two lab B survivors now saved. |
| F-7 | fixed | 4.5.5, 4.5.14 | "Section 4.5.12" for the sweep; `ex-lock` cites 4.5.5 and 4.5.12. |
| F-8 | fixed | 4.5.4, 4.5.5, 4.5.8, glossary | One clause each for symlink, SIGKILL, pid, inode, `Dirent` and sparse file; new glossary rows for those, for `fs.createReadStream` / `fs.createWriteStream` and for `orphaned temporary`; the six out-of-sort rows moved (`compaction (log)`, `EPIPE`, `exit code`, `standard streams`, `torn tail`, `test seam`); no duplicate rows. |
| F-9 | fixed | `atomic-mode.mts` (new, saved twice), 4.5.11 | `writeFileAtomic` unchanged. Pitfalls and a printed run say: default mode (600 came back 644), a symlink target is replaced (the real file kept `old`), a stale temporary gives `EEXIST` and is removed by the failed call. The `open(folder)` case is not stated: not run. |
| F-10 | fixed | 4.5.12, 4.5.13 | Re-scoped: the call never settled when a later stage threw with a `Transform` in the middle (the saved run); the value form rejected; the missing-file implication is gone; cause not investigated. No new modes saved (the review's alternative). |
| F-11 | fixed | 4.5.9, 4.5.13, `probe-standard-streams.sh`, 4.5.6 | Annotations are `#` comments; `in.txt` is made by a printed command; the probe labels are gone; every 4.5.9 command is run as printed from a scratch folder (`eval`), and the book blocks are the saved files; 4.5.13 uses `tail` and `head` on the saved files; the `setpriv` command has `cd examples/4.5` first and was run as printed. |
| F-12 | fixed | 4.5.2, 4.5.3, 4.5.4, 4.5.5, 4.5.8, 4.5.11, 4.5.12, `file-store.mts` | (a) cache clause dropped; (b) `ulimit` clause dropped; (c) "an inference, not traced"; (d) "not run"; (e) "(not run)"; (f) "survives a restart" in the file comment and the text; (g) "15 MiB". |
| F-13 | fixed | 4.5.5, 4.5.6, 4.5.10 | One **Performance** sentence each (143 to 180 ms against 23 to 33 ms from the two saved runs; a failed call costs a system call, not measured; none worth measuring). |
| F-14 | fixed | 4.5.2, 4.5.4, 4.5.5, 4.5.9, 4.5.11 and the `.sh` and `.mjs` files | Prose reflowed (script: none over 90 in the book, the examples or the lab files); `check-watch.mjs`, `probe-atomic-writes.sh`, `probe-lab-a.sh`, `probe-lab-b-mutants.sh`, `probe-lab-b.sh`, `probe-standard-streams.sh` wrapped. |
| F-15 | fixed | 4.5.6 | "Chapter 4.8 and Chapter 8.2"; 4.5.7 already says Chapter 8.2. |
| F-16 | fixed | 4.5.13 | Each mistake has broken code or command, symptom, diagnosis and fix; mistake 1 shows the `diff` of `runImport`, mistake 2 the `process.exit(0)` line. |
| F-17 | fixed | 4.5.12 Pitfalls | Blank line in a log is damage while import skips blank input (from the code, not run); a failed import creates the folder and log; the terminal wait and `isTTY`; the 6 lines for 3 refs. |
| F-18 | fixed | `listing.mts`, 4.5.8 | `readdir` and the `withFileTypes` list are sorted; two runs saved, text unchanged. |
| F-19 | fixed | `ndjson.mts`, `ndjson.test.mts`, 4.5.11 | A held `\r` is not counted against the cap; an assertion in the cap test passes a 10-character line split between `\r` and `\n` with cap 10. The test count is unchanged. |
| F-20 | fixed | `check-lock.mjs`, `solutions/ex-append/append.mts`, 4.5.1, 4.5.16 | (a) the 10 s timer is unref'd (run-all.sh takes 16 s, was 34 s); (b) the chain is dropped when it is the current tail; (c) the `readline/promises` clause is gone; (d) skipped as the review says. |

