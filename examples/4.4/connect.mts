// file: examples/4.4/connect.mts
import { once } from "node:events";
import { pipeline } from "node:stream/promises";
import { Readable, Writable } from "node:stream";

const CHUNKS = 3000;
const MIB = 1024 * 1024;
const how = process.argv[2] ?? "pipeline";

let produced = 0;
let consumed = 0;
let aheadMax = 0;
let firstFalse = 0;

// A source that obeys: it pushes only until push() says false.
class Orders extends Readable {
  override _read(): void {
    while (produced < CHUNKS) {
      produced++;
      aheadMax = Math.max(aheadMax, produced - consumed);
      if (!this.push(Buffer.alloc(65536))) {
        if (firstFalse === 0) firstFalse = produced;
        return;
      }
    }
    this.push(null);
  }
}

// A slow consumer: each chunk is finished on a later turn of the event loop.
const sink = new Writable({
  highWaterMark: 65536,
  write(_chunk, _encoding, callback) {
    consumed++;
    setImmediate(callback);
  },
});

const source = new Orders();
const base = process.memoryUsage().arrayBuffers;
let peak = base;
const timer = setInterval(() => {
  peak = Math.max(peak, process.memoryUsage().arrayBuffers);
}, 1);

if (how === "pipeline") {
  await pipeline(source, sink);
} else if (how === "pipe") {
  source.pipe(sink);
  await once(sink, "finish");
} else if (how === "manual") {
  source.on("data", (chunk: Buffer) => {
    if (!sink.write(chunk)) {
      source.pause();
      sink.once("drain", () => source.resume());
    }
  });
  source.on("end", () => sink.end());
  await once(sink, "finish");
} else {
  // naive: the result of write() is ignored
  source.on("data", (chunk: Buffer) => sink.write(chunk));
  source.on("end", () => sink.end());
  await once(sink, "finish");
}
clearInterval(timer);
peak = Math.max(peak, process.memoryUsage().arrayBuffers);

console.log('NODE_OPTIONS "' + (process.env.NODE_OPTIONS ?? "") + '"');
console.log(`${how}:`);
console.log(`  chunks produced ${produced}, reached the sink ${consumed}`);
console.log(`  first push() that returned false: chunk ${firstFalse}`);
console.log(`  most chunks produced ahead of the sink ${aheadMax}`);
const grown = Math.round((peak - base) / MIB);
console.log(`  sampled arrayBuffers peak ${grown} MiB over start`);
