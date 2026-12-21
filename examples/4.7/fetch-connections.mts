// file: examples/4.7/fetch-connections.mts
// Connections a counting server sees for fetch; one scenario per process.
import { once } from "node:events";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { setTimeout as sleep } from "node:timers/promises";

const mode = process.argv[2] ?? "sequential";
const big = Buffer.alloc(768 * 1024, "x");
let connections = 0;
let closed = 0;
const server = http.createServer((req, res) => {
  if (req.url === "/big") res.end(big);
  else res.end("ok");
});
server.on("connection", (socket) => {
  connections++;
  socket.on("close", () => closed++);
});
server.listen(0, "127.0.0.1");
await once(server, "listening", { signal: AbortSignal.timeout(5000) });
const url = (path: string) =>
  `http://127.0.0.1:${(server.address() as AddressInfo).port}${path}`;
const signal = () => AbortSignal.timeout(5000);

if (mode === "sequential" || mode === "paused") {
  for (let i = 0; i < 5; i++) {
    const res = await fetch(url("/"), { signal: signal() });
    await res.text();
    if (mode === "paused") await sleep(5);
  }
} else if (mode === "parallel") {
  await Promise.all(
    Array.from({ length: 10 }, async () => {
      const res = await fetch(url("/"), { signal: signal() });
      await res.text();
    }),
  );
} else {
  // "unread" and "cancelled": three big bodies, headers only
  const responses = [];
  for (let i = 0; i < 3; i++) {
    responses.push(await fetch(url("/big"), { signal: signal() }));
  }
  if (mode === "cancelled") for (const res of responses) await res.body?.cancel();
  await sleep(200);
}
console.log(mode.padEnd(10), "connections", connections, "closed", closed);
server.closeAllConnections();
server.close();
