// file: examples/4.6/leakmem.mts
// What a forgotten listener holds. Run each mode in its own process.
import { EventEmitter } from "node:events";

declare const gc: () => void;
const mode = process.argv[2] ?? "leak";
const bus = new EventEmitter();
bus.setMaxListeners(0);

for (let request = 0; request < 200; request++) {
  const body = Buffer.alloc(1024 * 1024, request); // a 1 MiB request body
  const onOrder = () => body.length;
  bus.on("order", onOrder);
  if (mode === "off") bus.off("order", onOrder); // the cleanup a finished request owes
}

gc();
const mib = Math.round(process.memoryUsage().arrayBuffers / 1024 / 1024);
console.log("NODE_OPTIONS", JSON.stringify(process.env.NODE_OPTIONS ?? ""));
const listeners = bus.listenerCount("order");
console.log("mode", mode, "listeners", listeners, "arrayBuffers MiB", mib);
