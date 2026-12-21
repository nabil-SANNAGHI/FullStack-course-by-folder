// file: examples/4.1/liveness.mts
import { readFile } from "node:fs";

// stdout and stderr show up as "TTYWrap" (terminal) or "PipeWrap" (pipe); leave
// them out so the list holds only what the script started.
const streams = new Set(["TTYWrap", "PipeWrap"]);
const active = (): string[] =>
  process.getActiveResourcesInfo().filter((type) => !streams.has(type));

const timer = setInterval(() => {}, 1000);
console.log("interval:", active());
clearInterval(timer);
console.log("cleared:", active());

setTimeout(() => {}, 10);
setImmediate(() => {});
readFile(import.meta.filename, () => {});
console.log("mixed:", active());

let rounds = 0;
process.on("beforeExit", () => {
  rounds += 1;
  console.log(`beforeExit ${rounds}`);
});
