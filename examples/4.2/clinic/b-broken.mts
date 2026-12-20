// file: examples/4.2/clinic/b-broken.mts (case b: the worker file named by a string)
import { Worker } from "node:worker_threads";

try {
  new Worker("w-clinic.mts");
} catch (e) {
  console.log("bare name:", (e as NodeJS.ErrnoException).code);
}
const w = new Worker("./w-clinic.mts"); // resolved against the working directory
w.on("message", (m) => console.log("string path:", m));
w.on("error", (e) => console.log("string path:", (e as NodeJS.ErrnoException).code));
