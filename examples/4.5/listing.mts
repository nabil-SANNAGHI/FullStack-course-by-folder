// file: examples/4.5/listing.mts
// Names of files: fs.glob (a pattern) and readdir (one folder, or recursive).
import { glob, mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const dir = await mkdtemp(path.join(os.tmpdir(), "listing-"));
try {
  await mkdir(path.join(dir, "sub"));
  for (const name of ["a.ndjson", "b.json", "sub/c.ndjson"]) {
    await writeFile(path.join(dir, name), "{}\n");
  }
  const found: string[] = [];
  for await (const name of glob("**/*.ndjson", { cwd: dir })) found.push(name);
  console.log("glob    :", found.sort());
  console.log("readdir :", (await readdir(dir)).sort());
  console.log("recursive:", (await readdir(dir, { recursive: true })).sort());
  const typed = (await readdir(dir, { withFileTypes: true }))
    .sort((a, b) => a.name.localeCompare(b.name));
  console.log("types   :", typed.map((d) => `${d.name}${d.isDirectory() ? "/" : ""}`));
} finally {
  await rm(dir, { recursive: true, force: true });
}
