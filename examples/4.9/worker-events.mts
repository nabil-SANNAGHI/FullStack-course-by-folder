// file: examples/4.9/worker-events.mts
// The events of one cluster worker. Usage: <kill|kill9|disc|exit>. Bounded to 5 s.
import cluster from "node:cluster";
import http from "node:http";
import { getContext } from "../../acme-orders/server/src/context/request-context.mts";

const mode = process.argv[2] ?? "kill";

if (cluster.isPrimary) {
  const worker = cluster.fork({ MODE: mode });
  const seen: string[] = [];
  const done = new Promise<void>((resolve) => {
    worker.on("exit", (code, signal) => {
      seen.push(`exit code=${code} signal=${signal}`);
      resolve();
    });
  });
  for (const name of ["online", "listening", "disconnect"] as const) {
    worker.on(name, () => {
      seen.push(name);
      if (name !== "listening") return;
      if (mode === "kill") worker.kill("SIGKILL");
      if (mode === "kill9") process.kill(worker.process.pid as number, "SIGKILL");
      if (mode === "disc") worker.disconnect();
    });
  }
  worker.on("message", (text) => console.log(`worker says: ${text}`));
  const limit = new Promise((resolve) => setTimeout(resolve, 5000, "timeout"));
  const result = await Promise.race([done, limit]);
  if (result === "timeout") worker.process.kill("SIGKILL");
  console.log(`mode ${mode}: ${seen.join(", ")}`);
  const after = worker.exitedAfterDisconnect;
  console.log(`exitedAfterDisconnect ${after}, isDead ${worker.isDead()}`);
} else {
  const server = http.createServer((_req, res) => res.end("ok\n"));
  server.listen(0, "127.0.0.1", () => {
    const id = cluster.worker?.id;
    process.send?.(`id ${id}, getContext() ${getContext()}, MODE ${process.env.MODE}`);
    if (process.env.MODE === "exit") setTimeout(() => process.exit(7), 100);
  });
}
