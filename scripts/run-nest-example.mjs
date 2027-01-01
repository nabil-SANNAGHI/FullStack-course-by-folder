#!/usr/bin/env node
// file: scripts/run-nest-example.mjs
// Runs one Nest example: node scripts/run-nest-example.mjs examples/5.3/<file>.mts
// Node type stripping cannot run decorators (Section 5.3.3), so this compiles the
// Nest examples with tsc -p examples/tsconfig.nest.build.json into examples/dist (deleted
// first, so no stale file runs) and runs the compiled .mjs with the caller's stdio and
// exit code. Any further arguments go to the example.
import { spawnSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";

const [source, ...rest] = process.argv.slice(2);
if (source === undefined || !/^examples\/.+\.mts$/.test(source) || !existsSync(source)) {
  console.error("usage: node scripts/run-nest-example.mjs examples/<chapter>/<file>.mts");
  process.exit(2);
}
rmSync("examples/dist", { recursive: true, force: true });
const build = spawnSync("npx", ["tsc", "-p", "examples/tsconfig.nest.build.json"], {
  stdio: "inherit",
});
if (build.status !== 0) {
  console.error(`run-nest-example: tsc exited ${build.status}`);
  process.exit(build.status ?? 1);
}
const compiled = source.replace(/^examples\//, "examples/dist/").replace(/\.mts$/, ".mjs");
const run = spawnSync("node", ["--enable-source-maps", compiled, ...rest], {
  stdio: "inherit",
});
process.exit(run.status ?? 1);
