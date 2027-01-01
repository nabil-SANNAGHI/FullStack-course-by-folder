# Pinned Versions

Verified on 2026-11-17 (NestJS, NestJS CLI and TypeScript rows re-checked 2026-12-29). Re-verify before writing any Part that depends on a version, and
log changes in course/decisions.md. Each chapter's "::: version" box copies the relevant
rows from this file.

| Tool | Pinned | Status on 2026-11-17 | Source |
| --- | --- | --- | --- |
| Node.js | 26.14.0 | Released 2026-11-30 (verified 2026-12-01). Active LTS "Lithium" since 2026-10-28; maintenance from 2027-10-20; end of life 2029-04-30. Re-checked 2026-12-20 (Part 04 plan): v26.15.1 (2026-12-17) and v26.15.0 (2026-12-07) exist, V8 unchanged; pin kept at 26.14.0 (installed runtime and the 3.11 image). Chapters 5.8 and 5.9 ran their examples on the installed v26.15.1, named in their version boxes; the pin stays 26.14.0 because V8 is unchanged and nothing in those chapters depends on the patch (5.9 fix pass, D422) | https://nodejs.org/dist/index.json, https://github.com/nodejs/Release |
| TypeScript | 6.0.3 | Latest 6.0 patch (2026-04-16). npm "latest" was 7.0.2 and is 7.1.2 on 2026-12-29 (7.1 stable, published 2026-12-17); pin kept: @nestjs/cli 12.1.0 depends on "typescript": "~6.0.2" and typescript-eslint 8.79.0 peers "<6.1.0" | https://www.npmjs.com/package/typescript |
| @types/node | 26.6.6 | Latest 26.x was 26.6.12 on 2026-12-20 (npm, modified 2026-12-10); pin kept because it is installed and typecheck passes | https://www.npmjs.com/package/@types/node |
| React / react-dom | 19.3.1 | 19.3 is the latest minor (19.3.0 released 2026-09-09) | https://react.dev/versions, https://www.npmjs.com/package/react |
| Next.js | 16.4.6 | Latest 16.x. Cache Components is the new opt-in caching model (`cacheComponents: true`); `proxy.ts` is the new name of the matched-request interceptor (Node.js runtime); `reactCompiler` (stable, off by default) is at top level; `next.config.ts` requires `--experimental-next-config-strip-types`. Re-checked for Part 03 plan (2026-12-04): release notes https://nextjs.org/blog/next-16 verified (Cache Components, Proxy, `use cache`, `updateTag()`, `refresh()`, `revalidateTag(tag, 'max')`) | https://www.npmjs.com/package/next, https://nextjs.org/blog/next-16 |
| NestJS (@nestjs/core) | 12.8.0 | Latest 12.x. Was 12.5.1 (2026-11-17); re-verified 2026-12-29 (Part 05 plan): npm `latest` 12.8.0 published 2026-12-29, probed in a temporary folder (ESM-only, Express 5.3.0 under the adapter, Standard Schema pipe present). All `@nestjs/*` core packages at one version; see "Part 05 tooling" | https://www.npmjs.com/package/@nestjs/core |
| NestJS CLI (@nestjs/cli) | 12.1.0 | Depends on "typescript": "~6.0.2" (re-verified 2026-12-29; was 12.0.13) | https://www.npmjs.com/package/@nestjs/cli |
| typescript-eslint | 8.73.0 | Peer dependency "typescript": ">=4.8.4 <6.1.0" (latest is 8.79.0 on 2026-12-29 with the same peer range; Part 10 re-verifies) | https://www.npmjs.com/package/typescript-eslint |
| Vitest (Part 10) | 5.1.0 | Latest; re-verify when Part 10 starts | https://www.npmjs.com/package/vitest |
| PostgreSQL | 18 (18.7) | 18 is the newest GA major. 19 is at RC 2, not GA | https://www.postgresql.org/support/versioning/ |
| Pandoc (build only) | 3.14 | Installed locally | pandoc --version |

## Part 02 tooling (verified 2026-11-18, npm registry)

| Tool | Pinned | Notes | Source |
| --- | --- | --- | --- |
| @types/react / @types/react-dom | 19.3.0 | Matches React 19.3 | https://www.npmjs.com/package/@types/react |
| Vite | 8.3.8 | engines: node ^20.19.0 or >=22.12.0. Latest re-checked 2026-11-25 (8.4.0-beta.2 exists); installed in root devDependencies 2026-11-26 (Section 2.11.6: CSS Modules build example and `vite/client` types for examples/2.11) | https://www.npmjs.com/package/vite |
| @vitejs/plugin-react | 6.3.0 | Peer: vite ^8.0.0 | https://www.npmjs.com/package/@vitejs/plugin-react |
| tsx | 4.23.15 | Runs .tsx examples and tests (Node cannot strip JSX) | https://www.npmjs.com/package/tsx |
| @happy-dom/global-registrator | 21.0.4 | DOM for headless examples and node:test | https://www.npmjs.com/package/@happy-dom/global-registrator |
| @tanstack/react-query | 5.108.0 | Peer: react ^18 or ^19; installed in root devDependencies 2026-11-23 (latest 5.108.4, pin kept) | https://www.npmjs.com/package/@tanstack/react-query |
| Zustand | 5.1.0 | Peer: react >=18; latest 5.1.0, published 2026-11-06, re-checked 2026-11-25 (npm registry); installed in root devDependencies 2026-11-25 (Section 2.9.4) and in acme-orders dependencies 2026-11-25 (Section 2.9.7) | https://www.npmjs.com/package/zustand |
| Redux Toolkit / react-redux | 2.14.0 / 9.3.1 | Comparison in Chapter 2.9 only. Re-checked 2026-11-25 (npm registry): @reduxjs/toolkit latest 2.15.0 (published 2026-11-18; 2.14.0 published 2026-11-03), 2.14.0 kept for the comparison; react-redux 9.3.1 is latest (2026-10-27; 9.4.0 alpha only); installed in root devDependencies 2026-11-25 (Section 2.9.6), never in acme-orders; Immer 11.2.10 and use-sync-external-store 1.7.0 arrive as dependencies, not pinned directly | https://www.npmjs.com/package/@reduxjs/toolkit |
| Zod | 4.6.7 | Standard Schema V1 and Standard JSON Schema implemented in 4.6.7, verified 2026-11-24 (typings and a run; latest still 4.6.7); installed in root devDependencies 2026-11-24 (Section 2.8.6); acme-orders in 2.8.7 | https://www.npmjs.com/package/zod |
| babel-plugin-react-compiler | 1.0.0 | Latest (published 2025-10-07), re-checked 2026-11-25; depends on @babel/types ^7.26.0, no peers. Vite 8 integration verified 2026-11-25: @vitejs/plugin-react 6 removed the inline `babel` option; use `babel({ presets: [reactCompilerPreset()] })` from @rolldown/plugin-babel (react.dev installation page, plugin README). Installed in root devDependencies 2026-11-25 (Section 2.10.5); acme-orders devDependencies in Section 2.10.8 | https://www.npmjs.com/package/babel-plugin-react-compiler, https://react.dev/learn/react-compiler/installation |
| @rolldown/plugin-babel | 0.3.1 | Latest (2026-11-09); peers @babel/core ^7.29.0 or ^8.0.0-rc.1, rolldown ^1.0.0-rc.5 (from Vite 8); optional peer of @vitejs/plugin-react 6.3.0. acme-orders devDependencies (Section 2.10.8) | https://www.npmjs.com/package/@rolldown/plugin-babel |
| @babel/core / @types/babel__core | 7.29.13 / 7.20.5 | Babel 7 (v7 tag, 2026-11-04) chosen over npm latest 8.1.3: the compiler's typings fail tsc with Babel 8 under skipLibCheck false (probe 2026-11-25); builds identical. @types/babel__core 7.20.5 is latest (README: needed for TypeScript with Babel 7). Installed in root devDependencies 2026-11-25 (Section 2.10.5); acme-orders (2.10.8) devDependencies | https://www.npmjs.com/package/@babel/core |
| @babel/plugin-transform-typescript / @babel/plugin-transform-react-jsx | 7.29.15 / 7.29.7 | Latest 7.x (2026-11-20 / 2026-05-25); installed in root devDependencies 2026-11-25 (Section 2.10.5); used only by the load hook that runs compiled .tsx headlessly (examples/2.10/react-compiler.mts, acme-orders/web/test/react-compiler.mts) | https://www.npmjs.com/package/@babel/plugin-transform-typescript |
| dom-accessibility-api | 0.7.1 | Latest (published 2025-11-27; 0.7.0 2024-07-24), MIT, verified 2026-11-25 (npm registry; re-checked and installed in root devDependencies 2026-11-25, Section 2.11.2; README at https://github.com/eps1lon/dom-accessibility-api says "for testing" and documents only the name/description functions). Computes roles (`getRole`), accessible names and descriptions (W3C accname) and `isInaccessible`/`isDisabled` for headless accessibility tests in Chapter 2.11 (Testing Library, which builds on it, is Chapter 10.5). Ignores `inert` (probe). Root devDependencies in Section 2.11.2; acme-orders devDependencies in Section 2.11.8 (installed 2026-11-26) | https://www.npmjs.com/package/dom-accessibility-api, https://github.com/eps1lon/dom-accessibility-api |
| @tanstack/react-virtual / react-window | 3.14.28 / 2.5.4 | Named in Section 2.10.7 only; not installed (npm, 2026-11-25) | https://www.npmjs.com/package/@tanstack/react-virtual, https://www.npmjs.com/package/react-window |

React 19.3.0 was released 2026-09-09 and 19.3.1 on 2026-10-14 (npm publish times).
Node.js does not run .tsx files: https://nodejs.org/api/typescript.html

## Standards used in Chapter 2.11 (checked 2026-11-25)

| Document | Status | Source |
| --- | --- | --- |
| WCAG 2.2 | W3C Recommendation, 12 December 2024 | https://www.w3.org/TR/WCAG22/ |
| Accessible Name and Description Computation 1.2 | W3C Working Draft, 4 November 2026 (will supersede 1.1) | https://www.w3.org/TR/accname-1.2/ |
| WAI-ARIA Authoring Practices Guide (APG) | W3C WAI note, living document | https://www.w3.org/WAI/ARIA/apg/ |

## TypeScript 6.0 vs 7.x

TypeScript 7.0 (the native Go-based compiler) shipped without a programmatic compiler
API. typescript-eslint and the NestJS CLI need that API, which is why their current
releases are pinned to TypeScript 6.0. TypeScript 7.1 introduces a new API (announced
as a beta on 2026-10-20), but 7.1 has no stable release yet and neither tool has
declared support for it. Decision: stay on 6.0.3. Revisit when 7.1 is stable and
typescript-eslint's peer range includes it. Update 2026-12-29: 7.1.2 is now stable
(published 2026-12-17, npm `latest`), but @nestjs/cli 12.1.0 still depends on
"typescript": "~6.0.2" and typescript-eslint 8.79.0 still peers ">=4.8.4 <6.1.0", so the
decision stands for Part 05.

Sources: https://devblogs.microsoft.com/typescript/announcing-typescript-7-1-beta/,
npm metadata for typescript-eslint and @nestjs/cli (above).

## Runtime facts checked locally (Node.js 26.13.1; re-checked on 26.14.0 2026-12-01)

- `Temporal` is a global (typeof Temporal === "object").
- Type stripping is on by default (process.features.typescript === "strip").
- V8 version: 14.6.202.34-node.40 (26.13.1); 14.6.202.34-node.58 (26.14.0).
- Intl and Temporal data on 26.14.0 (`process.versions`, checked 2026-12-02): ICU 78.3,
  CLDR 48.0, Unicode 17.0, time zone data 2026e; full ICU is the default build
  (https://nodejs.org/api/intl.html). Temporal is enabled by default since Node.js 26.0.0
  (https://nodejs.org/en/blog/release/v26.0.0).
- TypeScript 6.0.3 features used in Chapter 1.10 (checked 2026-12-09 on
  typescriptlang.org release notes; pages show "Last updated: Dec 07, 2026"): `strict`
  defaults to true since 6.0 (acme-orders sets it explicitly); `satisfies` since 4.9;
  narrowing preserved in closures after the last assignment since 5.4; inferred type
  predicates since 5.5; `erasableSyntaxOnly` since 5.8. Node.js type stripping (stable
  since v25.2.0 and v24.12.0, nodejs.org/api/typescript.html) runs `as`, `satisfies`,
  `!`, overload signatures and `@ts-expect-error` lines (probe 2026-12-09).
- TypeScript 6.0.3 features used in Chapter 1.11 (checked 2026-12-09 on
  typescriptlang.org Handbook and release notes; pages show "Last updated: Dec 07,
  2026"): template literal types, key remapping (`as`) and recursive conditional types
  since 4.1; `Awaited` and tail-recursion elimination on conditional types since 4.5;
  `in`/`out` variance annotations and instantiation expressions since 4.7; `const`
  type parameters since 5.0; `NoInfer` since 5.4. Node.js 26.14.0 type stripping runs
  generic functions and classes, `<const T>`, `in out` annotations, overload lists,
  instantiation expressions and conditional, mapped and template literal type aliases
  (probe 2026-12-09). Probe: `Count<999>` (tail-recursive conditional type) compiles
  and `Count<1000>` is TS2589 on 6.0.3.
- TypeScript 6.0.3, Node.js 26.14.0 and Zod 4.6.7 facts used in Chapter 1.12 (checked
  2026-12-09 on typescriptlang.org release notes 5.0, 5.5, 5.7, 5.8 and 6.0, the tsconfig
  reference and the Declaration Files pages, nodejs.org/api/typescript.html and
  zod.dev): 6.0 defaults (`strict` true, `module` esnext, `target` current-year ES,
  `types` `[]`, `rootDir` the config's folder; `tsc --showConfig` shows only set
  options, so defaults are proved by effect); `verbatimModuleSyntax` since 5.0,
  `isolatedDeclarations` and inferred type predicates since 5.5,
  `rewriteRelativeImportExtensions` since 5.7, `erasableSyntaxOnly` since 5.8; Node.js
  type stripping is Stability 2 (stable) since v25.2.0 and v24.12.0 and
  `--experimental-transform-types` was removed in v26.0.0; Zod `z.object` strips
  unknown keys, `z.int()` is a safe integer, `.brand()` is static only; `z.infer` is an alias of `z.output`; `import { z }` and
  `import * as z` both work (zod.dev Basic usage, Defining schemas, read 2026-12-10;
  Section 1.12.8 runs). Zod 4.6.7 is
  already in the root devDependencies and in acme-orders `dependencies`.
- Collections and iterators on 26.14.0 (checked 2026-12-02, Chapter 1.5 plan): ES2025
  Set methods and iterator helpers run; `Iterator.concat`, `Map.prototype.getOrInsert`
  and `getOrInsertComputed` exist; `Iterator.prototype.chunks`, `windows`, `includes`,
  `join` and `Iterator.zip` do not. TypeScript 6.0.3 types Set methods and helpers only
  with `lib` es2025 or later, `getOrInsert*` only in esnext.collection, and has no
  `Iterator.concat` typing (lib files in node_modules/typescript/lib).
- Async features on 26.14.0 (checked 2026-12-02, Chapter 1.6 plan): `Promise.try`,
  `Promise.withResolvers` and `Array.fromAsync` exist; no global `AsyncIterator`.
  TypeScript 6.0.3 types `withResolvers` in lib es2024, `try` in es2025, and
  `Array.fromAsync` only in esnext.array (TS2550 under es2025). Unhandled rejections
  exit with code 1 (default mode `throw` since v15.0.0, nodejs.org/api/cli.html).
- Errors, cancellation and resources on 26.14.0 (checked 2026-12-02, Chapter 1.7 plan):
  `Error.isError`, `using`/`await using`, `DisposableStack`, `AsyncDisposableStack`,
  `SuppressedError` and `Symbol.dispose`/`asyncDispose` exist (on since Node.js 24.0.0,
  V8 13.6); generators and `FileHandle` are disposable; `DOMException` is an `Error`
  subclass; node:test `mock.timers` do not advance `AbortSignal.timeout`. TypeScript
  6.0.3 types `Error.isError` only in lib esnext.error (TS2550 under es2025) and
  `using` in esnext.disposable, which @types/node 26.6.6 references itself.
- Modules on 26.14.0 (checked 2026-12-03, Chapter 1.8 plan): `require(esm)` is stable
  since v25.4.0 (`process.features.require_module` is `true`) and fails with
  `ERR_REQUIRE_ASYNC_MODULE` on a graph with top-level `await`; import attributes and
  JSON modules are stable (v23.1.0/v22.12.0); `import.meta.dirname`/`filename` stable
  since v24.0.0; syntax detection is Stability 1.2; type stripping refuses files under
  node_modules; `.ts` files follow package.json `"type"`, `.mts`/`.cts` do not
  (nodejs.org/api esm, modules, packages, typescript). Vite 8.3.8 library mode
  (`build.lib`, `build.rolldownOptions`) builds ES output that runs on Node.js 26;
  `build.target: "node22"` lowers `await using`, `"node24"`/`"node26"` keep it.
  TypeScript 6.0.3 (module nodenext) reports TS2835, TS1543/TS1544, TS1286 and TS1294
  for the module rules the chapter teaches.
- Memory and engine on 26.14.0 (checked 2026-12-03, Chapter 1.9 plan): V8
  14.6.202.34-node.58; `node --v8-options` shows `--sparkplug`, `--maglev`,
  `--turbofan` and `--turboshaft` on and `--minor-ms` and `--conservative-stack-scanning`
  off by default; `--trace-opt`/`--trace-deopt` name the targets `MAGLEV`, `TURBOFAN`
  and `TURBOFAN_JS` (V8 options have no stability guarantee, nodejs.org/api/cli).
  `--expose-gc` adds a global `gc()` (typed `NodeJS.GCFunction | undefined` by
  @types/node 26.6.6); `v8.queryObjects` is stable since v25.4.0 and counts live
  instances after a full collection, also under tsx; `--max-old-space-size=32` with an
  unbounded `Map` aborts with "JavaScript heap out of memory". ECMAScript: WeakRefs
  (`WeakRef`, `FinalizationRegistry`) 2021, Symbols as WeakMap keys 2023
  (tc39/proposals finished-proposals.md). V8 tiers per v8.dev: Ignition (interpreter),
  Sparkplug (baseline, 2021), Maglev (optimizing, Chrome M117, 2023), TurboFan
  (Turboshaft backend, 2025).

## Checked 2026-12-01 (Part 01 plan; pins unchanged)

All rows Part 01 relies on were verified less than 30 days ago, so none was
re-verified. Observed anyway:

- Node.js 26.14.0 released 2026-11-30 (LTS "Lithium", V8 14.6.202.34, same as 26.13.1),
  https://nodejs.org/dist/index.json. The cloud session's nvm runs 26.14.0. Pin moved to
  26.14.0 on 2026-12-01 (author delegated decisions; see course/decisions.md).
- TypeScript: 6.0.3 is still the newest 6.0 release; npm latest 7.0.2, 7.1.0 beta.
- @types/node: latest 26.x is 26.6.11 (2026-11-26); pin 26.6.6 kept.
- Node.js 26.14.0 runtime: iterator helpers, `using` declarations, `Symbol.dispose`,
  `Promise.try`, `RegExp.escape`, `Map.groupBy`, `Error.isError`, `Float16Array`,
  `Uint8Array.fromBase64` and `Temporal` exist; `Math.sumPrecise` does not.

## Browser tooling used in Chapter 3.6 (checked 2026-12-11)

Tool rows, not project dependencies: both are installed on the session machine and the
probes under `examples/3.6/` use them through `PLAYWRIGHT_DIR` and `/usr/bin/google-chrome`.

| Tool | Pinned | Notes | Source command |
| --- | --- | --- | --- |
| Chrome for Testing | 158.0.8127.36 | Driven headless by Playwright for the JavaScript on/off runs; `/usr/bin/google-chrome` | `google-chrome --version` printed `Google Chrome for Testing 158.0.8127.36` |
| Playwright | 1.63.0 | Installed in `/opt/node-tools`, not a dependency of any fixture or of acme-orders; read through `PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright` | `node -p "require('/opt/node-tools/node_modules/playwright/package.json').version"` printed `1.63.0` |

## Command-line tools quoted in Chapter 3.7 (checked 2026-12-11)

Chapter 3.7 prints `curl` commands and names its version in Section 3.7.6. The Chrome and
Playwright rows above also cover the browser runs of Sections 3.7.5, 3.7.8, 3.7.10 and
3.7.11 (listed in the version box of Section 3.7.1).

| Tool | Pinned | Notes | Source command |
| --- | --- | --- | --- |
| curl | 8.5.0 | `/usr/bin/curl` on the session machine (Ubuntu package), not a project dependency; every Chapter 3.7 probe uses it | `curl --version` printed `curl 8.5.0 (x86_64-pc-linux-gnu) libcurl/8.5.0 OpenSSL/3.0.13 ...` |
| jq | 1.7 | `/usr/bin/jq` on the session machine, not a project dependency; Section 3.8.9 reads the Server Action ID from `server-reference-manifest.json` with it (install: `apt-get install jq`) | `jq --version` printed `jq-1.7` |

## Tools and files named in Chapter 3.9 (checked 2026-12-12)

None is a project dependency. ImageMagick makes the lab's three product JPEGs once (the
files are committed; readers do not need it). The Inter file is committed under
`src/fonts/`. `next-intl` is named in Section 3.9.9 and never installed.

| Item | Pinned | Notes | Source command |
| --- | --- | --- | --- |
| ImageMagick | 6.9.12-98 (Q16) | `/usr/bin/convert` on the session machine (Ubuntu package, legacy 6.x line: the command is `convert`, not `magick`) | `convert -version` printed `Version: ImageMagick 6.9.12-98 Q16 x86_64 18038 https://legacy.imagemagick.org` |
| Inter font file (`latin` subset, woff2) | v21, 48,368 bytes, SHA-256 `7607354f1c7c3affaa83d5efbc70b35528d5f4a9d2976f5537c21a5ffc9caa90`; SIL OFL 1.1 | Downloaded 2026-12-12 from `https://fonts.gstatic.com/s/inter/v21/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7.woff2` (the stylesheet request needs a desktop Chrome `User-Agent` to list woff2 URLs) | `curl -s -o i.woff2 URL` answered 200; `sha256sum` and `wc -c` printed the values here |
| next-intl | 4.17.2 (named, not installed) | npm `modified` 2026-12-10; peer ranges include `next` `^16.0.0` and `react` `^19.0.0` | `npm view next-intl version time.modified peerDependencies --json` on 2026-12-12 |

## Tools named in Chapter 3.10 (checked 2026-12-12)

None is a project dependency. Chrome for Testing, Playwright and curl keep their rows
above. Lighthouse is installed into a temporary directory by each probe. `web-vitals` is
named and read from an `npm pack` tarball; Next.js bundles its own compiled copy, whose
`package.json` carries no version, so the book claims none for it.

| Tool | Pinned | Notes | Source command |
| --- | --- | --- | --- |
| Lighthouse | 13.8.0 | engines node `>=22.19`; installed per run in `mktemp -d`, never in the repo | `npm view lighthouse version engines.node` printed `13.8.0` and `>=22.19` |
| web-vitals | 6.2.3 (named, not installed) | Apache-2.0; thresholds and attribution read from the tarball | `npm view web-vitals version license` printed `6.2.3` and `Apache-2.0` |

## Not confirmed

- NestJS 12 support for TypeScript 7.1: no official statement found.
- The release date of TypeScript 7.1 stable: not announced in the sources checked.
- Next.js 16.4 release notes were not read; the version comes from the npm registry
  only. Read the Next.js blog before Part 03.

## Tools named in Chapter 3.11 (checked 2026-12-16)

None is a project dependency. Docker runs against a daemon started by hand in the
session container (its own socket); a reader's Docker Desktop or service needs none of
that. Output saved in `examples/3.11/versions-output.txt`.

| Tool | Pinned | Notes | Source command |
| --- | --- | --- | --- |
| Docker Engine and CLI | 29.9.3 (API 1.56, build 5457199) | Chapter 3.11 image and container runs | `docker version --format '{{.Server.Version}}'` printed `29.9.3` |
| Docker Engine and CLI (Chapter 5.10) | 29.10.2 (build 57d3ebd) | Used by Section 5.10.12's image build and run; 29.9.3 above remains the Chapter 3.11 and 4.11 row. The base image is still the 4.11 pin below | `docker --version` printed `Docker version 29.10.2, build 57d3ebd` (checked 2027-01-01) |
| Docker Buildx (BuildKit) | 0.39.0 | `ARG` versus secret mounts, layer cache | `docker buildx version` printed `github.com/docker/buildx v0.39.0 360040a...` |
| `node:26.14.0-bookworm-slim` | digest `sha256:c54438ba7af5c051f986abcbd084d07111a0c442343f3c27941806a4dddcb57c`; Node v26.14.0, npm 11.21.3, Debian 12.15, user `node` uid 1000 | The floating `node:26-bookworm-slim` printed v26.15.0 on 2026-12-16, so the book pins the full tag | `docker image inspect --format '{{index .RepoDigests 0}}'`; `docker run --rm IMAGE node -v` |
| nginx | 1.30.9 (`nginx:stable-alpine`, digest `sha256:83cc137be6094da4a311e2882a048eb15d463ff06250f4c05dd611d27468bdce`) | Used only in Section 3.11.9 | `docker run --rm nginx:stable-alpine nginx -v` printed `nginx version: nginx/1.30.9` |

## Runtime facts checked locally (Chapter 4.2, 2026-12-20, Node.js 26.14.0)

- `os.availableParallelism()` printed 4 (`node -p 'require("os").availableParallelism()'`,
  `examples/4.2/probe-versions.sh`); `os.availableParallelism` was added in v19.4.0 and
  v18.14.0 (https://nodejs.org/api/os.html, read by the Chapter 4.2 plan).
- Main-thread heap limit with `NODE_OPTIONS` unset: 2144 MiB (`env -u NODE_OPTIONS node
  -p 'require("v8").getHeapStatistics().heap_size_limit / 1048576'`, same probe, two
  runs). The sandbox's `--max-old-space-size=8192` overrides worker `resourceLimits`
  (https://nodejs.org/api/worker_threads.html, read by the plan; observed in plan fact 14).
- Default libuv pool size 4 and the in-process caveat: https://nodejs.org/api/cli.html
  (`UV_THREADPOOL_SIZE`, read 2026-12-20 by the plan; not re-fetched by the 4.2.1 writer).
- Worker API history from the `worker_threads` page (read by the plan, not re-fetched by
  the 4.2.1 writer): stable since v12.11.0; `resourceLimits` v13.2.0; `name` option
  v19.8.0; `threadName` and `cpuUsage` v24.6.0.

## Runtime facts checked locally (Chapter 4.3, 2026-12-20, Node.js 26.14.0)

- `Buffer.poolSize` printed 65536 (`node -p "Buffer.poolSize"`,
  `examples/4.3/probe-versions.sh`, two runs). The docs page https://nodejs.org/api/buffer.html
  (v26.15.1, re-read by the 4.3.1 writer) lists "v26.3.0: default raised from 8192 to
  65536". Text that says 8 KiB describes older versions.
- `buffer.constants` printed `{"MAX_LENGTH":9007199254740991,"MAX_STRING_LENGTH":536870888}`
  (`node -p 'JSON.stringify(require("buffer").constants)'`, same probe, two runs). The docs
  entries for these constants were not read.
- The docs say the pool serves `allocUnsafe`, `from(array)`, `from(string)` and `concat`
  only for sizes below `Buffer.poolSize >>> 1`, and never `alloc` (same page; not run here).

## Runtime facts checked locally (Chapter 4.4, 2026-12-21, Node.js 26.14.0)

- `stream.getDefaultHighWaterMark(false)` printed 65536 and `(true)` printed 16
  (`node -p "require('node:stream').getDefaultHighWaterMark(false)"`,
  `examples/4.4/probe-versions.sh`, two runs). The docs page
  https://nodejs.org/api/stream.html (v26.15.1, re-fetched with curl by the 4.4.1 writer)
  says: 16 for `objectMode`; for byte streams 65536 (64 KiB) on non-Windows platforms and
  16384 (16 KiB) on Windows; the History entry "v22.0.0 bump default highWaterMark" is on
  `getDefaultHighWaterMark` and on the `Readable` and `Writable` constructors. Windows not
  run here.
- `readable.read()` History on the same page: "v26.0.0: when called without a size
  argument, `readable.read()` now returns one buffered chunk per call instead of draining
  the entire internal buffer" (read; run in Section 4.4.3).
- From the nodejs.org v26 `stream` page (re-read 2026-12-21, Chapter 4.4 fix pass):
  `Readable.toWeb`, `Readable.fromWeb` and `Writable.toWeb` (and `fromWeb`) are marked
  stable in v24.0.0 and v22.17.0; `stream.compose(...streams)` is "v26.2.0 Marking the
  API stable" (earlier rows: v21.1.0, v20.10.0 stream class; v19.8.0, v18.16.0
  webstreams). This corrects the earlier line that put `compose` at v24.0.0 and
  v22.17.0. `readable.map` and `filter` are Stability 1 - Experimental.

## Runtime facts checked locally (Chapter 4.5, 2026-12-21, Node.js 26.14.0)

Run by `examples/4.5/probe-versions.sh` (two runs, identical; Linux x86_64, 4 CPUs, uid 0):

- File-stream `highWaterMark`: 65536 (`node -p "require('node:fs').createReadStream(
  '/etc/hostname').readableHighWaterMark"`).
- `typeof` is `function` for `util.parseArgs`, `fs.glob`, `fs.promises.glob` and
  `fs.promises.mkdtempDisposable` (existence only; the rows below are from the docs).
- An unclosed `FileHandle` that is garbage collected (`node --expose-gc`, `gc()` after
  `await open(file)` with the result dropped): the process exited 1 with an uncaught
  `ERR_INVALID_STATE` "A FileHandle object was closed during garbage collection ... Please
  close FileHandle objects explicitly. File descriptor: 20". The `FileHandle` paragraph of
  https://nodejs.org/docs/latest-v26.x/api/fs.html (fetched 2026-12-21) says an unclosed
  handle "will try to automatically close the file descriptor and emit a process warning"
  and not to rely on it. Run and docs differ; Section 4.5.3 quotes both.

Docs History rows re-read 2026-12-21 on the v26.x pages: `fs.glob` and `fsPromises.glob`
"v24.0.0, v22.17.0 Marking the API stable" (added v22.0.0); `readline/promises` "v24.0.0,
v22.17.0 Marking the API stable" (added v17.0.0); `util.parseArgs` "v20.0.0 The API is no
longer experimental" (added v18.3.0, v16.17.0); `fsPromises.mkdtempDisposable` added v24.4.0.

Taken from the chapter plan, not re-read by the 4.5.1 writer (the sections that teach them
re-read before quoting): `FileHandle[Symbol.asyncDispose]` no longer experimental v24.2.0;
`fs.mkstemp` Stability 1; `process.exitCode` integers or integer strings only since v20.0.0;
`util.styleText` stable v23.5.0 and v22.13.0 (hex colours v26.1.0); `fs.writeFile` `flush`
option v20.10.0 and v21.0.0; `readFile` `buffer` option v26.4.0 (this one is in the fetched
page: "v26.4.0 Added support for the buffer option").

## Runtime facts checked locally (Chapter 4.6, 2026-12-21, Node.js 26.14.0)

Run by `examples/4.6/probe-versions.sh` (two runs, identical; Linux x86_64, 4 CPUs, uid 0):

- `EventEmitter.defaultMaxListeners`: 10 (`node -p "require('node:events').defaultMaxListeners"`).
- `typeof` is `function` for `AsyncLocalStorage.snapshot`, `events.EventEmitterAsyncResource`
  and `diagnostics_channel.tracingChannel` (existence only).
- `AsyncLocalStorage` implementation: the stack of a call made inside `als.run` names
  `node:internal/async_local_storage/async_context_frame` by default and
  `node:internal/async_local_storage/async_hooks` under `--no-async-context-frame`
  (`NODE_OPTIONS` does not set the flag). The docs page `async_context.html` does not name
  `AsyncContextFrame`; `cli.html` does, in the `--no-async-context-frame` entry (added
  v24.0.0): "Disables the use of AsyncLocalStorage backed by AsyncContextFrame and uses
  the prior implementation which relied on async_hooks" (fetched 2026-12-21 as `cli.json`).

Docs History rows re-read 2026-12-21 (v26.x `.json` pages, so the pages say v26.15.1):
`AsyncLocalStorage` "v16.4.0 ... now Stable" (module Stability 2); `enterWith` (added
v13.11.0), `exit` and `disable` (v13.10.0) Stability 1 Experimental; `withScope` added
v25.9.0, Stability 1; `new AsyncLocalStorage` options `defaultValue` and `name` v24.0.0;
`async_hooks` Stability 1 with "Please migrate away from this API, if you can";
`Symbol.for('nodejs.rejection')` and `captureRejections` "v17.4.0, v16.14.0 No longer
experimental"; `EventEmitterAsyncResource` added v17.4.0 and v16.14.0;
`diagnostics_channel` stable v19.2.0 and v18.13.0, `tracingChannel` "v26.8.0 Marked as
stable", `boundedChannel` added v26.1.0, Stability 1.

Taken from the chapter plan, not re-read by the 4.6.1 writer (the sections that teach them
re-read before quoting): `bind` and `snapshot` stable v23.11.0 and v22.15.0; `events.on`
options `close`, `highWaterMark`, `lowWaterMark`; `events.once` `signal` v15.0.0.

## Runtime facts checked locally (Chapter 4.7, 2026-12-21, Node.js 26.14.0)

Run by `examples/4.7/probe-versions.sh` (two runs, identical; Linux x86_64, 4 CPUs, uid 0):

- `process.versions.undici` 8.12.4 (`node -p process.versions.undici`). `npm view undici
  version` (8.14.1) is recorded in the Part plan; undici is not installed.
- OpenSSL: `process.versions.openssl` is 3.5.9 (the runtime's own); `openssl version` (the
  command the TLS example uses to make a certificate) is 3.0.13. They differ: say which.
- Server defaults printed by `http.createServer()`: `headersTimeout` 60000, `requestTimeout`
  300000, `keepAliveTimeout` 5000, `keepAliveTimeoutBuffer` 1000, `timeout` 0,
  `connectionsCheckingInterval` 30000; `http.maxHeaderSize` 16384; the global agent:
  `keepAlive` true, `maxSockets` Infinity, `maxFreeSockets` 256.
- `typeof fetch` function, `typeof WebSocket` function, `typeof EventSource` undefined.

Docs rows re-read 2026-12-21 from the full v26.x `.json` pages (they say v26.15.1):
`message.signal` (`IncomingMessage`) added v26.1.0, changed v26.7.0 ("The signal is no
longer aborted after the message completes normally."); the `createServer` option text says
`keepAliveTimeout` **Default: 65000** while `server.keepAliveTimeout` says **Default:
5000** (the run printed 5000: both are quoted, no side is picked);
`server.keepAliveTimeoutBuffer` added v24.6.0 and v22.19.0 (default 1000); `fetch` added
v17.5.0 and v16.15.0, "No longer experimental" v21.0.0; `WebSocket` no longer experimental
v22.4.0; built-in proxy support (`NODE_USE_ENV_PROXY`) Stability 1.1, added v24.5.0 and
v22.21.0 (not run); the built-in HTTP `diagnostics_channel` channels Stability 1.

Taken from the chapter plan, not re-read by the 4.7.1 writer (the sections that teach them
re-read before quoting): the agent default change v19.0.0 and `server.close()` closing idle
connections since v19.0.0 (`http.json`).

## Runtime facts checked locally (Chapter 4.8, 2026-12-21, Node.js 26.14.0)

Run by `examples/4.8/probe-versions.sh` (two runs, identical; Linux x86_64, uid 0):
`node -v` v26.14.0, typescript 6.0.3, `@types/node` 26.6.6, tsx 4.23.15, zod 4.6.7 (read
from `acme-orders/node_modules/zod/package.json`; `npm view zod version` printed 4.6.7).
`pino` 10.4.0 is the Part plan's row (`npm view pino version`, 2026-12-21 plan run); it
is not installed.

Docs rows re-read 2026-12-21 from the full v26.x `.json` pages (`cli`, `process`, `util`)
by `examples/4.8/probe-docs.sh` (two runs, identical):

- `--env-file` added v20.6.0, multi-line values v21.7.0 and v20.12.0, "no longer
  experimental" v24.10.0 and v22.21.0; `--env-file-if-exists` added v22.9.0, no longer
  experimental v24.10.0 and v22.21.0. The entries carry no `stability` field.
- `process.loadEnvFile` and `util.parseEnv` added v21.7.0 and v20.12.0, no longer
  experimental v24.10.0 and v22.21.0.
- `process.env`: implicit conversion of a value to a string deprecated v10.0.0; worker
  threads get a copy of the parent's `process.env` since v11.14.0.
- `process.addUncaughtExceptionCaptureCallback` added v25.9.0, Stability 1
  (Experimental); `process.setUncaughtExceptionCaptureCallback` changed v25.9.0.
- `--process-timeout` added v26.11.0, Stability 1.1 (Active development).
- `util.styleText` stable v23.5.0 and v22.13.0, `'none'` format v24.2.0 and v22.17.0,
  hexadecimal colours v26.1.0.

Taken from the chapter plan, not re-read by the 4.8.1 writer (the sections that teach them
re-read before quoting): the `uncaughtException` `origin` argument (v12.0.0 and v10.17.0
in the docs; the plan said v12.0.0), `--unhandled-rejections` default `throw` since
v15.0.0, `util.debuglog` v0.11.3 and `debuglog().enabled` v14.9.0, the exit-code table.

## Runtime facts checked locally (Chapter 4.9, 2026-12-22, Node.js 26.14.0)

Run by `examples/4.9/probe-versions.sh` (two runs, identical; Linux x86_64, uid 0):
`node -v` v26.14.0, typescript 6.0.3, `@types/node` 26.6.6, tsx 4.23.15,
`os.availableParallelism()` 4, `os.cpus().length` 4, `nproc` 4, `process.platform`
`linux`. `grep -rc timedOut` over `node_modules/@types/node/*.d.ts` summed to 0:
`@types/node` 26.6.6 does not declare `subprocess.timedOut`. `autocannon` 9.0.0 is the
Part plan's row (not installed here, not a dependency).

Docs rows re-read 2026-12-22 from the full v26.x `.json` pages (`child_process`,
`cluster`, `os`, `deprecations`) by `examples/4.9/probe-docs.sh` (two runs, identical):

- `child_process`, `cluster` and `os` are Stability 2 (Stable) as modules.
- `subprocess.timedOut` added v26.14.0. `subprocess[Symbol.dispose]` added v20.5.0 and
  v18.18.0, no longer experimental v24.2.0. `'spawn'` event added v15.1.0 and v14.17.0.
- `signal` (AbortSignal support) changed-entry: `exec` v15.4.0, `execFile` v15.4.0 and
  v14.17.0, `spawn` v15.5.0 and v14.17.0, `fork` v15.6.0 and v14.17.0. `timeout` for
  `spawn` and `fork` v15.13.0 and v14.18.0. `killSignal` for AbortSignal v15.11.0 and
  v14.18.0 (`spawn`, `fork`). The `serialization` option v13.2.0 and v12.16.0 (advanced
  serialization section added v13.2.0 and v12.16.0).
- `import.meta.main` (`esm` page): added v24.2.0 and v22.18.0, stability 1 (Early
  development); used by `acme-orders/server/bin/load.mts` (Section 4.9.12). Re-read by
  the fix pass after the chapter review (`probe-docs.sh` now fetches the `esm` page).
- `execFile` `signal`: "similar to calling .kill() on the child process except the error
  passed to the callback will be an AbortError"; `execFile` `killSignal` has no
  description; `spawn` `killSignal` applies to "timeout or abort signal"
  (`examples/4.9/abort-docs-output.txt`, `probe-limits.sh`). The `worker_threads` page
  lists a `net.Server` (TCP only, in `transferList`) among transferable values and
  says a transfer moves the listening socket; it gives no version for it
  (`examples/4.9/thread-docs-output.txt`).
- DEP0190 (`args` with `shell`): documentation-only v23.11.0 and v22.15.0, runtime
  v24.0.0. DEP0209 (AbortSignal to dispose of resources): documentation-only v26.8.2.
- `cluster.isMaster` and `setupMaster` deprecated v16.0.0 (Stability 0); `isPrimary` and
  `setupPrimary` added v16.0.0; `cluster.schedulingPolicy` added v0.11.2.
  `os.availableParallelism()` added v19.4.0 and v18.14.0.
- Quoted sentences found in the page text: `exec` "Never pass unsanitized user input to
  this function."; `kill` "On Linux, child processes of child processes will not be
  terminated when attempting to kill their parent"; cluster "Node.js does not provide
  routing logic"; the round-robin policy is the default "on all platforms except Windows".

Taken from the chapter plan, not re-read by the 4.9.1 writer (the sections that teach
them re-read before quoting): `net.BoundSocket` can be sent v26.10.0, the libuv
`uv_available_parallelism` page (blocked by the egress proxy), Node.js 26.15.1 behaviour.

## Runtime facts checked locally (Chapter 4.10, 2026-12-23, Node.js 26.14.0)

Run by `examples/4.10/probe-versions.sh` (two runs, identical; Linux x86_64, uid 0):
`node -v` v26.14.0, typescript 6.0.3, `@types/node` 26.6.6, tsx 4.23.15 (`npm test`
only), `nproc` 4, `process.platform` `linux`, `typeof require("node:v8").startCpuProfile`
`function`. `@types/node` 26.6.6 mentions `startCpuProfile` twice in `v8.d.ts`. The sandbox
sets `NODE_OPTIONS=--use-openssl-ca --max-old-space-size=8192`: probes that measure memory
run under `env -u NODE_OPTIONS`. `clinic` 13.0.0, `0x` 6.0.0 and Chrome DevTools are the
Part plan's rows: considered, not used, nothing installed.

Docs rows re-read 2026-12-23 from the v26.x `.json` pages (`v8`, `inspector`, `cli`,
`perf_hooks`, `process`, `report`) by `examples/4.10/probe-docs.sh` (two runs,
identical):

- `v8.startCpuProfile` added v25.0.0 and v24.12.0. `v8.startHeapProfile` added v26.1.0
  (the entry carries no stability value in the JSON; the chapter plan's "Stability 1" did
  not reproduce here). `v8.setHeapProfileNearHeapLimit` added v26.9.0, Stability 1.
- `v8.setHeapSnapshotNearHeapLimit` added v18.10.0 and v16.18.0, stable v24.0.0 and
  v22.17.0. `v8.queryObjects` added v22.0.0 and v20.13.0, no longer experimental v25.4.0
  and v24.13.1 (1.9.3: it still warns on 26.14.0). `v8.GCProfiler` added v19.6.0 and
  v18.15.0.
- `inspector` is Stability 2; its Promises API (`node:inspector/promises`) is Stability
  1 (added v19.0.0).
- `--heapsnapshot-near-heap-limit` added v15.1.0 and v14.18.0, no longer experimental
  v25.4.0, v24.13.1 and v22.22.1. `--heapsnapshot-signal` added v12.0.0.
  `--report-exclude-env` added v23.3.0 and v22.13.0. `--disable-sigusr1` added v23.7.0
  and v22.14.0, no longer experimental v24.8.0 and v22.20.0. `--process-timeout` and
  `--report-on-process-timeout` added v26.11.0, Stability 1.1.
  `--max-old-space-size-percentage` has no version in the docs entry.
- `performance.timerify` added v8.5.0; the `perf_hooks.timerify` alias v25.2.0 and
  v24.12.0. `process.getActiveResourcesInfo()` added v17.3.0 and v16.14.0, stable v24.0.0
  and v22.16.0. `process.availableMemory()` added v22.0.0 and v20.13.0, stable v24.0.0
  and v22.16.0. The diagnostic report page is Stability 2.

Taken from the chapter plan, not re-read by the 4.10.1 writer (the sections that teach
them re-read before quoting): `process.memoryUsage.rss()` v15.6.0, `--cpu-prof` and
`--heap-prof` stability versions, `diagnostics_channel.tracingChannel` stable v26.8.0,
report version 5, the heap snapshot schema being undocumented, Node.js 26.15.1 behaviour.

## Runtime facts checked locally (Chapter 4.11, 2026-12-23, Node.js 26.14.0, Docker 29.9.3)

Run by `examples/4.11/probe-versions.sh` (two runs, identical; Linux x86_64, uid 0,
4 CPUs): `node -v` v26.14.0, typescript 6.0.3, `@types/node` 26.6.6, tsx 4.23.15 (`npm
test` only). The sandbox sets `NODE_OPTIONS=--use-openssl-ca --max-old-space-size=8192`;
a container does not inherit it, and a host probe that measures a heap limit runs under
`env -u NODE_OPTIONS`.

Docker, from a private `dockerd` that the probe started itself (socket and pidfile in
`/tmp/dk311`, the data root of the Chapter 3.11 probes; no daemon answered before) and
stopped by the pid in its pidfile (`pgrep` then found no `dockerd` and no `containerd`;
`docker ps -a -q` listed no container):

- `docker version --format ...`: client 29.9.3 (API 1.56), server 29.9.3 (API 1.56).
- `docker info`: Storage Driver `overlayfs`, Cgroup Driver `cgroupfs`, **Cgroup Version
  1**, Init Binary `docker-init`. The sandbox is cgroup v1: a number that depends on it
  says so where it is quoted (Sections 4.11.7 and 4.11.8).
- `docker image inspect --format '{{index .RepoDigests 0}}' node:26.14.0-bookworm-slim`
  printed `node@sha256:c54438ba7af5c051f986abcbd084d07111a0c442343f3c27941806a4dddcb57c`,
  the digest of the Chapter 3.11 row; `docker run --rm` of that image printed `v26.14.0`.
  The floating `node:26-bookworm-slim` is a different image: the book pins the full tag.
- `docker stop` waits ten seconds by default before it kills: observed in the plan's
  probe (a process that ignored SIGTERM ended after 10.16 s with exit code 137), to be
  re-run and saved by Section 4.11.7; not claimed from the docs (docs.docker.com is
  blocked here).

Docs rows re-read 2026-12-23 from the v26.x `.json` pages (`process`, `http`, `cli`,
`cluster`, `os`) by `examples/4.11/probe-docs.sh` (two runs, identical). The script
prefers a method or property over an event of the same name:

- `server.close()` added v0.1.90, changed v19.0.0 ("closes idle connections before
  returning"). `server.closeIdleConnections()` and `server.closeAllConnections()` added
  v18.2.0. `server.keepAliveTimeout` added v8.0.0; `server.requestTimeout` added
  v14.11.0, default 300 s since v18.0.0.
- `process.exit()` and `process.exitCode` added v0.1.13 and v0.11.8, changed v20.0.0
  (a number, or a string that is an integer); `process.kill()` added v0.0.6. The
  "Signal events" and "Exit codes" entries carry no version data.
- `process.constrainedMemory()` added v19.6.0 and v18.15.0, return value aligned with
  `uv_get_constrained_memory` v22.0.0 and v20.13.0, stable v24.0.0 and v22.16.0.
  `process.availableMemory()` added v22.0.0 and v20.13.0, stable v24.0.0 and v22.16.0.
- `--max-old-space-size-percentage` has no version or stability data in the docs entry.
  `--disable-sigusr1` added v23.7.0 and v22.14.0, stable v24.8.0 and v22.20.0.
  `--process-timeout` added v26.11.0, Stability 1.1; `--watch-kill-signal` added
  v24.4.0 and v22.18.0, Stability 1.1 (named, not used).
- `worker.disconnect()` added v0.7.7 (returns the worker since v7.3.0);
  `worker.exitedAfterDisconnect` added v6.0.0; `worker.kill()` added v0.9.12;
  `cluster.disconnect()` added v0.7.7. `os.totalmem()` and `os.freemem()` added v0.3.3.

Taken from the chapter plan, not re-read by the 4.11.1 writer (the sections that teach
them re-read before quoting): Kubernetes field names (kubernetes.io is blocked here,
the YAML is parsed for syntax and not run), `HEALTHCHECK` options, `process.finalization`
(Stability 1.2), Next.js 16.4.6's SIGTERM handler, Node.js 26.15.1 behaviour.

## Part 05 tooling (checked 2026-12-29, npm registry; docs sites not reachable)

`docs.nestjs.com` and `expressjs.com` answered 403 through the proxy on 2026-12-29;
versions below come from `npm view`, from the packages' own manifests and typings read
in a temporary folder, and (Express) from `raw.githubusercontent.com/expressjs/express`.
A fact from a documentation page is "recalled, verify" in the chapters. Chapter plans
re-run the facts they use. Packages are added to a `package.json` only at the chapter
that first runs them (course/plans/part-05.md section 9).

| Tool | Pinned | Notes | Source command |
| --- | --- | --- | --- |
| Express | 5.3.0 | `latest` (published 2026-10-09); `latest-4` is 4.22.3; engines node >=18; GitHub master package.json says 5.3.0. Runs under Node type stripping; with `@types/express` 5.0.6 it type-checks under the repository tsconfig (probe 2026-12-29) | `npm view express dist-tags`; raw.githubusercontent.com/expressjs/express/master/package.json |
| @types/express | 5.0.6 | latest (modified 2026-10-04) | `npm view @types/express version` |
| Express 5.3.0 resolved dependencies | `router` 2.3.0, `path-to-regexp` 8.4.2, `body-parser` 2.4.0, `finalhandler` 2.1.1, `qs` 6.17.2, `send` 1.2.1, `serve-static` 2.2.1, `@types/express-serve-static-core` 5.1.5 | resolved by `npm install express@5.3.0 @types/express@5.0.6` on 2026-12-29, not pinned (lockfiles are git-ignored); Express 5.3.0 requires `router ^2.2.0` and `router` 2.3.0 is the first with `listRoutes()` (Section 5.1.10 checks `typeof app.router.listRoutes`) | `examples/5.1/probe-versions.sh` (output saved, two equal runs)
| Express 4.22.3, comparison only | 4.22.3 | npm `latest-4`; installed only in a temporary folder by Section 5.1.9, never in the repository | `npm view express dist-tags` (`examples/5.1/probe-versions.sh`)
| @nestjs/common, @nestjs/core, @nestjs/platform-express, @nestjs/testing, @nestjs/microservices | 12.8.0 | `"type": "module"` (ESM only), `engines.node >= 20`; `@nestjs/platform-express` depends on `express` 5.3.0; `@nestjs/common` has `StandardSchemaValidationPipe`; `@nestjs/core` depends on `@standard-schema/spec` 1.1.0; 12.8.0 published 2026-12-29 (12.7.6: 2026-12-22); dist-tags: legacy 11.2.16 | `npm view @nestjs/core@12.8.0 peerDependencies dependencies engines type` |
| reflect-metadata, rxjs | 0.2.2, 7.8.2 | Nest peers `^0.1.12 \|\| ^0.2.0`, `^7.1.0` | `npm view reflect-metadata version` |
| @nestjs/config | 12.1.2 | peers @nestjs/common ^11 or ^12, rxjs ^7.1.0; dependencies `dotenv` 18.0.10, `dotenv-expand` 13.0.0, `es-toolkit` 1.53.2, `@standard-schema/spec` 1.1.0; `"type": "module"`; `ConfigModule.forRoot` returns a `Promise<DynamicModule>`; options (read from the shipped typings and run, 2026-12-30): `isGlobal`, `ignoreEnvFile`, `envFilePath`, `validate`, `validationSchema` (a Standard Schema such as Zod; not together with `validate`), `validatePredefined`, `skipProcessEnv`, `load`, `expandVariables`, `override`, `cache`; root devDependencies (exact, added by the Chapter 5.6 plan) for `examples/5.6/`, and an exact dependency of `acme-orders` added by 5.6 Lab A | `npm view @nestjs/config@12.1.2 peerDependencies dependencies`; `examples/5.6/plan-probes/00-versions-output.txt` |
| nestjs-cls | 7.1.0 | named only (peers `@nestjs/core` and `@nestjs/common` `>= 10 < 13`, `rxjs >= 7`); installed in a temporary folder by `examples/5.6/plan-probes/run-probes.sh` and run once (`ClsModule.forRoot` with a mounted middleware: 30 concurrent requests each saw their own value; AsyncLocalStorage is used in `cjs/lib/cls-service.globals.js`); never a dependency of the repository | `npm view nestjs-cls@7.1.0 peerDependencies` |
| @nestjs/schedule, @nestjs/event-emitter | 12.0.5, 12.0.4 | peers @nestjs/core and common `^11 \|\| ^12`; node `>=20.19.0`; both ESM; `@nestjs/schedule` depends on `cron` exactly **4.4.0** (`cron` latest is 5.0.1), `@nestjs/event-emitter` on `eventemitter2` 6.4.9; `@OnEvent` options `prependListener`, `suppressErrors`, `priority`; docs.nestjs.com is blocked ("recalled, verify") | `examples/5.8/plan-probes/01-registry-output.txt`, `02-schedule-output.txt`, `04-events-output.txt` |
| @nestjs/bullmq, bullmq, ioredis | 12.1.0, **6.9.11** (published 2026-12-30; the earlier row said 6.9.7), 6.2.0 | examples only (needs Redis); bullmq is CommonJS, its peers `pg`, `redis`, `ioredis` (>=5) and `bullmq-otel` are all optional, `ioredis` is loaded lazily and must be installed; Redis minimum 5.0.0, recommended 6.2.0 (read from `bullmq/dist`); local `redis-server` 7.0.15; a custom jobId cannot contain `:` | `examples/5.8/plan-probes/01-registry-output.txt`, `05-bullmq-output.txt`, `06-nest-bullmq-output.txt` |
| @nestjs/terminus | 12.2.1 | peers @nestjs/core and common ^11 or ^12; ORM and axios peers | `npm view @nestjs/terminus@12.2.1 peerDependencies` |
| @nestjs/microservices (Chapter 5.9) | 12.8.0 (npm `latest`, re-verified 2026-12-31) | `"type": "module"`; dependencies `tslib` 2.9.1 and `iterare` 1.2.1 only; **no `engines` field**; peers `@nestjs/core` and `@nestjs/common` `^12.0.0`, `rxjs` `^7.1.0`, `reflect-metadata`; every transport library is an **optional** peer (`ioredis`, `kafkajs`, `mqtt`, `amqplib`, `amqp-connection-manager`, `@nats-io/transport-node`, `@grpc/grpc-js`, `@nestjs/websockets`, all `*`); `Transport` enum: TCP 0, REDIS 1, NATS 2, MQTT 3, GRPC 4, RMQ 5, KAFKA 6; **TCP defaults to host `localhost`, port 3000** (read from `constants.js`: a service started with no options takes port 3000); TCP wire: `<length>#<JSON>` (delimiter `#` in `helpers/json-socket.js`); typings 12.8.0 include `ClientProxy.setOnDispatchHook`, `INestMicroservice.registerPreRequestHook`, `Server.setOnProcessingStartHook` and the TCP options `gracefulShutdown`, `gracePeriod`, `maxConcurrentMessages`, `maxBufferSize`; `NestHybridApplicationOptions` has `inheritAppConfig` and `deferInitialization`; root devDependencies (exact) for `examples/5.9/`, an exact **devDependency** of `acme-orders` added by 5.9 Lab A (D397; D372 had said dependency), **moved to `dependencies` by 5.10 Lab B** (D439, D460: `api-nest/src` imports it, and `npm ci --omit=dev` installed it only by an accident of peer resolution); docs.nestjs.com (microservices pages), redis.io and npmjs.com are blocked ("recalled, verify") | `examples/5.9/plan-probes/01-registry-output.txt` through `10-reading-output.txt` |
| Other transport libraries, named only (Chapter 5.9) | kafkajs 2.2.4, mqtt 5.18.1, amqplib 2.4.5, @nats-io/transport-node 3.5.0, @grpc/grpc-js 1.14.7 | latest on the registry 2026-12-31; never installed in the repository; `ioredis` 6.2.0 is the only one run (Redis transport, throwaway `redis-server` 7.0.15) | `examples/5.9/plan-probes/01-registry-output.txt` |
| @nestjs/platform-fastify, fastify (Chapter 5.10) | 12.8.0, 5.12.10 (re-verified 2027-01-01) | exact devDependencies of `acme-orders` (Lab B) and root devDependencies for `examples/5.10/`; platform-fastify depends on `fastify` 5.12.10, `@fastify/cors`, `@fastify/formbody`, `@fastify/middie`, `find-my-way`, `light-my-request`; peers core and common `^12.0.0`, optional `@fastify/static` `^10.1.10`, `@fastify/multipart` `^10.1.0`; fastify has 15 runtime dependencies | `npm view @nestjs/platform-fastify@12.8.0 dependencies` (`examples/5.10/plan-probes/01-registry-output.txt`) |
| @nestjs/terminus (Chapter 5.10) | 12.2.1 (re-verified 2027-01-01) | `"type": "module"`, `engines.node` `^20.19.0 \|\| ^22.12.0 \|\| >=24.0.0`, no dependencies, 14 optional peers; `TerminusModule.forRoot` options `errorLogStyle`, `logger`, `gracefulShutdownTimeoutMs` (default 0, slept only on `SIGTERM`); exports `HealthIndicatorService` and **not** the legacy `HealthIndicator` or `HealthCheckError`; a dependency of `acme-orders` from Lab A | `npm view @nestjs/terminus@12.2.1 engines` |
| Nest 11 line, for the upgrade section (Chapter 5.10) | `@nestjs/core` 11.2.16 (`legacy`), `next` 12.0.0-alpha.7 | CommonJS against 12's ESM; `engines.node >= 20` in both; `@nestjs/platform-express` 11.2.16 depends on `express` 5.2.1 (12.8.0: 5.3.0); `@nestjs/cli` 12.1.0 `typescript` `~6.0.2`; `@nestjs/schematics` 12.1.0 `engines.node` `^22.22.3 \|\| ^24.15.0 \|\| >=26.0.0`; TypeScript `latest` 7.1.2, pin 6.0.3 kept | `npm view @nestjs/core dist-tags` (`examples/5.10/plan-probes/10-upgrade-output.txt`) |
| SWC, Hono, logging and observability packages, named (Chapter 5.10) | `@swc/core` 1.16.32, `@swc/cli` 0.8.2, `hono` 5.0.7 (`engines.node >=22.12.0`, no dependencies), `@hono/node-server` 2.2.0, `nestjs-pino` 5.3.2, `pino` 10.4.0, `@nestjs/observe` 0.3.32, `@opentelemetry/sdk-node` 0.303.0, `@opentelemetry/instrumentation-nestjs-core` 0.74.0 | registry latest 2027-01-01; `@swc/core` and `hono` run once in a scratch folder (P9, P11), `hono` becomes a root devDependency with 5.10.10; the others are never installed in the repository | `npm view <name> version` (`examples/5.10/plan-probes/10-upgrade-output.txt`, `11-choose-output.txt`) |
| class-validator, class-transformer | 0.15.1, 0.5.1 | `class-transformer` 0.5.1 published 2021-11-22, no release since (maintenance fact for 5.4; the registry's `modified` 2022-12-09 is not a release date, D132); class-validator 0.15.1 published 2026-02-26; both are optional peers of @nestjs/common; root devDependencies, examples only (`--save-exact`, D130) | `npm view class-transformer time --json` |
| @nestjs/mapped-types | 12.0.2 | root devDependencies, examples only (D130); run once in 5.4.8 (`PartialType`, `OmitType`) | `npm view @nestjs/mapped-types version` |
| Named, not installed | see course/plans/part-05.md section 8 | @nestjs/swagger 12.2.0, @nestjs/passport 12.0.3, @nestjs/jwt 12.0.6, passport 0.7.0, passport-jwt 4.0.1, jsonwebtoken 9.0.3, @nestjs/throttler 6.8.0, @nestjs/cqrs 12.2.0, @nestjs/typeorm 12.0.4 (peers Nest `^10 \|\| ^11 \|\| ^12`, typeorm `^0.3.0 \|\| ^1.0.0-dev`), typeorm 1.1.4, @nestjs/mongoose 12.0.3 (peers Nest `^11 \|\| ^12`, mongoose `^7 \|\| ^8 \|\| ^9`), mongoose 9.14.2, prisma 7.10.1 with @prisma/client 7.10.1 (the pair the 5.7 plan could verify: `prisma` `latest` is 8.0.1 but `@prisma/client@8.0.1` does not exist, E404, and `@prisma/client` `latest` is 7.10.1; the book names Prisma without claiming a pairing of 8), drizzle-orm 0.45.4 (no `node:sqlite` driver among its exports), nestjs-cls 7.1.0, nestjs-zod 5.6.0, nestjs-pino 5.3.2, helmet 9.0.0, cors 2.8.6, supertest 7.3.2, express-rate-limit 8.7.6 | `npm view <name> version` |
| `node:sqlite` | Node 26.14.0 | no flag, no warning (also with `--pending-deprecation`), SQLite 3.54.1 (`process.versions.sqlite`); Stability 1.2 release candidate (nodejs.org `docs/v26.14.0/api/sqlite.md`, status 200, read 2026-12-30); the class is now `Database` and `DatabaseSync` is a deprecated alias (DEP0210, documentation-only since v26.11.0; `StatementSync` is DEP0211): both names are the same object at run time, but `@types/node` 26.6.6 declares only `DatabaseSync` and `StatementSync`, so type-checked code imports those; defaults read from the same page: foreign key constraints on (also seen in a run), `timeout` 0, `allowBareNamedParameters` true, `defensive` true | `examples/5.7/plan-probes/01-sqlite-basics-output.txt`, `05-types-database-output.txt`, `07-reading-output.txt` |
| Redis server | 7.0.15 | local `/usr/bin/redis-server`; 5.8 and 5.9 examples only; Part 06 owns Redis | `redis-server --version` |
| PostgreSQL | 16.15 client and server binaries present locally | not used in Part 05 (the pin is 18, Part 06) | `psql --version` |
