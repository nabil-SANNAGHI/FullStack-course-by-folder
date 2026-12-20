// file: examples/4.2/set-size.mts (Linux only: count libuv-worker threads)
import { readdirSync, readFile, readFileSync } from "node:fs";

const when = process.argv[2] ?? "before";
if (when === "before") process.env.UV_THREADPOOL_SIZE = "6";

function workers(): number {
  return readdirSync("/proc/self/task").filter(
    (id) => readFileSync(`/proc/self/task/${id}/comm`, "utf8").trim() === "libuv-worker",
  ).length;
}

readFile(import.meta.filename, () => {
  // the pool exists now, so this assignment arrives too late
  if (when === "after") process.env.UV_THREADPOOL_SIZE = "6";
  let left = 8;
  for (let i = 0; i < 8; i++) {
    readFile(import.meta.filename, () => {
      left -= 1;
      if (left === 0) console.log(`set ${when} first use: ${workers()} threads`);
    });
  }
});
