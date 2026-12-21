// file: examples/4.5/solutions/ex-watch/watch.mts
// Solution to exercise 6 (Sections 4.5.8 and 4.5.12).
import { stat, watch } from "node:fs/promises";
import path from "node:path";
import { runImport } from "../../../../acme-orders/server/src/store/import-run.mts";

const quiet = { write: () => true };

// Imports each *.ndjson file that appears in `folder`; returns the names imported.
export async function watchImports(
  folder: string,
  storeDir: string,
  signal: AbortSignal,
): Promise<string[]> {
  const done: string[] = [];
  try {
    for await (const event of watch(folder, { signal })) { // the folder, not a file
      const name = event.filename;
      if (name === null || !name.endsWith(".ndjson") || done.includes(name)) continue;
      const file = path.join(folder, name);
      try {
        await stat(file);
      } catch {
        continue; // a rename event for a file that is gone
      }
      const code = await runImport({
        args: ["--file", file, "--store", storeDir],
        env: {},
        stdin: process.stdin,
        stdout: quiet,
        stderr: quiet,
      });
      if (code === 0) done.push(name);
    }
  } catch (error) {
    if ((error as Error).name !== "AbortError") throw error;
  }
  return done;
}
