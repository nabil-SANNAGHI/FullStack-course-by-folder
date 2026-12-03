# Acme Orders

The running project of the course: a multi-tenant ordering platform. Each chapter's
guided lab extends it. It has a health check (src/) and a Vite + React web app (web/).

- `npm test` runs the node:test suite (`src/` and `web/` tests) through tsx.
- `npm run typecheck` runs `tsc` on src/ and `tsc -p web` on the web app.
- `npm run dev:web` starts the Vite dev server; `npm run build:web` builds web/dist/.
- `npm run build:core` bundles the core's public API (src/index.mts) into dist/core/.

Requires Node.js 26 (TypeScript files run directly through type stripping).
