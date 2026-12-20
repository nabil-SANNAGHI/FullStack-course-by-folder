// file: examples/4.1/pool.mts
// Linux only: counts libuv-worker threads while eight reads are pending.
import { readdirSync, readFile, readFileSync } from "node:fs";

function workers(): number {
  return readdirSync("/proc/self/task").filter(
    (id) => readFileSync(`/proc/self/task/${id}/comm`, "utf8").trim() === "libuv-worker",
  ).length;
}

console.log(`before: ${workers()} workers`);
let left = 8;
for (let i = 0; i < 8; i++) {
  readFile(import.meta.filename, () => {
    left -= 1;
    if (left === 0) console.log(`after 8 reads: ${workers()} workers`);
  });
}
