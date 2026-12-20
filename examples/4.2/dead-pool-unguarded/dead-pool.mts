// file: examples/4.2/dead-pool-unguarded/dead-pool.mts (dead-pool.mts, unguarded pool)
import { setTimeout as sleep } from "node:timers/promises";
import { createMiniPool } from "./mini-pool.mts";

const pool = createMiniPool(new URL("../w-job.mts", import.meta.url), 1, 0);
await pool.run(-1).catch((e: Error) => console.log("crash:", e.message));
const next = pool.run(10).then(
  () => "ok",
  (e: Error) => `rejected: ${e.message}`,
);
const timeout = sleep(500).then(() => "still pending after 500 ms");
console.log("next job:", await Promise.race([next, timeout]));
console.log(pool.stats());
await pool.close();
