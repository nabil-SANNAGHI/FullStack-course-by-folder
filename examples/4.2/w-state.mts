// file: examples/4.2/w-state.mts (the worker bumps its own copy of the counter)
import { parentPort } from "node:worker_threads";
import { bump } from "./counter.mts";

bump();
bump();
parentPort?.postMessage(`worker counter: ${bump()}`);
