// file: acme-orders/server/src/cluster/cluster-stop.mts
// Stopping a cluster (Sections 4.11.5 and 4.11.12): no more restarts, SIGTERM to every
// live worker, and SIGKILL for the ones still running at the deadline. `StopCluster` is
// what node:cluster offers and a test replaces with an emitter.
import type { Logger } from "../log/logger.mts";

export interface StopWorker {
  readonly id: number;
  readonly process: { readonly pid?: number | undefined };
  isDead(): boolean;
}
type ExitListener = (
  worker: StopWorker,
  code: number | null,
  signal: string | null,
) => void;
export interface StopCluster {
  readonly workers?: NodeJS.Dict<StopWorker> | undefined;
  on(event: "exit", listener: ExitListener): unknown;
  off(event: "exit", listener: ExitListener): unknown;
}

export interface StopOptions {
  readonly cluster: StopCluster;
  readonly stopRestarts: () => void; // the function runPrimary returned
  readonly timeoutMs: number;
  readonly kill?: (pid: number, signal: "SIGTERM" | "SIGKILL") => void;
  readonly log: Logger;
}

export interface StopResult {
  readonly exited: number; // workers that exited by themselves before the deadline
  readonly failed: number; // of those, the ones that exited with a code other than 0
  readonly killed: number; // workers sent SIGKILL at the deadline
}

// A worker that is already gone is no error: kill() throws ESRCH for it.
const send: NonNullable<StopOptions["kill"]> = (pid, signal) => {
  try {
    process.kill(pid, signal);
  } catch {
    // the worker exited between the check and the signal
  }
};

export async function stopCluster(options: StopOptions): Promise<StopResult> {
  const { cluster, stopRestarts, timeoutMs, log, kill = send } = options;
  stopRestarts(); // first: a worker that exits after SIGTERM must not be replaced
  const live = Object.values(cluster.workers ?? {}).filter(
    (worker): worker is StopWorker => worker !== undefined && !worker.isDead(),
  );
  const waiting = new Map(live.map((worker) => [worker.id, worker]));
  let exited = 0;
  let failed = 0;
  let killed = 0;
  if (waiting.size === 0) return { exited, failed, killed };

  const finished = Promise.withResolvers<void>();
  const onExit: ExitListener = (worker, code) => {
    if (!waiting.delete(worker.id)) return;
    exited += 1;
    if (code !== 0) failed += 1;
    if (waiting.size === 0) finished.resolve();
  };
  cluster.on("exit", onExit); // before the first signal: no exit can be missed
  const deadline = setTimeout(() => {
    for (const worker of waiting.values()) {
      log.warn("worker killed", { worker: worker.id, pid: worker.process.pid });
      if (worker.process.pid !== undefined) kill(worker.process.pid, "SIGKILL");
      killed += 1;
    }
    waiting.clear();
    finished.resolve();
  }, timeoutMs);

  log.info("stopping workers", { workers: waiting.size });
  for (const worker of live) {
    if (worker.process.pid !== undefined) kill(worker.process.pid, "SIGTERM");
  }
  await finished.promise;
  clearTimeout(deadline);
  cluster.off("exit", onExit);
  log.info("workers stopped", { exited, failed, killed });
  return { exited, failed, killed };
}
