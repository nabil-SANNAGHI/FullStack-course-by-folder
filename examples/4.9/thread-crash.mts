// file: examples/4.9/thread-crash.mts
// A throw inside a worker thread: does the main thread's handler hear it? The worker
// is created inside als.run, to see whether the store travels. Usage:
// <plain|handled>. Bounded to 3 s. The worker is this same file.
import { isMainThread, Worker, workerData } from "node:worker_threads";
import { AsyncLocalStorage } from "node:async_hooks";

const als = new AsyncLocalStorage<string>();

if (isMainThread) {
  const mode = process.argv[2] ?? "plain";
  let mainCalls = 0;
  process.on("uncaughtException", () => mainCalls++);
  const worker = als.run("request-1", () =>
    new Worker(new URL(import.meta.url), { workerData: { mode } }));
  const seen: string[] = [];
  worker.on("error", (error: Error) => seen.push(`error "${error.message}"`));
  worker.on("exit", (code) => seen.push(`exit ${code}`));
  worker.on("message", (text) => seen.push(`message "${text}"`));
  const limit = setTimeout(() => void worker.terminate(), 3000);
  await new Promise((resolve) => worker.once("exit", resolve));
  clearTimeout(limit);
  console.log(`mode ${mode}: ${seen.join(", ")}`);
  console.log(`main handler calls ${mainCalls}`);
} else {
  if (workerData.mode === "handled") {
    process.on("uncaughtException", () => {
      // a worker's stdout is piped to the main thread's by default
      console.log("worker caught its own throw");
    });
  }
  console.log(`worker store ${als.getStore()}`);
  setTimeout(() => { throw new Error("boom in thread"); }, 50);
  setTimeout(() => console.log("worker timer 2 ran"), 150);
}
