// file: examples/4.2/worker-cost.mts (what does one worker cost? Linux only)
import { readdirSync, readFileSync } from "node:fs";
import { Worker } from "node:worker_threads";

function threads(): string[] {
  const out: Record<string, number> = {};
  for (const id of readdirSync("/proc/self/task")) {
    const name = readFileSync(`/proc/self/task/${id}/comm`, "utf8").trim();
    out[name] = (out[name] ?? 0) + 1;
  }
  return Object.entries(out).map(([name, n]) => `  ${name} x${n}`);
}
const mb = () => Math.round(process.memoryUsage.rss() / 1048576);

console.log("before any worker:");
console.log(threads().join("\n"));
const rssBefore = mb();
const url = new URL("./w-idle.mts", import.meta.url);
const workers: Worker[] = [];
for (let i = 0; i < 4; i++) {
  const started = performance.now();
  const w = new Worker(url);
  await new Promise<void>((resolve) => w.once("message", () => resolve()));
  workers.push(w);
  console.log(`worker ${i + 1}: ${(performance.now() - started).toFixed(1)} ms`);
}
console.log("threads:");
console.log(threads().join("\n"));
console.log(`RSS ${rssBefore} MB before, ${mb()} MB after`);
await Promise.all(workers.map((w) => w.terminate()));
console.log("after terminate:");
console.log(threads().join("\n"));
