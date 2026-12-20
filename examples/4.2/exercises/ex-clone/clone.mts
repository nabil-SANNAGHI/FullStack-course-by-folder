// file: examples/4.2/exercises/ex-clone/clone.mts
// Sends five values to a worker that echoes them back and prints what came back.
import { Worker } from "node:worker_threads";

class Money {
  cents: number;
  constructor(cents: number) {
    this.cents = cents;
  }
}

const samples: Array<[string, unknown]> = [
  ["Map", new Map([["qty", 2]])],
  ["Date", new Date(0)],
  ["Money", new Money(500)],
  ["function", () => 1],
  ["Error", new RangeError("bad qty")],
];

const tag = (value: unknown): string =>
  Object.prototype.toString.call(value).slice(8, -1);
const worker = new Worker(new URL("./echo-worker.mts", import.meta.url));
let index = 0;

function next(): void {
  const sample = samples[index];
  if (sample === undefined) {
    void worker.terminate();
    return;
  }
  try {
    worker.postMessage(sample[1]);
  } catch (error) {
    console.log(`${sample[0]}: ${(error as Error).name}`);
    index += 1;
    next();
  }
}

worker.on("message", (value: unknown) => {
  console.log(`${samples[index]?.[0]}: ${tag(value)}`);
  index += 1;
  next();
});
next();
