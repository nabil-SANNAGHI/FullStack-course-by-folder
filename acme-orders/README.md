# Acme Orders

The running project of the course: a multi-tenant ordering platform. Each chapter's
guided lab extends it. It has a health check (src/), a Vite + React web app (web/) and a
Next.js 16 app (web-next/, Part 03).

- `npm test` runs the node:test suite (`src/`, `web/`, `web-next/test` and `server/` tests) through tsx.
- `npm run typecheck` runs `tsc` on src/, `tsc -p web`, `tsc -p web-next` and `tsc -p server`.
- `npm run dev:web` starts the Vite dev server; `npm run build:web` builds web/dist/.
- `npm run dev:server` starts the order HTTP server (Chapter 4.7) on port 3671 (needs API_TOKEN: Section 4.8.12).
- `node server/bin/serve-cluster.mts` runs the server as a cluster with a restart policy (Section 4.9.12): one worker, or `WORKERS=n` for more (the store is per process).
- `node server/bin/serve-diag.mts` runs the server with an optional diagnostics endpoint (Section 4.10.11): off unless `DIAG_ENABLED=true`; then `DIAG_TOKEN` (20 characters or more), `DIAG_PORT` and the `SNAPSHOT_*` limits apply, on 127.0.0.1 only.
- `server/src/shutdown/`, `server/src/http/drain.mts` and `server/src/http/probes.mts` hold the shutdown coordinator, the drain and the `/livez` and `/readyz` routes (Section 4.11.11): `SHUTDOWN_TIMEOUT_MS` (default 10000) and `READINESS_GRACE_MS` (default 5000); `node server/bin/serve-prod.mts` uses them (Section 4.11.12): one process, or a cluster with `WORKERS=n`, listening on `HOST` (default 127.0.0.1); exit 0 clean, 1 failed or forced, 2 configuration; `server/Dockerfile` (`docker build -f server/Dockerfile .` from acme-orders/) and `server/deploy/pod.yaml` package it.
- `npm run dev:web-next` starts the Next.js dev server; `npm run build:web-next` builds it.
- `npm run build:core` bundles the core's public API (src/index.mts) into dist/core/.
- `npm run build:types` emits the core's declaration files (`.d.mts`) into dist/types/.
- `npm run bench` runs the price-list cache benchmark (src/perf/; not part of npm test).
- `server/` holds the Node.js service built in Part 04: `npm test` and
  `npm run typecheck` cover it.
- `api-express/` holds the order API as an Express 5 app (Chapter 5.1): `npm run dev:express` runs `api-express/bin/serve-express.mts`, the Section 4.11.12 entry point with the Express server (one process, probes and drain unchanged); `api-contract/` holds the suite that this app and the Part 04 server both pass, and that `api-nest/test/contract.test.mts` also runs, in full, with the stub bearer headers and `auth: true` (29 cases: the 24 of the contract and 5 auth cases; the `pipeline` flag is gone, Section 5.5.12). `npm test` and `npm run typecheck` cover both.
  - `api-express/src/errors` and `api-express/src/validation` (Chapter 5.2): the error layer and the Zod `validate` middleware.
  - `api-express/src/orders` is the order feature: `repository`, `service`, `controller`, `router` and `schemas`, one layer per file.
  - `api-express/src/health` is `GET /health`, outside the API prefix.
  - `api-express/src/create-app.mts` is the composition root, `createApp(deps)`; `app.mts` adapts the Part 04 options to it.
- `api-nest/` holds the order API as NestJS modules (Chapter 5.3): `npm run dev:nest` builds it and runs `api-nest/bin/serve-nest.mts`, the Section 4.11.12 entry point with Nest as the server (`GET /health` and, from Chapter 5.4, the order routes). `npm run build:nest` compiles it with `tsc` into `api-nest/dist`; `npm run test:nest` builds and runs the compiled tests, `npm test` ends with it and `npm run typecheck` covers it.
  - `api-nest/src/core` is `CoreModule.forRoot({ env, logger? })`: `CONFIG` and `LOGGER`, global, with the environment passed in. Since Section 5.6.11 it imports `@nestjs/config` (`ConfigModule.forRoot` with `ignoreEnvFile` and `skipProcessEnv`, so it reads only the `env` it is given): `CONFIG` is an alias of the `core` namespace, and `api-nest/src/config/namespaces.mts` adds the `nest` (`HANDLER_TIMEOUT_MS`) and `tenants` (`TENANTS_JSON`) namespaces.
  - `api-nest/src/tenant` is the tenant layer (Section 5.6.11): `TenantContext` and its `TenantBox` middleware, `TenantGuard` (the second global guard: the tenant is the principal's, `x-tenant-id` is only a claim: 403 `TENANT_MISMATCH` or `TENANT_DISABLED`), `TenantSettings` (a per-tenant `timeoutMs`). Since Section 5.7.11 the per-tenant partition lives in each adapter of `api-nest/src/data`, and `TenantOrders` is gone. `tok-gus` is a third fixture token (`t-globex`).
  - `api-nest/src/data` is the storage port and its adapters (Section 5.7.11): `OrderRepository` (`get`, `put`, `putAll`, `list`, `exportLines`; asynchronous; each adapter asks for the current tenant on every call and fails closed), `createMemoryAdapter`, `createFileAdapter` (the Section 4.5 store, key `<tenant>:<ref>`), `createSqliteAdapter` (`node:sqlite`, two STRICT tables; the row mapper is `order-rows.mts` and the driver's errors are mapped in `sqlite-errors.mts`: a broken storage rule is 400 `INVALID_INPUT` with a fixed message, any other failure 500 `SAVE_FAILED`) and `DataModule.register({ adapter, filename? })`, which provides `ORDER_ADAPTER` and `ORDER_REPOSITORY` (the same object until Lab B, Section 5.7.12). `npm test` runs one contract suite (`order-repository.suite.mts`) three times, once per adapter.
  - `api-nest/src/store` is `StoreModule.forRoot()`, which owns the order store, or `forRoot({ store, exportLines })`, which borrows one it never closes. Both provide `EXPORT_LINES`, the function that reads the log back as a stream (Chapter 5.4, Lab B).
  - `api-nest/src/orders` is the order feature; it imports nothing: `OrdersController` (`POST /orders`, `GET /orders` with a cursor, `GET /orders/export` as NDJSON, `GET /orders/:ref`; each validated parameter names a schema; the global `ContractPipe` checks it), `OrdersService` (over the `ORDER_REPOSITORY` port since Section 5.7.11: `find` is asynchronous and the cursor check is restated over the port) and `orders.dto.mts`, which re-exports `api-express`'s schemas (Chapter 5.4, Lab A).
  - `api-nest/src/health` is `HealthController`, `GET /health`.
  - `api-nest/src/auth` is the Lab A stub (Section 5.5.11): `BearerGuard` (`tok-ana` staff and `tok-bo` shopper are fixtures, not credentials), `@Public()`, `@Roles()` and `@Principal()`.
  - `api-nest/src/pipeline` is `PipelineModule`: the global guard, `LoggingInterceptor`, `TimeoutInterceptor` (`HANDLER_TIMEOUT_MS`), `ContractPipe` and `AppExceptionFilter`, which calls `handleError` of the Part 04 server (`known-error.mts` gives a bare 401, 403, 405 or 5xx its own code, not `BAD_REQUEST`). `npm run test:nest` runs the suite in full: 166 tests after Lab A of Chapter 5.7, all pass, none skipped (Chapter 5.6's Lab B left it at 125; Lab A, Section 5.6.11, left it at 123 and `scoped-variant.test.mts` adds two; Chapter 5.5's Lab B, Section 5.5.12, left it at 100; `pipeline-order.test.mts` records the order of the six elements, and `contract.test.mts` counts the 29 cases of the shared suite).
  - `api-nest/src/startup` is `StartupLog`, two lifecycle hooks.
  - `api-nest/src/nest-host.mts` is `createNestHost(env)`: the `createServer` that `startApp` takes, and a `close()` for its extra step. It hands Nest an `express()` with `x-powered-by` and `etag` off and case- and slash-sensitive routing, switches Nest's own body parser off and passes the body limit from the options to `AppModule` (the `BODY_LIMIT` token).
  - `api-nest/src/app.module.mts` is `AppModule.register({ env, logger?, store?, exportLines?, bodyLimit?, adapter?, sqliteFile? })` (`adapter` is `"file"` by default; `StoreModule` is imported only for it); as a `NestModule` it mounts the request-id middleware on every path and `declaredLength` plus `express.json` on `POST /orders` only (Section 5.5.12). The controllers end with `@All()` fallbacks that answer 405 with `Allow`.

`src/legacy/` holds plain JavaScript with a hand-written declaration file.

Refactor note (not done in Part 01, which creates and changes nothing under web/):
`web/src/domain/money.ts` and `src/domain/money.mts` (Section 1.4.8) keep the same
semantics: integer minor units, `roundHalfEven`, `taxOf` in basis points and
`formatMoney`. A later change can make `web/src/domain/` import the shared module and
delete its copy; the shared one adds `parseMoney`, `addMoney`, `percentOf` and `allocate`.

Requires Node.js 26 (TypeScript files run directly through type stripping).
