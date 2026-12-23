// file: examples/4.10/lab-b-reader-speed.mts
// Why did the 4.10.7 reader take 20 s on timer snapshots (Section 4.10.8)? A child holds
// N leaked timers and writes a snapshot. The parent summarises it with the old reader
// (a copy that counts the passes of its dominator loop; the file is not changed) and with
// the lab's heap-summary.mts. Lines starting "sample:" are timings and sizes and vary.
// Usage: env -u NODE_OPTIONS node --disable-warning=ExperimentalWarning \
//          examples/4.10/lab-b-reader-speed.mts
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { writeHeapSnapshot } from "node:v8";
import { makeHandler } from "./leak-shapes-lib.mts";
import type { Shape } from "./leak-shapes-lib.mts";

const HERE = new URL(".", import.meta.url).pathname;
if (process.argv[2] === "child") {
  const handler = makeHandler(process.argv[3] as Shape, "leaky");
  for (let i = 0; i < Number(process.argv[4]); i++) handler.handle(i);
  writeHeapSnapshot(process.argv[5] ?? "");
  process.exit(0); // the leaked timers would keep the process alive
}

const dir = mkdtempSync(join(tmpdir(), "reader-speed-"));
try {
  // The old reader, with a pass counter added to its dominator loop; the copy needs no
  // import, so it can live in the temp folder.
  const count = "(globalThis as { passes?: number }).passes";
  const source = readFileSync(join(HERE, "snapshot-reader.mts"), "utf8")
    .replace("for (let changed = true; changed;) {",
      `for (let changed = true; changed;) { ${count} = (${count} ?? 0) + 1;`);
  const counted = join(dir, "reader-counted.mts");
  writeFileSync(counted, source);
  const old = (await import(counted)) as typeof import("./snapshot-reader.mts");
  const lab = await import("../../acme-orders/server/src/diag/heap-summary.mts");
  const cases = [["cache", 600], ["timer", 200], ["timer", 600]] as const;
  for (const [shape, requests] of cases) {
    const file = join(dir, `${shape}-${requests}.heapsnapshot`);
    const env = { ...process.env };
    delete env["NODE_OPTIONS"];
    const made = spawnSync(process.execPath, [process.argv[1] ?? "", "child", shape,
      String(requests), file], { env, timeout: 60_000 });
    const json = JSON.parse(readFileSync(file, "utf8")) as unknown;
    const globals = globalThis as { passes?: number };
    globals.passes = 0;
    let started = performance.now();
    const before = old.summarise(old.parseSnapshot(json));
    const oldMs = Math.round(performance.now() - started);
    started = performance.now();
    const after = lab.summariseSnapshot(lab.parseSnapshot(json));
    const newMs = Math.round(performance.now() - started);
    const same = (a: { name: string; count: number; shallow: number }[]) =>
      a.map((r) => `${r.name}:${r.count}:${r.shallow}`).sort().join("|");
    console.log(`${shape} ${requests}: child exit ${made.status}, ` +
      `old passes ${globals.passes}, ` +
      `same counts and shallow sizes: ${same(before) === same(after)}`);
    console.log(`sample: ${shape} ${requests}: old ${oldMs} ms, lab ${newMs} ms`);
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
