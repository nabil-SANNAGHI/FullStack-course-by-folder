# Chapter 5.3 — NestJS Architecture: Modules, Providers & Dependency Injection

Status: approved (automatic, 2026-12-30)

Part: 05 (third chapter). Binding: course/plans/part-05.md (term ownership section 3,
allowed-before-taught section 4, lab arc section 6, decisions D1-D17), the Chapter 5.1 and 5.2
outcomes (course/plans/chapter-5.1.md, chapter-5.2.md, reviews/chapter-5.1.md,
reviews/chapter-5.2.md, D18-D82) and course/plans/section-brief-part-05.md. Written
2026-12-30 on Node.js 26.14.0 against the tree at the end of Chapter 5.2 (`cd acme-orders &&
npm test` 669 of 669, `npm run typecheck` exit 0, `node --test server/test/` 287 of 287, all
re-run today). Standing author delegation: approved automatically; every open decision took
the planner's recommendation and is logged in course/decisions.md as D83 to D93.

Prerequisites (cross-referenced, never re-taught): 1.2.5 (passing dependencies in as
parameters, "dependency injection" named, "Chapter 5.3"), 1.8.2 and 1.8.3 (ES modules, live
bindings, cycles), 1.12.4 (type stripping, erasable syntax, "decorators are not erasable
(Chapter 5.3)"), 3.7.13 (fake), 4.8.3 (`loadConfig`), 4.5 (the file store `OrderStore`),
4.11.4 and 4.11.12 (shutdown order and `startApp`), 5.1.2 (an app is a request listener),
5.1.12 (the `createServer` seam), 5.2.7 (composition root, "a framework resolves these for you
(Chapter 5.3)"), 5.2.9 (stub, fake), 5.2.10 (where Express stops helping). Forward (one
plain sentence each, "Chapter"): 5.4 (controllers, DTOs, pipes), 5.5 (guards, interceptors,
filters, the pipeline, custom decorator factories), 5.6 (choosing a scope, request context,
the cost of `Scope.REQUEST`, `@nestjs/config`), 5.7 (the repository as a port), 5.10
(`Logger`, shutdown against the coordinator, Fastify, build for production, upgrades), 8.4
(`helmet`, `x-powered-by`), Part 10 (test strategy).

## Scope

One idea carries the chapter: **a container builds the object graph from declarations, and
everything Nest adds in this chapter is a way to write, scope, order and replace those
declarations**. The order follows what a reader can use at each step. **First the container
without any framework** (a 30-line toy that resolves a constructor's parameters from a list:
what dependency injection is, what a container adds to the by-hand `createApp(deps)` of 5.2.7,
and why it cannot work without knowing the parameter types). **Then decorators and metadata**
(how TypeScript records the types, why Node type stripping and `tsx` do not run Nest, how
`tsc` emits it). **Then the Nest application** (`NestFactory`, the adapter, `init()` against
`listen()`, `@Injectable()` and `@Inject()`, a CLI scaffold read once). **Then custom
providers, modules and encapsulation, dynamic modules, scopes and cycles, lifecycle hooks and
the testing module.** It ends in two labs on `acme-orders/api-nest/`: **Lab A** the first
modules and providers over the Part 04 store, built with `tsc` and tested with the testing
module; **Lab B** a dynamic `CoreModule`, an owning and a borrowing `StoreModule`, lifecycle
hooks, scopes measured in a test, and Nest hosted by `startApp` through the 5.1.12 seam with a
`HealthController` as the only route.

Out of scope (named in one sentence, with the owner): controllers beyond one `@Controller` and
`@Get()` as a harness, DTOs and pipes (5.4); guards, interceptors, filters, middleware,
`Reflector`, `createParamDecorator`, `applyDecorators` (5.5); `ConfigService`, the cost and
the use of `Scope.REQUEST`, tenant context (5.6); a repository port with adapters (5.7);
`@Cron`, queues, `@OnEvent` (5.8); `ClientProxy` and microservices (5.9); `Logger`
configuration, Terminus, the Fastify adapter, `enableShutdownHooks` against the 4.11
coordinator, upgrades, SWC (5.10); `createApplicationContext` (one named sentence, Part plan
section 11); Nest `devtools`, monorepo mode, durable providers (`durable: true`),
`ModuleRef.create`, `registerRequestByContextId` (named, **not run**); `supertest` (named,
Chapter 10.4); authentication (Part 08).

## Sources and what could not be fetched

`docs.nestjs.com` and `expressjs.com` answer 403 through the proxy (Part plan section 5), so
**no Nest guide page was read**. Every fact below comes from (1) a run on the pinned versions
(`examples/5.3/plan-probes/`, table "Verified facts"), (2) files shipped in the installed
packages (`@nestjs/core/nest-application-context.js`, `@nestjs/platform-express/adapters/
express-adapter.js`, `@nestjs/testing/*.d.ts`, `@nestjs/core/nest-application-context.d.ts`,
the packages' `package.json`), and (3) the output of `@nestjs/cli@12.1.0 new` run once in a
temporary folder (probe 10). A statement that would need a guide page is written "recalled,
verify at `https://docs.nestjs.com/<page>`" and names the page: `/first-steps`,
`/providers`, `/fundamentals/custom-providers`, `/modules`, `/fundamentals/dynamic-modules`,
`/fundamentals/injection-scopes`, `/fundamentals/circular-dependency`,
`/fundamentals/lifecycle-events`, `/fundamentals/testing`, `/cli/overview`. The writer of each
section re-fetches nothing it cannot reach and quotes no page it did not read. Nest's **own
error messages** are real output (they print `docs.nestjs.com/faq/common-errors`: the URL
is part of the run, not a page that was read).

## Versions

Rows of course/versions.md the chapter's `::: version` box uses: Node.js 26.14.0, TypeScript
6.0.3, `@types/node` 26.6.6, `@types/express` 5.0.6, Express 5.3.0, tsx 4.23.15, Zod 4.6.7,
NestJS (`@nestjs/core`, `@nestjs/common`, `@nestjs/platform-express`, `@nestjs/testing`)
12.8.0, NestJS CLI 12.1.0, `reflect-metadata` 0.2.2, RxJS 7.8.2. **Re-verified 2026-12-30**
with `npm view` (the probes of this plan installed the set at exactly these versions):
`@nestjs/core` `latest` is still 12.8.0 (published 2026-12-29; `legacy` 11.2.16 published the
same day, `next` 12.0.0-alpha.7), so **D11's one-time re-pin is not used: 12.8.0 is held for
the Part**; `@nestjs/cli` `latest` 12.1.0 (2026-12-22); `reflect-metadata` 0.2.2; `rxjs` 7.8.2;
`express` `latest` 5.3.0 and `@nestjs/platform-express` 12.8.0 depends on `express` 5.3.0
(probe 09b); TypeScript `latest` is 7.1.2 and the pin stays 6.0.3 (Nest CLI 12.1.0 depends on
`typescript ~6.0.2`: course/versions.md). **No pin changes and no row added**: course/versions.md
is untouched by this plan; no 5.3 writer edits it unless a probe shows a version moved. Peer
facts read from `package.json` today: `@nestjs/common`, `core`, `platform-express` and
`testing` are `"type": "module"` with `@nestjs/core` `engines.node >= 20`; `@nestjs/common`
peers `reflect-metadata ^0.1.12 || ^0.2.0` and `rxjs ^7.1.0`. `npm install --dry-run
--save-exact` of the five runtime packages and `@nestjs/testing` inside `acme-orders/` (which
has `node_modules`) **adds 30 packages and changes none** (probe 12, first line).

## Verified facts already in hand (plan probes; leads, not facts)

Saved under `examples/5.3/plan-probes/` (`README.txt` says how to run them: `run-probes.sh`,
`lab-prototype.sh`, `cli-scaffold.sh`; sources are `*.mts.txt` so `typecheck:examples`
ignores them; each script installs the pinned packages in a `mktemp -d` folder that is removed
on exit, touches no `package.json`, and was **run twice with identical output**). **A number
or an output here is one run; each section writer re-runs into `examples/5.3/` and prints its
own saved run.**

| # | Probe (saved output) | What it showed (Node.js 26.14.0, Nest 12.8.0, TypeScript 6.0.3) |
| --- | --- | --- |
| P1 | 01-build | `tsc -p` with **the repository's strict options plus `experimentalDecorators` and `emitDecoratorMetadata`** (`erasableSyntaxOnly`, `verbatimModuleSyntax`, `isolatedModules`, `noUncheckedIndexedAccess`, `module nodenext`) **exits 0 with no output** for a controller, a service and `@Module`: TypeScript 6.0.3 **prints no deprecation** for either flag. `erasableSyntaxOnly` does not reject decorators; it rejects parameter properties (so the class style is "declare the field, assign in the constructor"). The emitted `.mjs` has `__decorate`/`__metadata` and `__metadata("design:paramtypes", [GreetingService])`; `node dist/p01-app.mjs` prints `200 hello nest`. **TS 6 needs an explicit `rootDir` when it emits**: without it TS5011 (found in the CommonJS probe). |
| P1b | 01-build | `node src/p01-app.mts` (Node type stripping): **`SyntaxError: Invalid or unexpected token`** at the first decorator (`@Module(...)`), exit 1; `node src/p01-greeting.service.mts` the same at `@Injectable()`. A **parameter property** (no decorator) fails differently: `SyntaxError [ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX]: TypeScript parameter property is not supported in strip-only mode` (probe `p01d`). **The Part plan's "fails with `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX`" is true for a parameter property and not for a decorator** (record, D84). |
| P1c | 01-build | `tsx` 4.23.15: (a) **no tsconfig with decorator flags** (standard decorators): `TypeError: Cannot read properties of undefined (reading 'value')` at `@nestjs/common/decorators/http/request-mapping.decorator.js:12`, before the app starts; (b) **`experimentalDecorators` and `emitDecoratorMetadata` in the tsconfig**: the app boots, `GET /hello` answers **500**, the Nest log says `Cannot read properties of undefined (reading 'greet')`: **no `design:paramtypes` is emitted, so the container builds the class with no arguments and nothing says so at boot**; (c) the same with `@Inject(GreetingService)` on the parameter: `200 hello nest`. `tsc` with no `experimentalDecorators`: **TS1241 and TS1270** (`The runtime will invoke the decorator with 2 arguments, but the decorator expects 3`); `emitDecoratorMetadata` alone: **TS5052**. **1.12.4's "use tsx or a bundler for them" does not hold for Nest's type-based injection** (D84; paid in 5.3.3 by one sentence, no edit to 1.12.4). |
| P1d | 01-build, 01e | A `.cts` file under the repository's `verbatimModuleSyntax` is **TS1286** (ESM syntax in a CommonJS file); with `verbatimModuleSyntax` off the same file compiles to `.cjs` and **runs, printing `200`**: Node 26 `require()`s the ESM-only Nest packages. So "Nest 12 is ESM-only" does not stop a CommonJS app on Node 26; the course builds ESM (`.mjs`). **Nest loads `reflect-metadata` itself**: a program with no `import "reflect-metadata"` boots and `typeof Reflect.getMetadata` is `function` (01e). |
| P2 | 02-di-types | `design:paramtypes` of a class-typed parameter is `["Clock"]`; of an **interface-typed** parameter `["Object"]`; `@Inject(MAILER)` adds `self:paramtypes [{"index":0}]`. Booting with the interface: **`Nest can't resolve dependencies of the Notifier (?). Please make sure that the argument at index [0] is available in the current module.`** (with a bullet list that wrongly suggests `import type`), the class case `... the argument Clock at index [0] is available in the MissingClock module.`; with `@Inject(MAILER)` and a `useValue` provider it boots. **With Nest's default `abortOnError` this error is not thrown to the caller: it is logged and the process exits 1 (02g: `exit event, code 1`, the `catch` never runs)**; examples and tests pass `{ logger: false, abortOnError: false }`. |
| P2b | 01-build, 02d | Under the repository's options an interface imported **without** `import type` is **TS1484** (not the Part plan's TS1272; `verbatimModuleSyntax` reports first). A **class imported with `import type`** compiles and the metadata becomes **`Function`**: `Nest can't resolve dependencies of the UsesType (?). Please make sure that the argument Function at index [0] is available in the Bad module.` The same class imported as a value: `Clock`. |
| P2c | 02f | A class with **no decorator** gets **no** `design:paramtypes` (`null`); listed as a provider it boots and its constructor parameter is `undefined`. |
| P3 | 03-custom-providers | `useValue` (7), `useClass` (the replacement class is built: `bonjour ana`, `FrenchGreeter`), `useFactory` with `inject: [RATE]` and an **`async` factory** (awaited; `factory calls: 1`), `@Optional() @Inject("AUDIT")` absent: `undefined`; `useExisting` gives **the same instance** (`ALIAS === EnglishGreeter instance: true`) and `useClass` of the same class a **different** one (`COPY ... false`); a required missing string token: `... the argument "AUDIT" at index [0] is available in the NoAudit module.`; a throwing factory rejects with its own message (`factory failed`). |
| P4 | 04-modules | A provider **not exported**: `Nest can't resolve dependencies of the Checkout (?). Please make sure that the argument Prices at index [0] is available in the HiddenApp module.`; exported: boots; **re-export** (`exports: [OpenPricingModule]`) boots; `@Global()` module boots with no import, without it `... the argument Clock at index [0] is available in the TickerModule module.`; **`app.get(Prices)` and `ModuleRef.get(Prices)` find a non-exported provider (default `strict: false`)**; `app.get(Prices, { strict: true })` from the root: `Nest could not find Prices element (this provider does not exist in the current context)`; `app.select(PricingModule).get(Prices, { strict: true })` works. |
| P5 | 04b-dynamic-modules | `register({dir:"a"})` and `register({dir:"b"})` give two instances of `StoreService` with their own options (`id 1`, `id 2`); **two calls with equal options also give two instances (`constructed 2`)**; **one `DynamicModule` object imported twice gives one (`constructed 1`)**. `ConfigurableModuleBuilder<StoreOptions>().setClassMethodName("forRoot").setExtras({ isGlobal: false }, ...).build()` gives `ConfigurableModuleClass`, `MODULE_OPTIONS_TOKEN`; the static methods are **`forRoot`, `forRootAsync`**; `forRoot({ dir, isGlobal: true })` returns `{ module, providers, global }`; `forRootAsync({ useFactory: async () => ... })` works. |
| P6 | 05-scopes | Constructor counts: DEFAULT provider **1 at boot, 1 after 3 requests**; a REQUEST provider consumed by an otherwise-DEFAULT provider and a controller: **0 at boot; after 3 requests `perRequest` 3, `consumer` 3, `controller` 3** (bubbling); TRANSIENT with two consumers: **2 at boot** and the consumers do not share it; `get(Transient)` and `get(PerRequest)` throw `... marked as a scoped provider. Request and transient-scoped providers can't be used in combination with "get()" method. Please, use "resolve()" instead.`; `resolve()` with one `ContextIdFactory.create()` id twice: **same instance**, another id: a different one (3 resolves, 2 constructions). **Counts only; cost is 5.6.** |
| P6b | 05b | `app.get(Transient)` under the default `abortOnError` is handled inside Nest: `ERROR [ExceptionHandler] InvalidClassScopeException` on stderr, **exit 1, no catch** (the app returned by `NestFactory.create` is a proxy that runs its methods in an exceptions zone; `nest-factory.js` `ExceptionsZone.run`). |
| P7 | 06-circular, 06b, 06c | **Class-typed parameters in a cycle fail before Nest runs**: `ReferenceError: Cannot access 'Invoices' before initialization` at `__metadata("design:paramtypes", [Invoices])` (ES module emit, `target es2024`), in one file and across two. A cycle by **token** with interface-typed parameters reaches Nest: `A circular dependency has been detected inside "Orders". Please, make sure that each side of a bidirectional relationships are decorated with "forwardRef()". Note that circular relationships between custom providers (e.g., factor...` (message continues); `@Inject(forwardRef(() => Orders))` on both sides with **interface-typed parameters** boots and the two resolve each other (06c: `Invoices.total() via Orders: 30`). The ESM-safe fix needs an interface-typed (or token) parameter, not only `forwardRef`. |
| P8 | 07-lifecycle | After `create` nothing ran; **`init()` runs `onModuleInit` then `onApplicationBootstrap`** (`B` of the imported module first: `B, A, C`, each awaited: `B` slept 20 ms and finished first); `listen()` after `init()` ran no hook again; **`close()`: all `onModuleDestroy` (`A, C, B`), then all `beforeApplicationShutdown(undefined)`, then all `onApplicationShutdown(undefined)`**. Order **within** a phase is what the run shows, not a contract (recalled, verify at `/fundamentals/lifecycle-events`). |
| P8b | 07b-signal | `enableShutdownHooks(["SIGTERM"])` then `process.kill(process.pid, "SIGTERM")`: `onModuleDestroy`, `beforeApplicationShutdown(SIGTERM)`, `onApplicationShutdown(SIGTERM)`, then **the process ends from SIGTERM (shell exit 143)**: the source shows `process.kill(process.pid, signal)` after the hooks (`@nestjs/core/nest-application-context.js:257`), unless `useProcessExit` (a `ShutdownHooksOptions` field read in the typings, **not run**). |
| P8c | 07c-failing-init | `onModuleInit` that throws: `init()` **rejects with that error** and `Good.onModuleInit` had run; `close()` afterwards still runs `onModuleDestroy` of **both** providers (`Good`, `Bad`). |
| P9 | 08-testing | `Test.createTestingModule({ imports: [AppModule] }).overrideProvider(STORE).useValue(fake).compile()`: `get(OrdersService)` uses the fake and **the real factory never ran (0)**; `useClass` and `useFactory({ factory })` overrides work; no override: the real factory ran once; `providers: [...]` only works; `compile()` of a missing provider rejects (`... Symbol(STORE) at index [0] is available in the RootTestModule module.`); `createNestApplication({ logger: false })` + `init()` leaves `server.listening` **false**, then `server.listen(0)` and `fetch` answer 200; `useMocker((token) => ...)` supplies a missing dependency. |
| P10 | 09-adapter, 09b, 09c | `NestFactory.create(AppModule)` gives `getHttpAdapter().getType()` `express`, class `ExpressAdapter`; `getInstance()` is an **Express app** (a function with `use`); `getHttpServer()` is an `http.Server` **already after `create` (one `request` listener) and `server.listening` false after `init()`**; `GET /nope` is Nest's JSON 404 `{"message":"Cannot GET /nope","error":"Not Found","statusCode":404}`; **`x-powered-by` is on and `etag` weak, `query parser` simple** (the Express 5 defaults); the server's timeouts are Node's defaults (60000, 300000, 5000) and **assignable after create** (`headersTimeout = 12345`); `app.close()` after the server closed itself raises nothing (express-adapter `close()` resolves the callback). Hosting two ways: Nest's server, or `http.createServer({ keepAliveTimeout }, app.getHttpAdapter().getInstance())` (then `app.getHttpServer()` is **not** our server). Express resolved from the adapter and from the app: **5.3.0**; adapter dependencies `cors, express, multer, path-to-regexp, tslib`. A default boot prints five `[Nest] ... LOG` lines (`Starting Nest application...`, `InstanceLoader`, `RoutesResolver`, `RouterExplorer Mapped {/hello, GET} route`, `Nest application successfully started`). |
| P11 | 10-cli-scaffold | `npx @nestjs/cli@12.1.0 new demo-app --package-manager npm --skip-git --skip-install --strict` creates **18 files**: `.gitattributes`, `.oxlintrc.json`, `.prettierrc`, **`AGENTS.md`, `CLAUDE.md`**, `README.md`, `nest-cli.json`, `package.json`, `tsconfig.json`, `tsconfig.build.json`, `vitest.config.ts`, `vitest.config.e2e.ts`, `src/{app.controller,app.controller.spec,app.module,app.service,main}.ts`, `test/app.e2e-spec.ts`. `package.json` is **`"type": "module"`**, imports use `.js` extensions, `target ES2023`, `module nodenext`, `experimentalDecorators` and `emitDecoratorMetadata` true, `rootDir "."`, `types ["vitest/globals", "node"]`, scripts `nest build`, `nest start`, `node dist/main`, tests **Vitest**, lint **oxlint**; the controller uses a **parameter property** (`private readonly appService`). **`app.module.ts` and `main.ts` wire `@nestjs/observe` 0.3.0 (`createObserveModule`, `instrument:`), with a comment that points to a hosted service and a key pair in `.env`**: the course does not install it (D92). Dependencies `@types/node ^24`, `typescript ^6.0.2`. |
| P12 | 12-lab-prototype | A **throwaway `api-nest/` in a copy of acme-orders** (`lab-prototype/`): `tsc -p api-nest` (typecheck) **exits 0**; the emit config of the Part plan (`rootDir ..`, `rewriteRelativeImportExtensions`, `allowImportingTsExtensions: false`) **exits 2 with 22 lines of TS2877** (`This import uses a '.mts' extension ... will not be rewritten during emit because it is not a relative path`) in 9 files: the **`#lib/*.mts` package imports** of `src/` and `server/` that end up in the program; it still emits; **`--noCheck` exits 0** and emits `api-nest/dist/{api-express,api-nest,server,src}` (the output nests under `dist/api-nest/` because `rootDir` is `..`); `node --test "api-nest/dist/api-nest/**/*.test.mjs"` ran **2 of 2** (an overridden async store provider never touches disk and the module's `onModuleDestroy` closes it; a missing provider fails at `compile()`); `--enable-source-maps` turns `dist/.../boom.mjs:2` into `bin/boom.mts:2:9`; Nest hosted by `startApp` through the 5.1.12 seam answers `/health` 200, **`/livez` 200 and `/readyz` 200 (`withProbes` works in front of Nest's server)**, the `HEADERS_TIMEOUT_MS`, `REQUEST_TIMEOUT_MS`, `KEEP_ALIVE_TIMEOUT_MS` land on the server by assignment (`12345 23456 3456`); `startApp`'s shutdown **does not call `app.close()`** (hooks did not run) and **an `extraSteps` step that calls `app.close()` runs `onModuleDestroy`, `beforeApplicationShutdown`, `onApplicationShutdown`** without error after the server was closed. `.gitignore` already covers `acme-orders/api-nest/dist/` (`git check-ignore`: rule `dist/`). |
| P13 | 11-mutation-tooling | `module.stripTypeScriptTypes` **accepts a decorated file** and reports `ERR_INVALID_TYPESCRIPT_SYNTAX` for a real syntax error; `ts.transpileModule` with the decorator flags reports `TS1109`. **`examples/5.2/mutate.mjs`'s "noparse" check therefore works on Nest files unchanged**; a mutant that only breaks the build is caught by the build step (D91). |
| P14 | baseline (re-run today) | `cd acme-orders && npm test` 669 tests, 669 pass (22.6 s); `npm run typecheck` exit 0; `node --test server/test/` 287 pass. |

Facts from shipped sources that no probe ran (the writer runs them or labels them): the
`@nestjs/common` typing names `InjectionToken`, `OptionalFactoryDependency`,
`ModuleMetadata`, `FactoryProvider`, `ExistingProvider`, `DynamicModule` (read when a
section names them); `overrideModule`, `overrideGuard`, `overridePipe`, `overrideFilter`
(typings of `testing-module.builder.d.ts`: named, not run); `ShutdownHooksOptions.useProcessExit`
(P8b); `ContextIdFactory.getByRequest`, `ContextIdStrategy` (named, 5.6 owns them).

### Plan facts that the probes contradict or extend (the Part plan or a closed section said otherwise)

1. **Node's error for a decorator** is `SyntaxError: Invalid or unexpected token`, not
   `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX` (that code is for a parameter property): P1b.
2. **The Part plan's build** (`tsc -p tsconfig.build.json && node --test
   "api-nest/dist/**/*.test.mjs"`) **exits 2** with the `rootDir: ..` layout (TS2877), and the
   output is `api-nest/dist/api-nest/...`: the build step needs `--noCheck`, the test glob
   needs the nested path, and **no `.gitignore` change is needed**: P12, D85.
3. **TS1272** is not what the reader meets; **TS1484** is (P2b). A class imported with
   `import type` gives the metadata `Function`, not `Object`.
4. **TS 6.0.3 requires an explicit `rootDir`** when it emits (TS5011): P1.
5. **`tsx` does run the file** with decorator flags (the 1.12.4 sentence) but type-based
   injection yields `undefined` and a 500; without flags it fails at the first
   `@Get()`: P1c.
6. **A class-typed circular dependency is a `ReferenceError` (temporal dead zone) before
   Nest's own detection**; the Nest message only appears with token or interface-typed
   parameters: P7.
7. **`abortOnError` defaults to handling errors inside Nest** (logged, exit 1) for
   `NestFactory.create` and for `app.get()`: every example and test passes `abortOnError:
   false`: P2, P6b.
8. **`reflect-metadata` need not be imported by the program** (Nest does): P1d.
9. **The scaffold is ESM with `.js` import specifiers, Vitest, oxlint, parameter properties
   and `@nestjs/observe`**; none matches the course's `api-nest` style: P11.
10. **`StoreModule` cannot both open the store (Part plan Lab A) and be hosted by `startApp`,
    which already opened one**: Lab B gives it an owning and a borrowing form (D89).

## Sections (16)

Sixteen files, the anatomy of 5.1 and 5.2 (one why, **nine** core, two labs, clinic,
exercises, one questions file, one answers file): `5.3.01` to `5.3.16`, written to
`book/05-express-nestjs/`. The Part plan counted ten core sections and 17 files; the tenth
cluster ("project layout and the CLI") is carried by 5.3.4 (D83).

| # | Section | File | Anatomy item | Words | Ceiling |
| --- | --- | --- | --- | --- | --- |
| 1 | Why this matters, objectives, prerequisites | 5.3.01-why-this-matters.md | 1, 2 | 200 | 216 |
| 2 | Dependency injection and the container, by hand | 5.3.02-di-container.md | 3 | 360 | 389 |
| 3 | Decorators, metadata and the build | 5.3.03-decorators-metadata-build.md | 3 | 440 | 475 |
| 4 | The Nest application: providers, `@Injectable()` and `NestFactory` | 5.3.04-nest-application.md | 3 | 450 | 486 |
| 5 | Custom providers and tokens | 5.3.05-custom-providers.md | 3 | 390 | 421 |
| 6 | Modules and encapsulation | 5.3.06-modules-encapsulation.md | 3 | 400 | 432 |
| 7 | Dynamic modules | 5.3.07-dynamic-modules.md | 3 | 360 | 389 |
| 8 | Scopes and circular dependencies | 5.3.08-scopes-cycles.md | 3 | 400 | 432 |
| 9 | Lifecycle hooks | 5.3.09-lifecycle-hooks.md | 3 | 330 | 356 |
| 10 | The testing module | 5.3.10-testing-module.md | 3 | 340 | 367 |
| 11 | Guided lab A: the first modules and providers | 5.3.11-lab-first-module.md | 4 | 440 | 475 |
| 12 | Guided lab B: a dynamic module, hooks, scopes and Nest under `startApp` | 5.3.12-lab-modules-host.md | 4 | 430 | 464 |
| 13 | Common mistakes and debugging clinic | 5.3.13-common-mistakes.md | 5 | 250 | 270 |
| 14 | Exercises (6) | 5.3.14-exercises.md | 6 | 140 | 151 |
| 15 | Interview (10) and quiz (9) | 5.3.15-interview-quiz.md | 7, 8 | 270 | 292 |
| 16 | Summary, cheat sheet, further reading, answer key | 5.3.16-summary-answer-key.md | 9, 10 | 1,400 | 1,450 (hard stop) |

Total **6,600** prose words (headings count), **equal to the Part plan's 5.3 budget** (D83).
Lessons from 5.1 and 5.2 applied: sections land at **90 to 95% of target** (5.2: 5.2.8 300 of
260 was the exception, the rest 88 to 103%), the key needs **about 1,400** (ten interview
notes of 100 or more words by the D44 count are about 1,014 words and the rest of the key
about 390), and the fix pass added **400 to 1,100** words (5.1 about 900, 5.2 about 385).
So: the **non-key sections total 5,200** and are expected to land at about 4,700 to 4,950; the
key at 1,400 to 1,450; **expected draft 6,100 to 6,400, the chapter must land at or below
6,300 before review and at or below 6,950 after it**, leaving about **650 words for the fix
pass under the 7,000 cap** (less headroom than 5.2's 1,050 because the Part plan fixed the
target at 6,600; see Risks). **The key's hard stop is 1,450 words of prose: if its prose
would pass 1,450, its writer reports before writing more.** Ceilings are +8% of the target
(sum 7,130 with the key's stop); writers land on target, not on ceiling.

**Trim order** if the chapter lands over 6,400 after the writers return (never merge a core
section away; each teaches one idea): (1) 5.3.4's CLI file list to a sentence (keep the
read of `app.module.ts` and `main.ts`); (2) 5.3.7's `ConfigurableModuleBuilder` `setExtras` run
to a sentence (keep the two registrations run); (3) 5.3.9's SIGTERM run to a sentence (keep
init and close order); (4) 5.3.10's `useMocker` run to a sentence (keep `overrideProvider`);
(5) 5.3.3's `.cts` CommonJS run to a sentence.

All sixteen files are **generated** from committed templates as 5.1 and 5.2 did (D18, D47,
D83): the writer of 5.3.01 copies `examples/5.2/build-section.mjs`, `build-key.mjs`,
`check-blocks.mjs` and `samples.mjs` into `examples/5.3/` (chapter number and names list
changed), puts templates in `examples/5.3/templates/`, and starts every generated file with
`[//]: # (Generated by build-section.mjs from templates/...; edit it.)`. CLAUDE.md and
course/style-guide.md already say "4.7-5.x"; **no edit to either for the builders**.

### Running the Nest examples (D86; written by the writer of 5.3.3, the first section that
runs Nest)

A Nest example is a `.mts` file with decorators: `node file.mts` cannot run it (P1b), so the
book runs it through one command, **`node scripts/run-nest-example.mjs examples/5.3/<file>.mts`**,
which compiles the examples with `tsc -p examples/tsconfig.nest.build.json` (extends
`../acme-orders/tsconfig.json`; `experimentalDecorators`, `emitDecoratorMetadata`,
`noEmit: false`, `allowImportingTsExtensions: false`, `rewriteRelativeImportExtensions: true`,
`rootDir: "."`, `outDir: "dist"` so the output is `examples/dist/5.3/<file>.mjs`; `dist/` is
already in `.gitignore`), deletes `examples/dist` first (stale output), and runs `node
--enable-source-maps examples/dist/5.3/<file>.mjs` with the caller's stdio and exit code.
`examples/tsconfig.nest.json` (the same options, `noEmit: true`, `include: ["5.3/**/*.mts"]`,
`exclude: ["*/broken/**"]`) is what `npm run typecheck:examples` checks:
`scripts/typecheck-examples.mjs` gains a third config entry and `examples/tsconfig.json`
gains `"5.3/**"` in `exclude` (a Nest file has no business in the plain config; chapters 5.4
to 5.10 append their folders). The Nest packages are added to the **root `package.json`
devDependencies** by this writer (`--save-exact`: the five runtime packages and
`@nestjs/testing` at the pins above; `npm install --dry-run` on `acme-orders` added 30 packages
and changed none, the root is expected alike: **the writer prints the real count**). The
printed command line is `$ node scripts/run-nest-example.mjs examples/5.3/<file>.mts` and the
title line `// file: examples/5.3/<file>.mts`. Examples that must fail show the real
`node`/`tsx` command on a file under `examples/5.3/broken/` (excluded). GUIDE.md gets a short
"Running the Nest examples" paragraph and CLAUDE.md's file map one line for the runner
(the author may veto: D86).

### Section detail

Each core section follows the nine teaching steps of course/style-guide.md section 2, with
the lessons of the 5.1 and 5.2 reviews: **step 1 states what breaks (a symptom the reader
would see)**, **step 7 is a real broken-code walkthrough with a saved run in every core
section**, **a `::: version` box in every core section** (the box lists the version-sensitive
fact, or says which versions the run used), every term defined or cross-referenced before use
(the "Terms" table fixes where), and **every API an example or an exercise uses is taught
earlier in this chapter or in a closed one** (the writer greps the book). Examples live in
`examples/5.3/` and print no port, pid, `Date`, absolute path, `+Nms` log suffix or stack frame;
each Nest example creates its app with `{ logger: false, abortOnError: false }` (P2, P6b),
closes it in `finally`, uses port 0 where it listens, and runs under `timeout`; each probe script
ends with `pgrep -f '^[^ ]*node .*examples/(5.3|dist/5.3)/'` printing nothing. Each example has
a saved `*-output.txt` (and `-output-run1.txt` where a number varies), a pasted block equal to
the saved file line for line (`check-blocks.mjs`), and one `probe-*.sh` per section that runs
its examples twice. Examples do not import `acme-orders`: a cut copy (`examples/5.3/
loader-cut.mts`: a `loadConfig`-like function over Zod) stands in where a section needs one.

1. **Why this matters, objectives, prerequisites** (200). Scenario with symptoms: the Express
   app of 5.2 is correct and its `createApp(deps)` lists five parts by hand, a route can omit
   `validate`, nothing says in which order resources open and close, and a test that swaps the
   store edits an import. Eight questions, each answered later: what a container does and
   costs (5.3.2); why `tsx` runs Nest and still breaks it (5.3.3); how Nest finds what a
   constructor needs (5.3.4); four ways to provide something and when each (5.3.5); why a
   provider can be invisible to its neighbour (5.3.6); how to configure a module (5.3.7); how
   many instances you get and what a cycle is (5.3.8); what runs when (5.3.9); how to replace one
   provider in a test (5.3.10). Four objectives (build a provider graph and explain how it is
   resolved; run a Nest app from `tsc` output and say why `tsx` is not enough; design modules,
   exports and a dynamic module; test a provider with an override and a hook). `::: version`
   box (Versions). Prerequisites as links.
2. **Dependency injection and the container, by hand** (360). Step 1: a service that imports a
   concrete store cannot be started twice (the 5.2.7 run, one line) and the by-hand root grows
   one line per part (**the 5.2.10 count is quoted, not re-run**: "wiring parts in dependency
   order, Section 5.2.7"). Intuition: a hotel that assembles your room from a form you fill in.
   Defines **dependency injection** (a part receives what it uses instead of making or
   importing it; the 1.2.5 idea, framework sense), **inversion of control** (the caller of your
   constructor is not you), **DI container** (a registry that builds objects and their
   dependencies from declarations), **provider** (a declaration: how to make one value),
   **injection token** (the key a provider is registered and asked for under), **constructor
   injection** (the dependencies are the constructor's parameters). Runs `toy-container.mts`
   (plain TypeScript, **runs under `node file.mts`**: a `Container` with `register(token,
   provider)` and `resolve(token)`, singletons cached, dependencies listed in a static
   `inject` array; five classes registered **in reverse order** resolve in the right order;
   constructor counts printed), `toy-swap.mts` (the same graph with `Clock` replaced by a fake
   under the same token: the **test seam**) and `toy-missing.mts` (the broken run:
   `resolve(Billing)` with no `Clock` registered fails at runtime with the toy's own message,
   **not at compile time**). Says: a container automates the by-hand root; it does not change
   the functional core and thin edge of 1.2.5; it moves a compile-time error to a run-time one
   (said, with the run); **the toy needs the parameter list from somewhere**, which is the
   question 5.3.3 answers. Step 7: `toy-missing.mts` and the fix (register it). Trade-off: a
   container against `createApp(deps)` (5.2.10: by hand is the better trade at 5.2's size; a
   container pays when parts, scopes, lifecycles and replacement multiply: **said, not
   measured**; 5.10 measures boot cost) and against a service locator (named, rejected: a
   global lookup hides dependencies). Step 9: a container makes a replacement by token a
   one-line test change (`toy-swap.mts`); its boot is reflection work (5.10 measures); a
   shared singleton is shared mutable state (named). `::: version`: the toy is erasable
   syntax and ran under Node 26.14.0 type stripping with no flags; Nest itself does not
   (Section 5.3.3). Not run: a real container, cycles (5.3.8). Glossary: the six terms above.
3. **Decorators, metadata and the build** (440). Step 1: `node src/app.mts` stops at
   `SyntaxError: Invalid or unexpected token`; `tsx` boots and answers 500; the injected
   service is `undefined` and the boot printed nothing (P1b, P1c). Intuition: a decorator is a
   hook the language calls when a class is *defined*; the metadata is a side table keyed by
   the class that a container reads later. Defines **decorator (TypeScript experimental
   sense)** (class, method, parameter and property forms; a plain function called with the
   target; **a factory such as `@Injectable()` returns that function**; custom factories are
   5.5; not the decorator pattern of `withEvents`, 4.6.12; the ECMAScript standard form is
   **named once with the run that Nest 12 does not accept it**: `tsc` without the flags,
   TS1241/TS1270, and `tsx` with no flags, `TypeError ... (reading 'value')`),
   **`reflect-metadata`** (a polyfill: `Reflect.defineMetadata`, `Reflect.getMetadata`; Nest
   imports it, probe 01e), **`design:paramtypes`** (the metadata key under which `tsc` stores a
   decorated class's constructor parameter types), **`experimentalDecorators` and
   `emitDecoratorMetadata`** (the two compiler options; the second needs the first: TS5052;
   TypeScript 6.0.3 prints no deprecation), **`tsc` emit** (`outDir`, `rootDir` explicit:
   TS5011, `rewriteRelativeImportExtensions`, `.mjs`). Runs `broken/decorated.mts` (`node` on
   a decorated file: the real error, and the parameter-property code beside it),
   `metadata.mts` (prints `design:paramtypes` of a class-typed, an interface-typed and an
   undecorated class: `["Clock"]`, `["Object"]`, `undefined`; **the interface has no runtime
   value, so it becomes `Object`**), the `tsc` build and run of `p01-app` as `build-run.sh`
   (exit codes, the emitted `__metadata("design:paramtypes", [...])` line printed by `grep`),
   and `tsx-silent.sh` (`npx tsx` with the decorator flags: the 500 and the `undefined`; then
   with `@Inject(GreetingService)`: 200). Says: **one sentence corrects 1.12.4** ("use tsx or a
   bundler" holds for code that names every token with `@Inject`, not for type-based
   injection: the run); the course builds with `tsc` and runs `.mjs` (Part plan section 5;
   D85); `erasableSyntaxOnly` stays on (parameter properties are the scaffold's style, not
   ours: P11); the `.cts` run shows ESM-only is not a wall on Node 26 and **is not the
   course's setup** (TS1286 under `verbatimModuleSyntax`). Step 7: the `tsx` run: 500, `Cannot
   read properties of undefined (reading 'greet')`, diagnosis: print `design:paramtypes`
   (`undefined` under tsx), fix: build with `tsc` or add `@Inject`. Trade-off: `tsc` emit
   (correct metadata, a build step before every run) against `tsx` plus `@Inject` on every
   parameter (no build, noisier, easy to forget one: **the failure is silent**) against SWC
   and the Nest CLI's build (named; 5.10 names SWC). Step 9: metadata is emitted for every
   decorated class (code size, startup reflection: 5.10 measures); a type-checked build in CI is
   the gate that catches a wrong import (`typecheck` stays, D85); testing: a test that
   asserts `design:paramtypes` is non-empty catches a build that lost it (Lab A has one).
   `::: version`: TypeScript 6.0.3 accepts both options with no deprecation note and
   requires `rootDir` on emit (TS5011); tsx 4.23.15; Node 26.14.0's two error codes;
   `reflect-metadata` 0.2.2 (**`::: version` boxes carry the numbers from the runs**). Not run:
   `emitDecoratorMetadata` with `type` imports in other shapes, SWC, `ts-node`.
4. **The Nest application: providers, `@Injectable()` and `NestFactory`** (450). Step 1: you
   have providers and a container idea; what is the smallest program that builds them, serves
   HTTP and stops? Intuition: `NestFactory.create` is `main` that someone else wrote: you hand
   it the root declaration and it hands back the running parts. Defines **NestJS** (a
   framework of modules, providers and decorators over an HTTP adapter), **Nest application**
   (the object `NestFactory.create` returns: container plus HTTP server plus lifecycle),
   **platform adapter** (Express here; Fastify is Chapter 5.10), **`NestFactory.create`**,
   **`app.init()` versus `app.listen()`** (`init()` resolves providers, registers routes and
   runs the start hooks and does **not** open the port, `server.listening` false: P10;
   `listen()` calls `init()` first, as the run of 5.3.9 shows), **`@Injectable()`** (marks a
   class so `tsc` emits its `design:paramtypes`), **`@Inject(token)`** (names the token for a
   parameter), **`@Module()` with a `providers` list** (the full module story is 5.3.6),
   **Nest CLI** (`@nestjs/cli`; run once in a temporary folder; **not a dependency**), and
   `app.get(token)` (a lookup by token, used by tests and examples). Runs `first-app.mts`
   (`Clock`, `Billing` by class type, `NestFactory.create(AppModule)`, `init()`, `get`,
   `close()`), `hello-http.mts` (one `@Controller("hello")` and `@Get()` as a harness,
   "controllers: Section 5.4"; `listen(0, "127.0.0.1")`, `fetch`), `adapter.mts` (P10: the
   adapter type, `getInstance()` is the Express app of 5.1, `getHttpServer()` an `http.Server`,
   `init()` versus `listen()`, the two hosting ways, the Node default timeouts assignable;
   **the default boot log printed once** and `logger: false` explained: `Logger` is Chapter
   5.10) and `cli-scaffold.sh` (probe 10: the 18 files, `app.module.ts`, `main.ts` and the
   `tsconfig.json` keys printed, then the folder removed; **the scaffold's `@nestjs/observe`
   lines are read, not installed** (D92), and its ESM, Vitest and parameter-property choices are
   compared with the course's (`tsc`, `node:test`, explicit fields)). Says: Nest 12's packages are
   ESM-only (`"type": "module"`, `engines.node >= 20`); the Express under the adapter is 5.3.0,
   so everything of 5.1 and 5.2 about `req`, `res` and the server holds (**one sentence**: Nest's
   default middleware is Express's, 5.5); **`x-powered-by` is on by default** (P10; Chapter 8.4
   names `helmet`); `abortOnError: false` in examples (the clinic runs why). Step 7: an
   **interface-typed parameter**: `Nest can't resolve dependencies of the Notifier (?)` with the
   bullet list that wrongly suggests `import type` (run, P2), diagnosis (`design:paramtypes` is
   `["Object"]`, 5.3.3), fix (`@Inject(MAILER)`, previewing 5.3.5); and a class with no
   `@Injectable()`: boots, parameter `undefined` (02f). Trade-off: Nest against Express (5.2.10:
   structure enforced against freedom; 5.10 owns the choice with measurements). Step 9: boot
   builds the whole graph (cost named; 5.10); the adapter keeps Express's attack surface
   (named); `init()` without `listen()` is what a test uses (5.3.10). `::: version`: Nest
   12.8.0 packages, ESM-only, Express 5.3.0, CLI 12.1.0 scaffold content as probed on
   2026-12-30. Not run: Fastify, `createApplicationContext` (**one named sentence**), `nest start`,
   `nest build`.
5. **Custom providers and tokens** (390). Step 1: the class-typed provider of 5.3.4 cannot
   inject a configuration object, an interface, a value that needs `await`, or a second name
   for the same instance. Intuition: a provider is a recipe card; the shorthand `Billing` is
   the recipe "make a `Billing`", and the four custom forms are the other recipes. Defines
   **custom provider** (`{ provide, use... }`), **`useValue`**, **`useClass`**, **`useFactory`**
   (with `inject`), **`useExisting`** (an alias: the same instance), **async provider** (a
   factory that returns a promise is awaited before the app is ready), **optional provider**
   (`@Optional()`), and the **token kinds** (a class, a string, a `Symbol`; **a symbol has no
   collisions and no typo**: said). Runs `custom-providers.mts` (P3: the six lines and the
   `COPY` against `ALIAS` contrast), `async-provider.mts` (an `async` factory that waits 5 ms
   and `NestFactory.create` resolving only after it; the order of two log lines) and
   `loader-provider.mts` (a `CONFIG` provider over the **cut** `loader-cut.mts`: the lab's
   shape, `inject` on a `useFactory`; Lab A uses the real `loadConfig`). Says: the lab's
   `CONFIG`, `LOGGER` and `ORDER_STORE` are factory providers under symbols; a `useValue` object
   is **one shared instance** (named: shared mutable state); a provider that throws aborts the
   boot with its own message (P3). Step 7: a required string token that nobody provides:
   `... the argument "AUDIT" at index [0] ...` (run), then `@Optional()` and the check in the
   constructor; a factory that throws and the message. Trade-off: `useFactory` (the
   dependency needs setup or I/O, runs once) against `useClass` (a replaceable implementation);
   symbol against string tokens (typos, collisions); optional dependency against a required
   one with a default (**an optional dependency hides a missing import**: said). Step 9:
   factories run at boot, so a slow one slows start (the `async` run); secrets belong in
   factories that read configuration, never in `useValue` literals in source (named; Part 08);
   the same tokens are what `overrideProvider` replaces (5.3.10). `::: version`: the error
   wording is 12.8.0's; `InjectionToken` (typings) names the three token kinds. Not run:
   `inject` with `{ token, optional: true }` (the typings' `OptionalFactoryDependency`: named),
   `scope` on a custom provider (5.3.8 uses it on `@Injectable`).
6. **Modules and encapsulation** (400). Step 1: a provider that works in its own module cannot
   be injected next door: `... the argument Prices at index [0] is available in the HiddenApp
   module.` Intuition: each module is a house with a door list: what is not on `exports` stays
   inside. Defines **module (Nest sense)** (a class with `@Module({ imports, providers,
   controllers, exports })`; the general idea of a module is 1.8.2), **`imports`**, **`exports`**,
   **`providers`**, **`controllers`** (listed; written in 5.4), **module encapsulation** (a
   provider is visible to its module only, plus what imported modules export), **feature
   module** (one module per feature, imported by the root), **global module** (`@Global()`: its
   exports are visible everywhere without an import), **re-export** (exporting an imported
   module), **module reference** (`ModuleRef`: look a provider up by token at run time).
   Runs `encapsulation.mts` (P4: not exported, exported, re-export, global, no global; the five
   outcomes as one table printed by the program), `module-ref.mts` (P4: `app.get` and
   `ModuleRef.get` **ignore encapsulation by default** (`strict: false`), `{ strict: true }` from
   the root fails with `Nest could not find Prices element ...`, `app.select(Module).get(...)`
   works) and `feature-layout.sh` (a `find` of the Lab A folders: `orders/`, `store/`,
   `core/`). Says: `exports` is a **contract** (5.2.6's "dependencies point inward", enforced at
   boot); a global module is a hidden dependency (use for configuration and the logger only: the
   lab's `CoreModule`, Lab B); `ModuleRef.get` is an escape hatch that bypasses the contract
   (named: do not use it to avoid an `exports` line). Step 7: the not-exported run and the fix
   (add to `exports`), then the same fix as a re-export. Trade-off: many small modules (a
   contract per feature, more files) against one `AppModule` (nothing to export, nothing
   enforced); global against imported (convenience against hidden coupling). Step 9: encapsulation
   is checked at boot, so a wrong `exports` fails at start, never in production traffic;
   testing a module in isolation means importing it alone (5.3.10); no performance claim
   beyond "boot walks the module graph". `::: version`: the `ModuleRef.get` default and the two
   error messages are 12.8.0's (P4). Not run: `forwardRef` between modules (5.3.8 runs the
   provider case, **said**), `@Module` `exports` of a provider token object (typings: named).
7. **Dynamic modules** (360). Step 1: a `StoreModule` with a fixed folder cannot serve two
   features with two folders and cannot read the environment a test passes in. Intuition: a
   module is a template; a dynamic module is the template with the blanks filled in by a
   function call. Defines **dynamic module** (a module whose declaration is the return value of
   a function: `{ module, providers, exports, global? }`), **`forRoot`** (configure once,
   app-wide), **`register`** (configure per import), **`forRootAsync`** (options from a
   factory that may inject and await), the naming convention (**recalled, verify at
   `/fundamentals/dynamic-modules`**; the runs show the shape, not the convention),
   **`ConfigurableModuleBuilder`** (generates `ConfigurableModuleClass` with `forRoot` and
   `forRootAsync` and the options token). Runs `dynamic-register.mts` (P5: `register({dir:"a"})`
   and `register({dir:"b"})` in two features: two instances with their own options;
   **equal options twice: two instances; one object imported twice: one**),
   `configurable-module.mts` (P5: the builder with `setClassMethodName("forRoot")`; `forRoot` and
   `forRootAsync` with an `async` factory) and `core-module-preview.mts` (the Lab B `CoreModule.
   forRoot({ env, logger })` as a cut: global, options through a token). Says: a dynamic
   module's providers are scoped to that registration, which is why two `register` calls do not
   share a store (and why equal options are not "the same registration": **the run**);
   a global dynamic module (`global: true`) is how configuration reaches every feature; the
   builder removes boilerplate and adds a generated API (the cost: it is a convention you
   learn). Step 7: two features that each call `register` with the same folder and are surprised
   to get two stores (run), fix: hold one `DynamicModule` object and import it twice, or make
   the module global. Trade-off: hand-written statics (explicit, a page of code) against the
   builder (short, generated names); `forRoot` against `register` (one configuration against
   many). Step 9: options are validated in the provider, at boot (fail fast, 3.11.4: Lab B's
   `loadConfig` throws `ConfigError` at `compile()`); a test builds the module with its own
   options (5.3.10). `::: version`: `ConfigurableModuleBuilder`'s method names are 12.8.0's
   (the run printed `forRoot,forRootAsync`). Not run: `setFactoryMethodName`, `setExtras`
   beyond one use, `forFeature` (named, recalled).
8. **Scopes and circular dependencies** (400). Step 1: a counter that increments per request
   increments once; a service that needs a controller and a controller that needs it stops the
   process with a `ReferenceError` before Nest says anything. Intuition: a scope is how long an
   instance lives (the whole app, one request, one consumer); a cycle is two people each
   waiting for the other to speak first. Defines **injection scope** (`Scope.DEFAULT`: one
   instance for the app; `Scope.REQUEST`: one per incoming request; `Scope.TRANSIENT`: one per
   consumer), **scope bubbling** (a provider that depends on a request-scoped one becomes
   request-scoped, and so does its consumer: **3 of each after 3 requests**, P6),
   **`ContextIdFactory`** (makes the context id under which `ModuleRef.resolve` builds
   request-scoped instances outside an HTTP request; `get()` refuses scoped providers),
   **circular dependency (Nest sense)** (two providers that need each other; the module-cycle
   sense of 1.8.3 is the JavaScript one), **`forwardRef`**. Runs `scopes.mts` (P6: the counts
   at boot and after three requests for DEFAULT, REQUEST with bubbling, TRANSIENT with two
   consumers; the `get()` error and `resolve()`), `context-id.mts` (P6: same id, same
   instance; another id, another), `cycle-class.mts` in `broken/` (P7: the `ReferenceError`,
   `node` on the compiled file) and `cycle-token.mts` (P7: Nest's own message, then
   `forwardRef` on both sides with interface-typed parameters; boots). Says: **definitions and
   counts only: choosing a scope, request context and the cost of `Scope.REQUEST` are Chapter
   5.6**; REQUEST scope is contagious (said with the counts); **the best fix for a cycle is to
   remove it** (extract the shared part into a third provider; the exercise runs both) and
   `forwardRef` is the fallback; with `tsc` ES-module emit a class-typed cycle fails at
   decoration time, so `forwardRef` also needs an interface or a token on the parameter
   (P7: **the run is the claim**; recalled docs show `forwardRef` on class-typed parameters, verify
   at `/fundamentals/circular-dependency`). Step 7: `cycle-class.mts` and the fix. Trade-off:
   DEFAULT (cheapest, shared state must be safe) against REQUEST (isolation, a new graph per
   request: **measured in 5.6**) against TRANSIENT (private helper per consumer); `forwardRef`
   against redesign. Step 9: a request-scoped controller is rebuilt per request (named, not
   measured); shared DEFAULT instances must not hold request data (a cross-request leak:
   named, Chapter 5.6 runs it); counts are testable (Lab B's `scopes.test.mts`). `::: version`:
   the counts and both messages are 12.8.0's; `get()` refusing scoped providers is the run.
   Not run: `durable`, `ContextIdStrategy`, `registerRequestByContextId`, `@Inject(REQUEST)`
   (5.6).
9. **Lifecycle hooks** (330). Step 1: a resource opened in a constructor cannot be awaited, and
   one never closed keeps a process alive after the server stopped. Intuition: five bells that
   ring in a fixed sequence on the way up and on the way down. Defines **lifecycle hooks**
   (`OnModuleInit`, `OnApplicationBootstrap`, `OnModuleDestroy`, `BeforeApplicationShutdown`,
   `OnApplicationShutdown`: methods Nest calls on a provider or module class that has them;
   async hooks are awaited). Runs `lifecycle.mts` (P8: the trail after `create`, `init`,
   `listen`, `close`; two modules, a slow hook), `shutdown-signal.sh` (P8b: `enableShutdownHooks`
   and a real SIGTERM: the signal reaches the hooks and the process ends **143** because Nest
   re-raises the signal; **5.10 compares this with the 4.11 coordinator**) and `failing-init.mts`
   (P8c: `init()` rejects; `close()` still runs the destroy hooks) and `constructor-vs-hook.mts`
   (**not yet probed**: the writer probes it first: a provider that `await`s in
   `onModuleInit` against one whose constructor starts a promise nobody awaits: the order of
   "ready" and "resource open"). Says: the hooks are lifecycle **names**; the first hook on the way
   up runs at `init()`, not at `create` (P8); the lab's `StoreModule` closes its store in
   `onModuleDestroy` (Lab A) and `startApp`'s coordinator closes its own (**Nest does not call
   `app.close()` for you under `startApp`**: P12, the lab adds an `extraSteps` entry); order
   within a phase is observed, not promised (**recalled, verify at
   `/fundamentals/lifecycle-events`**), so tests assert phases only. Step 7: the failing hook run
   and the constructor run. Trade-off: hooks (framework-ordered, awaited) against constructors
   (always synchronous) against the 4.11 coordinator (the process's own order). Step 9: a hook
   that never resolves hangs boot (named; bounded by the 4.11 shutdown timeout on the way
   down); a destroy hook that throws is the shutdown's problem (5.10); hooks are the right place
   to close, and `overrideProvider` runs no real hook (5.3.10). `::: version`: hook order, the
   signal re-raise (`nest-application-context.js` line cited with the version) and the
   `useProcessExit` option are 12.8.0's. Not run: `useProcessExit`, `onModuleInit` on a
   REQUEST-scoped provider (named: Nest does not call hooks there: **recalled, verify**).
10. **The testing module** (340). Step 1: a test of the orders service that boots the real
    store writes a folder on disk and takes the whole graph with it. Intuition: build the same
    graph on a bench and swap one part for a stand-in. Defines **testing module**
    (`Test.createTestingModule(metadata)` from `@nestjs/testing`: a module you assemble for a
    test), **`overrideProvider(token)`** with `useValue`, `useClass`, `useFactory` (the real
    factory never runs: P9), **`compile()`** (builds the graph, **throws on a missing
    provider**), **`get()`** (a lookup), **`createNestApplication()`** (an application over
    the testing module; `init()` without `listen()`, then `listen(0)` as `startApp` does),
    **`useMocker`** (a fallback for missing dependencies; one run). Runs `testing-override.mts`
    (P9: the three overrides, no override, `providers` only), `testing-app.mts` (P9: init
    without listen, `server.listening` false, `listen(0)`, one `fetch`), `testing-missing.mts`
    (P9: `compile()` rejects with the `RootTestModule` message) and `real-store-leak.mts` (the
    broken run: the test forgets `overrideProvider` and the **temp folder appears**; with the
    override it does not). Says: it is the **same fake** as 5.2.9's (`fake`, `stub`:
    cross-referenced), now swapped by token; a testing module runs real hooks (`close()` runs
    destroy hooks: the Lab A assertion); a unit test of a provider can avoid Nest altogether
    (`new OrdersService(fakeStore, logger)`: constructor injection means the class works without
    the container, 5.3.2's point); **Part 10 owns strategy and doubles**. Step 7: the real-store
    leak. Trade-off: testing module (graph, wiring and overrides tested; slower: ~tens of
    milliseconds per compile in the prototype, **not measured here**) against `new` with a fake
    (fastest, tests no wiring) against a server (5.2.9's third level). Step 9: tests assert on a
    folder that must not exist (side-effect check); no secret in test config; compile is a test
    of the graph, so one test per module catches a missing `exports` before production.
    `::: version`: `@nestjs/testing` 12.8.0; the `OverrideBy` shape (`useValue`, `useFactory`,
    `useClass`) read from the typings. Not run: `overrideModule`, `overrideGuard`,
    `overridePipe`, `overrideFilter` (named; 5.5 uses the guard one), `supertest` (Chapter
    10.4).
11. **Guided lab A: the first modules and providers** (440). See "Lab A" below. Steps (each with
    its saved run): 1. `npm install --save-exact` (the dry-run line), `package.json` scripts;
    2. `api-nest/tsconfig.json` and `tsconfig.build.json`, **the TS2877 run and why `--noCheck`
    on the emit step only** (typecheck is its own script); 3. tokens, `CONFIG` and `LOGGER`
    providers, the static `CoreModule`; 4. `StoreModule` (async provider, `OnModuleDestroy` on
    the module class); 5. `OrderParser` (class-typed), `OrdersService` (tokens for the store and
    the logger), `OrdersModule`, `AppModule`; 6. the tests, both runner summaries (`npm test`
    669 plus `test:nest` 14: **two summaries, one sum, 683**), `npm run typecheck`, `git diff
    --stat`. Says: **the weakness Lab B removes**: `CoreModule` reads the environment it is
    given by a provider that reads `process.env`; tests override `CONFIG`. Limits: no
    controller, no HTTP (Lab B and 5.4).
12. **Guided lab B: a dynamic module, hooks, scopes and Nest under `startApp`** (430). See "Lab
    B". Steps: 1. `CoreModule.forRoot({ env, logger? })` global (the weakness fixed), 2.
    `StoreModule.forRoot({ store? })`: owner (opens, closes) and borrower (does not close);
    3. `HealthModule` and `HealthController`, `StartupLog` (hooks); 4. `nest-host.mts` and
    `bin/serve-nest.mts`; 5. tests (16) incl. the scope counts and the phase order; 6. run
    output: both runner summaries (**683 to 699**), the `serve-nest` start and a `SIGTERM` stop
    with the log lines, `curl -i` against `/health`, `/livez`, `/readyz` and a Nest 404, a
    **differences table**: what Nest's default answers (404 shape, `x-powered-by`) against the
    contract (the shared suite is not run against Nest until 5.4). Limits: one route; the 404
    shape closes in 5.5 (filter); `x-powered-by`; the coordinator closes the Nest app **after**
    the store step (5.10 owns the order).
13. **Common mistakes and debugging clinic** (250). Symptom table with five runs: (a) `Nest
    can't resolve dependencies of X (?)` (the three causes in one table: interface parameter,
    class not exported by its module, `import type` giving `Function`; P2, P2b, P4); (b) a 500
    with `Cannot read properties of undefined` and no boot error (`tsx`, or a class with no
    `@Injectable()`: P1c, P2c); (c) a `ReferenceError ... before initialization` before Nest
    (P7); (d) the error that **exits the process instead of throwing** (default `abortOnError`:
    P2, P6b: the `try/catch` that never runs); (e) `get()` of a REQUEST or TRANSIENT provider
    (P6). One-line warnings without runs: a stale `dist/` runs a deleted test (the lab's
    clean step), `register` twice is two instances (5.3.7). Debugging: print `design:paramtypes`
    of the class, read the module name in the message (it names where the provider is
    **missing**), `app.get(Token, { strict: false })` to see whether it exists at all, and
    `NODE_OPTIONS=--enable-source-maps`. `::: version`: message wordings are 12.8.0's.
14. **Exercises (6)** (140). Tier 1 guided: (1) predict then run `design:paramtypes` for three
    classes (class-typed, interface-typed, undecorated) and which boot fails, then fix the
    failing one with a token; (2) a `NotificationModule` that provides a service and does not
    export it: reproduce the error, fix it, and add a testing-module test with
    `overrideProvider`. Tier 2 independent: (3) a `ClockModule` with `ConfigurableModuleBuilder`
    (`forRoot` and `forRootAsync`, an options token, `{ fixed?: string }`) and two registrations
    in two features; (4) count constructions of a REQUEST-scoped provider across five requests
    and show bubbling to a controller, then make it TRANSIENT and say what changes (counts
    only). Tier 3 challenge: (5) write a provider whose `onModuleInit` fails and assert, with the
    testing module, which hooks run on `close()` (the P8c run is the oracle); (6) break the same
    two-service cycle twice, with `forwardRef` and by extracting a third provider, and assert both
    boot with the same behaviour. Every solution is full in the key and run; every API a solution
    uses is taught (checked by grep); exercise mutants below.
15. **Interview (10) and quiz (9)** (270). Interview: what dependency injection is and what a
    container adds over passing parameters (5.3.2); how Nest knows what to inject and why an
    interface needs a token (5.3.3, 5.3.4); why `tsx` and Node's type stripping do not run Nest
    and what you do (5.3.3); the four custom provider forms and when to use a factory (5.3.5);
    what module encapsulation is and what `@Global()` costs (5.3.6); `forRoot` against `register`
    and why equal options give two instances (5.3.7); the three scopes and what bubbling is
    (5.3.8); what a circular dependency is in ESM and how to fix it (5.3.8); what runs on startup
    and on shutdown and what happens on SIGTERM (5.3.9); how you test a provider with a fake and
    what `compile()` checks (5.3.10), follow-up `init()` against `listen()`. Model answers and
    follow-ups in the key. Quiz: nine snippets run as one program `examples/5.3/quiz/quiz.mts`
    (through `run-nest-example.mjs`; one-line outputs, as D42): the `design:paramtypes` of an
    interface parameter; which custom form gives the same instance; whether a non-exported
    provider resolves; instances after two `register` calls with equal options; constructions after
    three requests for a bubbling REQUEST provider; instances of a TRANSIENT provider with two
    consumers; which error a class-typed cycle gives first; which hook runs first on `close()`;
    `server.listening` after `init()`. Answers only in the key.
16. **Summary, cheat sheet, further reading, answer key** (1,400), generated by `build-key.mjs`.
    Summary names the through-line (a container builds the graph from declarations; modules,
    scopes, hooks and overrides are how you write, bound, order and replace them). The cheat
    sheet is a code block (the container idea in four lines, the two compiler options and the
    build commands, the token and `@Inject` rule, the four custom forms, `exports` and
    `@Global`, `forRoot`/`register`, the three scopes, the five hooks, the testing-module
    recipe, the errors and their causes). Further reading: Node.js `typescript` docs (type
    stripping; fetched: nodejs.org reachable), the TypeScript handbook and tsconfig reference
    pages for `experimentalDecorators` and `emitDecoratorMetadata` (typescriptlang.org; **read in
    1.12; re-fetched only if a fact needs it**), the `reflect-metadata` README (shipped in the
    package), Nest's shipped READMEs and typings (named by package and version), and
    `https://docs.nestjs.com/` pages **named as not fetched** (the ten listed in Sources). Answer
    key: quiz answers with explanations, six full solutions (each run, saved), ten interview notes
    of 100 or more words each (D44 count). **Obligations paid** list. The key's prose is capped
    at **1,450 words (hard stop)**.

### Teaching-step coverage (steps 1 to 9 per core section)

Steps 1 (motivation with a symptom), 2 (intuition), 3 (definition and internals), 4 (smallest
then realistic example), 5 (walkthrough with the real output), 6 ("what if" variations with
their output) and 7 (debugging walkthrough) are in every core section as written above. The
two steps most often thin in 5.1 and 5.2 are fixed by section:

| Section | 8 Trade-offs (against what) | 9 Performance, security, testing |
| --- | --- | --- |
| 5.3.2 | container vs `createApp(deps)` vs service locator | testing: swap by token (`toy-swap`); boot cost named (5.10) |
| 5.3.3 | `tsc` emit vs `tsx` + `@Inject` vs SWC (named) | metadata size and reflection named; a type-checked build as gate; metadata test |
| 5.3.4 | Nest vs Express (5.2.10) | boot builds the graph; `x-powered-by` on; `init()` for tests |
| 5.3.5 | factory vs class; symbol vs string; optional vs default | factories at boot; secrets via configuration; same tokens for overrides |
| 5.3.6 | many modules vs one; global vs imported | encapsulation checked at boot; isolated module tests |
| 5.3.7 | statics vs builder; `forRoot` vs `register` | options validated at boot (3.11.4); per-test options |
| 5.3.8 | DEFAULT vs REQUEST vs TRANSIENT; `forwardRef` vs redesign | request data in a shared instance (named, 5.6); counts testable |
| 5.3.9 | hooks vs constructor vs 4.11 coordinator | a hanging hook; destroy errors (5.10); hooks and overrides |
| 5.3.10 | testing module vs `new` + fake vs server | side-effect assertion; one compile test per module |

## Terms

**Owned by this chapter** (Part plan section 3.1; each is added to course/glossary.md by the
section named, sorted; "(Nest sense)" where an earlier Part owns the general idea, as in
"module (Nest sense)", "circular dependency (Nest sense)", "decorator (TypeScript experimental
sense)"):

| Term | Section |
| --- | --- |
| dependency injection; inversion of control; DI container; provider; injection token; constructor injection | 5.3.2 |
| decorator (TypeScript experimental sense; the standard form named); `reflect-metadata`; `design:paramtypes`; `experimentalDecorators` and `emitDecoratorMetadata`; `tsc` emit (`rootDir`, `rewriteRelativeImportExtensions`, `--noCheck`) | 5.3.3 |
| NestJS; Nest application; platform adapter; `NestFactory.create`; `app.init()` versus `app.listen()`; `@Injectable()`; `@Inject()`; Nest CLI (`@nestjs/cli`) | 5.3.4 |
| custom provider; `useValue`; `useClass`; `useFactory`; `useExisting`; async provider; optional provider (`@Optional()`) | 5.3.5 |
| module (Nest sense); `imports`, `exports`, `providers`, `controllers`; module encapsulation; feature module; global module; module reference (`ModuleRef`) | 5.3.6 |
| dynamic module; `forRoot`, `register`, `forRootAsync`; `ConfigurableModuleBuilder` | 5.3.7 |
| injection scope (`DEFAULT`, `REQUEST`, `TRANSIENT`); scope bubbling; `ContextIdFactory`; circular dependency (Nest sense); `forwardRef` | 5.3.8 |
| lifecycle hooks (the five); `enableShutdownHooks` (named as the switch; 5.10 owns it) | 5.3.9 |
| testing module (`Test.createTestingModule`, `overrideProvider`, `compile`, `get`, `useMocker`) | 5.3.10 |
| provider ownership (owning and borrowed provider) | 5.3.12 |

Not owned, **named only** with the owner's section: controllers and routes (5.4), DTO, pipes,
`StandardSchemaValidationPipe` (5.4), guards, interceptors, filters, middleware, `Reflector`,
`createParamDecorator`, `applyDecorators`, custom decorator factories, Observable (5.5),
`ConfigService`, `Scope.REQUEST` cost, tenant context (5.6), repository port, adapters (5.7),
scheduling and queues (5.8), microservices (5.9), `Logger`, Terminus, Fastify, shutdown order
against the coordinator, SWC, upgrades (5.10), `helmet` (8.4), `supertest` (10.4),
OpenAPI (7.4), authentication (Part 08). **Terms avoided before their owner** (Part plan
section 4): no decorator before 5.3.3 explains it (**5.3.2 shows none**); no `@Body`, `@Query`,
pipe or DTO; no custom decorator factory; no `pipe`, operator or `Observable` (a handler returns
a plain value or a promise, one sentence); no `ConfigService` (`CONFIG` is a plain provider over
`loadConfig`); no `Scope.REQUEST` use beyond its definition and the counts; no repository
port; no `@Cron`, queue or `@OnEvent`; no `ClientProxy`; no `Logger` use beyond the default boot
lines shown once; no Fastify run; no JWT, CORS or `helmet` code.

**Used from earlier sections (cross-referenced, not re-defined)**: passing dependencies as
parameters (1.2.5, 5.2.7), composition root (5.2.7), erasable syntax and type stripping (1.12.4),
ES modules, live bindings and the module-cycle sense (1.8.2, 1.8.3), a request listener and the
Express app (5.1.2), fake and stub (3.7.13, 5.2.9), `loadConfig` and `ConfigError` (4.8.3), fail fast
(3.11.4), the file store (4.5), the coordinator and `startApp` (4.11.4, 4.11.11, 4.11.12), liveness
and readiness (4.11.6), server timeouts (4.7.6), the seam (5.1.12), the router and the middleware
chain (5.1), mutant (4.2.15).

## Obligations (forward references to Chapter 5.3 in closed chapters and in 5.1, 5.2)

From `grep -rnE "Chapters? 5\.3|Section 5\.3" book/` and the Part plan section 3.3 on
2026-12-30 (the grep's other hits are Section 1.5.3, 2.5.3, 3.5.3 and 4.5.3). Closed files are
**not edited**; the one correction below is made in 5.3.3's text.

| # | Where | What it promises | Paid in |
| --- | --- | --- | --- |
| O1 | 1.2.5 (`1.2.05-pure-functions-side-effects.md`:120) | "Passing dependencies in as parameters is often called dependency injection (Chapter 5.3)" | 5.3.2: DI as a container resolving constructor parameters; a pure core with a thin edge still holds |
| O2 | 1.12.4 (`1.12.04-type-stripping-erasable.md`:86) + Part plan 3.3 | "Decorators are not erasable (Chapter 5.3); use tsx or a bundler for them." | 5.3.3: which decorator form Nest needs, what `tsx` does and does not do (**the sentence's "use tsx" is corrected by one sentence and the P1c run**: D84), how the lab builds |
| O3 | 5.1.4 (`5.1.04-middleware-contract.md`:232) | "a framework could resolve what a function needs itself (Chapter 5.3)" | 5.3.2 (the container), 5.3.4 |
| O4 | 5.2.7:49 and 5.2.10:149 ("A framework resolves these for you (Chapter 5.3)"), 5.2.15:32 and 5.2.16:536 ("what Nest adds") | wiring by a framework; what Nest adds over by-hand Express | 5.3.2 (wiring), 5.3.4 (Nest against Express), 5.3.15 interview question 1 |
| O5 | 5.2 plan "Consequences: for 5.3 and 5.4" | Nest receives the same contract; "5.3 wraps the file store in a provider" | Lab A (`StoreModule`, async provider over the Part 04 store); Lab B (`HealthController` keeps `GET /health` `{"status":"ok"}`); the shared suite against Nest is **5.4's** |
| O6 | 5.1.16:13 and 5.2.16:13 ("5.3 hosts Nest through the same seam") and 5.1.12 (the `createServer` seam, "Part 05 passes an Express or Nest server") | Nest under `startApp` | Lab B (`createNestHost`, `serve-nest.mts`; probes and timeouts proven; the `app.close()` step) |
| O7 | Part plan 3.3 / 4.11.16:15 ("5.10 put these hooks in a framework") | 5.3 owns the hook names, 5.10 the order against the coordinator | 5.3.9 (names, the P8b run, "5.10 compares") |
| O8 | Part plan section 4 ("5.3 may use one controller as a harness", "5.3 and 5.4 name guards... with Chapter 5.5") | forward references only | 5.3.4 (one `@Controller`/`@Get()`), one sentence in 5.3.4 for 5.5 |
| O9 | Part plan section 6 row 5.3 and D3 | `api-nest/` built with `tsc`; `experimentalDecorators` and `emitDecoratorMetadata`; the `test` script | Lab A (changed mechanism recorded: D85) |
| O10 | Part plan section 3.2 ("`node:fs`, atomic write, NDJSON store: 5.3 and 5.7 wrap the file store") | the provider that wraps the store | Lab A, Lab B |

## Lab

Part plan section 6 row 5.3 is followed, with the deviations below. State before the chapter
(inspected 2026-12-30): `acme-orders/` has Express 5.3.0, `api-express/` (76 tests),
`api-contract/`, `server/` (287 tests, the `createServer` seam), `npm test` 669 pass, `npm run
typecheck` exit 0; **no `api-nest/` exists and `acme-orders/package.json` has no Nest
dependency**. Every count below is a target, not a result: the writers write every file afresh,
wrap lines to 90 characters, run, and **report the real count** (a count that cannot be reached
is reported, not padded). Target **+30 tests, 14 in Lab A and 16 in Lab B** (D88): `npm test`
becomes the sum of **two runner summaries**, the unchanged 669 and `test:nest`'s 30, **699**.
`src/`, `web/`, `web-next/`, `server/`, `api-express/` and `api-contract/` **do not change**
(`node --test server/test/` stays 287; the baseline suite is not re-run against Nest in 5.3).

### Lab A (5.3.11) creates or changes

- `acme-orders/package.json` — dependencies `@nestjs/common`, `@nestjs/core`,
  `@nestjs/platform-express` (12.8.0), `reflect-metadata` 0.2.2, `rxjs` 7.8.2; devDependency
  `@nestjs/testing` 12.8.0 (`npm install --save-exact`; the dry-run adds 30 packages and
  changes none; the writer prints the real count and the lockfile diff stat); scripts:
  `typecheck` gains `&& tsc -p api-nest`; **`build:nest`**: clean `api-nest/dist` then
  `tsc -p api-nest/tsconfig.build.json --noCheck` (the writer chooses and **runs** a
  portable clean, `node --eval` over `fs.rmSync`, so a deleted test cannot keep running from
  stale output); **`test:nest`**: `npm run build:nest && node --enable-source-maps --test
  "api-nest/dist/api-nest/**/*.test.mjs"`; `test`: the existing command `&& npm run test:nest`.
  The root glob of `test` does **not** include `api-nest` (tsx cannot run it: P1c).
- `api-nest/tsconfig.json` — extends `../tsconfig.json`, `types: ["node"]`,
  `experimentalDecorators`, `emitDecoratorMetadata`, `include: ["src/**/*.mts",
  "test/**/*.mts", "bin/**/*.mts"]` (`erasableSyntaxOnly` stays on: P1).
  `api-nest/tsconfig.build.json` — extends it with `noEmit: false`,
  `allowImportingTsExtensions: false`, `rewriteRelativeImportExtensions: true`, `outDir: dist`,
  **`rootDir: ".."`** (explicit: TS5011; the files `api-nest` imports from `server/` and `src/`
  are emitted too), `sourceMap: true`. No `.gitignore` change (D85).
- `api-nest/src/tokens.mts` — `CONFIG`, `LOGGER`, `ORDER_STORE` as `Symbol(...)` constants.
- `api-nest/src/config/config.provider.mts` — `configProvider(): Provider` (`useFactory: () =>
  loadConfig(process.env)`; Lab A's weakness, **said**); `api-nest/src/log/logger.provider.mts` —
  `loggerProvider(sink?)`: `useFactory` with `inject: [CONFIG]` over `createLogger({ sink,
  level: config.LOG_LEVEL }).child({ app: "api-nest" })`; `api-nest/src/core/core.module.mts` —
  static `CoreModule` providing and exporting `CONFIG` and `LOGGER`.
- `api-nest/src/store/store.module.mts` — `StoreModule` imports `CoreModule`; provider
  `ORDER_STORE` (`useFactory` async, `inject: [CONFIG]`, `openOrderStore(config.DATA_DIR)`),
  exports `ORDER_STORE`; the module class implements `OnModuleDestroy` and closes the store
  (probe 12 shows the shape).
- `api-nest/src/orders/order-parser.mts` — `@Injectable() OrderParser` (`parse(raw: unknown)`
  over `parseSupplierOrder`: **a class-typed dependency**); `orders.service.mts` —
  `@Injectable() OrdersService` (`@Inject(ORDER_STORE) store: OrderStore`, `@Inject(LOGGER)
  logger: Logger`, `parser: OrderParser`: `place(raw)` returns `{ ok: true, ref } | { ok: false,
  message }`, stores through `store.put`, logs `order placed` with the ref; `find(ref)`);
  `orders.module.mts` — imports `StoreModule` and `CoreModule`, provides `OrderParser` and
  `OrdersService`, exports `OrdersService`. `api-nest/src/app.module.mts` — `AppModule`
  imports `CoreModule`, `StoreModule`, `OrdersModule`.
- Tests (**14**, all through the testing module, `node:test`, compiled; temp folders removed in
  `t.after`): `test/providers.test.mts` (**4**): `CONFIG` fails at `compile()` with a
  `ConfigError` naming the bad variable and never its value; `LOGGER` rows carry `app:
  "api-nest"` and obey `LOG_LEVEL`; the async provider opens the store from `DATA_DIR` and
  `close()` closes it (a later `put` rejects `the order store is closed`); a `DATA_DIR` that is a
  file makes `compile()` reject. `test/orders-service.test.mts` (**6**): a valid order is stored
  and found; an invalid one returns the core's message and stores nothing; `find` of an unknown
  ref is `undefined`; one `order placed` row per order with the ref; a store that fails
  propagates its error; **an overridden store never touches the disk** (the folder is absent).
  `test/app-module.test.mts` (**4**): `AppModule` compiles with a valid environment;
  `get(OrdersService)` twice is one instance; `get(ORDER_STORE, { strict: true })` from the root
  fails with `Nest could not find ... element`; **`Reflect.getMetadata("design:paramtypes",
  OrdersService)` names `OrderParser`** (the guard for a build that lost metadata: P1c).
- Run output: both runner summaries (669 plus 14, sum 683), `npm run typecheck` exit 0, the
  TS2877 run, the build `ls`, `git diff --stat`.

### Lab B (5.3.12) creates or changes

- `api-nest/src/core/core.module.mts` (changed) — `@Global() CoreModule.forRoot({ env, logger? }:
  CoreOptions): DynamicModule`: `CONFIG` is `loadConfig(env)`, `LOGGER` a factory over `CONFIG`
  and the optional `logger` (a `useValue` when given); `CoreModule` is no longer imported by
  `StoreModule` and `OrdersModule` (they receive it globally); `config.provider.mts` and
  `logger.provider.mts` fold into it (deleted, said). **3 tests** (`core-module.test.mts`):
  `forRoot` validates the environment at `compile()` (the `ConfigError` names `API_TOKEN`);
  a module that does not import `CoreModule` still receives `LOGGER`; two apps with two `forRoot`
  options hold two loggers.
- `api-nest/src/store/store.module.mts` (changed) — `StoreModule.forRoot(options?: { store?:
  OrderStore })`: **owning** (no `store`: the async provider of Lab A, closed in
  `onModuleDestroy`) and **borrowed** (`store` given: a `useValue`, **never closed by Nest**: the
  caller owns it, which is what `startApp` needs, D89). **3 tests** (`store-module.test.mts`):
  owning opens and closes; borrowed is used and **not** closed by `close()`; the owning form's
  failure rejects `compile()`.
- `api-nest/src/health/health.controller.mts`, `health.module.mts` — `HealthController` (`GET
  /health` answers `{"status":"ok"}`, the contract's bytes; **the only controller**: 5.4);
  `api-nest/src/startup/startup-log.service.mts` — `@Injectable() StartupLog` implementing
  `OnApplicationBootstrap` (logs `api-nest ready`) and `OnApplicationShutdown` (logs `api-nest
  stopped` with the signal). **3 tests** (`lifecycle.test.mts`): nothing runs after `create`
  and the start hooks run at `init()`; **phases, not orders within a phase** (all
  `onModuleInit` before any `onApplicationBootstrap`; all `onModuleDestroy` before any
  `beforeApplicationShutdown` before any `onApplicationShutdown`, P8); a provider whose
  `onModuleInit` throws makes `init()` reject and `close()` still runs the destroy hooks (P8c).
- `api-nest/test/scopes.test.mts` (**3**, test-only providers, no production code): a DEFAULT
  provider is built once for three requests; a REQUEST provider is built once per request and
  its DEFAULT-declared consumer with it (**counts only**, P6); a TRANSIENT provider is built
  once per consumer.
- `api-nest/src/app.module.mts` (changed) — `AppModule.register({ env, logger?, store? })`
  imports `CoreModule.forRoot`, `StoreModule.forRoot`, `OrdersModule`, `HealthModule` and provides
  `StartupLog`. `api-nest/src/nest-host.mts` — `createNestHost(env: Readonly<Record<string,
  string | undefined>>)` returns `{ createServer(options: OrderServerOptions): Promise<Server>,
  close(): Promise<void> }`: `NestFactory.create(AppModule.register({ env, logger:
  options.logger, store: options.store }), { logger: false, abortOnError: false })`, `await
  app.init()`, the three timeouts assigned from `options` (P12), returns
  `app.getHttpAdapter().getHttpServer()`; `close()` calls `app.close()` (idempotent). **3
  tests** (`nest-host.test.mts`, `startApp` with port 0): `/health` 200 and `/livez`, `/readyz`
  200 in front of Nest; the timeouts from the environment are on the server (a tolerance-free
  equality, no clock); shutdown through `shutdown.run`: the server is closed, the borrowed store
  closed **once** (by `startApp`'s `store` step) and, with the `extraSteps` entry, the hooks ran.
- `api-nest/bin/serve-nest.mts` — like `serve-express.mts`: `--dir`, `--port`, configuration
  errors exit 2, `installProcessHandlers`, `startApp(env, { signals: true, createServer:
  host.createServer, extraSteps: [{ name: "nest", run: () => host.close() }] })`. **1 test**
  (`serve-nest.test.mts`: the compiled bin runs as a child, answers `/health` and ends 0 on
  SIGTERM, killed by pid in `t.after`). `package.json` gains `dev:nest` (`npm run build:nest &&
  node --env-file-if-exists=.env api-nest/dist/api-nest/bin/serve-nest.mjs --dir .dev-orders`).
  `acme-orders/README.md` — one bullet each for `api-nest/src/{core,store,orders,health,
  startup}` and `nest-host.mts`; GUIDE.md is not touched by the lab.

Lab B test count: core 3 + store 3 + lifecycle 3 + scopes 3 + nest-host 3 + serve-nest 1 =
**16**. Lab total **30**; `test:nest` **30**; `npm test` sums **669 + 30 = 699**; `node --test
server/test/` **287**; `node --test api-express/test/` **76** (unchanged). **Ports**: no test needs
a fixed port (port 0; the child test uses a free port as 5.1.13's `serve-express` test does);
3703 is the `dev:nest` demo port of 5.1's range (the writer checks it is free with `curl`).

### Deviations from the Part plan (recorded in decisions.md)

- **D83** (sections): 16 files with nine core sections instead of 17 and ten (the CLI and
  layout cluster is carried by 5.3.4); budget 6,600 as in the Part plan.
- **D84** (order and corrections): 5.3.2 is the toy container (no decorator), 5.3.3 the
  decorators, 5.3.4 the Nest application: the Part plan's rule "no decorator before 5.3.3"
  fixes this order; two probe facts correct earlier text (Node's decorator error, 1.12.4's "use
  tsx") without editing closed sections.
- **D85** (build): `tsc` emit with `rootDir: ".."` needs `--noCheck` on the **emit** step
  (TS2877 from non-relative `#lib/*.mts` imports in `src/` and `server/`); `typecheck` is the
  `noEmit` project; the test glob is `api-nest/dist/api-nest/**/*.test.mjs`; `sourceMap` and
  `--enable-source-maps`; no `.gitignore` change.
- **D88** (test target): +30 (about 699) instead of +24 (about 659, computed from the
  pre-5.1 baseline of 569); every later chapter's target moves by the same difference; each
  chapter records the real numbers (`npm test` 669 plus `test:nest`).

## Mutant-probe plans

The 4.10, 4.11, 5.1 and 5.2 lessons are binding: mutants generated by operator class from the
source, every candidate run or listed as skipped with a reason, every survivor listed with
file, line, operator and a one-line reason, **no "equivalent" label without a run that shows
identical behaviour on a stated input set (otherwise "not covered by an input" with the input
named: 5.2 F-3)**, no "expected few" before the run, each mutant runs only its module's
test files serially under `timeout 60`, a hang is counted separately, scripts run twice in a
scratch copy with identical verdicts, end with the `git diff` check and a leftover listing;
**a script that reads the live tree says so in its header** (5.1 F-3, 5.2 D80) or reads a
chapter-state copy. "Mutant" is cross-referenced to 4.2.15. **Plan: about 100 mutants across
the two labs (80 to 130) and about 45 for the exercises.** The generator is copied from
`examples/5.2/mutate.mjs` with another file list (probe 11: its parse check passes decorated
files and catches real syntax errors; a mutant that breaks only the build is reported by the
build step's exit code as "build error", skipped with that reason). **Each mutant costs a build
and a run** (`tsc --noCheck` about one second in the prototype, plus the module's compiled
tests): the scripts build into a scratch `dist` inside the scratch copy and run only that
module's compiled test files; the scratch copy symlinks `node_modules`.

- **Lab A** (`examples/5.3/probe-lab-a-mutants.sh`, about **45**): `config.provider.mts` and
  `logger.provider.mts` (the `inject` list removed, the `level` argument, the `app` field),
  `core.module.mts` (an `exports` entry removed: **must die** by the compile-time resolution
  error), `store.module.mts` (`exports` removed; `onModuleDestroy`'s `close` removed: **must
  die** through the closed-store test; the `inject` removed), `order-parser.mts` (the
  `Injectable` decorator removed: **must die** through the metadata guard and the service tests),
  `orders.service.mts` (each `@Inject` token swapped, `put` not awaited, the logged ref, the
  `ok` branch, the message), `app.module.mts` (an import removed), the metadata guard test
  (`emitDecoratorMetadata` off in a scratch tsconfig: **must die**). **Forecast survivor
  classes (not a claim)**: log message wording, `sourceMap`, the logger's `child` field name if no
  test reads it.
- **Lab B** (`examples/5.3/probe-lab-b-mutants.sh`, about **55**): `core.module.mts` (`global`
  flag removed: **must die**; the `loadConfig(env)` argument; the optional logger branch),
  `store.module.mts` (owning versus borrowed branch swapped: **must die**; the borrowed `close`
  added: **must die**), `health.controller.mts` (the body, the route), `startup-log.service.mts`
  (each hook removed), `app.module.mts` (an import or provider removed), `nest-host.mts` (each
  timeout assignment removed, `init()` removed, `abortOnError` flipped, `close` not calling
  `app.close()`), `serve-nest.mts` (the `extraSteps` entry removed, the exit code on a
  configuration error), the scope tests' own providers (a `Scope` removed). A mutant that makes
  boot never finish is a **hang** (counted apart).
- **Exercises** (`probe-exercise-mutants.sh`, about **45**): the six solutions mutated; target
  **at least 85% killed, the real figure reported** (5.1 landed at 77% and 5.2 at 88.4%, each
  said so); survivors listed.
- Every script runs in a copy and ends with `git diff --stat` empty and a leftover listing
  (`pgrep` empty, no `dist` left in the live tree).

## Notes for section writers

Lessons from reviews/chapter-4.1.md to 4.11.md, reviews/chapter-5.1.md and 5.2.md apply, plus:

- **Re-run before you print.** The probe outputs are leads: run each example into
  `examples/5.3/`, print what the run printed, and if a fact does not reproduce record the run
  and say so in decisions.md. A claim the plan does not list in "Verified facts" is probed
  first, and the claim follows the run. **Two leads are not probed yet**: 5.3.9's
  constructor-versus-hook run and exercise 5's oracle only repeats P8c.
- **State a cause as fact only when a saved run or a quoted source line shows it.** The signal
  re-raise cites `nest-application-context.js` line 257 of 12.8.0; the `ExceptionsZone` claim
  cites `nest-factory.js`. Otherwise "fits" or "an inference, not run".
- **`::: version` boxes in every core section** (5.1 F-1 and 5.2 F-1 were the same finding):
  the plan fixes the content per section above; a box that only repeats the chapter box is
  not enough. The chapter box (5.3.1) lists the pinned set.
- **Define before use**: 5.3.2 uses no decorator; 5.3.4 defines `@Module` in one clause and 5.3.6
  owns it; the testing module appears first in 5.3.10 (5.3.4 uses `NestFactory` and `get`, never
  `Test`); `Scope` and `ContextIdFactory` first in 5.3.8; `ModuleRef` first in 5.3.6. A term used
  before its row says "(Section 5.3.N)".
- **Examples that fail**: the real `node`, `tsx` or `tsc` command and error, from a file under
  `examples/5.3/broken/` (excluded from the typecheck), never from a deleted scratch file.
- **Nest error text is printed from runs**; multi-line messages are cut to the first line in
  the script and the cut is said ("first line shown"). The text is 12.8.0's: a `::: version`
  box says so.
- **No guide page quoted**; "recalled, verify at `https://docs.nestjs.com/<page>`" names the page.
  No docs claim about decorators, scopes or order that the run does not show.
- No `any`, no `@ts-ignore`, no enum or namespace declaration, no parameter property (the
  scaffold's style is shown, never used): classes declare fields and assign in the constructor.
  Use `import type` for every type, interface and **every class used only as a type**; a class
  that is a runtime token or a decorated parameter type is a **value import** (P2b).
- `Scope`, `Test`, `Module`, `Injectable`, `Inject` and the lifecycle interfaces come from
  `@nestjs/common` and `@nestjs/testing`; the lifecycle interfaces are `import type`.
- **Lab code imports the core only through `"acme-orders"`**; imports from `server/` are
  relative with `.mts`; tests import `../src/...mts` (the build rewrites them).
- Every code block carries a `// file:` line and is byte-identical to the file; every `$
  command` block equals its saved output; `check-blocks.mjs` passes; tests print no durations.
- **Glossary**: update course/glossary.md in each section's session, sorted; "decorator
  (TypeScript experimental sense)" says it is not `withEvents`' decorator pattern (4.6.12);
  "circular dependency (Nest sense)" cross-references the module-cycle row of 1.8.3; `tsx` (2.1.2)
  gets no edit (the 5.3.3 row says what it does with decorators).
- **Section numbers**: write exact cross-references; `check-refs` passes and the writer opens
  each cited section's heading. The sections this chapter cites most: 1.2.5, 1.8.2, 1.8.3, 1.12.4,
  3.7.13, 4.5.x (the store: the writer opens the heading), 4.6.12, 4.8.3, 4.11.4, 4.11.11, 4.11.12,
  5.1.2, 5.1.12, 5.2.7, 5.2.9, 5.2.10.
- **Persistent hygiene**: the CLI scaffold is run in `mktemp -d` and removed; no `@nestjs/observe`
  install, no sign-up, no key (D92); no Nest process outlives a probe (`pgrep` check); nothing
  prints a path, port, pid or timestamp.
- Wrap prose at 88 columns; code lines at most 90 characters; at most 25% bullets and tables per
  teaching section; the cheat sheet is a code block; word counts include headings; ceilings are
  +8%; the chapter hard cap is 7,000; **the key stops at 1,450**.
- The site (`site/`): after 5.3.01 the writer runs `cd site && npm test` once (a failure is
  reported, not fixed here).
- The probe folder `examples/5.3/plan-probes/` stays as written; section writers do not move or
  delete it. The 5.3.01 writer runs `git status` and `npm run typecheck:examples` to check
  that the folder (all `.txt`, `.sh`, `.json`) is ignored by the typecheck.

## Facts to re-run (leads, not facts)

| # | Lead | Section | How to re-run |
| --- | --- | --- | --- |
| R1 | P2/02f/02g `design:paramtypes` for class, interface, undecorated; the three error texts; default `abortOnError` exit 1 | 5.3.3, 5.3.4, clinic | `metadata.mts`, `first-app.mts`; the default-abort run as `abort-default.mts` (exit code printed from a child) |
| R2 | P1b/P1c `node`, `tsx`, `tsc` failures and the `tsx` 500 | 5.3.3 | `broken/decorated.mts`, `tsx-silent.sh`, `build-run.sh` |
| R3 | P1 flags accepted by TypeScript 6.0.3 with no deprecation; TS5011, TS5052, TS1241 | 5.3.3 | `build-run.sh` prints the `tsc` outputs |
| R4 | P3 custom forms, `COPY` against `ALIAS`, async factory | 5.3.5 | `custom-providers.mts`, `async-provider.mts` |
| R5 | P4 encapsulation, re-export, global, `ModuleRef` strictness | 5.3.6 | `encapsulation.mts`, `module-ref.mts` |
| R6 | P5 dynamic module instances; builder names | 5.3.7 | `dynamic-register.mts`, `configurable-module.mts` |
| R7 | P6 scope counts, bubbling, `get()` refusal, `ContextIdFactory` | 5.3.8, Lab B | `scopes.mts`, `context-id.mts`, `scopes.test.mts` |
| R8 | P7 cycle `ReferenceError`; Nest's message; `forwardRef` with interface-typed parameters | 5.3.8 | `broken/cycle-class.mts`, `cycle-token.mts` |
| R9 | P8, P8b, P8c hooks, SIGTERM, failing init | 5.3.9, Lab B | `lifecycle.mts`, `shutdown-signal.sh`, `failing-init.mts` |
| R10 | P9 testing module; the leak | 5.3.10 | `testing-*.mts`, `real-store-leak.mts` |
| R11 | P10 adapter facts and the default log | 5.3.4 | `adapter.mts` |
| R12 | P11 the CLI scaffold | 5.3.4 | `cli-scaffold.sh` (a `mktemp -d`, removed) |
| R13 | P12 build, TS2877 count, tests, host under `startApp` | Lab A, Lab B | the labs' own runs; the TS2877 count is the **writer's**, not 22 |
| R14 | P14 baseline 669 / 287 / 76 and the lab counts 683 / 699 / 14 / 30 | Lab A, Lab B | `npm test`, `node --test server/test/`, `node --test api-express/test/` |

## Risks

- **Word budget.** The target is the Part plan's 6,600 (D83): expected draft 6,100 to 6,400 and
  a fix pass of 400 to 1,100 leave 0 to about 500 words under the 7,000 cap in the bad case.
  Mitigation: the key's hard stop, the trim order above, and the review's fix pass is told it
  has about 650 words. **Needs the author if the draft lands above 6,400.**
- **The build keeps type errors out of `test:nest`.** `--noCheck` means a type error does not
  fail `npm run test:nest`; it fails `npm run typecheck`. Both gates run in every lab (`npm
  test` and `npm run typecheck`, as the Part plan's guarantees say); the section says so once.
- **A stale `dist`.** A deleted test file would keep running from old output; `build:nest`
  cleans first (the writer runs the clean command and shows it working).
- **Nest 12.8.0 is days old on the patch level** (published 2026-12-29). Held for the Part
  (D11: no re-pin). Every message and counter is labelled 12.8.0's in a `::: version` box.
- **`tsx` silently builds a broken graph.** A reader who adds `api-nest` to the root test glob
  gets `undefined` and 500s. Lab A's metadata guard test and the clinic say it; the root glob is
  unchanged.
- **ESM cycles.** A class-typed cycle fails with a `ReferenceError`, and Nest's own detection
  message only appears with tokens or interface-typed parameters (P7): the section teaches the
  run, not the docs' class-typed `forwardRef` example (recalled, verify).
- **Hook order within a phase is not a contract.** P8's `B, A, C` and `A, C, B` are what 12.8.0
  did; tests assert phases only; the section says "observed".
- **The scaffold names a hosted service.** `app.module.ts` of the CLI's output wires
  `@nestjs/observe` and a sign-up URL. The book reads and names it, installs nothing and
  creates no account (D92); a reader who runs `nest new` gets it by default.
- **The scaffold's style differs from the course's** (parameter properties, `.js`
  specifiers, Vitest). The section says so; the lab keeps the course style (D3).
- **Ownership at shutdown.** Under `startApp`, `extraSteps` run **after** the `store` step, so
  Nest's destroy hooks run after the borrowed store is closed; the lab's hooks do not touch the
  store. 5.10 owns the order (D89).
- **Express parity.** The shared behaviour suite does not run against Nest in 5.3 (no orders
  controller yet); Nest's 404 shape and `x-powered-by` differ from the contract and are shown
  in Lab B's differences table (closed in 5.5 and 8.4).
- **Docs sites blocked.** `docs.nestjs.com` is "recalled, verify" everywhere; Nest's own error
  messages quote it as a URL only.
- **Mutation run time.** About 145 mutants at a build and a test run each is a long run; each
  script runs in the background with `timeout` and is run twice.
- **The test runner changes.** `npm test` becomes two summaries; the chapter log records both
  numbers and the sum (Part plan section 6).
- **Example runner.** `scripts/run-nest-example.mjs` is new repository tooling (a script,
  two tsconfigs, a `typecheck-examples` entry, a CLAUDE.md line, a GUIDE.md paragraph); the
  writer of 5.3.3 reports it; the author may veto the CLAUDE.md and GUIDE.md lines.

## Decisions taken in this plan (also in course/decisions.md)

- **D83** 16 files, nine core sections (the CLI and layout cluster is carried by 5.3.4),
  6,600 planned prose words (equal to the Part plan; about 650 left for the fix pass; the key
  budgeted at 1,400 with a hard stop at 1,450; non-key sections expected at 90 to 95%).
- **D84** Order: toy container (no decorator), decorators and the build, the Nest application,
  custom providers, modules, dynamic modules, scopes and cycles, hooks, testing module.
  Corrections without editing closed sections: a decorator under Node type stripping is
  `SyntaxError: Invalid or unexpected token` (the Part plan said `ERR_UNSUPPORTED_TYPESCRIPT_
  SYNTAX`, which is the parameter-property code); 1.12.4's "use tsx or a bundler" is corrected in
  5.3.3 by one sentence and the P1c run; TS1484 (not TS1272) is the interface import error.
- **D85** Build mechanism: `tsc -p api-nest/tsconfig.build.json --noCheck` (explicit `rootDir:
  ".."`, `rewriteRelativeImportExtensions`, `allowImportingTsExtensions: false`, `sourceMap`)
  because the non-relative `#lib/*.mts` imports make a checked emit exit 2 (TS2877) while still
  emitting; `typecheck` is the `noEmit` project; tests run from `api-nest/dist/api-nest/**/*.test.
  mjs` with `--enable-source-maps`; `build:nest` cleans `dist` first; no `.gitignore` change
  (`dist/` already ignores it).
- **D86** Nest examples: `examples/tsconfig.nest.json` and `examples/tsconfig.nest.build.json`,
  `scripts/run-nest-example.mjs`, `examples/dist/` (ignored), a third entry in
  `scripts/typecheck-examples.mjs`, `"5.3/**"` excluded from `examples/tsconfig.json`; Nest
  packages in the root `package.json` devDependencies, added by the 5.3.3 writer; a GUIDE.md
  paragraph and one CLAUDE.md file-map line (author may veto).
- **D87** Lab split: Lab A = tokens, `CONFIG` and `LOGGER` providers, a static `CoreModule`,
  the owning `StoreModule`, `OrdersService` (class-typed `OrderParser` plus token-injected store
  and logger), tests through the testing module; Lab B = `CoreModule.forRoot` global dynamic,
  `StoreModule.forRoot` owning or borrowed, `HealthController` and `StartupLog`, hooks and scope
  tests, `createNestHost` under `startApp`, `serve-nest.mts`. Supersedes the Part plan row's
  split (host and `bin` in Lab B stay).
- **D88** Test target +30 (Lab A 14, Lab B 16), `npm test` 669 plus `test:nest` 30 = 699;
  `server` 287 and `api-express` 76 unchanged; replaces the Part plan's +24 (about 659).
- **D89** Provider ownership: `StoreModule.forRoot({ store })` borrows the store `startApp`
  opened and never closes it; the owning form opens it from `DATA_DIR` and closes it in
  `onModuleDestroy`; `startApp` does not call `app.close()`, so `serve-nest.mts` passes an
  `extraSteps` entry (after the `store` step; 5.10 owns the order).
- **D90** Examples and tests create Nest apps with `{ logger: false, abortOnError: false }`
  (default `abortOnError` logs and exits 1 instead of throwing: P2, P6b); `createNestHost` passes
  `abortOnError: false` so a configuration error reaches `serve-nest.mts`'s exit-2 path; the
  clinic shows the default.
- **D91** Mutation tooling: `examples/5.2/mutate.mjs` is copied with a new file list; its parse
  check accepts decorated files (probe 11); a build-only failure is "build error, skipped".
- **D92** The CLI scaffold is run once in `mktemp -d` and removed; its `@nestjs/observe`
  wiring (a hosted service with sign-up) is read and named, never installed or configured;
  the scaffold's `AGENTS.md` and `CLAUDE.md` are listed, not used.
- **D93** Lifecycle tests assert phases, not order within a phase (not a contract); the
  `reflect-metadata` import is not required by Nest (P1d) and the lab entry points do not add it.

## Consequences

- **For 5.4**: `OrdersController` goes into `OrdersModule` (which already imports `StoreModule`
  and exports `OrdersService`); `OrderParser` is the by-hand version of the Standard Schema pipe
  and is replaced by `orderBody` of 5.2; the shared behaviour suite runs against Nest through
  `createNestHost` (`features.list: true`); `x-powered-by` and the 404 shape are in the
  differences table; examples of 5.4 extend `tsconfig.nest.json` and the runner.
- **For 5.5**: `CoreModule` is where `APP_*` bindings can be provided; the 404 shape becomes
  `AppExceptionFilter`; `createParamDecorator` and `applyDecorators` are the custom decorator
  factories avoided here; `overrideGuard` is the testing-module hook named here.
- **For 5.6**: the scope counts of Lab B are the baseline the cost measurement compares with;
  `CONFIG` stays a plain provider next to `@nestjs/config`; request context is the REQUEST
  scope against ALS decision the definition here prepares.
- **For 5.7**: `StoreModule.forRoot` is the module a repository adapter's `DataModule.register`
  replaces; the owning versus borrowed distinction carries to adapters.
- **For 5.10**: `createNestHost`, the `extraSteps` entry and P8b (Nest re-raises the signal) are the
  starting point for Nest's shutdown hooks against the 4.11 coordinator; the build commands and
  `--noCheck` are the starting point for "build for production".
- **For the test counts of 5.4 to 5.10**: every Part plan target after 5.3 moves up by 40
  (699 against 659 for 5.3's end) and each chapter records both runner summaries and the sum.
