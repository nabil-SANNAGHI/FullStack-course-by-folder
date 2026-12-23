# Chapter 4.11 — Graceful Shutdown, Health Checks & Running in Containers

Status: approved (automatic, 2026-12-23)

Part: 04, **the last chapter**. Prerequisites: 1.7.5 (`AbortSignal`: owned there; the shutdown
deadline is one), 3.7.10 (**the "health route" endpoint is owned there**; this chapter owns what a
probe must and must not check), 3.11.3 to 3.11.5 and 3.11.9 (image, container, layer, build
context, `.dockerignore`, `ARG`, fail fast, reverse proxy, rolling deploy: **owned there, not
re-taught**; 3.11.3 observed `docker stop` ending in 0.2 s with exit code 143 and did not explain
it: **4.11.7 and 4.11.9 do**), 4.1 (`LoopProbe` 4.1.11), 4.2 (a pool is closed by its owner 4.2.5;
signals are **not available in worker threads**, docs: said once), 4.4 (`pipeline`: a streaming
response is torn down with its client), 4.5 (exit code 4.5.10; `getActiveResourcesInfo` 4.5.3;
SIGKILL leaves no `finally` 4.5.5), 4.6 (`EventEmitter`; a signal listener is an emitter
listener; `AsyncLocalStorage` 4.6.7, the lost context 4.6.8), 4.7 (`createOrderServer`, `listen`,
**`server.close`, `closeIdleConnections`, `closeAllConnections` and keep-alive 4.7.7**, server
timeouts 4.7.6, the request id 4.7.11), 4.8 (`loadConfig`, `ConfigError`, the exit-code convention
4.8.10, `installProcessHandlers`, **`flush()` 4.8.11**, `stdoutSink`, the lost-lines lesson 4.8.9),
4.9 (cluster 4.9.7, `exitedAfterDisconnect` and the restart policy 4.9.8, the process tree and
zombies 4.9.6, `startWorker`, `runPrimary` and its `stop`, `ClusterLike` 4.9.12), 4.10 (`/debug`
endpoint, `createMemorySampler().stop()`, `startDiagServer`, the `1.7 to 2.3 s` loop gap of a
snapshot 4.10.6/4.10.13, `--max-old-space-size` read as `heap_size_limit` 4.10.2). Forward only
(one plain sentence each, "Chapter"): 5.10 (NestJS in production: its shutdown hooks), 9.3
(load balancers and rolling traffic), 9.7 (metrics and SLOs: a probe is not a metric), 10.7
(load and soak tests), Part 08 (running as non-root as a security control; image scanning; secrets
in the orchestrator).

## Scope

How a Node.js service **starts, answers "am I well?", and stops** when something else (a
container runtime, an orchestrator, an operator) is in charge of it. One idea carries the
chapter: **a stop is a conversation with a deadline: the supervisor asks (SIGTERM), the service
answers by finishing what it started in an order that loses nothing, and if it does not finish in
time the supervisor ends it (SIGKILL), so every step needs a budget and the budgets must nest**.
Order: **signals and exit codes first** (what SIGTERM, SIGINT and SIGKILL do to a Node.js process
with and without a listener; why 143 and 137; what a listener cannot see); **then one server**
(what `server.close()` does to idle, in-flight and kept-alive connections; draining; a forced
deadline); **then the whole shutdown** (an order of steps, one timeout, a second signal, a log
flush, an exit code); **then a tree of processes** (a cluster primary stopping workers: the
restart policy must not fight it); **then what the outside asks** (liveness, readiness and startup:
what each means to an orchestrator, what each must check and must never check, and how readiness
flips while draining); **then the container** (PID 1 and why `docker stop` took ten seconds and
ended in 137, an init process, zombies; the memory limit the heap flag does not know about, the
OOM kill; the image's `HEALTHCHECK`; Kubernetes probe fields as YAML that is parsed and **not
run**; the nested timeouts of a deploy). It ends in two labs that extend `acme-orders/server/`:
**Lab A** the shutdown coordinator, the drain, the probes and the signal tests; **Lab B** one
production entry point (single process or cluster), a cluster stop, and the container artifacts
with a Docker demo that **runs** here (see "Docker: what runs").

Out of scope, named in one sentence at most: Kubernetes beyond probe fields and one grace-period
rule (**kubernetes.io is blocked here: no field name is verified against its page; the YAML is
parsed for syntax only**), Docker Compose and Swarm, `restart` policies of a container runtime
(named once), `systemd` units and `SIGHUP` reload, zero-downtime database migrations (Part 06),
blue-green and canary releases (9.3), service meshes and ingress controllers, signal handling on
Windows (docs: `SIGINT`, `SIGTERM` and `SIGKILL` end the target unconditionally there; **not
run**), `process.finalization` and `beforeExit` hooks (named: `process.finalization.registerBeforeExit`
is Stability 1.2 in the v26 docs; **not used**), `--process-timeout` (v26.11.0, Stability 1.1: it
is a deadline from process start, not a shutdown timeout; **named, not run**), `node:sea`,
distroless images, image signing and scanning (Part 08), the Next.js server's shutdown beyond
**one read of `start-server.js`** (see fact 12), a reverse proxy's own draining (nginx: 3.11.9),
cgroup v2 behaviour (**the sandbox is cgroup v1: said wherever a number depends on it**), Node.js
versions other than 26.14.0.

## Docker: what runs (probed 2026-12-23; the Part plan's open question is answered)

**A private daemon starts and every container claim of this chapter can be run.** The writer of
each Docker-dependent section **re-probes first** (the daemon may not exist in a later session)
and says "not run" for any claim whose probe cannot start; a reader without Docker follows the
local (child-process) runs, which carry the same shutdown logic. The probe, with the commands
that were typed (Node.js 26.14.0, Docker 29.9.3, root, Linux 6.18.44, 4 CPUs, **cgroup v1**):

```text
$ docker info 2>&1 | head -3
failed to connect to the docker API at unix:///var/run/docker.sock ...   (no daemon by default)
$ setsid dockerd --data-root /tmp/dk311/data --exec-root /tmp/dk311/exec \
    -H unix:///tmp/dk311/d.sock --pidfile /tmp/dk311/d.pid >/tmp/dk311/d411.log 2>&1 &
$ DOCKER_HOST=unix:///tmp/dk311/d.sock docker info | grep -E "Server Version|Cgroup|Init Binary|Total Memory|Storage"
 Server Version: 29.9.3 / Storage Driver: overlayfs / Cgroup Driver: cgroupfs
 Cgroup Version: 1 / Init Binary: docker-init / Total Memory: 15.71GiB
   (daemon up in 4 s; WARNING: cgroup v1 support deprecated; /sys/fs/cgroup holds v1 controllers,
    `memory` among them; the pidfile held the dockerd pid 13699; the old data root still held the
    three images of 3.11: nginx:stable-alpine, node:26-bookworm-slim, node:26.14.0-bookworm-slim)
$ docker run --rm node:26.14.0-bookworm-slim node -v                     -> v26.14.0
$ docker run --rm --init  IMG sh -c 'cat /proc/1/cmdline | tr "\0" " "'
/sbin/docker-init -- docker-entrypoint.sh sh -c cat /proc/1/cmdline ...
$ docker run --rm         IMG sh -c 'cat /proc/1/cmdline | tr "\0" " "'
sh -c cat /proc/1/cmdline | tr "\0" " "                      (without --init the command is PID 1)
```

Probe results (each is one run; **every number below is a sample or a lead: the writer re-runs
into a saved file under `examples/4.11/` and replaces what differs**):

| # | What was run | Result |
| --- | --- | --- |
| D1 | tiny script, handler `process.on('SIGTERM', ...exit(0))`, `docker stop -t 5`, no `--init` | exit **0**, 0.13 s, log `ready pid 1` then `got SIGTERM` (**a handler works as PID 1**) |
| D2 | same script with `--init` | exit 0, 0.14 s, `pid 7` (the script is no longer PID 1) |
| D3 | **no handler**, no `--init`, `docker stop -t 5` | exit **137**, **5.14 s**, the log ends at `ready pid 1`: **PID 1 gets no default action for SIGTERM; the signal was ignored until SIGKILL** |
| D4 | no handler, with `--init` | exit **143**, 0.14 s (the init process forwarded SIGTERM; the script died of the default action) |
| D5 | node as PID 1 spawns `sh -c 'sleep 0.3 &'` and counts `Z` states in `/proc` after 1.5 s | **1 zombie** without `--init`, **0** with it (reading `/proc/<pid>/stat`, state char after the last `)`) |
| D6 | `--memory 256m`: `process.constrainedMemory()` / `availableMemory()` / `heap_size_limit` | 256 / 244 / **262 MiB**; with `--max-old-space-size=128` the limit printed **134**; with `--max-old-space-size-percentage=50` **134** |
| D7 | no `--memory` (container without a limit) | `constrainedMemory()` printed a number near **2^64 bytes** (cgroup v1 "no limit"), **docs say `0` when there is no constraint**: print both, pick no side; `heap_size_limit` 4,192 MiB |
| D8 | `--memory 512m` default / flag 384 / `NODE_OPTIONS=--max-old-space-size-percentage=75` | `heap_size_limit` **268 / 396 / 396 MiB**; `--memory 1g` default **536**: **the default is about half the container limit** (observed; V8 reads the cgroup limit: *lead: say "observed", do not explain*) |
| D9 | host (no container), percentage 50 and 75 of 13,674 MiB constrained | 6,884 and 10,350 MiB; **the base is `constrainedMemory()`, not the machine total** (docs say "available system memory": print both) |
| D10 | the "+" over the flag: 128 -> 134, 384 -> 396, host 4.10's **+96** | **three different increments**: 4.10's "flag plus 96 MiB" is **that machine's** (4.10.16 consequence): 4.11 says its own and does **not** generalise |
| D11 | `--memory 128m --memory-swap 128m`, a loop that keeps 16 MiB `Buffer.alloc` blocks (external memory) | killed after `held MiB 112`: exit **137**, `State.OOMKilled=true`, `Error=""` |
| D12 | same limit, `--max-old-space-size=1024` (flag **above** the limit), arrays on the V8 heap | killed at about 119 MiB RSS: exit **137**, `OOMKilled=true`, **no V8 message at all** |
| D13 | same limit, `--max-old-space-size=64` (flag **below** the limit), `--trace-gc` | V8's own `FATAL ERROR: Ineffective mark-compacts near heap limit ... JavaScript heap out of memory`, exit **139**, `OOMKilled=false` (**on the host 4.10.2 printed 134: a lead, re-run; do not explain**) |
| D14 | image with `HEALTHCHECK --interval=1s --timeout=2s --retries=2`, server that answers 503 after 4 s | `starting -> healthy -> healthy ... -> unhealthy` (FailingStreak 1 then 2), **`State.Status` stayed `running`: Docker marks the container unhealthy and does not restart it** (lead: say it; the orchestrator or a script acts) |
| D15 | build of a server image (`FROM acme-node-ca` trick of 3.11.3 + `npm ci --omit=dev`, `USER node`, exec-form `CMD ["node","server/bin/serve.mts"]`), context = a copy of `acme-orders/{package*.json,src,server}` | built in **7.3 s**, 384 MB; the app **starts** (`listening` log, port 3000, `DATA_DIR=/tmp/data`, needs `API_TOKEN`: without it `invalid configuration: API_TOKEN`, exit 2) |
| D16 | **today's `bin/serve.mts` as PID 1** (no handler), default `docker stop` (10 s) | **10.16 s, exit 137** without `--init`; **0.17 s, exit 143** with `--init`: **this is Lab B's "before"** |
| D17 | cleanup | `docker rm`, `docker rmi` of the three images this probe built, `kill -TERM` of the daemon pid from its pidfile: gone after 4 s, no `dockerd` or `containerd` left; the data root kept its three images |

**Daemon rules for every probe script** (the 3.11 `need_docker` pattern): if `docker info`
fails the script starts `dockerd` **itself** with the command above, **records the pid from its
own pidfile**, and its `trap` on EXIT stops **only that pid** (`kill -TERM`, bounded wait loop,
never `pkill`, never a bare `wait`); if a daemon already answered, the script leaves it alone.
Containers and images the probe made are removed by name in the trap. The sandbox's TLS
interception breaks `npm ci` inside a build (3.11.3): the probe builds the `acme-node-ca` base
from `examples/3.11/deploy-app/variants/ca-base/Dockerfile` and `NODE_EXTRA_CA_CERTS`, and the
Dockerfile takes `ARG BASE_IMAGE` (a reader's build needs no argument). A claim the probe cannot
run (daemon missing, no network for `npm ci`) is written "not run" in the section.

## Environment note (read first)

The sandbox sets `NODE_OPTIONS=--use-openssl-ca --max-old-space-size=8192`, runs as **root**,
4 CPUs, 16 GiB. **A host probe that measures a heap limit runs under `env -u NODE_OPTIONS`**
(`echo "$NODE_OPTIONS"` first); a container does **not** inherit it (D6 printed `(unset)`).
`docker run` runs get `--memory N --memory-swap N` (swap off: the sandbox's swap was not
checked). **Ports reserved for 4.11: 3689 to 3692** (all four answered `000` to `curl` on
2026-12-23, as did 3671 and 3672): **3689** the local order server of Lab A's demo, **3690** the
local diagnostics endpoint of Lab B's demo (the wiring check), **3691** the published port of the
container demo (`-p 127.0.0.1:3691:3000`), **3692** the cluster demo; the endpoint default stays
3672, the order server default 3671; every server in an example or test listens on `127.0.0.1`
and port 0 (a spawn test reads the port from the child's one JSON line; **no test uses a fixed
port**; the 4.10 review's `freePort()` pattern where a fixed port is needed). `kill` is used only to
**send** a signal (`TERM`, `INT`, `KILL`, `0`) to a pid a script started with `&` and `$!`
**directly** (not behind `timeout`: 4.9 plan), or to stop the daemon **it** started; never `pkill`;
no bare `wait` (`wait $pid` of a child the script started is allowed); every script runs under
`timeout` as a whole. A test that spawns a child sets `{ timeout: 30_000 }`, kills the child in
`t.after()` and asserts it is gone. Artifacts and temp folders: `mktemp -d`, removed in `finally`.
**Test baseline of `acme-orders`: 519** (`npm test`: 519 pass, 0 fail) and **`node --test
server/test/` 213** (both re-run 2026-12-23 in the real tree, `git status` clean after,
Node.js 26.14.0 after `source /opt/nvm/nvm.sh && nvm use 26`). `acme-orders` gains **no new
dependency**; `package-lock.json` unchanged.

## Verified facts already in hand

Every item was run on **2026-12-23**, Node.js 26.14.0, in `.../scratchpad/p411` (scripts
`sig.mjs`, `mem.mjs`, `grow.mjs`, `heapgrow.mjs`, `zomb.mjs`, `hc/`, `close1.mts`, `sigexit.sh`)
and `.../scratchpad/docs411` (`q.mjs`, a walker over the full `.json` pages). **None of this is
book text**: each section writer re-runs the item into a saved file under `examples/4.11/` and
replaces any number that differs. **Plan facts are leads, not results.** D1 to D17 above are the
container facts.

1. **Exit status of a signalled process** (4.11.2; `sigexit.sh`). A script with a 1 s interval and
   **no** `SIGTERM` listener, `kill -TERM` from bash: `$?` **143**; with `process.once('SIGTERM',
   () => { process.exitCode = 0; clearInterval(t) })`: `$?` **0** and the log `up`, `term`;
   `kill -KILL`: `$?` **137** (bash printed `Killed`); `child_process.spawn` of the first script
   then `child.kill('SIGTERM')`: the `'exit'` event had `code null, signal 'SIGTERM'` (**the 143
   exists only in a shell**: 128 plus 15; the process was killed by the signal and had no exit
   code). Docs (`process` "Exit codes"): ">128 Signal Exits: If Node.js receives a fatal signal
   such as SIGKILL or SIGHUP, then its exit code will be 128 plus the value of the signal code"
   (example SIGABRT 6 -> 134). Docs (Signal events): "'SIGTERM' and 'SIGINT' have default handlers
   on non-Windows platforms that reset the terminal mode before exiting with code 128 + signal
   number. If one of these signals has a listener installed, its default behavior will be removed.
   Signal events are emitted asynchronously, so Node.js may exit before the listener is called if
   the event loop is otherwise empty"; "'SIGKILL' cannot have a listener installed"; "Signals are
   not available on Worker threads"; `SIGUSR1` is reserved for the debugger (4.10.10).
   **Print the docs sentences, then the runs; the 143 against the `null`/`SIGTERM` pair is the
   lesson.**
2. **`server.close()` against idle, in-flight and kept-alive connections** (4.11.3; `close1.mts`,
   a warm keep-alive socket, one 400 ms request in flight, `close()` called at 100 ms): `listening`
   false at once, the in-flight request **completed** (`slow done`), the `close` callback ran
   **after** it (about 300 ms later), and **a new request on the reused keep-alive socket was
   answered** (`new request after close(): answered: fast`, printed once: *a lead*: a client that
   still holds a connection can send one more request while the server "closed"; the cure to test
   is `Connection: close` on responses while draining and `closeIdleConnections()` after the last
   in-flight response; the writer runs both and a second timing with `closeAllConnections()`).
   Docs (`http`): `server.close` "Stops the server from accepting new connections and closes all
   connections connected to this server which are not sending a request or waiting for a
   response" (**changed v19.0.0: closes idle connections before returning**);
   `closeIdleConnections` "there's no need for calling this method in conjunction with
   `server.close` to reap keep-alive connections ... calling this *after* `server.close` is
   recommended"; `closeAllConnections` "a forceful way of closing all connections and should be
   used with caution ... calling this *after* `server.close` is recommended" (**both added
   v18.2.0**; neither destroys sockets upgraded to another protocol); `net` `server.close`
   "keeps existing connections ... the server is finally closed when all connections are ended and
   the server emits 'close'; the callback is called with an `Error` if the server was not open".
   `headersTimeout`'s default is "the minimum between `requestTimeout` or 60000" (4.7.6 owns it).
3. **Cluster stop** (4.11.5). Docs (`cluster`): `worker.disconnect()` "In a worker, this function
   will close all servers, wait for the 'close' event on those servers, and then disconnect the
   IPC channel. In the primary, an internal message is sent ... Causes `.exitedAfterDisconnect` to
   be set ... client connections are not automatically closed by workers, and disconnect does not
   wait for them ... it may be useful to implement a timeout, killing a worker if the 'disconnect'
   event has not been emitted after some time"; `cluster.disconnect([callback])` "Calls
   `.disconnect()` on each worker"; `worker.kill([signal])` "kills the worker process without
   waiting for a graceful disconnect". 4.9.12's box says "after SIGTERM to the primary no worker
   was left (observed, not in the docs)": **4.11.5 explains it as an inference (the workers lose
   their IPC channel), after one run of the old `serve-cluster.mts` is described, not edited**.
   *Lead to decide by run*: the plan's design (primary: `stop()` of `runPrimary`, then
   `worker.process.kill('SIGTERM')` to each worker, wait for `exit`, `SIGKILL` at the deadline)
   against `worker.disconnect()`; **the writer runs both with a slow upload in flight and a
   kept-alive socket, prints exit codes, `exitedAfterDisconnect` and times, and keeps the one that
   loses no request** (this plan's choice is the signal, so that **one** shutdown path serves a
   lone process, a worker and `docker stop`; if `disconnect()` wins, the plan's `cluster-stop.mts`
   changes, the tests do not).
4. **`docker stop`** (D1 to D4, D16). The default grace period is **10 s** (D16: 10.16 s);
   `-t 5` was 5.14 s. A PID 1 with no listener ignores SIGTERM (the kernel gives PID 1 no default
   action: **a Linux fact the docs of Node.js do not state; the writer says "observed" and
   names `man 7 signal` as the page to verify, not fetched: man7.org is blocked**).
5. **A signal listener runs outside the request's context** (4.11.2; the 4.6.8 promise:
   "Chapter 4.11 registers `process.once("SIGTERM")`, an emitter listener, so the rule above
   applies"). *Lead, not run*: `getContext()` inside a `process.once('SIGTERM', ...)` listener
   returns `undefined`; the writer runs it with a plain `AsyncLocalStorage` (no import of
   `acme-orders`) while a request is in flight, and says shutdown logs carry **no request id** and
   why that is right (the shutdown belongs to the process, not to a request).
6. **`flush()` before exit** (4.11.4; 4.8.9 and 4.8.11). 4.8.9 measured 496 of 20,000 lines
   delivered by `process.exit` to a pipe; **cited, not re-measured**. The lab's coordinator
   awaits `log.flush()` as its last step and only then calls `exit`; a test with a sink that
   settles after 20 ms asserts the flush step finished **before** the recorded `exit` call.
7. **Docs `--max-old-space-size-percentage`** (4.11.8). "Sets the maximum memory size of V8's old
   memory section as a percentage of available system memory. This flag takes precedence over
   `--max-old-space-size` when both are specified. The `percentage` parameter must be a number
   greater than 0 and up to 100"; **no `added` version in the v26 page (meta empty: said)**;
   `NODE_OPTIONS=--max-old-space-size-percentage=75` is **accepted** (D8, 396 MiB at 512 MiB:
   *observed*; the docs' `NODE_OPTIONS` allow-list was **not read: the writer reads it** before
   saying the flag is "allowed in NODE_OPTIONS"). `--max-old-space-size=SIZE`: "As memory
   consumption approaches the limit, V8 will spend more time on garbage collection in an effort
   to free unused memory"; example "On a machine with 2 GiB of memory, consider setting this to
   1536". `process.constrainedMemory()` "Gets the amount of memory available to the process (in
   bytes) based on limits imposed by the OS. If there is no such constraint, or the constraint is
   unknown, `0` is returned" (stable v24.0.0 and v22.16.0); `availableMemory()` (v22.0.0 and
   v20.13.0, stable v24.0.0 and v22.16.0). **Both docs entries link `docs.libuv.org`: blocked,
   not read: say so.**
8. **A flag per process multiplies in a cluster** (4.11.8). *Lead, not run*: `cluster.fork()`
   passes `process.execArgv` to a worker (docs of `cluster.setupPrimary`: `execArgv` "List of
   string arguments passed to the Node.js executable. Default: `process.execArgv`": **read the
   entry**), so `--max-old-space-size-percentage=75` gives **each** worker 75% of the container
   limit while **one cgroup counts the whole tree**: the writer runs `--memory 256m` with two
   workers and prints each worker's `heap_size_limit` (their sum exceeds the limit) and the 4.9.10
   baselines (worker 76 to 77 MiB with a server) **cited, not re-measured**; the rule is "limit
   times fraction divided by processes", stated as arithmetic.
9. **`process.availableMemory()` and `os.totalmem()` inside a container** (4.11.8): D6/D7 show
   `constrainedMemory()` and `availableMemory()` follow the cgroup; `os.totalmem()` was **not
   run** (lead: it prints the host's; the writer runs one line in a 256 MiB container).
10. **`HEALTHCHECK` options** (4.11.9; D14). The options `--interval`, `--timeout`, `--start-period`,
    `--retries` were accepted and behaved as named (`starting`, `healthy`, `unhealthy`, `FailingStreak`);
    `--start-interval` and `docker run --health-*` flags were **not run**; **docs.docker.com is
    blocked: the Dockerfile reference is not read; every option other than the four run is "not
    run, verify at the Dockerfile reference"**. An exec-form `CMD ["node","-e","fetch(...)"]` check
    needs no `curl` in the slim image (it has none: 3.11.3 saw no `ps` either: the writer checks
    `docker run --rm IMG which curl`).
11. **Kubernetes probe YAML** (4.11.10). **Not run and not verified against the Kubernetes
    documentation (blocked)**. The writer shows `startupProbe`, `livenessProbe`, `readinessProbe`
    (`httpGet.path/port`, `periodSeconds`, `timeoutSeconds`, `failureThreshold`,
    `initialDelaySeconds`), `terminationGracePeriodSeconds` and a `preStop` sleep as **recalled
    field names** in a `::: version` callout that says exactly that and names the page to verify
    (`kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/`
    and `.../concepts/workloads/pods/pod-lifecycle/`: **both answered 403 from the proxy on
    2026-12-23**). `yq` (installed) and `python3 -c 'import yaml'` (PyYAML 6.0.3) parse the file;
    the probe prints the parsed probe paths and numbers: **syntax, not schema**.
12. **What Next.js does on SIGTERM** (4.11.9, closes the Part plan's "Graceful shutdown and `next
    start`" item without a new run). Read from the installed package, **not run again**:
    `acme-orders/web-next/node_modules/next/dist/server/lib/start-server.js` (`next` **16.4.6**,
    lines about 304 to 380): a `cleanup(signal)` runs once (a `cleanupStarted` flag), calls
    `server.close()`, waits for the callback, closes `nextServer`, flushes traces, then
    **`process.exit(143)` for SIGTERM and `130` for SIGINT**; registered with `process.on('SIGINT'
    | 'SIGTERM', cleanup)` unless `NEXT_MANUAL_SIG_HANDLE` is set. **That is why 3.11.3's `next start`
    as PID 1 ended `docker stop` in 0.2 s with 143: it has a handler** (an inference from the
    source and the 3.11 run; the two agree). It exits 143 although it drained: **the exit code
    after a handled SIGTERM is a choice** (the lab exits 0; the writer says why both exist).
13. **Existing server pieces the labs rely on** (inspected 2026-12-23, all true): `createOrderServer`
    (`http-server.mts`) has routes `/health` (GET `{ status: "ok" }`, the 4.7.11 route),
    `/orders`, `/orders/:ref`, `/orders/export` (a `pipeline(exportLines(), res)` stream) and
    returns an `http.Server`; `listen(server, port, host)` resolves the bound port;
    **`startWorker(env)` (`cluster/worker-main.mts`) builds the server and returns nothing** (the
    handle is lost: Lab B needs its own wiring: deviation 3); `runPrimary(...)` returns `stop`
    (no more restarts, pending ones cancelled, listener removed) and has `ClusterLike`
    (`fork`, `on`/`off` `"exit"`); the restart policy answers `leave` for an exit after
    `disconnect()` (`exitedAfterDisconnect`); `bin/serve.mts`, `bin/serve-cluster.mts` and
    `bin/serve-diag.mts` each say "No shutdown handling: see Chapter 4.11"; `createLogger(...).flush()`
    returns a promise that settles when every line handed to the sink is written (4.8.11);
    `installProcessHandlers` returns a remover; `createMemorySampler(...).stop()`, `startLoopProbe()
    .stop()`, `startDiagServer(...)` returning `{ server, port }`; `loadConfig`/`ConfigError`
    (zod 4.6.7, `limit(min, max)` digits-only helper **not exported**, `config.test.mts`
    `deepEqual`s the whole `loadConfig` result: a closed 4.8 test: deviation 2); `API_TOKEN` is
    required (a secret, no default); `EXIT_CONFIG` 2, `EXIT_FAILURE` 1; the repo's `tsconfig.json`
    has `erasableSyntaxOnly` (no parameter properties); `server/tsconfig.json` includes `src`,
    `test`, `bin`; `npm test` runs through `tsx` with `--disable-warning=ExperimentalWarning`,
    `node --test server/test/` runs natively; the core is imported as `"acme-orders"`
    (self-reference to `src/index.mts`), so **an image needs `package.json` and `src/`** (D15).
14. **Docs read** (2026-12-23, full `.json` pages of `https://nodejs.org/docs/latest-v26.x/api/`,
    HTTP 200 each, **not through a summariser**: `http` 300,032 bytes, `net` 189,123, `process`
    228,395, `cli` 267,480, `cluster` 52,489, `child_process` 167,879, `events` 138,720, `v8`
    112,896, `os` 55,925): entries **read** in the probe session: `http` `server.close`,
    `closeIdleConnections`, `closeAllConnections`, `headersTimeout`; `net` `server.close`;
    `process` Signal events, `process.kill`, `'beforeExit'`, Exit codes, `constrainedMemory`,
    `availableMemory`, `finalization.registerBeforeExit` (Stability 1.2, not used); `cli`
    `--max-old-space-size`, `--max-old-space-size-percentage`, `--disable-sigusr1` (v23.7.0 and
    v22.14.0, stable v24.8.0 and v22.20.0), `--process-timeout` and `--report-on-process-timeout`
    (v26.11.0, Stability 1.1), `--watch-kill-signal`, `--heapsnapshot-signal`; `cluster`
    `disconnect`, `worker.disconnect`, `worker.kill`. **Fetched, not yet read beyond a search**:
    `child_process` (`subprocess.kill`, signal semantics), `events` (`process` is an emitter),
    `os` (`totalmem`, `constants.signals`). The writer re-fetches (`curl -s -m 60 -o X.json
    https://nodejs.org/docs/latest-v26.x/api/X.json`) and reads the entry it quotes.
    **Blocked (HTTP 403 from the proxy)**: `docs.docker.com`, `kubernetes.io`, `man7.org`,
    `github.com` (so **tini's repository is not read**: `docker-init` is described from
    `docker info` (`Init Binary: docker-init`) and the run, "tini" is named as the common
    implementation and **not verified**), `docs.libuv.org`, `nextjs.org`, `web.dev`,
    `rfc-editor.org`. **Reachable**: nodejs.org docs and guides, MDN (the 503 and `Connection`
    header pages answered 200; the writer reads before linking).

## Sections (16)

Sixteen sections, the anatomy of 4.7 to 4.10 (**one why, nine core, two labs, clinic, exercises, one
questions file, one answers file**): files `4.11.01` to `4.11.16`.

| # | Section | File | Anatomy item | Words | Ceiling |
| --- | --- | --- | --- | --- | --- |
| 1 | Why this matters, objectives, prerequisites | 4.11.01-why-this-matters.md | 1, 2 | 150 | 162 |
| 2 | Signals and exit codes: how a process is told to stop | 4.11.02-signals-exit-codes.md | 3 | 340 | 368 |
| 3 | Draining one HTTP server: `close`, idle, in-flight and kept-alive | 4.11.03-draining-http.md | 3 | 370 | 400 |
| 4 | The shutdown order, one timeout and a second signal | 4.11.04-shutdown-order.md | 3 | 400 | 432 |
| 5 | Stopping a tree: cluster workers and the restart policy | 4.11.05-stopping-cluster.md | 3 | 330 | 357 |
| 6 | Liveness, readiness and startup: what a probe may ask | 4.11.06-probes.md | 3 | 370 | 400 |
| 7 | PID 1, init processes and zombies | 4.11.07-pid1-init.md | 3 | 320 | 346 |
| 8 | Memory in a container: the heap flag, the limit and the OOM kill | 4.11.08-container-memory.md | 3 | 340 | 368 |
| 9 | The image and `HEALTHCHECK`: what the container says about itself | 4.11.09-image-healthcheck.md | 3 | 250 | 270 |
| 10 | Orchestrator probes and nested timeouts: what the platform adds | 4.11.10-orchestrator-timeouts.md | 3 | 260 | 281 |
| 11 | Guided lab A: the shutdown coordinator, the drain and the probes | 4.11.11-lab-shutdown-probes.md | 4 | 350 | 378 |
| 12 | Guided lab B: one entry point, a cluster stop and a container | 4.11.12-lab-entry-container.md | 4 | 370 | 400 |
| 13 | Common mistakes and debugging clinic | 4.11.13-common-mistakes.md | 5 | 240 | 260 |
| 14 | Exercises (6) | 4.11.14-exercises.md | 6 | 130 | 141 |
| 15 | Interview (10) and quiz (9) | 4.11.15-interview-quiz.md | 7, 8 | 280 | 303 |
| 16 | Summary, cheat sheet, answer key | 4.11.16-summary-answer-key.md | 9, 10 | 1,400 | 1,512 |

Total **5,900** prose words (headings count): **1,100 under the 7,000 cap on purpose**,
**600 to 900 reserved for the fix pass** (a 4.9 review added 712; the 4.10 fix pass ended at
6,649 from a planned 5,990): the plan therefore **plans the chapter at 5,900 and the answer key at
1,400** (4.9 planned the key at 1,050 and it ran 1,494; 4.10 planned 1,400 and wrote 1,381). The
chapter must land **at or below 6,000 before review and at or below 6,950 after it**. If the key's
prose would pass **1,600**, its writer reports before writing more. Section ceilings are +8% of
the target (sum 6,378); **writers land on target, not on ceiling**. Shape as 4.1 to 4.10: nine
core sections (2 to 10), two labs, clinic, exercises, one questions file, one answers file; **all
sixteen files are generated** from committed templates as 4.9 and 4.10 did (see Notes).

**Trim order** if the chapter lands over 6,800 after the writers return (never merge a core
section away; each teaches one idea): (1) 4.11.8's cgroup-version sentence and the `os.totalmem`
line (keep D6 and D11 to D13); (2) 4.11.10's Kubernetes paragraph to the YAML plus the one
`::: version` callout (keep the nested-timeouts rule); (3) 4.11.5's `worker.disconnect()` run
(keep the docs sentence and the chosen design); (4) 4.11.7's shell-form `CMD` run (keep D3 to D5);
(5) 4.11.3's `closeAllConnections` timing run (keep the sentence); (6) 4.11.2's `spawn`
`code null signal` run (keep the shell table).

**Deviation 1**: nine core sections cover the Part plan's single row for 4.11 (shutdown 3,
probes 1, PID 1 and memory 2, the image and the orchestrator 2, plus the cluster stop). **The
image and the orchestrator are two sections** (4.11.9: what the container says about itself;
4.11.10: what the platform adds and how the timeouts nest) because the second rests on YAML that is
**parsed, not run**, and that caveat must not leak into the first, which is all run.

### Section detail

Each core section follows the nine teaching steps of course/style-guide.md section 2; a step that
does not apply gets one sentence. Examples live in `examples/4.11/` (small, run with `node
file.mts` from the repository root, type-checked by `npm run typecheck:examples` after the writer
of 4.11.1 checks that `**/*.mts` covers the folder, **no import of `acme-orders`**: a cut copy
such as `examples/4.11/shutdown-cut.mts` stands in where a section needs the coordinator), each
with a saved `*-output.txt` (and `-output-run1.txt` where a number varies), a pasted `text` block
equal to the saved file line for line, `check-blocks.mjs` mapping every block to a file, and one
`probe-*.sh` per section that runs its examples twice. **Every prose pointer to a printed command
or output is followed by its block** (the 4.6.3 to 4.10 lesson). Every example that opens a
server uses port 0 (or a reserved port named in its header), closes everything and kills every
child in `finally`, writes artifacts only into `mktemp -d`, and runs under `timeout`; **no example
may hang, leave a child, a container, an image or a file behind**: each probe ends with `pgrep -f
'^[^ ]*node .*examples/4.11/'` printing nothing (the strict pattern of the 4.10 review F-7),
`docker ps -a` and `docker images` listings of what **it** made (empty), and `ls` of its temp
folder printing "removed", all saved. **Docker examples** run through `examples/4.11/docker-lib.sh`
(the daemon rules above). Samples (`*-samples.txt`, ranges by `samples.mjs`) name every number that
varies: stop durations, `Health.Log` timestamps, heap limits per machine.

1. **Why this matters, objectives, prerequisites** (150). Scenario: Acme Orders runs in a
   container; a deploy sends SIGTERM; for ten seconds nothing happens, then exit 137 and two
   customers whose orders were mid-upload get a reset; an hour later the orchestrator restarts a
   healthy pod because its health route called the database. Eight questions, each run later: what
   do SIGTERM, SIGINT and SIGKILL do and what are 143 and 137 (4.11.2); what does `close()` do to
   the connection that is mid-request (4.11.3); in what order do I stop things and what is the
   deadline (4.11.4); how do I stop workers (4.11.5); what do liveness, readiness and startup ask
   (4.11.6); why did `docker stop` take ten seconds (4.11.7); what does the heap flag not know
   about the container (4.11.8); what do the image and the orchestrator add (4.11.9 and 4.11.10). Six
   objectives (write a handler that drains and exits; order the steps and give each a budget; keep
   liveness free of dependencies; explain 137 against 143 against 0; size the heap flag from the
   container limit; prove each with a test). `::: version` box: Node.js 26.14.0, Docker 29.9.3,
   `node:26.14.0-bookworm-slim` with its digest (versions.md), TypeScript 6.0.3, `@types/node`
   26.6.6; **cgroup v1** said once. Prerequisites: 4.7.7, 4.8.10 and 4.8.11, 4.9.8, 3.11.3,
   3.7.10 as links. Words 150.
2. **Signals and exit codes** (340). Intuition: a signal is a tap on the shoulder that you may
   answer or ignore, except SIGKILL, which is the door being closed. Defines **signal handling
   (SIGTERM, SIGINT)** and **signal exit code (143, 137)** (the 4.9.6 row `signal (sent by kill)`
   is **relied on**). Runs `examples/4.11/signal-exit.sh` (fact 1: bash `$?` 143, 0, 137; the
   `spawn` `code null signal SIGTERM`), `examples/4.11/signal-listener.mts` (`process.once` and
   `process.on`, two signals, what `process.exitCode = 0` plus a cleared timer does against
   `process.exit()`; `'beforeExit'` named; the "Node.js may exit before the listener is called if
   the loop is empty" sentence quoted), the **request-context** run (fact 5) and the one-line
   `process.kill(process.pid, 'SIGTERM')` self-signal the 4.6 and docs examples use. Says: the
   handler **decides** the exit code (0, 143 via a re-raise, 1); SIGINT is Ctrl-C, SIGTERM is
   what supervisors send, SIGHUP and SIGUSR1/2 named (4.10.10 owns the last two); the 4.5.5 SIGKILL
   run is cited (no `finally`). Signals are not available on worker threads (docs). Windows is
   named. Common mistake: a handler that logs and never exits (the process ignores the stop until
   the deadline). Trade-off: exit 0 against 143 after a handled SIGTERM (Next.js does 143: fact
   12). Not run: Windows, `SIGHUP`.
3. **Draining one HTTP server** (370). Intuition: closing a restaurant: lock the door, let seated
   guests finish, ask the ones who only sit to leave. Defines **draining** (the state between
   "stop accepting" and "everything finished"; also the lab's `drainServer`). Runs `drain-http.mts`
   (fact 2: `close()` with an idle keep-alive socket, one in-flight request, the callback time,
   the reused-socket request, `closeIdleConnections()` after `close()`, `closeAllConnections()` at
   a deadline making the in-flight client see a reset, **a streaming export response torn down**
   (4.4 `pipeline`)) and `drain-connection-close.mts` (`Connection: close` on responses while
   draining: the kept-alive client reconnects elsewhere; the header is HTTP/1.1 (read on MDN,
   reachable)). Says: `server.close()` since v19 closes idle connections (docs), so the keep-alive
   idle case is **not** the trap; the trap is the connection that goes idle **after** `close()`
   and the one that never finishes: a deadline is mandatory. Server timeouts (4.7.6) are a
   shutdown ceiling (`requestTimeout` 300 s default is far above any grace period). Cross-reference
   4.7.7 (exercise 6 ran the late-idle case). Not run: HTTP/2 and upgraded sockets (docs: neither
   is destroyed by `closeAllConnections`), TLS. Mistake: `server.close()` and `process.exit()` on
   the next line (the in-flight response is cut).
4. **The shutdown order, one timeout and a second signal** (400). Intuition: closing a
   workshop: stop taking orders, finish the jobs on the bench, put tools away, turn off the
   lights, **in that order, with a clock on the door**. Defines **graceful shutdown**, **shutdown
   order** and **shutdown timeout**. Runs `shutdown-order.mts` (a 30-line cut copy of the lab's
   coordinator with an injected clock: steps run in order, a failing step does not stop the next,
   the timeout names the step that was still running, the `AbortSignal` the steps receive aborts at
   the deadline (1.7.5), the second signal forces exit at once, exit code 0 clean / 1 failed or
   forced), and `shutdown-lines-lost.mts` (a sink that settles late: exit before `flush()` loses
   the last line, after it keeps it: a **small** re-run of 4.8.9's shape, **not** its 20,000-line
   measurement). Order for the Acme server, justified by what each step needs: (1) mark not
   ready, (2) wait `READINESS_GRACE_MS` so the balancer notices, (3) stop the diagnostics
   endpoint and sampler (they need nothing from the order server), (4) drain the order server
   (stop accepting, close idle, wait for in-flight, force at the deadline), (5) close the data store
   (**4.5's `FileStore` has `close()`: read it; if it has none the step is "nothing to close" and
   the section says so**) and a worker pool if one exists (4.2: named, the order server has none),
   (6) `flush()` the logger, (7) exit. Says: **the timeout is for the whole shutdown, not per
   step** (a per-step budget cannot nest), a step may take the `AbortSignal`; **`process.exit`
   inside a step is wrong** (it skips the rest). `getActiveResourcesInfo()` (4.5.3, 4.10.8) is
   printed in the forced-exit log line: **what kept the process alive** (run). Cross-reference
   4.8.10 (`installProcessHandlers`: a crash during shutdown logs once). Mistakes: two
   `process.once('SIGTERM')` handlers racing; shutdown that waits forever on a keep-alive
   connection. Trade-off: one global timeout against per-step budgets.
5. **Stopping a tree: cluster workers and the restart policy** (330). Intuition: a foreman
   telling the crew to finish and go home; if the foreman simply leaves, the crew is locked out
   mid-job. Runs `cluster-stop.mts` (plain `node:cluster`, no import of `acme-orders`: a primary
   that on SIGTERM stops restarting, signals each worker, waits for `exit`, `SIGKILL` at the
   deadline; the printed `exitedAfterDisconnect` and exit codes; **why the restart policy must be
   stopped first** (4.9.8's `stop()`): without it every stopped worker is "an unplanned exit" and
   comes back) and `cluster-disconnect.mts` (fact 3's comparison, **decided by the run**). The
   4.9.12 observation (no worker left after SIGTERM to the primary) is explained as an inference
   (the IPC channel closed) and the cost named: **in-flight requests of every worker are cut**
   (run with one slow upload). `docker stop` signals **PID 1 only** (here the primary): the
   workers get nothing unless the primary forwards (run: Ctrl-C reaches the whole foreground
   process group, `docker stop` does not: **say "observed in a container" only if the container
   run is made; otherwise "named, not run"**). Cross-reference 4.9.8 (`give-up` and the exit code
   for a supervisor: 4.9.8's "decision to a supervisor (Chapter 4.11)" is paid here: **exit 1 on
   a crash loop makes the orchestrator's restart policy the next supervisor**: one sentence, the
   policy named, not run). Mistake: restarting workers during shutdown. Not run: `cluster.disconnect()`
   on a primary with a pool; sticky sessions.
6. **Liveness, readiness and startup: what a probe may ask** (370). Intuition: a hospital:
   *liveness* asks "is the patient alive?" (if not, restart), *readiness* asks "can the patient
   see visitors now?" (if not, stop sending visitors, **do not** restart), *startup* asks "has
   the patient woken up from the operation yet?" (do not ask the other two until it has). Defines
   **liveness probe**, **readiness probe**, **startup probe** (3.7.10's `health route` and 4.7.11's
   `/health` are **relied on**, not redefined). Runs `probe-states.mts` (a plain server in three
   phases: starting (`/livez` 200, `/readyz` 503 with reasons), ready (both 200), draining
   (`/livez` 200, `/readyz` 503, `Connection: close`) with the status lines printed), and
   `probe-dependency-trap.mts` (a liveness route that calls a failing "database": the supervisor's
   rule "restart after N failures" turns one outage into a restart loop; the run prints the restart
   count of a stub supervisor; the **readiness** version takes the instance out of rotation and
   restarts nothing). What each **may** check: liveness: only that the event loop answers (the
   route itself is the test; **no dependency**); readiness: things this instance needs to serve
   (started, not draining, the data directory writable, optionally loop delay under a bound from
   `LoopProbe`); startup: that boot finished. What each **must not** do: liveness never calls a
   dependency; no probe triggers work, a snapshot (4.10's consequence: **the diagnostics endpoint
   is not a probe**), or writes; none returns 200 with a body that says `"status":"down"` (3.11.5:
   the supervisor reads the **status code**). 4.10.13's loop gap of a snapshot (1.7 to 2.3 s,
   **cited from 4.10.13, not re-measured**) is the reason a liveness `timeout` must exceed the
   longest stall you allow, and 4.10.10's "take the node out of rotation first" is **readiness**
   (one sentence). 3.11.5's Next.js `register` failure (`/api/health` 500 while the process lived)
   is the "act on the 500" case (paid). Mistakes: one route for both; a readiness check that
   fails during a deploy of the dependency and takes **all** instances out (a cascade; named).
   Not run: gRPC, TCP and `exec` probes; a real balancer (9.3).
7. **PID 1, init processes and zombies** (320). Intuition: the first employee of a company has
   duties nobody else has: nobody can fire them by default, and they must answer for every orphan.
   Defines **PID 1**, **init process (`docker run --init`)** and **zombie reaping** (the 4.9.6
   row `zombie process` is **relied on**). Runs `examples/4.11/pid1.sh` (**D1 to D5**,
   `docker-lib.sh`: handler or none × `--init` or none, exit codes and `docker stop` seconds as
   *samples*, the zombie count; `/proc/1/cmdline` printed), and one **shell-form against
   exec-form** `CMD` run (*lead*: with `CMD node x.mjs` the container's PID 1 is `/bin/sh -c ...`;
   the writer runs both and prints what `/proc/1/cmdline` shows and what `docker stop` does,
   **claiming only what the run shows**; and `npm start` as PID 1: **named, run only if cheap**).
   Says: Linux gives PID 1 no default signal action, so a Node.js PID 1 with no listener ignores
   SIGTERM until SIGKILL (D3: 5.14 s, 137), **a handler fixes it** (D1) and `--init` fixes it for
   code without one (D4), and **`--init` also reaps zombies** (D5); Node.js does not reap arbitrary
   adopted children (observed D5; **the reason is an inference: the writer says so**). `docker
   run --init` inserts `/sbin/docker-init` (`docker info`'s `Init Binary`); "tini" is the common
   implementation (**not verified: github.com blocked**). The sandbox's own PID 1 is
   `process_api` (4.9.6 said it reaped slowly: **not repeated**). Mistake: `CMD npm start`;
   a handler that works under `docker run` and not under a shell wrapper. Not run: an init in
   Kubernetes (`shareProcessNamespace`, a pause container: named at most).
8. **Memory in a container: the heap flag, the limit and the OOM kill** (340). Intuition: a hotel
   room has a size set by the hotel (the cgroup) and a cupboard you chose (the V8 heap flag): the
   cupboard must fit **with** the guests' luggage (`Buffer`s, native memory, other processes).
   Defines **container memory limit (cgroup)**, **`--max-old-space-size-percentage`** and **OOM
   kill (exit 137)** (the 4.10.2 row `heap limit and out-of-memory (--max-old-space-size)` is
   **relied on**, not edited; the 4.10 "+96 MiB" is **that machine's**). Runs `container-memory.sh`
   (D6 to D10: `constrainedMemory`, `availableMemory`, `heap_size_limit` for default, flag and
   percentage at 256 m, 512 m and 1 g; **docs against run printed both** for `constrainedMemory`
   with no limit and for "available system memory"), the three kills (D11 to D13: a `Buffer`
   grower, a heap grower with the flag above the limit, a heap grower with the flag below it: **two
   different crashes with two different codes**: 137 with `OOMKilled=true` and no message, and V8's
   own FATAL message with 139 and `OOMKilled=false` (the 139 against 4.10.2's 134 is flagged as a
   lead)), and the cluster multiplication (fact 8). Rule stated as arithmetic: **heap flag =
   (limit - non-heap budget) / processes**, and the book's 4.9.10 per-worker baselines are the
   non-heap budget **cited**; a sound starting point is a percentage below the limit (the run
   used 75), **measured not assumed**. `docker inspect` `OOMKilled` is the only place the kill is
   named (the process sees only SIGKILL: said). `--memory-swap` named. cgroup v1 said once; cgroup
   v2 not run. Mistakes: setting the flag above the limit (D12); no limit at all. Not run:
   `--max-semi-space-size`, a Kubernetes `limits.memory`/OOM event (named).
9. **The image and `HEALTHCHECK`: what the container says about itself** (250). Intuition: the
   label on a shipping container: what is inside, who may open it, how to tell it is alive.
   Defines **`HEALTHCHECK` (Dockerfile)** (3.11.3's image, container, layer, `ARG` and `.dockerignore`
   rows are **relied on**). Shows the lab's Dockerfile (the 3.11.3 pattern: pinned tag **and
   digest** from versions.md, `ARG BASE_IMAGE`, `npm ci --omit=dev` in a `deps` stage, `USER node`,
   exec-form `CMD` (the PID 1 rule of 4.11.7), the memory flag of 4.11.8, `HEALTHCHECK` on `/livez`
   with an exec-form `node -e fetch(...)` because the slim image has no `curl` (L22); its
   `.dockerignore` is `server/Dockerfile.dockerignore`, the BuildKit per-file form, **verified by
   the build, not by the docs: docs.docker.com is blocked**) and runs `healthcheck.sh` (D14: the
   four options, the `Health` states over time, `State.Status` still `running`: **Docker
   reports, it does not heal**). Why `/livez` and not `/readyz` for `HEALTHCHECK` (a readiness flip
   during a drain would mark the container unhealthy: harmless in plain Docker, a replacement
   trigger elsewhere: **named, not run**). **Pays 3.11.3's 143**: reads `start-server.js` (fact
   12; **read, not run**): Next.js has a SIGTERM handler that drains and exits 143, which is why
   `next start` as PID 1 stopped in 0.2 s. Mistakes: `latest` tag; shell-form `CMD`; a check that
   needs a tool the image lacks; root user. Not run: `--start-interval`, `docker run --health-*`,
   Compose, scanning, signing.
10. **Orchestrator probes and nested timeouts: what the platform adds** (260). Intuition: the
    airport: the gate agent (probe) decides who boards and when the flight is called off, and every
    deadline is nested inside the next (boarding inside check-in inside the timetable). Defines
    **Kubernetes probe fields** and **termination grace period (nested timeouts)**. Shows
    `deploy/pod.yaml` (**shown, parsed for syntax with `yq` and PyYAML, not run, not
    schema-checked**; fact 11; the `::: version` callout says the field names are recalled and
    names the two pages to verify, both 403 from here): the startup probe (budget = period times
    failure threshold, protects a slow boot from liveness), the liveness probe (`/livez`, a
    `timeout` longer than the longest stall you allow: 4.10.13's gap, cited), the readiness probe
    (`/readyz`), `terminationGracePeriodSeconds` and a `preStop` sleep. **The nested-timeouts rule**
    (one `text` figure in the 4.10 style, **numbers from the lab's defaults**):
    `terminationGracePeriodSeconds` > `preStop` sleep + `READINESS_GRACE_MS` + `SHUTDOWN_TIMEOUT_MS` +
    a margin, and `SHUTDOWN_TIMEOUT_MS` > the longest request the service promises to finish
    (`REQUEST_TIMEOUT_MS` of 4.7.6 caps it); Lab B's test ties the YAML number to the config
    defaults. A proxy in front (4.7.6's "Chapter 4.11" sentence, paid): its idle-connection timeout
    must be **longer** than the server's `keepAliveTimeout`, or it reuses a connection the server
    just closed (**a well-known rule, not run, not verified here: said**). A container runtime's
    `restart` policy and the exit codes of 4.9.8's give-up: one sentence, not run. Mistakes: a
    grace period shorter than the shutdown timeout (the kill lands mid-drain); a probe on a route
    that needs a dependency. Not run: a real cluster, `preStop`, a balancer (Chapter 9.3).
11. **Guided lab A: the shutdown coordinator, the drain and the probes** (350). See "Lab".
    Steps: config (`loadShutdownConfig`), `drainServer`, `createHealth` and `withProbes`,
    `createShutdown`, the spawn tests. Ends with `probe-lab-a.sh`: **a demo on port 3689** (a
    slow upload in flight, SIGTERM, `/readyz` 503, the upload finishes, exit 0, the log order),
    the test counts, the mutant run; "what was not tested" and a trade-off paragraph.
12. **Guided lab B: one entry point, a cluster stop and a container** (370). See "Lab". Steps:
    `startApp` (wiring and the shutdown steps), `stopCluster`, `bin/serve-prod.mts`, the
    Dockerfile and `Dockerfile.dockerignore`, `deploy/pod.yaml`, the lint test of those files.
    Ends with `lab-b-demo.sh`: the local single and cluster runs (3690, 3692), then **the Docker
    demo on 3691** (build, run `--init --memory 256m`, `Health` goes `healthy`, a slow upload,
    `docker stop`: exit 0 and the upload completes; the **"before"**: today's `serve.mts` in the
    same image, 10.2 s and 137 without `--init`, D16), the mutant run, "what was not tested".
13. **Common mistakes and debugging clinic** (240). Four cases, each with a run and a fix:
    (1) a Node.js PID 1 that ignores `docker stop` (D3: ten seconds, 137: add a handler or
    `--init`); (2) a liveness route that calls the database (the restart loop of 4.11.6: split
    liveness and readiness); (3) a heap flag above the container limit (D12: 137, no message, the
    fix is a percentage below the limit; **never "give it more memory" without a measurement**:
    4.10.9); (4) **a health check that triggers a snapshot** or work (4.10's consequence: the
    probe's own cost is a stall). The checklist is a table of symptom, first command (`docker
    inspect -f '{{.State.ExitCode}} {{.State.OOMKilled}}'`, `docker logs`, `docker stop -t`),
    meaning.
14. **Exercises (6)** (130): guided: (1) `exitCodeFor(signal)` (128 plus the number from
    `os.constants.signals`, **checked against the docs and the OS table: read `os` docs**); (2) write
    `readyzBody(state)` for starting, ready, draining with reasons; independent: (3) `budget(
    graceSeconds, preStopSeconds, readinessMs)` returning the largest `SHUTDOWN_TIMEOUT_MS` that
    nests (pure), (4) a `heapFlagFor(limitMiB, processes, nonHeapMiB)` that returns a MiB value
    or throws; challenge: (5) a shutdown with a **per-step budget** instead of one global timeout
    and the test that shows why it does not nest; (6) a `/drainz` route in a scratch copy that
    reports how many connections are still open (`server.getConnections`: **read the net docs**).
    Checks live in `examples/4.11/exercises/ex-*/check-*.mjs` with `run-all.sh` (six fail with the
    starter, six pass with the solutions, run twice, identical), a mutation probe
    (`probe-exercise-mutants.sh`: about 100 mutants, **at least 90% killed, every survivor
    listed**), and `solutions/` printed by `build-key.mjs`. Acme code is **not edited**.
15. **Interview (10) and quiz (9)** (280): ten questions with one follow-up each (why does `docker
    stop` take 10 s; 143 against 137; what must a liveness probe not check; how do you drain an HTTP
    server; why order matters; PID 1; heap flag against container limit; what does `Connection:
    close` buy; cluster stop; nested timeouts) and nine quiz items, **questions only** (the saved
    output is for 4.11.16; key notes in `quiz/README-key-notes.md`); at least three "what does this
    print" items run by `quiz/quiz.mts` and `probe-quiz.sh`; an item with a Docker fact is **not**
    a quiz item (a reader may have no daemon): it is an interview note.
16. **Summary, cheat sheet, answer key** (1,400 prose words, **hard stop at 1,600**): the
    summary (one sentence per core section; **Part 04 closes here**: one paragraph naming the
    through-line of 4.1 to 4.11 and the forward chapters: 5.1, 5.10, 9.3, 9.7, 10.7, Part 06 and 08,
    each one plain sentence); a 16-line `text` cheat sheet (signals and codes, drain recipe,
    order, probes, PID 1, heap arithmetic, nested timeouts); a checklist; further reading (`process`
    signal events and exit codes, `http`, `net`, `cluster`, `cli`, `os`: only pages the writers
    **read in full**; **no kubernetes.io, docs.docker.com or man7.org link**: blocked, said in
    one line; MDN `Connection` and 503 only if read); a short **not-verified list** (Kubernetes
    field names, `--start-interval`, tini, cgroup v2, Windows, the `Mark-Compact`/139 lead); quiz
    answers with section numbers; the six solutions printed from `examples/4.11/solutions/`
    with saved output slices by `build-key.mjs`; ten interview notes of about 100 words each. The
    **4.10 lesson**: build the key from saved files only, **no new run**; quote **templates**, never
    generated 4.11.15 or 4.11.16 (4.7 review F-11); ranges by `samples.mjs`.

## Terms

Owns (matches course/plans/part-04.md section 3.1, the 4.11 rows, split by section; **21 rows**):

- 4.11.2: `signal handling (SIGTERM, SIGINT)`; `signal exit code (143, 137)`.
- 4.11.3: `draining`.
- 4.11.4: `graceful shutdown`; `shutdown order`; `shutdown timeout`.
- 4.11.6: `liveness probe`; `readiness probe`; `startup probe`.
- 4.11.7: `PID 1`; `init process (docker run --init)`; `zombie reaping`.
- 4.11.8: `container memory limit (cgroup)`; `--max-old-space-size-percentage`; `OOM kill (exit 137)`.
- 4.11.9: `HEALTHCHECK (Dockerfile)`.
- 4.11.10: `Kubernetes probe fields`; `termination grace period (nested timeouts)`.
- 4.11.11: `shutdown coordinator (createShutdown)`; `probe routes (withProbes)`.
- 4.11.12: `cluster stop (stopCluster)`.

`drainServer`, `createHealth`, `startApp` and `loadShutdownConfig` are explained inside the
rows above, not rows of their own. Term amendments to the Part plan table (record in
decisions.md): the Part plan's rows "graceful shutdown; draining; shutdown timeout; shutdown
order", "signal handling ...; exit codes 143, 137" and "liveness; readiness; startup probe;
health check semantics" are **split by section** and each probe is its own row (**health check
semantics is explained inside the three rows**); "`PID 1`; `init process`; `zombie reaping`" is
three rows; "`--max-old-space-size` and `--max-old-space-size-percentage`; container memory limit
versus V8 heap; OOM kill (137)" **splits into three rows and `--max-old-space-size` itself is not
re-defined** (the 4.10.2 row is relied on); "`HEALTHCHECK` (Dockerfile) and Kubernetes probe fields
(YAML shown, not run)" is two rows plus the added `termination grace period (nested timeouts)`;
the lab rows are **added** (the Part plan names none). **Named only, never defined** (owner is
later): load balancer, rolling release and blue-green (9.3), metrics and SLOs (9.7), restart
policy of a runtime, Kubernetes objects (Pod, Deployment, Service), service mesh, `systemd`,
secrets stores (Part 08), image scanning and signing (Part 08).

Existing glossary rows relied on (grep on 2026-12-23; **re-check before writing**): `health route`
(3.7.10), `container`, `image`, `layer`, `build stage`, `build context`, `.dockerignore`,
`ARG (Dockerfile)`, `container build`, `fail fast`, `reverse proxy`, `rolling deploy`
(3.11.3 to 3.11.9), `exit code (process.exitCode, process.exit())` (4.5.10), `exit code convention
(0, 1, 2)` (4.8.10), `keep-alive; http.Agent (...closeIdleConnections()...)` (4.7.7), `server timeouts`
(4.7.6), `flush (logger)` (4.8.11), `signal (sent by kill)`, `process tree`, `zombie process`
(4.9.6), `worker lifecycle (exitedAfterDisconnect)`, `crash-loop guard (restart policy)` (4.9.8),
`cluster; node:cluster`, `ClusterLike (runPrimary)` (4.9.7, 4.9.12), `RSS (resident set size)`
(4.2.4), `heap limit and out-of-memory (--max-old-space-size)` (4.10.2), `guarded diagnostics
endpoint` (4.10.11), `inspector port (--inspect, SIGUSR1)` (4.10.10), `request context (lab)`
(4.6.11), `AbortSignal` (1.7.5), `leak test (live count)` (4.10.12), `load run` and `latency
percentile` (4.9.9), `mutant` (4.2.15). **No glossary row exists** for the 4.11 terms (grep on
2026-12-23: `liveness`, `readiness`, `startup probe`, `PID 1`, `init process`, `HEALTHCHECK`,
`graceful`, `drain` only as the stream event `'drain'` (4.4.4: **a different thing: the row says
so in its first clause**), `OOM`, `cgroup`).

Glossary rows to add (sorted, one per owned term, in the section that defines it): the 21 above:
`cluster stop (stopCluster)`; `container memory limit (cgroup)`; `draining`; `graceful
shutdown`; `HEALTHCHECK (Dockerfile)`; `init process (docker run --init)`; `Kubernetes probe
fields`; `liveness probe`; `--max-old-space-size-percentage`; `OOM kill (exit 137)`; `PID 1`;
`probe routes (withProbes)`; `readiness probe`; `shutdown coordinator (createShutdown)`; `shutdown
order`; `shutdown timeout`; `signal exit code (143, 137)`; `signal handling (SIGTERM, SIGINT)`;
`startup probe`; `termination grace period (nested timeouts)`; `zombie reaping`. The writers keep
the running count in decisions.md and **merge** `probe routes` into `readiness probe` if 4.11.11's
words run short (then **20**). Existing rows touched: none edited.

Cross-references (defined elsewhere, not redefined): `AbortSignal` 1.7.5; health route 3.7.10;
image, container, layer, `.dockerignore`, `ARG`, fail fast, reverse proxy, rolling deploy 3.11.3
to 3.11.9; pool ownership 4.2.5; `pipeline` 4.4.7; exit code 4.5.10; `getActiveResourcesInfo`
4.5.3; SIGKILL and `finally` 4.5.5; `EventEmitter` 4.6.2; `AsyncLocalStorage` 4.6.7 and the lost
context 4.6.8; server timeouts 4.7.6; keep-alive and `close()` 4.7.7; `createOrderServer`,
`listen`, request id 4.7.2 and 4.7.11; `loadConfig`, `ConfigError` 4.8.3; the logger and `flush`
4.8.5 and 4.8.11; the lost lines 4.8.9; the process handlers and the exit-code convention 4.8.10;
the process tree and zombies 4.9.6; cluster 4.9.7; worker lifecycle and the restart policy 4.9.8;
per-process memory 4.9.9 and 4.9.10; `runPrimary` and `ClusterLike` 4.9.12; heap limit 4.10.2;
snapshot stall 4.10.6 and 4.10.13; take the node out of rotation 4.10.10; the endpoint 4.10.11.
Forward references only (one plain sentence, "Chapter"): 5.10, 9.3, 9.7, 10.7, Part 06, Part 08.

## Obligations (forward references to Chapter 4.11 in closed chapters)

From `grep -rn "Chapter 4.11" book/04-nodejs book/01-javascript-typescript book/03-nextjs` and
`grep -rn "4\.11" book/04-nodejs` on 2026-12-23 (**58 hits**). Closed files are **not edited**;
each promise below is **paid by the section named**, and 4.11.16's summary lists which were paid.

| # | Where | What it promises | Paid in |
| --- | --- | --- | --- |
| O1 | 1.9.02:322 | `--max-old-space-size=N` caps the old generation (Chapter 4.11) | 4.11.8 |
| O2 | 3.11.03:10, 3.11.15:13; Part plan 3.11.3 | "Chapter 4.11 goes deeper": container build; **why `docker stop` ended in 0.2 s with 143** | 4.11.7 (PID 1), 4.11.9 (fact 12: `start-server.js` handler) |
| O3 | 3.11.05:193 | a health check that **acts on the 500** (the `register` failure left the process alive and `/api/health` 500) | 4.11.6 (liveness/readiness, the status code, the cascade), 4.11.9 |
| O4 | 4.1.03:78; 4.1.15:159; 4.2.08:128 | the container limit and `--max-old-space-size`; `NODE_OPTIONS` override seen in the sandbox | 4.11.8 (the sandbox flag is `--max-old-space-size=8192` on the host and **absent** in a container: D6) |
| O5 | 4.2.15:166, 4.1.15 | forward list entries | 4.11.16 summary |
| O6 | 4.5.05:96 | signals: a `SIGKILL` leaves no `finally` | 4.11.2 (one sentence, 4.5.5 cited) |
| O7 | 4.5.10:183, :197, :219 | "Signal exits are Chapter 4.11"; the one-line `SIGTERM` temporary-folder example; "shutdown is Chapter 4.11" | 4.11.2 (signal exit codes), 4.11.4 (a step that removes a temp dir is a **step**, not a listener body) |
| O8 | 4.6.08:185 | `process.once("SIGTERM")` is an emitter listener: the "context is lost" rule applies | 4.11.2 (fact 5, run) |
| O9 | 4.7.06:299 | a reverse proxy changes who meets the slow client | 4.11.10 (one sentence, not run) |
| O10 | 4.7.07:248; 4.7.14 exercise 6 | **shutdown order**; the late-idle connection | 4.11.3, 4.11.4 |
| O11 | 4.7.11:206, :686; 4.8.12:186; 4.9.12:228; 4.10.11:441 | "no shutdown handling: see Chapter 4.11" in `serve.mts`, `serve-cluster.mts`, `serve-diag.mts`, `http-server.mts` | Lab B's `bin/serve-prod.mts` (one entry that handles it; the old launchers stay as printed: deviation 2) |
| O12 | 4.7.16:60 | "graceful shutdown (exercise 6 only drains ...)" | 4.11.3, 4.11.4 |
| O13 | 4.8.09:95; 4.8.11:106, :237; 4.8.16:57, :792 | call `flush()` in the shutdown; signals, graceful shutdown, exit-code conventions; `writeSync` never loses a line but blocks | 4.11.4 (flush last; fact 6), Lab A |
| O14 | 4.8.10:130 | "Signals are Chapter 4.11" | 4.11.2 (the convention 0/1/2 **extended** with 143/137, 124 named from the docs' `--process-timeout`) |
| O15 | 4.9.06:108, :120 | "Chapter 4.11, on containers, returns to process 1"; graceful shutdown is Chapter 4.11 | 4.11.7 (PID 1 and zombies), 4.11.4 |
| O16 | 4.9.08:87, :240; 4.9.16:536 | the decision on a crash loop passes to an operator or a **supervisor** | 4.11.5 (one sentence: exit 1, the orchestrator's restart policy, not run) |
| O17 | 4.9.12:13, :74, :1222; 4.9.16:11 | "after SIGTERM to the primary no worker was left (Chapter 4.11)"; `cluster-main` "does not stop workers"; "no graceful stop" | 4.11.5 (explained), Lab B's `stopCluster` |
| O18 | 4.10.02:78; 4.10.09:203; 4.10.16:14, :63 | the container's memory limit; "limits in containers"; "draining a node before a snapshot" | 4.11.8, 4.11.6 |
| O19 | 4.10.10:254 | "Can you take the node out of rotation first (Chapter 4.11)?" | 4.11.6 (readiness; one sentence) |
| O20 | 4.10.13:57 | "A health check (Chapter 4.11) could fail in a gap that long" (the snapshot's 1.7 to 2.3 s stall) | 4.11.6 (liveness `timeout` must exceed the longest allowed stall; **cited, not re-measured**) |
| O21 | 4.7.06 / 4.5.16:33 | `child_process` "(Chapter 4.11)" in further reading | 4.11.16 (`child_process.kill` is **named** with the other pages the writer read) |
| O22 | Part plan "Graceful shutdown and `next start`" | the Next.js server's own SIGTERM behaviour: "not re-measured unless the chapter plan finds it necessary and says so" | **Decided: read once, not re-run** (fact 12; 4.11.9) |
| O23 | Part plan 4.11 lab row | `shutdown.mts`, `probes.mts`, a Dockerfile, tests (SIGTERM through `spawn`: exit 0 after in-flight completes; second signal forces exit; `/readyz` 503 during drain), changes to `serve.mts` and `cluster-main.mts` | Labs A and B (**file names and the two "changes" differ: deviations 2 and 3**) |

## Lab

Part plan row 4.11 is followed with the deviations below. `acme-orders` after 4.11 (no new
dependency; `package-lock.json` unchanged; nothing under `web/` or `web-next/` changes). **The
prototype is not in the repository**: only the scratch scripts of "Verified facts" were run (the
tiny signal and memory scripts, `close1.mts`, the `hc/` image, the D15 build of a copy of today's
`serve.mts`). **No lab file exists yet and no test count below has been reached**: the counts rest
on the 4.9 and 4.10 pattern (4 to 6 tests per module) and are **targets, not results**; the
writers write every lab file **afresh** into `acme-orders/server/`, wrap every line to 90
characters, re-run, and **report the real count** (a count that cannot be reached is reported, not
padded or cut).

Lab A (4.11.11) **creates** (21 tests):

- `server/src/shutdown/shutdown-config.mts` — `loadShutdownConfig(env)`: a second zod schema (4.10
  deviation 4's pattern, `ConfigError` of names, the seven-line `limit` helper duplicated:
  named): `SHUTDOWN_TIMEOUT_MS` (default 10 000; 1 to 600 000), `READINESS_GRACE_MS` (default 0; 0
  to 120 000; Kubernetes-style setups set 5 000), **refine: `READINESS_GRACE_MS` < `SHUTDOWN_TIMEOUT_MS`**.
  Tests (3): defaults; a bad value names the variable and never prints it; the refine.
- `server/src/http/drain.mts` — `drainServer(server, { timeoutMs, signal?, now? })`: `server.close()`,
  then `closeIdleConnections()`, wait for `'close'`; at the deadline `closeAllConnections()` and
  resolve `{ forced: true, openAtDeadline }`; resolves `{ forced: false }` otherwise; rejects on a
  `close` error other than "not running" (a second call resolves). Tests (4, real servers on port
  0): idle keep-alive socket closes at once; an in-flight request completes and then the promise
  resolves `forced: false`; a stuck request is forced at a short deadline and the client sees a
  reset; a streaming export response is torn down at the deadline.
- `server/src/http/probes.mts` — `createHealth(clock?)` (`state`: `starting | ready | draining`;
  `markReady()`, `markDraining()`, `check(name, fn)` for readiness checks, `snapshot()`), and
  `withProbes(server, health)` which takes the server's `'request'` listeners with
  `server.listeners('request')`, removes them and installs one that answers `/livez`, `/readyz`
  (and `/startupz`: **decided in 4.11.11: the Part plan names two routes; the third is kept only
  if 4.11.6 needs it for the YAML; otherwise startup reuses `/livez` and the plan's `/startupz` is
  dropped**) and sets `Connection: close` on **every** response while draining; all other
  requests pass to the original listeners **unchanged** (no edit of `http-server.mts`; the cost
  of the wrapper is named). `/livez` always 200 `{"status":"ok"}`; `/readyz` 200 `{"status":
  "ready"}` or 503 `{"status":"not ready","reasons":[...]}`; `GET` and `HEAD` only (405 with
  `allow`); `cache-control: no-store`; no request context (probes bypass it). Tests (5): the
  three states' statuses; reasons for a failing check; `connection: close` only while draining;
  405 and `allow`; an unrelated route still reaches the order server (a real `createOrderServer`
  with a stub store).
- `server/src/shutdown/shutdown.mts` — `createShutdown({ steps, timeoutMs, log, exit, setTimer?,
  signals? })`: `steps` is an ordered array of `{ name, run(signal) }`; `run(reason)` is
  **idempotent** (a second call returns the first promise), runs steps in order, **continues
  after a failing step** (recording it, final code 1), starts one deadline timer (`unref`) for the
  whole shutdown whose expiry aborts the steps' `AbortSignal`, logs `{ step, ms }` per step and
  `shutdown forced` with the running step's name and `process.getActiveResourcesInfo()`, calls
  `await log.flush()` and then `exit(code)` (0 clean, 1 failed or forced); `installSignals(target =
  process)` registers `SIGTERM` and `SIGINT`: the **first** starts `run`, a **second signal calls
  `exit(1)` at once**; returns a remover. Tests (6, injected clock, timers and `exit`, no real
  waiting): order of steps; a failing step does not stop the next and the code is 1; the timeout
  names the running step and aborts its signal; idempotent `run`; `flush` finishes before `exit`;
  the second signal exits at once and a remover removes both listeners.
- `server/test/fixtures/graceful-fixture.mts` — a runnable child for the spawn tests: a real
  `createOrderServer` with a slow-upload-friendly store, `withProbes`, the coordinator, one JSON
  line `{"port":N}` on stdout when listening; **not imported by non-test code**.
- `server/test/shutdown-signal.test.mts` (3, `spawn`, `{ timeout: 30_000 }`, the child killed in
  `t.after()`): SIGTERM during a slow `POST /orders` upload -> the upload gets its `201`, `/readyz`
  was 503 meanwhile, exit **0**; a second SIGTERM while a request is stuck -> exit **1** at once;
  SIGINT behaves as SIGTERM.
- `acme-orders/README.md` (one line) names `serve-prod.mts` and the `SHUTDOWN_*` variables (Lab B).

Test count after Lab A: **540** (519 + 21); `node --test server/test/` **234** (213 + 21).

Lab B (4.11.12) **creates** (16 tests):

- `server/src/app/start-app.mts` — `startApp(env, options?)` returns `{ server, port, log, health,
  shutdown }`: `loadConfig`, `loadShutdownConfig`, `loadDiagConfig`, the logger with `who`
  fields, `openOrderStore`, `createOrderServer`, `withProbes`, `listen`, then `markReady()`; its
  shutdown steps in the order of 4.11.4 (mark draining, grace wait, **stop the diagnostics endpoint
  and `sampler.stop()` and `loop.stop()` when `DIAG_ENABLED`**, `drainServer`, store close (if
  the store has `close()`), `flush`). **This is a third copy of the wiring of `serve.mts` and
  `worker-main.mts`** (deviation 3: named as a cost; a shared function would remove all three; the
  closed files are not edited). Tests (4): ready after start and 503 + `connection: close` while
  draining; the log order of the shutdown steps; with `DIAG_ENABLED` the diagnostics port is
  closed after shutdown (a connection is refused) and the sampler stopped; a bad config rejects
  with `ConfigError` naming the variable.
- `server/src/cluster/cluster-stop.mts` — `stopCluster({ cluster, stopRestarts, timeoutMs, kill?,
  log })`: calls `stopRestarts()` (4.9.8's `stop`) first, signals every live worker, resolves when all
  have exited or `SIGKILL`s the rest at the deadline, returns `{ exited, killed }`. Tests (4, a fake
  `ClusterLike` emitter plus **one real `runPrimary`**): restarts stopped before the first
  signal; resolves when the last worker exits; a worker that never exits is killed at the
  deadline; a worker that exited earlier is not signalled.
- `server/bin/serve-prod.mts` — the container's entry point: `WORKERS` unset -> **one process**
  (`startApp`, `installSignals`); `WORKERS=N` -> cluster (`runPrimary` + `stopCluster` in the
  primary, `startApp` + `installSignals` in each worker, SIGTERM forwarded by the primary); exit
  2 on invalid configuration, 1 on a crash loop or a forced stop, 0 on a clean stop; it is
  written like `serve-cluster.mts` (**no new `import.meta.main`**: read how that file starts).
  Tests (3, `spawn`, port from the child's JSON line): invalid configuration -> exit 2 and the
  variable names on stderr, no value; one process: SIGTERM -> exit 0 and log lines in order;
  `WORKERS=2`: SIGTERM -> exit 0 and **no worker pid left** (`process.kill(pid, 0)` throws).
- `server/Dockerfile` — `ARG NODE_VERSION=26.14.0`, `ARG BASE_IMAGE=node:${NODE_VERSION}-bookworm-slim@sha256:c54438ba...` (the
  digest of versions.md; **the writer checks that a tag-and-digest reference builds** and says so),
  stage `deps` (`npm ci --omit=dev`), stage `runner` (`USER node`, a `/data` folder owned by
  `node`, `ENV DATA_DIR=/data PORT=3000`, `HEALTHCHECK` on `/livez` with an exec-form `node -e
  fetch(...)`, `CMD ["node", "--max-old-space-size-percentage=75", "server/bin/serve-prod.mts"]`
  (**the 75 is a measured example, not a rule**), `EXPOSE 3000`); build context is `acme-orders/`
  (`docker build -f server/Dockerfile .`); `server/Dockerfile.dockerignore` keeps `node_modules`,
  `web*`, `dist`, `.git`, `.env*`, tests out of the context (3.11.3's `.dockerignore`, **per-Dockerfile
  form verified by a build**).
- `server/deploy/pod.yaml` — a Pod with the three probes, `terminationGracePeriodSeconds`,
  `preStop`, memory request and limit: **shown, parsed with `yq`, not run, not schema-checked**.
- `server/test/container-files.test.mts` (5, reading text files): exec-form `CMD`; `USER node`;
  `HEALTHCHECK` mentions `/livez` and **not** `/readyz`; the base reference carries tag and
  digest equal to the one in `course/versions.md`'s row **as a constant the test copies**; the YAML's `terminationGracePeriodSeconds * 1000` is greater than
  the config defaults `READINESS_GRACE_MS + SHUTDOWN_TIMEOUT_MS` (the nested-timeouts rule as a
  test). **Tests read files, not Docker: a container behaviour is claimed only from the demo.**
- `acme-orders/README.md` (one line, with Lab A's), `acme-orders/package.json` (**one script
  `start:prod`, only if the writer finds it useful and says so**).

Test count after Lab B: **556** (540 + 16); `node --test server/test/` **250** (234 + 16); 37 new
in all. **Edits no earlier file** except the README line and the optional script.

Examples: `examples/4.11/` holds `signal-exit.sh`, `signal-listener.mts`, `drain-http.mts`,
`drain-connection-close.mts`, `shutdown-order.mts`, `shutdown-lines-lost.mts`,
`cluster-stop.mts`, `cluster-disconnect.mts`, `probe-states.mts`, `probe-dependency-trap.mts`,
`pid1.sh`, `container-memory.sh`, `healthcheck.sh`, `yaml-parse.sh`, `lab-a-demo.mts`,
`lab-b-demo.sh`, `docker-lib.sh`, `exercises/`, `solutions/`, `quiz/`, `templates/`,
`build-section.mjs`, `build-key.mjs`, `check-blocks.mjs`, `samples.mjs`, and one `probe-*.sh` per
section. Ports: **3689 to 3692 reserved** (see Environment note); every script runs under
`timeout`; every probe ends with the leftover listings (saved, empty).

### Deviations from the Part plan (record in decisions.md)

1. **Sixteen sections, nine core** (4.7 to 4.10's anatomy; the image and the orchestrator are
   two sections: see "Deviation 1" under the section table); **all sixteen generated** from
   templates (4.9 and 4.10's machinery).
2. **No edit of `http-server.mts`, `serve.mts`, `worker-main.mts`, `cluster-main.mts` or
   `serve-diag.mts`**: the Part plan's row says "changes `serve.mts` and `cluster-main.mts`".
   Those files are **printed in closed sections** (4.7.11, 4.8.12, 4.9.12, 4.10.11) and each says
   "No shutdown handling: see Chapter 4.11"; an edit would desynchronise the book from the code
   (the 4.10 plan's deviation 5 reasoned the same). The lab adds **`bin/serve-prod.mts`** and
   **`src/app/start-app.mts`** and **`stopCluster`** beside `runPrimary` (which already returns
   `stop`). The cost is named: **old launchers stay without shutdown handling** (and 4.11.7 and
   D16 use `serve.mts` as the "before"). **Open question for the author** (see the report): a
   later refactor may make the old launchers call `startApp`.
3. **A third copy of the wiring** (`serve.mts`, `worker-main.mts`, `start-app.mts`) because
   `startWorker` returns nothing (fact 13): the server handle is lost, and a shutdown needs it.
4. **A second config schema, `loadShutdownConfig`, and no edit of `config.mts`** (4.10 deviation
   4: `config.test.mts` `deepEqual`s the whole result). The `limit` helper is duplicated again.
5. **Probes by wrapping the `'request'` listeners** (`withProbes`) and not by a new route in
   `createOrderServer`: the Part plan's `server/src/http/probes.mts` is kept as the file name; the
   existing `/health` (4.7.11) is **left as printed** and explained as "liveness-shaped" in 4.11.6.
6. **Exit codes: 0 clean, 1 failed or forced, 2 configuration** (4.8.10's convention); **143 and
   137 are what a supervisor or a shell reports, not what the service chooses**. Next.js's 143
   after draining is shown as the alternative (fact 12).
7. **HEALTHCHECK probes `/livez`** (liveness-shaped); readiness belongs to the orchestrator.
8. **Kubernetes: shown, parsed for syntax, not run, field names not verified** (the host is
   blocked); this is stated in a `::: version` callout, in the key's not-verified list, and
   nowhere is a field name asserted as verified.
9. **Docker runs** (the Part plan allows "not run" if no daemon): **it runs here**; each
   Docker-dependent writer re-probes and says "not run" for what cannot.
10. **Observed-only statements** (not in the docs pages read), each says "observed on 26.14.0 /
    Docker 29.9.3 / cgroup v1": PID 1 ignores SIGTERM without a listener (D3); the zombie count
    (D5); `heap_size_limit` against the container limit and the three different increments over
    the flag (D6, D8, D10); the 137/`OOMKilled` and the 139 (D11 to D13); `Health` states and
    "does not heal" (D14); `docker stop`'s 10 s default and the 0.17 s with `--init` (D16);
    a request answered on a kept-alive connection after `close()` (fact 2); no worker left after
    the primary's SIGTERM (4.9.12's, explained as an inference).
11. **Docs against run, reported both ways** (no side picked): `constrainedMemory()` "0 if no
    constraint" against the near-2^64 value in a no-limit container (D7); "available system memory"
    against the percentage taken from the container limit (D9); 4.10.2's 134 for a V8 heap OOM
    against 139 in a container (D13).
12. **Budget 5,900 words**, answer-key prose **1,400**, reserve 1,100 under the cap.
13. **Test baseline 519 and 213.** After 4.11 (targets): **556 and 250**.

## Decisions taken in this plan (also in course/decisions.md)

- Section list: 16 sections (see table); mapping as 4.7 to 4.10 with **nine** core sections;
  every section generated.
- **One shutdown path serves a lone process, a cluster worker and `docker stop`**: the
  coordinator is driven by SIGTERM and SIGINT; the primary forwards SIGTERM to workers after
  stopping the restart policy (**decided by the 4.11.5 run against `worker.disconnect()`**).
- **The shutdown timeout is for the whole shutdown** (one deadline, one `AbortSignal`), not per
  step; **the readiness grace is a separate step before it**; the rule `grace + timeout + margin <
  termination grace` is a test.
- **A liveness route never calls a dependency; the diagnostics endpoint is never a probe.**
- **Exit codes** as deviation 6. **`/livez` for `HEALTHCHECK`** as deviation 7.
- The heap flag in the image is `--max-old-space-size-percentage=75` **as a measured example**;
  the book teaches the arithmetic and says per-process multiplication in a cluster (fact 8).
- Tests assert statuses, orders, exit codes, counts and absent pids, **never a duration, a port
  or a byte size**; every test that can hang carries `{ timeout: 30_000 }` and closes servers,
  kills children and removes folders in `t.after()`; coordinator tests use an injected clock and
  never wait for real time; spawn tests use small real timeouts (`SHUTDOWN_TIMEOUT_MS` of a few
  hundred ms) and assert only ordering and exit codes.
- Measurements: stop durations, `Health.Log` timestamps and heap limits are **samples** (named,
  `samples.mjs`); only shapes are claimed (a handler exits in under the grace period; a
  no-handler PID 1 runs to the deadline and is killed).
- **Never log a request, a response, `process.env` or a token**; shutdown logs carry a step name
  and a duration, not a request id (fact 5); `API_TOKEN` in the demos is the fake form
  `tok_fake1_...`.
- Docker daemon rules as in "Docker: what runs"; probes stop **only the pid they started**.
- Glossary: **21 rows planned** (20 if `probe routes` merges into `readiness probe`); no existing
  row is edited.
- Obligations O1 to O23 are paid as listed; closed sections are not edited.

## Versions

Rows of course/versions.md the `::: version` box uses (4.11.1): Node.js 26.14.0 (with the 2026-12-20
note: v26.15.1 current, pin kept), TypeScript 6.0.3, `@types/node` 26.6.6, tsx 4.23.15 (`npm test`
only), **Docker Engine and CLI 29.9.3 (API 1.56)**, **`node:26.14.0-bookworm-slim` with digest
`sha256:c54438ba7af5c051f986abcbd084d07111a0c442343f3c27941806a4dddcb57c`** (the 2026-12-23 probe
printed the same digest in `docker images --digests`; the floating `node:26-bookworm-slim` printed
digest `sha256:4a5807762790...`, **a different image**: the pin stays the full tag). The Part
plan's Docker rows are used as they are. **New values** taken from runs and the docs, to be
added by the 4.11.1 writer as a "Runtime facts checked locally (Chapter 4.11, 2026-12-23,
Node.js 26.14.0, Docker 29.9.3, cgroup v1)" block in `course/versions.md`, each with the command
that printed it: `docker info` `Cgroup Version: 1`, `Init Binary: docker-init`; `docker stop`
default 10 s (observed D16); `--max-old-space-size-percentage` **no version in the docs**;
`--disable-sigusr1` v23.7.0 and v22.14.0, stable v24.8.0 and v22.20.0; `--process-timeout` and
`--report-on-process-timeout` v26.11.0 (Stability 1.1: named, not run); `--watch-kill-signal`
v24.4.0 and v22.18.0 (Stability 1.1: **not used**); `process.constrainedMemory()` (v19.6.0 and
v18.15.0, stable v24.0.0 and v22.16.0), `process.availableMemory()` (v22.0.0 and v20.13.0, stable
v24.0.0 and v22.16.0); `server.close` closes idle connections since v19.0.0; `closeIdleConnections`
and `closeAllConnections` added v18.2.0; `process.finalization.registerBeforeExit` Stability 1.2
(named, not used); `next` 16.4.6 (read, not run); PyYAML 6.0.3 and `yq` (installed: syntax checks
only).

Version-sensitive facts to flag with `::: version`: `--max-old-space-size-percentage` has no
`added` version (4.11.8); the heap-limit increments and the `constrainedMemory()` value are
**observed on cgroup v1 and Docker 29.9.3** (4.11.8); `server.close` closes idle connections
since v19 (4.11.3); **Kubernetes field names are recalled and unverified** (4.11.10);
`HEALTHCHECK` options other than the four run (4.11.9); `--init`'s implementation is
`docker-init` (4.11.7); Next.js's SIGTERM handler is `16.4.6`'s (4.11.9); `--process-timeout`
Stability 1.1 (4.11.2, one sentence).

## Docs

Fetched 2026-12-23 through the egress proxy with `curl` as the **full `.json` pages** (see fact
14, HTTP 200 each): the writers re-fetch and quote from the page they read. **Blocked**:
`docs.docker.com`, `kubernetes.io`, `man7.org`, `github.com`, `docs.libuv.org`, `nextjs.org`,
`web.dev`, `rfc-editor.org`. **Reachable**: nodejs.org docs and guides, MDN. **Not fetched**: the
nodejs.org "diagnostics" guides beyond 4.10, any guide on graceful shutdown (the writer checks
`https://nodejs.org/en/learn/` for one and reads it in full before linking; **none is assumed**).

## Notes for section writers

Lessons from reviews/chapter-4.1.md to 4.10.md and the 3.x reviews (all apply) plus this chapter's
rules:

- **Re-run before you print.** Every number here is one session's observation. Run each example
  into a saved file and print what the run printed; if a fact does not reproduce, say what the
  run showed and record it in the progress log and decisions.md. **`docker stop` durations, health
  timestamps and heap limits are samples**; print one saved run and name what varies. **Print no
  port, no pid, no container id, no image id, no `Date`, no absolute path** (replace in the script
  before saving).
- **Probe first, claim later.** Each Docker-dependent writer starts with `docker-lib.sh`'s probe;
  if the daemon cannot start, the section says "not run" for the container claims and runs the
  local child-process equivalents; **no container claim is written from this plan alone**.
- **State a cause as fact only when a saved run shows it.** "PID 1 ignores SIGTERM" is shown by
  D3; "because Linux gives PID 1 no default action" is a **fact about the kernel that the Node.js
  docs do not state: say "observed", and name `man 7 signal` as the page to verify**; "the
  workers exited because their IPC channel closed" is an **inference**; "Docker does not heal" is
  shown by D14's `State.Status`; "V8 reads the cgroup limit" is an **inference** from D6 to D8.
- **No unmeasured claims**: no "graceful shutdown is fast", no "a probe is cheap" (a
  measurement-free sentence), no "tini" implementation detail, no Kubernetes behaviour described
  as seen; a Kubernetes sentence says "the field names are recalled; verify at the page".
- **Docs quotes**: re-read the entry for each quote (the quoted sentences in the facts above are
  the candidates: `server.close`, `closeIdleConnections`, `closeAllConnections`, the Signal
  events paragraph, Exit codes, `--max-old-space-size-percentage`, `constrainedMemory`,
  `worker.disconnect`); **when a run and the docs differ, print both and pick no side**.
- **Do not teach**: Dockerfile basics, multi-stage builds, layers, `.dockerignore` (3.11.3),
  keep-alive and the agent (4.7.7), the worker pool (4.2), the restart policy's design (4.9.8),
  logging design and redaction (4.8), heap snapshots and leaks (4.10), metrics and SLOs (9.7),
  secrets stores and non-root as a security topic (Part 08), a load balancer (9.3), an HTTP
  framework's lifecycle hooks (5.10).
- **Do not edit closed sections**: 4.1 to 4.10 and 3.x stay as they are; quote **templates**,
  not generated sections (4.7 review F-11); do not copy `import.meta.main` (Stability 1: 4.9
  review F-11 d) into more files: `serve-prod.mts` follows `serve-cluster.mts`'s `isPrimary`
  pattern; **check how it starts**. If `check-book` compares a closed section against a changed
  file, stop and report.
- **Generated sections**: the writer of 4.11.1 copies `examples/4.10/build-section.mjs`,
  `build-key.mjs`, `check-blocks.mjs` and `samples.mjs` into `examples/4.11/` (changing the
  chapter number and the names list; **`samples.mjs` tests `process.argv[1]` against its own
  path, not `import.meta.main`** as 4.10.1 did), puts templates in `examples/4.11/templates/`
  (`key-template.md` for 4.11.16) and starts every generated file with `[//]: # (Generated by
  ...; edit it.)`; `--check` compares. Every range that varies comes from `samples.mjs`
  (4.9 review F-5).
- Pasted blocks equal saved output line for line; the `$ node examples/4.11/x.mts` line is the
  convention (`env -u NODE_OPTIONS` appears in a printed command wherever a host heap limit is
  measured); every code block carries a `// file:` line and is byte-identical to the file; lab code
  imports the core only through `"acme-orders"`; lab tests import `../src/...` relatively; **tests
  carry no durations**; a `/proc` read is Linux-only and the example says so.
- `check-refs`: forward references to Chapters 5.1, 5.10, 9.3, 9.7, 10.7 and Parts 06 and 08 are
  expected ("Chapter", not "Section"); sections 4.11.1 to 4.11.16 resolve; **the closed chapters'
  "Chapter 4.11" pointers are paid by the sections in the obligations table**.
- Glossary: update `course/glossary.md` in each section's session, sorted; the first section
  writer adds the runtime-facts block to `course/versions.md`; no other section edits it.
- Word counts include headings; ceilings are +8%; the chapter hard cap is 7,000 prose words. Wrap
  prose at 88 columns. Code lines at most 90 characters (shell and YAML included). At most 25%
  bullets and tables per teaching section; the cheat sheet is a code block.

## Facts to re-run (leads, not facts)

| # | Lead (flagged: lead, not fact) | Section | How to re-run |
| --- | --- | --- | --- |
| L1 | Shell `$?` is 143 / 0 / 137 for no handler / handler with `exitCode = 0` / SIGKILL; `spawn` reports `code null, signal SIGTERM` | 4.11.2 | `sigexit.sh` shape, twice |
| L2 | A handled SIGTERM can exit 0; Next.js exits 143 after draining | 4.11.2, 4.11.9 | the script plus the read of `start-server.js` 16.4.6 (path in fact 12) |
| L3 | `getContext()` inside a signal listener is `undefined` | 4.11.2 | plain `AsyncLocalStorage`, one request in flight |
| L4 | After `server.close()` a request on a kept-alive socket was answered once; `Connection: close` and `closeIdleConnections()` prevent it | 4.11.3 | `close1.mts`, ten runs, count how often it happens; **claim the shape only** |
| L5 | `closeAllConnections()` at a deadline resets the in-flight client; a streaming export is destroyed with it | 4.11.3 | `drain-http.mts`, client error code printed |
| L6 | The `close` callback runs after the last in-flight response | 4.11.3 | timing as a sample (`samples.mjs`) |
| L7 | A failing step does not stop later steps; the timeout names the running step; the second signal exits at once | 4.11.4 | `shutdown-order.mts` with an injected clock |
| L8 | `flush()` before `exit` keeps the last line | 4.11.4 | `shutdown-lines-lost.mts` (a small shape, not 4.8.9's number) |
| L9 | Stopping the restart policy first avoids restarts during shutdown; `worker.disconnect()` against a signal: which loses no request | 4.11.5 | `cluster-stop.mts`, `cluster-disconnect.mts`, a slow upload in flight |
| L10 | `docker stop` signals PID 1 only; Ctrl-C reaches the group | 4.11.5 | **only if run in a container; otherwise "named, not run"** |
| L11 | A liveness route that calls a failing dependency causes a restart loop under a stub supervisor; readiness takes the instance out instead | 4.11.6 | `probe-dependency-trap.mts` |
| L12 | D1 to D5: handler as PID 1 works (0); no handler 137 after the deadline; `--init` gives 143; one zombie without `--init`, none with it | 4.11.7 | `pid1.sh` via `docker-lib.sh`, twice; durations as samples |
| L13 | Shell-form `CMD` makes `/bin/sh` PID 1 and changes the stop behaviour | 4.11.7 | `/proc/1/cmdline` and `docker stop` for both forms; **claim only what prints** |
| L14 | Heap limit in a container follows the container limit (default about half; flag plus a small increment; percentage of the limit) and the increments differ by machine | 4.11.8 | `container-memory.sh` at 256 m, 512 m, 1 g; **observed, not explained** |
| L15 | `constrainedMemory()` with no limit prints about 2^64 where the docs say 0 | 4.11.8 | raw bytes, a container with no `--memory` |
| L16 | `NODE_OPTIONS=--max-old-space-size-percentage=N` is honoured | 4.11.8 | D8 run; **read the docs' `NODE_OPTIONS` section first** |
| L17 | Kill by the cgroup: exit 137, `OOMKilled=true`, no V8 message; V8's own OOM in a container: 139 (host 134) | 4.11.8 | D11 to D13 shapes; **the 139 is a lead: run it three times** |
| L18 | A per-process flag multiplies in a cluster (sum of heap limits above the container limit) | 4.11.8 | `--memory 256m`, two workers, `heap_size_limit` per worker |
| L19 | `HEALTHCHECK` states over time; the container keeps `running` while `unhealthy` | 4.11.9 | `healthcheck.sh` (D14) |
| L20 | The server image builds with tag plus digest, `USER node`, exec-form `CMD`; today's `serve.mts` is 10 s and 137 without `--init` (143 with) | 4.11.9, 4.11.12 | `lab-b-demo.sh` (D15, D16) |
| L21 | `server/Dockerfile.dockerignore` is honoured by BuildKit | 4.11.12 | build with a file that must be excluded; print whether it reached the image |
| L22 | `docker-init` is the init binary; slim image has no `curl` | 4.11.7, 4.11.9 | `docker info --format '{{.InitBinary}}'`, `which curl` in the image |
| L23 | The YAML parses (`yq`, PyYAML) | 4.11.10 | `yaml-parse.sh`: print parsed probe paths and numbers; **syntax only** |
| L24 | `os.totalmem()` inside a 256 MiB container prints the host's | 4.11.8 | one line, **named "not run" if cut for words** |
| L25 | `--process-timeout` exits 124 | 4.11.2 | **named from the docs, not run** |
| L26 | Next.js's handler (fact 12) | 4.11.9 | **read, not run**; quote the line numbers printed by `grep -n` |

## Risks

- **The Docker daemon may not start in a later session** (this plan's probe succeeded). Every
  Docker-dependent section carries the local equivalent, and "not run" is written where the
  probe cannot start; the writer **never writes a container number from this plan**.
- **Process and signal tests can hang or leave children.** Every spawned child has a timeout and is
  killed in `t.after()`; **a leftover listing ends every probe**; a test that leaves a child alive
  is a defect (Part plan section 10).
- **Timing-dependent output**: stop durations, health timestamps, a request answered after
  `close()`, heap limits: samples; tests never assert a duration; the injected-clock design keeps
  the coordinator tests deterministic; **the spawn tests assert ordering and exit codes only**.
- **Kubernetes cannot be checked** (blocked): the risk is a wrong field name in the book. The
  mitigation is the callout, the key's not-verified list, **no field name used in prose beyond the
  YAML**, and a pointer to the two pages to verify.
- **The wrapper for probes (`withProbes`) bypasses the request context and the error handler**
  of the order server: a probe error cannot be reported by 4.8's handler. Mitigated: the probe
  handlers do no I/O except a bounded readiness check; a thrown check yields `503` with the
  check's name (a test).
- **The third copy of the wiring** can drift from `serve.mts` and `worker-main.mts`: said as a
  cost; a test starts `startApp` against the same `createOrderServer` the others use.
- **The heap-flag example (75%) can be mistaken for a rule**: the section states the arithmetic,
  the per-process multiplication and "measure", and the key's interview note repeats it.
- **`docker stop` timing and exit codes differ by runtime and cgroup version**: all printed values
  say "Docker 29.9.3, cgroup v1"; cgroup v2 is **not run**.
- **Cleanup of containers and images**: a probe that fails midway could leave a container; the
  trap removes by name, `docker ps -a` and `docker images` listings end the probe and are
  saved; **the daemon is stopped only if the probe started it**.
- **Word budget** (5,900) holds only if 4.11.16 stays at 1,400 and 4.11.4 at 400: the key carries
  ten interview notes and six solutions; the trim order above names what goes first; the
  4.9 and 4.10 histories add 600 to 900 words in the fix pass, which the 1,100 reserve covers.
- **Prototype confidence**: only scratch scripts ran; **no lab test exists**. Test counts (21 and
  16) are targets from the 4.9 and 4.10 pattern, **not results**; mutant counts are estimates.
- **Security wording**: the chapter teaches running **your own** service safely; it does not teach
  attacking a container. A fake token only; no secret in an image layer (3.11.3's `ARG` lesson is
  cited: the Dockerfile has **no** secret `ARG`).

## Mutant-probe plans

**The 4.10 lessons are binding** (4.10 review: Lab A 207 mutants run, 14 survived; Lab B 254 run, 42
survived; each survivor exposed a missing test or was an equivalent mutant): **(1) mutants are
generated by operator class from the source, not hand-picked** (a small `mutate.mjs` per probe:
relational and boundary operators, `&&`/`||`, `!`, `true`/`false`, numeric literals (±1, 0), string
literals in conditions and in `status`/header names, statement deletion, `return` deletion,
argument swaps, step-order swaps): every candidate the generator emits is **either run or listed as
skipped with a reason**; **(2) the book reports generated / run / killed / survived / hung and lists
ALL survivors** (file, line, operator, one-line reason: equivalent, untested wiring, constant
text, demo-only); **no "expected few" is claimed before the run**; **(3) each survivor is
reviewed** and either gets a test (then re-run) or stays listed with its reason; **(4) every
mutant script runs twice in a scratch copy with identical verdicts**, matches leftovers by command
line and working directory, ends with the `git diff` check and a leftover listing (4.9 review F-19);
**(5) a mutant that makes a test hang is `hung` (killed by `timeout`), counted separately**; a
spawn test per mutant is slow, so each mutant runs **only the test files of its module** (`node
--test server/test/<file>`), serially, with a per-mutant `timeout 60`.

**Plan: about 225 mutants across the two labs (190 to 250), plus about 100 for the exercises.**

- **Lab A** (`examples/4.11/probe-lab-a-mutants.sh`, about **125**): `shutdown.mts` about 38 (step
  order reversed or swapped; failing step stops the run; exit code 1 -> 0 on failure; `exit`
  before `flush`; `flush` skipped; timeout compare `>=`/`>`; timer not `unref`; deadline never
  aborts the signal; `run` not idempotent; second signal does not force exit; `SIGINT` not
  registered; remover leaves one listener; forced log without the step name; active-resources
  field removed; per-step instead of total budget; `exit(0)` on forced); `shutdown-config.mts` about
  16 (each default, each bound `min`/`max` ±1, the digits regex, the refine `<` -> `<=`, `ConfigError`
  naming the value); `drain.mts` about 28 (`close` not called; `closeIdleConnections` removed;
  `closeAllConnections` before the deadline or never; `forced` flag wrong; deadline compare;
  timer not cleared; resolves before `'close'`; a second call rejects; the `signal` ignored);
  `probes.mts` about 30 (`/livez` status; `/readyz` 200 <-> 503; the draining state not flipping
  readiness; `connection: close` always or never; 405 and `allow` removed; HEAD answered with a
  body; `cache-control` removed; pass-through broken; a throwing check not caught; reasons
  dropped; path match by `startsWith`); the spawn tests' fixture about 13 (a slow upload cut;
  exit codes). **All survivors disclosed.** *Forecast of survivor classes (not a claim)*: log
  message wording; the reasons array's order; `cache-control` if no test reads it (**then add a
  test**); the fixture's own wiring; the timer `unref` (a test can assert `hasRef()` on an injected
  timer: **planned, so a survivor here is a gap**).
- **Lab B** (`examples/4.11/probe-lab-b-mutants.sh`, about **100**): `start-app.mts` about 28
  (step order; diagnostics not stopped; sampler/loop stop removed; `markReady` before `listen`
  resolves; the readiness grace skipped; the store close skipped; config error swallowed;
  `who` fields dropped); `cluster-stop.mts` about 30 (`stopRestarts` after the signals or never;
  workers signalled twice; a dead worker signalled; `SIGKILL` skipped; deadline compare; resolved
  too early; `exited`/`killed` counts swapped); `serve-prod.mts` about 16 (exit code 2/1/0
  swapped; `WORKERS` parsing; signal forwarding removed; the cluster branch condition); the
  container files about 26 (`USER node` removed; shell-form `CMD`; `HEALTHCHECK` on `/readyz`;
  digest changed; `terminationGracePeriodSeconds` lowered below the sum; `npm ci` without
  `--omit=dev`; `:latest`). **A Dockerfile or YAML mutant that no test reads is a survivor and is
  listed as such** (Docker behaviour is claimed only from the demo; a survivor here is expected
  for constants no test pins, e.g. `periodSeconds`, `EXPOSE`, and **is disclosed, not hidden**).
- **Exercises** (`probe-exercise-mutants.sh`, about **100**; 4.10: 103 run, 99 killed): each of the
  six solutions mutated; **plan at least 90% killed**, every survivor listed with a reason.
- Every mutant script **runs in a copy, ends with the `git diff` check and the leftover listing**,
  and the docker demo is **not** part of the mutant run (no mutant touches Docker; the container
  files are text).

## Consequences

- **For Part 05 and later**: the shutdown coordinator, the probe routes and the container files
  are the shape a framework's lifecycle hooks (5.10: `onApplicationShutdown`, a health module)
  reproduce; the chapter says so in **one** forward sentence and builds nothing for a framework.
- **For 9.3 and 9.7**: readiness and the `Connection: close` drain are what a balancer observes;
  a probe is not a metric and `/readyz`'s body is not a dashboard: one forward sentence each.
- **For 10.7**: the spawn tests (a slow upload, SIGTERM, exit 0) are the **regression form** of a
  shutdown test; a soak test that sends SIGTERM under load is 10.7's.
- **For Part 06**: the shutdown order has a slot for a connection pool: "close the pool after the
  server is drained and before the flush" (named in 4.11.4 with a `// Part 06` comment in no file:
  a sentence only).
- **For Part 08**: non-root, no secret in the image, a minimal image and scanning are security
  controls: named and handed over, not taught.
- **Part 04 closes**: 4.11.16's summary names the through-line (the loop, threads, buffers,
  streams, files, events, HTTP, configuration and logs, processes, diagnostics, stopping); **the
  Part plan's guarantees are checked at the end**: `npm test` and `npm run typecheck` pass,
  the progress log records the real test count, `check-refs` and `check-book` pass, the glossary
  rows exist. **The Part review (a separate task) reads the whole of Part 04.**
