// file: examples/4.5/exercises/ex-guard/check-guard.mjs
// Usage (repository root): node examples/4.5/exercises/ex-guard/check-guard.mjs
// Solution: SOLUTION=1, same command (checks examples/4.5/solutions/ex-guard).
import { mkdir, mkdtemp, realpath, rm, symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-guard` : here;
const { resolveUnder } = await import(pathToFileURL(`${dir}/guard.mts`).href);
setTimeout(() => {
  console.log("FAIL: timed out after 30 s");
  process.exit(1);
}, 30_000).unref();

const work = await realpath(await mkdtemp(path.join(os.tmpdir(), "ex-guard-")));
let failed = 0;
try {
  const base = path.join(work, "data");
  await mkdir(path.join(base, "sub"), { recursive: true });
  await mkdir(path.join(work, "data2")); // shares the prefix of base
  await writeFile(path.join(work, "data2", "x"), "other");
  await writeFile(path.join(base, "sub", "a.json"), "{}");
  let links = true;
  try {
    await symlink(path.join(work, "data2"), path.join(base, "link"));
    // a dangling link: its target does not exist yet, and lies outside base
    await symlink(path.join(work, "data2", "new"), path.join(base, "dangling"));
  } catch {
    links = false;
    console.log("SKIP: this platform could not create a symlink (link case)");
  }
  const inBase = (name) => path.join(base, name);
  const table = [
    ["a.json", inBase("a.json")],
    ["sub/a.json", inBase("sub/a.json")],
    ["../x", null],
    ["../data2/x", null],
    ["/etc/passwd", null],
    ["a/../../x", null],
    [".", null],
    ["..a", inBase("..a")],
    ["%2e%2e/x", inBase("%2e%2e/x")],
    ["sub/new.txt", inBase("sub/new.txt")], // a new file is fine
    ["sub/deep/new.txt", inBase("sub/deep/new.txt")],
    ...(links
      ? [["link/x", null], ["link/new.txt", null], ["dangling", null]]
      : []),
  ];
  for (const [user, want] of table) {
    const got = await resolveUnder(base, user);
    const pass = got === want;
    if (!pass) failed += 1;
    const shown = got === null ? "null" : path.relative(work, got);
    console.log(`${pass ? "ok  " : "FAIL"} ${JSON.stringify(user)} -> ${shown}`);
  }
} finally {
  await rm(work, { recursive: true, force: true });
}
if (failed === 0) console.log("PASS: every row of the table");
else {
  console.log(`FAIL: ${failed} rows wrong; compare with path.relative, then realpath`);
  process.exitCode = 1;
}
