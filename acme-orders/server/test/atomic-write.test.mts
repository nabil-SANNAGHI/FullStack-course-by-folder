// file: acme-orders/server/test/atomic-write.test.mts
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { access, mkdtemp, readdir, readFile } from "node:fs/promises";
import { rm, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { writeFileAtomic } from "../src/store/atomic-write.mts";

// A hung child fails its test after 30 s instead of hanging npm test.
const limit = { timeout: 30_000 };

// Every test gets its own folder and removes it, even when an assertion fails.
async function inFolder(body: (folder: string) => Promise<void>): Promise<void> {
  const folder = await mkdtemp(path.join(os.tmpdir(), "atomic-"));
  try {
    await body(folder);
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

test("new and replaced content arrive whole and leave no temporary", limit, async () => {
  await inFolder(async (folder) => {
    const target = path.join(folder, "orders.json");
    await writeFileAtomic(target, "first");
    assert.equal(await readFile(target, "utf8"), "first");
    await writeFileAtomic(target, new TextEncoder().encode("second, longer"));
    assert.equal(await readFile(target, "utf8"), "second, longer");
    assert.deepEqual(await readdir(folder), ["orders.json"]);
  });
});

test("the mode option is the mode the umask allows", limit, async () => {
  await inFolder(async (folder) => {
    const target = path.join(folder, "secret.json");
    await writeFileAtomic(target, "x", { mode: 0o640 });
    const mode = (await stat(target)).mode & 0o777;
    assert.equal(mode, 0o640 & ~process.umask());
  });
});

test("a failure before the rename keeps the old file, no temp", limit, async () => {
  await inFolder(async (folder) => {
    const target = path.join(folder, "orders.json");
    await writeFile(target, "old");
    let seen = "";
    const boom = new Error("boom");
    await assert.rejects(
      writeFileAtomic(target, "new", {
        beforeRename: async (temp) => {
          seen = temp;
          await access(temp); // the temporary exists while the hook runs
          throw boom;
        },
      }),
      (error) => error === boom,
    );
    assert.equal(path.dirname(seen), folder);
    assert.equal(await readFile(target, "utf8"), "old");
    assert.deepEqual(await readdir(folder), ["orders.json"]);
  });
});

test("a missing folder rejects ENOENT and creates nothing", limit, async () => {
  await inFolder(async (folder) => {
    const target = path.join(folder, "missing", "orders.json");
    await assert.rejects(writeFileAtomic(target, "x"), { code: "ENOENT" });
    assert.deepEqual(await readdir(folder), []);
  });
});

test("a process killed before the rename leaves the old file", limit, async () => {
  await inFolder(async (folder) => {
    const target = path.join(folder, "orders.json");
    await writeFile(target, "old content");
    const fixture = new URL("./fixtures/crash-after-temp.mts", import.meta.url);
    const args = [fileURLToPath(fixture), target];
    const child = spawn(process.execPath, args, { stdio: "ignore" });
    try {
      const [code, signal] = await once(child, "exit");
      assert.equal(code, null);
      assert.equal(signal, "SIGKILL");
    } finally {
      child.kill("SIGKILL"); // no effect when it already died
    }
    assert.equal(await readFile(target, "utf8"), "old content");
    const names = (await readdir(folder)).sort();
    assert.equal(names.length, 2);
    assert.match(names[0] ?? "", /^\.orders\.json\.\d+-\d+\.tmp$/);
    assert.equal(names[1], "orders.json");
  });
});
