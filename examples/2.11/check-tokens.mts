// file: examples/2.11/check-tokens.mts
// Checks the semantic colour pairs in tokens.css against WCAG 2.2 contrast minimums,
// for the light theme and the dark override. Extra arguments `--name=#rrggbb` replace
// a token in both themes (for experiments). Exit code 1 if any pair fails.
import { readFileSync } from "node:fs";
import { contrastRatio } from "./contrast.ts";

const css = readFileSync("examples/2.11/tokens.css", "utf8");
const [lightCss = "", darkCss = ""] = css.split("@media (prefers-color-scheme: dark)");
const DECLARATION = /(--[\w-]+):\s*([^;]+);/g;
const read = (block: string) =>
  new Map(Array.from(block.matchAll(DECLARATION), (m) => [m[1]!, m[2]!.trim()]));

const overrides = process.argv.slice(2).map((arg) => arg.split("=") as [string, string]);
const light = new Map([...read(lightCss), ...overrides]);
const dark = new Map([...light, ...read(darkCss), ...overrides]); // dark wins, then CLI

// Follow var(--x) references until a literal value is reached.
function resolve(tokens: Map<string, string>, name: string): string {
  const value = tokens.get(name);
  if (value === undefined) throw new Error(`unknown token ${name}`);
  const ref = /^var\((--[\w-]+)\)$/.exec(value);
  return ref === null ? value : resolve(tokens, ref[1]!);
}

// [foreground, background, minimum]: 4.5 for text (SC 1.4.3), 3 for the focus
// indicator against the surface it sits on (SC 1.4.11).
const PAIRS: [string, string, number][] = [
  ["--color-text", "--color-surface", 4.5],
  ["--color-muted-text", "--color-surface", 4.5],
  ["--color-action-text", "--color-action-bg", 4.5],
  ["--color-danger-text", "--color-danger-bg", 4.5],
  ["--color-focus-ring", "--color-surface", 3],
];

let failed = 0;
for (const [theme, tokens] of [["light", light], ["dark", dark]] as const) {
  for (const [fg, bg, min] of PAIRS) {
    const ratio = contrastRatio(resolve(tokens, fg), resolve(tokens, bg));
    const ok = ratio >= min; // the check uses the unrounded ratio
    if (!ok) failed += 1;
    const shown = `${ratio.toFixed(2)}:1`.padStart(7);
    const verdict = ok ? "PASS" : "FAIL";
    console.log(`${theme.padEnd(5)} ${fg} on ${bg} ${shown} >= ${min} ${verdict}`);
  }
}
if (failed > 0) process.exitCode = 1;
