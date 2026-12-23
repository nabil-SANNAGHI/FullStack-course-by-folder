// file: examples/4.11/shutdown-lines-lost.mts
// A logger whose sink settles 20 ms late: a child exits at once, or after flush().
// The parent counts the lines that reached the file. `child <mode>` is the child.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { appendFile, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

if (process.argv[2] === "child") {
  const pending = new Set<Promise<void>>();
  const log = (line: string): void => {
    const write = sleep(20).then(() => appendFile(process.argv[4] ?? "", `${line}\n`));
    pending.add(write);
    void write.finally(() => pending.delete(write));
  };
  const flush = async (): Promise<void> => {
    while (pending.size > 0) await Promise.all([...pending]);
  };
  log("first line");
  log("last line");
  if (process.argv[3] === "flush") await flush();
  process.exit(0);
} else {
  const dir = await mkdtemp(join(tmpdir(), "lines-"));
  try {
    for (const mode of ["exit at once", "flush then exit"]) {
      const word = mode.split(" ")[0] ?? "";
      const file = join(dir, `${word}.log`);
      const args = [process.argv[1] ?? "", "child", word, file];
      const child = spawn(process.execPath, args);
      await once(child, "close");
      await sleep(100);
      const text = await readFile(file, "utf8").catch(() => "");
      const lines = text.split("\n").filter((l) => l !== "");
      console.log(`${mode}: ${lines.length} of 2 lines reached the file`);
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
