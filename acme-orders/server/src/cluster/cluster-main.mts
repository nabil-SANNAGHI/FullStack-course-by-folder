// file: acme-orders/server/src/cluster/cluster-main.mts
// The primary of Section 4.9.8: start workers, restart the ones that crash under a
// RestartPolicy, give up on a crash loop. It talks to `ClusterLike`, which `node:cluster`
// satisfies and a test replaces with an emitter. It does not stop workers: that is
// Chapter 4.11's.
import { ConfigError } from "../config.mts";
import type { Logger } from "../log/logger.mts";
import type { GiveUpReason, RestartPolicy } from "./restart-policy.mts";

export interface WorkerLike {
  readonly id: number;
  readonly process: { readonly pid?: number | undefined };
  readonly exitedAfterDisconnect: boolean;
}
type ExitListener = (
  worker: WorkerLike,
  code: number | null,
  signal: string | null,
) => void;
export interface ClusterLike {
  fork(): WorkerLike;
  on(event: "exit", listener: ExitListener): unknown;
  off(event: "exit", listener: ExitListener): unknown;
}

export interface PrimaryOptions {
  readonly cluster: ClusterLike;
  readonly workers: number;
  readonly policy: RestartPolicy;
  readonly log: Logger;
  readonly onGiveUp: (reason: GiveUpReason) => void;
  readonly now?: () => number;
  // Runs `run` after `ms`; returns a function that cancels it.
  readonly delay?: (ms: number, run: () => void) => () => void;
}

// WORKERS: absent means one (the store is per process, Section 4.9.9); more than the
// cores is capped. Anything else is a configuration error naming WORKERS, not its value.
export function workerCount(text: string | undefined, cores: number): number {
  if (text === undefined) return 1;
  if (!/^\d+$/.test(text) || Number(text) < 1) throw new ConfigError(["WORKERS"]);
  return Math.min(Number(text), cores);
}

const setTimer = (ms: number, run: () => void): (() => void) => {
  const timer = setTimeout(run, ms);
  return () => clearTimeout(timer); // a pending timer would keep the primary alive
};

// Returns `stop`: no more restarts, pending ones cancelled, the listener removed.
export function runPrimary(options: PrimaryOptions): () => void {
  const { cluster, policy, log, onGiveUp } = options;
  const { now = () => performance.now(), delay = setTimer } = options;
  const pending = new Set<() => void>(); // cancel functions of restarts not yet done
  let stopped = false;

  function start(): void {
    const worker = cluster.fork();
    log.info("worker started", { worker: worker.id, pid: worker.process.pid });
  }

  const onExit: ExitListener = (worker, code, signal) => {
    if (stopped) return;
    const fields = { worker: worker.id, pid: worker.process.pid, code, signal };
    const decision = policy.onExit(now(), worker.exitedAfterDisconnect, code);
    if (decision.action === "leave") return void log.info("worker left", fields);
    if (decision.action === "give-up") {
      log.error("giving up", { ...fields, reason: decision.reason });
      stop();
      return onGiveUp(decision.reason);
    }
    log.warn("worker exited", { ...fields, restartInMs: decision.delayMs });
    const cancel = delay(decision.delayMs, () => {
      pending.delete(cancel);
      if (!stopped) start();
    });
    pending.add(cancel);
  };

  function stop(): void {
    stopped = true;
    for (const cancel of pending) cancel();
    pending.clear();
    cluster.off("exit", onExit);
  }

  cluster.on("exit", onExit);
  for (let i = 0; i < options.workers; i++) start();
  return stop;
}
