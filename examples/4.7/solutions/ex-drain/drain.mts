// file: examples/4.7/solutions/ex-drain/drain.mts
// Exercise 6 (Section 4.7.7): close(), closeIdleConnections() again every 50 ms (a
// connection whose response just ended is idle only now), a deadline raced against the
// 'close' event, then closeAllConnections() only if the deadline won.
import { once } from "node:events";
import type { Server } from "node:http";
import { setTimeout as sleep } from "node:timers/promises";

export async function drainingServer(
  server: Server,
  graceMs: number,
): Promise<{ forced: boolean }> {
  const closed = once(server, "close").then(() => false);
  server.close(); // stop accepting; an active response may continue
  server.closeIdleConnections();
  const timer = new AbortController();
  const late = sleep(graceMs, true, { signal: timer.signal });
  const sweep = setInterval(() => server.closeIdleConnections(), 50);
  const forced = await Promise.race([closed, late]);
  clearInterval(sweep);
  timer.abort(); // the winner is known: cancel the clock
  if (forced) {
    server.closeAllConnections();
    await closed;
  }
  return { forced };
}
