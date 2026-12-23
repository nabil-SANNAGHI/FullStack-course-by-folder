// file: acme-orders/server/src/diag/heap-summary.mts
// A reader for .heapsnapshot files (Section 4.10.12; the rules of Section 4.10.7): it
// checks the field layout, drops weak and shortcut edges, finds each object's
// dominator (Lengauer and Tarjan's algorithm: Section 4.10.12 says why not the one of
// 4.10.7), sums sizes up the dominator tree and groups by constructor name. It returns
// names and numbers, never the text of a string value. A name comes from the program and
// is returned as found: whoever prints it escapes control characters (bin/diag-summary).
// A teaching tool, not DevTools: the rules are an approximation, and the whole file is
// parsed in memory.
import { readFileSync } from "node:fs";

const NODE_FIELDS = ["type", "name", "id", "self_size", "edge_count", "detachedness"];
const EDGE_FIELDS = ["type", "name_or_index", "to_node"];
const STRIDE = NODE_FIELDS.length;
const TEXTLIKE = new Set(["string", "concatenated string", "sliced string", "number",
  "regexp", "symbol", "bigint"]);

export class SnapshotLayoutError extends Error {
  constructor(detail: string) {
    super(`unknown snapshot layout: ${detail}`);
    this.name = "SnapshotLayoutError";
  }
}

export interface Snapshot {
  readonly nodes: readonly number[];
  readonly edges: readonly number[];
  readonly strings: readonly string[];
  readonly nodeTypes: readonly string[];
  readonly edgeTypes: readonly string[];
}
export interface Row {
  readonly name: string;
  readonly count: number;
  readonly shallow: number; // bytes of the objects themselves
  readonly retained: number; // bytes that would be freed with them
}
export interface Growth {
  readonly name: string;
  readonly counts: readonly [number, number, number];
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null;
const isNums = (v: unknown): v is number[] =>
  Array.isArray(v) && v.every((x) => typeof x === "number");
const isStrs = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === "string");
const same = (v: unknown, want: string[]): boolean =>
  isStrs(v) && v.length === want.length && v.every((x, i) => x === want[i]);

export function parseSnapshot(value: unknown): Snapshot {
  if (!isObj(value) || !isObj(value["snapshot"])) {
    throw new SnapshotLayoutError("shape");
  }
  const meta = value["snapshot"]["meta"];
  if (!isObj(meta)) throw new SnapshotLayoutError("meta");
  if (!same(meta["node_fields"], NODE_FIELDS)) throw new SnapshotLayoutError("nodes");
  if (!same(meta["edge_fields"], EDGE_FIELDS)) throw new SnapshotLayoutError("edges");
  const nodeTypes = Array.isArray(meta["node_types"]) ? meta["node_types"][0] : null;
  const edgeTypes = Array.isArray(meta["edge_types"]) ? meta["edge_types"][0] : null;
  const { nodes, edges, strings } = value;
  if (!isStrs(nodeTypes) || !isStrs(edgeTypes)) throw new SnapshotLayoutError("types");
  if (!isNums(nodes) || !isNums(edges) || !isStrs(strings)) {
    throw new SnapshotLayoutError("arrays");
  }
  return { nodes, edges, strings, nodeTypes, edgeTypes };
}

// The only function that touches the file system.
export function readSnapshot(file: string): Snapshot {
  return parseSnapshot(JSON.parse(readFileSync(file, "utf8")) as unknown);
}

// The graph without weak and shortcut edges: node i's targets are
// to[first[i]] up to, not including, to[first[i + 1]].
function graphOf(s: Snapshot): { count: number; first: number[]; to: number[] } {
  const skip = new Set([s.edgeTypes.indexOf("weak"), s.edgeTypes.indexOf("shortcut")]);
  const count = s.nodes.length / STRIDE;
  const first: number[] = [];
  const to: number[] = [];
  let edge = 0;
  for (let i = 0; i < count; i++) {
    first.push(to.length);
    for (let e = 0; e < (s.nodes[i * STRIDE + 4] ?? 0); e++, edge++) {
      if (!skip.has(s.edges[edge * 3] ?? -1)) {
        to.push((s.edges[edge * 3 + 2] ?? 0) / STRIDE);
      }
    }
  }
  first.push(to.length);
  return { count, first, to };
}

// Lengauer and Tarjan, the simple version, on preorder numbers: O(E log N), where the
// iterative algorithm of Section 4.10.7 needed a pass for each link of a long chain.
// Returns the reachable nodes in preorder and each one's dominator (a preorder number).
function dominators(g: { count: number; first: number[]; to: number[] }) {
  const num = new Int32Array(g.count).fill(-1);
  const vertex: number[] = [0];
  const parent: number[] = [0];
  const cursor: number[] = [g.first[0] ?? 0];
  const stack: number[] = [0];
  num[0] = 0;
  while (stack.length > 0) { // a real depth-first search, without recursion
    const i = stack[stack.length - 1] as number;
    const v = vertex[i] as number;
    const at = cursor[i] as number;
    if (at >= (g.first[v + 1] as number)) { stack.pop(); continue; }
    cursor[i] = at + 1;
    const w = g.to[at] as number;
    if (num[w] === -1) {
      num[w] = vertex.length;
      stack.push(vertex.length);
      parent.push(i);
      cursor.push(g.first[w] as number);
      vertex.push(w);
    }
  }
  const n = vertex.length;
  const preds: number[][] = Array.from({ length: n }, () => []);
  vertex.forEach((v, i) => {
    for (let e = g.first[v] as number; e < (g.first[v + 1] as number); e++) {
      preds[num[g.to[e] as number] as number]?.push(i);
    }
  });
  const semi = Array.from({ length: n }, (_, i) => i);
  const label = semi.slice();
  const link = new Array<number>(n).fill(-1);
  const idom = new Array<number>(n).fill(0);
  const bucket: number[][] = Array.from({ length: n }, () => []);
  const evaluate = (v: number): number => {
    if (link[v] === -1) return v;
    const path: number[] = [];
    for (let x = v; link[link[x] as number] !== -1; x = link[x] as number) path.push(x);
    for (const y of path.reverse()) { // compress from the top of the path down
      const a = link[y] as number;
      if ((semi[label[a] as number] as number) < (semi[label[y] as number] as number)) {
        label[y] = label[a] as number;
      }
      link[y] = link[a] as number;
    }
    return label[v] as number;
  };
  for (let w = n - 1; w >= 1; w--) {
    for (const v of preds[w] as number[]) {
      const u = evaluate(v);
      if ((semi[u] as number) < (semi[w] as number)) semi[w] = semi[u] as number;
    }
    bucket[semi[w] as number]?.push(w);
    const p = parent[w] as number;
    link[w] = p;
    for (const v of bucket[p] as number[]) {
      const u = evaluate(v);
      idom[v] = (semi[u] as number) < (semi[v] as number) ? u : p;
    }
    bucket[p] = [];
  }
  for (let w = 1; w < n; w++) {
    if (idom[w] !== semi[w]) idom[w] = idom[idom[w] as number] as number;
  }
  return { vertex, idom };
}

// One row for each constructor name. String-like nodes are "(string)" and so on, a
// closure is "name (closure)", and the root, which has no name, is left out.
export function summariseSnapshot(s: Snapshot): Row[] {
  const g = graphOf(s);
  if (g.count === 0) return [];
  const { vertex, idom } = dominators(g);
  const ids = new Map<string, number>();
  const names: string[] = [];
  const labelOf = vertex.map((v) => {
    const type = s.nodeTypes[s.nodes[v * STRIDE] ?? 0] ?? "";
    const name = s.strings[s.nodes[v * STRIDE + 1] ?? 0] ?? "";
    const code = type === "closure" || type === "code";
    const text = TEXTLIKE.has(type) || name === "" ? `(${type})`
      : code ? `${name} (${type})` : name;
    if (!ids.has(text)) { ids.set(text, names.length); names.push(text); }
    return ids.get(text) as number;
  });
  const shallow = vertex.map((v) => s.nodes[v * STRIDE + 3] ?? 0);
  const retained = shallow.slice();
  for (let i = vertex.length - 1; i >= 1; i--) {
    retained[idom[i] as number]! += retained[i] as number;
  }
  const count = names.map(() => 0);
  const own = names.map(() => 0);
  const kept = names.map(() => 0);
  const children = new Array<number>(vertex.length).fill(-1);
  const sibling = new Array<number>(vertex.length).fill(-1);
  for (let i = vertex.length - 1; i >= 1; i--) {
    sibling[i] = children[idom[i] as number] as number;
    children[idom[i] as number] = i;
    count[labelOf[i] as number]!++;
    own[labelOf[i] as number]! += shallow[i] as number;
  }
  // Walk the dominator tree: an object adds its retained size to its group only when no
  // dominator of the same group is above it, so nested objects are not counted twice.
  const open = names.map(() => 0);
  for (const stack = [0]; stack.length > 0;) {
    const i = stack.pop() as number;
    if (i < 0) { open[labelOf[~i] as number]!--; continue; }
    if (i > 0) {
      const l = labelOf[i] as number;
      if (open[l] === 0) kept[l]! += retained[i] as number;
      open[l]!++;
      stack.push(~i);
    }
    for (let c = children[i] as number; c !== -1; c = sibling[c] as number) stack.push(c);
  }
  return names
    .map((name, l) => ({ name, count: count[l] as number, shallow: own[l] as number,
      retained: kept[l] as number }))
    .filter((row) => row.count > 0)
    .sort((a, b) => b.retained - a.retained || (a.name < b.name ? -1 : 1));
}

// The names whose count grew by at least `minStep` from the first list to the second
// AND from the second to the third: one step alone also shows a warm-up or a one-off
// (Section 4.10.7), and a small growth is often the compiler's, not the program's.
export function diffSnapshots(
  lists: readonly [Row[], Row[], Row[]],
  minStep = 1,
): Growth[] {
  const [a, b, c] = lists.map((rows) => new Map(rows.map((r) => [r.name, r.count])));
  const out: Growth[] = [];
  for (const [name, last] of c as Map<string, number>) {
    const counts = [a?.get(name) ?? 0, b?.get(name) ?? 0, last] as const;
    if (counts[1] - counts[0] >= minStep && counts[2] - counts[1] >= minStep) {
      out.push({ name, counts });
    }
  }
  return out.sort((x, y) => y.counts[2] - y.counts[0] - (x.counts[2] - x.counts[0]) ||
    (x.name < y.name ? -1 : 1));
}
