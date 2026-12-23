// file: examples/4.9/scale-memory.mts
// The resident set size (VmRSS, from /proc, Linux only) of the primary and of four
// idle cluster workers that each listen on the shared port.
import cluster from "node:cluster";
import http from "node:http";
import { readFileSync } from "node:fs";
import { once } from "node:events";

const mib = (pid: number): number => {
  const text = readFileSync(`/proc/${pid}/status`, "utf8");
  return Number(/VmRSS:\s+(\d+) kB/.exec(text)?.[1]) / 1024;
};

if (cluster.isPrimary) {
  let listening = 0;
  const ready = new Promise<void>((resolve) => {
    cluster.on("listening", () => { if (++listening === 4) resolve(); });
  });
  const workers = [1, 2, 3, 4].map(() => cluster.fork());
  try {
    await Promise.race([ready, new Promise((_, no) =>
      setTimeout(() => no(new Error("workers did not listen")), 10_000))]);
    console.log(`primary ${Math.round(mib(process.pid))} MiB`);
    for (const w of workers) {
      console.log(`worker ${w.id} ${Math.round(mib(w.process.pid as number))} MiB`);
    }
  } finally {
    for (const worker of workers) worker.process.kill("SIGKILL");
    await Promise.race([
      Promise.all(workers.map((w) => w.isDead() ? 0 : once(w, "exit"))),
      new Promise((resolve) => setTimeout(resolve, 3000)),
    ]);
  }
} else {
  http.createServer((_req, res) => res.end("ok\n")).listen(0, "127.0.0.1");
}
