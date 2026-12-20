// file: examples/4.2/no-close.mts (a pool that is never closed keeps the process alive)
import { createMiniPool } from "./mini-pool.mts";

const pool = createMiniPool(new URL("./w-job.mts", import.meta.url), 2);
console.log("result:", await pool.run(10));
if (process.argv[2] === "close") await pool.close();
console.log("end of the script");
