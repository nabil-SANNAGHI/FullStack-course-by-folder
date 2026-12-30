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
- `api-express/` holds the order API as an Express 5 app (Chapter 5.1): `npm run dev:express` runs `api-express/bin/serve-express.mts`, the Section 4.11.12 entry point with the Express server (one process, probes and drain unchanged); `api-contract/` holds the suite that this app and the Part 04 server both pass. `npm test` and `npm run typecheck` cover both.
  - `api-express/src/errors` and `api-express/src/validation` (Chapter 5.2): the error layer and the Zod `validate` middleware.
  - `api-express/src/orders` is the order feature: `repository`, `service`, `controller`, `router` and `schemas`, one layer per file.
  - `api-express/src/health` is `GET /health`, outside the API prefix.
  - `api-express/src/create-app.mts` is the composition root, `createApp(deps)`; `app.mts` adapts the Part 04 options to it.
- `api-nest/` holds the order API as NestJS modules (Chapter 5.3, Lab A): `src/core`, `src/store` and `src/orders` provide `CONFIG`, `LOGGER`, the order store and `OrdersService`, wired by `app.module.mts`, with no HTTP yet. `npm run build:nest` compiles it with `tsc` into `api-nest/dist`; `npm run test:nest` builds and runs the compiled tests, `npm test` ends with it and `npm run typecheck` covers it.

`src/legacy/` holds plain JavaScript with a hand-written declaration file.

Refactor note (not done in Part 01, which creates and changes nothing under web/):
`web/src/domain/money.ts` and `src/domain/money.mts` (Section 1.4.8) keep the same
semantics: integer minor units, `roundHalfEven`, `taxOf` in basis points and
`formatMoney`. A later change can make `web/src/domain/` import the shared module and
delete its copy; the shared one adds `parseMoney`, `addMoney`, `percentOf` and `allocate`.

Requires Node.js 26 (TypeScript files run directly through type stripping).
