// file: examples/4.3/thread-buffers.mts
import { Worker } from "node:worker_threads";

const worker = new Worker(new URL("./w-echo.mts", import.meta.url));

const ask = (value: unknown, list: ArrayBuffer[] = []): Promise<unknown> =>
  new Promise((resolve) => {
    worker.once("message", resolve);
    worker.postMessage(value, list);
  });

const tryPost = (label: string, value: unknown, list: ArrayBuffer[]): void => {
  try {
    worker.postMessage(value, list);
    console.log(label, "-> posted");
  } catch (error) {
    const e = error as Error;
    console.log(label, "->", e.name, "|", e.message);
  }
};

const pooled = Buffer.from("hello");
console.log("sender: offset", pooled.byteOffset, "slab", pooled.buffer.byteLength);
console.log("clone :", await ask(pooled));
console.log("after clone, sender length", pooled.length);

tryPost("transfer pooled", pooled, [pooled.buffer]);
const again = Buffer.from("again");
console.log("pool after: offset", again.byteOffset, "slab", again.buffer.byteLength);

const own = Buffer.alloc(16, 7);
console.log("own   :", await ask(own, [own.buffer]));
console.log("sender after: length", own.length, "byteLength", own.buffer.byteLength);

tryPost("Buffer in list", Buffer.alloc(4), [Buffer.alloc(4) as unknown as ArrayBuffer]);

const big = Buffer.alloc(100);
console.log("view  :", await ask(new Uint8Array(big.buffer, 10, 5)));

const exact = pooled.buffer.slice(pooled.byteOffset, pooled.byteOffset + pooled.length);
console.log("fix   :", await ask(exact, [exact]));
console.log("exact after: byteLength", exact.byteLength);

await worker.terminate();
