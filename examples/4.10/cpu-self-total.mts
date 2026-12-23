// file: examples/4.10/cpu-self-total.mts
// Reads a .cpuprofile: self and total time per function, weighted by timeDeltas.
// Usage: node examples/4.10/cpu-self-total.mts <file.cpuprofile> [top] [total]
//        (rows sorted by self time, or by total time with `total`; numbers vary)
//        node examples/4.10/cpu-self-total.mts --handmade               (stable)
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

interface ProfileNode {
  id: number;
  callFrame: { functionName: string };
  children?: number[];
}
export interface CpuProfile {
  nodes: ProfileNode[];
  samples: number[];
  timeDeltas: number[];
}
export interface Row {
  name: string;
  hits: number;
  selfUs: number;
  totalUs: number;
}

// This script's own choice: a sample owns the gap AFTER it, timeDeltas[i + 1]. The
// last sample has no gap after it and gets 0.
export function summarize(profile: CpuProfile): Row[] {
  const byId = new Map(profile.nodes.map((n) => [n.id, n]));
  const hits = new Map<number, number>();
  const self = new Map<number, number>();
  profile.samples.forEach((id, i) => {
    hits.set(id, (hits.get(id) ?? 0) + 1);
    self.set(id, (self.get(id) ?? 0) + (profile.timeDeltas[i + 1] ?? 0));
  });
  const total = (id: number): number =>
    (self.get(id) ?? 0) +
    (byId.get(id)?.children ?? []).reduce((sum, child) => sum + total(child), 0);
  return profile.nodes
    .map((n) => ({
      name: n.callFrame.functionName || "(anonymous)",
      hits: hits.get(n.id) ?? 0,
      selfUs: self.get(n.id) ?? 0,
      totalUs: total(n.id),
    }))
    .sort((a, b) => b.selfUs - a.selfUs);
}

function print(rows: Row[], unit: string, div: number): void {
  console.log(`${"function".padEnd(24)}hits  self ${unit}  total ${unit}`);
  for (const r of rows) {
    const cells = [r.hits, r.selfUs / div, r.totalUs / div];
    const [h, s, t] = cells.map((n) => String(Math.round(n)).padStart(7));
    console.log(`${r.name.slice(0, 22).padEnd(24)}${h}${s}${t}`);
  }
}

// Not `import.meta.main` (Stability 1, Section 4.9.12): compare the entry path.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === "--handmade") {
    const frame = (functionName: string) => ({ functionName });
    const handmade: CpuProfile = {
      nodes: [
        { id: 1, callFrame: frame("(root)"), children: [2] },
        { id: 2, callFrame: frame("main"), children: [3] },
        { id: 3, callFrame: frame("checksum") },
      ],
      samples: [3, 3, 2, 3],
      timeDeltas: [100, 1000, 100, 100],
    };
    print(summarize(handmade), "us", 1);
  } else {
    const file = process.argv[2] ?? "";
    const profile = JSON.parse(readFileSync(file, "utf8")) as CpuProfile;
    const rows = summarize(profile);
    if (process.argv[4] === "total") rows.sort((a, b) => b.totalUs - a.totalUs);
    print(rows.slice(0, Number(process.argv[3] ?? 5)), "ms", 1000);
  }
}
