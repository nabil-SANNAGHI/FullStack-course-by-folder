// file: acme-orders/server/src/cluster/restart-policy.mts
// The restart policy of Section 4.9.8 as a pure function of time: it holds only the
// times of recent crashes, never a timer, so a test passes the clock.
import { EXIT_CONFIG } from "../process-handlers.mts";

export interface RestartPolicyOptions {
  readonly maxRestarts: number; // crashes allowed inside the window
  readonly windowMs: number;
  readonly backoffMs: number; // the first delay; it doubles with each crash in the window
}

export type GiveUpReason = "crash loop" | "invalid configuration";

export type Decision =
  | { readonly action: "leave" } // a worker we told to stop: nothing to do
  | { readonly action: "restart"; readonly delayMs: number }
  | { readonly action: "give-up"; readonly reason: GiveUpReason };

export interface RestartPolicy {
  // `planned` is worker.exitedAfterDisconnect; `code` is null for a signal.
  onExit(nowMs: number, planned: boolean, code: number | null): Decision;
}

export function createRestartPolicy(options: RestartPolicyOptions): RestartPolicy {
  const { maxRestarts, windowMs, backoffMs } = options;
  let crashes: number[] = []; // times of the crashes still inside the window
  return {
    onExit(nowMs, planned, code) {
      if (planned) return { action: "leave" };
      // A bad configuration cannot heal by starting again (Section 4.8.10).
      if (code === EXIT_CONFIG) {
        return { action: "give-up", reason: "invalid configuration" };
      }
      crashes = crashes.filter((at) => nowMs - at < windowMs);
      if (crashes.length >= maxRestarts) {
        return { action: "give-up", reason: "crash loop" };
      }
      const delayMs = backoffMs * 2 ** crashes.length;
      crashes.push(nowMs);
      return { action: "restart", delayMs };
    },
  };
}
