// file: examples/4.10/snapshot-write.mts
// Writes a heap snapshot of this process with v8.writeHeapSnapshot, reads it back, and
// compares it with the stream from v8.getHeapSnapshot. Works in a temp folder that is
// removed in `finally`. The heap holds 5,000 objects, so the file is small.
// Usage: node examples/4.10/snapshot-write.mts [--samples]
import { mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";
import { getHeapSnapshot, writeHeapSnapshot } from "node:v8";

interface Snapshot {
  snapshot: { meta: { node_fields: string[] }; node_count: number; edge_count: number };
  strings: string[];
}

class Order {
  readonly id: number;
  readonly sku: string;
  constructor(id: number) {
    this.id = id;
    this.sku = `SKU-${id}`;
  }
}

const orders = Array.from({ length: 5_000 }, (_, i) => new Order(i));
const token = ["tok_fake", "abcdefgh", "ijklmnop"].join("_");
const here = process.cwd();
const dir = mkdtempSync(join(tmpdir(), "snap-"));
try {
  process.chdir(dir);
  const order: string[] = [];
  setTimeout(() => order.push("timer"), 0);
  const name = writeHeapSnapshot();
  order.push("returned");
  await new Promise((resolve) => setTimeout(resolve, 20));

  const text = readFileSync(name, "utf8");
  const fromFile = JSON.parse(text) as Snapshot;
  const chunks: Buffer[] = [];
  for await (const chunk of getHeapSnapshot() as Readable) chunks.push(chunk as Buffer);
  const fromStream = JSON.parse(Buffer.concat(chunks).toString("utf8")) as Snapshot;

  const m = /^Heap([.-])\d{8}\1\d{6}\1(\d+)\1(\d+)(?:\1(\d+))?\.heapsnapshot$/.exec(name);
  const sep = m?.[1] ?? "?";
  const parts = ["Heap", "<yyyymmdd>", "<hhmmss>", "<pid>", "<tid>"];
  if (m?.[4] !== undefined) parts.push("<seq>");
  const shape = `${parts.join(sep)}.heapsnapshot`;
  const keys = Object.keys(fromFile).join(",");
  if (process.argv[2] === "--samples") {
    const { node_count, edge_count } = fromFile.snapshot;
    const bytes = statSync(name).size;
    console.log(`file bytes ${bytes}, nodes ${node_count}, edges ${edge_count}`);
    console.log(`strings ${fromFile.strings.length}, orders kept ${orders.length}`);
  } else {
    console.log(`default name: ${shape}`);
    console.log(`pid in the name is this process: ${m?.[2] === String(process.pid)}`);
    console.log(`timer ran after the call returned: ${order.join(",")}`);
    const names = keys.split(",");
    console.log(`top-level keys: ${names.slice(0, 4).join(",")},`);
    console.log(`  ${names.slice(4).join(",")}`);
    console.log(`node_fields: ${fromFile.snapshot.meta.node_fields.join(",")}`);
    const sameKeys = Object.keys(fromStream).join(",") === keys;
    console.log(`stream parses, same keys: ${sameKeys}`);
    console.log(`token built from pieces is in the file: ${text.includes(token)}`);
    console.log(`file mode: ${(statSync(name).mode & 0o777).toString(8)}`);
  }
} finally {
  process.chdir(here);
  rmSync(dir, { recursive: true, force: true });
}
