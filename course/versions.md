# Pinned Versions

Verified on 2026-11-17. Re-verify before writing any Part that depends on a version, and
log changes in course/decisions.md. Each chapter's "::: version" box copies the relevant
rows from this file.

| Tool | Pinned | Status on 2026-11-17 | Source |
| --- | --- | --- | --- |
| Node.js | 26.13.1 | Active LTS "Lithium" since 2026-10-28; maintenance from 2027-10-20; end of life 2029-04-30 | https://nodejs.org/dist/index.json, https://github.com/nodejs/Release |
| TypeScript | 6.0.3 | Latest 6.0 patch (2026-04-16). npm "latest" is 7.0.2; 7.1.0 is beta only | https://www.npmjs.com/package/typescript |
| @types/node | 26.6.6 | Latest 26.x | https://www.npmjs.com/package/@types/node |
| React / react-dom | 19.3.1 | 19.3 is the latest minor (19.3.0 released 2026-09-09) | https://react.dev/versions, https://www.npmjs.com/package/react |
| Next.js | 16.4.6 | Latest 16.x (16.4 is the latest minor) | https://www.npmjs.com/package/next |
| NestJS (@nestjs/core) | 12.5.1 | Latest 12.x | https://www.npmjs.com/package/@nestjs/core |
| NestJS CLI (@nestjs/cli) | 12.0.13 | Depends on "typescript": "~6.0.2" | https://www.npmjs.com/package/@nestjs/cli |
| typescript-eslint | 8.73.0 | Peer dependency "typescript": ">=4.8.4 <6.1.0" | https://www.npmjs.com/package/typescript-eslint |
| Vitest (Part 10) | 5.1.0 | Latest; re-verify when Part 10 starts | https://www.npmjs.com/package/vitest |
| PostgreSQL | 18 (18.7) | 18 is the newest GA major. 19 is at RC 2, not GA | https://www.postgresql.org/support/versioning/ |
| Pandoc (build only) | 3.14 | Installed locally | pandoc --version |

## TypeScript 6.0 vs 7.x

TypeScript 7.0 (the native Go-based compiler) shipped without a programmatic compiler
API. typescript-eslint and the NestJS CLI need that API, which is why their current
releases are pinned to TypeScript 6.0. TypeScript 7.1 introduces a new API (announced
as a beta on 2026-10-20), but 7.1 has no stable release yet and neither tool has
declared support for it. Decision: stay on 6.0.3. Revisit when 7.1 is stable and
typescript-eslint's peer range includes it.

Sources: https://devblogs.microsoft.com/typescript/announcing-typescript-7-1-beta/,
npm metadata for typescript-eslint and @nestjs/cli (above).

## Runtime facts checked locally (Node.js 26.13.1)

- `Temporal` is a global (typeof Temporal === "object").
- Type stripping is on by default (process.features.typescript === "strip").
- V8 version: 14.6.202.34-node.40.

## Not confirmed

- NestJS 12 support for TypeScript 7.1: no official statement found.
- The release date of TypeScript 7.1 stable: not announced in the sources checked.
- Next.js 16.4 release notes were not read; the version comes from the npm registry
  only. Read the Next.js blog before Part 03.
