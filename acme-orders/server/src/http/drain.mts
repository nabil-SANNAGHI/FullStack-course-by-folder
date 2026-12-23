// file: acme-orders/server/src/http/drain.mts
// Draining one HTTP server (Section 4.11.3): stop accepting, let the requests in
// flight finish, close kept-alive sockets as they fall idle, and at the deadline (or
// when the caller's signal aborts) cut what is left.
import type { Server } from "node:http";

export interface DrainOptions {
  readonly timeoutMs: number;
  readonly signal?: AbortSignal; // the coordinator's deadline (Section 4.11.11)
}

export interface DrainResult {
  readonly forced: boolean; // true: connections were cut, not waited for
  readonly openAtDeadline: number; // connections still open when they were cut
}

// Less than a Server, so a test can hand drainServer a stub that fails to close.
export type Drainable = Pick<
  Server,
  "close" | "closeIdleConnections" | "closeAllConnections" | "getConnections"
>;

const REAP_MS = 25; // how often a socket that went idle after the call is closed

// A second call, or a server that is not listening, gets ERR_SERVER_NOT_RUNNING when
// the connections are gone: that is a success here. Any other close error rejects.
export function drainServer(
  server: Drainable,
  options: DrainOptions,
): Promise<DrainResult> {
  const { timeoutMs, signal } = options;
  return new Promise((resolve, reject) => {
    let forced = false;
    let openAtDeadline = 0;
    const reap = setInterval(() => server.closeIdleConnections(), REAP_MS);
    const deadline = setTimeout(() => force(), timeoutMs);

    function force(): void {
      if (forced) return;
      forced = true;
      server.getConnections((_error, count) => {
        openAtDeadline = count;
        server.closeAllConnections(); // a streaming response is torn down with it
      });
    }

    function finish(): void {
      clearInterval(reap);
      clearTimeout(deadline);
      signal?.removeEventListener("abort", force);
    }

    if (signal?.aborted) force();
    else signal?.addEventListener("abort", force);
    server.close((error?: NodeJS.ErrnoException) => {
      finish();
      if (error !== undefined && error.code !== "ERR_SERVER_NOT_RUNNING") reject(error);
      else resolve({ forced, openAtDeadline });
    });
    server.closeIdleConnections();
  });
}
