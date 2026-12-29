// file: examples/5.1/exercises/ex-drain/drain-test.mts
// Exercise 6 (Sections 5.1.12, 4.11.3, 4.11.6): the Part 04 probes and drain, mounted
// on an Express server unchanged. provesDrain(drain) is the test: it builds an Express
// app (a /slow route that answers after a delay, a /later route), serves it with
// http.createServer(app) wrapped by withProbes, and writes TWO requests on one raw
// keep-alive socket (node:net): /slow, then, once the handler has started and
// drain(server, health) has been called, /later. It returns true when the first
// answer is a complete 200 and the second is a 200 with `connection: close`. It must
// be true for markDraining plus drainServer and false for a drain that cuts the
// connections at once, and for one that never marks the service draining. Bound
// every wait (5 s). Today it returns false always.
import type { Server } from "node:http";
import type { Health } from "../../../../acme-orders/server/src/http/probes.mts";

export type Drain = (server: Server, health: Health) => Promise<unknown>;

export async function provesDrain(drain: Drain): Promise<boolean> {
  void drain;
  return false;
}
