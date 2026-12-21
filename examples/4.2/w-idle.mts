// file: examples/4.2/w-idle.mts (a worker that stays alive and says it started)
import { parentPort } from "node:worker_threads";

parentPort?.on("message", () => {});
parentPort?.postMessage("started");
