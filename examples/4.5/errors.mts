// file: examples/4.5/errors.mts
// What fails and how: the code, the syscall and the errno of common file errors.
import { mkdir, mkdtemp, readFile, rm, rmdir } from "node:fs/promises";
import { stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const dir = await mkdtemp(path.join(os.tmpdir(), "errors-"));
const file = path.join(dir, "orders.json");

async function attempt(label: string, call: () => Promise<unknown>): Promise<void> {
  try {
    await call();
    console.log(`${label}: ok`);
  } catch (error) {
    const e = error as NodeJS.ErrnoException;
    console.log(`${label}: ${e.code} syscall=${e.syscall} errno=${e.errno}`);
  }
}

try {
  await writeFile(file, "[]");
  await mkdir(path.join(dir, "full"));
  await writeFile(path.join(dir, "full", "a.txt"), "x");
  await attempt("readFile missing", () => readFile(path.join(dir, "nope.json")));
  const deep = path.join(dir, "a", "b");
  await attempt("writeFile, missing folder", () => writeFile(deep, "x"));
  await attempt('writeFile flag "wx"', () => writeFile(file, "[]", { flag: "wx" }));
  await attempt("mkdir existing", () => mkdir(dir));
  await attempt("mkdir recursive existing", () => mkdir(dir, { recursive: true }));
  await attempt("readFile of a folder", () => readFile(dir));
  await attempt("rmdir not empty", () => rmdir(path.join(dir, "full")));
  await attempt("rm missing", () => rm(path.join(dir, "nope")));
  await attempt("rm missing, force", () => rm(path.join(dir, "nope"), { force: true }));
  await attempt("null byte in path", () => readFile(`${dir}/a\0b`));

  console.log("umask:", process.umask().toString(8).padStart(3, "0"));
  const mode = async (f: string) => ((await stat(f)).mode & 0o777).toString(8);
  const plain = path.join(dir, "plain.txt");
  const secret = path.join(dir, "secret.txt");
  await writeFile(plain, "x");
  await writeFile(secret, "x", { mode: 0o600 });
  console.log("default mode:", await mode(plain), "mode 0o600:", await mode(secret));
} finally {
  await rm(dir, { recursive: true, force: true });
}
