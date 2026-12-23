// file: examples/4.9/lab-b-policy.mts
// Lab B (Section 4.9.12): the primary of cluster-main.mts over a real cluster, with the
// crasher fixture as the worker. Usage: <crash-loop|config|stop>. It opens no port;
// every worker is killed by pid at the end; the whole run is bounded to 20 s.
import cluster from "node:cluster";
import { once } from "node:events";
import { runPrimary } from "../../acme-orders/server/src/cluster/cluster-main.mts";
import {
  createRestartPolicy,
} from "../../acme-orders/server/src/cluster/restart-policy.mts";
import { createLogger } from "../../acme-orders/server/src/log/logger.mts";

const mode = process.argv[2] ?? "crash-loop";
const fixture = "acme-orders/server/test/fixtures/cluster-crasher.mts";
const worker = { "crash-loop": "1", config: "2", stop: "idle" }[mode] ?? "1";
cluster.setupPrimary({ exec: fixture, args: [worker], silent: true });
const log = createLogger({ sink: (line) => void console.log(line) });
let forks = 0;
cluster.on("fork", () => forks++);
const giveUps: string[] = [];
const limit = setTimeout(() => {
  console.log("limit reached");
  process.exit(1);
}, 20_000);
const settled = <T,>(emitter: NodeJS.EventEmitter, event: string): Promise<T[]> =>
  once(emitter, event) as Promise<T[]>;

const done = new Promise<void>((resolve) => {
  const stop = runPrimary({
    cluster,
    workers: mode === "stop" ? 2 : 1,
    policy: createRestartPolicy({ maxRestarts: 3, windowMs: 60_000, backoffMs: 20 }),
    log,
    onGiveUp: (reason) => {
      giveUps.push(reason);
      resolve();
    },
  });
  if (mode !== "stop") return;
  void (async () => {
    const [first, second] = [1, 2].map((id) => cluster.workers?.[id]);
    await Promise.all([settled(first!, "online"), settled(second!, "online")]);
    first!.disconnect(); // told to stop: exitedAfterDisconnect true
    await settled(first!, "exit");
    process.kill(second!.process.pid!, "SIGKILL"); // a crash: restarted as worker 3
    const [third] = await settled<typeof first>(cluster, "online");
    stop(); // no more restarts
    const dead = settled(third!, "exit");
    process.kill(third!.process.pid!, "SIGKILL");
    await dead;
    resolve();
  })();
});
await done;
console.log(`forks ${forks}, give-ups ${JSON.stringify(giveUps)}`);
for (const w of Object.values(cluster.workers ?? {})) {
  if (w !== undefined && !w.isDead()) process.kill(w.process.pid!, "SIGKILL");
}
clearTimeout(limit);
