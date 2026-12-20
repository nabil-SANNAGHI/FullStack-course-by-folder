// file: examples/4.2/clinic/d-fixed.mts (case d fixed: attach, then cause, then await)
import assert from "node:assert/strict";
import { createMiniPool } from "../mini-pool.mts";

process.on("unhandledRejection", (e) => console.log("unhandled:", (e as Error).message));
const pool = createMiniPool(new URL("../w-job.mts", import.meta.url), 1);
const running = pool.run(300).catch(() => "running job rejected");
const queued = assert.rejects(pool.run(10), /pool is closed/); // handler first
await pool.close(); // now the rejection finds a handler
await queued;
console.log("test body finished;", await running);
