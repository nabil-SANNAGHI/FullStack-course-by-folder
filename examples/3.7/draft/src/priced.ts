// file: examples/3.7/draft/src/priced.ts
import { cacheLife } from "next/cache";

let runs = 0;

export async function readPrice(): Promise<{ pid: number; run: number }> {
  "use cache";
  cacheLife("minutes");
  runs += 1;
  console.log(`READ-EXECUTED pid ${process.pid} run ${runs}`);
  return { pid: process.pid, run: runs };
}
