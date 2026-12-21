// file: examples/4.5/guard.mts
// One lexical guard for a user-supplied name under a base folder, two wrong versions
// and a symlink that passes it.
import { mkdir, mkdtemp, readFile, realpath, rm } from "node:fs/promises";
import { symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

export function isInside(base: string, full: string): boolean {
  const rel = path.relative(base, full);
  const up = rel === ".." || rel.startsWith(".." + path.sep);
  return rel !== "" && !up && !path.isAbsolute(rel);
}

export function guard(base: string, user: string): string | null {
  const full = path.resolve(base, user);
  return isInside(base, full) ? full : null;
}

const base = "/data";
console.log("input            guard  prefix dots   (true = allowed)");
for (const user of ["a.json", "sub/a.json", "../x", "../data2/x", "/etc/passwd",
  "a/../../x", "..a", "%2e%2e/x"]) {
  const full = path.resolve(base, user);
  const rel = path.relative(base, full);
  const cells = [user.padEnd(16), String(guard(base, user) !== null).padEnd(6),
    String(full.startsWith(base)).padEnd(6), String(!rel.startsWith(".."))];
  console.log(cells.join(" "));
}

const root = await mkdtemp(path.join(os.tmpdir(), "guard-"));
try {
  const inner = path.join(root, "base");
  await mkdir(inner);
  await mkdir(path.join(root, "outside"));
  await writeFile(path.join(root, "outside", "secret.txt"), "secret");
  await symlink(path.join(root, "outside"), path.join(inner, "link"));
  const full = guard(inner, "link/secret.txt");
  console.log("symlink passes the guard:", full !== null);
  console.log("reads:", await readFile(full ?? "", "utf8"));
  const real = await realpath(full ?? "");
  console.log("realpath inside base:", isInside(await realpath(inner), real));
} finally {
  await rm(root, { recursive: true, force: true });
}
