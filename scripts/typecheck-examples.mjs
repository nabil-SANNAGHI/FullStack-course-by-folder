#!/usr/bin/env node
// file: scripts/typecheck-examples.mjs
// Type-checks examples/ with three configs: tsconfig.json (Node .mts examples),
// tsconfig.react.json (React examples in examples/2.*) and tsconfig.nest.json (Nest
// examples with decorators, examples/5.3 to 5.8). A config with no matching
// files yet is skipped, so the command passes on a fresh checkout.
import { spawnSync } from "node:child_process";
import { globSync } from "node:fs";

const configs = [
  { file: "examples/tsconfig.json", pattern: "examples/!(2.*)/**/*.mts" },
  { file: "examples/tsconfig.react.json", pattern: "examples/2.*/**/*.{mts,ts,tsx}" },
  { file: "examples/tsconfig.nest.json", pattern: "examples/{5.3,5.4,5.5,5.6,5.7,5.8}/**/*.mts" },
];

let failed = false;
for (const { file, pattern } of configs) {
  if (globSync(pattern).length === 0) {
    console.log(`typecheck-examples: ${file}: no files yet, skipped`);
    continue;
  }
  const result = spawnSync("npx", ["tsc", "-p", file], { stdio: "inherit" });
  console.log(`typecheck-examples: ${file}: ${result.status === 0 ? "ok" : "failed"}`);
  if (result.status !== 0) failed = true;
}
if (failed) process.exitCode = 1;
