// file: examples/4.5/watch.mts
// fs.watch on one file and on its folder, through an append, an atomic replace
// (temp file plus rename, Section 4.5.5) and one more append.
import { appendFile, mkdtemp, rename, rm, watch, writeFile } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";
import os from "node:os";
import path from "node:path";

const target = process.argv[2] === "folder" ? "folder" : "file";
const dir = await mkdtemp(path.join(os.tmpdir(), "watch-"));
const file = path.join(dir, "orders.ndjson");
const events: string[] = [];
let phase = "start";
const controller = new AbortController();
const guardTimer = setTimeout(() => controller.abort(), 5_000);
await writeFile(file, '{"id":1}\n');

const watcher = (async () => {
  try {
    const watched = target === "folder" ? dir : file;
    for await (const e of watch(watched, { signal: controller.signal })) {
      events.push(`${phase}: ${e.eventType}:${e.filename}`);
    }
  } catch (error) {
    console.log("iterator ended with", (error as Error).name);
  }
})();

try {
  await sleep(100); // let the watcher attach; a sample, not a guarantee
  for (const [name, act] of [
    ["append", () => appendFile(file, '{"id":2}\n')],
    ["replace", async () => {
      await writeFile(file + ".tmp", '{"id":3}\n');
      await rename(file + ".tmp", file);
    }],
    ["append again", () => appendFile(file, '{"id":4}\n')],
  ] as const) {
    phase = name;
    await act();
    await sleep(300); // a sample: events that arrive later are missed
  }
  console.log(`watching the ${target}:`);
  for (const line of events) console.log(" ", line);
} finally {
  controller.abort();
  clearTimeout(guardTimer);
  await watcher;
  await rm(dir, { recursive: true, force: true });
}
