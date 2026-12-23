// file: examples/4.7/chunks.mts
// A socket delivers bytes, not messages. Pick a case: node chunks.mts <small|big>
import { once } from "node:events";
import net from "node:net";
import type { AddressInfo } from "node:net";

const mode = process.argv[2] ?? "small";
const server = net.createServer();
const sizes = new Promise<number[]>((resolve) => {
  server.on("connection", (socket) => {
    const seen: number[] = [];
    socket.on("data", (chunk: Buffer) => seen.push(chunk.length));
    socket.on("end", () => resolve(seen)); // the client called end()
  });
});
server.listen(0, "127.0.0.1");
await once(server, "listening", { signal: AbortSignal.timeout(5000) });
const client = net.connect((server.address() as AddressInfo).port, "127.0.0.1");
await once(client, "connect", { signal: AbortSignal.timeout(5000) });
if (mode === "small") {
  client.write("ab"); // two messages, written one after the other
  client.end("cd");
} else {
  client.end(Buffer.alloc(1024 * 1024, "x")); // one message of 1 MiB
}
const timer = setTimeout(() => process.exit(2), 10_000).unref(); // never hang
const seen = await sizes;
clearTimeout(timer);
const total = seen.reduce((a, b) => a + b, 0);
console.log(mode, "- 'data' events:", seen.length, "bytes:", total);
console.log(mode, "- largest chunk:", Math.max(...seen));
server.close();
