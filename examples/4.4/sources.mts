// file: examples/4.4/sources.mts
import { createReadStream } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { Readable, Stream, Writable } from "node:stream";
import { pipeline } from "node:stream/promises";

const file = createReadStream(new URL(import.meta.url));
console.log("file Readable:", file instanceof Readable, file.readableHighWaterMark);
file.destroy();

const server = createServer(async (req, res) => {
  console.log("req Readable:", req instanceof Readable);
  console.log("res Writable:", res instanceof Writable);
  console.log("res Stream:", res instanceof Stream);
  console.log("res.write, res.end:", typeof res.write, typeof res.end);
  await pipeline(Readable.from(["x", "y"]), res);
});
server.listen(0, "127.0.0.1");
await new Promise((resolve) => server.once("listening", resolve));
const { port } = server.address() as AddressInfo;
try {
  const body = await (await fetch(`http://127.0.0.1:${port}/`)).text();
  console.log("body:", body);
} finally {
  server.close();
  server.closeAllConnections();
}

const web = Readable.toWeb(Readable.from(["a", "b"]));
console.log("toWeb:", web instanceof ReadableStream);
for await (const chunk of web) console.log("web chunk", chunk);

const enc = new TextEncoder();
const source = new ReadableStream<Uint8Array>({
  start(controller) {
    controller.enqueue(enc.encode("hi"));
    controller.enqueue(enc.encode(" there"));
    controller.close();
  },
});
for await (const chunk of Readable.fromWeb(source)) {
  console.log("node chunk", String(chunk));
}
