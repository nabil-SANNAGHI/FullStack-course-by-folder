// file: examples/4.5/handles.mts
// Descriptors, FileHandle and leaks. Mode in argv[2]: count, gc or emfile.
// Counts entries in /proc/self/fd (Linux only).
import fs from "node:fs";
import { mkdtemp, open, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const mode = process.argv[2] ?? "count";
const fds = () => fs.readdirSync("/proc/self/fd").length;
const dir = await mkdtemp(path.join(os.tmpdir(), "handles-"));
const file = path.join(dir, "orders.ndjson");
await writeFile(file, '{"id":1}\n');
try {
  console.log(`mode ${mode}, fresh process: ${fds()} descriptors`);
  if (mode === "count") {
    const fh = await open(file);
    console.log(`opened fd ${fh.fd}: ${fds()}`);
    await fh.close();
    console.log(`closed: ${fds()}`);
    let kept: Awaited<ReturnType<typeof open>>;
    {
      await using scoped = await open(file);
      kept = scoped;
      console.log(`inside await using: ${fds()}`);
    }
    console.log(`after the block: ${fds()}`);
    await kept.read(Buffer.alloc(1), 0, 1, 0).catch((error: NodeJS.ErrnoException) => {
      console.log(`read on closed handle: ${error.code} ${error.message}`);
    });
  } else if (mode === "gc") {
    process.on("exit", (code) => console.log(`exit code ${code}`));
    void (async () => {
      await open(file); // dropped: never closed
    })();
    await new Promise((resolve) => setTimeout(resolve, 20));
    (globalThis as unknown as { gc: () => void }).gc();
    await new Promise((resolve) => setTimeout(resolve, 50));
    console.log("still running");
  } else {
    const opened: unknown[] = [];
    try {
      for (;;) opened.push(fs.openSync(file, "r"));
    } catch (error) {
      const e = error as NodeJS.ErrnoException;
      console.log(`openSync failed after ${opened.length}: ${e.code} ${e.syscall}`);
    }
    for (const fd of opened) fs.closeSync(fd as number);
    console.log(`all closed: ${fds()}`);
    const handles = [];
    try {
      for (;;) handles.push(await open(file));
    } catch (error) {
      const e = error as NodeJS.ErrnoException;
      console.log(`open() rejected after ${handles.length}: ${e.code}`);
    }
    for (const fh of handles) await fh.close();
    console.log(`all closed: ${fds()}`);
  }
} finally {
  await rm(dir, { recursive: true, force: true });
}
