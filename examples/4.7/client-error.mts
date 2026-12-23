// file: examples/4.7/client-error.mts
// The default reply to a slow client against a clientError listener that only logs.
import { once } from "node:events";
import http from "node:http";
import net from "node:net";
import type { AddressInfo } from "node:net";
import { setTimeout as sleep } from "node:timers/promises";

const mode = process.argv[2] === "listener" ? "listener" : "default";
let calls = 0;

const server = http.createServer(
  { headersTimeout: 200, connectionsCheckingInterval: 50 },
  (_req, res) => {
    calls++;
    res.end("ok");
  },
);
if (mode === "listener") {
  server.on("clientError", (err: NodeJS.ErrnoException, socket) => {
    console.log("clientError", err.code, "writable", socket.writable);
    // no socket.end() and no socket.destroy(): the mistake
  });
}
server.listen(0, "127.0.0.1");
await once(server, "listening", { signal: AbortSignal.timeout(5000) });
const port = (server.address() as AddressInfo).port;

const client = net.connect(port, "127.0.0.1");
await once(client, "connect", { signal: AbortSignal.timeout(5000) });
let reply = "";
client.setEncoding("latin1");
client.on("data", (chunk: string) => (reply += chunk));
client.on("error", () => {});
client.write("GET / HTTP/1.1\r\nHost: x\r\n"); // headers never finish

const closed = once(client, "close").then(() => "closed");
const outcome = await Promise.race([closed, sleep(1000, "still open", { ref: false })]);
console.log(mode, "after 1000 ms:", outcome === "closed" ? "closed" : "still open");
console.log(mode, "reply", JSON.stringify(reply));
console.log(mode, "handler calls", calls);
client.destroy();
server.closeAllConnections();
server.close();
