// file: examples/4.2/clinic/a-fixed.mts (case a fixed: error and exit reject the caller)
import { Worker } from "node:worker_threads";

function price(): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const w = new Worker(new URL("./w-clinic.mts", import.meta.url), {
      workerData: "throw",
    });
    w.once("message", resolve);
    w.once("error", reject);
    w.once("exit", (code) => reject(new Error(`worker exited with code ${code}`)));
  });
}

await price().catch((e: Error) => console.log("caller got:", e.message));
setTimeout(() => console.log("main is still running"), 300);
