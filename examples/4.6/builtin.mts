// file: examples/4.6/builtin.mts
// Objects you already use are emitters. Names, not counts, of watch events.
import { EventEmitter, once } from "node:events";
import fs from "node:fs";
import fsp from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { Worker } from "node:worker_threads";

const dir = await fsp.mkdtemp(path.join(os.tmpdir(), "emitters-"));
try {
  const watcher = fs.watch(dir, () => {});
  const names = new Set<string>();
  watcher.on("change", (type, file) => names.add(`${type}:${file}`));
  await fsp.writeFile(path.join(dir, "a.txt"), "x");
  await new Promise((resolve) => setTimeout(resolve, 100));
  watcher.close();
  console.log("watch events:", [...names].sort().join(" "));
  console.log("close args:", await once(watcher, "close").catch(() => "missed"));

  const stream = fs.createReadStream(dir + "/a.txt");
  const worker = new Worker("process.exit(0)", { eval: true });
  const checks: [string, object][] = [
    ["FSWatcher", watcher], ["process", process], ["read stream", stream],
    ["process.stdout", process.stdout], ["Worker", worker],
  ];
  for (const [name, value] of checks) {
    console.log(name, "instanceof EventEmitter:", value instanceof EventEmitter);
  }
  stream.destroy();
  await once(worker, "exit");
  try {
    fs.watch(path.join(dir, "missing"));
  } catch (error) {
    console.log("watch(missing) throws:", (error as NodeJS.ErrnoException).code);
  }
} finally {
  await fsp.rm(dir, { recursive: true, force: true });
}
