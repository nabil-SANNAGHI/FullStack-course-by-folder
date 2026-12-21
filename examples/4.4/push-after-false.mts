// file: examples/4.4/push-after-false.mts
import { Readable } from "node:stream";

// objectMode: the mark counts objects, default 16. Push 20 without waiting.
const source = new Readable({ objectMode: true, read() {} });
let firstFalse = 0;
for (let i = 1; i <= 20; i++) {
  if (!source.push({ id: i }) && firstFalse === 0) firstFalse = i;
}
console.log(`first false at push ${firstFalse}`);
const mark = source.readableHighWaterMark;
console.log(`readableLength ${source.readableLength}, mark ${mark}`);
