// file: examples/4.11/signal-context.mts
// A SIGTERM listener runs outside the request that is in flight (Section 4.6.8).
import { AsyncLocalStorage } from "node:async_hooks";
import { once } from "node:events";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";

const requestId = new AsyncLocalStorage<string>();
const stopped = Promise.withResolvers<void>();

process.once("SIGTERM", () => {
  console.log(`listener sees: ${requestId.getStore()}`);
  stopped.resolve();
});

const server = createServer((_req, res) => {
  requestId.run("req-1", async () => {
    console.log(`request starts: ${requestId.getStore()}`);
    process.kill(process.pid, "SIGTERM");
    await stopped.promise;
    console.log(`request ends: ${requestId.getStore()}`);
    res.end("done");
  });
});
server.listen(0, "127.0.0.1");
await once(server, "listening");
const { port } = server.address() as AddressInfo;
const reply = await fetch(`http://127.0.0.1:${port}/`);
console.log(`client got: ${await reply.text()}`);
server.close();
