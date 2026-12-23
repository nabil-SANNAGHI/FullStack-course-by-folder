// file: examples/4.7/exercises/ex-drain/drain.mts
// Exercise 6 (Section 4.7.7): the connection part of a shutdown. Stop accepting,
// close the idle connections, wait up to `graceMs` for the active ones to finish,
// then close what is left. Resolve with `{ forced: false }` when the server closed
// by itself and `{ forced: true }` when the deadline had to cut connections. Today it
// waits for ever for a response that never ends. Hint: a connection whose response
// ended after `close()` is idle only now, so look for idle ones again while you wait.
// (Chapter 4.11 teaches the rest of a shutdown.)
import type { Server } from "node:http";

export async function drainingServer(
  server: Server,
  graceMs: number,
): Promise<{ forced: boolean }> {
  await new Promise<void>((resolve) => server.close(() => resolve()));
  return { forced: false };
}
