Plan probes for Chapter 5.3 (written 2026-12-30 while planning; scratch runs, NOT book examples).
Nothing here is pasted into the book: each section writer re-runs the facts it teaches and
saves its own examples under examples/5.3/. The sources are saved as *.mts.txt / *.cts.txt /
*.json.txt so that `npm run typecheck:examples` (which globs **/*.mts) ignores them.

Run (from the repository root, Node.js 26.14.0 via nvm):
  bash examples/5.3/plan-probes/run-probes.sh [OUTDIR]     -> 01..09c *-output.txt
  bash examples/5.3/plan-probes/lab-prototype.sh [OUTFILE] -> 12-lab-prototype-output.txt
  bash examples/5.3/plan-probes/cli-scaffold.sh [OUTFILE]  -> 10-cli-scaffold-output.txt
Each script installs the pinned packages (@nestjs/* 12.8.0, reflect-metadata 0.2.2, rxjs 7.8.2,
typescript 6.0.3, @types/node 26.6.6, @types/express 5.0.6, tsx 4.23.15, zod 4.6.7) in a
temporary folder made with mktemp -d and removes it on exit; no package.json of the repository
changes. Paths, pids, timestamps and "+Nms" suffixes are normalised (<tmp>, <pid>, <time>).
Every script was run twice and the outputs were identical (diff empty).

Files
  01-build-output.txt         tsc, node, tsx, standard decorators, TS1484/TS5052/TS1286, CommonJS
  02-di-types / 02d / 02f / 02g  design:paramtypes, interface parameter, import type, no @Injectable, default abortOnError
  03-custom-providers         useValue/useClass/useFactory/useExisting, async factory, @Optional
  04-modules / 04b-dynamic    encapsulation, exports, re-export, @Global, ModuleRef; dynamic modules
  05-scopes / 05b            instance counts for the three scopes; abortOnError and app.get()
  06-circular / 06b / 06c     circular dependency, the TDZ error, forwardRef
  07-lifecycle / 07b / 07c    hook order on init and close; enableShutdownHooks and SIGTERM; a throwing hook
  01e-no-reflect-import       does Nest boot without importing reflect-metadata?
  08-testing                  Test.createTestingModule, overrideProvider, compile, get
  09-adapter / 09b / 09c      the Express adapter, the Express version, the default boot log
  11-mutation-tooling         does examples/5.2/mutate.mjs's parse check accept decorated files?
  10-cli-scaffold-output.txt  `nest new` run once in a temporary folder (not kept)
  12-lab-prototype-output.txt a throwaway api-nest/ built in a copy of acme-orders (lab-prototype/)
