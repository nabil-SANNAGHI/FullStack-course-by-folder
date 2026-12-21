// file: examples/4.2/clinic/b-fixed.mts (case b fixed: a URL beside this file)
import { Worker } from "node:worker_threads";

const w = new Worker(new URL("./w-clinic.mts", import.meta.url));
w.on("message", (m) => console.log("URL path:", m));
w.on("error", (e) => console.log("URL path:", (e as NodeJS.ErrnoException).code));
