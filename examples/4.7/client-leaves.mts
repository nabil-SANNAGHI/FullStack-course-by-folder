// file: examples/4.7/client-leaves.mts
// A client aborts a streamed response; then a normal response leaves req.signal alone.
import { once } from "node:events";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { setTimeout as sleep } from "node:timers/promises";

async function* chunks(): AsyncGenerator<Buffer> {
  try {
    for (let i = 0; i < 1000; i++) {
      await sleep(5);
      yield Buffer.alloc(16_384, 97);
    }
  } finally {
    console.log("generator closed");
  }
}

const settled = Promise.withResolvers<void>();

const server = http.createServer(async (req, res) => {
  const stream = req.url === "/stream";
  console.log(req.url, "signal.aborted at start", req.signal.aborted);
  req.signal.addEventListener("abort", () => console.log("req.signal abort"));
  res.on("close", () => {
    console.log("res close writableFinished=" + res.writableFinished);
  });
  req.on("close", () => {
    console.log("req close complete=" + req.complete);
  });
  try {
    if (stream) {
      await pipeline(Readable.from(chunks()), res);
    } else {
      res.end("done");
      await once(res, "close", { signal: AbortSignal.timeout(5000) });
      console.log("normal: signal.aborted after the response", req.signal.aborted);
    }
  } catch (err) {
    const e = err as NodeJS.ErrnoException;
    console.log("pipeline rejected", e.code, e.message);
  } finally {
    settled.resolve();
  }
});

server.listen(0, "127.0.0.1");
await once(server, "listening", { signal: AbortSignal.timeout(5000) });
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

try {
  const ac = new AbortController();
  const reply = await fetch(base + "/stream", {
    signal: AbortSignal.any([ac.signal, AbortSignal.timeout(5000)]),
  });
  const reader = reply.body!.getReader();
  await reader.read(); // one chunk arrived
  console.log("client: abort");
  ac.abort();
  await reader.read().catch((e: Error) => console.log("client read threw", e.name));
  await Promise.race([settled.promise, sleep(5000, 0, { ref: false })]);

  const normal = await fetch(base + "/normal", { signal: AbortSignal.timeout(5000) });
  console.log("client:", normal.status, await normal.text());
  await sleep(200); // let the server's last line print
} finally {
  server.closeAllConnections();
  server.close();
}
