// file: examples/4.10/snapshot-reader.mts
// Reads a parsed .heapsnapshot: checks the field layout (refuses an unknown one), drops
// weak and shortcut edges, finds dominators (Cooper, Harvey and Kennedy's iterative
// algorithm over reverse post-order), sums shallow sizes up the dominator tree and
// groups by constructor name (closures and code as "name (closure)"). An approximation,
// not DevTools' rules. It never returns the text of a string value: string-like nodes
// are grouped as "(string)" and so on, and the root, which has no name, is left out of
// the rows. A constructor name comes from the program and is returned as found, so a
// printer passes it through show(), which escapes control characters.
const NODE_FIELDS = ["type", "name", "id", "self_size", "edge_count", "detachedness"];
const EDGE_FIELDS = ["type", "name_or_index", "to_node"];
const MASKED = new Set(["string", "concatenated string", "sliced string", "number",
  "regexp", "symbol", "bigint"]);

// A newline in a name would forge a table row and an escape sequence would drive the
// terminal: every control and format character (and the line separators) as \uXXXX.
export function show(name: string): string {
  return name.replace(/[\p{Cc}\p{Cf}\u2028\u2029]/gu,
    (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`);
}

export interface Snapshot {
  nodes: number[];
  edges: number[];
  strings: string[];
  nodeTypes: string[];
  edgeTypes: string[];
}
export interface Row {
  name: string;
  count: number;
  shallow: number;
  retained: number;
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
  const bad = new Error("unknown snapshot layout");
  if (!isObj(value) || !isObj(value["snapshot"])) throw bad;
  const meta = value["snapshot"]["meta"];
  if (!isObj(meta) || !same(meta["node_fields"], NODE_FIELDS)) throw bad;
  if (!same(meta["edge_fields"], EDGE_FIELDS)) throw bad;
  const nodeTypes = Array.isArray(meta["node_types"]) ? meta["node_types"][0] : null;
  const edgeTypes = Array.isArray(meta["edge_types"]) ? meta["edge_types"][0] : null;
  const { nodes, edges, strings } = value;
  if (!isStrs(nodeTypes) || !isStrs(edgeTypes)) throw bad;
  if (!isNums(nodes) || !isNums(edges) || !isStrs(strings)) throw bad;
  return { nodes, edges, strings, nodeTypes, edgeTypes };
}

interface Graph {
  count: number;
  shallow: number[];
  kept: number[][]; // kept[i]: [edge offset, target node] pairs, flattened
  label: string[];
}

function toGraph(s: Snapshot): Graph {
  const count = s.nodes.length / NODE_FIELDS.length;
  const skip = new Set([s.edgeTypes.indexOf("weak"), s.edgeTypes.indexOf("shortcut")]);
  const shallow: number[] = [];
  const kept: number[][] = [];
  const label: string[] = [];
  let edge = 0;
  for (let i = 0; i < count; i++) {
    const at = i * NODE_FIELDS.length;
    const type = s.nodeTypes[s.nodes[at] ?? 0] ?? "";
    const name = s.strings[s.nodes[at + 1] ?? 0] ?? "";
    const named = !MASKED.has(type) && name !== "";
    const code = type === "closure" || type === "code";
    label.push(!named ? `(${type})` : code ? `${name} (${type})` : name);
    shallow.push(s.nodes[at + 3] ?? 0);
    const mine: number[] = [];
    for (let e = 0; e < (s.nodes[at + 4] ?? 0); e++, edge++) {
      const kind = s.edges[edge * 3] ?? -1;
      if (!skip.has(kind)) {
        mine.push(edge, (s.edges[edge * 3 + 2] ?? 0) / NODE_FIELDS.length);
      }
    }
    kept.push(mine);
  }
  return { count, shallow, kept, label };
}

// Node 0 is the root. Returns the dominator tree's retained sizes (0 if unreachable).
function retainedSizes(g: Graph): { retained: number[]; reached: boolean[] } {
  const order: number[] = []; // post-order
  const seen = new Array<boolean>(g.count).fill(false);
  const stack: Array<[number, number]> = [[0, 0]];
  seen[0] = true;
  while (stack.length > 0) {
    const top = stack[stack.length - 1] as [number, number];
    const out = g.kept[top[0]] as number[];
    if (top[1] < out.length) {
      const next = out[top[1] + 1] as number;
      top[1] += 2;
      if (!seen[next]) {
        seen[next] = true;
        stack.push([next, 0]);
      }
    } else {
      order.push(top[0]);
      stack.pop();
    }
  }
  const rank = new Array<number>(g.count).fill(-1);
  order.forEach((n, i) => (rank[n] = i));
  const preds: number[][] = Array.from({ length: g.count }, () => []);
  for (const n of order) {
    const out = g.kept[n] as number[];
    for (let k = 1; k < out.length; k += 2) preds[out[k] as number]?.push(n);
  }
  const idom = new Array<number>(g.count).fill(-1);
  idom[0] = 0;
  const meet = (a: number, b: number): number => {
    while (a !== b) {
      while ((rank[a] as number) < (rank[b] as number)) a = idom[a] as number;
      while ((rank[b] as number) < (rank[a] as number)) b = idom[b] as number;
    }
    return a;
  };
  for (let changed = true; changed;) {
    changed = false;
    for (let i = order.length - 2; i >= 0; i--) {
      const n = order[i] as number;
      let best = -1;
      for (const p of preds[n] as number[]) {
        if (idom[p] === -1) continue;
        best = best === -1 ? p : meet(p, best);
      }
      if (best !== idom[n]) {
        idom[n] = best;
        changed = true;
      }
    }
  }
  const retained = g.shallow.map((size, n) => (seen[n] ? size : 0));
  for (const n of order.slice(0, -1)) {
    retained[idom[n] as number]! += retained[n] as number;
  }
  return { retained, reached: seen };
}

export function summarise(s: Snapshot): Row[] {
  const g = toGraph(s);
  const { retained, reached } = retainedSizes(g);
  const rows = new Map<string, Row>();
  for (let n = 0; n < g.count; n++) {
    if (n === 0 || !reached[n]) continue;
    const name = g.label[n] as string;
    const row = rows.get(name) ?? { name, count: 0, shallow: 0, retained: 0 };
    row.count += 1;
    row.shallow += g.shallow[n] as number;
    row.retained += retained[n] as number; // nested same-name objects count twice
    rows.set(name, row);
  }
  return [...rows.values()].sort((a, b) => b.retained - a.retained);
}

// Shortest path (breadth-first) from the root to the first node labelled `target`.
// Edge names are printed only for variables and properties, never for elements.
export function retainerPath(s: Snapshot, target: string): string[] {
  const g = toGraph(s);
  const named = new Set(["context", "property"].map((t) => s.edgeTypes.indexOf(t)));
  const from = new Array<number>(g.count).fill(-1);
  const via = new Array<number>(g.count).fill(-1);
  const queue = [0];
  from[0] = 0;
  for (let q = 0; q < queue.length; q++) {
    const n = queue[q] as number;
    if (n !== 0 && g.label[n] === target) {
      const path: string[] = [];
      for (let at = n; at !== 0; at = from[at] as number) {
        const e = via[at] as number;
        const type = s.edgeTypes[s.edges[e * 3] ?? 0] ?? "?";
        const name = named.has(s.edges[e * 3] ?? -1)
          ? ` ${s.strings[s.edges[e * 3 + 1] ?? 0] ?? ""}` : "";
        path.unshift(`${g.label[at]} (${type}${name})`);
      }
      return ["(root)", ...path];
    }
    const out = g.kept[n] as number[];
    for (let k = 0; k < out.length; k += 2) {
      const next = out[k + 1] as number;
      if (from[next] === -1) {
        from[next] = n;
        via[next] = out[k] as number;
        queue.push(next);
      }
    }
  }
  return [];
}
