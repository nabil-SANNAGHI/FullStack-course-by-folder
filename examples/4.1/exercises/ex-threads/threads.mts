// file: examples/4.1/exercises/ex-threads/threads.mts
// Linux only (Section 4.1.2). Run with UV_THREADPOOL_SIZE=1 (the check sets it).
// TODO: after the first print, start fs.readFile on this file and print the
// count again inside its callback, in the same format ("after: N threads").
import { readdirSync, readFileSync } from "node:fs";

function countThreads(): number {
  return readdirSync("/proc/self/task").length;
}

function countWorkers(): number {
  return readdirSync("/proc/self/task")
    .map((id) => readFileSync(`/proc/self/task/${id}/comm`, "utf8").trim())
    .filter((name) => name === "libuv-worker").length;
}

console.log(`before: ${countThreads()} threads, ${countWorkers()} libuv-worker`);
