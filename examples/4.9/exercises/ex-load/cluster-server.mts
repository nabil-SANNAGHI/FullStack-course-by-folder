// file: examples/4.9/exercises/ex-load/cluster-server.mts
// Given, not to edit: a two-worker cluster on port 0 for check-load.sh. Prints one line,
// `READY port=<n> workers=2`, when both workers listen. `/missing` answers 404, every
// other path 200 with the worker's pid in the x-worker-pid header. It ends itself after
// 50 s, and on SIGTERM, killing the workers by pid first.
import cluster from "node:cluster";
import http from "node:http";

if (cluster.isPrimary) {
  const pids: number[] = [];
  const ports = new Set<number>();
  let listening = 0;
  cluster.on("listening", (_worker, address) => {
    ports.add(address.port);
    if (++listening === 2) {
      console.log(`READY port=${[...ports][0]} workers=${listening}`);
    }
  });
  for (let i = 0; i < 2; i++) pids.push(cluster.fork().process.pid as number);
  const stop = (): void => {
    for (const pid of pids) {
      try {
        process.kill(pid, "SIGKILL");
      } catch {
        // already gone
      }
    }
    process.exit(0);
  };
  process.on("SIGTERM", stop);
  setTimeout(stop, 50_000);
} else {
  http.createServer((req, res) => {
    res.statusCode = req.url === "/missing" ? 404 : 200;
    res.setHeader("x-worker-pid", String(process.pid));
    res.end("ok\n");
  }).listen(0, "127.0.0.1");
}
