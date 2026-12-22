// file: acme-orders/server/src/process-handlers.mts
// Process-level failure (Section 4.8.10): a throw nobody caught or a rejection nobody
// handled is a bug, so the handler logs once and exits 1. A warning is only logged.
import type { EventEmitter } from "node:events";
import type { Logger } from "./log/logger.mts";

export const EXIT_FAILURE = 1; // a crash
export const EXIT_CONFIG = 2; // invalid configuration (Section 4.5.10)

export interface HandlerOptions {
  readonly log: Logger; // its sink must write before exit: see serve.mts
  readonly target?: EventEmitter; // `process`; a test passes an emitter
  readonly exit?: (code: number) => void; // process.exit; a test passes a recorder
}

// Returns a function that removes the listeners again.
export function installProcessHandlers(options: HandlerOptions): () => void {
  const { log, target = process, exit = process.exit } = options;
  let dying = false;

  function fatal(origin: string, error: unknown): void {
    if (dying) return; // a second failure while dying logs nothing more
    dying = true;
    log.error("process failing", { origin, error });
    exit(EXIT_FAILURE);
  }
  const onException = (error: Error, origin: string): void => fatal(origin, error);
  const onRejection = (reason: unknown): void => fatal("unhandledRejection", reason);
  const onWarning = (warning: Error): void => log.warn("process warning", { warning });

  target.on("uncaughtException", onException);
  target.on("unhandledRejection", onRejection);
  target.on("warning", onWarning);
  return () => {
    target.off("uncaughtException", onException);
    target.off("unhandledRejection", onRejection);
    target.off("warning", onWarning);
  };
}
