// file: examples/4.2/clinic/d-broken.mts (case d: the handler is attached too late)
import assert from "node:assert/strict";
import { createMiniPool } from "../mini-pool.mts";

process.on("unhandledRejection", (e) => console.log("unhandled:", (e as Error).message));
const pool = createMiniPool(new URL("../w-job.mts", import.meta.url), 1);
const running = pool.run(300).catch(() => "running job rejected");
const queued = pool.run(10); // waits behind the running job
await pool.close(); // rejects `queued` now; nothing listens yet
await assert.rejects(queued, /pool is closed/); // too late
console.log("test body finished;", await running);
