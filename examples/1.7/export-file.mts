// file: examples/1.7/export-file.mts
// Node.js's file API (Chapter 4.5): a CSV export written into a temporary folder.
import { existsSync, mkdtempDisposableSync } from "node:fs";
import { open, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ValidationError } from "./app-error.mts";

interface Row {
  readonly ref: string;
  readonly total: number; // integer minor units
}

let lastFolder = ""; // kept only so the demo can check the folder afterwards

async function exportCsv(rows: readonly Row[]): Promise<string> {
  // tmpdir(): the system's temporary folder; join(): joins path parts.
  // mkdtempDisposableSync creates a new folder; disposing it deletes the folder.
  using folder = mkdtempDisposableSync(join(tmpdir(), "acme-export-"));
  lastFolder = folder.path;
  const path = join(folder.path, "orders.csv");
  {
    // open() resolves to a FileHandle; await using awaits its async close
    await using file = await open(path, "w");
    await file.write("id,total\n"); // write(): append text to the file
    for (const row of rows) {
      if (row.total < 0) throw new ValidationError(`negative total in ${row.ref}`);
      await file.write(`${row.ref},${row.total}\n`);
    }
  } // the file is closed here, before we read it back
  // readFile(): the whole file as text; await: dispose the folder only after it
  return await readFile(path, "utf8");
} // the folder and the file in it are deleted here

async function run(label: string, rows: readonly Row[]): Promise<void> {
  try {
    const text = await exportCsv(rows);
    console.log(text.trimEnd()); // trimEnd(): without the final line break
  } catch (error: unknown) {
    console.log(`${label}: ${String(error)}`);
  }
  const exists = existsSync(lastFolder); // existsSync(): true if the path exists
  console.log(`${label}: temp folder exists after the block: ${exists}`);
}

async function main(): Promise<void> {
  await run("good", [{ ref: "A-1001", total: 2500 }]);
  await run("bad", [{ ref: "A-1002", total: -5 }]);
}

main();
