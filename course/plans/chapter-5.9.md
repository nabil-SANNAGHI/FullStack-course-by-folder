# Chapter 5.9 — Microservices & Transports

Status: approved (automatic, 2026-12-31)

Part: 05 (ninth chapter). Binding: course/plans/part-05.md (term ownership section 3,
allowed-before-taught section 4, lab arc section 6 row 5.9, risks section 9, decisions D1-D17),
the Chapter 5.1 to 5.8 outcomes (course/plans/chapter-5.1.md to chapter-5.8.md,
reviews/chapter-5.1.md to chapter-5.8.md, D18-D370) and course/plans/section-brief-part-05.md.
Written 2026-12-31 on Node.js 26.15.1 (the container restarted; the 5.8 runs were on 26.14.0)
against the tree at HEAD `f76e4d6` (the lock-only `ws` fix after "Chapter 5.8 complete"
`b89c491`: `cd acme-orders && npm test` and `npm run test:nest` **246 passed, 0 skipped** at the
close of 5.8; the gates of this commit re-run them, see "Gates"). The lab prototype
(`examples/5.9/plan-probes/lab-prototype/`) ran the whole Nest suite and the shared contract
suites on a **copy**; `acme-orders/`, `server/src` and `api-express/src` were not touched by this
planning pass. Standing author delegation: approved automatically; every open decision took the
planner's recommendation and is logged in course/decisions.md as D371 to D386.

Prerequisites (cross-referenced, never re-taught): 1.7.2 (`AppError`, `retryable`), 1.7.6
(`retry` with backoff), 3.7.9 (idempotency key, claim), 4.6.7 (`AsyncLocalStorage`: lost across a
process), 4.7 (`node:http` and `fetch` between services: the comparison), 4.9 (child processes:
the comparison and `fork`), 4.11.3 to 4.11.6 (draining, shutdown order, probes), 5.3.5 to 5.3.10
(providers, modules, dynamic modules, lifecycle hooks, the testing module), 5.4 (DTO pipes), 5.5.4
(`ExecutionContext`, `getType()`, `switchToRpc()`), 5.5.6 (`Observable`, `pipe`, `timeout`, `retry`,
`firstValueFrom`), 5.5.9 (filters), 5.6.7 to 5.6.10 (`TenantContext`, `runAsTenant`), 5.7.8
(`afterCommit`), 5.8.4 (the tenant travels in the job), 5.8.7 (`@OnEvent`, the in-process event),
5.8.8 (idempotency by key), 5.8.10 (shutdown order). Forward (one plain sentence each,
"Chapter"): 5.10 (the host that runs `app.close()` and the health route), 6.12 (Redis in depth),
7.6 (gRPC), 7.7 (WebSockets), 7.9 (message queues, brokers, delivery guarantees: "at-least-once"
and "at-most-once" in **one sentence**), 7.10 (the outbox), 8.x (tracing a request across
services), 9.6 (reliability patterns: circuit breaker, bulkhead).

## Scope

One idea carries the chapter: **a call that leaves the process stops being a function call: it
becomes a message with a pattern, a payload and a transport, and nothing the process gave for
free crosses with it (the tenant, the request id, the error type, the answer, the deadline); each
of those has to be put on the wire on purpose, and what the wire promises (that someone
answers, that an event arrives) is less than it looks**. The order follows what the reader
needs. **First one service** (two sections): what a microservice and a transport are in Nest and a
first service on `Transport.TCP` with the bytes on the socket and what the JSON wire keeps and
loses; **message patterns and event patterns** (`@MessagePattern` with `send`, `@EventPattern`
with `emit`, why `emit` resolves before the handler has run). **Then the caller** (one section):
the `ClientProxy`, `ClientsModule`, a wrapper the feature owns, the **timeout** (which does not
cancel the handler) and the **retry** (which repeats a side effect). **Then what goes wrong across
the wire** (three sections): errors (`RpcException`, the plain `Error` that becomes "Internal server
error", a filter, a guard in an RPC context), **context** (the envelope, the packet metadata and
the pre-request hook; `AsyncLocalStorage` does not cross), and **is it alive** (the status streams,
a ping check, a restart, a close with a request in flight). **Then where it runs** (two
sections): the **hybrid application** (HTTP and TCP in one process, `inheritAppConfig` and the
guard that breaks) and **Redis and the other transports** (the Redis run against a throwaway
`redis-server`: publish/subscribe semantics; NATS, MQTT, RabbitMQ, Kafka and gRPC named, not run).
**Last, testing and when not to split** (one section: three test levels, port 0, a fake client, and
the decision rule). **Two labs** assemble it into `acme-orders` (Lab A: the quote service, the
envelope, the client with a deadline, the audit consumer and its publisher; Lab B: the hybrid app,
the failure paths, the mutants). Boundaries: **brokers and delivery guarantees are Chapter 7.9;
Redis itself is Chapter 6.12; gRPC is 7.6; WebSockets are 7.7; resilience patterns are 9.6;
production wiring is 5.10**. Redis runs only in `examples/5.9` against a throwaway
`redis-server`; **`npm test` needs no Redis, no Docker and no fixed port**.

Prototype evidence: every claim below marked P-number was run (see "Verified facts"). The Part
plan's 9 core sections and 16 files stay **9 core and 16 files at 6,200 words** (D371; the Part
plan said 6,300: the author's 5.8 budget is kept, 5.8 landed at 6,2xx after its fix pass).

## Sources and what could not be fetched

Fetched on 2026-12-31 (status 200, saved in `examples/5.9/plan-probes/10-reading-output.txt`):
`nodejs.org/docs/v26.14.0/api/async_context.md` (Stability 2, stable), `.../net.md`
(`server.address()`), and `raw.githubusercontent.com/nestjs/nest/master/packages/microservices/
server/server-tcp.ts` (the TCP server's source; the README path answered 404). The npm registry
(`npm view`) and the **installed tarball's typings and compiled sources** are the authority for
every signature and default. **Not reachable (the proxy refuses; status 000 or 403)**:
docs.nestjs.com (every microservices page), redis.io, npmjs.com. A fact taken from those pages is
written "recalled, verify at <page>" and **never quoted**; facts read from typings or sources or
run in a probe are marked as such. Each core section ends its version box with the page to verify
(`https://docs.nestjs.com/microservices/basics`, `.../redis`, `.../exception-filters`,
`.../faq/hybrid-application`, `.../custom-transport`; `https://redis.io/docs/` for pub/sub).

**What is recalled and what is verified.** Verified by a run or a source read (and so allowed to
be stated as fact): the TCP framing (`<length>#<JSON>`), `Transport` enum values, the TCP default
host and port, every behaviour in P2 to P9 and P11, the Redis channel names and payloads (P8), the
hook signatures (typings). **Recalled, verify at the page named**: the full list of what a
`@Payload()` or `@Ctx()` can be for each transport; NATS queue groups, Kafka consumer groups,
RabbitMQ acknowledgements and gRPC `.proto` files (named only, one sentence each, never run); what
the docs say about "microservice" as an architecture; the `@Client()` decorator (typings only);
`retryAttempts` and `retryDelay` of the TCP options (typed, read in `server-tcp.js` as a retry of
`listen()`; not run); `deferInitialization` (typed, not run). A section that needs one of these
says "recalled, verify at <page>".

## Versions

Verified 2026-12-31 against the registry and a scratch install (`01-registry-output.txt`);
course/versions.md is updated by this plan commit.

| Package | Version | Notes (read from the registry, the install or the typings) |
| --- | --- | --- |
| `@nestjs/microservices` | 12.8.0 (npm `latest`) | ESM (`type: module`); dependencies `tslib` 2.9.1, `iterare` 1.2.1; **no `engines` field**; peers core and common `^12.0.0`, `rxjs` `^7.1.0`, `reflect-metadata`; **every transport library is an optional peer** (`ioredis`, `kafkajs`, `mqtt`, `amqplib`, `amqp-connection-manager`, `@nats-io/transport-node`, `@grpc/grpc-js`, `@nestjs/websockets`); `Transport` enum TCP 0, REDIS 1, NATS 2, MQTT 3, GRPC 4, RMQ 5, KAFKA 6 |
| `@nestjs/core` / `common` / `testing` / `platform-express` | 12.8.0 | as 5.3 to 5.8 |
| `ioredis` | 6.2.0 | the only transport library run (P8); `*` is its peer range, so the book says "the repository pins 6.2.0", never "required" |
| Redis (local) | 7.0.15 (`/usr/bin/redis-server`, reinstall **not** needed) | throwaway, free port, `--save "" --appendonly no`, stopped by the pid the script started |
| `kafkajs` 2.2.4, `mqtt` 5.18.1, `amqplib` 2.4.5, `@nats-io/transport-node` 3.5.0, `@grpc/grpc-js` 1.14.7 | registry latest | **named, never installed in the repository** |

Where they live: `@nestjs/microservices` becomes a **dependency of `acme-orders`** (Lab A) and a
**root `devDependency`** for `examples/5.9/` (added by the **5.9.2 writer**, the first section
that runs it: `npm install --save-exact --save-dev @nestjs/microservices@12.8.0` at the root;
`ioredis`, `rxjs` and `@nestjs/testing` are already root dependencies). **This plan commit installs
nothing in the repository** (the probes use a scratch install, `plan-probes/install-scratch.sh`).
The Lab A writer runs `npm install --save-exact @nestjs/microservices@12.8.0` in `acme-orders` and
records the lock-file change in the section log (D372).

## Verified facts already in hand (plan probes; leads, not facts)

All on Node v26.15.1; every probe ran **twice with identical output** (`*-output.txt` and
`*-output-run1.txt`, `cmp` equal; temp names stripped, no port, no pid, no duration printed).

| # | Fact | Saved run |
| --- | --- | --- |
| P1 | Versions of the table resolve exactly; `Transport` enum; TCP default host `localhost`, **port 3000** (a service started with no options takes 3000); `TcpOptions` names (`host`, `port`, `retryAttempts`, `retryDelay`, `serializer`, `deserializer`, `tlsOptions`, `socketClass`, `maxBufferSize`, `incompleteMessageTimeout`, `messageReceiveTimeout`, `maxSendBufferSize`, `drainTimeout`, `maxConcurrentMessages`, `gracefulShutdown`, `gracePeriod`); `ClientProxy` members (`status`, `connect`, `close`, `on`, `unwrap`, `send`, `emit`, `setOnDispatchHook`); `PacketMetadata = Record<string, string>`; `RpcException(error: string \| object)`; hybrid options `inheritAppConfig`, `deferInitialization`; delimiter `#` in `json-socket.js` | `01-registry-output.txt` |
| P2 | `NestFactory.createMicroservice` with `port: 0`: **the real port is read back** with `app.unwrap<net.Server>().address()` (no fixed port in any test); round trip; `@Ctx() TcpContext.getPattern()`; an object pattern `{ cmd: "sum" }` works; a handler returning an `Observable` of 1, 2, 3 gives `lastValueFrom` 3 and `toArray` `[1,2,3]`; **JSON wire: a `Date` becomes a string, a `Map` and a `Set` become `{}`, `undefined` is dropped, `NaN` becomes `null`**; a `BigInt` in the request fails on the client (`Do not know how to serialize a BigInt`), in the reply it is `{"status":"error","message":"Internal server error"}`; the raw frame is `<len>#{"pattern":..,"data":..,"id":..}` and the reply `<len>#{"response":..,"isDisposed":true,"id":..}` | `02-tcp-roundtrip-output.txt` |
| P3 | **`emit()` resolves (with `undefined`) before a slow event handler is done** (a gate shows the order); two `@EventPattern` handlers of one pattern **both run**; a throwing event handler: the emitter hears nothing; `emit` to a pattern with no handler: resolves, no error; `send` to an **event-only** pattern **runs the event handlers and replies with an object that is not the handler's result** (`{"current": ...}`; observed, never to be relied on); **the same string as a `@MessagePattern` and an `@EventPattern`: `emit` never reaches the event handler** (observed: `false`); a request sent after an event on one connection is answered after the event's handler has started: the **barrier** that replaces a clock wait | `03-patterns-output.txt` |
| P4 | Failures as the caller sees them: `RpcException("text")` -> `{"status":"error","message":"text"}`; `RpcException({code, message})` -> that object; a plain `Error` -> `{"status":"error","message":"Internal server error"}` (the text never leaves); a `@Catch(AppError)` filter returning `throwError(() => ({status, code, message}))` -> that object; **a guard that returns `false` -> `"Forbidden resource"`**, `context.getType()` is `"rpc"` and `switchToRpc().getData()` is the payload; **`timeout(20)` -> `TimeoutError`, and the handler still ran to the end** (a gate); **`retry({ count: 2 })` on a failing `charge` -> three runs, `charged` 3** (a side effect repeats); a client for a port nobody listens on: `Error` `connect ECONNREFUSED` (the address is in the message: strip it); a server closed with a request in flight: `Connection closed`; **with `gracefulShutdown: true` the same close lets the request finish and the caller gets its reply** | `04-errors-timeouts-output.txt` |
| P5 | **`AsyncLocalStorage` does not reach the handler, even in the same process** (the store is `null`); an **envelope** `{ meta: { tenant, requestId }, payload }` plus `als.run` in the handler works; an envelope without a tenant -> `RpcException({ code: "NO_TENANT" })`; **`client.setOnDispatchHook((packet) => { packet.metadata = {...} })` and `app.registerPreRequestHook((context, next) => ...)` carry the tenant and request id in the packet** (the handler's `als.getStore()` is set by wrapping `next().subscribe` in `als.run`); no store on the caller -> no metadata | `05-context-output.txt` |
| P6 | Hybrid (`NestFactory.create`, `connectMicroservice`, `startAllMicroservices`, `listen`): one function behind a `@Get` and a `@MessagePattern`; **a global filter reaches the microservice only with `inheritAppConfig: true`** (the `host.getType()` is `"rpc"` there; without it the same error is "Internal server error"); `app.close()` runs `onModuleDestroy` once and **closes the TCP port** (a connection is then refused); a client registered at module construction cannot know a port that a later server chooses (see P9 for the fix) | `06-hybrid-output.txt` |
| P7 | `client.status` is `[]` before `connect()`, `["connected"]` after, `"disconnected"` when the server closes (**before** any request fails); `NestMicroservice.status` shows `["connected"]` after `listen()`; a ping check with a deadline gives `up`, `down: timeout` (a held handler), `down: refused` (closed); **no reconnect loop: after the service restarts on the same port the next `send` reconnects** (`["connected","disconnected","connected"]`) | `07-health-status-output.txt` |
| P8 | `Transport.REDIS` against a throwaway server: the channels are `<pattern>` (request or event) and `<pattern>.reply`; payloads `{"pattern":..,"data":..,"id":..}` and `{"response":..,"isDisposed":true,"id":..}` (an event has no `id`); **an event published while nobody is subscribed is lost**; **two services subscribed to one pattern both handle one request** (the caller gets one reply; both handlers ran); **a request with no service never fails by itself**: only the caller's `timeout` ends it (`TimeoutError`) | `08-redis-transport-output.txt` |
| P9 | Testing: a handler is a class (level 1, no transport); a Nest testing module as a **real TCP service on port 0** with `overrideProvider` (level 2); an API module whose client is built from the port the service reported: `ClientsModule.registerAsync([{ name, extraProviders: [{ provide: "PORT", useValue: port }], inject: ["PORT"], useFactory }])`; the API module's `close()` **closes its clients** (sockets on the service 1 -> 0, awaited by yielding, not by sleeping); a fake `{ send }` (level 3) needs no socket | `09-testing-output.txt` |
| P10 | Which documentation hosts answered (above) | `10-reading-output.txt` |
| P11 | **Two real processes** (`fork` of the same compiled file; the child reports its port over IPC): the parent's `AsyncLocalStorage` store and its counter are not in the child (`store: null`, `counterInChild: 1`, different pid); the child killed by `SIGKILL` (the pid the probe started): `client.status` goes `["connected","disconnected"]`, a later `send` fails `connect ECONNREFUSED` | `11-two-processes-output.txt` |
| P12 | The lab prototype: type-check 0 errors; **281 Nest tests pass** (246 + 35 new); the shared contract suites unchanged (Part 04 server 21/21, Express 24/24); no leftover process | `12-lab-prototype-output.txt` |
| P13 | Mutation forecast: **46 hand-written mutants** of the prototype, serial, each under `timeout`: **32 killed, 7 survived, 7 hung** (a hung mutant is detected by the timeout, not proved: see the F-3 rule below) | `13-mutants-output.txt`, `lab-prototype/mutants.py` |

### Plan facts that the probes contradict or extend (the Part plan or a closed section said otherwise)

1. **Part plan row 5.9 lists the files `quote.service`, `quote.controller`, `quote.client`,
   `envelope`**. The prototype needs more files to keep one idea each: `quote.dto`, `quote.handler`
   (the message-pattern door, which is not an HTTP controller), `quotes.controller` (the HTTP
   `POST /quotes`), `quote-client`, `quote.modules`, `service` (the starter), and the audit trio
   (`audit-log`, `audit.handler`, `order-audit.publisher`). D373 records the names.
2. **Part plan said "target +24 (about 837)"**; the base is now 246 Nest tests and the prototype
   adds **35** (281; `npm test` 669 + 281 = **950**). The Lab writers recompute from the real run.
3. **Part plan said Redis transport is "shown in `examples/5.9/`" only**; kept, and P8 shows why it
   cannot be the lab's transport: pub/sub gives no failure on a missing service and runs a
   request on every subscribed service (D378).
4. **5.5.4 says `switchToWs()` is "for Chapter 5.9"** (a closed section, not edited): **the RPC
   context of a transport is `switchToRpc()`**; `switchToWs()` is for WebSocket gateways (7.7).
   5.9.5 says it once, in one sentence, with the P4 run (`getType()` is `"rpc"`).
5. **A plain `Error` in a handler reaches the caller as "Internal server error", never its text**
   (P4); the book states it as the rule that makes `RpcException` with a code necessary.
6. **A timeout does not cancel the handler** (P4) and **a retry repeats a side effect** (P4): both
   are shown with a counter, and the second pays the promise of 5.8.8 (idempotency by key).
7. **`inheritAppConfig: true` applies the HTTP app's `APP_GUARD` and `APP_FILTER` providers to
   message handlers** (P6 and the lab prototype's hybrid test): the Acme `BearerGuard` reads
   `request.headers.authorization` and fails with a `TypeError` on a message (the caller gets
   "Internal server error", the log has `request failed` with code `INTERNAL`); **with the default
   `false`, none of the HTTP pipeline applies to a message, so a TCP port is unauthenticated** and
   must be bound to a private interface. Both are stated in 5.9.8 and tested in Lab B.
8. **The TCP server's default port is 3000** (P1): a service started with no options takes the
   port that many dev servers use. Every example and test passes `port: 0` and reads the real port
   back; ports **3745 to 3749** are reserved for the one manual demo at a time (D374).
9. **Nest 12.8.0 ships hooks for context** (`setOnDispatchHook`, `registerPreRequestHook`,
   `setOnProcessingStartHook`); the book teaches the envelope first (it works on every
   transport and every version) and the metadata hooks second, with the version box saying "12.8.0
   typings, docs not reachable: recalled, verify at docs.nestjs.com/microservices/basics".
10. **Process-wide state**: `Logger.overrideLogger(false)` silences the client's own log line
    (the Redis client logs `Connected to Redis` with a pid and a time); an example that runs a
    transport client sets it (P8).

## Sections (16)

Sixteen files, the anatomy of 5.1 to 5.8 (one why, **nine** core, two labs, clinic, exercises,
one questions file, one answers file): `5.9.01` to `5.9.16`, written to
`book/05-express-nestjs/`. The word target is **6,200** (D371); **ceilings are +8% of the target,
decided here so the fix pass need not raise them** (the 5.7 and 5.8 reviews' lesson).

| # | Section | File | Anatomy item | Words | Ceiling |
| --- | --- | --- | --- | --- | --- |
| 1 | Why this matters, objectives, prerequisites | 5.9.01-why-this-matters.md | 1, 2 | 190 | 205 |
| 2 | From a function call to a message: the first service on TCP | 5.9.02-call-to-message.md | 3 | 380 | 410 |
| 3 | Message patterns and event patterns: `send` against `emit` | 5.9.03-message-and-event-patterns.md | 3 | 390 | 421 |
| 4 | The client: `ClientProxy`, `ClientsModule`, timeouts and retries | 5.9.04-client-timeouts-retries.md | 3 | 370 | 400 |
| 5 | Errors across the wire: `RpcException` and the caller | 5.9.05-errors-across-the-wire.md | 3 | 370 | 400 |
| 6 | Context across a process: the envelope | 5.9.06-context-across-processes.md | 3 | 350 | 378 |
| 7 | Is the other service alive? Status, a ping and a close | 5.9.07-is-it-alive.md | 3 | 340 | 367 |
| 8 | The hybrid application | 5.9.08-hybrid-application.md | 3 | 330 | 356 |
| 9 | Redis and the other transports | 5.9.09-redis-and-other-transports.md | 3 | 360 | 389 |
| 10 | Testing a microservice, and when not to split | 5.9.10-testing-and-when-not-to-split.md | 3 | 360 | 389 |
| 11 | Guided lab A: the quote service, the envelope and the audit consumer | 5.9.11-lab-quote-service.md | 4 | 380 | 410 |
| 12 | Guided lab B: the hybrid app, the failure paths and the mutants | 5.9.12-lab-hybrid-failures-mutants.md | 4 | 370 | 400 |
| 13 | Common mistakes and debugging clinic | 5.9.13-common-mistakes.md | 5 | 230 | 248 |
| 14 | Exercises (6) | 5.9.14-exercises.md | 6 | 130 | 140 |
| 15 | Interview (10) and quiz (9) | 5.9.15-interview-quiz.md | 7, 8 | 250 | 270 |
| 16 | Summary, cheat sheet, further reading, answer key | 5.9.16-summary-answer-key.md | 9, 10 | 1,400 | 1,450 (hard stop) |

Total **6,200** prose words (headings count), **under the 7,000 hard cap** (the sum of the targets
is 190+380+390+370+370+350+340+330+360+360+380+370+230+130+250+1,400 = 6,200). Lessons of the 5.8
review applied (5.8 planned 6,200, drafted 5,835 and ended near 6,240 after F-4's +150 words for
steps 2 and 6): sections land at 90 to 95% of target, so the **non-key sections total 4,800** and
are expected to land at about 4,350 to 4,560; **steps 2 (intuition) and 6 (what if) are written in
the first draft of every core section, in one or two sentences each, and counted in the targets
above** (the table of pictures below fixes them); the key at 1,400 to 1,450; **expected draft 5,800
to 6,050; the chapter must land at or below 6,300 before review and at or below 6,950 after it**.
**The key's hard stop is 1,450 words of prose: if its prose would pass 1,450, its writer reports
before writing more.** Writers land on target; the +8% ceilings are not raised later.

**Trim order** if the chapter lands over 6,300 after the writers return (never merge a core
section away; each teaches one idea): (1) 5.9.11 and 5.9.12 keep only the arithmetic and the run
summaries (the files carry the code); (2) 5.9.9 keeps the Redis run and one sentence per other
transport (drop the pub/sub paragraph to two sentences); (3) 5.9.10's decision rule to a numbered
sentence list of three (keep the three test levels and the port-0 run); (4) 5.9.6's metadata-hook
paragraph to two sentences (keep the envelope and the ALS run); (5) 5.9.7's graceful-close
paragraph to two sentences (keep the status run and the ping check); (6) 5.9.3's serialisation
paragraph to one sentence (keep the `Date` and `Map` lines of the run).

All sixteen files are **generated** from committed templates as 5.1 to 5.8 did (D18, D47, D83).
**D262's `closedAt` rule, applied again (this plan commit does it, D386)**:
`examples/5.8/check-blocks.mjs` has `const closedAt = "b89c491"` (the Chapter 5.8 close), so a
closed 5.8 section can never print a live file that Lab A changes. The 5.9 scaffolding is **already
in this plan commit**: `examples/5.9/{build-section.mjs, build-key.mjs, check-blocks.mjs,
samples.mjs, templates/}` (`build-key.mjs` skips until `examples/5.9/key-template.md` exists;
`check-blocks.mjs` has `closedAt = null` until the first Chapter 5.10 commit sets it and reads the
chapter-state folders of 5.1 to 5.9; the checkers of 5.1 to 5.8 also read `examples/5.9/
chapter-state`); `"5.9/**"` is in the `exclude` of `examples/tsconfig.json`, `5.9/**/*.mts` is in
`examples/tsconfig.nest.json`'s `include` (so `tsconfig.nest.build.json`, which extends it, builds
5.9 too: **the guard of D362 applies: an example that imports `acme-orders` must be added to
`tsconfig.nest.build.json`'s `exclude` the day it is written, and `typecheck:examples` fails
otherwise**), and `scripts/typecheck-examples.mjs`'s Nest pattern is
`examples/{5.3,5.4,5.5,5.6,5.7,5.8,5.9}/**/*.mts`. Every generated file starts with
`[//]: # (Generated by build-section.mjs from templates/...; edit it.)`. CLAUDE.md and
course/style-guide.md already say "4.7-5.x": **no edit to either**. `examples/5.9/plan-probes/` is
all `.txt`, `.sh`, `.py` and `.mts.txt`: ignored by every config.

### Running the Nest examples (D135, reused)

`node scripts/run-nest-example.mjs examples/5.9/<file>.mts`. **Examples that need Redis** (5.9.9)
are plain `.mts` files that read `REDIS_PORT` from the environment and are run by
`examples/5.9/probe-redis.sh`, which starts a throwaway `redis-server` on a free port, runs them
(twice) and stops **only the pid it started** (`plan-probes/redis-throwaway.sh` is the model).
**Examples that fork a child** (5.9.6, 5.9.7) run the compiled file of themselves with an argument
(`process.argv[1]`), as P11 does, and kill the child by the pid `fork` returned. Examples set
`Logger.overrideLogger(false)` when a client or a server would log a pid and a time (P8).

### Section detail

Each core section follows the nine teaching steps of course/style-guide.md section 2, with the
lessons of the 5.1 to 5.8 reviews: **step 1 states what breaks (a symptom the reader would
see)**, **step 2 is the intuition in the table below (one or two sentences, before the
definition)**, **step 6 is a one-line what-if with its saved output**, **step 7 is a real
broken-code walkthrough with a saved run in every core section**, **a `::: version` box in every
core section**, every term defined or cross-referenced before use (the "Terms" table fixes where;
**"gate", "barrier" and "tick" are defined where first used: "gate" is 5.8.2's, a promise the
program resolves by hand, and a section that uses it names that section; "barrier" is defined in
5.9.3**), **no cause stated as fact without a saved run or a quoted source line**, **every API an
example or an exercise uses is taught earlier in this chapter or in a closed one** (the writer
greps the book), **every cut copy or helper a section's examples depend on is printed in the first
section that uses it** (the 5.7 F-1 lesson: `examples/5.9/quote-cut.mts` is printed in 5.9.2 with
the roles of its parts), and **every cross-reference to a file names the file** (the 5.8 F-16
lesson). Examples live in `examples/5.9/` and print no port, pid, `Date`, absolute path,
duration or stack frame; each Nest example creates its microservice or app with `{ logger: false,
abortOnError: false }`, closes it in `finally`, uses `port: 0` and reads the real port back with
`unwrap<net.Server>().address()`, calls HTTP with `fetch` under `AbortSignal.timeout`, and runs
under `timeout`. Each example has a saved `*-output.txt`, a pasted block equal to the saved file
line for line (`check-blocks.mjs`), and one `probe-*.sh` per section that runs its examples
twice. Timing is measured with **a counter, a gate or a recorded order, never a wall-clock number
in the book and never a sleep**: a wait is for an event (a status value, a reply, a row). A
**client deadline** (`timeout(20)`) is a program's own parameter, not a wait the test depends
on: the held handler guarantees it fires. Examples do not import `acme-orders` except through the
cut copy; the labs use the real files. **Stub tokens are fixtures, never credentials.**
**Routes are reserved before examples use them**: `POST /quotes` (`200`, `405` for other methods
on `/quotes`; a service that is down or slow is `503 SUPPLIER_UNAVAILABLE`); **the patterns
`quote`, `ping` and `order.created`** are reserved the same way; no example invents a route or a
pattern that the lab then contradicts (the 5.7 F-8 lesson).

| # | Core section | Step 2 (intuition) | Step 6 (what if, with its run) | Step 7 (broken run) |
| --- | --- | --- | --- | --- |
| 2 | call to message | the colleague at the next desk against a letter with an address | the `types` call: a `Date` and a `Map` through the wire | a `BigInt` in the reply (P2) |
| 3 | message and event patterns | a question at a counter against a notice on a board | two handlers on one event pattern; the same string as a message pattern | `emit` awaited as if handled (P3 gate run) |
| 4 | the client | a phone call with a limit on your patience: hanging up does not stop the cook | `retry({ count: 2 })` on `charge` | a call with no deadline against a held handler |
| 5 | errors | a form stamped with a reason code against one stamped "unknown error" | a guard that returns `false` | a plain `Error` becomes "Internal server error" (P4) |
| 6 | context | a parcel with the sender's passport number written on the label; the courier's memory stays on the other side of the border | the metadata form with the two hooks | the handler with no tenant (`store: null`) |
| 7 | is it alive | the "open" sign on the door against knocking on it | `gracefulShutdown: true` | a request in flight when the server closes (P4) |
| 8 | hybrid | one shop, a front door with a doorman and a loading dock | `inheritAppConfig: true` | the guard that fails on a message (P6 and the prototype) |
| 9 | Redis and others | a radio broadcast against a phone call | a second subscribed service | a request with no service: nothing fails until the deadline (P8) |
| 10 | testing, when not to split | a rehearsal on a quiet stage, a stand-in actor, a read-through | the override of one provider (`n + 1000`) | a fixed port in a test (two files at once, `EADDRINUSE`; run in the clinic) |

1. **Why this matters, objectives, prerequisites** (190). Scenario with symptoms: the price
   calculation moves into its own service and the API calls it; a request that waits on a slow
   service hangs until the proxy cuts it at 30 s while the service keeps working; a failed call
   is retried and the customer is charged three times; the service logs "no tenant" because the
   request's context did not travel; the service's error text reaches a customer (or, worse, only
   "Internal server error" reaches the log). Objectives (10 verbs, each tied to a section) and
   prerequisites as the list above. Says once that **timings are not printed** (recorded orders,
   counters and gates) and that **a port is never printed**.
2. **From a function call to a message: the first service on TCP** (380). Step 1 symptom: calling
   `price(lines)` in the same process needs nothing; calling it in another process needs an
   address, bytes, a reply and a plan for failure. Define **microservice (Nest sense)** (a Nest
   application whose entry is a transport, not an HTTP port: `NestFactory.createMicroservice`),
   **transport** (the layer that moves a packet: TCP here), **message** (pattern, data, id),
   **pattern**, the service as **an ordinary module** (a controller whose methods carry
   `@MessagePattern`), **serialisation** (the wire is JSON: P2's `Date`, `Map`, `undefined`,
   `NaN`, `BigInt`), and the **framing** (`<length>#<JSON>`, read from `json-socket.js` and shown
   as the raw frame, P2). Runs: the service on `port: 0`, the port read back, the round trip,
   the raw bytes. Step 6: the `types` call. Step 7: the `BigInt` in the reply (`{"status":"error",
   "message":"Internal server error"}`: the server's serialiser fails and the caller learns
   nothing). Step 8: a transport against `fetch` (4.7: HTTP gives status codes, headers and
   caching for free; a transport gives a pattern and a reply; microservice is a deployment
   choice, not a better design). Step 9: **security: a TCP service has no authentication; bind it
   to `127.0.0.1` or a private network** (the default host is `localhost`, P1) and the 3000
   default. Prints `examples/5.9/quote-cut.mts` (a cut copy of the pricer: `Line`, `Quote`,
   `price`, with the roles of its parts). Version box: `@nestjs/microservices` 12.8.0, ESM, no
   `engines`, optional peers, TCP defaults; "recalled, verify at docs.nestjs.com/microservices/
   basics".
3. **Message patterns and event patterns: `send` against `emit`** (390). Step 1 symptom: an
   `emit` followed at once by a read of what the handler should have done finds nothing. Define
   **`@MessagePattern`** and **`send`** (a request that waits for one reply: an `Observable`, taught
   in 5.5.6, so `firstValueFrom`), **`@EventPattern`** and **`emit`** (a notification: no reply,
   resolves when the packet is **written**, P3), **gate** (cross-reference 5.8.2) and **barrier**
   (defined here: a request sent after an event on one connection is answered after the event's
   handler has started, so it replaces a wait for the clock; run in P3). Teaches: both handlers of
   an event pattern run; a handler's error never reaches the emitter (the same lesson as 5.8.7's
   listener, one process further); an event to nobody is not an error; **never `send` to an event
   pattern (observed: the handlers run and the reply is not their result) and never give a message
   and an event the same pattern string (observed: `emit` does not reach the event handler)**;
   at-most-once in **one sentence**, "Chapter 7.9". Runs: the `slow.event` gate run, the two
   handlers, `boom`, `nobody.listens`, `send` to an event pattern, the shared string. Step 8:
   request and response against an event (when the caller needs the result or the failure,
   `send`; when the caller must not wait, `emit` and accept that it can be lost). Step 9: an
   event handler needs the **idempotent consumer** (5.8.8's key idea) when two services can see
   one event (the next sections show why); named. Version box: `emit` resolving with `undefined`
   was observed on 12.8.0; "recalled, verify at docs.nestjs.com/microservices/basics".
4. **The client: `ClientProxy`, `ClientsModule`, timeouts and retries** (370). Step 1 symptom: a
   call with no deadline against a handler that never answers never settles (the run shows it
   pending with a counter, then the deadline form). Define **`ClientProxy`** (`connect`, `send`,
   `emit`, `close`, `status`), **`ClientsModule.register` and `registerAsync`** (a named client
   provider; `registerAsync` with `extraProviders`, `inject`, `useFactory`, P9), **a client
   wrapper the feature owns** (`QuoteClient`: the feature depends on its own small class, not on
   `ClientProxy`: 5.7.2's port idea one more time), **deadline** (`timeout(ms)`, 5.5.6; the error
   is `TimeoutError`), and the two facts of P4: **a timeout does not cancel the handler** (the gate
   run) and **a retry repeats a side effect** (`charged` 3), which is why a retried message needs
   an idempotency key (5.8.8) or a retry only on a `retryable` error (1.7.2, 5.8.3). Closing: the
   app's `close()` closes its clients (P9: 1 -> 0 sockets). Step 6: `retry({ count: 2 })`. Step 7:
   the call with no deadline. Step 8: `ClientsModule` against `ClientProxyFactory.create` (the
   factory builds one outside the DI; the module closes it with the app); a client wrapper
   against injecting `ClientProxy` everywhere. Step 9: **a deadline belongs to every call**;
   circuit breakers and bulkheads are 9.6 (named, not built); testing: `fakeClient` (5.9.10). Version
   box: the typings' `status` stream and `setOnDispatchHook` are 12.8.0; "recalled, verify at
   docs.nestjs.com/microservices/basics".
5. **Errors across the wire: `RpcException` and the caller** (370). Step 1 symptom: a handler
   throws `Error("database password is hunter2")` and the caller reads "Internal server error"
   (P4): the log has the cause, the caller has nothing to branch on. Define **`RpcException`**
   (the error that crosses: a string or an object), **an exception filter in RPC** (a
   `@Catch(AppError)` filter that returns `throwError(() => ({ status, code, message }))`: 5.5.9's
   filter, one context further; `host.getType()` is `"rpc"`), **an error code that crosses** (a
   stable `code`, as 5.2.5's `AppError.code`), and **the client's translation** (the wrapper maps
   `INVALID_INPUT` to `AppError("INVALID_INPUT")`, a timeout and a closed or refused connection to
   `AppError("SUPPLIER_UNAVAILABLE", { retryable: true })`, anything else is rethrown as a bug: the
   existing HTTP mapping then answers 400, 503 or 500). **A guard in an RPC context**:
   `getType()` is `"rpc"`, `switchToRpc().getData()` is the payload, a guard returning `false` is
   `"Forbidden resource"`; **`switchToRpc()`, not `switchToWs()`** (5.5.4's pointer corrected in
   one sentence, plan fact 4). Step 6: the guard that returns `false`. Step 7: the plain `Error`.
   Step 8: a coded `RpcException` against an HTTP status over `fetch` (the status code is the
   transport's; a code in the body is the application's). Step 9: **never put internals in an
   error that crosses** (the plain-`Error` rule is a safety net, not a design); the filter is
   tested at the handler (level 1) and over the wire (level 2). Version box: `RpcException`
   forms read from `base-rpc-exception-filter.js` (an object travels as is, a string becomes
   `{ status: "error", message }`); "recalled, verify at docs.nestjs.com/microservices/
   exception-filters".
6. **Context across a process: the envelope** (350). Step 1 symptom: P5 and P11: the caller's
   store is `null` in the handler, in the same process and in a forked one, and a handler that
   reads `TenantContext.current()` fails `TenantNotResolvedError` (5.6.7) with no tenant. Define
   **message envelope** (`{ meta: { tenant, requestId }, payload }`: the meta travels in the data,
   the payload is the business content), **`seal`** (the sender reads the caller's context; fails
   closed with no tenant) and **`open`** (the receiver refuses a message with no tenant, opens a
   tenant box (5.6.7) and a request context (4.6.7) of its own, then runs the work), and **packet
   metadata** (`setOnDispatchHook` on the client, `registerPreRequestHook` on the server: the same
   two ids in the packet instead of the data; 12.8.0 typings, run in P5). Teaches the rule of
   5.8.4 again one process further: **the receiver never trusts a default tenant; a message with no
   tenant is refused before any work**. Runs: A (not carried), B (envelope), the NO_TENANT
   error, C (hooks), the real-process run (P11: `sameProcess false`, `counterInChild 1`). Step 6:
   the metadata form. Step 7: the handler with no tenant. Step 8: envelope in the data against
   metadata in the packet (the envelope works on every transport and every version; the metadata
   keeps the payload clean and rides in headers on NATS, Kafka, RabbitMQ and gRPC: "recalled,
   verify" for the header claim, typed in 12.8.0's comment); a header against a body field is 7.9's
   again. Step 9: **security: the tenant in a message is only as trustworthy as the network
   that carries it** (an unauthenticated TCP port lets any caller name any tenant: the HTTP edge
   authenticates, the service trusts its network; 5.9.8 and 7.x) and it is logged. Version box:
   `AsyncLocalStorage` is Stable (Node 26 page, status 200), the hook signatures are the 12.8.0
   typings.
7. **Is the other service alive? Status, a ping and a close** (340). Step 1 symptom: a call to a
   service that restarted fails once and works on the second try; a readiness route that does not
   ask the service says "ready" while quotes fail. Define **`client.status`** (a stream:
   `connected`, `disconnected`; P7), **a readiness check** (a ping pattern and a deadline, the
   verdicts `up`, `down: timeout`, `down: refused`; 4.11.6's readiness), **reconnection** (there is
   no loop: the next `send` reconnects, P7), and **graceful close** (queue sense in 5.8.10 now
   transport sense: the TCP option `gracefulShutdown: true` lets in-flight requests finish, the
   default closes the connection and the caller gets `Connection closed`; P4). Teaches: the status
   stream is the "open" sign (can be stale), the ping is knocking; **a readiness check must call the
   service, a liveness check must not** (4.11.6); a status value is awaited, never slept for.
   Runs: the P7 sequence; the two closes with the request in flight. Step 6: `gracefulShutdown`.
   Step 7: the close with a request in flight. Step 8: a ping against the status stream against a
   broker's own health (named). Step 9: **a failing dependency must not fail liveness** (a
   restart does not help); the production health route is 5.10's (named). Version box:
   `gracefulShutdown` and `gracePeriod` are in the 12.8.0 typings for TCP (default `false`);
   "recalled, verify at docs.nestjs.com/microservices/basics".
8. **The hybrid application** (330). Step 1 symptom: the team wants one deployable with an HTTP
   API and a TCP service, and the first message after the change answers "Internal server error"
   (P6, prototype). Define **hybrid application** (`NestFactory.create`, `connectMicroservice`,
   `startAllMicroservices`, `listen`), **`inheritAppConfig`** (the HTTP app's global guards,
   filters, pipes and interceptors also run on messages), and the **two doors rule** (the same
   provider behind `@Get` and `@MessagePattern`: P6's `price`). Runs: the P6 run without and with
   `inheritAppConfig`; the lab's hybrid tests (the HTTP guard fails on a message and the log row
   says `INTERNAL`; the default leaves the port unauthenticated). Teaches: a hybrid app is a
   **deployment shape**, not an architecture; one process fails and restarts as a unit;
   `app.close()` closes both doors (P6). Step 6: `inheritAppConfig: true`. Step 7: the guard
   that reads `request.headers` on a message. Step 8: a hybrid process against two processes
   (shared memory and one restart against independent scaling; the P11 run is the two-process
   side). Step 9: **security: the default leaves the TCP port outside the HTTP guards**; a guard
   written for both checks `context.getType()`. Version box: `NestHybridApplicationOptions` read
   from the typings; `deferInitialization` typed, not run; "recalled, verify at docs.nestjs.com/
   faq/hybrid-application".
9. **Redis and the other transports** (360). Step 1 symptom: P8: an event published before the
   service was up is gone; a request with no service waits for ever; two instances both bill the
   quote. Define **`Transport.REDIS`** (publish/subscribe: the channel is the pattern, the reply
   goes to `<pattern>.reply`, P8), **publish/subscribe** (a published message reaches the
   subscribers present now and nobody else), and name **NATS, MQTT, RabbitMQ (`RMQ`), Kafka and
   gRPC** with one sentence each ("Chapters 7.6 and 7.9"; delivery guarantees are 7.9's and
   named in **one** sentence). "Redis" is one sentence (an in-memory server, **Chapter 6.12**).
   Runs (P8): the channels and payloads a spy saw; the lost event; the two services; the
   missing service and `TimeoutError`. Step 6: a second subscribed service. Step 7: the request
   with no service. Step 8: TCP against Redis against a broker (what each promises; **no
   transport in this chapter promises delivery**, "Chapter 7.9"). Step 9: **a request handled
   twice needs an idempotent handler**; a secret in a Redis URL stays out of the book. Version
   box: `ioredis` 6.2.0 is the repository's pin, optional peer `*`; "recalled, verify at
   docs.nestjs.com/microservices/redis and redis.io/docs".
10. **Testing a microservice, and when not to split** (360). Step 1 symptom: a test that needs
    a fixed port fails when two files run at once (`EADDRINUSE`; the clinic runs it) and a test
    that waits for a clock flakes. Define **three test levels** (the handler as a class; a real
    service on port 0 with a real client; a fake `ClientProxy`), **port 0** (the OS picks a free
    port, `unwrap().address()` reads it, `registerAsync` with `extraProviders` hands it to a
    client, P9), and **the rule for splitting** (a decision, not a law: split when a part has a
    different scaling need, a different release cadence, or a different failure domain you must
    contain; do not split for tidiness: **every call becomes a message with a deadline, a code, an
    envelope and a health check**, which is this chapter's list). Runs (P9): level 1, level 2 with
    `overrideProvider`, the client closed with the API app (sockets 1 -> 0), level 3. Step 6: the
    `n + 1000` override. Step 7: the fixed port. Step 8: a service against a module (the cost
    list above) and against a queue (5.8: a job is for work that can wait; a message is a
    question). Step 9: tests never print a port, never sleep and never use 3745 to 3749. Version
    box: `Test.createTestingModule(...).createNestMicroservice` (12.8.0, run in P9).
11. **Guided lab A: the quote service, the envelope and the audit consumer** (380). See "Lab".
12. **Guided lab B: the hybrid app, the failure paths and the mutants** (370). See "Lab".
13. **Common mistakes and debugging clinic** (230). Six clinic cases, each a saved run of a short
    broken program in `examples/5.9/clinic.mts` (symptom, probe, cause, fix): (a) a call with no
    deadline (pending, then the fix); (b) a pattern typo (`There is no matching message handler
    defined in the remote service.`); (c) `emit` read as handled (the barrier fix); (d) a handler
    with no tenant (`TenantNotResolvedError`, the envelope fix); (e) a retried charge (`charged`
    3, the idempotency fix); (f) a fixed port in two services at once (`EADDRINUSE`, printed as
    the `code` only, port 0 fix; the two listeners are both started by the program and closed
    in `finally`). Each keeps the 3-line shape of 5.7.13 and 5.8.13. Cases that import `acme-orders`
    go in a second program excluded from `tsconfig.nest.build.json` (D354).
14. **Exercises (6)** (130): `examples/5.9/exercises/` and `solutions/`; six exercises, each with a
    hidden-test file (5.7.14's and 5.8.14's shape): (1) a **readiness verdict** (`up | down:
    timeout | down: refused`); (2) an **envelope version** (`meta.v`; refuse an unknown one);
    (3) **retry only a retryable error** (`retry` with a delay of zero, the counter shows the
    attempts); (4) **map the codes** of a reply to `AppError`s from a table; (5) an **idempotent
    event consumer** (an `eventId` seen set); (6) a **deadline in the envelope** (`expiresAt`, an
    injected clock, the handler refuses an expired message). Every solution has a saved run and a
    mutant run (as 5.8.14); each starter fails and each solution passes (`run-all.sh`, twice
    identical; `repeat.sh`, 10 of 10 idle and under load).
15. **Interview (10) and quiz (9)** (250): `examples/5.9/quiz.mts`, one plain-`node` program that
    runs the nine quiz checks (a shared fact each; no Redis item: it needs a server); interview
    answers are short and cite sections.
16. **Summary, cheat sheet, further reading, answer key** (1,400; hard stop 1,450): built by
    `build-key.mjs` from `examples/5.9/key-template.md`; reading list uses only hosts that
    answered (nodejs.org's `async_context` and `net` pages, the nest `server-tcp.ts` raw source)
    and names the blocked pages "verify at".

### Teaching-step coverage (steps 8 and 9 per core section)

| Section | 8 Trade-offs (against what) | 9 Performance, security, testing |
| --- | --- | --- |
| 5.9.2 | transport against `fetch`; microservice is a deployment choice | no authentication on TCP; bind to `127.0.0.1`; the default port 3000 |
| 5.9.3 | request/response against event | the idempotent consumer is needed; at-most-once, one sentence |
| 5.9.4 | `ClientsModule` against `ClientProxyFactory`; wrapper against raw client | a deadline on every call; retry repeats side effects |
| 5.9.5 | coded `RpcException` against an HTTP status | never internals in an error that crosses; filter tested at levels 1 and 2 |
| 5.9.6 | envelope against packet metadata | the tenant is as trustworthy as the network; refuse a message with no tenant |
| 5.9.7 | ping against status stream against broker health | liveness never depends on a dependency; wait for a status value |
| 5.9.8 | hybrid process against two processes | the HTTP guards do not run on messages by default; a guard checks `getType()` |
| 5.9.9 | TCP against Redis against a broker | a request handled twice; no delivery promise |
| 5.9.10 | service against module against queue | port 0; no sleep; no fixed port in a test |

## Terms

**Owned by this chapter** (Part plan section 3.1; each is added to course/glossary.md by the
section named, sorted; "(Nest sense)" or "(application sense)" where an earlier Part owns the
general idea):

| Term | Section |
| --- | --- |
| microservice (Nest sense), transport, `Transport.TCP`, `createMicroservice`, message, pattern, serialisation (the JSON wire), framing (`<length>#<JSON>`), `quote-cut` | 5.9.2 |
| `@MessagePattern`, `@EventPattern`, `send`, `emit`, barrier (defined here), at-most-once (one sentence, named for 7.9) | 5.9.3 |
| `ClientProxy`, `ClientsModule` (`register`, `registerAsync`), client wrapper, deadline (client sense), side effect of a retry | 5.9.4 |
| `RpcException`, exception filter in RPC, error code that crosses, `switchToRpc()` | 5.9.5 |
| message envelope, `seal` and `open` (the lab's helpers), packet metadata (`setOnDispatchHook`, `registerPreRequestHook`) | 5.9.6 |
| client status, readiness check (service sense), graceful close (transport sense) | 5.9.7 |
| hybrid application (`connectMicroservice`, `startAllMicroservices`), `inheritAppConfig` | 5.9.8 |
| `Transport.REDIS`, publish/subscribe, the other transports (NATS, MQTT, RMQ, Kafka, gRPC: named) | 5.9.9 |
| port 0 in a test, test levels of a service, rule for splitting | 5.9.10 |

**Used from earlier chapters and not redefined** (cross-reference on first use): `AppError` and
`retryable` (1.7.2), retry with backoff (1.7.6), idempotency key and claim (3.7.9),
`AsyncLocalStorage` (4.6.7), `fetch` and `node:http` (4.7), `fork` and child processes (4.9),
liveness and readiness (4.11.6), draining and shutdown order (4.11.3, 4.11.4), providers, modules,
dynamic modules, lifecycle hooks (5.3.5 to 5.3.7), the testing module (5.3.10), `ExecutionContext`
and `getType()` (5.5.4), `Observable`, `pipe`, `timeout`, `retry`, `firstValueFrom` (5.5.6),
exception filters (5.5.9), `APP_*` bindings (5.5.10), `TenantContext` and `runAsTenant` (5.6.7,
5.6.10), `afterCommit` (5.7.8), tenant in the job and `runAsTenant` (5.8.4), `@OnEvent` and
listener errors (5.8.7), idempotency by key (5.8.8), gate (5.8.2), `opens` (5.8.12), mutant
(4.2.15), contract suite (5.7.6). **Not used before it is taught**: "message queue", "broker",
"exactly-once", "at-least-once" and "at-most-once" are **named for Chapter 7.9** in one sentence
and not explained; "Redis" is one sentence with 6.12 named; "gRPC" is 7.6's; "WebSocket" is 7.7's;
"circuit breaker" is 9.6's; "outbox" is 7.10's (5.8.7 owns the sentence); "service discovery",
"API gateway" and "saga" are **not used** (not owned by Part 05; if a reader asks, 7.x).

## Obligations (forward references to Chapter 5.9 in closed chapters)

From `grep -rnE "Chapters? 5\.9|Sections? 5\.9\." book/` on 2026-12-31 (the 5.9.1 writer re-runs
it; closed files are **not edited**).

| # | Where | What it promises | Paid in |
| --- | --- | --- | --- |
| O1 | 5.5.4 line 228 ("`switchToRpc()` and `switchToWs()` for Chapter 5.9") | the RPC execution context | 5.9.5 (`switchToRpc()`; `switchToWs()` is 7.7's, said once) |
| O2 | 5.8.4 line 136 ("a message that leaves the process gets an envelope (Chapters 5.9 and 7.9)") | the envelope | 5.9.6, Lab A |
| O3 | 5.8.16 line 711 (the same sentence in the summary) | the envelope | 5.9.6, Lab A |
| O4 | Part plan sections 3, 4 and 6 row 5.9 | the lab | Labs A and B |
| O5 | the 5.8 plan's Consequences ("the `@EventPattern('order.created')` consumer reuses the `runAsTenant` re-entry") | the consumer re-enters the tenant | 5.9.6, Lab A (`open`) |

## Lab

Part plan section 6 row 5.9 is followed, with the deviations below. State before the chapter (HEAD
`f76e4d6`, 2026-12-31): `acme-orders/api-nest/` has `CoreModule`, `DataModule.register`,
`TransactionManager` with `afterCommit`, `OrdersModule` (the `order.stored` event), `JobsModule`,
`PipelineModule` (the `APP_*` bindings), `TenantContext` and the Part 04 pricing core
(`createPricer`); 246 Nest tests. **The prototype that fixes the file list ran against exactly this
tree**; its overlay files are the lab's first draft
(`examples/5.9/plan-probes/lab-prototype/api-nest/**/*.mts.txt`).

### Lab A (5.9.11) creates or changes

Creates (`acme-orders/api-nest/`):

| File | Role |
| --- | --- |
| `src/quote/envelope.mts` | `Envelope`, `Meta`, `seal` (sender, fails closed), `open` (receiver: refuses no tenant, tenant box, request context) |
| `src/quote/quote.dto.mts` | `quoteBody` (Zod): the shape of `POST /quotes` and of the payload |
| `src/quote/quote.service.mts` | `QuoteService` over the core `createPricer` with `POLICY` |
| `src/quote/quote.handler.mts` | `@MessagePattern("quote")` (envelope in, `Quote` out, `RpcException` with a code) and `@MessagePattern("ping")` |
| `src/quote/quote-client.mts` | `QuoteClient`: `seal`, `send`, `timeout(deadlineMs)`, the translation of every failure to an `AppError` |
| `src/quote/quotes.controller.mts` | `POST /quotes` (`200`), `405` for other methods |
| `src/quote/quote.modules.mts` | `QuotesModule.register({ quoteService, auditService, deadlineMs })`, `ServiceModule` |
| `src/quote/service.mts` | `startService(logger, { port?, gracefulShutdown? })`: port 0, the real port read back |
| `src/audit/audit-log.mts`, `audit.handler.mts`, `order-audit.publisher.mts` | the `order.created` consumer, its rows (tenant, request id, ref), and the `@OnEvent("order.stored")` publisher (fire and forget, a failure is logged) |
| `test/{quote-handler,quote-client,quote-service,quote-api,audit}.test.mts`, `quote-helpers.mts` | 31 tests (the helpers file is not a test) |

Changes: `src/tokens.mts` (`QUOTE_CLIENT`, `AUDIT_CLIENT`, `QUOTE_DEADLINE_MS`), `src/app.module.mts`
(a `quotes` option; the JSON body parser for `POST /quotes`). `package.json` of `acme-orders`
gains `@nestjs/microservices` 12.8.0 (exact). **The Lab A test helper `startApi` builds the app with
`AppModule.register` (not a hand-made module list), because the request id middleware is mounted by
`AppModule.configure`: the first prototype used a hand-made list and the request id reached the
service as `none` (a vacuous pass of the "carries the request id" test until the assertion was
read).**

### Lab B (5.9.12) creates or changes

Creates: `test/hybrid.test.mts` (4 tests: one process serving both doors; the default leaves the
HTTP pipeline off messages; `inheritAppConfig` makes the HTTP guard fail on a message with `INTERNAL`
in the log; closing the app closes the TCP port). The failure paths are Lab A's `quote-api` tests
(service down -> `503 SUPPLIER_UNAVAILABLE`; slow service with a 20 ms deadline -> `503`, the
service really did start the work, and its late reply is dropped); Lab B adds the mutation run and
**the README note** (`acme-orders/README.md`: the quote service, `POST /quotes`, the reserved demo
ports). Changes: none to production code beyond Lab A. The mutation run is a `mutants` run as
5.8.12 (below). A manual demo (`examples/5.9/lab-b-demo.sh`) starts the service process on 3745
and the API on 3746 (**one at a time, free check first, neither port printed**) if the Lab B writer
finds it adds a claim the tests do not make; otherwise the P11 two-process run is the evidence and the
writer says so (D374).

### Test-count forecast (from the P12 run)

New tests: quote-handler 6, quote-client 6, quote-service 8, quote-api 8, audit 3 (Lab A, 31);
hybrid 4 (Lab B): **35 new**. **`npm run test:nest` 246 -> 281**; `npm test` (root `src/` 669, then
Nest 281) = **950** by the same arithmetic 5.8 used (the Lab writers recompute from the real run);
`server/test` 287 and `api-express/test` 76 unchanged; the shared contract suites still pass against
the Part 04 server (21/21) and the Express app (24/24) (P12).

### Deviations from the Part plan (recorded in decisions.md)

1. **File names and count**: the Part plan lists four quote files and "`api-nest/src/audit/*.mts`";
   the lab creates eleven source files and one helper (above). D373.
2. **Tests**: +35, not +24 (D373).
3. **The service and the audit consumer live in one microservice process** (`ServiceModule` holds
   `QuoteHandler` and `AuditHandler`), two modules in the lab text: a real deployment would split
   them; one process keeps the lab to one port and the book says so. D375.
4. **No new `ErrorCode`**: a service that is down or slow is `SUPPLIER_UNAVAILABLE` (`503`,
   `retryable`) because `src/lib/errors.mts` and the HTTP mapping are closed Part 04 code; the book
   says the name is borrowed. D376.
5. **Redis is not in the lab**: `examples/5.9/` only. No Redis in `npm test`. D378.
6. **`server/src` and `api-express/src` untouched**: the quote client reads the Part 04 request
   context by relative path (`../../../server/src/context/request-context.mts`), as the Nest
   filter already reads Part 04's `handleError`. D377.

### Chapter-state copies (written by the Lab A writer **before** the first lab change)

`check-blocks.mjs` fails when a closed chapter prints a live file that changed. 5.8's own script now
has `closedAt = "b89c491"`, so only chapters whose printers are not git-pinned need copies; **the
Lab A writer still saves**, under `examples/5.9/chapter-state/before-lab-a-*`, the pre-change copy
of each file below. Printers from `grep -rln "acme-orders/<path>" book/` on 2026-12-31 (the writer
**re-verifies each**):

| File | Printed by |
| --- | --- |
| `api-nest/src/tokens.mts` | 5.3.11, 5.4.12, 5.8.11 |
| `api-nest/src/app.module.mts` | 5.3.11, 5.3.12, 5.4.12, 5.5.12, 5.7.11, 5.8.11, 5.8.12 |
| `README.md` | the sections listed by the grep in the 5.8 plan plus 5.8.x (Lab B edits it) |

Printer lists **are leads**: the writer re-greps and saves a copy for every changed file that a
closed section prints (`package.json` of `acme-orders` is printed by Parts 01 to 04 only; the
writer checks that `node examples/4.11/check-blocks.mjs` and the 5.x checkers still pass).

## Mutant-probe plans

The 4.10, 4.11, 5.1 to 5.8 lessons are binding: mutants are generated or written by operator class
from the source, every candidate is run or listed as skipped with a reason, every survivor is
listed with file, line and why, each mutant runs **under `timeout`**, serial or sharded, in a
throwaway copy, and the live tree is not touched. **The 5.8 review's F-3 lesson is binding**: a
mutant "killed" by a hang must be provable. The Lab B writer (1) runs the mutants with
`--test-force-exit` and a per-file `--test-timeout`, so a timed-out test is a **failure, not a
hang** (the prototype's `hung` verdicts were the process not exiting because a service socket
stayed open; the writer shows one representative: the saved run of the test file under the
mutant, naming the test that timed out); (2) puts every test that holds a handler behind a gate
registered with **`opens`** (5.8.12's hook: `opens(t, gate)` is called **before** the helper that
starts the service, so a failed assertion cannot leave a handler held and `close()` waiting);
(3) never lets a test sleep or depend on a clock (`timeout(20)` is a parameter, and the held
handler guarantees it fires); (4) runs the suite 10 idle and 10 loaded times and reports the real
counts (the 5.8 flaky tests are fixed, D363).

**The forecast** (P13, `mutants.py`, hand-written mutants of the prototype): see
`13-mutants-output.txt`; the Lab B writer generates the real list, runs it, and pastes the real
count; the forecast's job is to show that the tests kill what matters and which survivors to
expect:

46 mutants: **32 killed, 7 survived, 7 hung, 0 not run** (`13-mutants-output.txt`). Survivors (the Lab B writer
adds a test for each that matters, or lists it with a reason): `e-request-id-default` (envelope.mts: the
default request id is never asserted), `d-lines-max-101` and `d-quantity-negative` (quote.dto.mts: limit
tests missing), `p-seal-after-await` (order-audit.publisher.mts: sealing after the await changes nothing
the tests see), `v-port-fixed` and `v-graceful-default` (service.mts: a fixed port or the default close are
not observable in one test file; a second parallel file and a close-with-request test would kill them),
`m-audit-client-port` (quote.modules.mts: the audit client's port is not asserted separately).
Hung: `e-tenant-not-resolved`, `c-deadline-ignored`, `p-event-name`, `p-emit-pattern`,
`u-handler-event-name`, `l-until-no-wake`, `m-quotes-not-imported` (each leaves a service socket or a
waiter open, so the test process does not exit; the writer's `--test-force-exit` turns them into
named failures and shows one saved representative).

Lab B's mutation targets: `envelope.mts` (tenant check, empty-string check, resolve, request
context, default id, seal's tenant and id), `quote-client.mts` (the deadline, the pattern name, the
envelope, the three translations and their `retryable` flags, the rethrow of a bug),
`quote.handler.mts` (the schema check, the code, the pattern names), `quote.dto.mts` (limits),
`quote.service.mts` (the policy's numbers), `quotes.controller.mts` (status code, `405`, `Allow`),
`order-audit.publisher.mts` (event names, the catch, the seal before the `await`, the await),
`audit.handler.mts` (event name, the row's fields), `audit-log.mts` (the wake), `service.mts`
(port 0, graceful), `quote.modules.mts` (client ports, the default deadline), `app.module.mts` (body
parser, the option). Operator classes: removed statements, swapped constants, removed guards,
changed patterns and codes, moved `await`.

## Notes for section writers

1. Run `grep -rnE "Chapters? 5\.9|Sections? 5\.9\." book/` first (the obligations table).
2. **Ceilings are fixed in the table**; a writer over the ceiling trims, not asks.
3. **Print every cut copy**: `examples/5.9/quote-cut.mts` in 5.9.2; the envelope helpers in 5.9.6
   (the lab's `envelope.mts` is printed once, in Lab A, and 5.9.6 prints the example's own small
   copy with the roles of its parts); no section prints a file it has not introduced.
4. Say once, in 5.9.1, that **timings are not printed** and **a port is never printed**; the runs
   show recorded orders, counters, gates and barriers.
5. A section never claims a Nest behaviour from memory: it is a typings read, a source read or a
   saved run, else "recalled, verify at <page>".
6. `@nestjs/microservices` is **ESM**; examples import it as the probes do
   (`import { MessagePattern } from "@nestjs/microservices"`), under the Nest tsconfig with
   decorators (`scripts/run-nest-example.mjs`). A test file that makes a service uses
   `Test.createTestingModule(...).createNestMicroservice` or `NestFactory.createMicroservice`
   with `port: 0`; **no example or test names a port**; the demo may use 3745 to 3749, one at a
   time.
7. **Never print an error that carries an address** (`connect ECONNREFUSED 127.0.0.1:NNNN`):
   print `name` and the message up to the address (P4).
8. A test waits for an event (`audit.until(n)`, a status value, a logged row via `until`), a
   gate or a barrier, **never for a clock time**; `setImmediate` yields are allowed only to let a
   socket close (P9).
9. **Every gate-holding test uses the `opens` hook** (5.8.12) before it starts the thing it holds;
   a section that prints such a test prints the hook line.
10. A lab section prints a file once; the second mention is a line reference **that names the
    file** (the 5.8 F-16 lesson).
11. **Define before use**: "gate" (5.8.2), "barrier" (5.9.3), "tick" is not used in 5.9, "envelope"
    (5.9.6), "message queue" and "broker" are one sentence naming 7.9.
12. Version box wording: "recalled, verify at <page>" for anything from a blocked host.
13. The Lab A writer builds `startApi` on `AppModule.register`, not a hand-made module list (the
    prototype's first helper made the request id `none` and the test would have passed vacuously
    if the assertion had been weaker).
14. A test default parameter is not a way to say "absent" (the prototype's `envelope(x,
    undefined)` used the default tenant: pass `null` and branch).

## Facts to re-run (leads, not facts)

`bash examples/5.9/plan-probes/run-probes.sh` (about 30 seconds; it installs the pinned packages
into a mktemp folder, starts and stops its own `redis-server`, and compares nothing by itself: run
it twice with the suffix `-run1` and `cmp`), `bash .../lab-prototype/apply-and-run.sh` (about
60 s; a copy of `acme-orders`, `KEEP=1` keeps it), and `bash .../lab-prototype/mutants.sh` (P13,
about 30 minutes). A fact that differs on the writer's day is re-run and recorded; the book follows
the run.

## Risks

| Risk | Mitigation |
| --- | --- |
| `docs.nestjs.com` blocked | "recalled, verify at <page>"; typings, sources and runs are the authority; section 5.9.9 and the key name only hosts that answered |
| TCP default port 3000 | every example and test passes `port: 0`; the book states the default and its trap |
| a fixed port in a test | port 0 and the real port read back; the clinic runs the collision as an `EADDRINUSE` code only |
| `emit` read as handled | the barrier and the gate; 5.9.3 and a clinic case |
| a timeout that does not cancel | P4; 5.9.4 says it with a counter; at-least-once and the idempotent handler are 7.9's and 5.8.8's |
| a retry repeating a side effect | P4; 5.9.4 pays 5.8.8's promise; exercise 3 and 5 |
| `inheritAppConfig` applies HTTP guards to messages | P6, the prototype and Lab B's tests; a guard checks `getType()` |
| the TCP port is unauthenticated by default | 5.9.2 and 5.9.8 say it; bind `127.0.0.1`; named for 7.x |
| Redis pub/sub is not a queue | P8; 5.9.9 compares it to 5.8's queue and 7.9's brokers |
| context hooks are new in 12.8.0 | the envelope is taught first; the hooks have a version box and a "recalled" for their docs |
| the 5.5.4 pointer to `switchToWs()` | said once in 5.9.5 (plan fact 4); the closed section is not edited |
| Redis in CI | `npm test` never needs Redis; the examples' probe starts and stops its own server by pid |
| the mutation run is slow (about 20 to 30 minutes) | the writer runs it in the background, sharded, under timeout and `--test-force-exit`, and reports the real count |
| a hung mutant is not proof | F-3's rule above: `--test-force-exit`, a named timed-out test, one saved representative |
| overlap with 7.x and 9.x | gRPC, WebSockets, brokers, the outbox, circuit breakers and sagas are named, never taught; a section that finds itself teaching one stops and reports |
| word budget | targets sum to 6,200; steps 2 and 6 are inside them; the trim order above |

## Decisions taken in this plan (also in course/decisions.md)

D371 to D386; the text of each is in course/decisions.md. In short: **D371** shape, 16 files, 6,200
words, ceilings +8% decided now; **D372** versions and where `@nestjs/microservices` lives (no
repository install in the plan commit); **D373** file names, test count, the prototype; **D374**
ports (port 0 in tests, 3745 to 3749 reserved for one manual demo at a time, never printed);
**D375** one service process for quote and audit; **D376** no new `ErrorCode`, `SUPPLIER_UNAVAILABLE`
is borrowed; **D377** the client reads the Part 04 request context by relative path, `server/src`
untouched; **D378** TCP is the lab transport, Redis is examples only; **D379** the envelope in the
data first, the metadata hooks second; **D380** a timeout does not cancel and a retry repeats: the
two runs and where each is paid; **D381** hybrid: `inheritAppConfig` default shown and the guard
failure tested; **D382** testing: three levels, port 0, `registerAsync` with `extraProviders`;
**D383** mutation rules (`--test-force-exit`, hang proofs, `opens`); **D384** recalled versus
verified list; **D385** exercises and clinic cases; **D386** scaffolding in the plan commit and the
`closedAt` of 5.8.

## Consequences

For **5.10**: the host's `app.close()` closes the TCP port and the clients (P6, P9); a readiness
route can call the service's `ping` with a deadline (5.9.7); the Terminus indicator is 5.10's;
`enableShutdownHooks` and `gracefulShutdown: true` meet there. For **6.7 and 7.3**: the claim map of
5.8.8 and the idempotent consumer of 5.9.3 move into the database. For **6.12**: Redis internals.
For **7.6**: gRPC contracts replace the pattern strings and JSON guesses of this chapter. For
**7.9**: brokers, acknowledgements, consumer groups and delivery guarantees (the "at-most-once" and
"at-least-once" sentences of 5.9.3 and 5.9.9 become sections). For **7.10**: the outbox that makes
`order.created` reliable. For **Part 08**: a trace id in the envelope's meta is a one-field
extension (the 5.9.6 envelope's `requestId`); tracing and metrics across services are 8.x's. For
**9.6**: circuit breakers and bulkheads, the resilience this chapter names but does not build.
