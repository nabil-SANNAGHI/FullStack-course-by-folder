// file: examples/1.5/solutions/ex-round-robin-demo.mts
// The starter's queues, sent fairly
import { roundRobin } from "./ex-round-robin.mts";

const queues: ReadonlyMap<string, readonly string[]> = new Map([
  ["A", ["A1", "A2", "A3", "A4"]],
  ["B", ["B1"]],
  ["C", ["C1", "C2"]],
]);

console.log("first 4 sent:", roundRobin(queues).take(4).toArray().join(" "));
console.log("all:", [...roundRobin(queues)].join(" "));
