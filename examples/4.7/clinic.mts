// file: examples/4.7/clinic.mts
// A clientError listener that only logs, then the same listener that ends the socket.
import { once } from "node:events";
import http from "node:http";
import net from "node:net";
import type { AddressInfo } from "node:net";
import { setTimeout as sleep } from "node:timers/promises";

const fixed = process.argv[2] === "fixed";
const server = http.createServer(
  { headersTimeout: 200, connectionsCheckingInterval: 50 },
  (_req, res) => res.end("ok"),
);
server.on("clientError", (_err, socket) => {
  if (fixed) socket.end("HTTP/1.1 400 Bad Request\r\n\r\n");
  setTimeout(() => console.log("server socket destroyed:", socket.destroyed), 500);
});
server.listen(0, "127.0.0.1");
await once(server, "listening", { signal: AbortSignal.timeout(5000) });
const client = net.connect((server.address() as AddressInfo).port, "127.0.0.1");
await once(client, "connect", { signal: AbortSignal.timeout(5000) });
let reply = "";
client.setEncoding("latin1");
client.on("data", (chunk: string) => (reply += chunk));
client.on("error", () => {});
client.write("GET / HTTP/1.1\r\nHost: x\r\n"); // the headers never finish
const closed = once(client, "close").then(() => "closed");
const state = await Promise.race([closed, sleep(1000, "still open", { ref: false })]);
console.log(fixed ? "fixed" : "broken", "client:", state, JSON.stringify(reply));
client.destroy();
server.closeAllConnections();
server.close();
