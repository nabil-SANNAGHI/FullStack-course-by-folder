// file: examples/4.2/shared-pool.mts (four workers, one job each, one shared pool)
import { Worker } from "node:worker_threads";

const start = performance.now();
const done: number[] = [];
for (let n = 0; n < 4; n++) {
  const worker = new Worker(new URL("./w-pbk.mts", import.meta.url));
  worker.on("message", () => {
    done.push(Math.round(performance.now() - start));
    if (done.length === 4) {
      const size = process.env.UV_THREADPOOL_SIZE ?? "unset (4)";
      console.log(`pool size ${size}, workers finished at: ${done.join(" ")} ms`);
    }
  });
}
