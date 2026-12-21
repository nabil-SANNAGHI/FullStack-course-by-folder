// file: examples/4.6/exercises/ex-stream/check-stream.mjs
// Usage (repository root): node examples/4.6/exercises/ex-stream/check-stream.mjs
// Solution: SOLUTION=1, same command (checks examples/4.6/solutions/ex-stream).
// No clock: a fast source, a slow reader, and counts of events in flight.
import { EventEmitter } from "node:events";
import { setImmediate as tick } from "node:timers/promises";
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-stream` : here;
const { eventsToStream } = await import(pathToFileURL(`${dir}/stream.mts`).href);
setTimeout(() => {
  console.log("FAIL: timed out after 30 s");
  process.exit(1);
}, 30_000).unref();

let ok = true;
const test = (name, pass) => {
  console.log(`${pass ? "ok  " : "FAIL"} ${name}`);
  ok &&= pass;
};

// Emits `total` numbers 50 at a time; stops while paused; restarts on resume().
class Source extends EventEmitter {
  sent = 0;
  pauses = 0;
  resumes = 0;
  #paused = false;
  #scheduled = false;
  constructor(total) {
    super();
    this.total = total;
  }
  start() {
    this.#schedule();
  }
  pause() {
    this.#paused = true;
    this.pauses++;
  }
  resume() {
    this.#paused = false;
    this.resumes++;
    this.#schedule();
  }
  #schedule() {
    if (this.#scheduled) return;
    this.#scheduled = true;
    setImmediate(() => {
      this.#scheduled = false;
      for (let i = 0; i < 50 && !this.#paused && this.sent < this.total; i++) {
        this.emit("n", this.sent++);
      }
      if (this.sent === this.total) this.emit("end");
      else if (!this.#paused) this.#schedule();
    });
  }
}

const HWM = 8;
const TOTAL = 2000;
const source = new Source(TOTAL);
const stream = eventsToStream(source, "n", { highWaterMark: HWM, end: "end" });
source.start();
let received = 0;
let inOrder = true;
let peak = 0;
for await (const value of stream) {
  if (value !== received) inOrder = false;
  received++;
  peak = Math.max(peak, source.sent - received);
  await tick(); // a slow reader
}
console.log(`received ${received}; most in flight ${peak}; pauses ${source.pauses}`);
test("all events arrive", received === TOTAL);
test("in order", inOrder);
test(`the buffer stayed bounded: ${peak} <= ${4 * HWM}`, peak <= 4 * HWM);
test("the source was paused and resumed", source.pauses > 0 && source.resumes > 0);
test("nothing listens when it is over", source.listenerCount("n") === 0);

// Abort: the stream is destroyed with an AbortError and the listener goes.
const live = new Source(1_000_000);
const ac = new AbortController();
const s2 = eventsToStream(live, "n", { signal: ac.signal, highWaterMark: HWM });
live.start();
let error;
s2.on("error", (e) => {
  error = e;
});
await tick();
ac.abort();
await tick();
await tick();
test("an abort destroys the stream with an AbortError", error?.name === "AbortError");
test("and the source has no listener left", live.listenerCount("n") === 0);
live.pause();

if (ok) console.log("PASS: a bounded stream over an emitter, paused when full");
else {
  console.log("FAIL: use events.on with highWaterMark and feed Readable.from");
  process.exitCode = 1;
}
