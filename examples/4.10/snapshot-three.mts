// file: examples/4.10/snapshot-three.mts
// Three snapshots of a leaking child process. Each step the child keeps 1,000 more
// LeakedOrder objects in a Map and drops 1,000 Scratch objects, then writes a snapshot
// into a temp folder. The parent reads the three files with snapshot-reader.mts, prints
// the counts, one retainer path and, with --samples, the size columns. The folder is
// removed in `finally`; the child is bounded by a timeout. Linux and macOS.
// Usage: node examples/4.10/snapshot-three.mts [--samples]
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { writeHeapSnapshot } from "node:v8";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseSnapshot, retainerPath, show, summarise } from "./snapshot-reader.mts";
import type { Row } from "./snapshot-reader.mts";

class LeakedOrder {
  readonly id: number;
  readonly sku: string;
  constructor(id: number) {
    this.id = id;
    this.sku = `SKU-${id}`;
  }
}
class Scratch {
  readonly id: number;
  constructor(id: number) {
    this.id = id;
  }
}

if (process.argv[2] === "child") {
  const cache = new Map<number, LeakedOrder>();
  let next = 0;
  for (let step = 1; step <= 3; step++) {
    let scratch: Scratch[] = [];
    for (let i = 0; i < 1_000; i++, next++) {
      cache.set(next, new LeakedOrder(next));
      scratch.push(new Scratch(next));
    }
    scratch = [];
    writeHeapSnapshot(join(process.argv[3] ?? ".", `step-${step}.heapsnapshot`));
  }
} else {
  const dir = mkdtempSync(join(tmpdir(), "three-"));
  try {
    const env = { ...process.env };
    delete env["NODE_OPTIONS"];
    const run = spawnSync(process.execPath, [process.argv[1] ?? "", "child", dir],
      { env, timeout: 60_000, stdio: "ignore" });
    console.log(`child exit status: ${run.status}`);
    const files = readdirSync(dir).sort();
    console.log(`snapshots written: ${files.length}`);
    const started = performance.now();
    const loaded = files.map((f) =>
      parseSnapshot(JSON.parse(readFileSync(join(dir, f), "utf8")) as unknown));
    const tables: Row[][] = loaded.map((s) => summarise(s));
    const took = Math.round(performance.now() - started);
    const row = (t: Row[], name: string): Row | undefined =>
      t.find((r) => r.name === name);
    const counts = (name: string): string =>
      tables.map((t) => row(t, name)?.count ?? 0).join(" -> ");
    if (process.argv[2] === "--samples") {
      console.log(`file bytes ${files.map((f) => statSync(join(dir, f)).size)}`);
      console.log(`read and summarised three files in ${took} ms`);
      console.log("snapshot 3, top rows by retained size:");
      console.log("name                    count   shallow  retained");
      for (const r of (tables[2] ?? []).slice(0, 5)) {
        const name = show(r.name).slice(0, 22).padEnd(22);
        console.log(`${name} ${String(r.count).padStart(7)} ` +
          `${String(r.shallow).padStart(9)} ${String(r.retained).padStart(9)}`);
      }
      for (const [i, t] of tables.entries()) {
        const r = row(t, "LeakedOrder");
        console.log(`LeakedOrder in snapshot ${i + 1}: shallow ${r?.shallow} ` +
          `retained ${r?.retained}`);
      }
    } else {
      console.log(`LeakedOrder ${counts("LeakedOrder")}`);
      console.log(`Scratch ${counts("Scratch")}`);
      const path = retainerPath(loaded[2] ?? parseSnapshot({}), "LeakedOrder");
      console.log(`retainer path, ${path.length} links:`);
      for (const link of path) console.log(`  ${show(link)}`);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
