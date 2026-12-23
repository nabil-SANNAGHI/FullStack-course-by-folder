// file: examples/4.6/quiz/quiz.mts
import { EventEmitter } from "node:events";

const bus = new EventEmitter();
bus.on("saved", () => console.log("one"));
bus.prependListener("saved", () => console.log("two"));
bus.once("saved", () => console.log("three"));

console.log("first emit:", bus.emit("saved"));
console.log("count:", bus.listenerCount("saved"));
console.log("second emit:", bus.emit("saved"));
console.log("other event:", bus.emit("other"));
