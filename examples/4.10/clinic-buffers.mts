// file: examples/4.10/clinic-buffers.mts
// Case 4 of the 4.10.13 clinic. Usage: node --expose-gc clinic-buffers.mts
// <broken|fixed> [--samples]. 600 "requests" each make a 64 KiB Buffer; "broken" keeps
// all of them, "fixed" keeps the newest 10. Prints whether three memoryUsage()
// fields grew by over 5 MiB, then (broken) the heap snapshot's rows, read with the
// reader of Section 4.10.7 (with --samples: shallow and retained sizes). The snapshot
// goes to a temp folder that is removed.
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { writeHeapSnapshot } from "node:v8";
import { parseSnapshot, summarise } from "./snapshot-reader.mts";

const MIB = 1024 * 1024;
const mode = process.argv[2] ?? "broken";
const samples = process.argv.includes("--samples");
const kept: Buffer[] = [];
const before = process.memoryUsage();

for (let i = 0; i < 600; i++) {
  kept.push(Buffer.alloc(64 * 1024, 1)); // one request's body
  if (mode === "fixed" && kept.length > 10) kept.shift();
}
if (mode === "fixed") { // let the collector free the dropped Buffers' memory
  (globalThis as { gc?: () => void }).gc?.();
  await new Promise((resolve) => setTimeout(resolve, 200));
}

const after = process.memoryUsage();
for (const name of ["heapUsed", "arrayBuffers", "rss"] as const) {
  console.log(`${name} up by over 5 MiB: ${after[name] - before[name] > 5 * MIB}`);
}
console.log(`Buffers kept: ${kept.length}`);

if (mode === "broken") {
  const dir = mkdtempSync(join(tmpdir(), "clinic-"));
  try {
    const file = writeHeapSnapshot(join(dir, "case4.heapsnapshot"));
    const rows = summarise(parseSnapshot(JSON.parse(readFileSync(file, "utf8"))));
    const row = (name: string) => rows.find((r) => r.name === name);
    const small = row("Buffer");
    const data = row("system / JSArrayBufferData");
    const mb = (n = 0): string => (n / MIB).toFixed(1);
    if (samples) {
      console.log(`Buffer: ${small?.count} nodes, shallow ${mb(small?.shallow)} MiB, ` +
        `retained ${mb(small?.retained)} MiB`);
      console.log(`JSArrayBufferData: shallow ${mb(data?.shallow)} MiB`);
    } else {
      console.log(`Buffer shallow under 1 MiB: ${(small?.shallow ?? MIB) < MIB}`);
      console.log(`bytes row over 30 MiB: ${(data?.shallow ?? 0) > 30 * MIB}`);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
