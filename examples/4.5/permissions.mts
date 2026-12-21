// file: examples/4.5/permissions.mts
// A file with mode 000: who can read it? Run as root and as another user.
import { access, chmod, constants, mkdtemp, open, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const dir = await mkdtemp(path.join(os.tmpdir(), "perm-"));
const file = path.join(dir, "locked.txt");
try {
  await writeFile(file, "x");
  await chmod(file, 0o000);
  console.log("uid:", process.getuid?.());
  for (const [label, call] of [
    ["open", async () => (await open(file, "r")).close()],
    ["access R_OK", () => access(file, constants.R_OK)],
  ] as const) {
    try {
      await call();
      console.log(`${label}: ok`);
    } catch (error) {
      const e = error as NodeJS.ErrnoException;
      console.log(`${label}: ${e.code} syscall=${e.syscall} errno=${e.errno}`);
    }
  }
} finally {
  await rm(dir, { recursive: true, force: true });
}
