// file: examples/4.5/leak-loops.mts
// Does `break` out of a for await loop close the file? Counts /proc/self/fd.
import fs from "node:fs";
import { mkdtemp, open, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";

const fds = () => fs.readdirSync("/proc/self/fd").length;
const settle = () => new Promise((resolve) => setTimeout(resolve, 50));
const dir = await mkdtemp(path.join(os.tmpdir(), "loops-"));
const file = path.join(dir, "lines.txt");
await writeFile(file, "order line\n".repeat(50_000)); // about 550 KB: several chunks
try {
  let before = fds();
  for await (const _chunk of fs.createReadStream(file)) break;
  await settle();
  console.log(`createReadStream, break: open delta ${fds() - before}`);

  await settle();
  before = fds();
  const input = fs.createReadStream(file);
  const rl = readline.createInterface({ input, crlfDelay: Infinity });
  for await (const _line of rl) break;
  await settle();
  console.log(`readline, break: delta ${fds() - before}, input.destroyed`,
    input.destroyed);
  input.destroy();
  await settle();
  console.log(`after input.destroy(): delta ${fds() - before}`);

  await settle();
  before = fds();
  const fh = await open(file);
  for await (const _line of fh.readLines()) break;
  console.log(`fh.readLines(), break: delta ${fds() - before}`);
  await fh.close();
  console.log(`after fh.close(): delta ${fds() - before}`);

  const full = await open(file);
  for await (const _line of full.readLines()) { /* read to the end */ }
  console.log("readLines read to the end: fd closed", full.fd === -1);
} finally {
  await rm(dir, { recursive: true, force: true });
}
