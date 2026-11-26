// file: acme-orders/web/src/ui/tokens.test.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { contrastRatio } from "./contrast.ts";

type Tokens = Map<string, string>;

// tokens.css as text: light declarations first, the dark-mode block last.
const css = readFileSync(new URL("./tokens.css", import.meta.url), "utf8");
const [lightPart = "", darkPart = ""] = css.split("@media (prefers-color-scheme: dark)");

function declarations(text: string): Tokens {
  const found = text.matchAll(/(--[\w-]+):\s*([^;]+);/g);
  return new Map(Array.from(found, ([, name = "", value = ""]) => [name, value.trim()]));
}

const light = declarations(lightPart);
const dark = new Map([...light, ...declarations(darkPart)]); // dark overrides light

// Follows var(--x) chains: --color-text -> var(--gray-900) -> #111827.
function resolve(tokens: Tokens, name: string): string {
  const value = tokens.get(name);
  if (value === undefined) throw new Error(`no token ${name}`);
  const reference = /^var\((--[\w-]+)\)$/.exec(value);
  return reference?.[1] === undefined ? value : resolve(tokens, reference[1]);
}

// [foreground, background, minimum]: 4.5 for text (WCAG 1.4.3), 3 for the focus ring
// and input borders (WCAG 1.4.11).
const pairs = [
  ["--color-text", "--color-surface", 4.5],
  ["--color-muted-text", "--color-surface", 4.5],
  ["--color-error-text", "--color-surface", 4.5],
  ["--color-action-text", "--color-action-bg", 4.5],
  ["--color-danger-text", "--color-danger-bg", 4.5],
  ["--color-focus-ring", "--color-surface", 3],
  ["--color-border", "--color-surface", 3],
] as const;

for (const [theme, tokens] of [["light", light], ["dark", dark]] as const) {
  test(`every ${theme} colour pair meets its WCAG minimum`, () => {
    for (const [front, back, minimum] of pairs) {
      const ratio = contrastRatio(resolve(tokens, front), resolve(tokens, back));
      const shown = ratio.toFixed(2); // for the message only: the check is unrounded
      assert.ok(ratio >= minimum, `${front} on ${back}: ${shown} < ${minimum}`);
    }
  });
}
