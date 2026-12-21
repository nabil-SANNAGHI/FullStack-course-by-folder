// file: examples/4.5/readfile-limits.mts
// readFile of a 3 GiB sparse file (no disk used) and of a file with a dead signal.
import { mkdtemp, readFile, rm, truncate, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const dir = await mkdtemp(path.join(os.tmpdir(), "limits-"));
try {
  const big = path.join(dir, "big.bin");
  await writeFile(big, "");
  await truncate(big, 3 * 1024 ** 3);
  const failure = (error: unknown) => (error as NodeJS.ErrnoException).code;
  console.log("3 GiB:", await readFile(big).catch(failure));
  console.log("3 GiB, utf8:", await readFile(big, "utf8").catch(failure));
  const small = path.join(dir, "small.txt");
  await writeFile(small, "order\n");
  const dead = AbortSignal.abort();
  console.log("aborted signal:", await readFile(small, { signal: dead }).catch(failure));
} finally {
  await rm(dir, { recursive: true, force: true });
}
