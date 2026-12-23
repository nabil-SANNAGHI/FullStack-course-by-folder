// file: examples/4.10/snapshot-signal.mts
// Starts a child with --heapsnapshot-signal=SIGUSR2 that keeps about 60 MiB of heap
// and times its own 10 ms timer. The parent sends SIGUSR2 by pid, waits (bounded) for
// the file, and reads VmRSS and VmHWM (peak RSS) from /proc (Linux only). A file over
// 150 MiB stops the run. The child runs in a temp folder that is removed in `finally`.
// Usage: node examples/4.10/snapshot-signal.mts [--samples]
import { spawn } from "node:child_process";
import { closeSync, mkdtempSync, openSync, readdirSync, readFileSync } from "node:fs";
import { readSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const MIB = 1024 * 1024;

if (process.argv[2] === "child") {
  const kept: string[][] = [];
  while (process.memoryUsage().heapUsed < Number(process.argv[3]) * MIB) {
    kept.push(Array.from({ length: 1_000 }, (_, i) => `order-${kept.length}-${i}`));
  }
  let last = performance.now();
  let widest = 0;
  setInterval(() => {
    const now = performance.now();
    widest = Math.max(widest, now - last);
    last = now;
  }, 10);
  setInterval(() => {
    console.log(`gap ${Math.round(widest - 10)}`);
    widest = 0;
  }, 250);
  console.log(`ready ${Math.round(process.memoryUsage().heapUsed / MIB)}`);
} else {
  const kb = (pid: number, field: string): number =>
    Number(new RegExp(`^${field}:\\s+(\\d+) kB`, "m")
      .exec(readFileSync(`/proc/${pid}/status`, "utf8"))?.[1]);
  const wait = async (done: () => boolean, ms: number): Promise<void> => {
    const end = Date.now() + ms;
    while (!done()) {
      if (Date.now() > end) throw new Error("timed out");
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  };
  const dir = mkdtempSync(join(tmpdir(), "snap-"));
  const env = { ...process.env };
  delete env["NODE_OPTIONS"];
  const child = spawn(
    process.execPath,
    ["--heapsnapshot-signal=SIGUSR2", process.argv[1] ?? "", "child", "60"],
    { cwd: dir, env, stdio: ["ignore", "pipe", "inherit"] },
  );
  const pid = child.pid ?? 0;
  const lines: string[] = [];
  child.stdout.setEncoding("utf8");
  child.stdout.on("data", (chunk: string) => lines.push(...chunk.trim().split("\n")));
  try {
    await wait(() => lines.length > 0, 30_000);
    const heap = lines[0]?.replace("ready ", "");
    const rss = kb(pid, "VmRSS");
    const hwm = kb(pid, "VmHWM");
    const seen = lines.length;
    process.kill(pid, "SIGUSR2");
    const gaps = (): number[] => lines.slice(seen).map((l) => Number(l.slice(4)));
    const files = (): string[] =>
      readdirSync(dir).filter((f) => f.endsWith(".heapsnapshot"));
    await wait(() => {
      const [file] = files();
      if (file !== undefined && statSync(join(dir, file)).size > 150 * MIB) {
        throw new Error("snapshot over 150 MiB: stop");
      }
      return gaps().some((gap) => gap >= 100);
    }, 30_000);
    const peak = kb(pid, "VmHWM");
    const name = files()[0] ?? "";
    const path = join(dir, name);
    const bytes = statSync(path).size;
    const head = Buffer.alloc(12);
    const fd = openSync(path, "r");
    readSync(fd, head, 0, 12, 0);
    closeSync(fd);
    if (process.argv[2] === "--samples") {
      console.log(`child heapUsed ${heap} MiB`);
      console.log(`file bytes ${bytes}`);
      console.log(`longest timer gap ${Math.max(...gaps())} ms`);
      console.log(`VmRSS before ${rss} kB, VmHWM before ${hwm} kB, after ${peak} kB`);
      console.log(`VmHWM after / VmRSS before = ${(peak / rss).toFixed(1)}`);
    } else {
      const m = /^Heap\.\d{8}\.\d{6}\.(\d+)\.(\d+)\.(\d+)\.heapsnapshot$/.exec(name);
      console.log(`files written: ${files().length}`);
      console.log(`name: Heap.<yyyymmdd>.<hhmmss>.<pid>.<tid>.<seq>.heapsnapshot`);
      console.log(`name matches that shape: ${m !== null}`);
      console.log(`pid in the name is the child's: ${m?.[1] === String(pid)}`);
      console.log(`file starts with ${JSON.stringify(head.toString("utf8"))}`);
      const slow = gaps().some((gap) => gap >= 100);
      console.log(`a timer gap of 100 ms or more followed the signal: ${slow}`);
      console.log(`file mode: ${(statSync(path).mode & 0o777).toString(8)}`);
    }
  } finally {
    try {
      process.kill(pid, "SIGKILL");
    } catch {
      // already gone
    }
    await wait(() => child.exitCode !== null || child.signalCode !== null, 5_000);
    rmSync(dir, { recursive: true, force: true });
  }
}
