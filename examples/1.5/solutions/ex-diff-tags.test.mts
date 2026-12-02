// file: examples/1.5/solutions/ex-diff-tags.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { diffTags } from "./ex-diff-tags.mts";

interface Case {
  readonly name: string;
  readonly before: readonly string[];
  readonly after: readonly string[];
  readonly added: readonly string[];
  readonly removed: readonly string[];
  readonly kept: readonly string[];
}

// A table test: one test body, looped over rows of inputs and expected results
const cases: readonly Case[] = [
  {
    name: "one tag added, one removed",
    before: ["gift", "sale"],
    after: ["sale", "rush"],
    added: ["rush"],
    removed: ["gift"],
    kept: ["sale"],
  },
  { name: "no change", before: ["sale"], after: ["sale"], added: [], removed: [],
    kept: ["sale"] },
  { name: "all tags new", before: [], after: ["gift", "rush"], added: ["gift", "rush"],
    removed: [], kept: [] },
  { name: "all tags gone", before: ["gift"], after: [], added: [], removed: ["gift"],
    kept: [] },
];

for (const c of cases) {
  test(c.name, () => {
    const before = new Set(c.before);
    const diff = diffTags(before, new Set(c.after));
    assert.deepEqual(diff.added, new Set(c.added));
    assert.deepEqual(diff.removed, new Set(c.removed));
    assert.deepEqual(diff.kept, new Set(c.kept));
    assert.deepEqual(before, new Set(c.before)); // the input is unchanged
  });
}
