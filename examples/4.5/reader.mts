// file: examples/4.5/reader.mts
// A reader loops while a writer replaces a 1 MB file 200 times.
// Modes: direct (writeFile over the file), atomic (temp file plus rename).
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { writeFileAtomic } from "./write-atomic.mts";

const mode = process.argv[2] ?? "direct";
const SIZE = 1_000_000;
const dir = await mkdtemp(path.join(os.tmpdir(), "reader-"));
try {
  const file = path.join(dir, "index.json");
  await writeFile(file, "a".repeat(SIZE));
  let writing = true;
  const writer = (async () => {
    for (let i = 0; i < 200; i++) {
      const data = String.fromCharCode(97 + (i % 26)).repeat(SIZE);
      if (mode === "atomic") await writeFileAtomic(file, data);
      else await writeFile(file, data);
    }
    writing = false;
  })();
  let reads = 0, empty = 0, partial = 0;
  while (writing) {
    const size = (await readFile(file)).length;
    reads++;
    if (size === 0) empty++;
    else if (size < SIZE) partial++;
  }
  await writer;
  console.log(`${mode}: ${reads} reads, ${empty} empty, ${partial} partial`);
} finally {
  await rm(dir, { recursive: true, force: true });
}
