// file: examples/4.9/worker-handler.mts
// Does the primary hear of a throw inside a worker? Usage: <log|exit>. Bounded to 2 s.
import cluster from "node:cluster";
import { once } from "node:events";
import {
  installProcessHandlers,
} from "../../acme-orders/server/src/process-handlers.mts";
import { createLogger, stdoutSink } from "../../acme-orders/server/src/log/logger.mts";

const mode = process.argv[2] ?? "log";

if (cluster.isPrimary) {
  let primaryCalls = 0;
  process.on("uncaughtException", () => primaryCalls++);
  const worker = cluster.fork({ MODE: mode });
  const events: string[] = [];
  worker.on("exit", (code, signal) => events.push(`exit code=${code} signal=${signal}`));
  await once(worker, "online");
  await new Promise((resolve) => setTimeout(resolve, 2000));
  console.log(`mode ${mode}: ${events.length === 0 ? "no exit event" : events[0]}`);
  console.log(`isDead ${worker.isDead()}, primary handler calls ${primaryCalls}`);
  if (!worker.isDead()) worker.process.kill("SIGKILL");
} else {
  const log = createLogger({ sink: stdoutSink() })
    .child({ worker: cluster.worker?.id, pid: process.pid });
  if (process.env.MODE === "exit") {
    // the lab's handler; its injected exit flushes this worker's own logger first
    const exit = (code: number) => void log.flush().then(() => process.exit(code));
    installProcessHandlers({ log, exit });
  } else {
    process.on("uncaughtException", (error) => {
      log.error("uncaught, only logged", { error });
      process.exitCode = 1;
    });
  }
  setTimeout(() => { throw new Error("boom in worker"); }, 100);
  setInterval(() => {}, 1000); // something else keeps the loop alive
}
