// file: examples/4.10/exercises/ex-folded/check-folded.mjs
// Usage (repository root): node examples/4.10/exercises/ex-folded/check-folded.mjs
// Solution: SOLUTION=1, same command (checks examples/4.10/solutions/ex-folded).
import { finish, load, test } from "../harness.mjs";

const { foldedLines } = await load(import.meta.dirname, "folded.mts");
// a leaf has no `children` property at all
const node = (id, functionName, children = []) => children.length === 0
  ? { id, callFrame: { functionName } }
  : { id, callFrame: { functionName }, children };
// (root) > main > handle > checksum, handle > parse (nodes 5 and 10: one path),
// main > (anonymous), main > wrapper > inner. `wrapper` has no samples of its own and
// lists a child id (99) that is no node; `idle` is not in the tree; the root has a
// sample, and `checksum` has three.
const nodes = [
  node(1, "(root)", [2]), node(2, "main", [3, 6, 8]), node(3, "handle", [4, 5, 10]),
  node(4, "checksum"), node(5, "parse"), node(6, ""), node(7, "idle"),
  node(8, "wrapper", [9, 99]), node(9, "inner"), node(10, "parse"),
];
const profile = {
  nodes,
  samples: [1, 4, 4, 5, 3, 4, 6, 6, 2, 9, 10, 4],
  timeDeltas: [100, 50, 1_000, 500, 200, 3_000, 40, 60, 700, 9, 11, 5],
};
const lines = foldedLines(profile);

test("the exact lines, in text order", JSON.stringify(lines) === JSON.stringify([
  "main 9",
  "main;(anonymous) 760",
  "main;handle 3000",
  "main;handle;checksum 1540",
  "main;handle;parse 205",
  "main;wrapper;inner 11",
]));
test("(root) is in no line", lines.every((l) => !l.includes("(root)")));
test("a node with no samples has no line", lines.every((l) => !l.includes("idle")));
test("the last sample is charged 0, not the gap before it",
  foldedLines({ nodes, samples: [4], timeDeltas: [5_000] }).length === 0);
test("a profile of only the root is empty",
  foldedLines({ nodes: [node(1, "(root)")], samples: [1, 1], timeDeltas: [1, 1] })
  .length === 0 && foldedLines({ nodes: [], samples: [], timeDeltas: [] }).length === 0);
test("the weights add up to the gaps charged outside the root: 5,525",
  lines.reduce((sum, l) => sum + Number(l.slice(l.lastIndexOf(" ") + 1)), 0) === 5_525);
finish("exact folded lines: root left out, gap after the sample, sorted",
  "foldedLines: a sample is charged the gap after it; sum, sort, no (root)");
