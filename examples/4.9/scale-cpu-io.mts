// file: examples/4.9/scale-cpu-io.mts
// N cluster workers; /cpu spins 10 ms in the handler, /io waits 10 ms on a timer.
// The primary is the load generator (400 requests, 16 connections). Usage: <workers>.
import cluster from "node:cluster";
import http from "node:http";
import { once } from "node:events";
import { loadRun } from "./load.mts";

const count = Number(process.argv[2] ?? "1");

if (cluster.isPrimary) {
  const ports = new Set<number>();
  let listening = 0;
  const ready = new Promise<void>((resolve) => {
    cluster.on("listening", (_worker, address) => {
      ports.add(address.port);
      if (++listening === count) resolve();
    });
  });
  const workers = Array.from({ length: count }, () => cluster.fork());
  try {
    await Promise.race([ready, new Promise((_, no) =>
      setTimeout(() => no(new Error("workers did not listen")), 10_000))]);
    const port = [...ports][0] as number;
    for (const path of ["/cpu", "/io"]) {
      const r = await loadRun(port, path, 400, 16);
      const row = [`${path} workers ${count}`, `rps ${Math.round(r.rps)}`,
        `p50 ${Math.round(r.p50)} ms`, `p99 ${Math.round(r.p99)} ms`];
      console.log(row.join(", "));
    }
  } finally {
    for (const worker of workers) worker.process.kill("SIGKILL");
    await Promise.race([
      Promise.all(workers.map((w) => w.isDead() ? 0 : once(w, "exit"))),
      new Promise((resolve) => setTimeout(resolve, 3000)),
    ]);
  }
} else {
  http.createServer((req, res) => {
    if (req.url === "/cpu") {
      const end = performance.now() + 10;
      while (performance.now() < end) { /* spin: the CPU is busy, not waiting */ }
      res.end("done\n");
    } else {
      setTimeout(() => res.end("done\n"), 10);
    }
  }).listen(0, "127.0.0.1");
}
