// file: examples/4.2/relpath.mts (three ways to name the worker file)
import { Worker } from "node:worker_threads";

try {
  new Worker("w-spin.mts");
} catch (e) {
  console.log("bare name:", (e as Error).name, (e as NodeJS.ErrnoException).code);
}
const bad = new Worker("./w-spin.mts"); // relative to the working directory
bad.on("error", (e) => console.log("string path:", (e as NodeJS.ErrnoException).code));
const ok = new Worker(new URL("./w-spin.mts", import.meta.url));
ok.on("message", (m) => console.log("URL path:", m));
