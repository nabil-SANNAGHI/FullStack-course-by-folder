# Acme Orders

The running project of the course: a multi-tenant ordering platform. Each chapter's
guided lab extends it. It has a health check (src/) and a Vite + React web app (web/).

- `npm test` runs the node:test suite (`src/` and `web/` tests) through tsx.
- `npm run typecheck` runs `tsc` on src/ and `tsc -p web` on the web app.
- `npm run dev:web` starts the Vite dev server; `npm run build:web` builds web/dist/.
- `npm run build:core` bundles the core's public API (src/index.mts) into dist/core/.
- `npm run build:types` emits the core's declaration files (`.d.mts`) into dist/types/.
- `npm run bench` runs the price-list cache benchmark (src/perf/; not part of npm test).

`src/legacy/` holds plain JavaScript with a hand-written declaration file.

Refactor note (not done in Part 01, which creates and changes nothing under web/):
`web/src/domain/money.ts` and `src/domain/money.mts` (Section 1.4.8) keep the same
semantics: integer minor units, `roundHalfEven`, `taxOf` in basis points and
`formatMoney`. A later change can make `web/src/domain/` import the shared module and
delete its copy; the shared one adds `parseMoney`, `addMoney`, `percentOf` and `allocate`.

Requires Node.js 26 (TypeScript files run directly through type stripping).
