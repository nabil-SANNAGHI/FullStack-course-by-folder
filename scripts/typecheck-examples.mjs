#!/usr/bin/env node
// file: scripts/typecheck-examples.mjs
// Type-checks examples/ with both configs: tsconfig.json (Node .mts examples) and
// tsconfig.react.json (React examples in examples/2.*). A config with no matching
// files yet is skipped, so the command passes on a fresh checkout.
import { spawnSync } from "node:child_process";
import { globSync } from "node:fs";

const configs = [
  { file: "examples/tsconfig.json", pattern: "examples/!(2.*)/**/*.mts" },
  { file: "examples/tsconfig.react.json", pattern: "examples/2.*/**/*.{mts,ts,tsx}" },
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
