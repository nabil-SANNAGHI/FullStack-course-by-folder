// file: examples/4.2/w-clone.mts (the worker: sends every message straight back)
import { parentPort } from "node:worker_threads";

parentPort?.on("message", (value: unknown) => parentPort?.postMessage(value));
