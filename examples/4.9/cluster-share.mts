// file: examples/4.9/cluster-share.mts
// One file, two roles. The primary forks four workers that all listen(0), then sends
// 40 requests and counts which worker answered. Usage: <rr|none> <close|keepalive>.
import cluster from "node:cluster";
import http from "node:http";
import { once } from "node:events";

const [policy = "rr", mode = "close"] = process.argv.slice(2);

if (cluster.isPrimary) {
  cluster.schedulingPolicy = policy === "none" ? cluster.SCHED_NONE : cluster.SCHED_RR;
  const label = cluster.schedulingPolicy === cluster.SCHED_RR ? "SCHED_RR" : "SCHED_NONE";
  console.log(`policy ${label}, ${mode}`);
  const ports = new Set<number>();
  const ready = new Promise<void>((resolve) => {
    let listening = 0;
    cluster.on("listening", (_worker, address) => {
      ports.add(address.port);
      if (++listening === 4) resolve();
    });
  });
  const workers = [1, 2, 3, 4].map(() => cluster.fork());
  const counts = new Map<number, number>();
  try {
    await Promise.race([ready, new Promise((_, no) =>
      setTimeout(() => no(new Error("workers did not listen")), 5000))]);
    const port = [...ports][0];
    const agent = mode === "keepalive"
      ? new http.Agent({ keepAlive: true, maxSockets: 1 })
      : false;
    for (let i = 0; i < 40; i++) {
      const pid = await new Promise<number>((resolve, reject) => {
        http.get({ port, host: "127.0.0.1", agent }, (res) => {
          res.resume();
          res.on("end", () => resolve(Number(res.headers["x-worker-pid"])));
        }).on("error", reject);
      });
      counts.set(pid, (counts.get(pid) ?? 0) + 1);
    }
    if (agent) agent.destroy();
    console.log(`distinct ports reported: ${ports.size}`);
    for (const worker of workers) {
      const n = counts.get(worker.process.pid as number) ?? 0;
      console.log(`worker ${worker.id}: ${n}`);
    }
  } finally {
    for (const worker of workers) worker.process.kill("SIGKILL");
    await Promise.race([
      Promise.all(workers.map((w) => w.isDead() ? 0 : once(w, "exit"))),
      new Promise((resolve) => setTimeout(resolve, 3000)),
    ]);
  }
} else {
  http.createServer((_req, res) => {
    res.setHeader("x-worker-pid", String(process.pid));
    res.end("ok\n");
  }).listen(0, "127.0.0.1");
}
