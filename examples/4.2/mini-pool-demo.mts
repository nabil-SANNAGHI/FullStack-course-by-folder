// file: examples/4.2/mini-pool-demo.mts (queue shape, a crash, a replacement, close)
import { setTimeout as sleep } from "node:timers/promises";
import { createMiniPool } from "./mini-pool.mts";

const pool = createMiniPool(new URL("./w-job.mts", import.meta.url), 2);

const five = [50, 50, 50, 50, 50].map((ms) => pool.run(ms));
console.log("five jobs, two workers:", pool.stats());
console.log("thread ids:", await Promise.all(five));
console.log("all settled:", pool.stats());

const crash = (await pool.run(-1).catch((e: Error) => e)) as Error;
console.log("crash:", crash.message, "| cause:", (crash.cause as Error).message);
console.log("next job:", await pool.run(10));
await sleep(100); // a tolerance: lets the replacement worker start
console.log("after crash:", pool.stats());

const three = Promise.allSettled([pool.run(300), pool.run(300), pool.run(300)]);
await pool.close(); // handlers exist already: allSettled attached them
for (const r of await three) {
  console.log(r.status === "rejected" ? (r.reason as Error).message : "ok");
}
console.log("closed:", pool.stats());
await pool.run(1).catch((e: Error) => console.log("run after close:", e.message));
