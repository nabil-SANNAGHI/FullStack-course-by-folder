// file: examples/4.4/backpressure.mts
import { once } from "node:events";
import { Writable } from "node:stream";

// A slow consumer: each write finishes on a later turn of the event loop.
const sink = new Writable({
  highWaterMark: 65536,
  write(_chunk, _encoding, callback) {
    setImmediate(callback);
  },
});

const chunk = Buffer.alloc(16384);
let falses = 0;
let drains = 0;
for (let i = 1; i <= 12; i++) {
  const ok = sink.write(chunk);
  console.log(`write ${i}: ok=${ok} writableLength=${sink.writableLength}`);
  if (!ok) {
    falses++;
    console.log(`  needDrain=${sink.writableNeedDrain}, waiting for 'drain'`);
    await once(sink, "drain");
    drains++;
    console.log(`  drained, writableLength=${sink.writableLength}`);
  }
}
console.log(`falses ${falses} drains ${drains}`);
sink.end();
await once(sink, "finish");
console.log("finish, writableFinished", sink.writableFinished);

// What if we write after end()? An 'error' event, not a thrown exception.
const late = new Writable({ write: (_c, _e, done) => done() });
late.on("error", (error: NodeJS.ErrnoException) => {
  console.log("after end:", error.code, "-", error.message);
});
late.end();
late.write(chunk);
await new Promise((resolve) => setTimeout(resolve, 10));
