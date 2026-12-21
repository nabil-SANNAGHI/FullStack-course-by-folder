// file: examples/4.4/two-buffers.mts
import { Transform } from "node:stream";

let calls = 0;
const stage = new Transform({
  highWaterMark: 4,
  transform(chunk, _encoding, callback) {
    calls++;
    callback(null, chunk); // one byte out for one byte in; nobody reads the output
  },
});

let firstFalse = 0;
for (let i = 1; i <= 20; i++) {
  if (!stage.write(Buffer.from("x")) && firstFalse === 0) firstFalse = i;
}
await new Promise((resolve) => setImmediate(resolve));
console.log(`first write() false at write ${firstFalse}`);
console.log(`transform() called ${calls} times`);
console.log(`readableLength ${stage.readableLength}`);
console.log(`writableLength ${stage.writableLength}`);
