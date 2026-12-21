// file: examples/4.5/atomic-mode.mts
// Three caveats of the Lab A writer: a stale temporary, the mode and a symlink target.
import { chmod, lstat, mkdtemp, readFile, rm, stat } from "node:fs/promises";
import { symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { writeFileAtomic } from "../../acme-orders/server/src/store/atomic-write.mts";

const dir = await mkdtemp(path.join(os.tmpdir(), "atomic-mode-"));
const modeOf = async (file: string) => ((await stat(file)).mode & 0o777).toString(8);
const gone = (file: string) => lstat(file).then(() => false, () => true);
try {
  // The first temporary name is .<base>.<pid>-0.tmp: the module's counter starts at 0.
  const stale = path.join(dir, `.stale.json.${process.pid}-0.tmp`);
  await writeFile(stale, "left by an earlier process");
  const target = path.join(dir, "stale.json");
  const code = await writeFileAtomic(target, "x").then(() => "ok", (e) => e.code);
  console.log("first write over a stale temporary:", code);
  console.log("stale file removed by the failed call:", await gone(stale));
  await writeFileAtomic(target, "x");
  console.log("second write:", await readFile(target, "utf8"));

  const secret = path.join(dir, "secret.json");
  await writeFile(secret, "old");
  await chmod(secret, 0o600);
  console.log("mode before:", await modeOf(secret));
  await writeFileAtomic(secret, "new");
  console.log("mode after :", await modeOf(secret));

  const real = path.join(dir, "real.json");
  const link = path.join(dir, "link.json");
  await writeFile(real, "old");
  await symlink(real, link);
  await writeFileAtomic(link, "new");
  console.log("link is still a symlink:", (await lstat(link)).isSymbolicLink());
  console.log("real file now holds:", await readFile(real, "utf8"));
} finally {
  await rm(dir, { recursive: true, force: true });
}
