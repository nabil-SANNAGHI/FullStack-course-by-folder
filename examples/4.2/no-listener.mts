// file: examples/4.2/no-listener.mts (a worker throws and nobody listens for "error")
import { Worker } from "node:worker_threads";

const url = new URL("./w-modes.mts", import.meta.url);
new Worker(url, { workerData: "throw" });
setTimeout(() => console.log("main is still running"), 500);
