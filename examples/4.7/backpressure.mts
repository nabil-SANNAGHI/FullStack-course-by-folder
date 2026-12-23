// file: examples/4.7/backpressure.mts
// A client that never reads: a loop that honours write() against one that ignores it.
import { once } from "node:events";
import http from "node:http";
import net from "node:net";
import type { AddressInfo } from "node:net";

const mode = process.argv[2] === "naive" ? "naive" : "honour";
const WRITES = 1600; // 1,600 x 64 KiB = 100 MiB
const MIB = 1024 * 1024;

console.log("NODE_OPTIONS", JSON.stringify(process.env.NODE_OPTIONS ?? ""));

const finished = Promise.withResolvers<void>();

const server = http.createServer(async (_req, res) => {
  let writes = 0;
  let falses = 0;
  let peak = 0;
  console.log("highWaterMark", res.writableHighWaterMark);
  for (let i = 0; i < WRITES; i++) {
    const ok = res.write(Buffer.alloc(65_536, 97)); // a fresh buffer each time
    writes++;
    peak = Math.max(peak, res.writableLength);
    if (ok) continue;
    falses++;
    if (mode === "naive") continue; // ignores false
    try {
      await once(res, "drain", { signal: AbortSignal.timeout(500) });
    } catch {
      console.log("stalled: no drain within 500 ms");
      break;
    }
  }
  const arrayBuffersMiB = Math.round(process.memoryUsage().arrayBuffers / MIB);
  console.log(mode, "writes", writes, "write() false", falses > 0);
  console.log(mode, "peak writableLength MiB", (peak / MIB).toFixed(1));
  console.log(mode, "arrayBuffers MiB", arrayBuffersMiB);
  res.destroy();
  finished.resolve();
});

server.listen(0, "127.0.0.1");
await once(server, "listening", { signal: AbortSignal.timeout(5000) });
const { port } = server.address() as AddressInfo;

const client = net.connect(port, "127.0.0.1");
await once(client, "connect", { signal: AbortSignal.timeout(5000) });
client.write("GET / HTTP/1.1\r\nHost: x\r\n\r\n");
client.pause(); // never reads

try {
  const limit = AbortSignal.timeout(10_000);
  await Promise.race([
    finished.promise,
    once(limit, "abort").then(() => console.log("timed out")),
  ]);
} finally {
  client.destroy();
  server.closeAllConnections();
  server.close();
}
