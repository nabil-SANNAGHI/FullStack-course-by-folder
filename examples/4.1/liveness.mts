// file: examples/4.1/liveness.mts
import { readFile } from "node:fs";

const timer = setInterval(() => {}, 1000);
console.log("interval:", process.getActiveResourcesInfo());
clearInterval(timer);
console.log("cleared:", process.getActiveResourcesInfo());

setTimeout(() => {}, 10);
setImmediate(() => {});
readFile(import.meta.filename, () => {});
console.log("mixed:", process.getActiveResourcesInfo());

let rounds = 0;
process.on("beforeExit", () => {
  rounds += 1;
  console.log(`beforeExit ${rounds}`);
});
