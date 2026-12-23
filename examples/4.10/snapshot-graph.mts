// file: examples/4.10/snapshot-graph.mts
// Pins the reader's size rules on a hand-built graph in the real snapshot layout:
//   root -> A, B, E;  A -> C, Shared;  B -> Shared;  A -weak-> W
// Shared is held by A and B, so only the root dominates it. W is reached by a weak edge
// only, so it is not counted. E's name holds a newline and an escape: the table prints
// it through show(). Also feeds the reader a layout it must refuse.
// Usage: node examples/4.10/snapshot-graph.mts
import { parseSnapshot, show, summarise } from "./snapshot-reader.mts";
import type { Row } from "./snapshot-reader.mts";

interface Item {
  name: string;
  size: number;
  to: Array<[edge: string, target: number]>;
}
const items: Item[] = [
  { name: "root", size: 1, to: [["property", 1], ["property", 2], ["property", 6]] },
  { name: "A", size: 10, to: [["property", 3], ["property", 4], ["weak", 5]] },
  { name: "B", size: 20, to: [["property", 4]] },
  { name: "C", size: 5, to: [] },
  { name: "Shared", size: 100, to: [] },
  { name: "W", size: 7, to: [] },
  { name: "E\n9 9 9\u001b[2J", size: 3, to: [] },
];

const edgeTypes = ["context", "element", "property", "internal", "hidden", "shortcut",
  "weak"];
const nodeTypes = ["hidden", "array", "string", "object"];
const strings = items.map((item) => item.name);
const nodes: number[] = [];
const edges: number[] = [];
items.forEach((item, i) => {
  nodes.push(i === 0 ? 0 : 3, i, i, item.size, item.to.length, 0);
  for (const [edge, target] of item.to) {
    edges.push(edgeTypes.indexOf(edge), 0, target * 6);
  }
});
const layout = {
  node_fields: ["type", "name", "id", "self_size", "edge_count", "detachedness"],
  edge_fields: ["type", "name_or_index", "to_node"],
  node_types: [nodeTypes],
  edge_types: [edgeTypes],
};
const file = { snapshot: { meta: layout }, nodes, edges, strings };

const rows: Row[] = summarise(parseSnapshot(file));
const wide = 20; // the name column, wide enough for the escaped name
console.log(`${"name".padEnd(wide)} count shallow retained`);
for (const row of rows.sort((a, b) => a.name.localeCompare(b.name))) {
  console.log(`${show(row.name).padEnd(wide)} ${row.count} ` +
    `${String(row.shallow).padStart(7)} ${String(row.retained).padStart(8)}`);
}
const names = rows.map((row) => row.name);
console.log(`W (weak edge only) in the table: ${names.includes("W")}`);

const other = { ...file, snapshot: { meta: { ...layout, node_fields: ["type"] } } };
try {
  parseSnapshot(other);
} catch (error) {
  console.log(`unknown layout: ${error instanceof Error ? error.message : "?"}`);
}
