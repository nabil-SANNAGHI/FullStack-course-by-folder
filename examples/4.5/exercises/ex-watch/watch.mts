// file: examples/4.5/exercises/ex-watch/watch.mts
// Exercise 6 (Sections 4.5.8 and 4.5.12): import every *.ndjson file that appears in
// `folder` while the function runs, using fs.watch on the folder. When `signal` aborts,
// return the names imported (do not throw). Import with the lab's runImport. Today it
// imports only the files that are already there and returns at once.
import { readdir } from "node:fs/promises";
import path from "node:path";
import { runImport } from "../../../../acme-orders/server/src/store/import-run.mts";

const quiet = { write: () => true };

export async function watchImports(
  folder: string,
  storeDir: string,
  _signal: AbortSignal,
): Promise<string[]> {
  const done: string[] = [];
  for (const name of await readdir(folder)) {
    if (!name.endsWith(".ndjson")) continue;
    const args = ["--file", path.join(folder, name), "--store", storeDir];
    const io = { args, env: {}, stdin: process.stdin, stdout: quiet, stderr: quiet };
    if ((await runImport(io)) === 0) done.push(name);
  }
  return done;
}
