// file: examples/4.5/fsync-cost.mts
// 200 files of 4,096 bytes: open, write, close, with and without sync(). Two rounds.
import { mkdtemp, open, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const dir = await mkdtemp(path.join(os.tmpdir(), "fsync-"));
const block = Buffer.alloc(4_096, 120);
try {
  for (const round of [1, 2]) {
    for (const withSync of [false, true]) {
      const start = performance.now();
      for (let i = 0; i < 200; i++) {
        const handle = await open(path.join(dir, `f-${withSync}-${round}-${i}`), "w");
        await handle.write(block);
        if (withSync) await handle.sync();
        await handle.close();
      }
      const ms = Math.round(performance.now() - start);
      console.log(`round ${round}, sync ${withSync}: ${ms} ms`);
    }
  }
} finally {
  await rm(dir, { recursive: true, force: true });
}
