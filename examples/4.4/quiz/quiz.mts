// file: examples/4.4/quiz/quiz.mts
import { Writable } from "node:stream";

// The sink never calls back, so every written byte stays queued.
const sink = new Writable({ highWaterMark: 10, write() {} });
for (const size of [4, 4, 4, 1]) {
  const ok = sink.write(Buffer.alloc(size));
  console.log(`write ${size}: ${ok} writableLength ${sink.writableLength}`);
}
console.log("needDrain", sink.writableNeedDrain);
