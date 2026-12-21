// file: examples/4.4/read-modes.mts
import { once } from "node:events";
import { Readable } from "node:stream";

// 1. Flowing or paused: the readableFlowing flag.
const a = Readable.from(["a", "b", "c"]);
console.log("fresh:", a.readableFlowing);
a.on("data", (c: string) => console.log("data", c));
console.log("after on('data'):", a.readableFlowing);
a.pause();
console.log("after pause():", a.readableFlowing);
a.resume();
console.log("after resume():", a.readableFlowing);
a.on("end", () => console.log("end, readableEnded", a.readableEnded));
a.on("close", () => console.log("close, destroyed", a.destroyed));
await once(a, "close");

// 2. Paused mode: 'readable' and read(), one buffered chunk per call.
const p = new Readable({ read() {} });
p.push("hello");
p.push(" world");
p.push(null);
p.once("readable", () => {
  console.log("read:", String(p.read()), "| readableLength now", p.readableLength);
  console.log("read:", String(p.read()));
  console.log("read:", p.read());
});
await once(p, "end");

// 3. for await takes one chunk per turn; break destroys the stream.
const it = Readable.from(["x", "y", "z"]);
for await (const c of it) {
  console.log("for await", c);
  if (c === "y") break;
}
console.log("after break, destroyed", it.destroyed);

// 4. resume() with no 'data' listener: the chunks are discarded.
const lost = Readable.from(["gone"]);
lost.resume();
await once(lost, "end");
console.log("resume() with no listener: ended, readableLength", lost.readableLength);

// 5. A split euro sign: per-chunk toString() against setEncoding.
const euro = Buffer.from("\u20ac");
const bytes = [euro.subarray(0, 1), euro.subarray(1)];
const naive: string[] = [];
for await (const c of Readable.from(bytes, { objectMode: false })) {
  naive.push(c.toString());
}
const decoded = Readable.from(bytes, { objectMode: false }).setEncoding("utf8");
const good: string[] = [];
for await (const c of decoded) good.push(c);
console.log("toString per chunk:", naive, "| setEncoding:", good);

// 6. Readable.from is lazy: an async generator is pulled only on demand.
let pulled = 0;
async function* numbers(): AsyncGenerator<number> {
  for (let n = 0; n < 1000; n++) {
    pulled++;
    yield n;
  }
}
const lazy = Readable.from(numbers());
lazy.once("readable", () => lazy.read());
await new Promise((resolve) => setTimeout(resolve, 10));
console.log("pulled after one read:", pulled, "readableLength", lazy.readableLength);
lazy.destroy();
