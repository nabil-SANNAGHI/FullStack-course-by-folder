# Part 05 Plan — Express & NestJS

Status: approved (automatic, 2026-12-29)
Approved automatically by standing delegation from the author ("approve chapter plans
automatically", as for Parts 01, 03 and 04); no stop for approval. Chapter plans are
also approved automatically.

Written 2026-12-29. Binding for every chapter plan in Part 05. A chapter plan that has
to deviate stops and shows the deviation, as write-part step b.2 says.

## 1. Where Part 05 sits

Parts 01 (JavaScript and TypeScript), 02 (React), 03 (Next.js) and 04 (Node.js) are
complete. Part 04 built `acme-orders/server/`, a service on `node:http` only. Part 05
puts the two backend frameworks of the course on that service: Express (5.1, 5.2) as the
thin, explicit layer over `node:http`, and NestJS (5.3-5.10) as the structured layer over
Express. Parts 06-10 then add databases, API design, security, system design and testing
to the same service.

- Part 05 relies on Part 04 as taught: `node:http` (4.7), `EventEmitter` and
  `AsyncLocalStorage` (4.6), configuration, structured logging and the error strategy
  (4.8), the worker pool (4.2), streams and the NDJSON export (4.4, 4.3 cursors), the
  file store (4.5), clustering and the load script (4.9), diagnostics (4.10), and the
  shutdown coordinator, probes and the container (4.11). Those terms are
  cross-referenced, never re-defined (section 3.2).
- Part 05 relies on Part 01 for errors (1.7), `Result` types (1.7.4), retry (1.7.6), the
  trust boundary and Zod (1.12.7, 1.12.8), generics (1.10-1.12) and the statement that
  decorators are not erasable (1.12.4), and on Part 02/03 only for Standard Schema (2.8.6),
  the DTO idea (3.7.10), the tenant idea (3.8.10) and the idempotency key (3.7.9).
- Part 05 does not teach databases (Part 06), API design, GraphQL, real-time, gRPC,
  messaging semantics (Part 07), authentication and authorization (Part 08), system
  design (Part 09) or the test pyramid (Part 10). Each is named only by a forward
  reference (section 4).
- Several earlier chapters already point at Part 05; those promises are binding on the
  chapter that owns the topic (section 3.3).

### How the Express and NestJS apps relate to the Part 04 server

Part 04's `createOrderServer(options)` builds a plain `http.Server` with a path switch.
Everything around it (configuration, logger, store, probes, drain, shutdown, optional
diagnostics, cluster) is wired by `startApp()` in `server/src/app/start-app.mts`. The
thesis of Part 05 is that a framework replaces only the HTTP layer:

- An Express `app` is a function `(req, res)`, so `http.createServer(options, app)` gives
  the same kind of `http.Server`. Part 04's `withProbes`, `drainServer`, timeouts and
  shutdown coordinator therefore work unchanged. Chapter 5.1 makes this the first lesson.
- A NestJS application (Express adapter) builds the same kind of `http.Server`, reachable
  after `await app.init()` through `app.getHttpAdapter().getHttpServer()`. It is
  hosted by the same `startApp()`, and Nest's own `listen` and shutdown hooks are
  compared with the coordinator of 4.11 in Chapter 5.10.
- To make that possible without a fourth copy of the wiring (the comment at the top of
  `start-app.mts` names the duplication), Chapter 5.1 (Lab B) adds ONE optional field to
  `StartOptions` in `server/src/app/start-app.mts`: `createServer?: (options:
  OrderServerOptions) => Server | Promise<Server>`, defaulting to `createOrderServer`.
  The change is additive; the 263 existing server tests are unchanged and the Part 04
  entry points (`serve.mts`, `serve-cluster.mts`, `serve-diag.mts`, `serve-prod.mts`, the
  Dockerfile, `deploy/pod.yaml`) still run the plain server (decision D2).
- The plain-http server stays the baseline. The lab's shared behaviour suite (section 6)
  runs against it, the Express app and the NestJS app; the three must answer alike.

## 2. Chapter order and dependencies

The outline order (titles in `course/outline.md` are fixed) works and is kept (decision
D16). It is one story: Express as the minimum (5.1), what a team must add around it and
where that stops scaling (5.2), what NestJS adds at the structural level (5.3), its
HTTP surface (5.4), its request pipeline (5.5), then the cross-cutting concerns an
organisation needs (5.6 configuration, context and tenancy; 5.7 data), work that is not
a request (5.8, 5.9), and running it (5.10).

| Chapter | Relies on (this Part) | Relies on (other Parts) |
| --- | --- | --- |
| 5.1 Express internals | none | 4.7 `node:http`, timeouts, keep-alive; 4.6 `AsyncLocalStorage`; 4.7.4 body caps; 4.11 drain and shutdown; 4.8 logger |
| 5.2 Express error handling, validation, structure | 5.1 | 4.8.4-4.8.8 error strategy and mapping; 1.12.7-1.12.8 Zod; 2.8.6 Standard Schema (named); 4.3 cursors; 4.4 NDJSON export |
| 5.3 NestJS architecture, DI | 5.1, 5.2 (the by-hand structure it replaces) | 1.2.5 dependency injection (named there); 1.12.4 decorators not erasable; 4.5 file store (the provider it wraps); 4.11 shutdown order |
| 5.4 Controllers, DTOs, validation | 5.3 | 2.8.6 Standard Schema; 1.12.8 Zod; 3.7.10 DTO; 4.4 streams; 4.3 cursors |
| 5.5 The request pipeline | 5.1 (Express middleware), 5.3, 5.4 | 4.8.8 `mapError`; 3.8.8 session stub; 4.6 `AsyncLocalStorage`; 1.10 generics |
| 5.6 Configuration, request context, multi-tenancy | 5.3, 5.4, 5.5 | 4.8.2-4.8.3 configuration; 4.6.7 ALS; 3.8.10 tenant and tenant resolution; 3.11.5 fail fast |
| 5.7 Data access in NestJS | 5.3, 5.5 (interceptors), 5.6 (tenant context, ALS) | 4.5 file store, atomic write; 4.11.4 shutdown order; 4.3 cursors |
| 5.8 Background jobs, scheduling, queues | 5.3, 5.5, 5.6, 5.7 | 1.7.6 retry and jitter; 1.6.7 concurrency limit; 4.2 worker pool; 4.11 shutdown; 3.7.9 idempotency key |
| 5.9 Microservices and transports | 5.3, 5.5 (execution context), 5.6, 5.8 | 4.6 ALS (lost across a process); 4.7 `fetch` client; 4.9 child processes (comparison) |
| 5.10 NestJS in production | 5.3-5.9 | 4.8 logging; 4.9 load script and cluster; 4.10 profiling; 4.11 probes, shutdown, container |

Order reasons.

- 5.1 and 5.2 precede 5.3 because Nest's pipeline is Express's middleware chain with
  names, and its modules and DI are the answer to a problem 5.2's by-hand
  composition root shows. A reader who has not wired `createApp(deps)` by hand cannot
  judge what DI buys or costs.
- 5.4 (HTTP surface) precedes 5.5 (pipeline) because every pipeline element runs around a
  controller method; 5.5 needs the handler to exist.
- 5.6 follows 5.5 because tenant resolution is a guard plus a context, and context
  propagation is an interceptor or middleware decision.
- 5.7 follows 5.6 because the repository must be tenant-aware, and the transaction
  boundary is bound through the same context.
- 5.8 and 5.9 follow data access because a job and a message handler both need
  repositories and tenant context; 5.9 uses the execution-context abstraction of 5.5.
- 5.10 is last because it uses the whole application: probes read the data layer,
  shutdown closes the queue and the transport, the load comparison runs the full
  pipeline.

## 3. Term ownership

Each term has one owning chapter. "Earlier mentions" may name the term with a forward
reference ("Chapter 5.3") and at most one plain-language sentence; they may not teach
it. Where an earlier Part owns the general term, the row is a framework-specific sense,
written "(Express sense)" or "(Nest sense)" in the glossary, as Part 03 wrote "(Next.js
sense)", and the chapter says once which Section owns the general idea.

### 3.1 Terms owned by Part 05

| Term | Owner | Earlier mentions allowed in |
| --- | --- | --- |
| Express; `express()` application; request listener (an app is `(req, res)`); `app.listen` versus `http.createServer(app)`; `app.set`, settings table (`trust proxy`, `etag`, `x-powered-by`, `query parser`) | 5.1 | 4.7 (Chapter 5.1 named) |
| `req` and `res` (Express extensions of `IncomingMessage` and `ServerResponse`): `res.json`, `res.status`, `res.send`, `res.locals`, `app.locals`, `req.params`, `req.query`, `req.get` | 5.1 | none |
| middleware (Express sense): the `(req, res, next)` contract; the middleware stack; `next()`, `next(err)`, `next("route")`; mount path; order | 5.1 | 1.7.3 (Chapters 5.2 and 5.5 named) |
| router (`express.Router`); route; route parameter; `router.param`; path syntax in Express 5 (`path-to-regexp` 8: `:name`, `*splat`, `{/:opt}`); mounting; route order; `app.route` | 5.1 | 4.7 (Chapter 5.1: a router) |
| built-in middleware: `express.json`, `express.urlencoded`, `express.static`, `express.text`, `express.raw` (options `limit`, `type`, `strict`); `req.body` absent without a parser | 5.1 | 4.7.4 ("a framework's body parser, Chapter 5.1") |
| the Express request lifecycle (socket to `finish`/`close`); `res.headersSent`; async handlers in Express 5 (a rejected promise reaches `next(err)`); `Layer`/`Route` internals of the `router` package | 5.1 | none |
| Express 4 versus 5 (breaking changes a reader meets in old code) | 5.1 | 5.10 (Nest 11 to 12, separate) |
| `req.query` parsing (`qs` extended parser versus simple); query-string arrays and nesting | 5.2 | 5.1 (one sentence) |
| error-handling middleware (four arguments); the default final handler; headers already sent; `next(err)` versus `throw` in Express 5; a catch-all 404 | 5.2 | 5.1 (named), 4.8 owns the strategy |
| validation middleware (schema at the edge, typed `req`); `Request<Params, ResBody, ReqBody, Query>` generics of `@types/express` | 5.2 | 1.12.7, 2.8.6 own the schema and trust boundary |
| project structure: feature folders versus layers; route, controller (plain function sense), service, repository; composition root (`createApp(deps)`); dependency passing by hand | 5.2 | 1.2.5 (dependency injection named; defined in 5.3) |
| API prefix and router mounting as a versioning mechanism (mechanism only; policy is 7.3) | 5.2 | none |
| NestJS; Nest application; platform adapter (Express, Fastify); `NestFactory.create`, `app.init()` versus `app.listen()`; the Nest CLI (run once in a temporary folder) | 5.3 | 4.11 (named, forward), 5.1-5.2 (named) |
| decorator (TypeScript experimental decorators in Nest); `reflect-metadata`; `design:paramtypes`; `emitDecoratorMetadata`; why Node type stripping and `tsx` do not run Nest; `tsc` emit | 5.3 | 1.12.4 (named: "not erasable, Chapter 5.3") |
| dependency injection; inversion of control; DI container; provider; injection token; constructor injection; `@Injectable()`, `@Inject()` | 5.3 | 1.2.5 (named, "Chapter 5.3"), 5.2 (by hand) |
| custom providers: `useClass`, `useValue`, `useFactory`, `useExisting`; async provider; optional provider (`@Optional()`) | 5.3 | none |
| module (Nest sense); `imports`, `exports`, `providers`, `controllers`; module encapsulation; global module; feature module; module reference | 5.3 | none |
| dynamic module (`forRoot`, `register`, `forRootAsync`; `ConfigurableModuleBuilder`) | 5.3 | 5.6, 5.7 use it |
| injection scope (`DEFAULT`, `REQUEST`, `TRANSIENT`); scope bubbling; `ContextIdFactory` | 5.3 (definition and the three scopes) | 5.6 owns request context patterns and their cost |
| circular dependency; `forwardRef` | 5.3 | none |
| lifecycle hooks (`OnModuleInit`, `OnApplicationBootstrap`, `OnModuleDestroy`, `BeforeApplicationShutdown`, `OnApplicationShutdown`) | 5.3 | 5.10 (shutdown) |
| testing module (`Test.createTestingModule`, `overrideProvider`, `compile`, `get`) | 5.3 | Part 10 owns test strategy and doubles |
| controller (Nest sense); route decorators (`@Controller`, `@Get`, `@Post`, `@Param`, `@Query`, `@Body`, `@Headers`, `@Req`, `@Res({ passthrough })`, `@HttpCode`, `@Header`, `@Redirect`); default status codes; `StreamableFile`; URI versioning (mechanism) | 5.4 | 5.3 (one `@Controller` and `@Get()` as a harness) |
| DTO class (Nest sense); DTO versus entity versus domain object; `@nestjs/mapped-types` (named) | 5.4 | 3.7.10 owns the general DTO |
| `StandardSchemaValidationPipe` with Zod; `ValidationPipe` with `class-validator` and `class-transformer` (`whitelist`, `transform`, `forbidNonWhitelisted`); `ParseIntPipe` and the built-in `Parse*Pipe` set; validation error shape | 5.4 | 2.8.6 (Standard Schema), 5.3 (one pipe named) |
| response serialization (Standard Schema serializer interceptor, `ClassSerializerInterceptor`); leaking fields | 5.4 | 3.7.10 |
| middleware (Nest sense): `NestMiddleware`, functional middleware, `configure(consumer)`, `forRoutes`, `exclude` | 5.5 | 5.1 owns the Express contract; 5.3 (named) |
| guard (Nest sense); `CanActivate`; `ExecutionContext`; `Reflector`; `@SetMetadata`; custom decorators (`createParamDecorator`, `applyDecorators`); role and public metadata; fail closed | 5.5 | 3.8.9 (fails open, Next.js proxy); 8.10 owns authorization models |
| interceptor; `NestInterceptor`; `CallHandler.handle()` | 5.5 | 5.4 (named) |
| Observable (as Nest uses it); `pipe`, `map`, `tap`, `catchError`, `timeout`, `retry`, `firstValueFrom`, `lastValueFrom` (RxJS 7.8.2; only what Nest needs) | 5.5 | 5.3, 5.4 (a handler may return a promise or an Observable; one sentence) |
| pipe (Nest sense): `PipeTransform`, `ArgumentMetadata`; custom pipe; pipe scope (param, method, controller, global) | 5.5 | 5.4 uses built-in pipes, forward 5.5 |
| exception filter; `@Catch`; `ArgumentsHost`; `HttpException` family; `HttpAdapterHost`; global filter | 5.5 | 5.4 (`HttpException` named) |
| pipeline order (middleware, guards, interceptors before, pipes, handler, interceptors after, filters); binding levels (`app.useGlobal*` versus `APP_GUARD` and the other `APP_*` tokens: DI) | 5.5 | 5.3, 5.4 (named) |
| `@nestjs/config`: `ConfigModule.forRoot`, `ConfigService`, `registerAs`, `validate`, `isGlobal`, `expandVariables` (named); typed configuration as a provider | 5.6 | 4.8 owns configuration, layering, validation |
| request context in Nest: `Scope.REQUEST` provider (cost and bubbling measured), `AsyncLocalStorage` through middleware or interceptor, `nestjs-cls` (named) | 5.6 | 4.6.7 owns ALS; 5.3 owns scope definitions |
| tenant context (Nest sense): resolving the tenant in a guard or middleware, a tenant-aware provider, per-tenant configuration, isolation test | 5.6 | 3.8.10 owns tenant, tenant resolution, multi-tenancy; 6.8 owns data isolation strategies (forward) |
| repository (port and adapter); persistence port; adapter; custom repository provider; contract suite for adapters | 5.7 | 3.7 (data access layer, 3.6.7), 5.2 (a hand-written repository) |
| `node:sqlite` as the smallest SQL driver (`DatabaseSync`, `prepare`, parameter binding); used to prove a second adapter only | 5.7 | 4.x accepted gap ("Part 06"); 6.x may cross-reference |
| unit of work (application sense); transaction boundary bound through the context (interceptor-managed, `AsyncLocalStorage` holding the current transaction); mapping rows to domain objects (data mapper) | 5.7 | 6.6 owns database transactions, isolation and MVCC (forward) |
| ORM integrations in Nest (`@nestjs/typeorm`, `@nestjs/mongoose`, Prisma service pattern, Drizzle): named, compared in prose, not run | 5.7 | 6.9 owns ORMs, query builders and connection pooling |
| background job; job queue (application sense); producer; consumer (worker); job; job options (attempts, backoff, delay, priority); failed job; dead-letter (named); concurrency of a queue | 5.8 | 1.6.7 (concurrency limit), 4.2 (worker pool); 7.9 owns messaging fundamentals and delivery guarantees |
| scheduled task; cron expression; `@nestjs/schedule` (`@Cron`, `@Interval`, `@Timeout`, `SchedulerRegistry`); overlapping runs; duplicate runs on many instances; a lock to elect one runner | 5.8 | 4.9 (many processes) |
| in-process events: `@nestjs/event-emitter` (`@OnEvent`), listener errors, async listeners | 5.8 | 4.6 owns `EventEmitter`; 1.11.9 (event bus) |
| BullMQ on Redis (`Queue`, `Worker`, `@Processor`, `@InjectQueue`, job schedulers, retries, `removeOnComplete`); graceful close; sandboxed processors (named) | 5.8 (run in examples only) | 6.12 owns Redis |
| asynchronous API pattern: `202 Accepted`, job resource, status polling | 5.8 | 7.2, 7.3 own REST resource design (forward) |
| microservice (Nest sense); transport (`Transport.TCP`, `Transport.REDIS`); `createMicroservice`; hybrid application (`connectMicroservice`); `@MessagePattern` versus `@EventPattern`; `ClientProxy` and `ClientsModule`; `send` versus `emit`; `RpcException`; message envelope | 5.9 | 4.7 (`fetch` between services), 7.9, 7.10 own messaging |
| other transports (NATS, MQTT, RabbitMQ, Kafka, gRPC) and WebSocket gateways: named only | 5.9 (named) | 7.6 gRPC, 7.7 WebSockets, 7.9 brokers |
| context across a process boundary (request id and tenant in the envelope) | 5.9 | 4.6 (context lost across a worker or process) |
| timeouts and retries on a transport client | 5.9 (the Nest call: `timeout`, `retry`) | 9.6 owns reliability patterns |
| Nest logging (`LoggerService`, `bufferLogs`, logger adapter over the Part 04 logger); `Logger` class | 5.10 | 4.8 owns structured logging |
| health checks with `@nestjs/terminus` (`HealthCheckService`, indicators), mapped onto liveness and readiness | 5.10 | 4.11.6 owns liveness, readiness and startup; 3.7.10 owns the health route |
| shutdown hooks in Nest (`enableShutdownHooks`, `app.close()`) and the order against the coordinator | 5.10 | 4.11 owns graceful shutdown, order and exit codes; 5.3 owns the hooks as lifecycle names |
| Fastify adapter versus Express adapter; request cost of a Nest pipeline; startup cost of metadata; build for production (`tsc`, SWC named) | 5.10 | 4.9 (load script, percentiles), 4.10 (profiling) |
| Nest upgrades (11 to 12: ESM-only packages, Node floor, Express 5 under the adapter, Standard Schema); deprecation workflow; TypeScript pin constraint | 5.10 | 5.1 (Express 4 to 5) |
| when to choose Express, Nest or another framework (Fastify, Hono) | 5.10 | 5.1 |

Notes on contested ownership.

- Middleware. 5.1 owns the Express contract; 5.5 owns the Nest forms and says in one
  sentence that Nest's default middleware is Express's.
- Error handling. 4.8 owns the strategy (operational versus programmer error, the
  mapping, stable codes). 5.2 owns the Express mechanism (four-argument middleware,
  final handler). 5.5 owns the Nest mechanism (filters). The lab reuses `mapError` and
  `STATUS_BY_CODE` from `server/src/http/error-handler.mts` in both frameworks; neither
  chapter re-teaches the strategy.
- Validation. 1.12.7 and 2.8.6 own the trust boundary, Zod and Standard Schema; 5.2 and
  5.4 own where a framework puts the check; 5.5 owns the pipe as a pipeline element.
- Dependency injection. 5.3 owns the term, the container and the providers. 1.2.5 and 5.2
  only name it. 5.2 shows the by-hand version (`createApp(deps)`) and calls it "passing
  dependencies as parameters", the phrase 1.2.5 used, not "DI container".
- Decorators. 5.3 owns the TypeScript legacy (experimental) decorator form that Nest 12
  needs. The ECMAScript standard decorator form is named once, with the probe that Nest 12
  does not accept it (section 5).
- Request context. 4.6.7 owns `AsyncLocalStorage`; 5.3 owns the three injection scopes;
  5.6 owns choosing between them and measures the cost of `Scope.REQUEST`.
- Tenant. 3.8.10 owns tenant, tenant resolution and multi-tenancy (as a Next.js lesson);
  5.6 owns the Nest implementation; 6.8 owns data isolation.
- Queue. 5.8 owns "job queue (application sense)", the Nest and BullMQ API and the job
  options. 7.9 owns "queue (messaging sense)", delivery guarantees (at-least-once,
  at-most-once, exactly-once) and brokers; 5.8 uses "at-least-once (Chapter 7.9)" with one
  sentence.
- Health. 3.7.10 owns the health route, 4.11.6 owns the semantics, 5.10 owns Terminus.
- Observability. 9.7 owns metrics, traces and SLOs; 5.10 names OpenTelemetry's Nest
  instrumentation and does not teach it.
- Testing. Part 10 owns strategy, doubles and API testing; 5.x tests use `node:test`,
  `node:assert/strict` and `fetch` against port 0, as Part 04 did, plus
  `Test.createTestingModule` (owned by 5.3). `supertest` is named, not installed
  (decision D17).

### 3.2 Owned outside Part 05 and used here (listed, not re-owned)

| Term | Owner | How Part 05 uses it |
| --- | --- | --- |
| event loop; blocking the event loop; microtask; promise; `async`/`await`; unhandled rejection; `AbortSignal`; cancellation | 1.6.2-1.6.4, 1.7.5 | used as taught; 5.1 uses them for async middleware |
| `Error`, `cause`, error classes, `Result` type, `finally` | 1.7.2-1.7.4 | used as taught; 5.2 and 5.5 map them |
| retry with exponential backoff and jitter; concurrency limit | 1.7.6, 1.6.7 | 5.8 reuses `src/lib/retry.mts` and the idea; 5.9 names the timeout and retry on a client |
| dependency injection (as "passing dependencies in as parameters") | 1.2.5 (named; defined in 5.3) | 5.3 defines the framework sense |
| decorators and erasable syntax | 1.12.4 (named; owned by 5.3) | 5.3 |
| generics, `satisfies`, mapped and conditional types, `unique symbol` | 1.10-1.12 | used in typing `Request` generics and tokens |
| trust boundary; Zod (`z.object`, `z.coerce`, `z.infer`, `.brand`); Standard Schema | 1.12.7, 1.12.8, 2.8.6 | 5.2 and 5.4 validate with them |
| DTO; health route; BFF; fake; idempotency key (`Idempotency-Key`); claim | 3.7.10, 3.7.8, 3.7.13, 3.7.9 | 5.4 adds the Nest sense; 5.8 reuses the claim idea |
| tenant; tenant resolution; multi-tenancy; session stub (`tok-ana`, `tok-bo`); fails open | 3.8.10, 3.8.8, 3.8.9 | 5.5 and 5.6 implement the Nest versions |
| environment variable, secret, fail fast, `register` | 3.11.4, 3.11.5 | 5.6 cross-references |
| container, image, multi-stage Dockerfile, reverse proxy | 3.11.3, 3.11.9 | 5.10 cross-references; builds on 4.11 |
| Node.js stream, `pipeline`, backpressure (Node sense), NDJSON | 4.4, 3.7.6 | 5.2 and 5.4 stream the export; `StreamableFile` in 5.4 |
| `Buffer`, base64url, cursor, length-prefixed frame | 4.3 | 5.2, 5.4 reuse `cursor.mts`; 5.9 names the framing a transport hides |
| `node:fs`, atomic write, NDJSON store | 4.5 | 5.3 and 5.7 wrap the file store |
| `EventEmitter`, the `'error'` rule, `AsyncLocalStorage`, async context | 4.6 | 5.1, 5.6, 5.7 use them; 5.8 wraps `EventEmitter` in `@OnEvent` |
| `node:http`, socket, keep-alive, timeouts, `fetch`, request id at the edge | 4.7 | 5.1 mounts an app in `http.Server`; 5.9 compares `fetch` and a transport |
| configuration, structured logging, redaction, correlation id, operational error, error-to-response mapping, `uncaughtException` | 4.8 | reused; 5.6 and 5.10 put them in Nest |
| `child_process`, cluster, throughput, latency percentile, load run | 4.9 | 5.10 runs `server/bin/load.mts` against both adapters |
| CPU profile, flame graph, `--cpu-prof`, heap snapshot | 4.10 | 5.10 profiles a Nest app once |
| graceful shutdown, shutdown order, draining, signals, exit codes, liveness, readiness, PID 1, container memory | 4.11 | 5.1 mounts the drain; 5.10 compares Nest hooks |
| worker pool, `Worker`, transfer list | 4.2 | 5.8 (CPU-heavy jobs) |
| `node:test`, `node:assert/strict` | 1.1.7 | every lab test |
| helmet, CORS, cookies, CSRF, rate limiting, JWT, Passport, OAuth, sessions, RBAC | Parts 07 and 08 | named only (section 4) |

### 3.3 Forward references the earlier Parts already made (binding)

| Pointer found in book/ | Owner chapter | What the chapter must say |
| --- | --- | --- |
| 1.2.5: dependency injection (Chapter 5.3) | 5.3 | DI as a container resolving constructor parameters; a pure core with a thin edge still holds |
| 1.12.4: decorators are not erasable (Chapter 5.3) | 5.3 | which decorator form Nest needs, what `tsx` does and does not do, how the lab builds |
| 1.7.3: "a request handler (Chapters 5.2 and 5.5)" is the boundary that logs and reports | 5.2, 5.5 | the Express error middleware and the Nest exception filter as that boundary |
| 1.7.6: retry longer in background jobs (Chapter 5.8) | 5.8 | job retry with backoff and a cap, against a user-facing request that fails fast |
| 4.7.3, 4.7.4, 4.7.16: a framework for routing and validation, a body parser, a router (Chapter 5.1) | 5.1 | `express.Router`, `express.json({ limit })` against `readJsonBody` |
| 4.11.16: Chapters 5.1 and 5.10 put the shutdown hooks in a framework | 5.1, 5.10 | the drain mounted under an Express server; Nest shutdown hooks against the coordinator |
| glossary `multi-tenancy` (3.8.10): NestJS request context: Chapter 5.6 | 5.6 | tenant context in Nest |
| Part 01 plan: DTO validation in NestJS (Chapter 5.4) | 5.4 | DTOs and validation pipes |
| Part 04 plan section 10: Chapters 5.1-5.2 own routing, middleware and the request lifecycle; 4.7 implemented only a path switch | 5.1, 5.2 | the router replaces the path switch, the contract stays |

## 4. Allowed before taught

Within Part 05, and from Part 05 into later Parts. Part 05 builds on Parts 01-04 as taught.

| Concept | May be used before its owner | Must be avoided before its owner |
| --- | --- | --- |
| dependency injection, providers, modules | 5.1 and 5.2 may say "a framework resolves these for you (Chapter 5.3)" once each | any decorator, `@Injectable`, a container, before 5.3 |
| decorators | 5.3 may use `@Injectable()`, `@Module()`, `@Inject()` after explaining them in 5.3.3 (before then, none) | custom decorator factories before 5.5 |
| controllers, `@Get()` | 5.3 may use one controller as a harness ("controllers: Section 5.4") | `@Body`, `@Query`, pipes, DTOs, `StreamableFile` before 5.4 |
| guards, interceptors, pipes, filters | 5.3 and 5.4 name them with "Chapter 5.5" and one sentence; 5.4 uses the built-in `Parse*Pipe` and the validation pipe as pipes, saying what they are in one sentence | writing a custom guard, interceptor, pipe or filter before 5.5 |
| RxJS | 5.3 and 5.4 may show a handler returning a promise; an `Observable` appears first in 5.5 | `pipe`, operators, `firstValueFrom` before 5.5 (5.9 uses them as taught in 5.5) |
| `ConfigModule` | 5.3-5.5 use a plain `CONFIG` provider that wraps Part 04's `loadConfig` | `ConfigService` before 5.6 |
| request-scoped providers, `AsyncLocalStorage` | 5.5 may bind `withContext` in one middleware (a one-line reuse of 4.6, saying "5.6 compares the options") | `Scope.REQUEST` use before 5.6 (5.3 defines the three scopes only) |
| multi-tenancy | 5.5 may resolve a fixed tenant from the stub token (the `tok-ana`/`tok-bo` idea of 3.8.8) | tenant-aware repositories before 5.6 and 5.7 |
| repositories, `node:sqlite` | 5.3 may wrap the file store in a provider (one class, no repository pattern teaching) | the port-and-adapter pattern, a second adapter, unit of work before 5.7 |
| scheduling, queues, `@OnEvent` | 5.3 may name the lifecycle hooks; 5.7 may name a "later job (Chapter 5.8)" | any `@Cron`, queue or `@OnEvent` before 5.8 |
| microservices, `ClientProxy` | never before 5.9 (forward reference only) | before 5.9 |
| Terminus, Nest `Logger` | 5.3 may show `Logger` use in one line ("Chapter 5.10") | `@nestjs/terminus`, `bufferLogs` before 5.10 |
| Fastify adapter | 5.3 names it once ("Chapter 5.10 measures it") | running it before 5.10 |
| JWT, Passport, OAuth, sessions, RBAC/ABAC | never as code; 5.5's guard reads the stub token; `@nestjs/passport` and `@nestjs/jwt` named once (Chapter 8.7, Section 8.10) | before Part 08 |
| helmet, CORS, cookies, CSRF, rate limiting (`@nestjs/throttler`, `express-rate-limit`) | named once as middleware examples with "Chapter 8.4" or "Chapter 7.11" | before Part 07/08 |
| OpenAPI (`@nestjs/swagger`), GraphQL, WebSocket gateways, CQRS, gRPC | named only, with 7.4, 7.5, 7.7, 9.x and 7.6 | before Part 07 |
| ORMs, pooling, Redis internals, SQL | 5.7 uses `node:sqlite` for one adapter with "SQL is Chapter 6.2"; 5.8 and 5.9 run a throwaway `redis-server` with "Redis is Chapter 6.12" | beyond that |
| observability stack | never (forward reference "Section 9.7") | before 9.7 |
| test pyramid, doubles theory, contract testing | the lab's shared suite is called "the shared behaviour suite"; `Test.createTestingModule` in 5.3 | the words "test pyramid", "contract testing" as concepts before Part 10 (the term is allowed with "Chapter 10.4") |
| TypeScript | the strict, erasable-syntax subset in `api-express/`; in `api-nest/` the same subset plus `experimentalDecorators` and `emitDecoratorMetadata` (no parameter properties, no enums, no namespaces); generics as taught in 1.10-1.12 | enums, namespaces, parameter properties |

## 5. Toolchain and environment (what the chapter plan writers must know)

Environment checked 2026-12-29 for this plan.

- `node -v` printed `v26.14.0` (after `source /opt/nvm/nvm.sh && nvm use 26`; verify in
  every session). `acme-orders`: `npm test` reported 569 tests, 569 pass, 0 fail (about
  29 s) and `npm run typecheck` exited 0 before this plan; the server suite is 263 of
  them (`node --test server/test/`).
- Sources. `docs.nestjs.com` and `expressjs.com` are NOT reachable through the proxy (403,
  2026-12-29), and `docs.nestjs.com` pages on GitHub (`nestjs/docs.nestjs.com`) answered
  404 on the paths tried. Reachable: `registry.npmjs.org` (every package page's data),
  `nodejs.org`, `raw.githubusercontent.com/expressjs/express/master/` (package.json and
  History.md answered 200). The GitHub API for `nestjs/nest` is refused. Therefore every
  chapter plan takes behaviour from (1) a real run on the pinned versions, (2) the
  packages' shipped TypeScript declarations and READMEs (installed in a temporary
  folder and read), and (3) Express's `History.md` and package.json from GitHub raw. A
  fact from a documentation page that was not fetched is written "recalled, verify" with
  the official page named (`https://docs.nestjs.com/` or `https://expressjs.com/`);
  never presented as read.
- Facts probed on 2026-12-29 while writing this plan (each chapter plan re-runs the ones
  it uses; no plan fact is trusted as an output):
  - `@nestjs/common`, `@nestjs/core` and `@nestjs/platform-express` 12.8.0 are
    `"type": "module"` (ESM only) with `engines.node >= 20`, depend on
    `@standard-schema/spec` 1.1.0, and `@nestjs/platform-express` depends on `express`
    5.3.0 (so Nest 12 runs Express 5). `@nestjs/common` ships
    `StandardSchemaValidationPipe` and a Standard Schema serializer interceptor. Peer
    dependencies `class-validator` and `class-transformer` are optional.
  - Node type stripping cannot run a Nest file: `node src/app.mts` fails with
    `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX` on a constructor parameter property (and
    decorators are not erasable, Section 1.12.4).
  - `tsx` 4.23.15 with the default tsconfig uses standard decorators and Nest 12 fails
    (`Cannot read properties of undefined (reading 'value')` in
    `request-mapping.decorator.js`: Nest 12 expects the legacy decorator signature).
  - `tsx --tsconfig` with `experimentalDecorators: true` starts, but type-based
    constructor injection fails silently: esbuild does not emit `design:paramtypes`, the
    injected service is `undefined`, the route answers `500`. Adding
    `@Inject(Service)` to the parameter makes the same app answer correctly.
  - `tsc` with the repository's own strict options (`erasableSyntaxOnly`,
    `verbatimModuleSyntax`, `isolatedModules`, `noUncheckedIndexedAccess`, `module
    nodenext`) plus `experimentalDecorators` and `emitDecoratorMetadata` type-checks a
    controller, a service and an `@Inject(TOKEN)` interface-typed port, with no parameter
    properties, and `tsc -p` with `rewriteRelativeImportExtensions`, `outDir`, `rootDir`
    emits `.mjs` that `node dist/app.mjs` runs: type-based injection works. (An interface
    in a decorated signature must be `import type`; the chapter plan re-probes.)
  - Express 5.3.0 runs under Node type stripping (`node src/ex.mts`) and passes `tsc`
    with `@types/express` 5.0.6; an `async` handler that throws gives `500` with no
    wrapper; `app.get("/files/*", ...)` throws at registration
    (`Missing parameter name at index 8`, `path-to-regexp` 8) and `"/files/*splat"` gives
    `req.params.splat` an array (`["a","b"]`); `req.body` is `undefined` with no parser.
  - `node:sqlite` `DatabaseSync` works on 26.14.0 with no flag (SQLite 3.54.1 via
    `process.versions.sqlite`), no warning printed on the run.
  - `redis-server` 7.0.15 and `redis-cli` are installed (`/usr/bin`), `psql` 16.15 and a
    PostgreSQL 16 server binary exist; Part 06 pins PostgreSQL 18, so Part 05 runs NO
    PostgreSQL. A Docker CLI exists; a daemon needs the hand-started private `dockerd`
    (GUIDE.md, Chapter 3.11 probes); only 5.10 may need it.
- Rule for plan facts: a chapter plan writer re-runs every fact it will rely on and
  records the real output. A number in this plan is a pointer, not a result.
- Word caps: each chapter 5,500-7,000 prose words, counted by `node scripts/word-count.mjs`;
  lines of code at most 90 characters.
- Examples: `examples/5.X/`, type-checked by `npm run typecheck:examples`. Express
  examples (`.mts`) run with `node file.mts` and need no extra tsconfig. NestJS examples
  need `experimentalDecorators` and `emitDecoratorMetadata`: they get their own
  `examples/tsconfig.nest.json` (the way Part 02 got `tsconfig.react.json`), are built
  with `tsc` into a temporary `outDir` and run with `node`, or use explicit `@Inject()`
  tokens when the chapter plan says an example is meant to run under `tsx`; the chapter
  plan of 5.3 fixes the exact commands and `scripts/typecheck-examples.mjs` change.
  Examples do not import `acme-orders` code (decisions.md 2026-11-19). The Nest and
  Express packages are added to the ROOT `package.json` devDependencies (as Zod was in
  Parts 02-03) at the chapter that first needs them, and to `acme-orders/package.json`
  with the lab.
- Tests: `node:test` and `fetch` against port 0; servers close in `after`; no test
  depends on a fixed port, on wall-clock timing tighter than a stated tolerance, or on
  the network. No test needs Redis, a database server or Docker. A script that starts a
  throwaway `redis-server` (examples only, 5.8 and 5.9) picks a free port, uses a temp
  directory and kills it in `finally`.

## 6. Lab arc (acme-orders/)

Goal: replace the HTTP layer of `acme-orders/server/` with Express (5.1-5.2) and
NestJS (5.3-5.10), keeping the Part 04 core (store, stream export, configuration,
logger, request context, probes, shutdown) and adding what a framework gives: routing,
structure, validation, a pipeline, tenancy, data ports, jobs, a message transport and
production wiring.

Existing state (inspected 2026-12-29): `acme-orders/` has `src/` (core: pricing, order,
import and export, event bus, `AppError`/`ErrorCode`, `retry`, `paginate`, `lru-cache`),
`web/` (Part 02), `web-next/` (Part 03), `server/` (Part 04: `src/{app,child,cluster,
codec,context,diag,events,export,http,log,shutdown,store,stream,workers}`,
`config.mts`, `loop-probe.mts`, `process-handlers.mts`, `bin/{serve,serve-cluster,
serve-diag,serve-prod,load,...}.mts`, `Dockerfile`, `deploy/pod.yaml`, 263 tests).
`acme-orders/package.json` dependencies: `@tanstack/react-query`, `react`, `react-dom`,
`zod` 4.6.7, `zustand`; no HTTP framework. Its `test` script runs `tsx` over the glob
`{src,web,web-next/test,server}/**/*.test.*`; `typecheck` is
`tsc && tsc -p web && tsc -p web-next && tsc -p server`. The server's HTTP surface (the
contract every adapter keeps): `GET /health`; `POST /orders` (201 with `Location`,
`{ ref }`; 400 `INVALID_ORDER`); `GET /orders/:ref` (200 or 404 `NOT_FOUND`);
`GET /orders/export` (NDJSON stream); 405 with `Allow`; 404 `NOT_FOUND`; `x-request-id`
accepted if `^[\w.-]{1,64}$`, else generated; `x-tenant-id` read into the context.

Structure decision (D1). Two new directories inside the existing package, like
`server/`: `acme-orders/api-express/` (5.1-5.2) and `acme-orders/api-nest/` (5.3-5.10),
each with its own `tsconfig.json`, no own `package.json` and no own `node_modules`
(they share `acme-orders/package.json`, unlike `web-next/`, because both run on the Node
version and test runner of `server/` and neither is a separate deployable until 5.10). A
third small directory, `acme-orders/api-contract/`, holds the shared behaviour suite
(`order-api.suite.mts`), a function `describeOrderApi(name, start)` that registers the
`node:test` cases for the contract above against any `start()` returning
`{ url, close }`; the Part 04 server, the Express app and the Nest app all run it
(5.1 adds it, with one new test file in `server/test/` for the baseline). `server/`
changes in only one place, the seam of section 1 (5.1 Lab B). No file under `src/`,
`web/` or `web-next/` changes in Part 05 unless a chapter plan records why.

`api-express/tsconfig.json` extends `../tsconfig.json` (strict, `erasableSyntaxOnly`,
`types: ["node"]`, `include: ["src/**/*.mts", "test/**/*.mts", "bin/**/*.mts"]` plus
`../api-contract/**/*.mts`). Chapter 5.1 changes `acme-orders/package.json`: dependency
`express` 5.3.0, devDependency `@types/express` 5.0.6, `typecheck` gains `&& tsc -p
api-express`, the `test` glob gains `api-express` and `api-contract` (the baseline
runs the suite too), script `dev:express` (`node --env-file-if-exists=.env
api-express/bin/serve-express.mts --dir .dev-orders`).

`api-nest/tsconfig.json` extends `../tsconfig.json` and adds `experimentalDecorators` and
`emitDecoratorMetadata` (decision D3); `erasableSyntaxOnly` stays on (it rejects
parameter properties and enums, not decorators) so the code remains erasable apart
from decorators and the book's class style does not change: fields are declared
explicitly and assigned in the constructor. `api-nest/tsconfig.build.json` extends it
with `noEmit: false`, `allowImportingTsExtensions: false`,
`rewriteRelativeImportExtensions: true`, `outDir: api-nest/dist`, `rootDir: ..`, so the
files `api-nest` imports from `server/` and `src/` are emitted too. `dist/` is ignored
by git. Chapter 5.3 changes `acme-orders/package.json`: Nest dependencies (`@nestjs/common`,
`@nestjs/core`, `@nestjs/platform-express`, `reflect-metadata`, `rxjs`, all at the pins
of section 8), devDependency `@nestjs/testing`, `typecheck` gains `&& tsc -p
api-nest`, and `test` becomes `<existing command> && npm run test:nest` where `test:nest`
is `tsc -p api-nest/tsconfig.build.json && node --test "api-nest/dist/**/*.test.mjs"`.
The reason: `tsx` cannot emit decorator metadata (section 5), so type-based injection
only works on `tsc` output, and running the compiled tests is also what a Docker
image runs. The `npm test` total after 5.3 is therefore the sum of two runner summaries;
every chapter log records both numbers and their sum. Chapter plan 5.3 re-probes the
build (paths, `rootDir`, source maps) and may change the mechanism only with a recorded
reason; the invariant is "`npm test` and `npm run typecheck` pass and run the Nest
tests".

After every chapter `npm test` and `npm run typecheck` in `acme-orders/` pass. Baseline
569 tests (263 in `server/`). The test counts in the table are targets, the real
numbers come from the run.

| Chapter | Lab adds | Creates / changes | Needs from earlier |
| --- | --- | --- | --- |
| 5.1 | A: `createExpressApp(options)` serving the same four routes and the same JSON as `createOrderServer`, built from a `Router`, `express.json({ limit })` and plain handlers over the Part 04 `OrderStore`; `describeOrderApi` suite, run against the Part 04 server and the Express app. B: the middleware stack (request id and `withContext`, access log, 404, `405` with `Allow`), `http.createServer(options, app)` so `withProbes` and `drainServer` apply, the `createServer` seam in `start-app.mts`, and `bin/serve-express.mts` | creates `api-express/{tsconfig.json,src/app.mts,src/middleware/{request-context,access-log,not-found}.mts,src/orders/router.mts,src/http-server.mts,bin/serve-express.mts,test/*.test.mts}`, `api-contract/order-api.suite.mts`, `server/test/contract.test.mts`; changes `server/src/app/start-app.mts` (one optional field), `server/test/start-app.test.mts` or a new test for it, `acme-orders/package.json`; target +32 (about 601) | Part 04 store, context, logger, probes, drain, `mapError` |
| 5.2 | A: error-handling middleware that reuses `mapError`/`STATUS_BY_CODE` and the logger, async errors, headers-already-sent handling for the streaming export, the Zod validation middleware (`validate({ params, query, body })`) with typed `Request` generics, `GET /orders?limit&cursor` using `cursor.mts` and `paginate`. B: restructure into feature folders (`orders/{router,controller,service,repository,schemas}.mts`), a `createApp(deps)` composition root, API prefix mount (`/v1`), and a by-hand fake repository for tests | creates/changes under `api-express/src/{errors,validation,orders}/`, `api-express/test/*`; suite grows by `list` and validation cases; target +34 (about 635) | 5.1 app; `server/src/http/error-handler.mts`, `server/src/codec/cursor.mts`, `src/lib/paginate.mts`, Zod |
| 5.3 | A: the `api-nest/` skeleton: `AppModule`, `OrdersModule`, `StoreModule` with an async provider that opens the Part 04 `OrderStore` and closes it in `OnModuleDestroy`, `CONFIG` and `LOGGER` providers over `loadConfig` and `createLogger`, tokens, `Test.createTestingModule` tests that override the store with a fake. B: boot Nest inside `startApp` through the seam (`app.init()`, `getHttpServer()`), a single `HealthController` as the harness, `bin/serve-nest.mts`, the build and the `test` script change | creates `api-nest/{tsconfig.json,tsconfig.build.json,src/{main.mts,app.module.mts,orders/orders.module.mts,orders/orders.service.mts,store/store.module.mts,store/tokens.mts,config/config.provider.mts,log/logger.provider.mts,health/health.controller.mts},test/*.test.mts,bin/serve-nest.mts}`; changes `acme-orders/package.json`, `.gitignore` for `api-nest/dist`; target +24 (about 659, two runner summaries) | 5.1 seam; `server/` store, config, logger |
| 5.4 | A: `OrdersController` (`POST`, `GET :ref`, `GET` list with cursor, `GET export` as `StreamableFile`) with Zod DTO schemas and `StandardSchemaValidationPipe`, `Parse*Pipe` for params, `HttpCode`, `Location` header. B: the shared behaviour suite against the Nest app; a class-validator DTO comparison kept in `examples/5.4/` (not in the lab) | creates `api-nest/src/orders/{orders.controller.mts,orders.dto.mts}`; changes `orders.module.mts`; tests incl. the suite; target +30 (about 689) | 5.3 modules; `api-contract` suite; Zod; `export-orders` stream |
| 5.5 | A: a `BearerGuard` (reads the stub tokens `tok-ana`/`tok-bo`; sets tenant and roles; `@Public()` and `@Roles()` metadata through `Reflector`), a `LoggingInterceptor` and a `TimeoutInterceptor` (RxJS), a `ZodPipe`-style custom pipe, `AppExceptionFilter` using `mapError`. B: the pipeline order shown by a recording test, `APP_*` bindings, a functional middleware (request id and `withContext`), the suite passes with the headers it needs | creates `api-nest/src/{auth,pipeline}/*.mts`, `api-nest/test/{pipeline-order,guard,filter}.test.mts`; changes `app.module.mts`; target +32 (about 721) | 5.4 controller; `mapError`; request context; stub-token idea of 3.8.8 |
| 5.6 | A: `TenantContext` (ALS-backed), tenant-aware repository wrapper over `OrderStore` (tenant prefix or per-tenant directory; the chapter plan picks, recorded), per-tenant configuration lookup, isolation tests (acme cannot read globex's order, both through the pipeline and directly). B: `Scope.REQUEST` variant built and measured against the ALS variant with `server/bin/load.mts`; `@nestjs/config` shown in `examples/5.6/` against the lab's `CONFIG` provider | creates `api-nest/src/tenant/{tenant-context,tenant.guard,tenant-store}.mts`, `examples/5.6/`; changes the orders module; target +26 (about 747) | 5.5 guard and middleware; 4.6 ALS; 4.8 config |
| 5.7 | A: `OrderRepository` port and token, three adapters (file-store adapter from 4.5, in-memory fake, `node:sqlite` adapter in `:memory:`), one adapter contract suite run three times; `DataModule.register({ adapter })`. B: `TransactionManager` (unit of work) bound through ALS and an interceptor, rollback on error, tenant scoping in every adapter; ORM integrations compared in prose with no install | creates `api-nest/src/data/{order-repository,file-adapter,memory-adapter,sqlite-adapter,data.module,transaction}.mts`, tests; target +34 (about 781) | 5.6 tenant context; 4.5 store; `node:sqlite` |
| 5.8 | A: `JobQueue` port with an in-memory adapter (concurrency, retries with backoff from `src/lib/retry.mts`, failed list, `drain()`), `@nestjs/schedule` nightly export job with a lock so two instances do not both run, `@OnEvent('order.stored')`. B: `POST /imports` answering `202` with a job id, `GET /imports/:id` status, the processor reusing the core `import-orders`, idempotency by key; BullMQ adapter in `examples/5.8/` run against a throwaway `redis-server` | creates `api-nest/src/jobs/{job-queue,memory-queue,import.processor,imports.controller,nightly-export}.mts`, `examples/5.8/`; target +32 (about 813) | 5.7 repositories; 5.6 tenant; `retry.mts`; `import-orders` |
| 5.9 | A: a pricing quote service as a Nest microservice on `Transport.TCP` (`@MessagePattern('quote')` over the core pricer), the API calling it through `ClientProxy` with `timeout`, an envelope carrying request id and tenant; an `@EventPattern('order.created')` audit consumer. B: a hybrid app (HTTP plus microservice in one process), RPC exception filter, failure paths (service down, slow service), Redis transport shown in `examples/5.9/` against a throwaway `redis-server` | creates `api-nest/src/quote/{quote.service,quote.controller,quote.client,envelope}.mts`, `api-nest/src/audit/*.mts`, tests on port 0, `examples/5.9/`; target +24 (about 837) | 5.5 execution context and RxJS; 5.6 tenant context; 5.8 job idea |
| 5.10 | A: production wiring: a `Logger` adapter over the Part 04 logger (JSON lines, request id), a Terminus `GET /health/details` over the same `Health` checks as `/readyz`, `enableShutdownHooks` versus the 4.11 coordinator (the coordinator calls `app.close()` as an extra step; shutdown test), startup log line. B: Express adapter versus Fastify adapter measured with `server/bin/load.mts` (shape assertions only), one `--cpu-prof` of the Nest app, a `Dockerfile` for `api-nest` (build with `tsc`, run `node dist`) run only if a daemon starts, an upgrade checklist test (versions equal `versions.md`) | creates `api-nest/src/observability/*.mts`, `api-nest/Dockerfile`, `examples/5.10/`; target +22 (about 859) | 5.3-5.9 whole app; 4.9 load script; 4.11 coordinator |

If a chapter's lab cannot be delivered inside its word cap, record the deviation in the
chapter plan and decisions.md as Part 03's final review recorded 3.6 (do not silently
drop files). Labs are guided like Part 04's: one run, real output, tests that `npm test`
runs.

**As built (2027-01-01, final review m-3, N-4).** The table above is the plan; it is not
amended, and the next Part plan reads the real structure. Recorded in decisions.md and
the chapter plans: (1) the Part has 160 section files, not 164 (5.3, 5.5, 5.8 and 5.10
have 16 files each, 5.8 to 5.10 with nine core sections; D317, D371 and D430, the chapter plans for 5.3 and 5.5). (2) Files
that moved or split: `store/tokens.mts`, `config/config.provider.mts`,
`log/logger.provider.mts` and `orders/orders.service.mts` with `tenant-store.mts` became
`src/tokens.mts`, `core/core.module.mts`, `config/namespaces.mts` and the `data/*`
adapters and unit of work (`data/` has ten files); 5.8's `jobs/nightly-export.mts` and
`import.processor.mts` became twelve files in `jobs/` (with `job-lock.mts`,
`tenant-job.mts`, `receipt.processor.mts`). (3) The plan's examples-only `@nestjs/config`
became a real module in Lab 5.6. (4) Final tree: `api-express/` (`bin`, `src/{errors,
health,middleware,orders,validation}`, `create-app.mts`, 15 test files), `api-nest/`
(`bin`, `src/{audit,auth,config,core,data,health,jobs,observability,orders,pipeline,quote,
startup,store,tenant}`, 62 test files, `Dockerfile`) and `api-contract/` (the shared
suite); `server/` changed in one seam only (`createServer` in `start-app.mts`) plus two
tests. `npm test` counts: 596 then 620 (5.1), 656 then 669 (5.2), then 669 plus
`test:nest` 34, 64, 100, 125, 189, 246, 293 and 336 at the end of 5.3 to 5.10; the plan's
targets (601 to 859, "two runner summaries") added the Nest tests to the root count and
were not kept. (5) The Nest CLI (`nest new`, `nest generate`) is not run in a temporary
folder as section 4 planned: 5.3.4 prints the CLI's `package.json` scripts and names
`nest start` and `nest build`, and 5.3.16 says `nest build` is not run (deviation N-4).
(6) 5.10's "security pointers" are one paragraph in 5.10.10 (`enableCors`, `helmet`,
`@nestjs/throttler`, `@nestjs/swagger`: recalled, not run), added in the final fix pass.

## 7. Word budget (prose words)

Target 6,400 prose words per chapter on average; each chapter lands within 5,500-7,000
and within 10% of its budget. Code and run output are counted separately by
`node scripts/word-count.mjs`. Anatomy per chapter (the Part 04 pattern): section 1 (why
it matters, objectives, prerequisites); core sections; Guided lab A; Guided lab B;
Common mistakes and debugging clinic; Exercises; Interview questions and self-check
quiz; Summary, cheat sheet, further reading and Answer Key. Part 04's averages, a guide
for the chapter plan: opening 400, a core section 350-400, a lab 450-550, the clinic
400, exercises 250, interview and quiz 500, summary and key 600.

| Chapter | Core sections | Section files | Budget |
| --- | --- | --- | --- |
| 5.1 | 9 | 16 | 6,500 |
| 5.2 | 9 | 16 | 6,400 |
| 5.3 | 10 | 17 | 6,600 |
| 5.4 | 9 | 16 | 6,200 |
| 5.5 | 10 | 17 | 6,600 |
| 5.6 | 9 | 16 | 6,400 |
| 5.7 | 9 | 16 | 6,200 |
| 5.8 | 10 | 17 | 6,300 |
| 5.9 | 9 | 16 | 6,300 |
| 5.10 | 10 | 17 | 6,500 |
| Total | 94 | 164 | 64,000 |

Part ceiling: 70,000 prose words (10 x 7,000 is a hard cap per chapter; Part 04 ended at
7.1% over its budget). A chapter plan may raise its own target up to 7,000 only with a
reason in its plan (a measured run that needs room, a fourth lab section), and the Part
total then stays below 70,000. 5.3 and 5.5 are the heaviest teaching chapters (DI and
the pipeline); 5.4, 5.7 and 5.8 carry the heaviest labs inside the smallest targets, so
their plans cut exercises and interview text before cutting a lab file (decision
D12).

Indicative core sections (the chapter plan fixes the final list and the file slugs):

- 5.1: what Express is (a request listener); `req` and `res`; the middleware contract;
  routers and routes; path syntax in Express 5; built-in middleware and body parsing;
  the request lifecycle and async handlers; Express 4 versus 5; reading the `router`
  package (Layer and Route) and the settings.
- 5.2: error-handling middleware and the final handler; the failure paths that skip it
  (headers sent, a stream, a closed client); the query string; validation middleware and
  typed requests; structure by hand: layers and feature folders; the composition root;
  prefixes and versioned mounting; testing Express without a server and with one;
  where Express stops helping (the problem Chapter 5.3 solves).
- 5.3: why a framework with a container; decorators and metadata (and `tsx`, `tsc`);
  providers and injection; custom providers and tokens; modules and encapsulation;
  dynamic modules; scopes and cycles; lifecycle hooks; Test module; project layout and
  the CLI.
- 5.4: controllers and routes; parameters and request objects; status codes, headers and
  return values; streaming a response; DTOs and the three shapes; validation with
  Standard Schema; validation with class-validator and the trade-off; built-in pipes and
  error shape; serialization on the way out.
- 5.5: the pipeline and its order; middleware in Nest; guards; custom decorators and
  metadata; RxJS for Nest; interceptors; pipes; exception filters; global binding and DI;
  the execution context across HTTP, RPC and WebSocket.
- 5.6: configuration with `@nestjs/config` and as a provider; validating at start;
  request context options; REQUEST scope and its cost; ALS in Nest; tenant resolution;
  tenant-aware providers; per-tenant configuration; isolation tests and what they cannot
  prove.
- 5.7: the repository and the port; adapters and tokens; the file adapter; the SQL
  adapter with `node:sqlite`; the in-memory fake and an adapter contract suite; mapping
  rows to domain; the transaction boundary and unit of work; error mapping from a
  driver; ORMs in Nest compared.
- 5.8: work that is not a request; in-process scheduling; cron expressions and
  overlapping runs; many instances and a lock; in-process events; a queue as a port; job
  options, retries and failure; BullMQ and Redis (run in an example); the `202` pattern
  and idempotency; shutting a queue down.
- 5.9: from a function call to a message; transports and what they promise; request and
  event patterns; the client and its timeouts; errors across the wire; context across a
  process boundary; hybrid applications; Redis transport; testing a microservice and
  when not to split.
- 5.10: logging in Nest; health with Terminus; shutdown hooks and the coordinator;
  metrics and traces (named); Express versus Fastify measured; the cost of a pipeline;
  building and shipping; upgrades (Nest 11 to 12, Node, TypeScript pin); security
  pointers (named); choosing a framework.

## 8. Versions (checked 2026-12-29)

Rows of course/versions.md this Part relies on, re-verified today because their
verification dates are more than 30 days old, plus the rows added by this plan. Sources:
`npm view` on the registry (the documentation sites are blocked, section 5).

| Tool | Pinned for Part 05 | Result of the check |
| --- | --- | --- |
| Node.js | 26.14.0 (kept) | `https://nodejs.org/dist/index.json`: v26.15.1 (2026-12-17) is the newest 26.x; v27.0.0-alpha.0.5.0 (2026-12-23) exists, not LTS. Pin kept (installed runtime, the 3.11 and 4.11 images). |
| TypeScript | 6.0.3 (kept) | npm `latest` is now 7.1.2 (published 2026-12-17: 7.1 reached stable). Pin kept: `@nestjs/cli` 12.1.0 still depends on `typescript ~6.0.2`; `typescript-eslint` 8.79.0 still peers `>=4.8.4 <6.1.0`. `@nestjs/swagger` 12.2.0 peers `^5.5 || ^6 || ^7`. |
| @types/node | 26.6.6 (kept) | latest 26.x is 26.6.12 (2026-12-10); installed pin passes typecheck. |
| tsx | 4.23.15 (kept) | latest is 4.23.18; pin kept (used by `npm test`; no decorator support needed beyond section 5's facts). |
| Zod | 4.6.7 (kept) | npm latest 4.6.7 (modified 2026-12-12). Nest 12 and Zod both speak Standard Schema (`@standard-schema/spec` 1.1.0; npm latest 1.1.0). |
| NestJS (`@nestjs/core`, `@nestjs/common`, `@nestjs/platform-express`, `@nestjs/testing`, `@nestjs/microservices`) | 12.8.0 (was 12.5.1) | `latest` dist-tag 12.8.0, published 2026-12-29 (12.7.6 on 2026-12-22). Probed in a temporary folder today (section 5). Install all `@nestjs/*` core packages at the same version. A chapter plan may re-pin the whole set to a newer 12.x patch at 5.3 time, once, and then holds it for the Part (decision D11). `11.2.16` is the `legacy` tag (Nest 11 maintenance), named in 5.10's upgrade section. |
| NestJS CLI (`@nestjs/cli`) | 12.1.0 (was 12.0.13) | Depends on `typescript ~6.0.2`. Run once with `npx` in a temporary folder in 5.3; not a dependency of `acme-orders`. |
| Express | 5.3.0 (new) | npm `latest` 5.3.0 (published 2026-10-09; `latest-4` is 4.22.3); GitHub raw `expressjs/express/master/package.json` says 5.3.0. `engines.node >= 18`. |
| @types/express | 5.0.6 (new) | npm latest (modified 2026-10-04). |
| reflect-metadata, RxJS | 0.2.2, 7.8.2 (new) | npm latest; Nest peers `^0.1.12 \|\| ^0.2.0` and `^7.1.0`. |

New rows to add to course/versions.md now (done in this commit, "Part 05 tooling"):

| Tool | Version found | Use in Part 05 |
| --- | --- | --- |
| @nestjs/config | 12.1.2 | 5.6 `examples/5.6/` only (the lab's `CONFIG` provider wraps Part 04's `loadConfig`); peers `@nestjs/common ^11 \|\| ^12`, `rxjs ^7.1.0`. |
| @nestjs/schedule | 12.0.5 | 5.8 lab dependency; peers `@nestjs/core ^11 \|\| ^12`. |
| @nestjs/event-emitter | 12.0.4 | 5.8 lab dependency. |
| @nestjs/bullmq, bullmq | 12.1.0, 6.9.7 | 5.8 `examples/5.8/` only (needs Redis; never in `npm test`); `bullmq` 6.9.7 peers list `ioredis`, `redis`, `pg` (all optional?, the 5.8 plan reads the metadata and the README in the tarball); the 5.8 plan re-verifies the minimum Redis version against the local `redis-server` 7.0.15. |
| @nestjs/microservices | 12.8.0 | 5.9 lab dependency (`Transport.TCP`); transport libraries (`ioredis`, `kafkajs`, `mqtt`, `amqplib`, `@nats-io/transport-node`, `@grpc/grpc-js`) are optional peers, installed only where a transport is run. |
| ioredis | 6.2.0 | 5.8/5.9 `examples/` only, as the Redis client (npm latest; the 5.9 plan verifies the version `@nestjs/microservices` 12.8.0 accepts). |
| @nestjs/terminus | 12.2.1 | 5.10 lab dependency; peers `@nestjs/core ^11 \|\| ^12`; optional peers for ORMs and `@nestjs/axios`. |
| @nestjs/platform-fastify, fastify | 12.8.0, 5.12.10 | 5.10 measurement only (devDependency of the lab or `examples/5.10/`; the 5.10 plan decides). |
| class-validator, class-transformer | 0.15.1 (2026-02-26), 0.5.1 (2021-11-22) | 5.4 `examples/5.4/` only, as the incumbent comparison. `class-transformer` has had no release since 2021-11-22; 5.4 says so as a maintenance fact and a trade-off. |
| @nestjs/mapped-types | 12.0.2 | Named in 5.4. |
| Named only, not installed (versions from npm 2026-12-29; compatibility with Nest 12 not checked unless stated) | `@nestjs/swagger` 12.2.0, `@nestjs/passport` 12.0.3, `@nestjs/jwt` 12.0.6, `passport` 0.7.0, `passport-jwt` 4.0.1, `jsonwebtoken` 9.0.3, `@nestjs/throttler` 6.8.0 (peers allow Nest 12), `@nestjs/cqrs` 12.2.0, `@nestjs/websockets` 12.8.0, `@nestjs/typeorm` 12.0.4 with `typeorm` 1.1.4, `@nestjs/mongoose` 12.0.3, `prisma` 8.0.1 with `@prisma/client` 7.10.1 (the two numbers differ; the 5.7 plan checks before naming a pairing), `drizzle-orm` 0.45.4, `@nestjs/axios` 12.0.3, `@nestjs/cache-manager` 12.0.6, `nestjs-cls` 7.1.0 (peers Nest `>=10 <13`), `nestjs-zod` 5.6.0, `nestjs-pino` 5.3.2, `pino` 10.4.0, `helmet` 9.0.0, `cors` 2.8.6, `morgan` 1.12.1, `cookie-parser` 1.4.7, `multer` 2.5.0, `express-rate-limit` 8.7.6, `supertest` 7.3.2 with `@types/supertest` 7.2.1, `@swc/core` 1.16.32, `unplugin-swc` 2.0.0. No version claim beyond this table in the book. |
| `node:sqlite` | Node 26.14.0, SQLite 3.54.1 | 5.7; stability index and any flag read from `https://nodejs.org/api/sqlite.html` by the 5.7 plan. |
| Redis server | 7.0.15 (local, `redis-server --version`) | 5.8 and 5.9 examples only; Part 06 owns Redis and may pin another version. |
| PostgreSQL | 16.15 client and server binaries present locally | Not used in Part 05 (pin is 18, Part 06). |
| Docker Engine and CLI | 29.9.3 (Part 04 row) | 5.10 only, if a daemon starts. |

Docs "not fetched" in this plan (written so in the chapter plans unless fetched later):
the Nest documentation site, the Express guide pages, the Nest release notes. Their
facts are marked "recalled, verify".

## 9. Guarantees

- Every example that produces output is saved under `examples/5.X/` or in `acme-orders/`
  (`api-express/`, `api-nest/`, `api-contract/`), actually run, and its real output pasted.
  No hand-typed output; a run that varies (timings, pids, ports) is shown with the caveat
  and tested by ranges.
- Every `::: version` callout takes its versions from course/versions.md.
- `npm test` and `npm run typecheck` in `acme-orders/` pass at the end of every lab; the
  chapter log in course/progress.md records the real test counts (from 5.3 on, both
  runner summaries and their sum).
- Term ownership matches section 3; `node scripts/check-refs.mjs` and
  `node scripts/check-book.mjs` pass at every commit.
- A documentation page that was not fetched is never quoted; "recalled, verify" names the
  page.
- Part 05 chapters do not teach terms owned by Parts 06-10; they carry forward references
  (databases 6.x, API design 7.x, security 8.x, system design 9.x, testing 10.x).
- A framework package is added to a `package.json` only at the chapter that first runs it,
  with the pinned version from section 8.

## 10. Risks and open questions (flag now, decide in the chapter plan)

- **Nest and `tsx`.** Type-based injection silently yields `undefined` under `tsx` and
  `esbuild` (section 5). The clinic of 5.3 shows the symptom (a 500, then `Nest can't
  resolve`-style or `undefined` errors) and the fix. The chapter plan of 5.3 must
  re-run the probe, decide whether `Scope`/`design:paramtypes` facts hold on the
  installed 12.x, and record the final build commands. If `tsc` emit with
  `rootDir: ..` proves fragile, the fallback is explicit `@Inject(Token)` on every
  parameter with `tsx` and a second tsconfig; that changes the style of every Nest
  listing and needs a recorded decision.
- **Interfaces in decorated signatures** with `verbatimModuleSyntax` and
  `isolatedModules` (`import type`, TS1272): the 5.3 plan re-probes with a real port
  (`OrderRepository`).
- **Nest 12 is days old on the patch level.** 12.8.0 was published the day of this plan.
  The 5.3 plan may re-pin the set once (D11); after that a newer patch is not adopted
  mid-Part.
- **Express 5 facts from the guide.** `expressjs.com` is unreachable. 5.1's
  Express 4 versus 5 section must be built from `History.md` (GitHub raw) and runs;
  anything else is "recalled, verify".
- **Timing results depend on the machine.** 4 CPUs (Part 04 row). 5.6 (scope cost) and
  5.10 (adapters) assert shapes only (one measurement larger than another by a stated
  margin), never absolute numbers.
- **Redis and Docker in examples.** Tests never need them. If `redis-server` is missing in
  a future environment, the example is marked "not run" and the book says what it would
  show; the lab does not depend on it.
- **`node:sqlite` stability.** Read the Node 26 page in 5.7's plan; if its stability is
  not acceptable for a lab, 5.7 keeps the port with the file and memory adapters and
  names SQL as Chapter 6.x (recorded).
- **Overlap with Part 06 and 07.** 5.7 stops at the port; no schema design, no query
  planning, no isolation levels. 5.8 and 5.9 stop at the framework's API and one
  delivery-guarantee sentence. A chapter plan that finds itself teaching a Part 06 or 07
  term stops and shows the deviation.
- **Overlap with Part 08.** Guards in 5.5 read stub tokens; no password, token signing,
  session or role model is taught. Every example says "not a credential".
- **Part 04 code is closed.** Part 05 changes `server/` in exactly one place (the
  `createServer` seam) plus one test file. A second change needs a decision in the
  chapter plan.
- **The shared contract.** The tenant header, the stub token and the `202` job routes
  extend the contract in later chapters; each chapter that extends the shared suite
  re-runs the baseline and Express runs so the three implementations stay equal where
  they overlap. From 5.5 on the suite has a Nest-only section (auth), recorded in the
  chapter plan.

## 11. Accepted gaps (decided now)

- Authentication and authorization (Passport, JWT, sessions, OAuth, RBAC and ABAC):
  Part 08. 5.5 shows the guard mechanism over a stub token.
- OpenAPI and Swagger generation, API versioning policy, pagination and filtering design:
  Part 07 (7.2-7.4). 5.4 shows the mechanisms (URI versioning, the cursor query) only.
- GraphQL, WebSocket gateways, gRPC, CQRS and event sourcing in Nest: Parts 07 and 09;
  named in 5.9 or 5.10 at most.
- Rate limiting, CORS, helmet, CSRF, cookies: Parts 07 and 08; named as middleware.
- Databases, ORMs, migrations, pooling, caching modules (`@nestjs/cache-manager`) and
  Redis internals: Part 06; 5.7 shows ports and one embedded SQL adapter.
- Observability stack (metrics, traces, OpenTelemetry): Section 9.7.
- Monorepo mode of the Nest CLI, Nest standalone applications and CLI applications
  (`createApplicationContext`) beyond one named paragraph, and Nest devtools: not
  covered; the sections that need them say so.
- `supertest`: named only; tests use `fetch`.
- Deno, Bun and Hono runtimes: 5.10 names them in the framework-choice section only.
- Server-side rendering with Nest and Next.js integration: Chapter 3.7 (BFF) is the
  comparison; no Nest view engine.
