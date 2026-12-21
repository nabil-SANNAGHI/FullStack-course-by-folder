# Chapter 4.5 — File System & Process I/O

Status: approved (automatic, 2026-12-21)

Part: 04. Prerequisites: 4.1 (the loop; `readFile` as the thread-pool example 4.1.2,
4.1.4, 4.1.5; `TTYWrap`/`PipeWrap` 4.1.4: "standard streams" were named there), 4.2 (the
libuv pool 4.2.3: which calls use it, saturation; `availableParallelism` used in 4.2.10
with "Chapter 4.5 owns `node:os`"), 4.3 (`Buffer`, a character split by a chunk boundary
4.3.4, `node:os` `endianness` named in 4.3.5), 4.4 (every stream idea: the `Readable` that
`createReadStream` returns 4.4.9, `pipeline` and destroy 4.4.7, `AbortSignal` 4.4.8,
backpressure 4.4.4, the line splitter `lines()` 4.4.6 **and its review fix F-1**, the
export 4.4.10 that 4.7 will send to a socket), 1.2.2 (callback: owned there; the Node
**error-first** convention is owned here), 1.6.4 (promises), 1.7.2 and 1.7.3 (errors,
`finally`, `exitCode` named), 1.7.5 (`AbortSignal`), 1.7.7 (`using`, `await using`,
`FileHandle` and `mkdtempDisposableSync` shown once in `examples/1.7/export-file.mts` with
"Chapter 4.5"), 1.8.6 and 1.8.1 (`import.meta.url`, `import.meta.filename`), 1.12.7 to 1.12.9
(the trust boundary and `parseSupplierOrder`), 3.11.4 (environment variable: owned there;
this chapter reads `process.env` and defers configuration design to 4.8), 1.1.7
(`node:test`). Forward only (one plain sentence each, no teaching; "Chapter", not
"Section"): Chapter 4.6 (`EventEmitter`: `fs.watch` returns one, `process` is one; "an
`EventEmitter`, Chapter 4.6"), 4.7 (a file served over HTTP; the export route), 4.8
(configuration validation, logging to stderr, structured output), 4.9 (`child_process`:
the tests here spawn the CLI and read its exit code and streams, named once; `spawn`
options other than `stdio` are 4.9's), 4.10 (`getActiveResourcesInfo` as a leak clue,
named), 4.11 (signals and shutdown: **one** `process.once("SIGTERM")` cleanup line is run,
as the Part plan allows; exit codes 143 and 137 are **not** named here), Part 06 (a database
replaces the file store), Part 08 (Chapter 8.2, "Injection & Input Handling", is the nearest owner of path
traversal: **one guard is taught, not security**; the Part plan says "Chapter 8.x", so the
4.5.7 writer checks the titles in `course/outline.md` and writes "Chapter 8.2" or "Part 08").

## Scope

How a Node.js process talks to the things around it that are not the network: files and
folders, the terminal and pipes it is started with, and the shell that starts it. One idea
carries the chapter: **every one of these is a descriptor the operating system lent you,
and a call that uses it can fail, can block the loop, can be half done when the process
dies, or can leave the descriptor open**. Four layers, each added when the previous cannot
answer the next question: **how to call** the file system (callback, promise and
synchronous forms; the error-first convention; what each costs the loop and the pool),
**how to hold** a file (descriptor, `FileHandle`, leaks, `EMFILE`, `await using`) and how
to **read and write it with streams** (`createReadStream` and `readline` against
`readFile`; the memory and the 64 KiB chunk the 4.4 splitter must survive), **how to change
it without damage** (concurrent writes, lost updates, append, **atomic replacement** by
temporary file and `rename`, `fsync`, what a crash leaves behind) and **how to name it**
(errors and codes, modes and `umask`, `node:path`, file URLs, one traversal guard,
`fs.watch` and `fs.glob`); then the process's **own I/O**: standard input, output and
error as streams (file, pipe or terminal: three behaviours), `process.argv` and
`util.parseArgs`, `process.env`, exit codes, and `node:os` in one paragraph. It ends in two
labs that extend `acme-orders/server/`: an atomic writer with an NDJSON reader that
survives 64 KiB chunks, then a file-backed order store and an import command with real exit
codes.

Out of scope, named in one sentence at most: `child_process` beyond how the tests start the
CLI (Chapter 4.9: `spawn` with `stdio` only), signal handling and graceful shutdown
(Chapter 4.11: one `process.once("SIGTERM")` cleanup line, run once), configuration
schemas and `.env` loading (4.8; `process.env` is read raw here), logging libraries (4.8;
`console.error` for diagnostics), sockets and HTTP (4.7), `EventEmitter` internals (4.6),
`fs.cp`, `fs.opendir`, `fs.watchFile`, `fs.readv`/`writev`, `fs.copyFile` flags, symbolic
and hard link APIs beyond the one `symlink` used to show a guard bypass, `fs.stat`
fields beyond `size` and `mode`, extended attributes, file locks (Node.js has none:
**named, not verified in the docs read**), `fs.mkstemp` (docs: Stability 1 - Experimental,
added v26.14.0: named, **not run**), `--permission` and the permission model (Part plan
"to verify": **named in one sentence, docs page not fetched, not run**), `node:readline`
beyond reading lines (`rl.question` and history named), `readline/promises` (named, **not
run**), `process.stdin` raw mode and `tty.ReadStream.setRawMode` (named, **not run**),
`process.umask()` without an argument (docs: deprecated), `process.chdir`
(named), `process.argv0` and `execArgv` (one run line), colour output (`util.styleText`,
`NO_COLOR`: named in one sentence, **not run**), Windows (the docs say stdout is
asynchronous for TTYs and synchronous for pipes there: quoted, **not run**; `X_OK` has
no effect, `fs.watch` differences: docs only), macOS, network file systems, Node.js
versions other than 26.14.0 (the docs pages read are v26.15.1; behaviour on 26.15.1 **not
run**), durability (`fsync` makes a promise to the disk that **no run here can test**: a
power cut cannot be staged; the book says so).

## Environment note (read first)

The sandbox sets `NODE_OPTIONS=--use-openssl-ca --max-old-space-size=8192` and runs as
**root** (`uid 0`, `umask 022`): root ignores mode bits (fact 6), so every permission
probe runs a second time as `uid 65534` through `setpriv --reuid=65534 --regid=65534
--clear-groups env HOME=/tmp $(which node) /tmp/<copy>/x.mts` (the copy must be readable by
that user: `/tmp/claude-0/...` is not). Memory probes (facts 1, 3) run as `env -u
NODE_OPTIONS node ...` (4.2 to 4.4 convention; the first output line prints
`NODE_OPTIONS ""`); every probe ran under `timeout`. The probes that need a TTY run as
`script -qec "node file.mts" /dev/null` (4.1.4 convention). File probes work in `mkdtemp`
folders under `os.tmpdir()` and remove them; the large-file probes (256 MiB zeros, a 3 GiB
**sparse** file) are made in a scratch folder, never inside the repo, and removed.
`/proc/self/fd` is read to count descriptors (Linux only: say so). **No port is opened**;
ports **3641 to 3644** are reserved and unused (4.1 used 3601 to 3610, 4.2 3611 to 3614,
4.3 3621 to 3624, 4.4 3631 to 3634). No test writes outside an `os.tmpdir()` folder it
creates and removes in `finally`.

## Verified facts already in hand

Every item was run on 2026-12-21 with Node.js 26.14.0 (`source /opt/nvm/nvm.sh && nvm use
26`; `node -v` printed `v26.14.0`), Linux x86_64, 4 CPUs, ext4 on `/dev/vda`, root, in
`.../scratchpad/p45` (probes `forms.mts`, `handles.mts`, `leak2.mts`, `readfile.mts`,
`races.mts`, `atomic.mts`, `reader.mts`, `errs.mts`, `paths.mts`, `watch2.mts`, `stdio.mts`,
`bigout.mts`, `epipe3.mts`, `stdin.mts`, `argv.mts`, `env.mts`, `exits.mts`, `misc.mts`) and
`.../scratchpad/ao45` (a copy of `acme-orders` made as in 4.3 and 4.4: `tar` without
`node_modules` or `dist`, `cp -al` of the **two** `node_modules` folders (root of
`acme-orders` and `web-next`; `web/` has none); **without the `web-next` one `npm test`
fails 5 tests: a scratch-copy artefact**). Probes that print numbers ran at least twice;
numbers said to vary are samples. None of this is book text: every section writer re-runs
the item into a saved file and replaces any number that differs. Plan numbers are leads,
not results.

1. **Three forms and what they cost the loop** (4.5.2; `forms.mts`, `env -u NODE_OPTIONS`,
   a 256 MiB file of zeros, an interval timer every 1 ms recording the longest gap
   between ticks, `process.memoryUsage().arrayBuffers` sampled every 2 ms). `readFileSync`:
   longest gap **169 and 152 ms**; `fs.promises.readFile`: **3 and 3 ms**; callback
   `fs.readFile`: **3 ms**; `promisify(fs.readFile)`: the same result; `createReadStream`
   loop: **5 and 4 ms**. Sampled `arrayBuffers` peak **258 MiB** for every `readFile` form
   (the whole file in one `Buffer`) against **17 and 34 MiB** for the stream and 21 for a
   `FileHandle` stream (samples: say "tens of MiB, never the file's size"). The file was
   in the page cache after the first read; the sync gap is **one machine's sample** (the
   docs read: "The synchronous APIs block the Node.js event loop and further JavaScript
   execution until the operation is complete"; "The promise APIs use the underlying Node.js
   threadpool to perform file system operations off the event loop thread"; the callback
   forms are "preferable ... when maximal performance (both in terms of execution time
   and memory allocation) is required": **quote, run no speed comparison between forms**:
   4.5.2 prints no timing of promise against callback). The threadpool list (all `fs` calls
   except the watcher and the synchronous ones) is 4.2.3's; saturation (`readFile` waited
   179 ms behind four `pbkdf2` jobs) is 4.2.3's run: **cross-reference, do not re-run**.
   Convention: `util.promisify(fs.readFile)` is a function of length 3 and **not** the
   same function as `fs.promises.readFile`; `promisify.custom` exists on `setTimeout`; a
   callback form's callback gets `(err, data)` with `data` `undefined` on failure and the
   sync form **throws** the same `ENOENT` (docs read: `promisify` calls on a function that
   already returns a promise are deprecated since v20.8.0).
2. **Descriptors, handles and leaks** (4.5.3; `handles.mts`, `leak2.mts`). Fresh process:
   21 entries in `/proc/self/fd`; `await open(file)` added 1 (fd 20 then 22 entries);
   `await using fh = await open(...)` closed at the end of the block (back to 21), and a
   read on the kept handle afterwards rejected `EBADF` "file closed". **A `FileHandle`
   dropped without `close()` and then collected** (`--expose-gc`, `gc()`): the process
   **crashed** with an uncaught `ERR_INVALID_STATE`: "A FileHandle object was closed
   during garbage collection. This used to be allowed with a deprecation warning but is
   now considered an error. Please close FileHandle objects explicitly. File descriptor:
   20 (path)" and **exit code 1** (twice); with a `process.on("uncaughtException")`
   listener the same error arrived there and the process went on. **The docs as the
   summariser returned them say** an unclosed handle "will try to automatically close the
   file descriptor and emit a process warning" and not to rely on it: **the run shows an
   error, not a warning; the writer re-fetches the `FileHandle` paragraph, quotes both
   and picks no side** (`::: version`). Without `--expose-gc` the crash waits for a
   collection (not deterministic: say so). `EMFILE`: with `ulimit -n 256`, `openSync` in a
   loop failed after **236** files with `EMFILE` (`syscall open`) and `await open()` in a
   loop rejected after **236** handles with `EMFILE`; closing them all returned the
   count to 21 (the shell limit here is 20,000: **run under `ulimit -n 256` in a
   subshell and say so**). **Breaking out of a loop** (`leak2.mts`): `for await` over a
   `createReadStream` `break` destroyed the stream (delta 0); over `readline.createInterface`
   `break` called `rl.close()` but **left `input.destroyed` `false` and one descriptor
   open** until `input.destroy()`; over `fh.readLines()` `break` left `fh.fd` 20 open
   (delta 1) while a **full** read closed it (`fd closed after loop: true`, fact 3).
   `createReadStream("/nonexistent")` with no `'error'` listener at the time: an
   `uncaughtException` `ENOENT` (the 4.4.7 rule, now on a file; **this is the lab's bug,
   fact 12**).
3. **Files as streams** (4.5.4; `readfile.mts`, a 121,562-byte NDJSON file of 4,000 rows
   with `café €` in every third). `createReadStream`: mark **65536**, **2** chunks (65,536
   and 56,026 bytes); `createWriteStream` mark **65536**; copy with `{ flush: true }`:
   121,562 bytes, stream `destroyed` and `closed` after `pipeline`. The 4.4 `lines()`
   stage (the version before the 4.4 review fix would have rejected a 64 KiB chunk: **the
   book's lab version has the post-split cap**) gave 4,000 lines and 0 unparsable;
   `readline` with `crlfDelay: Infinity` also 4,000 and 0; `fh.readLines()` 4,000. A **CRLF**
   copy of the file: `lines()` left the `\r` (first line tail `"€\"}\r"`) and `readline`
   dropped it (`" €\"}"`): `JSON.parse` tolerates the `\r`, a plain comparison does not
   (the lab's `splitLines` drops one `\r` before `\n`; test). `readFile` of a **3 GiB
   sparse file** (`truncate`, no disk used) rejected `ERR_FS_FILE_TOO_LARGE` with and
   without an encoding (docs: not read for the 2 GiB number: **say "observed"; do not
   state a limit**). `readFile` with an already aborted `signal` rejected `AbortError`
   `ABORT_ERR` (docs read: `signal` since v15.2.0; v26.4.0 added the `buffer` option:
   named). `highWaterMark` default of the file streams: docs "64 * 1024 or the value
   set with `stream.setDefaultHighWaterMark()`" (read).
4. **Concurrent writes** (4.5.5; `races.mts`). 100 concurrent `read file, +1, write file`
   steps (`Promise.all`) left the counter at **1**; the same 100 **chained** left **100**
   (lost update: both runs; the exact `1` is deterministic here because every read ran
   before any write: say "1 in both runs"). 1,000 concurrent `appendFile` calls of a
   200-character JSON line: **1,000 whole lines, every one parses**, **not in submission
   order** (`in submission order false`): `O_APPEND` keeps lines whole, the pool
   reorders them (docs read: "not synchronized or threadsafe ... data corruption may
   occur" and "unsafe to use `fsPromises.writeFile()` multiple times on the same file
   without waiting for the promise to be settled": quote; **do not claim** that appends of
   any size are whole: the run is 200 characters; the 4 KiB case is **not run**). `access`
   then create: `access` said missing, another writer created the file, `writeFile` with
   flag `"wx"` failed `EEXIST` (docs read: "Using `fsPromises.access()` ... before
   `fsPromises.open()` is not recommended ... race condition"). On Linux positional
   writes ignore the position in append mode (docs read, `fs.write`): named, not run.
5. **Atomic replacement** (4.5.6; `atomic.mts`, `reader.mts`, `races.mts`). A child that
   opens the target with `"w"`, writes 100 of 1,027 bytes and kills itself with `SIGKILL`:
   the file held **100 bytes** of the new text and nothing of the old (the `writeFile`
   shape: truncated at open). A child that writes `snapshot.json.<pid>.tmp` with `"wx"`,
   `sync()`s, closes and then `SIGKILL`s itself **before the rename**: the target still
   held **14 bytes, the old text**, and the folder held the target **and the orphaned
   temporary** (exit 137 through the shell; `signal SIGKILL`, `code null` through
   `spawn`: the lab test, fact 12). The same with the rename: target 1,027 bytes new,
   folder one file. **Concurrent reader** (`reader.mts`: one process, a `readFile` loop
   while 200 replacements of a 1 MB file ran): `writeFile` directly gave **549 and 597**
   empty or partial reads (209 empty and 340 partial; 264 and 333); temp plus `rename`
   gave **0 and 0** (counts of the direct case vary; the shape is "many against none").
   `rename` across filesystems (`/dev/shm` is tmpfs, `/` ext4): **`EXDEV`**: the temporary
   file must be in the **same folder** (docs read: `fs.rename` overwrites an existing
   `newPath` and raises an error if a **directory** is there; **no atomicity sentence in
   the pages read: the guarantee is POSIX `rename(2)`, not fetched; say so**). Directory
   `fsync`: `open(dir, "r")` then `sync()` worked on Linux (not run elsewhere: Windows
   cannot open a directory this way, **named, not run**). `fsync` cost: 200 files of
   4,096 bytes, `open`, `write`, `close` **35 and 35 ms** without `sync()` and **74 and
   67 ms** with it (two rounds each; ext4 on a virtual disk: **a ratio of about two, one
   machine; no durability claim; say what `sync` promises (docs read: "flushed to the
   storage device") and that no run can test it**). `writeFile`'s `flush` option (docs
   read: "`fs.fsync()` is used to flush the data", default `false`, added v20.10.0 and
   v21.0.0) and `createWriteStream`'s `flush` (read): named; `{ flush: true }` run once
   (fact 3).
6. **Errors, codes, modes** (4.5.7; `errs.mts`, root and uid 65534). Errors are `Error`
   with `errno`, `code`, `syscall`, `path`: `ENOENT` (`open` -2; also `lstat` for `rm`),
   `EEXIST` (`open` with `"wx"`; `mkdir` of an existing folder), `EISDIR` (`readFile` of a
   folder: syscall `read`, not `open`), `ENOTEMPTY` (`rmdir`), `ENOENT` writing into a
   missing folder; `mkdir(..., { recursive: true })` of an existing folder **succeeds**;
   `rm` with `{ force: true }` of a missing path **succeeds** and without it `ENOENT`;
   a path with a **null byte**: `ERR_INVALID_ARG_VALUE` (Node's own, no `syscall`).
   `umask` **022**: `writeFile` created mode **644**, `{ mode: 0o600 }` gave **600**
   (mode & ~umask). **Root reads a mode-000 file** (`access(R_OK)` ok): **as uid 65534
   the same calls gave `EACCES` (`open` -13, `access` -13)**: say so and run both.
   `util.getSystemErrorName` and `getSystemErrorMessage` exist (docs read; named). The
   guideline is to **branch on `code`, not on message text**.
7. **Paths and URLs** (4.5.8; `paths.mts`). `join("/data", "orders", "../x.json")`
   `/data/x.json` and `join("/data", "/etc/passwd")` **`/data/etc/passwd`** against
   `resolve("/data", "/etc/passwd")` **`/etc/passwd`** (an absolute argument restarts
   `resolve`); `normalize`, `relative("/data", "/etc")` `../etc`, `parse`, `extname("a.tar.gz")`
   `.gz`, `extname(".bashrc")` empty; `import.meta.filename === fileURLToPath(import.meta.url)`
   and `import.meta.dirname === dirname(import.meta.filename)` (both `true`); `pathToFileURL
   ("/tmp/a b#1/x%.json")` `file:///tmp/a%20b%231/x%25.json`; `fileURLToPath` decodes
   `%20` and `%E2%82%AC` and **decodes `%2e%2e`: `file:///data/a/%2e%2e/b` became
   `/data/b`** (docs read: "Applications must not rely on `fileURLToPath()` alone to
   prevent directory traversal"; `path.isAbsolute` is "not safe for mitigating path
   traversals"); errors `ERR_INVALID_URL_SCHEME` (an `https:` URL) and
   `ERR_INVALID_FILE_URL_HOST` (`file://host/x`; the docs page as summarised did not name
   these codes: **"observed"**). **The guard** `resolve(base, user)` then `relative(base,
   full)` rejecting `""`, `".."`-first and absolute results: `a.json` and `sub/a.json`
   allowed; `../x`, `../data2/x`, `/etc/passwd`, `a/../../x` refused; **`startsWith("/data")` on the resolved path
   wrongly accepts `/data2/x`** (printed `true`); **`rel.startsWith("..")` wrongly
   refuses a file named `..a`** (printed `false` for `"..a"`: test `rel === ".." ||
   rel.startsWith(".." + sep)`: **the lab's guard must use this form and the writer runs
   `..a`**); a literal `%2e%2e/x` is an ordinary file name to `path` (allowed). **A
   symlink inside the base pointing outside it passes the lexical guard and reads the
   secret** (`link/secret.txt` printed `secret`); a `realpath` comparison catches it
   (`true` for "outside"). The guard is **lexical**; the symlink case is why it is not
   security (forward: Part 08).
8. **Watching** (4.5.9; `watch2.mts`, three runs identical; `watch.mts` two runs each).
   `fs.promises.watch(file, { signal })` events by phase: an append `change`; replacing
   the watched file with temp plus `rename` `change`, `rename`, `rename`; **appends after
   the replacement produced no event** (two appends, nothing) in 3 of 3 runs: **the
   watcher follows the old inode** (docs read: "On Linux and macOS systems, `fs.watch()`
   resolves the path to an inode and watches the inode. If the watched path is deleted
   and recreated, it is assigned a new inode"). Watching the **folder** instead gave for
   an atomic replace `rename:orders.ndjson.tmp change:orders.ndjson.tmp
   rename:orders.ndjson.tmp rename:orders.ndjson change:orders.ndjson` (twice,
   identical) and, for a new file, `rename:new.txt change:new.txt rename:new.txt`
   (create, write, delete: **one write may give one or two `change` events**: a 200,000-byte
   `writeFile` gave two events in one run and one in the other). Abort of the iterator
   ends it with `AbortError`; a missing path throws `ENOENT` synchronously (callback form)
   or on the first iteration (promise form). Docs read: availability depends on the OS;
   `filename` is supported on Linux, macOS, Windows and AIX; `fs.watchFile` "invokes the
   listener once, with all the fields zeroed" on `ENOENT` and `fs.watch` is "more
   efficient": named. Recursive watching: docs not read: **named, not run**.
9. **Standard streams** (4.5.10; `stdio.mts`, `bigout.mts`, `epipe3.mts`, `stdin.mts`).
   `process.stdout` / `stderr` / `stdin` by what fd 1, 2 and 0 are connected to:
   **a pipe**: `Socket` ×3, `isTTY` **`undefined`** (not `false`), mark 65536;
   **files**: `SyncWriteStream` ×2 and an `fs.ReadStream` for stdin; **a terminal** (`script`):
   `tty.WriteStream` with `isTTY` `true` (stdin `tty.ReadStream`), `columns` 0 under
   `script` (the pseudo-terminal has no size: say "a number only on a real terminal"). Docs
   read ("A note on process I/O"): files synchronous on Windows and POSIX, TTYs
   asynchronous on Windows and **synchronous on POSIX**, pipes and sockets synchronous on
   Windows and **asynchronous on POSIX**; `process.stdin` is a `Readable` unless fd 0 is a
   file. **Eight 1 MiB `write()`s to a pipe**: `write()` returned **`false` 8 times**,
   `writableLength` **8,388,608**; with a **file** 0 times and 0; and **`process.exit()`
   straight after: the reader of the pipe received 65,536 bytes of 8,388,608** (twice, also
   with a slow reader), but **8,388,608 bytes after a natural exit** (`process.exitCode =
   0`) and **8,388,608 for a file even after `exit()`** (docs read: `exit()` "as quickly
   as possible even if there are still asynchronous operations pending ... including I/O
   operations to `process.stdout`"; set `exitCode` instead). **`EPIPE`**: `node big | head
   -1`: with `console.log` exit **0** (console swallows the error); with
   `process.stdout.write` and no listener the process **crashed, exit 1**, `Unhandled
   'error' event ... write EPIPE`; with a `process.stdout.on("error")` handler that exits
   0 on `EPIPE`, exit 0 (`PIPESTATUS`). **Reading stdin**: `for await (const c of
   process.stdin)` totalled 200,000 bytes in **4 chunks** from a pipe and from a file;
   `readFileSync(0)` 200,000 from both; `/dev/null` 0 bytes, 0 chunks; **a terminal with
   nothing typed and nothing piped waits** (`timeout 2` ended it, exit **124**:
   a command that reads stdin must check `process.stdin.isTTY`).
10. **Arguments, environment, exit codes** (4.5.11; `argv.mts`, `env.mts`, `exits.mts`).
    `process.argv` is `[execPath, script, ...args]`; `execArgv` holds node's own flags
    (`["--no-warnings"]`) and not the script's; `argv0` `node`. `parseArgs({ args,
    options: { file: { type: "string", short: "f" }, verbose: { type: "boolean", short:
    "v" }, tag: { type: "string", multiple: true } }, allowPositionals: true })` on
    `-f a.txt -v --tag x --tag y rest` gave `{"values":{"file":"a.txt","verbose":true,
    "tag":["x","y"]},"positionals":["rest"]}`; `--nope` threw `TypeError`
    **`ERR_PARSE_ARGS_UNKNOWN_OPTION`** ("Unknown option '--nope'. To specify a positional
    argument starting with a '-', place it at the end of the command after '--' ..."),
    `--file` with no value **`ERR_PARSE_ARGS_INVALID_OPTION_VALUE`** ("Option '-f, --file
    <value>' argument missing"), `-v=1` `ERR_PARSE_ARGS_UNKNOWN_OPTION`, and `--file=x -- -v`
    gave `-v` as a positional. Docs read: added v18.3.0 and v16.17.0, **no longer
    experimental v20.0.0**, `allowNegative` v22.4.0, `strict` true by default, `allowPositionals`
    false when strict, `tokens`. `process.env`: `A = "1"` a string; **`env.B = 2` became
    `"2"`, `env.C = undefined` became the string `"undefined"` and `"C" in env` is
    `true`, `env.D = null` became `"null"`** (docs read: "This behavior is deprecated";
    no warning was printed in the run); `delete` removes; an empty variable is `""`
    (falsy); `{ ...process.env }` is a plain object. Exit paths (`exits.mts`, each prints
    its `'exit'` event): natural 0; `exitCode = 3` with a pending timer: the timer **still
    ran**, exit 3; `process.exit(4)` exit 4; `process.exit()` with a pending timer: the
    timer never ran, exit **0**; `throw` exit **1** (the `'exit'` event saw code 1);
    unhandled rejection exit **1**; `exitCode = "5"` exit 5 (docs read: integer or string
    of an integer, v20.0.0); `exitCode = "abc"` throws `ERR_INVALID_ARG_TYPE`; **`exitCode
    = 256` exit 0** (the shell sees the code modulo 256: **observed**); `exitCode = 7` then
    `exit()` exit 7; `'beforeExit'` ran at natural end and **not** for `exit()` or a
    throw (docs read; `'exit'` listeners must be synchronous). Docs read: exit code 1 is
    an uncaught fatal exception, **9 an invalid argument** to node itself; the table
    lists more (2 to 14, 124, `>128` for signals; the `124` printed above for the stalled
    terminal read is **`timeout`'s own code**, not Node's: say so): named only, 4.11 owns
    signals.
11. **`node:os`, glob, temporary folders, one signal** (4.5.11, 4.5.9, 4.5.3, 4.5.11;
    `misc.mts`). `availableParallelism()` 4, `os.cpus().length` 4 (docs read: use
    `availableParallelism()` for parallelism; `cpus()` may be empty), `EOL` `"\n"`,
    `tmpdir()` `/tmp` and `/var/tmp` with `TMPDIR=/var/tmp` (docs read: `TMPDIR`, `TMP`,
    `TEMP`), `platform()` `linux`, `endianness()` `LE`. `fs.promises.glob("**/*.ndjson",
    { cwd })` yielded `a.ndjson sub/c.ndjson` (an async iterator; docs read: **stable
    since v24.0.0 and v22.17.0**); `readdir(dir, { recursive: true })` `a.ndjson b.json
    sub sub/c.ndjson`; `withFileTypes` `Dirent`s with `isDirectory()`. `await using dir =
    await mkdtempDisposable(join(tmpdir(), "acme-"))` (docs read: added v24.4.0): the
    folder existed inside the block and **not after it** (`false`). One
    `process.once("SIGTERM", () => { rmSync(dir, { recursive: true }); ... })` plus
    `process.kill(process.pid, "SIGTERM")`: printed `cleaned true`; **the example must not
    set the exit code 143: 4.11 owns it** (the probe exited 143 by its own
    `process.exit(143)`: **drop it**).
12. **The lab prototype** (4.5.12, 4.5.13; scratch `ao45`, `acme-orders/server/`). Files
    written afresh by the section writers from these shapes (**the prototype is not
    copied into the repo**):
    - `server/src/store/atomic-write.mts` (`writeFileAtomic(path, data, { mode,
      beforeRename })`): temp name `.<base>.<pid>-<n>.tmp` **in the same folder**, `open`
      with `"wx"`, `await using`, `writeFile`, `sync()`, the `beforeRename` seam, `rename`,
      the temporary removed on any failure, then a directory `sync()`. **5 tests**: new and
      replaced content with no temporary left; the `mode` option (`mode & ~umask`); a
      `beforeRename` that throws leaves the old file and no temporary; a missing folder
      rejects `ENOENT` and creates nothing; **a child killed by `SIGKILL` in the hook**
      (fixture `server/test/fixtures/crash-after-temp.mts`, run with `spawn(process.execPath,
      [fixture, path])`: **Node runs `.mts` directly, no `--import`**) leaves the old file
      and one orphaned `.tmp` (`code null`, `signal SIGKILL`).
    - `server/src/store/ndjson.mts` (`splitLines(maxLineChars)`, `LineTooLongError`,
      `MAX_LINE_CHARS` 1,048,576): the 4.4.6 splitter after F-1 (split first, test the tail
      and each line), a `StringDecoder`, one `\r` dropped before `\n`. **4 tests**: a file
      written with a euro sign starting at **byte 65,535** read through `createReadStream`
      (mark 65536 asserted) equals `text.split("\n")`; **every two-piece cut** of a short
      input; CRLF dropped and a bare `\r` kept; a line over the cap fails
      `LineTooLongError` and 5,000 short lines in one chunk do not. Mutant
      `chunk.toString()` per chunk fails **2** of the 4.
    - `server/src/store/file-store.mts` (`openOrderStore(dir, { beforeRename })`,
      `StoreCorruptionError`, `logSize`): an append-only `orders.ndjson` of `SupplierOrder`
      rows keyed by `ref` (last line wins); one long-lived append `FileHandle`;
      **every `put` and `compact` goes through one promise chain** (fact 4); `compact()`
      rewrites with `writeFileAtomic`, then **closes and reopens the handle** (the old one
      still points at the replaced inode: fact 8's cause); open removes stray
      `.orders.ndjson.*.tmp`, reads through `pipeline(createReadStream, splitLines(),
      async (lines) => ...)`, treats a bad **last** line without a final newline as a
      **torn tail** (dropped, log repaired by `writeFileAtomic`, `repairedTail` `true`),
      any other bad line as `StoreCorruptionError` naming its line number; `AsyncDisposable`.
      **6 tests**: reopen sees the orders; 200 concurrent `put`s give 200 whole distinct
      lines; `compact` leaves one line per `ref` and **a later `put` reaches the new file**
      (mutant "no reopen" fails exactly this test); a failing `beforeRename` keeps the old
      log, leaves no temporary and the store usable; a torn tail is dropped and the next
      `put` does not join the fragment; a bad middle line names `line 2`.
    - `server/src/store/import-run.mts` (`runImport({ args, env, stdin, stdout, stderr })`
      returning `0 | 1 | 2`) and `server/bin/import-orders.mts` (thin: `process.exitCode =
      await runImport(...)`, **no `process.exit()`**: fact 9): `parseArgs` (`--file`,
      `--store`, `--help`), store folder `--store`, else `ACME_STORE_DIR`, else `./acme-data`;
      stdin when no `--file`; each line `JSON.parse` then `parseSupplierOrder` from
      `"acme-orders"` (trust boundary, 1.12.7); the first bad line stops with **exit 1** and
      `line N: ...` on stderr, earlier lines **stay stored** (stated: the core's
      `ImportError.saved` shape, Section 1.7.8); usage errors **exit 2** with the `parseArgs` message
      and a usage text on **stderr**, nothing on stdout; summary on stdout. **6 tests**: `--file`
      imports 3 and exits 0 with an empty stderr; stdin with a blank line; line 3 invalid
      gives exit 1, `line 3: supplier row is invalid`, `after 2 orders`, store size 2;
      missing `--file` exit 1 `no such file` and `--nope` exit 2; **two real child
      processes** (`spawn`, `stdio` pipes, wait for `'close'`): stdin import exit 0 with
      empty stderr and a bad option exit 2 with empty stdout; bad line exit 1.
      **The prototype's first draft failed one test**: `createReadStream(values.file)` was
      created **before** `await openOrderStore(...)`; with a missing file the stream's
      `'error'` fired with nobody listening: an **uncaught `ENOENT`** failed the test run
      (saved run, kept for the clinic); the fix creates the stream **inside** the
      `pipeline` call.
    - Typecheck: `tsc -p server` clean after replacing `AppError<"STORE_CORRUPT">` (its
      `code` union is closed: `StoreCorruptionError extends Error`); `await using` and
      `Symbol.asyncDispose` type-check under the repo's `tsconfig.json`.
    - **Mutants** (scratch): no handle reopen after `compact` fails 1 test; `toString()`
      splitter fails 2; no cleanup of the temporary fails 1; **removing `sync()` fails
      none** (durability is not testable: the book says so).
13. **Counts** (scratch `ao45`, three runs of `npm test`): baseline **346** (also run in
    the scratch copy: 346, 16.6 s) + atomic-write 5 + ndjson 4 + file-store 6 + import-run 6
    = **367**, 367 pass, 0 fail, **14.8 to 15.1 s**; `npm run typecheck` exit 0; `node
    --test server/test/` **61** (40 before). After Lab A: **355** (346 + 9; `node --test`
    49); after Lab B: **367** (61).

Not verified (the book says "not run" where a section needs the claim): Windows and macOS
(`fs.watch`, `X_OK`, directory `fsync`, stdout synchrony, `rename` over an open file),
network and overlay file systems, durability after power loss, the `rename(2)` atomicity
guarantee (POSIX, page not fetched), whether `fs.watch` events coalesce on other
kernels, recursive watching, `fs.access`'s own caution text (the `fsPromises.access` one was
read), `fs.mkdtempDisposableSync`, the exact `readFile` size limit, appends over 4 KiB being
whole, `fs.cp`, `fs.opendir`, `fs.watchFile`, file locks, `--permission`, `readline/promises`,
raw mode, colour output, Node.js 26.15.1, the docs' `FileHandle` garbage-collection text against
the run (fact 2: to re-fetch), `child_process` docs (not fetched: the tests use `spawn`
with `stdio` pipes only; the writer fetches the page if a section explains an option),
`stream/consumers` (not fetched; not used), the 4.2.3 pool-saturation run (cross-referenced,
not repeated).

## Sections (16)

| # | Section | File | Anatomy item | Words |
| --- | --- | --- | --- | --- |
| 1 | Why this matters, objectives, prerequisites | 4.5.01-why-this-matters.md | 1, 2 | 200 |
| 2 | Three forms of one API: callbacks, promises and sync, and what they cost | 4.5.02-fs-forms-pool.md | 3 | 440 |
| 3 | Descriptors, `FileHandle`, leaks and `await using` | 4.5.03-handles-leaks.md | 3 | 400 |
| 4 | Files as streams: `createReadStream`, `readline` and the 64 KiB chunk | 4.5.04-files-as-streams.md | 3 | 440 |
| 5 | Writing without damage: concurrent writes, atomic replacement and `fsync` | 4.5.05-atomic-writes.md | 3 | 560 |
| 6 | Errors, codes, modes and permissions | 4.5.06-errors-modes.md | 3 | 380 |
| 7 | Paths and file URLs, and one traversal guard | 4.5.07-paths-urls-guard.md | 3 | 380 |
| 8 | Watching and listing: `fs.watch`, `fs.glob` and `readdir` | 4.5.08-watch-glob.md | 3 | 320 |
| 9 | Standard input, output and error: files, pipes and the terminal | 4.5.09-standard-streams.md | 3 | 460 |
| 10 | Arguments, environment and exit codes (and `node:os`) | 4.5.10-argv-env-exit.md | 3 | 460 |
| 11 | Guided lab A: an atomic writer and an NDJSON reader | 4.5.11-lab-atomic-ndjson.md | 4 | 520 |
| 12 | Guided lab B: the file store and the import command | 4.5.12-lab-store-import.md | 4 | 560 |
| 13 | Common mistakes and debugging clinic | 4.5.13-common-mistakes.md | 5 | 240 |
| 14 | Exercises (6) | 4.5.14-exercises.md | 6 | 140 |
| 15 | Interview (10) and quiz (9) | 4.5.15-interview-quiz.md | 7, 8 | 300 |
| 16 | Summary, cheat sheet, answer key | 4.5.16-summary-answer-key.md | 9, 10 | 380 |

Total **6,180** prose words (headings count), under the Part plan's 6,400 (the last chapter
landed at 6,528 after review fixes: the plan leaves about 820 words of headroom to the 7,000
cap on purpose). Section ceilings are +8% of the target (sum 6,675); writers land on
target. Shape as 4.1 to 4.4: nine core sections (2 to 10), two labs, clinic, exercises, one
questions file, one answers file. **Deviation 1**: nine core sections cover the outline's
list; "signals only as needed" is one run in 4.5.10 and `fs.watch`/`fs.glob` share 4.5.8.
**If the chapter lands over 6,900 after the writers return**, trim in this order: 4.5.8's
`fs.glob` and `readdir` paragraph, 4.5.10's `node:os` paragraph, 4.5.2's `promisify.custom`
sentence, 4.5.4's `fh.readLines()` variant. No core section may be merged away: each
teaches one idea.

### Section detail

Each core section follows the nine teaching steps of course/style-guide.md section 2; a
step that does not apply gets one sentence. Examples live in `examples/4.5/` (small,
runnable with `node file.mts` from the repository root, type-checked by `npm run
typecheck:examples`, **no import of `acme-orders`**), each with a saved `*-output.txt`
(and `-output-run1.txt` where a number varies), a pasted `text` block equal to the saved
file line for line, a check script mapping every block to a file, and one `probe-*.sh` per
section that runs its examples twice (4.1 to 4.4 practice). Memory and loop-gap examples
run as `env -u NODE_OPTIONS node ...` and print `NODE_OPTIONS ""` first. Every example
works in a `mkdtemp` folder under `os.tmpdir()` that it removes in `finally`; big files
are made by the probe script and removed; none opens a port. The permission example is
run twice by the probe script (as root and through `setpriv` as uid 65534, from a copy in
`/tmp` that user can read) and **both outputs are saved**; the probe says why. TTY examples
run through `script -qec` and say so on the command line.

1. Why this matters, objectives, prerequisites (200). Scenario: the supplier sends orders
   as a file; Acme Orders must load them, keep them across restarts, and never leave the
   store half written; ops will run the import from a shell script that cares about the
   **exit code**. 4.1 and 4.2 used `readFile` as "a call that uses the pool"; 4.4 left a
   `createReadStream` and an export that nobody could run from a terminal. State no
   number as a conclusion. Six questions, each run later: which of the three forms should
   you call and what does each cost (4.5.2); what happens to a file you opened and
   forgot (4.5.3); how do you read a file bigger than you want in memory (4.5.4); how do
   you replace a file so a crash never leaves half of it (4.5.5); how do you name, check
   and guard a path (4.5.6, 4.5.7, 4.5.8); how does a command read stdin, write results
   and report failure (4.5.9, 4.5.10). Six objectives (choose a form and say what it does
   to the loop; close what you open and say what leaks if you do not; read a file with a
   stream that survives any chunk size; replace a file atomically and say what `fsync`
   does and does not promise; resolve a path under a base with a guard that is correct for
   `..a` and says where it stops; write a command with real exit codes and the right
   stream for each message). Chapter heading and `::: version` box: Node.js 26.14.0 (v26.15.1
   current, pin kept: versions.md), TypeScript 6.0.3, `@types/node` 26.6.6, tsx 4.23.15
   (`npm test` only), Linux x86_64, 4 CPUs, **root**; **"an unclosed `FileHandle` that is
   garbage collected is an uncaught error in this version (observed; the docs summary
   says a warning), `fs.glob` and `readline/promises` are stable since v24.0.0 and v22.17.0
   (docs), `util.parseArgs` has been stable since v20.0.0"**; the `NODE_OPTIONS` sentence
   from 4.2.1 in one clause plus **"this machine runs as root, which ignores file
   permissions; the permission runs use uid 65534"**. No terms; no run output.

2. Three forms of one API: callbacks, promises and sync, and what they cost (440).
   Motivation: the same `readFile` exists three times; picking the wrong one blocks the
   loop or buries errors. Intuition: sending a letter (callback: a reply card), asking
   the clerk and waiting at the desk with other customers served (promise: `await`), and
   standing at the counter yourself while the shop is closed to everyone else (sync).
   Defines **`node:fs`** (callback, promise and sync forms: `fs.readFile`,
   `fs/promises` `readFile`, `fs.readFileSync`; **all but the synchronous ones and the
   watcher run on the libuv pool**: 4.2.3 owns the pool and its saturation, cross-referenced;
   not re-run), the **error-first callback** (Node's convention: the last argument is
   `(err, result)`; `err` is `null` on success; owns the Node sense, 1.2.2 owns
   "callback"), **`util.promisify`** (turns an error-first function into a promise
   function; `fs/promises` is not `promisify(fs.readFile)`: fact 1). Runs: `examples/4.5/
   forms.mts` (fact 1, `env -u NODE_OPTIONS`, 256 MiB made by the probe): the same file read
   four ways with the longest loop gap and the sampled `arrayBuffers` peak: sync gap
   169/152 ms against 3 ms for promise and callback; the stream 17 to 34 MiB against 258
   for every `readFile` (**samples**); `examples/4.5/conventions.mts` (fact 1): the
   callback receiving `(err, undefined)`, the sync form throwing the same `ENOENT`, the
   `promisify` checks. What-ifs: the docs say callbacks are "preferable ... when
   maximal performance ... is required": **quoted, not measured**; a sync call at start-up
   (reading a config file once before listening) is fine, in a request handler it is the
   4.1 blocked loop (cross-reference 4.1.8's delay probe). Common mistake: `readFileSync`
   in a request path; mixing `await` with a callback form (the promise never settles).
   Trade-off: promises by default; callbacks only where an API gives nothing else; sync only
   before the loop matters (start-up, CLIs, tests of tiny files). Performance: **a
   promise call still costs a pool job; 4.2.3's saturation applies** (a slow disk and a
   hash can share four threads). Security: a file's size decides your memory (4.5.4).
   Testing: create files in `os.tmpdir()`, remove in `finally`. Terms: `node:fs` (forms),
   `error-first callback`, `util.promisify`. Cross-references: 1.2.2, 1.6.4, 4.1.4, 4.1.5,
   4.2.3, 4.1.8.

3. Descriptors, `FileHandle`, leaks and `await using` (400). Motivation: a file you open
   is a number the operating system counted against you; forget it and the process
   eventually cannot open anything, or in this Node.js version crashes. Intuition: library
   cards, a fixed number per member; the card is yours until you hand it back. Defines
   **file descriptor** (a small integer the operating system gives a process for an open
   file, pipe or socket; a process has a limit: `EMFILE` when it is reached) and
   **`FileHandle`** (what `fs/promises` `open` resolves to; `read`, `write`, `sync`,
   `close`; `[Symbol.asyncDispose]` closes it: 1.7.7 owns `await using`, cross-referenced).
   Runs: `examples/4.5/handles.mts` (fact 2): descriptor count from `/proc/self/fd` before,
   during and after `await using`; the read on a closed handle `EBADF`; `EMFILE` under
   `ulimit -n 256` after 236 opens, sync and promise forms; **the dropped handle
   collected: the uncaught `ERR_INVALID_STATE`, exit 1** (the file is run with
   `--expose-gc`; **`::: version`**: docs summary says a warning; re-fetch and quote
   both); `leak2.mts`: `break` out of `for await` over a stream (destroyed), over
   `readline` (**input left open**) and over `fh.readLines()` (**left open**). What-ifs:
   `FileHandle` `'close'` event named; `fs.openSync` returns the number itself (named).
   Common mistake: `open` without `try`/`finally` or `await using`; `break` out of a
   `readline` loop. Trade-off: `readFile`/`writeFile` open and close for you; hold a handle
   only for repeated appends or positioned reads. Performance: one open per call is a pool
   job; a long-lived handle saves it (not measured). Security: descriptor exhaustion is a
   denial of service (4.7: one per connection). Testing: count `/proc/self/fd` before and
   after (Linux only: `process.getActiveResourcesInfo()` named for 4.10). Terms: `file
   descriptor`, `FileHandle` (one row each or one combined). Cross-references: 1.7.7,
   4.4.7, 4.10 (forward), 4.1.4.

4. Files as streams: `createReadStream`, `readline` and the 64 KiB chunk (440).
   Motivation: 4.4.9 showed `createReadStream` is a `Readable`; this is how a 2 GiB file
   or a log is processed in constant memory. Intuition: reading a long scroll through a
   window of fixed width. Defines (no new row for streams) **`fs.createReadStream` /
   `createWriteStream`** (options `start`, `end`, `highWaterMark` default 64 KiB,
   `flags`, `flush`; `autoClose`; the stream opens the file at once), and **`readline`**
   (`createInterface({ input, crlfDelay: Infinity })` is an async iterable of lines that
   treats `\n`, `\r` and `\r\n` as line ends; **`rl.close()` does not close the input**).
   Runs: `examples/4.5/readfile.mts` (fact 3): the file's two chunks (65,536 and 56,026), the
   `lines()` stage, `readline`, `fh.readLines()` all giving 4,000 lines; the CRLF difference
   (`\r` kept by `lines()`); a `pipeline` copy with `flush: true`; the 3 GiB sparse file
   `ERR_FS_FILE_TOO_LARGE`; an aborted `signal`. **The 4.4 review consequence is stated
   here**: the splitter must accept a whole 64 KiB chunk of short lines (its cap limits a
   line, not a chunk; Section 4.4.6, cross-reference; the lab ships `splitLines`). What-if:
   a file with no newline for 200 MB (the cap, 4.5.11). Common mistake: `readFile` then
   `split("\n")` on an upload; `readline` without `crlfDelay`; breaking out of a
   `readline` loop (4.5.3); a `createReadStream` created before you are ready to attach
   an error handler (the fact 2 `uncaughtException`; the lab bug, 4.5.12). Trade-off:
   `readFile` for small bounded files (config, fixtures); streams for unbounded; `readline`
   when you accept its cost (docs read: "Performance is not on par with the traditional
   `'line'` event API": quote; **not measured**). Performance: 258 MiB against tens of MiB
   (fact 1); a read of 64 KiB chunks is a pool job each (named). Security: cap the
   line and the file, validate before use (1.12.7). Testing: **write a file whose multibyte
   character starts at byte 65,535** (the lab test). Terms: `readline` (own row; stream
   rows are 4.4's). Cross-references: 4.4.3, 4.4.6, 4.4.7, 4.4.9, 4.3.4.

5. Writing without damage: concurrent writes, atomic replacement and `fsync` (560).
   Motivation: a crash or a second request while you write can leave a file torn or a
   counter wrong; the fix is a pattern, not a flag. Intuition: **never write on the only
   copy**: write a new page and swap it in. Defines **append** (`appendFile`, flag `"a"`,
   `O_APPEND`: each write lands at the end; lines stay whole at 200 characters; order is
   not submission order: fact 4), **atomic write (temp file plus `rename`)** (write a
   temporary file **in the same folder**, flush it, `rename` it over the target: a reader
   sees the old file or the new one, never half), and **`fsync`** (asks the operating
   system to push a file's data to the storage device; `filehandle.sync()`; `writeFile`'s
   `flush` option; **durability against power loss is not testable here**). Runs:
   `examples/4.5/races.mts lost-update`, `append`, `access-race` (fact 4: counter 1 against
   100 chained; 1,000 appends whole but unordered; `"wx"` giving `EEXIST`);
   `examples/4.5/atomic.mts` (fact 5): the three crash shapes (direct write truncated to 100
   bytes; atomic with the crash before the rename leaves the old 14 bytes **and an orphaned
   temporary**; completed atomic), `reader.mts` (549 and 597 bad reads against 0 and 0:
   **samples; the shape is many against none**), `EXDEV` across filesystems (**why the
   temporary lives in the same folder**), directory `sync()` and the two-round `fsync` cost
   (35 against 70 ms for 200 files: **one machine, no durability claim**). What-ifs:
   `writeFile` with `flush: true` (named); an orphaned temporary is the price; sweep on
   start (the lab). Common mistake: `writeFile` over the only copy; **an `await`-less
   read-modify-write** (`Promise.all` of 100 increments gave 1); a temporary in another
   folder; believing `rename` means "durable" (it means atomic visibility; the directory
   `sync()` is the second half). Trade-off: atomic replacement for whole-file snapshots
   (settings, an index); append-only for logs; a database (Part 06) when you need both
   with transactions. Performance: roughly double for the `sync` (fact 5, sample).
   Security: `"wx"` and a **predictable temporary name in a shared folder** (symlink
   plant: named; the lab keeps the temporary next to the target in a folder it owns).
   Testing: a `beforeRename` seam plus a child killed by `SIGKILL` (4.5.11); **the
   mutant without `sync()` passes: say so**. Terms: `atomic write (temp file plus
   rename)`, `fsync`, `append`. Cross-references: 1.7.3, 4.4.7, 4.5.3 (`await using`), 4.9
   (forward: `spawn`).

6. Errors, codes, modes and permissions (380). Motivation: every file call fails
   sometimes and the failure is data: which kind decides the next step. Intuition: a
   postal return stamp: "no such address", "already exists", "refused". Defines **error
   code (`ENOENT`, `EEXIST`, `EACCES`, `EISDIR`, `ENOTEMPTY`, `EMFILE`)** (string `code`
   on a Node.js system error with `errno`, `syscall`, `path`; branch on `code`, not on the
   message) and **file mode and `umask`** (permission bits such as `0o644`; `umask` is
   the mask the process removes from the mode you ask for). Runs: `examples/4.5/errors.mts`
   (fact 6): the table of calls and codes (`ENOENT`, `EEXIST` from `"wx"` and `mkdir`,
   `EISDIR` from `readFile` of a folder, `ENOTEMPTY`, `ERR_INVALID_ARG_VALUE` for a null
   byte, `mkdir recursive` and `rm force` succeeding); modes 644 and 600 with the umask 022;
   **the same file run as root and as uid 65534** (`probe-permissions.sh`, `setpriv`): root
   reads a mode-000 file, nobody gets `EACCES` (`open` -13, `access` -13). What-ifs: the
   check-then-act race (fact 4: `access` says missing, `"wx"` says `EEXIST`: use the
   operation and handle the error; docs read); `util.getSystemErrorName` named.
   Common mistake: testing permissions as root and shipping a bug; parsing messages;
   `existsSync` then `open`. Trade-off: handle the code you can act on (`ENOENT` ->
   create; `EEXIST` -> use it or fail), let the rest propagate. Performance: none.
   Security: do not echo `err.path` back to a client (4.8, 8.2). Testing: **a suite that runs
   as root cannot test `EACCES`; the lab does not**; the mode test uses `mode &
   ~process.umask()`. Terms: `error code (ENOENT, EEXIST, EACCES)`, `file mode / umask`.
   Cross-references: 1.7.2, 4.8 (forward), Part 08 (forward).

7. Paths and file URLs, and one traversal guard (380). Motivation: a path string is built
   from parts and sometimes from a user's text. Intuition: a path is directions, not the
   place; `..` is "back one street". Defines **`node:path`** (`join`, `resolve`,
   `normalize`, `relative`, `parse`, `basename`, `extname`, `sep`: **string functions that
   never touch the disk**; `path.posix` and `win32` named), **`fileURLToPath` /
   `pathToFileURL`** (`import.meta.url` is a `file:` URL string: 1.8.6 and 4.1; the
   conversion decodes `%20`; `import.meta.filename` and `dirname` are the shortcut) and the
   **path traversal check** (one guard: resolve the user part against a base, then
   `relative` must not be `""`, `..` or start with `..` + separator, nor absolute;
   **lexical only**). Runs: `examples/4.5/paths.mts` (fact 7): the `join` against `resolve`
   with `/etc/passwd`; `relative`; `extname`; URL conversions; `%2e%2e` decoded by
   `fileURLToPath`; the guard against eight inputs including **`..a`** (the `startsWith("..")`
   bug), the **sibling prefix** `/data2` (the `startsWith(base)` bug) and **a symlink that
   passes the guard and reads the secret**, caught by `realpath`. Common mistake:
   `join(base, user)` and trusting it; `startsWith(base)`; `new URL(path)` instead of
   `pathToFileURL`; `__dirname` in ESM (use `import.meta.dirname`). Trade-off: lexical
   guard for names under a folder you own with no symlinks; `realpath` (a pool call) when
   they can exist; a database id instead of a name when you can. Performance: string work
   only. Security: **this is one guard, not security**: encoding, symlinks, Windows
   device names and the rest are Part 08 (forward; check the chapter title). Testing: a
   table of inputs, including `..a`. Terms: `node:path`, `fileURLToPath / pathToFileURL`,
   `path traversal check`. Cross-references: 1.8.1, 1.8.6, 4.1, 4.8 (forward), Part 08.

8. Watching and listing: `fs.watch`, `fs.glob` and `readdir` (320). Motivation: sometimes
   the file system is the event source (a drop folder) and sometimes you need the names.
   Intuition: a doorbell on a door, not on a room. Defines **`fs.watch`** (`fs/promises`
   `watch` is an async iterator of `{ eventType, filename }`, stopped by an `AbortSignal`;
   the callback form returns an `EventEmitter`, Chapter 4.6; **caveats**: it watches an
   **inode** on Linux and macOS, `filename` may be missing on some platforms, events are
   `rename` and `change`, one write can give more than one event) and **`fs.glob`** (an async
   iterator of paths matching a pattern; stable since v24.0.0 and v22.17.0, docs read).
   Runs: `examples/4.5/watch.mts` (fact 8): the phases of one file watched (append gives
   `change`; **replace by `rename` gives `change rename rename` and then silence**: the
   atomic write of 4.5.5 **breaks a watcher on the file**; watching the folder survives);
   the folder sequence for an atomic replace; `AbortError` on abort; `glob` and `readdir`
   (`recursive`, `withFileTypes`) in `examples/4.5/listing.mts` (fact 11). What-ifs:
   `fs.watchFile` (polling; named, docs read), recursive watching (docs not read: **named**);
   debouncing (named: the number of events is not the number of changes). Common mistake:
   watching the file you also replace atomically; treating one event as one change; no
   `signal` so the watcher keeps the process alive. Trade-off: watch the **folder** and
   filter by name; or poll `stat` when you need to be sure (named, not run). Performance:
   the OS does the waiting. Security: watching a folder others write to. Testing: wait for
   an event with a timeout from an `AbortSignal.timeout`, assert the set of names, not the
   count of events. Terms: `fs.watch`, `fs.glob`. Cross-references: 4.1 (an active handle),
   4.4.8, Chapter 4.6.

9. Standard input, output and error: files, pipes and the terminal (460). Motivation: a
   command reads input and writes results; where they go is the shell's choice, and the
   same code behaves differently for each. Intuition: three pipes the shell connects
   before your program starts; what is at the other end decides how it behaves. Defines
   **standard streams** (`process.stdin` fd 0, `stdout` fd 1, `stderr` fd 2: results to
   stdout, diagnostics to stderr, so `> file` and `| next` carry only data; `console.log`
   and `console.error` write to them) and **TTY** (a terminal: `isTTY` is `true` there and
   `undefined`, not `false`, otherwise; `columns`; colour and prompts only when `isTTY`).
   Runs: `examples/4.5/stdio.mts` (fact 9): the three classes and `isTTY` for a **pipe**,
   **files** and a **terminal** (`script -qec`); `examples/4.5/bigout.mts`: eight 1 MiB
   writes: `write()` `false` 8 times on a pipe, 0 on a file; **`process.exit()` after them
   delivered 65,536 of 8,388,608 bytes to the pipe, a natural exit all of them, a file
   all of them** (docs read: why; set `exitCode`); `epipe3.mts`: `| head -1` with
   `console.log` (exit 0), with `process.stdout.write` and no handler (**exit 1**) and with
   an `EPIPE` handler; `stdin.mts`: `for await (process.stdin)` from a pipe and a file (4
   chunks, 200,000 bytes), `readFileSync(0)`, `/dev/null`, and **a terminal with nothing
   typed waits** (exit 124 from `timeout`). Docs read: the "note on process I/O" table
   (quoted with the platform words; **Windows not run**). What-ifs: `process.stdout.write`
   returns `false` and 4.4's contract applies (`once(process.stdout, "drain")`: "an awaited
   event, Chapter 4.6"); `readline` over stdin for prompts (`rl.question` named); colour
   (`util.styleText`, `NO_COLOR`: named). Common mistake: `process.exit()` after a big write
   to a pipe; reading stdin when nothing is piped; logging results to stderr or
   diagnostics to stdout; assuming `isTTY` is a boolean. Trade-off: a stream for
   large data, `console.log` for lines. Performance: pipes are asynchronous on POSIX, so
   the write can be buffered in your heap (8 MiB here): 4.4.4 again. Security: never put a
   secret on stdout or in `argv`. Testing: run the real file with `spawn` and `stdio`
   pipes and assert stdout and stderr **separately** (4.5.12). Terms: `standard streams
   (stdin, stdout, stderr)`, `TTY` (4.1.4 owns `TTYWrap`; this is the user-level row).
   Cross-references: 4.1.4, 4.4.4, 4.4.7, Chapter 4.6, Chapter 4.9 (forward), Chapter
   4.8 (forward).

10. Arguments, environment and exit codes (and `node:os`) (460). Motivation: the shell
    starts your program with words, variables and a promise to read one number back.
    Intuition: a form handed over at the door (arguments), the room's settings
    (environment), and a stamp on the way out (exit code). Defines **`process.argv`** (the
    array `[execPath, script, ...args]`; `execArgv` holds node's own flags), **`util.parseArgs`**
    (declares options with `type`, `short`, `multiple`; strict by default: an unknown
    option or a missing value **throws** `ERR_PARSE_ARGS_UNKNOWN_OPTION` or
    `ERR_PARSE_ARGS_INVALID_OPTION_VALUE`; `--` ends options; **stable since v20.0.0**),
    **`process.env`** (strings only: assigning `undefined` stores the string `"undefined"`;
    3.11.4 owns the idea of an environment variable; configuration design is Chapter 4.8)
    and **exit code (`process.exitCode`, `process.exit()`)** (0 success, non-zero failure;
    `exitCode` lets the loop finish; `exit()` does not; uncaught errors and unhandled
    rejections give 1; the shell sees the code modulo 256; **conventions in this book: 0 done,
    1 the data or the disk failed, 2 the command line was wrong**; signals and 143/137 are
    Chapter 4.11). Runs: `examples/4.5/argv.mts` (fact 10): `argv`, `execArgv`, the `parseArgs`
    result and the three errors, `--`; `examples/4.5/env.mts` (fact 10): the coercions
    (`2`, `"undefined"`, `"null"`), `delete`, the empty string; `examples/4.5/exits.mts`
    (fact 10, eleven modes through a probe loop that prints the shell's `$?`): natural,
    `exitCode`, `exit`, `exit` with a pending timer, `throw`, rejection, string code,
    bad code, 256, `beforeExit`; `os.mts` (fact 11, one paragraph: `availableParallelism`,
    `EOL`, `tmpdir` and `TMPDIR`, with the 4.2 and 4.3 forward promises kept); the **one**
    SIGTERM cleanup line (fact 11, `process.once("SIGTERM")` removing a temporary folder,
    **no exit code named**). Common mistake: `process.exit(1)` in the middle of work or
    after a large write (4.5.9); `if (process.env.DEBUG)` with `"0"`; reading `argv[2]`
    by hand; exit code 256. Trade-off: `parseArgs` for a few options; a library for
    sub-commands (named). Performance: none. Security: `argv` is visible in `ps`; secrets go
    elsewhere (3.11.5). Testing: **inject** `args`, `env` and the streams into a function
    that returns the code (4.5.12); spawn only to prove the real wiring. Terms:
    `process.argv`, `util.parseArgs`, (**no `process.env` row: 3.11.4 owns "environment
    variable"; the `process.argv` row names `process.env` in one clause; decide and log**), `exit code (process.exitCode, process.exit())`,
    `node:os`. Cross-references: 1.7.3 (`exitCode` named), 3.11.4, 3.11.5, 4.1.4
    (`beforeExit` first run there), Chapter 4.8, Chapter 4.11.

11. Guided lab A: an atomic writer and an NDJSON reader (520). Files (fact 12): create
    `server/src/store/atomic-write.mts`, `server/src/store/ndjson.mts`,
    `server/test/atomic-write.test.mts` (5), `server/test/ndjson.test.mts` (4),
    `server/test/fixtures/crash-after-temp.mts`. Step 1 `writeFileAtomic`: the temporary
    name in the same folder, `"wx"`, `await using`, `sync()`, the `beforeRename` seam
    (why a seam: the code under test cannot crash itself politely), rename, cleanup, the
    directory `sync()` (Linux; "not run elsewhere"). Step 2 `splitLines`: the 4.4.6 stage
    **with the review fix** (split first; the cap applies to the unfinished tail and to
    each line; one `\r` dropped; a `StringDecoder`), the printed code. Step 3 the nine
    tests (fact 12) and **how they avoid flakiness**: no clock; the child test waits for
    `'exit'` and asserts `code` `null` and `signal` `"SIGKILL"`, with `{ timeout: 30_000 }`;
    every folder removed in `finally`; the mode test compares with `mode & ~umask` (the
    suite may run under any umask, and as root: **no `EACCES` test**); the 64 KiB test
    asserts the stream's mark is 65,536 and writes a euro sign at byte 65,535. State the
    mutants run (`toString()` per chunk fails 2; no cleanup fails 1) and that **removing
    `sync()` fails nothing: durability is not testable here**. Checkpoint: `npm test`
    **355**, `npm run typecheck` exit 0, `node --test server/test/` **49**. Pitfalls: a
    temporary left by a crash (swept by Lab B); `rename` over a directory fails; the
    cap is characters, not bytes (4.4.6). Saved: `probe-lab-a.sh` (the two test files
    twice, `npm test` once, counts printed).

12. Guided lab B: the file store and the import command (560). Files (fact 12): create
    `server/src/store/file-store.mts`, `server/src/store/import-run.mts`,
    `server/bin/import-orders.mts`, `server/test/file-store.test.mts` (6),
    `server/test/import-run.test.mts` (6). **No earlier file is edited** (4.4 `lines()` stays
    in `examples/4.4`; the lab ships `splitLines`). Step 1 `openOrderStore`: the log, the
    map, the serial promise chain (**why**: 100 concurrent read-modify-writes gave 1;
    append-only helps lines stay whole but `compact` must not interleave), open-time
    recovery (torn tail against a corrupt middle line: **a bad last line without a final
    newline is a write that never finished; anywhere else it is damage**), `compact()` with
    **the reopen** (explain with the inode: the same cause as the watcher that went silent
    in 4.5.8). Step 2 the six store tests (fact 12) and their failure shapes (**mutant "no
    reopen" fails the compaction test**). Checkpoint: `npm test` **361**. Step 3 `runImport`:
    injected `args`, `env`, `stdin`, `stdout`, `stderr` (**why**: a test cannot set the
    process's `argv` or read its exit code); `parseArgs`; the pipeline `source() ->
    splitLines() -> async consumer`; the **bug found while writing it** (the stream created
    before the store opened: an uncaught `ENOENT` failed the run; **print the saved failing
    run and the fix**); exit 0, 1, 2; results on stdout, errors and usage on stderr; the
    partial import stays. Step 4 `bin/import-orders.mts`: `process.exitCode = await
    runImport(...)`, **no `process.exit()`** (4.5.9's truncated pipe). Step 5 the six
    tests, the last two through `spawn` with `stdio` pipes (4.9 owns `spawn`; "this lab
    uses it only to read an exit code and two streams"), then a **shell session** (saved by
    `probe-lab-b.sh`: a valid file, a file with a bad line, `--nope`, stdin by `cat file
    |`, `echo $?` after each, a second run showing `compact`?: **writer decides**, only
    what a saved run shows). Checkpoint: `npm test` **367**, typecheck exit 0, `node --test
    server/test/` **61**, three runs identical (prototype: 367 of 367 three times, 14.8 to
    15.1 s). How the tests avoid flakiness: no durations; child tests wait for `'close'`
    with a 30 s timeout; folders removed in `finally`; concurrency test asserts counts and
    distinct refs, not order (fact 4). Honest notes: the store keeps every order in memory
    (a map): the file is the **durable** copy, not an index; the store has **one writer
    process** (no file lock: Node.js offers none in the docs read; **a second process
    appending is not handled: say so**); a database is Part 06. Pitfalls: `put` after
    `close` throws; a torn tail followed by another process's append; the 1 MiB line cap.
    Saved: `probe-lab-b.sh`.

13. Common mistakes and debugging clinic (240). Four cases, each: broken code, symptom,
    diagnosis with a real run, fix: (a) **the stream created too early** (the lab bug:
    `uncaughtException ENOENT`; fix: create it where `pipeline` consumes it; fact 2 and
    12); (b) **`process.exit()` after a big write to a pipe** (65,536 of 8,388,608 bytes
    arrive; `exitCode` instead; fact 9); (c) **the watcher that went silent after an atomic
    replace** (fact 8; watch the folder), or **`Promise.all` read-modify-write**
    (counter 1; chain it; fact 4); (d) **a dropped `FileHandle`** (`ERR_INVALID_STATE`,
    exit 1, found with the descriptor count; fact 2). Optional fifth if words allow: a
    guard written with `startsWith` (`..a` refused, `/data2` accepted; fact 7). Every case
    run into `examples/4.5/clinic/` with saved output. No new terms.

14. Exercises (140). Six, three tiers, each with a check: guided (1: read a file with
    `readline` and break early without leaking the descriptor; assert the count from
    `/proc/self/fd`; 2: `copyAtomic(from, to)` using `writeFileAtomic` and a stream, tested
    with the `beforeRename` seam), independent (3: `appendRecord` that never interleaves:
    1,000 concurrent calls give 1,000 whole lines in call order; 4: a `resolveUnder(base,
    user)` with `..a`, `/data2`, an encoded dot and a symlink case, table-tested), challenge
    (5: make `openOrderStore` safe against a second **process** with an exclusive lock
    file created with `"wx"`, and test that the second `open` fails `EEXIST` with a clear
    message and that a stale lock from a dead pid is reported, not stolen; 6: `import-orders
    --watch <folder>` that imports each new `.ndjson` file that appears, using `fs.watch` on
    the **folder**, with an `AbortSignal`, asserting the set of imported refs not the event
    count). Solutions in the Answer Key (4.5.16). Files in `examples/4.5/exercises/` and
    `examples/4.5/solutions/` with saved outputs. No exercise opens a port; exercise 4's
    symlink case skips on a platform without symlinks (named).

15. Interview (10) and quiz (9) (300). Questions only (as 4.4.14): interview, one
    follow-up each: (1) callback, promise and sync forms: when each, and which use the
    pool; (2) what leaks if you do not close a `FileHandle` and what this Node.js does; (3)
    stream or `readFile` for a 2 GiB file and why; (4) how to replace a file so a crash
    never leaves half of it, and what `fsync` adds; (5) why the temporary file goes in the
    same folder; (6) how a lost update happens with `await` and how to stop it; (7) `join`
    against `resolve`, and a correct traversal guard, and where it stops; (8) why a watcher
    can stop receiving events; (9) stdout of a pipe against a file against a terminal: what
    changes and what `process.exit()` does to a pipe; (10) which exit codes a command line
    tool should use and how you test them. Quiz 9 (answers in 4.5.16 only): code reading
    (which call blocks the loop), a descriptor count after `await using`, an `EMFILE`
    count, `join` against `resolve` with an absolute second argument, a guard on `..a`, an
    `isTTY` value on a pipe, an exit code after `exitCode = 3` with a pending timer, a
    watcher-after-replace question, a version question (the `FileHandle` collected).
    `::: interview` marks the points interviewers probe.

16. Summary, cheat sheet, answer key (380). Summary paragraph; a one-page cheat sheet as a
    code block (the forms and their loop cost; open/close and `await using`; the atomic
    write recipe; the guard; stdio, `argv`, `parseArgs` and exit codes; the error codes
    table), further reading with each URL marked fetched or not fetched, then the Answer
    Key: quiz answers with sections, the six exercise solutions (**printed in full, as the
    4.4 review required**; code in files, the key shows commands and saved results),
    interview notes as short paragraphs. Further reading (official docs only):
    `https://nodejs.org/api/fs.html` (**fetched 2026-12-21 in five parts by a small model;
    not every section read**), `https://nodejs.org/api/process.html` (**fetched in two
    parts**), `https://nodejs.org/api/util.html` (**`parseArgs`, `promisify`, `styleText`
    read**), `https://nodejs.org/api/path.html`, `https://nodejs.org/api/readline.html`,
    `https://nodejs.org/api/os.html`, `https://nodejs.org/api/url.html`,
    `https://nodejs.org/api/tty.html` (**all fetched**), `https://nodejs.org/api/
    child_process.html` (**not fetched**), `https://nodejs.org/api/permissions.html` (**not
    fetched**). Glossary rows are written by each section's session, not here.

## Terms

Owns (matches course/plans/part-04.md section 3.1, rows for 4.5): `node:fs` (callback,
promise and sync forms), file descriptor, `FileHandle`, `fs.glob`; error-first callback,
`util.promisify`; atomic write (temp file plus `rename`), `fsync`, `fs.watch` caveats,
`EEXIST`/`ENOENT` error codes; `node:path`, `fileURLToPath`, path traversal check; standard
streams, `process.argv`, `util.parseArgs`, `readline`, exit code; `node:os`.

Term amendments to the Part plan table (taught here and nowhere else in Part 04; recorded
in decisions.md): `append` and `TTY` as rows of their own (4.5.5, 4.5.9: the Part plan lists
`TTY` nowhere; 4.1.4's `TTYWrap; PipeWrap` row names the resource, not the concept), `file
mode / umask` (4.5.6: permissions are in the outline's list but in no Part plan row),
`error code` generalised from `EEXIST`/`ENOENT` to the set the section runs, and
`fileURLToPath / pathToFileURL` as one row. Explained inside rows above, not rows of their
own: `EMFILE`, `EPIPE`, `EXDEV`, `O_APPEND`, `crlfDelay`, `torn tail`, `orphaned temporary`,
`lost update` (**a row if the 4.5.5 writer finds none exists: grep first**), `inode`
(**one clause in the `fs.watch` and the atomic-write rows**), `symlink`, `umask`, `isTTY`,
`beforeRename seam`. Named only, never defined (their owner is later): `EventEmitter` (4.6),
`child_process` and `spawn` (4.9), signals, `SIGTERM`, shutdown, exit codes 143 and 137
(4.11), configuration, logging (4.8), sockets, HTTP (4.7), `getActiveResourcesInfo` (4.1.4
and 4.10), path-traversal attacks and injection (Part 08), databases (Part 06), the
permission model (`--permission`, not fetched).

Existing glossary rows relied on (grep on 2026-12-21; **re-check before writing**):
`callback` (1.2.2), `using` / `await using` / `Symbol.dispose` / `Symbol.asyncDispose`
(1.7.7), `AbortSignal` and `cancellation` (1.7.5), `environment variable` (3.11.4),
`secret` and `fail fast` (3.11.5), `libuv thread pool`, `worker pool` (4.2.3, 4.2.9),
`Buffer`, `StringDecoder`, `length-prefixed frame` (4.3), `Node.js stream`, `chunk`,
`backpressure (Node stream sense)`, `highWaterMark`, `pipeline`, `finished`, `stream error
handling`, `flush(callback)` (4.4), `TTYWrap; PipeWrap` (4.1.4), `process.versions`
(4.1.2), `NDJSON` (3.7.6), `Result` (1.7), `ValidationError` (1.7). The glossary has **no**
row for `node:fs`, `readline`, `fsync`, `node:path`, `process.argv`, `parseArgs`, exit code
or `node:os` (grep hits on 2026-12-21 were `process.env` in 3.11 rows and 4.1's TTY row).

Glossary rows to add (one per owned term, sorted, in the section that defines it): `node:fs`
(callback, promise and sync forms), `error-first callback`, `util.promisify` (4.5.2); `file
descriptor`, `FileHandle` (4.5.3); `readline` (4.5.4); `append (O_APPEND)`, `atomic write
(temp file plus rename)`, `fsync` (4.5.5); `error code (ENOENT, EEXIST, EACCES)`, `file mode /
umask` (4.5.6); `node:path`, `fileURLToPath / pathToFileURL`, `path traversal check`
(4.5.7); `fs.watch`, `fs.glob` (4.5.8); `standard streams (stdin, stdout, stderr)`, `TTY`
(4.5.9); `process.argv`, `util.parseArgs`, `exit code (process.exitCode, process.exit())`,
`node:os` (4.5.10). **22 rows** (`file descriptor` and `FileHandle` may be one row: then
21). Existing rows touched: none edited (the 4.1.4 `TTYWrap; PipeWrap` row stays).

Cross-references (defined elsewhere, not redefined): callback 1.2.2; promises 1.6.4; errors
1.7.2, 1.7.3; `AbortSignal` 1.7.5; `using` 1.7.7; modules and `import.meta` 1.8.1, 1.8.6;
trust boundary and `parseSupplierOrder` 1.12.7 to 1.12.9; environment variable, secrets
3.11.4, 3.11.5; the pool 4.1.4, 4.2.3 (saturation: not re-run); the loop probe 4.1.8; split
characters 4.3.4; streams, `pipeline`, destroy, `AbortSignal` in pipelines, the line splitter
4.4.3 to 4.4.9; the export 4.4.10; `node:test` 1.1.7. Forward references only (one plain
sentence, "Chapter"): 4.6, 4.7, 4.8, 4.9, 4.10, 4.11, Part 06, Part 08 (check the chapter
titles in the progress table and `course/outline.md` before writing any "Chapter 8.x"
title: the Part plan says "path traversal is Chapter 8.x").

## Lab

Part plan row 4.5 is followed with the deviations below. `acme-orders` after 4.5 (no new
dependency; `package-lock.json`, `package.json`, `README.md` unchanged; nothing under
`web/` or `web-next/` changes; the existing test glob and `tsc -p server` already cover
`server/`; the existing `server/test/fixtures/` folder gets one helper, which the glob
`**/*.test.*` does not run):

Lab A (4.5.11): creates `server/src/store/atomic-write.mts`, `server/src/store/ndjson.mts`,
`server/test/atomic-write.test.mts` (5), `server/test/ndjson.test.mts` (4),
`server/test/fixtures/crash-after-temp.mts`. Test count after: **355** (346 + 9);
`node --test server/test/` 49.

Lab B (4.5.12): creates `server/src/store/file-store.mts`, `server/src/store/import-run.mts`,
`server/bin/import-orders.mts`, `server/test/file-store.test.mts` (6),
`server/test/import-run.test.mts` (6). Test count after: **367** (prototype: 367 of 367 three
times, 14.8 to 15.1 s, `npm run typecheck` exit 0, `node --test server/test/` 61). **The
prototype's files are in the scratch copy and are not copied into the repo**: the section
writers write the lab files afresh into `acme-orders/server/`, re-run, and replace any
figure that differs. The Part plan's formula (306 + tests) was superseded by the real
baseline 346 after 4.4.

Must already exist (inspected 2026-12-21; all true): `server/tsconfig.json` including
`src`, `test` and `bin`; `parseSupplierOrder`, `SupplierOrder` and `AppError` exported from
`"acme-orders"` (the store's `StoreCorruptionError` extends `Error`: `AppError`'s `code`
union is closed); `server/test/fixtures/` (holds `flaky-worker.mts`); Node runs `.mts` files
directly with `process.execPath` (the spawned fixtures and the bin need no loader and no
`--import`; the Part plan's "`--import` of nothing external" is **not needed**).

Examples (`examples/4.5/`, none imports `acme-orders`; each with saved `*-output.txt` and
`-output-run1.txt` where a number varies): `forms.mts` (`env -u NODE_OPTIONS`), `conventions.mts`,
`handles.mts` (with `--expose-gc` and `ulimit -n 256` modes), `leak-loops.mts`, `readfile.mts`,
`races.mts`, `atomic.mts`, `reader.mts`, `errors.mts` (twice: root and uid 65534), `paths.mts`,
`watch.mts`, `listing.mts`, `stdio.mts` (pipe, file and `script`), `bigout.mts`, `epipe.mts`,
`stdin.mts`, `argv.mts`, `env.mts`, `exits.mts`, `os.mts`, `clinic/`, `exercises/`,
`solutions/`, and one `probe-*.sh` per section. Ports: none; **3641 to 3644 reserved,
unused**. Every script runs under `timeout`; probe scripts make and remove their large files
in a scratch folder outside the repo.

### Deviations from the Part plan (record in decisions.md)

1. **Sixteen sections, nine core** (nine core sections, two labs, clinic, exercises, one
   questions file, one answers file); `fs.watch` and `fs.glob` share 4.5.8; signals are one
   run in 4.5.10.
2. **The "atomic snapshot" is the compacted log.** The Part plan row says "an append-only
   NDJSON file plus atomic snapshot write". The lab has one file: appends, and
   `compact()` rewrites it with `writeFileAtomic`. A separate snapshot file would add a
   recovery order (snapshot then log tail) without teaching anything the compaction does
   not. The store holds **`SupplierOrder` rows keyed by `ref`**, not `Order` objects (an
   `Order` has no constructor from data; the supplier row is the trust-boundary type
   the CLI already validates).
3. **Extra lab files**: `atomic-write.mts`, `ndjson.mts` and `import-run.mts` (the Part plan
   lists `file-store.mts` and `bin/import-orders.mts` only) so each idea has a seam to test:
   the writer, the splitter (the 4.4 review F-1 consequence) and the command with injected
   input and output. `bin/import-orders.mts` stays thin.
4. **`import-cli.mts` is `bin/import-orders.mts`**, as the Part plan's "creates" column
   says; the row text's `import-cli.mts` is the same file.
5. **Exit codes 0, 1, 2** as the Part plan: 0 done, 1 data or disk failure (the first bad
   line stops the import; earlier lines stay stored), 2 bad command line (stderr gets the
   `parseArgs` message and a usage text; stdout nothing).
6. **Tests spawn the real file with `process.execPath`**, no `--import`: Node 26.14.0 runs
   `.mts` directly (fact 12); the Part plan's "uses `--import` of nothing external" is
   satisfied by there being none.
7. **A crash is tested two ways**: a `beforeRename` seam that throws (fast, deterministic)
   and a child killed by `SIGKILL` in the same hook (the real "no cleanup runs" case). The
   Part plan's single "a crash between temp write and rename leaves the old snapshot
   readable" becomes both. `fsync` itself is **not testable**; the book says so.
8. **Test baseline 346, not 306 + n** (as 4.2 to 4.4 recorded). After 4.5: **367**.
9. **Observed-only statements** (not in the docs pages read): an unclosed `FileHandle` that
   is collected is an uncaught `ERR_INVALID_STATE` (docs summary: a warning), `fileURLToPath`
   and `pathToFileURL` error codes, `readFile`'s refusal of a 3 GiB file, `exitCode` 256
   giving 0, `process.env.X = undefined` giving `"undefined"` with no warning, `isTTY`
   `undefined` off a terminal, the `process.exit()` truncation of a pipe at 65,536 bytes,
   the `readline` and `readLines()` `break` leaving a descriptor open, `rename`'s
   atomicity (POSIX, not fetched). Each says "observed on 26.14.0".
10. **`--permission`** (the Part plan's "to verify" item): named in one sentence, the
    `permissions` page not fetched, not run. `fs.watch` and `fs.glob` are run; `fs.glob` is
    stable per the docs history.
11. **Budget 6,180 words, under the Part plan's 6,400**, to leave room for review fixes
    (4.4 added 1,021 words after review: 5,507 to 6,528).

## Decisions taken in this plan (also in course/decisions.md)

- Section list: 16 sections (see table); mapping as 4.1 to 4.4.
- Lab pieces: `atomic-write.mts`, `ndjson.mts` (Lab A, 9 tests); `file-store.mts`,
  `import-run.mts`, `bin/import-orders.mts` (Lab B, 12 tests); counts 355 and 367.
- Tests assert shapes (counts, equality, error codes, exit codes, file contents), never a
  duration; no EACCES test (root); children are spawned with `process.execPath` and awaited
  on `'exit'`/`'close'` with a 30 s timeout.
- The store serialises every write through one promise chain and reopens its handle after
  `compact()`; recovery drops a torn last line and refuses a damaged middle line.
- Permission runs use `setpriv` as uid 65534 from a world-readable copy in `/tmp`.
- Memory and loop-gap examples run with `env -u NODE_OPTIONS`; the large files are made by
  the probe and removed.

## Versions

Rows of course/versions.md the `::: version` box uses (4.5.1): Node.js 26.14.0 (with the
2026-12-20 note: v26.15.1 current, pin kept), TypeScript 6.0.3, @types/node 26.6.6, tsx
4.23.15 (`npm test` only). New values taken from runs and the docs, to be added by the
4.5.1 writer as a "Runtime facts checked locally (Chapter 4.5, 2026-12-21, Node.js
26.14.0)" block in `course/versions.md`, each with the command that printed it: byte
`highWaterMark` of the file streams 65536 (`node -e "console.log(require('node:fs').
createReadStream('/etc/hostname').readableHighWaterMark)"`); `util.parseArgs` stable since
v20.0.0 (docs History); `fs.glob` and `fsPromises.glob` stable v24.0.0 and v22.17.0 (docs
History); `FileHandle[Symbol.asyncDispose]` no longer experimental v24.2.0 (docs);
`fsPromises.mkdtempDisposable` added v24.4.0 (docs); `readline/promises` stable v24.0.0 and
v22.17.0 (docs); `fs.mkstemp` Stability 1 (docs); `process.exitCode` accepts only integers
or integer strings since v20.0.0 (docs); `util.styleText` stable since v23.5.0 and v22.13.0
(docs; hex colours v26.1.0); `fs.writeFile`'s `flush` option v20.10.0 and v21.0.0 (docs); an
unclosed `FileHandle` collected is an uncaught `ERR_INVALID_STATE` (observed: command
`node --expose-gc handles.mts gc`, exit 1); `process.stdout` is a `Socket` on a pipe, a
`SyncWriteStream` on a file and a `tty.WriteStream` on a terminal (observed). No new tool
is installed.

Version-sensitive facts to flag with `::: version`: the collected `FileHandle` (4.5.1,
4.5.3: observed, docs summary differs); the stable `parseArgs`, `glob`, `readline/promises`
(4.5.1, 4.5.8, 4.5.10); `mkdtempDisposable` and `await using` on handles (4.5.3); the
`exitCode` rule since v20.0.0 (4.5.10); `process.exit()` truncating a pipe (4.5.9:
observed; docs say "as quickly as possible"); `fs.mkstemp` experimental (named, 4.5.5); the
`readFile` `buffer` option v26.4.0 (named, 4.5.4); `process.umask()` without an argument is
deprecated (named).

## Docs

Fetched 2026-12-21 through the egress proxy (WebFetch, summarised by a small model; every
page is long and was read in windows of 100,000 characters **with specific questions**:
**read only in the parts named; re-fetch what you quote**; all pages show "Node.js
v26.15.1"):

- `https://nodejs.org/docs/latest-v26.x/api/fs.html` (459,956 characters, Stability 2 -
  Stable): five windows. Read: the intro on the three forms, the threadpool sentence and
  the concurrent-modification warning; `FileHandle` (unclosed handle sentence,
  `'close'`, `close`, `readLines`, `createReadStream`, `readableWebStream`, `asyncDispose`
  v24.2.0, `writeFile`); `fsPromises` `mkdtemp`, `mkdtempDisposable` (v24.4.0), `rename`,
  `writeFile` (`flush`, `signal`, "unsafe ... multiple times"), `appendFile`,
  `readFile` (`signal`, `buffer` v26.4.0), `access` (race condition), `glob` (stable v24.0.0
  and v22.17.0), `watch`, `rm`, `cp`, `chmod`; callback `exists` race text, `fdatasync`,
  `fsync`, `rename` (overwrite; error for a directory), `createReadStream` and
  `createWriteStream` options, `mkstemp` Stability 1, `watch` caveats (availability,
  inodes, filename), `watchFile`, `writeFile` `flush`, the append-mode positional-write
  note, access constants (`F_OK`, `X_OK`), `Dirent`, `Stats.mode`. **Not read**: the
  callback `fs.access` caution, `fs.watch` `recursive`, the "File system flags" table
  (`wx`, `a`, `r+`), file modes and `umask` text, "Common system errors" definitions, "Threadpool
  usage" section (4.2.3 uses the CLI page instead), `mkdtempDisposableSync`, `fs.writev`,
  `Stats` fields.
- `https://nodejs.org/docs/latest-v26.x/api/process.html` (182,547): two windows. Read:
  `argv`, `exitCode` (v20.0.0), `exit()` and its stdout warning, `'beforeExit'`, `'exit'`,
  `env` (coercion deprecated), `cwd`, `chdir`, `'SIGINT'`, "A note on process I/O",
  `stdin`, `stdout`, `stdout.fd`, `umask`, "Exit codes" (1, 9, a list of others, `>128`),
  `hrtime`. **Not read**: `stdout.columns` and `isTTY` as properties, `argv0`, `execArgv`, the
  "stdout/stderr are never closed" text.
- `https://nodejs.org/docs/latest-v26.x/api/util.html` (159,941): two windows. Read:
  `parseArgs` with History, `promisify` and `promisify.custom`, `styleText` with History,
  `stripVTControlCharacters`, `getSystemErrorName`, `getSystemErrorMap`,
  `getSystemErrorMessage`. **Not read**: the error code names thrown by `parseArgs` (the
  run printed them).
- `https://nodejs.org/docs/latest-v26.x/api/path.html`, `readline.html`, `os.html`,
  `url.html` and `tty.html` (one window each): read for the functions and quotes above
  (`isAbsolute` not safe against traversal; `fileURLToPath` decoding warning;
  `crlfDelay`, the lost-lines warning, `rl.close()`; `availableParallelism`, `tmpdir`
  `TMPDIR`; `pathToFileURL`; `isatty`, `columns`, `NO_COLOR`). **Not read**: the error codes
  of `fileURLToPath`, `readline/promises` details beyond `question`.
- **Not fetched**: `https://nodejs.org/api/child_process.html` (4.9; the tests use `spawn`
  with `stdio` pipes: fetch before explaining any option), `permissions.html`,
  `stream/consumers`, the libuv documentation (blocked), the POSIX `rename(2)` and `fsync(2)`
  pages (no egress to man pages: the atomicity and durability statements cite "POSIX,
  not fetched").

## Notes for section writers

Lessons from reviews/chapter-4.1.md to 4.4.md and the 3.x reviews (all apply) plus this
chapter's rules:

- **Re-run before you print.** Every number in the plan is one session's observation. Run
  each example into a saved file and print what the run printed. If a fact does not
  reproduce, say what the run showed and record it in the progress log. Counts that vary
  (bad reads in 4.5.5, the sync gap in 4.5.2, sampled peaks) are **samples**: print one
  saved run and say which numbers vary.
- **`NODE_OPTIONS` first**: `echo "$NODE_OPTIONS"`; memory and loop-gap probes as `env -u
  NODE_OPTIONS`; `timeout 60` on every run. Never `pkill`; bounded waits; no bare `wait`; kill
  children you started by pid. A probe that starts `script` or `setpriv` says so on its
  command line.
- **No unmeasured claims.** No "sync is slower", "callbacks are faster than promises",
  "streams are faster", "`fsync` is expensive" (a measured ratio on one machine may be
  quoted), "rename is atomic on every file system", "this is durable". Where the plan says
  "not run" or "not measured", say so in the text.
- **Docs quotes**: re-read the docs page section for each quote (Docs lists what was not
  read); paraphrase in your own words; the `FileHandle` collection text, the `exit()`
  truncation, the error codes of `fileURLToPath` and `exitCode` 256 are **observed**.
- **State a cause as fact only when a saved run shows it**: "the watcher follows the old
  inode" is the docs' sentence plus three silent runs; "the pipe lost bytes because the
  write is asynchronous" is the docs' table plus the 65,536 figure: say "fits".
- **Run as root, say so.** The suite runs as root here and in CI; no test asserts
  `EACCES`; the permission example is run twice and both outputs are saved.
- Pasted blocks equal saved output line for line; the `$ node examples/4.5/x.mts` line is
  the convention; lines that vary are named in the text. Examples do not import
  `acme-orders`. Lab code imports the core only through `"acme-orders"` and `#lib/*`.
- Tests assert bytes, shapes, error names and exit codes; never an exact time. Every
  `assert.rejects` that watches a rejection a call will cause is attached **before** the
  call (4.2.12); every temporary folder is removed in `finally`; every child is awaited and
  every test that spawns carries `{ timeout: 30_000 }` (4.4 review F-5).
- Do not teach: `child_process` options (4.9), `EventEmitter` internals (4.6), HTTP and
  sockets (4.7), configuration and logging (4.8), signals and shutdown (4.11), path-traversal
  attacks, injection, hashing (Part 08), databases (Part 06). `events.once` is used as "an
  awaited event (Chapter 4.6)".
- `check-refs`: forward references to Chapters 4.6 to 4.11, Part 06 and 08 are expected
  (use "Chapter", not "Section"); the section numbers 4.5.1 to 4.5.16 are written in this
  chapter and resolve; 4.1 to 4.4 are closed: do not edit them (4.2.10's and 4.3.10's
  "Chapter 4.5 owns `node:os`" promises are kept by 4.5.10; 4.4.9's and 4.4.15's "Chapter
  4.5" pointers by 4.5.4).
- Glossary: update `course/glossary.md` in each section's session, sorted; the rows above.
  The first section writer adds the runtime-facts block to `course/versions.md`; no other
  section edits it.
- Word counts include headings; ceilings are +8% of the section target and the chapter
  hard cap is 7,000 prose words. Wrap prose at 88 columns. Code lines at most 90
  characters (shell included). At most 25% bullets and tables per teaching section; the
  cheat sheet is a code block.

## Risks

- **The collected-`FileHandle` crash** (fact 2) contradicts the docs summary: the book
  prints the run and the docs sentence side by side, picks no side, and says the crash
  needs a garbage collection (`--expose-gc` forces it in the example). A future Node.js may
  change the behaviour; flagged `::: version`.
- **Sampled numbers** (facts 1, 5): the sync gap (152 to 169 ms), the `reader.mts` bad
  reads (549 and 597) and the `fsync` ratio (about 2) vary by run and machine; the book
  prints one saved run and the shape ("3 ms against over 100 ms"; "many against none");
  no test asserts a duration or a count of bad reads.
- **Root** (facts 6, 12): permission behaviour differs for a non-root user; the book shows
  both; no test depends on it.
- **The SIGKILL child test** (fact 12) relies on `process.kill(process.pid, "SIGKILL")`
  and `spawn`'s `'exit'` giving `signal "SIGKILL"`: Linux and macOS; **Windows not run**; the
  test is named as POSIX-only if the writer wants a skip (a one-line `skip` on `win32`).
- **`fs.watch` timing** (fact 8): event counts vary by kernel and by write size; the
  examples print what ran and the text says counts vary; exercise 6 asserts the set of
  refs, not events.
- **`/proc/self/fd` is Linux only** (facts 2, exercise 1): the book says so; the test
  helper skips elsewhere (named).
- **`ulimit -n 256`** for the `EMFILE` probe runs in a subshell; the limit here is 20,000;
  the book prints the command.
- **Docs read through a summariser in windows**: every quote is re-fetched by the writer;
  the lists of what was not read are above.
- **The store is not multi-process safe** (fact 12): a second writer process is not
  handled; stated in 4.5.12 and made exercise 5 (a lock file), not hidden.
- **Test duration**: `npm test` about 15 s (4.4: 12 to 16 s); the five new files add under
  1 s (the two spawning tests 0.5 s together); no concern.
- **Scratch-copy artefact**: a copy of `acme-orders` without `web-next/node_modules` fails
  5 unrelated tests; the writers use the repo itself.
- **The word budget** (6,180) holds only if 4.5.10 does not grow: it carries four topics
  (`argv`, `parseArgs`, `env`, exit codes) plus `os` and the SIGTERM line; the trim order
  above names what goes first.
