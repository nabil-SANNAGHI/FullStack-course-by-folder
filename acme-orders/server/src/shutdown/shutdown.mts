// file: acme-orders/server/src/shutdown/shutdown.mts
// The shutdown coordinator (Sections 4.11.4 and 4.11.11): ordered steps, one deadline for
// all of them, a log line per step, flush, then exit with 0 (clean) or 1 (a step failed
// or the deadline passed). The first SIGTERM or SIGINT starts it; a second exits at once.
import type { EventEmitter } from "node:events";
import type { Logger } from "../log/logger.mts";

export interface Step {
  readonly name: string;
  run(signal: AbortSignal): Promise<void> | void; // the signal aborts at the deadline
}

export interface Timer {
  unref(): unknown;
  clear(): void;
}

export interface ShutdownOptions {
  readonly steps: readonly Step[];
  readonly timeoutMs: number; // for the whole shutdown, never per step
  readonly log: Logger;
  readonly exit: (code: number) => void; // process.exit; a test passes a recorder
  readonly setTimer?: (fn: () => void, ms: number) => Timer; // a test passes a fake
  readonly now?: () => number; // milliseconds; a test passes a counter
  readonly signals?: readonly string[]; // default SIGTERM and SIGINT
}

export interface Shutdown {
  // Resolves with the exit code after exit() was called; a second call gets the first.
  run(reason: string): Promise<number>;
  // Listens for the signals on `target`; returns a function that removes the listeners.
  installSignals(target?: EventEmitter): () => void;
}

const realTimer = (fn: () => void, ms: number): Timer => {
  const handle = setTimeout(fn, ms);
  return { unref: () => handle.unref(), clear: () => clearTimeout(handle) };
};

export function createShutdown(options: ShutdownOptions): Shutdown {
  const { steps, timeoutMs, log, exit } = options;
  const { setTimer = realTimer, now = () => performance.now() } = options;
  const { signals = ["SIGTERM", "SIGINT"] } = options;
  let first: Promise<number> | undefined;

  async function execute(reason: string): Promise<number> {
    log.info("shutdown started", { reason, steps: steps.map((s) => s.name) });
    const deadline = new AbortController();
    const timer = setTimer(() => deadline.abort(), timeoutMs);
    timer.unref(); // a finished shutdown must not wait for its own clock
    const expired = new Promise<void>((resolve) => {
      deadline.signal.addEventListener("abort", () => resolve(), { once: true });
    });
    let running = "";
    let failed = false;
    const work = (async () => {
      for (const step of steps) {
        running = step.name;
        const began = now();
        try {
          await step.run(deadline.signal);
          log.info("shutdown step", { step: step.name, ms: Math.round(now() - began) });
        } catch (error) {
          failed = true; // the next step still runs: a failed drain must not skip flush
          log.error("shutdown step failed", { step: step.name, error });
        }
      }
    })();
    await Promise.race([work, expired]);
    timer.clear();
    const forced = deadline.signal.aborted;
    if (forced) {
      log.error("shutdown forced", {
        step: running,
        active: process.getActiveResourcesInfo(),
      });
    }
    await log.flush(); // the last lines must reach the sink before the process ends
    const code = forced || failed ? 1 : 0;
    exit(code);
    return code;
  }

  const run = (reason: string): Promise<number> => (first ??= execute(reason));

  function installSignals(target: EventEmitter = process): () => void {
    let seen = 0;
    const listeners = signals.map((signal) => {
      const listener = (): void => {
        seen += 1;
        if (seen > 1) {
          log.warn("second signal: exit now", { signal });
          exit(1); // no flush: the operator asked twice (the line may be lost)
          return;
        }
        void run(signal);
      };
      target.on(signal, listener);
      return [signal, listener] as const;
    });
    return () => {
      for (const [signal, listener] of listeners) target.off(signal, listener);
    };
  }

  return { run, installSignals };
}
