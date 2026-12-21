// file: examples/4.5/atomic.mts
// What a crash leaves behind. Modes: crash-direct, crash-temp, complete, exdev, dirsync.
// The crash modes run this file again as a child that kills itself with SIGKILL.
import { spawn } from "node:child_process";
import { mkdtemp, open, readdir, readFile, rename } from "node:fs/promises";
import { rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { writeFileAtomic } from "./write-atomic.mts";

const [mode = "complete", childDir] = process.argv.slice(2);
const OLD = '{"version":1}\n'; // 14 bytes
const NEW = JSON.stringify({ version: 2, pad: "y".repeat(1_004) }) + "\n"; // 1,027 bytes

function kill(): never {
  process.kill(process.pid, "SIGKILL");
  throw new Error("unreachable");
}

if (mode === "child-direct" && childDir) {
  const handle = await open(path.join(childDir, "snapshot.json"), "w");
  await handle.write(NEW.slice(0, 100)); // 100 of 1,027 bytes, then the crash
  kill();
} else if (mode === "child-temp" && childDir) {
  await writeFileAtomic(path.join(childDir, "snapshot.json"), NEW, async () => kill());
}

async function crash(child: string, dir: string): Promise<void> {
  const proc = spawn(process.execPath, [import.meta.filename, child, dir], {
    stdio: "ignore",
  });
  const timer = setTimeout(() => proc.kill("SIGKILL"), 10_000);
  const [code, signal] = await new Promise<[number | null, string | null]>((resolve) => {
    proc.on("exit", (c, s) => resolve([c, s]));
  });
  clearTimeout(timer);
  console.log(`child: code ${code}, signal ${signal}`);
}

const dir = await mkdtemp(path.join(os.tmpdir(), "atomic-"));
const target = path.join(dir, "snapshot.json");
const show = async (label: string) => {
  const text = await readFile(target, "utf8");
  const files = (await readdir(dir)).map((f) => f.replace(/\.\d+\./, ".<pid>."));
  console.log(`${label}: ${text.length} bytes, "${text.slice(0, 14).trim()}"`);
  console.log(`  folder: ${files.join(", ")}`);
};
try {
  await writeFile(target, OLD);
  if (mode === "crash-direct") {
    await crash("child-direct", dir);
    await show("after direct write");
  } else if (mode === "crash-temp") {
    await crash("child-temp", dir);
    await show("after crash before rename");
  } else if (mode === "complete") {
    await writeFileAtomic(target, NEW);
    await show("after atomic write");
  } else if (mode === "exdev") {
    const other = await mkdtemp(path.join("/dev/shm", "atomic-"));
    try {
      const temp = path.join(other, "snapshot.json.tmp");
      await writeFile(temp, NEW);
      await rename(temp, target).catch((error: NodeJS.ErrnoException) => {
        console.log("rename /dev/shm -> /tmp:", error.code, error.syscall);
      });
    } finally {
      await rm(other, { recursive: true, force: true });
    }
  } else if (mode === "dirsync") {
    await using folder = await open(dir, "r");
    await folder.sync();
    console.log("directory sync: done");
  }
} finally {
  await rm(dir, { recursive: true, force: true });
}
