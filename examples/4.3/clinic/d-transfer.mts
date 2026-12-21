// file: examples/4.3/clinic/d-transfer.mts (case d: the buffer that "vanished")
import { MessageChannel } from "node:worker_threads";

const { port1, port2 } = new MessageChannel();
port2.on("message", () => port2.close());

const own = Buffer.alloc(16, 7);
port1.postMessage(own, [own.buffer]);
console.log("own after transfer: length", own.length);

const pooled = Buffer.from("hello");
try {
  port1.postMessage(pooled, [pooled.buffer]);
} catch (error) {
  console.log("pooled:", (error as Error).name);
}

const exact = pooled.buffer.slice(pooled.byteOffset, pooled.byteOffset + pooled.length);
port1.postMessage(exact, [exact]);
console.log("exact copy sent; sender byteLength", exact.byteLength);
port1.close();
