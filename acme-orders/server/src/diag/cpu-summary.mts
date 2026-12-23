// file: acme-orders/server/src/diag/cpu-summary.mts
// A reader for .cpuprofile files (Section 4.10.12; the rules of Section 4.10.4). A
// sample is charged the gap AFTER it, timeDeltas[i + 1]: this reader's own choice, not
// checked against DevTools, and the last sample has no gap after it and gets 0.
// Functions are grouped by name alone, so two functions with one name share a row.
import { readFileSync } from "node:fs";

export interface CpuNode {
  readonly id: number;
  readonly callFrame: { readonly functionName: string };
  readonly children?: readonly number[];
  readonly hitCount?: number; // samples that hit it: a count, not a time, so not used
}
export interface CpuProfile {
  readonly nodes: readonly CpuNode[];
  readonly samples: readonly number[];
  readonly timeDeltas: readonly number[];
}
export interface CpuRow {
  readonly name: string;
  readonly self: number; // microseconds spent in the function itself
  readonly total: number; // microseconds in it and in what it called
}

const isNums = (v: unknown): v is number[] =>
  Array.isArray(v) && v.every((x) => typeof x === "number");
const isNode = (v: unknown): v is CpuNode =>
  typeof v === "object" && v !== null && "id" in v && typeof v.id === "number" &&
  "callFrame" in v && typeof v.callFrame === "object" && v.callFrame !== null &&
  "functionName" in v.callFrame && typeof v.callFrame.functionName === "string";

export function parseProfile(value: unknown): CpuProfile {
  if (typeof value === "object" && value !== null && "nodes" in value &&
      "samples" in value && "timeDeltas" in value) {
    const { nodes, samples, timeDeltas } = value;
    if (Array.isArray(nodes) && nodes.every(isNode) && isNums(samples) &&
        isNums(timeDeltas) && samples.length === timeDeltas.length) {
      return { nodes, samples, timeDeltas };
    }
  }
  throw new TypeError("not a .cpuprofile: nodes, samples and timeDeltas are needed");
}

export function readProfile(file: string): CpuProfile {
  return parseProfile(JSON.parse(readFileSync(file, "utf8")) as unknown);
}

const nameOf = (node: CpuNode): string => node.callFrame.functionName || "(anonymous)";

// Each node's own time, and the nodes in preorder with their parents (the first node
// is the root).
function shape(profile: CpuProfile) {
  const byId = new Map(profile.nodes.map((node) => [node.id, node]));
  const self = new Map<number, number>();
  profile.samples.forEach((id, i) => {
    self.set(id, (self.get(id) ?? 0) + (profile.timeDeltas[i + 1] ?? 0));
  });
  const order: CpuNode[] = [];
  const parent = new Map<number, number>();
  for (const stack = profile.nodes.slice(0, 1); stack.length > 0;) {
    const node = stack.pop() as CpuNode;
    order.push(node);
    for (const child of node.children ?? []) {
      const found = byId.get(child);
      if (found !== undefined) {
        parent.set(child, node.id);
        stack.push(found);
      }
    }
  }
  return { byId, self, order, parent };
}

export function summariseProfile(profile: CpuProfile): CpuRow[] {
  const { byId, self, order, parent } = shape(profile);
  const total = new Map(order.map((node) => [node.id, self.get(node.id) ?? 0]));
  for (const node of [...order].reverse()) { // children come after parents
    const up = parent.get(node.id);
    if (up !== undefined) total.set(up, (total.get(up) ?? 0) + (total.get(node.id) ?? 0));
  }
  const rows = new Map<string, { name: string; self: number; total: number }>();
  for (const node of order) {
    const row = rows.get(nameOf(node)) ?? { name: nameOf(node), self: 0, total: 0 };
    row.self += self.get(node.id) ?? 0;
    let nested = false; // a recursive call's time is already inside its caller's total
    for (let up = parent.get(node.id); up !== undefined; up = parent.get(up)) {
      if (nameOf(byId.get(up) as CpuNode) === row.name) nested = true;
    }
    if (!nested) row.total += total.get(node.id) ?? 0;
    rows.set(row.name, row);
  }
  return [...rows.values()].sort((a, b) => b.self - a.self || (a.name < b.name ? -1 : 1));
}

// Brendan Gregg's folded format: "main;handle;checksum 1200", one line for each call
// path that has self time, the weight in microseconds; (root) is left out.
export function foldedStacks(profile: CpuProfile): string[] {
  const { byId, self, order, parent } = shape(profile);
  const lines = new Map<string, number>();
  for (const node of order) {
    const weight = self.get(node.id) ?? 0;
    if (weight === 0) continue;
    const path: string[] = [];
    for (let at: number | undefined = node.id; at !== undefined; at = parent.get(at)) {
      path.unshift(nameOf(byId.get(at) as CpuNode));
    }
    const stack = path.filter((name) => name !== "(root)").join(";");
    if (stack === "") continue;
    lines.set(stack, (lines.get(stack) ?? 0) + weight);
  }
  return [...lines].sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([stack, weight]) => `${stack} ${weight}`);
}
