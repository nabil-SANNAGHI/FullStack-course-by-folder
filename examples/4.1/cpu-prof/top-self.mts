// file: examples/4.1/cpu-prof/top-self.mts (count samples per function)
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

interface CallFrame {
  functionName: string;
  lineNumber: number;
}
interface ProfileNode {
  id: number;
  callFrame: CallFrame;
}
interface CpuProfile {
  nodes: ProfileNode[];
  samples: number[];
  timeDeltas: number[];
}

const dir = process.argv[2] ?? "examples/4.1/cpu-prof/prof";
const files = readdirSync(dir).filter((f) => f.endsWith(".cpuprofile"));
const file = files[0];
if (files.length !== 1 || file === undefined) {
  throw new Error(`expected one .cpuprofile in ${dir}, found ${files.length}`);
}
const profile = JSON.parse(readFileSync(join(dir, file), "utf8")) as CpuProfile;

const name = new Map<number, string>();
for (const n of profile.nodes) {
  const fn = n.callFrame.functionName || "(anonymous)";
  name.set(n.id, `${fn}:${n.callFrame.lineNumber}`);
}
const counts = new Map<string, number>();
for (const id of profile.samples) {
  const key = name.get(id) ?? "?";
  counts.set(key, (counts.get(key) ?? 0) + 1);
}
console.log(`keys: ${Object.keys(profile).join(",")}`);
console.log(`nodes=${profile.nodes.length} samples=${profile.samples.length}`);
const top = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 3);
for (const [fn, n] of top) {
  const share = ((100 * n) / profile.samples.length).toFixed(1);
  console.log(`${fn} ${n} samples (${share}%)`);
}
