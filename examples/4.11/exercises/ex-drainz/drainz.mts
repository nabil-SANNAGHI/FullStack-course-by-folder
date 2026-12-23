// file: examples/4.11/exercises/ex-drainz/drainz.mts
// Exercise 6 (Sections 4.11.3, 4.11.6): a /drainz route in a scratch copy; acme-orders
// stays unedited. withDrainz(server) puts a listener in front of the server's own
// 'request' listeners (as withProbes in probes.mts does). GET and HEAD /drainz answer
// 200 with {"open": n}, n from server.getConnections (the callback form; it counts the
// caller's own connection), content-type application/json and cache-control no-store.
// Any other method on /drainz is 405 with allow: GET, HEAD. A getConnections error is
// 500 with {"error":"unavailable"}. A query string is ignored; every other path reaches
// the listeners that were there. Today it adds nothing.
import type { Server } from "node:http";

export function withDrainz(server: Server): void {
  void server;
}
