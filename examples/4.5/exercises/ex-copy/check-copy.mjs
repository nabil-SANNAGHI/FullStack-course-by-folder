// file: examples/4.5/exercises/ex-copy/check-copy.mjs
// Usage (repository root): node examples/4.5/exercises/ex-copy/check-copy.mjs
// Solution: SOLUTION=1, same command (checks examples/4.5/solutions/ex-copy).
import { mkdtemp, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-copy` : here;
const { copyAtomic } = await import(pathToFileURL(`${dir}/copy.mts`).href);
setTimeout(() => {
  console.log("FAIL: timed out after 30 s");
  process.exit(1);
}, 30_000).unref();

let ok = true;
const test = (name, pass) => {
  console.log(`${pass ? "ok  " : "FAIL"} ${name}`);
  ok &&= pass;
};
const work = await mkdtemp(path.join(os.tmpdir(), "ex-copy-"));
try {
  const from = path.join(work, "from.bin");
  const to = path.join(work, "to.bin");
  const data = Buffer.alloc(3 * 1024 * 1024, "acme-orders ");
  await writeFile(from, data);
  await writeFile(to, "OLD");

  let seen = { called: false, old: "", sameFolder: false, tempSize: -1 };
  await copyAtomic(from, to, {
    beforeRename: async (temp) => {
      seen = {
        called: true,
        old: await readFile(to, "utf8"),
        sameFolder: path.dirname(temp) === work,
        tempSize: (await stat(temp)).size,
      };
    },
  });
  console.log(`at the seam: ${JSON.stringify(seen)}`);
  test("beforeRename ran", seen.called);
  test("the target was still the old file at the seam", seen.old === "OLD");
  test("the temporary was in the target's folder, fully written",
    seen.sameFolder && seen.tempSize === data.length);
  test("afterwards the target equals the source", (await readFile(to)).equals(data));
  test("no temporary left", (await readdir(work)).sort().join() === "from.bin,to.bin");

  await writeFile(to, "OLD");
  let message = "";
  try {
    await copyAtomic(from, to, {
      beforeRename: () => {
        throw new Error("crash before rename");
      },
    });
  } catch (error) {
    message = error.message;
  }
  test("a failure at the seam is rethrown", message === "crash before rename");
  test("and leaves the old target and no temporary",
    (await readFile(to, "utf8")) === "OLD" &&
      (await readdir(work)).sort().join() === "from.bin,to.bin");

  let code = "";
  try {
    await copyAtomic(path.join(work, "missing"), to);
  } catch (error) {
    code = error.code;
  }
  test("a missing source gives ENOENT", code === "ENOENT");
  test("and the old target survives, no temporary",
    (await readFile(to, "utf8")) === "OLD" &&
      (await readdir(work)).sort().join() === "from.bin,to.bin");
} finally {
  await rm(work, { recursive: true, force: true });
}
if (ok) console.log("PASS: the target is the old file or the whole new one");
else {
  console.log("FAIL: stream into a temporary, call the seam, rename, clean up on error");
  process.exitCode = 1;
}
