// file: acme-orders/server/test/heap-summary.test.mts
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { getHeapStatistics, writeHeapSnapshot } from "node:v8";
import {
  diffSnapshots,
  parseSnapshot,
  readSnapshot,
  SnapshotLayoutError,
  summariseSnapshot,
} from "../src/diag/heap-summary.mts";
import type { Row } from "../src/diag/heap-summary.mts";
import { QuoteRecord } from "./fixtures/leaky-handlers.mts";

const limit = { timeout: 30_000 };
const EDGES =
  ["context", "element", "property", "internal", "hidden", "shortcut", "weak"];
// V8's node types, in its order.
const TYPES = ["hidden", "array", "string", "object", "code", "closure", "regexp",
  "number", "native", "synthetic", "concatenated string", "sliced string", "symbol",
  "bigint", "object shape"];
const LAYOUT = {
  node_fields: ["type", "name", "id", "self_size", "edge_count", "detachedness"],
  edge_fields: ["type", "name_or_index", "to_node"],
  node_types: [TYPES],
  edge_types: [EDGES],
};

interface Item {
  readonly name: string;
  readonly size: number;
  readonly type?: string; // one of TYPES; "object" when left out
  readonly to?: ReadonlyArray<readonly [edge: string, target: number]>;
}

// A snapshot in V8's layout: six numbers for each node, three for each edge, and node
// targets counted in numbers (a node number times six), as the real file does.
function build(items: readonly Item[], layout: object = LAYOUT): unknown {
  const nodes: number[] = [];
  const edges: number[] = [];
  items.forEach((item, i) => {
    const to = item.to ?? [];
    nodes.push(TYPES.indexOf(item.type ?? "object"), i, i, item.size, to.length, 0);
    for (const [edge, target] of to) edges.push(EDGES.indexOf(edge), 0, target * 6);
  });
  return { snapshot: { meta: layout }, nodes, edges, strings: items.map((i) => i.name) };
}

// root -> Order(1), Cart(2), a closure and a code object, an unnamed object, Order(12);
// Order -> Line(3), Shared(4), Order(5), weakly Weak(6); Cart -> Shared, and by a
// shortcut Short(7); Line -> a string holding a fake token.
const GRAPH: Item[] = [
  { name: "", size: 1, type: "synthetic",
    to: [1, 2, 9, 10, 11, 12].map((target) => ["property", target] as const) },
  { name: "Order", size: 10,
    to: [["property", 3], ["property", 4], ["property", 5], ["weak", 6]] },
  { name: "Cart", size: 20, to: [["property", 4], ["shortcut", 7]] },
  { name: "Line", size: 5, to: [["property", 8]] },
  { name: "Shared", size: 100 },
  { name: "Order", size: 2 }, // inside the first Order
  { name: "Weak", size: 7 },
  { name: "Short", size: 3 },
  { name: "tok_fake1_hidden", size: 30, type: "string" },
  { name: "Order", size: 8, type: "code" }, // as large as the closure, listed before it
  { name: "Order", size: 8, type: "closure" }, // equal sizes sort by name: closure first
  { name: "", size: 4, type: "hidden" }, // no name
  { name: "Order", size: 1 }, // beside the first, not inside it
];
const rowsOf = (items: Item[]): Map<string, Row> =>
  new Map(summariseSnapshot(parseSnapshot(build(items))).map((r) => [r.name, r]));

test("rows count objects and add their own sizes, string text never shown", () => {
  const rows = rowsOf(GRAPH);
  assert.deepEqual(
    [...rows.values()].map((r): [string, number, number] => [r.name, r.count, r.shallow])
      .sort(([a], [b]) => (a < b ? -1 : 1)),
    [["(hidden)", 1, 4], ["(string)", 1, 30], ["Cart", 1, 20], ["Line", 1, 5],
      ["Order", 3, 13], ["Order (closure)", 1, 8], ["Order (code)", 1, 8],
      ["Shared", 1, 100]],
  );
  assert.ok(!JSON.stringify([...rows.keys()]).includes("tok_fake1"));
  assert.deepEqual(summariseSnapshot(parseSnapshot(build([]))), []); // nothing to count
  // Every kind of node that holds text is named by its kind, never by its text.
  const texty = ["string", "concatenated string", "sliced string", "number", "regexp",
    "symbol", "bigint"];
  const held = texty.map((_, i) => ["property", i + 1] as const);
  const masked = rowsOf([{ name: "", size: 1, to: held },
    ...texty.map((type) => ({ name: `tok_fake1_${type}`, size: 1, type }))]);
  assert.deepEqual([...masked.keys()].sort(), texty.map((type) => `(${type})`).sort());
});

test("retained sizes follow dominators: a diamond, nesting, a random graph", () => {
  const rows = summariseSnapshot(parseSnapshot(build(GRAPH)));
  const retained = new Map(rows.map((r) => [r.name, r.retained]));
  assert.equal(retained.get("Shared"), 100); // reached by Order and Cart: the root's
  assert.equal(retained.get("Cart"), 20); // the Shared 100 is not in it
  assert.equal(retained.get("Line"), 35); // itself and its string
  // Order 10 + Line 35 + the inner Order 2, counted once; the Order beside it adds 1.
  assert.equal(retained.get("Order"), 48);
  assert.deepEqual(rows.map((r) => r.name), ["Shared", "Order", "Line", "(string)",
    "Cart", "Order (closure)", "Order (code)", "(hidden)"]); // by retained size

  // An unnamed object beside an unnamed root: the root's size is not in the group.
  const root: Item = { name: "", size: 1, to: [["property", 1]] };
  const bare = rowsOf([root, { name: "", size: 5 }]);
  assert.deepEqual(bare.get("(object)"), { name: "(object)", count: 1, shallow: 5,
    retained: 5 });

  // The definition, on 30 random graphs with cycles: an object's retained size is the
  // size of everything no longer reachable from the root once it is removed.
  let seed = 7;
  const next = (n: number): number => (seed = (seed * 48_271) % 2_147_483_647) % n;
  let checked = 0;
  for (let round = 0; round < 30; round++) {
    const size = 8 + next(40);
    const graph: Item[] = Array.from({ length: size }, (_, i) => ({
      name: i === 0 ? "" : `n${i}`,
      size: 1 + next(20),
      to: Array.from({ length: 1 + next(3) }, () => ["property", next(size)] as const),
    }));
    const reach = (without: number): Set<number> => {
      const seen = new Set<number>([0]);
      for (const at of seen) {
        for (const [, to] of graph[at]?.to ?? []) if (to !== without) seen.add(to);
      }
      return seen;
    };
    const all = reach(-1);
    const sizes = new Map(summariseSnapshot(parseSnapshot(build(graph)))
      .map((r) => [r.name, r.retained]));
    for (const v of all) {
      if (v === 0) continue;
      const kept = reach(v);
      const lost = [...all].filter((u) => !kept.has(u))
        .reduce((sum, u) => sum + (graph[u]?.size ?? 0), 0);
      assert.equal(sizes.get(`n${v}`), lost, `round ${round}, n${v}`);
      checked++;
    }
  }
  assert.ok(checked > 200); // the generator reached graphs worth checking
});

test("a weak or shortcut edge does not keep its target alive", () => {
  const rows = rowsOf(GRAPH);
  assert.ok(!rows.has("Weak") && !rows.has("Short"));
  const strong = GRAPH.map((item) => ({
    ...item,
    to: item.to?.map(([edge, to]) => [edge === "weak" ? "property" : edge, to] as const),
  }));
  assert.equal(rowsOf(strong).get("Weak")?.count, 1); // the same object, strongly held
});

test("the diff lists a name only when its count grew in both steps", () => {
  const row = (name: string, count: number): Row =>
    ({ name, count, shallow: count, retained: count });
  const lists: [Row[], Row[], Row[]] = [
    [row("Quote", 10), row("Once", 5), row("Warm", 1), row("Shrunk", 9), row("Tiny", 1),
      row("Big", 100)],
    [row("Quote", 20), row("Once", 5), row("Warm", 9), row("Shrunk", 5), row("Late", 2),
      row("Tiny", 2), row("Big", 101)],
    [row("Quote", 30), row("Once", 9), row("Warm", 9), row("Shrunk", 7), row("Late", 4),
      row("Tiny", 3), row("Big", 102), row("Jump", 4)],
  ];
  const grown = diffSnapshots(lists);
  assert.deepEqual(grown, [
    { name: "Quote", counts: [10, 20, 30] },
    { name: "Late", counts: [0, 2, 4] }, // absent from the first list
    { name: "Big", counts: [100, 101, 102] }, // ties with Tiny: by name, not by count
    { name: "Tiny", counts: [1, 2, 3] }, // one more in each step is enough by default
  ]);
  const names = (min: number): string[] => diffSnapshots(lists, min).map((g) => g.name);
  assert.deepEqual(names(2), ["Quote", "Late"]); // Tiny and Big grew by 1 only
  assert.deepEqual(names(10), ["Quote"]); // Quote grew by exactly 10, twice
  assert.deepEqual(names(11), []);
});

test("a real snapshot of this process lists 300 live QuoteRecords", limit, (t) => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "heap-summary-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  assert.ok(getHeapStatistics().used_heap_size < 100 * 1_048_576); // a small heap
  const records = Array.from({ length: 300 }, (_, i) => new QuoteRecord(i, `req-${i}`));
  const snapshot = readSnapshot(writeHeapSnapshot(path.join(dir, "a.heapsnapshot")));
  const rows = summariseSnapshot(snapshot);
  assert.equal(records.length, 300); // alive until here
  assert.ok((rows.find((r) => r.name === "QuoteRecord")?.count ?? 0) >= 300);
  // This test's own text "tok_fake1_quote" is a string in its heap as well, so a reader
  // that printed string text would show it here.
  assert.ok(!JSON.stringify(rows).includes("tok_fake1_quote"));
});

test("a layout it does not know is refused by name", () => {
  const moved = { ...LAYOUT, node_fields: ["type", "name", "id", "edge_count"] };
  const edges = { ...LAYOUT, edge_fields: ["type", "to_node", "name_or_index"] };
  for (const layout of [moved, edges]) {
    assert.throws(() => parseSnapshot(build(GRAPH, layout)), SnapshotLayoutError);
  }
  const refused = { name: "SnapshotLayoutError", message: /^unknown snapshot layout: / };
  assert.throws(() => parseSnapshot(null), refused);
  const whole = build(GRAPH) as Record<string, unknown>;
  assert.throws(() => parseSnapshot({ snapshot: {} }), SnapshotLayoutError); // no meta
  assert.throws(() => parseSnapshot({ ...whole, strings: "x" }), SnapshotLayoutError);
  assert.throws(() => parseSnapshot({ ...whole, nodes: ["x"] }), SnapshotLayoutError);
  assert.throws(() => parseSnapshot({ ...whole, edges: [0, "x"] }), SnapshotLayoutError);
  const longer = { ...LAYOUT, node_fields: [...LAYOUT.node_fields, "extra"] };
  const shorter = { ...LAYOUT, node_fields: LAYOUT.node_fields.slice(0, 5) };
  for (const layout of [longer, shorter]) { // the same start, another length
    assert.throws(() => parseSnapshot(build(GRAPH, layout)), SnapshotLayoutError);
  }
  const noTypes = { ...LAYOUT, node_types: [] };
  assert.throws(() => parseSnapshot(build(GRAPH, noTypes)), SnapshotLayoutError);
  assert.equal(parseSnapshot(build(GRAPH)).strings.length, GRAPH.length);
});
