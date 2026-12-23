// file: examples/4.9/restart-loop.mts
// A restart policy with a crash-loop guard (a cut copy of the idea of Lab B, 4.9.12)
// and a primary loop around it. Usage: <crash|config>. Bounded to 5 s.
import cluster from "node:cluster";
import { ConfigError, loadConfig } from "../../acme-orders/server/src/config.mts";
import { EXIT_CONFIG } from "../../acme-orders/server/src/process-handlers.mts";
import { createLogger, stdoutSink } from "../../acme-orders/server/src/log/logger.mts";

export type Decision =
  | { readonly action: "leave" }
  | { readonly action: "restart"; readonly delayMs: number }
  | { readonly action: "give-up"; readonly reason: string };
export interface Policy { maxRestarts: number; windowMs: number; baseDelayMs: number }

// Pure: `recent` holds the times of earlier unplanned exits; the caller records `nowMs`.
export function onExit(
  recent: readonly number[], nowMs: number, planned: boolean, code: number | null,
  policy: Policy,
): Decision {
  if (planned) return { action: "leave" };
  if (code === EXIT_CONFIG) return { action: "give-up", reason: "invalid configuration" };
  const inWindow = recent.filter((t) => nowMs - t < policy.windowMs).length;
  if (inWindow >= policy.maxRestarts) return { action: "give-up", reason: "crash loop" };
  return { action: "restart", delayMs: policy.baseDelayMs * 2 ** inWindow };
}

const mode = process.argv[2] ?? "crash";

if (cluster.isPrimary) {
  const policy = { maxRestarts: 3, windowMs: 10_000, baseDelayMs: 5 };
  const env = mode === "config" ? { PORT: "abc", API_TOKEN: "x".repeat(20) } : {};
  const recent: number[] = [];
  let forks = 0;
  const finished = new Promise<void>((resolve) => {
    const start = () => { forks++; cluster.fork(env); };
    cluster.on("exit", (worker, code) => {
      const now = Date.now();
      const decision = onExit(recent, now, worker.exitedAfterDisconnect, code, policy);
      recent.push(now);
      const text = decision.action === "restart"
        ? `restart in ${decision.delayMs} ms` : JSON.stringify(decision);
      console.log(`worker ${worker.id} exit ${code}: ${text}`);
      if (decision.action === "restart") setTimeout(start, decision.delayMs);
      else resolve();
    });
    start();
  });
  const limit = new Promise((resolve) => setTimeout(resolve, 5000, "timeout"));
  console.log(await Promise.race([finished.then(() => `forks ${forks}`), limit]));
} else if (mode === "crash") {
  process.exit(1);
} else {
  const log = createLogger({ sink: stdoutSink() })
    .child({ worker: cluster.worker?.id, pid: process.pid });
  try {
    loadConfig(process.env); // each worker validates its own process.env
  } catch (error) {
    if (!(error instanceof ConfigError)) throw error;
    log.error("invalid configuration", { names: error.names });
    await log.flush(); // this worker's pending lines are its own
    process.exit(EXIT_CONFIG);
  }
}
