// file: examples/4.7/drain-finding.mts
// Exercise 6 (Section 4.7.16): a response that ends after server.close() leaves its
// keep-alive connection open; a second closeIdleConnections() closes it.
import { once } from "node:events";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { setTimeout as sleep } from "node:timers/promises";

const server = http.createServer((req, res) => {
  setTimeout(() => res.end("done"), 100); // keep-alive: the connection stays
});
server.listen(0, "127.0.0.1");
await once(server, "listening", { signal: AbortSignal.timeout(5000) });
const port = (server.address() as AddressInfo).port;
const agent = new http.Agent({ keepAlive: true });
const open = (): Promise<number> =>
  new Promise((resolve) => server.getConnections((_error, n) => resolve(n)));
let closed = false;
server.on("close", () => (closed = true));

const answered = new Promise<void>((resolve, reject) => {
  const req = http.get({ host: "127.0.0.1", port, agent }, (res) => {
    res.resume().on("end", resolve);
  });
  req.on("error", reject);
});
await once(server, "connection", { signal: AbortSignal.timeout(5000) });
await sleep(20); // the request has reached the handler
server.close();
server.closeIdleConnections(); // the connection is busy: nothing to close yet
console.log("busy:", "open", await open(), "closed event", closed);
await answered;
await sleep(300); // well after the response ended (the handler waited 100 ms)
console.log("response ended:", "open", await open(), "closed event", closed);
server.closeIdleConnections();
await sleep(100);
console.log("second sweep:", "open", await open(), "closed event", closed);
agent.destroy();
server.closeAllConnections(); // nothing should be left: a safety net
