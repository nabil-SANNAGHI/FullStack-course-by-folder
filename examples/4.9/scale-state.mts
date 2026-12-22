// file: examples/4.9/scale-state.mts
// Three workers, each with the real order server and its own store opened on one folder.
// One POST, then six GETs, each on a new connection. The worker's pid is a response
// header, so the primary prints which worker (1, 2, 3) answered.
import cluster from "node:cluster";
import http from "node:http";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { createOrderServer } from "../../acme-orders/server/src/http/http-server.mts";
import { openOrderStore } from "../../acme-orders/server/src/store/file-store.mts";

const call = (port: number, method: string, url: string, body?: string) =>
  new Promise<{ status: number; pid: string }>((resolve, reject) => {
    const headers = { "content-type": "application/json" };
    const req = http.request({ port, host: "127.0.0.1", method, path: url, agent: false,
      headers }, (res) => {
      res.resume();
      res.on("end", () => resolve({ status: res.statusCode ?? 0,
        pid: String(res.headers["x-worker-pid"]) }));
    });
    req.on("error", reject);
    req.end(body);
  });

if (cluster.isPrimary) {
  const dir = await mkdtemp(path.join(tmpdir(), "acme-state-"));
  let port = 0;
  let listening = 0;
  const ready = new Promise<void>((resolve) => {
    cluster.on("listening", (_w, address) => {
      port = address.port;
      if (++listening === 3) resolve();
    });
  });
  const workers = [1, 2, 3].map(() => cluster.fork({ STORE_DIR: dir }));
  const ids = new Map(workers.map((w) => [String(w.process.pid), w.id]));
  try {
    await Promise.race([ready, new Promise((_, no) =>
      setTimeout(() => no(new Error("workers did not listen")), 10_000))]);
    const order = { ref: "A-1", tenantId: "t1", currency: "EUR",
      lines: [{ sku: "MUG", quantity: 1, unitPrice: "9.50" }] };
    const post = await call(port, "POST", "/orders", JSON.stringify(order));
    console.log(`POST /orders ${post.status} on worker ${ids.get(post.pid)}`);
    const seen: string[] = [];
    for (let i = 0; i < 6; i++) {
      const get = await call(port, "GET", "/orders/A-1");
      seen.push(`${get.status}@${ids.get(get.pid)}`);
    }
    console.log(`six GETs: ${seen.join(" ")}`);
  } finally {
    for (const worker of workers) worker.process.kill("SIGKILL");
    await Promise.race([
      Promise.all(workers.map((w) => w.isDead() ? 0 : once(w, "exit"))),
      new Promise((resolve) => setTimeout(resolve, 3000)),
    ]);
    await rm(dir, { recursive: true, force: true });
  }
} else {
  const store = await openOrderStore(process.env.STORE_DIR as string);
  const server = createOrderServer({ store, exportLines: () => Readable.from([]) });
  server.prependListener("request", (_req, res) => {
    res.setHeader("x-worker-pid", process.pid);
  });
  server.listen(0, "127.0.0.1");
}
