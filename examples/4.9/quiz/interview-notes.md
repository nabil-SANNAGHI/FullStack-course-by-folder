<!-- file: examples/4.9/quiz/interview-notes.md
Model answers to the ten interview questions of Section 4.9.15, for the answer key
4.9.16 to print. Each: answer, the follow-up, a trade-off, a failure mode. Every fact
is from Sections 4.9.2 to 4.9.10; none is new. -->

1. `spawn` streams output and suits large or endless output; `execFile` buffers it
   behind one `await` and suits small output; `exec` starts a shell and takes one
   string, so use it almost never (4.9.2). Follow-up, why `execFile` for the supplier
   converter: no shell parses the arguments, and `maxBuffer` and `timeout` bound it
   (4.9.3). Trade-off: `exec` gives pipes and globs in one line; a pipeline belongs in a
   script file run by `execFile`. Failure mode: `execFile` buffers everything, so an
   unbounded output ends in `ERR_CHILD_PROCESS_STDIO_MAXBUFFER`; switch to `spawn` and
   own the backpressure. In tests, run `process.execPath`, not a program the next
   machine may lack.

2. Shell injection is input that a shell reads as syntax (`;`, `&&`, `$(...)`), so data
   becomes a command (4.9.4). `execFile` takes a program and an argument array and no
   shell, so the whole string reaches the program as one argument. Follow-up: it does
   not stop argument injection; a value starting with `-` is still an option, so use
   `--` and an allow-list. Trade-off: arrays lose pipes and globs. Failure mode: `{
   shell: true }` joins `args` into one string again (DEP0190), so injection works
   again.

3 again. A test passes `"a; echo X"` and asserts one output line. Never rely on escaping
   quotes.

3. `exit` means the process ended; `close` means it ended and its stdio streams have
   closed (4.9.2). A grandchild holding the pipe open made `exit` fire first, then the
   data, then `close`. Follow-up: where to read output? In `close`. Trade-off: waiting
   for `close` can wait on a descendant that keeps the pipe open. Failure mode: acting
   on `exit` loses or cuts the output; a missing program gives `error` and `close` with
   -2 and no `exit`, and an `error` with no listener throws. Read `code` and `name`, not
   `message`. In tests, wait for `close`.

4. `maxBuffer` caps the bytes `execFile` keeps from stdout or stderr, by default 1 MiB
   (4.9.3). Past it the child is terminated (`SIGTERM`), the output is truncated and the
   error code is `ERR_CHILD_PROCESS_STDIO_MAXBUFFER`. Follow-up: bytes or characters?
   Bytes: 12 bytes failed `maxBuffer: 12` for four characters. Trade-off: a small limit
   protects memory and cuts legitimate output; stream with `spawn` instead. Failure
   mode: retrying that error; the program prints the same output again. Set both limits
   and retry only the timeout. A timeout has `code` null and `timedOut` true; the child
   may ignore `SIGTERM`, so `killSignal` can pick `SIGKILL`.

5.

5. Under `'json'` (default) a Map and a Set arrive as plain objects, a Date as a string,
   `NaN` as `null`, `undefined` keys vanish and a BigInt makes `send` throw (4.9.5).
   `'advanced'` (the `node:v8` serializer) kept all of them. Follow-up: does the context
   cross? No; the store is per process, so send the request id and restore it with
   `withContext`. Trade-off: `'json'` is portable; `'advanced'` is "not a full superset
   of JSON" (properties set on a Map are lost). Failure mode: treating a message from
   your own child as trusted input. Check the shape of every message.

6. `child.kill()` signals one pid; a shell's own child (the grandchild) keeps running,
   adopted by process 1 (4.9.6). Start the child with `detached: true`, which makes it a
   process group leader on POSIX, then `process.kill(-pid, "SIGTERM")`. Follow-up: what
   is a zombie? An ended process whose parent has not collected its status; it cannot be
   killed. Trade-off: a group kill reaches the tree but needs POSIX and `detached`.
   Failure mode: a signal a child ignores; the deadline is not a guarantee, so follow
   with `SIGKILL`, and kill only pids you started. A reused pid is a stranger.

7. The primary holds the listening socket; workers calling `listen(0)` all report one
   port (4.9.7). With round-robin (`SCHED_RR`, the default except on Windows) the
   primary accepts each connection and hands it to the next worker: it balances
   connections, not requests. Follow-up: and `SCHED_NONE`? The operating system picks;
   the counts were uneven. Trade-off: a cluster uses cores but isolates memory. Failure
   mode: a keep-alive client reuses one socket, so forty requests reached one worker; a
   load test over one connection measures one worker. Sticky sessions are named only.

8. The application restarts it: the docs say managing the pool is the application's
   responsibility (4.9.8). A policy restarts an unplanned `exit` after a delay that
   doubles, and gives up when `maxRestarts` exits fall inside `windowMs`. Follow-up:
   `exitedAfterDisconnect` is true only for a planned `disconnect()`. Trade-off: a
   longer delay slows recovery; give-up needs an operator or supervisor (Chapter 4.11).
   Failure mode: exit code 2 (a bad configuration) restarted, or restarts with no delay
   and no limit, a CPU-pinned loop. A give-up is an `error` log, never silent.

9. The `POST` reached one worker and stored the order in that worker's memory; the next
   `GET`s went to others and gave 404 (`404 404 200`, 4.9.9). Shared-nothing: each
   process owns its memory, and a shared folder did not help because the store loads its
   file once at open. Follow-up: the fix is to move state out of the process, to a
   database, a cache or a queue. Trade-off: a store adds a network hop and a dependency;
   sticky sessions pin a client but die with the worker. Failure mode: a session or
   order index held in a variable. Kill a worker and the data goes with it.

10. Another program: a child process. Shared memory or cheap large data: a worker
   thread. The same connections as siblings: a cluster. Otherwise one process (4.9.10).
   Follow-up: for Acme Orders, the I/O-bound order server wants a cluster, pricing wants
   the thread pool, the supplier converter wants a child. Trade-off: a thread shares its
   process and starts fast (34-42 ms); a child pays 58-73 ms and 64 MiB; a cluster
   multiplies memory. Failure mode: a thread for a socket, or a process per request,
   paying start-up each time. Name the cost with a number, not a feeling.
