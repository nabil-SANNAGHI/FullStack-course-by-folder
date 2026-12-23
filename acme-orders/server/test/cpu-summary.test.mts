// file: acme-orders/server/test/cpu-summary.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { foldedStacks, summariseProfile } from "../src/diag/cpu-summary.mts";
import type { CpuNode, CpuProfile } from "../src/diag/cpu-summary.mts";

const node = (
  id: number,
  functionName: string,
  children: number[] = [],
  hits = 0, // what a real profile also holds: a count of samples, not a time
): CpuNode => ({ id, callFrame: { functionName }, children, hitCount: hits });
const rows = (profile: CpuProfile) =>
  new Map(summariseProfile(profile).map((r) => [r.name, r]));

test("a parent's total holds its child's time; a recursive call counts once", () => {
  // main calls checksum, which calls itself. Each sample owns the gap after it, so the
  // last sample owns nothing: node 4 has 1000, node 3 has 100, main has 100.
  const profile: CpuProfile = {
    nodes: [node(1, "(root)", [2]), node(2, "main", [3], 1), node(3, "checksum", [4], 1),
      node(4, "checksum", [], 2)],
    samples: [4, 3, 2, 4],
    timeDeltas: [100, 1000, 100, 100],
  };
  const table = rows(profile);
  assert.deepEqual(table.get("checksum"), { name: "checksum", self: 1100, total: 1100 });
  assert.deepEqual(table.get("main"), { name: "main", self: 100, total: 1200 });
  assert.deepEqual(table.get("(root)"), { name: "(root)", self: 0, total: 1200 });
});

test("time is weighted by the gaps, not by the number of samples", () => {
  const profile: CpuProfile = {
    nodes: [node(1, "(root)", [2, 3, 4, 99]), node(2, "quick", [], 2), // 99 is missing
      node(3, "slow", [], 2),
      node(4, "")],
    samples: [2, 2, 3, 3, 4, 2], // the last sample has no gap after it
    timeDeltas: [7_000, 10, 10, 5_000, 10, 3], // the first gap is before the profile
  };
  const table = rows(profile);
  assert.equal(table.get("quick")?.self, 10 + 10); // 3 hits, 20 microseconds
  assert.equal(table.get("slow")?.self, 5_000 + 10); // 2 hits, 5,010 microseconds
  assert.equal(table.get("(anonymous)")?.self, 3); // a function with no name
  assert.equal(summariseProfile(profile)[0]?.name, "slow"); // sorted by self time
});

test("folded stacks name each path once; a function under two parents sums", () => {
  // parseA holds two leaf nodes (two lines of one file), so its stack appears twice.
  const profile: CpuProfile = {
    nodes: [node(1, "(root)", [2, 3]), node(2, "parseA", [4, 6]), node(3, "parseB", [5]),
      node(4, "leaf"), node(5, "leaf"), node(6, "leaf")],
    samples: [4, 4, 5, 1, 6, 2],
    timeDeltas: [0, 30, 40, 50, 60, 70],
  };
  // The root's own 60 has no function above it: no line. parseA's own time is 0.
  assert.deepEqual(foldedStacks(profile), ["parseA;leaf 140", "parseB;leaf 50"]);
  const table = rows(profile);
  assert.equal(table.get("leaf")?.self, 190); // 140 under parseA, 50 under parseB
  assert.equal(table.get("leaf")?.total, 190); // three nodes, none inside another
  assert.equal(table.get("parseA")?.total, 140);
  assert.deepEqual(summariseProfile(profile).map((r) => r.name),
    ["leaf", "(root)", "parseA", "parseB"]); // by self time, then by name
});
