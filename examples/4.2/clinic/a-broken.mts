// file: examples/4.2/clinic/a-broken.mts (case a: nobody listens for "error")
import { Worker } from "node:worker_threads";

new Worker(new URL("./w-clinic.mts", import.meta.url), { workerData: "throw" });
setTimeout(() => console.log("main is still running"), 300);
