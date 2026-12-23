// file: examples/4.10/leak-shapes-snapshots.mts
// The three-snapshot technique (Section 4.10.7) on three leaky shapes. A child handles
// 200 more requests per step and writes a snapshot into a temp folder; the parent
// reads the three files with snapshot-reader.mts and lists the constructor names whose
// count grew by at least 180 in both steps (the generic rows are left out). 200 and
// not 1,000: the reader took seconds on a few hundred timers (see --samples). The
// folder is removed in `finally`; the child is bounded by a timeout. Linux and macOS.
// Usage: env -u NODE_OPTIONS node examples/4.10/leak-shapes-snapshots.mts [--samples]
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { writeHeapSnapshot } from "node:v8";
import { makeHandler } from "./leak-shapes-lib.mts";
import type { Shape } from "./leak-shapes-lib.mts";
import { parseSnapshot, summarise } from "./snapshot-reader.mts";

const STEP = 200;
const GENERIC = new Set(["(string)", "(concatenated string)", "(number)", "(array)",
  "(object properties)", "system / Context"]);

if (process.argv[2] === "child") {
  const handler = makeHandler(process.argv[3] as Shape, "leaky");
  for (let step = 0; step < 3; step++) {
    for (let i = 0; i < STEP; i++) handler.handle(step * STEP + i);
    writeHeapSnapshot(join(process.argv[4] ?? ".", `step-${step + 1}.heapsnapshot`));
  }
  process.exit(0);
} else {
  const dir = mkdtempSync(join(tmpdir(), "shapes-"));
  try {
    for (const shape of ["emitter", "timer", "context"]) {
      for (const f of readdirSync(dir)) rmSync(join(dir, f)); // the previous shape's
      const env = { ...process.env };
      delete env["NODE_OPTIONS"];
      const run = spawnSync(process.execPath,
        [process.argv[1] ?? "", "child", shape, dir], { env, timeout: 60_000 });
      console.log(`${shape}: child exit status ${run.status}`);
      const started = performance.now();
      const loaded = readdirSync(dir).sort().map((f) =>
        parseSnapshot(JSON.parse(readFileSync(join(dir, f), "utf8")) as unknown));
      const tables = loaded.map((s) =>
        new Map(summarise(s).map((r) => [r.name, r.count] as const)));
      if (process.argv[2] === "--samples") {
        const ms = Math.round(performance.now() - started);
        console.log(`  read and summarised three files in ${ms} ms`);
        continue;
      }
      for (const name of [...(tables[2]?.keys() ?? [])].sort()) {
        const c = tables.map((t) => t.get(name) ?? 0);
        if (GENERIC.has(name)) continue;
        if ((c[1] ?? 0) - (c[0] ?? 0) >= 180 && (c[2] ?? 0) - (c[1] ?? 0) >= 180) {
          console.log(`  grew twice: ${name}: ${c.join(" -> ")}`);
        }
      }
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
