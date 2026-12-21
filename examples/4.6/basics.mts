// file: examples/4.6/basics.mts
// What emit does: synchronous, in order, once, off, changes during an emit, throws.
import { EventEmitter } from "node:events";

const e = new EventEmitter();
e.on("a", function (this: EventEmitter, n: number) {
  console.log("A", n, "this is emitter:", this === e);
});
e.once("a", (n: number) => console.log("once", n));
e.prependListener("a", (n: number) => console.log("P", n));
console.log("returned", e.emit("a", 1), "listeners", e.listenerCount("a"));
console.log("returned", e.emit("a", 2), "listeners", e.listenerCount("a"));
console.log("no listeners:", e.emit("nobody"));

const log: string[] = [];
const second = () => log.push("second");
let added = false;
const first = () => {
  log.push("first");
  if (!added) {
    added = true;
    e.on("run", () => log.push("added"));
  }
  e.off("run", second);
};
e.on("run", first);
e.on("run", second);
e.emit("run");
e.emit("run");
console.log("during an emit:", log.join(","));

const same = () => {};
e.on("twice", same);
e.on("twice", same);
e.off("twice", same);
console.log("same function twice, one off:", e.listenerCount("twice"));

e.on("boom", () => {
  throw new Error("boom");
});
e.on("boom", () => console.log("second boom listener"));
try {
  e.emit("boom");
} catch (error) {
  console.log("emit threw", (error as Error).message);
}

e.on("slow", async () => {
  await null;
  console.log("async listener, second half");
});
console.log("emit(slow) returned", e.emit("slow"));
await null;
await null;
