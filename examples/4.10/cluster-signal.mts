// file: examples/4.10/cluster-signal.mts
// Does a cluster worker honour --heapsnapshot-signal? The parent starts a "primary"
// (this file) with the flag in a temp folder. The primary forks two idle workers and
// prints their pids. The parent signals the first worker's pid with SIGUSR2, waits
// (bounded) for a snapshot file and reads the pid in the file's name. The heaps are
// small. Every process is killed by pid in `finally`; the folder is removed.
// Usage: node examples/4.10/cluster-signal.mts
import cluster from "node:cluster";
import { spawn } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

if (cluster.isPrimary && process.argv[2] === "primary") {
  const pids: number[] = [];
  for (let i = 0; i < 2; i++) {
    const worker = cluster.fork();
    worker.on("message", (pid: number) => {
      pids.push(pid);
      if (pids.length === 2) console.log(`workers ${pids.join(" ")}`);
    });
  }
} else if (cluster.isWorker) {
  process.send?.(process.pid);
  setInterval(() => undefined, 1_000);
} else {
  const wait = async (done: () => boolean, ms: number): Promise<boolean> => {
    const end = Date.now() + ms;
    while (!done()) {
      if (Date.now() > end) return false;
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    return true;
  };
  const dir = mkdtempSync(join(tmpdir(), "cluster-"));
  const env = { ...process.env };
  delete env["NODE_OPTIONS"];
  const flags = ["--heapsnapshot-signal=SIGUSR2", process.argv[1] ?? "", "primary"];
  const primary = spawn(process.execPath, flags, { cwd: dir, env, stdio: "pipe" });
  let out = "";
  primary.stdout.setEncoding("utf8");
  primary.stdout.on("data", (chunk: string) => (out += chunk));
  const files = (): string[] =>
    readdirSync(dir).filter((f) => f.endsWith(".heapsnapshot"));
  let pids: number[] = [];
  try {
    const up = await wait(() => out.includes("workers"), 20_000);
    if (!up) throw new Error("no workers");
    pids = out.trim().split(" ").slice(1).map(Number);
    const [first = 0, second = 0] = pids;
    process.kill(first, "SIGUSR2");
    const wrote = await wait(() => files().length > 0, 30_000);
    await wait(() => false, 500); // a short pause, to see whether a second file appears
    const name = files()[0] ?? "";
    const named = /^Heap\.\d{8}\.\d{6}\.(\d+)\./.exec(name)?.[1];
    console.log(`signalled the first worker; a file appeared: ${wrote}`);
    console.log(`files: ${files().length}`);
    console.log(`pid in the name is the first worker's: ${named === String(first)}`);
    console.log(`... the second worker's: ${named === String(second)}`);
    console.log(`... the primary's: ${named === String(primary.pid)}`);
  } finally {
    for (const pid of [...pids, primary.pid ?? 0]) {
      try {
        process.kill(pid, "SIGKILL");
      } catch {
        // already gone
      }
    }
    await wait(() => primary.exitCode !== null || primary.signalCode !== null, 5_000);
    rmSync(dir, { recursive: true, force: true });
  }
}
