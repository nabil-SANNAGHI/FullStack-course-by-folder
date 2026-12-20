// file: examples/4.2/exercises/ex-timeout/timeout-demo.mts
// One worker. A job that spins 3 s gets a 50 ms timeout; then a quick job must work.
import { createPool } from "./timeout-pool.mts";

const pool = createPool(new URL("./spin-worker.mts", import.meta.url), 1);

let t = performance.now();
try {
  await pool.run({ spinMs: 3000 }, 50);
  console.log(`first: resolved after ${Math.round(performance.now() - t)} ms`);
} catch (error) {
  const ms = Math.round(performance.now() - t);
  console.log(`first: rejected after ${ms} ms: ${(error as Error).message}`);
}
t = performance.now();
try {
  await pool.run({ spinMs: 10 }, 500);
  console.log(`second: ok after ${Math.round(performance.now() - t)} ms`);
} catch (error) {
  console.log(`second: failed: ${(error as Error).message}`);
}
await pool.close();
