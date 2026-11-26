// file: examples/2.11/solutions/ex-token-gate.mts
// Usage: node examples/2.11/solutions/ex-token-gate.mts <tokens.css>
// Exit code 1 if any declared pair is below its WCAG minimum, so CI fails the build.
import { readFileSync } from "node:fs";
import { contrastRatio } from "../contrast.ts";

const file = process.argv[2];
if (file === undefined) throw new Error("usage: ex-token-gate.mts <tokens.css>");
const DECLARATION = /(--[\w-]+):\s*([^;]+);/g;
const tokens = new Map(
  Array.from(readFileSync(file, "utf8").matchAll(DECLARATION), (m) => [
    m[1]!,
    m[2]!.trim(),
  ]),
);

// Follow var(--x) references until a literal value is reached.
function resolve(name: string): string {
  const value = tokens.get(name);
  if (value === undefined) throw new Error(`unknown token ${name}`);
  const ref = /^var\((--[\w-]+)\)$/.exec(value);
  return ref === null ? value : resolve(ref[1]!);
}

// [foreground, background, minimum]: body text needs 4.5:1 (SC 1.4.3).
const PAIRS: [string, string, number][] = [
  ["--color-text", "--color-surface", 4.5],
  ["--color-muted-text", "--color-surface", 4.5],
];

let failed = 0;
for (const [fg, bg, min] of PAIRS) {
  const ratio = contrastRatio(resolve(fg), resolve(bg));
  if (ratio >= min) continue; // compare the unrounded ratio
  failed += 1;
  console.log(`FAIL ${fg} on ${bg} ${ratio.toFixed(2)}:1 < ${min}`);
}
if (failed === 0) console.log("all pairs pass");
else process.exitCode = 1;
