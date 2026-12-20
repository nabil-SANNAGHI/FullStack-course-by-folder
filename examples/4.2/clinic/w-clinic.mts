// file: examples/4.2/clinic/w-clinic.mts (a worker for cases a and b: throws or answers)
import { parentPort, workerData } from "node:worker_threads";

if (workerData === "throw") throw new TypeError("bad order in worker");
parentPort?.postMessage("priced");
